# Inventory: Database_29Dec25.pdf (22 pages)

Sources read in full: `text/Database_29Dec25.txt` (1020 lines, all 22 pages) and all 16 images `img/Database_p*.png`.
Tags used: FACT (checked against the source text/images), OBS (my observation), HYPO (suspected, unconfirmed), REC (recommendation). Anything marked **[verify P2]** comes from my own knowledge and still needs a Phase 2 source check.

## 1. One-line description

Interview-prep notes on relational database basics: SQL keys, joins, CAP, ACID and transaction states, DELETE/DROP/TRUNCATE, table partitioning, horizontal and vertical sharding (with Java routing code), and normalization from 1NF to 4NF. It is written as prose with SQL and Java snippets, and most of the example tables are screenshots.

## 2. Topic index (every page accounted for)

| Pages | Topic | Subtopics |
|---|---|---|
| 1 – 2 (top) | SQL keys (part 1) | Super key; candidate key (minimal super key); primary key (ALTER TABLE and CREATE TABLE forms, composite PK); alternate key (start of section on p1, ends p2) |
| 2 | SQL keys (part 2) | Foreign key (Employee.Dep_Id → Department.Id), update-locality argument, referential integrity; composite key; "Differences between keys" summary bullets (continue on p3) |
| 3 – 4 (top) | Surrogate keys | Properties; SQL Server IDENTITY(1,1) example; GUID / UNIQUEIDENTIFIER / NEWID() example (INSERT continues on p4) |
| 4 – 5 (top) | SQL joins | Definition; Venn cheat-sheet (C.L. Moffatt image); BOYS / MESSI sample tables; INNER (p4–5), LEFT, RIGHT, FULL OUTER JOIN with query + output image |
| 5 (bottom) – 7 (top) | CAP theorem | Partition makes you choose C or A; CP / AP / CA; C, A, P definitions with bank / ATM / WhatsApp examples; Consistency diagram (p6); Q1 CAP vs ACID; Q2 "limitation of CAP" (p7) |
| 7 – 9 (top) | ACID and transactions | ACID summary; transaction definition; transaction-state table + diagram (p7); Atomicity, Consistency, Isolation, Durability, each with a train-booking example (p7–8); advantages (p8–9) and disadvantages (p9) of ACID |
| 9 | DELETE vs DROP vs TRUNCATE | DML vs DDL, WHERE support, logging, speed |
| 9 (bottom) – 13 (top) | SQL partitioning | Definition; why (pruning, maintenance, availability, lifecycle); horizontal vs vertical; Range (p10), List (p10–11), Hash (p11), Composite range + hash (p11–12), Interval (p12), each with DDL + JDBC snippet; Partitioning vs Indexing table (p12–13) |
| 13 – 18 (top) | Sharding | Definition and motivation; horizontal (row) sharding: range table, variants (range / hash / directory), pros and cons, 6-step worked example with Java router and DataSource factory (p13–15); SELECT routing (p15); vertical (column) sharding: layout, when to use, Java classes, 4-step SQL example, app-level join (p15–17); Vertical sharding vs Normalization table; Horizontal vs Vertical table; DB-level vs app-level implementations; summary; combined H + V tree (p17–18); key-challenges table; second summary (p18) |
| 18 (mid) – 22 | Normalization | Goals; unnormalized table and anomalies (p18); 1NF + Java view (p18–19); 2NF, partial dependency, Order_Product / Product split + Java (p19–20); 3NF with Student / Zip / City example (p20); BCNF with Student / Subject / Professor (p20–21); 4NF with Student / Course / Hobby (p21–22) |

Not covered at all (gaps for a Java backend interview guide), OBS: indexes (B-tree, clustered vs non-clustered, composite / covering, when an index is not used), **isolation levels and read anomalies** (dirty read, non-repeatable read, phantom, lost update, write skew), locking and MVCC, deadlocks in the DB, EXPLAIN / query plans, SQL querying beyond joins (GROUP BY / HAVING, subqueries, CTEs, window functions, "Nth highest salary"), views, stored procedures, triggers, constraints (CHECK, UNIQUE + NULL), ER modelling and cardinality, denormalization, 5NF, replication (leader / follower, read replicas), BASE and eventual consistency, PACELC, NoSQL data models, connection pooling, SQL injection / PreparedStatement rationale.

## 3. Artifacts

### 3a. Images (16; all viewed)

