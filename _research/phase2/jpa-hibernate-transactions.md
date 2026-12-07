# Phase 2 research: Hibernate / Jakarta Persistence / Spring Data JPA / Spring transactions

Cluster input: `phase1/Hibernate.md` (all of it) plus the JPA / transaction mentions in `phase1/Spring.md` (p8, p9, p19, p21).
Audience: mid-level and senior engineers. Teach current APIs; label older ones **legacy**.
Retrieval dates: sources fetched before the usage-limit stop are dated **2026-12-02**. Source [49] was fetched after the resume, on **2026-12-03**.
Tags: FACT (I checked it against the cited source), OBS, ASSUME, HYPO, REC, DECISION. "snippet-only" means the claim rests on a search-result excerpt; the page itself was not opened.

---

## A. Time-sensitive facts

| # | Fact | Current value (as of 2026-12-02) | Source | Retrieved |
|---|---|---|---|---|
| A1 | Latest stable Hibernate ORM series | **7.4**, latest patch **7.4.17.Final** (2026-11-19). It needs Java 17, 21, 25 or 26 and Jakarta Persistence **3.2** | [1] | 2026-12-02 |
| A2 | Hibernate ORM in development | **8.0.0.CR2** (2026-11-24), targeting Jakarta Persistence **4.0**. Also on Maven Central as the `latest` hibernate-core | [1][40] | 2026-12-02 |
| A3 | Other supported Hibernate series | 7.2 (7.2.26.Final) and 6.6 (6.6.59.Final) are in *limited support*. 7.3, 7.1, 7.0, 6.5, 6.4 and older are EOL | [1] | 2026-12-02 |
| A4 | Hibernate 6.4 (the version the PDF uses) | EOL. Last release was 6.4.10.Final (2024-08-06) | [1] | 2026-12-02 |
| A5 | Hibernate 7.0 baseline | Java 17, Jakarta Persistence 3.2, and the licence changed to Apache | [1][2] | 2026-12-02 |
| A6 | Jakarta Persistence current final | **3.2**. Its changelog deprecates `@Temporal`, `TemporalType`, `MapKeyTemporal` and the `java.util.Date`/`Calendar`/`java.sql.*` temporal types "in new applications in favour of java.time". The release date of April 2024 is snippet-only | [14][15] | 2026-12-02 |
| A7 | Jakarta Persistence 4.0 | **Under development**, "release targeted for late 2026" (Jakarta EE 12). M4 is available, and it needs Java 21+. Headline items: `EntityAgent`, `get()`/`findMultiple()`, statement types, configurable LAZY default for to-one associations, new `@PreInsert`/`@PostDelete` callbacks | [16] | 2026-12-02 |
| A8 | Spring Boot latest | **4.2.0**. Its BOM manages hibernate-core **7.4.15.Final**, hibernate-jcache 7.4.15.Final, spring-data-jpa **4.2.0**, spring-orm/spring-tx **7.1.0**, jakarta.persistence-api 3.2.0, HikariCP 7.1.0, ehcache 3.12.0 and cache-api 1.1.1 | [28] | 2026-12-02 |
| A9 | Spring Boot 4.0 / Spring Data JPA 4.0 | GA in Nov 2025 (Spring Data release train 2025.1). Spring Data JPA 4.0 moved to JPA 3.2 and "requires Hibernate 7.1" (or EclipseLink 5.0). Baseline is JDK 17 with JDK 25 recommended, plus Spring Framework 7 and Jakarta EE 11 | [37] | 2026-12-02 |
| A10 | Spring Data JPA current | **4.2.0**, per the reference docs, the project page and Maven Central. The "current" Javadoc URL still serves 4.1.0 | [31][38][40][36] | 2026-12-02 |
| A11 | Spring Framework current | **7.1.0** (reference docs marked Stable). Since 7.0, Spring requires Hibernate ORM 7.x, and `org.springframework.orm.jpa.hibernate` supersedes `orm.hibernate5` | [17][25] | 2026-12-02 |
| A12 | Spring Boot support windows | 4.2 has OSS support until 2027-12-31. 4.0 OSS support ends 2026-12-31. 3.5 OSS support ended 2026-06-30. These dates are secondary (endoflife.date) | [39] | 2026-12-02 |
| A13 | `Session.save/update/saveOrUpdate` | **Removed in 7.0**. Replacements: save→`persist`, update→`merge`, saveOrUpdate→`persist` (transient) or `merge` (detached) | [2] | 2026-12-02 |
| A14 | `Session.delete` | **Removed in 7.0** in favour of `remove` | [2] | 2026-12-02 |
| A15 | `Session.load` | **Removed in 7.0** in favour of `getReference` (same semantics) | [2][8] | 2026-12-02 |
| A16 | `Session.get` | **Deprecated** in 7.0 in favour of JPA `find`. In 7.4 Javadoc it is "Deprecated, for removal". In 8.0, `get` throws `EntityNotFoundException` instead of returning null | [2][8][5] | 2026-12-02 |
| A17 | Reattach operations (`update`, `lock` on detached, `refresh` on detached) | Removed or disallowed in 7.0. `refresh(detached)` now throws `IllegalArgumentException`, and the setting `hibernate.allow_refresh_detached_entity` was removed. "Since version 7 … clients must now migrate to the use of merge()" | [2][8] | 2026-12-02 |
| A18 | Hibernate `CascadeType.SAVE_UPDATE` / `DELETE` | Removed in 7.0 (use PERSIST/MERGE and REMOVE). `@Cascade`/`org.hibernate.annotations.CascadeType` are "fully deprecated" | [2] | 2026-12-02 |
| A19 | `@Proxy` | Removed in 7.0 | [2] | 2026-12-02 |
| A20 | Legacy `org.hibernate.Criteria` | Deprecated in 5.x, **removed in 6.0** | [6] | 2026-12-02 |
| A21 | `hbm.xml` mappings | Deprecated since 6.0 ("will no longer supported beyond 6.x"). Still supported in 7.x. A Hibernate team member says removal is "planned (tentatively?) for 8.0", but the 8.0 migration guide still lists hbm.xml behaviour changes (see D2). 7.4 adds a Maven `transformHbm` goal (hbm.xml → mapping.xml) | [6][13][4][5] | 2026-12-02 |
| A22 | Untyped `createQuery(String)` and `createNativeQuery(String)` | Deprecated since 6.0. Use `createQuery(String, Class)`, `createSelectionQuery` or `createMutationQuery` | [9][8] | 2026-12-02 |
| A23 | Pagination + collection fetch join | **Since 7.4**, limits are applied in SQL on most databases (not Sybase ASE). The old in-memory behaviour is behind the `org.hibernate.limitInMemory` hint | [3][4][7] | 2026-12-02 |
| A24 | `hibernate-ehcache` module | Its last release ever was `6.0.0.Alpha7` (2021). Hibernate's built-in L2 integrations are now JCache (`hibernate-jcache`) and Infinispan | [40][7] | 2026-12-02 |
| A25 | `spring.jpa.open-in-view` | Defaults to **on** for servlet web apps (`matchIfMissing = true`). A WARN is logged when the property is not set. A request to disable it by default for 4.0 was **declined** (issue #47547, 2025-10) | [29][30][27] | 2026-12-02 |
| A26 | Default rollback rule | `RuntimeException`/`Error` roll back; checked exceptions do not. Since 6.2, `@EnableTransactionManagement(rollbackOn = ALL_EXCEPTIONS)` changes this globally | [18][19] | 2026-12-02 |
| A27 | Transactional method visibility | Since Spring 6.0, `protected` and package-private methods can be transactional with class-based (CGLIB) proxies. Interface proxies still need public interface methods | [18] | 2026-12-02 |
| A28 | Spring Data JPA 4.0 internals | Derived queries now use JPQL instead of CriteriaQuery ("3.5x improvement"). AOT repositories are on by default. New `PredicateSpecification`, `UpdateSpecification` and `DeleteSpecification` | [37][33] | 2026-12-02 |
| A29 | `JpaRepository.getOne` / `getById` | Deprecated. Use `getReferenceById` (since 2.7). `deleteInBatch` is deprecated in favour of `deleteAllInBatch` | [36] | 2026-12-02 |
| A30 | Hibernate 7.4 `@org.hibernate.annotations.Temporal` | A **new, unrelated** annotation for temporal (history-keeping) entities, part of the new temporal/audit feature (incubating). It is not the deprecated JPA `@Temporal` | [12][4] | 2026-12-02 |
| A31 | Latest mysql-connector-j on Maven Central | `26.10.0` (calendar-style versioning). The PDF uses 8.0.33 | [40] | 2026-12-02 |
| A32 | Latest Ehcache 3 | `3.12.0`, which Spring Boot 4.2 also manages. The PDF uses 3.10.0 | [40][28] | 2026-12-02 |

---

## B. PDF claim verification

PDF = `Hibernate_29Dec25.pdf` unless marked "Spring". The IDs come from phase1/Hibernate.md. Verdicts are judged against Hibernate 7.4 / JPA 3.2 / Spring 7.1 (Dec 2026).

| PDF file:page (ID) | PDF says (short) | Sources say | Verdict | Trusted source & why |
|---|---|---|---|---|
| Hibernate p1–2, p20 (H-U6) | Use hibernate-core 6.4.4.Final | 6.4 is EOL. Current is 7.4.17; Boot 4.2 manages 7.4.15 | outdated | [1][28]: official release page and BOM |
| p3–7, 13–15, diagram p4 (H-U1) | `save/update/saveOrUpdate/delete` as the main API | All four were removed in 7.0 | outdated | [2]: official migration guide |
| p5, 7, 9 (H-U2, H-G1) | `load()` returns a proxy and throws ObjectNotFoundException if missing | `load` was removed in 7.0 (use `getReference`). JPA: `EntityNotFoundException` is thrown "when the instance state is first accessed", and the provider may throw earlier | outdated + partly | [2][14]: migration guide and spec text |
| p9 (H-U2) | `get()` hits the DB and returns null | Still true in 7.4, but `get` is deprecated for removal. Use `find`. In 8.0, `get` throws instead of returning null | outdated | [8][5] |
| p22 (H-Q5/H-U3) | Legacy Criteria "deprecated since 5.2" | Removed in 6.0. The commented example does not compile on 6.4 | outdated | [6] |
| p10–11 (H-U4) | hbm.xml shown as a current alternative | Deprecated since 6.0. Still works in 7.x. Removal is planned for a future major version | outdated (legacy) | [6][13] |
| p8 (H-U5) | `@Temporal` "less used with Java 8+" | Deprecated in JPA 3.2. Hibernate 7 rejects `@Temporal` combined with an AttributeConverter | partly → outdated | [14][2] |
| p4–5 (H-L1) | Transient→Persistent via saveOrUpdate/update/merge/lock | The only transition is `persist`. `merge(e)` returns a managed **copy** and leaves `e` unmanaged. update/lock no longer exist for this | wrong | [8][14]: Session Javadoc and JPA 3.3.7.1 |
| p5 (H-L2) | `delete()` removes from session **and** DB immediately | `remove` marks the entity *removed*: still in the persistence context and scheduled for DELETE at flush. The Session Javadoc says "marked for removal, and eventually made transient" | wrong | [7][8] |
| p5 vs 7 vs 15 (H-L3) | Three inconsistent descriptions of the removed state | Removed = has an id, is associated with the PC, and is scheduled for deletion. `persist` on a removed entity makes it managed again | wrong (inconsistent) | [7] §6, [14] §3.3.2 |
| p15 vs 7 (H-L4) | p15: only persistent objects can move to removed. p7: delete accepts persistent **or** detached | Hibernate `Session.remove` accepts detached instances "contrary to the JPA specification", except in full JPA-compliance mode. JPA `remove(detached)` → `IllegalArgumentException` | partly (both half-right) | [8][14]: Javadoc states the deviation explicitly |
| p4–5 image (H-L5) | Detached→Persistent via save/saveOrUpdate/merge/lock | Only `merge` remains (it returns a copy). The duplicate-INSERT behaviour of `save(detached)` was not verified and is moot because `save` is gone | wrong | [2][8] |
| p5, 7 (H-L6) | Reattach via `refresh(e)` / `load(e)` | `refresh(detached)` → `IllegalArgumentException` (JPA, and Hibernate since 7.0). `load` was removed | wrong | [2][14] |
| p6 (H-L7) | `save()` inserts and assigns the id immediately | The id is assigned at `persist` for generated ids. The INSERT waits for flush, except with IDENTITY, which "must execute the insert right after calling persist()" | partly | [7] §7.1.1 |
| p6 (H-L8) | `persist` "ensures saved in a transaction boundary" | JPA: new→managed. Ignored if already managed. Removed→managed. Detached → `EntityExistsException` (at the call or at flush) | wrong (vague) | [14] §3.3.2 |
| p6 (H-L9) | `lock(e)` reattaches a detached object | Locking a detached entity is "no longer allowed" (7.0) | outdated | [2] |
| p7 (H-I1) | Session = "physical connection" | A Session is a persistence context / unit of work that is "never thread-safe". The JDBC connection is managed underneath it | wrong (wording) | [8] |
| p7 (H-I2) | Transaction is "optional" | "Database transactions are never optional." JPA `persist/merge/remove/refresh` without a transaction → `TransactionRequiredException` | wrong | [7] §9.5.1, [14] §3.2 |
| p1 (H-I3) | Switch DB by changing one property | The dialect is auto-detected from JDBC `DatabaseMetaData`. Native SQL and id strategies remain DB-specific | partly (overstated) | [7][6] |
| p8 (H-A1) | `@Embedded` has `attributeOverride` | `public @interface Embedded {}` has no members. Use `@AttributeOverride(s)` on the field | wrong | [14]: spec source |
| p7 (H-A2) | `@Entity` key attributes: "None" | `@Entity` has `String name() default ""` | wrong | [14] |
| p7 (H-A3) | insertable/updatable=false makes the DB column read-only | They only control whether the column appears in provider-generated INSERT/UPDATE statements | wrong | [14] |
| p7 (H-A4) | nullable/unique "enforce" constraints | In JPA they only affect DDL generation. Hibernate also checks nullability at runtime when Bean Validation is **absent** (`hibernate.check_nullability`) | partly | [14][7] App. A.22.6 |
| p8 (H-A5) | @OneToOne row omits the fetch default | `@ManyToOne` and `@OneToOne` default to EAGER; `@OneToMany` and `@ManyToMany` default to LAZY | partly (omission) | [14] annotation sources |
| p9 (H-A6) | `UserProfile` id assigned manually | Correct. Non-generated ids must be set before persist | correct | [7] §6.3 |
| p11 (H-S1) | getCurrentSession is "automatically managed" | It needs `hibernate.current_session_context_class` (or Spring's integration: `LocalSessionFactoryBean` supports `getCurrentSession()`) | partly | [7] §9, [25] |
| p11 (H-S2) | openSession provides a dedicated connection | Wording only. Connection handling is internal to the Session | partly | [8] |
| p13 (H-R1) | "Save only the owning side (Department)" | Spec: "The many side of one-to-many / many-to-one bidirectional relationships must be the owning side." Employee owns; Department is the cascade parent | wrong | [14] §2.11 |
| p13 (H-R2) | REMOVE (or DELETE) "removes orphaned records" | REMOVE cascades the parent's removal. `orphanRemoval` deletes children removed from the collection (applied at flush). Hibernate's `DELETE` cascade was removed in 7.0 | wrong | [14][2] |
| p13 (H-R3) | Cascade list without warnings | Spec: `cascade=REMOVE` "should only be applied" to OneToOne/OneToMany; elsewhere it is not portable. Vlad: REMOVE "doesn't make any sense" for @ManyToMany | partly (omission) | [14][42] |
| p14–15 (H-R4) | `save(c1)` cascades via PERSIST | Not verified for 6.4. Moot in 7.x because `save` is gone; `persist` cascades PERSIST | uncertain/moot | see E3 |
| p12 (H-R5) | `Set<Employee>` with no equals/hashCode | Entities in hash collections need an id- or business-key-based equals and a constant hashCode | partly (omission) | [45][49] |
| p16–17 (H-Q1) | `Query query = session.createMutationQuery(hql)` | `createMutationQuery` returns `MutationQuery`. `Query` *extends* `MutationQuery`, so the assignment **does not compile** | wrong | [9][10]: Javadoc type hierarchy |
| p16 (H-Q2) | Bulk update returns "number of entities modified" | It returns an affected-row count. Its effect "is not reflected in the persistence context". The version is not bumped unless you write `update versioned` | partly | [7] §13, §17 |
| p18 (H-Q3) | Named parameter in a native query | JPA: "use of named parameters is not defined for native SQL queries". Hibernate supports it as an extension | partly (portability) | [14] §3.11.7 |
| p19 (H-Q4) | `(Double) result[1]` | The Java type depends on the column. DECIMAL maps to BigDecimal. (Not source-checked; standard JDBC mapping) | partly | ASSUME |
| p22–23 (H-Q6) | JPA Criteria is "type-safe" using `root.get("price")` | String paths are not type-safe. Use the static metamodel (`Customer_.createdAt` style, as in the Spring Data docs) | partly | [33][14] |
| p19 (H-C1) | L1 is checked before `get`, `save` **or a query** | Queries always run SQL. The returned rows resolve to the already-managed instance: "at most one persistent instance with a given persistent identity". 7.4 adds `CacheMode.REFRESH_SESSION` to overwrite PC state from query results, which shows that the default does not overwrite | wrong (for queries) | [8][4] |
| p19 (H-C2) | L1 enabled by default, cannot be disabled | True for Session. `StatelessSession` has "no associated persistence context" | correct (incomplete) | [7] §13.2.3 |
| p20–21 (H-C3, H-U8) | hibernate-jcache **6.0.0.Alpha7** next to core 6.4.4 | hibernate-jcache ships in lockstep with core (BOM: both 7.4.15.Final). 6.0.0.Alpha7 is a 2021 pre-release, and it is also the final-ever `hibernate-ehcache` version | wrong | [28][40] |
| p20 (H-C4) | "Hibernate EHCache Integration Dependency" | It is the JCache module. The built-in integrations are JCache and Infinispan. hibernate-ehcache stopped at 6.0.0.Alpha7 | wrong (label) | [7][40] |
| p21 vs p16 (H-C5) | READ_ONLY cache on Product, which is bulk-updated elsewhere | READ_ONLY: "If an entity with this cache concurrency is updated, an exception is thrown." A bulk HQL update bypasses entity updates, so the throw applies to entity-level updates (see E4) | partly (examples conflict) | [11] |
| p20 (H-C6) | L2 for frequently accessed, unchanging data | Correct in spirit ("read extremely frequently, and written infrequently"). L2 also holds collections, and queries need the query cache (off by default) | correct (thin) | [11][7] |
| p24 (H-Y1) | "Memory exhaustion" | Infinite recursion fails with `StackOverflowError` (thread stack). General Java knowledge, not source-checked | partly | ASSUME |
| p25 (H-Y2) | `@Data` + `@ToString.Exclude` fixes it | Thorben: @Data "shouldn't be used on entities". Generated equals/hashCode/toString touch associations | wrong | [49] |
| p24 (H-Y3) | Causes list | Also LazyInitializationException when Jackson touches lazy associations outside a session | partly | [48] (snippet) |
| p3 (H-O1) | `hibernate.connection.pool_size=10` | "The built-in connection pool is not supported for use in a production system." Use HikariCP (Boot manages 7.1.0) | partly (demo only) | [7][28] |
| p3, 21 (H-O2) | `hbm2ddl.auto=update` | Boot auto-creates the schema only for embedded DBs. Production uses validate/none plus Flyway/Liquibase | partly (demo only) | [27] + REC |
| p1–2 (H-O3) | MySQL driver in the pom, Oracle in the cfg | The example will not run as written | wrong | internal inconsistency |
| p2 (H-O4) | `oracle.jdbc.driver.OracleDriver` | The old package is deprecated but still supported. Use `oracle.jdbc.OracleDriver` | outdated | [52] (snippet, Oracle docs) |
| p3–4 (H-O6) | Manual try/finally | Session is AutoCloseable. `sessionFactory.inTransaction(...)` and `fromTransaction(...)` exist | partly (legacy style) | [8] |
| p12–17 (H-O7) | Clients without rollback | The Javadoc idiom: on exception, roll back and discard the session | wrong (pattern) | [8] |
| p2, 21 (H-U7) | mysql-connector-j 8.0.33 | Latest is 26.10.0. MySQL 8.0 EOL date not verified | outdated | [40] |
| p24–25 (H-U11) | Jackson annotations | Boot 4 uses Jackson 3 (`tools.jackson`), but `jackson-annotations` keeps `com.fasterxml.jackson.annotation` | correct (with note) | [51] (snippet) |
| p2, 21 (H-U9) | Explicit `hibernate.dialect` | Optional (auto-detected) | correct (unnecessary) | [7][6] |
| p16–19 (H-U10) | Raw/untyped query creation | `createQuery(String)` is deprecated since 6.0 | outdated | [9] |
| Spring p19 | `@Repository` on a Spring Data interface | Spring Data finds repository interfaces itself through auto-configuration packages or `@EnableJpaRepositories`, so the annotation is redundant there. Not separately source-checked for exception translation | partly | [27] |
| Spring p9, p21 | Transactions module: one sentence; tx management as an AOP example | Spring tx *is* proxy/AOP-based. In proxy mode "only external method calls coming in through the proxy are intercepted" | correct (thin) | [18] |
| Spring p8 | ORM module "iBatis, Hibernate, JDO, JPA" | Spring 7 supports JPA, with native Hibernate support in `orm.jpa.hibernate` (Hibernate 7 only). The iBatis/JDO removal dates were not verified in this cluster | outdated (partly verified) | [25] |

**Verdict counts (59 rows, counted by script):** correct 6, wrong 20, outdated 11, partly 21, uncertain/moot 1. Combined verdicts ("outdated + partly", "partly → outdated") are counted under their first word.

---

## C. Gap content per subtopic

### C1. Versions and the legacy → modern API map

**Key facts**
- The current stack is Hibernate 7.4 + Jakarta Persistence 3.2 + Spring Framework 7.1 + Spring Data JPA 4.2 + Spring Boot 4.2 [1][28]. Hibernate 8 (JPA 4.0) is at CR stage [1][16].
- Native Session methods that are gone in 7.0: `save`, `update`, `saveOrUpdate`, `delete`, `load` [2]. `get` is deprecated for removal, so use `find` [8].
- The Session Javadoc now says older reattach operations "have been completely removed" and clients must use `merge()` [8].
- Legacy Criteria was removed in 6.0 [6]. hbm.xml has been deprecated since 6.0 [6] and is still accepted in 7.x [13].
- JPA 3.2 deprecates `@Temporal` and the java.util/java.sql date types. Use `java.time` (JPA 3.2 adds `Instant` and `Year`) [14].
- The `javax.persistence` → `jakarta.persistence` package switch happened in Jakarta EE 9. Hibernate 6.0 still accepted `javax` settings only "as a temporary aid in migration" [6]. Note that `javax.cache` (JCache) and `hibernate.javax.cache.*` keep their names legitimately [7].
- JPA 3.2 adds `EntityManagerFactory.runInTransaction/callInTransaction`, `getSingleResultOrNull`, `find(…, FindOption…)`, `union/intersect/except` in JPQL, records as embeddables, and `getReference(T)` [14].

**Legacy toggle table (for the page)**

| Legacy (≤6.x native) | Modern (Hibernate 7 / JPA 3.2) |
|---|---|
| `session.save(e)` | `persist(e)` (void) |
| `session.update(detached)` | `managed = merge(detached)` |
| `session.saveOrUpdate(e)` | `persist` (new) or `merge` (detached) |
| `session.delete(e)` | `remove(e)` |
| `session.load(C.class, id)` | `getReference(C.class, id)` |
| `session.get(C.class, id)` | `find(C.class, id)` |
| `session.lock(detached, NONE)` | `merge`, then lock if needed |
| `createCriteria(...)` / `Restrictions` | JPA `CriteriaBuilder` with metamodel |
| `createQuery(hql)` (untyped) | `createSelectionQuery(hql, C.class)` / `createMutationQuery(hql)` |
| `@Temporal(TIMESTAMP) Date` | `Instant` / `LocalDateTime` |
| `CascadeType.SAVE_UPDATE` (Hibernate) | JPA `PERSIST` + `MERGE` |
| `.hbm.xml` | annotations or `orm.xml`/`mapping.xml` |

**Senior interview angles**
- "Why did Hibernate remove `saveOrUpdate`?" Answer: to align with JPA semantics. Reattachment confused identity, and `merge` makes the copy explicit [2][8].
- Expect questions on migration strategy for an older codebase. OpenRewrite has a Hibernate 7.0 recipe (snippet-only, not verified). Running the transformHbm goal for hbm.xml is another step [4].

**Interactive idea:** a version slider (Hibernate 5 → 6 → 7 → 8) that greys out removed methods in code samples and shows the migration-guide reason when a removed method is hovered.

### C2. Entity lifecycle, persistence context (L1), flush and dirty checking

**Key facts**
- There are four states: transient/new, managed (persistent), detached, and removed. A removed entity "is associated with a persistence context, however, it is scheduled for removal" [7] §6.
- JPA transition rules [14] §3.3:
  - `persist`: new→managed; managed→ignored (but cascades); removed→managed; detached→`EntityExistsException` (now or at flush).
  - `remove`: new→ignored; managed→removed; detached→`IllegalArgumentException`.
  - `merge`: detached→its state is copied onto a managed instance (existing or new); new→a new managed copy; removed→`IllegalArgumentException`.
  - `refresh`: only valid on managed instances (otherwise `IllegalArgumentException`).
- Hibernate deviation: `Session.remove` accepts a detached instance unless full JPA compliance is on [8].
- Identity guarantee: "at most one persistent instance with a given persistent identity" per session [8]. That is why two `find` calls return `==` objects.
- Only `find`/`getReference` consult the PC before SQL. Queries always execute SQL, and their rows are then resolved against the PC [8]. In 7.4, `CacheMode.REFRESH_SESSION` lets query results overwrite PC state [4].
- The persistence context is a "transactional write-behind cache". Statements are grouped at flush, which enables batching [7] §7.
- Flush modes [7] §7:
  - AUTO (default) flushes before commit, before a JPQL/HQL query whose tables overlap pending changes, and before native SQL without registered synchronization.
  - COMMIT, ALWAYS (Hibernate-only) and MANUAL also exist.
  - Through the EntityManager API, native SQL always triggers a flush [7] §7.1.3.
- The JPA spec only demands that pending changes "which could potentially affect the result of the query are visible" (§3.11.2). With COMMIT the effect is "unspecified" [14].
- Flush order is the ActionQueue order, not call order: orphan removals → inserts → updates → collection ops → deletes. So `remove(old); persist(new)` emits INSERT before DELETE [7] §7.5. That matters for unique constraints.
- Dirty checking compares against a loaded-state snapshot and "can be expensive". Read-only entities, or `evict`, skip it [8].
- A session "is never thread-safe" and must be discarded after an exception or rollback [8].

**Internals**
- Hibernate stores a hydrated snapshot per managed entity. At flush, the DefaultFlushEventListener walks managed entities and compares state (or uses bytecode-enhanced dirty tracking [7] §6.2).
- With Spring `readOnly=true`, Spring's HibernateJpaDialect sets `FlushMode.MANUAL` and `session.setDefaultReadOnly(true)`, so no snapshots are kept and no flush happens. It also prepares the JDBC connection with the read-only flag [26][31].

**Trade-offs:** Write-behind enables batching and fewer statements, but it surprises people because SQL happens later and in a different order. IDENTITY forces an early INSERT [7].

**Worked example (modern)**
```java
// Hibernate 7 native; EntityManager code is identical apart from the bootstrap
Long id = sessionFactory.fromTransaction(s -> {
    var p = new Product("Pen", new BigDecimal("1.50")); // NEW (transient)
    s.persist(p);                                        // MANAGED; INSERT queued (immediate if IDENTITY)
    p.setPrice(new BigDecimal("1.75"));                 // dirty checking -> one INSERT/UPDATE at flush
    return p.getId();
});                                                      // commit => flush => SQL

Product detached = sessionFactory.fromTransaction(s -> s.find(Product.class, id)); // DETACHED after tx
detached.setName("Pencil");                              // not tracked
Product managed = sessionFactory.fromTransaction(s -> {
    Product m = s.merge(detached);                       // SELECT + copy state; m != detached
    return m;
});
sessionFactory.inTransaction(s -> {
    Product p = s.find(Product.class, id);
    s.remove(p);                                         // REMOVED; DELETE at flush
    // s.persist(p);  // would make it MANAGED again (JPA 3.3.2)
});
```
(`inTransaction`/`fromTransaction` FACT [8], SessionFactory Javadoc fetched 2026-12-02.)

**Common mistakes**
- Thinking `merge(e)` makes `e` managed.
- Calling `persist` on a detached entity.
- Expecting `find` after a bulk HQL update to see new values (the PC holds the stale instance).
- Relying on statement order for unique-key swaps.
- Sharing a Session across threads.

**Senior angles**
- Explain why `find` returns the same instance after a JPQL query loaded it (identity map plus repeatable reads at application level [7] §31.7).
- When would you use COMMIT or MANUAL flush mode? (Large read-mostly units of work, to skip auto-flush checks.)
- Why can a JPQL query cause an INSERT? (AUTO flush.)
- How does `readOnly` reduce memory? [26][47]

**Interactive idea:** an **entity lifecycle state machine** with a Legacy/Modern toggle.
- Clicking an operation shows the legal transition, or the exact exception: `IllegalArgumentException` for `remove(detached)`, `EntityExistsException` for `persist(detached)`.
- `merge` spawns a second object card. A side panel shows the PC identity map and a queued-SQL list that empties at flush (in ActionQueue order).

### C3. Second-level cache and query cache

**Key facts**
- L2 is SessionFactory-scoped and stores "normalized dehydrated entity entries", not object graphs [7] §31.7.
- Entities are not cached by default. `ENABLE_SELECTIVE` is the default and recommended `shared-cache-mode` [7] §14.2.
- Mark entities with `@Cacheable` plus `@org.hibernate.annotations.Cache(usage=…)` [7].
- Strategies [11][7]:
  - READ_ONLY: an update throws, best for reference data.
  - NONSTRICT_READ_WRITE: no locking, possible stale reads.
  - READ_WRITE: soft locks; "a very good default".
  - TRANSACTIONAL: JTA.
- The query cache is off by default (`hibernate.cache.use_query_cache=false`), and each query must also be marked cacheable [7] §14.6. Cached queries store ids, so entities must be cached too, or N+1 follows [41].
- JCache setup [7] §14.10:
  - `hibernate.cache.region.factory_class=jcache`
  - `hibernate.javax.cache.provider=org.ehcache.jsr107.EhcacheCachingProvider`
  - `hibernate.javax.cache.uri=…`
  - A missing cache config logs a warning per region (tunable via `missing_cache_strategy`).
- Bulk HQL/SQL bypasses the PC [7]. JPA eviction goes through `emf.getCache().evict(...)` [7] §14.8.1.
- Before adding L2, tune the DB, use batching and indexes, and consider replicas [7] §31.7.
- L2 sits outside DB locking/MVCC and so "tends to undermine the ACID properties" [11].

**Worked example (modern)**
```xml
<!-- versions must match hibernate-core -->
<dependency><groupId>org.hibernate.orm</groupId><artifactId>hibernate-jcache</artifactId></dependency> <!-- BOM-managed -->
<dependency><groupId>org.ehcache</groupId><artifactId>ehcache</artifactId><classifier>jakarta</classifier></dependency>
```
```properties
spring.jpa.properties.hibernate.cache.region.factory_class=jcache
spring.jpa.properties.hibernate.javax.cache.provider=org.ehcache.jsr107.EhcacheCachingProvider
spring.jpa.properties.hibernate.javax.cache.uri=classpath:ehcache.xml
```
```java
@Entity @Cacheable
@org.hibernate.annotations.Cache(usage = CacheConcurrencyStrategy.READ_WRITE)
class Product { ... }
```
(The `jakarta` classifier for Ehcache 3 is ASSUME, from the PDF and a third-party guide. Check it against Ehcache docs before publishing.)

**Common mistakes**
- Mismatched hibernate-jcache version.
- READ_ONLY on mutable data.
- Enabling the query cache for queries with changing parameters.
- Caching without caching the associated entities.
- Assuming the cache stays consistent across nodes with a local-only provider.

**Senior angles**
- How does the query cache invalidate? (Through timestamps per table/space [7] §14.6.)
- L2 vs Redis aggregate caching: normalization vs cascade invalidation [7] §31.7.
- When is READ_WRITE not enough?

**Interactive idea:** an **L1/L2/DB request-path animator** with two sessions, a region box and the DB.
- Toggles: strategy (READ_ONLY shows an exception on update), query cache on/off, bulk update (region invalidated).
- A counter shows SQL statements per scenario.

### C4. Associations, owning side, cascades, orphanRemoval, equals/hashCode

**Key facts**
- The owning side drives FK updates. The inverse side uses `mappedBy`. In 1:N/N:1 the many side "must be the owning side". In 1:1 the side with the FK owns. In N:M either side can own [14] §2.11.
- Developers must keep both in-memory sides consistent [14] §3.2.4. Hence sync helpers (Vlad calls them "mandatory" for bidirectional associations [42]).
- `cascade=REMOVE` should only go on OneToOne/OneToMany [14]. For N:M, use PERSIST+MERGE only [42].
- `orphanRemoval` (OneToOne/OneToMany only) removes a child detached from its parent, at flush. It implies remove-cascade on parent removal [14].
- For `@ManyToMany`, use `Set`, not `List`. Removing from a List deletes all join rows and reinserts the rest [42]. For extra join-table columns, map a join entity [42] (snippet).
- equals/hashCode: prefer a business key. Otherwise compare the id only when it is non-null, and return a constant hashCode [45][49]. Lombok `@Data`/`@EqualsAndHashCode`/`@ToString` on entities are pitfalls: two new entities compare equal on a null id, and toString triggers lazy loads [49].
- JPA 3.2 notes: `@Embedded` has no members [14]. Records can be embeddables [14].

**Worked example (modern)**
```java
@Entity
class Department {
  @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) Long id;
  @OneToMany(mappedBy = "department", cascade = CascadeType.ALL, orphanRemoval = true)
  private Set<Employee> employees = new HashSet<>();
  void addEmployee(Employee e)    { employees.add(e); e.setDepartment(this); }
  void removeEmployee(Employee e) { employees.remove(e); e.setDepartment(null); }
}
@Entity
class Employee {
  @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) Long id;
  @ManyToOne(fetch = FetchType.LAZY, optional = false)        // owning side: holds department_id
  @JoinColumn(name = "department_id")
  private Department department;
  @Override public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof Employee other)) return false;          // instanceof tolerates proxies
    return getId() != null && getId().equals(other.getId());  // getter, not field (proxy-safe)
  }
  @Override public int hashCode() { return Employee.class.hashCode(); } // constant across persist
}
```

**Common mistakes**
- Setting only `department.getEmployees().add(e)`, which leaves the FK NULL (or violates NOT NULL).
- CascadeType.ALL on `@ManyToOne`/`@ManyToMany`, which deletes shared parents or peers.
- Confusing REMOVE with orphanRemoval.
- Reassigning an orphaned child to another parent (the spec forbids it).
- `@Data` on entities.

**Senior angles**
- Why is the many side the owner? (The FK lives in the child table.)
- What SQL do you get for unidirectional `@OneToMany` without `@JoinColumn`? (A join table. Not source-checked in this pass: E5.)
- What does a constant hashCode cost? (All entities land in one bucket: an accepted trade-off for small collections [45].)

**Interactive idea:** an **owning vs inverse sandbox**. Toggle "set employee.department" and/or "add to department.employees", press flush, and watch the generated SQL and FK cell. A second tab is a **cascade propagator** over a parent/child/peer graph that warns on REMOVE over N:M.

### C5. Fetching: defaults, LazyInitializationException, OSIV, N+1

**Key facts**
- JPA defaults: `@ManyToOne`/`@OneToOne` are EAGER; `@OneToMany`/`@ManyToMany` are LAZY [14].
- Hibernate: "EAGER fetching is almost always a bad choice". It cannot be overridden per query, and a JPQL query that does not JOIN FETCH an EAGER association triggers secondary selects (N+1) [7] §31.6.1. A direct `find` uses an outer join for EAGER, but an entity query issues a secondary select [7] §12.2.
- Recommended: make everything LAZY and fetch what each use case needs with JOIN FETCH, an entity graph, or `@BatchSize`/batch fetching (IN-list secondary selects) [7] §12. Use DTO projections for read-only use cases [7] §31.6.
- JOIN FETCH at most one collection. For several, use secondary queries to avoid a Cartesian product [7] §31.6.1.
- Since Hibernate 6, duplicate parents from a fetch join are removed in memory, so `distinct` is not needed for that [7] §17.
- N+1 escapes slow-query logs because each query is fast. Detect it with statement-count assertions [41].
- OSIV: Spring Boot registers `OpenEntityManagerInViewInterceptor` by default. It logs "spring.jpa.open-in-view is enabled by default…" if the property is unset [27][29]. Making it off by default was declined for 4.0 [30]. Thorben and Vlad call OSIV an anti-pattern: the connection is held for the whole request and lazy loads happen during rendering [48]. Also avoid `hibernate.enable_lazy_load_no_trans` [48].
- `LazyInitializationException` happens when a proxy or collection is touched after its session closed. "The best way … is to fetch all the required associations prior to closing the Persistence Context" [7] §31.6.1.

**Worked example (modern, Spring Data)**
```java
interface DepartmentRepository extends JpaRepository<Department, Long> {
  @Query("select d from Department d join fetch d.employees where d.name = :name")
  Optional<Department> findWithEmployees(String name);              // 1 query

  @EntityGraph(attributePaths = "employees")
  List<Department> findByNameStartingWith(String prefix);          // ad hoc graph

  record DeptSummary(String name, long headcount) {}
  @Query("select new com.acme.DepartmentRepository.DeptSummary(d.name, count(e)) " +
         "from Department d left join d.employees e group by d.name")
  List<DeptSummary> summaries();                                   // DTO: nothing managed
}
```
```properties
spring.jpa.open-in-view=false
spring.jpa.properties.hibernate.default_batch_fetch_size=32   # IN-batch lazy loads (ASSUME property name current; verify)
```

**Common mistakes**
- "Fixing" LazyInitializationException with EAGER or OSIV.
- Fetch-joining two bags (MultipleBagFetchException — Thorben article title, snippet-only).
- Paginating a collection fetch on Hibernate before 7.4 (in-memory pagination; see C7).

**Senior angles**
- Compare the fixes by query count and data volume: JOIN FETCH (1 query, wide rows) vs batch (1 + N/size) vs subselect vs DTO.
- Why does `@ManyToOne` EAGER still cause N+1 in JPQL?
- What does OSIV do to connection-pool sizing under load? [30]

**Interactive idea:** an **N+1 query counter**. A list of N departments with a slider for N and modes: naive LAZY loop (1+N), EAGER without fetch (1+N), JOIN FETCH (1), @EntityGraph (1), @BatchSize b (1+⌈N/b⌉), DTO (1). It shows the SQL log and a bar for rows transferred.

### C6. Identifier generation, JDBC batching, StatelessSession

**Key facts**
- AUTO with a numeric id resolves to `SequenceStyleGenerator`: a sequence if the DB supports it, otherwise a table [7] §3.7.8. A UUID id gets a UUID generator [7].
- Since 6.0 the default is a sequence per entity hierarchy (`<entity>_seq`), not `hibernate_sequence`, with an implicit allocation size of 50 [6].
- In 7.0, `GenerationType.SEQUENCE` must pair only with `@SequenceGenerator` and TABLE only with `@TableGenerator` [2].
- IDENTITY means the row must be inserted before the id is known. Hibernate "will not be able to batch INSERT statements" for it [7] §3.7.10. Use IDENTITY only if the DB lacks sequences [7] §31.
- The pooled and pooled-lo optimizers cut round trips. Pooled is the default optimizer when an allocationSize is set [7]. TABLE "performs poorly" (separate transaction, row locks) [7][43].
- Batching is off unless `hibernate.jdbc.batch_size` is set (10–50 suggested) [7] §13. Also consider `order_inserts`/`order_updates`. For bulk loads, call `flush()`+`clear()` periodically [7] §13.2.1.
- StatelessSession has no PC, no write-behind and no dirty checking. Operations run synchronously, do not cascade and bypass events. Lazy loading needs an explicit `fetch()` [7] §13.2.3.
- 7.0 change: `hibernate.jdbc.batch_size` has no effect on StatelessSession. Use `setJdbcBatchSize()` or, preferably, `insertMultiple/updateMultiple/deleteMultiple`. StatelessSession now uses the L2 cache by default [2].

**Worked example**
```java
@Id
@GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "order_seq")
@SequenceGenerator(name = "order_seq", sequenceName = "order_seq", allocationSize = 50) // DB INCREMENT BY must match
private Long id;

// bulk import, Hibernate 7
sessionFactory.inStatelessTransaction(ss -> ss.insertMultiple(orders));   // batched, no PC
```

**Common mistakes**
- Using IDENTITY with "batch inserts" and wondering why there is no batching.
- An allocationSize that does not match the sequence increment (`hibernate.id.sequence.increment_size_mismatch_strategy` exists [7]).
- Inserting 100k entities in one Session without clearing (OOM risk) [7] §13.2.

**Senior angles**
- Explain pooled vs pooled-lo, and the gaps after restart.
- Why is the TABLE generator slow?
- UUIDv7 vs sequences for index locality. (Not researched here; E6.)

**Interactive idea:** an **annotation → SQL generator**. Choose IDENTITY, SEQUENCE(allocationSize) or TABLE, persist K entities, and watch the round trips, the batch grouping and when each INSERT fires.

### C7. Querying: HQL/JPQL vs Criteria vs native SQL, pagination, bulk DML

**Key facts**
- Hibernate 6+ query API: `createSelectionQuery(hql, R.class)` returns `SelectionQuery<R>`; `createMutationQuery(hql)` returns `MutationQuery`; `createQuery(hql, R.class)` returns `Query<R>` (which extends both, for JPA compatibility). Untyped `createQuery(String)` is deprecated [9][10].
- Bulk `update`/`delete`: the effect "is not reflected in the persistence context" [7]. It does not change versions unless you write `update versioned` (HQL-only) [7] §13. Joins are prohibited in bulk HQL; use subqueries [7].
- Use JPA Criteria for dynamic queries. Type safety needs the static metamodel (`Product_.price`) [33].
- Native SQL: positional parameters are the only portable form [14] §3.11.7. Native queries flush the PC under EntityManager AUTO [7].
- Pagination with a collection fetch join: before 7.4 Hibernate applied the limit in memory (warning HHH90003004 in 6.x [50], snippet). `hibernate.query.fail_on_pagination_over_collection_fetch` makes it throw [7] App. A. Since 7.4 the limit is applied in SQL on most DBs [3][7].
- Deep OFFSET is costly. Keyset scrolling (Spring Data `Window`/`ScrollPosition.keyset()`) uses indexes [35].
- JPA 3.2 adds `getSingleResultOrNull()` and set operations in JPQL [14].

**Worked example**
```java
List<ProductView> page = session.createSelectionQuery(
        "select new com.acme.ProductView(p.id, p.name, p.price) from Product p " +
        "where p.price >= :min order by p.price, p.id", ProductView.class)
    .setParameter("min", new BigDecimal("10"))
    .setFirstResult((pageNo - 1) * size).setMaxResults(size)
    .getResultList();

int rows = session.createMutationQuery(
        "update versioned Product set price = price * 1.1 where category = :c")
    .setParameter("c", cat).executeUpdate();     // rows, not entities; PC now stale -> clear()/refresh
```

**Common mistakes**
- `Query q = createMutationQuery(...)`, which does not compile (PDF p16).
- Assuming bulk updates fire `@PreUpdate` or bump `@Version`.
- Paginating without a deterministic ORDER BY.
- Named parameters in "portable" native SQL.

**Senior angles**
- Two-query pattern (page of ids, then fetch) vs the 7.4 behaviour.
- When should you drop to native SQL? (Window functions, vendor features.)
- Why do Spring Data `@Modifying` queries need `clearAutomatically`? [35]

**Interactive idea:** an **HQL → SQL translator view** with a pagination slider. It compares OFFSET vs keyset cost as depth grows. A "collection fetch + limit" toggle shows the pre-7.4 in-memory pagination vs the 7.4 SQL subquery.

### C8. Locking: optimistic (@Version) and pessimistic (LockModeType)

**Key facts**
- `@Version` types: int/Integer, short, long, `java.sql.Timestamp`. JPA 3.2 also allows `LocalDateTime`/`Instant` [14][7].
- On a version conflict the provider throws `OptimisticLockException` (JPA). Spring translates it to `ObjectOptimisticLockingFailureException` (ASSUME: standard translation, not source-checked in this pass).
- Lock modes [7] §11.3:
  - `OPTIMISTIC` (READ): version is checked at the end.
  - `OPTIMISTIC_FORCE_INCREMENT`: the version is bumped.
  - `PESSIMISTIC_READ`: shared lock.
  - `PESSIMISTIC_WRITE`: `SELECT … FOR UPDATE`.
  - With `jakarta.persistence.lock.timeout`, 0 gives NOWAIT and -2 gives SKIP LOCKED.
- Hibernate "never locks objects in memory" [7].
- Methods with a lock mode other than NONE require a transaction (`TransactionRequiredException`) [14] §3.2.
- Hibernate 7 deprecates `LockOptions` in favour of passing `LockMode`/`Timeout`/`PessimisticLockScope` options to `find/refresh/lock` [2].
- Spring Data needs no version-specific lock API; use `@Lock(LockModeType.PESSIMISTIC_WRITE)` on repository methods (ASSUME, standard API, not fetched).

**Worked example**
```java
@Version private long version;   // primitive OK in JPA, but Spring Data's isNew() then can't use it (see C9)

Account a = em.find(Account.class, id, LockModeType.PESSIMISTIC_WRITE,
                    Timeout.ms(2000));        // JPA 3.2 FindOption (ASSUME: Timeout factory name; verify)
```

**Common mistakes**
- Bulk HQL updates silently skip the version.
- A primitive `@Version` combined with Spring Data's new-entity detection [32].
- Pessimistic locks held across user think-time.

**Senior angles**
- Lost update vs write skew, and which lock prevents each.
- Optimistic retry strategy (where to retry: outside the transaction).
- SKIP LOCKED for job queues.

**Interactive idea:** a **two-user timeline**. User A and User B edit the same row. Toggle none / @Version / PESSIMISTIC_WRITE and watch for a lost update, an OptimisticLockException, or B blocking.

### C9. Spring Data JPA

**Key facts**
- The hierarchy is `JpaRepository` → `ListCrudRepository`, `ListPagingAndSortingRepository`, `QueryByExampleExecutor` [36].
- `save()` calls `persist` if the entity is new, otherwise `merge`. "New" means a null non-primitive `@Version`, else a null id. Assigned ids therefore always merge; fix that with `Persistable` [32]. Always use the return value of `save` (`merge` returns a copy).
- Transactions: `SimpleJpaRepository` CRUD methods have `readOnly=true` for reads and plain `@Transactional` for writes. Declared query methods get no transaction configuration by default. An outer service transaction governs [31].
- With Hibernate, `readOnly` sets flush mode MANUAL, which skips dirty checks [31][26].
- Queries: derived names, `@Query` (JPQL) and `@NativeQuery` [35].
  - `@Modifying` does not auto-clear the PC; use `clearAutomatically=true` [35].
  - Derived `deleteBy…` loads and then removes each entity, so callbacks fire. `@Modifying @Query delete` is one statement [35].
  - `@EntityGraph` can be named or ad hoc [35].
  - Native paging may need an explicit countQuery [35].
  - Scroll/`Window` supports offset or keyset [35].
- Projections: closed interface projections allow query optimisation, open (SpEL) ones do not. Records work as DTOs. Spring Data can rewrite `@Query` DTO results into constructor expressions [34].
- Specifications (4.x): `PredicateSpecification` is the recommended entry point; there are also `UpdateSpecification`/`DeleteSpecification`. The fluent `findBy(spec, q -> q.as(...).page(...))` is available [33]. 4.0 derived queries are JPQL-based, and AOT repositories are on by default [37].
- `getReferenceById` replaces `getOne`/`getById` [36].

**Worked example**
```java
public interface CustomerRepository extends JpaRepository<Customer, Long>,
                                            JpaSpecificationExecutor<Customer> {
  List<NamesOnly> findByLastnameIgnoreCase(String lastname);        // closed projection
  @Modifying(clearAutomatically = true)
  @Query("update Customer c set c.status = :s where c.lastLogin < :cutoff")
  int markDormant(Status s, Instant cutoff);
}
Page<CustomerView> page = repo.findBy(CustomerSpecs.isLongTermCustomer(),
    q -> q.as(CustomerView.class).page(PageRequest.of(0, 20, Sort.by("lastname"))));
```

**Common mistakes**
- Ignoring `save()`'s return value.
- Assigned UUID ids causing a SELECT-before-INSERT through merge.
- `@Modifying` without a transaction.
- `findAll()` on large tables.
- `@Repository` on interfaces (harmless but redundant).
- Calling `saveAndFlush` everywhere.

**Senior angles**
- What SQL does `save(detached)` emit?
- Why are derived deletes slow?
- Page vs Slice: Slice skips the count query [37].
- AOT repositories: build-time query generation and its native-image benefits [37].

**Interactive idea:** a **"what SQL does this repository call run?" quiz**. Pick a method (save new / save existing / derived delete / @Modifying delete / Page vs Slice) and reveal the statements.

### C10. Spring @Transactional

**Key facts**
- It is proxy-based by default: "only external method calls coming in through the proxy are intercepted". Self-invocation is not transactional. For that, use AspectJ mode or move the method to another bean [18].
- Since 6.0, CGLIB proxies cover protected and package-private methods [18].
- Put annotations on concrete classes. Interface annotations are ignored in AspectJ mode [18].
- Defaults: REQUIRED, isolation DEFAULT, read-write, the system timeout, and rollback on RuntimeException/Error only [18][19]. `rollbackFor`/`noRollbackFor` can change this, and so can the global `rollbackOn=ALL_EXCEPTIONS` (6.2+) [18].
- Rollback-rule patterns match subclasses and similarly named classes [19].
- Propagation [24][17]:
  - REQUIRED joins or creates. An inner rollback-only mark dooms the outer transaction, which gets `UnexpectedRollbackException` on commit.
  - REQUIRES_NEW suspends the outer transaction and opens a new physical one with its own connection. The pool must exceed concurrent threads by at least 1, or deadlock is possible.
  - NESTED uses savepoints in one physical transaction (JDBC resources).
  - SUPPORTS: transactional if a transaction exists, non-transactional otherwise.
  - MANDATORY throws if there is none; NEVER throws if there is one; NOT_SUPPORTED suspends.
- With `JpaTransactionManager`, NESTED needs `nestedTransactionAllowed=true` (default false) and only affects the JDBC connection, not the EntityManager's cached entities. "JPA itself does not support nested transactions!" [22]
- Isolation, timeout and readOnly apply only where a new transaction starts (REQUIRED/REQUIRES_NEW). Participating scopes inherit silently unless `validateExistingTransaction=true` [17][18].
- `readOnly` with JPA/Hibernate: FlushMode.MANUAL, `setDefaultReadOnly(true)` and a read-only JDBC connection hint. HibernateJpaDialect also applies custom isolation by preparing the connection [26][31].
- Programmatic options: `TransactionTemplate` (thread-safe, holds config), `TransactionalOperator` (reactive), and `PlatformTransactionManager` directly [20].
- `@TransactionalEventListener`: the default phase is AFTER_COMMIT. It is not invoked without a transaction unless `fallbackExecution=true` [21]. In AFTER_COMMIT/ROLLBACK/COMPLETION, data access still "participates" in the finished transaction and is not committed [23]. Use REQUIRES_NEW for writes there (REC).
- Best practice (Vlad): put @Transactional on services, use class-level `readOnly=true` with method-level overrides for writes, and keep non-DB work outside the transaction [44].

**Worked example**
```java
@Service
@Transactional(readOnly = true)                       // default for reads
class OrderService {
  private final OrderRepository orders; private final AuditService audit;
  @Transactional                                       // read-write override
  public Order place(OrderCmd cmd) {
    Order o = orders.save(Order.from(cmd));
    audit.record(o.getId());                           // other bean -> proxy applies
    return o;
  }
}
@Service
class AuditService {
  @Transactional(propagation = Propagation.REQUIRES_NEW)   // survives outer rollback
  public void record(Long id) { ... }
}
// self-invocation trap: calling this.record(...) inside OrderService would bypass the proxy
```

**Common mistakes**
- Self-invocation.
- `@Transactional` on private methods.
- Catching an exception inside REQUIRED and then wondering about `UnexpectedRollbackException`.
- Expecting checked exceptions to roll back.
- REQUIRES_NEW in a loop with a small pool.
- Doing HTTP calls inside transactions.
- Writing in an AFTER_COMMIT listener without REQUIRES_NEW.

**Senior angles**
- Logical vs physical transaction [17].
- Why REQUIRES_NEW can deadlock the pool.
- NESTED vs REQUIRES_NEW (savepoint vs separate connection).
- Is `readOnly` enforced? (No. It is a hint; some DBs reject writes [31].)
- Outbox pattern vs `@TransactionalEventListener`.

**Interactive idea:** a **propagation simulator**. An outer and inner call, with a propagation dropdown for each, an "inner throws / outer catches" toggle and a self-invocation toggle. It shows physical transactions as lanes, connections taken from a pool of size k, savepoints, and the final commit/rollback, including `UnexpectedRollbackException`.

---

## D. Conflicts

| # | Conflict | View 1 | View 2 | Trusted & why |
|---|---|---|---|---|
| D1 | `Session.delete/remove` on a detached instance | PDF p15 / JPA spec: only managed instances can be removed (`IllegalArgumentException`) [14] | PDF p7 / Hibernate: `Session.remove` accepts detached instances "contrary to the JPA specification" unless in compliance mode [8]. The user guide still describes this for the "delete method" [7] | Both are right for their API. Teach JPA semantics as the rule and the Hibernate leniency as a footnote. Javadoc [8] is the most current |
| D2 | hbm.xml removal timing | Team member (forum): removal "planned (tentatively?) for 8.0" [13]; 6.0 guide: unsupported "beyond 6.x" [6] | 7.x still supports it, and the 8.0 migration guide lists hbm.xml-specific changes (`cascade="lock"` now fails), which implies it is still parsed in 8.0 [5] | Say "deprecated, still accepted in 7.x, removal planned". Do not state a version. The official migration guides beat the forum, and the 6.0 statement was not honoured |
| D3 | Hibernate User Guide 7.4 vs 7.x API | The guide still mentions `Session.load()` with lock modes, `update()`/`saveOrUpdate()` in the LockMode table, the "Session delete method" and `@Proxy` [7] | Migration guide / Javadoc: those methods and `@Proxy` were removed in 7.0 [2][8] | Javadoc and migration guide. The user-guide sections are stale carry-overs |
| D4 | Native-SQL auto flush with native bootstrap | User guide 7.4: Session API "will trigger a flush automatically when executing a native query", yet its example asserts the count stays 0 and says a synchronization is needed [7] | Vlad (snippet): legacy native AUTO did not flush before native SQL. Since 5.2 it behaves like JPA [46] | Unresolved (E1). Teach the EntityManager rule (always flushes), which both agree on |
| D5 | Removal of `Session.get` | 7.0 guide: get was "not previously deprecated", so removal was "not appropriate" [2] | 7.4 Javadoc: `get` is "Deprecated, for removal" [8]; 8.0 changes `get` semantics to throw [5] | Javadoc is newer. Status: deprecated for removal; prefer `find` |
| D6 | Hibernate patch numbers | Search snippet: 7.2.24 newest; the hibernate.org 7.2 page showed 7.2.17 | hibernate.org/orm/releases: 7.2.26.Final [1] | The official releases index [1] |
| D7 | Spring Data JPA "current" | Javadoc `current` shows 4.1.0 [36] | Reference docs, project page and Maven Central show 4.2.0 [31][38][40] | 4.2.0. The Javadoc alias lags |
| D8 | Spring Boot 4.2 release date | endoflife.date: series 30 Nov 2026, patch 4.2.0 on 19 Nov 2026 (internally inconsistent) [39] | — | Treat it as "Nov 2026". Verify on spring.io before printing a date |
| D9 | `@Temporal` | JPA 3.2: `jakarta.persistence.Temporal` is deprecated [14] | Hibernate 7.4 adds a new `org.hibernate.annotations.Temporal` for temporal entities [12] | Both are true. The page must disambiguate by package |
| D10 | Spring readOnly effect | Vlad (snippet, 2021): before Spring 5.1 readOnly only set flush mode MANUAL [47] | Current Spring source: MANUAL + `setDefaultReadOnly(true)` + read-only connection prep [26] | Current source code [26] |

---

## E. Uncertain items

- **E1 (uncertain):** native-bootstrap Hibernate 7 AUTO flush before native SQL without a synchronization. The user guide text contradicts its own example (D4). Verify with a test before teaching it.
- **E2 (uncertain):** the exact exception Hibernate 7 throws for `persist(detached)`. The spec says `EntityExistsException` (or a `PersistenceException` at flush) [14]. The classic native message "detached entity passed to persist" (`PersistentObjectException`) was not re-verified for 7.x.
- **E3 (uncertain/moot):** H-R4, whether 6.4 `save()` cascaded through JPA `CascadeType.PERSIST`. Not verified. In 7.x `save` no longer exists.
- **E4 (uncertain):** whether a bulk HQL `update` on an entity cached as READ_ONLY throws or just invalidates the region. The Javadoc only covers entity updates [11].
- **E5 (not researched):** unidirectional `@OneToMany` join-table default SQL; UUIDv7 vs sequence id trade-offs; the `hibernate.default_batch_fetch_size` property name in 7.x; the `Timeout.ms(...)` factory name in JPA 3.2; the Ehcache `jakarta` classifier requirement for 3.12; Spring's `ObjectOptimisticLockingFailureException` translation; the `@Lock` repository annotation. All are standard but were not source-checked in this pass.
- **E6 (unverified):** the MySQL 8.0 EOL date (April 2026) from phase 1; Spring's iBatis (4.0) / JDO (5.0) removal dates (Spring cluster); the OpenRewrite Hibernate 7 recipe (snippet-only).
- **E7 (snippet-only):** facts sourced only from search excerpts: [15] JPA 3.2 release date, [41]/[45]/[46]/[47]/[48]/[50] Vlad/Thorben details beyond the fetched pages, [51] Jackson 3 annotations, [52] Oracle driver.
- **E8:** Jakarta Persistence 4.0 / Hibernate 8.0 are pre-GA. Their features (LAZY-by-default to-one, `get()` throwing) may change before final.

---

## F. Sources

All retrieved 2026-12-02 unless marked otherwise.

1. Hibernate ORM Releases — hibernate.org — https://hibernate.org/orm/releases/ — retrieved 2026-12-02 — official
2. Hibernate ORM 7.0 Migration Guide — Hibernate/Red Hat — https://docs.hibernate.org/orm/7.0/migration-guide/ — retrieved 2026-12-02 — primary
3. Hibernate ORM 7.4 Migration Guide — Hibernate — https://docs.hibernate.org/orm/7.4/migration-guide/ — retrieved 2026-12-02 — primary
4. Hibernate ORM 7.4 What's New — Hibernate — https://docs.hibernate.org/orm/7.4/whats-new/ — retrieved 2026-12-02 — primary
5. Hibernate ORM 8.0 Migration Guide (pre-release) — Hibernate — https://docs.hibernate.org/orm/8.0/migration-guide/ — retrieved 2026-12-02 — primary
6. Hibernate ORM 6.0 Migration Guide — Hibernate — https://docs.hibernate.org/orm/6.0/migration-guide/migration-guide.html — retrieved 2026-12-02 — primary
7. Hibernate ORM 7.4 User Guide (single page) — Hibernate — https://docs.hibernate.org/orm/7.4/userguide/html_single/ — retrieved 2026-12-02 — primary
8. Javadoc `org.hibernate.Session` (and `SessionFactory`, `StatelessSession`) 7.4 — Hibernate — https://docs.hibernate.org/orm/7.4/javadocs/org/hibernate/Session.html (also …/SessionFactory.html, …/StatelessSession.html) — retrieved 2026-12-02 — primary
9. Javadoc `org.hibernate.query.QueryProducer` 7.4 — Hibernate — https://docs.hibernate.org/orm/7.4/javadocs/org/hibernate/query/QueryProducer.html — retrieved 2026-12-02 — primary
10. Javadoc `org.hibernate.query.Query` 7.4 — Hibernate — https://docs.hibernate.org/orm/7.4/javadocs/org/hibernate/query/Query.html — retrieved 2026-12-02 — primary
11. Javadoc `CacheConcurrencyStrategy` 7.4 — Hibernate — https://docs.hibernate.org/orm/7.4/javadocs/org/hibernate/annotations/CacheConcurrencyStrategy.html — retrieved 2026-12-02 — primary
12. Javadoc `org.hibernate.annotations.Temporal` 7.4 — Hibernate — https://docs.hibernate.org/orm/7.4/javadocs/org/hibernate/annotations/Temporal.html — retrieved 2026-12-02 — primary
13. "Guidance Needed: Migration Strategy from hbm.xml to orm.xml for Hibernate 7.x" (reply by Hibernate team member yrodiere) — Hibernate Discourse — https://discourse.hibernate.org/t/guidance-needed-migration-strategy-from-hbm-xml-to-orm-xml-for-hibernate-7-x-upgrade/11559 — retrieved 2026-12-02 — secondary (maintainer forum)
14. Jakarta Persistence 3.2 Specification (incl. API sources, Appendix A changelog) — Eclipse Foundation — https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2 — retrieved 2026-12-02 — primary (spec)
15. Jakarta Persistence 3.2 spec page — Eclipse Foundation — https://jakarta.ee/specifications/persistence/3.2/ — retrieved 2026-12-02 — official (search snippet only)
16. Jakarta Persistence 4.0 (under development) — Eclipse Foundation — https://jakarta.ee/specifications/persistence/4.0/ — retrieved 2026-12-02 — official
17. Spring Framework 7.1 Reference: Transaction Propagation — Broadcom/Spring — https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html — retrieved 2026-12-02 — primary
18. Spring Framework 7.1 Reference: Using @Transactional — Spring — https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html — retrieved 2026-12-02 — primary
19. Spring Framework 7.1 Reference: Rolling Back a Declarative Transaction — Spring — https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html — retrieved 2026-12-02 — primary
20. Spring Framework 7.1 Reference: Programmatic Transaction Management — Spring — https://docs.spring.io/spring-framework/reference/data-access/transaction/programmatic.html — retrieved 2026-12-02 — primary
21. Spring Framework 7.1 Reference: Transaction-bound Events — Spring — https://docs.spring.io/spring-framework/reference/data-access/transaction/event.html — retrieved 2026-12-02 — primary
22. Javadoc `JpaTransactionManager` (7.1.0) — Spring — https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/orm/jpa/JpaTransactionManager.html — retrieved 2026-12-02 — primary
23. Javadoc `TransactionalEventListener` — Spring — https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/event/TransactionalEventListener.html — retrieved 2026-12-02 — primary
24. Javadoc `Propagation` — Spring — https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/annotation/Propagation.html — retrieved 2026-12-02 — primary
25. Spring Framework 7.1 Reference: Hibernate — Spring — https://docs.spring.io/spring-framework/reference/data-access/orm/hibernate.html — retrieved 2026-12-02 — primary
26. `HibernateJpaDialect.java` (main branch) — spring-projects/spring-framework on GitHub — https://github.com/spring-projects/spring-framework/blob/main/spring-orm/src/main/java/org/springframework/orm/jpa/vendor/HibernateJpaDialect.java — retrieved 2026-12-02 — primary (source code)
27. Spring Boot 4.2 Reference: SQL Databases — Spring — https://docs.spring.io/spring-boot/reference/data/sql.html — retrieved 2026-12-02 — primary
28. Spring Boot 4.2 Managed Dependency Coordinates — Spring — https://docs.spring.io/spring-boot/appendix/dependency-versions/coordinates.html — retrieved 2026-12-02 — primary
29. `JpaBaseConfiguration.java` (main) — spring-projects/spring-boot on GitHub — https://github.com/spring-projects/spring-boot/blob/main/module/spring-boot-jpa/src/main/java/org/springframework/boot/jpa/autoconfigure/JpaBaseConfiguration.java — retrieved 2026-12-02 — primary (source code)
30. Issue #47547 "Reconsider disabling open-in-view by default" — spring-projects/spring-boot — https://github.com/spring-projects/spring-boot/issues/47547 — retrieved 2026-12-02 — official (issue tracker)
31. Spring Data JPA 4.2 Reference: Transactionality — Spring — https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html — retrieved 2026-12-02 — primary
32. Spring Data JPA Reference: Persisting Entities — Spring — https://docs.spring.io/spring-data/jpa/reference/jpa/entity-persistence.html — retrieved 2026-12-02 — primary
33. Spring Data JPA Reference: Specifications — Spring — https://docs.spring.io/spring-data/jpa/reference/jpa/specifications.html — retrieved 2026-12-02 — primary
34. Spring Data JPA Reference: Projections — Spring — https://docs.spring.io/spring-data/jpa/reference/repositories/projections.html — retrieved 2026-12-02 — primary
35. Spring Data JPA Reference: JPA Query Methods — Spring — https://docs.spring.io/spring-data/jpa/reference/jpa/query-methods.html — retrieved 2026-12-02 — primary
36. Javadoc `JpaRepository` (4.1.0 via "current") — Spring — https://docs.spring.io/spring-data/jpa/docs/current/api/org/springframework/data/jpa/repository/JpaRepository.html — retrieved 2026-12-02 — primary
37. Spring Data 2025.1 Release Notes — spring-projects/spring-data-commons wiki — https://github.com/spring-projects/spring-data-commons/wiki/Spring-Data-2025.1-Release-Notes — retrieved 2026-12-02 — official
38. Spring Data JPA project page — spring.io — https://spring.io/projects/spring-data-jpa — retrieved 2026-12-02 — official
39. Spring Boot end-of-life — endoflife.date — https://endoflife.date/spring-boot — retrieved 2026-12-02 — secondary
40. Maven Central metadata (hibernate-core, hibernate-jcache, hibernate-ehcache, spring-data-jpa, ehcache, cache-api, mysql-connector-j) — Sonatype/Maven Central — https://repo1.maven.org/maven2/org/hibernate/orm/ (and sibling paths) — retrieved 2026-12-02 — official (artifact repository)
41. "N+1 query problem with JPA and Hibernate" — Vlad Mihalcea — https://vladmihalcea.com/n-plus-1-query-problem/ — retrieved 2026-12-02 — secondary (Hibernate committer)
42. "The best way to use the @ManyToMany annotation with JPA and Hibernate" — Vlad Mihalcea — https://vladmihalcea.com/the-best-way-to-use-the-manytomany-annotation-with-jpa-and-hibernate/ — retrieved 2026-12-02 — secondary
43. "How do Identity, Sequence, and Table generators work in JPA and Hibernate" — Vlad Mihalcea — https://vladmihalcea.com/hibernate-identity-sequence-and-table-sequence-generator/ — retrieved 2026-12-02 — secondary (older article)
44. "The best way to use the Spring Transactional annotation" — Vlad Mihalcea — https://vladmihalcea.com/spring-transactional-annotation/ — retrieved 2026-12-02 — secondary
45. "How to implement equals and hashCode using the JPA entity identifier" — Vlad Mihalcea — https://vladmihalcea.com/how-to-implement-equals-and-hashcode-using-the-jpa-entity-identifier/ — retrieved 2026-12-02 — secondary (search snippet only)
46. "How does AUTO flush strategy work in JPA and Hibernate" — Vlad Mihalcea — https://vladmihalcea.com/how-does-the-auto-flush-work-in-jpa-and-hibernate — retrieved 2026-12-02 — secondary (snippet only)
47. "Spring read-only transaction Hibernate optimization" — Vlad Mihalcea — https://vladmihalcea.com/spring-read-only-transaction-hibernate-optimization/ — retrieved 2026-12-02 — secondary (snippet only)
48. "LazyInitializationException – What it is and the best way to fix it" — Thorben Janssen — https://thorben-janssen.com/lazyinitializationexception/ — retrieved 2026-12-02 — secondary (snippet only)
49. "Lombok & Hibernate: How to Avoid Common Pitfalls" — Thorben Janssen — https://thorben-janssen.com/lombok-hibernate-how-to-avoid-common-pitfalls/ — **retrieved 2026-12-03** — secondary
50. "How to detect HHH000104 issues with hibernate.query.fail_on_pagination_over_collection_fetch" / "JOIN FETCH and Pagination" — Vlad Mihalcea — https://vladmihalcea.com/hibernate-query-fail-on-pagination-over-collection-fetch — retrieved 2026-12-02 — secondary (snippet only)
51. "Introducing Jackson 3 support in Spring" — spring.io blog — https://spring.io/blog/2025/10/07/introducing-jackson-3-support-in-spring/ — retrieved 2026-12-02 — official (snippet only)
52. Package `oracle.jdbc` (21c JDBC API reference) — Oracle — https://docs.oracle.com/en/database/oracle/oracle-database/21/jajdb/oracle/jdbc/package-summary.html — retrieved 2026-12-02 — official (snippet only)

---

## G. Fetch failures and limitations (logged, none skipped)

| URL | Error / problem | Action taken |
|---|---|---|
| https://docs.jboss.org/hibernate/orm/6.0/migration-guide/migration-guide.html | 301 redirect to docs.hibernate.org (cross-host, not followed) | Refetched at the redirect target [6] |
| https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2 | WebFetch truncated (645 kB; first window had no chapter 3) | Second WebFetch with offset, then downloaded with curl and grepped locally [14] |
| https://docs.hibernate.org/orm/7.4/userguide/html_single/ | WebFetch truncated at 100k of 402k chars | Downloaded with curl, converted to text, grepped sections [7] |
| https://docs.hibernate.org/orm/7.4/javadocs/org/hibernate/Session.html | WebFetch read only 100k of 205k chars | Downloaded with curl for the `remove`/overview text [8] |
| https://docs.hibernate.org/orm/8.0/migration-guide/ | WebFetch read only 100k of 126k chars (tail unread) | Accepted; 8.0 is pre-GA and only used for D2/D5 |
| https://thorben-janssen.com/lombok-hibernate-how-to-avoid-common-pitfalls/ | 2026-12-02: tool error "You've hit your 5-hour limit" (usage limit, not a site error) | Retried 2026-12-03: success [49] |
| https://raw.githubusercontent.com/spring-projects/spring-framework/main/spring-orm/.../HibernateJpaDialect.java | First attempt returned no output (piping problem with `-o /dev/stdout`) | Re-downloaded to a file; succeeded [26] |
| https://docs.spring.io/spring-data/jpa/docs/current/api/.../JpaRepository.html | Not an error, but "current" serves 4.1.0 Javadoc while 4.2.0 is current | Used it for deprecations only; noted in D7 |
| https://hibernate.org/orm/releases/7.2/ (search result) | Stale: lists 7.2.17 | Used the /orm/releases/ index instead [1] |
| Vlad N+1 article [41] | Fetched, but covers neither entity graphs nor batch fetching | Used the user guide [7] §12 for those |
| Search: MySQL 8.0 EOL date | Not confirmed by any result | Left unverified (E6) |
| Search: hbm.xml status in Hibernate 7 | Only forum/mailing-list results; no official statement | Used the team-member forum reply plus migration guides (D2) |
| Search: hibernate-ehcache removal | No official migration-guide statement found | Used Maven Central metadata as evidence (last version 6.0.0.Alpha7) [40] |
| Search-only sources [15][45]–[48][50]–[52] | Pages not opened (snippet only) | Marked snippet-only; the claims they support are in E7 |
