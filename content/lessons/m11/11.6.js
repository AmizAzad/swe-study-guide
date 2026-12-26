/* Lesson 11.6 — Redis in depth (NEW research, 2026-12-10).
   Facts: redis.io docs (data types, persistence, eviction, EXPIRE, INCR, SET, transactions, Lua, cluster spec,
   replication, WAIT, distributed locks, licences and blog posts), Redis 6.0/8.0 release notes and the 7.2 redis.conf,
   valkey.io and the Linux Foundation announcement, Spring Data Redis 4.2 and Spring Boot 4.2 reference docs,
   Kleppmann (2016) and antirez (2016) on Redlock, Azure cache-aside pattern, Cloudflare on window counters.
   Every redis-cli output shown was produced on Redis 7.2.16 (redis:7.2-alpine, a disposable container; a second
   one ran with cluster mode on) on 2026-12-10. Features added after 7.2 are taught from the docs and labelled. */
LP.registerLesson({
  id: '11.6',
  title: 'Redis in depth',
  objectives: [
    'Pick the right Redis data type for common backend jobs: cache entries, sessions, queues, de-duplication, leaderboards and event streams.',
    'Compare RDB and AOF persistence, and choose an eviction policy knowing what the default does when memory runs out.',
    'Implement cache-aside, a fixed-window rate limiter and a lock that only its owner can release.',
    'Explain Redis Cluster hash slots and hash tags, and why a Redis lock needs fencing when correctness is at stake.',
    'Say which behaviours depend on the Redis version, and how the 2024–2025 licence changes and the Valkey fork affect that choice.'
  ],
  sections: [
    {
      id: 'what',
      title: 'What Redis is, and which Redis we ran',
      html: `
<p>Redis keeps its whole dataset in memory and serves it over the network. Unlike a plain cache, each value has a type with its own commands (lists, sets, sorted sets and more), so a lot of work happens inside Redis instead of in your code.
Commands execute one at a time: the 7.2 configuration file describes Redis as "mostly single threaded". Since Redis 6.0, optional I/O threads can handle socket reads and writes, but command execution stays on one thread.
That is why a single command, a <code>MULTI</code>/<code>EXEC</code> block or a Lua script runs without other clients' commands interleaving. It is also why one slow command (a huge <code>KEYS *</code> or a long script) stalls everyone.</p>
<p>Every <code>redis-cli</code> output in this lesson comes from <strong>Redis 7.2.16</strong>, the newest image available locally. The current release line is newer, so features added after 7.2 are marked <em>not executed here</em>.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Versions and licences: why 7.2 is a dividing line</span>
<ul>
<li><strong>Redis ≤ 7.2</strong> is BSD-3-Clause. The licence change was not retroactive, so 7.2.x stays BSD.</li>
<li><strong>Redis 7.4</strong> (announced 20 March 2024) moved to a dual source-available licence, RSALv2 or SSPLv1.</li>
<li><strong>Redis 8.0</strong> (GA 2 May 2025) added AGPLv3 as a third option. It also folded the former modules (JSON, time series, probabilistic types such as Bloom filters, vector sets and the query engine) into core Redis. The latest release on 2026-12-08 was 8.12.2.</li>
<li><strong>Valkey</strong>, announced by the Linux Foundation on 28 March 2024, continues from Redis 7.2.4 under BSD-3-Clause. Its first GA was 7.2.5 (April 2024), and the latest release on 2026-12-09 was 9.2.2.</li>
</ul>
<p>For an application, the commands in this lesson behave the same on Redis 7.2, Redis 8.x and Valkey. What differs is newer features and licence terms, which matter mostly if you offer Redis as a service. Check your organisation's policy before choosing a distribution.</p></aside>`
    },
    {
      id: 'types',
      title: 'Data types and what they are for',
      html: `
<div class="table-scroll"><table><thead><tr><th scope="col">Type</th><th scope="col">Shape</th><th scope="col">Typical job</th><th scope="col">Commands</th></tr></thead><tbody>
<tr><td>String</td><td>Bytes (up to 512 MB), or an integer for counters</td><td>Cached JSON, counters, locks</td><td><code>SET … EX</code>, <code>GET</code>, <code>INCR</code></td></tr>
<tr><td>Hash</td><td>Field → value map inside one key</td><td>A session or a small object you update field by field</td><td><code>HSET</code>, <code>HGET</code>, <code>HINCRBY</code></td></tr>
<tr><td>List</td><td>Ordered sequence, fast at both ends</td><td>Simple work queues, recent-items lists</td><td><code>LPUSH</code>, <code>RPOP</code>, <code>LRANGE</code></td></tr>
<tr><td>Set</td><td>Unique members</td><td>De-duplication, tags, "who has seen this"</td><td><code>SADD</code>, <code>SISMEMBER</code>, <code>SCARD</code></td></tr>
<tr><td>Sorted set</td><td>Unique members ordered by a score</td><td>Leaderboards, priority queues, time-ordered indexes</td><td><code>ZADD</code>, <code>ZINCRBY</code>, <code>ZRANGE … REV</code></td></tr>
<tr><td>Stream</td><td>Append-only log with IDs and consumer groups</td><td>Event feeds with acknowledgements</td><td><code>XADD</code>, <code>XREADGROUP</code>, <code>XACK</code></td></tr>
<tr><td>HyperLogLog</td><td>Probabilistic counter of distinct items</td><td>Approximate unique visitors in tiny memory</td><td><code>PFADD</code>, <code>PFCOUNT</code></td></tr>
</tbody></table></div>
<div class="callout"><span class="callout-title">Worked example: four types on Redis 7.2.16</span>
<pre><code class="language-bash">&gt; HSET session:9f2c userId 7 role admin cart 3     → 3
&gt; HINCRBY session:9f2c cart 1                       → 4
&gt; SADD seen:2026-12-10 order-1 order-2 order-1     → 2     (the duplicate is ignored)
&gt; ZADD leaderboard 1200 alice 950 bob 1430 carol   → 3
&gt; ZINCRBY leaderboard 300 bob                       → 1250
&gt; ZRANGE leaderboard 0 2 REV WITHSCORES             → carol 1430, bob 1250, alice 1200
&gt; XADD orders 1733800000000-0 orderId 1 total 25
&gt; XGROUP CREATE orders billing 0
&gt; XREADGROUP GROUP billing worker-1 COUNT 1 STREAMS orders &gt;   → entry 1733800000000-0
&gt; XPENDING orders billing                           → 1 pending, owned by worker-1
&gt; XACK orders billing 1733800000000-0               → 1   (XPENDING now shows 0)</code></pre>
<p>The stream entry stays <em>pending</em> until the consumer acknowledges it, so a crashed worker's messages can be claimed by another worker. That is the difference from a plain list, where <code>RPOP</code> removes the item for good.
For durable, replayable event logs at scale, module 17 (messaging and Kafka) covers the alternative.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: <code>SET</code> silently drops the TTL</span>
<p>Commands that overwrite a key, such as <code>SET</code>, clear its expiry. In the run, a key with <code>EXPIRE a 100</code> showed <code>TTL a</code> → <code>-1</code> (no expiry) after a plain <code>SET a 5</code>. Commands that modify a value in place (<code>INCR</code>, <code>HSET</code>, <code>LPUSH</code>) keep the TTL.
If a cache entry must expire, set the TTL in the same command: <code>SET key value EX 300</code>.</p></aside>`
    },
    {
      id: 'cache',
      title: 'Caching: cache-aside, TTLs and memory limits',
      html: `
<p>The most common Redis job is <strong>cache-aside</strong> (lesson 19.3 covers the alternatives). The application owns the logic:</p>
<ol>
<li><strong>Read:</strong> <code>GET product:42</code>. On a hit, use it. On a miss, load the product from the database, then <code>SET product:42 &lt;json&gt; EX 300</code>.</li>
<li><strong>Write:</strong> update the database first, then <code>DEL product:42</code>. Deleting first opens a window in which a concurrent reader re-caches the old value.</li>
</ol>
<p>In the run, <code>SET product:42 … EX 300</code> then <code>TTL product:42</code> returned 300, a miss on <code>product:43</code> returned nil, and after <code>DEL</code> the next <code>GET</code> missed. Add a little random jitter to TTLs (say 300 ± 30 s) so keys cached together don't all expire together.
In Spring Boot, <code>spring-boot-starter-data-redis</code> uses the Lettuce client by default (Jedis is also supported). <code>@Cacheable</code> on top of it is lesson 14.6.</p>
<p><strong>When memory runs out.</strong> <code>maxmemory</code> caps memory use (0, the default, means no limit on 64-bit builds), and <code>maxmemory-policy</code> decides what happens at the cap:</p>
<ul>
<li><code>noeviction</code> (the default): writes fail; reads and deletes still work.</li>
<li><code>allkeys-lru</code> / <code>volatile-lru</code>: evict the least recently used keys (all keys, or only those with a TTL).</li>
<li><code>allkeys-lfu</code> / <code>volatile-lfu</code>: evict the least <em>frequently</em> used.</li>
<li><code>allkeys-random</code> / <code>volatile-random</code>, and <code>volatile-ttl</code> (shortest remaining TTL first).</li>
<li>Redis 8.6 added <code>allkeys-lrm</code> / <code>volatile-lrm</code> (least recently <em>modified</em>), not executed here. The <code>volatile-*</code> policies act like <code>noeviction</code> when no key has a TTL.</li>
</ul>
<p>LRU is approximate: Redis samples a few keys (<code>maxmemory-samples</code>, default 5) and evicts the best candidate. LFU uses small probabilistic counters that decay over time.</p>
<div class="callout"><span class="callout-title">Worked example: a scan wrecks LRU, not LFU (Redis 7.2.16, maxmemory 3 MB)</span>
<ul>
<li><strong>noeviction:</strong> writing 1 KB values, 1,205 <code>SET</code>s succeeded, then every write returned <code>OOM command not allowed when used memory &gt; 'maxmemory'.</code> <code>GET</code> and <code>DEL</code> still worked. A cache configured like this fails the application instead of forgetting old entries.</li>
<li><strong>Hot set plus a one-off scan:</strong> 300 "hot" keys were each read 20 times, then 5,000 "cold" keys were written once (a batch job). Afterwards, under <code>allkeys-lru</code> only <strong>2 of 300</strong> hot keys survived. Under <code>allkeys-lfu</code>, <strong>300 of 300</strong> survived. Both evicted 3,355 keys.</li>
</ul>
<p>LRU only knows "recent", and the scan was more recent. LFU knows the hot keys were used many times.</p></div>`,
      widget: {
        type: 'decision',
        title: 'Which maxmemory-policy?',
        intro: '<p>Answer for one Redis instance. If it mixes a cache with data you must not lose, split it into two instances first.</p>',
        start: 'q1',
        nodes: {
          q1: { q: 'Is every key safe to lose (the data can be rebuilt from another store)?', options: [{ label: 'Yes, it is a pure cache', next: 'q2' }, { label: 'No, some keys are the only copy', next: 'q3' }] },
          q2: { q: 'Does traffic have a stable hot set that batch jobs or scans could push out?', options: [{ label: 'Yes', result: 'lfu' }, { label: 'No, or I am not sure', result: 'lru' }] },
          q3: { q: 'Do only the cache-like keys have a TTL?', options: [{ label: 'Yes, only expendable keys have TTLs', result: 'volatile' }, { label: 'No', result: 'noevict' }] }
        },
        results: {
          lru: { title: 'allkeys-lru', html: '<p>The redis.io docs suggest it as a good default when access follows a power law (a few keys get most requests). Watch the hit ratio, <code>keyspace_hits / (keyspace_hits + keyspace_misses)</code>, in <code>INFO stats</code>.</p>' },
          lfu: { title: 'allkeys-lfu', html: '<p>Frequency-based eviction keeps a stable hot set even when a one-off scan writes many new keys. In the run it kept 300 of 300 hot keys where LRU kept 2.</p>' },
          volatile: { title: 'volatile-lru or volatile-lfu (or a second instance)', html: '<p>Only keys with a TTL are candidates, so permanent keys are never evicted. If no key has a TTL, it behaves like noeviction. Two instances (cache and store) are usually clearer.</p>' },
          noevict: { title: 'noeviction, plus memory alerts', html: '<p>Writes fail with an OOM error at the limit instead of silently deleting data. Alert well before <code>maxmemory</code>, and make sure the application handles the error.</p>' }
        }
      }
    },
    {
      id: 'persistence',
      title: 'Persistence and replication: what survives a crash',
      html: `
<p>Memory is lost on restart, so Redis offers two ways to write data to disk:</p>
<ul>
<li><strong>RDB snapshots</strong>: Redis forks a child process that writes a point-in-time copy of the dataset. The files are compact and fast to restore, but you lose everything written since the last snapshot.</li>
<li><strong>AOF (append-only file)</strong>: every write command is logged and replayed on start-up. <code>appendfsync</code> sets how often the log is forced to disk: <code>always</code> (very slow, very safe), <code>everysec</code> (the default, which can lose about one second of writes), or <code>no</code> (the operating system decides).
Since Redis 7.0 the AOF is split into a base file and incremental files tracked by a manifest.</li>
</ul>
<p>You can enable both; on restart Redis loads the AOF, because it is the more complete. The docs recommend keeping RDB snapshots for backups even then. The container's defaults (Redis 7.2.16, no config file) were: <code>save 3600 1 300 100 60 10000</code>, <code>appendonly no</code>, <code>appendfsync everysec</code>.
In other words, snapshots only and no AOF until you turn it on.</p>
<p><strong>Replication</strong> is asynchronous by default: the primary acknowledges a write before replicas have it, so a failover can lose recent writes (lesson 11.1). <code>WAIT</code> blocks until a number of replicas acknowledge, but the docs say explicitly that it does not make Redis a strongly consistent (CP) store.
Replicas are read-only by default.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: "Redis is my database now"</span>
<p>With default settings, a crash loses everything since the last snapshot, and a failover can lose acknowledged writes. Use Redis as the system of record only if you've chosen AOF, an <code>fsync</code> policy, replication and backups deliberately, and the business accepts the remaining loss window.</p></aside>`
    },
    {
      id: 'cluster',
      title: 'Redis Cluster: 16,384 hash slots',
      html: `
<p>Redis Cluster shards data (lesson 11.2) with a fixed number of slots instead of a ring: <code>HASH_SLOT = CRC16(key) mod 16384</code>, where CRC16 is the XMODEM variant. Each primary owns a set of slots.
Resharding moves slots between nodes; the slot count never changes.</p>
<p><strong>Hash tags.</strong> If a key contains <code>{…}</code> with something inside, only that part is hashed. So <code>{user:1000}.cart</code> and <code>{user:1000}.orders</code> share a slot and can be used together in multi-key commands, transactions and Lua scripts.</p>
<div class="callout"><span class="callout-title">Worked example: slots on a one-node Redis 7.2.16 cluster</span>
<pre><code class="language-bash">&gt; CLUSTER KEYSLOT user:1000            → 1649
&gt; CLUSTER KEYSLOT user:1001            → 5712
&gt; CLUSTER KEYSLOT {user:1000}.cart     → 1649   (only "user:1000" is hashed)
&gt; CLUSTER KEYSLOT {user:1000}.orders   → 1649
&gt; CLUSTER KEYSLOT foo{}{bar}           → 8363   (empty first tag: the whole key is hashed)
&gt; CLUSTER KEYSLOT 123456789            → 12739  (0x31C3, the CRC16/XMODEM check value)
&gt; MSET user:1000 a user:1001 b
CROSSSLOT Keys in request don't hash to the same slot</code></pre>
<p>The <code>MSET</code> failed even though this cluster has a single node: the rule is about slots, not servers. On a plain instance without cluster mode, <code>CLUSTER KEYSLOT</code> answers <code>ERR This instance has cluster support disabled</code>.</p></div>
<p>When a client sends a command to the wrong node, it gets <code>MOVED &lt;slot&gt; &lt;host:port&gt;</code> and should update its slot map. During a slot migration it may get <code>ASK</code>, a one-off redirect that does not change the map. The specification expects cluster-aware clients to follow both redirects and to cache the slot map.
The cluster specification is explicit that acknowledged writes can be lost in small windows (asynchronous replication, failover), so Redis Cluster does not give strong consistency either.</p>`
    },
    {
      id: 'patterns',
      title: 'Rate limits, transactions and locks',
      html: `
<div class="callout"><span class="callout-title">Worked example: a fixed-window rate limit of 100 requests per minute</span>
<pre><code class="language-bash"># per request, for user 7 in the minute 10:15
&gt; INCR rl:user:7:2026-12-10T10:15                 → 1, 2, 3 … 100, 101
&gt; EXPIRE rl:user:7:2026-12-10T10:15 60 NX         → 1 on the first request, then 0
&gt; TTL rl:user:7:2026-12-10T10:15                  → 60</code></pre>
<p>In the run, the 101st <code>INCR</code> returned 101, so the application answers 429 (lesson 19.4). <code>INCR</code> is atomic, so concurrent requests never lose a count. <code>EXPIRE … NX</code> (Redis 7.0+) sets the TTL only if none exists, so repeating it is harmless.
On older versions, put the two commands in a short Lua script, as the <code>INCR</code> docs show. Fixed windows let up to twice the limit through around a window boundary (100 at 10:15:59, another 100 at 10:16:00). Sliding windows or token buckets smooth that out (lesson 19.4).</p></div>
<p><strong>Transactions without rollback.</strong> <code>MULTI</code> … <code>EXEC</code> runs the queued commands one after another with nothing interleaved, but Redis does not roll back. In the run, <code>MULTI; SET a 1; LPUSH a x; SET b 2; EXEC</code> returned <code>OK</code>, a <code>WRONGTYPE</code> error, and <code>OK</code>: <code>a</code> and <code>b</code> were both set even though the middle command failed.
For "check, then write" logic, use <code>WATCH</code> (optimistic locking) or a Lua script, which runs atomically.</p>
<p><strong>Locks.</strong> The Redis docs' single-instance lock is <code>SET lock:invoice:9 &lt;random-token&gt; NX PX 30000</code>: set only if absent, expire after 30 s. Release it with a script that deletes the key <em>only if it still holds your token</em>. In the run, client B's release attempt returned 0 and left A's lock in place; A's release returned 1.</p>
<p>That lock is fine for <em>efficiency</em> (avoid doing the same work twice). For <em>correctness</em> it has a hole that no Redis setting closes. If client A pauses (a long GC, lesson 5.4) past the 30-second expiry, B acquires the lock, and then A wakes up still believing it holds it.
Martin Kleppmann argues that correctness locks need <dfn data-g="fencing-token">fencing tokens</dfn> (increasing numbers checked by the storage you write to) and that Redlock, the multi-instance algorithm, cannot provide them. Redis's author antirez replied that the pause problem affects every lock with automatic expiry.
The Redis docs now advise fencing too. The full debate, and consensus-based locks, are in lesson 19.5.</p>`,
      widget: {
        type: 'codecompare',
        title: 'Spot the bugs: a Redis lock and a rate limiter',
        intro: '<p>A team wrote these with redis-cli-style commands in their Java service (shown here as the commands it sends). Find what can go wrong under concurrency, expiry or crashes.</p>',
        lang: 'bash',
        buggy:
'# acquire\n' +
'SETNX lock:invoice:9 1\n' +
'EXPIRE lock:invoice:9 30\n' +
'\n' +
'# ... generate the invoice ...\n' +
'\n' +
'# release\n' +
'DEL lock:invoice:9\n' +
'\n' +
'# rate limit\n' +
'GET rl:user:7\n' +
'# if value >= 100 -> reject\n' +
'INCR rl:user:7\n' +
'EXPIRE rl:user:7 60\n',
        bugs: [
          { lines: [2, 3], text: '<strong>Two commands, no atomicity.</strong> If the client crashes between <code>SETNX</code> and <code>EXPIRE</code>, the lock never expires and invoice 9 is blocked forever. Use one command: <code>SET lock:invoice:9 &lt;token&gt; NX PX 30000</code>.' },
          { lines: [2, 8], text: '<strong>Anyone can release it.</strong> The value is just <code>1</code>, and <code>DEL</code> doesn\'t check ownership. If A\'s lock expired and B took it, A\'s <code>DEL</code> removes B\'s lock. Store a random token and release with a compare-and-delete Lua script (on Redis 8.4+, <code>DELEX … IFEQ</code>, not executed here).' },
          { lines: [11, 13], text: '<strong>Check-then-act race.</strong> Two requests can both <code>GET</code> 99, both pass, and both <code>INCR</code>. Use the value returned by <code>INCR</code> itself (it is atomic) to decide.' },
          { lines: [14], text: '<strong>The window never ends.</strong> <code>EXPIRE</code> on every request pushes the expiry forward, so a steady caller is never reset. Set the TTL only once: <code>EXPIRE … 60 NX</code> (Redis 7.0+), or in a Lua script when the count is 1. Better still, put the window start in the key (<code>rl:user:7:10:15</code>).' },
          { lines: [], text: 'Even fixed, the lock is only safe for efficiency. A pause longer than 30 s lets two holders act. For correctness, check a fencing token where the invoice is written (lesson 19.5).' }
        ],
        fixed:
'# acquire: one atomic command, random token, auto-expiry\n' +
'SET lock:invoice:9 3f1c-client-A NX PX 30000\n' +
'\n' +
'# ... generate the invoice (finish well inside 30 s, or extend the lock) ...\n' +
'\n' +
'# release: delete only if the token is still ours\n' +
'EVAL "if redis.call(\'get\',KEYS[1]) == ARGV[1] then return redis.call(\'del\',KEYS[1]) else return 0 end" 1 lock:invoice:9 3f1c-client-A\n' +
'\n' +
'# rate limit: decide from INCR\'s own result, TTL set once per window\n' +
'INCR rl:user:7:2026-12-10T10:15\n' +
'EXPIRE rl:user:7:2026-12-10T10:15 60 NX\n' +
'# if INCR returned > 100 -> reject with 429\n',
        fixedNote: '<p>Run on Redis 7.2.16: the second <code>SET … NX</code> from client B returned nil, B\'s release script returned 0 and left A\'s lock, A\'s returned 1. The 101st <code>INCR</code> returned 101, and the TTL was 60.</p>'
      }
    },
    {
      id: 'wrap',
      title: 'Common mistakes, going deeper and the interview angle',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Deleting the cache before writing the database</strong>: a reader can re-cache the old value. Write, then delete.</li>
<li><strong>The same TTL on every key</strong>: they expire together and the database takes the whole load at once. Add jitter.</li>
<li><strong>Leaving <code>noeviction</code> on a cache</strong>: at <code>maxmemory</code>, writes fail with OOM errors instead of old entries being evicted.</li>
<li><strong><code>DEL</code> on a lock without checking ownership</strong>, or <code>SETNX</code> + <code>EXPIRE</code> as two commands.</li>
<li><strong>Redis locks for correctness without fencing.</strong></li>
<li><strong>Expecting <code>MULTI</code>/<code>EXEC</code> to roll back</strong> when one command fails.</li>
<li><strong>Multi-key commands across slots in a cluster</strong>: <code>CROSSSLOT</code>. Use hash tags for keys that must be used together.</li>
<li><strong>Slow commands on the single command thread</strong>: <code>KEYS *</code>, huge <code>LRANGE</code>s or long Lua scripts block every client. Use <code>SCAN</code> and bounded ranges.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: Lua vs MULTI, functions and client-side caching</summary><div>
<p><strong>Lua vs <code>MULTI</code>/<code>EXEC</code>.</strong> A transaction queues fixed commands and can't branch on a value it reads. A Lua script can: it reads, decides and writes atomically, and the server is blocked while it runs (after <code>busy-reply-threshold</code>, 5 s by default, other clients get BUSY errors). Pass every key the script touches in <code>KEYS</code>, which Redis Cluster requires.
Since 7.0, <em>functions</em> (<code>FUNCTION LOAD</code>, <code>FCALL</code>) are named, persisted and replicated scripts, so they don't vanish from a cache the way <code>EVALSHA</code> scripts can.</p>
<p><strong>Client-side caching.</strong> Since Redis 6, <code>CLIENT TRACKING</code> lets the server tell a client when a key it cached locally has changed. With RESP3 the invalidation arrives on the same connection; with RESP2 it needs a second connection subscribed to <code>__redis__:invalidate</code>.
Redis's own client list shows support in Jedis 5.2+. Lettuce is not in that table, and Lettuce support was not checked for this guide.</p>
<p><strong>Streams vs Kafka.</strong> Streams give consumer groups and acknowledgements inside Redis's memory and persistence limits. Kafka gives a partitioned, disk-based, replayable log built for long retention (module 17).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Your Redis cache restarted and the database fell over. What happened?" The cache came back empty, every request missed at once, and the database took the full load (a cold-cache stampede). Prevent it with persistence or replicas for the cache, gradual traffic ramp-up, request coalescing or leases for hot keys, and TTL jitter (lesson 19.3).</li>
<li>"Design a leaderboard for 10 million players." A sorted set: <code>ZINCRBY</code> on each score event, <code>ZRANGE … REV</code> for the top N, <code>ZREVRANK</code> for "my rank". Sorted-set updates are logarithmic (a skip list plus a hash table). In a cluster one sorted set lives in one slot, so discuss sharding by region or season if one key is too hot.</li>
<li>"Is a Redis lock safe?" Separate efficiency from correctness, explain the expiry-during-pause problem, and mention fencing tokens and lesson 19.5's consensus options.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Redis executes commands one at a time; single commands, <code>MULTI</code>/<code>EXEC</code> blocks and Lua scripts don\'t interleave with other clients, and slow commands block everyone.',
    'Choose the type by job: strings for cache entries and counters, hashes for objects, sets for de-duplication, sorted sets for rankings, streams for acknowledged event feeds.',
    'Cache-aside: on a miss, load and <code>SET … EX</code> with jittered TTLs; on a write, update the database, then <code>DEL</code>.',
    'The default <code>maxmemory-policy</code> is <code>noeviction</code> (writes fail at the limit); LFU survives one-off scans better than LRU.',
    'RDB snapshots + AOF with <code>appendfsync everysec</code> (default) can still lose about a second; replication is asynchronous, and <code>WAIT</code> does not make Redis CP.',
    'Cluster: <code>CRC16(key) mod 16384</code> slots; hash tags <code>{…}</code> keep related keys in one slot. Locks: <code>SET NX PX</code> + token-checked release, and fencing for correctness.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Which Redis type fits "top 10 players by score, and my current rank"?',
      choices: ['Sorted set', 'List', 'Set', 'HyperLogLog'], answer: 0,
      explain: '<p>A sorted set keeps unique members ordered by score: <code>ZINCRBY</code> updates a score, <code>ZRANGE … REV</code> gives the top N and <code>ZREVRANK</code> gives a rank. In the run, after <code>ZINCRBY leaderboard 300 bob</code>, the order was carol 1430, bob 1250, alice 1200.</p>' },
    { id: 'q2', type: 'fill', prompt: 'How many hash slots does Redis Cluster divide the key space into? (number only)',
      answer: '16384', accept: ['16,384', '16 384'],
      explain: '<p><code>HASH_SLOT = CRC16(key) mod 16384</code>. Slots, not keys, are assigned to nodes, so resharding moves whole slots.</p>' },
    { id: 'q3', type: 'tf', prompt: 'With default settings, a Redis 7.2 instance that reaches <code>maxmemory</code> starts evicting the least recently used keys.', answer: false,
      explain: '<p>False. The default policy is <code>noeviction</code>: writes fail with <code>OOM command not allowed when used memory &gt; \'maxmemory\'</code>, while reads and deletes still work. In the run this happened after 1,205 writes at a 3 MB limit.</p>' },
    { id: 'q4', type: 'scenario', stem: '<p>A cache instance serves a stable set of popular products. Every night a batch job reads 5 million rarely used products once, and every morning the hit ratio collapses for an hour.</p>',
      prompt: 'Which change addresses the cause?',
      choices: ['Switch from allkeys-lru to allkeys-lfu', 'Switch to noeviction', 'Lower the TTL on popular products', 'Set maxmemory-samples to 1'], answer: 0,
      explain: '<p>The batch keys are the most <em>recent</em>, so LRU evicts the popular ones. LFU weighs how <em>often</em> a key is used. In the run, LFU kept 300 of 300 hot keys after a scan where LRU kept 2. noeviction would make the batch job\'s writes fail instead.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'With AOF enabled and the default <code>appendfsync</code>, roughly how much acknowledged data can a sudden power loss destroy?',
      choices: ['About one second of writes', 'Nothing: every write is fsynced first', 'Everything since the last RDB snapshot', 'About 30 seconds of writes'], answer: 0,
      explain: '<p>The default is <code>everysec</code>: the log is fsynced once per second, so the docs say you may lose about a second of data. <code>always</code> fsyncs every write (very slow), and <code>no</code> leaves it to the operating system.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'You run <code>MULTI</code>, <code>SET a 1</code>, <code>LPUSH a x</code>, <code>SET b 2</code>, <code>EXEC</code>. The <code>LPUSH</code> fails with WRONGTYPE. What is stored afterwards?',
      choices: ['a = 1 and b = 2: the other commands still ran', 'Nothing: the whole transaction rolled back', 'Only a = 1: execution stopped at the error', 'The transaction was rejected before running'], answer: 0,
      explain: '<p>Redis does not roll back. A runtime error affects only its own command. In the run, <code>EXEC</code> returned OK, the WRONGTYPE error and OK, and <code>MGET a b</code> returned 1 and 2.</p>' },
    { id: 'q7', type: 'scenario', stem: '<p>Two services coordinate invoice generation with <code>SET lock:inv:9 &lt;token&gt; NX PX 30000</code> and a token-checked release. Once a month an invoice is sent twice. Logs show service A paused for 41 seconds in a full GC while holding the lock.</p>',
      prompt: 'What is the root cause, and what actually prevents it?',
      choices: ['The lock expired during the pause, so B acquired it while A still thought it held it; the invoice store must check a fencing token', 'The release script is wrong; use DEL instead', 'PX should be EX', 'Redis lost the key; enable AOF with appendfsync always'], answer: 0,
      explain: '<p>Any lock with automatic expiry can expire while its holder is paused. The storage that receives the write must reject stale holders, for example with an increasing fencing token. This is the Kleppmann/antirez debate in lesson 19.5.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'In a Redis Cluster, which pair of keys can be used together in one <code>MSET</code>?',
      choices: ['<code>{user:1000}.cart</code> and <code>{user:1000}.orders</code>', '<code>user:1000</code> and <code>user:1001</code>', '<code>cart:user:1000</code> and <code>orders:user:1000</code>', '<code>foo{}{bar}</code> and <code>foo{}{baz}</code>'], answer: 0,
      explain: '<p>Only the text inside the first non-empty <code>{…}</code> is hashed, so both keys land in slot 1649. Without hash tags, <code>user:1000</code> (slot 1649) and <code>user:1001</code> (slot 5712) fail with CROSSSLOT. An empty first tag (<code>{}</code>) means the whole key is hashed.</p>' },
    { id: 'q9', type: 'tf', prompt: 'Redis 7.2 is licensed under BSD-3-Clause, while Redis 7.4 is not.', answer: true,
      explain: '<p>True. Redis\'s licence page lists 7.2.x and earlier as BSD-3-Clause; 7.4 is RSALv2 or SSPLv1, and 8.0+ adds AGPLv3. Valkey continues the BSD line from 7.2.4.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Redis threading model?', back: 'Commands execute on one thread ("mostly single threaded"); optional I/O threads (6.0+) handle networking only.' },
    { id: 'f2', front: 'Type for de-duplication? For a leaderboard? For an acknowledged event feed?', back: 'Set; sorted set; stream with consumer groups (XREADGROUP, XACK).' },
    { id: 'f3', front: 'Cache-aside write path?', back: 'Update the database, then DEL the cache key. Never delete first.' },
    { id: 'f4', front: 'Default maxmemory-policy and its effect?', back: 'noeviction: at the limit, writes fail with an OOM error; reads and deletes still work.' },
    { id: 'f5', front: 'LRU vs LFU in Redis?', back: 'LRU: approximated by sampling (maxmemory-samples 5), evicts the least recently used. LFU: decaying frequency counters, keeps a hot set through scans.' },
    { id: 'f6', front: 'RDB vs AOF?', back: 'RDB: forked point-in-time snapshots, compact, lose data since the last one. AOF: logs every write; appendfsync always / everysec (default, about 1 s loss) / no.' },
    { id: 'f7', front: 'Does WAIT make Redis strongly consistent?', back: 'No. It waits for replica acknowledgements, but the docs say failover can still lose acknowledged writes.' },
    { id: 'f8', front: 'Cluster slot formula and hash tags?', back: 'CRC16(key) mod 16384 (XMODEM). Only the first non-empty {…} part is hashed, so tagged keys share a slot.' },
    { id: 'f9', front: 'Safe single-instance lock?', back: 'SET key &lt;random token&gt; NX PX ttl; release with a Lua compare-and-delete (DELEX IFEQ in 8.4+). Fencing tokens for correctness.' },
    { id: 'f10', front: 'Do MULTI/EXEC transactions roll back?', back: 'No. Commands run in order without interleaving; a failing command does not undo the others. Use WATCH or Lua for check-and-set.' },
    { id: 'f11', front: 'Redis licences by version?', back: '≤ 7.2: BSD-3-Clause. 7.4: RSALv2/SSPLv1. 8.0+: RSALv2/SSPLv1/AGPLv3. Valkey (fork of 7.2.4): BSD-3-Clause.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Safe lock release.</strong> Write the Lua script that releases <code>lock:invoice:9</code> only if it still holds your token, and the <code>EVAL</code> call that runs it. Explain why two separate commands (<code>GET</code>, then <code>DEL</code>) are not enough.</p>',
      hint: '<p>What can happen between your <code>GET</code> and your <code>DEL</code> if the lock expires in that gap?</p>',
      solution: '<pre><code class="language-bash">EVAL "if redis.call(\'get\',KEYS[1]) == ARGV[1] then return redis.call(\'del\',KEYS[1]) else return 0 end" 1 lock:invoice:9 3f1c-client-A</code></pre>'
        + '<p>A script runs atomically, so no other client can acquire the lock between the check and the delete. With two commands, your lock could expire right after <code>GET</code> confirmed it, another client could take it, and your <code>DEL</code> would remove their lock. In the run, the wrong token returned 0 and left the lock; the right token returned 1.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Pick the type.</strong> Choose a Redis data type and key design for: (a) a leaderboard per game season; (b) a login session with user ID, role and CSRF token, expiring after 30 idle minutes; (c) "has this payment webhook ID been processed today?"; (d) a work queue where a crashed worker\'s job must not be lost.</p>',
      solution: '<ol><li>Sorted set <code>lb:season:2026-12</code>: <code>ZINCRBY</code>, <code>ZRANGE … REV WITHSCORES</code>, <code>ZREVRANK</code>.</li>'
        + '<li>Hash <code>session:&lt;id&gt;</code> with <code>HSET</code>, plus <code>EXPIRE … 1800</code> refreshed on each request (<code>HSET</code> keeps the TTL; a full <code>SET</code> would clear it).</li>'
        + '<li>Set <code>webhooks:2026-12-10</code> with <code>SADD</code>: a return of 1 means first time, 0 means duplicate. Give it a TTL of a few days. (Or <code>SET webhook:&lt;id&gt; 1 NX EX 172800</code> per ID.)</li>'
        + '<li>A stream with a consumer group: entries stay pending until <code>XACK</code>, and another worker can claim them after a crash. A plain list with <code>RPOP</code> would lose the job.</li></ol>' }
  ],
  sources: [
    { kind: 'web', title: 'Understand Redis data types', publisher: 'Redis', url: 'https://redis.io/docs/latest/develop/data-types/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Redis strings (512 MB limit)', publisher: 'Redis', url: 'https://redis.io/docs/latest/develop/data-types/strings/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Redis sorted sets', publisher: 'Redis', url: 'https://redis.io/docs/latest/develop/data-types/sorted-sets/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Redis Streams', publisher: 'Redis', url: 'https://redis.io/docs/latest/develop/data-types/streams/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Redis persistence (RDB, AOF, appendfsync)', publisher: 'Redis', url: 'https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'redis.conf for Redis 7.2 (defaults, threading)', publisher: 'Redis, GitHub', url: 'https://raw.githubusercontent.com/redis/redis/7.2/redis.conf', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Redis 6.0 release notes (threaded I/O)', publisher: 'Redis, GitHub', url: 'https://raw.githubusercontent.com/redis/redis/6.0/00-RELEASENOTES', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Redis 8.0 release notes', publisher: 'Redis, GitHub', url: 'https://raw.githubusercontent.com/redis/redis/8.0/00-RELEASENOTES', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Key eviction', publisher: 'Redis', url: 'https://redis.io/docs/latest/develop/reference/eviction/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'OOM error', publisher: 'Redis', url: 'https://redis.io/docs/latest/develop/reference/errors/common/oom/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'EXPIRE command (expiry semantics, NX option)', publisher: 'Redis', url: 'https://redis.io/docs/latest/commands/expire/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'INCR command (rate limiter patterns)', publisher: 'Redis', url: 'https://redis.io/docs/latest/commands/incr/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Transactions', publisher: 'Redis', url: 'https://redis.io/docs/latest/develop/using-commands/transactions/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Scripting with Lua (EVAL)', publisher: 'Redis', url: 'https://redis.io/docs/latest/develop/programmability/eval-intro/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Redis functions', publisher: 'Redis', url: 'https://redis.io/docs/latest/develop/programmability/functions-intro/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Redis Cluster specification', publisher: 'Redis', url: 'https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'CROSSSLOT error', publisher: 'Redis', url: 'https://redis.io/docs/latest/develop/reference/errors/common/crossslot/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Redis replication', publisher: 'Redis', url: 'https://redis.io/docs/latest/operate/oss_and_stack/management/replication/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'WAIT command', publisher: 'Redis', url: 'https://redis.io/docs/latest/commands/wait/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Distributed locks with Redis', publisher: 'Redis', url: 'https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'SET command (NX, PX, release script)', publisher: 'Redis', url: 'https://redis.io/docs/latest/commands/set/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Client-side caching reference', publisher: 'Redis', url: 'https://redis.io/docs/latest/develop/reference/client-side-caching/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Redis licenses', publisher: 'Redis', url: 'https://redis.io/legal/licenses/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Redis adopts dual source-available licensing (2024-03-20)', publisher: 'Redis', url: 'https://redis.io/blog/redis-adopts-dual-source-available-licensing/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'AGPLv3 added as a licence option for Redis 8 (2025-05-01)', publisher: 'Redis', url: 'https://redis.io/blog/agplv3/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Linux Foundation launches open source Valkey community (2024-03-28)', publisher: 'The Linux Foundation', url: 'https://www.linuxfoundation.org/press/linux-foundation-launches-open-source-valkey-community', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Valkey (project site and blog)', publisher: 'Valkey', url: 'https://valkey.io/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Spring Data Redis 4.2: Drivers (Lettuce, Jedis)', publisher: 'Spring', url: 'https://docs.spring.io/spring-data/redis/reference/redis/drivers.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Spring Boot 4.2: Working with NoSQL technologies (Redis, Lettuce default)', publisher: 'Spring', url: 'https://docs.spring.io/spring-boot/reference/data/nosql.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Kleppmann, How to do distributed locking (2016)', publisher: 'martin.kleppmann.com', url: 'https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'antirez, Is Redlock safe? (2016)', publisher: 'antirez.com', url: 'https://antirez.com/news/101', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Cache-Aside pattern', publisher: 'Microsoft Azure Architecture Center', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'All redis-cli commands and outputs (types, TTL, MULTI/EXEC, rate limit, lock, eviction experiments, CONFIG defaults) ran on Redis 7.2.16 in a disposable redis:7.2-alpine container on 2026-12-10; CLUSTER KEYSLOT and CROSSSLOT ran on a second, one-node cluster-mode container. Not executed: anything from Redis 7.4/8.x (LRM eviction, DELEX/IFEQ, built-in JSON and vector types) and the Spring/Lettuce integration.' }
  ]
});