| Image | Page | What it shows | Adds info beyond text? | Transcription / notes |
|---|---|---|---|---|
| Database_p1_0.png | 1 | MySQL result grid of the `employees` table | **Yes**: the text names the schema but never shows the rows | See T1 below |
| Database_p1_1.png | 1 | MySQL console: `Create table Student(S_Id int Not Null, Name varchar(20), Gender varchar(3), Class int, Primary Key(S_Id));` → `Query OK, 0 rows affected (0.75 sec)` | Yes: the "create PK at table creation" sample the text calls "(sample shown in image)" | OBS: the table is `Student` while the surrounding text discusses `Employee`. Inconsistent example. |
| Database_p2_0.png | 2 | MySQL `Select * from Department;` result | **Yes** | See T2 |
| Database_p2_1.png | 2 | MySQL console: `Alter table Employee Add Foreign Key(Dep_Id) References Department(Id);` → `Query OK, 5 rows affected (3.37 sec) Records: 5 Duplicates: 0 Warnings: 0` | **Yes**: the only FK DDL in the PDF | Transcribed |
| Database_p4_0.png | 4 | "SQL JOINS" Venn cheat-sheet, © C.L. Moffatt 2008. Seven panels: LEFT, RIGHT, INNER, LEFT excluding (`WHERE B.Key IS NULL`), RIGHT excluding (`WHERE A.Key IS NULL`), FULL OUTER, FULL OUTER excluding (`WHERE A.Key IS NULL OR B.Key IS NULL`) | **Yes**: the three "excluding" anti-join patterns appear only here | Third-party copyrighted image, so redraw it rather than embed it. The Venn metaphor for joins is widely criticised (it fails for duplicates / 1:N), see issue D-J1 |
| Database_p4_1.png | 4 | Sample data: "BOYS Instance" and "MESSI Instance" | **Yes**: the join examples need this data | See T3 |
| Database_p4_2.png | 4 | INNER JOIN Venn, Boys ∩ Messi | No (decorative) | — |
| Database_p5_0.png | 5 | INNER JOIN output | **Yes** | `ID, NAME: (1, Ram), (4, Dayaram)` |
| Database_p5_1.png | 5 | LEFT JOIN Venn | No | — |
| Database_p5_2.png | 5 | LEFT JOIN output | Yes | `ID, NAME: 1 Ram, 2 Shyam, 3 Ghanshyam, 4 Dayaram, 5 Sitaram` |
| Database_p5_3.png | 5 | RIGHT JOIN output | Yes | `ID, NAME: 1 Ram, 21 Sita, 22 Gita, 4 Dayaram, 23 Babita, 24 Meeta, 25 Rashmi, 26 Shweta` |
| Database_p5_4.png | 5 | RIGHT JOIN Venn | No | — |
| Database_p5_5.png | 5 | FULL JOIN Venn | No | — |
| Database_p5_6.png | 5 | FULL OUTER JOIN output | Yes | `ID, NAME: 1 Ram, 2 Shyam, 3 Ghanshyam, 4 Dayaram, 5 Sitaram, 21 Sita, 22 Gita, 23 Babita, 24 Meeta, 25 Rashmi, 26 Shweta` |
| Database_p6_0.png | 6 | "Consistency" diagram: a Customer talks to two Operators, each backed by a Database; the DBs are linked by a two-way arrow; both hold the same JSON `{"address":{"house_no":15,"apartment":"ABC","city":"New Delhi"}}` | Partly: illustrates replicas holding identical data | Transcribed. Good seed for a CAP simulator |
| Database_p7_0.png | 7 | "Transaction States in DBMS" state diagram | **Yes**: the transitions are not in the text | Active →(Read/Write operations)→ Partially Committed →(Permanent Store)→ Committed → Terminated; Active →(Failure)→ Failed; Partially Committed →(Failure)→ Failed; Failed →(Roll Back)→ Aborted → Terminated |

Image-only tables (transcribed):

**T1 employees (p1, image p1_0)**

| Id | Name | Gender | City | Email | Dep_Id |
|---|---|---|---|---|---|
| 1 | Ajay | M | Delhi | ajay@gmail.com | 1 |
| 2 | Vijay | M | Mumbai | vijay@gmail.com | 2 |
| 3 | Radhika | F | Bhopal | radhika@gmail.com | 1 |
| 4 | Shikha | F | Jaipur | shikha@gmail.com | 2 |
| 5 | Hritik | M | Jaipur | hritik@gmail.com | 2 |

**T2 Department (p2, image p2_0)**

| Id | Name | Location |
|---|---|---|
| 1 | Marketing | Kolkata |
| 2 | Finance | Mumbai |

(OBS: the text says "if the Marketing department shifts from Kolkata to Pune", which matches this data.)

**T3 BOYS / MESSI (p4, image p4_1)**

BOYS(ID, NAME): 1 Ram, 2 Shyam, 3 Ghanshyam, 4 Dayaram, 5 Sitaram
MESSI(ID, NAME, GENDER): 1 Ram M, 21 Sita F, 22 Gita F, 4 Dayaram M, 23 Babita F, 24 Meeta F, 25 Rashmi F, 26 Shweta F

### 3b. Text tables (20)

