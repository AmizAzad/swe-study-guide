# Phase 4 notes: group g11 (lessons 11.2, 11.3, 11.5, 11.6; module M11)

Date: 2026-12-10. This is the retrieval date for every source fetched in this group. Sources reused from phase 2 keep their 2026-12-02 date.

Tools:
- Temurin 25.0.5.1 (`$USERPROFILE/.jdks/jdk-25.0.5.1+2`)
- pgJDBC 42.7.8 and Guava 33.3.0-jre, read-only from the user's `~/.m2` (nothing modified)
- Podman (shared WSL machine, 2 GiB)
- psql 17
- node + playwright-core from `SCRATCH/e2e/node_modules`

Programs and outputs are in `SCRATCH/verify/g11/<lesson or hashring>/`. The PDF text for Database pp. 5–18 was extracted read-only with pdftotext into `SCRATCH/g11/text/db.txt`, because `SCRATCH/text/` no longer existed.

## Containers (all created by g11; all stopped, `--rm` removed them)
| name | image | port | used for |
|---|---|---|---|
| `sg-g11-pg` | postgres:17-alpine (PostgreSQL 17.11), `-c shared_buffers=32MB` | 55433 | 11.2 partitioning/pruning; 11.5 relational model. Started twice, stopped after each use |
| `sg-g11-redis` | redis:7.2-alpine (Redis 7.2.16) | 63791 | 11.6 commands, defaults, eviction experiments |
| `sg-g11-redis-cluster` | redis:7.2-alpine, `--cluster-enabled yes` | none published | 11.6 CLUSTER KEYSLOT / CROSSSLOT |

The user's `iris-redis-local`, the PostgreSQL server on localhost:5432 and the other groups' `sg-*` containers were not touched. A final `podman ps` showed no `sg-g11-*` containers running.

## Files written
- `content/lessons/m11/11.2.js`, `11.3.js`, `11.5.js`, `11.6.js`
- `js/widgets/sim-hashring.js`: the assigned bespoke simulator, generic and reusable
- `tests/e2e/sim-hashring.test.js`
- `_research/phase4/glossary-g11.json`: 15 new terms
- This file

## Bespoke simulator: sim-hashring.js
Hash function: MurmurHash3_x86_32, seed 0, over UTF-8 bytes. The spec is Appleby's reference `MurmurHash3.cpp` in SMHasher (fetched 2026-12-10, public domain), and the function is identical to Guava `Hashing.murmur3_32_fixed()`.

Ring model:
- Tokens are `node-X#i`, sorted by position, with ties broken by token name.
- A key's owner is the first token whose position is ≥ the key's hash, wrapping around.
- The mod-N baseline is `nodes[hash % N]`.
- The preference list is the first R distinct physical nodes clockwise.
- A hot key (`key-0`) takes a configurable share of requests.

Spec options: `nodes` (count or names), `vnodes`, `keys`, `replicas`, `scenarios` (subset of presets), `title`. `LP.widgets['sim-hashring'].model` exports the pure functions for reuse, and the test hook is `slot.hrState()`.

Independent check: `RingRef.java` and `RingRef2.java` use Guava's murmur3_32_fixed, not the JS. Output (Temurin 25.0.5.1):
- Hash test vectors: "" = 0, "hello" = 613153351 (0x248bfa47), "key-0" = 3812096191, "node-A#0" = 1648255179, "user:42" = 3349586805, and "The quick brown fox jumps over the lazy dog" = 776992547 (0x2e4ff723). The hello and fox values equal the widely published murmur3_32 vectors.
- 10,000 keys, nodes A–D, node-E joins:
  - v=1: ring moved 1539 (all of them from node-B, 1933 → 394). Counts on 5 nodes: A 1639, B 394, C 3358, D 3070, E 1539.
  - v=10: 1603 moved.
  - v=100: 1933 moved. Counts: A 2423, B 1772, C 1938, D 1934, E 1933.
  - mod-N, 4 → 5 nodes: 7935 moved. mod-N counts on 5 nodes: 1986 / 1981 / 2048 / 2024 / 1961.
- node-B leaves 5 nodes:
  - v=1: 394 moved. v=10: 1852. v=100: 1772.
  - mod-N: 7988 moved.
