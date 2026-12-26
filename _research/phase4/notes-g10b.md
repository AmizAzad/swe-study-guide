# Phase 4 notes: group g10b (lessons 10.6, 10.8, 10.10)

Date: 2026-12-10. SCRATCH = `SCRATCH`.

## Environment
- Containers (both started by me, both stopped with `podman stop`, `--rm` removed them):
  - `sg-g10b-pg`: `docker.io/library/postgres:17-alpine`, port 55432 → server reported **PostgreSQL 17.11**.
  - `sg-g10b-mysql`: `docker.io/library/mysql:8.4`, port 33061 → **MySQL 8.4.13**.
- The user's PostgreSQL on 5432 and `iris-redis-local` were not touched.
- JDK: Temurin 25.0.5.1 (`$USERPROFILE/.jdks/jdk-25.0.5.1+2`). Single-file source launch, no Maven.
- Jars in `SCRATCH/verify/g10b/lib/`: pgJDBC 42.7.8 and Connector/J 8.0.33 copied (read-only) from the user's `~/.m2`; Connector/J 9.5.0, HikariCP 7.0.2 and 7.1.0, slf4j 2.0.17 downloaded from Maven Central (repo1). Demos used Connector/J 9.5.0 and HikariCP 7.1.0.
- The PG container's `log_statement` was set to `all` with `ALTER SYSTEM` for one run and reset afterwards; MySQL `general_log` was switched on for one run and off afterwards (my containers only).

## 10.6 Isolation levels & anomalies, MVCC — MUST-RUN demo done
Verification programs (SCRATCH/verify/10.6/):
- `IsoLab.java`: runs 9 scripted two-session interleavings × 4 levels × 2 engines = 72 runs. Each session is a JDBC connection (autocommit off, `setTransactionIsolation`) on its own thread; a statement not finished after 2.5 s is recorded as "blocked", later completion as "resumed". Outputs: `transcript-pg17.txt`, `transcript-mysql84.txt`, `results-pg17.json`, `results-mysql84.json`. Run twice; identical finals both times (first run had one harness race in MySQL SER phantom, fixed by draining pending statements at script end before reading the final table).
- `gen-sim-data.js` → `sim-runs.js` (embedded verbatim in `js/widgets/sim-isolation.js`) and `sim-expected.json` (embedded in `tests/e2e/sim-isolation.test.js`).
- `RetryDemo.java`: SERIALIZABLE retry wrapper on PG 17 → `retry-pg17.txt`.

Key outputs:
- Defaults: PG `default_transaction_isolation` = read committed; MySQL `@@transaction_isolation` = REPEATABLE-READ.
- **InnoDB RR lost update CONFIRMED** (resolves phase-2 ASSUME): MySQL 8.4.13 RR, both read 100, T1 writes 70, T2 writes 50 (waits for lock, then UPDATE 1), final **50**. Same at RC/RU. SER: T1's UPDATE waits on T2's shared lock, T2's UPDATE → `ERROR 40001: Deadlock found when trying to get lock; try restarting transaction`, final 70.
- PG 17 RR and SER lost update: T2's UPDATE waits, then `ERROR 40001: could not serialize access due to concurrent update`, final 70. RC/RU: final 50.
- PG atomic `balance = balance - 50` at RR/SER still fails with 40001 (final 70); RC → 20. MySQL RC/RR → 20, SER → deadlock.
- FOR UPDATE: PG RC and all MySQL levels → T2 waits, reads 70, final 20. PG RR/SER → 40001 on the waiting SELECT … FOR UPDATE.
- **PG write skew**: RR both commit (alice f, bob f). SER: T2's `COMMIT` fails `40001: could not serialize access due to read/write dependencies among transactions` (bob t). MySQL RR both commit; SER deadlock (T2 rolled back).
- Write skew with FOR UPDATE: PG RC and MySQL all levels → T2's query returns only `bob` after waiting; PG RR/SER → 40001.
- Phantom: MySQL RR counts 2 and 2, but `UPDATE … WHERE balance > 50` → UPDATE 3, count afterwards 3; PG RR: 2, UPDATE 2, 2, cy keeps 300. MySQL SER: T1's INSERT waits (next-key locks) until T2 commits.
- Dirty read: only MySQL RU returned 200. PG RU = RC (100). MySQL SER: T2's SELECT waited for T1.
- Read skew: RC/RU T2 sees 50 + 80; RR/SER 50 + 50 (MySQL SER: T1 waits).
- RetryDemo: `alice (attempt 1) … went off call`, bob attempt 1 failed 40001 (read/write dependencies), `bob (attempt 2) saw 1 on call, so stays`, final alice=false, bob=true.

Sources added (new retrievals 2026-12-10): PG error codes appendix https://www.postgresql.org/docs/current/errcodes-appendix.html (40001 serialization_failure, 40P01 deadlock_detected); MySQL 8.4 server error reference https://dev.mysql.com/doc/mysql-errors/8.4/en/server-error-reference.html (ER_LOCK_DEADLOCK 1213 / 40001). Re-fetched https://www.postgresql.org/docs/current/transaction-iso.html for the SERIALIZABLE performance advice (READ ONLY, small transactions, seq scans take relation-level predicate locks) and the RR snapshot timing. Others reused from phase 2 (2026-12-02/03).

