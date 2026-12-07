# Phase 2 research: Databases & SQL (relational focus + distributed-data basics)

Scope: everything in `phase1/Database.md` (Database_29Dec25.pdf, 22 pp.) plus the SQL item in `phase1/Code.md` (Code PDF p33, row 54 / issue B32).
Audience: mid-level / senior Java backend engineers. Retrieval date: **2026-12-02** for all sources unless marked **(2026-12-03)** (fetched after the usage-limit resume).
Tags: FACT (backed by a cited source), OBS (my observation / reasoning from cited facts), ASSUME, HYPO, REC.
Citations `[n]` refer to section F. Quotes are 25 words or fewer; everything else is paraphrase.

Important method notes:
- Several papers (Gilbert & Lynch, Abadi, Berenson et al., Dynamo, Kleppmann, Brewer 2000 slides, Silberschatz ch. 7 slides) could not be parsed by WebFetch. Their PDFs were saved by the fetch tool and read locally with `pdftotext` (see G). Claims from them are taken from that extracted text.
- No SQL was executed against a real PostgreSQL / MySQL server in this phase. Behaviour claims rest on vendor documentation only.
- *Designing Data-Intensive Applications* (Kleppmann) could not be read (O'Reilly returned 403). Its 2nd edition exists (March 2026) [88]. All distributed-data claims below are cited to primary sources instead (Dynamo, Cassandra, PostgreSQL, MySQL, Jepsen, papers).

---

## A. Time-sensitive facts

| Fact | Current value (as of retrieval) | Source # | Retrieved |
|---|---|---|---|
| Newest PostgreSQL major | **PostgreSQL 19** (19.0, released 2026-11-19; EOL 2031-11-19) | [1] | 2026-12-02 |
| Supported PostgreSQL majors | 19, 18 (18.7), 17 (17.12), 16 (16.16), 15 (15.20; EOL 2027-11-11) | [1] | 2026-12-02 |
| PostgreSQL docs "current" | = version 19 (isolation page states it is the v19 doc) | [7] | 2026-12-02 |
| PostgreSQL 18 notable features relevant here | B-tree skip scan; `uuidv7()`; virtual generated columns (now default); `OLD`/`NEW` in `RETURNING`; temporal `WITHOUT OVERLAPS` PK/UNIQUE and `PERIOD` FKs; async I/O | [25] | 2026-12-02 |
| PostgreSQL `EXPLAIN ANALYZE` | Implicitly enables `BUFFERS` in the current docs | [15] | 2026-12-02 |
| MySQL release model | LTS + Innovation tracks. LTS = 5 yrs premier + 3 yrs extended support; Innovation supported until the next Innovation release | [2] | 2026-12-02 |
| MySQL LTS lines | **8.4 LTS** (latest 8.4.13.1, 2026-11-24) and **9.7 LTS** (9.7.0 GA 2026-04-21; latest 9.7.4.1, 2026-11-24). 9.7 is the final sequentially-numbered LTS | [2][3][4] | 2026-12-02 |
| MySQL Innovation / calendar versioning | Calendar versions YY.M.P(.U) began with 26.7.0 (July 2026). Latest: **26.10.0** (2026-10-20), 26.10.0.1 (2026-11-24) | [2][5] | 2026-12-02 |
| MySQL 8.0 | End of life April 2026; final release 8.0.46 (search-result snippet of official release notes, page not fetched) | [6] | 2026-12-02 |
| MySQL FULL OUTER JOIN | **Not supported** in 8.4, 9.7 or 26.10 grammar | [27][28][29] | 2026-12-02 |
| MySQL `ONLY_FULL_GROUP_BY` | Enabled by default (since 5.7.5) | [40][41] | 2026-12-02 |
| MySQL FK to non-unique / partial key | Deprecated; blocked for new DDL by `restrict_fk_on_non_standard_key` (default ON since 8.4.0) | [45][46] | 2026-12-02 |
| MySQL autocommit default | Enabled for each new connection | [90] | 2026-12-03 |
| JDBC default | New `Connection`s are in auto-commit mode | [91] | 2026-12-03 |
| SQL Server current docs | SQL Server 2025 (`sql-server-ver17` default moniker); TRUNCATE page updated 2026-11-02 | [56] | 2026-12-02 |
| UUIDv7 standard | RFC 9562 (May 2024), obsoletes RFC 4122 | [83] | 2026-12-02 |
| DDIA | 2nd edition, Kleppmann & Riccomini, O'Reilly, March 2026 (O'Reilly listing says Feb 2026) | [88] | 2026-12-02 |
| Cassandra docs | Stable docs = 5.0; 6.0-alpha2 is the latest prerelease | [73] | 2026-12-02 |

---

## B. PDF claim verification

Verdicts: **correct / wrong / outdated / partly**. "Partly" = true in some sense but incomplete, vendor-specific, or imprecise enough to mislead. IDs refer to `phase1/Database.md` §4 and `phase1/Code.md`.