- Sweep on 5 nodes, spread = busiest ÷ average:
  - v=1: 1.68
  - v=10: 1.23 (7501 moved)
  - v=100: 1.21 (6666 moved)
  - v=500: 1.09 (6676 moved)
- 2 → 3 nodes: mod-N 6657 moved; ring at v=100, 3150 moved.
- Hot key `key-0` (30% of requests), 5 nodes, v=100:
  - Owner is node-E, which serves 43.5% of requests. The other nodes serve 17.0 / 12.4 / 13.6 / 13.5%.
  - Adding node-F: ring moved 1629, mod-N 8352, and key-0 stays on node-E.
- Preference list for user:42 on 5 nodes: v=100 gives [D, B, C]; v=1 gives [D, C, A].
- Integer arithmetic:
  - k%4 == k%5 for k < 10^6: 200,000 stay (20.00%).
  - IDs 1..1000 with k%2 == k%3: 333 stay.

The JS model was first compared with these numbers in plain Node (all equal). The sim test then asserts them in the browser.

## 11.2 Partitioning & sharding
Sources added (2026-12-10):
- https://github.com/aappleby/smhasher/blob/master/src/MurmurHash3.cpp (fetched as raw)
- Redis cluster spec
- Dynamo PDF, refetched by the 11.5 research agent

Reused from phase 2 (2026-12-02):
- PostgreSQL ddl-partitioning
- MySQL 8.4 partitioning types, list, hash, unique keys and limitations
- Oracle VLDB partition concepts
- Karger 1997 (Brown mirror)
- Cassandra dynamo page
- nginx upstream
- Discord 2023

Verification:
- `partition.sql` on PostgreSQL 17.11:
  - PK without the partition key: `ERROR: unique constraint on partitioned table must include all partitioning columns`.
  - Row counts per month: 31000 / 30000 / 31000. 2026-12-01 went to orders_2026_12. A 2027-02-01 row failed with `no partition of relation "orders" found for row`.
  - Plan-time pruning: a single Seq Scan on orders_2026_11.
  - Generic prepared plan: `Subplans Removed: 2`.
  - `enable_partition_pruning=off`, `date_trunc(...)` and `customer_id = 42` all gave an Append over every partition.
  - LIST: BRAZIL went to the DEFAULT partition. HASH, modulus 4: 2489 / 2527 / 2530 / 2454 rows. user 101 → users_p0, and its index scan touched only p0. A BETWEEN query touched all 4 partitions.
  - DETACH removed 31000 rows.
- `NotesJdbc.java` (Temurin 25 + pgJDBC 42.7.8): the notes' `setInt(1,101)` with no `?` threw `PSQLException: The column index is out of range: 1, number of columns: 0. SQLState=22023`. The fixed version returned `u101 in users_p0`. The router printed 101 → shardId 1 → shard2DataSource, 102 → shard1, 103 → shard2.
- `SlotRouter.java`: 1..1e6 spread over 1024 slots with 976–977 per slot. Negative IDs and Long.MIN_VALUE give valid slots. Re-splitting 1024 slots into 3 contiguous ranges moves 511 slots.

Notes errors corrected:
- D-S1 (table vs code)
- D-P3 (setInt)
- D-P1/P2/P5 (Oracle syntax)
- D-S2 (cross-shard joins)
- D-S3 (availability)
- D-S4 (mod-N)
- D-P6 (index "logical")
- D-P7 (pruning needs proof)

Uncertain / not taught as fact:
- Rendezvous and jump hashing are named as further reading only.
- Vitess and Citus are not mentioned.
- The DynamoDB GSI is not mentioned.

## 11.3 CAP, PACELC & consistency models
Sources:
- Phase 2: G&L 2002, Brewer 2000 and 2012, Abadi 2012, Kleppmann 2015, Kleppmann Cambridge notes, Jepsen models / linearizable / causal, Spanner TrueTime (2026-12-02).
- New (2026-12-10): Cassandra 5.0 dynamo page (consistency levels), MongoDB 9.0 write concern and read concern "majority".

Verification: no program output is taught. Stepper frames are illustrative. The 80 ms RTT is labelled illustrative. Classifications in exercise 1 are labelled as reasoning from documented settings.

