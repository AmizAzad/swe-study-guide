/* Lesson 12.1 — ORM concepts; JPA vs Hibernate vs Spring Data; legacy API map (Hibernate 5 → 7).
   Facts: phase-2 jpa-hibernate-transactions.md (§A, §B, §C1), Hibernate ORM 7.0 migration guide, Hibernate releases page,
   Spring Boot 4.2 dependency coordinates. Runs: SCRATCH/verify/g12a (g12a.l1.RaisePrice; legacy-src compiled with javac 25
   against hibernate-core 7.4.18.Final), PostgreSQL 17.11 container, Temurin 25.0.5.1, 2026-12-10. */
LP.registerLesson({
  id: '12.1',
  title: 'ORM concepts',
  objectives: [
    'Explain the object-relational impedance mismatch and what an ORM does about it.',
    'Place Jakarta Persistence, Hibernate ORM and Spring Data JPA in one stack, with their current versions.',
    'Translate the notes’ Hibernate 5-era calls (<code>save</code>, <code>update</code>, <code>saveOrUpdate</code>, <code>delete</code>, <code>load</code>, legacy Criteria) to Hibernate 7.',
    'Say what an ORM does not make portable, despite the "database independence" claim.'
  ],
  sections: [
    {
      id: 'mismatch',
      title: 'Objects and tables disagree',
      html: `
<p>Java code thinks in objects: an <code>Order</code> <em>holds</em> a list of <code>OrderLine</code> objects, a <code>CardPayment</code> <em>is a</em> <code>Payment</code>, and two variables are "the same order" when <code>a == b</code>.
A relational database thinks in rows: the line table has an <code>order_id</code> foreign key, there is no inheritance, and two rows are the same when their primary keys match (lesson 10.1).
That friction is the <dfn data-g="impedance-mismatch">object-relational impedance mismatch</dfn>. Its usual symptoms:</p>
<ul>
<li><strong>Associations.</strong> Objects point in both directions; tables have one foreign key, on one side (lesson 12.4).</li>
<li><strong>Inheritance.</strong> Tables have none, so a class hierarchy needs a mapping strategy (lesson 12.2).</li>
<li><strong>Identity.</strong> Loading row 7 twice must not produce two competing objects (lesson 12.3).</li>
<li><strong>Navigation.</strong> <code>order.getCustomer().getAddress()</code> walks a graph; SQL wants you to say up front which joins to run (lesson 12.5).</li>
</ul>
<p>An <dfn data-g="orm">ORM</dfn> (object-relational mapper) closes the gap: you describe the mapping once with annotations, then load, change and save objects while it writes the SQL. Think of it as an interpreter between two people who both think they are speaking plainly. It saves a great deal of typing, but you still need to understand both languages to notice when the translation goes wrong.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>An ORM removes boilerplate, not SQL. Every lesson in this module ends with "look at the SQL it generated". Turn SQL logging on (<code>hibernate.show_sql=true</code>, or the <code>org.hibernate.SQL</code> logger) from day one.</p></aside>`
    },
    {
      id: 'stack',
      title: 'Three layers: JPA, Hibernate, Spring Data',
      html: `
<p>Three names get used interchangeably. They are layers of one stack:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Layer</th><th scope="col">What it is</th><th scope="col">You meet it as</th><th scope="col">Current (Dec 2026)</th></tr></thead><tbody>
<tr><td><dfn data-g="jakarta-persistence">Jakarta Persistence (JPA)</dfn></td><td>A specification: annotations, interfaces, a query language. No code that talks to a database.</td><td><code>jakarta.persistence.*</code>: <code>@Entity</code>, <code>EntityManager</code>, JPQL, Criteria</td><td>3.2 (4.0 in development)</td></tr>
<tr><td>Hibernate ORM</td><td>The most used JPA implementation, plus many extras (HQL, <code>Session</code>, <code>StatelessSession</code>, filters, natural ids).</td><td><code>org.hibernate.*</code></td><td>7.4 (7.4.18.Final on Maven Central on 2026-12-10); 8.0 is at release-candidate stage</td></tr>
<tr><td>Spring Data JPA</td><td>Repository interfaces whose implementations are generated at start-up, on top of JPA.</td><td><code>interface ProductRepository extends JpaRepository&lt;Product, Long&gt;</code></td><td>4.2 (in Spring Boot 4.2, which manages Hibernate 7.4.15)</td></tr>
</tbody></table></div>
<p>Spring Framework 7 supports only Hibernate 7.x, so a Spring Boot 4 upgrade brings Hibernate 7 with it, and with it every removal in the legacy map below. The notes say Hibernate is "an implementation of JPA" (p.1), which is right; but almost all their code uses Hibernate's own pre-7 <code>Session</code> methods rather than the JPA ones.</p>
<p>Since Hibernate 6, <code>Session</code> extends <code>EntityManager</code> and <code>SessionFactory</code> extends <code>EntityManagerFactory</code>. The JPA method names (<code>persist</code>, <code>merge</code>, <code>remove</code>, <code>find</code>, <code>getReference</code>) work on both, so prefer them.</p>
<div class="callout"><span class="callout-title">Worked example: raise product 42's price by 10%, two ways</span>
<p><strong>JDBC</strong> (lesson 10.10): about twenty lines: open a connection, turn off auto-commit, SELECT the price, map the <code>ResultSet</code>, compute, UPDATE, commit, roll back on failure, close everything.</p>
<pre><code class="language-java">try (Connection c = dataSource.getConnection()) {
    c.setAutoCommit(false);
    try {
        BigDecimal price;
        try (PreparedStatement ps = c.prepareStatement("select price from product where id = ?")) {
            ps.setLong(1, 42);
            try (ResultSet rs = ps.executeQuery()) { rs.next(); price = rs.getBigDecimal(1); }
        }
        try (PreparedStatement ps = c.prepareStatement("update product set price = ? where id = ?")) {
            ps.setBigDecimal(1, price.multiply(new BigDecimal("1.10")).setScale(2, RoundingMode.HALF_EVEN));
            ps.setLong(2, 42);
            ps.executeUpdate();
        }
        c.commit();
    } catch (Exception e) { c.rollback(); throw e; }
}</code></pre>
<p><strong>Hibernate 7 / JPA</strong>: load, change, commit. There is no update call: <dfn data-g="dirty-checking">dirty checking</dfn> notices the change at commit (lesson 12.3).</p>
<pre><code class="language-java">sessionFactory.inTransaction(session -&gt; {
    Product p = session.find(Product.class, 42L);
    p.setPrice(p.getPrice().multiply(new BigDecimal("1.10")).setScale(2, RoundingMode.HALF_EVEN));
});</code></pre>
<p>The log of our run: <code>select p1_0.id,p1_0.name,p1_0.price from Product p1_0 where p1_0.id=?</code>, then at commit <code>update Product set name=?,price=? where id=?</code>. The price went 10.00 → 11.00 (JDBC) → 12.10 (Hibernate).</p>
<p><strong>Spring Data JPA</strong> looks the same as the JPA version inside a <code>@Transactional</code> service method: <code>repo.findById(42L).orElseThrow().setPrice(…)</code>. The repository finds the entity; the transaction's commit flushes the change (lessons 12.9 and 12.10).</p></div>`
    },
    {
      id: 'notes-client',
      title: 'Spot the bug: the notes’ first client program',
      html: `
<p>The notes' end-to-end example (Hibernate pp. 1–4) has a pom, a <code>hibernate.cfg.xml</code> and a client. The client below is condensed from p.3–4. Two problems live outside the Java: the pom adds the <strong>MySQL</strong> driver (<code>mysql-connector-j</code> 8.0.33) while the config connects to <strong>Oracle</strong> (<code>oracle.jdbc.driver.OracleDriver</code>, <code>jdbc:oracle:thin</code>), so the example cannot run as written; and it uses Hibernate's built-in connection pool (<code>pool_size</code>), which Hibernate's own log calls "not intended for production use".</p>`,
      widget: {
        type: 'codecompare',
        title: 'PersistProduct (notes, Hibernate pp. 2–4, condensed)',
        intro: '<p>Written for Hibernate 6.4. Compile it in your head against Hibernate 7.4: which lines still work?</p>',
        lang: 'java',
        buggy:
'@Entity\n' +
'public class Product {\n' +
'    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)\n' +
'    private Long id;\n' +
'    private String name;\n' +
'    private double price;\n' +
'    // getters and setters\n' +
'}\n' +
'\n' +
'public class PersistProduct {\n' +
'    public static void main(String[] args) {\n' +
'        // Use ServiceRegistryBuilder for Hibernate 5+\n' +
'        StandardServiceRegistry registry = new StandardServiceRegistryBuilder().configure().build();\n' +
'        SessionFactory factory = new MetadataSources(registry).buildMetadata().buildSessionFactory();\n' +
'        Session session = null;\n' +
'        Transaction tx = null;\n' +
'        try {\n' +
'            session = factory.openSession();\n' +
'            tx = session.beginTransaction();\n' +
'            Product p = new Product();\n' +
'            p.setName("Laptop");\n' +
'            p.setPrice(549.00);\n' +
'            session.save(p);\n' +
'            tx.commit();\n' +
'        } catch (Exception e) {\n' +
'            if (tx != null) tx.rollback();\n' +
'            e.printStackTrace();\n' +
'        } finally {\n' +
'            if (session != null) session.close();\n' +
'            factory.close();\n' +
'        }\n' +
'    }\n' +
'}\n',
        bugs: [
          { lines: [23], text: '<strong><code>session.save(p)</code> does not compile on Hibernate 7.</strong> javac 25 against hibernate-core 7.4.18 reports <code>cannot find symbol: method save(Product)</code>. It was removed in 7.0 in favour of <code>persist</code>, which returns void; the generated id is on the entity afterwards.' },
          { lines: [6, 22], text: '<strong>Money as <code>double</code>.</strong> Binary floating point cannot represent most decimal amounts exactly (0.1 + 0.2 is not 0.3). Use <code>BigDecimal</code> with an explicit precision and scale, mapped to <code>numeric(p,s)</code>.' },
          { lines: [12], text: '<strong>Wrong comment.</strong> <code>ServiceRegistryBuilder</code> was a Hibernate 4 class; the code (correctly) uses <code>StandardServiceRegistryBuilder</code>.' },
          { lines: [15, 16, 27, 28, 29, 30], text: '<strong>Manual try/finally plumbing.</strong> <code>SessionFactory</code> and <code>Session</code> are <code>AutoCloseable</code>, and <code>SessionFactory.inTransaction(…)</code> / <code>fromTransaction(…)</code> begin, commit or roll back, and close for you. Printing the stack trace and carrying on also hides the failure from the caller.' },
          { lines: [3], text: '<strong>IDENTITY ids disable JDBC insert batching</strong> in Hibernate, because the row must be inserted to learn its id. Prefer a sequence where the database has one (lesson 12.2). Not a bug for one row, but a poor default to copy.' }
        ],
        fixed:
'@Entity\n' +
'public class Product {\n' +
'    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE)\n' +
'    private Long id;\n' +
'    private String name;\n' +
'    @Column(precision = 10, scale = 2)\n' +
'    private BigDecimal price;\n' +
'    protected Product() {}                       // JPA needs a no-arg constructor\n' +
'    public Product(String name, BigDecimal price) { this.name = name; this.price = price; }\n' +
'}\n' +
'\n' +
'public class PersistProduct {\n' +
'    public static void main(String[] args) {\n' +
'        // connection settings from hibernate.properties (or setProperty calls)\n' +
'        try (SessionFactory sf = new Configuration()\n' +
'                .addAnnotatedClass(Product.class)\n' +
'                .buildSessionFactory()) {\n' +
'            sf.inTransaction(session ->\n' +
'                session.persist(new Product("Laptop", new BigDecimal("549.00"))));\n' +
'        }   // inTransaction commits, or rolls back and rethrows\n' +
'    }\n' +
'}\n',
        fixedNote: '<p>Checked on Hibernate 7.4.18 + PostgreSQL 17: <code>Configuration().addAnnotatedClass(…).buildSessionFactory()</code> and <code>inTransaction(s -&gt; s.persist(…))</code> produced one <code>insert into Product …</code> at commit. In a Spring Boot app none of the bootstrap code exists: you inject a repository or an <code>EntityManager</code>.</p>'
      }
    },
    {
      id: 'legacy-map',
      title: 'The legacy API map: Hibernate 5 → 7',
      html: `
<p>The notes were written for Hibernate 6.4 (end of life since 2024) but use calls that date from Hibernate 3–5. We compiled each one against Hibernate 7.4.18 with javac 25. Step through the table.</p>`,
      widget: {
        type: 'tableviz',
        title: 'Notes’ calls vs Hibernate 7.4',
        intro: '<p>"removed" rows are compiler errors on 7.4; "check" rows still compile but are deprecated or legacy.</p>',
        frames: [
          { caption: 'Session methods. <code>load</code> is a special case: javac found the one surviving <code>load(Object, Object)</code> overload, which fills an existing instance and returns void, so <code>Product q = session.load(Product.class, 42L)</code> failed with "void cannot be converted to Product".',
            tables: [{ title: 'Session operations', columns: ['Notes (Hibernate 5/6)', 'Hibernate 7 / JPA 3.2', 'Status in 7.x', 'javac 25 on 7.4.18'],
              rows: [
                ['session.save(e)', 'persist(e)', 'removed in 7.0', 'cannot find symbol'],
                ['session.update(detached)', 'managed = merge(detached)', 'removed in 7.0', 'cannot find symbol'],
                ['session.saveOrUpdate(e)', 'persist (new) or merge (detached)', 'removed in 7.0', 'cannot find symbol'],
                ['session.delete(e)', 'remove(e)', 'removed in 7.0', 'cannot find symbol'],
                ['session.load(C.class, id)', 'getReference(C.class, id)', 'removed in 7.0', 'void cannot be converted'],
                ['session.get(C.class, id)', 'find(C.class, id)', 'deprecated for removal', 'warning: [removal]'],
                ['session.lock(detached, NONE)', 'merge, then lock if needed', 'locking detached no longer allowed', 'not compiled']
              ],
              mark: { rows: { 0: 'del', 1: 'del', 2: 'del', 3: 'del', 4: 'del', 5: 'warn', 6: 'del' } } }] },
          { caption: 'Queries and mapping. <code>createQuery(String)</code> with no result type compiled with "warning: [deprecation] createQuery(String) in Session has been deprecated". The <code>Query</code>/<code>createMutationQuery</code> mismatch is a bug in the notes themselves, not a version change (lesson 12.6).',
            tables: [{ title: 'Queries, cascades, mapping', columns: ['Notes (Hibernate 5/6)', 'Hibernate 7 / JPA 3.2', 'Status in 7.x', 'javac 25 on 7.4.18'],
              rows: [
                ['session.createCriteria(C.class) + Restrictions', 'JPA CriteriaBuilder + static metamodel', 'removed in 6.0', 'cannot find symbol'],
                ['createQuery(hql) (untyped)', 'createSelectionQuery(hql, C.class) / createMutationQuery(hql)', 'deprecated since 6.0', 'warning: [deprecation]'],
                ['Query q = createMutationQuery(hql)', 'MutationQuery q = createMutationQuery(hql)', 'never compiled', 'incompatible types'],
                ['CascadeType.SAVE_UPDATE / DELETE (Hibernate)', 'JPA PERSIST + MERGE / REMOVE', 'removed in 7.0', 'not compiled'],
                ['@Temporal(TIMESTAMP) Date', 'Instant / LocalDateTime', 'deprecated in JPA 3.2', 'not compiled'],
                ['*.hbm.xml mappings', 'annotations or orm.xml / mapping.xml', 'deprecated since 6.0, still accepted in 7.x', 'n/a'],
                ['javax.persistence.*', 'jakarta.persistence.*', 'renamed in Jakarta EE 9', 'n/a']
              ],
              mark: { rows: { 0: 'del', 1: 'warn', 2: 'del', 3: 'del', 4: 'warn', 5: 'warn', 6: 'del' } } }] }
        ]
      }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes and what the notes overstate',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Teaching <code>save/update/saveOrUpdate/delete</code> as the main API</strong> (notes pp. 3–7, 13–15). None of them compiles on Hibernate 7.</li>
<li><strong>"Session = a physical connection"</strong> (p.7). A Session is a unit of work and <dfn data-g="persistence-context">persistence context</dfn> that borrows a JDBC connection underneath; it is never thread-safe.</li>
<li><strong>"Transaction is optional"</strong> (p.7). Hibernate's own guide says database transactions are never optional; in our run <code>flush()</code> without one threw <code>TransactionRequiredException</code>.</li>
<li><strong>A driver for one database and a configuration for another</strong> (pp. 1–3). The example never runs.</li>
<li><strong>"Switch databases by changing one property"</strong> (p.1). The dialect is auto-detected from the JDBC metadata, so that property is usually unnecessary, but native SQL, id strategies (IDENTITY vs SEQUENCE) and vendor functions stay database-specific.</li>
<li><strong>Renaming <code>javax.cache</code> to <code>jakarta.cache</code>.</strong> Only <code>javax.persistence</code> moved. JCache (<code>javax.cache</code>) and Hibernate's <code>hibernate.javax.cache.*</code> settings keep their names (lesson 12.7).</li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: why the notes' API vanished</span>
<p>Hibernate 7.0 (2025) moved to Jakarta Persistence 3.2 and removed the native methods that duplicated JPA ones. The 7.0 migration guide lists <code>save → persist</code>, <code>update → merge</code>, <code>saveOrUpdate → persist</code> or <code>merge</code>, <code>delete → remove</code>, <code>load → getReference</code> ("the same semantic"), and deprecates <code>get</code> in favour of <code>find</code>. Hibernate 6.4, the version in the notes' pom, reached end of life with 6.4.10 in August 2024; 6.6 and 7.2 are in limited support.</p></aside>
<details class="deeper"><summary>🔬 Go deeper: migrating a real codebase</summary><div>
<p><strong>Do it mechanically.</strong> Replace removed calls first (the compiler finds them all), then fix the behaviour changes the compiler cannot see: <code>merge</code> returns a copy, <code>refresh</code> and <code>lock</code> on detached entities now throw, and removing <code>SAVE_UPDATE</code> makes <code>persist</code> and flush throw <code>EntityExistsException</code> when a cascaded association points at a detached instance (7.0 migration guide).</p>
<p><strong>Tools.</strong> <span class="uncertain">OpenRewrite publishes a Hibernate 7 migration recipe (seen only in search results; not run here).</span> For XML mappings, Hibernate 7.4 adds a Maven <code>transformHbm</code> goal that converts <code>hbm.xml</code> to <code>mapping.xml</code>.</p>
<p><strong>What comes next.</strong> Jakarta Persistence 4.0 is under development (targeted at late 2026, Java 21+), and Hibernate 8.0 implements it; per its pre-release migration guide, <code>get</code> will throw instead of returning null. Pre-GA details may change.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"JPA or Hibernate?" Both: code against the JPA API and annotations; use Hibernate extensions deliberately, where they buy something (HQL features, <code>StatelessSession</code>, batch settings).</li>
<li>Senior: "Why did Hibernate remove <code>saveOrUpdate</code>?" To align with JPA. Re-attaching an arbitrary instance confused identity (which object is <em>the</em> managed one?). <code>merge</code> makes the copy explicit and returns it.</li>
<li>Senior: "We upgrade to Spring Boot 4 and the build breaks on <code>session.save</code>. Why, and what else should we test?" Boot 4 brings Hibernate 7. Beyond the compile errors, test merge/copy semantics, detached refresh/lock, and cascades onto detached instances.</li></ul></aside>`
    }
  ],
  takeaways: [
    'The impedance mismatch is about associations, inheritance, identity and navigation; an ORM maps them but you still own the SQL it produces.',
    'JPA is the specification (3.2), Hibernate the implementation (7.4), Spring Data JPA the repository layer (4.2, in Boot 4.2).',
    '<code>save/update/saveOrUpdate/delete/load</code> were removed in Hibernate 7.0 → <code>persist/merge/persist-or-merge/remove/getReference</code>; <code>get</code> → <code>find</code>.',
    'Legacy <code>org.hibernate.Criteria</code> was removed in 6.0; untyped <code>createQuery(String)</code> is deprecated.',
    'Use <code>inTransaction</code>/<code>fromTransaction</code> (or Spring\'s <code>@Transactional</code>) instead of hand-written try/finally plumbing.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Which statement best describes the relationship between Jakarta Persistence and Hibernate ORM?',
      choices: ['Jakarta Persistence is a specification; Hibernate ORM implements it and adds extensions', 'Hibernate ORM is a specification; Jakarta Persistence implements it', 'They are competing products with unrelated APIs', 'Jakarta Persistence is a Spring module that wraps Hibernate'], answer: 0,
      explain: '<p>JPA defines annotations, <code>EntityManager</code>, JPQL and Criteria. Hibernate implements them, and since 6.0 its <code>Session</code> extends <code>EntityManager</code>. Spring Data JPA sits on top of both.</p>' },
    { id: 'q2', type: 'fill', prompt: 'On Hibernate 7, which method replaces the notes’ <code>session.save(product)</code> for a new entity?',
      answer: 'persist', accept: ['persist()', 'session.persist', 'session.persist()', 'em.persist'],
      explain: '<p><code>persist</code> (void). The generated id is available on the entity afterwards. <code>save</code> was removed in 7.0 and no longer compiles.</p>' },
    { id: 'q3', type: 'tf', prompt: 'On Hibernate 7.4, <code>session.get(Product.class, 42L)</code> no longer compiles.', answer: false,
      explain: '<p>False. <code>get</code> still exists but is "deprecated, for removal"; javac printed <code>warning: [removal]</code>. Use the JPA-standard <code>find</code>.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'What replaces <code>session.load(Product.class, id)</code>, which returned an uninitialized proxy?',
      choices: ['<code>getReference(Product.class, id)</code>', '<code>find(Product.class, id)</code>', '<code>merge(Product.class, id)</code>', '<code>refresh(Product.class, id)</code>'], answer: 0,
      explain: '<p>The 7.0 migration guide says <code>load</code> was removed in favour of <code>getReference</code>, "which have the same semantic": a proxy, loaded on first access.</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>A team upgrades a service from Spring Boot 3.5 to 4.2. The build now fails in a DAO with <code>cannot find symbol: method saveOrUpdate(Customer)</code>. The DAO receives customers that are sometimes new and sometimes edited copies of existing rows.</p>',
      prompt: 'What is the correct replacement?',
      choices: ['<code>persist</code> for new customers, <code>merge</code> (using its return value) for existing ones', '<code>persist</code> for every customer', '<code>refresh</code> for existing customers, then <code>persist</code>', 'Pin Hibernate 5 in the pom'], answer: 0,
      explain: '<p>Boot 4 brings Hibernate 7, where <code>saveOrUpdate</code> is gone. The migration guide maps it to <code>persist</code> (transient) or <code>merge</code> (detached). <code>persist</code> on a detached instance throws <code>EntityExistsException</code>, and <code>refresh(detached)</code> throws <code>IllegalArgumentException</code>. Spring Framework 7 supports only Hibernate 7.x.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'You load product 42 inside a transaction, call <code>setPrice(…)</code>, and commit, with no other call. What does Hibernate do?',
      choices: ['Issues an UPDATE at commit, found by dirty checking', 'Nothing, because <code>update()</code> was not called', 'Throws, because the entity was not saved', 'Issues the UPDATE immediately when the setter runs'], answer: 0,
      explain: '<p>Managed entities are compared with their loaded snapshot at flush. Our log showed the SELECT, then <code>update Product set name=?,price=? where id=?</code> at commit.</p>' },
    { id: 'q7', type: 'tf', prompt: 'When moving to Hibernate 6+, the JCache setting <code>hibernate.javax.cache.provider</code> must be renamed to use <code>jakarta</code>.', answer: false,
      explain: '<p>False. Only <code>javax.persistence</code> became <code>jakarta.persistence</code>. JCache keeps the <code>javax.cache</code> package, and the Hibernate setting keeps its name.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'The notes claim you can switch databases "by changing a single configuration property". What is the most accurate correction?',
      choices: ['The dialect is auto-detected, but native SQL, id strategies and vendor functions still differ between databases', 'It is exactly right for any application', 'Hibernate cannot talk to more than one kind of database', 'You must rewrite all JPQL when switching'], answer: 0,
      explain: '<p>JPQL is translated per dialect, and the dialect comes from JDBC metadata. But anything written in native SQL, IDENTITY vs SEQUENCE choices, and database-specific functions are not portable.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Object-relational impedance mismatch: four symptoms?', back: 'Associations (FK on one side), inheritance (none in SQL), identity (== vs primary key), navigation (object graph vs joins).' },
    { id: 'f2', front: 'Current stack versions (Dec 2026)?', back: 'Jakarta Persistence 3.2; Hibernate ORM 7.4; Spring Data JPA 4.2; Spring Framework 7.1; Spring Boot 4.2 (manages Hibernate 7.4.15). JPA 4.0 / Hibernate 8.0 pre-GA.' },
    { id: 'f3', front: '<code>save</code> / <code>update</code> / <code>saveOrUpdate</code> in Hibernate 7?', back: 'Removed in 7.0 → <code>persist</code> / <code>merge</code> (use the return value) / <code>persist</code> or <code>merge</code>.' },
    { id: 'f4', front: '<code>delete</code> / <code>load</code> / <code>get</code> in Hibernate 7?', back: '<code>remove</code> / <code>getReference</code> (removed) / <code>find</code> (get is deprecated for removal).' },
    { id: 'f5', front: 'Legacy <code>org.hibernate.Criteria</code>?', back: 'Removed in Hibernate 6.0. Use the JPA <code>CriteriaBuilder</code> with the static metamodel.' },
    { id: 'f6', front: 'Modern way to run a unit of work with a native SessionFactory?', back: '<code>sf.inTransaction(s -&gt; …)</code> or <code>sf.fromTransaction(s -&gt; …)</code>: begin, commit or roll back, and close.' },
    { id: 'f7', front: 'Which <code>javax</code> names survive in a Hibernate 7 project?', back: '<code>javax.cache</code> (JCache) and <code>hibernate.javax.cache.*</code> settings. <code>javax.persistence</code> became <code>jakarta.persistence</code>.' },
    { id: 'f8', front: 'Session vs EntityManager since Hibernate 6?', back: '<code>Session</code> extends <code>EntityManager</code> (and <code>SessionFactory</code> extends <code>EntityManagerFactory</code>), so the JPA methods work on both.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Migrate this DAO</strong> to Hibernate 7. Keep the behaviour, and say what each call becomes.</p><pre><code class="language-java">public class CustomerDao {\n    Customer byId(Session s, long id)      { return s.get(Customer.class, id); }\n    Customer refTo(Session s, long id)     { return s.load(Customer.class, id); }\n    void add(Session s, Customer c)        { s.save(c); }\n    void edit(Session s, Customer c)       { s.update(c); }        // c came from a web form\n    void drop(Session s, Customer c)       { s.delete(c); }\n}</code></pre>',
      hint: '<p>Five calls, five replacements. Which of the replacements returns a different object from the one you pass in?</p>',
      solution: '<pre><code class="language-java">public class CustomerDao {\n    Customer byId(Session s, long id)      { return s.find(Customer.class, id); }\n    Customer refTo(Session s, long id)     { return s.getReference(Customer.class, id); }\n    void add(Session s, Customer c)        { s.persist(c); }\n    Customer edit(Session s, Customer c)   { return s.merge(c); }   // callers must use the result\n    void drop(Session s, Customer c)       { s.remove(s.contains(c) ? c : s.merge(c)); }\n}</code></pre><p><code>edit</code> now returns the managed copy. <code>drop</code> merges first because JPA rejects <code>remove</code> on a detached instance (lesson 12.3).</p>' },
    { id: 'e2',
      prompt: '<p><strong>Draw the stack.</strong> For a Spring Boot 4.2 service with <code>interface OrderRepository extends JpaRepository&lt;Order, Long&gt;</code>, list the layers a call to <code>orders.findById(7L)</code> passes through, from your code down to the database, and name the library that owns each.</p>',
      solution: '<ol><li>Your service → the <code>OrderRepository</code> proxy (Spring Data JPA 4.2, implementation <code>SimpleJpaRepository</code>).</li><li>→ <code>EntityManager.find</code> (Jakarta Persistence 3.2 API) implemented by a Hibernate <code>Session</code> (Hibernate ORM 7.4), inside a transaction managed by Spring (<code>JpaTransactionManager</code>, Spring Framework 7.1).</li><li>→ JDBC <code>PreparedStatement</code> from a HikariCP pooled connection → the JDBC driver → the database.</li></ol>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Hibernate_29Dec25.pdf', pages: '1–7', note: 'introduction, pom/cfg/client example, core interfaces; corrected' },
    { kind: 'web', title: 'Hibernate ORM 7.0 Migration Guide', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.0/migration-guide/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Hibernate ORM Releases', publisher: 'Hibernate', url: 'https://hibernate.org/orm/releases/', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Hibernate ORM 6.0 Migration Guide (legacy Criteria removed; hbm.xml deprecated)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/6.0/migration-guide/migration-guide.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Boot 4.2 Managed Dependency Coordinates', publisher: 'Spring', url: 'https://docs.spring.io/spring-boot/appendix/dependency-versions/coordinates.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework 7.1 Reference: Hibernate (Hibernate 7 only)', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/data-access/orm/hibernate.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Jakarta Persistence 3.2 Specification', publisher: 'Eclipse Foundation', url: 'https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Jakarta Persistence 4.0 (under development)', publisher: 'Eclipse Foundation', url: 'https://jakarta.ee/specifications/persistence/4.0/', retrieved: '2026-12-02' },
    { kind: 'web', title: 'hibernate-core versions (maven-metadata.xml)', publisher: 'Maven Central', url: 'https://repo1.maven.org/maven2/org/hibernate/orm/hibernate-core/maven-metadata.xml', retrieved: '2026-12-10' },
    { kind: 'note', title: 'Verified by running', note: 'g12a.l1.RaisePrice (JDBC vs find+setter) ran on Hibernate ORM 7.4.18.Final + PostgreSQL 17.11 (container) on Temurin 25.0.5.1, 2026-12-10. The notes’ legacy calls (legacy-src/LegacyCalls.java) were compiled with javac 25 against hibernate-core 7.4.18.Final; the compiler messages in the table are quoted from that run.' }
  ]
});
