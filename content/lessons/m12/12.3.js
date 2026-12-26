/* Lesson 12.3 — Persistence context & entity lifecycle: states, flush, dirty checking.
   Facts: Jakarta Persistence 3.2 spec §3.3, Hibernate ORM 7.4 User Guide §6–7, Hibernate 7.0 migration guide,
   Session Javadoc 7.4. Every SQL statement, exception and number below comes from SCRATCH/verify/g12a
   (g12a.l3.Lifecycle, g12a.l3.NativeSync) run with Hibernate ORM 7.4.18.Final + pgjdbc 42.7.15 against
   PostgreSQL 17.11 (disposable container) on Temurin 25.0.5.1, 2026-12-10. Both bootstraps were run:
   native (org.hibernate.cfg.Configuration) and JPA (Persistence.createEntityManagerFactory). */
LP.registerLesson({
  id: '12.3',
  title: 'Persistence context & entity lifecycle',
  objectives: [
    'Name the four entity states and, for each illegal operation, the exception Hibernate 7 actually throws.',
    'Predict when SQL runs: at flush, in ActionQueue order (inserts, updates, deletes), not in call order.',
    'Explain dirty checking and the identity guarantee, and why a query never reads from the persistence context first.',
    'State exactly when AUTO flush runs before JPQL and native SQL, and how the bootstrap changes the native-SQL rule.',
    'Use <code>merge</code> correctly: keep the returned copy, never the argument.'
  ],
  sections: [
    {
      id: 'context',
      title: 'The persistence context: a notebook with one page per row',
      html: `
<p>Picture a clerk with a notebook. When you ask for customer 7, the clerk copies the row onto a fresh page and hands you that page. Ask again and you get the <em>same</em> page, not a second copy.
You scribble on the page; the clerk notices the changes and, at the end of the day, writes them back to the filing cabinet in one go.
That notebook is the <dfn data-g="persistence-context">persistence context</dfn>. In Hibernate it is the <code>Session</code>; in JPA it is the <code>EntityManager</code>. Since Hibernate 6 a <code>Session</code> <em>is</em> an <code>EntityManager</code>, so the same object answers to both APIs.</p>
<p>Three promises come with it:</p>
<ul>
<li><strong>Identity.</strong> At most one managed instance per entity type and id per context, so two <code>find(Product.class, 1L)</code> calls return the <em>same</em> object (<code>a == b</code> is <code>true</code>, and only one SELECT runs).</li>
<li><strong><dfn data-g="dirty-checking">Dirty checking</dfn>.</strong> Hibernate keeps a snapshot of each loaded entity. At flush it compares the current fields with the snapshot and writes an UPDATE for anything that changed. There is no <code>save()</code> call to make.</li>
<li><strong>Write-behind.</strong> Changes queue up in memory and reach the database at <dfn data-g="flush">flush</dfn> time, which is what makes JDBC batching possible (lesson 12.2).</li>
</ul>
<p>A Session is a short unit of work, never thread-safe, and not a "physical connection" as the notes say (Hibernate p.7). It borrows a JDBC connection underneath and gives it back.
Database transactions are not optional either: in our run, <code>persist()</code> outside a transaction was accepted (it only queues), but <code>flush()</code> threw <code>jakarta.persistence.TransactionRequiredException: No active transaction</code>, so nothing could ever be written.</p>
<div class="callout"><span class="callout-title">Worked example: dirty checking with no save call</span>
<pre><code class="language-java">sessionFactory.inTransaction(session -&gt; {
    Product p = session.find(Product.class, id);          // SELECT ... where p1_0.id=?
    p.setPrice(p.getPrice().multiply(new BigDecimal("1.10")));
});                                                         // commit -&gt; flush -&gt; UPDATE</code></pre>
<p>The log, in order: one <code>select … from Product p1_0 where p1_0.id=?</code>, then at commit <code>update Product set name=?,price=?,sku=? where id=?</code>.
By default the UPDATE lists every column, not just the changed one. A second transaction that set the price to the <em>same</em> value issued no UPDATE at all: the snapshot comparison found nothing dirty.</p></div>`
    },
    {
      id: 'states',
      title: 'Four states, and the moves between them',
      html: `
<p>Every entity object is in one of four states relative to a given persistence context (Jakarta Persistence 3.2, §3.3):</p>
<div class="table-scroll"><table><thead><tr><th scope="col">State</th><th scope="col">In the context?</th><th scope="col">Has a database row?</th><th scope="col">How you get there</th></tr></thead><tbody>
<tr><td><dfn data-g="transient-entity">New (transient)</dfn></td><td>no</td><td>no</td><td><code>new Product(…)</code></td></tr>
<tr><td><dfn data-g="managed-entity">Managed</dfn></td><td>yes, tracked</td><td>yes, or an INSERT is queued</td><td><code>persist</code>, <code>find</code>, a query, the object returned by <code>merge</code></td></tr>
<tr><td><dfn data-g="detached-entity">Detached</dfn></td><td>no</td><td>yes (probably)</td><td>the context closed or was cleared, or <code>detach(e)</code></td></tr>
<tr><td><dfn data-g="removed-entity">Removed</dfn></td><td>yes, scheduled for DELETE</td><td>until flush</td><td><code>remove(e)</code> on a managed entity</td></tr>
</tbody></table></div>
<p>Two facts surprise people. First, <code>remove</code> does not delete anything yet: the entity stays in the context, marked for deletion, and the DELETE runs at flush. Calling <code>persist</code> on it again before the flush makes it managed again, and no DELETE runs (we checked: the row survived).
Second, <code>merge(e)</code> never attaches <code>e</code>. It copies <code>e</code>'s state onto a managed instance and <em>returns that instance</em>. Click through the states below, and try the red buttons to see the exception each wrong move throws.</p>`,
      widget: {
        type: 'statemachine',
        title: 'Entity lifecycle in Hibernate 7 / JPA 3.2',
        intro: '<p>Messages quote the exceptions from our runs on Hibernate 7.4.18. "JPA bootstrap" means <code>Persistence.createEntityManagerFactory</code> (Spring Boot builds its factory through JPA); "native bootstrap" means <code>new Configuration()…buildSessionFactory()</code>.</p>',
        initial: 'NEW',
        width: 640, height: 320,
        states: [
          { id: 'NEW', label: 'New (transient)', x: 90, y: 100, desc: 'a plain Java object; Hibernate does not know it' },
          { id: 'MANAGED', label: 'Managed', x: 320, y: 100, desc: 'tracked; changes are written at flush' },
          { id: 'DETACHED', label: 'Detached', x: 550, y: 100, desc: 'has an id, but no context tracks it' },
          { id: 'REMOVED', label: 'Removed', x: 320, y: 260, desc: 'still in the context; DELETE queued' },
          { id: 'GONE', label: 'Row deleted', x: 550, y: 260, desc: 'DELETE executed; the object is just data now' }
        ],
        transitions: [
          { from: 'NEW', to: 'MANAGED', label: 'persist(e)', note: 'The id is assigned now (with a sequence, from the pooled block). The INSERT is queued until flush, except with IDENTITY ids, which insert immediately (lesson 12.2).' },
          { from: 'MANAGED', to: 'MANAGED', label: 'change a field, then flush', note: 'Dirty checking compares the fields with the snapshot and emits <code>update Product set name=?,price=?,sku=? where id=?</code>. No save() needed.' },
          { from: 'MANAGED', to: 'DETACHED', label: 'detach(e) / clear() / close()', note: 'The context forgets the object. Later setter calls are not tracked and never reach the database on their own.' },
          { from: 'DETACHED', to: 'DETACHED', label: 'm = merge(e)', note: 'Hibernate ran a SELECT, copied e\'s state onto a managed instance m and returned it. In our run <code>m == e</code> was false, <code>contains(m)</code> true, <code>contains(e)</code> false. Keep using m; edits to e after the merge were ignored.' },
          { from: 'MANAGED', to: 'REMOVED', label: 'remove(e)', note: 'Nothing is deleted yet. <code>contains(e)</code> now returns false, but the entity is still held by the context with a DELETE queued.' },
          { from: 'REMOVED', to: 'MANAGED', label: 'persist(e) again', note: 'Legal (JPA §3.3.2): the entity becomes managed again and the queued DELETE is cancelled. Our run: contains(e) true, and the row still existed after commit.' },
          { from: 'REMOVED', to: 'GONE', label: 'flush / commit', note: '<code>delete from Product where id=?</code> runs. The Java object still exists and still holds its old field values.' }
        ],
        illegal: [
          { from: 'DETACHED', label: 'persist(e)', note: '<code>jakarta.persistence.EntityExistsException: Detached entity passed to persist: g12a.l3.Product</code>, caused by <code>org.hibernate.PersistentObjectException</code>. Same on both bootstraps. Use <code>merge</code>.' },
          { from: 'DETACHED', label: 'remove(e)', note: 'JPA bootstrap: <code>java.lang.IllegalArgumentException</code> wrapping <code>DetachedObjectException: Given entity is not associated with the persistence context</code>. Native bootstrap: no exception, the row was deleted (a documented Hibernate deviation from the spec). Portable code does <code>remove(em.merge(e))</code> or finds the entity first.' },
          { from: 'DETACHED', label: 'refresh(e)', note: '<code>java.lang.IllegalArgumentException</code> (cause <code>DetachedObjectException</code>) on both bootstraps. Since Hibernate 7.0 the old lenient behaviour and its setting <code>hibernate.allow_refresh_detached_entity</code> are gone.' },
          { from: 'DETACHED', label: '(notes) update(e) / saveOrUpdate(e) / lock(e)', note: 'Removed in Hibernate 7.0. <code>update</code> and <code>saveOrUpdate</code> do not compile ("cannot find symbol"), and locking a detached entity is no longer allowed. The 7.0 migration guide says to use merge().' },
          { from: 'NEW', label: '(notes) save(e)', note: 'Does not compile on Hibernate 7: <code>cannot find symbol: method save(Product)</code>. Use <code>persist(e)</code>, which returns void.' },
          { from: 'MANAGED', label: '(notes) delete(e)', note: 'Does not compile on Hibernate 7 (removed in 7.0). Use <code>remove(e)</code>, and remember the DELETE waits for flush.' },
          { from: 'REMOVED', label: 'merge(e)', note: 'The JPA spec (§3.3.4) says merging a removed entity throws <code>IllegalArgumentException</code> (or the commit fails). Not run here.' }
        ]
      }
    },
    {
      id: 'legacy-diagram',
      title: 'What the notes’ lifecycle diagram gets wrong',
      html: `
<p>The notes (Hibernate pp. 4–7, 15) teach the lifecycle with Hibernate 5's native methods and three lists that disagree with each other. Here is each claim next to what Hibernate 7.4 does.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: the notes' arrows vs Hibernate 7</span>
<div class="table-scroll"><table><thead><tr><th scope="col">Notes say</th><th scope="col">Hibernate 7.4 / JPA 3.2</th></tr></thead><tbody>
<tr><td>New → persistent via <code>save</code>, <code>saveOrUpdate</code>, <code>update</code>, <code>merge</code>, <code>lock</code> (p.4–5)</td><td>Only <code>persist</code>. <code>save/update/saveOrUpdate</code> were removed in 7.0. <code>merge</code> returns a managed copy and leaves the argument alone.</td></tr>
<tr><td>Detached → persistent via <code>save</code>, <code>saveOrUpdate</code>, <code>merge</code>, <code>lock</code> (diagram), or <code>refresh</code>, <code>load</code> (p.5, 7)</td><td>No way to re-attach the same instance. <code>merge</code> gives you a managed copy; <code>refresh(detached)</code> throws <code>IllegalArgumentException</code>; <code>load(Class, id)</code> was removed (use <code>getReference</code>).</td></tr>
<tr><td><code>delete()</code> "removes it from the session and the database" (p.5)</td><td><code>remove</code> marks it removed; the DELETE runs at flush.</td></tr>
<tr><td>Removed state described three ways (p.5, p.7, p.15)</td><td>One definition: still in the context, scheduled for deletion. <code>persist</code> brings it back.</td></tr>
<tr><td><code>persist</code> "ensures saved in a transaction boundary" (p.6)</td><td><code>persist</code> makes a new entity managed; on a detached one it throws <code>EntityExistsException</code>.</td></tr>
</tbody></table></div></aside>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: keeping the detached object after merge</span>
<pre><code class="language-java">Order draft = orderFromRequest();       // detached, id = 42
em.merge(draft);                        // return value ignored
draft.setStatus(Status.PAID);           // never written: draft is still detached
// fix
Order order = em.merge(draft);
order.setStatus(Status.PAID);           // managed: written at flush</code></pre>
<p>Spring Data's <code>save()</code> calls <code>merge</code> for entities that are not new, which is why you should always use the object <code>save()</code> returns (lesson 12.9).</p></aside>`
    },
    {
      id: 'flush',
      title: 'When SQL actually runs: flush, AUTO mode and the ActionQueue',
      html: `
<p>A flush pushes queued changes to the database. With the default <dfn data-g="flush-mode">flush mode</dfn> <code>AUTO</code>, Hibernate flushes:</p>
<ul>
<li>before a transaction commits;</li>
<li>before a JPQL/HQL query whose tables overlap the queued changes;</li>
<li>before native SQL, with a rule that depends on the bootstrap (next section).</li>
</ul>
<p>You can also call <code>flush()</code> yourself. <code>COMMIT</code> mode skips the query-time flushes; the JPA spec calls the effect on queries "unspecified". <code>MANUAL</code> (Hibernate-only) flushes only when you ask.</p>
<div class="callout"><span class="callout-title">Worked example: why a SELECT caused an INSERT</span>
<pre><code class="language-java">em.persist(new Product("PEN-2", "Pen 2", "2.00"));
em.createQuery("select count(c) from Category c", Long.class).getSingleResult();
em.createQuery("select count(p) from Product p", Long.class).getSingleResult();</code></pre>
<p>Log (both bootstraps):</p>
<pre><code class="language-sql">select count(c1_0.id) from Category c1_0                         -- no flush: no overlap
insert into Product (name,price,sku,id) values (?,?,?,?)        -- AUTO flush
select count(p1_0.id) from Product p1_0                          -- counts PEN-2: 2</code></pre>
<p>With <code>em.setFlushMode(FlushModeType.COMMIT)</code> the same Product count ran without the INSERT and returned 4 instead of 5: the pending row was invisible until commit.</p></div>
<h3>The order of statements is not the order of your calls</h3>
<p>At flush Hibernate drains its <dfn data-g="action-queue">ActionQueue</dfn> by kind: inserts, then updates, then collection changes, then deletes (the user guide lists orphan removals first). We called <code>remove(ORD-1)</code>, then <code>setName</code> on ORD-2, then <code>persist(ORD-3)</code>. The log showed:</p>
<pre><code class="language-sql">insert into Product (name,price,sku,id) values (?,?,?,?)
update Product set name=?,price=?,sku=? where id=?
delete from Product where id=?</code></pre>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: swapping a row with a unique key in one transaction</span>
<p><code>sku</code> is UNIQUE. Removing the old product and persisting a new one with the same sku looks safe, but the INSERT runs before the DELETE:</p>
<pre><code class="language-java">em.remove(em.find(Product.class, oldId));
em.persist(new Product("SKU-X", "New", "2.00"));
// commit: org.hibernate.exception.ConstraintViolationException: could not execute statement
//   [ERROR: duplicate key value violates unique constraint "product_sku_key"
//    Detail: Key (sku)=(SKU-X) already exists.]</code></pre>
<p>Through the JPA API the commit threw <code>jakarta.persistence.RollbackException</code> wrapping the same cause. The fix is one line: call <code>em.flush()</code> right after the remove. The log then shows the DELETE, and the INSERT at commit succeeds. Updating the existing row instead is often better still.</p></aside>`
    },
    {
      id: 'queries-and-native',
      title: 'Queries, the identity map and native SQL',
      html: `
<p>The notes claim the first-level cache is checked "before hitting the database" for a query (Hibernate p.19). That is true only for <code>find</code> and <code>getReference</code>. A JPQL, Criteria or native query <strong>always</strong> runs its SQL; Hibernate then matches each returned row to the managed instance with that id, if there is one, and <strong>keeps the in-memory state</strong>.</p>
<div class="callout"><span class="callout-title">Worked example: the query ran, but the price did not change</span>
<ol>
<li><code>a = em.find(Product.class, id)</code> loads price 1.93.</li>
<li>Another connection runs <code>update product set price = 9.99</code> and commits.</li>
<li><code>em.createQuery("select p from Product p where p.id = :id", Product.class)</code>: the SELECT runs and returns 9.99 from the database, yet the result is <code>== a</code> and its price is still <strong>1.93</strong>.</li>
<li><code>em.refresh(a)</code> runs the SELECT again and overwrites the state: <strong>9.99</strong>.</li>
</ol>
<p>This is the identity guarantee at work: one object per row per context, even if the row moved on. Hibernate 7.4 adds <code>CacheMode.REFRESH_SESSION</code> for queries that should overwrite the context.</p></div>
<h3>Native SQL and AUTO flush: the bootstrap matters</h3>
<p>Hibernate cannot parse arbitrary SQL to see which tables it touches. The two bootstraps resolve this differently, and we ran both (this was a must-check item, because the user guide's prose and its own example disagree):</p>
<div class="table-scroll"><table><thead><tr><th scope="col">After <code>persist(PEN-3)</code>, run…</th><th scope="col">JPA bootstrap</th><th scope="col">Native bootstrap</th></tr></thead><tbody>
<tr><td><code>select count(*) from product</code> (native)</td><td>flush first; count includes PEN-3</td><td><strong>no flush</strong>; count misses PEN-3</td></tr>
<tr><td><code>select count(*) from category</code> (native, unrelated table)</td><td>flush anyway</td><td>no flush</td></tr>
<tr><td>same product count with <code>.addSynchronizedEntityClass(Product.class)</code></td><td>(not needed)</td><td>flush first; count 1 → correct</td></tr>
</tbody></table></div>
<p>Rule of thumb: through the JPA <code>EntityManager</code> API, native SQL always triggers an AUTO flush. On a natively bootstrapped Session, register the tables (<code>addSynchronizedEntityClass</code>, <code>addSynchronizedQuerySpace</code>) or flush by hand.
<span class="uncertain">Spring Boot creates its factory through the JPA bootstrap, so it should get the JPA behaviour; we did not run a Spring app for this lesson.</span></p>
<h3>getReference: a proxy, and a late failure</h3>
<p><code>getReference(Product.class, id)</code> returned a <dfn data-g="entity-proxy">proxy</dfn> (class <code>Product$HibernateProxy</code>) without any SQL. The SELECT ran when we first called a getter. For an id that does not exist, the failure also came late, at that getter: <code>jakarta.persistence.EntityNotFoundException: No row with the given identifier exists for entity [g12a.l3.Product with id '999999']</code> (native bootstrap: <code>org.hibernate.ObjectNotFoundException</code> with the same message). Use it to set a foreign key without loading the parent (lesson 12.4).</p>
<details class="deeper"><summary>🔬 Go deeper: snapshots, enhancement and read-only work</summary><div>
<p><strong>Cost of dirty checking.</strong> Every managed entity carries a snapshot of its loaded state, and every flush walks all managed entities comparing fields. A context holding 100,000 entities is slow and memory-hungry; batch jobs call <code>flush()</code> and <code>clear()</code> every few hundred rows, or use a <code>StatelessSession</code> (lesson 12.11).</p>
<p><strong>Bytecode enhancement</strong> lets entities record their own changes, so flush can skip the field-by-field comparison. It is opt-in, through the Hibernate Maven or Gradle plugin.</p>
<p><strong>Read-only units of work.</strong> <code>session.setDefaultReadOnly(true)</code> or a read-only query hint stops Hibernate from keeping snapshots. Spring's <code>@Transactional(readOnly = true)</code> with Hibernate sets flush mode MANUAL and default read-only, which is why it reduces memory (lesson 12.10).</p>
<p><strong>The session after an exception.</strong> The Session Javadoc is blunt: after an exception, roll back and discard the session. Its state may no longer match the database.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why can a JPQL SELECT cause an INSERT?" AUTO flush: pending changes that touch the queried tables are flushed first so the query sees them.</li>
<li>"What does <code>merge</code> return, and why not just attach the argument?" A managed copy. The argument may be shared or stale, and a context can hold only one instance per id; copying keeps identity unambiguous. That reasoning is why Hibernate 7 removed <code>update</code>/<code>saveOrUpdate</code>.</li>
<li>Senior: "A unique-key swap works in tests but fails in production." Statement order at flush is inserts before deletes; tests that flush differently (or use a database without the constraint) hide it.</li>
<li>Senior: "Does a query read from the first-level cache?" No; it runs SQL, then resolves rows against the identity map, keeping in-memory state.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Four states: new, managed, detached, removed. A removed entity is still in the context until flush; <code>persist</code> brings it back.',
    '<code>merge(e)</code> returns a managed copy and leaves <code>e</code> detached. Always use the return value.',
    '<code>persist(detached)</code> → <code>EntityExistsException</code>; <code>refresh(detached)</code> → <code>IllegalArgumentException</code>; <code>remove(detached)</code> → <code>IllegalArgumentException</code> via JPA, silently deleted via a native bootstrap.',
    'Flush order is inserts → updates → deletes, regardless of call order. Flush manually after a remove when a unique key is reused.',
    'AUTO flush runs before commit and before overlapping JPQL. Native SQL always flushes through the JPA bootstrap, never through a native one unless you register a synchronization.',
    'Queries always run SQL; matching rows resolve to the managed instance, whose state is not overwritten (use <code>refresh</code>).'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'An <code>EntityManager</code> was closed, leaving <code>product</code> detached. In a new transaction you call <code>em.persist(product)</code>. What happens on Hibernate 7.4?',
      choices: ['<code>EntityExistsException</code>: "Detached entity passed to persist"', 'It is re-attached and an UPDATE runs at commit', 'A second row is inserted with a new id', 'Nothing; persist ignores detached entities'], answer: 0,
      explain: '<p>The JPA spec requires <code>EntityExistsException</code> (now or at flush). Hibernate 7.4.18 threw it at the call, with cause <code>org.hibernate.PersistentObjectException: Detached entity passed to persist</code>. Use <code>merge</code> for detached instances.</p>' },
    { id: 'q2', type: 'tf', prompt: 'After <code>Product m = em.merge(detached);</code>, the expression <code>em.contains(detached)</code> is <code>true</code>.', answer: false,
      explain: '<p>False. <code>merge</code> copies the state onto a managed instance and returns it. Our run printed <code>m == d2: false, contains(m)=true, contains(d2)=false</code>.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'In one transaction you call <code>remove(a)</code>, then change a field on managed entity <code>b</code>, then <code>persist(c)</code>. In which order does the SQL run at commit?',
      choices: ['INSERT, UPDATE, DELETE', 'DELETE, UPDATE, INSERT', 'In call order', 'UPDATE, INSERT, DELETE'], answer: 0,
      explain: '<p>The ActionQueue executes inserts, then updates, then deletes. Our log showed <code>insert</code>, <code>update</code>, <code>delete</code> after calls in the reverse order.</p>' },
    { id: 'q4', type: 'scenario', stem: '<p>A job replaces a product: it removes the row with sku <code>SKU-X</code> and persists a new product with the same sku, in one transaction. It passes on H2 in tests without the unique constraint, but fails in production with <code>duplicate key value violates unique constraint "product_sku_key"</code>.</p>',
      prompt: 'What is the smallest correct fix?',
      choices: ['Call <code>em.flush()</code> right after <code>remove</code>', 'Call <code>persist</code> before <code>remove</code>', 'Switch the id generator to IDENTITY', 'Set the flush mode to COMMIT'], answer: 0,
      explain: '<p>At flush the INSERT runs before the DELETE, so the old sku is still there. Flushing after the remove sends the DELETE first; in our run the INSERT then succeeded at commit. COMMIT mode does not change the order.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'You loaded product 1 (price 1.93). Another connection commits price 9.99. You now run the JPQL query <code>select p from Product p where p.id = 1</code> in the same context. What do you get?',
      choices: ['The same instance, still showing 1.93', 'A new instance showing 9.99', 'The same instance, updated to 9.99', 'No SQL runs; the cached instance is returned'], answer: 0,
      explain: '<p>The SELECT runs (queries never skip the database), but the row resolves to the already-managed instance and its state is kept. Our run printed <code>query result == a: true, price seen = 1.93</code>. <code>refresh(a)</code> then showed 9.99.</p>' },
    { id: 'q6', type: 'tf', prompt: 'With a natively bootstrapped Hibernate 7.4 Session in AUTO flush mode, a pending <code>persist</code> is flushed before <code>createNativeQuery("select count(*) from product")</code>.', answer: false,
      explain: '<p>False. In our native-bootstrap run the count missed the pending row; only <code>addSynchronizedEntityClass(Product.class)</code> made Hibernate flush first. Through the JPA bootstrap the same query did flush, even for an unrelated table.</p>' },
    { id: 'q7', type: 'fill', prompt: 'Which JPA <code>EntityManager</code> method takes a detached entity and returns a managed copy of it?',
      answer: 'merge', accept: ['merge()', 'em.merge', 'em.merge()', 'session.merge'],
      explain: '<p><code>merge</code>. Hibernate 7 removed <code>update</code> and <code>saveOrUpdate</code>; the 7.0 migration guide points to <code>merge</code> for detached instances.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'Through the JPA bootstrap, what does <code>em.remove(detachedProduct)</code> do on Hibernate 7.4?',
      choices: ['Throws <code>IllegalArgumentException</code>', 'Deletes the row at commit', 'Throws <code>EntityExistsException</code>', 'Re-attaches the entity as managed'], answer: 0,
      explain: '<p>JPA requires <code>IllegalArgumentException</code>, and that is what we got (cause <code>DetachedObjectException: Given entity is not associated with the persistence context</code>). A natively bootstrapped Session was lenient and deleted the row, a Hibernate deviation you should not rely on.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'You call <code>persist(p)</code> on a new entity with a SEQUENCE id, then <code>p.setPrice(…)</code>, then commit. What SQL runs at commit?',
      choices: ['An INSERT, then an UPDATE', 'One INSERT with the new price', 'One UPDATE', 'Nothing: the change was made after persist'], answer: 0,
      explain: '<p>The insert action captures the state at <code>persist</code> time; dirty checking at flush then sees the change against that state. Our log: <code>insert into Product …</code> followed by <code>update Product set name=?,price=?,sku=? where id=?</code>. Set fields before persisting to save a statement.</p>' },
    { id: 'q10', type: 'scenario', stem: '<p>A controller receives an <code>Order</code> as JSON (so it is detached), calls <code>orderRepository.save(order)</code>, then sets <code>order.setStatus(PAID)</code> on the same variable inside the same <code>@Transactional</code> method. The status never changes in the database.</p>',
      prompt: 'Why?',
      choices: ['<code>save</code> merged the detached object and returned a different, managed copy; the code changed the detached one', 'Spring Data never writes changes made after save', 'The status field needs <code>@Column(updatable = true)</code>', 'Dirty checking is off inside <code>@Transactional</code>'], answer: 0,
      explain: '<p>For an entity with an id, Spring Data\'s <code>save</code> calls <code>merge</code>, which returns the managed copy. Changes to the original detached object are not tracked. Write <code>order = repo.save(order);</code>.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'The four entity states?', back: 'New (transient), managed, detached, removed. Removed = still in the context, DELETE queued until flush.' },
    { id: 'f2', front: 'What does <code>merge(e)</code> return?', back: 'A managed instance carrying e\'s state (loaded with a SELECT if needed). e itself stays detached.' },
    { id: 'f3', front: '<code>persist(detached)</code> on Hibernate 7?', back: '<code>EntityExistsException</code>, cause <code>PersistentObjectException: Detached entity passed to persist</code>.' },
    { id: 'f4', front: '<code>refresh(detached)</code> and <code>remove(detached)</code>?', back: 'refresh: <code>IllegalArgumentException</code> always (since 7.0). remove: <code>IllegalArgumentException</code> via JPA bootstrap; the native bootstrap deletes anyway.' },
    { id: 'f5', front: 'When does AUTO flush run?', back: 'Before commit; before JPQL/HQL that overlaps pending changes; before native SQL (always via JPA bootstrap, only with a registered synchronization via native bootstrap).' },
    { id: 'f6', front: 'Flush (ActionQueue) order?', back: 'Inserts → updates → collection changes → deletes (orphan removals first). Not call order.' },
    { id: 'f7', front: 'Does a JPQL query check the first-level cache first?', back: 'No. It runs SQL, then resolves rows to already-managed instances without overwriting their state.' },
    { id: 'f8', front: 'Dirty checking in one line?', back: 'At flush, compare each managed entity with its loaded snapshot and UPDATE what changed. No save() call is needed.' },
    { id: 'f9', front: 'Notes\' <code>save/update/saveOrUpdate/delete/load</code> on Hibernate 7?', back: 'Removed in 7.0 → <code>persist</code>, <code>merge</code>, <code>persist</code>/<code>merge</code>, <code>remove</code>, <code>getReference</code>.' },
    { id: 'f10', front: 'getReference on a missing id?', back: 'Returns a proxy with no SQL; the first getter runs the SELECT and throws <code>EntityNotFoundException</code> (JPA) / <code>ObjectNotFoundException</code> (native).' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Predict the SQL log.</strong> Product uses a SEQUENCE id with allocation size 50; one product (id 1) already exists. Write the statements, in order, that this unit of work produces:</p><pre><code class="language-java">em.getTransaction().begin();\nProduct a = em.find(Product.class, 1L);\nProduct b = em.find(Product.class, 1L);\nProduct n = new Product("PEN-2", "Pen 2", "2.00");\nem.persist(n);\nlong count = em.createQuery("select count(p) from Product p", Long.class).getSingleResult();\na.setName("Pencil");\nem.remove(n);\nem.getTransaction().commit();</code></pre>',
      hint: '<p>How many SELECTs do two finds cost? Does the count query overlap the pending insert? What happens to an entity that was inserted and then removed?</p>',
      solution: '<ol><li><code>select … from Product p1_0 where p1_0.id=?</code> once (b is the same instance, from the identity map).</li><li><code>select nextval(\'Product_SEQ\')</code> at persist, if this context has not fetched a block yet.</li><li><code>insert into Product …</code>: AUTO flush, because the count query reads Product.</li><li><code>select count(p1_0.id) from Product p1_0</code> → 2.</li><li>At commit: <code>update Product set name=?,price=?,sku=? where id=?</code> for a, then <code>delete from Product where id=?</code> for n (updates before deletes).</li></ol><p>The individual pieces were checked in our runs (sections A–D and L of <code>g12a.l3.Lifecycle</code>).</p>' },
    { id: 'e2',
      prompt: '<p><strong>Fix the merge bug.</strong> Find and fix both problems:</p><pre><code class="language-java">@Transactional\npublic void rename(ProductDto dto) {\n    Product p = new Product(dto.sku(), dto.name(), dto.price());\n    p.setId(dto.id());                  // an existing row\n    em.persist(p);                       // "save" it\n    p.setName(p.getName().trim());\n}</code></pre>',
      solution: '<p>1) <code>persist</code> on an object with an existing id is treated as detached and throws <code>EntityExistsException</code> (Detached entity passed to persist). 2) Even with merge, the code would edit the wrong object afterwards. Fix: <code>Product p = em.find(Product.class, dto.id()); p.setName(dto.name().trim());</code> (dirty checking writes it), or <code>Product m = em.merge(p); m.setName(m.getName().trim());</code>. Loading first is usually clearer and avoids overwriting columns the DTO does not carry.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Hibernate_29Dec25.pdf', pages: '4–7, 15, 19', note: 'lifecycle states, transition lists and diagram, first-level cache; corrected' },
    { kind: 'web', title: 'Jakarta Persistence 3.2 Specification, §3.3 Entity instance lifecycle', publisher: 'Eclipse Foundation', url: 'https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Hibernate ORM 7.4 User Guide: §7 Flushing (AUTO flush on native SQL query)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.4/userguide/html_single/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Hibernate ORM 7.0 Migration Guide (save/update/saveOrUpdate/delete/load removed; refreshing/locking detached entities)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.0/migration-guide/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Session (Hibernate ORM 7.4 Javadoc)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.4/javadocs/org/hibernate/Session.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Hibernate ORM 7.4 What’s New (CacheMode.REFRESH_SESSION)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.4/whats-new/', retrieved: '2026-12-10' },
    { kind: 'note', title: 'Verified by running', note: 'Every statement, exception message and count was produced by g12a.l3.Lifecycle (native and JPA bootstraps) and g12a.l3.NativeSync with Hibernate ORM 7.4.18.Final and pgjdbc 42.7.15 against PostgreSQL 17.11 (disposable container), on Eclipse Temurin 25.0.5.1, 2026-12-10. The legacy calls were compiled with javac 25 against hibernate-core 7.4.18.' }
  ]
});