## 10.8 Indexes
Verification (SCRATCH/verify/10.8/): `pg-indexes.sql` → `pg-indexes-out.txt`; `pg-insert-cost.sql` → `pg-insert-cost-out.txt`; `pg-vacuum2-out.txt`, `pg-vacuum3-out.txt`, `pg-btree-shape.txt`; `my-indexes.sql` → `my-indexes-out.txt`.
- PG 17, 1,000,000 orders: `orders_pkey` root level 2 (3 levels): root 10 items, 10 inner pages (avg 274), 2,733 leaves (avg 367 items, 8192-byte pages, 16-byte items). Heap 65 MB, pkey 21 MB, composite 30 MB.
- Plans: Q1 Bitmap Heap Scan (100 rows, heap blocks 100, index buffers read=4); Q2 Bitmap Index Scan with both columns in Index Cond (12 rows); Q3 Seq Scan (124,480 kept, 875,520 removed); Q4 Index Only Scan Heap Fetches 0.
- Heap Fetches: 0 → 200 after updating customer 42's 100 rows → 50 after plain VACUUM (VACUUM VERBOSE: "index scan bypassed: 100 pages from table (1.20% of total) have 100 dead item identifiers"; pg_visibility showed 100 pages not all-visible) → 0 after `VACUUM (INDEX_CLEANUP ON)`.
- INCLUDE (total): Bitmap Heap Scan → Index Only Scan, Heap Fetches 0.
- Selectivity: status 'shipped' (950,000) Seq Scan; 'new' (50,000) Index Scan.
- lower(email): Seq Scan → Index Scan after expression index. Hash index: `=` Index Scan, `>` Seq Scan. BRIN 24 kB vs B-tree 21 MB on created_at; one-day query: lossy heap blocks 143, rows removed by recheck 14,178, 2,880 rows. GIN on text[]: Bitmap Index Scan, 200 matches.
- Insert cost (200,000 rows, 0–5 indexes, 3 runs, ms): 0: 624/572/625; 1: 1025/1074/1094; 2: 1805/1842/1769; 3: 2198/2470/2063; 4: 3388/3406/3499; 5: 4292/4216/3792. One laptop.
- MySQL 8.4.13 (200,000 rows): `Index lookup … (customer_id=42)`; `Index range scan … over (customer_id = 42 AND '2026-11-01 00:00:00' < created_at)`; `Table scan` for created_at only; `Covering index lookup` for `SELECT id, created_at` (PK in secondary index); `Covering index skip scan … Using index for skip scan` on (status, created_at); `YEAR(created_at)` → filter after index lookup vs range rewrite → covering range scan. `innodb_adaptive_hash_index` = OFF on 8.4.13.
- Sources added: MySQL 8.4 Adaptive Hash Index https://dev.mysql.com/doc/refman/8.4/en/innodb-adaptive-hash.html (2026-12-10); re-fetched MySQL 8.4 Clustered and Secondary Indexes (no-PK fallback: first UNIQUE NOT NULL index, else GEN_CLUST_INDEX; secondary records hold PK columns). Others from phase 2.

## 10.10 JDBC, pooling, injection (NEW research)
Verification (SCRATCH/verify/10.10/): `JdbcDemo.java` → `out-pg17.txt`, `out-mysql84.txt`, `pg-statement-log.txt`, `mysql-general-log.txt`; `ConnCost.java` → `conncost-pg17.txt`.
- New Connection autoCommit = true (both drivers).
- `name = 'x' OR '1'='1'` via Statement → all 3 rows (both); PreparedStatement → 0 rows (both).
- PG log: `execute <unnamed>: SELECT … WHERE name = $1` + `Parameters: $1 = 'x'' OR ''1''=''1'`. MySQL general log: `… WHERE name = 'x'' OR ''1''=''1'` (client-side emulation, useServerPrepStmts=false).
- `id = 101 OR 1=1` via Statement → 3 rows (both). `setString("101 OR 1=1")` on int column: PG `42883 operator does not exist: integer = character varying`; MySQL returned row 101 (implicit conversion; server received `id = '101 OR 1=1'`).
- Notes p11 bug: pgJDBC `PSQLException SQLState 22023: The column index is out of range: 1, number of columns: 0.`; Connector/J `SQLException SQLState S1009: Parameter index out of range (1 > number of parameters, which is 0).`
- `ORDER BY ?` = 'id' DESC → rows 101,102,103 (unsorted; both). Allow-listed `ORDER BY id DESC` → 103,102,101.
- HikariCP 7.1.0 defaults read from the pool: maximumPoolSize 10 (set to 2 in demo), minimumIdle = max, connectionTimeout 30000 (set 1000), idleTimeout 600000, maxLifetime 1800000, keepaliveTime 120000, leakDetectionThreshold 0, autoCommit true. Third borrower: `SQLTransientConnectionException: demo - Connection is not available, request timed out after 1005ms (total=2, active=2, idle=0, waiting=0)`. Pool-locking: 2 threads × 2 connections with pool 2 → both second borrows failed after ~1006 ms.
- Connection cost (50 samples after warm-up): new connection median 18.26 ms (min 11.97, max 58.30); pooled borrow median 0.005 ms.
- First Hikari run failed because the pool had only 1 connection when borrowed (async fill); fixed by waiting for total=2.