| Page | Table |
|---|---|
| 7 | Transaction states: Active / Partially Committed / Failed / Committed / Aborted / Terminated + description |
| 12–13 | Partitioning vs Indexing (Purpose, Storage, Query benefit, Best used for) |
| 13 | Example User(user_id, name, email) header only |
| 13 | Shard → data range (Shard 1: 1–1,000; Shard 2: 1,001–2,000; Shard 3: 2,001–3,000) |
| 14 | user_id → shard (101 → shard_1, 102 → shard_2, 103 → shard_1) |
| 15 | Vertical sharding layout: Core (user_id, name, email), Profile (user_id, profile_pic, bio), Address (user_id, address) |
| 17 | Vertical sharding vs Normalization (Goal, DB joins, Databases) |
| 17 | Horizontal vs Vertical (Data split, Schema, Scalability, Use case, Complexity) |
| 18 | Key challenges in DB-level sharding (cross-shard joins, transactions, resharding, indexes, backups) |
| 18 | Unnormalized user / order table (2 rows) |
| 19 | 1NF violation (phones "9999,8888") and the 1NF result |
| 19 | 2NF violation (order_id, product_id, product_name, quantity) |
| 19–20 | 2NF result: Order_Product, Product |
| 20 | 3NF: Student_ID, Student_Name, Zip_Code, City |
| 20 | 3NF result: Students, Locations |
| 21 | BCNF: Student_ID, Subject, Professor (3 rows) |
| 21 | 4NF: Student_ID, Course, Hobby (4 rows) |
| 21–22 | 4NF result: Student_Courses, Student_Hobbies |

### 3c. Formulas / notation

- p11: `hash(user_id) % 4` (hash partition placement)
- p14: `shard_id = user_id % 2`; p17: `user_id % 2 = 0 / 1`
- p8: consistency invariant "seats left + seats booked = total seats"
- p20: functional dependency `X → Y`; p20 transitive chain `Student_ID → Zip_Code → City`; p21 `Professor → Subject`
- p21: multivalued dependency (described in words only; `→→` notation is not used)

### 3d. SQL / code blocks (33, counting the 2 SQL screenshots)

| # | Page | Lang / dialect | Demonstrates |
|---|---|---|---|
| 1 | 1 | SQL (inline, typo "Ater") | `ALTER TABLE Employee ADD PRIMARY KEY(Id)` |
| 2 | 1 (img) | MySQL | CREATE TABLE with table-level PK |
| 3 | 2 (img) | MySQL | ALTER TABLE ADD FOREIGN KEY |
| 4 | 3 | SQL Server | IDENTITY(1,1) surrogate key + 2 INSERTs |
| 5 | 3–4 | SQL Server | UNIQUEIDENTIFIER + NEWID() surrogate key + 2 INSERTs |
| 6–9 | 5 | ANSI SQL | INNER / LEFT / RIGHT / FULL OUTER JOIN on BOYS.id = MESSI.id |
| 10 | 10 | Oracle-like | RANGE partition `orders` by order_date with MAXVALUE |
| 11 | 10 | Java JDBC | PreparedStatement query showing partition pruning |
| 12 | 10–11 | Oracle | LIST partition `customers` by region with DEFAULT |
| 13 | 11 | Java JDBC | Statement with literal region |
| 14 | 11 | Oracle / MySQL | HASH partition `users` PARTITIONS 4 |
| 15 | 11 | Java JDBC | PreparedStatement for hash lookup (**buggy**, see D-P3) |
| 16 | 12 | Oracle / MySQL | Composite RANGE + HASH subpartition |
| 17 | 12 | Java JDBC | Two-parameter PreparedStatement |
| 18 | 12 | Oracle | INTERVAL partitioning with NUMTOYMINTERVAL |
| 19 | 14 | pseudo | `shard_id = user_id % 2` |
| 20–21 | 14 | SQL (MySQL-ish) | CREATE DATABASE user_shard_1 / 2 + identical `users` tables |
| 22 | 14 | Java | `UserShardRouter.getShardId` (modulo) |
| 23 | 15 | Java | `DataSourceFactory.getDataSource(shardId)` |
| 24 | 15 | Java | Routing a query to one shard |
| 25 | 15–16 | Java | UserCore / UserProfile / UserService stubs (vertical sharding) |
| 26–27 | 16 | SQL (MySQL-ish) | `user_core_db.user_core`, `user_profile_db.user_profile` (TEXT, BLOB) |
| 28 | 16 | SQL | INSERTs into both vertical shards |
| 29 | 16 | Java | Application-level join (`coreRepo`, `profileRepo`, `merge` are undefined) |
| 30 | 17 | ASCII tree | Combined horizontal + vertical sharding |
| 31 | 19 | Java | `List<String> phoneNumbers`: 1NF violation if stored in one column |
| 32 | 19 | Java | User + UserPhone (1NF) |
| 33 | 20 | Java | OrderProduct + Product (2NF) |

## 4. Quality issues

Confidence: H = high, M = medium, L = low. Factual items flagged **[verify P2]** come from my own knowledge and still need a cited source.

### 4a. Text-extraction glitches