| PDF file:page (ID) | PDF says (short) | Sources say | Verdict | Trusted source & why |
|---|---|---|---|---|
| Database:1 (D-T4) | Super key = "a single key or a group of multiple keys" | A superkey is a *set of attributes* K whose values determine the whole tuple (K → R) | partly | [75] Silberschatz textbook slides: formal definition |
| Database:1 | Candidate key = minimal super key | A candidate key is a superkey with no proper subset that is also a superkey | correct | [75] |
| Database:1 (D-K3) | Candidate key values unique and non-null; every table must have one | True in relational theory. SQL does not force a table to have a PK (PG recommends but does not enforce) [11]. UNIQUE (alternate key) allows NULLs: multiple NULLs in PG by default [11] and MySQL [47]; only one NULL in SQL Server [57]; PG 15+ offers `NULLS NOT DISTINCT` [11] | partly | Vendor docs [11][47][57] are authoritative for engine behaviour |
| Database:1 | PK = unique + not null; at most one per table | PG: PK is unique and not-null, at most one per table, auto-creates a unique B-tree index | correct | [11] |
| Database:1 (D-T1) | `Ater table Employee Add Primary Key(Id);` | Typo; `ALTER TABLE` | wrong (typo) | OBS |
| Database:2 (D-K1) | FK "is a Primary key in its parent table" | FK must reference a PK **or** a UNIQUE constraint (PG: or a non-partial unique index) [11]; SQL Server: a UNIQUE constraint can be referenced by an FK [57]. InnoDB historically allowed any indexed columns, now deprecated and blocked by default in 8.4 [45][46] | partly | [11][57][45]: vendor docs |
| Database:2 (D-K2) | FK "thereby ensuring normalization" | FKs enforce referential integrity (referencing rows must match referenced rows) [11]; normal forms are about functional/multivalued dependencies [75][74]. An FK can exist in a non-normalized schema | wrong | [11][75] |
| Database:2 | FK gives referential integrity | Correct; PG/MySQL define actions NO ACTION (default), RESTRICT, CASCADE, SET NULL, SET DEFAULT [11][45] | correct (thin: no referential actions) | [11][45] |
| Database:3 (D-K4) | Surrogate keys "suitable for data warehouses ... never used for business logic" | Surrogate/identity keys are the standard OLTP mechanism too: PG identity columns exist "to generate key values" and do not themselves guarantee uniqueness, so a PK/UNIQUE is still needed [26] | partly | [26]; the "warehouse only" framing is an over-generalisation (OBS) |
| Database:3 | SQL Server `IDENTITY(1,1)` | Valid SQL Server syntax. The SQL-standard form used by PostgreSQL is `GENERATED {ALWAYS|BY DEFAULT} AS IDENTITY` [26] | correct (dialect-specific) | [26] |
| Database:3–4 (D-K5, §4d) | GUID PK via `NEWID()` | Microsoft: `NEWID` causes random activity; `NEWSEQUENTIALID` reduces page splits and random I/O at index leaf level (but is guessable) [58]. RFC 9562: random UUIDs have "poor database-index locality"; UUIDv7 is time-ordered [83]. PG 18 added `uuidv7()` [25] | outdated (works, but omits the index-locality problem and modern fix) | [58][83][25]: vendor doc + IETF standard |
| Database:4 (D-J1) | INNER JOIN gives "the intersection of two tables" | A join pairs rows from both inputs that satisfy the condition and returns columns from both [18]; it is not a set intersection (1:N matches multiply rows) | partly | [18] + OBS |
| Database:5 images (D-J2) | Join outputs show only `ID, NAME` (single merged ID column in FULL JOIN) | `SELECT *` returns columns of both tables; FULL OUTER JOIN returns matched rows plus unmatched rows from each side "extended with nulls" on the other side [18]. A single merged key column only appears with `USING`/`NATURAL` (coalesced) [27] or explicit `COALESCE` | wrong | [18][27] |
| Database:5 (D-J3) | `SELECT * FROM BOYS FULL OUTER JOIN MESSI ...` shown alongside MySQL screenshots | Standard SQL, supported by PostgreSQL [18]. **Not in MySQL's join grammar** in 8.4, 9.7 or 26.10 [27][28][29]; emulate with LEFT JOIN … UNION … RIGHT JOIN (or UNION ALL + anti-join to avoid de-duplicating genuine duplicate rows) | partly | [27][28][29] (current MySQL manuals) |
| Database:5 (D-J4) | "ID and Name of all the people who love watching Messi" answered with RIGHT JOIN `SELECT *` | Query returns all columns of both tables; the stated goal is just `SELECT id, name FROM messi` | partly | OBS |
| Database:5–6 (D-C1) | CAP: "you can only achieve two out of these three properties" | This *was* Brewer's 2000 phrasing ("You can have at most two of these properties") [64]. Brewer 2012: the "2 of 3" formulation "was always misleading" [65]; Kleppmann notes many authors now say: no partition → C and A both possible; during partition choose C or A [67] | outdated | [64][65][67]: originator's own revision |
| Database:7 (D-C2) | Partitions are rare, so achieving C and A "effectively violat[es] the CAP theorem" | Gilbert & Lynch prove impossibility only for executions where messages can be lost; with no partitions, atomic + available is "clearly possible" [63]. Brewer 2012 says the same [65]. No violation | wrong | [63] (the proof itself) |
| Database:6 (D-C3) | Global instantaneous consistency is near impossible, so make the transition "fast enough" | CAP's C is atomic/linearizable consistency [63][69]; it is implementable (at a cost in availability/latency). "Make propagation fast" describes replication lag / eventual consistency, a different model [67][66] | wrong | [63][69] |
| Database:6 (D-C4) | Availability: user gets a response "even if the operation was unsuccessful" | G&L: every request received by a non-failing node must result in a response [63]; Kleppmann notes the definition requires *valid* responses, and the practical metric counts only non-error responses [67] | wrong | [63][67] |
| Database:6 (D-C5) | Distributed NoSQL is CP or AP; CA = monolithic DBs | Abadi: default Dynamo/Cassandra/Riak are PA/EL, VoltDB/H-Store/Megastore/BigTable/HBase PC/EC, MongoDB (2012) PA/EC, PNUTS PC/EL; many are tunable [66]. Cassandra consistency is per-operation [73]. Brewer 2012: "CA" should be read probabilistically, e.g. single-site systems [65]; Brewer 2000 listed single-site and cluster databases as "forfeit partitions" examples [64] | partly | [66][65][73] |
| Database:6–7 (D-C6) | CAP vs ACID comparison without noting that the C's differ | G&L: database consistency refers to transactions, atomic consistency to single read/write objects [63]; Brewer 2012: CAP's C is single-copy consistency, narrower than ACID's C [65] | partly (key point missing) | [63][65] |
| Database:6 (D-T5) | "the ACID theorem" | ACID is a set of transaction properties, not a theorem (OBS; Brewer 2000 slide contrasts ACID vs BASE as properties/approaches [64]) | wrong | OBS + [64] |
| Database:7 (D-A8) | Transaction states Active / Partially committed / Failed / Aborted / Committed / Terminated | Textbook (Silberschatz-style) model; not verified against a fetched source in this phase | not verified (see E) | — |
| Database:8 (D-A1) | Atomicity example: two users book the last seat, second rolls back | Conflicting concurrent transactions are an isolation / concurrency-control matter (PG: serialization failure or wait-and-recheck; InnoDB: locks) [7][30]. Atomicity = all-or-nothing of one transaction | wrong | [7][30] |
| Database:8 (D-A2) | A higher-priority operation "discontinues the current operation" (atomicity) | DBMSs abort a transaction on deadlock (victim chosen by the engine) [9][34] or serialization failure [7], not by "priority" pre-emption | wrong | [9][34][7] |
| Database:8 (D-A3) | Isolation: data from one database should not impact another; actions on "two different databases" | Isolation is about **concurrent transactions** on the same data; levels define which phenomena are allowed [7] | wrong | [7] |
| Database:8 (D-A4) | Isolation means "transactions are serialized" | Only SERIALIZABLE guarantees serial-equivalent results. Defaults: PG **Read Committed** [7]; InnoDB **Repeatable Read** [30]. Weaker levels allow non-repeatable reads, phantoms, lost updates, write skew [7][62] | partly (largest gap) | [7][30][62] |
| Database:8 (D-A5) | Changes not visible "until the change is committed to the memory" | Visibility follows commit; durability means the commit record is on durable storage (PG synchronous_commit `on` waits for durable write on the standby too) [23]. InnoDB READ UNCOMMITTED *can* see uncommitted data (dirty read) [30]; PG never allows it [7] | partly | [7][30][23] |
| Database:8 (D-A6) | "Every time we make a change, we must use the COMMIT command" | MySQL starts each connection with autocommit enabled; each statement is its own transaction [90]; JDBC connections default to auto-commit [91]. DDL in MySQL commits implicitly [43] | partly | [90][91][43] |
| Database:8 (D-A7) | Consistency via seats-left + booked = total invariant | Fine as application invariant; DB-enforced part comes from constraints (PK/UNIQUE/FK/CHECK) [11][57]. Berenson et al. frame isolation anomalies as constraint violations (A5) [62] | correct (thin) | [11][62] |
| Database:8 (D-A9) | ACID enables simultaneous access "without conflicts" | Conflicts still occur; MVCC reduces read/write blocking ("reading never blocks writing") [8] but write/write conflicts cause waits, deadlocks [9][34] or serialization failures [7] | partly | [8][9][7] |
| Database:9 (ACID disadvantages) | Potential for deadlocks | Correct; both PG and InnoDB detect deadlocks and abort a victim; apps must retry [9][34] | correct | [9][34] |
| Database:9 (D-D1) | DROP "cannot be undone" | Vendor-dependent. PG DDL is transactional (CREATE/DROP TABLE roll back), except a few commands such as `CREATE INDEX CONCURRENTLY` which cannot run in a transaction block [24][89]. MySQL DDL causes implicit commit; atomic DDL ≠ transactional DDL [43][44]. Oracle: DROP without PURGE goes to recycle bin, recoverable via FLASHBACK TABLE [60] | partly | [24][43][44][60] |
| Database:9 (D-D2) | TRUNCATE is DDL, does not log individual row deletions, faster | Faster and fewer log records: correct [10][56][42]. Missing: rollback-able in PG [10] and SQL Server [56]; implicit commit / no rollback in MySQL [42] and Oracle [59]; identity reset (MySQL always [42], SQL Server to seed [56], PG only with `RESTART IDENTITY` [10]); fails if referenced by FKs (MySQL [42], SQL Server [56], Oracle [59]; PG unless CASCADE [10]); no ON DELETE triggers [10][42][56]; SQL Server logs page deallocations [56]; PG TRUNCATE is not MVCC-safe and takes ACCESS EXCLUSIVE [10] | partly | vendor docs |
| Database:9 (D-D3) | DELETE "generates individual row delete statements" | DELETE is one statement; it logs each deleted row (SQL Server: one log entry per row) [56] | partly | [56] |
| Database:9 | DELETE is DML with WHERE; DROP removes structure | Correct (SQL Server: TRUNCATE keeps structure; use DROP to remove the definition) [56] | correct | [56] |
| Database:10 (D-P1) | `PARTITION BY RANGE (order_date) (... VALUES LESS THAN ('2024-01-01') ...)` no dialect | Oracle-style syntax. PG uses `CREATE TABLE … PARTITION OF … FOR VALUES FROM … TO …`, bounds inclusive-lower / exclusive-upper [17]. MySQL has RANGE and RANGE COLUMNS [48] | partly | [17][48] |
| Database:10–11 (D-P2) | LIST partition with `VALUES ('INDIA','JAPAN')` and `VALUES (DEFAULT)` | Oracle syntax. MySQL uses `VALUES IN (...)` and has **no catch-all** for LIST; unmatched value → error 1525 [49]. PG supports DEFAULT partitions [17] | partly | [49][17] |
| Database:11 (D-P3) | `"... WHERE user_id = 101"` then `ps.setInt(1, 101)` | No `?` placeholder, so parameter index 1 is invalid (JDBC throws SQLException). OBS from JDBC semantics; not executed | wrong | OBS (JDBC API) |
| Database:11 (D-P4) | "Database computes hash(user_id) % 4" | MySQL HASH: partition N = MOD(expr, num) [50]; LINEAR HASH uses a powers-of-two mask (cheaper repartitioning, less even) [50]. Oracle: hash algorithm is internal and cannot be changed [61] | partly | [50][61] |
| Database:12 (D-P5) | INTERVAL partitioning `NUMTOYMINTERVAL` | Oracle feature: extension of range partitioning that auto-creates partitions [61]. PG built-in methods are only range/list/hash [17] | partly (unlabelled dialect) | [61][17] |
| Database:12–13 (D-P6) | Partitioning vs indexing: index is a "logical structure" | An index is a separate physical structure using its own disk space and holding a copy of indexed data [78] | wrong | [78] |
| Database:10–12 (D-P7) | DB "automatically scans only partition p_2024" | True when the predicate lets the planner prove other partitions cannot match; PG prunes at plan and execution time, verifiable with EXPLAIN [17] | partly | [17] |
| Database:9–13 (§4e) | (missing) unique keys must include partition key | PG: unique/PK on partitioned table must include all partition key columns [17]; MySQL: every unique key must include all partitioning-expression columns [51]; InnoDB partitioned tables do not support FKs [53]; only InnoDB/NDB support partitioning [52] | gap | [17][51][52][53] |
| Database:13 (D-S3) | Sharding improves availability | Availability gains need replication per shard; replication itself is a latency/consistency trade-off [66][72] | partly | [66][72] + OBS |
| Database:14–15 (D-S1) | Table: 101→shard_1, 102→shard_2, 103→shard_1 vs code `userId % 2`, `0 → shard1` | 101 % 2 = 1 → shard 2 under the code; internal contradiction | wrong | arithmetic (OBS) |
| Database:13–14,17 (D-S4) | Modulo sharding; consistent hashing only named | With `key % N`, changing N remaps most keys (OBS). Consistent hashing moves only a small share of keys on membership change [73]; Dynamo adds virtual nodes for even load and heterogeneity [72] | partly (thin) | [72][73] |
| Database:18 (D-S2) | Cross-shard joins "Not supported" | Possible but costly (scatter-gather, application-level join, middleware). Not verified against Vitess/Citus docs this phase (see E) | partly | OBS |
| Database:17 (D-S5) | Horizontal more complex than vertical | Opinion; label it | partly | OBS |
| Database:15–17 (D-S6) | "Vertical sharding" | Commonly called vertical / functional partitioning (terminology note; see E) | partly | OBS |
| Database:17 (§4d) | MySQL sharding "manual or middleware-based" | Distributed SQL exists, e.g. Spanner gives externally consistent (stricter than serializable) transactions across datacentres [87]. Vitess/Citus/CockroachDB not verified this phase | outdated (incomplete) | [87] |
| Database:18 (D-N1) | Table with atomic columns called "unnormalized" | 1NF = no repeating fields/groups (Kent) [74]; that table is already 1NF; its problems are 2NF/3NF ones | wrong | [74] |
| Database:19 (D-N2) | 2NF "applies only to tables with composite primary keys" | 2NF forbids a non-key field depending on part of a (composite) key [74]; formally any candidate key. A relation whose candidate keys are all single-attribute cannot violate 2NF, so the note is a consequence, not a definition | partly | [74] |
| Database:20 (D-N3) | 3NF: no non-key column depends on another non-key column | Kent's informal rule matches [74]; formal 3NF: for each FD α→β, trivial, or α superkey, **or each attribute of β−α is in a candidate key** [75]. The PDF's BCNF section relies on that third clause, so the two sections disagree | partly | [75][74] |
| Database:20 (D-X3) | BCNF: for every non-trivial FD X→Y, X is a superkey | Matches the formal definition [75] | correct | [75] |
| Database:21 (D-N4) | BCNF example (Student, Subject, Professor), decomposition into {Student, Professor}, {Professor, Subject} | Same shape as textbook R(J,K,L), F = {JK→L, L→K}: in 3NF, not BCNF; any BCNF decomposition fails to preserve JK→L [75]. Lossless but not dependency-preserving; 3NF always has a lossless, dependency-preserving decomposition [75] | partly (trade-off omitted; FD Student,Subject→Professor unstated) | [75] |
| Database:21–22 (D-N6) | 4NF via independent multivalued facts | Kent: a record should not hold two or more independent multi-valued facts about an entity [74]; Fagin 1977 introduced MVDs and 4NF, strictly stronger than BCNF [76]. 5NF missing | correct (thin) | [74][76] |
| Code:33 (B32) | `select name, sum(marks) from Student group by name order by marks desc;` | MySQL with default `ONLY_FULL_GROUP_BY` rejects queries whose ORDER BY list references nonaggregated columns not in GROUP BY and not functionally dependent [40][41]. PG: ungrouped columns allowed only inside aggregates or when functionally dependent via a grouped PK [18]. Fix: `ORDER BY SUM(marks) DESC` or `ORDER BY total DESC` with alias (PG allows output names in ORDER BY [18]) | wrong | [40][41][18]. PG/SQL Server error not executed (see E) |

