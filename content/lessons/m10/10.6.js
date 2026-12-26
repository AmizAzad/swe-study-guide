/* Lesson 10.6 — Isolation levels & anomalies; MVCC in PostgreSQL vs MySQL InnoDB.
   Facts: PostgreSQL 19 docs (transaction isolation, MVCC, vacuum), MySQL 8.4 manual (InnoDB isolation,
   consistent reads, multi-versioning, locking, deadlocks), Berenson et al. 1995, Jepsen.
   Every outcome shown (lab, worked examples, quiz) was RECORDED on PostgreSQL 17.11 and MySQL 8.4.13
   with two concurrent JDBC sessions on JDK 25, 2026-12-10 (scratchpad verify/10.6). */
LP.registerLesson({
  id: '10.6',
  title: 'Isolation levels & anomalies, MVCC (PostgreSQL vs MySQL InnoDB)',
  objectives: [
    'Name the anomalies (dirty read, non-repeatable read, phantom, lost update, read skew, write skew) and recognise each in a two-transaction history.',
    'Predict what two concurrent transactions do in PostgreSQL and in MySQL InnoDB at each isolation level, including who waits and who is aborted.',
    'Explain snapshot isolation, why it is not serializable, and how PostgreSQL SERIALIZABLE (SSI) catches write skew.',
    'Explain how MVCC keeps old row versions in each engine and why long transactions are expensive.',
    'Write a bounded retry loop for SQLSTATE 40001 and choose a level or lock for a given invariant.'
  ],
  sections: [
    {
      id: 'why',
      title: 'Isolation is about overlapping transactions, not about separate databases',
      html: `
<p>Picture two cashiers working from the same paper ledger. Each one reads a balance, does some arithmetic on a notepad and writes a new balance back.
If they take turns, everything is fine. If they work at the same time, one can overwrite the other's work, or one can copy down a total while the other is halfway through a transfer.
<dfn data-g="isolation-level">Isolation</dfn> is the "I" in ACID (lesson 10.5): it decides how much of that interference a database allows between transactions that run at the same time.</p>
<p>Running every transaction one after another would remove all interference, but it would also make the database very slow. So the SQL standard defines four <strong>isolation levels</strong>.
Weaker levels let more transactions run in parallel and allow more kinds of interference, called <dfn data-g="anomaly">anomalies</dfn>. Only <code>SERIALIZABLE</code> promises that the result equals <em>some</em> one-at-a-time order.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (from the notes, Database p.8): "isolation means transactions are serialized" and "no data from one database should impact the other"</span>
<p>Both are wrong. Isolation is about <strong>concurrent transactions on the same data</strong>, not about two different databases. And databases do <strong>not</strong> serialize transactions by default:
PostgreSQL defaults to <code>READ COMMITTED</code> and MySQL InnoDB to <code>REPEATABLE READ</code>, and both allow anomalies you will see on this page. (Both defaults were checked on the servers used here.)</p></aside>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>An isolation level is a list of anomalies the database promises to prevent. The standard says only what must <em>not</em> happen, so an engine may be stricter, and real engines differ.
"REPEATABLE READ" in PostgreSQL and in MySQL are different things, and that difference causes real bugs.</p></aside>`
    },
    {
      id: 'anomalies',
      title: 'The anomalies, one by one',
      html: `
<p>The SQL-92 standard described three "phenomena" in English. In 1995, Berenson, Bernstein, Gray, Melton and the O'Neils showed that those descriptions were ambiguous and missed several real problems.
Their paper, <em>A Critique of ANSI SQL Isolation Levels</em>, is still the standard vocabulary. Below, T1 and T2 are two transactions running at the same time.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Anomaly</th><th scope="col">What goes wrong</th><th scope="col">Tiny example</th></tr></thead><tbody>
<tr><td><dfn data-g="dirty-read">Dirty read</dfn></td><td>T2 reads a value T1 wrote but has not committed. If T1 rolls back, T2 used data that never existed.</td><td>T1 sets balance 200, T2 reads 200, T1 rolls back.</td></tr>
<tr><td><dfn data-g="non-repeatable-read">Non-repeatable read</dfn></td><td>T2 reads the same row twice and gets different values, because T1 committed a change in between.</td><td>T2 reads 100; T1 commits 200; T2 reads 200.</td></tr>
<tr><td><dfn data-g="phantom-read">Phantom</dfn></td><td>T2 runs the same query twice and a <em>new</em> matching row appears (or one disappears).</td><td><code>count(*) WHERE balance &gt; 50</code> gives 2, then 3 after T1 inserts a row.</td></tr>
<tr><td><dfn data-g="lost-update">Lost update</dfn></td><td>Both read a value, both compute a new one, both write. The second write silently erases the first.</td><td>Both read 100; T1 writes 70, T2 writes 50. T1's −30 is gone.</td></tr>
<tr><td><dfn data-g="read-skew">Read skew</dfn></td><td>T2 reads two related rows at different moments and sees a combination that never existed.</td><td>T2 reads ana = 50; T1 moves 30 from ana to ben; T2 reads ben = 80. Total seen: 130.</td></tr>
<tr><td><dfn data-g="write-skew">Write skew</dfn></td><td>Both read the same facts, each changes a <em>different</em> row, and together they break a rule neither broke alone.</td><td>Two doctors each see "2 on call" and each goes off call. Now nobody is on call.</td></tr>
</tbody></table></div>
<p>Berenson et al. also named <strong>dirty write</strong> (T2 overwrites T1's uncommitted write). Every real engine prevents it with row locks at every level, so it is not shown in the lab.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">SQL-standard level</th><th scope="col">Dirty read</th><th scope="col">Non-repeatable read</th><th scope="col">Phantom</th></tr></thead><tbody>
<tr><td>READ UNCOMMITTED</td><td>allowed</td><td>allowed</td><td>allowed</td></tr>
<tr><td>READ COMMITTED</td><td>not allowed</td><td>allowed</td><td>allowed</td></tr>
<tr><td>REPEATABLE READ</td><td>not allowed</td><td>not allowed</td><td>allowed</td></tr>
<tr><td>SERIALIZABLE</td><td>not allowed</td><td>not allowed</td><td>not allowed</td></tr>
</tbody></table></div>
<p>Notice what the standard's table leaves out: lost update, read skew and write skew. That is exactly where PostgreSQL and MySQL behave differently.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: the SQL-92 definitions</span>
<p>SQL-92 defined isolation only through the three phenomena above, worded loosely enough to be read in a "strict" or a "broad" way. Berenson et al. (1995) argued for the broad reading,
added dirty write, lost update, read skew and write skew, and defined <dfn data-g="snapshot-isolation">snapshot isolation</dfn>. The PostgreSQL manual cites that paper when it describes its own REPEATABLE READ.
When you read an older text that says "REPEATABLE READ prevents everything except phantoms", it is using the 1992 table, which no longer describes real engines.</p></aside>`
    },
    {
      id: 'lab',
      title: 'Try it: the isolation anomaly lab',
      html: `
<p>Every outcome in this lab was <strong>recorded</strong>, not modelled. Each scenario was run as two JDBC sessions with autocommit off, at all four levels, against PostgreSQL 17.11 and MySQL 8.4.13, on 2026-12-10.
That is 72 runs. A statement that had not returned after 2.5 seconds is shown as waiting for a lock. Pick a scenario, an engine and a level, then press <em>Step</em>.
The matrix at the bottom summarises all runs for the chosen engine, and each cell loads that run.</p>`,
      widget: { type: 'sim', name: 'isolation' }
    },
    {
      id: 'lost-update',
      title: 'Lost update: the MySQL REPEATABLE READ surprise',
      html: `
<p>The most common real-world bug here is the read-modify-write: read a balance, compute in Java, write it back. Run it in both engines at their default and "repeatable" levels:</p>
<div class="callout"><span class="callout-title">Worked example: two withdrawals from one account (recorded)</span>
<p><code>accounts</code> holds (1, ana, 100). T1 withdraws 30 and T2 withdraws 50, each by reading the balance and writing back the computed value. The correct final balance is 20.</p>
<pre><code class="language-sql">-- step  session  statement                                         (each session: autocommit off)
-- 1     T1       SELECT balance FROM accounts WHERE id = 1;       -- 100
-- 2     T2       SELECT balance FROM accounts WHERE id = 1;       -- 100
-- 3     T1       UPDATE accounts SET balance = 70 WHERE id = 1;   -- app computed 100 - 30
-- 4     T2       UPDATE accounts SET balance = 50 WHERE id = 1;   -- app computed 100 - 50: WAITS for T1's row lock
-- 5     T1       COMMIT;
-- 6     T2       COMMIT;</code></pre>
<div class="table-scroll"><table><thead><tr><th scope="col">Engine and level</th><th scope="col">What step 4 did after T1 committed</th><th scope="col">Final balance</th></tr></thead><tbody>
<tr><td>PostgreSQL 17, READ COMMITTED (default)</td><td>UPDATE 1</td><td><strong>50</strong> (lost update)</td></tr>
<tr><td>PostgreSQL 17, REPEATABLE READ</td><td><code>ERROR 40001: could not serialize access due to concurrent update</code></td><td>70 (T2 must retry)</td></tr>
<tr><td>MySQL 8.4, READ COMMITTED</td><td>UPDATE 1</td><td><strong>50</strong> (lost update)</td></tr>
<tr><td>MySQL 8.4, REPEATABLE READ (default)</td><td>UPDATE 1</td><td><strong>50</strong> (lost update)</td></tr>
<tr><td>MySQL 8.4, SERIALIZABLE</td><td>T1's UPDATE waited instead; T2's UPDATE got <code>Deadlock found when trying to get lock</code> (SQLSTATE 40001)</td><td>70 (T2 must retry)</td></tr>
</tbody></table></div>
<p>So the same words, REPEATABLE READ, give two different results. PostgreSQL's version is snapshot isolation with a "first updater wins" rule: a transaction may not update a row that changed after its snapshot was taken.
InnoDB's version keeps <em>reads</em> stable, but its manual says the snapshot applies to <code>SELECT</code>, not to DML: <code>UPDATE</code> and <code>DELETE</code> work on the latest committed rows. So nothing stops T2 from overwriting T1.</p></div>
<p>Three fixes work in both engines, and you can try each in the lab:</p>
<ol>
<li><strong>Let the database do the arithmetic:</strong> <code>UPDATE accounts SET balance = balance - 30 WHERE id = 1</code>. After waiting for T1's lock, T2's expression is evaluated on the new committed value. Recorded result: 20 at READ COMMITTED in both engines and at InnoDB REPEATABLE READ. In PostgreSQL REPEATABLE READ and SERIALIZABLE, T2 still gets 40001, so you still need a retry there.</li>
<li><strong>Lock what you read:</strong> <code>SELECT … FOR UPDATE</code>. T2's read waits, then returns 70, and T2 writes 20. (In PostgreSQL REPEATABLE READ and above, the waiting read ends in 40001 instead.) Locking is covered in lesson 10.7.</li>
<li><strong>Optimistic check:</strong> add a version column and write <code>… WHERE id = 1 AND version = ?</code>; zero updated rows means someone else won. JPA's <code>@Version</code> does exactly this (lesson 12.8).</li>
</ol>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: "We use REPEATABLE READ on MySQL, so read-then-write is safe"</span>
<p>It is not. The recorded MySQL 8.4 run lost T1's update at REPEATABLE READ, exactly as at READ COMMITTED. A Spring <code>@Transactional</code> method that loads an entity, changes a field and saves it is the same read-modify-write pattern (lesson 12.10).</p></aside>`
    },
    {
      id: 'engines',
      title: 'How each engine implements the levels',
      html: `
<h3>PostgreSQL</h3>
<ul>
<li><strong>Only three levels exist internally.</strong> Asking for READ UNCOMMITTED gives READ COMMITTED, so PostgreSQL never shows a dirty read. In the lab, every PostgreSQL READ UNCOMMITTED run matches READ COMMITTED exactly.</li>
<li><strong>READ COMMITTED</strong> (default): each statement sees a fresh snapshot of committed data. If an <code>UPDATE</code>, <code>DELETE</code> or <code>SELECT … FOR UPDATE</code> finds a row being changed by another transaction, it waits. When that transaction commits, it <em>re-checks its WHERE clause against the new version of the row</em>. That is why the FOR UPDATE write-skew fix returns only bob after the wait.</li>
<li><strong>REPEATABLE READ</strong> = snapshot isolation. One snapshot is taken at the first statement (not at <code>BEGIN</code>) and used for the whole transaction, so there are no non-repeatable reads and no phantoms. Updating a row that changed after the snapshot fails with SQLSTATE <code>40001</code>.</li>
<li><strong>SERIALIZABLE</strong> = <dfn data-g="ssi">Serializable Snapshot Isolation (SSI)</dfn>. It behaves like REPEATABLE READ and also tracks read/write dependencies between concurrent transactions. When a pattern could produce a non-serial result, one transaction fails with <code>40001</code>: "could not serialize access due to read/write dependencies among transactions". SSI can also abort a transaction that would have been fine, so always retry.</li>
</ul>
<h3>MySQL InnoDB</h3>
<ul>
<li><strong>REPEATABLE READ</strong> (default): a plain <code>SELECT</code> is a <dfn data-g="consistent-read">consistent read</dfn> from the snapshot taken at the transaction's first read. Writes (UPDATE, DELETE) and locking reads (<code>FOR UPDATE</code>, <code>FOR SHARE</code>) use the <strong>latest committed</strong> rows and take locks.
For range conditions they take <dfn data-g="next-key-lock">next-key locks</dfn> (a lock on an index record plus the gap before it), which block other sessions from inserting into that range (lesson 10.7).</li>
<li>The lab's phantom scenario shows the consequence. At REPEATABLE READ, T2's two counts agree (2 and 2), but T2's <code>UPDATE … WHERE balance &gt; 50</code> reports 3 rows changed, including the row T1 inserted. Afterwards T2's count is 3.</li>
<li><strong>READ COMMITTED</strong>: a fresh snapshot per statement, and gap locking is turned off (except for foreign-key and duplicate-key checks).</li>
<li><strong>READ UNCOMMITTED</strong>: plain reads may see uncommitted rows. The lab's dirty-read run returned 200 here, and only here.</li>
<li><strong>SERIALIZABLE</strong>: with autocommit off, every plain <code>SELECT</code> becomes <code>SELECT … FOR SHARE</code>. Readers and writers now block each other, and read-then-write races end in <dfn data-g="deadlock">deadlocks</dfn>. InnoDB detects the deadlock, rolls one transaction back (error 1213, SQLSTATE 40001) and lets the other continue.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: the recorded outcome matrix</span>
<div class="table-scroll"><table><thead><tr><th scope="col">Scenario</th><th scope="col">PG RC</th><th scope="col">PG RR</th><th scope="col">PG SER</th><th scope="col">My RC</th><th scope="col">My RR</th><th scope="col">My SER</th></tr></thead><tbody>
<tr><td>Dirty read</td><td>no</td><td>no</td><td>no</td><td>no</td><td>no</td><td>no (waits)</td></tr>
<tr><td>Non-repeatable read</td><td>yes</td><td>no</td><td>no</td><td>yes</td><td>no</td><td>no (writer waits)</td></tr>
<tr><td>Phantom (reads)</td><td>yes</td><td>no</td><td>no</td><td>yes</td><td>no, but UPDATE hits the new row</td><td>no (INSERT waits)</td></tr>
<tr><td>Lost update</td><td>yes</td><td>no, 40001</td><td>no, 40001</td><td>yes</td><td><strong>yes</strong></td><td>no, deadlock</td></tr>
<tr><td>Read skew</td><td>yes</td><td>no</td><td>no</td><td>yes</td><td>no</td><td>no (writer waits)</td></tr>
<tr><td>Write skew</td><td>yes</td><td><strong>yes</strong></td><td>no, 40001 at COMMIT</td><td>yes</td><td><strong>yes</strong></td><td>no, deadlock</td></tr>
</tbody></table></div>
<p>"Yes" means the anomaly happened in the recorded run. READ UNCOMMITTED is left out: in PostgreSQL it matched READ COMMITTED, and in MySQL it differed only by allowing the dirty read.
Recorded on PostgreSQL 17.11 and MySQL 8.4.13. The PostgreSQL 19 and MySQL 9.7 manuals describe the same behaviour, but those versions were not executed here.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: porting an app between engines and keeping "the same" isolation level</span>
<p>Code that relies on PostgreSQL REPEATABLE READ raising 40001 loses updates silently on MySQL REPEATABLE READ. Code tuned for MySQL REPEATABLE READ (no retries) starts failing with 40001 on PostgreSQL REPEATABLE READ.
Name the anomaly you need to prevent, then choose the mechanism per engine.</p></aside>`
    },
    {
      id: 'mvcc',
      title: 'MVCC: how readers avoid blocking writers',
      html: `
<p>Both engines use <dfn data-g="mvcc">multiversion concurrency control (MVCC)</dfn>: an update does not overwrite a row in place for everyone. It creates a new version, and older versions stay available for transactions whose snapshot is older.
A <dfn data-g="mvcc-snapshot">snapshot</dfn> is a record of which transactions had committed when it was taken; a reader simply picks the newest version that its snapshot can see.
As the PostgreSQL manual puts it, reading never blocks writing and writing never blocks reading. Writers still wait for other writers on the same row.</p>
<div class="table-scroll"><table><thead><tr><th scope="col"></th><th scope="col">PostgreSQL</th><th scope="col">MySQL InnoDB</th></tr></thead><tbody>
<tr><td>Where old versions live</td><td>In the table itself (the heap): an UPDATE writes a whole new row version; the old one becomes a dead tuple.</td><td>In undo logs. Each clustered-index row has hidden <code>DB_TRX_ID</code> and <code>DB_ROLL_PTR</code> fields; the roll pointer leads to the undo record needed to rebuild the older version.</td></tr>
<tr><td>Who cleans up</td><td><code>VACUUM</code> (usually autovacuum) removes dead tuples, updates the visibility map and freezes old transaction IDs.</td><td>The purge threads discard undo records and delete-marked rows once no snapshot needs them.</td></tr>
<tr><td>Cost of a long transaction</td><td>VACUUM cannot remove tuples that an old snapshot might still need, so tables and indexes bloat.</td><td>Undo logs grow, because purge must keep every version an old snapshot might read (true even for read-only transactions).</td></tr>
</tbody></table></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: a transaction left open for minutes</span>
<p>A reporting job that opens a transaction, then streams results to a slow client, or an idle connection stuck "idle in transaction", holds a snapshot the whole time. Keep transactions short, and never hold one open across an HTTP call or user think-time.</p></aside>
<details class="deeper"><summary>🔬 Go deeper: SIRead locks, gap locks and the consistency hierarchy</summary><div>
<p><strong>How SSI decides.</strong> PostgreSQL SERIALIZABLE records what each transaction read using "SIRead" predicate locks. These never block anyone; they only record a dependency.
When two read/write dependencies line up into a pattern that could create a cycle (as in the doctors example: T1 read the row T2 changed, and T2 read the row T1 changed), one transaction is aborted.
Because the tracking can be coarse (after a sequential scan, the whole table counts as read), SSI sometimes aborts transactions that would have been safe. The PostgreSQL manual advises declaring read-only transactions <code>READ ONLY</code> and keeping transactions short to reduce this.</p>
<p><strong>Why InnoDB needs gap locks and PostgreSQL REPEATABLE READ does not.</strong> PostgreSQL REPEATABLE READ prevents phantoms for every statement by reading from one snapshot, and blocks conflicting updates with errors.
InnoDB's writes and locking reads see the latest data, not the snapshot, so the only way to stop a new row from appearing inside a locked range is to lock the gaps between index records.</p>
<p><strong>Where SI sits.</strong> Jepsen's consistency models place serializable above both snapshot isolation and repeatable read, and SI above read committed. SI prevents lost updates but allows write skew. Berenson et al. showed that SI and lock-based REPEATABLE READ are incomparable: each prevents an anomaly the other allows.</p>
</div></details>`
    },
    {
      id: 'write-skew',
      title: 'Write skew, SSI and retries',
      html: `
<div class="callout"><span class="callout-title">Worked example: "at least one doctor on call" (recorded)</span>
<p><code>doctors</code> holds alice and bob, both on call. Each transaction checks <code>SELECT count(*) FROM doctors WHERE on_call</code>, sees 2, and takes itself off call.</p>
<ul>
<li><strong>PostgreSQL REPEATABLE READ</strong>: both commit. Final table: alice off, bob off. Snapshot isolation saw no conflict, because the two transactions updated <em>different</em> rows.</li>
<li><strong>PostgreSQL SERIALIZABLE</strong>: T1 commits. T2's <code>COMMIT</code> fails with <code>40001: could not serialize access due to read/write dependencies among transactions</code>. Bob stays on call.</li>
<li><strong>MySQL 8.4 REPEATABLE READ</strong>: both commit; nobody on call. <strong>MySQL SERIALIZABLE</strong>: both counts take shared locks, the two UPDATEs deadlock, and T2 is rolled back.</li>
<li><strong>With <code>SELECT name FROM doctors WHERE on_call FOR UPDATE</code></strong>: T2's query waits for T1. At READ COMMITTED it then returns only bob (both engines), so the application keeps bob on call. In PostgreSQL REPEATABLE READ and SERIALIZABLE the waiting query fails with 40001 instead.</li>
</ul></div>
<p>A serialization failure is not a bug in your code. It is the database telling you "run this again". The safe pattern is to retry the <strong>whole transaction</strong>, from the first read, a small bounded number of times:</p>
<pre><code class="language-java">interface TxBody&lt;T&gt; { T run(Connection c, int attempt) throws SQLException; }

static &lt;T&gt; T inSerializableTx(DataSource ds, TxBody&lt;T&gt; body, int maxAttempts) throws SQLException {
    for (int attempt = 1; ; attempt++) {
        try (Connection c = ds.getConnection()) {
            c.setAutoCommit(false);
            c.setTransactionIsolation(Connection.TRANSACTION_SERIALIZABLE);
            try {
                T result = body.run(c, attempt);
                c.commit();                              // SSI can fail here too
                return result;
            } catch (SQLException e) {
                c.rollback();
                boolean retryable = "40001".equals(e.getSQLState())    // serialization failure
                                 || "40P01".equals(e.getSQLState());   // PostgreSQL deadlock
                if (!retryable || attempt &gt;= maxAttempts) throw e;
            }
        }
    }
}</code></pre>
<p>Run against PostgreSQL 17 with both doctors going off call at the same moment, it printed:</p>
<pre><code class="language-bash">alice (attempt 1) saw 2 on call, went off call
  attempt 1 failed with 40001 (ERROR: could not serialize access due to read/write dependencies among transactions); retrying
bob (attempt 2) saw 1 on call, so stays on call
final: alice=false, bob=true</code></pre>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: retrying only the failed statement</span>
<p>After 40001 the whole transaction is rolled back, and every value it read may be stale. Re-running just the last UPDATE re-applies a decision made on old data. Retry from the start, keep side effects (emails, HTTP calls) outside the retried block, and cap the attempts.
MySQL reports deadlocks as error 1213 with SQLSTATE 40001, so the same check covers it.</p></aside>`
    },
    {
      id: 'choosing',
      title: 'Choosing a level',
      html: `
<ul>
<li><strong>Ledger or account balance</strong> (read-modify-write on one row): use atomic SQL (<code>balance = balance - ?</code>) with a <code>CHECK (balance &gt;= 0)</code> constraint, or <code>SELECT … FOR UPDATE</code>, or a version column. READ COMMITTED is fine with these.</li>
<li><strong>Rules that span rows</strong> (on-call rota, no double booking of a room, a budget across line items): these are write-skew risks. Use PostgreSQL SERIALIZABLE with retries, lock the rows you checked (<code>FOR UPDATE</code>), or turn the rule into a constraint (for example a UNIQUE or exclusion constraint on the booking).</li>
<li><strong>Reports that must add up</strong> (several queries over related tables): REPEATABLE READ, ideally declared <code>READ ONLY</code>, gives every query the same snapshot and so avoids read skew. Keep it short.</li>
<li><strong>Plain CRUD</strong>: the engine default plus the fixes above. Raising the level everywhere costs throughput (MySQL SERIALIZABLE turns reads into locks) and adds aborts that callers must handle.</li>
</ul>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes, collected</span><ul>
<li>"Isolation means transactions run one after another" (notes p.8). Only SERIALIZABLE gives serial-equivalent results, and it is nobody's default.</li>
<li>Assuming MySQL REPEATABLE READ behaves like PostgreSQL REPEATABLE READ. It does not prevent lost updates.</li>
<li>No retry loop for SQLSTATE 40001, or a retry of just the last statement.</li>
<li>Read-then-write in a <code>@Transactional</code> method without a lock, a version check or an atomic UPDATE.</li>
<li>Long or idle-in-transaction sessions that pin old row versions.</li>
</ul></aside>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Is snapshot isolation serializable? Give a counter-example." No: write skew. Two on-call doctors each see 2 on call and each leave. SSI (PostgreSQL SERIALIZABLE) aborts one with 40001.</li>
<li>"What does REPEATABLE READ mean?" Answer per engine: PostgreSQL = snapshot isolation (no phantoms, lost updates become 40001 errors); InnoDB = snapshot for plain reads, latest data plus next-key locks for writes, and lost updates are possible.</li>
<li>Senior: "Pick isolation levels for a ledger, a booking system and a reporting job." Ledger: atomic updates or row locks at READ COMMITTED. Booking: SERIALIZABLE with retries, or a constraint. Reporting: READ ONLY REPEATABLE READ, kept short.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Isolation is about concurrent transactions on the same data. Defaults: PostgreSQL READ COMMITTED, MySQL InnoDB REPEATABLE READ. Neither is serializable.',
    'The anomalies to know: dirty read, non-repeatable read, phantom (SQL standard), plus lost update, read skew and write skew (Berenson et al. 1995).',
    'PostgreSQL REPEATABLE READ is snapshot isolation: a concurrent update raises 40001, but write skew still commits. SERIALIZABLE (SSI) catches write skew with 40001.',
    'InnoDB REPEATABLE READ reads from a snapshot but writes to the latest rows, so read-modify-write loses updates (recorded on MySQL 8.4.13). Use atomic SQL, FOR UPDATE or a version column.',
    'MVCC keeps old versions (PostgreSQL in the heap, cleaned by VACUUM; InnoDB in undo logs, cleaned by purge). Long transactions make both grow.',
    'Treat SQLSTATE 40001 (and deadlocks) as "retry the whole transaction", with a small bounded number of attempts.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'What is the default isolation level of a new PostgreSQL session and of a new MySQL InnoDB session?',
      choices: ['PostgreSQL READ COMMITTED; MySQL REPEATABLE READ', 'Both REPEATABLE READ', 'Both SERIALIZABLE', 'PostgreSQL REPEATABLE READ; MySQL READ COMMITTED'], answer: 0,
      explain: '<p>PostgreSQL defaults to READ COMMITTED (<code>SHOW default_transaction_isolation</code> returned "read committed" on PG 17.11). InnoDB defaults to REPEATABLE READ (<code>@@transaction_isolation</code> returned REPEATABLE-READ on MySQL 8.4.13).</p>' },
    { id: 'q2', type: 'tf', prompt: 'Setting READ UNCOMMITTED in PostgreSQL lets a transaction see another transaction\'s uncommitted changes.', answer: false,
      explain: '<p>False. PostgreSQL implements only three levels; READ UNCOMMITTED behaves as READ COMMITTED. In the recorded run, T2 read 100, not T1\'s uncommitted 200. MySQL READ UNCOMMITTED did return 200.</p>' },
    { id: 'q3', type: 'scenario', stem: '<p>A wallet service on MySQL 8.4 (default isolation) does: <code>SELECT balance … WHERE id = ?</code>, computes <code>balance − amount</code> in Java, then <code>UPDATE … SET balance = ?</code>. Two withdrawals of 30 and 50 hit a balance of 100 at the same time.</p>',
      prompt: 'What final balance did the recorded run produce?',
      choices: ['50: T1\'s withdrawal of 30 was lost', '20: REPEATABLE READ prevents lost updates', '70: the second withdrawal failed with 40001', 'The second UPDATE failed with a deadlock'], answer: 0,
      explain: '<p>InnoDB REPEATABLE READ keeps reads stable, but UPDATE writes to the latest row after waiting for the lock. T2 wrote the 50 it computed from its stale read of 100. Fix it with <code>SET balance = balance - ?</code>, <code>SELECT … FOR UPDATE</code>, or a version column.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'Same wallet code, same race, but on PostgreSQL at REPEATABLE READ. What happens to the second transaction?',
      choices: ['Its UPDATE waits, then fails with SQLSTATE 40001 "could not serialize access due to concurrent update"', 'Its UPDATE succeeds and the balance ends at 50', 'Its SELECT blocks until the first transaction commits', 'It is rolled back as a deadlock victim'], answer: 0,
      explain: '<p>PostgreSQL REPEATABLE READ is snapshot isolation with "first updater wins": updating a row that changed after your snapshot raises 40001. The balance stays 70 and the application must retry.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'Which anomaly is allowed by snapshot isolation (PostgreSQL REPEATABLE READ) but prevented by PostgreSQL SERIALIZABLE?',
      choices: ['Write skew', 'Dirty read', 'Non-repeatable read', 'Phantom'], answer: 0,
      explain: '<p>Snapshot isolation already prevents dirty reads, non-repeatable reads and phantoms. Write skew (two transactions read the same facts and update different rows) commits under SI. SSI detects the read/write dependency pattern and aborts one transaction with 40001.</p>' },
    { id: 'q6', type: 'fill', prompt: 'Which five-character SQLSTATE means "serialization failure: retry the transaction" (also used by MySQL for deadlocks)?',
      answer: '40001', accept: ['SQLSTATE 40001'],
      explain: '<p>40001 is <code>serialization_failure</code>. PostgreSQL uses it for both "concurrent update" and "read/write dependencies" failures. MySQL returns it with error 1213 for deadlocks. (PostgreSQL reports its own deadlocks as 40P01.)</p>' },
    { id: 'q7', type: 'scenario', stem: '<p>On MySQL 8.4 at REPEATABLE READ, T2 runs <code>SELECT count(*) FROM accounts WHERE balance &gt; 50</code> and gets 2. T1 inserts a third matching row and commits. T2 repeats the count, then runs <code>UPDATE accounts SET balance = balance + 1 WHERE balance &gt; 50</code>.</p>',
      prompt: 'What did the recorded run report for T2\'s second count and for the UPDATE?',
      choices: ['Count 2; UPDATE changed 3 rows', 'Count 3; UPDATE changed 3 rows', 'Count 2; UPDATE changed 2 rows', 'Count 2; the UPDATE failed with 40001'], answer: 0,
      explain: '<p>Plain SELECTs read InnoDB\'s snapshot, so the count stays 2. UPDATE works on the latest committed rows, so it also changes the new row. PostgreSQL REPEATABLE READ reported 2 and 2, and left the new row unchanged.</p>' },
    { id: 'q8', type: 'tf', prompt: 'In PostgreSQL, the REPEATABLE READ snapshot is taken when the BEGIN statement runs.', answer: false,
      explain: '<p>False. The snapshot is taken at the first statement that is not a transaction-control command (such as the first SELECT). Anything committed between BEGIN and that statement is visible.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'Where does InnoDB keep the older row versions that consistent reads need?',
      choices: ['In undo logs, reached through each row\'s roll pointer', 'As dead tuples in the table heap, removed by VACUUM', 'In the binary log', 'In the buffer pool only; they are lost on restart'], answer: 0,
      explain: '<p>InnoDB rows carry <code>DB_TRX_ID</code> and <code>DB_ROLL_PTR</code>; the undo log record rebuilds the older version. PostgreSQL is the engine that keeps old versions in the heap and relies on VACUUM.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'After a 40001 error, what should the application retry?',
      choices: ['The whole transaction from its first read, a bounded number of times', 'Only the statement that failed', 'Nothing: the database already retried it', 'The COMMIT, after sleeping for a second'], answer: 0,
      explain: '<p>The transaction was rolled back, and its earlier reads may be stale. Re-run the entire unit of work so every decision is based on fresh data, and cap the attempts so a hot spot cannot loop forever.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Dirty read', back: 'Reading another transaction\'s uncommitted write. Only MySQL READ UNCOMMITTED allows it; PostgreSQL never does.' },
    { id: 'f2', front: 'Non-repeatable read vs phantom', back: 'Non-repeatable: the same row returns a different value. Phantom: the same query returns a different <em>set</em> of rows (one appeared or vanished).' },
    { id: 'f3', front: 'Lost update', back: 'Two read-modify-write transactions; the second write erases the first. Prevented by PG REPEATABLE READ (40001), not by InnoDB REPEATABLE READ.' },
    { id: 'f4', front: 'Read skew', back: 'Reading related rows at different moments and seeing a combination that never existed (50 + 80 during a transfer of 30).' },
    { id: 'f5', front: 'Write skew', back: 'Both transactions read the same facts and update different rows; together they break a rule. Allowed by snapshot isolation; caught by SSI.' },
    { id: 'f6', front: 'Default isolation: PostgreSQL vs InnoDB', back: 'PostgreSQL: READ COMMITTED. InnoDB: REPEATABLE READ.' },
    { id: 'f7', front: 'PostgreSQL REPEATABLE READ', back: 'Snapshot isolation: one snapshot from the first statement; no phantoms; updating a row changed since the snapshot → 40001.' },
    { id: 'f8', front: 'PostgreSQL SERIALIZABLE', back: 'SSI: snapshot isolation plus non-blocking SIRead tracking of read/write dependencies; aborts one transaction of a dangerous pattern with 40001.' },
    { id: 'f9', front: 'InnoDB REPEATABLE READ in one line', back: 'Plain SELECT reads the first-read snapshot; UPDATE/DELETE/locking reads use the latest rows with next-key locks.' },
    { id: 'f10', front: 'InnoDB SERIALIZABLE', back: 'With autocommit off, plain SELECT becomes SELECT … FOR SHARE: reads lock, so read-then-write races become waits or deadlocks.' },
    { id: 'f11', front: 'Where MVCC keeps old versions', back: 'PostgreSQL: dead tuples in the heap, removed by VACUUM. InnoDB: undo logs, removed by purge.' },
    { id: 'f12', front: 'What to do on SQLSTATE 40001', back: 'Roll back and retry the whole transaction, a few times at most, with side effects outside the retried block.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Anomaly hunt.</strong> Name the anomaly in each history (r = read, w = write, c = commit, a = abort; subscripts are transactions), and say whether PostgreSQL REPEATABLE READ prevents it.</p><ol><li>w1[x=200] r2[x=200] a1</li><li>r1[x=100] r2[x=100] w1[x=70] c1 w2[x=50] c2</li><li>r2[a=50] w1[a=20] w1[b=80] c1 r2[b=80]</li><li>r1[count=2] r2[count=2] w1[alice off] w2[bob off] c1 c2</li></ol>',
      hint: '<p>Look at what each transaction based its decision on, and whether the two transactions wrote the same row or different rows.</p>',
      solution: '<ol><li>Dirty read. Prevented (PostgreSQL never allows it).</li><li>Lost update. Prevented: w2 fails with 40001 because x changed after T2\'s snapshot.</li><li>Read skew (T2 sees 50 + 80 = 130). Prevented: T2\'s snapshot still shows b = 50.</li><li>Write skew. <strong>Not</strong> prevented: different rows, so both commit. PostgreSQL SERIALIZABLE aborts one with 40001. All four match the recorded PG 17 runs in the lab.</li></ol>' },
    { id: 'e2',
      prompt: '<p><strong>Retry wrapper.</strong> Write <code>inSerializableTx(DataSource, body, maxAttempts)</code> that runs <code>body</code> in a SERIALIZABLE transaction and retries on serialization failures. Which SQLSTATEs do you retry, where can the failure surface, and what must stay outside the body?</p>',
      solution: '<p>See the code in "Write skew, SSI and retries". Retry on <code>40001</code> (both engines) and <code>40P01</code> (PostgreSQL deadlock). The failure can surface on any statement <em>or on COMMIT</em> (in the recorded doctors run, T2 failed at COMMIT), so <code>commit()</code> must be inside the try. Roll back before retrying, open a fresh transaction for each attempt, cap the attempts, and keep non-idempotent side effects (emails, HTTP calls, messages) outside the body or after the commit. On PostgreSQL 17 the wrapper turned the doctors race into: alice off call, bob\'s retry saw 1 on call and stayed.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Database_29Dec25.pdf', pages: '7–9', note: 'ACID/isolation text; isolation definitions corrected (D-A3, D-A4)' },
    { kind: 'web', title: '13.2 Transaction Isolation (PostgreSQL 19 documentation)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/transaction-iso.html', retrieved: '2026-12-02' },
    { kind: 'web', title: '13.1 MVCC Introduction (PostgreSQL 19 documentation)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/mvcc-intro.html', retrieved: '2026-12-02' },
    { kind: 'web', title: '24.1 Routine Vacuuming (PostgreSQL 19 documentation)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/routine-vacuuming.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4: Transaction Isolation Levels (InnoDB)', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4: Consistent Nonlocking Reads', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-consistent-read.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4: InnoDB Multi-Versioning', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4: InnoDB Locking', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4: Deadlocks in InnoDB', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Appendix A. PostgreSQL Error Codes (40001 serialization_failure, 40P01 deadlock_detected)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/errcodes-appendix.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'MySQL 8.4 Server Error Message Reference (ER_LOCK_DEADLOCK 1213, SQLSTATE 40001)', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/mysql-errors/8.4/en/server-error-reference.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Berenson et al., "A Critique of ANSI SQL Isolation Levels" (SIGMOD 1995)', publisher: 'arXiv', url: 'https://arxiv.org/abs/cs/0701157', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Snapshot Isolation (consistency models)', publisher: 'Jepsen', url: 'https://jepsen.io/consistency/models/snapshot-isolation', retrieved: '2026-12-02' },
    { kind: 'web', title: 'java.sql.Connection (Java SE 25 API): isolation constants, auto-commit', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.sql/java/sql/Connection.html', retrieved: '2026-12-03' },
    { kind: 'note', title: 'Verified by running', note: 'All 72 lab runs (9 scenarios × 4 levels × 2 engines), the default-level checks and the retry wrapper were executed with two concurrent JDBC sessions on Temurin 25.0.5.1 against PostgreSQL 17.11 (pgJDBC 42.7.8) and MySQL 8.4.13 (Connector/J 9.5.0) in disposable containers, 2026-12-10. PostgreSQL 19 and MySQL 9.7 behaviour is taken from their manuals, not executed.' }
  ]
});