New sources (all retrieved 2026-12-10):
- HikariCP wiki "About Pool Sizing" https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing (cores×2+spindles; 2048→96 connections, ~100 ms→~2 ms; Tn × (Cm − 1) + 1; "small pool, saturated with threads waiting").
- HikariCP README https://github.com/brettwooldridge/HikariCP (defaults; minimumIdle advice; maxLifetime several seconds shorter than DB limits; latest 7.1.0, Java 11+).
- OWASP SQL Injection Prevention Cheat Sheet https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html (primary defences: parameterized queries, allow-list validation, manual escaping strongly discouraged; least privilege; stored-procedure dynamic SQL caveat; map sort direction to ASC/DESC).
- PreparedStatement javadoc (Java SE 25) https://docs.oracle.com/en/java/javase/25/docs/api/java.sql/java/sql/PreparedStatement.html (setXxx throws when parameterIndex has no marker).
- DriverManager javadoc (Java SE 25) https://docs.oracle.com/en/java/javase/25/docs/api/java.sql/java/sql/DriverManager.html (service-provider driver loading; DataSource preferred).
- pgJDBC server-side prepare https://jdbc.postgresql.org/documentation/server-prepare/ (prepareThreshold default 5).
- Connector/J prepared-statement properties https://dev.mysql.com/doc/connector-j/en/connector-j-connp-props-prepared-statements.html (useServerPrepStmts default false).
- PostgreSQL "How Connections Are Established" https://www.postgresql.org/docs/current/connect-estab.html (process per user; postmaster spawns a backend per connection).

## New sources count
11 new sources retrieved 2026-12-10 and cited in lessons (10.6: 2; 10.8: 1; 10.10: 8), plus 2 re-fetches to confirm phase-2 sources (PG transaction-iso, MySQL clustered and secondary indexes). All other citations reuse phase-2 sources (2026-12-02/03).

## Fetch failures
- None of the WebFetch calls failed. Partial reads: the Connector/J properties page answer did not cover `cachePrepStmts` / `rewriteBatchedStatements` (the tool offered values "from general knowledge", which I did not use); `rewriteBatchedStatements` is marked uncertain in 10.10. The MySQL server-error reference was read only to offset 100000 (ER_LOCK_DEADLOCK found there). The adaptive-hash page did not state the default, so I read it from the server (OFF on 8.4.13).
- Tooling: Windows `psql` hung after printing output when run directly from the Bash tool; switched to `podman exec -i sg-g10b-pg psql` for all SQL scripts.

## Uncertain items / open questions
- 10.8 Go deeper: InnoDB change buffer not researched; wrapped in `<span class="uncertain">`.
- 10.10 Go deeper: Connector/J `rewriteBatchedStatements` default not re-checked for 9.5; marked uncertain.
- PG 18 skip scan, PG 19 and MySQL 9.7 behaviour: from docs only, labelled not executed.
- Timings (insert cost, connection cost) are single-machine numbers and labelled as such.
- The sim records a statement as "waiting" if it has not returned within 2.5 s; no run had a statement finish between 2.5 s and the next step for any reason other than a lock (all waits resolved exactly at a COMMIT/ROLLBACK or deadlock).
- Glossary: `littles-law` and `deadlock` reused from content/glossary.js. My keys may overlap with g10a (10.5/10.7) if they define e.g. MVCC or next-key lock; merge-glossary should be checked for duplicates (`mvcc`, `next-key-lock`, `snapshot-isolation`, `connection-pool`).
- Open question for the coordinator: the 10.7 spec plans a "lock timeline" view in the same engine as the 10.6 lab. `sim-isolation.js` replays recorded runs; extending it for 10.7 would need new recorded scenarios (SKIP LOCKED, NOWAIT, deadlock ordering) from the same harness.

## Files
- Lessons: `content/lessons/m10/10.6.js`, `10.8.js`, `10.10.js`
- Simulator: `js/widgets/sim-isolation.js`; test `tests/e2e/sim-isolation.test.js`
- Glossary: `_research/phase4/glossary-g10b.json` (30 terms)

## Results
- `node tests/validate-lessons.js --glossary _research/phase4/glossary-g10b.json 10.6 10.8 10.10` → 3/3 valid.
- `tests/e2e/lessons.test.js 10.6 10.8 10.10` → 27/27 passed.
- `tests/e2e/sim-isolation.test.js` → 94/94 passed (all 72 recorded runs + verdicts, stepping, matrix, keyboard, 360 px).