| ID | Page | Quote | Problem | Conf |
|---|---|---|---|---|
| D-X1 | 10, 11, 12 | " The database automatically scans only partition p_2024" / " Only the p_asia partition is scanned." | A Wingdings arrow glyph in front of each "Explanation" line was dropped (lines 425, 458, 486, 523), leaving a bare leading space. Cosmetic. | H |
| D-X2 | 6 | lone line "C" before "Consistency –" | Stray character, probably a drop-cap or diagram label. Remove. | H |
| D-X3 | 20 | "for every non-trivial functional dependency (X→Y), 𝑋 is a superkey" | Math-italic 𝑋 (U+1D44B) mixed with plain X. Normalise to plain text or KaTeX. | H |
| D-X4 | 18 | "o Multiple DBs" | Sub-bullets extracted as the letter "o". | H |
| D-X5 | 4–5 | the join section | Sample tables and all outputs are images only. The text alone is unusable without T3 and the outputs. | H |
| D-X6 | 13, 15 | "Example Table: User / user_id name email" | Header-only tables collapse to one line. | M |

### 4b. Typos and wording

| ID | Page | Quote | Problem | Conf |
|---|---|---|---|---|
| D-T1 | 1 | "Ater table Employee Add Primary Key(Id);" | "Ater" should be "Alter" (SQL would fail) | H |
| D-T2 | 1 | "alter an already created to add the Primary key" | Missing word "table" | H |
| D-T3 | 3 | "-- Inserts two rows into the Well table." | Copy-paste leftover; should be "Student table" | H |
| D-T4 | 1 | "Super key is a single key or a group of multiple keys" | Should be "an attribute or set of attributes". The same sloppy wording is repeated for the candidate key and on p2. | M |
| D-T5 | 6 | "the ACID theorem" | ACID is a set of properties, not a theorem | H |
| D-T6 | 21 | "they are independent of multivalued facts" | Garbled; should be "they are independent multivalued facts" | M |
| D-T7 | 5 | "SQL Joins - ... creating a unified result set" | Fine; but "BOYS table represents a set of all the boys and MESSI ... all boys who love to watch Messi" while MESSI contains six F rows (Sita, Gita, …) | H (inconsistency) |
| D-T8 | 3 | "SURROGATE" in caps throughout | Style; normalise to "surrogate" | L |

### 4c. Factual / technical errors