**Verdict counts (58 rows, counted by script):** correct 9 · wrong 15 · outdated 3 · partly 30 · not verified 1. (The "gap" row for partition unique keys is counted under partly.)

---

## C. Gap content per subtopic

### C1. Keys and constraints

**Key facts**
- Superkey: an attribute set K with K → R (it determines every attribute). Candidate key: a superkey none of whose proper subsets is a superkey [75].
- PK = UNIQUE + NOT NULL; at most one per table; PG creates a unique B-tree index for it [11]. PG does not force a table to have a PK [11].
- FK targets: PK, UNIQUE constraint, or non-partial unique index (PG) [11]; SQL Server: UNIQUE constraints can be FK targets [57]. MySQL 8.4 blocks new FKs to non-unique/partial keys by default (`restrict_fk_on_non_standard_key`); turning it off is deprecated, and support is expected to be removed [45][46].
- Referential actions: NO ACTION (default), RESTRICT, CASCADE, SET NULL, SET DEFAULT. In PG, NO ACTION can be deferred to end of statement/transaction; RESTRICT cannot [11]. In InnoDB, NO ACTION = RESTRICT (immediate), and SET DEFAULT is rejected [45]. Cascaded FK actions do not fire triggers in MySQL [45].
- Indexing FKs: MySQL auto-creates an index on referencing columns if missing [45]; **PG does not**, and deletes/updates on the parent scan the child, so index child FK columns [11].
- Composite FK + NULLs: default MATCH SIMPLE lets a row skip the check if any FK column is NULL; MATCH FULL requires all-or-none NULL [11].
- UNIQUE + NULL: multiple NULLs in PG (default) and MySQL [11][47]; one NULL in SQL Server [57]; PG `NULLS NOT DISTINCT` makes NULLs collide [11]. The standard leaves this implementation-defined [11].
- CHECK constraints pass when the expression is NULL/UNKNOWN (SQL Server doc example) [57].
- Surrogate keys: identity columns (`GENERATED ALWAYS/BY DEFAULT AS IDENTITY`) are generated from an implicit sequence and do not guarantee uniqueness by themselves [26]. Random UUID PKs hurt B-tree locality; UUIDv7 (RFC 9562) is time-ordered; PG 18 has `uuidv7()` [83][25]; SQL Server `NEWSEQUENTIALID` exists but is guessable [58].
- InnoDB: the clustered index *is* the table, ordered by PK; secondary index entries carry the PK, so long PKs bloat every secondary index [35].

**Internals:** InnoDB without a PK uses the first UNIQUE NOT NULL index, else a hidden 6-byte row-id clustered index [35].

**Trade-offs:** natural keys (meaningful, detect duplicates, can change) vs surrogate (stable, compact, need an extra UNIQUE on the natural key). Random UUIDs: no coordination, but index scatter; UUIDv7 keeps locality but leaks creation time (OBS).

**Worked example:** `employee(id PK, email UNIQUE, dep_id FK → department(id))`. Ask: is {email} a candidate key? Is {id, name} a superkey? Insert two employees with NULL email under PG vs SQL Server. Delete a department under NO ACTION vs CASCADE vs SET NULL.

**Common mistakes:** "FK must point to PK"; assuming UNIQUE forbids multiple NULLs everywhere; forgetting to index FK columns in PostgreSQL; relying on MySQL FK to a non-unique column.

**Senior angles:** Why does InnoDB PK choice affect insert performance and secondary index size [35]? NO ACTION vs RESTRICT with deferrable constraints [11]. UUIDv4 vs v7 vs bigint identity for a sharded system.

**Visual idea:** Key explorer on the T1 employees grid: tick columns, live uniqueness/minimality check, vendor toggle for UNIQUE+NULL behaviour.

### C2. Joins

