# Phase 4 notes — group g12a (lessons 12.1, 12.2, 12.3, 12.4, 12.6)

Date: 2026-12-10 (retrieval date for everything fetched in this phase; phase-2 sources keep their 2026-12-02/03 dates).

## Files written
- `content/lessons/m12/12.1.js`, `12.2.js`, `12.3.js`, `12.4.js`, `12.6.js`
- `_research/phase4/glossary-g12a.json` (27 new terms, each used by at least one lesson)
- No bespoke simulator. Widgets: 12.1 codecompare (notes' PersistProduct client) + tableviz (legacy map, 2 frames);
  12.2 tableviz (SEQUENCE vs IDENTITY timeline, 3 frames) + tableviz (inheritance strategies, 3 frames);
  12.3 statemachine (lifecycle, 7 legal + 7 illegal moves, "(notes)" buttons for the legacy calls) plus a legacy callout table;
  12.4 tableviz (owning vs inverse, 6 frames) + codecompare (notes' Department/Employee);
  12.6 codecompare (5 notes query snippets) + tableviz (OFFSET with ties, 3 frames).

## Toolchain and environment
- Eclipse Temurin 25.0.5.1 (`$USERPROFILE/.jdks/jdk-25.0.5.1+2`), Maven 3.9.6 with `SCRATCH/verify/g12a/settings.xml` (Central mirror) and `-Dmaven.repo.local=SCRATCH/m2`.
- Hibernate ORM **7.4.18.Final** (latest 7.4 on Maven Central, 2026-12-10; phase 2 listed 7.4.17 on 12-02), hibernate-processor 7.4.18 (static metamodel), pgjdbc 42.7.15.
- Comparison project `SCRATCH/verify/g12a/h66/` on Hibernate **6.6.39.Final** (only for the HHH90003004 warning).
- Database: disposable container `sg-g12a-pg` (`postgres:17-alpine`, port 55434) → PostgreSQL **17.11**. Started twice (main runs; later the OFFSET-ties run) and **stopped both times** (`podman stop`, `--rm`). No other container or the user's localhost:5432 server was touched.
- SQL logging: `hibernate.show_sql`; batching observed with JUL logger `org.hibernate.orm.jdbc.batch` at ALL (`logging.properties`).
- Project: `SCRATCH/verify/g12a/` — logs `run-*.log`, `build.log`, `run-legacy-javac.log`; cached docs `SCRATCH/web/g12a/`.

## Verification programs and key outputs
12.3 (`g12a.l3.Lifecycle native|jpa|jpacompliance`, `g12a.l3.NativeSync`) — MUST-RUN items resolved:
- persist(detached), both bootstraps: `jakarta.persistence.EntityExistsException: Detached entity passed to persist: g12a.l3.Product`, cause `org.hibernate.PersistentObjectException` (resolves phase-2 E2).
- Native SQL auto-flush (resolves E1/D4): JPA bootstrap (`Persistence.createEntityManagerFactory(PersistenceConfiguration)`) flushes before every native query, even on an unrelated table. Native bootstrap (`Configuration`) never flushed before native SQL without a synchronization (count missed the pending row); `addSynchronizedEntityClass(Product.class)` made it flush. Matches the user guide's Example 7.6, contradicts its prose sentence.
- remove(detached): JPA bootstrap `IllegalArgumentException` (cause `DetachedObjectException: Given entity is not associated with the persistence context`); native bootstrap deleted the row. `hibernate.jpa.compliance=true` on the native bootstrap did **not** change this (setting may not exist/apply; not taught).
- refresh(detached): IllegalArgumentException on both. merge: `m == d2 false, contains(m) true, contains(d2) false`.
- persist then setPrice before flush → INSERT **then** UPDATE (the phase-3 spec's "folded into the INSERT" was wrong; lesson teaches the observed behaviour).
- Same-value setter → no UPDATE. Query after external change → same instance, old price 1.93; refresh → 9.99.
- AUTO flush: Category JPQL count no flush; Product count flushed INSERT first (count 2). COMMIT mode: count 4 without pending row.
- ActionQueue: calls remove, update, persist → SQL insert, update, delete. Unique swap → `ConstraintViolationException … duplicate key value violates unique constraint "product_sku_key"` (JPA: wrapped in `RollbackException`); flush after remove fixes it.
- persist without tx: accepted; flush without tx: `TransactionRequiredException: No active transaction` (resource-local EM).
- getReference: `Product$HibernateProxy`, SELECT on first getter; missing id → `EntityNotFoundException` (JPA) / `ObjectNotFoundException` (native).

12.1 (`g12a.l1.RaisePrice`, `legacy-src` via javac): JDBC 10.00→11.00; find+setter → `update Product set name=?,price=? where id=?`, 12.10.
javac 25 vs 7.4.18: save/update/saveOrUpdate/delete/createCriteria → "cannot find symbol"; `load(Class,id)` → "void cannot be converted to Product" (surviving `load(Object,Object)` overload); `get` → `warning: [removal]`; `Query q = createMutationQuery(..)` → "incompatible types: MutationQuery cannot be converted to Query"; `createQuery(String)` → `warning: [deprecation]`; `@Embedded(attributeOverride=…)` → "cannot find symbol: method attributeOverride()".

12.2 (`g12a.l2.ids.Ids`, `g12a.l2.enums.Enums`, `g12a.l2.{st,jn,tpc}.Run`):
- SEQUENCE alloc 50, batch 20: 3 rows → 2 nextval (first use), 1 batch "(3 / 20)"; 120 rows → 4 nextval, 6 batches of 20. IDENTITY: INSERT at each persist, 0 batches. batch_size unset → 0 batches.
- AUTO → `create sequence Invoice_SEQ start with 1 increment by 50`. Record embeddable works; DDL quoted in the lesson.
- Enum: ORDINAL check `between 0 and 2`; release-2 enum reads ordinal 1 as ON_HOLD; STRING unaffected; converter column `check ((priority in ('H','L','M')))`.
- Inheritance DDL/SQL for all three strategies captured verbatim (discriminator check constraint, left joins with CASE, UNION ALL with `clazz_`).

12.4 (`g12a.l4.{a,b,c,m2m,eq}`): inverse-only → `department_id=null`; NOT NULL FK → `PropertyValueException: not-null property references a null or transient value …` at persist; helper → FK set; owning-only → DB right, collection size stale (2); orphanRemoval → DELETE; remove(dept) cascades; cascade ALL on @ManyToOne → removing 1 employee deleted dept + all 3 employees; List m2m removal → delete all + 3 inserts, Set → single delete (Set join table has composite PK, List none); cascade ALL on m2m → FK violation deleting shared tag; naive id equals → 2 new entities size 1, hash 31→32, contains/remove false; constant hash → true.

12.6 (`g12a.l6.Queries [fail]`, `g12a.l6.OffsetTies`, `h66.Pagination66 [fail]`):
- bulk update → 25 rows; managed entity stale (2.00, v0), find returns same stale object; `update versioned` → `version=(i1_0.version+1)`; refresh → 2.20 v1.
- `(Double) row[1]` → `ClassCastException: class java.math.BigDecimal cannot be cast to class java.lang.Double`.
- Native params `:min`, `?1`, plain `?` all worked (5 rows). Criteria + `Item_` → `like ? escape ''`, 6 rows. getSingleResultOrNull → null; union → [Pad 1, Pen 1].
- OFFSET with ties (40 rows, 4 prices): order by price → sizes 3/7/9 gave 7/5/2 duplicates and the same number missing; adding id → 0. Page 2 (size 7) repeated Items 4, 16, 28.
- Collection fetch + setMaxResults(2): 7.4.18 → limit in subquery (`offset ? rows fetch first ? rows only` inside), **no HHH90003004**; hint `org.hibernate.limitInMemory` → unlimited SQL, still no warning, and `fail_on_pagination_over_collection_fetch=true` did not throw. 6.6.39 → `HHH90003004: firstResult/maxResults specified with collection fetch; applying in memory`; with the fail setting → `HibernateException: setFirstResult() or setMaxResults() specified with collection fetch join (in-memory pagination was about to be applied, but 'hibernate.query.fail_on_pagination_over_collection_fetch' is enabled)`.

## New sources (retrieved 2026-12-10)
1. Hibernate ORM 7.4 User Guide — https://docs.hibernate.org/orm/7.4/userguide/html_single/ (inheritance §3.14, §31.5; enums §3.2.5; converters §3.2.50; IDENTITY §3.7.10; AUTO flush §7.1; A.16.5) — downloaded with curl, grepped.
2. Hibernate ORM 7.4 Migration Guide — https://docs.hibernate.org/orm/7.4/migration-guide/ (limits and fetch joins).
3. Hibernate ORM 7.4 What's New — https://docs.hibernate.org/orm/7.4/whats-new/ (limitInMemory hint, Sybase ASE exception).
4. Hibernate ORM 7.0 Migration Guide — https://docs.hibernate.org/orm/7.0/migration-guide/ (re-read: save/update/saveOrUpdate/delete/load, SAVE_UPDATE/DELETE cascades, refresh/lock detached, persist+flush EntityExistsException with detached cascades).
5. Jakarta Persistence 3.2 spec — https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2 (re-read: TABLE_PER_CLASS optional, default SINGLE_TABLE, converter exclusions, autoApply).
6. PostgreSQL docs, LIMIT and OFFSET — https://www.postgresql.org/docs/current/queries-limit.html
7. PostgreSQL docs, Sequence Manipulation Functions — https://www.postgresql.org/docs/current/functions-sequence.html (aborted nextval not reclaimed; not gapless).
8. Maven Central hibernate-core metadata — https://repo1.maven.org/maven2/org/hibernate/orm/hibernate-core/maven-metadata.xml (7.4.18.Final latest 7.4).
Also downloaded but not cited: A Short Guide to Hibernate 7 (intro74.html). All other cited URLs are phase-2 sources with their original dates.
New web sources count (fresh fetches cited): 8.

## Fetch failures / gaps
- No fetch failed. One local grep over the unzipped hibernate-core jar was too slow and was stopped (not needed: the 6.6 run gave the message text).
- The extracted PDF text (`SCRATCH/text/Hibernate_29Dec25.txt`) does not exist in this scratchpad, and `docs/Study_29Dec2025/` is off-limits. The notes' code in the three codecompare widgets is reconstructed from the phase-1 inventory (quotes, code-block table) and labelled "condensed". Details not in the inventory were not invented as bugs (e.g. id type/generator of the notes' Employee).

## Uncertain items (marked `uncertain` in lessons or stated as not run)
- 12.3: Spring Boot uses the JPA bootstrap, so it gets the JPA native-flush and remove(detached) behaviour — not run with Spring.
- 12.1: OpenRewrite Hibernate 7 recipe (snippet-only in phase 2).
- 12.2: pooled-lo interop/duplicates claim (not tested).
- 12.4: unidirectional @OneToMany join-table DDL (not run); "cascade REMOVE without orphanRemoval sets FK NULL on removeEmployee" is inferred from the owning-side rule (stated in the lesson).
- 12.6: native query with a record result class (`NamePrice.class`) in the fixed code not run; exercise 2 two-query rewrite not run.
- Spring Data examples in 12.1 are illustrative (no Spring app run).

## Open questions
- The user guide's §7.1.3 prose says the native Session API "will trigger a flush automatically when executing a native query", but its own example and our run show no flush. Worth a doc issue upstream.
- On 7.4.18, `org.hibernate.limitInMemory` silently reverts to in-memory pagination with no HHH90003004 warning and ignores `fail_on_pagination_over_collection_fetch`. Behaviour may be intentional (explicit hint) but is undocumented.
- Glossary keys may overlap with g12b (12.5, 12.7–12.11), e.g. `persistence-context`, `dirty-checking`, `flush`; merge-glossary.js keeps the first definition and unions lesson lists.