| ID | Page | Quote | Problem | Conf |
|---|---|---|---|---|
| D-K1 | 2 | "Foreign key is an attribute which is a Primary key in its parent table" | An FK can reference any candidate key (PRIMARY KEY or UNIQUE constraint), not only the PK. Repeated in the p3 summary bullet. | H |
| D-K2 | 2 | "The Foreign key allows you to create a relationship ... thereby ensuring normalization" | FKs enforce referential integrity. They do not ensure normalization. | H |
| D-K3 | 1 | "The value for the Candidate key is unique and non-null ... every table must have at least one Candidate key" | True in relational theory. In SQL, a table can have no key (bag semantics), and an alternate key implemented as UNIQUE usually allows NULLs (multiple NULLs in most DBs; SQL Server allows one). Worth a "theory vs SQL" note. **[verify P2]** for the per-vendor NULL rules. | M |
| D-K4 | 3 | "It is suitable for usage in data warehouses. They are never used for any business logic" | Over-generalised. Surrogate keys are the default in OLTP too (and in JPA `@GeneratedValue`). Also no natural-vs-surrogate trade-off is given (stability vs duplicate detection; keep a UNIQUE on the natural key). | M |
| D-K5 | 3 | "SQL Server GUID ... NEWID()" | Missing: random GUID PKs fragment clustered indexes. NEWSEQUENTIALID() / UUIDv7 are the usual fix. **[verify P2]** | M |
| D-J1 | 4 | "The inner join gives the intersection of two tables, i.e., rows which are common in both the tables" | Joins are not set intersections: they combine columns, and a 1:N match multiplies rows. The Venn analogy (p4 image) misleads for duplicates. | H |
| D-J2 | 5 (images) | INNER JOIN output shows only `ID, NAME` | `SELECT *` on the join returns BOYS.ID, BOYS.NAME, MESSI.ID, MESSI.NAME, MESSI.GENDER. The LEFT output omits the NULL-filled MESSI columns, the RIGHT output omits the NULL BOYS columns, and the FULL output fakes a single merged ID column (that would need `COALESCE`). The outputs are simplified to the point of being wrong. | H |
| D-J3 | 5 | "SELECT * FROM BOYS FULL OUTER JOIN MESSI ..." | Dialect: MySQL / MariaDB do not support FULL OUTER JOIN (emulate it with LEFT JOIN UNION RIGHT JOIN). The screenshots elsewhere are MySQL. **[verify P2]** | H |
| D-J4 | 5 | "Suppose we want ID and Name of all the people who love watching Messi play" | Says ID and Name but the query is `SELECT *`. The obvious way to do it is just `SELECT ... FROM MESSI`, so this is a poor motivator for RIGHT JOIN. | M |
| D-C1 | 6 (Q1) | "you can only achieve two out of these three properties" | Contradicts the (better) p5 framing. The "pick 2 of 3" phrasing is considered misleading: P is not optional, and the choice applies only during a partition (Brewer 2012 "CAP Twelve Years Later"). **[verify P2]** | H |
| D-C2 | 7 (Q2) | "network partitions are relatively rare ... it is possible to achieve both consistency and availability simultaneously, effectively violating the CAP theorem" | Wrong. With no partition, CAP imposes no constraint, so getting C and A then does not violate it. The real limitations: binary definitions, ignores latency (PACELC: Else Latency vs Consistency), C means linearizability only, and A means every non-failed node responds. | H |
| D-C3 | 6 | "having a system that maintains consistency instantaneously and globally is near impossible. Therefore, the goal is to make this transition fast enough" | Conflates CAP consistency (linearizability: every read sees the latest write) with eventual consistency or replication lag. | M |
| D-C4 | 6 | "the user should get a response even if the operation was unsuccessful" | CAP availability means every request to a non-failing node gets a **non-error** response. An error does not count as available. | M |
| D-C5 | 6 | "Hence, a NoSQL distributed database is either characterized as CP or AP. CA type databases are generally the monolithic databases" | Simplification. Many systems are tunable per operation (Cassandra consistency levels, MongoDB read / write concerns), and distributed SQL (Spanner, CockroachDB) chooses CP. **[verify P2]** | M |
| D-C6 | 6–7 | Q1 CAP vs ACID | Omits the key point that the C in CAP is not the C in ACID (replica agreement vs integrity constraints). No BASE. | H (missing) |
| D-A1 | 8 | "if two users simultaneously try to book the only available seat ... According to atomicity, the first user ... will reserve the seat ... the second user's transaction will be rolled back" | That scenario is about isolation / concurrency control, not atomicity. The same example is reused for Isolation on the same page, so the two properties blur. | H |
| D-A2 | 8 | "Sometimes, a current operation will be running and then, an operation with a higher priority enters. This discontinues the current operation" | Not a meaningful atomicity example (DBMSs do not pre-empt transactions by "priority" this way). Remove or replace with the bank-transfer debit / credit example. | M |
| D-A3 | 8 | "Isolation is an ACID Property in DBMS where no data from one database should impact the other ... if two actions are conducted on two different databases" | Wrong. Isolation concerns concurrent **transactions** on the same database, not separate databases. | H |
| D-A4 | 8 | "when the operation on the first state of the database is finished, the process on the second state of the database should begin" and "Transactions are serialized" | Presents serial execution as what isolation means. Real DBs offer isolation **levels** (READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ, SERIALIZABLE, plus SNAPSHOT) with different permitted anomalies. None of this appears anywhere in the PDF. This is the largest content gap for interviews. | H |
| D-A5 | 8 | "not be visible to other transactions until the change is committed to the memory" | Committed to the database (durable log), not "memory". Also only true at READ COMMITTED and above. | M |
| D-A6 | 8 | "Every time we make a change, we must use the COMMIT command" | Most clients (MySQL, PostgreSQL, JDBC default) autocommit. Durability is achieved through write-ahead / redo logs, which are not mentioned. The durability "example" describes a disaster rather than the mechanism. | M |
| D-A7 | 8 | Consistency defined via the "seats left + booked = total" invariant | Acceptable, but should say that DB-enforced consistency comes from constraints (PK / FK / CHECK / triggers) and the rest is the application's responsibility. | L |
| D-A8 | 7 | "Failed: Transaction fails database recovery system checks." / "Aborted: Transaction fails tests" | Vague. Failed = normal execution can no longer proceed. Aborted = rolled back, DB restored to pre-transaction state; then restart or kill. | M |
| D-A9 | 8 | "Concurrency Control: ACID properties enable simultaneous access to data without conflicts" | ACID does not remove conflicts. Concurrency control (locks / MVCC) resolves them. | L |
| D-D1 | 9 | "DROP ... it cannot be undone" | Vendor-dependent. PostgreSQL and SQL Server DDL is transactional (DROP can be rolled back inside a transaction), and Oracle has the recycle bin / FLASHBACK TABLE. **[verify P2]** | M |
| D-D2 | 9 | "TRUNCATE ... It is also a DDL command ... does not log individual row deletions" | Missing caveats: it is transactional and can be rolled back in PostgreSQL / SQL Server but auto-commits in Oracle / MySQL; it resets identity / auto-increment (MySQL, SQL Server; PostgreSQL needs RESTART IDENTITY); it is blocked by referencing FKs; it does not fire DELETE triggers; it is page-deallocation logged, not "not logged". **[verify P2]** | M |
| D-D3 | 9 | "DELETE ... generates individual row delete statements" | Imprecise. DELETE is a single statement that logs each row. | L |
| D-P1 | 10 | `PARTITION BY RANGE (order_date) ( PARTITION p_2023 VALUES LESS THAN ('2024-01-01') ...` | No dialect stated. As written this is Oracle-style and relies on implicit string → DATE conversion (NLS_DATE_FORMAT). Oracle prefers `DATE '2024-01-01'` / TO_DATE. MySQL requires `RANGE COLUMNS(order_date)` or `RANGE (YEAR(order_date))`. PostgreSQL uses `CREATE TABLE ... PARTITION OF ... FOR VALUES FROM (...) TO (...)`. **[verify P2]** | H (missing dialect) / M (exact behaviour) |
| D-P2 | 11 | `PARTITION p_asia VALUES ('INDIA', 'JAPAN'), ... VALUES (DEFAULT)` | Oracle syntax. MySQL uses `VALUES IN (...)` and has no DEFAULT list partition. PostgreSQL uses `FOR VALUES IN (...)` / `DEFAULT`. **[verify P2]** | M |
| D-P3 | 11 | `String sql = "SELECT * FROM users WHERE user_id = 101"; PreparedStatement ps = ...; ps.setInt(1, 101);` | **Bug**: there is no `?` placeholder, so `setInt(1, …)` throws SQLException (parameter index out of range). Should be `WHERE user_id = ?`. | H |
| D-P4 | 11 | "Database computes hash(user_id) % 4" | Simplification. Oracle uses linear hashing (power-of-2 partition counts recommended); MySQL HASH uses MOD of the expression; MySQL LINEAR HASH differs. **[verify P2]** | L |
| D-P5 | 12 | INTERVAL partitioning `NUMTOYMINTERVAL` | Oracle-only. Should say so explicitly ("Oracle-like" is vague). PostgreSQL needs pg_partman or similar. | M |
| D-P6 | 12 | Partitioning vs Indexing: "Storage — Physically separates data / Logical structure" | An index is a physical structure too (a separate B-tree with its own pages). The "logical" label is misleading. | M |
| D-P7 | 10–12 | JDBC "Explanation: Database automatically scans only partition p_2024" | True only if the predicate is on the partition key and sargable. Should mention verifying with EXPLAIN. | L |
| D-S1 | 14–15 | Step 3 table "101 → shard_1, 102 → shard_2, 103 → shard_1" vs `getShardId` = `userId % 2` and `DataSourceFactory`: `shardId == 0 → shard1DataSource()` | **Internal contradiction**: 101 % 2 = 1 → shard2DataSource(), but the table says shard_1. The p17 tree ("Shard 1 (user_id % 2 = 0)") agrees with the code, not the table. | H |
| D-S2 | 18 | "Cross-shard joins — Not supported" | Overstated. They are expensive, not impossible: scatter-gather and middleware such as Vitess, Citus, ShardingSphere support them, and so does app-level join. **[verify P2]** | M |
| D-S3 | 13 | "Each shard ... Improves performance, scalability, and availability" | Availability improves only with replication per shard. Without it, more shards means more failure points (partial outage). | M |
| D-S4 | 13–14 | Modulo sharding `user_id % N` | Does not explain that changing N remaps almost every key. "Resharding is difficult" is listed but the reason is not given. Consistent hashing is mentioned only by name on p17. | M (thin) |
| D-S5 | 17 | "Horizontal vs Vertical ... Complexity Higher / Lower" | Debatable (vertical also needs app-level joins and distributed transactions). Fine as an opinion; label it. | L |
| D-S6 | 15–17 | "Vertical sharding" | More commonly called vertical partitioning or functional partitioning. Note the terminology. | L |
| D-N1 | 18 | "Unnormalized Table: user_id user_name order_id product price" | That table already has atomic values, so it **is** in 1NF. The problems are 2NF / 3NF ones. Calling it "unnormalized" while the next section's 1NF example uses a multi-valued column is inconsistent. | M |
| D-N2 | 19 | 2NF "Note: Applies only to tables with composite primary keys" and "Every non-key column depends on the entire primary key" | Formal: no non-prime attribute is partially dependent on **any candidate key**. A relation whose candidate keys are all single-attribute is automatically 2NF. Minor. | M |
| D-N3 | 20 | 3NF "No non-key column should depend on another non-key column. Every field must depend only on the primary key." | Simplified. The formal rule (for each non-trivial FD X → A, X is a superkey **or A is prime**) is what the p21 BCNF section then relies on ("3NF allows a dependency if Y is a prime attribute"), so the two sections use inconsistent definitions. | M |
| D-N4 | 21 | BCNF example; candidate keys "{Student_ID, Subject}, and {Student_ID, Professor}" | {Student_ID, Subject} is a key only if a student has one professor per subject (FD Student_ID, Subject → Professor). That assumption is unstated. The decomposition into {Student_ID, Professor} and {Professor, Subject} is lossless but **not dependency-preserving** (Student_ID, Subject → Professor is lost), which is the classic BCNF vs 3NF trade-off and is not mentioned. | M |
| D-N5 | 20 | Zip_Code → City | Real-world caveat (a zip code can span cities). Fine as a teaching example. | L |
| D-N6 | 21 | 4NF | MVD notation (Student_ID →→ Course) and the formal definition are missing. 5NF / join dependency is missing. Denormalization (when and why) is missing. | M (thin) |

