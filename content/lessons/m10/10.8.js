/* Lesson 10.8 — Indexes: B+tree, clustered vs secondary, composite, covering, special types.
   Facts: PostgreSQL 19 docs (index types, multicolumn, index-only scans, EXPLAIN), MySQL 8.4 manual
   (clustered/secondary indexes, multiple-column indexes, skip scan), Use The Index, Luke.
   Every plan, size and timing shown was produced on PostgreSQL 17.11 and MySQL 8.4.13 in disposable
   containers on 2026-12-10 (scratchpad verify/10.8). PostgreSQL 18+ features are labelled "not executed here". */
LP.registerLesson({
  id: '10.8',
  title: 'Indexes: B+tree, clustered vs secondary, composite, covering, special types',
  objectives: [
    'Trace a B+tree lookup and explain why heap or table fetches, not tree depth, usually dominate the cost.',
    'Predict which WHERE clauses a composite index can serve (leftmost prefix, equality then range) and when skip scan helps.',
    'Explain clustered (InnoDB) versus heap (PostgreSQL) storage, and design covering and expression indexes.',
    'Read EXPLAIN output well enough to tell an index scan, a bitmap scan, an index-only scan and a sequential scan apart.',
    'Weigh selectivity and write cost, and choose between B-tree, hash, GIN and BRIN.'
  ],
  sections: [
    {
      id: 'btree',
      title: 'An index is a second, sorted copy of some columns',
      html: `
<p>A phone book is sorted by surname, so you can find "Kowalski" in a few page turns instead of reading every page. A database index works the same way: it is a separate structure holding a <em>sorted copy</em> of one or more columns,
plus a pointer from each entry back to the full row. Without an index, the database must read every row of the table: a <strong>sequential scan</strong>.</p>
<p>The default index in PostgreSQL and InnoDB is a <dfn data-g="b-plus-tree">B+tree</dfn> (PostgreSQL calls it "btree"). It is a balanced tree of fixed-size pages:</p>
<ul>
<li>the <strong>leaf pages</strong> hold every indexed value in sorted order, each with a pointer to its row, and are linked to their neighbours so a range can be read left to right;</li>
<li>the <strong>inner pages</strong> (and the single <strong>root</strong>) hold only separator keys that tell a search which child page to visit.</li>
</ul>
<p>Because each page holds hundreds of entries, the tree stays very shallow. We measured a real one with PostgreSQL's <code>pageinspect</code> extension.</p>
<div class="callout"><span class="callout-title">Worked example: the shape of a real B+tree (PostgreSQL 17)</span>
<p>Table <code>orders(id bigint PRIMARY KEY, customer_id int, created_at timestamptz, status text, total numeric)</code> with 1,000,000 rows. The primary-key index <code>orders_pkey</code>:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Level</th><th scope="col">Pages</th><th scope="col">Entries per page (average)</th></tr></thead><tbody>
<tr><td>root</td><td>1</td><td>10</td></tr><tr><td>inner</td><td>10</td><td>274</td></tr><tr><td>leaf</td><td>2,733</td><td>367 (8 kB pages, 16-byte entries)</td></tr></tbody></table></div>
<p>So any single key is found by reading <strong>3 index pages</strong>. The index is 21 MB; the table itself is 65 MB.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (from the notes, Database p.12–13): "an index is a logical structure"</span>
<p>It is physical. An index has its own pages on disk and its own copy of the indexed values (21 MB for the primary key above), it must be written on every insert, and it takes up space in memory. Partitioning and indexing are both physical choices.</p></aside>`,
      widgets: [
        { type: 'stepper', title: 'One indexed lookup, page by page (PostgreSQL 17, 1,000,000 orders)',
          intro: '<p>Query: <code>SELECT * FROM orders WHERE customer_id = 42</code>, using the composite index on <code>(customer_id, created_at)</code>. The page counts come from <code>EXPLAIN (ANALYZE, BUFFERS)</code>.</p>',
          steps: [
            { title: 'Root page', caption: 'The search starts at the root page. Its 10 separator keys say which inner page can contain customer_id 42. One page read.',
              html: '<svg viewBox="0 0 600 220" width="100%" role="img" aria-labelledby="bt1t"><title id="bt1t">B+tree with the root page highlighted</title><g fill="none" stroke="currentColor" stroke-width="2"><rect x="250" y="10" width="100" height="36" rx="5" stroke-width="5"/><rect x="60" y="85" width="100" height="36" rx="5"/><rect x="250" y="85" width="100" height="36" rx="5"/><rect x="440" y="85" width="100" height="36" rx="5"/><rect x="10" y="160" width="80" height="36" rx="5"/><rect x="110" y="160" width="80" height="36" rx="5"/><rect x="260" y="160" width="80" height="36" rx="5"/><rect x="410" y="160" width="80" height="36" rx="5"/><rect x="510" y="160" width="80" height="36" rx="5"/><path d="M300 46 L110 85 M300 46 L300 85 M300 46 L490 85 M110 121 L50 160 M110 121 L150 160 M300 121 L300 160 M490 121 L450 160 M490 121 L550 160"/></g><g fill="currentColor" font-size="14" text-anchor="middle"><text x="300" y="33">root</text><text x="110" y="108">inner</text><text x="300" y="108">inner</text><text x="490" y="108">inner</text><text x="50" y="183">leaf</text><text x="150" y="183">leaf</text><text x="300" y="183">leaf</text><text x="450" y="183">leaf</text><text x="550" y="183">leaf</text><text x="300" y="214">reads so far: 1 index page</text></g></svg>' },
            { title: 'Inner page', caption: 'The chosen inner page (about 274 separators) points to the leaf page where entries for customer 42 begin. Two index pages read.',
              html: '<svg viewBox="0 0 600 220" width="100%" role="img" aria-labelledby="bt2t"><title id="bt2t">B+tree with one inner page highlighted</title><g fill="none" stroke="currentColor" stroke-width="2"><rect x="250" y="10" width="100" height="36" rx="5"/><rect x="60" y="85" width="100" height="36" rx="5" stroke-width="5"/><rect x="250" y="85" width="100" height="36" rx="5"/><rect x="440" y="85" width="100" height="36" rx="5"/><rect x="10" y="160" width="80" height="36" rx="5"/><rect x="110" y="160" width="80" height="36" rx="5"/><rect x="260" y="160" width="80" height="36" rx="5"/><rect x="410" y="160" width="80" height="36" rx="5"/><rect x="510" y="160" width="80" height="36" rx="5"/><path d="M300 46 L110 85 M300 46 L300 85 M300 46 L490 85 M110 121 L50 160 M110 121 L150 160 M300 121 L300 160 M490 121 L450 160 M490 121 L550 160"/></g><g fill="currentColor" font-size="14" text-anchor="middle"><text x="300" y="33">root</text><text x="110" y="108">inner</text><text x="300" y="108">inner</text><text x="490" y="108">inner</text><text x="50" y="183">leaf</text><text x="150" y="183">leaf</text><text x="300" y="183">leaf</text><text x="450" y="183">leaf</text><text x="550" y="183">leaf</text><text x="300" y="214">reads so far: 2 index pages</text></g></svg>' },
            { title: 'Leaf pages', caption: 'The leaf holds the sorted entries (42, created_at) → row pointer. Customer 42 has 100 orders, and their entries sit next to each other. EXPLAIN reported 4 index pages read in total.',
              html: '<svg viewBox="0 0 600 220" width="100%" role="img" aria-labelledby="bt3t"><title id="bt3t">B+tree with a leaf page highlighted and the leaf chain arrow</title><g fill="none" stroke="currentColor" stroke-width="2"><rect x="250" y="10" width="100" height="36" rx="5"/><rect x="60" y="85" width="100" height="36" rx="5"/><rect x="250" y="85" width="100" height="36" rx="5"/><rect x="440" y="85" width="100" height="36" rx="5"/><rect x="10" y="160" width="80" height="36" rx="5"/><rect x="110" y="160" width="80" height="36" rx="5" stroke-width="5"/><rect x="260" y="160" width="80" height="36" rx="5"/><rect x="410" y="160" width="80" height="36" rx="5"/><rect x="510" y="160" width="80" height="36" rx="5"/><path d="M300 46 L110 85 M300 46 L300 85 M300 46 L490 85 M110 121 L50 160 M110 121 L150 160 M300 121 L300 160 M490 121 L450 160 M490 121 L550 160 M90 178 L110 178 M190 178 L260 178 M340 178 L410 178 M490 178 L510 178"/></g><g fill="currentColor" font-size="14" text-anchor="middle"><text x="300" y="33">root</text><text x="110" y="108">inner</text><text x="300" y="108">inner</text><text x="490" y="108">inner</text><text x="50" y="183">leaf</text><text x="150" y="183">42 …</text><text x="300" y="183">leaf</text><text x="450" y="183">leaf</text><text x="550" y="183">leaf</text><text x="300" y="214">index pages read: 4 (leaves are linked left to right)</text></g></svg>' },
            { title: 'Table (heap) pages', caption: 'Each entry points to a row somewhere in the table. The 100 orders of customer 42 were inserted at different times, so they live on 100 different table pages: 100 more page reads. That is 4 index pages against 100 table pages.',
              html: '<svg viewBox="0 0 600 220" width="100%" role="img" aria-labelledby="bt4t"><title id="bt4t">One leaf page with arrows to many scattered table pages</title><g fill="none" stroke="currentColor" stroke-width="2"><rect x="250" y="10" width="100" height="36" rx="5" stroke-width="5"/><path d="M300 46 L40 130 M300 46 L120 130 M300 46 L200 130 M300 46 L280 130 M300 46 L360 130 M300 46 L440 130 M300 46 L520 130"/><rect x="20" y="130" width="40" height="40"/><rect x="100" y="130" width="40" height="40"/><rect x="180" y="130" width="40" height="40"/><rect x="260" y="130" width="40" height="40"/><rect x="340" y="130" width="40" height="40"/><rect x="420" y="130" width="40" height="40"/><rect x="500" y="130" width="40" height="40"/></g><g fill="currentColor" font-size="14" text-anchor="middle"><text x="300" y="33">leaf: 42 …</text><text x="560" y="156" text-anchor="start">…</text><text x="300" y="205">table pages read: 100 (one per matching row)</text></g></svg>' }
          ] },
        { type: 'calc', title: 'How tall is a B+tree? (approximate)',
          intro: '<p>Defaults are the averages measured on PostgreSQL 17 for a bigint primary key with 8 kB pages. Wider keys mean fewer entries per page.</p>',
          inputs: [
            { id: 'rows', label: 'Rows in the table', value: 1000000, min: 1, max: 100000000000, step: 1 },
            { id: 'leaf', label: 'Entries per leaf page', value: 367, min: 2, max: 2000, step: 1 },
            { id: 'inner', label: 'Entries per inner page', value: 274, min: 2, max: 2000, step: 1 }
          ],
          compute: function (v) {
            var rows = Math.max(1, Math.floor(v.rows)), leaf = Math.max(2, Math.floor(v.leaf)), inner = Math.max(2, Math.floor(v.inner));
            var pages = Math.ceil(rows / leaf), levels = 1, total = pages, per = [pages];
            while (pages > 1) { pages = Math.ceil(pages / inner); levels++; total += pages; per.push(pages); }
            return { rows: [
              { label: 'Leaf pages', value: per[0].toLocaleString('en-US') },
              { label: 'Levels (root to leaf)', value: levels, emph: true },
              { label: 'Index pages read to find one key', value: levels },
              { label: 'Total index pages', value: total.toLocaleString('en-US') }
            ], explain: '<p>Pages per level, leaf first: ' + per.map(function (n) { return n.toLocaleString('en-US'); }).join(' → ') + '. With the defaults this gives 2,725 leaves and 3 levels; the real index had 2,733 leaves and 3 levels. Each extra level multiplies capacity by the inner fan-out, so with these fan-outs 2 billion rows need only 5 levels.</p>' };
          } }
      ]
    },
    {
      id: 'clustered',
      title: 'Clustered (InnoDB) versus heap (PostgreSQL)',
      html: `
<p>Where do the rows themselves live? The two engines answer differently, and it changes what an index entry points to.</p>
<ul>
<li><strong>InnoDB: the table <em>is</em> the primary-key index.</strong> Every InnoDB table has a <dfn data-g="clustered-index">clustered index</dfn>: the PRIMARY KEY B+tree, whose leaf pages hold the whole rows, in key order. (Without a primary key, InnoDB uses the first suitable UNIQUE NOT NULL index, or else a hidden row id.)
A <dfn data-g="secondary-index">secondary index</dfn> stores the indexed columns plus the <em>primary-key value</em>. A lookup through it finds the PK, then walks the clustered index a second time to fetch the row.</li>
<li><strong>PostgreSQL: the table is a heap.</strong> Rows are stored in no particular order, and <em>every</em> index, including the primary key, stores a physical row address (page and slot). <code>CLUSTER</code> can reorder a table once, but the order is not maintained afterwards.</li>
</ul>
<p>Consequences you can see in a plan: in InnoDB a primary-key lookup reads the row straight from the PK leaf, and a secondary index already "covers" the primary-key column for free. MySQL 8.4 showed this for <code>SELECT id, created_at FROM orders WHERE customer_id = 42</code>:</p>
<pre><code class="language-bash">-&gt; Covering index lookup on orders using orders_cust_created (customer_id=42)  (cost=10.3 rows=100)</code></pre>
<p>The index is on <code>(customer_id, created_at)</code> only, yet <code>id</code> needs no table access, because every InnoDB secondary entry carries the primary key.
The flip side: a wide primary key makes every secondary index wider, and random keys (such as random UUIDs) insert into random leaf pages of the clustered index. Choosing keys is covered in lesson 10.1.</p>`
    },
    {
      id: 'composite',
      title: 'Composite indexes and the leftmost prefix',
      html: `
<p>A <dfn data-g="composite-index">composite index</dfn> on <code>(customer_id, created_at)</code> is sorted by <code>customer_id</code> first and, within each customer, by <code>created_at</code>: like a phone book sorted by surname, then first name.
It can find "all orders of customer 42" or "orders of customer 42 after 1 November" quickly. It cannot find "all orders after 1 November" quickly, just as a phone book cannot list everyone called "Anna" without reading every page. This is the <dfn data-g="leftmost-prefix">leftmost-prefix rule</dfn>.</p>
<div class="callout"><span class="callout-title">Worked example: four queries, one composite index (real plans)</span>
<p>PostgreSQL 17, 1,000,000 orders, 10,000 customers, index <code>orders_cust_created (customer_id, created_at)</code>, plans from <code>EXPLAIN (ANALYZE, BUFFERS)</code>:</p>
<pre><code class="language-sql">-- Q1: leading column only                       → uses the index
SELECT * FROM orders WHERE customer_id = 42;
--   Bitmap Heap Scan on orders (actual rows=100)
--     Heap Blocks: exact=100
--     -&gt;  Bitmap Index Scan on orders_cust_created
--           Index Cond: (customer_id = 42)

-- Q2: equality on the first column, range on the second → both bound the scan
SELECT * FROM orders WHERE customer_id = 42 AND created_at &gt; '2026-11-01';
--   Bitmap Index Scan on orders_cust_created (actual rows=12)
--     Index Cond: ((customer_id = 42) AND (created_at &gt; '2026-11-01 00:00:00+00'))

-- Q3: second column only                        → no usable prefix: sequential scan
SELECT * FROM orders WHERE created_at &gt; '2026-11-01';
--   Seq Scan on orders (actual rows=124480)
--     Rows Removed by Filter: 875520

-- Q4: only columns that are in the index        → index-only scan (next section)
SELECT created_at FROM orders WHERE customer_id = 42;
--   Index Only Scan using orders_cust_created on orders (actual rows=100)
--     Heap Fetches: 0</code></pre>
<p>MySQL 8.4 made the same choices on a 200,000-row copy: <code>Index lookup … (customer_id=42)</code> for Q1, <code>Index range scan … over (customer_id = 42 AND '2026-11-01 00:00:00' &lt; created_at)</code> for Q2 and <code>Table scan on orders</code> for Q3.</p></div>
<p><strong>Column order rule of thumb:</strong> put columns compared with <code>=</code> first and the range column (<code>&gt;</code>, <code>BETWEEN</code>, <code>ORDER BY</code>) last. Once the index meets a range, later columns can no longer narrow the scan.</p>
<p><strong>Skip scan</strong> is the exception to the leftmost-prefix rule. If the leading column has only a few distinct values, the engine can jump through the index once per value. MySQL has it (since 8.0). With a second index on <code>(status, created_at)</code>, where <code>status</code> has just two values, MySQL 8.4 answered a <code>created_at</code>-only query like this:</p>
<pre><code class="language-bash">-&gt; Covering index skip scan on orders using orders_status_created over '2026-12-01 00:00:00' &lt; created_at
   Extra: Using where; Using index for skip scan</code></pre>
<aside class="callout legacy"><span class="callout-title">🕰️ Changed in PostgreSQL 18: B-tree skip scan</span>
<p>Up to PostgreSQL 17 (the version run here), a B-tree could not skip over its leading column, which is why Q3 above is a sequential scan. PostgreSQL 18 added skip scan for B-tree indexes. The manual says it pays off only when the leading column has few distinct values.
With 10,000 customers it would not help Q3 anyway. (Not executed here.) The old advice "never query a composite index without its first column" is now "usually don't".</p></aside>`
    },
    {
      id: 'covering',
      title: 'Covering indexes and index-only scans',
      html: `
<p>The stepper showed that table pages, not index pages, are the expensive part. If the index already holds every column the query needs, the database can skip the table. That is a <dfn data-g="covering-index">covering index</dfn>, and PostgreSQL's plan says <dfn data-g="index-only-scan">Index Only Scan</dfn>.</p>
<p>PostgreSQL has a catch. Because of MVCC (lesson 10.6), an index entry does not say whether its row version is visible to your transaction. The planner can skip the table only for pages the <dfn data-g="visibility-map">visibility map</dfn> marks "all-visible", and <code>VACUUM</code> sets those marks.
<code>Heap Fetches</code> in the plan counts the rows that still had to be checked in the table.</p>
<div class="callout"><span class="callout-title">Worked example: Heap Fetches before and after VACUUM (PostgreSQL 17)</span>
<pre><code class="language-sql">SELECT created_at FROM orders WHERE customer_id = 42;   -- 100 rows each time</code></pre>
<div class="table-scroll"><table><thead><tr><th scope="col">Situation</th><th scope="col">Heap Fetches</th><th scope="col">Buffers hit</th></tr></thead><tbody>
<tr><td>After <code>VACUUM ANALYZE</code> of the freshly loaded table</td><td>0</td><td>5</td></tr>
<tr><td>After <code>UPDATE orders SET total = total WHERE customer_id = 42</code></td><td>200</td><td>205</td></tr>
<tr><td>After a plain <code>VACUUM</code></td><td>50</td><td>55</td></tr>
<tr><td>After <code>VACUUM (INDEX_CLEANUP ON)</code></td><td>0</td><td>5</td></tr></tbody></table></div>
<p>The UPDATE created new row versions, so the index briefly held 200 entries for 100 live rows and the touched pages lost their all-visible mark. The plain VACUUM report explained the 50: "index scan bypassed: 100 pages from table (1.20% of total) have 100 dead item identifiers". With so few dead rows, VACUUM skipped index cleanup, and those pages stayed not-all-visible.
Forcing index cleanup brought Heap Fetches back to 0.</p></div>
<p>To make a query covering without adding sort columns, PostgreSQL offers <code>INCLUDE</code>: the extra columns are stored in the leaf entries but are not part of the sort key.</p>
<pre><code class="language-sql">CREATE INDEX orders_cust_created_incl ON orders (customer_id, created_at) INCLUDE (total);
SELECT created_at, total FROM orders WHERE customer_id = 42;
--   before: Bitmap Heap Scan on orders
--   after:  Index Only Scan using orders_cust_created_incl on orders (actual rows=100)
--             Heap Fetches: 0</code></pre>`
    },
    {
      id: 'selectivity',
      title: 'Selectivity, functions, and when indexes hurt',
      html: `
<p>An index pays off when it lets the database <em>skip most of the table</em>. <dfn data-g="selectivity">Selectivity</dfn> is the fraction of rows a condition keeps. When the fraction is large, following thousands of index pointers to scattered table pages costs more than reading the table in order, so the planner picks a sequential scan even though an index exists.</p>
<div class="callout"><span class="callout-title">Worked example: one index, two values (PostgreSQL 17)</span>
<p>Index on <code>orders(status)</code>. 950,000 rows are 'shipped' and 50,000 are 'new'.</p>
<pre><code class="language-sql">EXPLAIN SELECT * FROM orders WHERE status = 'shipped';   -- Seq Scan on orders   (95% of rows)
EXPLAIN SELECT * FROM orders WHERE status = 'new';       -- Index Scan using orders_status on orders   (5%)</code></pre>
<p>Same index, same column: the plan depends on the value, because the planner reads the value distribution from the statistics that <code>ANALYZE</code> collects (lesson 10.9).</p></div>
<p><strong>Functions hide the column.</strong> An index on <code>email</code> stores <code>email</code>, not <code>lower(email)</code>, so the planner cannot use it for a function of the column:</p>
<pre><code class="language-sql">-- index on users(email), 100,000 users
EXPLAIN SELECT id FROM users WHERE lower(email) = 'user4242@example.com';
--   Seq Scan on users   Filter: (lower(email) = 'user4242@example.com'::text)
CREATE INDEX users_lower_email ON users (lower(email));     -- an expression index
--   Index Scan using users_lower_email on users   Index Cond: (lower(email) = …)</code></pre>
<p>The same applies to <code>WHERE YEAR(created_at) = 2026</code>: rewrite it as a range (<code>created_at &gt;= '2026-01-01' AND created_at &lt; '2027-01-01'</code>), which MySQL 8.4 turned into an index range scan. MySQL also supports functional key parts (expression indexes).
An <dfn data-g="expression-index">expression index</dfn> helps only queries that use exactly the same expression.</p>
<div class="callout"><span class="callout-title">Worked example: what each extra index costs on insert</span>
<p>Inserting 200,000 rows into an empty PostgreSQL 17 table with 0 to 5 single-column B-tree indexes (three runs each, one laptop, so read the trend rather than the exact numbers):</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Indexes</th><th scope="col">Run 1 (ms)</th><th scope="col">Run 2 (ms)</th><th scope="col">Run 3 (ms)</th></tr></thead><tbody>
<tr><td>0</td><td>624</td><td>572</td><td>625</td></tr><tr><td>1</td><td>1,025</td><td>1,074</td><td>1,094</td></tr><tr><td>2</td><td>1,805</td><td>1,842</td><td>1,769</td></tr>
<tr><td>3</td><td>2,198</td><td>2,470</td><td>2,063</td></tr><tr><td>4</td><td>3,388</td><td>3,406</td><td>3,499</td></tr><tr><td>5</td><td>4,292</td><td>4,216</td><td>3,792</td></tr></tbody></table></div>
<p>Five indexes made the load about 7 times slower than none. Every insert, and every update of an indexed column, must also update every index. Indexes also take disk space and compete for memory with the table.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Indexing every column "for performance".</strong> Writes slow down with each index, and single-column indexes rarely match multi-column queries. Index for the queries you actually run.</li>
<li><strong>Wrong composite order:</strong> <code>(created_at, customer_id)</code> for queries that filter on <code>customer_id = ?</code> and a date range. Equality columns first.</li>
<li><strong>Wrapping an indexed column in a function</strong> (<code>lower(email)</code>, <code>YEAR(created_at)</code>, <code>CAST</code>) and expecting the plain index to work.</li>
<li><strong>"The index exists, so it will be used."</strong> Low selectivity, stale statistics, or a tiny table all make a sequential scan the right choice.</li>
<li><strong>Calling an index "logical"</strong> (notes p.12–13): it is a physical structure with its own pages.</li>
</ul></aside>`
    },
    {
      id: 'types',
      title: 'Beyond B-tree: hash, GIN, BRIN and friends',
      html: `
<p>PostgreSQL offers six index types: B-tree, Hash, GiST, SP-GiST, GIN and BRIN. B-tree is the default, and it handles equality, ranges and sorting. The others solve specific problems.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Type</th><th scope="col">Good for</th><th scope="col">What we measured on PostgreSQL 17</th></tr></thead><tbody>
<tr><td><strong>Hash</strong></td><td>Equality only (<code>=</code>).</td><td><code>WHERE email = '…'</code> → Index Scan using the hash index; <code>WHERE email &gt; '…'</code> → Seq Scan. A B-tree does both, so hash indexes are rarely worth it.</td></tr>
<tr><td><strong><dfn data-g="gin-index">GIN</dfn></strong></td><td>Values that contain many items: arrays, <code>jsonb</code>, full-text search. It is an inverted index: item → rows.</td><td><code>WHERE tags @&gt; ARRAY['clearance']</code> on 200,000 products → Bitmap Index Scan on the GIN index (200 matches).</td></tr>
<tr><td><strong><dfn data-g="brin-index">BRIN</dfn></strong></td><td>Huge tables whose physical order follows a column, such as append-only time series. It stores only the min and max per block range.</td><td>On <code>created_at</code> (rising with insert order): BRIN 24 kB versus B-tree 21 MB. A one-day query read 143 table blocks ("lossy") and rechecked 14,178 extra rows.</td></tr>
<tr><td><strong>GiST / SP-GiST</strong></td><td>Geometric data, ranges, nearest-neighbour and exclusion constraints.</td><td>Not measured here.</td></tr></tbody></table></div>
<p>InnoDB offers B-tree indexes for normal columns plus <code>FULLTEXT</code> and <code>SPATIAL</code> indexes. It can also build an internal "adaptive hash index" over hot index pages by itself; that feature was OFF on the MySQL 8.4.13 server used here (<code>innodb_adaptive_hash_index</code>). A <strong>partial index</strong> in PostgreSQL (<code>CREATE INDEX … WHERE status = 'new'</code>) indexes only the rows a hot query needs.</p>`,
      widget: { type: 'decision', title: 'Which index should I add?', start: 'q1',
        nodes: {
          q1: { q: 'What does the slow query filter or sort on?', options: [
            { label: 'One or more plain columns with =, ranges or ORDER BY', next: 'q2' },
            { label: 'An expression such as lower(email)', result: 'expr' },
            { label: 'Items inside an array, a jsonb document or text (contains, full-text)', result: 'gin' },
            { label: 'A timestamp or id on a huge append-only table', result: 'brin' }] },
          q2: { q: 'Does the condition keep only a small fraction of rows?', options: [
            { label: 'Yes, a small fraction', next: 'q3' },
            { label: 'No, it keeps a large fraction (for example 95% "shipped")', result: 'none' }] },
          q3: { q: 'Several columns in the WHERE clause?', options: [
            { label: 'Yes', result: 'composite' },
            { label: 'No, one column', result: 'btree' }] }
        },
        results: {
          expr: { title: 'Expression index', html: '<p><code>CREATE INDEX ON users (lower(email))</code>. The query must use the same expression. Alternatively, store the value already normalised.</p>' },
          gin: { title: 'GIN index', html: '<p>Inverted index for <code>@&gt;</code>, <code>?</code> and full-text operators. Fast to search, slower to update than a B-tree.</p>' },
          brin: { title: 'BRIN index (PostgreSQL)', html: '<p>Tiny and cheap to maintain, but only useful when the physical row order follows the column. Expect a lossy scan with rechecks.</p>' },
          none: { title: 'Probably no index for this condition', html: '<p>The planner will choose a sequential scan anyway. Look for a more selective condition, a partial index on the rare value, or a summary table.</p>' },
          composite: { title: 'Composite B-tree, equality columns first', html: '<p>Order the columns as equality, then range or sort. Consider <code>INCLUDE</code> (PostgreSQL) for a covering index on a hot query. Check the plan with EXPLAIN.</p>' },
          btree: { title: 'Single-column B-tree', html: '<p>The default. Check whether an existing composite index already starts with this column, which would make a new index redundant.</p>' }
        } }
    },
    {
      id: 'deeper',
      title: 'Interview angle and going deeper',
      html: `
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why did the planner choose a sequential scan even though an index exists?" Low selectivity (95% of rows match), many scattered table fetches, a function on the column, a non-leading composite column, stale statistics, or a small table.</li>
<li>"Clustered vs non-clustered?" InnoDB: the PK index holds the rows; secondary indexes hold the PK and need a second lookup. PostgreSQL: heap table, every index points to a row address.</li>
<li>"Design the index for <code>WHERE customer_id = ? AND created_at &gt; ? ORDER BY created_at</code>." <code>(customer_id, created_at)</code>; add <code>INCLUDE</code> columns for an index-only scan if the query is hot.</li>
<li>Senior: "Insert latency doubled after a 'performance' PR." Count the indexes it added; each one is written on every insert. Remove indexes that no query uses.</li></ul></aside>
<details class="deeper"><summary>🔬 Go deeper: partial indexes, visibility and the InnoDB change buffer</summary><div>
<p><strong>Partial indexes.</strong> <code>CREATE INDEX ON orders (created_at) WHERE status = 'new'</code> indexes only the 5% of rows a work queue reads. It is small and cheap to maintain, and the planner uses it when the query's WHERE clause implies the index's condition.</p>
<p><strong>Why index-only scans depend on VACUUM.</strong> The visibility map has one bit per heap page meaning "every row here is visible to everyone". Any change clears it, and only VACUUM sets it again. Tables with constant updates rarely get clean index-only scans; append-mostly tables do.</p>
<p><strong>Bitmap scans.</strong> For Q1 the planner first collected all 100 row addresses from the index, sorted them by page, then read each table page once ("Bitmap Heap Scan"). That turns random reads into ordered ones. It sits between a plain index scan (few rows) and a sequential scan (many rows). Lesson 10.9 reads plans in detail.</p>
<p><strong>InnoDB change buffer</strong> <span class="uncertain">(not researched for this lesson)</span>: InnoDB can postpone some secondary-index changes when the affected pages are not in memory. Check the MySQL manual for its current behaviour before relying on it.</p>
</div></details>`
    }
  ],
  takeaways: [
    'An index is a separate physical B+tree: a sorted copy of some columns with pointers to rows. 1,000,000 rows needed just 3 levels (PostgreSQL 17).',
    'Fetching the rows, not walking the tree, is usually the cost: customer 42\'s lookup read 4 index pages and 100 table pages.',
    'InnoDB stores rows inside the primary-key index (clustered); secondary indexes carry the PK. PostgreSQL tables are heaps and every index points to a row address.',
    'Composite indexes serve their leftmost prefix: equality columns first, the range column last. Skip scan (MySQL; PostgreSQL 18+) helps only with few leading values.',
    'Covering indexes avoid table access; in PostgreSQL index-only scans also need VACUUM to mark pages all-visible. INCLUDE adds payload columns.',
    'Low selectivity and functions on columns defeat plain indexes; every index slows every write. Use hash, GIN or BRIN only for their specific jobs.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'A composite index exists on <code>(customer_id, created_at)</code>. Which WHERE clause can it NOT narrow down on PostgreSQL 17?',
      choices: ['<code>created_at &gt; \'2026-11-01\'</code>', '<code>customer_id = 42</code>', '<code>customer_id = 42 AND created_at &gt; \'2026-11-01\'</code>', '<code>customer_id IN (1, 2) </code>'], answer: 0,
      explain: '<p>The index is sorted by customer_id first. Without a condition on it, there is no usable prefix: PostgreSQL 17 chose a Seq Scan (124,480 rows kept, 875,520 removed). PostgreSQL 18 added skip scan, which helps only when the leading column has few distinct values.</p>' },
    { id: 'q2', type: 'tf', prompt: 'An index is a logical structure that takes no extra storage.', answer: false,
      explain: '<p>False (the notes say "logical"). The primary-key index of the 1,000,000-row orders table took 21 MB of its own pages, and it is written on every insert.</p>' },
    { id: 'q3', type: 'fill', prompt: 'How many levels (root to leaf) did the B+tree primary-key index of the 1,000,000-row table have on PostgreSQL 17?',
      answer: '3', accept: ['three'],
      explain: '<p>Root (10 entries) → 10 inner pages (about 274 entries each) → 2,733 leaf pages (about 367 entries each). Three page reads find any key.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'In InnoDB, what does a secondary-index entry store besides the indexed columns?',
      choices: ['The primary-key value of the row', 'The physical page and slot of the row', 'The whole row', 'Nothing else'], answer: 0,
      explain: '<p>InnoDB finds the row by looking up that PK in the clustered index. That is why MySQL 8.4 reported a "Covering index lookup" for <code>SELECT id, created_at … WHERE customer_id = 42</code> even though <code>id</code> is not in the index definition. PostgreSQL indexes store a physical row address instead.</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>A PostgreSQL table has an index on <code>status</code>. 95% of rows are \'shipped\' and 5% are \'new\'. A developer sees <code>Seq Scan</code> for <code>WHERE status = \'shipped\'</code> and wants to force the index.</p>',
      prompt: 'What is the best response?',
      choices: ['Leave it: reading 95% of the table through the index would be slower than one sequential pass', 'Rebuild the index; it must be corrupt', 'Add a second identical index', 'Wrap the column in lower() so the planner reconsiders'], answer: 0,
      explain: '<p>The planner chose the index only for \'new\' (5%). For a condition that keeps almost every row, scattered index fetches cost more than reading the table in order. Indexes pay off for selective conditions.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'After an UPDATE of 100 rows, an Index Only Scan reported <code>Heap Fetches: 200</code>. What brought it back to 0?',
      choices: ['VACUUM (with index cleanup), which marks pages all-visible again', 'ANALYZE', 'REINDEX of the table', 'Restarting the server'], answer: 0,
      explain: '<p>Index-only scans skip the table only for pages the visibility map marks all-visible. The update cleared those bits. A plain VACUUM skipped index cleanup (few dead rows) and left 50 fetches; <code>VACUUM (INDEX_CLEANUP ON)</code> gave 0.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'Which query can use a plain index on <code>users(email)</code>?',
      choices: ['<code>WHERE email = \'User4242@Example.com\'</code>', '<code>WHERE lower(email) = \'user4242@example.com\'</code>', '<code>WHERE email LIKE \'%@example.com\'</code>', '<code>WHERE upper(email) = \'USER4242@EXAMPLE.COM\'</code>'], answer: 0,
      explain: '<p>The index stores email as written. Functions of the column need an expression index on the same expression (PostgreSQL 17 switched from Seq Scan to Index Scan after <code>CREATE INDEX ON users (lower(email))</code>). A leading wildcard cannot use a B-tree either.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'Which index type is tiny and suits a huge append-only table queried by time range?',
      choices: ['BRIN', 'Hash', 'GIN', 'A B-tree on every column'], answer: 0,
      explain: '<p>BRIN stores min and max per block range: 24 kB versus 21 MB for a B-tree on the same 1,000,000 timestamps. It works because rows were inserted in time order; results need a recheck.</p>' },
    { id: 'q9', type: 'tf', prompt: 'Adding indexes can slow down INSERTs, because every index must be updated for every new row.', answer: true,
      explain: '<p>True. Loading 200,000 rows took about 600 ms with no index and about 4,000 ms with five single-column indexes on PostgreSQL 17 (one machine).</p>' },
    { id: 'q10', type: 'scenario', stem: '<p>A hot query is <code>SELECT created_at, total FROM orders WHERE customer_id = ?</code>. There is already an index on <code>(customer_id, created_at)</code>, and the plan is a Bitmap Heap Scan.</p>',
      prompt: 'Which PostgreSQL change lets it become an index-only scan without changing the sort order of the index?',
      choices: ['<code>CREATE INDEX … ON orders (customer_id, created_at) INCLUDE (total)</code>', '<code>CREATE INDEX … ON orders (total)</code>', '<code>CREATE INDEX … USING hash (customer_id)</code>', 'Run ANALYZE'], answer: 0,
      explain: '<p>INCLUDE stores <code>total</code> in the leaf entries as payload. On PostgreSQL 17 the plan became <code>Index Only Scan … Heap Fetches: 0</code> after VACUUM ANALYZE.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'B+tree in one sentence', back: 'A balanced tree of pages: inner pages hold separators, linked leaf pages hold every key in order with a pointer to the row.' },
    { id: 'f2', front: 'Leftmost-prefix rule', back: 'An index on (a, b, c) serves conditions on a; a, b; a, b, c. Not b or c alone (except via skip scan with few distinct a values).' },
    { id: 'f3', front: 'Equality first, range last', back: 'In a composite index, put = columns before the range/sort column; after the first range, later columns cannot narrow the scan.' },
    { id: 'f4', front: 'Clustered index (InnoDB)', back: 'The PRIMARY KEY B+tree whose leaves are the rows. Secondary indexes store the PK and look the row up through it.' },
    { id: 'f5', front: 'Heap table (PostgreSQL)', back: 'Rows stored in no order; every index, including the PK, stores a physical row address.' },
    { id: 'f6', front: 'Covering index / index-only scan', back: 'The index holds every column the query needs, so the table is skipped. PostgreSQL also needs all-visible pages (VACUUM); INCLUDE adds payload columns.' },
    { id: 'f7', front: 'Selectivity', back: 'The fraction of rows a condition keeps. Low fraction → index; high fraction → sequential scan is cheaper.' },
    { id: 'f8', front: 'Expression index', back: 'Indexes the result of an expression, e.g. lower(email). Only queries using the same expression benefit.' },
    { id: 'f9', front: 'GIN vs BRIN', back: 'GIN: inverted index for items inside arrays, jsonb, full text. BRIN: min/max per block range, tiny, for physically ordered huge tables.' },
    { id: 'f10', front: 'Hash index', back: 'Equality only. A B-tree also does equality plus ranges and sorting, so hash is rarely the better choice.' },
    { id: 'f11', front: 'Cost of an index', back: 'Disk, memory, and work on every insert and on updates of indexed columns. 5 indexes made a bulk load ~7× slower in our test.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Index designer.</strong> Choose the smallest set of PostgreSQL indexes for these queries on <code>orders</code>:</p><ol><li><code>WHERE customer_id = ? ORDER BY created_at DESC LIMIT 20</code></li><li><code>WHERE customer_id = ? AND created_at &gt;= ? AND created_at &lt; ?</code></li><li><code>SELECT created_at, total WHERE customer_id = ?</code> (hot)</li><li><code>WHERE lower(coupon_code) = ?</code></li></ol>',
      hint: '<p>One composite index can serve several queries if they share its leftmost prefix.</p>',
      solution: '<p>Two indexes. (1) <code>(customer_id, created_at) INCLUDE (total)</code> serves queries 1–3: equality on the first column, then range or descending order on the second (a B-tree can be read backwards), and INCLUDE makes query 3 index-only (verify Heap Fetches after VACUUM). (2) <code>(lower(coupon_code))</code> for query 4, an expression index. Adding a separate <code>(customer_id)</code> index would be redundant: it is a prefix of (1).</p>' },
    { id: 'e2',
      prompt: '<p><strong>Height estimate.</strong> A table has 2 billion rows. Leaf pages hold about 367 entries and inner pages about 274. How many levels does the B+tree need, and how many index pages does one key lookup read? Check with the calculator.</p>',
      solution: '<p>Leaves: ceil(2,000,000,000 / 367) = 5,449,592. Next level: ceil(5,449,592 / 274) = 19,890; then 73; then 1 (root). That is <strong>5 levels</strong>, so 5 index page reads per key lookup, plus the table page. Even at this size the tree is shallow; the root and inner pages are usually cached, so in practice the leaf and the table page dominate. (These are estimates from the measured fan-out of a bigint key, not a measurement at 2 billion rows.)</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Database_29Dec25.pdf', pages: '12–13', note: 'partitioning vs indexing table; "logical structure" corrected (D-P6)' },
    { kind: 'web', title: '11.2 Index Types (PostgreSQL 19 documentation)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/indexes-types.html', retrieved: '2026-12-02' },
    { kind: 'web', title: '11.3 Multicolumn Indexes (PostgreSQL 19 documentation)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/indexes-multicolumn.html', retrieved: '2026-12-02' },
    { kind: 'web', title: '11.9 Index-Only Scans and Covering Indexes (PostgreSQL 19 documentation)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/indexes-index-only-scans.html', retrieved: '2026-12-02' },
    { kind: 'web', title: '14.1 Using EXPLAIN (PostgreSQL 19 documentation)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/using-explain.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'PostgreSQL 18 Release Notes (B-tree skip scan)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/18/release-18.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4: Clustered and Secondary Indexes', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4: CREATE INDEX (FULLTEXT, SPATIAL, functional key parts)', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/create-index.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4: Adaptive Hash Index', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-adaptive-hash.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'MySQL 8.4: Multiple-Column Indexes', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/multiple-column-indexes.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4: Range Optimization (Skip Scan)', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/range-optimization.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Anatomy of an SQL Index', publisher: 'Use The Index, Luke (Markus Winand)', url: 'https://use-the-index-luke.com/sql/anatomy', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Slow Indexes, Part I', publisher: 'Use The Index, Luke (Markus Winand)', url: 'https://use-the-index-luke.com/sql/anatomy/slow-indexes', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Insert (index write cost)', publisher: 'Use The Index, Luke (Markus Winand)', url: 'https://use-the-index-luke.com/sql/dml/insert', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Tree shape (pageinspect), sizes, every EXPLAIN plan, the VACUUM/Heap Fetches sequence and the insert timings were produced on PostgreSQL 17.11; the clustered/covering/skip-scan plans on MySQL 8.4.13; disposable containers, 2026-12-10. PostgreSQL 18 skip scan is from the release notes, not executed. Timings are from one laptop.' }
  ]
});