**Key facts**
- `NULL = NULL` yields NULL (unknown), so NULL keys never match in an equi-join; use `IS NOT DISTINCT FROM` for null-safe comparison [20].
- FULL OUTER JOIN = inner rows + unmatched rows of both sides padded with NULLs [18]. MySQL 8.4/9.7/26.10 lack FULL JOIN [27][28][29].
- `USING`/`NATURAL` coalesce common columns into one output column; `ON` keeps both copies [27].
- MySQL: `JOIN` binds tighter than comma, so `t1, t2 JOIN t3 ON t1.x = …` fails ("Unknown column") [27].
- Semi-join = `EXISTS` / `IN`; anti-join = `NOT EXISTS`. `EXISTS` only checks whether any row is returned [19]. **`NOT IN` with a NULL in the subquery returns NULL, so no rows** [19].
- Join algorithms (PG): nested loop (rescan inner per outer row; good with index on inner), merge join (both sorted; each scanned once), hash join (build hash table on one side, probe with the other) [16]. MySQL: hash join used by default when possible, including non-equi, outer, semi and anti joins; spills to disk beyond `join_buffer_size`; **no sort-merge join** is documented (block nested loop / BKA otherwise) [38]. Only `EXPLAIN FORMAT=TREE` shows hash join use [39].
- PG uses near-exhaustive join-order search below `geqo_threshold`, genetic optimizer above [16].
- LATERAL lets a subquery reference earlier FROM items (PG) [18].

**Trade-offs:** nested loop is best for small outer + indexed inner; hash for large unsorted equi-joins (memory); merge when inputs already sorted (e.g. by index) [16].

**Worked example:** BOYS(1..5) / MESSI(1,4,21..26). Add a duplicate MESSI row id=1 to show row multiplication. Add a NULL id row on both sides to show NULLs never match. Show `WHERE m.gender='F'` in WHERE vs in ON for a LEFT JOIN (WHERE turns it into an inner join; OBS).

**Common mistakes:** Venn-diagram thinking; filtering outer-joined table in WHERE; `NOT IN` with nullable subquery; expecting FULL JOIN in MySQL; `UNION` emulation silently removing genuine duplicate rows (use UNION ALL + anti-join; OBS).

**Senior angles:** Explain why the optimizer picked a hash join over nested loop given row estimates; how bad cardinality estimates lead to nested loops over millions of rows [15][16]; semi-join vs join + DISTINCT.

**Visual idea:** Join row visualizer with connecting lines, a duplicate-key toggle that breaks the Venn view, a NULL-key toggle, and an algorithm tab animating nested loop / hash build+probe / merge cursors.

### C3. ACID, isolation levels and anomalies

**Key facts**
- SQL-standard levels and phenomena: RU allows dirty, non-repeatable, phantom; RC forbids dirty; RR forbids dirty + non-repeatable; SERIALIZABLE forbids all including serialization anomalies. The standard only says what must *not* happen, so stronger behaviour is allowed [7]. JDBC exposes the same four constants [91].
- **Berenson et al. 1995** (SIGMOD; Berenson, Bernstein, Gray, Melton, E. O'Neil, P. O'Neil) [62]:
  - ANSI's English phenomena are ambiguous; they distinguish strict (anomaly, A1–A3) and broad (phenomenon, P1–P3) readings and argue the broad ones were intended.
  - Add **P0 dirty write**; ANSI should forbid it at all levels.
  - **P4 lost update** (r1[x] … w2[x] … w1[x] … c1), possible at READ COMMITTED, prevented by REPEATABLE READ; **P4C** cursor lost update.
  - **A5A read skew** and **A5B write skew** (constraint violations across two items).
  - Define **Snapshot Isolation**: reads from a snapshot at start; **first-committer-wins** prevents lost updates; SI is stronger than READ COMMITTED; SI and (locking) REPEATABLE READ are incomparable (SI forbids A3 phantoms but allows write skew; RR the opposite). Example of write skew: x + y must stay positive, two transactions each withdraw from a different account.
- **PostgreSQL** [7][8]:
  - Default Read Committed. Read Uncommitted behaves as Read Committed (only 3 levels internally).
  - Repeatable Read is implemented as Snapshot Isolation (doc cites Berenson). Snapshot starts at the first non-transaction-control statement. Concurrent update → `could not serialize access due to concurrent update`; app must retry. No phantoms in PG RR.
  - Serializable = SSI: like RR plus dependency monitoring with non-blocking SIRead predicate locks; failure `could not serialize access due to read/write dependencies among transactions` (SQLSTATE 40001). The `mytab` class/value example is write skew prevented. Can raise failures not strictly needed (coarser predicate locks after seq scans).
  - Read Committed UPDATE/DELETE/SELECT FOR UPDATE: wait for concurrent updater, then **re-evaluate WHERE on the new row version** → the `website hits` example where `DELETE … WHERE hits = 10` deletes nothing.
  - MVCC: reading never blocks writing and vice versa [8].
- **MySQL InnoDB** [30][31][32]:
  - Default REPEATABLE READ; consistent reads use the snapshot established by the first read.
  - **The snapshot applies to SELECT, not necessarily to DML**: UPDATE/DELETE act on the latest committed rows, even ones the SELECT could not see [32]. So a read-modify-write in RR can lose updates unless you use a locking read or atomic `SET x = x + 1` (OBS from [32]; contrast PG RR which raises a serialization error).
  - Locking reads / UPDATE / DELETE under RR: unique-index equality → record lock only; ranges → gap / next-key locks to block inserts (phantoms) [30][31].
  - READ COMMITTED: fresh snapshot per statement; gap locking disabled except FK and duplicate-key checks; semi-consistent read for UPDATE; locks on non-matching rows released [30].
  - READ UNCOMMITTED: dirty reads possible [30].
  - SERIALIZABLE: plain SELECT converted to `SELECT … FOR SHARE` when autocommit is off [30].
- Jepsen hierarchy: serializable implies RR and SI; SI implies read committed; SI prevents lost update but allows write skew; serializable/SI/RR/linearizable cannot be totally available under partitions [68][71].
- Durability: commit means the commit record is durable; with synchronous replication PG can additionally wait for standby durable write or apply [23].

**Anomaly cheat-sheet (OBS synthesis of [7][30][62][71])**

| Anomaly | PG RC | PG RR (SI) | PG SER (SSI) | InnoDB RC | InnoDB RR | InnoDB SER |
|---|---|---|---|---|---|---|
| Dirty read | no | no | no | no | no | no |
| Non-repeatable read | yes | no | no | yes | no (plain SELECT) | no |
| Phantom | yes | no | no | yes | no for plain SELECT (snapshot); locking reads use next-key locks | no |
| Lost update (read then write back) | yes | no (error + retry) | no | yes | **yes** unless locking read / atomic update (see E) | no (shared locks → deadlock/abort) |
| Read skew | yes | no | no | yes | no | no |
| Write skew | yes | **yes** | no | yes | yes (plain reads) | no |

**Internals:** PG keeps old row versions in the heap; VACUUM removes dead tuples, maintains the visibility map (needed for index-only scans) and freezes XIDs before 32-bit wraparound [22]. InnoDB stores old versions in undo logs via `DB_TRX_ID` / `DB_ROLL_PTR`; purge removes delete-marked rows; long-running transactions (even read-only) bloat undo [33].

**Locking:**
- PG table lock modes from ACCESS SHARE to ACCESS EXCLUSIVE; only ACCESS EXCLUSIVE blocks plain SELECT; DROP/TRUNCATE/VACUUM FULL take it; plain CREATE INDEX takes SHARE (blocks writes), CONCURRENTLY takes SHARE UPDATE EXCLUSIVE [9][24].
- PG row locks: FOR UPDATE, FOR NO KEY UPDATE, FOR SHARE, FOR KEY SHARE; stored on the tuple, not in memory [9]. `NOWAIT` errors instead of waiting; `SKIP LOCKED` skips locked rows (queue consumers) [18].
- InnoDB: S/X row locks, IS/IX intention locks, record, gap, next-key, insert-intention, AUTO-INC locks [31].
- Deadlocks: both engines detect and roll back a victim; avoid by consistent lock order, short transactions, indexes on FOR UPDATE predicates; always code retries [9][34]. MySQL: isolation level does not affect deadlock likelihood [34].
- Optimistic vs pessimistic: pessimistic = `SELECT … FOR UPDATE` / locks; optimistic = version column checked at write time, or let SI/SSI abort and retry [7] (JPA `@Version` cross-link to the Java PDF p52).

**Worked example:** `doctors(name, on_call)` with rule "at least one on call". T1 and T2 both read count=2 and each set themselves off-call. Run under PG RR (both commit → write skew), PG SERIALIZABLE (one fails 40001), InnoDB RR (both commit), and with `SELECT … FOR UPDATE` (second blocks). Second example: `accounts(id, balance)` read-modify-write lost update.

**Common mistakes:** thinking RR means serializable; MySQL RR ≠ PG RR; forgetting retries for 40001 / deadlock errors; long transactions holding snapshots (undo bloat, vacuum blocked); `@Transactional` on a method that reads then writes without locking.

**Senior angles:** Why is SI not serializable (Berenson write skew)? How does SSI detect dangerous structures without blocking? Why does InnoDB need gap locks while PG RR does not? Choose a level for a ledger, a booking system, a reporting job.

**Visual idea:** Isolation anomaly simulator: two transaction timelines, step buttons, engine selector (PG / InnoDB) × level; shows snapshot contents, locks taken (record/gap), and outcome (commit, block, 40001, deadlock). Matrix highlights the current cell.

