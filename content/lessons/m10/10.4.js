/* Lesson 10.4 — Normalization: 1NF → BCNF → 4NF/5NF, and when to denormalize.
   Facts: Kent, "A Simple Guide to Five Normal Forms" (CACM 1983; retrieved 2026-12-02, re-read 2026-12-10),
   Silberschatz/Korth/Sudarshan ch. 7 slides, Fagin 1977 (bibliographic), PostgreSQL docs on materialized views
   (retrieved 2026-12-10).
   Every table and count below came from runs on 2026-12-10 on PostgreSQL 17.11 (postgres:17-alpine, disposable
   Podman container). Script: scratchpad verify/g10a/10.4/normal.sql. Keys and FD checks in the exercises came from
   verify/g10a/fd.js (attribute closure). Data follows the notes' DB p18-22 examples; the notes' user name is
   replaced by a neutral one. */
(function () {

LP.registerLesson({
  id: '10.4',
  title: 'Normalization: 1NF → BCNF → 4NF/5NF, and when to denormalize',
  objectives: [
    'Name the update, insert and delete anomalies and show them on real data.',
    'Write down functional dependencies and use them to find candidate keys (building on lesson 10.1).',
    'Decide the highest normal form (1NF, 2NF, 3NF, BCNF) a table meets, and decompose it.',
    'Check a decomposition for losslessness and dependency preservation, and explain the 3NF vs BCNF trade-off.',
    'Recognise 4NF and 5NF problems, and argue when to denormalize and how to keep the copy consistent.'
  ],
  sections: [
    {
      id: 'why',
      title: 'Why normalize: one fact, one place',
      html: `
<p>Picture a paper order book where the clerk writes the customer's name on every order line. When the customer changes their name, the clerk must find every page; miss one and the book disagrees with itself. Normalization is the discipline of storing each fact <strong>once</strong>, so changes happen in one place.</p>
<p>A table that stores a fact many times suffers three <dfn data-g="update-anomaly">anomalies</dfn>:</p>
<ul>
<li><strong>Update anomaly</strong>: changing the fact in some rows but not others leaves contradictions.</li>
<li><strong>Delete anomaly</strong>: deleting one fact (an order) also deletes another (that the customer exists).</li>
<li><strong>Insert anomaly</strong>: you cannot record one fact without another (a customer with no orders yet).</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: two anomalies in one table</span>
<p>The notes' order table (DB p18), with a third order added: <code>user_order(user_id, user_name, order_id PK, product, price)</code> holding (1, Asha, 101, Laptop, 60000), (1, Asha, 102, Mouse, 500) and (2, Ravi, 103, Mouse, 500). On PostgreSQL 17:</p>
<pre><code class="language-sql">UPDATE user_order SET user_name = 'Asha R' WHERE order_id = 101;   -- forgot order 102
SELECT user_id, count(DISTINCT user_name) AS names_for_user FROM user_order GROUP BY user_id;
--  1 | 2        ← user 1 now has two names
DELETE FROM user_order WHERE order_id = 103;                        -- cancel Ravi's only order
SELECT count(*) AS ravi_rows FROM user_order WHERE user_id = 2;
--  0            ← Ravi no longer exists anywhere</code></pre>
<p>The fix is to give the user fact its own table, <code>users(user_id PK, user_name)</code>, and keep only <code>user_id</code> in the orders.</p></div>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Normalization trades <strong>read-time joins</strong> for <strong>write-time safety</strong>. Kent's guide says the normal forms are biased towards update-heavy use and "tend to penalize retrieval". Normalize by default, then denormalize deliberately where reads demand it (last section).</p></aside>`
    },
    {
      id: 'fds',
      title: 'Functional dependencies: the rules behind the forms',
      html: `
<p>A <dfn data-g="functional-dependency">functional dependency</dfn> (FD) <code>X → Y</code> says: rows that agree on <code>X</code> must agree on <code>Y</code>. "<code>zip → city</code>": one zip code, one city. FDs are business rules, like keys (lesson 10.1); in fact a superkey is exactly a column set <code>K</code> with <code>K → all columns</code>.</p>
<p>To find what a column set determines, compute its <strong>closure</strong>: start with the set, and keep adding the right side of any FD whose left side is already inside, until nothing changes. If the closure is every column, the set is a superkey; if no smaller subset also gets there, it is a candidate key. A column that belongs to some candidate key is a <dfn data-g="prime-attribute">prime attribute</dfn>.</p>
<p>The normal forms are a ladder. Each one forbids a kind of FD that causes redundancy:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Form</th><th scope="col">Rule (informal)</th><th scope="col">Forbids</th></tr></thead><tbody>
<tr><td>1NF</td><td>No repeating groups: one value per column per row</td><td>"9999,8888" in one column; phone1, phone2, phone3</td></tr>
<tr><td>2NF</td><td>1NF, and no non-prime column depends on <em>part</em> of a candidate key</td><td>partial dependency</td></tr>
<tr><td>3NF</td><td>2NF, and no non-prime column depends on another non-key column</td><td>transitive dependency</td></tr>
<tr><td>BCNF</td><td>The left side of every non-trivial FD is a superkey</td><td>any determinant that is not a key</td></tr>
<tr><td>4NF</td><td>BCNF, and no independent multi-valued facts in one table</td><td>multivalued dependencies</td></tr>
<tr><td>5NF</td><td>The table cannot be rebuilt from smaller tables unless they share its key</td><td>join dependencies</td></tr>
</tbody></table></div>
<p>Kent's summary of 2NF and 3NF: every non-key field must depend on "the key, the whole key, and nothing but the key".</p>`
    },
    {
      id: 'nf123',
      title: '1NF, 2NF and 3NF, one step at a time',
      html: `
<p><strong>1NF.</strong> Each cell holds one value. The notes' phone example (DB p19) stores <code>'9999,8888'</code> in one column; finding who owns 8888 needs <code>LIKE '%8888%'</code>, and no index or FK can help. Split it into <code>user_phone(user_id, phone)</code>, one row per number.</p>
<p><strong>2NF.</strong> In <code>order_item(order_id, product_id, product_name, quantity)</code> with key <code>(order_id, product_id)</code>, <code>product_name</code> depends on <code>product_id</code> alone: a <dfn data-g="partial-dependency">partial dependency</dfn>. "Laptop" is repeated on every order line. Move it to <code>product(product_id, product_name)</code>.</p>
<p><strong>3NF.</strong> In <code>student(student_id PK, name, zip, city)</code>, <code>zip → city</code> holds, and <code>zip</code> is not a key: a transitive dependency (<code>student_id → zip → city</code>). Updating one student's city to "Beverly Hills, CA" left zip 90210 with <strong>two</strong> cities on PostgreSQL 17. Move <code>city</code> to <code>location(zip PK, city)</code>.</p>
<p>Each split must be <dfn data-g="lossless-decomposition">lossless</dfn>: joining the parts gives back exactly the original rows, no more and no fewer. A split is lossless when the shared columns are a key of one of the parts (here <code>product_id</code> is the key of <code>product</code>). We checked it by comparing the join with the original using <code>EXCEPT</code> in both directions: <strong>0</strong> differing rows.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: the notes' "unnormalized table" (DB p18) and 2NF note (DB p19)</span>
<ul>
<li>The table the notes call "unnormalized" (<code>user_id, user_name, order_id, product, price</code>) has one value per cell, so it <strong>is</strong> in 1NF. Its problems are 2NF/3NF problems (the user name depends on <code>user_id</code>, not on the order).</li>
<li>"2NF applies only to tables with composite primary keys" is a consequence, not the definition. The rule is about <em>every</em> candidate key: if all candidate keys are single columns, a partial dependency is impossible, so the table is automatically 2NF.</li>
<li>The notes define 3NF as "no non-key column depends on another non-key column", then say on p21 that "3NF allows a dependency if Y is a prime attribute". Both are right in their own frame, but only the second (formal) definition explains BCNF. Use: for every FD <code>X → Y</code>, either <code>X</code> is a superkey or every column of <code>Y</code> outside <code>X</code> is prime.</li>
</ul></aside>`,
      widget: {
        type: 'tableviz',
        title: 'Normalization stepper (PostgreSQL 17 output)',
        frames: [
          { caption: '<p><strong>Not 1NF</strong>: two phone numbers in one cell. A search must use <code>LIKE \'%8888%\'</code>.</p>',
            tables: [{ title: 'user_phones_bad', columns: ['user_id', 'name', 'phones'], rows: [[1, 'Asha', '9999,8888'], [2, 'Ravi', '7777']], mark: { cells: { '0,2': 'warn' } } }] },
          { caption: '<p><strong>1NF</strong>: one phone per row, key <code>(user_id, phone)</code>. Built with <code>unnest(string_to_array(phones, \',\'))</code>.</p>',
            tables: [{ title: 'user_phone', columns: ['user_id', 'phone'], rows: [[1, '9999'], [1, '8888'], [2, '7777']], mark: { rows: { 0: 'add', 1: 'add', 2: 'add' } } }] },
          { caption: '<p>The notes\' "unnormalized" order table is already <strong>1NF</strong>. But <code>user_name</code> depends on <code>user_id</code>, not on the key <code>order_id</code>, so it repeats.</p>',
            tables: [{ title: 'user_order (key order_id)', columns: ['user_id', 'user_name', 'order_id', 'product', 'price'], rows: [[1, 'Asha', 101, 'Laptop', 60000], [1, 'Asha', 102, 'Mouse', 500], [2, 'Ravi', 103, 'Mouse', 500]], mark: { cells: { '0,1': 'warn', '1,1': 'warn' } } }] },
          { caption: '<p><strong>Update anomaly</strong>: renaming user 1 on one row only left two names (<code>names_for_user = 2</code>). <strong>Delete anomaly</strong>: deleting order 103 left <code>ravi_rows = 0</code>.</p>',
            tables: [{ title: 'SELECT user_id, count(DISTINCT user_name) … GROUP BY user_id', columns: ['user_id', 'names_for_user'], rows: [[1, 2], [2, 1]], mark: { rows: { 0: 'warn' } } }, { title: 'after DELETE … WHERE order_id = 103', columns: ['ravi_rows'], rows: [[0]], mark: { rows: { 0: 'del' } } }] },
          { caption: '<p><strong>Not 2NF</strong>: key <code>(order_id, product_id)</code>, but <code>product_name</code> depends on <code>product_id</code> alone, so "Laptop" repeats.</p>',
            tables: [{ title: 'order_item_bad', columns: ['order_id', 'product_id', 'product_name', 'quantity'], rows: [[1, 101, 'Laptop', 2], [2, 101, 'Laptop', 1], [2, 102, 'Mouse', 3]], mark: { cells: { '0,2': 'warn', '1,2': 'warn' } } }] },
          { caption: '<p><strong>2NF</strong>: the product fact lives once. Joining back gave <strong>0</strong> differing rows (both <code>EXCEPT</code> directions): lossless.</p>',
            tables: [{ title: 'product', columns: ['product_id', 'product_name'], rows: [[101, 'Laptop'], [102, 'Mouse']], mark: { rows: { 0: 'key', 1: 'key' } } }, { title: 'order_item', columns: ['order_id', 'product_id', 'quantity'], rows: [[1, 101, 2], [2, 101, 1], [2, 102, 3]] }, { title: 'rows differing after the join', columns: ['diff_rows'], rows: [[0]], mark: { rows: { 0: 'match' } } }] },
          { caption: '<p><strong>Not 3NF</strong>: <code>student_id → zip → city</code>. After updating one student\'s city, zip 90210 has two cities. Splitting out <code>location(zip PK, city)</code> stores each city once.</p>',
            tables: [{ title: 'SELECT zip, count(DISTINCT city) FROM student_bad GROUP BY zip', columns: ['zip', 'cities_for_zip'], rows: [['60601', 1], ['90210', 2]], mark: { rows: { 1: 'warn' } } }] }
        ]
      }
    },
    {
      id: 'bcnf',
      title: 'BCNF, and the dependency it can cost you',
      html: `
<p><dfn data-g="bcnf">Boyce–Codd normal form</dfn> (BCNF) is 3NF without the escape clause: for every non-trivial FD <code>X → Y</code>, <code>X</code> must be a superkey. The difference only shows when a table has overlapping candidate keys.</p>
<div class="callout"><span class="callout-title">Worked example: student, subject, professor (notes, DB p21, with the FDs stated)</span>
<p><code>enrolment(student, subject, professor)</code>. The rules: a student has one professor per subject (<code>{student, subject} → professor</code>), and each professor teaches one subject (<code>professor → subject</code>). The notes use the first FD without stating it. Candidate keys: <code>{student, subject}</code> and <code>{student, professor}</code>, so every column is prime.</p>
<ul>
<li><strong>3NF? Yes.</strong> <code>professor → subject</code> has a non-key left side, but <code>subject</code> is prime, so the escape clause allows it.</li>
<li><strong>BCNF? No.</strong> <code>professor</code> is not a superkey. The redundancy is real: PostgreSQL accepted <code>(103, 'Python', 'Dr. Smith')</code> although Dr. Smith already teaches Java, leaving him with 2 subjects.</li>
</ul>
<p>BCNF decomposition: <code>teaching(professor PK, subject)</code> and <code>taught_by(student, professor)</code>. It is lossless (the shared column <code>professor</code> is the key of <code>teaching</code>). But no table now holds both <code>student</code> and <code>subject</code>, so <code>{student, subject} → professor</code> <strong>cannot be enforced by a key</strong>. Both tables accepted Dr. Gray as a second Java professor for student 101; the original 3NF table rejected the same fact with <code>duplicate key value violates unique constraint "enrolment_pkey"</code>.</p></div>
<p>That is the textbook trade-off. A BCNF decomposition is always lossless but may not be <dfn data-g="dependency-preservation">dependency-preserving</dfn>. A 3NF decomposition can always be both. When BCNF would lose an important rule, staying in 3NF (and living with a little redundancy) or enforcing the rule with a trigger or application check are both reasonable.</p>`,
      widget: {
        type: 'tableviz',
        title: 'BCNF decomposition and the lost dependency (PostgreSQL 17)',
        frames: [
          { caption: '<p>The 3NF table. Its primary key <code>(student, subject)</code> enforces "one professor per subject per student".</p>',
            tables: [{ title: 'enrolment', columns: ['student', 'subject', 'professor'], rows: [[101, 'Java', 'Dr. Smith'], [101, 'Python', 'Dr. Brown'], [102, 'Java', 'Dr. Jones']] }] },
          { caption: '<p>Its weakness: <code>professor → subject</code> is not a key, so Dr. Smith could be given a second subject (we inserted, counted 2, and removed the row).</p>',
            tables: [{ title: 'SELECT professor, count(DISTINCT subject) … after inserting (103, Python, Dr. Smith)', columns: ['professor', 'subjects'], rows: [['Dr. Brown', 1], ['Dr. Jones', 1], ['Dr. Smith', 2]], mark: { rows: { 2: 'warn' } } }] },
          { caption: '<p>BCNF: <code>teaching</code> makes <code>professor → subject</code> a key, and <code>taught_by</code> keeps the pairs.</p>',
            tables: [{ title: 'teaching (PK professor)', columns: ['professor', 'subject'], rows: [['Dr. Brown', 'Python'], ['Dr. Jones', 'Java'], ['Dr. Smith', 'Java']], mark: { cells: { '0,0': 'key', '1,0': 'key', '2,0': 'key' } } }, { title: 'taught_by', columns: ['student', 'professor'], rows: [[101, 'Dr. Brown'], [101, 'Dr. Smith'], [102, 'Dr. Jones']] }] },
          { caption: '<p>The lost FD: after adding Dr. Gray (Java) and <code>taught_by (101, Dr. Gray)</code>, the join shows student 101 with <strong>two Java professors</strong>. The 3NF table refused this row.</p>',
            tables: [{ title: 'taught_by JOIN teaching USING (professor)', columns: ['student', 'subject', 'professor'], rows: [[101, 'Java', 'Dr. Gray'], [101, 'Java', 'Dr. Smith'], [101, 'Python', 'Dr. Brown'], [102, 'Java', 'Dr. Jones']], mark: { rows: { 0: 'warn', 1: 'warn' } } }] }
        ]
      }
    },
    {
      id: 'nf45',
      title: '4NF and 5NF: independent facts and join dependencies',
      html: `
<p><strong>4NF</strong> (Fagin, 1977) deals with a <dfn data-g="multivalued-dependency">multivalued dependency</dfn>: a student has a set of courses and, independently, a set of hobbies. Stored together, every course must be paired with every hobby, or the table implies a link that does not exist. Kent's rule: do not hold two or more independent multi-valued facts about an entity in one record.</p>
<div class="callout"><span class="callout-title">Worked example: 2 courses × 3 hobbies</span>
<p>Student S1 takes Math and Physics, and likes Painting, Hiking and Chess. Together: <strong>6</strong> rows. Split into <code>student_course</code> and <code>student_hobby</code>: <strong>2 + 3</strong> rows, and joining them on <code>student</code> gives back exactly 6. Adding the hobby Cycling is 1 row in the split design but 2 rows (one per course) in the combined one, which grew from 6 to 8 on PostgreSQL 17. Kent puts it generally: x courses and y hobbies cost x + y rows normalized, x·y rows combined.</p></div>
<p><strong>5NF</strong> covers a rarer case. Kent's example: agents represent companies, companies make products, agents sell products, and a rule says "if an agent sells a product and represents a company that makes it, the agent sells it for that company". Under that rule, <code>(agent, company, product)</code> can be rebuilt from its three two-column projections, but not from any two of them. A table is in 5NF when it cannot be rebuilt from smaller tables, except ones that share its key.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Data: (Smith, Ford, car), (Smith, Ford, truck), (Smith, GM, car), (Jones, Ford, car)</th><th scope="col">Rows (PostgreSQL 17)</th></tr></thead><tbody>
<tr><td>Original table</td><td>4</td></tr>
<tr><td>Join of two projections: (agent, company) ⋈ (company, product)</td><td>5: a spurious (Jones, Ford, truck)</td></tr>
<tr><td>Join of all three projections, adding (agent, product)</td><td>4: exactly the original</td></tr>
</tbody></table></div>
<p>Without such a cyclic rule, a 4NF table is already in 5NF. In practice 4NF problems (two independent lists in one table) are common; 5NF problems are rare.</p>`,
      widget: {
        type: 'tableviz',
        title: '4NF: independent multi-valued facts (PostgreSQL 17)',
        frames: [
          { caption: '<p>Courses and hobbies in one table: every combination must be present. 6 rows for 2 + 3 facts.</p>',
            tables: [{ title: 'student_interest', columns: ['student', 'course', 'hobby'], rows: [['S1', 'Math', 'Chess'], ['S1', 'Math', 'Hiking'], ['S1', 'Math', 'Painting'], ['S1', 'Physics', 'Chess'], ['S1', 'Physics', 'Hiking'], ['S1', 'Physics', 'Painting']] }] },
          { caption: '<p>4NF: two tables, 2 + 3 rows. <code>student_course JOIN student_hobby USING (student)</code> returned 6 rows, so nothing is lost.</p>',
            tables: [{ title: 'student_course', columns: ['student', 'course'], rows: [['S1', 'Math'], ['S1', 'Physics']] }, { title: 'student_hobby', columns: ['student', 'hobby'], rows: [['S1', 'Chess'], ['S1', 'Hiking'], ['S1', 'Painting']] }] },
          { caption: '<p>Adding the hobby Cycling: 1 new row in <code>student_hobby</code>; 2 new rows in the combined table (6 → 8).</p>',
            tables: [{ title: 'student_hobby', columns: ['student', 'hobby'], rows: [['S1', 'Chess'], ['S1', 'Hiking'], ['S1', 'Painting'], ['S1', 'Cycling']], mark: { rows: { 3: 'add' } } }, { title: 'SELECT count(*) FROM student_interest (after)', columns: ['rows_combined_after'], rows: [[8]], mark: { rows: { 0: 'warn' } } }] }
        ]
      }
    },
    {
      id: 'denormalize',
      title: 'When to denormalize, and how to keep the copy honest',
      html: `
<p>To <dfn data-g="denormalization">denormalize</dfn> is to store a fact again on purpose, usually a join or an aggregate, so a hot read path needs fewer joins. Kent is explicit that there is "no obligation to fully normalize" when real performance needs say otherwise. The cost is the anomalies from the first section, so a denormalized copy needs an owner and a refresh rule.</p>
<p>Reasonable reasons: a read path that runs thousands of times a second and always joins the same tables; reporting aggregates over millions of rows; a search or cache model in another store. Common forms:</p>
<ul>
<li><strong>Materialized view</strong> (PostgreSQL): stores the query result like a table; reads are fast; data is as old as the last <code>REFRESH</code>.</li>
<li><strong>Read model / CQRS</strong>: a separate table or store updated from events (covered in 16.3).</li>
<li><strong>A copied column</strong> (an order keeps the price at purchase time). This is often not redundancy at all: "price then" is a different fact from "price now".</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: a materialized view goes stale</span>
<pre><code class="language-sql">CREATE MATERIALIZED VIEW user_totals AS
  SELECT user_id, count(*) AS n, sum(amount) AS total FROM orders GROUP BY user_id;
INSERT INTO orders VALUES (4, 2, 1200);
SELECT * FROM user_totals;   -- user 2: n = 1, total = 500     (stale)
REFRESH MATERIALIZED VIEW user_totals;
SELECT * FROM user_totals;   -- user 2: n = 2, total = 1700</code></pre>
<p>PostgreSQL never updates a materialized view by itself. Its docs frame the trade-off as fast access versus data that "is not always current".</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li>Calling a table with atomic but repeated values "unnormalized" (notes, DB p18). Name the real violation: partial or transitive dependency.</li>
<li>Defining 2NF as "only for composite keys" (notes, DB p19).</li>
<li>Using the informal 3NF definition, then being surprised by BCNF (notes, DB p20–21).</li>
<li>Decomposing to BCNF without checking which FDs can no longer be enforced (notes, DB p21).</li>
<li>Normalizing a read-heavy path into seven joins and never measuring, or denormalizing with no plan to keep the copy correct.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: closure algorithm, why 3NF testing is hard, JSON columns</summary><div>
<p><strong>Finding keys mechanically.</strong> Compute the closure of every column subset, smallest first, and keep the subsets whose closure is all columns and that contain no smaller key. Columns that never appear on any FD right side must be in every key, which prunes the search. The exercises below were checked this way with a small script.</p>
<p><strong>Complexity.</strong> The Silberschatz slides note that testing whether a relation is in 3NF is NP-hard, because it needs the candidate keys. Testing BCNF only needs the closure of each FD's left side.</p>
<p><strong>JSON columns vs 1NF.</strong> A <code>jsonb</code> array of phone numbers is a repeating group in disguise. It is fine when the application always reads and writes the list as a whole. When you filter by an element, need an FK to it, or update one element at a time, a child table is simpler; PostgreSQL can index inside <code>jsonb</code> with GIN (lesson 10.8), but constraints cannot reach into it.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"What is the difference between 3NF and BCNF?" BCNF demands that every determinant be a superkey; 3NF also allows FDs whose right side is prime. Give the student/subject/professor example and the lost dependency.</li>
<li>"Your read path joins 7 tables at 5,000 requests per second. Would you denormalize?" Measure first (lesson 10.9). If the joins really dominate, add a read model or materialized view, decide how stale it may be, who refreshes it (trigger, event, schedule), and how you detect drift.</li>
<li>"Is a lossless decomposition always dependency-preserving?" No; BCNF decompositions may lose FDs, while a 3NF decomposition can always keep both properties.</li></ul></aside>`,
      widget: {
        type: 'decision',
        title: 'Should this read path be denormalized?',
        start: 'q1',
        nodes: {
          q1: { q: 'Have you measured that the joins (not missing indexes or N+1 queries) dominate the cost?', options: [{ label: 'Yes, measured', next: 'q2' }, { label: 'No, not yet', result: 'measure' }] },
          q2: { q: 'May readers see data that is seconds or minutes old?', options: [{ label: 'Yes', next: 'q3' }, { label: 'No, must be current', result: 'trigger' }] },
          q3: { q: 'Is the copy an aggregate or report over many rows?', options: [{ label: 'Yes', result: 'matview' }, { label: 'No, it is per-entity data for an API or search', result: 'readmodel' }] }
        },
        results: {
          measure: { title: 'Stay normalized and measure', html: '<p>Run <code>EXPLAIN ANALYZE</code> (lesson 10.9), check indexes on join and FK columns (lessons 10.1 and 10.8), and look for N+1 query patterns (lesson 12.5). Most "the joins are slow" problems are index or query-shape problems.</p>' },
          trigger: { title: 'Keep the copy inside the same transaction', html: '<p>Update the redundant column in the same transaction as the source, with a trigger or in one service method, so readers never see them disagree. It costs write latency and couples the tables; keep it small.</p>' },
          matview: { title: 'Materialized view or summary table', html: '<p>Store the aggregate and refresh it on a schedule (<code>REFRESH MATERIALIZED VIEW</code>). Document the staleness, and monitor the refresh job; a silently failed refresh serves old numbers forever.</p>' },
          readmodel: { title: 'Read model fed by events', html: '<p>Keep the normalized tables as the source of truth and maintain a denormalized read model (table, cache or search index) from change events. Plan for replays and drift checks; consistency is eventual.</p>' }
        }
      }
    }
  ],
  takeaways: [
    'Normalization stores each fact once, removing update, insert and delete anomalies; the price is joins at read time.',
    'A functional dependency X → Y is a business rule; closures of FDs give the candidate keys.',
    '1NF: one value per cell. 2NF: no partial dependency on a candidate key. 3NF: no transitive dependency (or, formally, the right side is prime). BCNF: every determinant is a superkey.',
    'The notes\' "unnormalized" order table is already 1NF; its problem is a 2NF/3NF dependency.',
    'BCNF decompositions are lossless but can lose an FD (student 101 got two Java professors); 3NF can always keep both.',
    '4NF splits independent lists (2 × 3 = 6 rows become 2 + 3). 5NF concerns tables rebuildable only from three or more projections.',
    'Denormalize deliberately, after measuring, with a defined refresh rule: a materialized view stays stale until <code>REFRESH</code>.'
  ],
  quiz: [
    { id: 'q1', type: 'tf', prompt: 'The notes\' table <code>(user_id, user_name, order_id, product, price)</code>, with one value per cell, is unnormalized (not even 1NF).', answer: false,
      explain: '<p>False. Every cell holds one atomic value and there are no repeating groups, so it is 1NF. Its defect is that <code>user_name</code> depends on <code>user_id</code> rather than the key <code>order_id</code>, which causes the update and delete anomalies we reproduced.</p>' },
    { id: 'q2', type: 'mcq', prompt: '<code>order_item(order_id, product_id, product_name, quantity)</code> has key <code>(order_id, product_id)</code>. Which normal form does it break first?',
      choices: ['1NF', '2NF', '3NF but not 2NF', 'BCNF only'], answer: 1,
      explain: '<p><code>product_name</code> depends on <code>product_id</code>, only part of the key: a partial dependency, which 2NF forbids. Moving it into <code>product</code> fixes it, and the join gave back the original rows exactly.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'In <code>student(student_id PK, name, zip, city)</code> with <code>zip → city</code>, what is the problem called?',
      choices: ['A partial dependency', 'A transitive dependency', 'A multivalued dependency', 'A repeating group'], answer: 1,
      explain: '<p><code>student_id → zip → city</code>: city depends on the key only through a non-key column. That violates 3NF. On our run, one partial update left zip 90210 with two cities.</p>' },
    { id: 'q4', type: 'mcq', prompt: '<code>enrolment(student, subject, professor)</code> with <code>{student, subject} → professor</code> and <code>professor → subject</code>. What is its highest normal form among 3NF and BCNF?',
      choices: ['Below 3NF', '3NF but not BCNF', 'BCNF', '4NF'], answer: 1,
      explain: '<p>Candidate keys are <code>{student, subject}</code> and <code>{student, professor}</code>, so <code>subject</code> is prime and 3NF allows <code>professor → subject</code>. BCNF does not, because <code>professor</code> is not a superkey.</p>' },
    { id: 'q5', type: 'tf', prompt: 'A BCNF decomposition is always lossless, but it may not preserve every functional dependency.', answer: true,
      explain: '<p>True. Splitting <code>enrolment</code> into <code>teaching</code> and <code>taught_by</code> loses <code>{student, subject} → professor</code>: PostgreSQL then accepted a second Java professor for student 101, which the original key had rejected.</p>' },
    { id: 'q6', type: 'fill', prompt: 'A student has 2 courses and 3 independent hobbies, all stored in one <code>(student, course, hobby)</code> table. How many rows does that student need?',
      answer: '6', accept: ['six'],
      explain: '<p>Every course must be paired with every hobby: 2 × 3 = 6 rows (our run returned 6). In 4NF the same facts take 2 + 3 = 5 rows in two tables.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'Which statement about 3NF decomposition is true?',
      choices: ['It may lose information', 'A lossless, dependency-preserving 3NF decomposition always exists', 'Every 3NF table is also in BCNF', 'It removes multivalued dependencies'], answer: 1,
      explain: '<p>The textbook result: 3NF can always be reached losslessly while preserving dependencies. BCNF can always be reached losslessly, but sometimes only by giving up a dependency.</p>' },
    { id: 'q8', type: 'scenario', stem: '<p>A product owner asks to add <code>phone2</code> and <code>phone3</code> columns to <code>users</code> "because some customers have three numbers".</p>',
      prompt: 'What do you propose?',
      choices: ['Add the two columns; nullable columns cost nothing', 'Store all numbers comma-separated in <code>phone</code>', 'A child table <code>user_phone(user_id, phone)</code> with one row per number', 'A second <code>users</code> table for customers with several numbers'], answer: 2,
      explain: '<p>phone1/phone2/phone3 is a repeating group (a 1NF problem): the fourth number needs a schema change, and searching needs three predicates. A comma list is worse (no index, no constraint). A child table handles any count and makes "who owns 8888?" a plain indexed lookup.</p>' },
    { id: 'q9', type: 'scenario', stem: '<p>A dashboard reads <code>user_totals</code>, a PostgreSQL materialized view of order sums. A user places a new order and complains the dashboard still shows the old total.</p>',
      prompt: 'What explains it?',
      choices: ['The order transaction has not committed yet', 'Materialized views are not updated automatically; it shows the data as of the last <code>REFRESH MATERIALIZED VIEW</code>', 'The view caches only the first 100 rows', 'Materialized views are refreshed only on server restart'], answer: 1,
      explain: '<p>We saw exactly this: after inserting an order for user 2, the view still said total 500 until <code>REFRESH MATERIALIZED VIEW</code>, then 1700. Denormalized copies need an explicit refresh rule and agreed staleness.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'Kent\'s agent/company/product rows: (Smith, Ford, car), (Smith, Ford, truck), (Smith, GM, car), (Jones, Ford, car). Joining just <code>(agent, company)</code> with <code>(company, product)</code> gives 5 rows. Which row is spurious?',
      choices: ['(Smith, GM, truck)', '(Jones, Ford, truck)', '(Jones, GM, car)', '(Smith, Ford, car)'], answer: 1,
      explain: '<p>Jones represents Ford and Ford makes trucks, so the two-way join invents (Jones, Ford, truck). Adding the third projection <code>(agent, product)</code> removes it: the three-way join returned exactly the 4 original rows.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Three anomalies normalization prevents?', back: 'Update (some copies changed, some not), delete (losing an unrelated fact), insert (cannot record a fact without another).' },
    { id: 'f2', front: '1NF?', back: 'One atomic value per cell; no repeating groups (no comma lists, no phone1/phone2/phone3).' },
    { id: 'f3', front: '2NF?', back: '1NF, and no non-prime column depends on part of a candidate key (no partial dependency).' },
    { id: 'f4', front: '3NF (formal)?', back: 'For every non-trivial FD X → Y: X is a superkey, or every column of Y − X is prime (part of some candidate key).' },
    { id: 'f5', front: 'BCNF?', back: 'For every non-trivial FD X → Y, X is a superkey. 3NF without the "prime" escape clause.' },
    { id: 'f6', front: 'Lossless vs dependency-preserving?', back: 'Lossless: joining the parts gives back exactly the original rows. Dependency-preserving: every FD can still be checked within one part. BCNF guarantees the first only; 3NF can always have both.' },
    { id: 'f7', front: '4NF?', back: 'BCNF with no non-trivial multivalued dependencies: do not store independent lists (courses, hobbies) in one table.' },
    { id: 'f8', front: '5NF?', back: 'The table cannot be rebuilt from smaller tables unless they share its key. Matters only with cyclic rules like Kent\'s agent/company/product.' },
    { id: 'f9', front: 'Attribute closure X⁺?', back: 'Start with X; repeatedly add the right side of any FD whose left side is inside; stop when nothing changes. X is a superkey if X⁺ is all columns.' },
    { id: 'f10', front: 'Denormalize when?', back: 'After measuring a hot read path. Choose a form (same-transaction copy, materialized view, event-fed read model) and a refresh and drift-check plan.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Find the keys.</strong> <code>R(A, B, C, D)</code> with FDs <code>AB → C</code>, <code>C → D</code>, <code>D → A</code>. List every candidate key, then say whether R is in 3NF and in BCNF.</p>',
      hint: '<p>B appears on no right side, so it is in every key. Try the closures of AB, BC and BD.</p>',
      solution: '<p>Closures: AB → C → D, so AB⁺ = ABCD. BC: C → D → A, so BC⁺ = ABCD. BD: D → A, then AB → C, so BD⁺ = ABCD. B alone gives only B. Candidate keys: <strong>{A,B}, {B,C}, {B,D}</strong>. Every column is prime, so R is in <strong>3NF</strong>. It is <strong>not BCNF</strong>: C → D and D → A have left sides that are not superkeys. (Checked with an attribute-closure script.)</p>' },
    { id: 'e2',
      prompt: '<p><strong>Decompose to BCNF and spot the lost FD.</strong> Decompose R from e1 into BCNF tables. Is your decomposition lossless? Which FD can no longer be enforced inside a single table?</p>',
      hint: '<p>Split off a violating FD into its own table (X with its closure), and repeat on what is left.</p>',
      solution: '<p>Split on D → A: <code>(D, A)</code> and <code>(B, C, D)</code>. In <code>(B, C, D)</code>, C → D still violates BCNF, so split again: <code>(C, D)</code> and <code>(B, C)</code>. Result: <strong>(D, A), (C, D), (B, C)</strong>, each in BCNF. Lossless, because each join step shares a key of one side (D is the key of (D, A); C is the key of (C, D, A)). C → D and D → A are preserved, but <strong>AB → C is lost</strong>: no table contains A, B and C together. This is the same shape as student/subject/professor.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Database_29Dec25.pdf', pages: '18–22', note: 'normalization 1NF–4NF; corrected (unnormalized label, 2NF note, 3NF vs BCNF definitions, unstated FD, dependency preservation)' },
    { kind: 'web', title: 'A Simple Guide to Five Normal Forms in Relational Database Theory (Kent, CACM 26(2), 1983)', publisher: 'bkent.net', url: 'https://www.bkent.net/Doc/simple5.htm', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Database System Concepts, ch. 7 slides: functional dependencies, BCNF, 3NF, decomposition', publisher: 'Silberschatz, Korth, Sudarshan (Purdue CS348 mirror)', url: 'https://www.cs.purdue.edu/homes/aref/Spring2019CS348/slides/2019-ch7-DatabaseDesign-NormalizationTheory.pdf', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Fagin, Multivalued Dependencies and a New Normal Form for Relational Databases (ACM TODS 2(3), 1977)', publisher: 'ACM (DOI, bibliographic only)', url: 'https://www.doi.org/10.1145/320557.320571', retrieved: '2026-12-02' },
    { kind: 'web', title: 'PostgreSQL docs: Materialized Views', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/rules-materializedviews.html', retrieved: '2026-12-10' },
    { kind: 'note', title: 'Verified by running', note: 'Every table, count and error message was produced on 2026-12-10 by PostgreSQL 17.11 (postgres:17-alpine) in a disposable Podman container. Candidate keys, NF checks and the BCNF decomposition in the exercises were checked with an attribute-closure script (Node.js).' }
  ]
});
})();
