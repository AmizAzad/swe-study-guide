/* Lesson 10.1 — Relational model & keys (super, candidate, primary, alternate, foreign, surrogate).
   Facts: PostgreSQL docs (constraints, identity columns, PG 18 release notes), MySQL 8.4 manual (FOREIGN KEY
   constraints, CREATE INDEX, clustered indexes), Microsoft Learn (unique constraints), RFC 9562, Silberschatz
   ch. 7 slides; all from phase-2 research (retrieved 2026-12-02).
   Every output below came from runs on 2026-12-10: PostgreSQL 17.11 (postgres:17-alpine) and MySQL 8.4.13
   (mysql:8.4) in disposable Podman containers. Scripts: scratchpad verify/g10a/10.1 and verify/g10a/mysql.sql.
   The employee rows are the notes' DB p1 table with the e-mail domains changed to example.com. */
(function () {
  var COLS = ['id', 'name', 'gender', 'city', 'email', 'dep_id'];
  var EMP = [
    [1, 'Ajay', 'M', 'Delhi', 'ajay@example.com', 1],
    [2, 'Vijay', 'M', 'Mumbai', 'vijay@example.com', 2],
    [3, 'Radhika', 'F', 'Bhopal', 'radhika@example.com', 1],
    [4, 'Shikha', 'F', 'Jaipur', 'shikha@example.com', 2],
    [5, 'Hritik', 'M', 'Jaipur', 'hritik@example.com', 2]
  ];
  /* mark the given column indexes in every row with the given mark */
  function cellsFor(colIdx, rows, mark) {
    var m = {};
    rows.forEach(function (r) { colIdx.forEach(function (c) { m[r + ',' + c] = mark; }); });
    return m;
  }
  var ALL = [0, 1, 2, 3, 4];

LP.registerLesson({
  id: '10.1',
  title: 'Relational model & keys: super, candidate, primary, alternate, foreign, surrogate',
  objectives: [
    'Define superkey, candidate key, primary key, alternate key, foreign key and surrogate key precisely.',
    'Decide whether a column set is a superkey or a candidate key, using the business rules rather than today\'s rows.',
    'Predict how UNIQUE treats NULLs in PostgreSQL, MySQL and SQL Server.',
    'Show that a foreign key may reference any UNIQUE key, not only the primary key, and pick a referential action.',
    'Index foreign-key columns where the engine does not, and choose between identity, UUIDv4 and UUIDv7 keys.'
  ],
  sections: [
    {
      id: 'model',
      title: 'Tables, rows and the rules behind them',
      html: `
<p>Codd's relational model (1970) stores data as <dfn data-g="relation">relations</dfn>: a relation is a set of rows (tuples), and every row has the same named columns (attributes). In SQL a relation is a table. Two rules from the model matter for this lesson:</p>
<ul>
<li>A relation is a <em>set</em>, so no two rows are identical. SQL tables are looser: they allow duplicate rows unless you declare a key. PostgreSQL does not even force a table to have a primary key.</li>
<li>Rows are found by their <em>values</em>, not by position or pointer. A key is the set of values that picks out exactly one row.</li>
</ul>
<p>Think of a key as a promise about <strong>every row the table may ever hold</strong>, not an observation about the rows it holds today. The database keeps the promise by rejecting rows that would break it.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Keys come from the business rules ("two employees never share an e-mail address"), written down as constraints. Querying the current data can prove a column set is <em>not</em> a key (two rows share values), but it can never prove that it <em>is</em> one.</p></aside>`
    },
    {
      id: 'superkeys',
      title: 'Superkeys and candidate keys',
      html: `
<p>A <dfn data-g="superkey">superkey</dfn> is a set of columns whose values determine the whole row: no two legal rows agree on all of them. The notes call it "a single key or a group of multiple keys" (DB p1); the precise wording is "a set of attributes".
A <dfn data-g="candidate-key">candidate key</dfn> is a <em>minimal</em> superkey: remove any column and it stops being a superkey.</p>
<p>Use the notes' employee table (DB p1). Our business rules: <code>id</code> is unique, and every employee has a unique e-mail address.</p>
<ul>
<li><code>{id}</code> is a superkey, and it is minimal (one column), so it is a candidate key.</li>
<li><code>{id, name}</code> is a superkey, because it contains <code>id</code>. It is not minimal: drop <code>name</code> and it still works. So it is not a candidate key.</li>
<li><code>{email}</code> is a candidate key <em>only if</em> it is UNIQUE <strong>and</strong> NOT NULL. A UNIQUE column that allows NULLs can hold many rows with no e-mail, as the next section shows.</li>
<li><code>{city}</code> is not a superkey: Shikha and Hritik both live in Jaipur.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: unique today is not a key</span>
<p>We counted distinct values for every one of the 63 non-empty column sets of the five rows on PostgreSQL 17. <strong>58 of the 63</strong> happen to be unique in these five rows. Only <code>{city}</code>, <code>{gender}</code>, <code>{dep_id}</code>, <code>{city, dep_id}</code> and <code>{gender, dep_id}</code> have repeats.</p>
<pre><code class="language-sql">SELECT count(*) AS rows_total,
       count(DISTINCT city) AS distinct_city,
       count(DISTINCT (city, gender)) AS distinct_city_gender
FROM employee;
--  rows_total | distinct_city | distinct_city_gender
--           5 |             4 |                    5</code></pre>
<p>So <code>{gender, city}</code> is unique in the data. It is still not a key: no rule stops the company from hiring a second woman in Jaipur. The minimal sets that are unique in these rows are <code>{id}</code>, <code>{name}</code>, <code>{email}</code> and <code>{gender, city}</code>. Only <code>{id}</code> and <code>{email}</code> are backed by rules, so only they are candidate keys.</p></div>
<p>Step through the key explorer below. Every table and count in it is real output from PostgreSQL 17.</p>`,
      widget: {
        type: 'tableviz',
        title: 'Key explorer: employee (notes, DB p1)',
        intro: '<p>Each step tests one column set. Highlighted cells are the columns under test; rows marked <em>check</em> share values, which rules the set out.</p>',
        frames: [
          { caption: '<p>The five employees. The business rules say <code>id</code> and <code>email</code> are unique and that <code>dep_id</code> refers to a department.</p>',
            tables: [{ title: 'employee', columns: COLS, rows: EMP }] },
          { caption: '<p><code>{city}</code>: rows 4 and 5 share <em>Jaipur</em> (4 distinct values in 5 rows). <strong>Not a superkey.</strong> One counter-example is enough.</p>',
            tables: [{ title: 'employee: testing {city}', columns: COLS, rows: EMP, mark: { rows: { 3: 'warn', 4: 'warn' }, cells: cellsFor([3], ALL, 'key') } }] },
          { caption: '<p><code>{id}</code>: unique by rule (the primary key). One column, so it is minimal: a <strong>candidate key</strong>, and the one chosen as primary key.</p>',
            tables: [{ title: 'employee: testing {id}', columns: COLS, rows: EMP, mark: { cells: cellsFor([0], ALL, 'key') } }] },
          { caption: '<p><code>{id, name}</code>: unique, because it contains <code>id</code>. A <strong>superkey but not a candidate key</strong>: <code>name</code> adds nothing.</p>',
            tables: [{ title: 'employee: testing {id, name}', columns: COLS, rows: EMP, mark: { cells: cellsFor([0, 1], ALL, 'key') } }] },
          { caption: '<p><code>{gender, city}</code>: 5 distinct pairs in 5 rows, so it is unique <em>today</em>. No rule backs it, so it is <strong>not a key</strong>. The next hire could be another woman in Jaipur.</p>',
            tables: [{ title: 'employee: testing {gender, city}', columns: COLS, rows: EMP, mark: { cells: cellsFor([2, 3], ALL, 'warn') } }] },
          { caption: '<p><code>{email}</code> declared <code>UNIQUE</code> but nullable. PostgreSQL 17 accepted two new rows with no e-mail; a duplicate non-NULL e-mail was rejected (<code>duplicate key value violates unique constraint "employee_email_key"</code>). Add <code>NOT NULL</code> and <code>{email}</code> becomes a true candidate key, the <strong>alternate key</strong>.</p>',
            tables: [{ title: 'employee after two inserts', columns: COLS,
              rows: EMP.concat([[6, 'Meena', 'F', 'Pune', null, 1], [7, 'Arjun', 'M', 'Pune', null, 2]]),
              mark: { rows: { 5: 'add', 6: 'add' }, cells: { '5,4': 'null', '6,4': 'null' } } }] },
          { caption: '<p>The count that proves a set is <em>not</em> a key, and cannot prove that one is. Only a constraint can do that.</p>',
            tables: [{ title: 'SELECT count(*), count(DISTINCT …) FROM employee (PostgreSQL 17)', columns: ['rows_total', 'distinct_city', 'distinct_city_gender', 'distinct_name', 'distinct_id_name'], rows: [[5, 4, 5, 5, 5]], mark: { cells: { '0,1': 'warn' } } }] }
        ]
      }
    },
    {
      id: 'primary',
      title: 'Primary, alternate and composite keys; UNIQUE and NULL',
      html: `
<p>The <dfn data-g="primary-key">primary key</dfn> is the candidate key you pick to identify rows. In SQL it means <strong>UNIQUE + NOT NULL</strong>, and a table has at most one. PostgreSQL builds a unique B-tree index for it automatically. The candidate keys you did not pick are <dfn data-g="alternate-key">alternate keys</dfn>; declare them as <code>UNIQUE NOT NULL</code> so the database keeps the promise. A key with more than one column is a <dfn data-g="composite-key">composite key</dfn>, such as <code>PRIMARY KEY (order_id, product_id)</code>.</p>
<pre><code class="language-sql">INSERT INTO employee VALUES (NULL,'Nobody','M','Delhi','nobody@example.com',1);
-- ERROR:  null value in column "id" of relation "employee" violates not-null constraint
INSERT INTO employee VALUES (1,'Dup','M','Delhi','dup@example.com',1);
-- ERROR:  duplicate key value violates unique constraint "employee_pkey"</code></pre>
<p><strong>UNIQUE and NULL differ by engine.</strong> NULL means "unknown", and the SQL standard leaves it to each product whether two unknowns clash in a UNIQUE column:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Engine</th><th scope="col">Rows with NULL in a UNIQUE column</th><th scope="col">How we know</th></tr></thead><tbody>
<tr><td>PostgreSQL (default)</td><td>any number</td><td>ran on 17.11: two NULL e-mails accepted</td></tr>
<tr><td>PostgreSQL 15+ with <code>UNIQUE NULLS NOT DISTINCT</code></td><td>one</td><td>ran on 17.11: second NULL rejected, <code>Key (email)=(null) already exists</code></td></tr>
<tr><td>MySQL 8.4 (InnoDB)</td><td>any number</td><td>ran on 8.4.13: two NULL e-mails accepted</td></tr>
<tr><td>SQL Server</td><td>one</td><td>Microsoft documentation (not run here)</td></tr>
</tbody></table></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: "UNIQUE means no duplicates, so it is a key"</span>
<p>A nullable UNIQUE column can hold any number of NULL rows in PostgreSQL and MySQL. Code that looks up "the user with this e-mail" must cope with users who have none, and the column is not a candidate key until it is also <code>NOT NULL</code>. The notes' claim that "every table must have at least one candidate key" (DB p1) is true of the relational model, not of SQL tables without constraints.</p></aside>`
    },
    {
      id: 'foreign',
      title: 'Foreign keys: any UNIQUE key, plus referential actions',
      html: `
<p>A <dfn data-g="foreign-key">foreign key</dfn> (FK) is a column set in a child table whose values must match a row in a parent table, or be NULL. That rule is <dfn data-g="referential-integrity">referential integrity</dfn>. The notes say an FK "is a Primary key in its parent table" (DB p2). That is too narrow: <strong>an FK may reference the primary key or any UNIQUE constraint</strong> (PostgreSQL also accepts a non-partial unique index).</p>
<div class="callout"><span class="callout-title">Worked example: an FK to a UNIQUE column</span>
<p><code>department</code> has <code>id</code> as its primary key and a second key, <code>code UNIQUE NOT NULL</code>. A <code>project</code> table can reference the code:</p>
<pre><code class="language-sql">CREATE TABLE department (id int PRIMARY KEY, code text NOT NULL UNIQUE, name text NOT NULL, location text);
CREATE TABLE project (id int PRIMARY KEY, title text NOT NULL,
                      dep_code text REFERENCES department(code));
INSERT INTO project VALUES (10,'Brand refresh','MKT');   -- INSERT 0 1
INSERT INTO project VALUES (11,'Audit','HR');
-- ERROR:  insert or update on table "project" violates foreign key constraint "project_dep_code_fkey"
-- DETAIL:  Key (dep_code)=(HR) is not present in table "department".</code></pre>
<p>What an FK may <em>not</em> reference is a column with no unique constraint. Both engines refuse it:</p>
<pre><code class="language-sql">CREATE TABLE visit (id int PRIMARY KEY, city text REFERENCES employee(city));
-- PostgreSQL 17: ERROR:  there is no unique constraint matching given keys for referenced table "employee"
-- MySQL 8.4:     ERROR 6125 (HY000): Failed to add the foreign key constraint.
--                Missing unique key for constraint 'visit_ibfk_1' in the referenced table 'employee'</code></pre></div>
<p><strong>Referential actions</strong> say what happens to child rows when a parent row is deleted or its key is updated. A <dfn data-g="referential-action">referential action</dfn> is one of:</p>
<ul>
<li><code>NO ACTION</code> (the default): the delete fails if children still point at the row. In PostgreSQL the check can be deferred to the end of the statement or transaction.</li>
<li><code>RESTRICT</code>: also fails, but immediately; it cannot be deferred.</li>
<li><code>CASCADE</code>: delete (or update) the child rows too.</li>
<li><code>SET NULL</code> / <code>SET DEFAULT</code>: set the child's FK column to NULL or its default. InnoDB rejects <code>SET DEFAULT</code>.</li>
</ul>
<p>The tables below are real PostgreSQL 17 results of <code>DELETE FROM department WHERE id = 1</code> under each action.</p>`,
      widget: {
        type: 'tableviz',
        title: 'DELETE FROM department WHERE id = 1, under each referential action',
        frames: [
          { caption: '<p>Before. Ajay and Radhika work in department 1.</p>',
            tables: [
              { title: 'department', columns: ['id', 'name'], rows: [[1, 'Marketing'], [2, 'Finance']], mark: { rows: { 0: 'key' } } },
              { title: 'employee', columns: ['id', 'name', 'dep_id'], rows: [[1, 'Ajay', 1], [2, 'Vijay', 2], [3, 'Radhika', 1]] }] },
          { caption: '<p><strong>NO ACTION</strong> (default): <code>ERROR: update or delete on table "department" violates foreign key constraint "employee_dep_id_fkey" on table "employee"</code>, <code>Key (id)=(1) is still referenced</code>. Nothing changes.</p>',
            tables: [
              { title: 'department (unchanged)', columns: ['id', 'name'], rows: [[1, 'Marketing'], [2, 'Finance']], mark: { rows: { 0: 'warn' } } },
              { title: 'employee (unchanged)', columns: ['id', 'name', 'dep_id'], rows: [[1, 'Ajay', 1], [2, 'Vijay', 2], [3, 'Radhika', 1]], mark: { cells: { '0,2': 'warn', '2,2': 'warn' } } }] },
          { caption: '<p><strong>ON DELETE CASCADE</strong>: the department and both of its employees are deleted. After the delete, <code>SELECT * FROM emp_cascade</code> returned only Vijay.</p>',
            tables: [
              { title: 'department', columns: ['id', 'name'], rows: [[1, 'Marketing'], [2, 'Finance']], mark: { rows: { 0: 'del' } } },
              { title: 'employee', columns: ['id', 'name', 'dep_id'], rows: [[1, 'Ajay', 1], [2, 'Vijay', 2], [3, 'Radhika', 1]], mark: { rows: { 0: 'del', 2: 'del' } } }] },
          { caption: '<p><strong>ON DELETE SET NULL</strong>: the employees stay, without a department.</p>',
            tables: [
              { title: 'department', columns: ['id', 'name'], rows: [[1, 'Marketing'], [2, 'Finance']], mark: { rows: { 0: 'del' } } },
              { title: 'employee', columns: ['id', 'name', 'dep_id'], rows: [[1, 'Ajay', null], [2, 'Vijay', 2], [3, 'Radhika', null]], mark: { cells: { '0,2': 'null', '2,2': 'null' } } }] }
        ]
      }
    },
    {
      id: 'fk-index',
      title: 'Index your foreign keys (PostgreSQL will not do it for you)',
      html: `
<p>A delete or key update on the parent must check the child table for matching rows. Without an index on the child's FK column, that check scans the whole child table, once per parent row.
MySQL creates an index on the referencing columns automatically if there is none. PostgreSQL does not:</p>
<pre><code class="language-sql">-- PostgreSQL 17, after CREATE TABLE employee (... email text UNIQUE, dep_id int REFERENCES department(id))
SELECT indexname FROM pg_indexes WHERE tablename = 'employee';
--  employee_email_key
--  employee_pkey                 (no index on dep_id)

-- MySQL 8.4, same table
SELECT INDEX_NAME, COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_NAME = 'employee';
--  dep_id   | dep_id            (created by the FK)
--  email    | email
--  PRIMARY  | id

CREATE INDEX employee_dep_id_idx ON employee (dep_id);   -- the PostgreSQL fix</code></pre>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: the notes' foreign-key claims (DB p2)</span>
<ul>
<li><strong>"A foreign key is an attribute which is a primary key in its parent table."</strong> It may reference any UNIQUE key, as the <code>dep_code → department(code)</code> example shows.</li>
<li><strong>"…thereby ensuring normalization."</strong> An FK enforces referential integrity: child values must exist in the parent. Normal forms are about functional dependencies (lesson 10.4). A badly normalized schema can be full of FKs.</li>
<li><strong>"Ater table Employee Add Primary Key(Id);"</strong> is a typo for <code>ALTER TABLE</code>, and fails as written.</li>
</ul></aside>`
    },
    {
      id: 'surrogate',
      title: 'Natural vs surrogate keys; identity and UUIDs',
      html: `
<p>A <dfn data-g="natural-key">natural key</dfn> comes from the business (an e-mail, an ISBN, a country code). A <dfn data-g="surrogate-key">surrogate key</dfn> is a meaningless value the system generates, such as 1, 2, 3 or a UUID. The notes say surrogate keys suit "data warehouses" and are "never used for any business logic" (DB p3). In practice they are the normal choice for OLTP tables too, and JPA's <code>@GeneratedValue</code> (lesson 12.2) assumes them.</p>
<div class="table-scroll"><table><thead><tr><th scope="col"></th><th scope="col">Natural key</th><th scope="col">Surrogate key</th></tr></thead><tbody>
<tr><td>Meaning</td><td>Readable; detects real-world duplicates</td><td>None; stable forever</td></tr>
<tr><td>Change</td><td>Can change (people change e-mail), and every FK must follow</td><td>Never changes</td></tr>
<tr><td>Size</td><td>Often long or composite</td><td>4–16 bytes</td></tr>
<tr><td>Catch</td><td>—</td><td>Keep a <code>UNIQUE</code> on the natural key, or duplicates slip in with different ids</td></tr>
</tbody></table></div>
<p><strong>Identity columns</strong> are the SQL-standard way to generate numbers. An <dfn data-g="identity-column">identity column</dfn> draws values from an implicit sequence. It does not make the column unique by itself, so pair it with <code>PRIMARY KEY</code>:</p>
<pre><code class="language-sql">CREATE TABLE ticket (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ref   uuid DEFAULT gen_random_uuid() UNIQUE,
  title text);
INSERT INTO ticket(title) VALUES ('first'),('second');        -- ids 1 and 2; both refs are version 4
INSERT INTO ticket(id, title) VALUES (100,'manual id');
-- ERROR:  cannot insert a non-DEFAULT value into column "id"
-- HINT:  Use OVERRIDING SYSTEM VALUE to override.</code></pre>
<p><strong>UUIDs as keys.</strong> <code>gen_random_uuid()</code> produces version 4 UUIDs (the version digit in our two rows was <code>4</code>). They need no coordination between servers, but they are random: each insert lands on a random page of the B-tree index. RFC 9562 (2024) names this "poor database-index locality" and defines <dfn data-g="uuidv7">UUIDv7</dfn>, whose leading bits are a timestamp, so new keys sort near each other. PostgreSQL 18 added a built-in <code>uuidv7()</code>; PostgreSQL 17, which we ran, does not have it (<code>has_uuidv7 = f</code>), so that function is <em>not executed here</em>. UUIDv7 does reveal roughly when a row was created.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: the notes' SQL Server syntax and MySQL's old FK rule</span>
<ul>
<li><code>IDENTITY(1,1)</code> and <code>UNIQUEIDENTIFIER DEFAULT NEWID()</code> (DB p3–4) are SQL Server dialect. The SQL-standard form, used by PostgreSQL, is <code>GENERATED {ALWAYS | BY DEFAULT} AS IDENTITY</code>. Microsoft's own docs say <code>NEWID()</code> causes random index activity; <code>NEWSEQUENTIALID()</code> reduces it but is guessable. Today's portable answer is UUIDv7.</li>
<li>InnoDB used to accept FKs to any indexed, non-unique column. That is deprecated, and since MySQL 8.4.0 <code>restrict_fk_on_non_standard_key</code> is ON by default, which is why our 8.4.13 run failed with error 6125.</li>
</ul></aside>`
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, deeper details and the interview angle',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li>Concluding a column set is a key because a <code>count(DISTINCT …)</code> matched <code>count(*)</code> today.</li>
<li>Treating a nullable UNIQUE column as a candidate key.</li>
<li>"An FK must reference the PK." Any UNIQUE key will do.</li>
<li>Forgetting the index on FK columns in PostgreSQL, then wondering why parent deletes are slow.</li>
<li>Using <code>ON DELETE CASCADE</code> everywhere. A cascade from a high-level table can delete far more than intended; prefer <code>NO ACTION</code> unless the children truly belong to the parent.</li>
<li>Making a long natural key (or a random UUIDv4) the primary key of a big InnoDB table without thinking about index size and locality.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: InnoDB's clustered index, NO ACTION vs RESTRICT, MATCH SIMPLE</summary><div>
<p><strong>InnoDB stores the table inside its primary-key index</strong> (the clustered index), ordered by PK. Every secondary index entry carries the PK value, so a long PK makes every secondary index bigger. A table without a PK is clustered on its first <code>UNIQUE NOT NULL</code> index, or else on a hidden 6-byte row id. PostgreSQL tables are heaps, so the PK is just one more index there (lesson 10.8).</p>
<p><strong>NO ACTION vs RESTRICT.</strong> A deferrable NO ACTION constraint is checked at commit, so you can delete a parent and re-insert it in one transaction. We ran exactly that on PostgreSQL 17 with <code>DEFERRABLE INITIALLY DEFERRED</code>: the transaction committed. The same delete against an <code>ON DELETE RESTRICT</code> child failed at once.</p>
<p><strong>Composite FKs and NULLs.</strong> With the default <code>MATCH SIMPLE</code>, a child row skips the check if <em>any</em> FK column is NULL. <code>MATCH FULL</code> requires all columns to be NULL or none.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Superkey vs candidate key vs primary key?" A candidate key is a minimal superkey; the primary key is the candidate you choose, enforced as UNIQUE + NOT NULL.</li>
<li>"Can an FK point to a non-PK column?" Yes, to any UNIQUE key; show the <code>dep_code</code> example. Mention MySQL 8.4's error 6125 for non-unique targets.</li>
<li>Senior: "bigint identity, UUIDv4 or UUIDv7 as the PK of a sharded table?" Identity needs a central sequence or per-shard ranges. UUIDv4 needs no coordination but scatters index inserts. UUIDv7 needs no coordination and keeps inserts near the end of the index, at the cost of 16 bytes and a visible creation time.</li></ul></aside>`
    }
  ],
  takeaways: [
    'A superkey determines the whole row; a candidate key is a minimal superkey; the primary key is the chosen candidate, enforced as UNIQUE + NOT NULL.',
    'Keys come from business rules. Data can disprove a key but never prove one: <code>{gender, city}</code> was unique in all five rows and still is not a key.',
    'UNIQUE allows many NULLs in PostgreSQL (unless <code>NULLS NOT DISTINCT</code>) and MySQL, but only one in SQL Server.',
    'A foreign key may reference the primary key or any UNIQUE key. Both PostgreSQL and MySQL 8.4 refuse a non-unique target.',
    'PostgreSQL does not index FK columns; MySQL does. Index them in PostgreSQL.',
    'Surrogate keys are normal OLTP practice. Prefer <code>GENERATED … AS IDENTITY</code> or UUIDv7 over random UUIDv4 for index locality.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'In <code>employee(id PK, name, email UNIQUE NOT NULL, dep_id)</code>, which column set is a superkey but <strong>not</strong> a candidate key?',
      choices: ['<code>{id}</code>', '<code>{email}</code>', '<code>{id, name}</code>', '<code>{name, dep_id}</code>'], answer: 2,
      explain: '<p><code>{id, name}</code> determines the row because it contains <code>id</code>, but it is not minimal: drop <code>name</code> and it is still a superkey. <code>{id}</code> and <code>{email}</code> are candidate keys. <code>{name, dep_id}</code> is not backed by any rule, so it is not a superkey.</p>' },
    { id: 'q2', type: 'tf', prompt: 'A foreign key must reference the primary key of the parent table.', answer: false,
      explain: '<p>False. It may reference the primary key or any UNIQUE constraint. We ran <code>project.dep_code REFERENCES department(code)</code> on PostgreSQL 17 and it worked. What it cannot reference is a column with no unique constraint.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'All five current employees have a different <code>(gender, city)</code> pair. What can you conclude?',
      choices: ['<code>{gender, city}</code> is a candidate key', '<code>{gender, city}</code> is a superkey but not a candidate key', 'Nothing about keys: only a business rule (and a constraint) can make it a key', 'The table violates 1NF'], answer: 2,
      explain: '<p>A key is a promise about every legal row, not a fact about today\'s rows. Data can disprove a key (two rows sharing values) but never prove one. Nothing stops a second woman being hired in Jaipur.</p>' },
    { id: 'q4', type: 'fill', prompt: 'In PostgreSQL 15 and later, which clause, written after <code>UNIQUE</code>, makes two NULLs count as duplicates?',
      answer: 'NULLS NOT DISTINCT', accept: ['nulls not distinct', 'UNIQUE NULLS NOT DISTINCT'],
      explain: '<p><code>UNIQUE NULLS NOT DISTINCT</code>. On PostgreSQL 17.11 the second NULL insert failed with <code>Key (email)=(null) already exists</code>. Without the clause, any number of NULLs is allowed.</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>On PostgreSQL, <code>DELETE FROM department WHERE id = 42</code> takes 40 seconds. <code>employee</code> has 30 million rows and <code>dep_id int REFERENCES department(id)</code>. The department has no employees.</p>',
      prompt: 'What is the most likely cause and fix?',
      choices: ['The department PK index is missing; recreate the PK', 'The FK check scans <code>employee</code> because <code>dep_id</code> has no index; create one', 'ON DELETE CASCADE is deleting rows; switch to SET NULL', 'Autovacuum is blocking the delete; disable it'], answer: 1,
      explain: '<p>Before deleting a parent row, the database must confirm no child references it. PostgreSQL does not create an index on FK columns (our <code>pg_indexes</code> check showed only the PK and e-mail indexes), so the check is a sequential scan of 30 million rows. <code>CREATE INDEX ON employee (dep_id)</code> fixes it. MySQL would have created that index automatically.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'Employees Ajay and Radhika are in department 1, with <code>dep_id … ON DELETE SET NULL</code>. After <code>DELETE FROM department WHERE id = 1</code>, what does <code>employee</code> contain?',
      choices: ['Ajay and Radhika are deleted', 'Ajay and Radhika remain, with <code>dep_id</code> NULL', 'The delete fails because employees still reference the department', 'Ajay and Radhika remain, still with <code>dep_id</code> 1'], answer: 1,
      explain: '<p>SET NULL keeps the child rows and clears their FK column. CASCADE would delete them; NO ACTION (the default) would make the delete fail. All three were run on PostgreSQL 17 in the widget above.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'On MySQL 8.4 with default settings you run <code>CREATE TABLE visit (…, city VARCHAR(30), FOREIGN KEY (city) REFERENCES employee(city))</code>, and <code>employee.city</code> has no unique constraint. What happens?',
      choices: ['It succeeds, as in MySQL 5.7', 'It succeeds with a deprecation warning', 'It fails: error 6125, missing unique key in the referenced table', 'It succeeds and MySQL silently adds a UNIQUE constraint on <code>city</code>'], answer: 2,
      explain: '<p>Since 8.4.0, <code>restrict_fk_on_non_standard_key</code> is ON by default. Our 8.4.13 run returned <code>ERROR 6125 … Missing unique key for constraint \'visit_ibfk_1\'</code>. Older versions accepted any indexed column, a behaviour now deprecated.</p>' },
    { id: 'q8', type: 'tf', prompt: 'In SQL, a primary key is UNIQUE plus NOT NULL, and a table can have at most one.', answer: true,
      explain: '<p>True. Other candidate keys are declared as <code>UNIQUE NOT NULL</code> alternate keys. PostgreSQL does not require a table to have a primary key at all.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'Which key type keeps new rows near the end of a B-tree index while needing no central coordination?',
      choices: ['UUID version 4 (random)', 'UUID version 7 (time-ordered)', 'A natural composite key', '<code>NEWID()</code>'], answer: 1,
      explain: '<p>UUIDv7 (RFC 9562) starts with a timestamp, so consecutive keys sort together. UUIDv4 and <code>NEWID()</code> are random; RFC 9562 calls that poor index locality. A bigint identity is also ordered but needs a sequence.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'How many rows with NULL in a UNIQUE column does SQL Server allow?',
      choices: ['None', 'One', 'Any number', 'One per index page'], answer: 1,
      explain: '<p>SQL Server treats NULLs in a UNIQUE constraint as equal, so it allows one. PostgreSQL (by default) and MySQL allow any number.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Superkey?', back: 'A set of columns whose values determine the whole row: no two legal rows agree on all of them.' },
    { id: 'f2', front: 'Candidate key?', back: 'A minimal superkey: removing any column breaks uniqueness.' },
    { id: 'f3', front: 'Primary key vs alternate key?', back: 'The primary key is the candidate key you choose (UNIQUE + NOT NULL, at most one per table). The other candidate keys are alternate keys; declare them <code>UNIQUE NOT NULL</code>.' },
    { id: 'f4', front: 'What may a foreign key reference?', back: 'The parent\'s primary key or any UNIQUE constraint (PostgreSQL: also a non-partial unique index). Never a non-unique column.' },
    { id: 'f5', front: 'UNIQUE + NULL per engine?', back: 'PostgreSQL: many NULLs (one with <code>NULLS NOT DISTINCT</code>, 15+). MySQL: many. SQL Server: one.' },
    { id: 'f6', front: 'Referential actions?', back: 'NO ACTION (default; deferrable in PG), RESTRICT (immediate), CASCADE, SET NULL, SET DEFAULT (rejected by InnoDB).' },
    { id: 'f7', front: 'Does PostgreSQL index FK columns?', back: 'No. Create the index yourself, or parent deletes and key updates scan the child table. MySQL creates one automatically.' },
    { id: 'f8', front: 'Natural vs surrogate key?', back: 'Natural: business meaning, can change. Surrogate: generated, meaningless, stable; keep a UNIQUE on the natural key too.' },
    { id: 'f9', front: 'UUIDv4 vs UUIDv7?', back: 'v4 is random (poor index locality). v7 is time-ordered (RFC 9562, 2024), so inserts stay local; it leaks creation time. PG 18 adds <code>uuidv7()</code>.' },
    { id: 'f10', front: 'Standard SQL identity column?', back: '<code>GENERATED ALWAYS | BY DEFAULT AS IDENTITY</code>. ALWAYS rejects explicit values unless <code>OVERRIDING SYSTEM VALUE</code>.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Key hunt.</strong> <code>flight(flight_no, flight_date, aircraft, departs_at, gate)</code>. Rules: a flight number flies at most once per day; an aircraft makes at most one departure at a given date and time; a gate handles at most one departure at a given date and time. List every candidate key.</p>',
      hint: '<p>Write each rule as "these columns determine the flight": <code>{flight_no, flight_date}</code> → everything; <code>{aircraft, flight_date, departs_at}</code> → <code>flight_no</code>; <code>{gate, flight_date, departs_at}</code> → <code>flight_no</code>. Then check minimality.</p>',
      solution: '<p>Three candidate keys: <code>{flight_no, flight_date}</code>, <code>{flight_date, aircraft, departs_at}</code> and <code>{flight_date, departs_at, gate}</code>. The second and third reach <code>flight_no</code>, which together with <code>flight_date</code> determines the rest, and no smaller subset does. Pick a surrogate or <code>{flight_no, flight_date}</code> as the PK and declare the other two as <code>UNIQUE</code> constraints. (Checked with an attribute-closure script: these are exactly the minimal sets.)</p>' },
    { id: 'e2',
      prompt: '<p><strong>Referential actions.</strong> Departments 1, 2, 3. <code>employee</code> (Ajay→1, Vijay→2, Radhika→1) uses <code>ON DELETE SET NULL</code>. <code>project</code> (10→1, 11→2, 12→3) uses <code>ON DELETE CASCADE</code>. <code>assignment(project_id, employee_id)</code> holds (10, Ajay) and (11, Vijay); its FK to <code>project</code> is the default NO ACTION and its FK to <code>employee</code> is <code>ON DELETE CASCADE</code>. Run, in autocommit mode: (a) delete department 3; (b) delete department 2; (c) delete employee Ajay. What is left in each table?</p>',
      hint: '<p>A cascade that reaches a NO ACTION constraint can fail, and then the whole statement is undone.</p>',
      solution: '<p>(a) succeeds: project 12 is cascaded away. (b) <strong>fails</strong>: the cascade would delete project 11, but assignment (11, Vijay) still references it, so PostgreSQL reports <code>update or delete on table "project" violates foreign key constraint "assignment_project_id_fkey"</code> and nothing from (b) happens, so Vijay keeps <code>dep_id</code> 2. (c) succeeds: assignment (10, Ajay) cascades. Final state (PostgreSQL 17): department {1, 2}; employee {Vijay→2, Radhika→1}; project {10, 11}; assignment {(11, Vijay)}.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Database_29Dec25.pdf', pages: '1–4', note: 'keys, FK, surrogate keys; corrected (FK target, FK and normalization, typo, surrogate scope, NEWID)' },
    { kind: 'web', title: 'PostgreSQL docs: 5.5 Constraints (UNIQUE, NULLS NOT DISTINCT, PK, FK targets, referential actions, MATCH)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/ddl-constraints.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'PostgreSQL docs: Identity Columns', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/ddl-identity-columns.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'PostgreSQL 18 Release Notes (uuidv7())', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/18/release-18.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4 Reference Manual: FOREIGN KEY Constraints', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4 Reference Manual: CREATE INDEX (UNIQUE and NULL)', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/create-index.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4 Reference Manual: Clustered and Secondary Indexes', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Unique constraints and check constraints (SQL Server)', publisher: 'Microsoft Learn', url: 'https://learn.microsoft.com/en-us/sql/relational-databases/tables/unique-constraints-and-check-constraints', retrieved: '2026-12-02' },
    { kind: 'web', title: 'NEWSEQUENTIALID (Transact-SQL)', publisher: 'Microsoft Learn', url: 'https://learn.microsoft.com/en-us/sql/t-sql/functions/newsequentialid-transact-sql', retrieved: '2026-12-02' },
    { kind: 'web', title: 'RFC 9562: Universally Unique IDentifiers (UUIDs)', publisher: 'IETF', url: 'https://www.rfc-editor.org/rfc/rfc9562.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Database System Concepts, ch. 7 slides (superkey and candidate key definitions)', publisher: 'Silberschatz, Korth, Sudarshan (Purdue CS348 mirror)', url: 'https://www.cs.purdue.edu/homes/aref/Spring2019CS348/slides/2019-ch7-DatabaseDesign-NormalizationTheory.pdf', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Every table, count and error message was produced on 2026-12-10 by PostgreSQL 17.11 (postgres:17-alpine) and MySQL 8.4.13 (mysql:8.4) in disposable Podman containers; the exercise answers too (SQL plus an attribute-closure script). SQL Server behaviour and PostgreSQL 18 uuidv7() come from the documentation and were not executed.' }
  ]
});
})();
