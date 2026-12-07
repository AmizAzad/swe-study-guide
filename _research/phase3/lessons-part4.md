# Lesson details — M10–M14

Scope: M10 Relational databases & SQL (10.1–10.11), M11 Distributed data & NoSQL (11.1–11.6), M12 JPA/Hibernate/Spring Data/transactions (12.1–12.11), M13 Spring core (13.1–13.5), M14 Spring Boot & web APIs (14.1–14.7). 40 lessons.

Status: Phase 3 design only. Nothing here was executed against a database or a Spring app. Facts come from the Phase 2 files. Items marked **(to research)** come from NEW-tagged lessons and must be checked against primary sources (Phase 2 rules) before Phase 4 writes them.

**Citation keys**
- `R:db` = phase2/databases-sql.md · `R:jpa` = phase2/jpa-hibernate-transactions.md · `R:spring` = phase2/spring-core-boot-testing.md · `R:sd` = phase2/system-design-networking.md · `R:cloud` = phase2/spring-security-cloud-observability.md · `R:patterns` = phase2/patterns-microservices.md · `R:conc` = phase2/java-concurrency.md
- `§X` = section of that file (e.g. `R:db §C3`, `R:jpa A13` = row A13 of the time-sensitive table, `R:spring B1` = PDF-verification table B1).
- `PDF DB` = Database_29Dec25.pdf · `PDF Hib` = Hibernate_29Dec25.pdf · `PDF Spring` = Spring_29Dec25.pdf · `PDF Code` = Code PDF · `PDF Java` = Java PDF. Error IDs (D-K1, H-L1 …) refer to `phase1/*.md` §4.

---

## M10 Relational databases & SQL

### 10.1 Relational model & keys · C · ~20 min
- **Prereqs:** none
- **Objectives:** Define superkey, candidate, primary, alternate, foreign and surrogate keys precisely · Decide whether a given column set is a superkey or candidate key · Predict UNIQUE + NULL behaviour per engine · Choose referential actions and FK indexes
- **Key ideas:**
  - A superkey is a *set of attributes* that determines the whole tuple. A candidate key is a minimal superkey [R:db §C1, B D-T4].
  - PK = UNIQUE + NOT NULL, at most one per table. PostgreSQL does not force a table to have a PK [R:db §C1].
  - An FK may reference a PK **or** a UNIQUE constraint. MySQL 8.4 blocks new FKs to non-unique keys by default [R:db B D-K1, §C1].
  - FKs enforce referential integrity. They do not "ensure normalization" [R:db B D-K2].
  - UNIQUE allows many NULLs in PG (default) and MySQL, but only one in SQL Server. PG 15+ adds `NULLS NOT DISTINCT` [R:db §C1].
  - PG does not auto-index FK columns, so index them yourself. MySQL does [R:db §C1].
  - Surrogate/identity keys are normal OLTP practice. Random UUIDs hurt B-tree locality; UUIDv7 (RFC 9562) and PG 18 `uuidv7()` fix that [R:db §C1].
- **Worked example:** `department(id PK, code UNIQUE)`, `employee(id PK, email UNIQUE, name, dep_id FK → department(id))`. Is `{id, name}` a superkey? (yes, not minimal). Is `{email}` a candidate key? (only if it is NOT NULL too). Insert two rows with `email = NULL`: PG accepts both; SQL Server rejects the second; PG with `NULLS NOT DISTINCT` rejects it. Create `project.dep_code FK → department(code)` (valid: UNIQUE target). Delete department 10 under NO ACTION (error), CASCADE (its employees go), SET NULL (`dep_id` becomes NULL).
- **Interactive:** **W8 TableViz "key explorer".** Shows a 6-row employee grid. Controls: tick columns, engine toggle (PG / MySQL / SQL Server), "add NULL email row". For every column subset (precomputed, at most 15), it highlights duplicate rows and labels the subset "not a key / superkey / candidate key". Learners discover minimality and that UNIQUE ≠ candidate key when NULLs are allowed.
- **Common mistakes:** "FK must point to the PK" [PDF DB p2, D-K1] · "FK ensures normalization" [PDF DB p2, D-K2] · typo `Ater table` [PDF DB p1, D-T1] · forgetting to index FK columns in PG.
- **Legacy callout:** SQL Server `IDENTITY(1,1)` and `NEWID()` [PDF DB p3–4] → standard `GENERATED … AS IDENTITY`, UUIDv7. MySQL FK to non-unique columns is deprecated.
- **Go deeper:** InnoDB clustered index (PK length bloats every secondary index; hidden 6-byte row id without a PK) [R:db §C1] · NO ACTION vs RESTRICT with deferrable constraints · `MATCH SIMPLE` vs `MATCH FULL`.
- **Interview angle:** "UUIDv4 vs UUIDv7 vs bigint identity as the PK of a sharded table?"
- **Practice set:** 8 quiz items (key classification, UNIQUE+NULL per engine, FK targets; scenario: "a delete on `department` takes 40 s in PG"). Exercises: *Key hunt* (find all candidate keys of a 5-column table); *Referential actions* (predict rows after three deletes). Flashcards: key definitions, referential actions, UUID versions.
- **Sources:** PDF DB p1–4; R:db §B (D-T4, D-K1–K5), §C1. NEW research: no.

### 10.2 SQL essentials: joins, GROUP BY/HAVING, subqueries, CTEs · C · ~30 min
- **Prereqs:** 10.1
- **Objectives:** Predict the exact output (rows and columns) of inner and outer joins, including duplicates and NULLs · Place filters correctly in ON vs WHERE · Write valid GROUP BY/HAVING queries · Choose EXISTS / NOT EXISTS over NOT IN
- **Key ideas:**
  - A join pairs rows that satisfy a condition and returns columns from both inputs. It is not a set intersection; 1:N matches multiply rows [R:db B D-J1].
  - `NULL = NULL` is unknown, so NULL keys never match. Use `IS NOT DISTINCT FROM` for null-safe comparison [R:db §C2].
  - FULL OUTER JOIN = matched rows plus unmatched rows of both sides padded with NULLs. MySQL 8.4/9.7/26.x does not support it [R:db §A, §C2].
  - `USING`/`NATURAL` merge the key column; `ON` keeps both copies [R:db §C2].
  - Logical order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT. WHERE filters rows, HAVING filters groups [R:db §C4].
  - Ungrouped columns must be aggregated or functionally dependent. MySQL enforces this with `ONLY_FULL_GROUP_BY` (default since 5.7.5), including in ORDER BY [R:db §C4].
  - `NOT IN` against a subquery containing a NULL returns no rows [R:db §C2].
- **Worked example:** BOYS(id 1–5) and MESSI(id 1, 4 male; 21–26 female) [PDF DB p4–5]. `SELECT * … INNER JOIN … ON b.id = m.id` → 2 rows × 5 columns (not 2 columns as the PDF shows). LEFT JOIN → 5 rows, 3 with NULL MESSI columns. Add a second MESSI row with id 1 → the inner join returns 3 rows. `LEFT JOIN … WHERE m.gender = 'F'` → 0 rows (WHERE turned it into an inner join); moving the predicate into ON → 5 rows. Then fix PDF Code p33: `SELECT name, SUM(marks) AS total FROM Student GROUP BY name ORDER BY total DESC` → Gita 225, Hari 220, Rama 155.
- **Interactive:** **W8 TableViz "join visualizer".** Two tables with connecting lines. Controls: join type, duplicate-key toggle, NULL-key toggle, filter in ON vs WHERE, MySQL mode (FULL JOIN greyed out with the UNION ALL emulation shown). Learners see why Venn diagrams mislead. Second tab: GROUP BY step-through (rows → groups → HAVING → output).
- **Common mistakes:** Venn "intersection" thinking [PDF DB p4, D-J1] · outputs missing NULL-padded columns [PDF DB p5, D-J2] · FULL JOIN in MySQL [PDF DB p5, D-J3] · `ORDER BY marks` on a grouped query [PDF Code p33, B32].
- **Legacy callout:** MySQL before 5.7.5 accepted non-grouped columns silently. Old notes that rely on that are wrong today.
- **Go deeper:** semi-join vs join + DISTINCT · LATERAL · recursive CTEs (to research: not covered in Phase 2).
- **Interview angle:** "Why does this LEFT JOIN return fewer rows than the left table?" · "Find customers with no orders, three ways; which is NULL-safe?"
- **Practice set:** 10 items (row counts, NULL behaviour, ON vs WHERE; scenario: a report silently drops customers after a filter is added). Exercises: *Join predictor* (5 queries → exact result grids); *Fix the GROUP BY* (Code p33 and two variants). Flashcards: join types, logical query order, NOT IN trap.
- **Sources:** PDF DB p4–5; PDF Code p33; R:db §B (D-J1–J4, B32), §C2, §C4. NEW research: no (recursive CTE detail optional).

### 10.3 Advanced SQL: window functions, upserts, keyset vs offset pagination · S · ~30 min
- **Prereqs:** 10.2, 10.8 recommended
- **Objectives:** Write ranking and running-total queries with OVER/PARTITION BY · Explain the default window frame · Implement an idempotent upsert in PG and MySQL · Replace deep OFFSET with keyset pagination and justify it
- **Key ideas:**
  - Window functions do not collapse rows. They are allowed only in SELECT and ORDER BY, so filter their results in a subquery or CTE [R:db §C4].
  - With ORDER BY in OVER, the default frame runs from the partition start to the current row plus peers. This surprises people with `LAST_VALUE` [R:db §C4].
  - RANK leaves gaps after ties; DENSE_RANK does not. "Nth highest" uses DENSE_RANK [R:db §C4 worked example].
  - Deep OFFSET still reads and discards the skipped rows. Keyset ("seek") pagination uses an index on the sort key. Spring Data exposes `Window`/`ScrollPosition.keyset()` [R:jpa §C7].
  - Upserts (to research): PG `INSERT … ON CONFLICT … DO UPDATE` with `EXCLUDED`; MySQL `INSERT … ON DUPLICATE KEY UPDATE` and its row-alias syntax.
  - Keyset needs a unique, deterministic sort key (e.g. `(created_at, id)`) (to research: row-value comparison and index use in MySQL).
- **Worked example:** salaries 100, 90, 90, 80. `RANK()` → 1, 2, 2, 4. `DENSE_RANK()` → 1, 2, 2, 3. The 3rd highest distinct salary is 80. Running total per department: `SUM(amount) OVER (PARTITION BY dept ORDER BY day)`. Pagination: page 5,001 of 20 with `OFFSET 100000` vs `WHERE (created_at, id) < (:ts, :id) ORDER BY created_at DESC, id DESC LIMIT 20`. Upsert: `inventory(sku PK, qty)`. Two runs of `INSERT … ON CONFLICT (sku) DO UPDATE SET qty = inventory.qty + EXCLUDED.qty` with qty 5 → the row ends at 10.
- **Interactive:** **W8 TableViz "window frame".** A 10-row table. Controls: function (ROW_NUMBER, RANK, DENSE_RANK, SUM, LAST_VALUE), PARTITION BY on/off, frame (default / ROWS UNBOUNDED…UNBOUNDED). Stepping highlights the frame for the current row. Learners discover the LAST_VALUE surprise. Second tab, **W5 Calculator:** rows read for OFFSET vs keyset at page depth N.
- **Common mistakes:** filtering a window result in WHERE · paginating without a deterministic ORDER BY [R:jpa §C7] · keyset on a non-unique column (rows skipped or repeated) · "Nth highest" with ROW_NUMBER when there are ties.
- **Legacy callout:** MySQL `VALUES(col)` inside `ON DUPLICATE KEY UPDATE` is deprecated in favour of a row alias (to research: exact version).
- **Go deeper:** `MERGE` (PG 15+, to research) · gaps-and-islands · window functions vs self-joins for performance.
- **Interview angle:** "Top 3 salaries per department." · "Why does page 10,000 of an admin grid time out, and what do you change in the API contract?"
- **Practice set:** 8 items (RANK vs DENSE_RANK output, frame semantics; scenario: duplicate rows across pages during inserts). Exercises: *Top-N per group*; *Convert OFFSET endpoint to keyset* (SQL + cursor token). Flashcards: ranking functions, frame defaults, upsert syntax per engine.
- **Sources:** PDF Code p33 (base data); R:db §C4; R:jpa §C7. NEW research: **yes** (keyset, upserts, MERGE). Consult: PostgreSQL docs "INSERT … ON CONFLICT" and "Window Functions" (v19); MySQL 8.4 manual "INSERT … ON DUPLICATE KEY UPDATE"; Markus Winand, use-the-index-luke.com "Paging Through Results"; Spring Data JPA reference "Scrolling".

### 10.4 Normalization: 1NF → BCNF → 4NF/5NF, and when to denormalize · C · ~30 min
- **Prereqs:** 10.1
- **Objectives:** Identify functional dependencies and candidate keys in a small relation · Determine the highest normal form a table satisfies · Decompose to 3NF/BCNF and check losslessness and dependency preservation · Argue when denormalizing is justified
- **Key ideas:**
  - 1NF: no repeating groups. 2NF: no non-key attribute depends on part of a candidate key. 3NF: no non-key attribute depends on another non-key attribute (Kent) [R:db §C5].
  - Formal 3NF allows α→β if α is a superkey **or** each attribute of β−α is in a candidate key. BCNF drops that escape clause [R:db §C5, B D-N3].
  - BCNF decomposition is always lossless but may lose dependencies. 3NF always has a lossless, dependency-preserving decomposition [R:db §C5].
  - 4NF (Fagin 1977): do not store independent multivalued facts together. 5NF: no join dependency that is not implied by keys [R:db §C5].
  - Normalization trades read joins for update safety. Denormalize deliberately (read models, materialized views) [R:db §C5].
- **Worked example:** (1) `orders(user_id, user_name, order_id, product, price)`: atomic values, so already 1NF (the PDF calls it "unnormalized"); split out `users` to remove the user_name update anomaly. (2) BCNF: `enrolment(student, subject, professor)` with FDs {student, subject} → professor and professor → subject. Candidate keys {student, subject} and {student, professor}. It is 3NF, not BCNF. Decompose into (student, professor) + (professor, subject): lossless, but {student, subject} → professor can no longer be enforced by a key. (3) 4NF: a student with 2 courses × 3 hobbies needs 6 rows; split into two tables of 2 and 3 rows.
- **Interactive:** **W8 TableViz "normalization stepper".** Steps UNF → 1NF → 2NF → 3NF → BCNF → 4NF on one dataset. Anomaly buttons ("update Gita's city", "delete last order", "insert a course with no student") highlight the affected rows at each step. Learners see which anomaly each form removes. (A full FD-closure calculator is a Go-deeper option, not core.)
- **Common mistakes:** calling an atomic-but-redundant table "unnormalized" [PDF DB p18, D-N1] · "2NF applies only to composite PKs" as a definition [PDF DB p19, D-N2] · inconsistent 3NF vs BCNF definitions [PDF DB p20–21, D-N3] · BCNF example with an unstated FD and no dependency-preservation note [PDF DB p21, D-N4].
- **Legacy callout:** none.
- **Go deeper:** attribute closure and candidate-key derivation · testing 3NF is NP-hard [R:db §C5] · JSON columns vs 1NF.
- **Interview angle:** "Your read path joins 7 tables at 5k rps. Would you denormalize, and how do you keep it consistent?"
- **Practice set:** 8 items (identify NF; scenario: a schema change request that would add a repeating group). Exercises: *Find the keys* (FD set → candidate keys); *Decompose to BCNF and spot the lost FD*. Flashcards: each NF in one line, lossless vs dependency-preserving.
- **Sources:** PDF DB p18–22; R:db §B (D-N1–N6), §C5. NEW research: no.

### 10.5 Transactions & ACID done precisely; DELETE vs TRUNCATE vs DROP · C · ~20 min
- **Prereqs:** 10.1
- **Objectives:** Define each ACID property without mixing them up · Explain how autocommit changes behaviour in JDBC and MySQL · Predict DELETE/TRUNCATE/DROP rollback behaviour per engine · Map ACID properties to mechanisms (undo, constraints, concurrency control, WAL)
- **Key ideas:**
  - Atomicity is all-or-nothing for **one** transaction. Two users competing for one seat is an isolation/concurrency-control problem [R:db B D-A1].
  - Isolation concerns concurrent transactions on the same data, not "two databases" [R:db B D-A3]. Only SERIALIZABLE guarantees serial-equivalent results [R:db B D-A4].
  - Consistency: the DB enforces constraints (PK/UNIQUE/FK/CHECK); the application owns other invariants [R:db B D-A7].
  - Durability: commit returns once the commit record is durable [R:db B D-A5, §C3].
  - MySQL connections and JDBC `Connection`s start in autocommit mode: each statement is its own transaction [R:db §A, B D-A6].
  - TRUNCATE rolls back in PG and SQL Server but commits implicitly in MySQL and Oracle. PG DDL (including DROP TABLE) is transactional; MySQL DDL commits implicitly [R:db §C4 comparator].
  - ACID is a set of properties, not a theorem [R:db B D-T5].
