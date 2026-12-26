/* Lesson 10.2 — SQL essentials: joins (visualised), GROUP BY/HAVING, subqueries, CTEs.
   Facts: PostgreSQL docs (SELECT, subquery expressions, comparison operators, WITH queries, PG 12 release notes),
   MySQL 8.4 manual (JOIN clause, GROUP BY handling, keywords). Phase-2 sources retrieved 2026-12-02; WITH queries,
   PG 12 release notes and MySQL keywords retrieved 2026-12-10.
   Every result grid and error below came from runs on 2026-12-10: PostgreSQL 17.11 (postgres:17-alpine) and
   MySQL 8.4.13 (mysql:8.4) in disposable Podman containers. Scripts: scratchpad verify/g10a/10.2 and mysql.sql.
   BOYS/MESSI data: notes DB p4. Student marks: notes Code p33. */
(function () {
  var BOYS = [[1, 'Ram'], [2, 'Shyam'], [3, 'Ghanshyam'], [4, 'Dayaram'], [5, 'Sitaram']];
  var MESSI = [[1, 'Ram', 'M'], [21, 'Sita', 'F'], [22, 'Gita', 'F'], [4, 'Dayaram', 'M'], [23, 'Babita', 'F'], [24, 'Meeta', 'F'], [25, 'Rashmi', 'F'], [26, 'Shweta', 'F']];
  var JC = ['b.id', 'b.name', 'm.id', 'm.name', 'm.gender'];
  var N = null;
  var LEFT = [[1, 'Ram', 1, 'Ram', 'M'], [2, 'Shyam', N, N, N], [3, 'Ghanshyam', N, N, N], [4, 'Dayaram', 4, 'Dayaram', 'M'], [5, 'Sitaram', N, N, N]];
  var RIGHT_ONLY = [[N, N, 21, 'Sita', 'F'], [N, N, 22, 'Gita', 'F'], [N, N, 23, 'Babita', 'F'], [N, N, 24, 'Meeta', 'F'], [N, N, 25, 'Rashmi', 'F'], [N, N, 26, 'Shweta', 'F']];
  function nullMarks(rows) {
    var m = {};
    rows.forEach(function (r, i) { r.forEach(function (v, j) { if (v === null) m[i + ',' + j] = 'null'; }); });
    return m;
  }
  function rowMarks(rows, mark) {
    var m = {};
    rows.forEach(function (r, i) { if (r.indexOf(null) >= 0) m[i] = mark; });
    return m;
  }
  var FULL = LEFT.concat(RIGHT_ONLY);
  var STUDENT_COLS = ['name', 'subject', 'marks'];

LP.registerLesson({
  id: '10.2',
  title: 'SQL essentials: joins, GROUP BY/HAVING, subqueries and CTEs',
  objectives: [
    'Predict the exact rows and columns of inner, left, right and full outer joins, including NULL-filled rows and duplicate keys.',
    'Place a filter in ON or WHERE on purpose, and explain why a WHERE on the outer side can turn a LEFT JOIN into an inner join.',
    'Write GROUP BY/HAVING queries that every engine accepts, and fix the notes\' <code>ORDER BY marks</code> query.',
    'Choose NOT EXISTS over NOT IN when the subquery can return NULL.',
    'Use CTEs, including a recursive one, and know when PostgreSQL inlines them.'
  ],
  sections: [
    {
      id: 'joins',
      title: 'A join pairs rows; it is not an intersection',
      html: `
<p>A join takes two tables and produces rows made of <strong>one row from each</strong>, for every pair that satisfies the join condition. The result has the columns of both inputs. The notes describe the inner join as "the intersection of two tables" (DB p4), using a Venn diagram. That picture breaks as soon as a key appears twice, because a join can <em>multiply</em> rows, which no intersection does.</p>
<p>We use the notes' data (DB p4). <code>boys(id, name)</code> has ids 1–5. <code>messi(id, name, gender)</code> has ids 1 and 4 (boys) and 21–26 (girls).</p>
<pre><code class="language-sql">SELECT * FROM boys INNER JOIN messi ON boys.id = messi.id;
--  id |  name   | id |  name   | gender
--   1 | Ram     |  1 | Ram     | M
--   4 | Dayaram |  4 | Dayaram | M
-- (2 rows)          PostgreSQL 17</code></pre>
<p>Two rows and <strong>five</strong> columns: both <code>id</code>s, both <code>name</code>s and <code>gender</code>. The notes' output screenshots (DB p5) show only <code>ID, NAME</code>. That would need an explicit column list.</p>
<ul>
<li><dfn data-g="inner-join">INNER JOIN</dfn>: only pairs that match.</li>
<li><dfn data-g="outer-join">LEFT / RIGHT / FULL OUTER JOIN</dfn>: the matching pairs, plus the unmatched rows of the left, right or both inputs, with the other side's columns <strong>filled with NULL</strong>.</li>
<li><code>JOIN … USING (id)</code> or <code>NATURAL JOIN</code> merges the join column into one output column; <code>ON</code> keeps both copies.</li>
</ul>
<p>Step through the visualiser. Every grid is the real PostgreSQL 17 result, except the last frame, which is MySQL 8.4.</p>`,
      widget: {
        type: 'tableviz',
        title: 'Join visualiser: boys and messi (notes, DB p4–5)',
        intro: '<p>Rows marked <em>null</em> were added by an outer join; their missing side is NULL-filled. Column names are prefixed <code>b.</code> and <code>m.</code> here for clarity; <code>SELECT *</code> prints them as <code>id, name, id, name, gender</code>.</p>',
        frames: [
          { caption: '<p>The inputs: 5 boys, 8 Messi fans. Ids 1 and 4 appear in both.</p>',
            tables: [{ title: 'boys', columns: ['id', 'name'], rows: BOYS, mark: { rows: { 0: 'key', 3: 'key' } } }, { title: 'messi', columns: ['id', 'name', 'gender'], rows: MESSI, mark: { rows: { 0: 'key', 3: 'key' } } }] },
          { caption: '<p><code>INNER JOIN … ON boys.id = messi.id</code>: <strong>2 rows × 5 columns</strong>.</p>',
            tables: [{ title: 'INNER JOIN', columns: JC, rows: [[1, 'Ram', 1, 'Ram', 'M'], [4, 'Dayaram', 4, 'Dayaram', 'M']], mark: { rows: { 0: 'match', 1: 'match' } } }] },
          { caption: '<p><code>LEFT JOIN</code>: all 5 boys. Shyam, Ghanshyam and Sitaram have no match, so their <code>messi</code> columns are NULL. The notes\' screenshot drops those NULL columns.</p>',
            tables: [{ title: 'LEFT JOIN (5 rows)', columns: JC, rows: LEFT, mark: { rows: rowMarks(LEFT, 'add'), cells: nullMarks(LEFT) } }] },
          { caption: '<p><code>RIGHT JOIN</code>: all 8 fans; the 6 girls have NULL <code>boys</code> columns.</p>',
            tables: [{ title: 'RIGHT JOIN (8 rows)', columns: JC, rows: [[1, 'Ram', 1, 'Ram', 'M'], [4, 'Dayaram', 4, 'Dayaram', 'M']].concat(RIGHT_ONLY), mark: { cells: nullMarks([[1], [4]].concat(RIGHT_ONLY)) } }] },
          { caption: '<p><code>FULL OUTER JOIN</code>: 2 matches + 3 unmatched boys + 6 unmatched fans = <strong>11 rows</strong>. There are still two <code>id</code> columns. The notes show one merged ID column, which only <code>USING</code> or <code>COALESCE</code> produces.</p>',
            tables: [{ title: 'FULL OUTER JOIN (11 rows)', columns: JC, rows: FULL, mark: { cells: nullMarks(FULL) } }] },
          { caption: '<p><code>FULL JOIN messi USING (id)</code>: the same 11 rows, but the key is merged into one <code>id</code> column (PostgreSQL takes the non-NULL side).</p>',
            tables: [{ title: 'FULL JOIN … USING (id)', columns: ['id', 'name', 'name', 'gender'],
              rows: [[1, 'Ram', 'Ram', 'M'], [2, 'Shyam', N, N], [3, 'Ghanshyam', N, N], [4, 'Dayaram', 'Dayaram', 'M'], [5, 'Sitaram', N, N], [21, N, 'Sita', 'F'], [22, N, 'Gita', 'F'], [23, N, 'Babita', 'F'], [24, N, 'Meeta', 'F'], [25, N, 'Rashmi', 'F'], [26, N, 'Shweta', 'F']],
              mark: { cells: { '0,0': 'key', '5,0': 'key' } } }] },
          { caption: '<p><strong>Duplicates multiply.</strong> Add a second <code>messi</code> row with id 1. The inner join now returns <strong>3 rows</strong>: Ram is paired with both. An intersection could never contain more rows than its smaller input\'s matches.</p>',
            tables: [{ title: 'INNER JOIN after INSERT INTO messi VALUES (1, \'Ram (2nd account)\', \'M\')', columns: ['b.id', 'b.name', 'm.name'], rows: [[1, 'Ram', 'Ram'], [1, 'Ram', 'Ram (2nd account)'], [4, 'Dayaram', 'Dayaram']], mark: { rows: { 0: 'match', 1: 'warn' } } }] },
          { caption: '<p><strong>NULL keys never match.</strong> Add a row with <code>id</code> NULL to each table. <code>NULL = NULL</code> is unknown (it printed NULL, not true), so the inner join still has 2 rows. <code>IS NOT DISTINCT FROM</code> treats two NULLs as equal and finds 3.</p>',
            tables: [{ title: 'Counts after adding a NULL-id row to both tables', columns: ['query', 'rows'], rows: [['ON b.id = m.id', 2], ['ON b.id IS NOT DISTINCT FROM m.id', 3]], mark: { rows: { 1: 'warn' } } }, { title: 'SELECT NULL = NULL, NULL IS NOT DISTINCT FROM NULL', columns: ['eq', 'not_distinct'], rows: [[N, 't']] }] },
          { caption: '<p><strong>ON vs WHERE.</strong> "All boys, plus their Messi row if the fan is female". With the test in <code>WHERE</code> the result is <strong>0 rows</strong>: the NULL-filled rows fail <code>m.gender = \'F\'</code>. With the test in <code>ON</code> you keep all 5 boys (none matches a female fan).</p>',
            tables: [{ title: '… LEFT JOIN messi m ON b.id = m.id WHERE m.gender = \'F\'', columns: ['b.id', 'b.name', 'm.name', 'm.gender'], rows: [] },
              { title: '… LEFT JOIN messi m ON b.id = m.id AND m.gender = \'F\'', columns: ['b.id', 'b.name', 'm.name', 'm.gender'], rows: [[1, 'Ram', N, N], [2, 'Shyam', N, N], [3, 'Ghanshyam', N, N], [4, 'Dayaram', N, N], [5, 'Sitaram', N, N]] }] },
          { caption: '<p><strong>MySQL 8.4 has no FULL OUTER JOIN</strong>: <code>ERROR 1064 (42000): You have an error in your SQL syntax … near \'OUTER JOIN messi …\'</code>. The emulation below (LEFT JOIN, plus the RIGHT JOIN rows with no left match, glued with <code>UNION ALL</code>) returned the same 11 rows on MySQL 8.4.13.</p>',
            tables: [{ title: 'MySQL: LEFT JOIN … UNION ALL RIGHT JOIN … WHERE boys.id IS NULL', columns: JC, rows: FULL, mark: { cells: nullMarks(FULL) } }] }
        ]
      }
    },
    {
      id: 'on-where',
      title: 'ON vs WHERE, anti-joins, and the MySQL FULL JOIN trap',
      html: `
<p>For an inner join it makes no difference whether a condition sits in <code>ON</code> or <code>WHERE</code>. For an outer join it does:</p>
<ul>
<li><code>ON</code> decides which right-hand rows <em>match</em>. Unmatched left rows survive, NULL-filled.</li>
<li><code>WHERE</code> runs <em>after</em> the join and filters the finished rows, including the NULL-filled ones. Any test on a right-hand column that NULL cannot pass (<code>m.gender = 'F'</code>, <code>m.amount &gt; 0</code>) deletes them, and the LEFT JOIN behaves like an inner join.</li>
</ul>
<p>The outer side's NULLs are also useful. An <dfn data-g="anti-join">anti-join</dfn> keeps the rows that have <em>no</em> partner:</p>
<pre><code class="language-sql">SELECT b.* FROM boys b LEFT JOIN messi m ON b.id = m.id WHERE m.id IS NULL;
--  2 | Shyam,  3 | Ghanshyam,  5 | Sitaram      (3 rows)
SELECT b.* FROM boys b WHERE NOT EXISTS (SELECT 1 FROM messi m WHERE m.id = b.id);   -- same 3 rows</code></pre>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: <code>FULL JOIN</code> in MySQL (notes, DB p5)</span>
<p>The notes show <code>SELECT * FROM BOYS FULL OUTER JOIN MESSI …</code> next to MySQL screenshots. MySQL 8.4 rejects it (error 1064). The shorter <code>FULL JOIN</code> is worse. <code>FULL</code> is a non-reserved word in MySQL, so <code>boys FULL JOIN messi</code> parses as <code>boys AS full JOIN messi</code>: an <em>inner</em> join with a table alias. On 8.4.13 the query with <code>ON boys.id = …</code> failed with <code>Unknown column 'boys.id'</code>, and the same query written <code>ON FULL.id = messi.id</code> ran and returned the 2 inner-join rows, with only warning 4119 ("Using FULL as unquoted identifier is deprecated"). Use the <code>UNION ALL</code> emulation, or PostgreSQL.</p>
<p>Prefer <code>UNION ALL</code> plus the "no left match" filter over plain <code>UNION</code>: <code>UNION</code> removes duplicates, which also deletes genuine duplicate rows from your data.</p></aside>`
    },
    {
      id: 'group-by',
      title: 'GROUP BY and HAVING, and the notes\' broken query',
      html: `
<p>SQL clauses are written in one order and evaluated in another. PostgreSQL documents the logical order as:</p>
<p><code>WITH → FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → UNION… → ORDER BY → LIMIT</code></p>
<p>Two consequences explain most GROUP BY errors:</p>
<ul>
<li><code>WHERE</code> filters <strong>rows</strong> before grouping; <code>HAVING</code> filters <strong>groups</strong> after it. An aggregate such as <code>SUM(marks)</code> can appear in HAVING but not in WHERE.</li>
<li>After <code>GROUP BY name</code>, each output row is a whole group. A column that is neither grouped nor aggregated (<code>marks</code>, <code>subject</code>) has many values per group, so the engine refuses to pick one. PostgreSQL allows it only when the column is functionally dependent on a grouped primary key. MySQL enforces the same rule with <code>ONLY_FULL_GROUP_BY</code>, on by default since 5.7.5, in SELECT, HAVING <em>and ORDER BY</em>.</li>
</ul>
<p>The notes' Code p33 question: from <code>Student(name, subject, marks)</code>, list each student's total, highest first. Their answer fails on both engines. Find the bug first.</p>`,
      widgets: [
        {
          type: 'codecompare',
          title: 'Student totals (notes, Code p33)',
          intro: '<p>Expected output: Gita 225, Hari 220, Rama 155. Read the ORDER BY clause with the logical order above in mind.</p>',
          lang: 'sql',
          buggy: 'select name, sum(marks)\nfrom Student\ngroup by name\norder by marks desc;\n',
          bugs: [
            { lines: [4], text: '<strong><code>marks</code> is not grouped or aggregated.</strong> ORDER BY runs after grouping, when each Gita row stands for three different marks. PostgreSQL 17: <code>ERROR: column "student.marks" must appear in the GROUP BY clause or be used in an aggregate function</code>. MySQL 8.4: <code>ERROR 1055 (42000): Expression #1 of ORDER BY clause is not in GROUP BY clause and contains nonaggregated column \'g10a.student.marks\' … incompatible with sql_mode=only_full_group_by</code>.' },
            { lines: [1], text: 'Not an error, but give the aggregate a name (<code>AS total</code>). Then ORDER BY can use it, and the result column is not called <code>sum</code>.' }
          ],
          fixed: 'SELECT name, SUM(marks) AS total\nFROM student\nGROUP BY name\nORDER BY total DESC;        -- or ORDER BY SUM(marks) DESC\n',
          fixedNote: '<p>Both engines returned <code>Gita 225, Hari 220, Rama 155</code>. PostgreSQL accepts a bare output name in ORDER BY, but not inside an expression: <code>ORDER BY total + 0</code> gave <code>column "total" does not exist</code>. <code>ORDER BY SUM(marks) DESC</code> works everywhere.</p>'
        },
        {
          type: 'tableviz',
          title: 'GROUP BY step by step (PostgreSQL 17)',
          frames: [
            { caption: '<p>FROM: the 9 rows of <code>student</code> (notes, Code p33).</p>',
              tables: [{ title: 'student', columns: STUDENT_COLS, rows: [['Rama', 'Math', 50], ['Rama', 'Physics', 60], ['Rama', 'English', 45], ['Hari', 'Math', 70], ['Hari', 'Physics', 65], ['Hari', 'English', 85], ['Gita', 'Math', 90], ['Gita', 'Physics', 55], ['Gita', 'English', 80]] }] },
            { caption: '<p>GROUP BY name: three groups of three rows. Inside a group, <code>name</code> has one value, while <code>subject</code> and <code>marks</code> have three each. That is why only aggregates of them may be selected.</p>',
              tables: [
                { title: 'group: Gita', columns: STUDENT_COLS, rows: [['Gita', 'Math', 90], ['Gita', 'Physics', 55], ['Gita', 'English', 80]], mark: { cells: { '0,0': 'key' } } },
                { title: 'group: Hari', columns: STUDENT_COLS, rows: [['Hari', 'Math', 70], ['Hari', 'Physics', 65], ['Hari', 'English', 85]], mark: { cells: { '0,0': 'key' } } },
                { title: 'group: Rama', columns: STUDENT_COLS, rows: [['Rama', 'Math', 50], ['Rama', 'Physics', 60], ['Rama', 'English', 45]], mark: { cells: { '0,0': 'key' } } }] },
            { caption: '<p>Aggregates collapse each group to one row: <code>count(*)</code>, <code>AVG(marks)</code>, <code>MAX(marks)</code>, <code>SUM(marks)</code>.</p>',
              tables: [{ title: 'SELECT name, count(*), AVG(marks), MAX(marks), SUM(marks) … GROUP BY name', columns: ['name', 'n', 'avg', 'best', 'total'], rows: [['Gita', 3, '75.00', 90, 225], ['Hari', 3, '73.33', 85, 220], ['Rama', 3, '51.67', 60, 155]] }] },
            { caption: '<p>HAVING <code>SUM(marks) &gt; 200</code> removes whole groups. Rama (155) goes.</p>',
              tables: [{ title: '… HAVING SUM(marks) > 200', columns: ['name', 'total'], rows: [['Gita', 225], ['Hari', 220], ['Rama', 155]], mark: { rows: { 2: 'del' } } }] },
            { caption: '<p>ORDER BY total DESC, the final result. Compare WHERE: <code>WHERE subject &lt;&gt; \'English\'</code> removes <em>rows</em> before grouping, so every student keeps a (smaller) total.</p>',
              tables: [{ title: 'ORDER BY total DESC', columns: ['name', 'total'], rows: [['Gita', 225], ['Hari', 220]] }, { title: '… WHERE subject <> \'English\' GROUP BY name ORDER BY total DESC', columns: ['name', 'total'], rows: [['Gita', 145], ['Hari', 135], ['Rama', 110]] }] }
          ]
        }
      ]
    },
    {
      id: 'aliases',
      title: 'Where a SELECT alias may be used',
      html: `
<p>Because SELECT is evaluated after WHERE, GROUP BY and HAVING, its aliases do not exist yet in those clauses (standard SQL and PostgreSQL). Engines differ at the edges. These were all run:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Query fragment</th><th scope="col">PostgreSQL 17</th><th scope="col">MySQL 8.4</th></tr></thead><tbody>
<tr><td><code>ORDER BY total DESC</code></td><td>works</td><td>works</td></tr>
<tr><td><code>ORDER BY total + 0 DESC</code></td><td>error: column "total" does not exist</td><td>not run</td></tr>
<tr><td><code>HAVING total &gt; 200</code></td><td>error: column "total" does not exist</td><td>works (MySQL extension)</td></tr>
<tr><td><code>SELECT name, subject, SUM(marks) … GROUP BY name</code></td><td>error: "student.subject" must appear in the GROUP BY clause…</td><td>rejected under ONLY_FULL_GROUP_BY (documented)</td></tr>
</tbody></table></div>
<p>The portable habit: repeat the aggregate in HAVING (<code>HAVING SUM(marks) &gt; 200</code>) and use the alias only as a bare name in ORDER BY.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: MySQL before 5.7.5</span>
<p>Older MySQL accepted ungrouped columns silently and returned a value from an arbitrary row of the group. Interview notes and Stack Overflow answers written against those versions show queries like the notes' p33 "working". Since 5.7.5, <code>ONLY_FULL_GROUP_BY</code> is in the default <code>sql_mode</code> (our 8.4.13 server listed it first). If you truly want any value, say so with <code>ANY_VALUE(col)</code>.</p></aside>`
    },
    {
      id: 'subqueries',
      title: 'Subqueries: scalar, correlated, EXISTS, and the NOT IN trap',
      html: `
<p>A subquery is a SELECT inside another statement.</p>
<ul>
<li><strong>Scalar</strong>: returns one value. Students who beat the Maths average (70.00): <code>WHERE subject = 'Math' AND marks &gt; (SELECT AVG(marks) FROM student WHERE subject = 'Math')</code> → Gita, 90.</li>
<li><strong>Correlated</strong>: refers to the outer row, so it is evaluated per outer row (logically). Each student's best subject:
<pre><code class="language-sql">SELECT s.name, s.subject, s.marks FROM student s
WHERE s.marks = (SELECT MAX(s2.marks) FROM student s2 WHERE s2.name = s.name);
-- Gita | Math 90,  Hari | English 85,  Rama | Physics 60</code></pre></li>
<li><strong>IN / EXISTS</strong> (a <em>semi-join</em>: keep the row if a partner exists) and <strong>NOT IN / NOT EXISTS</strong> (an anti-join). <code>EXISTS</code> only asks whether the subquery returns any row; the select list inside it does not matter.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: one NULL empties a NOT IN</span>
<pre><code class="language-sql">-- enrolled(name) holds 'Rama', 'Hari'
SELECT DISTINCT name FROM student WHERE name NOT IN (SELECT name FROM enrolled);   -- Gita
INSERT INTO enrolled VALUES (NULL);
SELECT DISTINCT name FROM student WHERE name NOT IN (SELECT name FROM enrolled);   -- (0 rows)
SELECT DISTINCT s.name FROM student s
WHERE NOT EXISTS (SELECT 1 FROM enrolled e WHERE e.name = s.name);                -- Gita
SELECT 'Gita' NOT IN ('Rama','Hari',NULL);                                        -- NULL</code></pre>
<p><code>x NOT IN (a, b, NULL)</code> means <code>x &lt;&gt; a AND x &lt;&gt; b AND x &lt;&gt; NULL</code>. The last comparison is unknown, so the whole condition is never true, and WHERE keeps only rows where the condition is true. <code>NOT EXISTS</code> asks a different question ("is there a row with an equal name?"), and NULL rows simply never match.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: <code>NOT IN</code> over a nullable column</span>
<p>The query is correct in testing and silently returns nothing the day a NULL arrives. Use <code>NOT EXISTS</code> (or a LEFT JOIN … IS NULL anti-join) unless the subquery column is <code>NOT NULL</code>.</p></aside>`
    },
    {
      id: 'ctes',
      title: 'CTEs: naming a subquery, and recursion',
      html: `
<p>A <dfn data-g="cte">common table expression</dfn> (CTE) is a named subquery written in front of the main query with <code>WITH</code>. It reads top-down and can be referenced more than once:</p>
<pre><code class="language-sql">WITH totals AS (
  SELECT name, SUM(marks) AS total FROM student GROUP BY name
)
SELECT name, total FROM totals
WHERE total &gt; (SELECT AVG(total) FROM totals)      -- the average total is 200.00
ORDER BY total DESC;
--  Gita | 225
--  Hari | 220</code></pre>
<p><strong>Recursive CTEs</strong> walk hierarchies and graphs. <code>WITH RECURSIVE</code> has a non-recursive starting part, <code>UNION ALL</code>, and a recursive part that refers to the CTE itself. PostgreSQL evaluates it iteratively: start with the first part's rows (the "working table"), run the recursive part against the working table, add the new rows to the result, and repeat until a step returns no rows.</p>
<pre><code class="language-sql">-- staff: 1 Asha (no manager), 2 Ben → 1, 3 Chen → 2, 4 Dev → 2, 5 Eli → 3
WITH RECURSIVE chain AS (
  SELECT id, name, manager_id, 1 AS depth FROM staff WHERE id = 5
  UNION ALL
  SELECT s.id, s.name, s.manager_id, c.depth + 1
  FROM staff s JOIN chain c ON s.id = c.manager_id
)
SELECT depth, name FROM chain ORDER BY depth;
--  1 Eli, 2 Chen, 3 Ben, 4 Asha</code></pre>
<p><strong>Is a CTE an optimisation fence?</strong> Since PostgreSQL 12, a CTE that is not recursive, has no side effects and is referenced once is inlined into the main query, so filters reach the base table. <code>MATERIALIZED</code> forces a separate one-time evaluation. Our PostgreSQL 17 plans for <code>WITH t AS (SELECT * FROM student) SELECT * FROM t WHERE name = 'Gita'</code>:</p>
<pre><code class="language-sql">-- default (inlined)            -- WITH t AS MATERIALIZED (...)
Seq Scan on student             CTE Scan on t
  Filter: (name = 'Gita')         Filter: (name = 'Gita')
                                  CTE t
                                    -&gt;  Seq Scan on student</code></pre>
<details class="deeper"><summary>🔬 Go deeper: semi-joins, LATERAL, and CTEs referenced twice</summary><div>
<p><strong>Semi-join vs JOIN + DISTINCT.</strong> "Customers who have an order" written as <code>JOIN orders … SELECT DISTINCT c.*</code> first multiplies each customer by their order count, then removes the copies. <code>WHERE EXISTS (…)</code> says what you mean and lets the planner stop at the first order.</p>
<p><strong>LATERAL</strong> lets a subquery in FROM refer to columns of earlier FROM items, for example "the three latest orders per customer" as <code>FROM customers c CROSS JOIN LATERAL (SELECT … WHERE o.customer_id = c.id ORDER BY created_at DESC LIMIT 3) o</code>.</p>
<p><strong>CTEs referenced twice</strong> are materialized by default in PostgreSQL, so outer filters cannot be pushed into them. <code>NOT MATERIALIZED</code> forces inlining when that helps. Window functions, which often replace correlated subqueries, are lesson 10.3; reading plans is lesson 10.9.</p>
</div></details>`
    },
    {
      id: 'mistakes',
      title: 'Common mistakes and the interview angle',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Venn-diagram thinking</strong> (notes, DB p4): joins pair rows, and duplicate keys multiply the result.</li>
<li><strong>Dropping the NULL-filled columns</strong> from outer-join output (notes' screenshots, DB p5), or expecting one merged <code>id</code> column without <code>USING</code>.</li>
<li><strong><code>FULL OUTER JOIN</code> on MySQL</strong>: a syntax error, or a silent inner join when written <code>FULL JOIN</code>.</li>
<li><strong>Filtering the outer side in WHERE</strong>, which quietly turns a LEFT JOIN into an inner join.</li>
<li><strong><code>ORDER BY marks</code> on a grouped query</strong> (notes, Code p33). Order by the aggregate or its alias.</li>
<li><strong><code>NOT IN</code> with a nullable subquery.</strong></li>
<li><strong>Using an alias in WHERE or HAVING</strong> and relying on MySQL's leniency.</li>
</ul></aside>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why does this LEFT JOIN return fewer rows than the left table?" A WHERE condition on a right-hand column removes the NULL-filled rows. Move it into ON.</li>
<li>"Find customers with no orders, three ways; which is NULL-safe?" <code>NOT EXISTS</code> and <code>LEFT JOIN … WHERE o.id IS NULL</code> are safe. <code>NOT IN (SELECT customer_id FROM orders)</code> returns nothing if any <code>customer_id</code> is NULL.</li>
<li>"Can a join return more rows than either table?" Yes: 1:N and N:M matches multiply rows. That is how accidental double-counting enters SUM reports.</li>
<li>Senior: "WHERE vs HAVING for a filter on a grouped column?" Both are correct, but WHERE removes rows before the (costly) grouping.</li></ul></aside>`
    }
  ],
  takeaways: [
    'A join returns one row per matching pair, with the columns of both inputs. It is not an intersection: a key that appears twice doubles its rows.',
    'Outer joins add the unmatched rows of one or both sides, with the other side\'s columns NULL-filled. <code>SELECT *</code> still returns both <code>id</code> columns unless you use <code>USING</code>.',
    'MySQL 8.4 has no FULL OUTER JOIN; emulate it with LEFT JOIN UNION ALL (RIGHT JOIN … WHERE left key IS NULL).',
    'ON decides what matches; WHERE filters afterwards. A WHERE test on the outer side turns a LEFT JOIN into an inner join.',
    'WHERE filters rows, HAVING filters groups. Every non-aggregated SELECT/ORDER BY column must be grouped: write <code>ORDER BY SUM(marks)</code> or the alias, never <code>ORDER BY marks</code>.',
    '<code>NOT IN</code> over a subquery that returns a NULL yields no rows; use <code>NOT EXISTS</code>.',
    'CTEs name subqueries; <code>WITH RECURSIVE</code> walks hierarchies. Since PostgreSQL 12, single-use side-effect-free CTEs are inlined.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: '<code>SELECT * FROM boys INNER JOIN messi ON boys.id = messi.id</code>, with <code>boys(id, name)</code> and <code>messi(id, name, gender)</code> and two matching ids. What is the shape of the result?',
      choices: ['2 rows × 2 columns', '2 rows × 3 columns', '2 rows × 5 columns', '13 rows × 5 columns'], answer: 2,
      explain: '<p><code>SELECT *</code> returns every column of both tables: <code>id, name, id, name, gender</code>. The notes\' screenshot shows only <code>ID, NAME</code>, which needs an explicit column list.</p>' },
    { id: 'q2', type: 'mcq', prompt: '<code>messi</code> gets a second row with id 1. How many rows does the inner join on <code>id</code> return now (it returned 2 before)?',
      choices: ['2', '3', '4', 'An error: duplicate key'], answer: 1,
      explain: '<p>Ram (boys id 1) now pairs with both messi rows that have id 1, so the result has 3 rows. A join multiplies rows; an intersection never would. <code>messi.id</code> has no key, so the insert is allowed.</p>' },
    { id: 'q3', type: 'scenario', stem: '<p>A report listed every customer with their orders this year: <code>FROM customers c LEFT JOIN orders o ON o.customer_id = c.id</code>. Someone added <code>WHERE o.status = \'PAID\'</code>, and customers without paid orders vanished from the report.</p>',
      prompt: 'What is the fix that keeps every customer?',
      choices: ['Change LEFT JOIN to RIGHT JOIN', 'Move the condition into ON: <code>… ON o.customer_id = c.id AND o.status = \'PAID\'</code>', 'Add <code>OR o.status IS NOT NULL</code> to the WHERE', 'Use <code>SELECT DISTINCT</code>'], answer: 1,
      explain: '<p>WHERE runs after the join. For customers with no paid order, <code>o.status</code> is NULL (or another status), so the test removes them, and the LEFT JOIN acts like an inner join. In ON, the test only decides which orders match. On our data the WHERE version returned 0 rows and the ON version kept all 5 boys.</p>' },
    { id: 'q4', type: 'tf', prompt: 'MySQL 8.4 supports <code>FULL OUTER JOIN</code>.', answer: false,
      explain: '<p>False. MySQL 8.4.13 returned <code>ERROR 1064</code>. Worse, <code>boys FULL JOIN messi</code> parses <code>FULL</code> as a table alias, so it becomes an inner join with only a deprecation warning (4119). Emulate it with LEFT JOIN … UNION ALL … RIGHT JOIN … WHERE boys.id IS NULL.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'Why does <code>select name, sum(marks) from Student group by name order by marks desc</code> fail on PostgreSQL and MySQL?',
      choices: ['<code>sum</code> must be written in upper case', '<code>marks</code> in ORDER BY is neither grouped nor aggregated, so a group has no single value to sort by', 'ORDER BY is not allowed together with GROUP BY', 'The table needs a primary key'], answer: 1,
      explain: '<p>After grouping, each output row stands for several <code>marks</code> values. PostgreSQL: "column student.marks must appear in the GROUP BY clause or be used in an aggregate function"; MySQL: error 1055 under ONLY_FULL_GROUP_BY. Fix: <code>ORDER BY SUM(marks) DESC</code> or alias it as <code>total</code>.</p>' },
    { id: 'q6', type: 'fill', prompt: 'With the notes\' Student data, what does <code>SELECT name, SUM(marks) AS total FROM student GROUP BY name HAVING SUM(marks) &gt; 200</code> return for Hari\'s total?',
      answer: '220', accept: ['220.0'],
      explain: '<p>Hari: 70 + 65 + 85 = 220, above 200, so the group survives HAVING. Gita (225) also survives; Rama (155) is removed.</p>' },
    { id: 'q7', type: 'mcq', prompt: '<code>enrolled(name)</code> holds \'Rama\', \'Hari\' and one NULL. What does <code>SELECT DISTINCT name FROM student WHERE name NOT IN (SELECT name FROM enrolled)</code> return?',
      choices: ['Gita', 'Gita and NULL', 'No rows', 'An error'], answer: 2,
      explain: '<p><code>\'Gita\' NOT IN (\'Rama\', \'Hari\', NULL)</code> evaluates to NULL (we ran it), never true, so every row is filtered out. <code>NOT EXISTS</code> returns Gita.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'In logical evaluation order, which clause runs <strong>first</strong>?',
      choices: ['SELECT', 'HAVING', 'WHERE', 'ORDER BY'], answer: 2,
      explain: '<p>FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT. That is why SELECT aliases are not visible in WHERE or HAVING in standard SQL.</p>' },
    { id: 'q9', type: 'tf', prompt: 'In PostgreSQL 12 and later, a CTE that is non-recursive, side-effect free and referenced once is inlined into the main query by default.', answer: true,
      explain: '<p>True (PostgreSQL 12 release notes). Our PostgreSQL 17 plan showed a plain <code>Seq Scan on student</code> with the filter; adding <code>MATERIALIZED</code> produced a separate <code>CTE Scan</code>.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'Which query lists the boys who are <strong>not</strong> Messi fans, correctly even if <code>messi.id</code> contains NULLs?',
      choices: ['<code>SELECT * FROM boys WHERE id NOT IN (SELECT id FROM messi)</code>', '<code>SELECT b.* FROM boys b LEFT JOIN messi m ON b.id = m.id WHERE m.id IS NULL</code>', '<code>SELECT b.* FROM boys b JOIN messi m ON b.id &lt;&gt; m.id</code>', '<code>SELECT b.* FROM boys b LEFT JOIN messi m ON b.id = m.id WHERE m.gender = \'F\'</code>'], answer: 1,
      explain: '<p>The LEFT JOIN … IS NULL anti-join returned Shyam, Ghanshyam and Sitaram, as does <code>NOT EXISTS</code>. NOT IN breaks on a NULL; the <code>&lt;&gt;</code> join pairs each boy with every non-matching fan; the gender filter returns 0 rows.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'INNER vs LEFT vs RIGHT vs FULL join?', back: 'Inner: matching pairs only. Left/right: plus unmatched rows of that side. Full: plus unmatched rows of both sides. Missing sides are NULL-filled.' },
    { id: 'f2', front: 'Why is "join = intersection" wrong?', back: 'A join returns columns from both tables and one row per matching pair; duplicate keys multiply rows.' },
    { id: 'f3', front: 'ON vs USING output columns?', back: '<code>ON a.id = b.id</code> keeps both id columns. <code>USING (id)</code> (and NATURAL) merges them into one.' },
    { id: 'f4', front: 'Does <code>NULL = NULL</code> match in a join?', back: 'No; it is unknown. Use <code>IS NOT DISTINCT FROM</code> for a NULL-safe comparison.' },
    { id: 'f5', front: 'FULL OUTER JOIN in MySQL 8.4?', back: 'Not supported (error 1064). Emulate: LEFT JOIN … UNION ALL RIGHT JOIN … WHERE left.key IS NULL. Beware <code>FULL JOIN</code> = alias + inner join.' },
    { id: 'f6', front: 'Logical clause order?', back: 'FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.' },
    { id: 'f7', front: 'WHERE vs HAVING?', back: 'WHERE filters rows before grouping (no aggregates). HAVING filters groups after it.' },
    { id: 'f8', front: 'The NOT IN trap?', back: 'If the subquery returns a NULL, <code>x NOT IN (…)</code> is never true, so no rows come back. Use NOT EXISTS.' },
    { id: 'f9', front: 'ONLY_FULL_GROUP_BY?', back: 'MySQL mode, default since 5.7.5: non-aggregated columns in SELECT, HAVING or ORDER BY must be grouped or functionally dependent.' },
    { id: 'f10', front: 'How is WITH RECURSIVE evaluated?', back: 'Run the anchor part, then repeatedly run the recursive part against the previous step\'s rows, adding results until a step returns nothing.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Join predictor.</strong> Using the notes\' <code>boys</code> (ids 1–5) and <code>messi</code> (ids 1, 4, 21–26) tables, give the row count of each query: (a) <code>boys LEFT JOIN messi ON …id</code>; (b) <code>boys RIGHT JOIN messi ON …id WHERE boys.id IS NULL</code>; (c) <code>boys FULL JOIN messi ON …id</code>; (d) <code>boys LEFT JOIN messi m ON …id WHERE m.gender = \'F\'</code>; (e) the inner join after inserting a second messi row with id 1.</p>',
      solution: '<p>(a) <strong>5</strong> (3 NULL-filled). (b) <strong>6</strong>: the girls 21–26, the unmatched right rows. (c) <strong>11</strong> = 2 + 3 + 6. (d) <strong>0</strong>: matched boys are male fans and unmatched boys have NULL gender. (e) <strong>3</strong>. All counts come from PostgreSQL 17 runs; (b) is the second half of the MySQL FULL JOIN emulation, which also produced 11 rows in total on MySQL 8.4.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Fix the GROUP BY.</strong> Each query fails on PostgreSQL 17. Say why and fix it: (1) <code>select name, sum(marks) from Student group by name order by marks desc</code>; (2) <code>SELECT name, subject, SUM(marks) FROM student GROUP BY name</code>; (3) <code>SELECT name, SUM(marks) AS total FROM student GROUP BY name HAVING total &gt; 200</code>.</p>',
      hint: '<p>Think about which clauses run before SELECT, and what a group can and cannot give you a single value of.</p>',
      solution: '<ol><li><code>marks</code> is ungrouped in ORDER BY. Use <code>ORDER BY SUM(marks) DESC</code> or <code>SUM(marks) AS total … ORDER BY total DESC</code> → Gita 225, Hari 220, Rama 155.</li><li><code>subject</code> has three values per student. Either drop it, group by it too (<code>GROUP BY name, subject</code>: one row per mark), or aggregate it (<code>string_agg(subject, \', \')</code>).</li><li>The alias does not exist when HAVING runs (PostgreSQL: <code>column "total" does not exist</code>; MySQL 8.4 accepts it as an extension). Write <code>HAVING SUM(marks) &gt; 200</code> → Gita 225, Hari 220.</li></ol>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Database_29Dec25.pdf', pages: '4–5', note: 'joins and outputs; corrected (intersection, missing NULL columns, FULL JOIN in MySQL)' },
    { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '33', note: 'Student totals query; corrected (ORDER BY marks)' },
    { kind: 'web', title: 'PostgreSQL docs: SELECT (join types, USING, logical processing order, GROUP BY, ORDER BY output names)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/sql-select.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'PostgreSQL docs: Subquery Expressions (EXISTS, IN, NOT IN with NULL)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/functions-subquery.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'PostgreSQL docs: Comparison Functions and Operators (IS NOT DISTINCT FROM)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/functions-comparison.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'PostgreSQL docs: WITH Queries (Common Table Expressions)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/queries-with.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'PostgreSQL 12 Release Notes (CTE inlining, MATERIALIZED)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/release/12.0/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'MySQL 8.4 Reference Manual: JOIN Clause', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/join.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4 Reference Manual: MySQL Handling of GROUP BY', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/group-by-handling.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4 Reference Manual: Keywords and Reserved Words (FULL is non-reserved)', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/keywords.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Changes in MySQL 5.7.5 (ONLY_FULL_GROUP_BY default)', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/relnotes/mysql/5.7/en/news-5-7-5.html', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Every result grid, row count, plan and error message was produced on 2026-12-10 by PostgreSQL 17.11 (postgres:17-alpine) and MySQL 8.4.13 (mysql:8.4) in disposable Podman containers. The MySQL rejection of the SELECT-list ungrouped column is from the manual and was not run.' }
  ]
});
})();