Notes errors corrected: D-C1 (pick 2, as a legacy callout), D-C2 (the Q2 "limitation" answer), D-C3, D-C4, D-C5, D-C6, D-T5 ("ACID theorem", implicit).

Uncertain: none stated as fact beyond the sources. Abadi's 2012 classification is presented explicitly as a 2012 snapshot.

## 11.5 NoSQL families (NEW)
Research was done by a delegated agent with a separate fetch per subtopic, and its report was checked against the lesson text. Two extra facts I fetched myself:
- MongoDB 9.0 multikey indexes: https://www.mongodb.com/docs/manual/core/indexes/index-types/index-multikey/. An index on an array field is automatically multikey.
- Cassandra 5.0 DML: https://cassandra.apache.org/doc/5.0/cassandra/developing/cql/dml.html. "ALLOW FILTERING … explicitly executes a full scan".

Sources (all 2026-12-10):
- redis.io data-types
- Dynamo PDF (via pdftotext)
- AWS DynamoDB: HowItWorks.CoreComponents, bp-partition-key-design (3,000 RCU / 1,000 WCU per partition), data-modeling-foundations (single-table pros and cons)
- MongoDB 9.0: data-modeling, embedding, transactions, limits (16 MiB)
- Cassandra 5.0: data-modeling intro (< 100,000 values, < 100 MB), refining (2 billion cells), CQL ddl
- Bigtable OSDI 2006 PDF (via pdftotext)
- Elastic: how-full-text-works, text-analysis, near-real-time-search (1 s, only if searched in the last 30 s)
- OpenSearch: refresh API, intro
- lucene.apache.org/core (10.6.1)
- Neo4j: getting-started graph-database, Cypher MATCH
- IEC webstore listing for ISO/IEC 39075:2024 (2024-04-12)
- Tiger Data (TimescaleDB): hypertables, data-lifecycle, continuous-aggregates
- CockroachDB: architecture overview, transactions (SERIALIZABLE default)
- Discord 2017

Verification: `model.sql` on PostgreSQL 17.11 (200,000 orders, 600,000 lines). `EXPLAIN` of "customer 7, newest 20" gave Limit → Index Scan using orders_by_customer, with no sort. The revenue-by-category query ran. MongoDB, CQL, Cypher and TimescaleDB snippets were not executed (labelled in the lesson).

Uncertain / left out:
- "Search engine should not be the primary store" is not stated by Elastic or OpenSearch docs, so the lesson labels it a design recommendation.
- Neo4j "index-free adjacency" appears only in a vendor blog, so it is not taught.
- Not taught: CockroachDB range size, the Timescale default chunk interval, the MongoDB 60 s transaction lifetime.
- InfluxDB was not researched.

## 11.6 Redis in depth (NEW)
Research was done by a delegated agent. No fetch failures; some pages were read only partly. All sources are dated 2026-12-10:
- redis.io data types: overview, strings, sorted sets, streams
- redis.io operations and commands: persistence, eviction, OOM error, EXPIRE, INCR, transactions, eval-intro, functions-intro, cluster-spec, CROSSSLOT error, replication, WAIT, distributed-locks, SET, client-side caching
- GitHub: 7.2 redis.conf, 6.0 and 8.0 release notes
- Licences: redis.io/legal/licenses, the 2024-03-20 dual-licence blog post, the 2025-05-01 AGPLv3 blog post, the Linux Foundation Valkey press release (2024-03-28), valkey.io
- Spring: Spring Data Redis drivers (4.2), Spring Boot 4.2 NoSQL page (Lettuce default)
- Kleppmann 2016; antirez news/101 (works over https)
- Azure cache-aside (phase 2)

Version facts:
- Redis ≤ 7.2 is BSD-3; 7.4 is RSALv2/SSPLv1; 8.0+ adds AGPLv3.
- Valkey forked from 7.2.4. Its first GA was 7.2.5 (2024-04-16); the latest is 9.2.2 (2026-12-09).
- The latest Redis is 8.12.2 (2026-12-08).
- Post-7.2 features, taught as "not executed": LRM eviction (8.6), DELEX/IFEQ (8.4), built-in JSON / vector / probabilistic types (8.0), HEXPIRE (7.4).