- **Worked example:** `accounts`: A = 100, B = 50. Transfer 30 as two UPDATEs. With `conn.setAutoCommit(false)` and a crash after the debit, recovery leaves A = 100, B = 50. With JDBC's default autocommit, the debit is already committed: A = 70, B = 50 and 30 has vanished. Second demo: `BEGIN; TRUNCATE orders; ROLLBACK;` → PG: rows are back. MySQL: implicit commit, rows gone.
- **Interactive:** **W1 Stepper "bank transfer".** Frames: BEGIN → debit → (crash point selector) → credit → COMMIT, showing the undo/WAL record and the visible balances. Toggles: autocommit on/off, crash before/after commit. Second panel: **W8 TableViz** vendor comparator for DELETE/TRUNCATE/DROP (rollback, identity reset, FK behaviour, triggers) with engine filter.
- **Common mistakes:** seat-booking used as an atomicity example [PDF DB p8, D-A1] · "priority operation discontinues the current one" [PDF DB p8, D-A2] · isolation as "two different databases" [PDF DB p8, D-A3] · "we must COMMIT every change" [PDF DB p8, D-A6] · "DROP cannot be undone" [PDF DB p9, D-D1].
- **Legacy callout:** the transaction-state diagram (Active → Partially committed → Committed / Failed → Aborted) [PDF DB p7] is a textbook model; present it as a model, not engine behaviour (unverified, R:db §E).
- **Go deeper:** savepoints · WAL/redo and group commit (to research) · `synchronous_commit` levels [R:db §C8].
- **Interview angle:** "Which ACID property does a unique constraint protect, and which does a crash between two UPDATEs test?"
- **Practice set:** 8 items (match scenario → property, autocommit outcomes, TRUNCATE per engine; scenario: nightly job "lost" money after a crash). Exercises: *Fix the transfer* (JDBC code with autocommit → explicit transaction with try/rollback); *Vendor table* (fill the TRUNCATE/DROP grid). Flashcards: ACID one-liners, autocommit defaults, DDL behaviour per engine.
- **Sources:** PDF DB p7–9; R:db §A, §B (D-A1–A9, D-D1–D3, D-T5), §C3, §C4. NEW research: no.

### 10.6 Isolation levels & anomalies; MVCC in PostgreSQL vs InnoDB · C · ~35 min
- **Prereqs:** 10.5
- **Objectives:** Name the SQL-standard phenomena and the Berenson additions (lost update, read skew, write skew) · Predict outcomes of two concurrent transactions per engine and level · Explain snapshot isolation and why it is not serializable · Write retry logic for serialization failures
- **Key ideas:**
  - The standard defines only what each level must *not* allow; stronger behaviour is permitted [R:db §C3].
  - Defaults: PostgreSQL **Read Committed**, InnoDB **Repeatable Read** [R:db §C3].
  - PG Repeatable Read is snapshot isolation (no phantoms, but write skew). PG Serializable is SSI and fails with SQLSTATE 40001 [R:db §C3].
  - InnoDB RR: plain SELECT reads a snapshot, but UPDATE/DELETE act on the latest committed rows, so read-modify-write can lose updates (ASSUME, needs a runnable demo) [R:db §C3, §E].
  - PG Read Committed re-evaluates WHERE on the new row version after waiting for a concurrent updater [R:db §C3].
  - MVCC: readers do not block writers. PG keeps old versions in the heap (VACUUM); InnoDB keeps them in undo logs (purge) [R:db §C3].
  - Long transactions hold snapshots: undo bloat in InnoDB, blocked VACUUM in PG [R:db §C3].
- **Worked example:** `doctors(name, on_call)`: alice = true, bob = true; rule "at least one on call". T1 and T2 each run `SELECT count(*) FROM doctors WHERE on_call` → 2, then each sets themselves off call. PG RR: both commit, 0 on call (write skew). PG SERIALIZABLE: one fails with 40001 and the retry sees count = 1. InnoDB RR: both commit. With `SELECT … FOR UPDATE` on both rows: the second waits. Second scenario: `balance = 100`; two transactions read 100 and write 100 − 30 and 100 − 50 (lost update), then the atomic fix `SET balance = balance - 30`.
- **Interactive:** **W3 Simulator "isolation-anomaly lab"** (flagship). Two transaction timelines; step buttons per statement. Controls: engine (PG / InnoDB) × level; scenario (dirty read, non-repeatable read, phantom, lost update, read skew, write skew). The view shows each transaction's snapshot, locks taken and the outcome (commit, block, 40001, deadlock). An anomaly matrix highlights the current cell. Learners discover that "Repeatable Read" means different things per engine.
- **Common mistakes:** "isolation means transactions are serialized" [PDF DB p8, D-A4] · assuming MySQL RR = PG RR [R:db §D4] · no retry for 40001/deadlock errors · `@Transactional` read-then-write without locking.
- **Legacy callout:** the ANSI SQL-92 phenomenon definitions are ambiguous; Berenson et al. 1995 is the accepted correction [R:db §C3].
- **Go deeper:** how SSI detects dangerous structures with SIRead locks · why InnoDB needs gap locks and PG RR does not · Jepsen consistency hierarchy [R:db §C3].
- **Interview angle (senior):** "Is snapshot isolation serializable? Show a counter-example." · "Pick isolation levels for a ledger, a booking system and a reporting job."
- **Practice set:** 10 items (matrix lookups, outcome prediction, 40001 meaning; scenario: on-call rule violated in production under PG default settings). Exercises: *Anomaly hunt* (classify 4 interleavings); *Retry wrapper* (Java loop catching SQLSTATE 40001 with a bounded retry). Flashcards: each anomaly in one line, engine defaults, SI vs SSI.
- **Sources:** PDF DB p8 (errors only); R:db §B (D-A4), §C3, §D4, §E. NEW research: no (but schedule a runnable PG 19 / MySQL 8.4 demo to confirm the InnoDB lost-update ASSUME).

### 10.7 Locking: row/gap locks, SELECT … FOR UPDATE / SKIP LOCKED, deadlocks, optimistic vs pessimistic · S · ~30 min
- **Prereqs:** 10.6
- **Objectives:** Choose between pessimistic locking, optimistic versioning and SSI retries · Build a job queue with `FOR UPDATE SKIP LOCKED` · Diagnose and prevent deadlocks · Explain InnoDB next-key/gap locks
- **Key ideas:**
  - PG row lock modes: FOR UPDATE, FOR NO KEY UPDATE, FOR SHARE, FOR KEY SHARE; stored on the tuple. `NOWAIT` errors, `SKIP LOCKED` skips [R:db §C3].
  - PG table lock modes: only ACCESS EXCLUSIVE blocks plain SELECT; DROP/TRUNCATE/VACUUM FULL take it; plain CREATE INDEX blocks writes [R:db §C3].
  - InnoDB: record, gap, next-key, insert-intention and AUTO-INC locks; RR locking reads over ranges block inserts (no phantoms) [R:db §C3].
  - Both engines detect deadlocks and roll back a victim; prevent with consistent lock order, short transactions and indexed lock predicates; always retry [R:db §C3].
  - Optimistic = check a version column at write time; pessimistic = lock on read [R:db §C3; PDF Java p52].
- **Worked example:** `jobs(id, status)` with ids 1–5 'new'. Worker A: `SELECT id FROM jobs WHERE status = 'new' ORDER BY id LIMIT 2 FOR UPDATE SKIP LOCKED` → 1, 2. Worker B, same statement → 3, 4. Without SKIP LOCKED, B blocks until A commits. Deadlock: T1 updates account 1 then 2; T2 updates 2 then 1 → one gets a deadlock error. Fix: always lock in ascending id order. InnoDB RR: `SELECT … WHERE id BETWEEN 10 AND 20 FOR UPDATE` blocks another session's `INSERT id = 15`.
- **Interactive:** **W3 Simulator "lock timeline"** (same engine as the 10.6 lab, lock view). Two to three sessions; statements are dragged onto a timeline. Shows granted and waiting locks, the wait-for graph, and deadlock detection picking a victim. Toggles: NOWAIT / SKIP LOCKED / lock ordering. Learners discover that SKIP LOCKED turns a table into a work queue and that lock order prevents cycles.
- **Common mistakes:** "a higher-priority operation pre-empts" (engines pick deadlock victims) [PDF DB p8, D-A2] · `FOR UPDATE` on an unindexed predicate (locks far more rows) · holding locks across user think-time or HTTP calls · no retry on deadlock.
- **Legacy callout:** none.
- **Go deeper:** PG advisory locks (to research) · lock escalation myths · `lock_timeout` vs `statement_timeout` (to research).
- **Interview angle (senior):** "Design a reliable job queue on PostgreSQL without Kafka." · "Lost update vs write skew: which lock prevents each?"
- **Practice set:** 8 items (lock compatibility, deadlock outcome, SKIP LOCKED result; scenario: two pods process the same job twice). Exercises: *Queue consumer* (SQL + Java loop with SKIP LOCKED); *Break the deadlock* (reorder statements). Flashcards: lock modes, gap vs next-key, optimistic vs pessimistic.
- **Sources:** PDF Java p52; PDF DB p8–9 (errors); R:db §C3. NEW research: no (Go-deeper items only).

### 10.8 Indexes: B+tree, clustered vs secondary, composite, covering, special types · C · ~35 min
- **Prereqs:** 10.2; 4.9 recommended
- **Objectives:** Trace a B+tree lookup and count page reads · Predict which predicates a composite index serves (leftmost prefix, skip scan) · Design covering and expression indexes · Weigh write cost and choose index types (B-tree, hash, GIN, BRIN)
- **Key ideas:**
  - A B-tree index is a separate physical structure (balanced tree + linked leaves) holding copies of indexed values; it is not "logical" [R:db §C4, B D-P6].
  - Lookup = tree traversal + leaf-chain walk + table access per hit; the last two make lookups slow [R:db §C4].
  - Leftmost prefix: `(last_name, first_name)` serves `last_name` and both, not `first_name` alone. MySQL skip scan and PG 18 skip scan help only when the leading column has few distinct values [R:db §C4].
  - InnoDB tables are clustered by PK; PG tables are heaps [R:db §C4].
  - Index-only scans in PG need all columns in the index **and** all-visible pages (VACUUM). `INCLUDE` adds payload columns [R:db §C4].
  - Functions on columns defeat plain indexes; use expression indexes [R:db §C4].
  - Every index slows every insert [R:db §C4]. PG types: B-tree, Hash, GiST, SP-GiST, GIN, BRIN [R:db §C4].
- **Worked example:** `orders(id, customer_id, created_at, total)` with index `(customer_id, created_at)`. Q1 `WHERE customer_id = 42` → index. Q2 `… AND created_at > '2026-11-01'` → both columns bound the scan. Q3 `WHERE created_at > '2026-11-01'` → no (unless skip scan with few customers). Q4 `SELECT created_at FROM orders WHERE customer_id = 42` → index-only in PG if pages are all-visible. Q5 `WHERE LOWER(email) = 'a@x.io'` → needs `CREATE INDEX ON users (LOWER(email))`. Height: fan-out ~500 per page, 10⁹ rows → 4 levels (500³ = 1.25 × 10⁸ < 10⁹) (approximation).
- **Interactive:** **W4 AlgoViz "B+tree lookup".** A 3-level tree; enter a key or range; the animation counts page reads per step (root, inner, leaf, heap). Toggles: clustered (InnoDB) vs heap (PG), covering on/off. Secondary **W5 Calculator:** B+tree height from rows, key size and page size (labelled approximate). Learners discover why heap fetches, not tree depth, dominate.
- **Common mistakes:** "an index is a logical structure" [PDF DB p12–13, D-P6] · indexing every column · wrong composite column order · `WHERE YEAR(created_at) = 2026` on an indexed column.
- **Legacy callout:** before PG 18 there was no B-tree skip scan; old advice "never query a composite index without its first column" is now "usually".
- **Go deeper:** partial indexes · GIN for jsonb/full text · BRIN for append-only time series · InnoDB change buffer (to research).
- **Interview angle:** "Why did the planner choose a sequential scan even though an index exists?" (low selectivity, many heap fetches) [R:db §C4].
- **Practice set:** 10 items (index or not for 6 predicates, covering rules, type choice; scenario: insert latency doubled after a "performance" PR). Exercises: *Index designer* (pick the minimal index set for 4 queries); *Height estimate*. Flashcards: leftmost prefix, covering, clustered vs heap, index types.
- **Sources:** PDF DB p12–13 (D-P6); R:db §C1 (InnoDB clustered), §C4. NEW research: no.

### 10.9 Query plans & tuning: EXPLAIN, join algorithms, statistics · S · ~30 min
- **Prereqs:** 10.8
- **Objectives:** Read a PG `EXPLAIN (ANALYZE)` plan and a MySQL `EXPLAIN FORMAT=TREE` · Compare estimated vs actual rows to spot bad statistics · Explain when nested loop, hash and merge joins win · Verify partition pruning with EXPLAIN
- **Key ideas:**
  - PG EXPLAIN shows startup..total cost (arbitrary units), rows and width. ANALYZE runs the query (wrap DML in BEGIN/ROLLBACK); current docs enable BUFFERS with ANALYZE [R:db §A, §C4].
  - Nodes: Seq Scan, Index Scan, Index Only Scan, Bitmap Index/Heap Scan [R:db §C4].
  - Nested loop: small outer + indexed inner. Hash join: large unsorted equi-joins (memory). Merge join: inputs already sorted [R:db §C2].
  - MySQL uses hash join when possible, has no sort-merge join, and only `FORMAT=TREE` shows hash joins [R:db §C2].
  - Bad cardinality estimates lead to nested loops over millions of rows [R:db §C2].
  - Partition pruning happens only when the predicate lets the planner exclude partitions; check with EXPLAIN [R:db B D-P7].
- **Worked example:** an illustrative PG plan (to be regenerated on PG 19 in Phase 4): `Nested Loop (rows=10) (actual rows=48,213)` over `orders` × `customers`, 9 s. The estimate is off by 4,800×. After `ANALYZE orders`, the plan switches to `Hash Join (rows=47,900)`, 0.4 s. Second: `orders` partitioned by month; `WHERE order_date >= '2026-11-01'` scans one partition; `WHERE date_trunc('month', order_date) = …` scans all.
- **Interactive:** **W1 Stepper "join algorithms".** Same two small inputs animated three ways: nested-loop cursor rescans, hash build + probe, merge with two cursors; a row-comparison counter per algorithm. Secondary **W8 TableViz "plan reader":** a plan tree with clickable nodes explaining each field, highlighting estimate/actual mismatches.
- **Common mistakes:** trusting EXPLAIN without ANALYZE · running EXPLAIN ANALYZE on a DELETE outside a rolled-back transaction · assuming partitions are pruned without checking [PDF DB p10–12, D-P7] · tuning before measuring.
- **Legacy callout:** MySQL `EXPLAIN` without `FORMAT=TREE` hides hash joins (traditional format).
- **Go deeper:** extended statistics, `geqo_threshold` [R:db §C2] · `pg_stat_statements` and auto_explain (to research).
- **Interview angle (senior):** "A query was fast yesterday and slow today with no code change. Walk me through it."
- **Practice set:** 8 items (read node types, spot misestimate, choose join algorithm; scenario: a query slows after a bulk load). Exercises: *Plan autopsy* (three plans, find the problem); *Prove pruning*. Flashcards: plan node types, join algorithm trade-offs.
- **Sources:** PDF DB p10–12 (pruning claims); R:db §A, §C2, §C4. NEW research: no (but plan output must be produced against a real PG 19 instance before publishing).

### 10.10 JDBC, connection pooling (HikariCP) & SQL injection · C · ~25 min
- **Prereqs:** 10.5; 6.7 recommended
- **Objectives:** Write correct PreparedStatement code with try-with-resources and explicit transactions · Explain why string-built SQL is injectable and fix it · Size a connection pool with Little's law, with caveats · Explain why pooling exists and what holds connections too long
- **Key ideas:**
  - JDBC connections start in autocommit mode [R:db §A].
  - Every `?` placeholder is bound by index; binding a parameter that has no placeholder throws `SQLException` [R:db B D-P3].
  - Bind parameters are sent separately from SQL text, which defeats injection (to research: cite OWASP SQL Injection Prevention Cheat Sheet).
  - Hibernate's built-in pool is not for production; Boot 4.2 manages HikariCP 7.1.0 [R:jpa B H-O1, A8].
  - Little's law: in-flight = rate × time; connections busy ≈ queries/s × DB time per query [R:sd §C1].
  - `REQUIRES_NEW` needs a second connection per thread; a pool smaller than concurrent threads + 1 can deadlock [R:jpa §C10].
  - HikariCP defaults, `maximumPoolSize`, `connectionTimeout`, leak detection (to research).
