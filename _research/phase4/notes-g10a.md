# Phase 4 notes — group g10a (lessons 10.1, 10.2, 10.4, 10.5, module M10)

Date: 2026-12-10 (retrieval date for every source fetched in this group).
Tools: PostgreSQL 17.11 (`docker.io/library/postgres:17-alpine`), MySQL 8.4.13 (`docker.io/library/mysql:8.4`), Podman, psql 17.7 (host),
Temurin 25.0.5.1 + PostgreSQL JDBC 42.7.8 (read from the user's `~/.m2` cache as a classpath jar; nothing modified), Node.js for an FD-closure script.
SCRATCH = the session scratchpad named in AUTHORING.md. Programs and outputs: `SCRATCH/verify/g10a/` (`run.sh` = psql runner; `*.sql` with `*.out` beside them).

## Containers (all started and stopped by this group)
| name | image | port | lifecycle |
|---|---|---|---|
| `sg-g10a-pg` | postgres:17-alpine | 55431 | `--rm`; started twice, stopped (removed) both times |
| `sg-g10a-crash` | postgres:17-alpine | 55431 | no `--rm` (needed for kill + restart); killed twice for the crash test, then stopped and `podman rm`-ed |
| `sg-g10a-mysql` | mysql:8.4 | 33062 | `--rm`; stopped (removed) |
No other container, and not the user's localhost:5432 server or `iris-redis-local`, was touched. `podman ps -a | grep g10a` was empty at the end.

## PDF text
`SCRATCH/text/` (named in AUTHORING.md) no longer existed. I extracted Code_29Dec25.pdf p33 and Database_29Dec25.pdf read-only with `pdftotext` into `SCRATCH/text/` (the PDFs themselves were not modified). The Code p33 Student rows (Rama/Hari/Gita × Math/Physics/English) come from there.

## Files written
- `content/lessons/m10/10.1.js`, `10.2.js`, `10.4.js`, `10.5.js`
- `_research/phase4/glossary-g10a.json` (36 terms; new keys only, no overlap with glossary.js or other groups' JSON at the time of writing)
- No bespoke simulator. Widgets: tableviz (10.1 key explorer, 10.1 referential actions, 10.2 join visualiser, 10.2 GROUP BY steps, 10.4 normalization stepper, 10.4 BCNF, 10.4 4NF, 10.5 DELETE/TRUNCATE/DROP comparator), codecompare (10.2 Code p33 query), stepper (10.5 bank transfer), decision (10.4 denormalize?).

## 10.1 Relational model & keys
Sources: all from phase 2 (retrieved 2026-12-02): PG ddl-constraints, PG identity columns, PG 18 release notes, MySQL 8.4 FK constraints / CREATE INDEX / clustered indexes, MS Learn unique constraints and NEWSEQUENTIALID, RFC 9562, Silberschatz ch. 7 slides.
Runs (`verify/g10a/10.1/keys.sql`, `actions.sql`, `subsets*.sql`, `exercise.sql`; `mysql.sql`):
- 63 column subsets of the 5-row employee table: 58 unique; non-unique = {city}, {gender}, {dep_id}, {city,dep_id}, {gender,dep_id}. Minimal unique-in-data sets: {id}, {name}, {email}, {gender,city}.
- PG: two NULL e-mails accepted; `NULLS NOT DISTINCT` rejects the second (`Key (email)=(null) already exists`); PK NULL/dup errors; FK to UNIQUE `department(code)` works; FK to non-unique `employee(city)` → "there is no unique constraint matching given keys"; `pg_indexes` shows no index on `dep_id`.
- MySQL 8.4.13: two NULL e-mails accepted; FK index `dep_id` auto-created; FK to non-unique → ERROR 6125; `restrict_fk_on_non_standard_key` = 1.
- Referential actions: NO ACTION error; CASCADE leaves only Vijay; SET NULL nulls Ajay/Radhika; deferred NO ACTION delete+reinsert commits; RESTRICT fails immediately.
- Identity GENERATED ALWAYS rejects explicit id (HINT OVERRIDING SYSTEM VALUE); `gen_random_uuid()` version digit 4; PG 17 has no `uuidv7()` (`has_uuidv7 = f`) → PG 18 `uuidv7()` taught as "not executed here".
- Exercise e2: (a) ok, (b) fails on `assignment_project_id_fkey`, (c) ok; final state as in the lesson. Exercise e1 keys checked with `verify/g10a/fd.js`.
Uncertain/not executed: SQL Server one-NULL rule (docs only); MATCH SIMPLE/FULL (docs only).

## 10.2 SQL essentials
New sources (2026-12-10): PG "WITH Queries" (https://www.postgresql.org/docs/current/queries-with.html), PG 12 release notes (https://www.postgresql.org/docs/release/12.0/, CTE inlining + [NOT] MATERIALIZED), MySQL 8.4 keywords (https://dev.mysql.com/doc/refman/8.4/en/keywords.html, FULL non-reserved, OUTER reserved). Reused phase 2: PG SELECT, subquery expressions, comparison functions; MySQL JOIN, GROUP BY handling, 5.7.5 notes.
Runs (`verify/g10a/10.2/joins.sql`, `groupby.sql`; `mysql.sql`, `mysql-fullalias.out`):
- Inner 2×5; left 5 (3 NULL-filled); right 8; full 11; USING merges id; duplicate key → 3 rows; NULL keys: inner 2, IS NOT DISTINCT FROM 3; `NULL = NULL` → NULL; WHERE m.gender='F' → 0 rows, in ON → 5 rows.
- MySQL: `FULL OUTER JOIN` → ERROR 1064; `FULL JOIN … ON boys.id` → ERROR 1054 Unknown column (FULL parsed as alias); `ON FULL.id = messi.id` → 2 inner rows + warning 4119 "Using FULL as unquoted identifier is deprecated"; UNION ALL emulation → 11 rows.
- Code p33: PG error "column student.marks must appear in the GROUP BY clause…"; MySQL ERROR 1055 (ONLY_FULL_GROUP_BY in sql_mode); fixed → Gita 225, Hari 220, Rama 155. PG rejects alias in `ORDER BY total + 0` and `HAVING total`; MySQL accepts `HAVING total > 200`. WHERE subject<>'English' → 145/135/110.
- NOT IN: Gita → 0 rows after NULL added; NOT EXISTS → Gita. Recursive chain Eli→Chen→Ben→Asha. EXPLAIN: inlined Seq Scan vs MATERIALIZED CTE Scan.
Note: on MySQL (Linux) the notes' `from Student` fails with ERROR 1146 because the table was created as `student` (case-sensitive names); not mentioned in the lesson.
Not executed: MySQL rejection of ungrouped column in SELECT list (manual only).

## 10.4 Normalization
New sources (2026-12-10): Kent "Simple Guide to Five Normal Forms" re-read (https://www.bkent.net/Doc/simple5.htm: 5NF agent/company/product, "penalize retrieval", "no obligation to fully normalize", x+y vs xy records); PG Materialized Views (https://www.postgresql.org/docs/current/rules-materializedviews.html). Reused: Silberschatz slides, Fagin 1977 (bibliographic only).
Runs (`verify/g10a/10.4/normal.sql`, `verify/g10a/fd.js` → `fd.out`):
- 1NF phone split; update anomaly names_for_user=2; delete anomaly ravi_rows=0; 2NF split lossless (diff_rows 0); 3NF zip 90210 → 2 cities.
- BCNF: Dr. Smith gets 2 subjects in 3NF table; decomposition; Dr. Gray second Java professor for 101 accepted in BCNF tables, rejected by `enrolment_pkey`.
- 4NF: 6 rows → 2+3, rejoin 6; adding Cycling 6 → 8 combined. 5NF: two-way join 5 rows (spurious Jones/Ford/truck), three-way 4.
- Materialized view: total 500 stale until REFRESH → 1700.
- fd.js: flight keys (10.1 e1); enrolment 3NF not BCNF; e1 R(A,B,C,D) keys AB, BC, BD, 3NF not BCNF; e2 decomposition (A,D),(C,D),(B,C) all BCNF, AB→C not preserved.
- Notes' user name replaced with "Asha" (privacy note in phase 1).
Uncertain: "testing 3NF is NP-hard" rests on the Silberschatz slides (phase 2).

## 10.5 Transactions & ACID; DELETE vs TRUNCATE vs DROP
New sources (2026-12-10): PG WAL intro (https://www.postgresql.org/docs/current/wal-intro.html), PG Asynchronous Commit (https://www.postgresql.org/docs/current/wal-async-commit.html). Reused phase 2: PG transaction-iso, TRUNCATE; MySQL autocommit, implicit commit, atomic DDL, TRUNCATE, isolation levels; JDBC Connection; MS Learn TRUNCATE; Oracle TRUNCATE / DROP; PG wiki transactional DDL (dated).
Runs (`verify/g10a/10.5/`):
- `Transfer.java` (JDK 25, JDBC 42.7.8): autoCommit default true; auto-crash → A=70 B=50; tx-crash → A=100 B=50; tx-fail → "rolled back: no account Z", A=100 B=50; overdraw → SQLState 23514 (CHECK). Output `transfer.out`.
- `ddl.sql`: DELETE/TRUNCATE/DROP rolled back (3 rows each); trigger fired by DELETE not TRUNCATE; identity 4 vs RESTART IDENTITY 1; TRUNCATE referenced table error + CASCADE notice; aborted transaction → COMMIT answered ROLLBACK; savepoint keeps Chen+Dev; CREATE INDEX CONCURRENTLY refuses txn block; default isolation read committed; synchronous_commit on.
- Crash test (`crash.out`, `crash2.out`): committed transfer A=70 B=80; second session open with debit (has_xid t, RowExclusiveLock; other session sees A=70); `podman kill` → restart logs "not properly shut down; automatic recovery in progress", "redo starts/done", "ready to accept connections"; balances A=70 B=80.
- MySQL 8.4.13 (`mysql.out`): autocommit 1, REPEATABLE-READ; TRUNCATE then ROLLBACK → 0 rows; AUTO_INCREMENT restarted (max id 3); INSERT 999 + DROP TABLE + ROLLBACK → 999 row committed, table gone; DELETE rolled back; TRUNCATE referenced parent → ERROR 1701.
Uncertain / not executed: SQL Server transactional DROP (dated wiki only, labelled); Oracle rows (docs only); InnoDB `innodb_flush_log_at_trx_commit` named but not researched (marked uncertain); transaction-state diagram is a textbook model with no primary source (marked uncertain); DROP of an FK-referenced table not tested on either engine (cells say "not tested").

## Fetch failures
None this session (5 WebFetch calls on 2026-12-10, all succeeded). Phase-2 failures are listed in `_research/phase2/databases-sql.md` §G.

## Open questions
- Glossary keys `transaction`, `isolation`, `atomicity`, `durability`, `wal`, `savepoint` may also be defined by g10b (10.6+) or g12a; `tests/merge-glossary.js` keeps the first definition and unions lesson lists, so any duplicate is harmless but the wording that wins depends on file order.
- 10.2 cross-references 10.3, 10.8, 10.9; 10.4 references 16.3 and 12.5; 10.5 references 10.3, 10.6, 10.7, 11.1, 12.10 — all exist in the catalog but are not built yet.
