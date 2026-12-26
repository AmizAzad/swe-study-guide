/* Lesson 11.2 — Partitioning & sharding.
   Facts: PostgreSQL "Table Partitioning" docs, MySQL 8.4 partitioning chapters, Karger et al. STOC 1997,
   Dynamo (SOSP 2007), Cassandra 5.0 architecture docs, Redis Cluster spec, MurmurHash3 reference source.
   Every SQL output was produced on PostgreSQL 17.11 (disposable container, 2026-12-10). The JDBC results ran on
   Temurin 25.0.5.1 with pgJDBC 42.7.8. Every ring number comes from sim-hashring.js and was matched against an
   independent Java computation (Guava murmur3_32_fixed, Temurin 25.0.5.1, 2026-12-10). */
LP.registerLesson({
  id: '11.2',
  title: 'Partitioning & sharding',
  objectives: [
    'Tell partitioning (one server, one logical table) apart from sharding (many servers).',
    'Create range, list and hash partitions in PostgreSQL and prove partition pruning with <code>EXPLAIN</code>.',
    'Choose a shard key by checking its cardinality, access pattern and hotspot risk.',
    'Calculate how many keys move when a cluster grows, under hash mod N and under consistent hashing.',
    'Explain why virtual nodes even out the load, and why no hashing scheme fixes a hot key.'
  ],
  sections: [
    {
      id: 'why',
      title: 'Two different ways to split a big table',
      html: `
<p>A library with a million books doesn't keep them on one endless shelf. It splits them into sections (fiction A–F, G–M and so on) so a librarian looks in one place.
When one building fills up, the library opens a second building and has to decide which books go where. Databases face the same two problems.</p>
<ul>
<li><dfn data-g="table-partitioning">Partitioning</dfn> splits one logical table into smaller physical pieces <em>on the same server</em>. The application still queries one table, and the database decides which pieces to read.</li>
<li><dfn data-g="sharding">Sharding</dfn> splits the data across <em>separate database servers</em>, called shards. Each shard holds a subset of the rows, so a request must first be routed to the right server. That routing is done by your code, by a proxy, or by the database itself.</li>
</ul>
<p>Both need a rule that maps a row to its piece. The column (or columns) that the rule reads is the <dfn data-g="partition-key">partition key</dfn>. In a sharded system it is usually called the <em>shard key</em>.
Choosing that key is the most important decision in this lesson. A good key spreads work evenly and lets most queries touch only one piece. A bad one creates a hotspot or forces every query to visit every piece.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Partitioning helps one server manage a big table: it can skip pieces and drop old data cheaply. Sharding adds servers, so it adds capacity, but it also adds network hops, routing and cross-shard queries.
Sharding by itself does not make data more available. Each shard is still a single point of failure until you replicate it (lesson 11.1).</p></aside>`
    },
    {
      id: 'pg-partitioning',
      title: 'Declarative partitioning in PostgreSQL',
      html: `
<p>PostgreSQL has three built-in methods. A table declared with <code>PARTITION BY</code> holds no rows itself; each partition is a table created with <code>PARTITION OF</code>.</p>
<ul>
<li><strong>Range</strong>: each partition owns a range of key values. The lower bound is <em>inclusive</em> and the upper bound is <em>exclusive</em>, so month ranges never overlap.</li>
<li><strong>List</strong>: each partition owns an explicit list of values. A <code>DEFAULT</code> partition catches everything else.</li>
<li><strong>Hash</strong>: each partition owns the rows whose hashed key, modulo a given modulus, equals its remainder.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: orders partitioned by month (run on PostgreSQL 17.11)</span>
<pre><code class="language-sql">CREATE TABLE orders (
  id          bigint NOT NULL,
  customer_id bigint NOT NULL,
  order_date  date   NOT NULL,
  amount      numeric(10,2),
  PRIMARY KEY (id, order_date)          -- must include the partition key
) PARTITION BY RANGE (order_date);

CREATE TABLE orders_2026_10 PARTITION OF orders FOR VALUES FROM ('2026-10-01') TO ('2026-11-01');
CREATE TABLE orders_2026_11 PARTITION OF orders FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
CREATE TABLE orders_2026_12 PARTITION OF orders FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');</code></pre>
<p>After loading 92,000 rows spread evenly over 92 days, <code>tableoid::regclass</code> shows where each row went: 31,000 rows in October, 30,000 in November and 31,000 in December.
What the run also showed:</p>
<ul>
<li><code>PRIMARY KEY (id)</code> alone is <strong>rejected</strong>: <code>unique constraint on partitioned table must include all partitioning columns</code>. Each partition can only check uniqueness inside itself, so the key must include the column that decides the partition.</li>
<li>A row dated 2026-12-01 lands in <code>orders_2026_12</code>, because November's upper bound is exclusive.</li>
<li>A row dated 2027-02-01 fails with <code>no partition of relation "orders" found for row</code>. Nobody creates next month's partition for you, so schedule that job (or add a DEFAULT partition and accept the clean-up work later).</li>
<li><code>ALTER TABLE orders DETACH PARTITION orders_2026_10</code> removed 31,000 rows from the table instantly, without a <code>DELETE</code>. This is how partitioning makes retention cheap.</li>
</ul></div>
<p><strong>List and hash, same run.</strong> With <code>customers_asia FOR VALUES IN ('INDIA','JAPAN')</code>, a Europe partition and <code>customers_other DEFAULT</code>, the row for BRAZIL went to the default partition.
With four hash partitions (<code>FOR VALUES WITH (MODULUS 4, REMAINDER 0)</code> … <code>REMAINDER 3</code>), 10,000 sequential user IDs split 2,489 / 2,527 / 2,530 / 2,454: even, but not perfectly equal.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy and dialects: the notes' partition DDL is Oracle syntax</span>
<p>The notes (Database pp. 10–12) show <code>VALUES LESS THAN (…)</code>, <code>VALUES (DEFAULT)</code> and <code>INTERVAL (NUMTOYMINTERVAL(1,'MONTH'))</code> without naming a database. That is Oracle syntax.
Interval partitioning, which creates new range partitions automatically, is an Oracle feature. PostgreSQL's built-in methods are only range, list and hash, so you create future partitions yourself or use an extension.
MySQL 8.4 is different again: <code>LIST</code> uses <code>VALUES IN (…)</code> and has <strong>no</strong> catch-all partition (an unmatched value is an error), <code>HASH</code> places a row in partition <code>MOD(expr, num)</code>,
every unique key must include all partitioning columns, and partitioned InnoDB tables cannot have foreign keys.</p></aside>`
    },
    {
      id: 'pruning',
      title: 'Partition pruning: proving the database skipped work',
      html: `
<p>The notes say that a query on the partition key makes the database read only one partition. That is true <em>when the planner can prove</em> the other partitions cannot match. Skipping partitions is called <dfn data-g="partition-pruning">partition pruning</dfn>.
PostgreSQL prunes at two moments: while planning (the value is a literal) and while executing (the value arrives later, for example as a prepared-statement parameter). <code>EXPLAIN</code> tells you which happened. These plans are from the same PostgreSQL 17.11 run:</p>
<pre><code class="language-sql">EXPLAIN (COSTS OFF) SELECT count(*) FROM orders
 WHERE order_date &gt;= DATE '2026-11-10' AND order_date &lt; DATE '2026-11-20';
-- Aggregate
--   -&gt;  Seq Scan on orders_2026_11 orders            ← only November is in the plan

SET plan_cache_mode = force_generic_plan;
PREPARE q(date) AS SELECT count(*) FROM orders WHERE order_date = $1;
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF) EXECUTE q('2026-11-15');
-- Aggregate (actual rows=1 loops=1)
--   -&gt;  Append (actual rows=1000 loops=1)
--         Subplans Removed: 2                         ← pruned at execution time
--         -&gt;  Seq Scan on orders_2026_11 orders_1 (actual rows=1000 loops=1)</code></pre>
<p>Two queries from the same run that <strong>don't</strong> prune:</p>
<ul>
<li><code>WHERE customer_id = 42</code> has no partition key, so the plan is an <code>Append</code> over all three partitions. Each one gets its own index scan.</li>
<li><code>WHERE date_trunc('month', order_date) = DATE '2026-11-01'</code> wraps the key in a function. The planner can't map that back to the ranges, so all three partitions are scanned.
Write <code>order_date &gt;= '2026-11-01' AND order_date &lt; '2026-12-01'</code> instead.</li>
</ul>
<p>Hash partitions prune only on equality. <code>WHERE user_id = 101</code> read one partition (an index scan on <code>users_p0</code>), but <code>user_id BETWEEN 100 AND 110</code> read all four: hashing destroys order.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: "partitioning makes every query faster"</span>
<p>Queries that don't filter on the partition key now visit every partition, and each partition has its own index, so a lookup by another column does several index probes instead of one.
Partition for the queries you run most and for data lifecycle (dropping old months), then confirm pruning in the plan. Partitioning and indexing complement each other; an index (lesson 10.8) is a separate physical structure too, not a "logical" one as the notes' table says.</p></aside>`
    },
    {
      id: 'shard-keys',
      title: 'Sharding strategies, shard keys and hotspots',
      html: `
<p>Once data spans several servers, every request needs a router: <em>which shard holds user 101?</em> There are three common routing rules (the notes, p. 13, list the same three).</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Strategy</th><th scope="col">Rule</th><th scope="col">Good at</th><th scope="col">Weak at</th></tr></thead><tbody>
<tr><td>Range</td><td>user_id 1–1,000 → shard 1, 1,001–2,000 → shard 2…</td><td>Range scans; splitting a full range</td><td>Monotonic keys (IDs, timestamps): every new row goes to the last shard, a write <dfn data-g="hotspot">hotspot</dfn></td></tr>
<tr><td>Hash</td><td>hash(user_id) decides the shard</td><td>Spreading writes evenly</td><td>Range queries must ask every shard; naive <code>mod N</code> reshuffles data when N changes</td></tr>
<tr><td>Directory</td><td>A lookup table maps key (or tenant) → shard</td><td>Moving one tenant at a time; uneven tenants</td><td>The directory is an extra lookup and must itself be highly available</td></tr>
</tbody></table></div>
<p><strong>What makes a good shard key?</strong></p>
<ul>
<li><strong>High cardinality.</strong> <code>country</code> has a few hundred values, so you can never have more useful shards than that, and one big country dominates.</li>
<li><strong>Even access, not just even data.</strong> Equal row counts don't help if one tenant sends 30% of the traffic.</li>
<li><strong>Matches the hot queries.</strong> If almost every request carries <code>tenant_id</code>, shard by it and each request touches one shard. Queries without the key become <em>scatter-gather</em>: the router asks every shard and merges the answers.</li>
<li><strong>Stable.</strong> Changing a row's shard key means moving the row between servers.</li>
</ul>
<p><strong>Cross-shard work is possible, but it costs more.</strong> The notes' table (p. 18) says cross-shard joins are "not supported". They are supported, at a price: the router or application fetches from several shards and joins in memory (the notes' own vertical-sharding example does exactly this at p. 16).
Cross-shard <em>transactions</em> need a protocol such as two-phase commit or a saga (lesson 19.6). Unique IDs across shards need a scheme that does not depend on one counter (lesson 19.6).</p>`
    },
    {
      id: 'consistent-hashing',
      title: 'Resharding: hash mod N versus consistent hashing',
      html: `
<p>The simplest hash rule is <code>shard = hash(key) mod N</code>. It spreads keys evenly, but look at what happens when N changes. A key keeps its shard only if <code>hash mod 4</code> equals <code>hash mod 5</code>.
That holds for 4 of every 20 consecutive values, so going from 4 to 5 shards moves <strong>80%</strong> of the keys (a loop over a million integers counted exactly 200,000 that stay).
Ideally only the 20% that the new shard should own would move.</p>
<p><dfn data-g="consistent-hashing">Consistent hashing</dfn> (Karger et al., 1997) fixes this. Picture the hash output as a circle: positions 0 to 2³² − 1, with the end joined to the start.</p>
<ol>
<li>Hash each node's name to a position on the ring. These positions are <em>tokens</em>.</li>
<li>Hash each key to a position, and walk clockwise to the first token. That token's node owns the key.</li>
<li>When a node joins, it takes over only the keys between its token and the previous token. When a node leaves, only its keys move, to the next token clockwise.</li>
</ol>
<p>With one token per node, the arcs between tokens have very different lengths, so load is uneven, and a new node relieves only one neighbour.
Dynamo therefore gives each physical node many tokens, called <dfn data-g="virtual-node">virtual nodes</dfn>. Load spreads across the ring, a joining node takes a little from everyone, and a bigger machine can simply get more tokens.</p>
<div class="callout"><span class="callout-title">Worked example: node-E joins a 4-node cluster (10,000 keys)</span>
<p>All numbers below come from the simulator and were matched against an independent Java run. Keys are <code>key-0</code> … <code>key-9999</code>, hashed with MurmurHash3 (32-bit).</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Scheme</th><th scope="col">Keys moved</th><th scope="col">Where they came from</th><th scope="col">Busiest ÷ average after</th></tr></thead><tbody>
<tr><td>hash mod N (4 → 5)</td><td>7,935 (79.4%)</td><td>Every node</td><td>about 1.02</td></tr>
<tr><td>Ring, 1 token per node</td><td>1,539 (15.4%)</td><td>Only node-B (1,933 → 394)</td><td>1.68 (node-C holds 3,358)</td></tr>
<tr><td>Ring, 100 tokens per node</td><td>1,933 (19.3%)</td><td>All four nodes</td><td>1.21</td></tr>
</tbody></table></div>
<p>The least any balanced scheme can move is 10,000 / 5 = 2,000 keys. The ring with virtual nodes moves close to that. Hash mod N moves four times as much. Load the first two scenarios below and compare.</p></div>`,
      widget: { type: 'sim', name: 'hashring', nodes: 4, vnodes: 1, keys: 10000 }
    },
    {
      id: 'hot-keys',
      title: 'What the ring cannot fix: hot keys',
      html: `
<p>Consistent hashing balances <em>keys</em>, not <em>requests</em>. If 30% of all requests hit one key (a celebrity's profile, a flash-sale product), that key lives on exactly one node, and that node gets the 30% no matter how many virtual nodes you add.</p>
<div class="callout"><span class="callout-title">Worked example: a 30% hot key</span>
<p>5 nodes, 100 virtual nodes each, 10,000 keys; <code>key-0</code> gets 30% of requests and the rest are uniform. <code>key-0</code> belongs to node-E, which ends up serving <strong>43.5%</strong> of all requests while the others serve 12–17%.
Adding node-F moves 1,629 keys, but <code>key-0</code> stays on node-E. Try the <em>Hot key</em> scenario in the simulator above.</p></div>
<p>Real fixes work on the key, not the ring: cache the hot value close to the callers (lesson 19.3), replicate it and read from replicas, or split it (for example <code>counter:42#0</code> … <code>#7</code>, summed on read).
Discord's 2023 write-up says hot partitions remained a core problem for them even after moving to a ring-based store. They added request coalescing and routed requests by channel with consistent hashing, so duplicate reads for one channel collapsed into one.</p>
<details class="deeper"><summary>🔬 Go deeper: rings, fixed slot counts and the original paper</summary><div>
<p><strong>Karger's formulation.</strong> The 1997 paper maps caches and items to the unit interval and assigns each item to the <em>closest</em> cache point. Each cache is copied to about κ·log C points to balance load.
Its "smoothness" property says adding or removing a cache moves only the minimum share of items needed to stay balanced. The clockwise-ring form used by Dynamo and nginx's ketama is the same idea.</p>
<p><strong>Fixed slot counts instead of tokens.</strong> Redis Cluster hashes every key to one of <strong>16,384</strong> slots with <code>CRC16(key) mod 16384</code>. Slots, not keys, are assigned to nodes, so resharding moves whole slots and the slot count never changes (lesson 11.6).
Modulo is safe here because the divisor is the fixed slot count, not the node count.</p>
<p><strong>Replicas on the ring.</strong> Dynamo stores each key on the first N <em>distinct physical</em> nodes clockwise (the key's "preference list"). With virtual nodes, the next few tokens may belong to the same machine, so they are skipped. Type a key into the simulator's lookup to see its owner and two replicas.</p>
<p>Other placement schemes (rendezvous hashing, jump consistent hashing) exist; they weren't researched for this guide, so treat them as further reading.</p>
</div></details>`
    },
    {
      id: 'notes-bugs',
      title: 'Spot the bugs: the notes\' shard router and JDBC lookup',
      html: `
<p>The notes build a two-shard user database (Database pp. 11 and 14–15). The router and the JDBC lookup below are taken from them. Find the problems before revealing them. Both were run on JDK 25: the router with plain Java, the lookup against PostgreSQL 17.11 with pgJDBC 42.7.8.</p>`,
      widget: {
        type: 'codecompare',
        title: 'Shard router and hash-partition lookup (notes, Database pp. 11, 14–15)',
        intro: '<p>The notes\' Step 3 table says user 101 → shard_1, 102 → shard_2 and 103 → shard_1. Check that against the code. Then look at how the lookup binds its parameter.</p>',
        lang: 'java',
        buggy:
'// Step 1: shard_id = user_id % 2\n' +
'public class UserShardRouter {\n' +
'    private static final int SHARD_COUNT = 2;\n' +
'    public static int getShardId(long userId) {\n' +
'        return (int) (userId % SHARD_COUNT);\n' +
'    }\n' +
'}\n' +
'\n' +
'public class DataSourceFactory {\n' +
'    public static DataSource getDataSource(int shardId) {\n' +
'        if (shardId == 0) {\n' +
'            return shard1DataSource();\n' +
'        }\n' +
'        return shard2DataSource();\n' +
'    }\n' +
'}\n' +
'\n' +
'// Hash-partition lookup (p. 11)\n' +
'String sql = "SELECT * FROM users WHERE user_id = 101";\n' +
'PreparedStatement ps = connection.prepareStatement(sql);\n' +
'ps.setInt(1, 101);\n' +
'ResultSet rs = ps.executeQuery();\n',
        bugs: [
          { lines: [5, 11, 12, 14], text: '<strong>The table contradicts the code.</strong> 101 % 2 = 1, so the code sends user 101 (and 103) to <code>shard2DataSource()</code>; only even IDs reach shard 1. The run printed <code>user 101 -&gt; shardId 1 -&gt; shard2DataSource</code>. The notes\' own p. 17 tree ("Shard 1 (user_id % 2 = 0)") agrees with the code, so the Step 3 table is what\'s wrong. Pick one mapping and test it.' },
          { lines: [3, 5], text: '<strong>Modulo of the shard count.</strong> Growing from 2 to 3 shards changes <code>userId % N</code> for most users: for IDs 1–1,000 only 333 keep their shard. Every move is a data migration. Route through a fixed set of logical slots, or a consistent-hash ring, and map those to servers.' },
          { lines: [19, 21], text: '<strong>No placeholder to bind.</strong> The SQL has a literal <code>101</code> and no <code>?</code>, so <code>setInt(1, 101)</code> has nothing to bind. pgJDBC threw <code>PSQLException: The column index is out of range: 1, number of columns: 0</code> (SQLState 22023). Write <code>WHERE user_id = ?</code>. Keeping the parameter also keeps the query safe from injection (lesson 10.10) and still prunes to one hash partition.' },
          { lines: [], text: 'The page also claims each shard "improves availability". A shard without replicas is one more machine whose failure takes part of your data offline. Replicate each shard (lesson 11.1).' }
        ],
        fixed:
'/** Routes by a fixed number of logical slots, so adding servers moves slots, not every key. */\n' +
'public final class UserShardRouter {\n' +
'    private static final int SLOTS = 1024;                 // fixed forever\n' +
'    private final DataSource[] slotToShard;                // assignment can change\n' +
'\n' +
'    public UserShardRouter(DataSource[] slotToShard) {\n' +
'        if (slotToShard.length != SLOTS) throw new IllegalArgumentException("need " + SLOTS + " slots");\n' +
'        this.slotToShard = slotToShard.clone();\n' +
'    }\n' +
'\n' +
'    static int slotOf(long userId) {\n' +
'        return Math.floorMod(Long.hashCode(userId) * 0x9E3779B9, SLOTS);   // never negative\n' +
'    }\n' +
'\n' +
'    public DataSource dataSourceFor(long userId) {\n' +
'        return slotToShard[slotOf(userId)];\n' +
'    }\n' +
'}\n' +
'\n' +
'// Lookup with a real placeholder\n' +
'String sql = "SELECT user_id, username FROM users WHERE user_id = ?";\n' +
'try (PreparedStatement ps = router.dataSourceFor(userId).getConnection().prepareStatement(sql)) {\n' +
'    ps.setLong(1, userId);\n' +
'    try (ResultSet rs = ps.executeQuery()) { /* … */ }\n' +
'}\n',
        fixedNote: '<p>The fixed lookup returned <code>u101</code> from partition <code>users_p0</code> on PostgreSQL 17.11. The slot router is a sketch of the "fixed slots" idea (as in Redis Cluster). On JDK 25 it spread user IDs 1–1,000,000 over the 1,024 slots with 976–977 IDs each, and negative IDs still get a valid slot. In production the slot map lives in configuration or a directory service, and moving a slot means copying its rows first, then switching the map. The connection handling is shortened here; real code closes the connection too.</p>'
      }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes and the interview angle',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Unique constraints without the partition key.</strong> PostgreSQL rejects them, and so does MySQL. Plan composite keys such as <code>(id, order_date)</code>.</li>
<li><strong>Hiding the key inside a function</strong> (<code>date_trunc</code>, casts) and losing pruning.</li>
<li><strong>Monotonic shard keys with range sharding</strong>: all inserts go to the newest shard.</li>
<li><strong>Resharding by changing N</strong> in <code>hash mod N</code>: most of the data moves.</li>
<li><strong>Assuming consistent hashing fixes hot keys.</strong> It balances keys, not traffic.</li>
<li><strong>Copying Oracle DDL</strong> (<code>VALUES LESS THAN</code>, <code>INTERVAL</code>, <code>VALUES (DEFAULT)</code>) into PostgreSQL or MySQL.</li>
<li><strong>Sharding before it is needed.</strong> Partitioning, indexes, read replicas and caching are much cheaper. Shard when one primary can no longer take the writes or hold the data.</li>
</ul></aside>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Choose a shard key for a multi-tenant SaaS where one tenant is 30% of the traffic." Shard by <code>tenant_id</code> so most requests hit one shard. Use a directory (tenant → shard) so the big tenant can get a dedicated shard, or be split further by <code>(tenant_id, user_id)</code>. Say what you give up: cross-tenant reports become scatter-gather or move to an analytics store.</li>
<li>"We use <code>user_id % 8</code> and need 12 shards." The naive change moves most rows. Introduce logical slots (say 4,096) or a ring with virtual nodes, migrate slot by slot with double reads or writes, then flip the routing table.</li>
<li>"How do you prove partition pruning works?" Run <code>EXPLAIN</code> and look for single partitions or <code>Subplans Removed</code>. Then make sure the application's real parameterized queries keep the key bare.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Partitioning splits a table on one server; sharding spreads data over several servers and needs routing.',
    'PostgreSQL range bounds are inclusive–exclusive; unique and primary keys must include every partition-key column.',
    'Prove pruning with <code>EXPLAIN</code>: one partition in the plan, or <code>Subplans Removed</code> when the value is a parameter.',
    'A good shard key has high cardinality, even <em>traffic</em>, and appears in the hot queries; monotonic keys plus range sharding create write hotspots.',
    'Going from N to N+1 shards with <code>hash mod N</code> moves most keys (80% for 4 → 5); consistent hashing moves about 1/(N+1).',
    'Virtual nodes even out the load and let a new node take from every node; nothing in the ring fixes a single hot key.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'In PostgreSQL, partition <code>orders_2026_11</code> is <code>FOR VALUES FROM (\'2026-11-01\') TO (\'2026-12-01\')</code> and <code>orders_2026_12</code> starts at <code>\'2026-12-01\'</code>. Where does an order dated 2026-12-01 go?',
      choices: ['orders_2026_12', 'orders_2026_11', 'Both partitions (it is a boundary value)', 'It is rejected as ambiguous'], answer: 0,
      explain: '<p>Range bounds are inclusive at the lower end and exclusive at the upper end, so 2026-12-01 belongs to December. Ranges never overlap; the run placed that row in <code>orders_2026_12</code>.</p>' },
    { id: 'q2', type: 'tf', prompt: 'On a table partitioned by <code>order_date</code>, PostgreSQL accepts <code>PRIMARY KEY (id)</code> as long as <code>id</code> is unique in practice.', answer: false,
      explain: '<p>False. PostgreSQL 17 rejected it: <code>unique constraint on partitioned table must include all partitioning columns</code>. Each partition checks uniqueness only within itself, so the key must contain <code>order_date</code>. MySQL has the same rule.</p>' },
    { id: 'q3', type: 'fill', prompt: 'Growing from 4 to 5 shards with <code>shard = key mod N</code>, what percentage of uniformly spread integer keys move to a different shard? (number only)',
      answer: '80', accept: ['80%', '80 %', 'eighty'],
      explain: '<p>A key stays only if key mod 4 = key mod 5, which is true for 4 out of every 20 values (0–3 in each block of 20). So 20% stay and 80% move. A loop over a million integers counted exactly 200,000 that stay.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'Which <code>WHERE</code> clause lets PostgreSQL prune a table range-partitioned by month on <code>order_date</code>?',
      choices: ['<code>order_date &gt;= \'2026-11-01\' AND order_date &lt; \'2026-12-01\'</code>', '<code>date_trunc(\'month\', order_date) = \'2026-11-01\'</code>', '<code>customer_id = 42</code>', '<code>to_char(order_date, \'YYYY-MM\') = \'2026-11\'</code>'], answer: 0,
      explain: '<p>Pruning needs a condition on the bare partition key that the planner can compare with the partition bounds. Wrapping the key in a function, or filtering on another column, made the plan scan all three partitions in the run.</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>A prepared statement <code>SELECT count(*) FROM orders WHERE order_date = $1</code> runs with a generic plan. <code>EXPLAIN ANALYZE</code> shows an <code>Append</code> node with <code>Subplans Removed: 2</code> above a single scan of <code>orders_2026_11</code>.</p>',
      prompt: 'What does this tell you?',
      choices: ['Pruning happened at execution time, once the parameter value was known', 'Pruning failed, and two partitions were scanned twice', 'The planner removed two indexes it could not use', 'The query read every partition, but only reported one'], answer: 0,
      explain: '<p>With a parameter, the planner can\'t prune while planning, so it keeps an Append over all partitions. At execution it knows the value and removes the subplans that can\'t match. <code>Subplans Removed: 2</code> is the evidence.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'The notes\' router computes <code>userId % 2</code> and sends shard ID 0 to <code>shard1DataSource()</code>, everything else to <code>shard2DataSource()</code>. Where does user 101 go?',
      choices: ['shard2DataSource()', 'shard1DataSource()', 'Both shards (a broadcast)', 'It throws because 101 is odd'], answer: 0,
      explain: '<p>101 % 2 = 1, which is not 0, so it goes to shard 2. The notes\' table says shard_1, which contradicts their own code; the run printed <code>shard2DataSource</code>.</p>' },
    { id: 'q7', type: 'tf', prompt: 'Adding more virtual nodes per server spreads a single very popular key across several servers.', answer: false,
      explain: '<p>False. A key still maps to exactly one owner. In the simulator, a key with 30% of the traffic left its owner serving 43.5% of all requests with 100 virtual nodes per server. Hot keys need caching, replication or key splitting.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'With one token per node, node-E joins a 4-node ring. Which nodes give up keys to it?',
      choices: ['Only the node whose arc node-E\'s token lands in', 'Every node, roughly equally', 'None: only new keys go to node-E', 'All nodes give up about 80% of their keys'], answer: 0,
      explain: '<p>The new token splits one existing arc, so only the next node clockwise loses keys. In the run, all 1,539 moved keys came from node-B (1,933 → 394). With 100 tokens per node, node-E takes a little from every node.</p>' },
    { id: 'q9', type: 'scenario', stem: '<p>A payments platform range-shards its <code>events</code> table by an auto-increment <code>event_id</code>. Monitoring shows shard 7 (the highest range) at 90% CPU while shards 1–6 sit near 10%.</p>',
      prompt: 'What is the most likely cause and fix?',
      choices: ['Monotonic key + range sharding sends every insert to the newest shard; shard on a hash of the key (or a different key) instead', 'Shard 7 needs a bigger connection pool', 'The shards need more virtual nodes', 'Range sharding cannot scale reads, so add read replicas only to shards 1–6'], answer: 0,
      explain: '<p>New IDs are always the largest, so they all fall into the last range: a write hotspot. Hashing the key spreads inserts, at the cost of range scans. Virtual nodes are a ring concept and don\'t apply to range sharding.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'A MySQL 8.4 table is <code>PARTITION BY LIST</code> on <code>region</code>. You insert a region that no partition lists. What happens?',
      choices: ['The insert fails with an error', 'The row goes to a DEFAULT partition', 'The row goes to the last partition', 'MySQL creates a new partition automatically'], answer: 0,
      explain: '<p>MySQL LIST partitioning has no catch-all; an unmatched value is an error. PostgreSQL supports a <code>DEFAULT</code> partition, and <code>VALUES (DEFAULT)</code> in the notes is Oracle syntax.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Partitioning vs sharding?', back: 'Partitioning: one table split into physical pieces on one server. Sharding: data split across separate servers, with routing.' },
    { id: 'f2', front: 'PostgreSQL partitioning methods?', back: 'Range (lower inclusive, upper exclusive), list (plus an optional DEFAULT partition) and hash (MODULUS / REMAINDER).' },
    { id: 'f3', front: 'Unique keys on a partitioned table?', back: 'They must include all partition-key columns, in both PostgreSQL and MySQL.' },
    { id: 'f4', front: 'Two moments when PostgreSQL prunes partitions?', back: 'At plan time (literal values) and at execution time (parameters; EXPLAIN shows "Subplans Removed").' },
    { id: 'f5', front: 'What defeats pruning?', back: 'No condition on the partition key, or the key wrapped in a function or cast. Hash partitions also cannot prune ranges.' },
    { id: 'f6', front: 'Shard-key checklist?', back: 'High cardinality, even traffic, present in the hot queries, stable, not monotonic if you range-shard.' },
    { id: 'f7', front: 'Keys moved going from 4 to 5 nodes?', back: 'hash mod N: about 80%. Consistent hashing: about 1/5 = 20% (only what the new node should own).' },
    { id: 'f8', front: 'How does a key find its node on a consistent-hash ring?', back: 'Hash the key, walk clockwise to the first node token; that token\'s physical node owns it.' },
    { id: 'f9', front: 'Why virtual nodes?', back: 'Many tokens per server even out arc sizes, spread a joining or leaving node\'s load over everyone, and let bigger machines take more tokens.' },
    { id: 'f10', front: 'Does consistent hashing fix hot keys?', back: 'No. It balances keys, not requests. Cache, replicate or split the hot key.' },
    { id: 'f11', front: 'Redis Cluster key placement?', back: 'CRC16(key) mod 16384 slots; slots are assigned to nodes, so resharding moves slots.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Fix the router.</strong> Rewrite the notes\' <code>UserShardRouter</code> and <code>DataSourceFactory</code> so that (a) the documented mapping and the code agree, and (b) moving from 2 to 3 shards does not move most users. Then fix the JDBC lookup.</p>',
      hint: '<p>Separate "which slot" (fixed forever) from "which server owns the slot" (a table you can change).</p>',
      solution: '<p>(a) Decide that even IDs go to shard 1 (as the code does) and correct the table, or change the code; then add a test that pins 101 → shard 2. (b) Hash the ID into a fixed number of logical slots (for example 1,024 with <code>Math.floorMod</code>) and keep a slot → DataSource table. To add a third server, hand it a third of the slots, taken from both old servers; only those slots\' rows are copied. (Naively re-splitting 1,024 slots into three contiguous ranges would move 511 of them, so choose which slots move.) A consistent-hash ring with virtual nodes works too.'
        + ' (c) <code>SELECT … WHERE user_id = ?</code> with <code>ps.setLong(1, userId)</code>. The notes\' version threw <code>PSQLException: The column index is out of range: 1, number of columns: 0</code>.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Shard-key review.</strong> An e-commerce order service must shard. Hot queries: "orders of customer X, newest first" (80% of reads) and "order by ID" (15%). Candidates: <code>order_id</code> (auto-increment), <code>created_at</code>, <code>customer_id</code>. Pick one and defend it.</p>',
      solution: '<p><code>customer_id</code> (hashed). It has high cardinality and serves the 80% query from one shard. <code>created_at</code> and auto-increment <code>order_id</code> with range sharding put every new order on the newest shard. Hashing <code>order_id</code> spreads writes but makes the customer query scatter-gather.'
        + ' For lookups by order ID, embed the customer\'s slot in the order ID or keep a small order → customer index. Watch for a very large customer (marketplace sellers) and keep a directory override for them.</p>' },
    { id: 'e3',
      prompt: '<p><strong>Measure it yourself.</strong> In the simulator, load "5 nodes: raise virtual nodes" and step through. Note the busiest-node ÷ average figure at 1, 10, 100 and 500 virtual nodes, and how many keys moved at each step. Why did mod-N move nothing?</p>',
      solution: '<p>Busiest ÷ average went 1.68 → 1.23 → 1.21 → 1.09 (from the verified run). Each change of the token layout reshuffled most keys (7,501, then 6,666, then 6,676 of 10,000), so pick the token count when you create the cluster, not later.'
        + ' Mod-N moved nothing because N, the number of nodes, did not change. Its spread depends only on the hash.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Database_29Dec25.pdf', pages: '9–18', note: 'partitioning and sharding; Oracle-only DDL labelled, router/table contradiction and setInt bug corrected' },
    { kind: 'web', title: 'PostgreSQL documentation: 5.12 Table Partitioning', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/ddl-partitioning.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4 Reference Manual: Partitioning Types', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/partitioning-types.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4: LIST Partitioning', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/partitioning-list.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4: HASH Partitioning', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/partitioning-hash.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4: Partitioning Keys, Primary Keys, and Unique Keys', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/partitioning-limitations-partitioning-keys-unique-keys.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4: Restrictions and Limitations on Partitioning (no FKs on partitioned InnoDB tables)', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/partitioning-limitations.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Oracle Database 23ai VLDB and Partitioning Guide: Partitioning Concepts (interval partitioning)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/23/vldbg/partition-concepts.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Karger et al., Consistent Hashing and Random Trees (STOC 1997)', publisher: 'Brown University course mirror', url: 'https://cs.brown.edu/courses/csci2950-u/f09/papers/chash97stoc.pdf', retrieved: '2026-12-02' },
    { kind: 'web', title: 'DeCandia et al., Dynamo: Amazon\'s Highly Available Key-value Store (SOSP 2007)', publisher: 'All Things Distributed', url: 'https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Apache Cassandra 5.0: Dynamo (architecture)', publisher: 'Apache Software Foundation', url: 'https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Redis Cluster specification (hash slots)', publisher: 'Redis', url: 'https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'MurmurHash3.cpp (reference implementation, SMHasher)', publisher: 'Austin Appleby, GitHub', url: 'https://github.com/aappleby/smhasher/blob/master/src/MurmurHash3.cpp', retrieved: '2026-12-10' },
    { kind: 'web', title: 'ngx_http_upstream_module (hash … consistent, ketama)', publisher: 'nginx', url: 'https://nginx.org/en/docs/http/ngx_http_upstream_module.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'How Discord Stores Trillions of Messages (2023)', publisher: 'Discord', url: 'https://discord.com/blog/how-discord-stores-trillions-of-messages', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'All SQL and EXPLAIN output: PostgreSQL 17.11 (postgres:17-alpine container), 2026-12-10; PostgreSQL 18/19 were not executed. JDBC router and setInt results: Temurin 25.0.5.1 with pgJDBC 42.7.8. Ring and mod-N numbers: sim-hashring.js, matched exactly by a separate Java program using Guava 33.3.0 Hashing.murmur3_32_fixed() on Temurin 25.0.5.1, 2026-12-10.' }
  ]
});
