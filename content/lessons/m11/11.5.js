/* Lesson 11.5 — NoSQL families and how to choose (NEW research, 2026-12-10).
   Facts: redis.io data types; Dynamo (SOSP 2007) and Bigtable (OSDI 2006) papers read as extracted text; AWS DynamoDB
   developer guide; MongoDB 9.0 manual; Apache Cassandra 5.0 docs; Elastic and OpenSearch docs; Apache Lucene;
   Neo4j docs and the ISO/IEC 39075:2024 (GQL) listing; Tiger Data (TimescaleDB) docs; CockroachDB docs; Discord 2017.
   The relational model in the worked example ran on PostgreSQL 17.11 (2026-12-10). MongoDB, Cassandra, Elasticsearch,
   Neo4j and TimescaleDB snippets were NOT executed: they are written from the vendors' docs and labelled as such. */
LP.registerLesson({
  id: '11.5',
  title: 'NoSQL families and how to choose',
  objectives: [
    'Describe key-value, document, wide-column, search, graph and time-series stores by their data model and the access pattern each one serves well.',
    'Model one domain (orders by customer, newest first) in relational, document and wide-column form, and say what each model makes hard.',
    'Choose between a relational database and a NoSQL store from access patterns, transaction needs and consistency needs, not from data size alone.',
    'Recognise common misconceptions: "NoSQL means no transactions", "NoSQL scales, SQL doesn\'t", and "NoSQL is either CP or AP".'
  ],
  sections: [
    {
      id: 'why',
      title: '"NoSQL" is six different ideas',
      html: `
<p>"NoSQL" groups together stores that have little in common except that they are not classic relational databases. A key-value cache, a document database, a search engine and a graph database solve different problems.
The useful question is not "SQL or NoSQL?" but "<em>which queries will this data serve, and what must stay correct?</em>"</p>
<p>That list of queries is the <dfn data-g="access-pattern">access pattern</dfn>: which lookups happen, how often, with which keys, in which order, and with what latency target.
A relational database lets you add new queries later, because joins and indexes can answer questions you didn't plan for. Most NoSQL stores ask you to design the storage around the known queries up front.
In return they can spread data across many machines with simple, predictable reads and writes.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Relational schemas model the <em>data</em> and let queries follow. Most NoSQL schemas model the <em>queries</em> and let the data follow, often duplicated. Choose a store by asking which of those two you can commit to.</p></aside>`
    },
    {
      id: 'key-value',
      title: 'Key-value stores: get and put by key',
      html: `
<p>A <strong>key-value store</strong> is a giant map. Amazon's Dynamo paper (2007) describes its interface as just two operations, <code>get(key)</code> and <code>put(key, context, object)</code>, and partitions keys over a consistent-hash ring (lesson 11.2).
The value is opaque to the store, so lookups by anything other than the key need a separate structure.</p>
<ul>
<li><strong>Redis</strong> is a key-value store whose values have types: strings, hashes, lists, sets, sorted sets, streams and more. It calls itself a "data structure server" and is covered in depth in lesson 11.6.</li>
<li><strong>Amazon DynamoDB</strong> keys each item by a <em>partition key</em> (hashed to choose a physical partition) and an optional <em>sort key</em>. Items with the same partition key are stored together, sorted by the sort key, so "all orders of customer 7, newest first" is one query.
AWS designs each partition for at most 3,000 read units and 1,000 write units per second, so uneven partition keys hit a ceiling (lesson 11.2's hotspots again).</li>
</ul>
<p><strong>Good for:</strong> sessions, caches, carts, feature flags, counters, and any lookup where you always know the key. <strong>Weak at:</strong> ad-hoc queries, secondary lookups and anything resembling a join.</p>`
    },
    {
      id: 'document',
      title: 'Document stores: aggregates stored together',
      html: `
<p>A <strong>document store</strong> keeps self-contained JSON-like documents (BSON in MongoDB), and, unlike a plain key-value store, it can index and query fields inside them.
MongoDB's data-modelling guide sums up the main rule as "data that's accessed together should be stored together".</p>
<ul>
<li><strong>Embed</strong> when the child data is read with its parent: an order and its lines, a blog post and its tags. One read returns everything, and a write to one document is atomic.</li>
<li><strong>Reference</strong> (store an ID, look it up separately) when the child is large, shared by many parents, or grows without bound.</li>
<li>One document can be at most 16 MiB, so an ever-growing embedded array (every comment on a viral post) is a design bug.</li>
</ul>
<p><strong>Transactions exist.</strong> MongoDB supports multi-document ACID transactions on replica sets and sharded clusters. Its manual still warns that distributed transactions cost more than single-document writes and should not replace good schema design. Embedding remains the preferred tool.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: "NoSQL means no transactions"</span>
<p>Single-document writes in MongoDB are atomic, and multi-document transactions have existed for years. DynamoDB and Cassandra offer their own, narrower forms. The real questions are scope and cost: what can be updated atomically, and how much latency does it add?</p></aside>`
    },
    {
      id: 'wide-column',
      title: 'Wide-column stores: partitions of sorted rows',
      html: `
<p>Google's Bigtable paper (2006) defines its data model as "a sparse, distributed, persistent multidimensional sorted map", indexed by row key, column key and timestamp. Apache Cassandra and HBase descend from this idea.
In Cassandra, a table's primary key has two parts:</p>
<ul>
<li>The <strong>partition key</strong> (the first component) is hashed to choose which nodes store the row (lesson 11.2).</li>
<li>The <dfn data-g="clustering-key">clustering columns</dfn> (the rest) sort rows <em>inside</em> a partition, so a range read within one partition is a sequential scan.</li>
</ul>
<p>Cassandra's docs state the modelling rule directly: data is modelled around specific queries. There are no joins, so you denormalise and keep one table per query. For partition size, the docs suggest staying below 100,000 values and 100 MB per partition, with a hard limit of 2 billion cells.</p>
<div class="callout"><span class="callout-title">Worked example: Discord's messages table (2017)</span>
<p>Discord stored messages in Cassandra with primary key <code>((channel_id, bucket), message_id)</code>. <code>channel_id</code> plus a time <code>bucket</code> of about 10 days form the partition key, which keeps a busy channel's partitions comfortably under 100 MB. <code>message_id</code> is a time-ordered Snowflake ID (lesson 19.6), so messages within a bucket are already sorted by time.
"The last 50 messages in a channel" reads the newest bucket from one partition, and the previous bucket only if needed.</p></div>`
    },
    {
      id: 'three-models',
      title: 'One domain, three models',
      html: `
<div class="callout"><span class="callout-title">Worked example: orders with line items, read by customer, newest first</span>
<p><strong>Relational</strong> (ran on PostgreSQL 17.11 with 200,000 orders and 600,000 lines). Two tables, plus an index that matches the query:</p>
<pre><code class="language-sql">CREATE TABLE orders (order_id bigint PRIMARY KEY, customer_id bigint NOT NULL, created_at timestamptz NOT NULL);
CREATE TABLE order_lines (order_id bigint REFERENCES orders, line_no int, product_id bigint REFERENCES products,
                          qty int NOT NULL, unit_price numeric(10,2) NOT NULL, PRIMARY KEY (order_id, line_no));
CREATE INDEX orders_by_customer ON orders (customer_id, created_at DESC);

EXPLAIN SELECT order_id, created_at FROM orders WHERE customer_id = 7 ORDER BY created_at DESC LIMIT 20;
-- Limit
--   -&gt;  Index Scan using orders_by_customer on orders
--         Index Cond: (customer_id = 7)          ← no sort step: the index is already in order</code></pre>
<p>The same schema also answered an unplanned question, "revenue by product category", with one join and <code>GROUP BY</code>.</p>
<p><strong>Document</strong> (MongoDB syntax from its docs; not executed here). One document per order, lines embedded, and a compound index:</p>
<pre><code class="language-json">{ "_id": 1001, "customerId": 7, "createdAt": "2026-12-10T09:30:00Z",
  "lines": [ { "productId": 12, "qty": 2, "unitPrice": 19.98 },
             { "productId": 40, "qty": 1, "unitPrice": 9.99 } ] }
// db.orders.createIndex({ customerId: 1, createdAt: -1 })</code></pre>
<p><strong>Wide-column</strong> (CQL from the Cassandra docs; not executed here). A table shaped for this one query:</p>
<pre><code class="language-sql">CREATE TABLE orders_by_customer (
  customer_id bigint, created_at timestamp, order_id bigint, lines list&lt;frozen&lt;order_line&gt;&gt;,
  PRIMARY KEY ((customer_id), created_at, order_id)
) WITH CLUSTERING ORDER BY (created_at DESC, order_id ASC);</code></pre>
<p>Now add the question "which orders contain product 40?". Relational: one join. Document: an index on <code>lines.productId</code>, which MongoDB builds as a multikey index automatically because <code>lines</code> is an array. Wide-column: a second table, <code>orders_by_product</code>, written on every order, because Cassandra tables answer only the queries they were designed for.
And "revenue by category for last quarter" is natural only in the relational model; the other two usually export to an analytics store.</p></div>`
    },
    {
      id: 'search-graph-ts',
      title: 'Search, graph and time-series stores',
      html: `
<p><strong>Search engines</strong> (Elasticsearch, OpenSearch, both built on the Java library Apache Lucene) answer "which documents mention these words, ranked by relevance?". The core structure is the <dfn data-g="inverted-index">inverted index</dfn>: a sorted dictionary of terms, each pointing to the list of documents (and positions) that contain it.
Text is <em>analysed</em> before indexing: split into tokens, lowercased, sometimes stemmed. Query text is analysed the same way, so "Running" can match "run".
Search is <em>near</em> real-time: a refresh makes new writes searchable, by default about once per second (Elastic and OpenSearch skip it for indexes not searched in the last 30 seconds).
In most systems the search index is fed from the primary database and can be rebuilt from it (a design recommendation, not a vendor rule).</p>
<p><strong>Graph databases</strong> store a <em>property graph</em>: nodes with labels and properties, and relationships that have a type, a direction and their own properties (Neo4j docs). Queries describe patterns of connections. Here is Cypher, taken from the Neo4j manual:</p>
<pre><code class="language-sql">MATCH (:Person {name: 'Charlie Sheen'})-[:ACTED_IN]-&gt;(movie:Movie)&lt;-[:DIRECTED]-(director:Person)
RETURN movie.title AS movieTitle, director.name AS director</code></pre>
<p>They shine when queries follow relationships several hops deep (recommendations, fraud rings, access-control graphs), which in SQL means many self-joins or recursive CTEs. Graph query languages now have an ISO standard, GQL (ISO/IEC 39075:2024, published April 2024).</p>
<p><strong>Time-series databases</strong> optimise for append-mostly data with a timestamp: metrics, sensor readings, prices. TimescaleDB, a PostgreSQL extension, turns a table into a <em>hypertable</em> automatically partitioned by time into chunks (the same idea as lesson 11.2's monthly partitions).
On top of that it adds continuous aggregates (incrementally refreshed rollups), columnar compression of old chunks, and retention policies that drop whole old chunks instead of running <code>DELETE</code>.</p>
<p><strong>Distributed SQL</strong> is the other direction: keep SQL and transactions, spread data across nodes. CockroachDB splits its key space into ranges replicated with Raft (lesson 19.5) and runs transactions at <code>SERIALIZABLE</code> by default. Google Spanner adds TrueTime for external consistency (lesson 11.3).
You get SQL at scale, and every write pays consensus latency.</p>`
    },
    {
      id: 'choose',
      title: 'Choosing a store',
      html: `
<p>Start from a relational database unless a specific requirement pushes you elsewhere. It is the most flexible choice for queries you haven't thought of yet, and lessons 10.8, 11.1 and 11.2 show how far indexes, replicas and partitioning stretch it.
Move a workload to a specialised store when it has a <em>measured</em> need that the relational database serves badly. Walk through the guide below with a real feature in mind.</p>`,
      widget: {
        type: 'decision',
        title: 'Which kind of store fits this workload?',
        intro: '<p>Answer for one workload (one feature or table), not the whole system. Most real systems use more than one store.</p>',
        start: 'q1',
        nodes: {
          q1: { q: 'Is the main need full-text search, relevance ranking or fuzzy matching?', options: [{ label: 'Yes', result: 'search' }, { label: 'No', next: 'q2' }] },
          q2: { q: 'Do the main queries follow relationships several hops deep (friends of friends, fraud rings)?', options: [{ label: 'Yes', result: 'graph' }, { label: 'No', next: 'q3' }] },
          q3: { q: 'Is it append-mostly, timestamped data queried by time range and rolled up (metrics, readings)?', options: [{ label: 'Yes', result: 'timeseries' }, { label: 'No', next: 'q4' }] },
          q4: { q: 'Do you need ad-hoc queries, joins, or transactions that span many entities (money, inventory)?', options: [{ label: 'Yes', next: 'q5' }, { label: 'No, the access patterns are few and known', next: 'q6' }] },
          q5: { q: 'Has a well-tuned single primary (with replicas and partitioning) been measured to be too small for the writes or the data?', options: [{ label: 'Yes', result: 'distsql' }, { label: 'No', result: 'relational' }] },
          q6: { q: 'Is every read a lookup by one known key, with no need to query inside the value?', options: [{ label: 'Yes', result: 'kv' }, { label: 'No, I read whole aggregates and filter on their fields', result: 'document' }, { label: 'No, I read sorted ranges within a key at very high write volume', result: 'widecolumn' }] }
        },
        results: {
          search: { title: 'A search engine, next to your primary store', html: '<p>Elasticsearch or OpenSearch (Lucene inverted indexes, analyzers, relevance scoring). Feed it from the primary database and be ready to rebuild it. <strong>You give up:</strong> immediate visibility (refresh about every second) and the guarantees of a transactional source of truth.</p>' },
          graph: { title: 'A graph database', html: '<p>A property-graph store queried with Cypher or GQL makes deep traversals natural. <strong>You give up:</strong> easy horizontal partitioning and the broad tooling of SQL. For shallow relationships, a relational schema with indexes or a recursive CTE is often enough.</p>' },
          timeseries: { title: 'A time-series database (or time partitioning in PostgreSQL)', html: '<p>Time-partitioned storage, rollups and retention by dropping chunks, as in TimescaleDB hypertables. <strong>You give up:</strong> efficient random updates; the design assumes append-mostly data.</p>' },
          relational: { title: 'A relational database', html: '<p>Joins, constraints and ACID transactions, with indexes (10.8), read replicas (11.1), partitioning (11.2) and caching (19.3) for scale. <strong>You give up:</strong> very little until one primary truly cannot keep up, which you should measure, not assume.</p>' },
          distsql: { title: 'Distributed SQL, or sharding a relational database', html: '<p>CockroachDB or Spanner keep SQL and serializable transactions across nodes; sharding middleware keeps your existing engine. <strong>You give up:</strong> latency on every write (consensus across replicas) and some operational simplicity.</p>' },
          kv: { title: 'A key-value store', html: '<p>Redis for in-memory speed (11.6), or DynamoDB for durable, managed scale. Design keys so traffic spreads evenly. <strong>You give up:</strong> queries by anything other than the key, unless you build and maintain extra indexes yourself.</p>' },
          document: { title: 'A document store', html: '<p>MongoDB-style documents that embed what is read together, with secondary indexes on fields. <strong>You give up:</strong> cheap cross-document joins and constraints; data duplicated by embedding must be kept in sync by your code.</p>' },
          widecolumn: { title: 'A wide-column store', html: '<p>Cassandra or a Bigtable-style store: one table per query, partition key for distribution, clustering columns for order, bounded partitions. <strong>You give up:</strong> ad-hoc queries and joins; every new query may need a new table that you write on every change.</p>' }
        }
      }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes and going deeper',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Choosing NoSQL "for scale" before measuring.</strong> A single relational primary with good indexes handles a lot. Decide from access patterns and measured limits.</li>
<li><strong>Modelling Cassandra like a relational schema</strong>: normalised tables, then secondary indexes or <code>ALLOW FILTERING</code> to answer queries the tables weren't designed for.</li>
<li><strong>Unbounded partitions or documents</strong>: a chat channel with no time bucket, an array of every comment. Respect the documented limits (16 MiB per MongoDB document; Cassandra's 100 MB guidance).</li>
<li><strong>"NoSQL is either CP or AP"</strong> (notes, Database p. 6). Consistency is usually chosen per operation: Cassandra levels, MongoDB read and write concerns (lesson 11.3).</li>
<li><strong>Using a search index as the only copy</strong> of data that matters, without a way to rebuild it.</li>
<li><strong>A ledger in a store without the right transactions.</strong> Money movements need atomic multi-row updates and constraints; check the store gives exactly that before choosing it.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: single-table design and polyglot persistence</summary><div>
<p><strong>DynamoDB single-table design.</strong> AWS describes storing several entity types in one table so that items sharing a partition key (an "item collection") can be fetched together in one request. The benefits are fewer round trips and fewer tables to manage.
The costs are a steep learning curve, all-or-nothing backups and encryption, change streams that mix every entity type, and harder mapping in Java clients. AWS recommends separate tables when entities aren't queried together.</p>
<p><strong>Polyglot persistence</strong>, using several stores for one system, is normal: PostgreSQL for orders, Redis for sessions, OpenSearch for product search. Each extra store adds its own operations, backups, monitoring and consistency gaps between copies.
Keep copies in sync from one source of truth, for example with an outbox and change-data-capture pipeline (lesson 16.3).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<p>"Store 1 billion chat messages; the main read is the last 50 in a channel." A strong answer: the access pattern is "by channel, newest first", write-heavy and append-only. Use a wide-column store with partition key <code>(channel_id, time_bucket)</code> and a time-ordered clustering key, as Discord did, with buckets sized so partitions stay well under the documented limits.
Mention the hot-channel problem (lesson 11.2), how you would add search (a separate index), and why a relational table with an index on <code>(channel_id, created_at)</code> may be enough at a smaller scale.</p></aside>`
    }
  ],
  takeaways: [
    'Pick a store from the access patterns and correctness needs, not from "NoSQL scales".',
    'Key-value: lookups by a known key. Document: aggregates stored together and queried by field. Wide-column: partitions of sorted rows, one table per query.',
    'Search engines use inverted indexes with near-real-time refresh; keep the primary data elsewhere. Graph stores model relationships; time-series stores partition by time and drop old chunks.',
    'MongoDB has multi-document ACID transactions but recommends modelling (embedding) to minimise them.',
    'Cassandra: the partition key decides placement, clustering columns decide order; keep partitions bounded (around 100 MB / 100,000 values).',
    'Relational is the default; distributed SQL keeps SQL and transactions at the price of consensus latency.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Which store type fits "autocomplete and relevance-ranked product search across names and descriptions"?',
      choices: ['A search engine such as OpenSearch', 'A key-value store such as Redis', 'A wide-column store such as Cassandra', 'A graph database such as Neo4j'], answer: 0,
      explain: '<p>Relevance ranking and matching analysed text is what inverted indexes are for. The other stores look data up by key or by structure, not by words.</p>' },
    { id: 'q2', type: 'mcq', prompt: 'In the CQL key <code>PRIMARY KEY ((customer_id), created_at, order_id)</code>, what does <code>created_at</code> do?',
      choices: ['It is a clustering column: it sorts rows inside the customer\'s partition', 'It is part of the partition key and decides which node stores the row', 'It is a secondary index', 'It is ignored unless ALLOW FILTERING is used'], answer: 0,
      explain: '<p>The inner parentheses hold the partition key (<code>customer_id</code>), which is hashed for placement. The remaining columns are clustering columns that order rows within the partition.</p>' },
    { id: 'q3', type: 'tf', prompt: 'MongoDB supports multi-document ACID transactions, but its manual recommends data modelling (embedding) to minimise the need for them.', answer: true,
      explain: '<p>True. Multi-document transactions work on replica sets and sharded clusters, but they cost more than single-document writes, and the manual says they should not replace good schema design.</p>' },
    { id: 'q4', type: 'fill', prompt: 'What is the maximum size of a single MongoDB BSON document, in MiB? (number only)',
      answer: '16', accept: ['16 MiB', '16MiB', '16 MB'],
      explain: '<p>The MongoDB limits page states a 16 MiB maximum. That is why unbounded embedded arrays are a design bug: use references or bucketing instead.</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>A team wants to move its payments ledger from PostgreSQL to a document store "because NoSQL scales better". Each transfer debits one account and credits another, and auditors need ad-hoc reports.</p>',
      prompt: 'What is the best response?',
      choices: ['Keep the ledger relational: it needs multi-entity atomic updates, constraints and ad-hoc queries; scale with indexes, replicas and partitioning, and measure first', 'Move it: document stores have no transactions, so transfers will be faster', 'Move it to a key-value store and compute reports by scanning all keys', 'Move it to a search engine because auditors need to search'], answer: 0,
      explain: '<p>Transfers update two entities atomically and reports are ad-hoc, which is the relational sweet spot. "Scales better" is not a measured requirement. A document store could use multi-document transactions, at a cost, but gains nothing here.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'In Discord\'s Cassandra design <code>((channel_id, bucket), message_id)</code>, why add <code>bucket</code> to the partition key?',
      choices: ['To keep each partition bounded in size (around 10 days of messages, well under 100 MB)', 'To make message IDs unique', 'To allow joins between channels', 'To spread a single message across nodes'], answer: 0,
      explain: '<p>Without a bucket, a busy channel\'s partition would grow forever. Bucketing by time caps partition size, while <code>message_id</code> (a Snowflake) keeps rows in time order.</p>' },
    { id: 'q7', type: 'tf', prompt: 'A write to Elasticsearch or OpenSearch is searchable immediately after the write call returns, by default.', answer: false,
      explain: '<p>False. Search is near real-time: a refresh makes recent writes visible, by default about once per second (and skipped for indexes that haven\'t been searched for 30 seconds).</p>' },
    { id: 'q8', type: 'mcq', prompt: 'Which workload best fits a graph database?',
      choices: ['Finding accounts linked to a known fraudster through shared devices, cards and addresses, up to four hops away', 'Storing user sessions with a 30-minute expiry', 'Recording CPU metrics every 10 seconds and keeping 30 days', 'Showing the last 50 messages in a chat channel'], answer: 0,
      explain: '<p>Multi-hop relationship traversal is the graph sweet spot. Sessions fit a key-value store, metrics a time-series store, and recent messages a wide-column (or relational) table keyed by channel.</p>' },
    { id: 'q9', type: 'scenario', stem: '<p>An orders table in Cassandra is keyed <code>((customer_id), created_at)</code>. Product managers now want "all orders containing product 40". A developer adds <code>ALLOW FILTERING</code> to make the query run.</p>',
      prompt: 'What should they do instead?',
      choices: ['Create and maintain a second table keyed by product (orders_by_product), written alongside the first', 'Add more clustering columns to the existing table', 'Increase the consistency level to ALL', 'Switch the partitioner to a different hash function'], answer: 0,
      explain: '<p>Cassandra tables serve the queries they were designed for. A query by product needs a table partitioned by product. The Cassandra docs say <code>ALLOW FILTERING</code> explicitly runs a full scan, so its performance is unpredictable.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Key-value store: model and sweet spot?', back: 'Opaque value by key (get/put). Sessions, caches, carts, counters: any lookup with a known key.' },
    { id: 'f2', front: 'Document store: modelling rule?', back: 'Data accessed together is stored together: embed what is read with the parent, reference what is large, shared or unbounded.' },
    { id: 'f3', front: 'MongoDB document size limit?', back: '16 MiB per BSON document.' },
    { id: 'f4', front: 'Partition key vs clustering key (Cassandra)?', back: 'Partition key: hashed, decides which nodes store the row. Clustering columns: sort rows within the partition.' },
    { id: 'f5', front: 'Cassandra partition-size guidance?', back: 'Below about 100,000 values and 100 MB per partition; hard limit 2 billion cells.' },
    { id: 'f6', front: 'Bigtable data model?', back: 'A sparse, distributed, persistent multidimensional sorted map indexed by row key, column key and timestamp.' },
    { id: 'f7', front: 'Inverted index?', back: 'A sorted dictionary of terms, each with a postings list of documents (and positions) containing it. Text is analysed the same way at index and query time.' },
    { id: 'f8', front: 'Property graph?', back: 'Nodes with labels and properties, relationships with a type, a direction and properties. Queried with Cypher or ISO GQL.' },
    { id: 'f9', front: 'Time-series DB tricks?', back: 'Partition by time (chunks), incremental rollups, compress old data, drop old chunks for retention.' },
    { id: 'f10', front: 'Distributed SQL trade-off?', back: 'SQL and serializable transactions across nodes, paid for with consensus latency on writes (e.g. CockroachDB ranges + Raft).' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Three models, one domain.</strong> A blogging platform shows "a post with its 20 newest comments" and "all posts by an author, newest first". Sketch a relational schema, a document model and a Cassandra model. For each, name the query that becomes awkward.</p>',
      hint: '<p>Comments can grow without limit. Which model forces you to bound them, and how?</p>',
      solution: '<p><strong>Relational:</strong> <code>posts(id, author_id, created_at, …)</code>, <code>comments(id, post_id, created_at, …)</code>, with indexes <code>(author_id, created_at DESC)</code> and <code>(post_id, created_at DESC)</code>. Awkward: nothing for these two queries; scale is the later concern.</p>'
        + '<p><strong>Document:</strong> a post document with author info and the newest few comments embedded, plus a separate <code>comments</code> collection, because embedding all comments is unbounded (16 MiB). Awkward: keeping the embedded copy in sync, and author renames duplicated in many posts.</p>'
        + '<p><strong>Cassandra:</strong> <code>posts_by_author ((author_id), created_at, post_id)</code> and <code>comments_by_post ((post_id, bucket), created_at, comment_id)</code>, clustering DESC. Awkward: any new query ("posts by tag") needs a new table written on every change.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Pick the store.</strong> For each brief, choose a store type and name one thing you give up: (a) shopping-cart sessions for 5 million users; (b) IoT temperature readings every 5 seconds, kept 90 days, charted hourly; (c) "people you may know" up to three hops; (d) invoices with line items, edited by accountants, audited monthly.</p>',
      solution: '<ol><li>Key-value (Redis with TTLs, or DynamoDB): you give up querying carts by anything except the user key.</li>'
        + '<li>Time-series (TimescaleDB hypertables with an hourly continuous aggregate and a 90-day retention policy): you give up cheap random updates of old readings.</li>'
        + '<li>Graph database: you give up easy horizontal partitioning; a relational recursive query may be enough at small scale.</li>'
        + '<li>Relational: you give up nothing important. Invoices need constraints, transactions and ad-hoc audit queries.</li></ol>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Database_29Dec25.pdf', pages: '6, 17', note: '"NoSQL is CP or AP" claim corrected; sharding-in-practice list (MongoDB, Cassandra) extended' },
    { kind: 'web', title: 'Understand Redis data types', publisher: 'Redis', url: 'https://redis.io/docs/latest/develop/data-types/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'DeCandia et al., Dynamo: Amazon\'s Highly Available Key-value Store (SOSP 2007)', publisher: 'All Things Distributed', url: 'https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Amazon DynamoDB: Core components (partition key, sort key)', publisher: 'AWS', url: 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.CoreComponents.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Amazon DynamoDB: Best practices for designing and using partition keys', publisher: 'AWS', url: 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Amazon DynamoDB: Data modeling foundations (single-table vs multi-table)', publisher: 'AWS', url: 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/data-modeling-foundations.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'MongoDB Manual 9.0: Data Modeling', publisher: 'MongoDB', url: 'https://www.mongodb.com/docs/manual/data-modeling/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'MongoDB Manual 9.0: Embedded data', publisher: 'MongoDB', url: 'https://www.mongodb.com/docs/manual/data-modeling/embedding/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'MongoDB Manual 9.0: Transactions', publisher: 'MongoDB', url: 'https://www.mongodb.com/docs/manual/core/transactions/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'MongoDB Manual 9.0: Limits and Thresholds', publisher: 'MongoDB', url: 'https://www.mongodb.com/docs/manual/reference/limits/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'MongoDB Manual 9.0: Multikey indexes', publisher: 'MongoDB', url: 'https://www.mongodb.com/docs/manual/core/indexes/index-types/index-multikey/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Apache Cassandra 5.0: CQL data manipulation (ALLOW FILTERING)', publisher: 'Apache Software Foundation', url: 'https://cassandra.apache.org/doc/5.0/cassandra/developing/cql/dml.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Apache Cassandra 5.0: Data modeling introduction', publisher: 'Apache Software Foundation', url: 'https://cassandra.apache.org/doc/5.0/cassandra/developing/data-modeling/intro.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Apache Cassandra 5.0: Refining the data model (partition size)', publisher: 'Apache Software Foundation', url: 'https://cassandra.apache.org/doc/5.0/cassandra/developing/data-modeling/data-modeling_refining.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Apache Cassandra 5.0: CQL data definition (PRIMARY KEY, CLUSTERING ORDER BY)', publisher: 'Apache Software Foundation', url: 'https://cassandra.apache.org/doc/5.0/cassandra/developing/cql/ddl.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Chang et al., Bigtable: A Distributed Storage System for Structured Data (OSDI 2006)', publisher: 'Google Research', url: 'https://storage.googleapis.com/gweb-research2023-media/pubtools/4443.pdf', retrieved: '2026-12-10' },
    { kind: 'web', title: 'How full-text search works (inverted index, analysis)', publisher: 'Elastic', url: 'https://www.elastic.co/docs/solutions/search/full-text/how-full-text-works', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Near real-time search', publisher: 'Elastic', url: 'https://www.elastic.co/docs/manage-data/data-store/near-real-time-search', retrieved: '2026-12-10' },
    { kind: 'web', title: 'OpenSearch: Refresh index API (default refresh, search idle)', publisher: 'OpenSearch Project', url: 'https://docs.opensearch.org/latest/api-reference/index-apis/refresh/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Apache Lucene Core', publisher: 'Apache Software Foundation', url: 'https://lucene.apache.org/core/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Neo4j: What is a graph database (property graph model)', publisher: 'Neo4j', url: 'https://neo4j.com/docs/getting-started/graph-database/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Neo4j Cypher Manual: MATCH', publisher: 'Neo4j', url: 'https://neo4j.com/docs/cypher-manual/current/clauses/match/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'ISO/IEC 39075:2024 Information technology — Database languages — GQL', publisher: 'IEC Webstore', url: 'https://webstore.iec.ch/en/publication/94107', retrieved: '2026-12-10' },
    { kind: 'web', title: 'TimescaleDB hypertables', publisher: 'Tiger Data', url: 'https://www.tigerdata.com/docs/use-timescale/latest/hypertables', retrieved: '2026-12-10' },
    { kind: 'web', title: 'TimescaleDB data lifecycle (continuous aggregates, compression, retention)', publisher: 'Tiger Data', url: 'https://www.tigerdata.com/docs/learn/data-lifecycle', retrieved: '2026-12-10' },
    { kind: 'web', title: 'CockroachDB architecture overview', publisher: 'Cockroach Labs', url: 'https://docs.cockroachlabs.com/docs/stable/architecture/overview', retrieved: '2026-12-10' },
    { kind: 'web', title: 'CockroachDB transactions (SERIALIZABLE default)', publisher: 'Cockroach Labs', url: 'https://docs.cockroachlabs.com/docs/stable/transactions', retrieved: '2026-12-10' },
    { kind: 'web', title: 'How Discord Stores Billions of Messages (2017)', publisher: 'Discord', url: 'https://discord.com/blog/how-discord-stores-billions-of-messages', retrieved: '2026-12-10' },
    { kind: 'note', title: 'Verified by running', note: 'Relational model, index and EXPLAIN output: PostgreSQL 17.11 (postgres:17-alpine container) with 200,000 orders and 600,000 lines, 2026-12-10. MongoDB, CQL, Cypher and TimescaleDB snippets come from the vendors\' docs and were not executed here.' }
  ]
});
