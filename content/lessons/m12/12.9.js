/* Lesson 12.9 — Spring Data JPA.
   Facts: Spring Data JPA 4.2 reference (persisting entities, query methods, projections, specifications,
   transactionality, auditing), JpaRepository javadoc, Spring Data 2025.1 release notes.
   Every SQL statement, count, exception and transaction log line below comes from real runs of Spring Boot 4.2.0 /
   Spring Data JPA 4.2.0 / Hibernate 7.4.15.Final / PostgreSQL 17.11 on Temurin 25.0.5.1 (2026-12-10). */
LP.registerLesson({
  id: '12.9',
  title: 'Spring Data JPA',
  objectives: [
    'Predict the SQL behind <code>save</code>, derived deletes, <code>@Modifying</code> queries and paged queries.',
    'Choose between derived queries, <code>@Query</code>, native queries, projections and specifications.',
    'Use <code>@Modifying</code> safely, including its effect on the persistence context.',
    'Know which repository methods run in a transaction and which need one from you.',
    'Set up auditing with <code>@CreatedDate</code> and <code>@LastModifiedDate</code>.'
  ],
  sections: [
    {
      id: 'repositories',
      title: 'A repository is an interface; Spring Data writes the class',
      html: `
<p>With Spring Data JPA you declare an interface and Spring Data generates the implementation at startup. That interface is a <dfn data-g="spring-data-repository">Spring Data repository</dfn>:</p>
<pre><code class="language-java">public interface CustomerRepository extends JpaRepository&lt;Customer, Long&gt;,
                                            JpaSpecificationExecutor&lt;Customer&gt; {
    List&lt;Customer&gt; findByLastname(String lastname);
}</code></pre>
<p><code>JpaRepository</code> extends <code>ListCrudRepository</code> (save, find, delete), <code>ListPagingAndSortingRepository</code> and <code>QueryByExampleExecutor</code>.
The generated object delegates the CRUD methods to <code>SimpleJpaRepository</code>, which calls the <code>EntityManager</code> you met in lesson 12.3.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (from the notes, Spring p19): <code>@Repository</code> on the interface</span>
<p>The notes put <code>@Repository</code> on <code>UserRepository extends JpaRepository&lt;User, Long&gt;</code>. Spring Boot finds repository interfaces by scanning the auto-configuration packages (or <code>@EnableJpaRepositories</code>), so the annotation is redundant there. It is harmless, and it is still the right annotation on a hand-written DAO class.</p></aside>
<p>The entity used for every example in this lesson:</p>
<pre><code class="language-java">@Entity
@EntityListeners(AuditingEntityListener.class)
public class Customer {
    public enum Status { ACTIVE, DORMANT }
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "customer_seq")
    @SequenceGenerator(name = "customer_seq", sequenceName = "customer_seq", allocationSize = 50)
    Long id;
    String firstname;
    String lastname;
    @Enumerated(EnumType.STRING) Status status;
    @CreatedDate Instant createdAt;
    @LastModifiedDate Instant lastModifiedAt;
}</code></pre>`
    },
    {
      id: 'save',
      title: 'What save() really does',
      html: `
<p><code>save()</code> is not "INSERT or UPDATE". It asks whether the entity is new, then calls <code>persist</code> (new) or <code>merge</code> (not new). The Spring Data reference gives the rule:</p>
<ol><li>If the entity has a <code>@Version</code> of a wrapper type, it is new when the version is <code>null</code>.</li>
<li>Otherwise it is new when the id is <code>null</code> (or 0 for a primitive id).</li>
<li>If the entity implements <code>Persistable</code>, its own <code>isNew()</code> decides.</li></ol>
<p><code>merge</code> returns a <em>different</em> managed instance and leaves your object unmanaged (lesson 12.3). So always use the value <code>save</code> returns. In our runs, <code>save</code> on a detached customer and on an assigned-id entity both returned a different object (<code>back == original</code> was <code>false</code>).</p>
<div class="callout"><span class="callout-title">Worked example: four calls to save()</span>
<ul><li><code>save(new Customer(...))</code>, sequence id: <code>select nextval('customer_seq')</code>, then <code>insert</code>: 2 statements. <code>saveAll</code> of 3 new customers: <strong>1</strong> <code>nextval</code> and 3 inserts, because the pooled optimizer reserved 50 ids at once.</li>
<li><code>save(new AssignedCustomer(uuid, ...))</code>, id assigned by the application, no version: the id is not null, so Spring Data calls <code>merge</code>, which first runs <code>select ... where ac1_0.id=?</code>, finds nothing, then inserts: 2 statements for 1 row.</li>
<li>The same entity implementing <code>Persistable&lt;UUID&gt;</code> with <code>isNew()</code> returning true: just the <code>insert</code>.</li>
<li><code>save(detachedCustomer)</code> after changing its last name: <code>select</code> by id, then <code>update</code>.</li></ul></div>
<pre><code class="language-java">@Entity
class PersistableCustomer implements Persistable&lt;UUID&gt; {
    @Id UUID id;
    String name;
    @Transient boolean isNew = true;
    @Override public UUID getId() { return id; }
    @Override public boolean isNew() { return isNew; }
    @PostLoad @PostPersist void markNotNew() { isNew = false; }   // loaded or saved: no longer new
}</code></pre>
<p>Step through every call, including the ones in the next sections, below.</p>`,
      widget: {
        type: 'tableviz',
        title: 'What SQL does this repository call run?',
        intro: '<p>Each frame is one call, with the statements Hibernate actually sent to PostgreSQL 17 (aliases as logged).</p>',
        frames: [
          { caption: 'save(new Customer("Ada", "Lovelace", ACTIVE)) with a sequence id: persist. The insert waits for the commit of save()\'s own transaction.',
            tables: [ { columns: ['#', 'statement'], rows: [[1, "select nextval('customer_seq')"], [2, 'insert into customer (created_at,firstname,last_modified_at,lastname,status,id) values (?,?,?,?,?,?)']], mark: { rows: { 1: 'add' } } } ] },
          { caption: 'save(new AssignedCustomer(uuid, ...)): the id is set, so Spring Data thinks it is not new and calls merge. merge looks for the row first.',
            tables: [ { columns: ['#', 'statement'], rows: [[1, 'select ac1_0.id,ac1_0.name from assigned_customer ac1_0 where ac1_0.id=?'], [2, 'insert into assigned_customer (name,id) values (?,?)']], mark: { rows: { 0: 'warn', 1: 'add' } } } ] },
          { caption: 'save(new PersistableCustomer(uuid, ...)) with isNew() = true: persist, no SELECT.',
            tables: [ { columns: ['#', 'statement'], rows: [[1, 'insert into persistable_customer (name,id) values (?,?)']], mark: { rows: { 0: 'add' } } } ] },
          { caption: 'save(detached) after setLastname("King"): merge loads the row, copies your state onto it, and updates at commit.',
            tables: [ { columns: ['#', 'statement'], rows: [[1, 'select c1_0.id,c1_0.created_at,c1_0.firstname,c1_0.last_modified_at,c1_0.lastname,c1_0.status from customer c1_0 where c1_0.id=?'], [2, 'update customer set created_at=?,firstname=?,last_modified_at=?,lastname=?,status=? where id=?']], mark: { rows: { 1: 'match' } } } ] },
          { caption: 'deleteByStatus(DORMANT), a derived delete, with 1,000 matching rows (inside a transaction): it loads every entity, then removes them one by one. 1,001 statements.',
            tables: [ { columns: ['#', 'statement'], rows: [[1, 'select c1_0.id,c1_0.created_at,... from customer c1_0 where c1_0.status=?'], ['2 … 1001', 'delete from customer where id=?   (× 1,000)']], mark: { rows: { 1: 'del' } } } ] },
          { caption: '@Modifying @Query("delete from Customer c where c.status = :s"), same 1,000 rows: one statement. No entity callbacks run, and the persistence context is not updated.',
            tables: [ { columns: ['#', 'statement'], rows: [[1, 'delete from customer c1_0 where c1_0.status=?']], mark: { rows: { 0: 'del' } } } ] },
          { caption: 'findByStatus(ACTIVE, PageRequest.of(0, 20, Sort.by("id"))) returning Page, 45 matching rows: the page, then a count. Bound limit: 20.',
            tables: [ { columns: ['#', 'statement'], rows: [[1, 'select c1_0.id,... from customer c1_0 where c1_0.status=? order by c1_0.id fetch first ? rows only'], [2, 'select count(c1_0.id) from customer c1_0 where c1_0.status=?']], mark: { rows: { 1: 'warn' } } } ] },
          { caption: 'Same Page query for page 2 (rows 41–45, a partial last page): Spring Data can work out the total (40 + 5) without counting, so it skips the count query.',
            tables: [ { columns: ['#', 'statement'], rows: [[1, 'select c1_0.id,... from customer c1_0 where c1_0.status=? order by c1_0.id offset ? rows fetch first ? rows only']] } ] },
          { caption: 'findSliceByStatus(ACTIVE, PageRequest.of(0, 20, ...)) returning Slice: no count. The bound limit is 21, one extra row to learn whether a next page exists (hasNext = true).',
            tables: [ { columns: ['#', 'statement'], rows: [[1, 'select c1_0.id,... from customer c1_0 where c1_0.status=? order by c1_0.id fetch first ? rows only   (? = 21)']], mark: { rows: { 0: 'match' } } } ] },
          { caption: 'Projections for findNamesByStatus / findFullNameByStatus / findRecordByStatus: a closed interface and a record select two columns; an open (SpEL) projection loads the whole entity.',
            tables: [ { columns: ['return type', 'statement'], rows: [['closed interface NamesOnly', 'select c1_0.firstname,c1_0.lastname from customer c1_0 where c1_0.status=?'], ['record CustomerName', 'select c1_0.firstname,c1_0.lastname from customer c1_0 where c1_0.status=?'], ['open interface with @Value("#{target.firstname + \' \' + target.lastname}")', 'select c1_0.id,c1_0.created_at,c1_0.firstname,c1_0.last_modified_at,c1_0.lastname,c1_0.status from customer c1_0 where c1_0.status=?']], mark: { rows: { 0: 'match', 1: 'match', 2: 'warn' } } } ] }
        ]
      }
    },
    {
      id: 'queries',
      title: 'Writing queries: derived, @Query, native, @Modifying',
      html: `
<p>A <dfn data-g="derived-query">derived query</dfn> is built from the method name. Since Spring Data JPA 4.0, derived queries are turned into JPQL. Some we ran, with the SQL Hibernate produced:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Method</th><th scope="col">SQL (where / limit part)</th></tr></thead>
<tbody><tr><td><code>findByLastnameIgnoreCaseAndStatusOrderByFirstnameAsc(l, s)</code></td><td><code>where upper(c1_0.lastname)=upper(?) and c1_0.status=? order by c1_0.firstname</code></td></tr>
<tr><td><code>findFirst3ByStatusOrderByLastnameAsc(s)</code></td><td><code>where c1_0.status=? order by c1_0.lastname fetch first ? rows only</code></td></tr>
<tr><td><code>countByStatus(s)</code></td><td><code>select count(c1_0.id) from customer c1_0 where c1_0.status=?</code></td></tr>
<tr><td><code>existsByLastname(l)</code></td><td><code>select c1_0.id from customer c1_0 where c1_0.lastname=? fetch first ? rows only</code></td></tr></tbody></table></div>
<p>When the name gets long, write the query yourself with <code>@Query</code> (JPQL), or with <code>nativeQuery = true</code> (or <code>@NativeQuery</code>) for database-specific SQL:</p>
<pre><code class="language-java">@Query("select c from Customer c where c.status = :s and c.createdAt &gt; :since")
List&lt;Customer&gt; recent(@Param("s") Status s, @Param("since") Instant since);

@Query(value = "select * from customer where lastname = :l", nativeQuery = true)
List&lt;Customer&gt; nativeByLastname(@Param("l") String l);</code></pre>
<h3>Bulk changes: derived delete vs @Modifying</h3>
<p>A derived <code>deleteBy...</code> loads the matching entities and removes each one, so entity callbacks and cascades run. With 1,000 dormant customers we measured <strong>1,001</strong> statements. A <code>@Modifying</code> query is one SQL statement:</p>
<pre><code class="language-java">@Modifying
@Query("delete from Customer c where c.status = :s")
int purge(@Param("s") Status s);           // 1 statement, returns the row count (1000)</code></pre>
<p>A bulk statement bypasses the persistence context: entities already loaded keep their old state. We loaded customer 1 (ACTIVE), ran a <code>@Modifying</code> update that set it DORMANT, then called <code>findById(1)</code> in the same transaction: it returned the <strong>same cached object, still ACTIVE</strong>. With <code>@Modifying(clearAutomatically = true)</code> the persistence context was cleared after the update, and <code>findById</code> returned DORMANT.</p>
<h3>Which repository calls are transactional?</h3>
<p>The CRUD methods of <code>SimpleJpaRepository</code> carry <code>@Transactional</code> (read methods with <code>readOnly = true</code>). Query methods you declare get <strong>no</strong> transaction configuration by default. We checked with the <code>JpaTransactionManager</code> DEBUG log, calling each method outside any transaction:</p>
<ul><li><code>findById(1L)</code>: "Creating new transaction with name [...SimpleJpaRepository.findById]: PROPAGATION_REQUIRED,ISOLATION_DEFAULT,<strong>readOnly</strong>".</li>
<li><code>save(...)</code>: "Creating new transaction with name [...SimpleJpaRepository.save]: PROPAGATION_REQUIRED,ISOLATION_DEFAULT".</li>
<li><code>findByLastname(...)</code>: no transaction at all, just the SELECT.</li></ul>
<p>That matters for writes. Outside a transaction, the derived delete failed with <code>InvalidDataAccessApiUsageException</code> ("No EntityManager with actual transaction available for current thread - cannot reliably process 'remove' call"), after running its SELECT. The <code>@Modifying</code> purge failed with "No active transaction for update or delete query". Call them from a <code>@Transactional</code> service method (lesson 12.10), or annotate the repository method with <code>@Transactional</code>.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes with repositories</span><ul>
<li>Ignoring <code>save()</code>'s return value, then changing the original object, which is not managed after a merge.</li>
<li>Assigned ids (UUIDs) without a version or <code>Persistable</code>: every insert costs an extra SELECT.</li>
<li>Derived <code>deleteBy...</code> for purges: one DELETE per row. Use <code>@Modifying</code> when callbacks and cascades are not needed.</li>
<li><code>@Modifying</code> without <code>clearAutomatically</code>, then reading the stale entities in the same transaction.</li>
<li><code>findAll()</code> on a large table, or <code>Page</code> on a huge table when <code>Slice</code> would do.</li>
<li><code>saveAndFlush()</code> everywhere. It forces SQL early and defeats batching; flush only when you need the SQL to run now.</li></ul></aside>`
    },
    {
      id: 'paging-projections',
      title: 'Paging and projections',
      html: `
<p><code>Page</code> and <code>Slice</code> both take a <code>Pageable</code>. The difference is the count query. A <code>Page</code> knows the total number of elements and pages, so it usually runs a <code>count</code>.
A <code>Slice</code> only knows whether there is a next page, which it learns by fetching one row more than the page size. That is the <dfn data-g="page-vs-slice">Page vs Slice</dfn> trade-off.</p>
<div class="callout"><span class="callout-title">Worked example: 45 active customers, pages of 20</span>
<div class="table-scroll"><table><thead><tr><th scope="col">Call</th><th scope="col">Statements</th><th scope="col">Result</th></tr></thead>
<tbody><tr><td><code>Page</code>, page 0</td><td>2 (limit 20, then count)</td><td>20 items, total 45, 3 pages</td></tr>
<tr><td><code>Page</code>, page 2 (last, partial)</td><td>1 (no count needed)</td><td>5 items, total 45</td></tr>
<tr><td><code>Slice</code>, page 0</td><td>1 (limit 21)</td><td>20 items, hasNext true</td></tr>
<tr><td><code>Slice</code>, page 2</td><td>1</td><td>5 items, hasNext false</td></tr></tbody></table></div>
<p>On a large table the count can cost as much as the page. For "load more" lists, return <code>Slice</code>. Deep offsets are slow regardless; keyset scrolling (Spring Data's <code>Window</code> and <code>ScrollPosition</code>) is covered in lesson 10.3.</p></div>
<p>A projection returns less than the whole entity. A <dfn data-g="closed-projection">closed projection</dfn> is an interface whose getters match entity properties, so Spring Data can select only those columns. A record works the same way (a <dfn data-g="dto-projection">DTO projection</dfn>, lesson 12.5).
An <em>open</em> projection computes values with a SpEL <code>@Value</code> expression, so Spring Data loads the whole entity. In our runs the closed interface and the record both selected two columns; the open projection selected all six.</p>
<pre><code class="language-java">interface NamesOnly { String getFirstname(); String getLastname(); }               // closed
interface FullName { @Value("#{target.firstname + ' ' + target.lastname}") String getFullName(); }  // open
record CustomerName(String firstname, String lastname) {}                         // DTO

List&lt;NamesOnly&gt; findNamesByStatus(Status s);
List&lt;FullName&gt; findFullNameByStatus(Status s);
List&lt;CustomerName&gt; findRecordByStatus(Status s);</code></pre>`
    },
    {
      id: 'specs-auditing',
      title: 'Specifications and auditing',
      html: `
<p>Derived queries are fixed at compile time. A search screen with optional filters needs conditions built at runtime. A <dfn data-g="jpa-specification">specification</dfn> is one reusable condition, written with the Criteria API; you combine them with <code>and</code>/<code>or</code>.
Spring Data JPA 4 recommends <code>PredicateSpecification</code> as the entry point:</p>
<pre><code class="language-java">static PredicateSpecification&lt;Customer&gt; hasStatus(Status s) {
    return (from, cb) -&gt; cb.equal(from.get("status"), s);
}
static PredicateSpecification&lt;Customer&gt; lastnameStartsWith(String p) {
    return (from, cb) -&gt; cb.like(from.get("lastname"), p + "%");
}

repo.findAll(PredicateSpecification.where(hasStatus(ACTIVE)).and(lastnameStartsWith("Sm")));
// where c1_0.status=? and c1_0.lastname like ? escape ''

Page&lt;NamesOnly&gt; page = repo.findBy(lastnameStartsWith("Lee"),
    q -&gt; q.as(NamesOnly.class).page(PageRequest.of(0, 5, Sort.by("lastname", "id"))));
// select c1_0.firstname,c1_0.lastname ... offset ? rows fetch first ? rows only, then a count</code></pre>
<p>The repository must also extend <code>JpaSpecificationExecutor&lt;Customer&gt;</code>. <code>from.get("status")</code> uses a string; the static metamodel (<code>Customer_.status</code>) makes it type-safe (lesson 12.6).</p>
<h3>Auditing</h3>
<p><dfn data-g="jpa-auditing">Auditing</dfn> fills "who" and "when" fields for you. Three steps, from the Spring Data JPA 4.2 reference: annotate the fields, register <code>AuditingEntityListener</code> on the entity (or globally in <code>orm.xml</code>), and enable it once:</p>
<pre><code class="language-java">@Configuration
@EnableJpaAuditing
class AuditConfig {}

// on the entity (see Customer above)
@EntityListeners(AuditingEntityListener.class)
@CreatedDate Instant createdAt;
@LastModifiedDate Instant lastModifiedAt;</code></pre>
<p>In our run, <code>save(new Customer(...))</code> filled both fields, and after the later <code>save(detached)</code> the reloaded customer's <code>lastModifiedAt</code> was about a second after its <code>createdAt</code>.
For <code>@CreatedBy</code>/<code>@LastModifiedBy</code>, provide an <code>AuditorAware&lt;T&gt;</code> bean that returns the current user (often from Spring Security). The reference says auditing needs <code>spring-aspects</code> on the classpath; <code>spring-boot-starter-data-jpa</code> 4.2.0 already brings it.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: renamed and replaced methods</span>
<p><code>getOne(id)</code> and <code>getById(id)</code> are deprecated; use <code>getReferenceById(id)</code> (since 2.7), which returns a lazy reference without a SELECT. <code>deleteInBatch</code> became <code>deleteAllInBatch</code>.
In Spring Data JPA 4, <code>PredicateSpecification</code> is the recommended entry point instead of <code>Specification</code>, and <code>UpdateSpecification</code>/<code>DeleteSpecification</code> were added.
Derived queries now produce JPQL instead of Criteria queries, which the release notes say is about 3.5 times faster.</p></aside>
<details class="deeper"><summary>🔬 Go deeper: AOT repositories, query by example, scrolling</summary><div>
<p><strong>AOT repositories.</strong> The Spring Data 2025.1 release notes say repository query code can be generated at build time, and that this is on by default when the application is built with Spring AOT (for example for GraalVM native images). It shortens startup and makes the generated queries visible as source. We did not run an AOT build.</p>
<p><strong>Query by example.</strong> <code>JpaRepository</code> also implements <code>QueryByExampleExecutor</code>: pass a probe entity with some fields set and an <code>ExampleMatcher</code>. Handy for simple filter forms; specifications are more expressive.</p>
<p><strong>Scrolling.</strong> <code>Window&lt;T&gt; findFirst20ByStatusOrderById(Status s, ScrollPosition p)</code> pages by keyset instead of offset (lesson 10.3).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"What SQL does <code>save(detached)</code> emit, and why can it be slower than you expect?" A SELECT by id (merge), then an UPDATE at flush. For assigned ids without a version, even new entities pay that SELECT. Fix with a wrapper <code>@Version</code> or <code>Persistable</code>.</li>
<li>"Why is a derived <code>deleteBy</code> slow for a purge?" It loads all matching entities and deletes them one by one (1,001 statements for 1,000 rows). Use <code>@Modifying</code> with one DELETE, knowing that callbacks and the persistence context are bypassed.</li>
<li>"Page or Slice?" Page runs an extra count, except on a partial last page; Slice fetches size + 1 rows and never counts.</li></ul></aside>`
    }
  ],
  takeaways: [
    '<code>save()</code> = persist if new, else merge. New means null wrapper <code>@Version</code>, else null id, unless <code>Persistable.isNew()</code> decides. Always use the returned instance.',
    'Assigned ids without a version cost a SELECT before every INSERT; <code>Persistable</code> or a wrapper <code>@Version</code> removes it.',
    'Derived <code>deleteBy</code> loads then deletes row by row (1,001 statements for 1,000 rows); <code>@Modifying @Query</code> is one statement that bypasses the persistence context (use <code>clearAutomatically</code>).',
    'CRUD methods are transactional (reads <code>readOnly</code>); declared query methods are not. Bulk writes need a transaction from the caller.',
    'Page = page query + count (skipped on a partial last page); Slice = one query with size + 1 rows.',
    'Closed projections and records select only their columns; open (SpEL) projections load the whole entity. Use specifications for runtime filters and <code>@EnableJpaAuditing</code> for audit fields.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'An entity has an application-assigned <code>UUID</code> id, no <code>@Version</code>, and does not implement <code>Persistable</code>. What does <code>repo.save(newEntity)</code> send?',
      choices: ['A SELECT by id, then an INSERT', 'Only an INSERT', 'An UPDATE, which fails', 'Nothing until <code>flush()</code> is called manually'], answer: 0,
      explain: '<p>The id is not null, so Spring Data treats the entity as existing and calls <code>merge</code>, which looks the row up first. We measured <code>select ... where ac1_0.id=?</code> followed by <code>insert</code>.</p>' },
    { id: 'q2', type: 'tf', prompt: 'After <code>Customer saved = repo.save(detached);</code>, <code>saved</code> and <code>detached</code> are the same object.', answer: false,
      explain: '<p>False. For a detached entity <code>save</code> calls <code>merge</code>, which returns a different, managed instance. We checked: <code>back == detached</code> was false. Keep working with the returned object.</p>' },
    { id: 'q3', type: 'fill', prompt: '<code>deleteByStatus(DORMANT)</code> is a derived delete. 1,000 customers are dormant. How many SQL statements run?',
      answer: '1001', accept: ['1,001', '1 001'],
      explain: '<p>One SELECT to load the 1,000 entities, then one DELETE per entity. We measured 1,001. A <code>@Modifying</code> delete query is 1 statement.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'Which return type for <code>findByStatus(Status s, Pageable p)</code> avoids a count query on the first page?',
      choices: ['<code>Slice&lt;Customer&gt;</code>', '<code>Page&lt;Customer&gt;</code>', '<code>Page&lt;Customer&gt;</code> with <code>Sort</code>', '<code>Iterable&lt;Customer&gt;</code> with <code>PageRequest.of(0, 20)</code> as a hint'], answer: 0,
      explain: '<p>Slice fetches one extra row (we saw limit 21) to know whether a next page exists. Page runs a count on page 0 (2 statements).</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>A nightly purge calls <code>customerRepository.deleteByLastLoginBefore(cutoff)</code>. It now matches 2 million rows and takes 40 minutes, using lots of memory. No entity listeners or cascades are needed.</p>',
      prompt: 'What is the best change?',
      choices: ['A <code>@Modifying @Query("delete from Customer c where c.lastLogin &lt; :cutoff")</code> called in a transaction', 'Wrap the derived delete in <code>@Transactional(readOnly = true)</code>', 'Switch the return type to <code>Slice</code>', 'Call <code>saveAndFlush</code> after each delete'], answer: 0,
      explain: '<p>The derived delete loads 2 million entities and deletes them one by one. A bulk JPQL delete is one statement. readOnly would not help (and a read-only transaction cannot delete), Slice is for reads, and saveAndFlush adds work. For very large purges, delete in chunks to keep each transaction short.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'Inside one transaction you load customer 1 (ACTIVE), run a <code>@Modifying</code> update that sets it DORMANT (without <code>clearAutomatically</code>), then call <code>findById(1)</code>. What do you get?',
      choices: ['The same cached object, still ACTIVE', 'A fresh object, DORMANT', 'An exception, because the entity is stale', 'null, because the row was modified'], answer: 0,
      explain: '<p>The bulk update goes straight to the database; the persistence context still holds the old object, and <code>findById</code> returns it. With <code>clearAutomatically = true</code> we got DORMANT.</p>' },
    { id: 'q7', type: 'tf', prompt: 'A query method you declare, such as <code>findByLastname</code>, runs in a read-only transaction by default when called outside any transaction.', answer: false,
      explain: '<p>False. Only the CRUD methods inherited from <code>SimpleJpaRepository</code> carry <code>@Transactional</code>. The DEBUG log showed a transaction for <code>findById</code> and none for <code>findByLastname</code>.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'Which projection makes Spring Data load the whole entity instead of selecting only the needed columns?',
      choices: ['An interface with a <code>@Value("#{target.firstname + \' \' + target.lastname}")</code> getter', 'An interface with <code>getFirstname()</code> and <code>getLastname()</code>', 'A record <code>CustomerName(String firstname, String lastname)</code>', 'A <code>count</code> query'], answer: 0,
      explain: '<p>An open projection evaluates SpEL against the entity, so the entity must be loaded: we saw all six columns selected. The closed interface and the record selected two.</p>' },
    { id: 'q9', type: 'fill', prompt: 'Which annotation on a <code>@Configuration</code> class switches on <code>@CreatedDate</code>/<code>@LastModifiedDate</code> handling for JPA entities?',
      answer: '@EnableJpaAuditing', accept: ['EnableJpaAuditing'],
      explain: '<p><code>@EnableJpaAuditing</code>, together with <code>@EntityListeners(AuditingEntityListener.class)</code> on the entity (or a global listener in <code>orm.xml</code>).</p>' },
    { id: 'q10', type: 'mcq', prompt: 'You call the <code>@Modifying</code> repository method <code>purge(DORMANT)</code> from a controller with no transaction. What happens?',
      choices: ['It throws <code>InvalidDataAccessApiUsageException</code> (no active transaction for update or delete query)', 'It runs in its own read-only transaction', 'It deletes the rows and commits automatically', 'It is silently ignored'], answer: 0,
      explain: '<p>Declared query methods get no transaction, and a bulk update/delete requires one. We saw "No active transaction for update or delete query", translated by Spring.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'How does <code>save()</code> decide between persist and merge?', back: 'Persistable.isNew() if implemented; else a null wrapper @Version means new; else a null id means new. New → persist, otherwise merge.' },
    { id: 'f2', front: 'Why use the return value of <code>save()</code>?', back: 'merge returns a different managed copy; the object you passed stays unmanaged.' },
    { id: 'f3', front: 'Assigned UUID ids and save(): the cost and the fix?', back: 'A SELECT before every INSERT (merge). Fix: implement <code>Persistable</code> or add a wrapper <code>@Version</code>.' },
    { id: 'f4', front: 'Derived delete vs @Modifying delete?', back: 'Derived: SELECT + one DELETE per entity, callbacks and cascades run. @Modifying: one statement, bypasses the persistence context.' },
    { id: 'f5', front: 'What does <code>clearAutomatically = true</code> do?', back: 'Clears the persistence context after a @Modifying query, so later reads see the database instead of stale managed objects.' },
    { id: 'f6', front: 'Which repository methods are transactional?', back: 'Inherited CRUD methods (reads with readOnly = true). Your declared query methods are not, unless you annotate them.' },
    { id: 'f7', front: 'Page vs Slice?', back: 'Page: page query + count (no count on a partial last page). Slice: one query fetching size + 1 rows.' },
    { id: 'f8', front: 'Closed vs open projection?', back: 'Closed: getters match properties, only those columns are selected. Open: SpEL @Value, the whole entity is loaded.' },
    { id: 'f9', front: 'Recommended specification type in Spring Data JPA 4?', back: '<code>PredicateSpecification</code> (plus <code>UpdateSpecification</code>, <code>DeleteSpecification</code>), used with <code>JpaSpecificationExecutor</code>.' },
    { id: 'f10', front: 'Auditing setup?', back: '<code>@EnableJpaAuditing</code>; <code>@EntityListeners(AuditingEntityListener.class)</code>; <code>@CreatedDate</code>, <code>@LastModifiedDate</code>; an <code>AuditorAware</code> bean for <code>@CreatedBy</code>.' },
    { id: 'f11', front: 'Replacement for <code>getOne</code>/<code>getById</code>?', back: '<code>getReferenceById</code>: a lazy reference, no SELECT until you use it.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Repository design.</strong> Write method signatures for <code>PurchaseOrderRepository</code> (entity <code>PurchaseOrder</code>: id, customerId, status, total, createdAt): (1) the 10 newest orders of a customer; (2) whether a customer has any open order; (3) all open orders older than a date, page by page, for a "load more" UI; (4) cancel all open orders older than a date, in one statement; (5) order id and total only, for a customer.</p>',
      solution: '<pre><code class="language-java">List&lt;PurchaseOrder&gt; findFirst10ByCustomerIdOrderByCreatedAtDesc(long customerId);\nboolean existsByCustomerIdAndStatus(long customerId, Status status);\nSlice&lt;PurchaseOrder&gt; findByStatusAndCreatedAtBefore(Status status, Instant before, Pageable page);\n\n@Modifying(clearAutomatically = true)\n@Query("update PurchaseOrder o set o.status = :to where o.status = :from and o.createdAt &lt; :before")\nint moveStale(@Param("from") Status from, @Param("to") Status to, @Param("before") Instant before);  // call inside @Transactional\n\nrecord OrderTotal(long id, BigDecimal total) {}\nList&lt;OrderTotal&gt; findTotalsByCustomerId(long customerId);</code></pre><p>(3) is a Slice because "load more" does not need a total. (4) needs a transaction from the caller and returns the row count; call it with <code>(OPEN, CANCELLED, cutoff)</code>. The entity is not called <code>Order</code> because ORDER is a reserved word in JPQL.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Make assigned ids insert directly.</strong> <code>Device</code> has a <code>UUID</code> id generated by the client. Every <code>save(new Device(...))</code> costs a SELECT and an INSERT. Give two ways to get a single INSERT, and say what each costs.</p>',
      hint: '<p>Look at the three rules Spring Data uses to decide whether an entity is new.</p>',
      solution: '<p>(1) Implement <code>Persistable&lt;UUID&gt;</code> with a <code>@Transient boolean isNew = true</code> flag that <code>@PostLoad</code>/<code>@PostPersist</code> set to false; we measured a single INSERT. The cost is a little boilerplate, and <code>save</code> on a new object whose id already exists would now attempt an INSERT and hit the primary key instead of updating (a consequence of persist; not run here). (2) Add <code>@Version Long version</code> (wrapper type): a null version means new, so <code>save</code> persists directly (we saw a single INSERT for <code>Account</code> in lesson 12.8), and you get optimistic locking as well. The cost is one extra column.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Spring_29Dec25.pdf', pages: '19', note: '@Repository on a JpaRepository interface; redundant' },
    { kind: 'web', title: 'Spring Data JPA Reference: Persisting Entities (entity state detection)', publisher: 'Spring', url: 'https://docs.spring.io/spring-data/jpa/reference/jpa/entity-persistence.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Data JPA Reference: JPA Query Methods (@Query, @Modifying, derived deletes)', publisher: 'Spring', url: 'https://docs.spring.io/spring-data/jpa/reference/jpa/query-methods.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Data JPA Reference: Projections', publisher: 'Spring', url: 'https://docs.spring.io/spring-data/jpa/reference/repositories/projections.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Data JPA Reference: Specifications', publisher: 'Spring', url: 'https://docs.spring.io/spring-data/jpa/reference/jpa/specifications.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Data JPA 4.2 Reference: Transactionality', publisher: 'Spring', url: 'https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Data JPA 4.2 Reference: Auditing', publisher: 'Spring', url: 'https://docs.spring.io/spring-data/jpa/reference/auditing.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'JpaRepository (Javadoc): getReferenceById, deprecated getOne/getById', publisher: 'Spring', url: 'https://docs.spring.io/spring-data/jpa/docs/current/api/org/springframework/data/jpa/repository/JpaRepository.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Data 2025.1 Release Notes (JPQL-based derived queries, AOT repositories, PredicateSpecification)', publisher: 'spring-projects/spring-data-commons wiki', url: 'https://github.com/spring-projects/spring-data-commons/wiki/Spring-Data-2025.1-Release-Notes', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'All SQL statements, statement counts (save variants, 1,001 for the derived delete, Page/Slice incl. bound limits 20 and 21), projection columns, specification SQL, @Modifying stale-read behaviour, transaction log lines, exceptions and auditing timestamps were produced with Spring Boot 4.2.0, Spring Data JPA 4.2.0, Hibernate 7.4.15.Final and PostgreSQL 17.11 on Temurin 25.0.5.1, 2026-12-10.' }
  ]
});