- **Worked example:** PDF DB p11: `"SELECT * FROM users WHERE user_id = 101"` then `ps.setInt(1, 101)` → `SQLException` (parameter index out of range). Fix: `WHERE user_id = ?`. Injection: `"… WHERE name = '" + name + "'"` with `name = x' OR '1'='1` returns every row; the PreparedStatement version returns 0 rows. Pool sizing: 400 req/s, each request uses the DB for 20 ms → 400 × 0.020 = 8 connections busy on average; add headroom for bursts, not 200.
- **Interactive:** **W6 CodeCompare.** Three buggy snippets: the p11 placeholder bug, string concatenation, and a leaked connection (no try-with-resources). Each reveals the fix and the exact exception or attack string. Secondary **W5 Calculator "pool sizing":** inputs rps, DB time per request, OSIV on/off (connection held for the whole request), REQUIRES_NEW depth → connections needed, with a caveat box ("measure; DB cores limit useful concurrency").
- **Common mistakes:** missing `?` [PDF DB p11, D-P3] · literal values via `Statement` [PDF DB p11 snippet] · `hibernate.connection.pool_size` in production [PDF Hib p3, H-O1] · huge pools "for safety".
- **Legacy callout:** `Class.forName(driver)` is unnecessary since JDBC 4 auto-loading; `oracle.jdbc.driver.OracleDriver` is deprecated in favour of `oracle.jdbc.OracleDriver` [R:jpa B H-O4].
- **Go deeper:** statement caching, `reWriteBatchedInserts` (to research) · virtual threads and pool limits (link 14.5).
- **Interview angle:** "Why is a pool of 500 connections usually slower than 20?" · "Can PreparedStatement prevent injection in `ORDER BY`?" (No: identifiers cannot be bound; allow-list them.)
- **Practice set:** 8 items (spot the injection, placeholder count, pool arithmetic; scenario: pool exhaustion after enabling REQUIRES_NEW audit logging). Exercises: *Harden the DAO*; *Size the pool*. Flashcards: JDBC resource order, autocommit, Little's law.
- **Sources:** PDF DB p9–13 (JDBC snippets, p11 bug); PDF Hib p2–3; R:db §A, §B (D-P3); R:jpa §A8, §B (H-O1, H-O4), §C10; R:sd §C1. NEW research: **yes** (pooling). Consult: HikariCP README and wiki "About Pool Sizing"; Spring Boot 4.2 reference "Data Access → DataSource"; OWASP SQL Injection Prevention Cheat Sheet; PostgreSQL JDBC driver docs.

### 10.11 Schema migrations & zero-downtime changes · S · ~25 min
- **Prereqs:** 10.5, 10.7, 10.8
- **Objectives:** Set up versioned migrations with Flyway or Liquibase in Boot · Apply expand-and-contract to rename a column with no downtime · Identify DDL that takes blocking locks and safer alternatives · Plan a batched backfill
- **Key ideas:**
  - `hbm2ddl.auto=update` is for demos; production uses `validate`/`none` plus Flyway or Liquibase. Boot auto-creates schemas only for embedded DBs [R:jpa B H-O2].
  - PG DDL is transactional, but `CREATE INDEX CONCURRENTLY` cannot run in a transaction block; MySQL DDL commits implicitly [R:db B D-D1].
  - Plain `CREATE INDEX` blocks writes in PG; DROP/TRUNCATE take ACCESS EXCLUSIVE [R:db §C3].
  - Expand → migrate → contract: old and new app versions must both work against every intermediate schema (to research: primary write-up).
  - Flyway versioned `V1__init.sql` vs repeatable scripts; Liquibase changelogs; Boot auto-runs either (to research).
  - Long backfills in one transaction bloat undo/VACUUM [R:db §C3]; batch them.
- **Worked example:** rename `users.fullname` → `display_name` across 3 deploys. V7: `ALTER TABLE users ADD COLUMN display_name text` (nullable, fast). Deploy A: app writes both columns, reads old. Backfill: `UPDATE users SET display_name = fullname WHERE id BETWEEN :a AND :b AND display_name IS NULL` in batches of 10,000. Deploy B: read new, still write both. V8: stop writing old. V9: `ALTER TABLE users DROP COLUMN fullname`. Index: `CREATE INDEX CONCURRENTLY` in its own non-transactional migration (to research: Flyway setting).
- **Interactive:** **W1 Stepper "expand and contract".** Swimlanes for schema version, app v1 pods, app v2 pods and the rows. Each frame shows which reads/writes succeed. A "skip a step" toggle (e.g. drop before deploy B) shows the failing request. Learners discover why a rename is three releases.
- **Common mistakes:** `hbm2ddl.auto=update` in prod [PDF Hib p3, p21, H-O2] · renaming a column in one release (rolling deploy breaks) · editing an already-applied migration (checksum failure; to research) · adding a NOT NULL column with a volatile default on a huge table (to research per engine).
- **Legacy callout:** Hibernate schema auto-update as a migration tool.
- **Go deeper:** online schema change tools for MySQL (gh-ost, pt-osc; to research) · migrations in Testcontainers tests.
- **Interview angle (senior):** "Split one `address` column into four with zero downtime and a rollback path."
- **Practice set:** 8 items (lock impact of DDL, ordering of steps; scenario: a deploy breaks old pods mid-rollout). Exercises: *Plan the migration* (write V-scripts and deploy order for a column split). Flashcards: expand/contract steps, dangerous DDL list.
- **Sources:** PDF Hib p3, p21 (hbm2ddl); R:db §B (D-D1), §C3; R:jpa §B (H-O2). NEW research: **yes**. Consult: Flyway documentation (migrations, `executeInTransaction`); Liquibase documentation (changelogs, rollback); Spring Boot 4.2 reference "Database Initialization"; PostgreSQL 19 docs ALTER TABLE / CREATE INDEX CONCURRENTLY; MySQL 8.4 "Online DDL Operations".

---

## M11 Distributed data & NoSQL

### 11.1 Replication: leader-follower, multi-leader, leaderless · S · ~25 min
- **Prereqs:** 10.5, 10.6
- **Objectives:** Compare sync, semi-sync and async replication on durability and latency · Predict stale reads from replicas and choose read-your-writes strategies · Apply quorum arithmetic (N, R, W) · Explain failover risks (data loss, split brain)
- **Key ideas:**
  - PG streaming replication is async by default; data loss on failover is proportional to lag. `synchronous_commit` = `remote_write`, `on`, `remote_apply` (apply makes changes visible on the standby) [R:db §C8].
  - MySQL semisync waits for ≥1 replica to receive and log (not apply) and falls back to async on timeout [R:db §C8].
  - Leaderless (Dynamo): N replicas, R + W > N is quorum-like; sloppy quorum and hinted handoff add availability; conflicts via vector clocks [R:db §C8].
  - Cassandra uses per-operation consistency levels; LWW needs synchronized clocks [R:db §C8].
  - Quorum reads/writes alone are not linearizable [R:sd §C7].
  - Multi-leader (to research: no primary source in Phase 2).
- **Worked example:** a user updates their display name on the leader (t = 0) and the page reloads from an async replica lagging 800 ms (t = 200 ms) → old name. Fixes: route the user's reads to the leader for 1 s after a write; or wait for the replica to reach the write's LSN; or `remote_apply` (higher commit latency). Quorum: N = 3, W = 2, R = 2 → every read set overlaps every write set; N = 3, W = 1, R = 1 → stale reads possible.
- **Interactive:** **W3 Simulator "replication lag".** A leader and 2 followers with a lag slider per follower. Mode: async / semisync / sync (remote_apply). Buttons: write, read-from-replica, kill leader. Shows commit latency, stale reads and lost writes on failover. A quorum tab with N/R/W sliders highlights overlapping replica sets. Learners discover the latency/durability/consistency trade-off.
- **Common mistakes:** reading your own write from an async replica · assuming semisync means no data loss · trusting LWW with skewed clocks · "sharding improves availability" without replication [PDF DB p13, D-S3].
- **Legacy callout:** "master/slave" terminology → leader/follower or primary/replica.
- **Go deeper:** split brain and fencing (link 19.5) · CRDTs for multi-leader (to research).
- **Interview angle (senior):** "Users sometimes don't see their own comment after posting. Diagnose and fix without sending all reads to the primary."
- **Practice set:** 8 items (mode → loss/latency, quorum overlap; scenario: failover lost 2 s of orders). Exercises: *Quorum table* (which N/R/W combos guarantee overlap); *Read-your-writes design*. Flashcards: replication modes, synchronous_commit values, quorum rule.
- **Sources:** PDF DB p13 (D-S3); R:db §C8; R:sd §C5, §C7. NEW research: partial (multi-leader). Consult: PostgreSQL 19 docs "High Availability, Load Balancing, and Replication"; MySQL 8.4 "Semisynchronous Replication"; DDIA 2nd ed. ch. on replication (if accessible).

### 11.2 Partitioning & sharding · C · ~30 min
- **Prereqs:** 10.8, 11.1 recommended
- **Objectives:** Distinguish partitioning (one server) from sharding (many servers) · Choose range, list or hash and a shard key · Quantify key movement under mod-N vs consistent hashing · Identify hotspots and cross-shard costs
- **Key ideas:**
  - PG declarative partitioning: range (lower inclusive, upper exclusive), list, hash, DEFAULT partition; pruning at plan and execution time [R:db §C6].
  - Unique/PK constraints on partitioned tables must include the partition key (PG and MySQL); InnoDB partitioned tables cannot have FKs [R:db §C6].
  - MySQL LIST has no catch-all partition; `VALUES (DEFAULT)` is Oracle syntax [R:db B D-P2].
  - `key % N` remaps most keys when N changes; consistent hashing moves about 1/N; virtual nodes even out load [R:db §C6, R:sd §C4].
  - Monotonic keys + range sharding → write hotspot; hash sharding loses range scans [R:db §C6].
  - Consistent hashing balances keys, not load: hot keys stay hot [R:sd §C4].
  - Cross-shard joins are possible but costly (scatter-gather, app-level join) [R:db B D-S2].
- **Worked example:** PDF DB p14–15: table says 101 → shard_1, but the code `userId % 2` with `0 → shard1` sends 101 to shard 2. Resharding: 4 → 5 nodes under mod-N, a key stays only if k mod 4 = k mod 5 → 80% move; with consistent hashing ~20% move [R:sd §C4]. PG DDL: `CREATE TABLE orders (… ) PARTITION BY RANGE (order_date)` and `CREATE TABLE orders_2026_11 PARTITION OF orders FOR VALUES FROM ('2026-11-01') TO ('2026-12-01')`; `PRIMARY KEY (id)` fails, `PRIMARY KEY (id, order_date)` works.
- **Interactive:** **W3 Simulator "consistent-hash ring"** (catalogue). Add/remove nodes, vnode slider, drop 10k keys; shows % moved vs mod-N and a per-node load histogram; a "hot key" toggle shows one node overloaded regardless. Learners discover why vnodes matter and why the ring does not fix hot keys.
- **Common mistakes:** contradictory shard table vs code [PDF DB p14–15, D-S1] · Oracle syntax shown as generic [PDF DB p10–12, D-P1, D-P2, D-P5] · "cross-shard joins not supported" [PDF DB p18, D-S2] · unique constraints without the partition key.
- **Legacy callout:** Oracle INTERVAL partitioning (`NUMTOYMINTERVAL`) is Oracle-only; PG needs explicit partitions or an extension [R:db B D-P5].
- **Go deeper:** global secondary indexes · tenant-based sharding · Vitess/Citus (to research) · ID generation across shards (link 19.6).
- **Interview angle:** "Choose a shard key for a multi-tenant SaaS where one tenant is 30% of traffic."
- **Practice set:** 10 items (partition syntax per engine, key movement arithmetic, pruning; scenario: one shard at 90% CPU after a celebrity sign-up). Exercises: *Fix the router* (p14–15 code); *Shard key review* (3 candidate keys, pick and defend). Flashcards: partition types, consistent hashing, hotspot causes.
- **Sources:** PDF DB p9–18; R:db §B (D-P1–P7, D-S1–S6), §C6; R:sd §C4. NEW research: no.

### 11.3 CAP, PACELC & consistency models · C · ~25 min
- **Prereqs:** 11.1
- **Objectives:** State CAP precisely (Gilbert & Lynch) and the 2012 correction to "pick 2 of 3" · Use PACELC to discuss latency vs consistency without partitions · Order consistency models from linearizable to eventual · Distinguish CAP's C from ACID's C
- **Key ideas:**
  - CAP's C is linearizability; A means every request to a non-failing node gets a (valid) response; impossibility holds only when messages can be lost [R:db §C7].
  - Brewer 2012: "2 of 3" was always misleading; the choice is made during a partition [R:db §C7, §D1].
  - With no partition, C and A together do not violate CAP [R:db B D-C2].
  - PACELC: if Partition, A vs C; Else, Latency vs Consistency [R:db §C7].
  - Jepsen: linearizable cannot be totally or sticky available; causal is sticky available [R:db §C7].
  - Many systems are tunable per operation (Cassandra consistency levels) [R:db B D-C5].
  - CAP's C (single-copy) is narrower than ACID's C (constraints) [R:db B D-C6].
- **Worked example:** two replicas of a customer address. Cut the link. Client 1 writes "Pune" to replica A; client 2 writes "Delhi" to replica B. CP mode: the minority side rejects the write (error). AP mode: both accept; on heal, LWW keeps "Delhi" and silently loses "Pune". PACELC: with the link healthy, a strongly consistent write waits for the remote replica (+80 ms cross-region RTT); a PA/EL system returns locally.
- **Interactive:** **W3 Simulator "partition lab".** Two or three replicas, a "cut link" button, mode CP / AP, consistency level selector (ONE / QUORUM / ALL), and a latency slider. Shows accepted/rejected writes, the values each client reads, and reconciliation on heal. Learners discover that the trade-off exists all the time (latency), not only during partitions.
- **Common mistakes:** "only 2 of 3" [PDF DB p6, D-C1] · "C and A without partitions violates CAP" [PDF DB p7, D-C2] · "make propagation fast enough" = consistency [PDF DB p6, D-C3] · availability counting error replies [PDF DB p6, D-C4] · "CA distributed database".
- **Legacy callout:** Brewer's 2000 "pick 2" framing; teach it only as history.
- **Go deeper:** Spanner external consistency [R:db §C7] · Kleppmann's critique of CAP definitions [R:db §C7] · BASE.
- **Interview angle (senior):** "Classify PostgreSQL with async replicas, Cassandra at QUORUM and MongoDB majority under PACELC."
- **Practice set:** 8 items (true/false on CAP myths, model ordering; scenario: an AP store loses a cart update). Exercises: *Classify five systems* (PACELC letters + reason). Flashcards: CAP definitions, PACELC, consistency ladder.
- **Sources:** PDF DB p5–7; R:db §B (D-C1–C6), §C7, §D1–D3. NEW research: no.