### 4d. Outdated statements (as of Dec 2026)

The topic is mostly timeless. Points that may read as dated:
- p3: SQL Server-only surrogate syntax. Modern standard / PostgreSQL / Oracle 12c+ use `GENERATED ... AS IDENTITY`. UUIDv7 (RFC 9562, 2024) is now the common recommendation for time-ordered UUID keys. **[verify P2]** M
- p4 image: the 2008 Moffatt Venn chart. Content is fine but the copyright is third-party; redraw it.
- p17: "MySQL (manual or middleware-based)" ignores Vitess / PlanetScale, and distributed SQL (CockroachDB, YugabyteDB, Spanner, Citus for PostgreSQL) is not mentioned. **[verify P2]** L

### 4e. Thin explanations and missing worked examples

- Keys (p1–3): no table walking through "is X a superkey / candidate key?" against T1. Email is claimed as a candidate key with no UNIQUE constraint shown. No natural vs surrogate trade-off.
- Joins (p4–5): no CROSS, SELF, or NATURAL join, and no `USING`. No ON vs WHERE placement in outer joins (a classic interview trap). No NULL-matching behaviour. No duplicate-multiplication example. Anti-join / semi-join (EXISTS) appear only in the image.
- ACID (p7–9): no isolation levels or anomalies (see D-A4), no locking, MVCC, WAL, or savepoints.
- Partitioning (p9–13): no partition-key selection guidance, no local vs global index discussion, and no unique-constraint-must-include-partition-key rule (MySQL / PostgreSQL). **[verify P2]**
- Sharding (p13–18): no shard-key selection criteria (cardinality, hotspot, monotonic keys), no global secondary indexes, no distributed transactions (2PC / Saga, see Design_Patterns p49), no ID generation across shards (Snowflake IDs).
- Normalization: no FD closure or candidate-key derivation method; no "how to decide the normal form" algorithm.
- p16 Java app-level join: `coreRepo`, `profileRepo`, `merge`, and `User` are undefined, and the stubs return empty objects. Fine as pseudo-code but should be labelled.

