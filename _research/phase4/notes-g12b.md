# Phase 4 notes — group g12b (lessons 12.5, 12.8, 12.9, 12.10)

Date: 2026-12-10. Files: `content/lessons/m12/12.5.js`, `12.8.js`, `12.9.js`, `12.10.js`; simulators `js/widgets/sim-nplusone.js`, `js/widgets/sim-propagation.js`; tests `tests/e2e/sim-nplusone.test.js`, `tests/e2e/sim-propagation.test.js` (+ fixture `tests/e2e/sim-propagation.runs.txt`); glossary `_research/phase4/glossary-g12b.json` (26 new keys; reuses `deadlock`, `dynamic-proxy`, `exception-translation` from glossary.js).

## Verification environment (FACT: what actually ran)
- Maven project `SCRATCH/verify/g12b/` (own `settings.xml` → Maven Central, local repo `SCRATCH/m2`; user's settings untouched). Run with `./run.sh <profile>`.
- **Spring Boot 4.2.0** (the requested version; available on Central), which resolved: Hibernate **7.4.15.Final**, Spring Data JPA **4.2.0**, spring-tx/spring-orm **7.1.0**, HikariCP 7.1.0, jakarta.persistence-api 3.2.0, pgjdbc 42.7.14. JDK: Temurin **25.0.5.1**.
- Database: disposable container `sg-g12b-pg` (`postgres:17-alpine`, reports **PostgreSQL 17.11**) on port 55435. Schema: `SCRATCH/verify/g12b/schema.sql`. Server statement logging was switched on briefly (`log_statement=all`) to see `set local lock_timeout`, and the Page/Slice bind values.
- SQL counted with a Hibernate `StatementInspector` (`SqlCounter`), SQL logging via `org.hibernate.SQL=debug`, transactions via `org.springframework.orm.jpa.JpaTransactionManager=debug`.
- Containers started: `sg-g12b-pg` only. Stopped at the end (`podman stop sg-g12b-pg`, `--rm`).

## 12.5 Fetching & N+1
Program: `FetchRunner` (profile `fetch`), `OsivRunner` (profile `osiv`). Outputs: `out-fetch*.log`, `out-osiv-*.log`.
Key outputs (statements per strategy; N departments, E employees each; all 240 combinations of N ∈ {1,3,10,37,100,250}, E ∈ {0,1,5,20}, b ∈ {2,5,10,16,25,32,50,100} match the simulator model):
- lazy collection loop: 1+N (3→4, 10→11, 100→101); lazy to-one loop and EAGER `@ManyToOne` JPQL query: 1 + distinct departments (11 for 50 employees/10 depts); EAGER `@OneToMany` JPQL: 1+N; `em.find` of EAGER to-one: 1 (left join).
- JOIN FETCH: 1 (inner join; E=0 → 0 departments); `@EntityGraph`: 1 (left join, keeps empty departments); batch b: 1+⌈N/b⌉ with `department_id = any (?)`; `@Fetch(SUBSELECT)`: 2; DTO `select new ... group by`: 1 statement, N rows.
- `hibernate.default_batch_fetch_size=5` (property name confirmed in 7.4): N=100 lazy loop 21, EAGER to-one query also 21.
- Notes p17 pattern: plain `join e.department d where d.name=:n` with EAGER to-one → 2 statements (one department), 11 over all; `join fetch e.department` → 1.
- `LazyInitializationException: Cannot lazily initialize collection of role 'g12b.Department.employees' with key '1' (no session)`.
- OSIV (Boot 4.2.0, servlet app): unset → WARN "spring.jpa.open-in-view is enabled by default. Therefore, database queries may be performed during view rendering. Explicitly configure spring.jpa.open-in-view to disable this warning", HTTP 200; `=false` → HTTP 500 with LazyInitializationException.
Sources: phase-2 [14] JPA 3.2 spec, [7] Hibernate 7.4 user guide, [29] JpaBaseConfiguration, [30] issue #47547, [35] query methods, [41] Vlad N+1, [16] JPA 4.0 (all retrieved 2026-12-02).
Uncertain: `MultipleBagFetchException` for two fetched bags (snippet-only in phase 2, not run) → wrapped in `uncertain`.

## 12.8 Concurrency control
Program: `LockRunner`, `AccountService`, `AccountFacade` (profile `lock`). Outputs: `out-lock.log`, `out-lock2.log` + container log.
- No `@Version`: `update account set balance=?,owner=? where id=?`, both commits OK, final balance 50 (lost update).
- `@Version`: `update account set balance=?,owner=?,version=? where id=? and version=?`; raw JPA: `RollbackException ← OptimisticLockException ← StaleObjectStateException ← StaleStateException` ("Unexpected row count (expected row count 1 but was 0)"); Spring: `ObjectOptimisticLockingFailureException ← StaleObjectStateException`; final 70/v2; retry → 20/v3.
- `@Retryable(includes = ObjectOptimisticLockingFailureException.class, maxRetries = 3)` + `@Transactional` on the same method and in a facade: both 2 attempts, balance 60, version 3. Spring 7.1 docs: retry advice is always applied outside `@Transactional`.
- PostgreSQL SQL: PESSIMISTIC_READ `for share of a1_0`; PESSIMISTIC_WRITE `for no key update of a1_0` (**not** FOR UPDATE); PESSIMISTIC_FORCE_INCREMENT adds `update account set version=?...`; OPTIMISTIC adds `select version as version_ from account where id=?`; OPTIMISTIC_FORCE_INCREMENT `update account set version=? where id=? and version=?`.
- Blocking: B waited 1,524 ms behind A (1.5 s hold), read 70, final 20. NOWAIT (hint 0): `... nowait`, `CannotAcquireLockException ← LockTimeoutException ← PSQLException` after 38 ms; `em.find(..., Timeout.ms(0))` → `LockTimeoutException`. SKIP LOCKED (hint -2) with row 1 locked → ids [2, 3, 4], SQL `... fetch first 3 rows only for no key update of a1_0 skip locked`.
- `Timeout.ms(2000)`: server log shows `select current_setting('lock_timeout', true)`, `set local lock_timeout = 2000`, the SELECT, `set local lock_timeout = 0`.
- Lock outside tx: `TransactionRequiredException: No active transaction`. Bulk update: version unchanged; `update versioned`: version +1.
- `save(new Account(42L, ...))` with null `Long` version → single INSERT.
- JPA 3.2 `Timeout` factories confirmed by javap: `s`, `ms`, `seconds`, `milliseconds`.
New sources: PostgreSQL 17 "Explicit Locking" https://www.postgresql.org/docs/17/explicit-locking.html (2026-12-10); Spring Framework 7.1 "Resilience Features" https://docs.spring.io/spring-framework/reference/core/resilience.html (2026-12-10). Plus phase-2 [14], [7], [2], [32].
Uncertain: none stated as fact without a run or source. Primitive-version fallback in Spring Data is from docs [32] only (not run).

## 12.9 Spring Data JPA
Program: `DataRunner` (profile `data`). Output: `out-data.log` + container log (bind values).
- `save(new Customer)` (sequence, allocationSize 50): `select nextval('customer_seq')` + insert; `saveAll(3)`: 1 nextval + 3 inserts.
- Assigned UUID, no version: SELECT + INSERT; returned instance ≠ argument. `Persistable` with isNew=true: INSERT only. `save(detached)`: SELECT + UPDATE; returned instance ≠ argument.
- Derived `deleteByStatus` (1,000 rows) in tx: 1,001 statements; outside tx: `InvalidDataAccessApiUsageException ← TransactionRequiredException` ("No EntityManager with actual transaction available for current thread - cannot reliably process 'remove' call") after its SELECT. `@Modifying` delete: 1 statement (rows=1000); outside tx: "No active transaction for update or delete query".
- Page p0 size 20 (45 rows): 2 statements (limit 20 + count); last partial page: 1 statement; Slice: 1 statement, limit bound as 21.
- Derived SQL: IgnoreCase → `upper(...)=upper(?)`; First3 → `fetch first ? rows only`; exists → `select c1_0.id ... fetch first ? rows only`.
- Projections: closed interface and record select 2 columns; open SpEL projection selects all 6.
- `PredicateSpecification`: `where c1_0.status=? and c1_0.lastname like ? escape ''`; fluent `findBy(...).as(NamesOnly).page(...)`: 2 statements.
- `@Modifying` without clear: findById returned the same cached instance, still ACTIVE; with `clearAutomatically=true`: DORMANT.
- Transactions (DEBUG log): `findById` → new tx `...,readOnly`; `save` → new tx; `findByLastname` → no tx.
- Auditing: createdAt and lastModifiedAt set on insert; lastModifiedAt later than createdAt after an update. spring-aspects 7.1.0 is on the classpath via the data-jpa starter.
New source: Spring Data JPA 4.2 "Auditing" https://docs.spring.io/spring-data/jpa/reference/auditing.html (2026-12-10). Plus phase-2 [31]–[37].
Uncertain: AOT repositories (release notes only; no AOT build run) — labelled "We did not run an AOT build". Duplicate-key consequence of `Persistable` labelled "not run here".

## 12.10 Spring transactions
Programs: `OuterService`/`InnerService`/`MatrixRunner` (profile `matrix`), `ExtraService`/`TxExtraRunner` (profile `txextra`), `PoolRunner` (profile `pool`). Outputs: `matrix.txt`, `matrix-pool1.txt`, `matrix-raw.txt`, `out-txextra*.log`, `out-pool.log`.
- Matrix: 8 outer modes (incl. none) × 7 inner × inner throws {none, runtime, checked} × outer catches {no, yes} × outer throws afterwards {none, runtime, checked} × {proxy, self-invocation}, plus `nestedTransactionAllowed=true` for the 504 combinations that involve NESTED = **2,520 runs**, repeated with Hikari `maximum-pool-size=1`, `connection-timeout=250` (144 outcomes differ). Recorded: committed rows, exception class at the caller, normalized JpaTransactionManager DEBUG events. Zero unrecognised log messages. Fixture: `tests/e2e/sim-propagation.runs.txt`. The simulator's model (written from the spring-tx/orm 7.1.0 source) matches **all 5,040** runs.
- Key findings: REQUIRED inner fails + outer catches → `UnexpectedRollbackException`, no rows; the log shows "Initiating transaction commit" (JpaTransactionManager.shouldCommitOnGlobalRollbackOnly() = true), never "Global transaction is marked as rollback-only". Rollback-only + outer throws a checked exception → `UnexpectedRollbackException` replaces it ("Application exception overridden by commit exception").
- **NESTED with JpaTransactionManager + Hibernate never works**: default `isNestedTransactionAllowed()` = false → "Transaction manager does not allow nested transactions by default …"; with true → "Creating nested transaction" then "JpaDialect does not support savepoints - check your JPA provider's capabilities" (source: JpaTransactionManager.getSavepointManager; HibernateJpaDialect's transaction data is no SavepointManager). This contradicts the phase-3 spec line "NESTED uses savepoints (JPA needs nestedTransactionAllowed)"; the lesson teaches the measured behaviour.
- Extras: checked exception commits; rollbackFor=Exception rolls back; noRollbackFor keeps the row. Default isolation read committed; SERIALIZABLE outer → REPEATABLE_READ inner sees serializable; with validateExistingTransaction=true → IllegalTransactionStateException. timeout=1: JdbcTemplate pg_sleep(2) → `QueryTimeoutException` after ~1,032 ms; EntityManager native → `PersistenceException ← org.hibernate.QueryTimeoutException`; Java sleep 1.5 s then flush → `JpaSystemException ← TransactionException: Transaction timeout expired`.
- readOnly: flushMode=MANUAL, defaultReadOnly=true, connection read-only, `transaction_read_only=on`; modifying a loaded entity → not saved, no error; `save()` → "cannot execute nextval() in a read-only transaction"; REQUIRED writer joined from readOnly → same error.
- Visibility: package-private and protected `@Transactional` → active=true; `public final` → active=false and injected field null.
- After-commit listener: `save` and `saveAndFlush` → row lost silently; REQUIRES_NEW → row stored.
- Pool size 1 + REQUIRES_NEW (connection-timeout 3 s): `CannotCreateTransactionException ← JDBCConnectionException ← SQLTransientConnectionException` after 3,273 ms; no rows.
- TransactionTemplate: commit, setRollbackOnly (no rows, no exception), readOnly + REPEATABLE_READ ("repeatable read ro=on"), REQUIRES_NEW template in a rolled-back outer → only "audit".
- `RollbackOn` enum (RUNTIME_EXCEPTIONS, ALL_EXCEPTIONS) present in spring-tx 7.1.0 (javap); the global setting itself was not run.
New source: spring-tx 7.1.0 / spring-orm 7.1.0 sources jars from Maven Central https://repo1.maven.org/maven2/org/springframework/spring-tx/7.1.0/ (2026-12-10). Plus phase-2 [17]–[24], [26], [44].

## Fetch failures
None. All four web fetches (Spring Data auditing, Spring resilience, PostgreSQL explicit locking, Maven Central sources jars) succeeded on 2026-12-10.

## Open questions / notes for the coordinator
1. Phase-3 spec for 12.10 says NESTED works with JPA when `nestedTransactionAllowed` is set; on Spring 7.1 + Hibernate 7.4 it throws in every case (see above). Lesson 12.3/12.11 authors and anyone writing 16.x should not promise JPA savepoints.
2. Hibernate 7.4 maps PESSIMISTIC_WRITE to `FOR NO KEY UPDATE` on PostgreSQL. Lesson 10.7 (g10b) may say "PESSIMISTIC_WRITE = SELECT … FOR UPDATE"; worth aligning.
3. I used my own glossary keys only; g12a's keys (persistence-context, flush, …) are referred to in prose with lesson links rather than `<dfn>`, because the validator accepts one pending glossary file.
4. The e2e fixture `tests/e2e/sim-propagation.runs.txt` is ~300 KB of raw recorded evidence; it is read only by the test.
