/* Lesson 12.8 — Concurrency control: @Version optimistic locking, pessimistic lock modes.
   Facts: Jakarta Persistence 3.2 spec (version types, lock modes, TransactionRequiredException),
   Hibernate ORM 7.4 User Guide (locking) and 7.0 migration guide (LockOptions), PostgreSQL 17 docs
   (row-level locks), Spring Framework 7.1 resilience docs (@Retryable).
   Every SQL statement, exception chain, timing and balance below comes from real runs of Spring Boot 4.2.0 /
   Hibernate 7.4.15.Final / PostgreSQL 17.11 on Temurin 25.0.5.1 (2026-12-10). */
LP.registerLesson({
  id: '12.8',
  title: 'Concurrency control: optimistic & pessimistic locking',
  objectives: [
    'Add optimistic locking with <code>@Version</code>, read the SQL it produces, and handle the conflict exception.',
    'Retry a failed optimistic update correctly: in a new transaction, outside the failed one.',
    'Choose a pessimistic lock mode, and predict its SQL, blocking behaviour and timeout on PostgreSQL.',
    'Use NOWAIT and SKIP LOCKED from JPA and Spring Data.',
    'Pick optimistic or pessimistic locking for a given workload.'
  ],
  sections: [
    {
      id: 'lost-update',
      title: 'The lost update, in JPA',
      html: `
<p>Two people withdraw from the same account at the same moment. Both read a balance of 100. A takes 30 and writes 70. B takes 50 from <em>its</em> copy and writes 50.
A's withdrawal has vanished. This is the lost update from lesson 10.6, and JPA does nothing to stop it by default: each transaction simply writes the values it holds.</p>
<p>We reproduced it with two <code>EntityManager</code>s on PostgreSQL 17 (default READ COMMITTED isolation). Hibernate's UPDATE for an entity without a version column is:</p>
<pre><code class="language-sql">update account set balance=?,owner=? where id=?</code></pre>
<p>Both commits succeeded and the row ended at <strong>balance = 50</strong>. Nothing failed, so nobody noticed.</p>
<p>There are two classic defences. <dfn data-g="optimistic-locking">Optimistic locking</dfn> lets both read, then makes the second writer fail when it tries to overwrite a change it never saw.
<dfn data-g="pessimistic-locking">Pessimistic locking</dfn> locks the row at read time, so the second reader waits. The notes (Java p52) describe the optimistic read-modify-validate-commit cycle in general terms; this lesson shows what it looks like in JPA, with the SQL.</p>`
    },
    {
      id: 'optimistic',
      title: 'Optimistic locking with @Version',
      html: `
<p>Add one field. JPA calls it the <dfn data-g="version-attribute">version attribute</dfn>:</p>
<pre><code class="language-java">@Entity
public class Account {
    @Id Long id;
    String owner;
    int balance;
    @Version Long version;      // int/Integer, short, long/Long, java.sql.Timestamp; JPA 3.2 adds LocalDateTime and Instant
}</code></pre>
<p>Now every UPDATE carries the version it read, and bumps it:</p>
<pre><code class="language-sql">update account set balance=?,owner=?,version=? where id=? and version=?</code></pre>
<p>If another transaction changed the row in between, the version no longer matches, the UPDATE touches 0 rows, and Hibernate turns that into an exception. The row is never silently overwritten.</p>
<div class="callout"><span class="callout-title">Worked example: the same race with @Version</span>
<p>Account 1 starts at balance 100, version 1. Step through the run below.</p>
<ul><li>Raw JPA (two <code>EntityManager</code>s): B's commit failed with <code>jakarta.persistence.RollbackException</code>, caused by <code>jakarta.persistence.OptimisticLockException</code>, caused by Hibernate's <code>StaleObjectStateException</code>. The message: "Unexpected row count (expected row count 1 but was 0)".</li>
<li>Through Spring (<code>TransactionTemplate</code> and a repository): the caller got <code>org.springframework.orm.ObjectOptimisticLockingFailureException</code>, Spring's translation (see <dfn data-g="exception-translation">exception translation</dfn>), with the same Hibernate cause.</li>
<li>The row kept A's write: balance 70, version 2. Retrying B in a <strong>new</strong> transaction read 70 and wrote <strong>20</strong>, version 3.</li></ul></div>`,
      widget: {
        type: 'tableviz',
        title: 'Two users, one row: without and with @Version',
        intro: '<p>Each frame shows the database row and what each transaction holds. Statements are the ones Hibernate 7.4 sent to PostgreSQL 17.</p>',
        frames: [
          { caption: 'Start. One row; both users are about to withdraw (A: 30, B: 50). This first run maps the entity WITHOUT @Version.',
            tables: [ { title: 'account (database)', columns: ['id', 'balance', 'version'], rows: [[1, 100, 1]] },
                      { title: 'Transactions', columns: ['tx', 'has read', 'next'], rows: [['A', '—', 'find(1)'], ['B', '—', 'find(1)']] } ] },
          { caption: 'A and B both run find(1) and hold balance 100 in their persistence contexts.',
            tables: [ { title: 'account (database)', columns: ['id', 'balance', 'version'], rows: [[1, 100, 1]] },
                      { title: 'Transactions', columns: ['tx', 'has read', 'next'], rows: [['A', 'balance 100', 'set 70, commit'], ['B', 'balance 100', 'set 50, commit']] } ] },
          { caption: 'A commits: update account set balance=?,owner=? where id=?  — 1 row.',
            tables: [ { title: 'account (database)', columns: ['id', 'balance', 'version'], rows: [[1, 70, 1]], mark: { cells: { '0,1': 'add' } } },
                      { title: 'Transactions', columns: ['tx', 'has read', 'next'], rows: [['A', 'committed', '—'], ['B', 'balance 100 (stale)', 'set 50, commit']], mark: { rows: { 1: 'warn' } } } ] },
          { caption: 'B commits the same statement with 50. It succeeds: A\'s withdrawal is lost and nobody is told. Final balance 50 (measured).',
            tables: [ { title: 'account (database)', columns: ['id', 'balance', 'version'], rows: [[1, 50, 1]], mark: { cells: { '0,1': 'del' } } },
                      { title: 'Transactions', columns: ['tx', 'has read', 'next'], rows: [['A', 'committed', '—'], ['B', 'committed', '—']] } ] },
          { caption: 'Same race, entity WITH @Version. Both read balance 100, version 1.',
            tables: [ { title: 'account (database)', columns: ['id', 'balance', 'version'], rows: [[1, 100, 1]] },
                      { title: 'Transactions', columns: ['tx', 'has read', 'next'], rows: [['A', 'balance 100, version 1', 'set 70, commit'], ['B', 'balance 100, version 1', 'set 50, commit']] } ] },
          { caption: 'A commits: update account set balance=?,owner=?,version=? where id=? and version=?  with version 1 → 1 row; version becomes 2.',
            tables: [ { title: 'account (database)', columns: ['id', 'balance', 'version'], rows: [[1, 70, 2]], mark: { cells: { '0,1': 'add', '0,2': 'add' } } },
                      { title: 'Transactions', columns: ['tx', 'has read', 'next'], rows: [['A', 'committed', '—'], ['B', 'balance 100, version 1 (stale)', 'set 50, commit']], mark: { rows: { 1: 'warn' } } } ] },
          { caption: 'B commits: the same UPDATE with "and version=1" matches 0 rows. Hibernate throws; JPA reports OptimisticLockException (Spring: ObjectOptimisticLockingFailureException). B is rolled back; the row is untouched.',
            tables: [ { title: 'account (database)', columns: ['id', 'balance', 'version'], rows: [[1, 70, 2]], mark: { rows: { 0: 'match' } } },
                      { title: 'Transactions', columns: ['tx', 'has read', 'next'], rows: [['A', 'committed', '—'], ['B', 'rolled back: OptimisticLockException', 'retry in a NEW transaction']], mark: { rows: { 1: 'del' } } } ] },
          { caption: 'B retries in a new transaction: reads balance 70, version 2, writes 20. Final row: balance 20, version 3 (measured).',
            tables: [ { title: 'account (database)', columns: ['id', 'balance', 'version'], rows: [[1, 20, 3]], mark: { cells: { '0,1': 'add', '0,2': 'add' } } },
                      { title: 'Transactions', columns: ['tx', 'has read', 'next'], rows: [['A', 'committed', '—'], ['B (retry)', 'committed', '—']] } ] }
        ]
      }
    },
    {
      id: 'retry',
      title: 'Handling the conflict: retry outside the transaction',
      html: `
<p>An optimistic failure is normal, expected behaviour, so plan the response. For a background job, retry. For a user editing a form, show "someone else changed this record" and let them decide.</p>
<p>A retry must start a <strong>new transaction</strong> that reads the row again. The failed one is finished: it is rolled back, and its persistence context still holds the stale entity, which the Hibernate Session javadoc says must be discarded after an exception.
So the retry belongs <em>outside</em> the transactional method. Spring Framework 7 has this built in:</p>
<pre><code class="language-java">@Configuration
@EnableResilientMethods
class ResilienceConfig {}

@Service
class AccountService {
    @Retryable(includes = ObjectOptimisticLockingFailureException.class, maxRetries = 3, delay = 50)
    @Transactional
    public int withdraw(long id, int amount) {
        Account a = repo.findById(id).orElseThrow();
        a.setBalance(a.getBalance() - amount);
        return a.getBalance();
    }
}</code></pre>
<div class="callout"><span class="callout-title">Worked example: one conflict, one retry</span>
<p>We made a second transaction take 10 from the same account between the first attempt's read and its commit. The first attempt failed at commit with <code>ObjectOptimisticLockingFailureException</code>; the retry read 90 and wrote 60. Result: 2 attempts, balance 60, version 3.
The Spring 7.1 documentation states that retry advice is always applied outside <code>@Transactional</code>, whatever order you configure, so each attempt starts a fresh transaction. Putting the retry in a separate facade bean gave the same result.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: catching the exception inside the transaction and "trying again"</span>
<p>The conflict is detected at flush or commit, often after your method body has returned, so a <code>try/catch</code> inside the method usually never sees it. Even when it does, the transaction is already doomed and the entity in memory is stale. Retry around the whole transaction, and make the retried work idempotent.</p></aside>
<p><strong>Bulk updates skip the version.</strong> A JPQL bulk <code>update Account a set a.balance = a.balance + 1</code> left the version at 1. Hibernate's <code>update versioned Account a set ...</code> raised it to 2. Without <code>versioned</code>, a bulk update can be silently overwritten by an entity holding an older version, or overwrite it.</p>
<p><strong>Explicit optimistic modes.</strong> <code>LockModeType.OPTIMISTIC</code> made Hibernate re-read the version at commit (<code>select version as version_ from account where id=?</code>) even though nothing changed; <code>OPTIMISTIC_FORCE_INCREMENT</code> issued <code>update account set version=? where id=? and version=?</code>, bumping it. Force-increment is useful on an aggregate root when only its children changed.</p>`
    },
    {
      id: 'pessimistic',
      title: 'Pessimistic locking: lock at read time',
      html: `
<p>Pessimistic locking asks the database to lock the row while you read it. Other transactions that want a conflicting lock wait until you commit or roll back. In JPA you pass a <code>LockModeType</code>; in Spring Data you annotate the query method:</p>
<pre><code class="language-java">public interface AccountRepository extends JpaRepository&lt;Account, Long&gt; {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Account a where a.id = :id")
    Optional&lt;Account&gt; findForUpdate(@Param("id") Long id);
}

// plain JPA 3.2
Account a = em.find(Account.class, id, LockModeType.PESSIMISTIC_WRITE, Timeout.ms(2000));</code></pre>
<p>Here is the SQL each mode produced on PostgreSQL 17, from <code>em.find(Account.class, 1L, mode)</code>:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">LockModeType</th><th scope="col">SQL suffix (measured)</th><th scope="col">Effect</th></tr></thead>
<tbody><tr><td><code>PESSIMISTIC_READ</code></td><td><code>for share of a1_0</code></td><td>Shared lock: others can read-lock, nobody can update</td></tr>
<tr><td><code>PESSIMISTIC_WRITE</code></td><td><code>for no key update of a1_0</code></td><td>Exclusive for updates; still allows foreign-key checks</td></tr>
<tr><td><code>PESSIMISTIC_FORCE_INCREMENT</code></td><td><code>for no key update of a1_0</code>, then <code>update account set version=?</code></td><td>Write lock plus a version bump</td></tr>
<tr><td>+ lock timeout 0</td><td><code>... nowait</code></td><td>Fail at once if the row is locked</td></tr>
<tr><td>+ lock timeout -2</td><td><code>... skip locked</code></td><td>Leave locked rows out of the result</td></tr></tbody></table></div>
<p>Note that on PostgreSQL, Hibernate 7.4 renders PESSIMISTIC_WRITE as <code>FOR NO KEY UPDATE</code>, not <code>FOR UPDATE</code>. According to the PostgreSQL documentation, <code>FOR NO KEY UPDATE</code> blocks other updates and locking reads, but not <code>FOR KEY SHARE</code>, the lock that foreign-key checks take. So inserting a child row that references the account does not wait. Other databases get other SQL; the JPA mode is the portable part.</p>
<div class="callout"><span class="callout-title">Worked example: B waits for A</span>
<p>Transaction A ran <code>findForUpdate(1)</code>, held the lock for 1.5 s, and withdrew 30. Transaction B started its own <code>findForUpdate(1)</code> during that time. B's SELECT returned after <strong>1,524 ms</strong>, and it read <strong>70</strong>, A's committed value. It withdrew 50: final balance <strong>20</strong>, with no exception and no retry. The cost was B's waiting time and a held connection.</p></div>
<h3>Don't wait forever: timeouts, NOWAIT and SKIP LOCKED</h3>
<p>A <dfn data-g="lock-timeout">lock timeout</dfn> bounds the wait. <code>Timeout.ms(2000)</code> (JPA 3.2) did not change the SELECT; Hibernate first ran <code>set local lock_timeout = 2000</code> on PostgreSQL, then the locking SELECT, then restored the previous value. We saw this only in the server's statement log.</p>
<p>A timeout of 0 means NOWAIT. With A holding the lock, a Spring Data method annotated <code>@QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "0"))</code> failed after 38 ms with <code>org.springframework.dao.CannotAcquireLockException</code> (Hibernate's cause: <code>LockTimeoutException</code>; PostgreSQL: "could not obtain lock on row in relation "account"").</p>
<p>A timeout of -2 means <dfn data-g="skip-locked">SKIP LOCKED</dfn>. With row 1 locked by A, <code>select a from Account a order by a.id limit 3</code> with that hint returned ids <strong>[2, 3, 4]</strong>. That is how several workers can take different jobs from one queue table without blocking each other (lesson 10.7).</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes with pessimistic locks</span><ul>
<li><strong>Locking outside a transaction.</strong> A lock lasts until the transaction ends, so JPA requires one. <code>em.find(Account.class, 1L, PESSIMISTIC_WRITE)</code> without a transaction threw <code>TransactionRequiredException: No active transaction</code>.</li>
<li><strong>Holding a lock across user think-time.</strong> Never lock a row when a form opens and unlock on submit. Use optimistic locking with the version in the form instead.</li>
<li><strong>No timeout.</strong> Without one, a waiting transaction holds its connection for as long as the lock holder takes, and the pool drains.</li>
<li><strong>Locking rows in different orders</strong> in different code paths, which invites <dfn data-g="deadlock">deadlock</dfn>. Lock in a fixed order, such as by id.</li></ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: LockOptions and lock(detached)</span>
<p>Hibernate 7.0 deprecated <code>LockOptions</code> in favour of passing <code>LockMode</code>, <code>Timeout</code> and <code>PessimisticLockScope</code> options to <code>find</code>, <code>refresh</code> and <code>lock</code>.
It also stopped allowing <code>lock()</code> on a detached entity, which older code used to reattach objects; use <code>merge</code> (lesson 12.3). Spring Data's <code>@Lock</code> is unchanged.</p></aside>`
    },
    {
      id: 'choosing',
      title: 'Optimistic or pessimistic?',
      html: `
<p>Optimistic locking costs nothing until a conflict happens, then costs a failed transaction and a retry. Pessimistic locking costs a lock and possibly a wait on every access, but never fails for a conflict.
So the deciding question is how often the same row is contended, and whether anybody waits between reading and writing.</p>`,
      widget: {
        type: 'decision',
        title: 'Which concurrency control fits?',
        start: 'q1',
        nodes: {
          q1: { q: 'Is there human think-time between reading the data and saving it (an edit form, a wizard)?', options: [ { label: 'Yes', result: 'form' }, { label: 'No, read and write happen in one request or job', next: 'q2' } ] },
          q2: { q: 'Do many transactions update the same few rows at the same moment (a hot counter, a seat map, stock of a bestseller)?', options: [ { label: 'Rarely', result: 'optimistic' }, { label: 'Often', next: 'q3' } ] },
          q3: { q: 'Does each worker need one specific row, or just any free row (a job queue)?', options: [ { label: 'Any free row', result: 'skip' }, { label: 'That specific row', next: 'q4' } ] },
          q4: { q: 'Can the caller afford to wait a little for the row?', options: [ { label: 'Yes, briefly', result: 'pessimistic' }, { label: 'No, fail fast and tell the caller', result: 'nowait' } ] }
        },
        results: {
          form: { title: 'Optimistic locking, version in the API', html: '<p>Send the version (or an ETag) to the client with the data; send it back on save. A mismatch becomes HTTP 409 or 412, and the user sees the other change (lesson 14.3). Never hold a database lock across think-time.</p>' },
          optimistic: { title: '@Version plus a retry', html: '<p>Conflicts are rare, so let both proceed and let the loser retry in a new transaction (<code>@Retryable</code> on <code>ObjectOptimisticLockingFailureException</code>). No locks, no waiting.</p>' },
          skip: { title: 'PESSIMISTIC_WRITE with SKIP LOCKED', html: '<p>Each worker locks the rows it takes and skips the ones others hold (lock timeout -2). No blocking and no double processing.</p>' },
          pessimistic: { title: 'PESSIMISTIC_WRITE with a timeout', html: '<p>Lock the row when reading it, keep the transaction short, and set a lock timeout so a stuck holder cannot drain the pool. Lock several rows in a fixed order.</p>' },
          nowait: { title: 'PESSIMISTIC_WRITE with NOWAIT', html: '<p>Lock timeout 0: the second caller gets <code>CannotAcquireLockException</code> immediately and can answer "busy, try again".</p>' }
        }
      }
    },
    {
      id: 'deeper',
      title: 'Edge cases and the interview',
      html: `
<details class="deeper"><summary>🔬 Go deeper: versions, new entities and which anomaly each lock prevents</summary><div>
<p><strong>Version and Spring Data's "is new?" check.</strong> Spring Data's <code>save()</code> decides between persist and merge by looking at the version first: a <code>null</code> wrapper version means "new" (lesson 12.9).
Saving a new <code>Account</code> with an assigned id and <code>Long version = null</code> produced a single <code>insert</code>, no SELECT. With a primitive <code>long</code> version Spring Data cannot use that signal and falls back to the id, so prefer a wrapper type.</p>
<p><strong>What each approach prevents.</strong> Both prevent the lost update on the row they protect. Neither alone prevents write skew, where two transactions read <em>different</em> rows and each writes based on what it read (lesson 10.6): an on-call rota where two doctors each check "someone else is on call" and both go off.
For that, lock the rows you read (PESSIMISTIC_READ or WRITE on all of them), force-increment a shared parent, or use SERIALIZABLE isolation.</p>
<p><strong>Hibernate never locks objects in memory.</strong> All locking is done by the database or by version checks; two threads can hold two copies of the same row in two sessions.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"What SQL does <code>@Version</code> add?" The version goes into the UPDATE's SET and WHERE: <code>... version=? where id=? and version=?</code>. 0 rows updated means someone else won.</li>
<li>"Where do you retry an optimistic lock failure?" Outside the transaction, so each attempt re-reads fresh data. In Spring 7, <code>@Retryable</code>, which always wraps <code>@Transactional</code>.</li>
<li>Senior: "Two admins edit the same product in a web form five minutes apart. Design it so neither silently overwrites the other." Return the version (or an ETag) with the product, require it on update (<code>If-Match</code>), compare it via <code>@Version</code>, and answer 412 Precondition Failed or 409 Conflict with the current state on a mismatch.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Without <code>@Version</code>, concurrent read-modify-write silently loses updates: we measured a final balance of 50 instead of 20.',
    '<code>@Version</code> adds <code>and version=?</code> to every UPDATE. 0 rows → <code>OptimisticLockException</code> (Spring: <code>ObjectOptimisticLockingFailureException</code>).',
    'Retry in a new transaction, outside the failed one. Spring 7\'s <code>@Retryable</code> always sits outside <code>@Transactional</code>.',
    'On PostgreSQL, Hibernate 7.4 maps PESSIMISTIC_READ to <code>FOR SHARE</code> and PESSIMISTIC_WRITE to <code>FOR NO KEY UPDATE</code>.',
    'Lock timeout 0 = NOWAIT (<code>CannotAcquireLockException</code>), -2 = SKIP LOCKED; a positive timeout becomes <code>set local lock_timeout</code> on PostgreSQL.',
    'Locks need a transaction, and must never span user think-time. Bulk updates skip the version unless you write <code>update versioned</code>.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Which UPDATE does Hibernate send for an entity with <code>@Version</code>?',
      choices: ['<code>update account set balance=?,owner=?,version=? where id=? and version=?</code>', '<code>update account set balance=?,owner=? where id=?</code>', '<code>select ... for update</code> followed by <code>update ... where id=?</code>', '<code>update account set version=version+1 where id=?</code>'], answer: 0,
      explain: '<p>The new version goes into SET and the version that was read goes into WHERE. If another transaction changed the row, the WHERE matches 0 rows and Hibernate throws.</p>' },
    { id: 'q2', type: 'tf', prompt: 'Without <code>@Version</code>, two transactions that read the same row and both write it will make the second one fail.', answer: false,
      explain: '<p>False. Both UPDATEs succeed (<code>where id=?</code> always matches), and the later one overwrites the earlier: a lost update. We measured balance 50 instead of 20.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'A Spring service method updates an entity with <code>@Version</code> and loses the race. What does its caller receive?',
      choices: ['<code>ObjectOptimisticLockingFailureException</code>', '<code>jakarta.persistence.OptimisticLockException</code> directly', '<code>CannotAcquireLockException</code>', 'Nothing; the update is skipped silently'], answer: 0,
      explain: '<p>Spring translates the Hibernate/JPA exception into <code>org.springframework.orm.ObjectOptimisticLockingFailureException</code>, which has the Hibernate <code>StaleObjectStateException</code> as its cause. Plain JPA code sees <code>OptimisticLockException</code> (wrapped in <code>RollbackException</code> at commit).</p>' },
    { id: 'q4', type: 'fill', prompt: 'On PostgreSQL, Hibernate 7.4 renders <code>LockModeType.PESSIMISTIC_WRITE</code> as <code>FOR ___ UPDATE</code>. Fill in the missing words.',
      answer: 'NO KEY', accept: ['no key'],
      explain: '<p><code>FOR NO KEY UPDATE</code>. It blocks other writers and locking reads but not <code>FOR KEY SHARE</code>, so foreign-key checks from child inserts are not blocked.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'What does a JPA lock timeout of <code>0</code> do on PostgreSQL?',
      choices: ['Adds NOWAIT: fail immediately if the row is locked', 'Waits forever', 'Skips locked rows', 'Disables locking'], answer: 0,
      explain: '<p>0 means NOWAIT. We saw <code>... for no key update of a1_0 nowait</code> and a <code>CannotAcquireLockException</code> 38 ms later. -2 means SKIP LOCKED.</p>' },
    { id: 'q6', type: 'scenario', stem: '<p>Under load, the stock of a product goes negative. The code reads the product, checks <code>stock &gt;= qty</code>, and saves <code>stock - qty</code>, in one short <code>@Transactional</code> method with no locking. Hundreds of orders for the same product arrive per second.</p>',
      prompt: 'Which fix fits best?',
      choices: ['Read the product with <code>PESSIMISTIC_WRITE</code> and a short lock timeout', 'Add <code>readOnly = true</code>', 'Catch exceptions inside the method and retry', 'Raise the isolation of the connection pool'], answer: 0,
      explain: '<p>The row is hot, so optimistic locking would fail and retry constantly. Locking the row on read serializes the check-and-decrement; the timeout protects the pool. (A single conditional UPDATE, <code>... set stock = stock - ? where id = ? and stock &gt;= ?</code>, is another good answer.) readOnly does not lock, and retrying inside the method is the mistake from this lesson.</p>' },
    { id: 'q7', type: 'tf', prompt: 'A JPQL bulk <code>update Account a set a.balance = a.balance + 1</code> increments the <code>@Version</code> column of every row it changes.', answer: false,
      explain: '<p>False. We measured the version unchanged. Hibernate\'s <code>update versioned Account a ...</code> increments it.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'Workers poll a <code>job</code> table and each must take a different pending job without waiting for the others. Which lock setting fits?',
      choices: ['PESSIMISTIC_WRITE with lock timeout -2 (SKIP LOCKED)', 'OPTIMISTIC', 'PESSIMISTIC_READ with no timeout', 'PESSIMISTIC_WRITE with no timeout'], answer: 0,
      explain: '<p>SKIP LOCKED leaves rows locked by other workers out of each worker\'s result. In our run, with row 1 locked, the query returned ids 2, 3 and 4.</p>' },
    { id: 'q9', type: 'fill', prompt: 'Which JPA exception do you get when calling <code>em.find(Account.class, 1L, LockModeType.PESSIMISTIC_WRITE)</code> with no active transaction? (class name)',
      answer: 'TransactionRequiredException', accept: ['jakarta.persistence.TransactionRequiredException'],
      explain: '<p>A lock lives until the end of a transaction, so lock modes other than NONE require one. Hibernate 7.4 threw <code>TransactionRequiredException: No active transaction</code>.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Optimistic vs pessimistic locking in one line each?', back: 'Optimistic: let everyone read, detect the conflict at write time (version check). Pessimistic: lock the row at read time so others wait.' },
    { id: 'f2', front: 'SQL added by <code>@Version</code>?', back: '<code>set ..., version=? where id=? and version=?</code>; 0 rows updated → optimistic lock failure.' },
    { id: 'f3', front: 'Allowed <code>@Version</code> types?', back: 'int/Integer, short/Short, long/Long, <code>java.sql.Timestamp</code>; JPA 3.2 adds <code>LocalDateTime</code> and <code>Instant</code>. Prefer a wrapper so Spring Data can detect new entities.' },
    { id: 'f4', front: 'Exception names for a version conflict?', back: 'JPA: <code>OptimisticLockException</code> (in <code>RollbackException</code> at commit). Hibernate: <code>StaleObjectStateException</code>. Spring: <code>ObjectOptimisticLockingFailureException</code>.' },
    { id: 'f5', front: 'Where to retry an optimistic failure?', back: 'Outside the failed transaction, re-reading the data in a new one. Spring 7: <code>@Retryable</code> + <code>@EnableResilientMethods</code>; retry advice always wraps <code>@Transactional</code>.' },
    { id: 'f6', front: 'PESSIMISTIC_READ / WRITE on PostgreSQL (Hibernate 7.4)?', back: '<code>FOR SHARE</code> / <code>FOR NO KEY UPDATE</code>.' },
    { id: 'f7', front: 'Lock timeout hint values?', back: '<code>jakarta.persistence.lock.timeout</code>: 0 = NOWAIT, -2 = SKIP LOCKED, n ms = wait (PostgreSQL: <code>set local lock_timeout = n</code>). JPA 3.2: <code>Timeout.ms(n)</code>.' },
    { id: 'f8', front: 'Spring Data pessimistic lock?', back: '<code>@Lock(LockModeType.PESSIMISTIC_WRITE)</code> on a query method, plus <code>@QueryHints</code> for the timeout. Call it inside a transaction.' },
    { id: 'f9', front: 'OPTIMISTIC_FORCE_INCREMENT does what?', back: 'Bumps the version even if the entity did not change: <code>update ... set version=? where id=? and version=?</code>. Useful for aggregate roots.' },
    { id: 'f10', front: 'Bulk HQL update and the version?', back: 'Not incremented, unless you write <code>update versioned Entity ...</code>.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Add optimistic locking and a retry.</strong> <code>InventoryService.reserve(productId, qty)</code> is <code>@Transactional</code>, reads a <code>Product</code>, checks and decrements <code>stock</code>. Add optimistic locking and an automatic retry of up to 3 attempts. Say where each annotation goes, which exception you retry on, and what the caller sees if all attempts fail.</p>',
      hint: '<p>Each attempt must re-read the product in a new transaction.</p>',
      solution: '<pre><code class="language-java">@Entity class Product { @Id Long id; int stock; @Version Long version; }\n\n@Configuration @EnableResilientMethods class ResilienceConfig {}\n\n@Service class InventoryService {\n    @Retryable(includes = ObjectOptimisticLockingFailureException.class, maxRetries = 2, delay = 50)\n    @Transactional\n    public void reserve(long productId, int qty) {\n        Product p = repo.findById(productId).orElseThrow();\n        if (p.stock &lt; qty) throw new OutOfStockException();\n        p.stock -= qty;\n    }\n}</code></pre><p><code>maxRetries = 2</code> gives 3 attempts in total. Retry advice always wraps the transaction, so each attempt reads fresh data. If every attempt fails, the caller gets the last <code>ObjectOptimisticLockingFailureException</code>. Do not retry <code>OutOfStockException</code>. If the product is very hot, switch to a pessimistic lock or a conditional UPDATE instead.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Predict the SQL.</strong> For PostgreSQL and Hibernate 7.4, write the locking clause produced by: (a) <code>PESSIMISTIC_READ</code>; (b) <code>PESSIMISTIC_WRITE</code>; (c) <code>PESSIMISTIC_WRITE</code> with lock timeout 0; (d) <code>PESSIMISTIC_WRITE</code> with lock timeout -2 on a query with <code>limit 3</code>; (e) <code>PESSIMISTIC_WRITE</code> with <code>Timeout.ms(2000)</code>.</p>',
      solution: '<ol type="a"><li><code>for share of a1_0</code></li><li><code>for no key update of a1_0</code></li><li><code>for no key update of a1_0 nowait</code></li><li><code>... order by a1_0.id fetch first 3 rows only for no key update of a1_0 skip locked</code></li><li>No change to the SELECT: Hibernate runs <code>set local lock_timeout = 2000</code> before it and restores the old value after.</li></ol><p>All five were captured from our runs.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '52', note: 'optimistic locking described without JPA; extended' },
    { kind: 'web', title: 'Jakarta Persistence 3.2 Specification (@Version types, lock modes, TransactionRequiredException)', publisher: 'Eclipse Foundation', url: 'https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Hibernate ORM 7.4 User Guide: Locking', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.4/userguide/html_single/', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Hibernate ORM 7.0 Migration Guide (LockOptions deprecated, locking detached entities)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.0/migration-guide/', retrieved: '2026-12-02' },
    { kind: 'web', title: 'PostgreSQL 17 Documentation: Explicit Locking (row-level lock modes)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/17/explicit-locking.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Spring Framework 7.1 Reference: Resilience Features (@Retryable, @EnableResilientMethods)', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/resilience.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Spring Data JPA Reference: Persisting Entities (new-entity detection by version)', publisher: 'Spring', url: 'https://docs.spring.io/spring-data/jpa/reference/jpa/entity-persistence.html', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Lost update (balance 50), version conflict exception chains, retry results, lock SQL for every mode, the 1,524 ms wait, NOWAIT after 38 ms, SKIP LOCKED ids [2, 3, 4], set local lock_timeout (PostgreSQL statement log), TransactionRequiredException and bulk-update versions were produced with Spring Boot 4.2.0, Hibernate 7.4.15.Final and PostgreSQL 17.11 on Temurin 25.0.5.1, 2026-12-10.' }
  ]
});
