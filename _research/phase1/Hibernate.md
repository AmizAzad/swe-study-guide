# Inventory: Hibernate_29Dec25.pdf (25 pages)

Sources read in full: `text/Hibernate_29Dec25.txt` (1514 lines, all 25 pages) and all 5 images `img/Hibernate_p*.png`.
Tags: FACT (checked against the source), OBS (observation), HYPO (suspected), REC (recommendation). **[verify P2]** means the claim comes from my own knowledge (cut-off mid-2026) and still needs a Phase 2 source check.

## 1. One-line description

Hands-on Hibernate ORM notes, written for Hibernate 6.4 with `jakarta.persistence` but mostly using the native Session API. Covers setup (pom, hibernate.cfg.xml, client), entity lifecycle states, core interfaces, mapping annotations, get vs load, hbm.xml mapping, openSession vs getCurrentSession, association mappings and cascading, HQL / native SQL / pagination, first- and second-level cache, the JPA Criteria API, and the bidirectional-serialization "cyclic problem". Almost every topic has a full runnable-style Java `main` program.

## 2. Topic index (every page accounted for)

| Pages | Topic | Subtopics |
|---|---|---|
| 1 | Introduction | ORM definition, "implementation of JPA"; core concepts (POJO, configuration, annotations / mapping, SessionFactory, Session, Transaction); 7-step basic workflow; why Hibernate over JDBC; advantages (boilerplate, OO, DB independence, schema generation, caching, lazy loading, HQL) |
| 1 (bottom) – 4 (top) | Saving an entity end-to-end | pom.xml (hibernate-core 6.4.4.Final, mysql-connector-j 8.0.33) p1–2; `Product` entity p2; hibernate.cfg.xml (Oracle) p2–3; `PersistProduct` client with StandardServiceRegistryBuilder, save, commit / rollback p3–4 |
| 4 – 7 (top) | Entity lifecycle | Overview of the 4 states + diagram p4; Transient p4; Persistent p4–5; Detached p5; Removed p5–6; table of transient→persistent methods p6; persistent→detached methods p6; reattach methods p6–7; delete p7 |
| 7 | Core interfaces | SessionFactory, Session, Transaction: definition, purpose, car-factory analogy, usage |
| 7 – 8 | Mapping annotations (reference tables) | Core: @Entity, @Table, @Column, @Id, @GeneratedValue (p7–8); Lifecycle / special: @Transient, @Temporal, @Access (p8); Component / relationship: @Embeddable, @Embedded, @EmbeddedId, @OneToOne, @JoinColumn (p8) |
| 8 (bottom) – 9 | Example POJOs | `User` (owning @OneToOne + @JoinColumn, @Transient, @Column constraints) and `UserProfile` (target) |
| 9 | get() vs load() | Comparison table (DB hit, not-found behaviour, return type, use case) |
| 10 – 11 (top) | XML mapping (.hbm.xml) | Plain POJO; User.hbm.xml with `assigned` generator; `<mapping resource>` in cfg; note on `<mapping class>`; ClientApp |
| 11 | openSession() vs getCurrentSession() | Table: lifecycle, transaction scope, thread safety, usage |
| 11 (bottom) – 13 | @OneToMany / @ManyToOne | Bidirectional Employee (owning, FK `department_id`) / Department (mappedBy, cascade ALL, orphanRemoval, helper `addEmployee`); TestOneToMany client |
| 13 | Cascading | CascadeType PERSIST / MERGE / REMOVE / REFRESH / DETACH / ALL; example |
| 13 (bottom) – 15 (top) | @ManyToMany | Course (owning, @JoinTable `course_student`) / Student (mappedBy); TestManyToMany client |
| 15 | Lifecycle recap ("HB states") | One-line definitions of the 4 states (duplicate of p4–7) |
| 15 – 16 | HQL select | Alias, projection to `Object[]`, AND, named parameters; key-concept bullets |
| 16 – 17 | HQL update / delete / join | `createMutationQuery` + `executeUpdate`; `FROM Employee e JOIN e.department d` |
| 17 – 18 | Pagination | `setFirstResult` / `setMaxResults` with ORDER BY; page 2 of size 5 |
| 18 – 19 | Native SQL | `createNativeQuery(sql, Product.class)` returning entities; scalar `Object[]` with positional parameter |
| 19 – 20 | First-level cache | Characteristics; two `get()` calls produce one SELECT and `==` identity |
| 20 – 22 | Second-level cache | pom (hibernate-jcache, cache-api, ehcache jakarta); cfg properties; `@Cacheable` + `@Cache(READ_ONLY)`; two-session test |
| 22 – 23 | Criteria API | Legacy `org.hibernate.Criteria` "deprecated since 5.2"; JPA CriteriaBuilder example (between, like, and, orderBy); legacy example in comments |
| 23 (bottom) – 25 | Cyclic problem (circular reference) | Causes (Jackson, Lombok toString / equals / hashCode); prevention list; User / Post problem code; @JsonManagedReference / @JsonBackReference; @JsonIgnore; Lombok @ToString.Exclude; summary |