Verification on Redis 7.2.16:
- `CONFIG GET`: save `3600 1 300 100 60 10000`, appendonly no, appendfsync everysec, maxmemory 0, maxmemory-policy noeviction, maxmemory-samples 5, lfu-log-factor 10, lfu-decay-time 1, io-threads 1.
- `types.txt`:
  - `SET … EX 300` → TTL 300.
  - HINCRBY → 4. SADD with a duplicate → 2.
  - ZINCRBY bob → 1250. ZRANGE REV gives carol 1430, bob 1250, alice 1200.
  - PFCOUNT → 3.
  - Stream: XPENDING shows 1 entry owned by worker-1, XACK → 1, then 0 pending.
  - OBJECT ENCODING leaderboard → listpack.
  - `MULTI; SET a 1; LPUSH a x; SET b 2; EXEC` → OK, WRONGTYPE, OK, and MGET returns 1, 2 (no rollback).
  - EXPIRE, then SET → TTL -1.
- Rate limit: `INCR` + `EXPIRE … 60 NX` repeated 101 times. The 101st INCR returned 101; EXPIRE NX returned 1 only the first time; TTL 60.
- Lock:
  - SET NX PX → OK, and a second client gets nil. PTTL 29999.
  - Release with the wrong token → 0 and the lock stays. Right token → 1.
  - CLUSTER KEYSLOT on a non-cluster instance → `ERR This instance has cluster support disabled`.
- One-node cluster container:
  - KEYSLOT: user:1000 → 1649, user:1001 → 5712, {user:1000}.cart → 1649, {user:1000}.orders → 1649, foo{}{bar} → 8363, 123456789 → 12739 (= 0x31C3, the CRC16/XMODEM check value).
  - MSET across slots → CROSSSLOT.
  - Same-slot MSET returned CLUSTERDOWN, because the cluster state was still "fail" right after ADDSLOTSRANGE. Not taught.
- Eviction (maxmemory 3mb, 1 KB values):
  - noeviction: 1205 SETs succeeded, then `OOM command not allowed when used memory > 'maxmemory'.`; GET and DEL still worked.
  - 300 hot keys read 20× each, then 5000 one-off keys written: allkeys-lru kept 2/300 hot keys, allkeys-lfu kept 300/300; both evicted 3355 keys.
  - The exact counts depend on memory overhead in this container, and the lesson presents them as this run's numbers.

Uncertain / not taught as fact:
- Lettuce client-side-caching support (the lesson says it was not checked).
- The antirez post date (the lesson says only "2016").
- WAITAOF.
- The highest 7.2.x patch release.

## Validation
- `node tests/validate-lessons.js --glossary _research/phase4/glossary-g11.json 11.2 11.3 11.5 11.6` → 4/4 valid.
- `NODE_PATH=SCRATCH/e2e/node_modules node tests/e2e/lessons.test.js 11.2 11.3 11.5 11.6` → 36/36 passed (360 px and 1280 px, quizzes 100%).
- `node tests/e2e/sim-hashring.test.js` → 35/35 passed (hash vectors, every scenario number vs Java, controls, keyboard focus, 360 px fit, no console errors).

## Fetch failures
- The delegated 11.5 agent reported these:
  - Dynamo and Bigtable PDFs could not be parsed by WebFetch; it used local pdftotext instead.
  - https://www.iso.org/standard/76120.html returned HTTP 403; it used the IEC webstore.
  - docs.timescale.com and cockroachlabs.com/docs returned 301 redirects, which it followed.
  - The OpenSearch analyzers page returned navigation only; analyzer facts came from the Elastic docs instead.
  - The research.google landing page lacked the Bigtable quote; the PDF was used.
- The 11.6 agent reported no failures; some long pages were read only partly.
- My own fetches (SMHasher raw file, MongoDB multikey page, Cassandra DML page) all succeeded.
- `SCRATCH/text/*.txt` named in AUTHORING.md was missing. I re-extracted Database pp. 5–18 read-only with pdftotext. Not a web fetch.

## Open questions
- sim-hashring has no R/W quorum panel. The preference list shows replica placement only. A future system-design lesson may want quorum overlap, and it could be added behind a spec flag.
- Spec item "eviction lab" (11.6) and "partition lab" (11.3) simulators were not assigned. They are covered with a decision widget plus real eviction runs (11.6) and a stepper (11.3).