### C4. Indexes, query plans, SQL querying

**Key facts**
- B-tree index = balanced search tree + doubly linked leaf list; separate physical structure with copies of indexed values [78]. Lookup steps: tree traversal (bounded), leaf-chain walk, table access per hit; the last two make lookups slow, not "unbalanced indexes" [79].
- Composite index: leftmost-prefix rule; `(last_name, first_name)` serves `last_name` and both, not `first_name` alone, nor an OR across columns [36][80]. Exceptions: **skip scan** in MySQL (since 8.0, `Using index for skip scan`, strict conditions) [37] and **PG 18 B-tree skip scan**, worthwhile only when leading column has few distinct values [12][25]. PG: equality on leading columns plus one inequality bounds the scan [12].
- Covering / index-only: PG needs all referenced columns in the index plus all-visible pages in the visibility map; `INCLUDE` adds non-key payload columns (B-tree, GiST, SP-GiST) [13]. In InnoDB the secondary index already holds the PK, but covering is not used when the secondary entry is delete-marked / page updated by newer txn [33][35].
- PG index types: B-tree (default; equality, range, sort), Hash (equality only), GiST, SP-GiST, GIN (inverted, arrays/jsonb/full text), BRIN (block ranges, needs physical correlation) [14].
- Functions on columns defeat plain indexes (black box); use expression/function-based indexes [81]; MySQL functional key parts [47].
- Indexes cost writes: every insert updates every index; first index matters most [82].
- Clustered vs heap: InnoDB clustered by PK [35]; PG tables are heaps (OBS; CLUSTER is a one-off reorder needing ACCESS EXCLUSIVE [9]).
- EXPLAIN (PG): cost = startup..total in arbitrary units, rows, width; ANALYZE runs the query (wrap DML in BEGIN/ROLLBACK); compare estimated vs actual rows; nodes Seq Scan, Index Scan, Index Only Scan, Bitmap Heap/Index Scan [15]. MySQL: TRADITIONAL/JSON/TREE formats; EXPLAIN ANALYZE runs the statement, TREE only [39].
- Logical SELECT order (PG): WITH → FROM → WHERE → GROUP BY/aggregates → HAVING → SELECT list → DISTINCT → set ops → ORDER BY → LIMIT → locking [18]. WHERE filters rows before grouping; HAVING filters groups [18].
- GROUP BY: ungrouped columns only inside aggregates or when functionally dependent (PG: grouped PK) [18]; MySQL `ONLY_FULL_GROUP_BY` (default since 5.7.5) rejects nonaggregated, non-dependent columns in SELECT, HAVING **and ORDER BY**; `ANY_VALUE()` escape hatch [40][41].
- Window functions: `OVER (PARTITION BY … ORDER BY …)`; rows are not collapsed; allowed only in SELECT list and ORDER BY; filter via subquery; default frame with ORDER BY is start-of-partition to current row (plus peers) [21]. MySQL 8.4 supports them [55].
- DELETE vs TRUNCATE vs DROP: see B table rows D-D1/D-D2 and comparator below.

**DELETE / TRUNCATE / DROP comparator (from [10][24][42][43][44][56][59][60])**

| | PostgreSQL | MySQL InnoDB | SQL Server | Oracle |
|---|---|---|---|---|
| TRUNCATE rollback in txn | yes | no (implicit commit) | yes | no |
| TRUNCATE resets identity | only `RESTART IDENTITY` | yes (AUTO_INCREMENT) | yes (to seed) | n/a (sequences separate; not checked) |
| TRUNCATE with referencing FK | refused unless CASCADE | fails | fails | fails (CASCADE option for ON DELETE CASCADE children) |
| Fires ON DELETE triggers | no (ON TRUNCATE triggers yes) | no | no | not stated in fetched page |
| DROP TABLE rollback | yes (transactional DDL) | no (implicit commit; atomic DDL only) | yes (transactional DDL, per [89], dated) | no, but recycle bin + FLASHBACK unless PURGE |

**Worked example:** Student(name, subject, marks) from Code p33: show the error, the fix `ORDER BY total DESC`, then `RANK() OVER (ORDER BY SUM(marks) DESC)` and "Nth highest" with `DENSE_RANK`. Index demo: orders(customer_id, created_at) composite; queries on each prefix; EXPLAIN before/after; `WHERE LOWER(email)=…` with and without expression index.

**Common mistakes:** indexing every column; wrong composite column order; functions on indexed columns; trusting EXPLAIN without ANALYZE; ORDER BY non-aggregated column; filtering window results in WHERE.

**Senior angles:** When does the planner prefer a seq scan over an index (low selectivity, many heap fetches) [12][15]? Why index-only scans depend on VACUUM [13][22]? Partial / covering index design for a hot query.

**Visual idea:** B+tree explorer showing three lookup steps with block counters; composite index "phone book" filter showing which predicates use the index; SQL playground (sql.js or PGlite, to decide) running the p33 query.

### C5. Normalization

**Key facts**
- 1NF: no repeating fields/groups [74]. 2NF: no non-key field depends on part of a key. 3NF: no non-key field depends on another non-key field — "the key, the whole key, and nothing but the key" (Kent) [74].
- Formal BCNF: every non-trivial FD α→β has α a superkey. Formal 3NF adds: or each attribute in β−α belongs to some candidate key [75].
- BCNF decomposition is always lossless but may not preserve dependencies; 3NF always has a lossless, dependency-preserving decomposition; testing 3NF is NP-hard [75]. Classic R(J,K,L), {JK→L, L→K} [75].
- 4NF (Fagin 1977): based on multivalued dependencies; strictly stronger than BCNF [76]. Kent: do not store independent multivalued facts together [74]. 5NF: a record should not be reconstructable from smaller records unless they share the same key [74].
- Denormalisation: Kent says there is no obligation to fully normalise when performance requires; normalisation trades retrieval joins for update safety [74].
- Codd 1970 introduced the relational model and a normal form (search-confirmed bibliographic only) [77].

**Worked example:** user/order table → 2NF/3NF split; Student/Subject/Professor BCNF with explicit FDs; Student/Course/Hobby 4NF explosion (2 courses × 3 hobbies = 6 rows).

**Common mistakes:** calling atomic-but-redundant tables "unnormalized"; 2NF "only for composite PKs" as a rule; ignoring dependency preservation; over-normalising read-heavy paths.

**Senior angles:** When to denormalise (read models, CQRS, materialized views); BCNF vs 3NF trade-off; JSON columns vs 1NF.

**Visual idea:** FD/candidate-key calculator (closure, keys, highest NF, BCNF decomposition with dependency-preservation check) and a step-through UNF → 4NF with anomaly buttons.

### C6. Partitioning and sharding

**Key facts**
- PG declarative partitioning: range (lower inclusive, upper exclusive), list, hash (modulus/remainder); DEFAULT partition; pruning at plan and execution time (`enable_partition_pruning`); indexes on parent propagate; unique/PK must include partition keys [17].
- MySQL: RANGE, LIST, RANGE/LIST COLUMNS, HASH, LINEAR HASH, KEY, subpartitioning [48]; HASH = MOD(expr, num) [50]; LIST has no catch-all [49]; unique keys must include partitioning columns [51]; only InnoDB and NDB; InnoDB partitioned tables cannot have FKs; max 8192 partitions [52][53].
- Oracle: interval partitioning auto-creates range partitions; hash algorithm fixed [61].
- Sharding = partitioning across servers. Consistent hashing: membership changes move only a small share of keys [73]; Dynamo uses virtual nodes for even load and heterogeneous capacity [72].
- Hotspots: monotonic keys + range sharding concentrate writes (OBS); hash sharding loses range scans (OBS).

**Worked example:** user_id % 2 vs % 3: count moved keys for ids 1..1000 (≈2/3 move; OBS arithmetic) vs consistent-hash ring with vnodes.

**Common mistakes:** unique constraints without partition key; queries without partition/shard key (fan-out); modulo resharding.

**Senior angles:** Pick a shard key for a multi-tenant SaaS; global secondary indexes; cross-shard transactions (2PC / Saga) and IDs (Snowflake / UUIDv7).

**Visual idea:** partition-pruning visualizer and shard router with "change N" button showing % keys moved vs consistent hashing.

### C7. CAP, PACELC, consistency models