**Not covered (gaps for a 2026 Java backend interview guide)**, OBS: N+1 select problem and fixes (JOIN FETCH, @EntityGraph, @BatchSize, `default_batch_fetch_size`); FetchType defaults (@ManyToOne / @OneToOne EAGER; @OneToMany / @ManyToMany LAZY); LazyInitializationException and open-session-in-view; dirty checking, flush and FlushMode; EntityManager / persistence.xml / JPA bootstrap (mentioned on p1 but never shown); Spring Data JPA (`JpaRepository`, derived queries, `@Query`); `@Transactional` integration; optimistic (`@Version`) and pessimistic (`LockModeType`) locking; ID generation trade-offs (IDENTITY disables JDBC insert batching; SEQUENCE + pooled optimizer); JDBC batching; inheritance mapping (SINGLE_TABLE / JOINED / TABLE_PER_CLASS / @MappedSuperclass); `@ElementCollection`; entity callbacks (@PrePersist etc., despite the "Lifecycle and Special Annotations" heading); query cache; DTO / record projections (`select new`); entity equals / hashCode strategy; StatelessSession; schema migrations (Flyway / Liquibase) instead of `hbm2ddl.auto=update`.

## 3. Artifacts

### 3a. Images (5; all viewed)

All five are GeeksforGeeks-style state-diagram images (green rounded boxes). Third-party origin is likely **[verify P2]**, so redraw rather than embed.

| Image | Page | Shows | Adds info beyond text? | Transcription |
|---|---|---|---|---|
| Hibernate_p4_0.png | 4 | Full lifecycle diagram | Partly; it also **conflicts** with the text (see H-L5) | Start →(New instance of entity)→ Transient; Start →(get(), load())→ Persistent; Transient →(save(), persist(), saveOrUpdate(), update())→ Persistent; Persistent →(detach(), close(), clear(), evict())→ Detached; Detached →(save(), saveOrUpdate(), merge(), lock())→ Persistent; Persistent →(delete())→ Removed; Transient / Removed / Detached →(Garbage)→ End |
| Hibernate_p4_1.png | 4 | Fragment: Start →(New instance of entity)→ Transient | No | — |
| Hibernate_p5_0.png | 5 | Fragment: Transient →(save(), persist(), saveOrUpdate(), update())→ Persistent ←(get(), load())← Database | Slight: shows get / load as entry from DB | — |
| Hibernate_p5_1.png | 5 | Fragment: Persistent →(detach(), close(), clear(), evict())→ Detached; Detached →(save(), saveOrUpdate(), merge(), lock())→ Persistent | Conflicts with text (the text lists update / merge / refresh / load for reattach) | — |
| Hibernate_p6_0.png | 6 | Fragment: Persistent →(delete())→ Removed →(Garbage)→ End | No | — |

### 3b. Tables (6)

| Page | Table | Columns |
|---|---|---|
| 6 | Methods for Transient → Persistent | Method / Description / Key Difference, for save, persist, saveOrUpdate, update, merge, lock |
| 7–8 | Core Mapping Annotations | Annotation / Explanation / Key attributes, for @Entity, @Table, @Column, @Id, @GeneratedValue |
| 8 | Lifecycle and Special Annotations | @Transient, @Temporal, @Access |
| 8 | Component and Relationship Annotations | @Embeddable, @Embedded, @EmbeddedId, @OneToOne, @JoinColumn |
| 9 | get() vs load() | Database hit / Return value (not found) / Return type / Use case |
| 11 | openSession() vs getCurrentSession() | Lifecycle / Transaction scope / Thread safety / Usage |

### 3c. Formulas

- p17–18: `firstResultIndex = (pageNumber - 1) * pageSize` → (2 − 1) × 5 = 5; results 6–10.

### 3d. Code / config blocks (40)

| # | Page | Kind | Demonstrates |
|---|---|---|---|
| 1 | 1–2 | pom.xml | hibernate-core 6.4.4.Final + mysql-connector-j 8.0.33 |
| 2 | 2 | Java | `Product` entity (jakarta.persistence, IDENTITY, @Column) |
| 3 | 2–3 | hibernate.cfg.xml | Oracle connection, OracleDialect, show_sql, format_sql, hbm2ddl.auto=update, pool_size, `<mapping class>` |
| 4 | 3–4 | Java | `PersistProduct`: Configuration → StandardServiceRegistryBuilder → SessionFactory → Session → Transaction → `save` → commit / rollback / close |
| 5 | 4 | Java | Transient Employee via setters |
| 6 | 5 | Java | `session.save(e)` → persistent |
| 7 | 5 | Java | `session.close()` → detached |
| 8 | 6 | Java | `s.save(e); s.delete(e);` → removed |
| 9 | 8–9 | Java | `User` (owning @OneToOne, cascade ALL, @JoinColumn(profile_id_fk → p_id), @Transient, unique / nullable / length) |
| 10 | 9 | Java | `UserProfile` (manually assigned @Id) |
| 11 | 10 | Java | Annotation-free POJO for hbm.xml |
| 12 | 10 | XML | User.hbm.xml (DTD 3.0, `<id>` with `assigned` generator, `<property>`) |
| 13 | 10 | XML | hibernate.cfg.xml with `<mapping resource>` |
| 14 | 11 | XML | `<mapping class="...">` |
| 15 | 11 | Java | ClientApp using `new Configuration().configure().buildSessionFactory()` |
| 16 | 12 | Java | Employee (@ManyToOne, @JoinColumn nullable = false) |
| 17 | 12 | Java | Department (@OneToMany mappedBy, cascade ALL, orphanRemoval, `addEmployee` helper) |
| 18 | 12–13 | Java | TestOneToMany (cascade save from Department) |
| 19 | 13 | Java | Cascade snippet |
| 20 | 13–14 | Java | Course (@ManyToMany, cascade PERSIST + MERGE, @JoinTable joinColumns / inverseJoinColumns, helper) |
| 21 | 14 | Java | Student (mappedBy = "students") |
| 22 | 14–15 | Java | TestManyToMany (`session.save(c1/c2)`) |
| 23 | 15–16 | Java | HQL projection `SELECT p.name, p.price ... :minPrice ... :namePattern` → `List<Object[]>` |
| 24 | 16 | Java | HQL bulk UPDATE via `createMutationQuery` / `executeUpdate` |
| 25 | 16–17 | Java | HQL bulk DELETE |
| 26 | 17 | Java | HQL JOIN `FROM Employee e JOIN e.department d WHERE d.name = :deptName` |
| 27 | 17–18 | Java | Pagination (`setFirstResult(5)`, `setMaxResults(5)`, ORDER BY price) |
| 28 | 18–19 | Java | Native SQL → entity (`createNativeQuery(sql, Product.class)`, named param) |
| 29 | 19 | Java | Native SQL scalar (`?` positional, `uniqueResult`, `Object[]` cast) |
| 30 | 19–20 | Java | First-level cache: two `get()` calls → one SELECT, `product1 == product2` |
| 31 | 20–21 | pom.xml | hibernate-jcache **6.0.0.Alpha7**, cache-api 1.1.1, ehcache 3.10.0 (jakarta classifier), mysql connector |
| 32 | 21 | hibernate.cfg.xml | MySQL + `use_second_level_cache`, `region.factory_class` JCacheRegionFactory, `hibernate.javax.cache.provider` |
| 33 | 21 | Java | `@Cacheable` + `@Cache(usage = READ_ONLY)` Product |
| 34 | 22 | Java | Two-session L2 cache test |
| 35 | 22–23 | Java | JPA Criteria: CriteriaBuilder, Root, between, like, and, orderBy, `session.createQuery(cq).getResultList()` |
| 36 | 23 | Java (commented) | Legacy `session.createCriteria` + `Restrictions` |
| 37 | 24 | Java | User / Post bidirectional (infinite recursion on serialization) |
| 38 | 24–25 | Java | @JsonManagedReference / @JsonBackReference fix |
| 39 | 25 | Java | @JsonIgnore fix |
| 40 | 25 | Java | Lombok `@Data` + `@ToString.Exclude` fix |