### 4f. Internal duplicates

- p2 "Differences Between Various Keys" bullets restate p1–2 almost verbatim (fine as a summary; mark it as a recap).
- p8: the same seat-booking scenario serves Atomicity, Consistency, and Isolation (D-A1).
- p17 and p18: two "Summary" blocks for sharding, with overlapping content.
- p5 vs p6–7: CAP is explained twice with conflicting framing (D-C1).
- p2 Department / Employee FK example is duplicated almost exactly in Hibernate p12 (Department / Employee @ManyToOne). That is good for cross-linking.

### 4g. Privacy / content notes

- p16: sample row `(101, 'Amiz', 'amiz@email.com')` and p18 "Amiz" use the author's first name. Harmless, but consider neutral names for a public page. (L)
- p4 image: © C.L. Moffatt 2008. Do not reproduce; redraw. (H)

## 5. Overlaps with other PDFs in the set

| Topic here (page) | Other PDF (page) | Nature of overlap |
|---|---|---|
| Foreign key Employee → Department (p2) | Hibernate p12–13 (@ManyToOne / @OneToMany Employee / Department, `department_id` FK) | Same domain model. Link "FK in SQL" ↔ "owning side in JPA". |
| Composite key / 2NF junction table Order_Product (p19–20) | Hibernate p8 (@EmbeddedId), p13–14 (@ManyToMany join table `course_student`) | Junction tables and composite PKs |
| Surrogate keys IDENTITY / GUID (p3) | Hibernate p2, p8 (`@GeneratedValue` IDENTITY / AUTO / SEQUENCE / TABLE) | Key generation |
| Joins (p4–5) | Hibernate p17 (HQL `JOIN e.department`) | SQL join vs HQL association join |
| 1NF multi-valued attribute (p19 Java `List<String>`) | Hibernate (not covered: `@ElementCollection`) | Gap to bridge |
| ACID / transactions (p7–9) | Hibernate p1, p7 (Transaction interface "manages ACID"); Spring p9 (Transactions module, declarative tx mgmt), p21 (AOP use case: transaction management) | Transaction concept. Note: no PDF covers @Transactional propagation / isolation in depth. |
| Isolation (p8) | Java p52 (optimistic locking: version / timestamp check) | Concurrency control. Optimistic locking lives in the Java PDF, not here. |
| ACID disadvantage "potential for deadlocks" (p9) | Java p18, p35–36 (thread deadlocks, lock ordering, MXBean detection) | Same concept at a different layer |
| Sharding cross-shard joins / transactions (p17–18) | Design_Patterns p48–50 (database-per-service, shared DB, Saga for distributed ACID, CQRS for cross-DB joins) | Distributed data management |
| Hash partitioning / modulo sharding (p11, p14) | Data_Structures p15–17 (HashMap bucket index = hash % capacity); Apache_Kafka p1–2 (topic partitions, message key → same partition) | Same hashing idea. "Partition" also means something different in Kafka (term collision worth a callout). |
| CAP: partition tolerance and replicas (p5–6) | Apache_Kafka p1–3 (replication factor, ISR, leader election, ZooKeeper consistency) | Replication / consistency trade-offs |
| SQL querying (absent here) | Code p33 (GROUP BY + SUM query on Student marks); Code p12 ("nth highest salary", Java version) | The only SQL query exercise is in Code. OBS: Code p33's query `... group by name order by marks desc` orders by a non-aggregated column; it should be `ORDER BY SUM(marks) DESC` (flag for the Code inventory). |
| Vertical sharding Java services (p15–16) | Design_Patterns p41–42 (DIP: `Database` interface, MySQLDatabase); Spring p19 (`@Repository`, `JpaRepository`) | Repository layer |
| JDBC PreparedStatement examples (p10–12) | Spring p8 (JDBC abstraction module); Hibernate p1 (why Hibernate over JDBC) | JDBC basics |
| Singleton for DB connections | Design_Patterns p1 | DataSource as a singleton |