**Key facts**
- Brewer PODC keynote, 19 July 2000: "You can have at most two of these properties for any shared-data system"; ACID vs BASE as a spectrum [64].
- Gilbert & Lynch 2002 (SIGACT News 33(2)): consistency = atomic/linearizable; availability = every request to a non-failing node must result in a response; Theorem 1: impossible to guarantee both in an asynchronous network with message loss; without loss both are achievable [63].
- Brewer 2012 ("CAP Twelve Years Later", IEEE Computer; InfoQ 2012-05-30): 2-of-3 misleading; choose only during partitions; detect → partition mode → recovery; CAP C is single-copy consistency, narrower than ACID C; partition ≈ timeout so latency matters [65].
- Abadi 2012 (IEEE Computer, Feb): PACELC — if Partition, trade A vs C; Else, trade Latency vs Consistency; the ELC trade-off exists all the time in replicated systems [66].
- Kleppmann 2015: CAP definitions ambiguous; availability as liveness has no latency bound; P is a system-model assumption not a property; proposes delay-sensitivity [67].
- Jepsen: linearizable = operations appear atomic in an order consistent with real time; cannot be totally or sticky available [69]; sequential = same total order without real-time constraint [69]; causal = causally related ops in same order everywhere, sticky available [70]; strict serializable = serializable + linearizable [68].
- Spanner: external consistency (stricter than serializability; serial order matches observed commit order) via TrueTime [87].

**Worked example:** two replicas of the address JSON (p6 image); cut link; CP rejects writes on minority side; AP accepts both and later reconciles (LWW loses one).

**Common mistakes:** "CA distributed database"; CAP C = ACID C; "available" includes error replies; ignoring latency (PACELC).

**Senior angles:** Classify PostgreSQL with async replicas, Cassandra QUORUM, MongoDB majority; explain why R + W > N still is not linearizable in Dynamo-style systems (Abadi notes they cannot reach full G&L consistency even then) [66].

**Visual idea:** CAP/PACELC partition simulator with latency slider and consistency-level selector.

### C8. Replication

**Key facts**
- PG streaming replication is asynchronous by default; data loss on failover proportional to lag; synchronous via `synchronous_standby_names` (FIRST/ANY quorum) and `synchronous_commit` (`remote_write`, `on`, `remote_apply` — apply makes changes visible on standby); hot standby serves read-only queries [23].
- MySQL replication async by default; semisynchronous waits for ≥1 replica to receive and log (not apply) events; falls back to async on timeout [54].
- Leaderless (Dynamo): N replicas, R/W quorums, R + W > N quorum-like; sloppy quorum + hinted handoff for availability; vector clocks for conflicts; Merkle-tree anti-entropy [72]. Cassandra: writes sent to all replicas, CL controls how many acks; LWW timestamps need synced clocks [73].
- Multi-leader: not researched from a primary source this phase (see E).

**Common mistakes:** reading from async replica right after write (read-your-writes violation); assuming semisync = no data loss; LWW silently dropping writes.

**Senior angles:** Read-your-writes routing strategies; `remote_apply` vs causal tokens; failover and split brain.

**Visual idea:** leader → followers lag animation with "read from replica" button showing stale reads; quorum (N, R, W) sliders.

### C9. SQL vs NoSQL, LSM vs B-tree (brief)