OBS: the SessionFactory bootstrap boilerplate (`new Configuration().configure().buildSessionFactory()` … `factory.close()`) is repeated in about 12 programs. The web page should factor it into a single "setup" snippet.

## 4. Quality issues

Confidence: H / M / L. **[verify P2]** = from my own knowledge, still needs a source check.

### 4a. Text-extraction glitches

| ID | Page | Quote | Problem | Conf |
|---|---|---|---|---|
| H-X1 | 7–8, 9, 11 | Table cells split across lines ("Marks a class as a / persistent entity / managed by / JPA/Hibernate.") | The 3-column tables extract as interleaved fragments and must be rebuilt by hand (done in 3b). | H |
| H-X2 | 17 | `factory.close();}}` | Closing braces were squashed onto one line. Reformat. | H |
| H-X3 | 17–18 | `"(Results " + (firstResultIndex + 1) + " to " + (firstResultIndex \n+ products.size())` | Statement wrapped mid-expression. Rejoin. | H |
| H-X4 | 2 | `<!-- MySQL Connector/J --> Can use other DBs as well` | Free text after the XML comment makes the pom invalid if copied. Either the source has it or the extraction merged it; either way it is invalid as written. | M |
| H-X5 | 10, 21 | `<?xml version=”1.0” encoding=”utf-8”?>` and `<generator class=”assigned”>` | Curly quotes (U+201D) in XML, probably Word autocorrect in the source. Invalid XML when copied. p21 is also missing the closing `?` (`encoding=”utf-8”>`). | H |
| H-X6 | 2, 21 | DOCTYPE system id `"www.hibernate.org"` | Should be `"http://www.hibernate.org/dtd/hibernate-configuration-3.0.dtd"`. The p10 hbm DTD is correct, so this is probably a hyperlink-text truncation. | M |
| H-X7 | 4–6 | Diagram fragments p4_1, p5_0, p5_1, p6_0 appear beside the text | They duplicate the full diagram (p4_0). Use one interactive diagram instead. | H |

### 4b. Typos and wording

| ID | Page | Quote | Problem | Conf |
|---|---|---|---|---|
| H-T1 | 11 | "Difference between openSeesion() and getCurrentSession()" | Typo: openSession() | H |
| H-T2 | 15 | "any chnage or update to the object" | Typo: change | H |
| H-T3 | 2 | `<!-- Oracle Database Connection Properties [datasourse] -->` | Typo: datasource | H |
| H-T4 | 3 | `// Use ServiceRegistryBuilder for Hibernate 5+` | The code uses `StandardServiceRegistryBuilder`. `ServiceRegistryBuilder` was the Hibernate 4.0–4.2 class. | M |
| H-T5 | 24 | "In 2025, this most commonly happens during JSON serialization" | Date-stamped wording; drop the year. | L |
| H-T6 | 1 | "HB" abbreviation used throughout | Expand to "Hibernate" on a public page. | L |

### 4c. Factual / technical errors