## 6. Prerequisites per major topic

| Topic | Prerequisites |
|---|---|
| SQL keys | Relation, tuple, attribute; uniqueness; NULL semantics; basic CREATE / ALTER TABLE |
| Surrogate keys | Keys; data types; auto-increment / sequences; (for GUID fragmentation) B-tree index basics |
| Joins | Keys and FKs; SELECT / FROM / WHERE; NULL; Cartesian product; set vs bag semantics |
| CAP | Replication; network partitions; client / server; ideally linearizability vs eventual consistency |
| ACID and transaction states | What a transaction is; COMMIT / ROLLBACK; concurrency basics (threads, race conditions, see Java PDF); logging / crash recovery idea |
| DELETE / DROP / TRUNCATE | DDL vs DML; transactions and rollback; logging; identity columns; FKs / triggers |
| Partitioning | Table storage and full scans; WHERE predicates; indexes; EXPLAIN; dates / ranges; hashing |
| Sharding | Partitioning; hashing / modulo (Data_Structures HashMap); replication; CAP; JDBC DataSource; distributed transactions (Design_Patterns Saga) |
| Normalization | Keys (super / candidate / prime attribute); functional dependency; anomalies; joins (lossless decomposition); for 4NF, multivalued dependency |

## 7. Candidate interactive visuals / simulators

1. **Key explorer** (p1–3): T1 employees grid. The user ticks columns, and the page tests uniqueness and minimality live and labels the set as superkey / candidate / not a key. Includes an "insert duplicate / NULL" button that shows the PK / UNIQUE error.
2. **Join row visualizer** (p4–5): BOYS / MESSI side by side. Pick a join type (INNER / LEFT / RIGHT / FULL / LEFT-anti / FULL-anti / CROSS) and the matching rows get connecting lines. The real result grid includes the NULL-padded columns, fixing D-J2. A toggle to "Venn view" shows why the Venn breaks with duplicate keys (add a second MESSI row with id 1). MySQL FULL JOIN emulation tab.
3. **Transaction state machine** (p7): animated diagram from image p7_0. Buttons "read/write", "fail", "commit (permanent store)", "rollback". Invalid transitions are disabled.
4. **ACID seat-booking simulator** (p8): two users and one seat. Toggles for atomicity (payment fails mid-way), consistency (seat-count invariant gauge), and durability (crash before / after commit, with WAL replay).
5. **Isolation-level anomaly simulator** (gap fill, D-A4): two transaction timelines T1 / T2 with step buttons. Choose READ UNCOMMITTED / READ COMMITTED / REPEATABLE READ / SERIALIZABLE and see dirty read, non-repeatable read, phantom, and lost update happen or get blocked. A matrix highlights the current cell. Mark the PostgreSQL / MySQL InnoDB differences **[verify P2]**.
6. **CAP partition simulator** (p5–7, image p6_0): two replicas with the address JSON. Cut the network link, then choose CP (reject the write / read) or AP (accept, diverge, then reconcile). Shows the PACELC latency dimension when the link is healthy.
7. **DELETE vs TRUNCATE vs DROP comparator** (p9): pick a vendor and operation, and see what survives (rows, structure, identity counter, triggers fired, rollback possible).
8. **Partition pruning visualizer** (p9–12): an orders table split into range / list / hash partitions. Type a WHERE value and the scanned partitions light up. The hash mode shows `hash % 4` distribution. Composite mode shows the 2-level prune.
9. **Shard router and resharding cost** (p13–18): enter user_ids and watch `user_id % N` routing (fixes D-S1 with a consistent mapping). Change N from 2 to 3 to see the percentage of keys moved, compared with a consistent-hashing ring. A query without a shard key shows the broadcast fan-out.
10. **Vertical sharding / app-level join** (p15–17): a user entity is split into core and profile DBs, with an animated two-call fetch and merge.
11. **Normalization step-through** (p18–22): start from the unnormalized user / order data and go UNF → 1NF → 2NF → 3NF → BCNF → 4NF, with FD arrows drawn on column headers. An "introduce anomaly" button (update, insert, delete) shows what breaks at each stage.
12. **FD / candidate-key calculator**: enter FDs and get the attribute closure, candidate keys, and the highest normal form, with the BCNF decomposition and a dependency-preservation check (illustrates D-N4).
13. **4NF explosion demo** (p21): add a hobby or course to S1 and the rows multiply in the combined table (×courses) but not in the decomposed ones.