### 11.4 Storage engines: B-tree vs LSM-tree; amplification · S · ~25 min
- **Prereqs:** 10.8, 4.9
- **Objectives:** Trace the write and read path of an LSM engine · Compare B-tree in-place updates with LSM append-and-compact · Define write, read and space amplification · Choose an engine family for a workload
- **Key ideas:**
  - LSM (O'Neil et al. 1996) batches index changes in memory and merges them to disk to cut I/O [R:db §C9].
  - RocksDB: WAL + memtable → sorted SST files in levels; compaction drops overwritten and deleted keys; Bloom filters skip files [R:db §C9].
  - Leveled compaction favours space; universal favours lower write amplification at the cost of space and read amplification [R:db §C9].
  - B-trees update in place and give good point and range reads; every index adds write cost [R:db §C9, §C4].
  - Deletes in LSM are tombstones until compaction (to research: confirm wording in RocksDB/Cassandra docs).
- **Worked example:** key `user:7` updated 3 times. B-tree: 3 WAL records + the same leaf page rewritten (in place). LSM: 3 WAL records, 3 memtable entries; one flush writes only the latest to L0; a read checks memtable → L0 files (Bloom filter says "maybe" for 1 of 4) → L1. After compaction, older versions are gone. Illustrative amplification: 1 KB user write → 10 KB written over its lifetime = write amplification 10 (number illustrative, label it).
- **Interactive:** **W1 Stepper "LSM write path"** with a side-by-side B-tree lane: put → WAL → memtable → flush → L0 → compaction; a get walks memtable and levels with Bloom-filter checks. Secondary **W5 Calculator:** amplification from bytes written/read/stored (illustrative presets). Learners see where LSM writes get cheaper and reads get more expensive.
- **Common mistakes:** "LSM is always faster" · ignoring compaction debt and tombstone build-up · assuming B-tree engines cannot handle writes.
- **Legacy callout:** none.
- **Go deeper:** MyRocks, Cassandra, ScyllaDB as LSM users (to research) · PG HOT updates (to research).
- **Interview angle (senior):** "Why do write-heavy time-series stores use LSM trees? What do you pay for it?"
- **Practice set:** 6 items (path ordering, amplification definitions; scenario: read latency rises as a table with many deletes grows). Exercises: *Trace a get* across a given LSM state. Flashcards: memtable, SST, compaction strategies, Bloom filter.
- **Sources:** R:db §C9, §C4. NEW research: no (minor items to research).

### 11.5 NoSQL families and how to choose · C · ~25 min
- **Prereqs:** 11.2, 11.3
- **Objectives:** Describe key-value, document, wide-column, search, graph and time-series stores by data model and access pattern · Model one domain in relational, document and wide-column forms · Choose SQL vs NoSQL from access patterns and consistency needs
- **Key ideas:**
  - Families: key-value / wide-column (Dynamo, Cassandra), document (MongoDB), relational and distributed SQL (Spanner) [R:db §C9].
  - MongoDB supports multi-document ACID transactions but recommends modelling (embedding) to minimise them [R:db §C9].
  - Wide-column modelling is query-first: partition key + clustering key; Discord's `((channel_id, bucket), message_id)` keeps partitions under ~100 MB [R:sd §C11].
  - Search engines (inverted index), graph (traversals), time-series (retention, downsampling) (to research).
  - Distributed SQL gives SQL + horizontal scale (to research beyond Spanner).
- **Worked example:** "orders with line items, queried by customer, newest first". Relational: `orders` + `order_lines`, index `(customer_id, created_at)`. Document: one order document with an embedded `lines` array; index on `{customerId: 1, createdAt: -1}`. Wide-column: table `orders_by_customer`, PRIMARY KEY `((customer_id), created_at, order_id)` with clustering order DESC; a second table is needed for "orders by product". Ask: which model supports an ad-hoc "revenue by product category" report? (relational).
- **Interactive:** **W7 DecisionTree "SQL vs NoSQL"** (catalogue). Questions: known access patterns? multi-entity transactions? join-heavy ad-hoc queries? write volume / multi-region? relationship traversal depth? full-text? Output: a recommendation with trade-offs and one "what you give up" line. Learners discover that access patterns, not data size, drive the choice.
- **Common mistakes:** choosing NoSQL "for scale" before measuring · modelling Cassandra like a relational schema (secondary-index everything) · assuming NoSQL means no transactions · "NoSQL is either CP or AP" [PDF DB p6, D-C5].
- **Legacy callout:** none.
- **Go deeper:** single-table design in DynamoDB (to research) · polyglot persistence costs.
- **Interview angle:** "Store 1 billion chat messages; reads are 'last 50 in a channel'. Which store and schema?"
- **Practice set:** 8 items (family ↔ use case, modelling choices; scenario: a team wants MongoDB for a ledger). Exercises: *Three models, one domain*; *Pick the store* (4 product briefs). Flashcards: family characteristics, partition vs clustering key.
- **Sources:** PDF DB p6 (D-C5); R:db §C9; R:sd §C11. NEW research: **yes**. Consult: MongoDB manual "Data Modeling" and "Transactions"; Apache Cassandra 5.0 docs "Data Modeling"; Redis docs "Data types"; Neo4j/Cypher manual; OpenSearch or Elasticsearch "inverted index" docs; one time-series DB doc (TimescaleDB or InfluxDB).

### 11.6 Redis in depth · C · ~30 min
- **Prereqs:** 11.5
- **Objectives:** Choose Redis data types for common backend tasks · Compare RDB and AOF persistence and eviction policies · Implement cache-aside, a fixed-window rate limit and a safe-release lock · Explain Redis Cluster hash slots and the limits of Redis locks
- **Key ideas:**
  - Eviction: LRU is approximated by sampling (`maxmemory-samples`, default 5); LFU uses decaying counters; `allkeys-lru` is the suggested default for Pareto-like access; Redis 8.6 adds `allkeys-lrm`/`volatile-lrm` [R:sd §A, §C3].
  - Cache-aside: on write, update the DB then delete the key [R:sd §C3].
  - Stripe runs token-bucket rate limiting in Redis [R:sd §C6].
  - Single-Redis locks are fine for efficiency; correctness locks need fencing tokens (Kleppmann vs antirez) [R:sd §C7, §D1].
  - Data types (strings, hashes, lists, sets, sorted sets, streams), persistence (RDB, AOF, fsync policy), Cluster (16,384 hash slots, hash tags), single-threaded command execution (to research).
  - Licensing changes and the Valkey fork (to research).
- **Worked example:** (1) Cache-aside: `GET product:42` miss → load from DB → `SET product:42 <json> EX 300` (TTL plus jitter). Update → write DB → `DEL product:42`. (2) Rate limit 100 req/min: `INCR rl:user:7:2026-12-03T10:15` then `EXPIRE … 60` on the first hit; the 101st call returns 101 → reject with 429. (3) Lock: `SET lock:invoice:9 <uuid> NX PX 30000`; release with a Lua script that deletes only if the value equals `<uuid>`. A GC pause longer than 30 s still lets two holders act; that is why fencing matters.
- **Interactive:** **W3 Simulator "eviction lab".** `maxmemory` slider, policy selector (noeviction, allkeys-lru, allkeys-lfu, volatile-ttl, allkeys-random), access pattern (uniform, Zipf, scan burst). Shows keys evicted, hit ratio `hits / (hits + misses)`, and OOM errors under noeviction. Learners discover that a one-off scan wrecks LRU but not LFU.
- **Common mistakes:** deleting the cache before writing the DB [R:sd §C3] · the same TTL on every key (synchronized expiry) · `DEL` of a lock without checking ownership · using Redis locks for correctness without fencing.
- **Legacy callout:** Redis licence changes / Valkey (to research); Jedis vs Lettuce as the Spring Data Redis default client (to research).
- **Go deeper:** Redis Streams vs Kafka · Lua vs `MULTI/EXEC` · client-side caching (to research).
- **Interview angle:** "Your Redis cache restarted and the DB fell over. What happened and how do you prevent it?" (cold cache, herd; link 19.3)
- **Practice set:** 8 items (type ↔ use case, eviction outcome, persistence trade-off; scenario: rate limiter lets 2× through at minute boundaries). Exercises: *Safe lock release* (write the Lua script); *Pick the type* (leaderboard, session, dedup set, queue). Flashcards: data types, eviction policies, RDB vs AOF.
- **Sources:** R:sd §A, §C3, §C6, §C7, §D1. NEW research: **yes**. Consult: redis.io docs (data types, persistence, eviction, Redis Cluster specification, distributed locks page); Redis licence announcement pages and valkey.io; Spring Data Redis reference; Lettuce docs.

---

## M12 Persistence with JPA, Hibernate & Spring Data

### 12.1 ORM concepts; JPA vs Hibernate vs Spring Data; legacy API map · C · ~15 min
- **Prereqs:** 10.2, 2.5
- **Objectives:** Explain the object-relational impedance mismatch · Place Jakarta Persistence, Hibernate ORM and Spring Data JPA in one stack diagram · Translate legacy Hibernate calls to Hibernate 7 / JPA 3.2 · Name current versions
- **Key ideas:**
  - Current stack: Hibernate 7.4 + Jakarta Persistence 3.2 + Spring Framework 7.1 + Spring Data JPA 4.2 + Spring Boot 4.2; Hibernate 8 (JPA 4.0) is pre-GA [R:jpa §A, §C1].
  - Removed in 7.0: `save`, `update`, `saveOrUpdate`, `delete`, `load`; `get` is deprecated for removal → `persist`, `merge`, `remove`, `getReference`, `find` [R:jpa A13–A16].
  - Legacy `org.hibernate.Criteria` was removed in 6.0; hbm.xml is deprecated but still accepted in 7.x [R:jpa A20, A21].
  - `javax.persistence` → `jakarta.persistence` happened in Jakarta EE 9; `javax.cache` (JCache) legitimately keeps its name [R:jpa §C1].
  - "Database independence" is overstated: native SQL and id strategies remain DB-specific; the dialect is auto-detected [R:jpa B H-I3].
- **Worked example:** "load product 42 and raise its price by 10%" three ways. JDBC: SELECT, map ResultSet, UPDATE, manual transaction (~20 lines). JPA: `em.find(Product.class, 42L).setPrice(…)` inside a transaction; dirty checking emits one UPDATE at commit. Spring Data: `repo.findById(42L)` in a `@Transactional` service method. Then the PDF p3–4 legacy client (`session.save`, try/finally, MySQL driver in the pom but Oracle in the cfg) rewritten as `sessionFactory.inTransaction(s -> s.persist(p))`.
- **Interactive:** **W6 CodeCompare "legacy → modern".** The PDF p3–4 client side by side with Hibernate 7.4 code; each removed call is highlighted with the migration-guide reason. A version slider (5 → 6 → 7 → 8) greys out removed methods [R:jpa §C1 interactive idea]. Learners see the full legacy map in context.
- **Common mistakes:** `save/update/saveOrUpdate/delete` as the main API [PDF Hib p3–7, H-U1] · MySQL driver + Oracle config [PDF Hib p1–3, H-O3] · Session = "physical connection" [PDF Hib p7, H-I1] · transaction "optional" [PDF Hib p7, H-I2].
- **Legacy callout:** the full map table from R:jpa §C1 (save → persist … hbm.xml → annotations/orm.xml); Hibernate 6.4 is EOL [R:jpa A4].
- **Go deeper:** OpenRewrite Hibernate 7 recipe (snippet-only, to verify) · Jakarta Persistence 4.0 preview [R:jpa A7].
- **Interview angle (senior):** "Why did Hibernate remove `saveOrUpdate`?" (JPA alignment; reattachment confused identity; `merge` makes the copy explicit) [R:jpa §C1].
- **Practice set:** 6 items (legacy → modern mapping, stack layering; scenario: upgrading a Boot 3 app pulls Hibernate 7 and the build breaks on `session.save`). Exercises: *Migrate this DAO* (5 legacy calls). Flashcards: legacy map rows, version stack.
- **Sources:** PDF Hib p1–7; R:jpa §A, §B (H-U1, H-O3, H-I1–I3), §C1. NEW research: no.

### 12.2 Entity mapping: identifiers, embeddables, inheritance, enums & converters · C · ~30 min
- **Prereqs:** 12.1, 10.1
- **Objectives:** Choose an id generation strategy and predict its SQL and batching behaviour · Map value objects with `@Embeddable` and `@AttributeOverride` · Choose an inheritance strategy · Map enums, `java.time` and custom types correctly
- **Key ideas:**
  - AUTO on a numeric id → sequence if supported; since 6.0 one sequence per hierarchy (`<entity>_seq`) with allocation size 50 [R:jpa §C6].
  - IDENTITY inserts at `persist` and disables JDBC insert batching; prefer SEQUENCE with a pooled optimizer [R:jpa §C6, B H-L7].
  - Hibernate 7: SEQUENCE pairs only with `@SequenceGenerator`, TABLE only with `@TableGenerator`; TABLE performs poorly [R:jpa §C6].
  - `@Embedded` has no members; use `@AttributeOverride(s)`. Records can be embeddables in JPA 3.2 [R:jpa B H-A1, §C4].
  - `nullable`/`unique`/`length` affect DDL only; `insertable/updatable=false` only change generated SQL [R:jpa B H-A3, H-A4].
  - `@Temporal` is deprecated in JPA 3.2; use `java.time` (`Instant` added) [R:jpa A6].
  - Inheritance (SINGLE_TABLE / JOINED / TABLE_PER_CLASS / `@MappedSuperclass`), `@Enumerated(STRING)` vs ORDINAL, `AttributeConverter` (to research).
- **Worked example:** `Order` with `@SequenceGenerator(name = "order_seq", sequenceName = "order_seq", allocationSize = 50)`, an embedded `Address` used twice (`billing`, `shipping`) with `@AttributeOverride(name = "city", column = @Column(name = "ship_city"))`, `Instant placedAt`, `@Enumerated(EnumType.STRING) Status status`. Persist 3 orders: 1 sequence call, 3 INSERTs at flush (batched if `batch_size` is set). Switch to IDENTITY: 3 INSERTs execute immediately at each `persist`, no batching. Reorder the enum constants: ORDINAL data silently changes meaning; STRING does not.
- **Interactive:** **W3 Simulator "annotation → SQL"**. Choose IDENTITY / SEQUENCE (allocationSize) / TABLE and `batch_size`; persist K entities; the log shows each round trip, when each INSERT fires, and batch grouping [R:jpa §C6 idea]. Secondary **W8 TableViz:** one `Payment` hierarchy (Card, Bank) under each inheritance strategy, showing table layouts and the SQL of a polymorphic query.
- **Common mistakes:** `@Embedded(attributeOverride=…)` [PDF Hib p8, H-A1] · "`@Entity` has no attributes" [PDF Hib p7, H-A2] · insertable=false "makes the column read-only" [PDF Hib p7, H-A3] · `double price` for money [PDF Hib p2, H-O5] · IDENTITY + expecting batched inserts.
- **Legacy callout:** `@Temporal(TIMESTAMP) Date` → `Instant`/`LocalDateTime`; `hibernate_sequence` (pre-6 shared sequence); Hibernate 7.4's new `org.hibernate.annotations.Temporal` is unrelated to the deprecated JPA one [R:jpa A30, D9].
- **Go deeper:** pooled vs pooled-lo optimizers and gaps after restart [R:jpa §C6] · UUIDv7 ids (link 10.1).
- **Interview angle:** "Why does switching from IDENTITY to SEQUENCE make a bulk import 10× faster?"
- **Practice set:** 8 items (strategy → SQL timing, annotation attributes, enum mapping; scenario: an enum reorder corrupted reports). Exercises: *Map this domain* (Customer with two addresses, money, status, timestamps). Flashcards: generation strategies, inheritance strategies, DDL-only attributes.
- **Sources:** PDF Hib p7–11; R:jpa §A (A6, A30), §B (H-A1–A6, H-L7, H-O5), §C4, §C6. NEW research: partial (inheritance, enums, converters). Consult: Hibernate ORM 7.4 User Guide (inheritance, basic types, converters); Jakarta Persistence 3.2 spec §2.12 (inheritance) and §3.9 (converters).

### 12.3 Persistence context & entity lifecycle: states, flush, dirty checking · C · ~30 min
- **Prereqs:** 12.2
- **Objectives:** Name the four entity states and the legal transitions with the exception for each illegal one · Predict when SQL is emitted (flush timing and ActionQueue order) · Explain dirty checking and the identity guarantee · Use `merge` correctly
- **Key ideas:**
  - States: new/transient, managed, detached, removed. A removed entity is still in the persistence context, scheduled for DELETE [R:jpa §C2].
  - JPA rules: `persist(detached)` → `EntityExistsException`; `remove(detached)` → `IllegalArgumentException` (Hibernate is lenient unless in JPA-compliance mode); `merge` returns a managed **copy**; `refresh` only on managed [R:jpa §C2, §D1].
  - At most one managed instance per identity per session, so two `find` calls return `==` objects [R:jpa §C2].
  - Only `find`/`getReference` consult the persistence context first; queries always run SQL, then resolve rows against it [R:jpa §C2].
  - FlushMode AUTO flushes before commit and before overlapping JPQL; EntityManager native queries always flush [R:jpa §C2].
  - Flush order: inserts → updates → collection ops → deletes, so `remove(old); persist(new)` emits INSERT before DELETE [R:jpa §C2].
  - Database transactions are never optional; a Session is never thread-safe [R:jpa B H-I2, §C2].
- **Worked example:** the R:jpa §C2 code: `persist(p)` → managed; `setPrice` → one UPDATE folded into the INSERT at flush; after the transaction `p` is detached; `merge(detached)` → SELECT + copy, `m != detached`; `remove(p)` → DELETE at commit. Gotcha: `sku` is UNIQUE; `remove(oldItem); persist(newItem with same sku)` in one transaction → INSERT runs first → unique violation. Fix: `flush()` after the remove.
- **Interactive:** **W2 StateMachine "entity lifecycle"** (catalogue) with Legacy/Modern toggle. Clicking an operation shows the legal transition or the exact exception; `merge` spawns a second object card. Side panels: the identity map and a queued-SQL list that empties at flush in ActionQueue order [R:jpa §C2 idea]. Learners discover that `merge` never attaches the argument.
- **Common mistakes:** transient → persistent via `update`/`lock` [PDF Hib p4–5, H-L1] · "delete removes from DB immediately" [PDF Hib p5, H-L2] · three inconsistent "removed" definitions [PDF Hib p5, p7, p15, H-L3] · reattach via `refresh`/`load` [PDF Hib p5, p7, H-L6] · "L1 is checked before a query" [PDF Hib p19, H-C1].
- **Legacy callout:** reattach operations (`update`, `lock(detached)`, `refresh(detached)`) removed or disallowed in 7.0 [R:jpa A17].
- **Go deeper:** bytecode-enhanced dirty tracking · FlushMode COMMIT/MANUAL for read-mostly units · `CacheMode.REFRESH_SESSION` in 7.4 [R:jpa §C2].
- **Interview angle:** "Why can a JPQL SELECT cause an INSERT?" (AUTO flush) · "What does `merge` return and why?"
- **Practice set:** 10 items (transition legality, exception names, SQL timing; scenario: a unique-key swap fails only in production). Exercises: *Predict the SQL log* (a 10-line unit of work); *Fix the merge bug* (code that keeps using the detached instance). Flashcards: states, transition rules, flush triggers, flush order.
- **Sources:** PDF Hib p4–7, p15, p19; R:jpa §A (A13–A17), §B (H-L1–L9, H-I1–I2, H-C1), §C2, §D1, §E1–E2. NEW research: no.

### 12.4 Associations: owning side, mappedBy, cascade vs orphanRemoval, collection pitfalls · C · ~30 min
- **Prereqs:** 12.3, 1.4
- **Objectives:** Identify the owning side of each association and predict the FK writes · Keep bidirectional associations in sync with helper methods · Choose cascade types and orphanRemoval safely · Implement entity equals/hashCode that survives persist and proxies
- **Key ideas:**
  - The owning side drives FK updates. In 1:N/N:1 the many side must own; `mappedBy` marks the inverse [R:jpa §C4].
  - Developers must keep both in-memory sides consistent; sync helpers are effectively mandatory [R:jpa §C4].
  - `cascade=REMOVE` belongs only on OneToOne/OneToMany; for N:M use PERSIST + MERGE [R:jpa §C4].
  - `orphanRemoval` deletes a child removed from the collection at flush; REMOVE cascades the parent's removal [R:jpa §C4, B H-R2].
  - `@ManyToMany` with `List` deletes all join rows and reinserts; use `Set` [R:jpa §C4].
  - equals/hashCode: business key, or id-if-non-null with a constant hashCode; avoid Lombok `@Data` on entities [R:jpa §C4].
- **Worked example:** `Department` (inverse, `mappedBy = "department"`) / `Employee` (owning `@ManyToOne(fetch = LAZY)` with `department_id`). Code A: `dept.getEmployees().add(e)` only → flush inserts `employee.department_id = NULL` (or violates NOT NULL). Code B: `dept.addEmployee(e)` sets both sides → correct FK. `dept.removeEmployee(e)` with orphanRemoval → DELETE of that employee at flush. `CascadeType.ALL` on `Employee.department` → removing one employee deletes the shared department.
- **Interactive:** **W3 Simulator "owning vs inverse sandbox".** Toggles "set employee.department" and "add to department.employees", then Flush shows the generated SQL and the FK cell value. Tab 2 "cascade propagator": a parent/child/peer graph where choosing cascade types and pressing remove shows what gets deleted, with a warning on REMOVE over N:M [R:jpa §C4 idea].
- **Common mistakes:** "save only the owning side (Department)" [PDF Hib p13, H-R1] · REMOVE "removes orphaned records" [PDF Hib p13, H-R2] · cascade list with no warnings [PDF Hib p13, H-R3] · `Set<Employee>` with no equals/hashCode [PDF Hib p12, H-R5].
- **Legacy callout:** Hibernate `CascadeType.SAVE_UPDATE`/`DELETE` removed in 7.0; `@Cascade` fully deprecated [R:jpa A18].
- **Go deeper:** join entity for N:M with extra columns · unidirectional `@OneToMany` join-table SQL (to research, R:jpa §E5) · constant hashCode cost [R:jpa §C4].
- **Interview angle:** "Why is the many side the owner?" (the FK lives in the child table) · "Two new entities are equal in a HashSet before persist. Why?"
- **Practice set:** 10 items (owning side identification, SQL after flush, cascade outcomes; scenario: deleting a tag deleted 300 articles). Exercises: *Write the helpers*; *Fix equals/hashCode* (Lombok `@Data` entity → proxy-safe version). Flashcards: mappedBy, cascade vs orphanRemoval, Set vs List for N:M.
- **Sources:** PDF Hib p11–15; PDF Code p32–33 (mutable keys in HashSet); R:jpa §A18, §B (H-R1–R5), §C4. NEW research: no.

### 12.5 Fetching & N+1 · C · ~30 min
- **Prereqs:** 12.4
- **Objectives:** State the JPA fetch defaults and why EAGER is a trap · Detect N+1 with statement counts · Fix N+1 with JOIN FETCH, entity graphs, batch fetching or DTO projections and compare their cost · Prevent `LazyInitializationException` without OSIV
- **Key ideas:**
  - Defaults: `@ManyToOne`/`@OneToOne` EAGER; `@OneToMany`/`@ManyToMany` LAZY [R:jpa §C5, B H-A5].
  - EAGER cannot be overridden per query; a JPQL query that does not JOIN FETCH an EAGER association triggers secondary selects (N+1) [R:jpa §C5].
  - Make everything LAZY and fetch per use case: JOIN FETCH, `@EntityGraph`, `@BatchSize`/batch fetching, DTO projection [R:jpa §C5].
  - JOIN FETCH at most one collection (Cartesian product); Hibernate 6+ de-duplicates parents in memory [R:jpa §C5].
  - N+1 hides from slow-query logs; assert statement counts in tests [R:jpa §C5].
  - `LazyInitializationException`: fetch what you need before the persistence context closes; do not "fix" with EAGER, OSIV or `enable_lazy_load_no_trans` [R:jpa §C5].
- **Worked example:** 10 departments, 5 employees each. `findAll()` then `d.getEmployees().size()` in a loop → 1 + 10 = 11 queries. `join fetch d.employees` → 1 query, 50 joined rows. `@BatchSize(size = 5)` → 1 + ⌈10/5⌉ = 3 queries. DTO `select new DeptSummary(d.name, count(e)) … group by d.name` → 1 query, 10 rows, nothing managed. With 100 departments, the naive version runs 101 queries.
- **Interactive:** **W3 Simulator "N+1 counter"** (catalogue). Slider N (departments) and batch size; modes naive LAZY, EAGER without fetch, JOIN FETCH, @EntityGraph, @BatchSize, DTO. Shows the SQL log, query count and a bar for rows transferred [R:jpa §C5 idea]. Learners discover that JOIN FETCH minimizes queries but not bytes.
- **Common mistakes:** omitting the EAGER defaults [PDF Hib p8, H-A5] · `emp.getDepartment().getName()` after a plain JOIN (not JOIN FETCH) [PDF Hib p17, phase1 §4e] · fetch-joining two bags · fixing lazy errors with OSIV.
- **Legacy callout:** "add `distinct` to fetch-join queries" is unnecessary for parent de-duplication since Hibernate 6 [R:jpa §C5].
- **Go deeper:** subselect fetching · `hibernate.default_batch_fetch_size` (property name to verify in 7.x, R:jpa §E5) · JPA 4.0 LAZY-by-default to-one (pre-GA) [R:jpa A7].
- **Interview angle:** "Why does an EAGER `@ManyToOne` still cause N+1 in JPQL?" · "Compare JOIN FETCH, batch fetching and DTOs for a list page."
- **Practice set:** 10 items (count queries for given code, defaults, fix choice; scenario: an endpoint is fast in dev with 3 rows and slow in prod with 3,000). Exercises: *Count the queries* (4 snippets); *Write a statement-count test*. Flashcards: fetch defaults, fixes and their costs.
- **Sources:** PDF Hib p8, p17; R:jpa §B (H-A5), §C5, §E5. NEW research: no.

### 12.6 Querying: JPQL/HQL, Criteria, native SQL, pagination pitfalls · C · ~25 min
- **Prereqs:** 12.3, 10.2, 10.3 recommended
- **Objectives:** Use the typed Hibernate 6+/7 query API correctly · Build dynamic queries with JPA Criteria and the static metamodel · Know when bulk DML leaves the persistence context stale · Paginate safely (ORDER BY, collection fetch, keyset)
- **Key ideas:**
  - `createSelectionQuery(hql, R.class)` → `SelectionQuery<R>`; `createMutationQuery(hql)` → `MutationQuery`; `Query<R>` extends both. Untyped `createQuery(String)` is deprecated [R:jpa §C7].
  - Bulk update/delete returns a row count, bypasses the persistence context and does not bump versions unless `update versioned` [R:jpa §C7].
  - Criteria is type-safe only with the static metamodel (`Product_.price`), not `root.get("price")` [R:jpa B H-Q6].
  - Native SQL: only positional parameters are portable [R:jpa B H-Q3].
  - Collection fetch + limit: before 7.4 Hibernate paginated in memory; since 7.4 the limit is applied in SQL on most DBs [R:jpa A23].
  - JPA 3.2 adds `getSingleResultOrNull()` and union/intersect/except [R:jpa §C1, §C7].
- **Worked example:** PDF p16: `Query query = session.createMutationQuery(hql)` does not compile → `MutationQuery q = …`. Bulk: `update versioned Product set price = price * 1.1 where category = :c` returns 37 (rows); a `Product` already loaded in the session still shows the old price until `refresh`/`clear`. Pagination: `order by p.price` alone with many equal prices → rows repeat across pages; add `, p.id`.
- **Interactive:** **W6 CodeCompare "query gallery".** Five PDF snippets (p16 MutationQuery assignment, p16 "entities modified", p18 named native parameter, p19 `(Double) result[1]`, p22 legacy Criteria) → fixed versions with the reason and the compile/runtime error. Secondary **W8 TableViz:** OFFSET vs keyset pages over a 30-row table with ties, showing duplicates and skips.
- **Common mistakes:** `Query q = createMutationQuery(...)` [PDF Hib p16–17, H-Q1] · bulk update returns "entities modified" [PDF Hib p16, H-Q2] · "type-safe" Criteria with string paths [PDF Hib p22–23, H-Q6] · `(Double)` cast on a DECIMAL column [PDF Hib p19, H-Q4].
- **Legacy callout:** `org.hibernate.Criteria` / `Restrictions` removed in 6.0 [PDF Hib p22, H-Q5]; untyped query creation deprecated [R:jpa A22].
- **Go deeper:** two-query pagination (ids page, then fetch) vs the 7.4 behaviour · when to drop to native SQL (window functions).
- **Interview angle:** "Why do Spring Data `@Modifying` queries often need `clearAutomatically = true`?" [R:jpa §C7]
- **Practice set:** 8 items (API return types, bulk semantics, pagination; scenario: a price change is invisible in the same request). Exercises: *Dynamic search with Criteria + metamodel*; *Fix the paginated query*. Flashcards: query API types, bulk DML caveats.
- **Sources:** PDF Hib p15–19, p22–23; R:jpa §A (A20, A22, A23), §B (H-Q1–Q6), §C7. NEW research: no.

### 12.7 Caching: persistence context, second-level & query cache · S · ~25 min
- **Prereqs:** 12.3
- **Objectives:** Trace a lookup through L1, L2 and the DB · Configure L2 with JCache and choose a concurrency strategy · Explain query-cache invalidation and its N+1 risk · Decide when L2 is the wrong tool
- **Key ideas:**
  - L1 is per session and always on; `StatelessSession` has none [R:jpa B H-C2].
  - L2 is SessionFactory-scoped, stores dehydrated entries, and caches nothing by default (`ENABLE_SELECTIVE`) [R:jpa §C3].
  - Strategies: READ_ONLY (update throws), NONSTRICT_READ_WRITE (stale reads possible), READ_WRITE (soft locks, good default), TRANSACTIONAL (JTA) [R:jpa §C3].
  - The query cache is off by default, caches ids, and needs the entities cached too or N+1 follows; it invalidates per table [R:jpa §C3].
  - Bulk HQL bypasses the persistence context [R:jpa §C3].
  - L2 sits outside DB locking/MVCC; tune the DB first [R:jpa §C3].
  - hibernate-jcache must match the core version; built-in integrations are JCache and Infinispan [R:jpa A24, B H-C3].
- **Worked example:** session 1: `find(Product, 1)` twice → 1 SELECT, `==` instances (L1). Session 2: `find(Product, 1)` → L2 hit, 0 SELECTs (if `@Cacheable` + READ_WRITE). Bulk `update Product set price = …` → region invalidated → next find is a SELECT. Query cache on `from Product where category = :c` with entities not cached → 1 + N SELECTs on a hit.
- **Interactive:** **W3 Simulator "L1/L2/DB request path".** Two sessions, a region box and the DB. Toggles: strategy (READ_ONLY shows an exception on update), query cache on/off, bulk update (region invalidated), second app node with local-only cache (stale). An SQL counter per scenario [R:jpa §C3 idea].
- **Common mistakes:** hibernate-jcache `6.0.0.Alpha7` next to core 6.4.4 [PDF Hib p20–21, H-C3] · "EHCache integration" label [PDF Hib p20, H-C4] · READ_ONLY on bulk-updated Product [PDF Hib p21 vs p16, H-C5] · L1 "checked before a query" [PDF Hib p19, H-C1].
- **Legacy callout:** the `hibernate-ehcache` module ended at 6.0.0.Alpha7 (2021) [R:jpa A24].
- **Go deeper:** timestamps-based query-cache invalidation · L2 vs Redis aggregate caching (link 14.6) [R:jpa §C3].
- **Interview angle (senior):** "When would you enable Hibernate L2 and when would you cache DTOs in Redis instead?"
- **Practice set:** 8 items (count SELECTs, strategy choice; scenario: two pods show different prices after an admin edit). Exercises: *Configure L2* (Boot properties + annotations); *Why is this cached query slow?* Flashcards: strategies, defaults, invalidation.
- **Sources:** PDF Hib p19–22; R:jpa §A (A24, A32), §B (H-C1–C6), §C3, §E4. NEW research: no (Ehcache `jakarta` classifier to verify, R:jpa §C3).

### 12.8 Concurrency control: @Version optimistic locking, pessimistic lock modes · C · ~25 min
- **Prereqs:** 12.3, 10.7
- **Objectives:** Add optimistic locking with `@Version` and handle the conflict · Choose a pessimistic lock mode with a timeout · Place retries correctly (outside the transaction) · Explain which anomaly each approach prevents
- **Key ideas:**
  - `@Version` types: int/Integer, short, long, Timestamp; JPA 3.2 adds `LocalDateTime`/`Instant` [R:jpa §C8].
  - A version conflict throws `OptimisticLockException` (Spring translation to `ObjectOptimisticLockingFailureException` is ASSUME) [R:jpa §C8].
  - Lock modes: OPTIMISTIC, OPTIMISTIC_FORCE_INCREMENT, PESSIMISTIC_READ (shared), PESSIMISTIC_WRITE (`SELECT … FOR UPDATE`); lock timeout 0 = NOWAIT, -2 = SKIP LOCKED [R:jpa §C8].
  - Lock modes other than NONE require a transaction [R:jpa §C8].
  - Bulk HQL skips the version unless `update versioned` [R:jpa §C7].
  - Hibernate 7 deprecates `LockOptions` in favour of `LockMode`/`Timeout` options [R:jpa §C8].
- **Worked example:** `Account(balance = 100, version = 1)`. A and B both load it. A withdraws 30 → `UPDATE … SET balance = 70, version = 2 WHERE id = ? AND version = 1` → 1 row. B withdraws 50 from its stale 100 → no `@Version`: balance = 50 (A's withdrawal lost); with `@Version`: 0 rows updated → `OptimisticLockException`, retry reads 70 → 20. With PESSIMISTIC_WRITE: B blocks on `FOR UPDATE` until A commits, then reads 70 → 20.
- **Interactive:** **W3 Simulator "two-user timeline".** Users A and B edit the same row; toggle none / @Version / PESSIMISTIC_WRITE / PESSIMISTIC_WRITE + NOWAIT. Step through reads and writes; outcomes: lost update, exception + retry, blocking, immediate failure [R:jpa §C8 idea].
- **Common mistakes:** retry inside the failed transaction (the session must be discarded) · primitive `@Version` with Spring Data's new-entity detection [R:jpa §C8, §C9] · pessimistic locks held across user think-time · expecting bulk updates to bump versions.
- **Legacy callout:** `LockOptions` deprecated in 7.0; `session.lock(detached)` reattachment removed [R:jpa A17, §C8].
- **Go deeper:** OPTIMISTIC_FORCE_INCREMENT for aggregate roots · SKIP LOCKED via JPA (link 10.7).
- **Interview angle (senior):** "Two admins edit the same product in a web form 5 minutes apart. Design the API and persistence so neither silently overwrites the other." (version in the payload, `If-Match`/412; link 14.3)
- **Practice set:** 8 items (SQL with version predicate, exception names, lock mode → SQL; scenario: inventory goes negative under load). Exercises: *Add optimistic locking + retry* (service with `@Retryable` outside `@Transactional`, link 13.5). Flashcards: lock modes, timeout hints, where to retry.
- **Sources:** PDF Java p52; R:jpa §C7, §C8, §C9, §E5. NEW research: no (verify `Timeout` factory name and `@Lock`, R:jpa §E5).

### 12.9 Spring Data JPA: repositories, derived queries, @Query, projections, specifications, auditing · C · ~30 min
- **Prereqs:** 12.6; 13.1 recommended (see open questions)
- **Objectives:** Predict the SQL behind `save`, derived deletes and paging calls · Choose between derived queries, `@Query`, `@NativeQuery`, projections and specifications · Use `@Modifying` safely · Know which repository methods are transactional
- **Key ideas:**
  - `save()` calls `persist` if the entity is new, otherwise `merge`; "new" = null non-primitive `@Version`, else null id. Assigned ids always merge (fix with `Persistable`); always use the return value [R:jpa §C9].
  - CRUD methods are transactional (`readOnly = true` for reads); declared query methods get no transaction config; an outer service transaction governs [R:jpa §C9].
  - Derived `deleteBy…` loads then removes each entity; `@Modifying @Query delete` is one statement [R:jpa §C9].
  - `@Modifying` does not clear the persistence context unless `clearAutomatically = true` [R:jpa §C9].
  - Closed interface projections and records allow optimized queries; open (SpEL) projections do not [R:jpa §C9].
  - 4.x: derived queries use JPQL, AOT repositories on by default, `PredicateSpecification` [R:jpa A28].
  - Slice skips the count query; Page runs it [R:jpa §C9]. Auditing (`@CreatedDate`, `@EnableJpaAuditing`) (to research).
- **Worked example:** `repo.save(new Customer(…))` with generated id → INSERT. `repo.save(customerWithAssignedUuid)` → SELECT then INSERT (merge). `repo.deleteByStatus(DORMANT)` with 1,000 matches → 1 SELECT + 1,000 DELETEs, callbacks fire; `@Modifying @Query("delete from Customer c where c.status = :s")` → 1 DELETE. `findByLastname(…, PageRequest.of(0, 20))` returning `Page` → 2 queries; returning `Slice` → 1 query fetching 21 rows.
- **Interactive:** **W8 TableViz "what SQL does this call run?".** Pick a call (save new / save existing / save assigned id / derived delete / @Modifying delete / Page / Slice / projection); reveal the statement list step by step with a short explanation [R:jpa §C9 idea].
- **Common mistakes:** `@Repository` on a Spring Data interface (redundant) [PDF Spring p19] · ignoring `save()`'s return value · assigned UUID ids → SELECT-before-INSERT · `findAll()` on large tables · `saveAndFlush` everywhere.
- **Legacy callout:** `getOne`/`getById` → `getReferenceById`; `deleteInBatch` → `deleteAllInBatch` [R:jpa A29]; `Specification` → `PredicateSpecification` as the recommended entry point.
- **Go deeper:** AOT repositories and native images [R:jpa §C9] · query by example · scroll API (link 10.3).
- **Interview angle:** "What SQL does `save(detached)` emit, and why can it be slower than you expect?"
- **Practice set:** 10 items (SQL per call, transactional defaults, Page vs Slice; scenario: a nightly purge takes 40 minutes). Exercises: *Repository design* (5 requirements → method signatures); *Make assigned ids insert directly* (`Persistable`). Flashcards: save semantics, query styles, projection types.
- **Sources:** PDF Spring p19; R:jpa §A (A28, A29), §B (Spring p19), §C9. NEW research: partial (auditing). Consult: Spring Data JPA 4.2 reference "Auditing".

### 12.10 Spring transactions: @Transactional internals, propagation, isolation, rollback rules, self-invocation · C · ~35 min
- **Prereqs:** 13.4 (proxies), 10.6; 12.3
- **Objectives:** Explain how the proxy starts, joins and commits transactions · Predict outcomes for each propagation mode, including `UnexpectedRollbackException` · Apply rollback rules for checked exceptions · Avoid self-invocation and pool deadlocks
- **Key ideas:**
  - Proxy-based: only external calls through the proxy are intercepted; self-invocation is not transactional [R:jpa §C10].
  - Since 6.0, CGLIB proxies cover protected and package-private methods; interface proxies still need public methods [R:jpa A27].
  - Defaults: REQUIRED, isolation DEFAULT, rollback on RuntimeException/Error only; `rollbackFor` or global `rollbackOn = ALL_EXCEPTIONS` (6.2+) [R:jpa A26, §C10].
  - REQUIRED: an inner rollback-only mark dooms the outer transaction → `UnexpectedRollbackException` at commit [R:jpa §C10].
  - REQUIRES_NEW suspends and takes a second connection; NESTED uses savepoints (JPA needs `nestedTransactionAllowed`) [R:jpa §C10].
  - Isolation, timeout and readOnly apply only where a new transaction starts [R:jpa §C10].
  - `readOnly` with Hibernate: FlushMode MANUAL, read-only session, read-only connection hint; not enforced by itself [R:jpa §C10].
- **Worked example:** `OrderService.place()` (REQUIRED) calls `inventory.reserve()` (REQUIRED) which throws `OutOfStock` (runtime); `place()` catches it and continues → commit fails with `UnexpectedRollbackException`. Change `reserve` to REQUIRES_NEW → its own transaction rolls back, the outer commits. `AuditService.record()` REQUIRES_NEW with a pool of size 1 and one request in flight → the outer holds the only connection, inner waits forever (deadlock). Self-invocation: `this.record(…)` inside `OrderService` → no new transaction.
- **Interactive:** **W3 Simulator "propagation lab"** (catalogue). Outer and inner calls with propagation dropdowns, "inner throws / outer catches" and "checked vs runtime" toggles, a self-invocation toggle and a pool-size slider. Shows physical transactions as lanes, connections taken, savepoints and the final commit/rollback or exception [R:jpa §C10 idea].
- **Common mistakes:** transactions module described in one sentence / as an AOP example only [PDF Spring p9, p21] · `@Transactional` on private methods or called internally · expecting checked exceptions to roll back · HTTP calls inside transactions · writing in an AFTER_COMMIT listener without REQUIRES_NEW.
- **Legacy callout:** before Spring 6.0 only public methods were transactional with class proxies [R:jpa A27].
- **Go deeper:** logical vs physical transactions · `TransactionTemplate` · `validateExistingTransaction` · outbox vs `@TransactionalEventListener` (link 16.3).
- **Interview angle (senior):** "Why can REQUIRES_NEW deadlock the pool?" · "NESTED vs REQUIRES_NEW: what happens to the outer transaction's view of inner writes?"
- **Practice set:** 10 items (propagation outcomes, rollback rules; scenario: audit rows disappear when orders fail, or vice versa). Exercises: *Propagation puzzles* (6 configurations → final DB state); *Fix the self-invocation* (move to another bean). Flashcards: propagation modes, defaults, readOnly effects.
- **Sources:** PDF Spring p8–9, p21; R:jpa §A (A26, A27), §C10, §D10. NEW research: no.

### 12.11 ORM performance: batching, StatelessSession, open-in-view, serialization cycles · S · ~30 min
- **Prereqs:** 12.5, 12.10, 10.10
- **Objectives:** Configure JDBC batching and bulk loads that do not exhaust memory · Choose StatelessSession or bulk DML for large jobs · Quantify OSIV's effect on connection usage and turn it off safely · Return DTOs instead of entities to avoid serialization cycles and lazy-loading surprises
- **Key ideas:**
  - Batching is off until `hibernate.jdbc.batch_size` is set (10–50); consider `order_inserts`/`order_updates`; `flush()` + `clear()` periodically [R:jpa §C6].
  - IDENTITY disables insert batching [R:jpa §C6].
  - StatelessSession: no persistence context, no dirty checking, no cascades; in 7.0 `batch_size` has no effect on it, use `insertMultiple` [R:jpa §C6].
  - `spring.jpa.open-in-view` is still **on by default** for servlet apps (warns when unset); turning it off by default was declined for Boot 4 [R:jpa A25].
  - OSIV holds a connection for the whole request and lazy loads during rendering [R:jpa §C5].
  - Jackson on entities: infinite recursion (StackOverflowError), lazy-loading outside a session; Lombok `@Data` on entities is a pitfall [R:jpa B H-Y1–Y3].
- **Worked example:** import 10,000 orders. IDENTITY: 10,000 single-row INSERT round trips. SEQUENCE(allocationSize 50) + `batch_size = 50`: ~200 sequence calls + 200 batches; `flush(); clear();` every 50 keeps memory flat. Or `sf.inStatelessTransaction(ss -> ss.insertMultiple(orders))`. OSIV: request 300 ms of which 20 ms is DB work; at 100 req/s, OSIV holds ~30 connections busy (100 × 0.3) vs ~2 (100 × 0.02) without it (Little's law, illustrative).
- **Interactive:** **W5 Calculator "bulk & OSIV".** Tab 1: entities, batch size, id strategy, allocation size → round trips and statements. Tab 2: rps, request time, DB time, OSIV on/off → connections held vs pool size, with a "pool exhausted" warning. Secondary **W6 CodeCompare:** PDF p24–25 `User`/`Post` cycle with `@Data` → DTO record solution.
- **Common mistakes:** "memory exhaustion" for recursion (it is StackOverflowError) [PDF Hib p24, H-Y1] · `@Data` + `@ToString.Exclude` as the fix [PDF Hib p25, H-Y2] · 100k entities in one session without `clear()` · leaving OSIV on and "fixing" lazy errors with it.
- **Legacy callout:** `hibernate.jdbc.batch_size` no longer affects StatelessSession in 7.0; Boot 4 uses Jackson 3 (`tools.jackson`) but `com.fasterxml.jackson.annotation` stays [R:jpa A25, §B H-U11].
- **Go deeper:** `reWriteBatchedInserts` / `rewriteBatchedStatements` driver flags (to research) · statement-count assertions in tests.
- **Interview angle (senior):** "The app runs out of DB connections at 200 rps but the DB is at 20% CPU. What do you check first?" (OSIV, REQUIRES_NEW, slow external calls inside transactions)
- **Practice set:** 8 items (round-trip arithmetic, OSIV default, StatelessSession features; scenario: pool exhaustion under load). Exercises: *Tune a bulk import*; *Turn off OSIV safely* (find and fix the lazy loads it was hiding). Flashcards: batching settings, StatelessSession traits, OSIV facts.
- **Sources:** PDF Hib p23–25; R:jpa §A (A25), §B (H-Y1–Y4, H-U11), §C5, §C6. NEW research: no.

---

## M13 Spring core

### 13.1 IoC & dependency injection · C · ~25 min
- **Prereqs:** 1.3, 7.1
- **Objectives:** Explain IoC and why ApplicationContext is the default over BeanFactory · Use constructor injection and justify it · Predict autowiring resolution with several candidates · Fix `NoUniqueBeanDefinitionException` four ways
- **Key ideas:**
  - Use `ApplicationContext` unless you have a good reason; a plain BeanFactory does not auto-register BeanPostProcessors (so no auto-proxying) [R:spring B1, §C2].
  - Constructor injection gives immutability and non-null required dependencies; setters are for optional ones [R:spring §C2].
  - `@Autowired` is implicit on a single constructor [R:spring B1].
  - Resolution: type → qualifiers (bean name is the default qualifier) → `@Primary`/`@Fallback` (6.2+) → parameter name (needs `-parameters`) → self-injection last [R:spring §C2].
  - `@Resource` is the by-name mechanism; `@Qualifier` is not a unique id [R:spring B1].
  - A Spring singleton is one instance per container per definition, not the GoF Singleton [R:spring B1].
- **Worked example:** `Car(Engine engine)` with `GasEngine` and `ElectricEngine` both `@Component` [PDF Spring p1–2] → `NoUniqueBeanDefinitionException`. Fix 1: `@Primary` on GasEngine. Fix 2: `@Qualifier("electricEngine")` on the parameter. Fix 3: `@Fallback` on ElectricEngine (GasEngine wins). Fix 4: name the parameter `gasEngine` and compile with `-parameters`. Field-injected version → unit test needs reflection or a container; constructor version → `new Car(new FakeEngine())`.
- **Interactive:** **W7 DecisionTree "autowiring resolver".** The learner configures candidates (types, `@Primary`, `@Fallback`, qualifiers, parameter name, `-parameters` on/off) and walks the resolution steps; the result is the injected bean or the exact exception with the step that failed.
- **Common mistakes:** BeanFactory "ideal for memory-constrained environments" [PDF Spring p1] · ApplicationContext "adds AOP" [PDF Spring p1] · byName ↔ `@Qualifier` mapping [PDF Spring p12] · `@Component` = singleton pattern [PDF Spring p16] · XML examples that do not match the class [PDF Spring p3–5].
- **Legacy callout:** XML `<bean>` wiring still works in Framework 7 (only `<mvc:*>` and `<lang:*>` namespaces are deprecated); field injection is legacy style [R:spring B1].
- **Go deeper:** `BeanDefinition` and BeanFactoryPostProcessor phase · `ObjectProvider` for optional dependencies.
- **Interview angle:** "Why constructor injection?" · "Two beans of the same type: list every way Spring can pick one."
- **Practice set:** 8 items (resolution outcome for 4 configurations, exception names; scenario: adding a library bean breaks startup). Exercises: *Refactor field to constructor injection* with a plain unit test. Flashcards: resolution order, injection styles, BeanFactory vs ApplicationContext.
- **Sources:** PDF Spring p1–8, p12–13, p16; R:spring §B1, §C2, §E. NEW research: no.

### 13.2 Configuration: @Configuration/@Bean, component scan, profiles, @Conditional, properties, @ConfigurationProperties, SpEL · C · ~25 min
- **Prereqs:** 13.1
- **Objectives:** Choose `@Component` vs `@Bean` and full vs lite configuration mode · Bind grouped properties with `@ConfigurationProperties` · Activate beans with profiles and conditions · Use `${…}` vs `#{…}` correctly
- **Key ideas:**
  - `@Configuration` full mode (default) CGLIB-subclasses the class so inter-`@Bean` calls return the container singleton; lite mode (`proxyBeanMethods = false` or `@Component`) does not [R:spring §C2].
  - Boot's own auto-configs use `proxyBeanMethods = false`; pass dependencies as method parameters [R:spring §C2].
  - `${…}` resolves placeholders; `#{…}` evaluates SpEL; SpEL queries and manipulates object graphs at runtime (not user I/O) [R:spring §C2, B1].
  - `@Value` into `List<String>` from CSV gives a 1-element list in plain Spring without a ConversionService; Boot installs one [R:spring B1, §C3].
  - `@Value("#{${my.map}}")` needs a SpEL map literal property [R:spring B1].
  - `@ConfigurationProperties` gives typed, validated, relaxed binding; `@Value` suits one-offs [R:spring §C3].
  - Profiles and `@Conditional` details (to research: `@Profile` expressions, custom `Condition`).
- **Worked example:** `@Configuration(proxyBeanMethods = false) class AppConfig { @Bean Clock clock() {…} @Bean Billing billing() { return new Billing(clock()); } @Bean Audit audit() { return new Audit(clock()); } }` → three different `Clock` instances. Full mode → one. Fix in lite mode: `@Bean Billing billing(Clock clock)`. Second: `app.servers=a,b,c` with `@Value("${app.servers}") List<String>` → plain Spring `["a,b,c"]` (size 1), Boot `["a","b","c"]`. Third: `@ConfigurationProperties("payment") record PaymentProps(Duration timeout, URI url)`.
- **Interactive:** **W6 CodeCompare "configuration traps".** Four snippets: lite-mode `@Bean` call, CSV `@Value` in plain Spring, SpEL map without a map literal, curly quotes from the PDF. Each reveals the observed behaviour (from Phase 2 experiments E1/E2) and the fix.
- **Common mistakes:** SpEL "communicates between user and application" [PDF Spring p9] · `@Value` List assumption [PDF Spring p17] · map SpEL without the literal [PDF Spring p17] · curly quotes in `@Qualifier`/`@Value` [PDF Spring p13, p18] · misspelled `JavaCofiguration` class [PDF Spring p11].
- **Legacy callout:** XML `<context:annotation-config/>`/`<context:component-scan/>` [PDF Spring p11–12] → `@ComponentScan`/`@SpringBootApplication`.
- **Go deeper:** SpEL evaluation limit (10,000 operations since 7.0.8) [R:spring §C2] · `BeanRegistrar` (Framework 7) [R:spring §C1].
- **Interview angle:** "What does `proxyBeanMethods = false` change, and why does Boot use it?"
- **Practice set:** 8 items (instance counts in full vs lite, placeholder vs SpEL, binding results; scenario: a config value works in Boot tests but not in a plain-Spring module). Exercises: *Convert `@Value` sprawl to a `@ConfigurationProperties` record with validation*. Flashcards: full vs lite, `${}` vs `#{}`, property binding.
- **Sources:** PDF Spring p9, p11–18; R:spring §B1, §C1–C3. NEW research: partial (profiles/conditions detail). Consult: Spring Framework 7.1 reference "Environment Abstraction" and "@Conditional"; Spring Boot 4.2 reference "Type-safe Configuration Properties".

### 13.3 Bean scopes & lifecycle; BeanPostProcessor; circular dependencies · C · ~30 min
- **Prereqs:** 13.1
- **Objectives:** Order the lifecycle callbacks from instantiation to destruction · Explain where BeanPostProcessors and proxies fit · Fix a prototype injected into a singleton · Explain why Boot rejects circular dependencies
- **Key ideas:**
  - Order: instantiate → populate → Aware callbacks → BPP before-init (`@PostConstruct`) → `afterPropertiesSet` → init-method → BPP after-init (auto-proxies created here) → … → `@PreDestroy` → `destroy()` → destroy-method [R:spring §C2, B1].
  - Prototype beans get no destroy callbacks [R:spring §C2].
  - Six scopes: singleton, prototype, request, session, application, websocket [R:spring B1].
  - A prototype injected into a singleton is resolved once; fix with `ObjectProvider`, `@Lookup` or a scoped proxy [R:spring §C2].
  - Constructor cycles → `BeanCurrentlyInCreationException`; Boot forbids all cycles by default (`allow-circular-references=false`) [R:spring §C2, A].
  - `registerShutdownHook()` belongs to the context; Boot registers one by default [R:spring B1].
  - Framework 7 supports only `jakarta.annotation` [R:spring B1].
- **Worked example:** `ReportService` (singleton) with a constructor-injected prototype `ReportBuilder` → `build()` twice returns builders with the same identity hash. Switch to `ObjectProvider<ReportBuilder>` and `getObject()` → two different instances [R:spring §C2 example]. Lifecycle log of a bean implementing everything: `ctor → setX → setBeanName → setApplicationContext → @PostConstruct → afterPropertiesSet → initMethod` … on close `@PreDestroy → destroy → destroyMethod`. `A(B)` + `B(A)` → startup fails with the cycle reported.
- **Interactive:** **W1 Stepper "bean lifecycle"** (catalogue). Frames per phase with the callback firing. Toggles: scope singleton/prototype (prototype skips destroy), "AOP on" (shows the proxy wrapping at BPP after-init, so `@PostConstruct` ran on the raw target), circular dependency (shows the failure point).
- **Common mistakes:** `registerShutdownHook` "on bean object" [PDF Spring p11] · globalSession as a current scope [PDF Spring p15] · "add jakarta.annotation-api manually" in Boot [PDF Spring p10–11] · expecting `@PreDestroy` on prototypes · mutable state in singletons.
- **Legacy callout:** `globalSession` scope removed with Portlet support in 5.0; `javax.annotation.PostConstruct` removed from the JDK (Java 11) and unsupported in Framework 7 [R:spring B1].
- **Go deeper:** `SmartLifecycle` phases (30 s default timeout) [R:spring §C2] · scoped proxies (CGLIB) · BeanFactoryPostProcessor vs BeanPostProcessor.
- **Interview angle:** "Where exactly is the AOP proxy created, and what does that mean for `@PostConstruct`?" · "How do you get a new prototype per call inside a singleton?"
- **Practice set:** 10 items (order callbacks, scope behaviour; scenario: a request-scoped value leaks between users). Exercises: *Lifecycle log prediction*; *Fix the prototype*. Flashcards: callback order, scopes, cycle rules.
- **Sources:** PDF Spring p9–11, p15–16; R:spring §A, §B1, §C2, §E. NEW research: no.

### 13.4 AOP: JDK vs CGLIB proxies, advice, pointcuts, ordering, self-invocation · C · ~30 min
- **Prereqs:** 13.3, 7.3, 2.5
- **Objectives:** Explain how a proxy intercepts calls and why self-invocation bypasses it · Predict JDK vs CGLIB proxy choice in plain Spring and Boot · Write pointcuts with supported designators · Order advice across and within aspects
- **Key ideas:**
  - Core Spring uses a JDK proxy if the bean has interfaces, CGLIB otherwise; **Boot defaults to CGLIB** (`spring.aop.proxy-target-class`) [R:spring §C6, §D1].
  - Framework 7 applies the configured default to all proxy processors and adds `@Proxyable` [R:spring A, §C6].
  - CGLIB cannot proxy final classes or advise final, private or non-visible methods; it delegates to a separate target instance [R:spring §C6, B1].
  - Self-invocation via `this` bypasses advice; fixes: refactor into another bean, inject self, or `AopContext.currentProxy()` (discouraged) [R:spring §C6].
  - Spring AOP supports `execution`, `within`, `this`, `target`, `args`, `@annotation` and friends, plus `bean`; `get`/`set`/`call` throw `IllegalArgumentException` [R:spring §C6].
  - `@Order`: lower runs first in and last out; within an aspect `@Around`, `@Before`, `@After`, `@AfterReturning`, `@AfterThrowing`. `@Around` may call `proceed` zero or more times [R:spring §C6].
  - `@Transactional`, `@Async`, `@Cacheable` and `@Retryable` all rely on these proxies [R:spring §C6].
- **Worked example:** `OrderService.place()` calls `this.audit()`; `audit()` has `@Timed` advice. Calling `place()` from a controller → advice runs on `place` only; `audit` is not timed. Conceptual proxy: `class OrderService$$SpringCGLIB extends OrderService { OrderService target; place() { before(); target.place(); after(); } }` — not `super.place()` [R:spring §C6]. Move `audit()` to `AuditService` → advised. Make `place()` `final` → silently not advised.
- **Interactive:** **W3 Simulator "proxy call path".** A caller, the proxy and the target as boxes; animated calls. Toggles: self-invocation, JDK vs CGLIB (inject by concrete class fails with JDK proxy), final method, target throws (which advice runs). Secondary **W6 CodeCompare:** PDF p25 `super.getUser()` pseudo-proxy vs the delegating version.
- **Common mistakes:** pseudo-proxy calling `super` [PDF Spring p25] · `@Around` = "before and after" only [PDF Spring p22] · `get(...)` pointcut in Spring AOP [PDF Spring p25–26] · AOP described like ".NET attributes" [PDF Spring p9].
- **Legacy callout:** `spring-boot-starter-aop` renamed `spring-boot-starter-aspectj` in Boot 4 [R:spring §C6].
- **Go deeper:** AspectJ CTW/LTW (no self-invocation gap, can advise fields) [R:spring §C6] · `@Proxyable` opt-out.
- **Interview angle (senior):** "Why does `@Transactional` sometimes do nothing?" (self-invocation, private/final, wrong proxy type, bean not managed)
- **Practice set:** 10 items (proxy type per setup, advice order, supported designators; scenario: `@Cacheable` never hits). Exercises: *Write an aspect* (timing advice with a pointcut on `@Timed`); *Find the bypass* (4 snippets). Flashcards: proxy types, designators, advice order.
- **Sources:** PDF Spring p9, p21–26; R:spring §A, §B1, §C6, §D1. NEW research: no.

### 13.5 Events, @Async, scheduling & Spring's built-in resilience · S · ~30 min
- **Prereqs:** 13.4, 12.10, 6.7
- **Objectives:** Publish and consume application events, choosing `@EventListener` vs `@TransactionalEventListener` · Run work asynchronously and on schedules with bounded executors · Use Framework 7 `@Retryable` and `@ConcurrencyLimit` correctly with transactions · Know what does not propagate to async threads
- **Key ideas:**
  - `@TransactionalEventListener` defaults to AFTER_COMMIT and is not invoked without a transaction unless `fallbackExecution = true`; writes in AFTER_COMMIT need REQUIRES_NEW [R:jpa §C10].
  - Framework 7 core: `@Retryable` (default maxRetries 3 → up to 4 invocations, 1 s delay; jitter, multiplier, maxDelay), `@ConcurrencyLimit` (semaphore bulkhead, useful with virtual threads), enabled by `@EnableResilientMethods`; no circuit breaker in core [R:cloud §C9, R:patterns §A].
  - Retry advice wraps **outside** `@Transactional`, so each attempt gets a new transaction [R:patterns §C].
  - Retries need idempotent operations [R:patterns §C].
  - `SecurityContextHolder` uses a ThreadLocal by default; it does not follow work to `@Async` threads without help (ASSUME) [R:cloud §B].
  - `@Async`, `@Scheduled`, default executors and Boot's virtual-thread setting `spring.threads.virtual.enabled` (to research beyond R:conc A22).
- **Worked example:** `place()` (transactional) publishes `OrderPlaced`. `@EventListener sendEmail` runs synchronously inside the transaction → if the commit later fails, the email has already gone. `@TransactionalEventListener sendEmail` → runs only after commit; on rollback, no email. Retry: `@Retryable(includes = IOException.class, maxRetries = 2, delay = 200, multiplier = 2, jitter = 50)` on `callPartner()` → 3 attempts at ~0, ~200, ~400 ms (± jitter). `@ConcurrencyLimit(20)` caps parallel calls even with thousands of virtual threads.
- **Interactive:** **W1 Stepper "event timing".** A transaction timeline with publish point; listener type selector (`@EventListener`, `@TransactionalEventListener` AFTER_COMMIT, + `@Async`); outcome toggle (commit / rollback). Frames show when the listener runs, which thread, and whether its DB writes persist. Tab 2: retry timeline with maxRetries/delay/multiplier/jitter controls showing attempt times.
- **Common mistakes:** side effects in a plain `@EventListener` inside a transaction · writes in AFTER_COMMIT without REQUIRES_NEW · `@Async` self-invocation or on private methods · retrying non-idempotent calls · retry inside `@Transactional` (one doomed transaction).
- **Legacy callout:** the separate Spring Retry project → core `@Retryable` in Framework 7; Netflix Hystrix → Resilience4j [R:cloud A21, R:patterns §A].
- **Go deeper:** outbox pattern vs transactional listeners (link 16.3) · Resilience4j circuit breaker (link 16.5) · context propagation for async (Micrometer, to research).
- **Interview angle (senior):** "Send a confirmation email only if the order commits, survive a crash between commit and send, and don't send twice." (outbox + idempotent consumer)
- **Practice set:** 8 items (listener timing, retry attempt counts, retry vs transaction order; scenario: customers got emails for orders that never existed). Exercises: *Make the email reliable* (transactional listener → outbox sketch); *Configure retry + limit*. Flashcards: listener phases, `@Retryable` defaults, async pitfalls.
- **Sources:** R:jpa §C10; R:cloud §A (A21), §B, §C9; R:patterns §A, §C (retry, bulkhead); R:conc A22. NEW research: partial. Consult: Spring Framework 7.1 reference "Resilience Features", "Task Execution and Scheduling", "Application Events"; Spring Boot 4.2 reference "Task Execution and Scheduling" and virtual threads.

---

## M14 Spring Boot & web APIs

### 14.1 Spring Boot: starters, auto-configuration internals, externalized config precedence · C · ~30 min
- **Prereqs:** 13.2
- **Objectives:** Explain how `@SpringBootApplication` finds and filters auto-configurations · Override exactly one auto-configured bean and read the conditions report · Predict which property source wins · Write a minimal custom auto-configuration
- **Key ideas:**
  - `@SpringBootApplication` = `@SpringBootConfiguration` + `@EnableAutoConfiguration` + `@ComponentScan` [R:spring §C4].
  - Candidates are listed in `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`; each is an `@AutoConfiguration`, never component-scanned [R:spring §C4].
  - Conditions: `@ConditionalOnClass`, `OnMissingBean`, `OnProperty`, `OnWebApplication` …; `OnBean`/`OnMissingBean` are safe only in auto-configs [R:spring §C4].
  - Auto-config backs away when you define your own bean; `--debug` prints the conditions report; exclude with `exclude` or `spring.autoconfigure.exclude` [R:spring §C4].
  - Precedence (low → high): defaults → `@PropertySource` → config files → OS env → system properties → `SPRING_APPLICATION_JSON` → command-line args → test properties [R:spring §C3].
  - Boot 4: one module and starter per technology plus `-test` starters; `spring-boot-starter-web` → `spring-boot-starter-webmvc` [R:spring A, §C1].
- **Worked example:** `server.port=8080` in `application.properties`, `SERVER_PORT=9090` in the environment, `--server.port=7070` on the command line → 7070. Remove the argument → 9090. Custom auto-config: `@AutoConfiguration @ConditionalOnClass(AuditClient.class) class AuditAutoConfiguration { @Bean @ConditionalOnMissingBean AuditClient auditClient(AuditProperties p) {…} }` registered in the `.imports` file. The app defines its own `AuditClient` → the report shows `AuditAutoConfiguration#auditClient: Did not match - @ConditionalOnMissingBean found bean 'auditClient'`.
- **Interactive:** **W3 Simulator "condition evaluator".** Toggles for classpath jars (JDBC driver, webmvc, Jackson), user-defined beans and properties; auto-configs turn green or grey with the matching report line. Secondary tab: **precedence stack**: drop the same key into several layers and watch the winning value change.
- **Common mistakes:** `spring-boot-starter` 3.4.0 called "current stable for late 2025" and pinned without the BOM [PDF Spring p7] · `@ConditionalOnBean` in user configuration · naming a third-party starter `spring-boot-starter-x` · Boot described only by one-line annotation definitions [PDF Spring p18].
- **Legacy callout:** auto-config registration in `spring.factories` → `AutoConfiguration.imports`; `spring-boot-starter-web` renamed; `spring-boot-starter-classic` exists only for transition [R:spring A, §C4].
- **Go deeper:** `ApplicationContextRunner` + `FilteredClassLoader` tests [R:spring §C4] · why Boot 4 split the autoconfigure jar [R:spring §C4].
- **Interview angle:** "How does Boot decide to create a `DataSource`?" · "Prod uses the wrong value: how do you find which source won?" (Actuator `/env` or the precedence list)
- **Practice set:** 8 items (precedence outcomes, condition semantics; scenario: adding a dependency changed app behaviour). Exercises: *Write a starter* (auto-config + properties + imports file + runner test). Flashcards: conditions, precedence order, Boot 4 module names.
- **Sources:** PDF Spring p7, p18–19; R:spring §A, §B1, §C1, §C3, §C4. NEW research: no.

### 14.2 Spring MVC request lifecycle: DispatcherServlet, mapping, binding, validation, exception handling · C · ~30 min
- **Prereqs:** 14.1
- **Objectives:** Trace a request through filters, DispatcherServlet, HandlerMapping, HandlerAdapter, argument resolvers and message converters · Validate input with `@Valid` and return RFC 9457 problem details · Place cross-cutting logic in a filter, interceptor or advice · Return correct status codes with `ResponseEntity`
- **Key ideas:**
  - Flow: HandlerMapping finds handler + interceptors → HandlerAdapter invokes it → argument resolvers bind `@PathVariable`/`@RequestParam`/`@RequestBody` → return-value handlers and `HttpMessageConverter`s write the body → `HandlerExceptionResolver` handles errors [R:spring §C5].
  - Boot registers DispatcherServlet and filters; no `web.xml` [R:spring §C5].
  - `PathPattern` is the matcher; HEAD and OPTIONS are handled automatically [R:spring §C5, B1].
  - `ProblemDetail`/`ErrorResponse` render `application/problem+json`; extend `ResponseEntityExceptionHandler` in `@RestControllerAdvice` or enable `spring.mvc.problemdetails.enabled` [R:spring §C5].
  - Framework 7.0 removed path-extension content negotiation and suffix/trailing-slash matching [R:spring B1].
  - Framework 7.1 adds an HTTP QUERY method and opt-in ProblemDetail for unhandled exceptions [R:spring §C1].
- **Worked example:** `POST /orders` with `{"qty": 0}` and `@Valid @RequestBody CreateOrder` (`@Positive qty`) → `MethodArgumentNotValidException` → 400 `application/problem+json` with the field error. Valid body → `ResponseEntity.created(uri).body(dto)` → 201 + `Location: /orders/42`. `GET /orders/99` missing → `OrderNotFoundException` → `@ExceptionHandler` returns `ProblemDetail` 404 [R:spring §C5 example]. `GET /orders/1.xml` → no longer selects XML in Framework 7.
- **Interactive:** **W1 Stepper "DispatcherServlet flow"** (catalogue). Frames: filter chain → DispatcherServlet → HandlerMapping → interceptor preHandle → argument resolution and validation → controller → message converter → postHandle/afterCompletion. Toggles: `Accept` (JSON / XML / problem+json), invalid body (branches to the exception resolver), controller throws.
- **Common mistakes:** "you must use `@RequestMapping` for OPTIONS" [PDF Spring p19] · URI-extension content negotiation [PDF Spring p21] · POST returning `void` (200 instead of 201 + Location) [PDF Spring p19] · ad-hoc error JSON instead of ProblemDetail.
- **Legacy callout:** path-extension negotiation removed in 7.0; `AntPathMatcher` in MVC deprecated; ThemeResolver removed; `@Controller` + view resolution [PDF Spring p20–21] is still valid but not the REST default [R:spring B1, §C5].
- **Go deeper:** filter vs HandlerInterceptor vs AOP placement · how content negotiation picks a converter [R:spring §C5].
- **Interview angle:** "Where would you put request logging, authentication and per-endpoint metrics, and why?"
- **Practice set:** 10 items (order of components, status codes, exception mapping; scenario: clients get HTML error pages from a JSON API). Exercises: *Global error handling* (advice returning ProblemDetail for 3 exception types); *Fix the controller* (PDF p19–21 snippets). Flashcards: DispatcherServlet components, binding annotations, ProblemDetail fields.
- **Sources:** PDF Spring p18–21; R:spring §A, §B1, §C1, §C5. NEW research: no.

### 14.3 REST API design: resources, HTTP semantics, status codes, versioning, pagination, idempotency keys, ProblemDetail, OpenAPI · C · ~35 min
- **Prereqs:** 14.2; 20.2 recommended
- **Objectives:** Model resources and choose methods by safety and idempotency · Pick correct status codes and headers (201 + Location, 409, 412, 422, 429 + Retry-After) · Design idempotency keys for POST and cursor pagination · Version an API with Spring 7 API versioning and document it with OpenAPI
- **Key ideas:**
  - Safe: GET, HEAD, OPTIONS, TRACE. Idempotent: those + PUT, DELETE. Clients should not auto-retry non-idempotent methods [R:sd §C6, §C9].
  - Idempotency keys: record key + mutation atomically, replay a semantically equivalent response; IETF draft: in-flight duplicate → 409, same key with different payload → 422 (draft, not an RFC) [R:sd §A, §C6, §D9].
  - 429 may carry `Retry-After`; `RateLimit` headers are still a draft [R:sd §C6].
  - 301/302 may change POST to GET; 307/308 keep the method [R:sd §C9].
  - Spring 7 API versioning: `version = "1.2+"` baseline mapping, unsupported version → 400, `Deprecation`/`Sunset` headers [R:spring §C5].
  - Errors as RFC 9457 ProblemDetail [R:spring §C5].
  - Do not share `@HttpExchange` interfaces between a public server and its clients (coupling) [R:spring §C5].
  - OpenAPI 3.x spec and springdoc support for Boot 4 (to research).
- **Worked example:** `POST /payments` with `Idempotency-Key: 7f3c…`. First call → 201 + `Location: /payments/88`, stored. Client times out and retries with the same key and body → 201 with the same body (replayed, no second charge). Retry while the first is still running → 409. Same key, different amount → 422. `GET /payments?limit=20&cursor=eyJpZCI6ODh9` → `{items, nextCursor}`. Optimistic concurrency: `PUT /products/5` with `If-Match: "v3"` when current is v4 → 412 (link 12.8).
- **Interactive:** **W7 DecisionTree "API design reviewer".** Questions: is it a read? can the client retry safely? does it create a resource? is processing async? concurrent edits possible? Output: method, success status, headers (Location, ETag, Retry-After), whether an idempotency key is needed, and error statuses. Secondary **W1 Stepper:** idempotency-key replay scenarios (first, retry-after-success, in-flight, mismatch).
- **Common mistakes:** retrying POST without a key · 200 for creates · 500 instead of 429/503 + `Retry-After` · treating PATCH as idempotent · 302 for a permanent move [R:sd §C6, §C9].
- **Legacy callout:** RFC 7807 problem details → RFC 9457; URI-suffix formats (`/users/1.json`) [PDF Spring p21] are gone in Spring 7.
- **Go deeper:** HATEOAS (to research) · ETag caching · long-running operations with 202 + status resource.
- **Interview angle (senior):** "Design a payment-creation endpoint that is safe under client retries and gateway timeouts."
- **Practice set:** 10 items (status code picks, idempotency outcomes, versioning; scenario: duplicate charges after a load-balancer timeout). Exercises: *Spec an Orders API* (resources, methods, statuses, pagination, errors); *Idempotency filter design* (storage schema + flow). Flashcards: safe/idempotent methods, status codes, idempotency-key rules.
- **Sources:** PDF Spring p19–21; R:sd §A, §C6, §C9, §D9; R:spring §C5. NEW research: **yes** (OpenAPI). Consult: OpenAPI Specification 3.1 (spec.openapis.org); springdoc-openapi docs (Boot 4 compatibility); RFC 9110; RFC 9457; IETF draft-ietf-httpapi-idempotency-key-header (latest).

### 14.4 HTTP clients: RestClient, HTTP interface clients, WebClient; timeouts & retries · C · ~25 min
- **Prereqs:** 14.1; 20.1 recommended
- **Objectives:** Call a downstream API with RestClient and with a declarative `@HttpExchange` interface · Configure connect/read timeouts from a latency budget · Add bounded retries only for idempotent calls · Keep observability by using Boot's auto-configured builders
- **Key ideas:**
  - Clients: `RestClient` (sync, fluent), `WebClient` (reactive), HTTP service interfaces (`@GetExchange` + `@ImportHttpServices`, auto-configured by Boot 4) [R:spring §C5, A].
  - RestTemplate: deprecated in the 7.0 docs, `@Deprecated` in 7.1, removal planned for 8.0; Boot 4.2 deprecates its auto-config and `TestRestTemplate` [R:spring A, §D3].
  - Trace propagation works only through the auto-configured `RestClient.Builder`/`WebClient.Builder`, not `RestClient.create()` [R:cloud §C].
  - Set timeouts on every remote call from a downstream percentile; retry at one layer, with capped exponential backoff and jitter [R:sd §C6].
  - Java `HttpClient` pools connections per instance; a client per request defeats reuse [R:sd §C8].
  - OpenFeign is feature-complete; migrate to HTTP service clients [R:cloud §C].
  - Boot 4 timeout properties and request-factory choice (to research).
- **Worked example:** caller deadline 2 s; inventory p99.9 = 300 ms → read timeout ~400 ms. Retries: max 2, backoff 100 ms then 200 ms with jitter → worst case 3 × 400 + 300 = 1.5 s < 2 s. Code: `interface InventoryClient { @GetExchange("/inventory/{sku}") Stock get(@PathVariable String sku); }` registered via `@ImportHttpServices`; versus `RestClient.create()` built inline in a loop (no tracing, no shared config). Retry only GET; a POST needs an idempotency key first (link 14.3).
- **Interactive:** **W6 CodeCompare "client code review".** Snippets: RestTemplate without timeouts, `RestClient.create()` per call, retrying a POST, `new HttpClient` per request; each reveals the fix. Secondary **W5 Calculator "timeout budget":** deadline, downstream p99.x, retries, backoff → per-attempt timeout and worst-case latency, with a warning when the total exceeds the deadline.
- **Common mistakes:** no timeouts (default waits can be very long; to research per client) · retries at every layer (3 retries × 5 layers ≈ 243× load) [R:sd §C6] · building clients by hand and losing trace propagation [R:cloud] · new code on RestTemplate.
- **Legacy callout:** RestTemplate → RestClient / HTTP service clients; OpenFeign → `@HttpExchange`; `TestRestTemplate` → `RestTestClient` [R:spring §C1].
- **Go deeper:** deadline propagation [R:sd §C6] · `@LoadBalanced` builders [R:cloud] · HTTP/2 and HTTP/3 in `HttpClient` [R:sd §C9].
- **Interview angle:** "Derive the timeout and retry policy for a call inside a 2-second SLA."
- **Practice set:** 8 items (client choice, timeout arithmetic, retry safety; scenario: a slow dependency exhausts all request threads). Exercises: *Write the client* (HTTP interface + timeouts + retry on GET only). Flashcards: client types, retry rules, timeout derivation.
- **Sources:** R:spring §A, §C1, §C5, §D3; R:cloud §A (A20), §C (OpenFeign, tracing); R:sd §C6, §C8. NEW research: partial (timeout configuration). Consult: Spring Framework 7.1 reference "REST Clients" and "HTTP Interface"; Spring Boot 4.2 reference "Calling REST Services"; JDK `HttpClient` docs.

### 14.5 Choosing a concurrency model: MVC + virtual threads vs WebFlux · S · ~25 min
- **Prereqs:** 6.9, 14.2
- **Objectives:** Size concurrency with Little's law · Enable virtual threads in Boot and know their remaining caveats · Decide between MVC + virtual threads and WebFlux for a given service · Protect downstream resources when threads become cheap
- **Key ideas:**
  - Keep MVC if it works or if you use blocking JPA/JDBC; reactive is not inherently faster, it scales with fewer threads under I/O latency, with a steep learning curve [R:spring §C5].
  - Boot: `spring.threads.virtual.enabled=true` (Java 21+, 24+ strongly recommended); thread-pool properties no longer apply [R:conc A22].
  - JDK 24 (JEP 491) fixed pinning in `synchronized`; native/FFM callbacks and class initialization can still pin [R:conc A10, A11].
  - Virtual threads must not be pooled; avoid caching expensive objects in ThreadLocals [R:conc §B].
  - With cheap threads the bottleneck moves to pools and downstreams; `@ConcurrencyLimit` is a simple bulkhead [R:cloud §C9].
  - Little's law: in-flight = rate × latency [R:sd §C1].
- **Worked example:** 2,000 req/s × 200 ms (mostly waiting on two downstream calls) = 400 requests in flight. A platform-thread pool of 200 (Tomcat's default max, to verify) saturates → queueing. Virtual threads handle 400 in flight easily, but the JDBC pool of 20 now becomes the limit: requests needing the DB queue on `getConnection()`. Add `@ConcurrencyLimit` or size the pool from DB capacity, not thread count. WebFlux would also work, but only if the whole path is non-blocking (R2DBC, WebClient).
- **Interactive:** **W7 DecisionTree "MVC + VT or WebFlux".** Questions: blocking drivers (JPA/JDBC)? streaming/backpressure needs (SSE, large fan-in)? team reactive experience? Java ≥ 24? CPU-bound work? Output with trade-offs. Secondary **W5 Calculator:** rps × latency → in-flight requests vs platform pool, connection pool and downstream limits.
- **Common mistakes:** "WebFlux is faster" · calling blocking JDBC inside WebFlux · pooling virtual threads · assuming virtual threads remove the need for connection-pool limits · `@Bean Executor` as the way to enable virtual threads in Boot [R:conc §B, PDF Java p67].
- **Legacy callout:** before JDK 24, `synchronized` pinned virtual threads and the advice was "replace with ReentrantLock"; that advice is now obsolete [R:conc A10]. Undertow is dropped in Boot 4 [R:spring A].
- **Go deeper:** structured concurrency for fan-out (link 6.9) · backpressure with Reactive Streams [R:sd §C5].
- **Interview angle (senior):** "You are migrating a blocking service with 500 ms downstream latency. Virtual threads or WebFlux? What breaks first after the change?"
- **Practice set:** 8 items (Little's law, VT caveats, choice per scenario; scenario: DB connection timeouts appear after enabling virtual threads). Exercises: *Capacity plan* (compute in-flight, pools, limits for a given SLA). Flashcards: VT facts, when WebFlux pays off.
- **Sources:** PDF Java p64–67; R:spring §A, §C5; R:conc A10, A11, A22, §B; R:cloud §C9; R:sd §C1, §C5. NEW research: partial (Tomcat default thread count). Consult: Spring Boot 4.2 reference "Virtual Threads" and embedded server properties.

### 14.6 Caching with Spring: @Cacheable, cache providers, Redis · C · ~25 min
- **Prereqs:** 13.4, 11.6
- **Objectives:** Apply `@Cacheable`, `@CachePut` and `@CacheEvict` with correct keys · Choose a local (Caffeine) or distributed (Redis) provider · Set TTLs and avoid stale data across nodes · Avoid proxy pitfalls (self-invocation, private methods)
- **Key ideas:**
  - Caching annotations are proxy-based: internal or private calls are not cached [R:spring §C6].
  - Cache-aside on writes: update the store, then invalidate [R:sd §C3].
  - Local vs external: local is faster but each node holds different data; external is shared but another system to run [R:sd §C3].
  - Add TTL jitter; protect hot keys from stampedes [R:sd §C3].
  - Cache abstraction details: key generation, `sync = true`, conditions, `CacheManager` auto-configuration for Caffeine and Redis, TTL config (to research).
- **Worked example:** `@Cacheable("products") ProductDto find(long id)` → first call SELECT, second call cache hit. `@CacheEvict(value = "products", key = "#cmd.id") update(UpdateProduct cmd)` after the DB write. Two pods with Caffeine: pod A evicts on update; pod B serves the old price until its TTL (5 min) expires. Switch to Redis: both pods see the eviction. `find()` called from another method in the same class → never cached.
- **Interactive:** **W3 Simulator "two-node cache".** Two app nodes and a DB; provider toggle (local Caffeine / Redis), TTL slider, buttons for read on A, read on B, update on A. Shows hits, misses, stale reads and DB load. Learners discover the cross-node staleness of local caches.
- **Common mistakes:** caching entities (lazy proxies, mutable state) instead of DTOs · self-invocation [R:spring §C6] · composite keys built from `toString()` of mutable objects · evicting before the DB write commits.
- **Legacy callout:** to research (e.g. Guava cache → Caffeine; Ehcache 2 → 3).
- **Go deeper:** `sync = true` and stampedes (link 19.3) · Hibernate L2 vs Spring cache (link 12.7) · cache metrics via Micrometer.
- **Interview angle:** "Product prices sometimes differ between two refreshes. Explain and fix."
- **Practice set:** 8 items (annotation semantics, key expressions, local vs distributed; scenario: stale prices after admin edits). Exercises: *Add caching to a service* with eviction and TTL; *Find the uncached call*. Flashcards: cache annotations, provider trade-offs.
- **Sources:** R:sd §C3, §D3; R:spring §C6. NEW research: **yes**. Consult: Spring Framework 7.1 reference "Cache Abstraction"; Spring Boot 4.2 reference "Caching"; Caffeine wiki; Spring Data Redis reference (RedisCacheManager); redis.io eviction docs.

### 14.7 Beyond REST: gRPC & GraphQL with Spring · E · ~20 min
- **Prereqs:** 14.3, 20.2
- **Objectives:** Compare REST, gRPC and GraphQL on contract, transport, caching and tooling · Sketch a Spring GraphQL schema with batch loading to avoid N+1 · Sketch a gRPC service with deadlines · Choose a protocol for a given integration
- **Key ideas:**
  - gRPC: protobuf IDL; unary, server-, client- and bidi-streaming; deadlines and cancellation; runs over HTTP/2 with status in trailers [R:sd §C10].
  - gRPC behind an L4 load balancer with one long connection unbalances load [R:sd §C2, §C10].
  - REST suits public APIs and HTTP caching; gRPC suits internal typed, low-latency, streaming calls; WebSocket suits server push [R:sd §C10].
  - Spring for GraphQL: schema-first controllers, `@SchemaMapping`, `@BatchMapping` for N+1 (to research).
  - Spring gRPC project status for Boot 4 (to research).
  - GraphQL trade-offs: flexible queries, but HTTP caching, query cost limits and auth per field need work (to research).
- **Worked example:** product page needs product + 3 reviews + stock. REST: 3 calls or a custom BFF endpoint. GraphQL: `{ product(id: 5) { name price reviews(first: 3) { rating } stock { available } } }` in one request; a list of 20 products without batching → 20 review lookups; with `@BatchMapping` → 1. gRPC: internal `InventoryService.WatchStock(sku)` server-stream pushing stock changes, with a 2 s deadline on unary calls.
- **Interactive:** **W7 DecisionTree "protocol chooser".** Questions: public or internal? browser clients? streaming? many client shapes for the same data? HTTP caching needed? Output: REST / gRPC / GraphQL / WebSocket / SSE with reasons [R:sd §C10 idea]. (Cross-links 20.2's transport view.)
- **Common mistakes:** GraphQL resolvers without batching (N+1, link 12.5) · exposing GraphQL publicly without query depth/cost limits · gRPC without deadlines · gRPC through L4 LBs without client-side balancing.
- **Legacy callout:** none.
- **Go deeper:** GraphQL federation · protobuf schema evolution rules (to research).
- **Interview angle:** "Why might you use gRPC between services but REST at the edge?"
- **Practice set:** 6 items (protocol fit, N+1 in resolvers; scenario: mobile team wants fewer round trips). Exercises: *Pick and justify* (3 integration briefs). Flashcards: gRPC RPC types, GraphQL trade-offs.
- **Sources:** R:sd §C2, §C10. NEW research: **yes**. Consult: grpc.io docs (core concepts, deadlines); Spring for GraphQL reference (docs.spring.io/spring-graphql); Spring gRPC project docs; GraphQL specification (spec.graphql.org); protobuf language guide.

---

## Summary for the builder

**Widget use (primary, secondary)**
| Widget | Lessons |
|---|---|
| W1 Stepper | 10.5, 10.9, 10.11, 11.4, 13.3, 13.5, 14.2; secondary 14.3 |
| W2 StateMachine | 12.3 |
| W3 Simulator | 10.6, 10.7, 11.1, 11.2, 11.3, 11.6, 12.2, 12.4, 12.5, 12.7, 12.8, 12.10, 13.4, 14.1, 14.6 |
| W4 AlgoViz | 10.8 |
| W5 Calculator | 12.11; secondary 10.3, 10.8, 10.10, 11.4, 14.4, 14.5 |
| W6 CodeCompare | 10.10, 12.1, 12.6, 13.2, 14.4; secondary 12.11, 13.4 |
| W7 DecisionTree | 11.5, 13.1, 14.3, 14.5, 14.7 |
| W8 TableViz | 10.1, 10.2, 10.3, 10.4, 12.9; secondary 10.5, 10.9, 12.2, 12.6 |

Engine reuse: the 10.6 isolation lab and the 10.7 lock timeline share one simulator engine (two views). 12.8 reuses its two-timeline layout. 11.2's ring is the catalogue consistent-hash simulator (shared with 19.x).

**NEW research before Phase 4:** full — 10.3, 10.10, 10.11, 11.5, 11.6, 14.3 (OpenAPI), 14.6, 14.7; partial — 11.1 (multi-leader), 12.2 (inheritance/enums/converters), 12.9 (auditing), 13.2 (profiles/conditions), 13.5 (@Async/@Scheduled), 14.4 (timeouts), 14.5 (Tomcat thread default).

**Must-run demos before publishing (claims currently ASSUME or illustrative):** InnoDB RR lost update (10.6); PG 19 EXPLAIN output (10.9); Hibernate 7 `persist(detached)` exception and native-SQL auto-flush (12.3, R:jpa §E1–E2); Ehcache `jakarta` classifier (12.7).