| ID | Page | Quote | Problem | Conf |
|---|---|---|---|---|
| H-L1 | 4–5 | "Transition from Transient → Persistent: ... session.saveOrUpdate(e) • session.update(e) • session.merge(e) • session.lock(e)" | `update()` and `lock()` operate on **detached** instances; on a transient instance they throw (the p6 table itself says update "Throws an exception if the entity is transient"). `merge(e)` does not make `e` persistent; it returns a managed copy (p6 says this correctly). The text contradicts itself. | H |
| H-L2 | 5 | "When a persistent object is deleted using session.delete(), it is removed from both the session and the database." | The DELETE executes at flush / commit (p7 says so correctly), and the instance is in the *removed* state until then. | H |
| H-L3 | 5 vs 7 vs 15 | p5 "removed from both the session and the database"; p7 "After calling delete(), the object instance moves into the transient state"; p15 "Removed: Object deleted from DB but stays in the session" | Three mutually inconsistent descriptions of the removed state. Correct JPA semantics: after `remove()` the entity is *removed* (still in the persistence context, scheduled for DELETE); after flush / commit the row is gone and the object is effectively new / transient (re-`persist` is allowed). **[verify P2]** for exact Hibernate 6/7 wording. | H |
| H-L4 | 15 vs 7 | "An object can transition to Detached or Removed state from Persistent state (i.e. Only when object belongs to any Session)" vs "session.delete(e): Marks a persistent **or detached** instance for removal" | Contradiction. Native `delete()` accepts detached instances (it reattaches them), but JPA `remove()` throws IllegalArgumentException for detached ones. | H |
| H-L5 | 4–5 (image p4_0, p5_1) | Diagram arrow Detached →(save(), saveOrUpdate(), merge(), lock())→ Persistent; Transient →(update())→ Persistent | `save()` on a detached entity with a generated id INSERTs a new row (duplicate) rather than reattaching. `update()` from transient is wrong (see H-L1). The diagram's reattach list also differs from the text's (update / merge / refresh / load). Missing arrows: Removed → Persistent (persist again), Detached → Removed (native delete), Persistent → Transient after flush. **[verify P2]** for the duplicate-insert behaviour. | M |
| H-L6 | 5, 7 | "To reattach a detached object: ... session.refresh(e) • session.load(e)" | `load` takes `(Class, id)` (or `(Object, id)` to load into an instance) and returns a proxy; it does not reattach `e`. p7 half-admits this. JPA `refresh()` requires a managed instance and throws for detached ones; Hibernate's native leniency here was deprecated in 6.x **[verify P2]**. | M |
| H-L7 | 6 | "session.save(e) Persists the transient entity to the database and assigns an ID immediately." | It assigns or returns the id immediately. The INSERT runs at flush, except with IDENTITY, which forces an immediate INSERT. | M |
| H-L8 | 6 | "session.persist(e) ... Ensures the entity is saved in a transaction boundary." | Vague and partly wrong. The real differences: `persist` returns void, does not guarantee immediate id assignment, throws `PersistentObjectException: detached entity passed to persist` for detached entities, and is the JPA-standard method. | M |
| H-L9 | 6 | "session.lock(e) Reattaches a detached object ... and applies a pessimistic lock mode." | It depends on the LockMode argument; `LockMode.NONE` reattaches without locking. Reattachment via lock is Hibernate-specific (JPA `lock` requires a managed entity). | M |
| H-I1 | 7 | "Session: A light-weight, single-threaded object representing a physical connection to the database" | A Session wraps a JDBC connection that it acquires lazily and can release per its handling mode. It is a persistence context plus unit of work, not a physical connection. | M |
| H-I2 | 7 | "Transaction: An optional (but recommended) interface" | Writes need a transaction: flush outside one fails (JPA `TransactionRequiredException`). Reads work without one but are not recommended. "Optional" misleads. **[verify P2]** | M |
| H-I3 | 1 | "Database Independence: By changing a single configuration property, Hibernate can switch between different SQL dialects ... without needing to rewrite application SQL code" | Overstated: native queries, ID generation (IDENTITY vs SEQUENCE), and vendor functions still differ. Also, since Hibernate 6 the dialect is auto-detected from JDBC metadata. **[verify P2]** | M |
| H-A1 | 8 | "@Embedded ... attributeOverride: Used to change column mappings" | `@Embedded` has no such attribute. Use the separate `@AttributeOverride` / `@AttributeOverrides` annotations on the embedded field. | H |
| H-A2 | 7 | "@Entity ... None. The entity name defaults to the class name." | `@Entity` has a `name` attribute (that is how the default is overridden; it affects HQL). "None" is wrong. | M |
| H-A3 | 7 | "insertable, updatable: boolean (if false, the column is read-only in the DB)" | They exclude the column from Hibernate's generated INSERT / UPDATE SQL. The DB column is not read-only. | M |
| H-A4 | 7 | `nullable`, `unique`, `length` described as "enforces NOT NULL constraint" / "creates a unique constraint" | These affect schema generation (DDL) only. They do not validate at runtime (use Bean Validation). Should be stated. | M |
| H-A5 | 8 | @OneToOne row | Omits that @OneToOne and @ManyToOne default to `FetchType.EAGER`, which is a key N+1 source. Also omits `optional` and `orphanRemoval`. | M |
| H-A6 | 9 | `UserProfile` has `@Id` with no `@GeneratedValue`, and `User` cascades ALL to it | Persisting a User then requires manually assigning `profileId`; this is not mentioned. `referencedColumnName = "p_id"` is redundant (it is the PK). | L |
| H-G1 | 9 | "load() ... Throws an ObjectNotFoundException if the object does not exist." | The exception is thrown lazily when the proxy is first initialized, not at the `load()` call. Also, `get()` can return an existing proxy if one is already in the persistence context. | M |
| H-S1 | 11 | getCurrentSession "Automatically Managed. Hibernate manages its lifecycle, binding it to the current ongoing transaction scope." | Omits the required configuration `hibernate.current_session_context_class` (`thread` / `jta`, or Spring's `SpringSessionContext`). Without it, `getCurrentSession()` throws. | M |
| H-S2 | 11 | openSession "providing a dedicated connection" | The connection is acquired lazily. Wording only. | L |
| H-R1 | 13 | "// Save only the *owning* side of the relationship (Department in this case, due to CascadeType.ALL)" | **Contradiction**: p12 states Employee is the owning side (it holds the FK) and Department is the inverse (`mappedBy`). Department is the cascade *parent*, not the owning side. This confuses the core owning / inverse concept. | H |
| H-R2 | 13 | "CascadeType.REMOVE (or DELETE in older Hibernate): ... This ensures data integrity by removing orphaned records." | Conflates REMOVE (cascade on parent delete) with `orphanRemoval` (deleting a child removed from the collection). `DELETE` is a Hibernate-native `org.hibernate.annotations.CascadeType`, not part of the `jakarta.persistence.CascadeType` enum the sentence introduces. | M |
| H-R3 | 13 | Cascade list | Missing the standard warning: never cascade REMOVE / ALL on @ManyToOne or @ManyToMany (it deletes shared parents / peers). The @ManyToMany example correctly uses PERSIST + MERGE but does not say why. | M |
| H-R4 | 14–15 | `@ManyToMany(cascade = { CascadeType.PERSIST, CascadeType.MERGE })` + `session.save(c1)` with "CascadeType.PERSIST ensures students are saved too" | HYPO: native `save()` cascades Hibernate's SAVE_UPDATE action, not JPA PERSIST. In Hibernate 5 this combination was a known pitfall (TransientObjectException); in 6.x it may also not cascade. Using `persist()` is unambiguous. **[verify P2]** | M |
| H-R5 | 12 | `Set<Employee> employees = new HashSet<>()` with no equals / hashCode discussion | Entity identity in hash-based collections is a classic pitfall (generated id changes after persist). Cross-link Code p33 (mutating a HashSet element breaks it). | M (thin) |
| H-Q1 | 16–17 | `Query query = session.createMutationQuery(hql);` | `createMutationQuery` returns `org.hibernate.query.MutationQuery`. `Query` extends `MutationQuery`, not the other way round, so this assignment should not compile. Use `MutationQuery q = ...`. **[verify P2]** | M–H |
| H-Q2 | 16 | "HQL bulk updates ... returns the number of entities modified" | It returns the affected row count. Also missing: bulk HQL bypasses the persistence context (stale managed entities), skips `@Version` increment unless `UPDATE VERSIONED`, and does not fire lifecycle callbacks. | M |
| H-Q3 | 18 | Native query with named parameter `:minPrice` | Named parameters in native queries are a Hibernate extension (JPA only guarantees positional). Portability note. **[verify P2]** | L |
| H-Q4 | 19 | `Double price = (Double) result[1];` | The scalar's Java type depends on the column type (DECIMAL → BigDecimal → ClassCastException). Fine for the `double` mapping shown, but fragile. | L |
| H-C1 | 19 | "Automatic Management: When you perform an operation using session.save(), session.get(), or a query, Hibernate first checks this cache before hitting the database." | **Wrong for queries**: HQL / Criteria / native queries always execute SQL. Only the returned rows are then resolved against the persistence context (that is what gives identity). Only `get` / `find` / `load` by id check L1 first. | H |
| H-C2 | 19 | "It is enabled by default and cannot be disabled." | True for Session. Worth noting `StatelessSession`, which has no persistence context. | L |
| H-C3 | 20–21 | `hibernate-jcache` **6.0.0.Alpha7** next to hibernate-core 6.4.4.Final, "Use appropriate version compatible with your core version" | Mismatched pre-release version. The module must have the same version as core (6.4.4.Final). | H |
| H-C4 | 20 | `<!-- Hibernate EHCache Integration Dependency -->` | It is the JCache integration; the old `hibernate-ehcache` module was removed in 6.0. **[verify P2]** | L |
| H-C5 | 21 | `@Cache(usage = CacheConcurrencyStrategy.READ_ONLY)` on Product, while p16 bulk-updates Product prices | READ_ONLY entities must not be modified (Hibernate throws on update of a cached read-only entity). The two examples conflict. Concurrency strategies (READ_ONLY / NONSTRICT_READ_WRITE / READ_WRITE / TRANSACTIONAL), query cache, collection cache, and eviction are not explained. | M |
| H-C6 | 20 | "reduce database hits for frequently accessed, unchanging data" | Also: L2 serves only by-id lookups and association loads; queries need the query cache. Thin. | L |
| H-Q5 | 22 | "Hibernate's original Criteria API using the Restrictions class is now deprecated since Hibernate 5.2" | Outdated: the legacy `org.hibernate.Criteria` API was **removed** in Hibernate 6.0, so the commented example will not compile on 6.4. | H |
| H-Q6 | 22–23 | "the standardized, type-safe JPA Criteria API" with `root.get("price")` | String-based paths are not type-safe; type safety needs the JPA static metamodel (`Product_.price`). | M |
| H-Y1 | 24 | "Memory Exhaustion: The infinite loop quickly consumes all available stack memory" | Phrased as memory exhaustion, but the failure is StackOverflowError (thread stack), not heap. Minor. | L |
| H-Y2 | 25 | `@Data @Entity class User { @ToString.Exclude @OneToMany ... posts }` | `@Data` still generates equals / hashCode over `posts`, so recursion persists if Post is also `@Data`. Lombok `@Data` on entities is a known anti-pattern (lazy-loading triggers, mutable hashCode). The text mentions `@EqualsAndHashCode.Exclude` but the example omits it. | M |
| H-Y3 | 24 | Cyclic problem causes | Omits the other common Jackson-on-entity failures: LazyInitializationException, and the "No serializer found for class ...ByteBuddyInterceptor" error on proxies (needs the jackson-datatype-hibernate module or DTOs). | M (thin) |
| H-Y4 | 24 | "Managed Utility Methods: ... without causing recursion in logic" | Helper methods keep both sides in sync. They are unrelated to serialization recursion. | L |
| H-O1 | 3 | `<property name="hibernate.connection.pool_size">10</property>` | Hibernate's built-in pool is documented as not for production; use HikariCP / Agroal via `hibernate-hikaricp` / `hibernate-agroal`. **[verify P2]** | M |
| H-O2 | 3, 21 | `hibernate.hbm2ddl.auto = update` | Fine for demos only. Production uses `validate` / `none` plus Flyway / Liquibase. Not stated. | M |
| H-O3 | 2 vs 1–2 | pom adds the **MySQL** driver but hibernate.cfg.xml configures **Oracle** (`oracle.jdbc.driver.OracleDriver`, `jdbc:oracle:thin`) | The end-to-end example will not run (no ojdbc dependency). | H |
| H-O4 | 2 | `oracle.jdbc.driver.OracleDriver` | Deprecated class name; use `oracle.jdbc.OracleDriver`. With JDBC 4 auto-loading, the property is optional. **[verify P2]** | M |
| H-O5 | 2 | `private double price;` | Money as `double`; use `BigDecimal`. | L |
| H-O6 | 3–4 | Manual try / finally with `if (session != null)` | Session and SessionFactory are AutoCloseable; prefer try-with-resources or `sessionFactory.inTransaction(session -> ...)` (Hibernate 6). **[verify P2]** | L |
| H-O7 | 12–15, 17 | Clients without try / catch / rollback (TestOneToMany, TestManyToMany, HQLUpdate / Delete / Join) | Inconsistent with the earlier pattern; a failure leaks the transaction. | L |

### 4d. Outdated statements (as of Dec 2026)

Positive, FACT: the PDF already uses `jakarta.persistence.*` (p2, p8, p13) and Hibernate 6-era APIs (`createMutationQuery`, typed `createQuery(hql, X.class)`, `org.hibernate.orm` group id). No `javax.persistence` imports were found. Note for learners: `javax.cache` (JCache, p20) and the `hibernate.javax.cache.provider` property legitimately keep the `javax` name, so do not "fix" them.

| ID | Page(s) | Statement / API | Status in Dec 2026 | Conf |
|---|---|---|---|---|
| H-U1 | 1, 3, 5, 6, 7, 11, 13, 15, diagram p4 | `session.save()`, `update()`, `saveOrUpdate()`, `delete()` used as the primary API | Deprecated in Hibernate 6.0 and **removed in Hibernate 7.0** (May 2025). Replacements: `persist()`, `merge()`, `remove()`. Every client program and the whole lifecycle section need rewriting around persist / merge / remove / detach / refresh. **[verify P2]** | H |
| H-U2 | 5, 7, 9 | `session.load()` | Deprecated in 6.0 in favour of `getReference()` (JPA `EntityManager.getReference`). Believed removed in 7.0. Reframe the get vs load table as find / get vs getReference. **[verify P2]** | M |
| H-U3 | 22–23 | Legacy Criteria "deprecated since 5.2" | Removed in 6.0 (H-Q5) | H |
| H-U4 | 10–11 | `.hbm.xml` mapping (DTD 3.0) presented as a current alternative | Deprecated since 6.0 (with transformation to `orm.xml`), and support is believed removed in 7.0. Present `orm.xml` (JPA XML) as the XML alternative, or mark hbm as legacy. **[verify P2]** | M |
| H-U5 | 8 | `@Temporal` "Less used with Java 8+" | Deprecated in Jakarta Persistence 3.2 (used by Hibernate 7); `java.time` types map natively. **[verify P2]** | M |
| H-U6 | 1–2, 20 | `hibernate-core 6.4.4.Final` "(use a stable version, e.g., 6.4.4.Final)" | 6.4 is long out of community support. Current is the 7.x line (Spring Boot 4.0, Nov 2025, ships Hibernate 7.1); 7.x requires Java 17+ and Jakarta Persistence 3.2. Pick the exact latest in Phase 2. **[verify P2]** | M |
| H-U7 | 2, 21 | `mysql-connector-j 8.0.33` | 2023 release; MySQL 8.0 reached EOL in April 2026. Use the 8.4 LTS or 9.x connector. **[verify P2]** | M |
| H-U8 | 20–21 | `hibernate-jcache 6.0.0.Alpha7`, `ehcache 3.10.0` | Alpha (see H-C3). Ehcache 3.10.x / 3.11 have later patch releases. **[verify P2]** | H / L |
| H-U9 | 2, 21 | Explicit `hibernate.dialect` | Optional since 6.0 (auto-detected); version-specific dialect classes are deprecated. The ones used (OracleDialect, MySQLDialect) are the right non-versioned names. | L |
| H-U10 | 16–17, 19 | Raw `Query` types; untyped `createQuery(String)` style | Untyped `createQuery(String)` is deprecated in 6. Prefer `createSelectionQuery` / `createQuery(String, Class)` / `createMutationQuery`. `Query.list()` still exists (SelectionQuery#list); `getResultList()` is the JPA-standard name. **[verify P2]** | L |
| H-U11 | 24–25 | Jackson annotations | Spring Boot 4 defaults to Jackson 3 (`tools.jackson.*` packages). The annotations (`com.fasterxml.jackson.annotation.*`) are unchanged, so the code still works; mention this to avoid import confusion. **[verify P2]** | L |
| H-U12 | 7, 11 | Native Session-centric setup (`Configuration`, `hibernate.cfg.xml`, `getCurrentSession`) | Still valid, but most 2026 Java backends use JPA `EntityManager` through Spring Boot / Spring Data JPA. The page should show the EntityManager equivalents side by side (persist / merge / remove / find / getReference / detach / refresh). | M |

### 4e. Thin explanations and missing worked examples

- Lifecycle (p4–7): no dirty-checking / flush demonstration ("changes synchronized" is asserted, never shown with SQL log output). No JPA EntityManager column.
- Owning vs inverse side (p8–14): defined in comments only. There is no example of the classic bug (setting only the inverse side leaves the FK NULL).
- Fetching: lazy loading is listed as an advantage (p1), but FetchType defaults, LazyInitializationException, N+1, and JOIN FETCH are absent. JOIN vs JOIN FETCH is not distinguished on p17, and the p17 join example then calls `emp.getDepartment().getName()`, which is exactly where EAGER / N+1 behaviour matters.
- @GeneratedValue (p8): strategies are listed with no trade-offs (IDENTITY blocks batch inserts; SEQUENCE with allocationSize / pooled; AUTO behaviour in 6.x).
- Pagination (p17–18): no warning about deep OFFSET cost or keyset pagination, and no "HHH90003004 firstResult/maxResults specified with collection fetch; applying in memory" pitfall **[verify P2]**.
- L2 cache (p20–22): no explanation of concurrency strategies, regions, query cache, invalidation on bulk HQL, or the distributed-cache caveat.
- No locking (`@Version`, `LockModeType.PESSIMISTIC_WRITE`) even though the Java PDF p52 covers optimistic locking generically.
- No testing guidance (`@DataJpaTest`, Testcontainers); JUnit_Mockito only mocks repositories.

### 4f. Internal duplicates

| Where | Duplicate of |
|---|---|
| p15 "HB states" (4 one-liners) | p4–7 lifecycle section, and contradicts it (H-L3) |
| p7 "three core interfaces" | p1 core concepts (SessionFactory / Session / Transaction defined twice) |
| p21 `Product` with @Cacheable | p2 `Product` entity |
| p20–21 pom | p1–2 pom (same core and driver versions) |
| p6 methods table + p6–7 bullet lists | p4–5 transition lists (three lists with three different method sets) |
| p23–25 cyclic problem | Prevention advice stated 3 times (bullet list p24, three numbered solutions p24–25, "Summary of Changes" p25) |
| About 12 programs | Identical SessionFactory bootstrap / close boilerplate |

## 5. Overlaps with other PDFs in the set

| Topic here (page) | Other PDF (page) | Nature of overlap |
|---|---|---|
| Hibernate as ORM / JPA implementation (p1); Spring integration of getCurrentSession (p11) | Spring p8 (ORM module: Hibernate, JPA, iBatis, JDO), p9 (Transactions module: declarative tx), p19 (`@Repository`, `UserRepository extends JpaRepository<User, Long>`), p21 (AOP use case: transaction management) | Spring Data JPA / `@Transactional` sit on top of this. OBS: neither PDF covers `@Transactional` propagation / isolation, so this is a shared gap. |
| Transaction interface "manages the ACID properties" (p7) | Database p7–9 (ACID, transaction states) | Same concept, DB vs ORM layer |
| Employee / Department @ManyToOne with `department_id` FK (p12–13) | Database p2 (Employee.Dep_Id FK → Department.Id) | Same model. Show SQL DDL ↔ JPA mapping side by side. |
| @ManyToMany join table (p13–14), @EmbeddedId composite key (p8) | Database p19–20 (2NF Order_Product junction with composite PK), p2 composite key | Junction tables / composite keys |
| @GeneratedValue IDENTITY (p2, p8) | Database p3 (surrogate keys, IDENTITY, GUID) | Key generation |
| HQL JOIN (p17) | Database p4–5 (SQL joins) | SQL vs HQL joins |
| Native SQL / JDBC replacement (p1, p18) | Database p10–12 (JDBC PreparedStatement snippets); Spring p8 (JDBC abstraction) | JDBC baseline |
| Entities in `Set<>` (p12, p14), Lombok equals / hashCode (p24–25) | Code p29–35 (equals / hashCode contract, mutating HashSet keys, custom HashMap key); Java p60 (equals / hashCode contract) | Entity identity pitfalls |
| load() proxies / lazy loading (p1, p9) | Design_Patterns p21–22 (Proxy pattern); Spring p23–25 (AOP proxies); JUnit_Mockito p5 (Mockito dynamic proxies) | Proxy concept |
| SessionFactory, heavyweight, one per app (p1, p7) | Design_Patterns p1–6 (Singleton, incl. "database connections"), Factory patterns (p6–9) | Singleton / Factory in practice |
| getCurrentSession thread binding (p11) | Java p25–26 (ThreadLocal; Spring context holders use ThreadLocal) | ThreadLocal-bound session / transaction |
| Cyclic JSON serialization (p23–25) | Spring p20–21 (`@RestController` / `@ResponseBody` auto-serializes with Jackson); Java p20–22 (Java serialization) | Serialization |
| DTOs (p24–25) | Java p70 (records) | Records as DTO / projection types |
| Optimistic locking (absent here) | Java p52 (optimistic locking: version / timestamp check) | Should map to `@Version` here |
| Repository layer testing (absent) | JUnit_Mockito p6, p8 (mocking `UserRepository`) | Unit vs JPA slice tests |
| Distributed data (absent) | Design_Patterns p48–50 (DB-per-service, Saga, CQRS); Apache_Kafka p2 (idempotent DB writes, "database update not duplicate insert") | Beyond single-DB transactions |

## 6. Prerequisites per major topic

| Topic | Prerequisites |
|---|---|
| ORM intro / setup | Java classes, JavaBeans, annotations; Maven; JDBC basics (Connection / PreparedStatement / ResultSet); SQL DDL / DML; XML basics |
| Entity lifecycle | Setup; the identity concept (PK); transactions / commit (Database p7–9); object references vs copies (to understand merge) |
| Core interfaces | Thread safety (Java multithreading); Singleton / Factory patterns; transactions |
| Mapping annotations | Keys, FKs, constraints, data types (Database p1–3); Java annotations |
| get vs load / getReference | Lifecycle; Proxy pattern; lazy loading; exceptions |
| XML mapping | Mapping annotations; XML / DTD |
| openSession vs getCurrentSession | Core interfaces; ThreadLocal (Java p25–26); transaction demarcation; Spring tx (Spring p9) |
| Associations (1:1, 1:N, N:M) | FKs and junction tables (Database p2, p19–20); Java collections, equals / hashCode (Code p29–35); owning vs inverse side |
| Cascading / orphanRemoval | Associations; lifecycle operations |
| HQL / native SQL / pagination | SQL SELECT / JOIN / ORDER BY / LIMIT-OFFSET; entity mappings; SQL injection and parameter binding |
| First-level cache | Lifecycle; persistence-context identity; `==` vs equals |
| Second-level cache | L1 cache; caching concepts (eviction, staleness, concurrency); JCache / Ehcache; Maven dependency alignment |
| Criteria API | HQL; Java generics; builder pattern; (optional) static metamodel / annotation processing |
| Cyclic serialization problem | Bidirectional associations; Jackson basics (Spring p20–21); Lombok; recursion / StackOverflowError (Java p2); DTOs / records |

## 7. Candidate interactive visuals / simulators

1. **Entity lifecycle state machine** (p4–7, 15): interactive states Transient / Managed (Persistent) / Detached / Removed (+ "deleted after flush"). Clickable operations are shown only where legal: persist, merge (spawns a managed *copy*, leaving the original detached), remove, detach / evict, clear, close, refresh, find / get, getReference, flush / commit. Invalid calls show the actual exception (e.g. "detached entity passed to persist", IllegalArgumentException for remove on a detached entity). An **API-version toggle** (Hibernate 5 native: save / update / saveOrUpdate / delete / load; Hibernate 7 / JPA: persist / merge / remove / getReference) fixes H-L1–H-L6 and H-U1 visually.
2. **Persistence context / L1 cache inspector** (p19–20): a panel with the identity map (entity key → instance) and an SQL log. `find(1)` twice gives one SELECT. Running a JPQL query shows SQL still executing but returning the same instance (fixes H-C1). Modify a field then flush shows the dirty-checking UPDATE.
3. **L1 vs L2 cache flow** (p20–22): Session A, Session B, an L2 region, and the DB, with animated request paths (L1 hit / L2 hit / DB). Toggles: concurrency strategy (READ_ONLY rejects an update), bulk HQL update invalidates the region, query cache on / off.
4. **get / find vs load / getReference proxy demo** (p9): shows a proxy object with only the id filled. Accessing a field triggers the SELECT or an ObjectNotFoundException *at that moment* (H-G1). After the session closes, accessing it gives LazyInitializationException.
5. **N+1 query demo** (gap; ties to p1 lazy loading and p12, p17 Employee / Department): a list of N departments with an SQL counter. Modes: naive lazy (1 + N), EAGER default @ManyToOne, JOIN FETCH (1), @EntityGraph, @BatchSize (1 + N / batch). A slider for N.
6. **Owning vs inverse side sandbox** (p12–14): set `employee.department` and/or `department.employees.add(...)`, then flush and see the generated SQL and resulting FK value. Setting only the inverse side leaves the FK NULL. Explains H-R1.
7. **Cascade propagator** (p13): a parent / child object graph. Choose cascade types and orphanRemoval, apply persist / merge / remove / detach to the parent, and highlight which nodes are affected and the SQL. Warns on REMOVE over @ManyToMany.
8. **Annotation → DDL generator** (p7–9): toggle @Column attributes (nullable, unique, length, insertable / updatable) and @GeneratedValue strategy, and see the CREATE TABLE plus INSERT SQL. Shows that insertable = false only removes the column from the INSERT (H-A3), and that IDENTITY forces an immediate insert / no batching.
9. **HQL → SQL translator view** (p15–18): canned HQL queries (projection, join, bulk update, pagination) with the SQL Hibernate would emit per dialect (MySQL LIMIT / OFFSET vs Oracle FETCH FIRST) and the parameter bindings.
10. **Pagination calculator** (p17–18): page number / size sliders give the firstResult / maxResults, the SQL, and the highlighted rows; a toggle compares OFFSET vs keyset cost as page depth grows.
11. **openSession vs getCurrentSession** (p11): two threads / requests over a timeline show session objects created and bound to a thread / transaction and closed automatically vs manually.
12. **Cyclic serialization demo** (p23–25): a User ↔ Post graph with "serialize" producing a growing JSON until StackOverflow. Fix toggles (@JsonManagedReference / @JsonBackReference, @JsonIgnore, @JsonIdentityInfo, DTO projection) show the resulting JSON.
