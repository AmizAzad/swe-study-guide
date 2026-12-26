/* Lesson 12.10 — Spring transactions: @Transactional internals, propagation, isolation, rollback rules, self-invocation.
   Facts: Spring Framework 7.1 reference (declarative transactions, propagation, rollback rules, programmatic
   transactions, transaction-bound events), Propagation / JpaTransactionManager / TransactionalEventListener javadoc,
   spring-tx 7.1.0 and spring-orm 7.1.0 source (AbstractPlatformTransactionManager, JpaTransactionManager).
   Every outcome below comes from real runs of Spring Boot 4.2.0 (spring-tx/orm 7.1.0) / Hibernate 7.4.15.Final /
   PostgreSQL 17.11 on Temurin 25.0.5.1 (2026-12-10): 2 x 2,520 propagation combinations plus targeted experiments. */
LP.registerLesson({
  id: '12.10',
  title: 'Spring transactions: @Transactional in depth',
  objectives: [
    'Explain how the transactional proxy begins, joins, commits and rolls back transactions, and why self-invocation bypasses it.',
    'Predict the outcome of every propagation mode, including <code>UnexpectedRollbackException</code>.',
    'Apply the rollback rules for unchecked and checked exceptions, and change them with <code>rollbackFor</code>/<code>noRollbackFor</code>.',
    'Know where isolation, <code>readOnly</code> and <code>timeout</code> take effect, and what they actually do with JPA.',
    'Avoid REQUIRES_NEW pool deadlocks and lost writes in after-commit listeners; use <code>TransactionTemplate</code> when annotations do not fit.'
  ],
  sections: [
    {
      id: 'proxy',
      title: 'What @Transactional really does',
      html: `
<p>The notes give Spring's transaction support one sentence (Spring p9) and mention transaction management as an example of AOP (p21). The AOP part is the key: <code>@Transactional</code> works through a proxy.
When Spring creates a bean with a <code>@Transactional</code> method, it hands other beans a <dfn data-g="dynamic-proxy">proxy</dfn> instead of the bean itself. Each call through the proxy runs roughly this (simplified from Spring's <code>TransactionAspectSupport</code>):</p>
<pre><code class="language-java">TransactionStatus status = txManager.getTransaction(definition); // begin, join, suspend... per propagation
try {
    result = target.method(args);                                // your code
} catch (Throwable ex) {
    if (rule.rollbackOn(ex)) txManager.rollback(status);         // by default: RuntimeException or Error
    else txManager.commit(status);                               // checked exception: commit!
    throw ex;
}
txManager.commit(status);
return result;</code></pre>
<p>With Spring Data JPA, the transaction manager is a <code>JpaTransactionManager</code>. "Begin" opens an <code>EntityManager</code>, takes a JDBC connection and starts a database transaction; that is a <dfn data-g="physical-transaction">physical transaction</dfn>.
Each annotated method call is a <em>logical</em> transaction scope. Several logical scopes can share one physical transaction, and the outermost one decides when it commits.</p>
<p>Two consequences follow directly from "it is a proxy":</p>
<ul><li><strong>Only calls that go through the proxy are transactional.</strong> A method calling another method of the same object with <code>this.other()</code> does not pass through the proxy: <dfn data-g="self-invocation">self-invocation</dfn>.</li>
<li><strong>Only methods the proxy can override are transactional.</strong> Spring Boot uses class-based (CGLIB) proxies. We checked with <code>TransactionSynchronizationManager.isActualTransactionActive()</code>: a <code>public</code>, <code>protected</code> or package-private <code>@Transactional</code> method called from another bean ran in a transaction. A <code>public final</code> one did not, and inside it the injected repository field was <code>null</code>, because the call ran on the proxy object itself.</li></ul>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: public methods only</span>
<p>Before Spring Framework 6.0, class-based proxies applied <code>@Transactional</code> only to <code>public</code> methods. Since 6.0, <code>protected</code> and package-private methods work too (as we saw). Interface-based proxies still need public interface methods, and <code>private</code> methods can never be intercepted.</p></aside>`
    },
    {
      id: 'propagation',
      title: 'Propagation: join, start new, suspend or refuse',
      html: `
<p><dfn data-g="transaction-propagation">Propagation</dfn> decides what a transactional method does when it is called. The answer depends on whether a physical transaction already exists:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Propagation</th><th scope="col">A transaction exists</th><th scope="col">No transaction</th></tr></thead>
<tbody><tr><td><code>REQUIRED</code> (default)</td><td>Join it</td><td>Begin one</td></tr>
<tr><td><code>REQUIRES_NEW</code></td><td>Suspend it, begin a second one (second connection)</td><td>Begin one</td></tr>
<tr><td><code>NESTED</code></td><td>Savepoint in the same transaction (needs support, see below)</td><td>Begin one</td></tr>
<tr><td><code>SUPPORTS</code></td><td>Join it</td><td>Run without one</td></tr>
<tr><td><code>MANDATORY</code></td><td>Join it</td><td>Throw <code>IllegalTransactionStateException</code></td></tr>
<tr><td><code>NOT_SUPPORTED</code></td><td>Suspend it, run without one</td><td>Run without one</td></tr>
<tr><td><code>NEVER</code></td><td>Throw <code>IllegalTransactionStateException</code></td><td>Run without one</td></tr></tbody></table></div>
<p>The rule that surprises people concerns failure inside a <em>joined</em> transaction. A participating method cannot roll back on its own: the transaction belongs to the outermost scope.
So when an exception leaves it, Spring marks the whole transaction <dfn data-g="rollback-only">rollback-only</dfn>. If the outer method then catches the exception and returns normally, its commit turns into a rollback, and the caller gets an <dfn data-g="unexpected-rollback-exception">UnexpectedRollbackException</dfn>.</p>
<div class="callout"><span class="callout-title">Worked example: the swallowed exception</span>
<pre><code class="language-java">@Service class OrderService {
    @Transactional
    public void place(OrderCmd cmd) {
        orders.saveAndFlush(new Order(cmd));
        try {
            inventory.reserve(cmd);             // @Transactional (REQUIRED), throws OutOfStock (unchecked)
        } catch (OutOfStock e) {
            log.warn("will retry later");       // swallowed
        }
    }                                           // commit... ?
}</code></pre>
<p>Our runs (outer and inner each insert a row with <code>saveAndFlush</code>):</p>
<ul><li>inner <strong>REQUIRED</strong>: the DEBUG log shows "Participating transaction failed - marking existing transaction as rollback-only", then "Initiating transaction commit". The caller received <code>UnexpectedRollbackException</code> ("Transaction silently rolled back because it has been marked as rollback-only"), and <strong>no rows</strong> were committed.</li>
<li>inner <strong>REQUIRES_NEW</strong>: "Suspending current transaction, creating new transaction", the inner transaction rolled back, "Resuming suspended transaction", the outer committed. Result: only the <strong>outer</strong> row, no exception.</li>
<li>inner <strong>REQUIRES_NEW</strong>, but the <em>outer</em> method throws afterwards: the inner row survived and the outer row was rolled back. That is the audit-log pattern.</li></ul></div>
<p>Step through these and any other combination below. The simulator's model reproduces all 5,040 recorded runs (rows, exception and the transaction manager's log sequence), with the default connection pool and with a pool of one.</p>`,
      widget: { type: 'sim', name: 'propagation' }
    },
    {
      id: 'nested',
      title: 'NESTED and JPA: it does not work',
      html: `
<p><code>NESTED</code> is meant to run the inner method inside the outer transaction with a JDBC savepoint, so a failure rolls back only to that savepoint. With <code>JpaTransactionManager</code> (what Spring Boot configures for Spring Data JPA) and Hibernate, we never got a savepoint:</p>
<ul><li>By default, <code>JpaTransactionManager.isNestedTransactionAllowed()</code> is <code>false</code>, and a NESTED call inside a transaction threw <code>NestedTransactionNotSupportedException</code>: "Transaction manager does not allow nested transactions by default - specify 'nestedTransactionAllowed' property with value 'true'".</li>
<li>With the flag set to <code>true</code>, Spring logged "Creating nested transaction", then threw <code>NestedTransactionNotSupportedException</code>: "JpaDialect does not support savepoints - check your JPA provider's capabilities". Spring's <code>HibernateJpaDialect</code> provides no savepoint manager.</li></ul>
<p>In both cases the inner method's body never ran. The <code>JpaTransactionManager</code> javadoc adds a warning that applies even where savepoints exist: they "just apply to the JDBC Connection, not to the JPA EntityManager and its cached entity objects", and JPA itself does not support nested transactions.
If you need a partial rollback with JPA, use <code>REQUIRES_NEW</code> (a separate transaction), or restructure the work. NESTED savepoints are a JDBC (<code>DataSourceTransactionManager</code>) feature; we did not run that setup.</p>`
    },
    {
      id: 'rules',
      title: 'Rollback rules, isolation, readOnly and timeout',
      html: `
<h3>Rollback rules</h3>
<p>The default <dfn data-g="rollback-rule">rollback rule</dfn>: an unchecked exception (<code>RuntimeException</code>) or an <code>Error</code> rolls back; a checked exception <strong>commits</strong>. Measured, each method inserting one row and then throwing:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Method</th><th scope="col">Throws</th><th scope="col">Row committed?</th></tr></thead>
<tbody><tr><td><code>@Transactional</code></td><td>checked <code>CheckedFailure</code></td><td><strong>yes</strong></td></tr>
<tr><td><code>@Transactional(rollbackFor = Exception.class)</code></td><td>checked <code>CheckedFailure</code></td><td>no</td></tr>
<tr><td><code>@Transactional(noRollbackFor = RuntimeFailure.class)</code></td><td>unchecked <code>RuntimeFailure</code></td><td><strong>yes</strong></td></tr></tbody></table></div>
<p>Since Spring Framework 6.2 you can change the default for the whole application with <code>@EnableTransactionManagement(rollbackOn = RollbackOn.ALL_EXCEPTIONS)</code> (the <code>RollbackOn</code> enum is present in spring-tx 7.1.0; we did not run that setting).
One more trap from the recorded runs: if a joined transaction was already marked rollback-only and the outer method then throws a <em>checked</em> exception, Spring tries to commit, and the caller receives <code>UnexpectedRollbackException</code> instead of the checked exception (Spring logs "Application exception overridden by commit exception").</p>
<h3>Isolation, readOnly and timeout apply only where a transaction begins</h3>
<p>These attributes configure a new physical transaction. A method that <em>joins</em> one inherits whatever the outer method chose, silently:</p>
<ul><li><code>@Transactional</code> on PostgreSQL ran at <code>read committed</code> (the database default). <code>isolation = SERIALIZABLE</code> ran at <code>serializable</code>.
A REQUIRED inner method asking for <code>REPEATABLE_READ</code> joined and saw <code>serializable</code>. With <code>JpaTransactionManager.setValidateExistingTransaction(true)</code> the same call threw <code>IllegalTransactionStateException</code> ("... specifies isolation level which is incompatible with existing transaction: ISOLATION_SERIALIZABLE").</li>
<li><code>timeout = 1</code> (seconds): a 2-second <code>pg_sleep</code> through <code>JdbcTemplate</code> was cancelled after about 1 s with <code>QueryTimeoutException</code>; through the <code>EntityManager</code> it failed with a Hibernate <code>QueryTimeoutException</code>.
Sleeping 1.5 s in Java and then flushing failed with "Transaction timeout expired". The timeout is checked when statements run; it does not interrupt Java code.</li></ul>
<h3>What readOnly does with JPA</h3>
<p>Inside <code>@Transactional(readOnly = true)</code> we found Hibernate's flush mode set to <code>MANUAL</code>, the session's default read-only flag on, the JDBC connection read-only, and PostgreSQL reporting <code>transaction_read_only = on</code>. In practice:</p>
<ul><li>Changing a loaded entity is <strong>silently not saved</strong>: no flush, no dirty check, no error. The row kept its value.</li>
<li>An actual write statement fails in the database. Even <code>save()</code> of a new entity failed early, because getting its id needs <code>nextval()</code>: "cannot execute nextval() in a read-only transaction".</li>
<li>A REQUIRED writer called from a readOnly method joins the read-only transaction and fails the same way.</li></ul>
<p>So <code>readOnly</code> is a useful optimization (no snapshots kept for dirty checking) and, on PostgreSQL, a real guard. A common style is <code>@Transactional(readOnly = true)</code> on the service class with a plain <code>@Transactional</code> on each write method.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes with rollback and attributes</span><ul>
<li>Expecting a checked exception (<code>IOException</code>, your own <code>BusinessException extends Exception</code>) to roll back.</li>
<li>Catching an exception from a REQUIRED call and continuing, then being surprised by <code>UnexpectedRollbackException</code>.</li>
<li>Putting <code>isolation</code> or <code>timeout</code> on an inner method and believing it applies.</li>
<li>Making slow HTTP calls inside a transaction: the connection is held the whole time.</li></ul></aside>`
    },
    {
      id: 'self-invocation',
      title: 'Self-invocation, pool deadlocks and after-commit writes',
      html: `
<h3>Self-invocation</h3>
<p>When <code>outer()</code> calls <code>this.inner()</code>, the annotation on <code>inner()</code> is ignored. In the recorded runs, a REQUIRES_NEW inner method called through <code>this</code> simply ran inside the outer transaction; with the outer method catching its exception, both rows committed together.
With no transaction on the outer method, the self-invoked "REQUIRES_NEW" method had none either, so each repository call committed on its own and the inner row stayed after its exception.</p>
<pre><code class="language-java">// Broken: the annotation on record() is ignored when called as this.record(...)
@Service class OrderService {
    @Transactional public void place(Order o) { orders.save(o); this.record(o.getId()); }
    @Transactional(propagation = Propagation.REQUIRES_NEW) public void record(Long id) { ... }
}

// Fixed: move it to another bean, so the call goes through that bean's proxy
@Service class AuditService {
    @Transactional(propagation = Propagation.REQUIRES_NEW) public void record(Long id) { ... }
}</code></pre>
<p>Other fixes: inject the bean into itself lazily (<code>@Lazy</code> self-reference), use <code>TransactionTemplate</code> for that part, or switch to AspectJ weaving. Moving the method is usually the clearest.</p>
<h3>REQUIRES_NEW can deadlock the connection pool</h3>
<p>REQUIRES_NEW keeps the suspended transaction's connection and takes a second one. If every connection is held by a request that is waiting for its second one, nobody can proceed: a pool <dfn data-g="deadlock">deadlock</dfn>.
With HikariCP <code>maximum-pool-size=1</code>, an order method calling a REQUIRES_NEW audit method waited for the connection timeout (3 s in our run: the call returned after 3,273 ms) and failed with <code>CannotCreateTransactionException</code> ("Could not open JPA EntityManager for transaction"). Nothing was committed.
Calling a repository from a NOT_SUPPORTED method inside a transaction needs a second connection too. Size the pool above the number of threads that can each hold two connections at once, or avoid REQUIRES_NEW on hot paths. Pick "Pool of 1 connection" in the simulator to see it.</p>
<h3>Writing in an AFTER_COMMIT listener</h3>
<p><code>@TransactionalEventListener</code> runs after the transaction completes (AFTER_COMMIT by default). The Spring javadoc warns that data access there still "participates" in the finished transaction and will not be committed. We measured it: a listener calling <code>repo.save(...)</code> or even <code>repo.saveAndFlush(...)</code> wrote <strong>nothing</strong>, with no error. Only a call to a <code>REQUIRES_NEW</code> method stored its row.</p>`
    },
    {
      id: 'programmatic',
      title: 'TransactionTemplate: transactions in code',
      html: `
<p>When one method needs two transactions, or the boundary depends on runtime data, use <dfn data-g="transaction-template">TransactionTemplate</dfn>. It is thread-safe and holds the settings; the callback runs inside a transaction:</p>
<pre><code class="language-java">TransactionTemplate tt = new TransactionTemplate(txManager);
String label = tt.execute(status -&gt; repo.saveAndFlush(new Row("template")).label);   // committed

tt.execute(status -&gt; {
    repo.saveAndFlush(new Row("template-rb"));
    status.setRollbackOnly();                   // rolled back, no exception
    return null;
});

TransactionTemplate ro = new TransactionTemplate(txManager);
ro.setReadOnly(true);
ro.setIsolationLevel(TransactionDefinition.ISOLATION_REPEATABLE_READ);
ro.setTimeout(5);                               // ran at "repeatable read", read-only = on</code></pre>
<p>All three behaved as the comments say in our runs. A <code>REQUIRES_NEW</code> template inside an outer template that then called <code>setRollbackOnly()</code> kept only the inner (audit) row.</p>
<div class="callout"><span class="callout-title">Worked example: reading the transaction log</span>
<p>Set <code>logging.level.org.springframework.orm.jpa.JpaTransactionManager=debug</code> to see the transaction manager's decisions. A REQUIRED outer method calling a REQUIRES_NEW inner method that fails, caught by the outer method, logged these key lines (package names shortened; detail lines omitted):</p>
<pre><code class="language-bash">Creating new transaction with name [OuterService.outerREQUIRED]: PROPAGATION_REQUIRED,ISOLATION_DEFAULT
Participating in existing transaction                     # outer's saveAndFlush
Suspending current transaction, creating new transaction with name [InnerService.innerREQUIRES_NEW]
Participating in existing transaction                     # inner's saveAndFlush
Initiating transaction rollback                           # inner, RuntimeFailure
Resuming suspended transaction after completion of inner transaction
Initiating transaction commit                             # outer</code></pre></div>
<details class="deeper"><summary>🔬 Go deeper: why JPA "commits" a rollback-only transaction, and other switches</summary><div>
<p><strong>Commit, then UnexpectedRollbackException.</strong> <code>AbstractPlatformTransactionManager.commit</code> normally checks the global rollback-only flag and rolls back early. <code>JpaTransactionManager</code> overrides <code>shouldCommitOnGlobalRollbackOnly()</code> to return <code>true</code>, so it logs "Initiating transaction commit" and lets the JPA commit roll back; Spring then throws <code>UnexpectedRollbackException</code> because the flag was set. That is why the log never says "Global transaction is marked as rollback-only".</p>
<p><strong>globalRollbackOnParticipationFailure</strong> (default <code>true</code>) is what makes a failing participant mark the whole transaction rollback-only. Setting it to <code>false</code> lets the outermost scope decide, at the cost of possibly committing partial work.</p>
<p><strong>Empty scopes.</strong> SUPPORTS, NOT_SUPPORTED and NEVER without a transaction run in an "empty" scope: synchronization is active but there is no database transaction. Repository calls there start and commit their own transactions, and a later exception has nothing to roll back (the log says "Should roll back transaction but cannot - no transaction available").</p>
<p><strong>Events and the outbox.</strong> If an event must not be lost when the process crashes after commit, an after-commit listener is not enough; write an outbox row in the same transaction (lesson 16.3).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why did my transaction roll back when I caught the exception?" The inner REQUIRED method joined the transaction and marked it rollback-only; catching the exception does not clear the mark. Use REQUIRES_NEW for independent work, or let the exception propagate.</li>
<li>"Why can REQUIRES_NEW deadlock the pool?" Each such call holds its suspended connection and needs a second one. With pool size ≤ concurrent callers, every thread can be waiting for a connection held by another.</li>
<li>Senior: "NESTED vs REQUIRES_NEW?" NESTED is a savepoint in the same physical transaction (inner work commits only if the outer does); REQUIRES_NEW is an independent transaction on a second connection (inner work commits even if the outer later fails). With JpaTransactionManager and Hibernate, NESTED is not available at all: we got <code>NestedTransactionNotSupportedException</code>.</li></ul></aside>`
    }
  ],
  takeaways: [
    '<code>@Transactional</code> is a proxy: only calls that enter through it are transactional. <code>this.method()</code>, <code>private</code> and <code>final</code> methods bypass it.',
    'REQUIRED joins; a failing participant marks the whole transaction rollback-only, and the outer commit then throws <code>UnexpectedRollbackException</code>.',
    'REQUIRES_NEW suspends the outer transaction and uses a second connection: independent commit, but a pool-deadlock risk.',
    'With JpaTransactionManager + Hibernate, NESTED throws <code>NestedTransactionNotSupportedException</code>, with or without <code>nestedTransactionAllowed</code>.',
    'Default rollback: unchecked exceptions and errors only. Checked exceptions commit unless you add <code>rollbackFor</code>.',
    'Isolation, timeout and readOnly apply only where a transaction begins. readOnly makes JPA skip flushing (changes silently not saved) and, on PostgreSQL, rejects writes.'
  ],
  quiz: [
    { id: 'q1', type: 'scenario', stem: '<p><code>OrderService.place()</code> is <code>@Transactional</code>. It saves an order, then calls <code>inventory.reserve()</code> (<code>@Transactional</code>, default propagation), which throws <code>OutOfStockException extends RuntimeException</code>. <code>place()</code> catches it, logs a warning and returns.</p>',
      prompt: 'What does the caller of <code>place()</code> see, and is the order saved?',
      choices: ['<code>UnexpectedRollbackException</code>; nothing is saved', 'Normal return; the order is saved', 'Normal return; nothing is saved', '<code>OutOfStockException</code>; the order is saved'], answer: 0,
      explain: '<p>reserve() joined the transaction and marked it rollback-only when the exception left it. place() swallowed the exception, but the commit became a rollback and Spring threw <code>UnexpectedRollbackException</code>. We measured exactly this: no rows.</p>' },
    { id: 'q2', type: 'mcq', prompt: 'Same as above, but <code>reserve()</code> uses <code>Propagation.REQUIRES_NEW</code>. Each method inserts one row before anything fails. What is committed?',
      choices: ['Only the outer (order) row', 'Both rows', 'Only the inner row', 'Nothing'], answer: 0,
      explain: '<p>reserve() ran in its own physical transaction, which rolled back. The outer transaction was only suspended, not marked, so it committed. We measured "outer" only, and no exception.</p>' },
    { id: 'q3', type: 'tf', prompt: 'By default, a <code>@Transactional</code> method that throws a checked exception rolls back its transaction.', answer: false,
      explain: '<p>False. Only <code>RuntimeException</code> and <code>Error</code> roll back by default. Our method that inserted a row and threw a checked exception committed the row. Add <code>rollbackFor = Exception.class</code> to change it.</p>' },
    { id: 'q4', type: 'fill', prompt: 'A transaction was marked rollback-only by a participant, and the outermost method returned normally. Which Spring exception does its caller receive? (class name)',
      answer: 'UnexpectedRollbackException', accept: ['org.springframework.transaction.UnexpectedRollbackException'],
      explain: '<p><code>UnexpectedRollbackException</code>: "Transaction silently rolled back because it has been marked as rollback-only".</p>' },
    { id: 'q5', type: 'mcq', prompt: '<code>OrderService.place()</code> (<code>@Transactional</code>) calls <code>this.record()</code>, which is annotated <code>@Transactional(propagation = REQUIRES_NEW)</code>. What happens?',
      choices: ['record() runs inside place()\'s transaction; no new transaction starts', 'record() starts a second transaction', 'Spring throws <code>IllegalTransactionStateException</code>', 'record() runs with no transaction at all'], answer: 0,
      explain: '<p>The call does not go through the proxy, so the annotation on record() is ignored: it is plain code inside the current transaction. Move record() to another bean.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'With Spring Boot\'s default <code>JpaTransactionManager</code> and Hibernate, an inner method marked <code>Propagation.NESTED</code> is called inside an existing transaction. What happens?',
      choices: ['<code>NestedTransactionNotSupportedException</code> is thrown, and the inner body does not run', 'A JDBC savepoint is created', 'A second physical transaction starts', 'It silently joins the outer transaction'], answer: 0,
      explain: '<p>By default nested transactions are not allowed. Even with <code>nestedTransactionAllowed = true</code>, Hibernate\'s JPA dialect offers no savepoint support, so we got "JpaDialect does not support savepoints".</p>' },
    { id: 'q7', type: 'mcq', prompt: 'Inside <code>@Transactional(readOnly = true)</code>, code loads an entity and changes one of its fields. What happens at the end of the method?',
      choices: ['Nothing is written, and no error is raised', 'The change is written by dirty checking', 'Spring throws <code>IllegalTransactionStateException</code>', 'PostgreSQL rejects the UPDATE with an error'], answer: 0,
      explain: '<p>readOnly sets Hibernate\'s flush mode to MANUAL and marks the session read-only, so no UPDATE is ever generated. We measured the row unchanged and no exception. An explicit write statement, by contrast, would be rejected by PostgreSQL.</p>' },
    { id: 'q8', type: 'tf', prompt: 'An inner <code>@Transactional(isolation = REPEATABLE_READ)</code> method called from a <code>SERIALIZABLE</code> transaction runs at SERIALIZABLE, without any warning, by default.', answer: true,
      explain: '<p>True. It joins the existing transaction, which keeps its isolation. Only with <code>validateExistingTransaction = true</code> does Spring throw <code>IllegalTransactionStateException</code> instead.</p>' },
    { id: 'q9', type: 'scenario', stem: '<p>Every failed order should still leave an audit row. Today, <code>AuditService.record()</code> is <code>@Transactional</code> (default propagation) and is called by <code>OrderService.place()</code>; when place() later throws a runtime exception, the audit row disappears too.</p>',
      prompt: 'What is the fix?',
      choices: ['Make <code>AuditService.record()</code> <code>REQUIRES_NEW</code> (it is already in another bean)', 'Make it <code>SUPPORTS</code>', 'Make it <code>MANDATORY</code>', 'Catch the exception in place() and return normally'], answer: 0,
      explain: '<p>REQUIRES_NEW commits the audit row in its own transaction before place() fails; we measured the inner row surviving the outer rollback. It must be called through another bean\'s proxy (not <code>this</code>), and remember the second connection.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'An <code>@TransactionalEventListener</code> (default AFTER_COMMIT phase) calls <code>repo.saveAndFlush(new AuditRow(...))</code>. What ends up in the database?',
      choices: ['Nothing, and no error is raised', 'The audit row, committed with the original transaction', 'The audit row, in its own transaction', 'An exception rolls back the original transaction'], answer: 0,
      explain: '<p>After commit, the transaction resources are still bound, so the save participates in a transaction that has already committed and is never committed itself. We measured no row. Calling a <code>REQUIRES_NEW</code> method from the listener stored it.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'How does <code>@Transactional</code> work?', back: 'A proxy around the bean: getTransaction (per propagation) → your method → commit, or rollback if the exception matches the rollback rule.' },
    { id: 'f2', front: 'Which calls are not transactional?', back: 'Self-invocation (<code>this.m()</code>), <code>private</code> and <code>final</code> methods. Since 6.0, protected and package-private methods work with class proxies.' },
    { id: 'f3', front: 'REQUIRED vs REQUIRES_NEW?', back: 'REQUIRED joins the current transaction (or begins one). REQUIRES_NEW suspends it and begins an independent one on a second connection.' },
    { id: 'f4', front: 'SUPPORTS, MANDATORY, NOT_SUPPORTED, NEVER?', back: 'SUPPORTS: join or run without. MANDATORY: join or throw. NOT_SUPPORTED: suspend and run without. NEVER: throw if one exists.' },
    { id: 'f5', front: 'When do you get <code>UnexpectedRollbackException</code>?', back: 'A participant marked the transaction rollback-only, and the outermost scope still tried to commit (for example after catching the exception).' },
    { id: 'f6', front: 'NESTED with JpaTransactionManager + Hibernate?', back: '<code>NestedTransactionNotSupportedException</code>: not allowed by default, and with the flag on, "JpaDialect does not support savepoints".' },
    { id: 'f7', front: 'Default rollback rule?', back: 'RuntimeException and Error roll back; checked exceptions commit. Change with rollbackFor / noRollbackFor, or globally with rollbackOn = ALL_EXCEPTIONS (6.2+).' },
    { id: 'f8', front: 'Where do isolation, timeout and readOnly apply?', back: 'Only where a new transaction begins. Joining methods inherit silently, unless validateExistingTransaction is on.' },
    { id: 'f9', front: 'What does readOnly do with JPA on PostgreSQL?', back: 'Flush mode MANUAL, read-only session, read-only connection: entity changes are not saved; write statements are rejected by the database.' },
    { id: 'f10', front: 'Why can REQUIRES_NEW deadlock?', back: 'Each call holds the suspended connection and needs another. If all pooled connections are held by such callers, they all wait (we got CannotCreateTransactionException after the pool timeout).' },
    { id: 'f11', front: 'Writes in an AFTER_COMMIT listener?', back: 'Lost silently unless they run in a REQUIRES_NEW transaction.' },
    { id: 'f12', front: 'TransactionTemplate: when?', back: 'Programmatic boundaries: several transactions in one method, runtime decisions, or avoiding self-invocation. <code>status.setRollbackOnly()</code> rolls back without an exception.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Propagation puzzles.</strong> The caller has no transaction. <code>outer()</code> saves an "outer" row with <code>saveAndFlush</code>, then calls <code>inner()</code> on another bean, which saves an "inner" row. For each case give the committed rows and what the caller sees.</p><ol><li>outer: no @Transactional; inner: REQUIRED, throws a RuntimeException; outer does not catch.</li><li>outer: REQUIRED; inner: REQUIRED, throws a checked exception; outer does not catch.</li><li>outer: REQUIRED; inner: REQUIRES_NEW, succeeds; then outer throws a RuntimeException.</li><li>outer: REQUIRED; inner: NOT_SUPPORTED, throws a RuntimeException; outer does not catch.</li><li>outer: REQUIRED; inner: SUPPORTS, throws a RuntimeException; outer catches it.</li><li>outer: REQUIRED; inner: NEVER; outer does not catch.</li></ol>',
      hint: '<p>Outside a transaction, each <code>saveAndFlush</code> commits on its own. Under NOT_SUPPORTED the outer transaction is suspended.</p>',
      solution: '<ol><li>Rows: <strong>outer</strong> (it committed in the repository\'s own transaction); caller: <code>RuntimeFailure</code>. inner\'s transaction rolled back.</li><li>Rows: <strong>inner, outer</strong>; caller: the checked exception. Checked exceptions commit.</li><li>Rows: <strong>inner</strong>; caller: <code>RuntimeFailure</code>. The independent inner transaction had already committed.</li><li>Rows: <strong>inner</strong>; caller: <code>RuntimeFailure</code>. inner ran without a transaction, so its save committed by itself; the outer transaction was resumed and rolled back.</li><li>Rows: <strong>none</strong>; caller: <code>UnexpectedRollbackException</code>. SUPPORTS joined and marked the transaction rollback-only.</li><li>Rows: <strong>none</strong>; caller: <code>IllegalTransactionStateException</code> (inner body never ran; the exception rolled back outer).</li></ol><p>All six are recorded runs (Spring Boot 4.2.0); load them in the simulator to step through.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Fix the self-invocation.</strong> <code>ReportService.generateAll()</code> loops over 100 report ids and calls <code>this.generate(id)</code>, annotated <code>@Transactional(propagation = REQUIRES_NEW)</code>, so that one failing report does not undo the others. In production, one failure rolls back everything. Explain why and give two fixes.</p>',
      solution: '<p><code>this.generate(id)</code> bypasses the proxy, so the annotation is ignored: all 100 run in <code>generateAll()</code>\'s transaction (or none at all, if it has none), and one exception affects them all. Fix 1: move <code>generate</code> to a separate <code>ReportGenerator</code> bean and call it through the injected proxy; catch the exception per report in the loop. Fix 2: keep one class and use a <code>TransactionTemplate</code> with <code>PROPAGATION_REQUIRES_NEW</code> around each report. Either way, keep <code>generateAll()</code> itself non-transactional, so you do not hold one connection for the loop and need a second per report.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Spring_29Dec25.pdf', pages: '8–9, 21', note: 'transactions module in one sentence; transaction management as an AOP example; extended' },
    { kind: 'web', title: 'Spring Framework 7.1 Reference: Using @Transactional', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework 7.1 Reference: Transaction Propagation', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework 7.1 Reference: Rolling Back a Declarative Transaction', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework 7.1 Reference: Programmatic Transaction Management', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/data-access/transaction/programmatic.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JpaTransactionManager (Javadoc): nested transactions and savepoints', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/orm/jpa/JpaTransactionManager.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'TransactionalEventListener (Javadoc)', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/event/TransactionalEventListener.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'spring-tx 7.1.0 and spring-orm 7.1.0 sources (AbstractPlatformTransactionManager, JpaTransactionManager)', publisher: 'Maven Central', url: 'https://repo1.maven.org/maven2/org/springframework/spring-tx/7.1.0/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'HibernateJpaDialect.java (read-only and isolation handling)', publisher: 'spring-projects/spring-framework', url: 'https://github.com/spring-projects/spring-framework/blob/main/spring-orm/src/main/java/org/springframework/orm/jpa/vendor/HibernateJpaDialect.java', retrieved: '2026-12-02' },
    { kind: 'web', title: 'The best way to use the Spring Transactional annotation', publisher: 'Vlad Mihalcea', url: 'https://vladmihalcea.com/spring-transactional-annotation/', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'All propagation outcomes (2,520 combinations, with the default pool and with a pool of 1), log lines, rollback-rule results, isolation/timeout/readOnly behaviour, method-visibility checks, NESTED exceptions, the REQUIRES_NEW pool timeout, after-commit listener writes and TransactionTemplate results were produced with Spring Boot 4.2.0 (spring-tx/orm 7.1.0), Hibernate 7.4.15.Final and PostgreSQL 17.11 on Temurin 25.0.5.1, 2026-12-10.' }
  ]
});