- Families: key-value / wide-column (Dynamo, Cassandra) [72][73], document (MongoDB) [86], relational + distributed SQL (Spanner) [87]. Graph not researched.
- MongoDB supports multi-document ACID transactions on replica sets and sharded clusters, but recommends data modelling (embedding) to minimise them; distributed transactions cost more [86].
- LSM-tree (O'Neil et al. 1996, Acta Informatica): batch index changes in memory and merge to disk components to cut I/O of real-time B-tree maintenance [84]. RocksDB: WAL + memtable → sorted SST files in levels; compaction drops overwritten/deleted keys; leveled favours space, universal favours lower write amplification at more space/read amplification; Bloom filters skip files [85].
- B-tree: update in place, good point/range reads; writes cost per index [82] (OBS contrast).

---

## D. Conflicts

1. **CAP "pick 2"**: Brewer 2000 slides say "at most two" [64]; Brewer 2012 calls this misleading [65]. Trust Brewer 2012 + Gilbert & Lynch [63] (formal) and teach the 2000 framing as legacy.
2. **What "CA" means**: Brewer 2012 accepts CA probabilistically for single-site systems [65]; Kleppmann says CA vs CP distinction is unclear and counter-intuitive [67]. Teach: CA is only meaningful when partitions are assumed impossible (non-distributed); avoid the label for distributed systems.
3. **Are C, A, P binary?** Brewer: properties are continuous [65]; Kleppmann: in G&L's formalisation they are binary safety/liveness properties [67]. Both are right in their frames; use the formal frame for the theorem, the continuous frame for engineering.
4. **Repeatable Read meaning**: SQL standard RR permits phantoms [7]; PG RR = SI, no phantoms but write skew [7]; InnoDB RR = snapshot for plain SELECT, but DML sees latest committed rows and locking reads use next-key locks [30][32]; Berenson: SI and locking RR are incomparable [62]. Trust vendor docs for engine behaviour, Berenson for theory.
5. **Jepsen availability classes**: a WebFetch summary placed serializable/linearizable as "at most sticky"; the Jepsen linearizable page itself says it cannot be totally *or* sticky available [69]. Trust the model page.
6. **PDF vs sources on FK targets, TRUNCATE rollback, DROP irreversibility, isolation meaning**: see B; vendor docs win.
7. **DDIA 2e date**: O'Reilly listing Feb 2026 vs Kleppmann blog March 2026 [88]. Immaterial; cite March 2026 (author).
8. **ONLY_FULL_GROUP_BY version**: 5.7 manual page did not state 5.7.5; release notes (search result) and MySQL blog say 5.7.5 [41]. Trust release notes.

---

## E. Uncertain items

- **UNVERIFIED** Transaction state model (Active / Partially Committed / Failed / Aborted / Committed / Terminated, PDF p7): standard textbook content, no source fetched.
- **UNVERIFIED (not executed)** PostgreSQL / SQL Server / Oracle error for `ORDER BY marks` in the p33 query. MySQL rejection is documented [40]; PG doc rule covers SELECT list; ORDER BY rejection in PG is ASSUME (high confidence).
- **ASSUME** InnoDB RR lost update: derived from [32] (DML sees latest committed version) — not a quoted statement; recommend a runnable demo before publishing.
- **ASSUME** MySQL hash join introduced 8.0.18 and EXPLAIN ANALYZE 8.0.18, CHECK constraints enforced from 8.0.16, window functions 8.0.2 — release notes not fetched.
- **UNVERIFIED** MariaDB FULL OUTER JOIN support (not checked).
- **UNVERIFIED** Oracle UNIQUE with multiple NULLs; Oracle TRUNCATE trigger behaviour and implicit commit (fetched page did not state them).
- **UNVERIFIED** SQL Server transactional DROP TABLE: only the 2012 PostgreSQL wiki comparison [89] (dated) supports it.
- **UNVERIFIED** MySQL 26.10 labelled Innovation: from search snippet of an Oracle blog (fetch 403); release-model page says calendar version does not imply maturity [2].
- **UNVERIFIED** MySQL 8.0 EOL April 2026 / 8.0.46 final: search snippet of official release notes, not fetched [6].
- **UNVERIFIED** Cross-shard join support in Vitess / Citus / ShardingSphere; CockroachDB/YugabyteDB claims; multi-leader replication details; "vertical sharding" terminology.
- **ASSUME** Oracle hash partitioning "power of two" recommendation: not found in fetched Oracle page [61].
- Fagin 1977 and Codd 1970: bibliographic facts from search results only; papers not opened [76][77]. O'Neil LSM paper: search-result summary only [84].

---

## F. Sources

All retrieved 2026-12-02 unless marked.

1. Versioning Policy — PostgreSQL Global Development Group — https://www.postgresql.org/support/versioning/ — 2026-12-02 — official
2. MySQL 26.10 Reference Manual: MySQL Releases (LTS and Innovation) — Oracle — https://dev.mysql.com/doc/refman/26.10/en/mysql-releases.html — 2026-12-02 — official
3. MySQL 9.7 Release Notes (index) — Oracle — https://dev.mysql.com/doc/relnotes/mysql/9.7/en/ — 2026-12-02 — official
4. MySQL 8.4 Release Notes (index) — Oracle — https://dev.mysql.com/doc/relnotes/mysql/8.4/en/ — 2026-12-02 — official
5. MySQL 26.10 Release Notes (index) — Oracle — https://dev.mysql.com/doc/relnotes/mysql/26.10/en/ — 2026-12-02 — official
6. MySQL 8.0 Release Notes (EOL note, via search snippet only) — Oracle — https://dev.mysql.com/doc/relnotes/mysql/8.0/en/ — 2026-12-02 — official (not fetched)
7. 13.2 Transaction Isolation (PostgreSQL 19) — PGDG — https://www.postgresql.org/docs/current/transaction-iso.html — 2026-12-02 — official
8. 13.1 MVCC Introduction — PGDG — https://www.postgresql.org/docs/current/mvcc-intro.html — 2026-12-02 — official
9. 13.3 Explicit Locking — PGDG — https://www.postgresql.org/docs/current/explicit-locking.html — 2026-12-02 — official
10. TRUNCATE — PGDG — https://www.postgresql.org/docs/current/sql-truncate.html — 2026-12-02 — official
11. 5.5 Constraints — PGDG — https://www.postgresql.org/docs/current/ddl-constraints.html — 2026-12-02 — official
12. 11.3 Multicolumn Indexes — PGDG — https://www.postgresql.org/docs/current/indexes-multicolumn.html — 2026-12-02 — official
13. 11.9 Index-Only Scans and Covering Indexes — PGDG — https://www.postgresql.org/docs/current/indexes-index-only-scans.html — 2026-12-02 — official
14. 11.2 Index Types — PGDG — https://www.postgresql.org/docs/current/indexes-types.html — 2026-12-02 — official
15. 14.1 Using EXPLAIN — PGDG — https://www.postgresql.org/docs/current/using-explain.html — 2026-12-02 — official
16. Planner/Optimizer — PGDG — https://www.postgresql.org/docs/current/planner-optimizer.html — 2026-12-02 — official
17. 5.12 Table Partitioning — PGDG — https://www.postgresql.org/docs/current/ddl-partitioning.html — 2026-12-02 — official
18. SELECT — PGDG — https://www.postgresql.org/docs/current/sql-select.html — 2026-12-02 — official
19. Subquery Expressions — PGDG — https://www.postgresql.org/docs/current/functions-subquery.html — 2026-12-02 — official
20. Comparison Functions and Operators — PGDG — https://www.postgresql.org/docs/current/functions-comparison.html — 2026-12-02 — official
21. 3.5 Window Functions (tutorial) — PGDG — https://www.postgresql.org/docs/current/tutorial-window.html — 2026-12-02 — official
22. Routine Vacuuming — PGDG — https://www.postgresql.org/docs/current/routine-vacuuming.html — 2026-12-02 — official
23. Log-Shipping Standby Servers (streaming / synchronous replication) — PGDG — https://www.postgresql.org/docs/current/warm-standby.html — 2026-12-02 — official
24. CREATE INDEX — PGDG — https://www.postgresql.org/docs/current/sql-createindex.html — 2026-12-02 — official
25. PostgreSQL 18 Release Notes — PGDG — https://www.postgresql.org/docs/18/release-18.html — 2026-12-02 — official
26. Identity Columns — PGDG — https://www.postgresql.org/docs/current/ddl-identity-columns.html — 2026-12-02 — official
27. MySQL 8.4: JOIN Clause — Oracle — https://dev.mysql.com/doc/refman/8.4/en/join.html — 2026-12-02 — official
28. MySQL 9.7: JOIN Clause — Oracle — https://dev.mysql.com/doc/refman/9.7/en/join.html — 2026-12-02 — official
29. MySQL 26.10: JOIN Clause — Oracle — https://dev.mysql.com/doc/refman/26.10/en/join.html — 2026-12-02 — official
30. MySQL 8.4: Transaction Isolation Levels (InnoDB) — Oracle — https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html — 2026-12-02 — official
31. MySQL 8.4: InnoDB Locking — Oracle — https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html — 2026-12-02 — official
32. MySQL 8.4: Consistent Nonlocking Reads — Oracle — https://dev.mysql.com/doc/refman/8.4/en/innodb-consistent-read.html — 2026-12-02 — official
33. MySQL 8.4: InnoDB Multi-Versioning — Oracle — https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html — 2026-12-02 — official
34. MySQL 8.4: Deadlocks in InnoDB — Oracle — https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks.html — 2026-12-02 — official
35. MySQL 8.4: Clustered and Secondary Indexes — Oracle — https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html — 2026-12-02 — official
36. MySQL 8.4: Multiple-Column Indexes — Oracle — https://dev.mysql.com/doc/refman/8.4/en/multiple-column-indexes.html — 2026-12-02 — official
37. MySQL 8.4: Range Optimization (Skip Scan) — Oracle — https://dev.mysql.com/doc/refman/8.4/en/range-optimization.html — 2026-12-02 — official
38. MySQL 8.4: Hash Join Optimization — Oracle — https://dev.mysql.com/doc/refman/8.4/en/hash-joins.html — 2026-12-02 — official
39. MySQL 8.4: EXPLAIN Statement — Oracle — https://dev.mysql.com/doc/refman/8.4/en/explain.html — 2026-12-02 — official
40. MySQL 8.4: MySQL Handling of GROUP BY — Oracle — https://dev.mysql.com/doc/refman/8.4/en/group-by-handling.html — 2026-12-02 — official
41. Changes in MySQL 5.7.5 (release notes) and "MySQL 5.7: only_full_group_by Improved…" (MySQL blog) — Oracle — https://dev.mysql.com/doc/relnotes/mysql/5.7/en/news-5-7-5.html ; https://dev.mysql.com/blog-archive/mysql-5-7-only_full_group_by-improved-recognizing-functional-dependencies-enabled-by-default/ — 2026-12-02 — official (via search snippets)
42. MySQL 8.4: TRUNCATE TABLE — Oracle — https://dev.mysql.com/doc/refman/8.4/en/truncate-table.html — 2026-12-02 — official
43. MySQL 8.4: Statements That Cause an Implicit Commit — Oracle — https://dev.mysql.com/doc/refman/8.4/en/implicit-commit.html — 2026-12-02 — official
44. MySQL 8.4: Atomic Data Definition Statement Support — Oracle — https://dev.mysql.com/doc/refman/8.4/en/atomic-ddl.html — 2026-12-02 — official
45. MySQL 8.4: FOREIGN KEY Constraints — Oracle — https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html — 2026-12-02 — official
46. Bug #114838 "8.4.0 requires unique constraint for FK" — MySQL Bugs — https://bugs.mysql.com/bug.php?id=114838 — 2026-12-02 — official (via search summary)
47. MySQL 8.4: CREATE INDEX — Oracle — https://dev.mysql.com/doc/refman/8.4/en/create-index.html — 2026-12-02 — official
48. MySQL 8.4: Partitioning Types — Oracle — https://dev.mysql.com/doc/refman/8.4/en/partitioning-types.html — 2026-12-02 — official
49. MySQL 8.4: LIST Partitioning — Oracle — https://dev.mysql.com/doc/refman/8.4/en/partitioning-list.html — 2026-12-02 — official
50. MySQL 8.4: HASH Partitioning — Oracle — https://dev.mysql.com/doc/refman/8.4/en/partitioning-hash.html — 2026-12-02 — official
51. MySQL 8.4: Partitioning Keys, Primary Keys, and Unique Keys — Oracle — https://dev.mysql.com/doc/refman/8.4/en/partitioning-limitations-partitioning-keys-unique-keys.html — 2026-12-02 — official
52. MySQL 8.4: Partitioning Limitations Relating to Storage Engines — Oracle — https://dev.mysql.com/doc/refman/8.4/en/partitioning-limitations-storage-engines.html — 2026-12-02 — official
53. MySQL 8.4: Restrictions and Limitations on Partitioning — Oracle — https://dev.mysql.com/doc/refman/8.4/en/partitioning-limitations.html — 2026-12-02 — official
54. MySQL 8.4: Semisynchronous Replication — Oracle — https://dev.mysql.com/doc/refman/8.4/en/replication-semisync.html — 2026-12-02 — official
55. MySQL 8.4: Window Functions — Oracle — https://dev.mysql.com/doc/refman/8.4/en/window-functions.html — 2026-12-02 — official
56. TRUNCATE TABLE (Transact-SQL) — Microsoft Learn — https://learn.microsoft.com/en-us/sql/t-sql/statements/truncate-table-transact-sql — 2026-12-02 — official
57. Unique constraints and check constraints — Microsoft Learn — https://learn.microsoft.com/en-us/sql/relational-databases/tables/unique-constraints-and-check-constraints — 2026-12-02 — official
58. NEWSEQUENTIALID (Transact-SQL) — Microsoft Learn — https://learn.microsoft.com/en-us/sql/t-sql/functions/newsequentialid-transact-sql — 2026-12-02 — official
59. TRUNCATE TABLE (Oracle Database 23ai SQL Reference) — Oracle — https://docs.oracle.com/en/database/oracle/oracle-database/23/sqlrf/TRUNCATE-TABLE.html — 2026-12-02 — official
60. DROP TABLE (Oracle Database 23ai SQL Reference) — Oracle — https://docs.oracle.com/en/database/oracle/oracle-database/23/sqlrf/DROP-TABLE.html — 2026-12-02 — official
61. Partitioning Concepts (VLDB and Partitioning Guide 23ai) — Oracle — https://docs.oracle.com/en/database/oracle/oracle-database/23/vldbg/partition-concepts.html — 2026-12-02 — official
62. Berenson, Bernstein, Gray, Melton, O'Neil, O'Neil, "A Critique of ANSI SQL Isolation Levels", SIGMOD 1995 (MSR-TR-95-51) — arXiv — https://arxiv.org/abs/cs/0701157 (PDF https://arxiv.org/pdf/cs/0701157) — 2026-12-02 — paper
63. Gilbert & Lynch, "Brewer's Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services", SIGACT News 33(2), 2002 — author copy (NUS) — https://www.comp.nus.edu.sg/~gilbert/pubs/BrewersConjecture-SigAct.pdf — 2026-12-02 — paper
64. Brewer, "Towards Robust Distributed Systems", PODC keynote slides, 19 July 2000 — UC Berkeley — https://people.eecs.berkeley.edu/~brewer/cs262b-2004/PODC-keynote.pdf — 2026-12-02 — primary
65. Brewer, "CAP Twelve Years Later: How the 'Rules' Have Changed" (IEEE Computer 2012; InfoQ republication 2012-05-30) — InfoQ — https://www.infoq.com/articles/cap-twelve-years-later-how-the-rules-have-changed/ — 2026-12-02 — paper
66. Abadi, "Consistency Tradeoffs in Modern Distributed Database System Design", IEEE Computer, Feb 2012 — author copy (UMD) — https://cs.umd.edu/~abadi/papers/abadi-pacelc.pdf — 2026-12-02 — paper
67. Kleppmann, "A Critique of the CAP Theorem", 2015 — arXiv / Cambridge — https://arxiv.org/abs/1509.05393 (PDF https://www.cl.cam.ac.uk/research/dtg/www/files/publications/public/mk428/cap-critique.pdf) — 2026-12-02 — paper
68. Consistency Models — Jepsen — https://jepsen.io/consistency/models — 2026-12-02 — secondary (expert reference)
69. Linearizability — Jepsen — https://jepsen.io/consistency/models/linearizable — 2026-12-02 — secondary (expert reference)
70. Causal Consistency — Jepsen — https://jepsen.io/consistency/models/causal — 2026-12-02 — secondary (expert reference)
71. Snapshot Isolation — Jepsen — https://jepsen.io/consistency/models/snapshot-isolation — 2026-12-02 — secondary (expert reference)
72. DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP 2007 — All Things Distributed — https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf — 2026-12-02 — paper
73. Dynamo (Cassandra architecture, docs 5.0) — Apache Cassandra — https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html — 2026-12-02 — official
74. Kent, "A Simple Guide to Five Normal Forms in Relational Database Theory", CACM 26(2), Feb 1983 — bkent.net — https://www.bkent.net/Doc/simple5.htm — 2026-12-02 — paper
75. Silberschatz, Korth, Sudarshan, *Database System Concepts*, Ch. 7 slides (Purdue CS348 mirror) — Purdue — https://www.cs.purdue.edu/homes/aref/Spring2019CS348/slides/2019-ch7-DatabaseDesign-NormalizationTheory.pdf — 2026-12-02 — book (slides)
76. Fagin, "Multivalued Dependencies and a New Normal Form for Relational Databases", ACM TODS 2(3), 1977 — ACM (DOI) — https://www.doi.org/10.1145/320557.320571 — 2026-12-02 — paper (search result only)
77. Codd, "A Relational Model of Data for Large Shared Data Banks", CACM 13(6), 1970 — UMich copy — https://web.eecs.umich.edu/~michjc/eecs584/Papers/codd_1970.pdf — 2026-12-02 — paper (search result only)
78. Anatomy of an SQL Index — Use The Index, Luke (Markus Winand) — https://use-the-index-luke.com/sql/anatomy — 2026-12-02 — secondary (expert)
79. Slow Indexes, Part I — Use The Index, Luke — https://use-the-index-luke.com/sql/anatomy/slow-indexes — 2026-12-02 — secondary (expert)
80. Concatenated Indexes — Use The Index, Luke — https://use-the-index-luke.com/sql/where-clause/the-equals-operator/concatenated-keys — 2026-12-02 — secondary (expert)
81. Case-insensitive search using UPPER or LOWER — Use The Index, Luke — https://use-the-index-luke.com/sql/where-clause/functions/case-insensitive-search — 2026-12-02 — secondary (expert)
82. Insert — Use The Index, Luke — https://use-the-index-luke.com/sql/dml/insert — 2026-12-02 — secondary (expert)
83. RFC 9562, Universally Unique IDentifiers (UUIDs), May 2024 — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc9562.html — 2026-12-02 — primary (standard)
84. O'Neil, Cheng, Gawlick, O'Neil, "The Log-Structured Merge-Tree (LSM-Tree)", Acta Informatica 33, 1996 — Springer — https://link.springer.com/article/10.1007/s002360050048 — 2026-12-02 — paper (search result only)
85. RocksDB Overview — RocksDB wiki (Meta) — https://github.com/facebook/rocksdb/wiki/RocksDB-Overview — 2026-12-02 — official
86. Transactions — MongoDB Manual — https://www.mongodb.com/docs/manual/core/transactions/ — 2026-12-02 — official
87. TrueTime and external consistency — Google Cloud Spanner docs — https://docs.cloud.google.com/spanner/docs/true-time-external-consistency — 2026-12-02 — official
88. "Designing Data-Intensive Applications, 2nd edition" — Martin Kleppmann (blog) — https://martin.kleppmann.com/2026/03/24/designing-data-intensive-applications-2e.html — 2026-12-02 — book (publication facts only)
89. Transactional DDL in PostgreSQL: A Competitive Analysis (last edited 2012, dated) — PostgreSQL Wiki — https://wiki.postgresql.org/wiki/Transactional_DDL_in_PostgreSQL:_A_Competitive_Analysis — 2026-12-02 — secondary (dated)
90. MySQL 8.4: autocommit, Commit, and Rollback — Oracle — https://dev.mysql.com/doc/refman/8.4/en/innodb-autocommit-commit-rollback.html — **2026-12-03** — official
91. java.sql.Connection (Java SE 25 API) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.sql/java/sql/Connection.html — **2026-12-03** — official

---

## G. Fetch failures

| # | URL | Error | Workaround |
|---|---|---|---|
| 1 | https://blogs.oracle.com/mysql/mysql-october-2026-ga-releases-now-available | HTTP 403 Forbidden | Used dev.mysql.com release-notes indexes [3][4][5] and release-model page [2]; 26.10 "Innovation" label left in E |
| 2 | https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/ch06.html | HTTP 403 Forbidden | DDIA not used for content; primary sources cited instead |
| 3 | https://dev.mysql.com/doc/refman/8.4/en/unique-key-optimization.html | HTTP 404 (guessed URL) | Used MySQL CREATE INDEX page [47] |
| 4 | https://jepsen.io/consistency | Fetched, but page lacked the model hierarchy | Used /consistency/models and per-model pages [68]–[71] |
| 5 | https://www.comp.nus.edu.sg/~gilbert/pubs/BrewersConjecture-SigAct.pdf | WebFetch could not parse PDF (compressed streams) | Saved PDF read locally with pdftotext |
| 6 | https://cs.umd.edu/~abadi/papers/abadi-pacelc.pdf | WebFetch returned only XMP metadata | Local pdftotext |
| 7 | https://arxiv.org/pdf/cs/0701157 | WebFetch could not parse PDF | Local pdftotext |
| 8 | https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf | WebFetch could not parse PDF | Local pdftotext |
| 9 | https://www.cs.purdue.edu/homes/aref/Spring2019CS348/slides/2019-ch7-DatabaseDesign-NormalizationTheory.pdf | WebFetch could not parse PDF | Local pdftotext |
| 10 | https://www.cl.cam.ac.uk/research/dtg/www/files/publications/public/mk428/cap-critique.pdf | WebFetch could not parse PDF | Local pdftotext |
| 11 | https://people.eecs.berkeley.edu/~brewer/cs262b-2004/PODC-keynote.pdf | WebFetch could not parse PDF | Local pdftotext |
| 12 | Read tool on saved PDF (gilbert) | "pdftoppm is not installed" | Used pdftotext via Bash instead |
| 13 | https://is.muni.cz/el/fi/podzim2024/PB154/um/ch07-Relational_Database_Design.txt?lang=en | Empty content | Used Purdue mirror [75] |
| 14 | https://cloud.google.com/spanner/docs/true-time-external-consistency | HTTP 301 to docs.cloud.google.com | Refetched redirect target [87] |
| 15 | https://use-the-index-luke.com/sql/anatomy | Fetched; lacked lookup-step detail | Used slow-indexes page [79] |
| 16 | https://dev.mysql.com/doc/refman/5.7/en/group-by-handling.html | Fetched; no 5.7.5 statement | Used search results for 5.7.5 release notes / blog [41] |
| 17 | WebSearch for Oracle hash partitioning power-of-two | No matching result | Oracle concept page [61]; claim left in E |
| 18 | Two WebFetch calls (MySQL autocommit, JDBC Connection) on 2026-12-02 | Session usage limit reached | Retried after resume on 2026-12-03, succeeded [90][91] |
