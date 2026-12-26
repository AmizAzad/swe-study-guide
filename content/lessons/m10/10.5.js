/* Lesson 10.5 — Transactions & ACID done precisely; DELETE vs TRUNCATE vs DROP.
   Facts: PostgreSQL docs (transaction isolation, TRUNCATE, WAL introduction, asynchronous commit), MySQL 8.4 manual
   (autocommit, implicit commit, atomic DDL, TRUNCATE TABLE, isolation levels), java.sql.Connection (Java SE 25),
   Microsoft Learn (TRUNCATE TABLE), Oracle Database 23ai SQL Reference (TRUNCATE TABLE, DROP TABLE). Phase-2 sources
   retrieved 2026-12-02/03; WAL and async-commit pages retrieved 2026-12-10.
   Every output below came from runs on 2026-12-10: PostgreSQL 17.11 (postgres:17-alpine) and MySQL 8.4.13
   (mysql:8.4) in disposable Podman containers; Transfer.java on Temurin 25.0.5.1 with the PostgreSQL JDBC driver
   42.7.8. The crash test killed a PostgreSQL container with podman kill (SIGKILL) and restarted it.
   Scripts: scratchpad verify/g10a/10.5 and verify/g10a/mysql.sql. */
(function () {
  function bal(title, a, b, note) {
    return '<div class="table-scroll"><table><caption>' + title + '</caption><thead><tr><th scope="col">account</th><th scope="col">balance</th></tr></thead><tbody>' +
      '<tr><td>A</td><td>' + a + '</td></tr><tr><td>B</td><td>' + b + '</td></tr></tbody></table></div>' + (note ? '<p>' + note + '</p>' : '');
  }
  function code(s) { return '<pre><code class="language-java">' + s + '</code></pre>'; }

LP.registerLesson({
  id: '10.5',
  title: 'Transactions & ACID done precisely; DELETE vs TRUNCATE vs DROP',
  objectives: [
    'Define atomicity, consistency, isolation and durability without mixing them up, and name the mechanism behind each.',
    'Explain autocommit in JDBC and MySQL, and what it does to a two-statement transfer when the process crashes.',
    'Write the commit-or-rollback pattern in JDBC, and know how an error affects the rest of a PostgreSQL transaction.',
    'Explain how the write-ahead log makes committed data survive a server crash.',
    'Predict DELETE, TRUNCATE and DROP behaviour inside a transaction on PostgreSQL and MySQL (rollback, implicit commit, identity, FKs, triggers).'
  ],
  sections: [
    {
      id: 'transaction',
      title: 'A transaction is a unit of work that commits or rolls back as a whole',
      html: `
<p>A <dfn data-g="transaction">transaction</dfn> groups statements so the database treats them as one unit: <code>BEGIN</code> (or <code>START TRANSACTION</code>), the statements, then <code>COMMIT</code> to make every change permanent and visible, or <code>ROLLBACK</code> to undo them all.</p>
<p>Most clients do not start transactions for you. In <dfn data-g="autocommit">autocommit</dfn> mode, every statement is its own transaction and commits as soon as it finishes. Both of these were checked on 2026-12-10:</p>
<ul>
<li><strong>JDBC</strong>: a new <code>java.sql.Connection</code> is in autocommit mode. Our program printed <code>autoCommit by default = true</code> (PostgreSQL driver 42.7.8, JDK 25).</li>
<li><strong>MySQL</strong>: every new connection starts with <code>@@autocommit = 1</code> (8.4.13).</li>
</ul>
<p>So the notes' statement "every time we make a change, we must use the COMMIT command" (DB p8) is the wrong way round for these clients: changes commit by themselves unless you open a transaction. To group statements, call <code>conn.setAutoCommit(false)</code> (or use Spring's <code>@Transactional</code>, lesson 12.10) and commit explicitly.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>The ACID guarantees apply to <strong>a transaction</strong>. If the code never groups the debit and the credit into one, the database protects each statement perfectly and the business operation not at all.</p></aside>`
    },
    {
      id: 'acid',
      title: 'ACID, one property at a time',
      html: `
<div class="table-scroll"><table><thead><tr><th scope="col">Property</th><th scope="col">What it promises</th><th scope="col">Mechanism (PostgreSQL / InnoDB)</th><th scope="col">Checked here</th></tr></thead><tbody>
<tr><td><dfn data-g="atomicity">Atomicity</dfn></td><td>All of <em>one</em> transaction's changes happen, or none do</td><td>Rollback of uncommitted work; crash recovery ignores uncommitted transactions</td><td>Crash mid-transfer: A stayed 100</td></tr>
<tr><td><dfn data-g="acid-consistency">Consistency</dfn></td><td>A transaction moves the data from one valid state to another</td><td>Declared constraints (PK, UNIQUE, FK, CHECK) enforced by the DB; every other rule is the application's job</td><td><code>CHECK (balance &gt;= 0)</code> rejected an overdraft (SQLState 23514)</td></tr>
<tr><td><dfn data-g="isolation">Isolation</dfn></td><td>Concurrent transactions do not see each other's uncommitted work; how much else they may see depends on the isolation level</td><td>MVCC snapshots and locks (lessons 10.6, 10.7)</td><td>A second session saw A = 70 while another transaction's uncommitted debit was in flight</td></tr>
<tr><td><dfn data-g="durability">Durability</dfn></td><td>Once COMMIT returns, the change survives a crash</td><td>The commit record is flushed to the write-ahead log before COMMIT returns</td><td><code>podman kill</code> of the server: the committed transfer survived</td></tr>
</tbody></table></div>
<p><strong>Isolation levels.</strong> Only <code>SERIALIZABLE</code> guarantees the same result as running the transactions one after another. The defaults are weaker: PostgreSQL 17 reported <code>default_transaction_isolation = read committed</code>, and MySQL 8.4.13 reported <code>REPEATABLE-READ</code>. Which anomalies each level allows, and why the two engines' "repeatable read" differ, is lesson 10.6.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: the notes' ACID examples (DB p8)</span>
<ul>
<li><strong>Atomicity via "two users book the last seat; the second is rolled back".</strong> That is two <em>concurrent</em> transactions competing: an isolation and concurrency-control problem, solved by locks, a unique constraint, or a serialization failure. Atomicity is about one transaction: the seat is reserved <em>and</em> paid, or neither.</li>
<li><strong>"An operation with a higher priority enters … the current operation will be aborted".</strong> Databases do not pre-empt transactions by priority. They abort one to break a deadlock or a serialization conflict, and the application must retry.</li>
<li><strong>Isolation as "no data from one database should impact the other … two different databases".</strong> Isolation concerns concurrent transactions on the <em>same</em> data.</li>
<li><strong>"Transactions are serialized".</strong> Only at SERIALIZABLE, and even then they run concurrently and the database guarantees an equivalent result. Neither engine uses it by default.</li>
<li><strong>"Not visible … until committed to the memory".</strong> Commit means durable in the log, not "in memory".</li>
<li><strong>"The ACID theorem"</strong> (DB p6): ACID is a set of properties, not a theorem.</li>
</ul></aside>`
    },
    {
      id: 'transfer',
      title: 'Worked example: the transfer that lost 30',
      html: `
<div class="callout"><span class="callout-title">Worked example: autocommit vs one transaction, with a crash between the two updates</span>
<p><code>accounts</code>: A = 100, B = 50. Move 30 from A to B with two UPDATEs. Our <code>Transfer.java</code> (JDK 25, PostgreSQL 17) simulates a crash with <code>Runtime.getRuntime().halt(1)</code> after the debit: no commit, no rollback, no cleanup.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Run</th><th scope="col">Balances afterwards</th></tr></thead><tbody>
<tr><td>Default autocommit, crash after the debit</td><td><strong>A = 70, B = 50</strong>: the debit had already committed; 30 vanished</td></tr>
<tr><td><code>setAutoCommit(false)</code>, crash after the debit</td><td><strong>A = 100, B = 50</strong>: the open transaction died with the connection and was rolled back</td></tr>
<tr><td><code>setAutoCommit(false)</code>, credit fails (account Z), <code>catch → rollback()</code></td><td><strong>A = 100, B = 50</strong>; printed <code>rolled back: no account Z</code></td></tr>
</tbody></table></div>
<p>The pattern that produced the last two rows:</p>
<pre><code class="language-java">try (Connection c = dataSource.getConnection()) {
    c.setAutoCommit(false);                 // one transaction for both updates
    try {
        debit(c, "A", 30);                  // UPDATE accounts SET balance = balance - ? WHERE id = ?
        credit(c, "B", 30);                 // throws if no row was updated
        c.commit();
    } catch (SQLException e) {
        c.rollback();                       // undo the debit as well
        throw e;
    }
}</code></pre>
<p><code>UPDATE … SET balance = balance - ?</code> computes from the current value inside the database, rather than reading the balance into Java and writing back a total, which avoids the lost-update problem of lesson 10.6.</p></div>
<p>Step through what each run looked like from the database's point of view.</p>`,
      widget: {
        type: 'stepper',
        title: 'Bank transfer: autocommit vs one transaction',
        steps: [
          { title: 'Start', html: bal('accounts (committed)', 100, 50, 'Total 150. The goal: move 30 from A to B.'), caption: 'Both runs start from A = 100, B = 50.' },
          { title: 'Autocommit: the debit', html: code('debit(c, "A", 30);   // autocommit = true (the JDBC default)') + bal('accounts (committed)', 70, 50), caption: 'In autocommit mode the UPDATE is its own transaction, so it is committed the moment it finishes.' },
          { title: 'Autocommit: crash before the credit', html: code('Runtime.getRuntime().halt(1);   // the process dies') + bal('accounts after restart', 70, 50, 'Total 120: 30 has vanished.'), caption: 'The credit never ran, and nothing can undo the debit, because it was already a finished transaction. Our run printed balances: A=70 B=50.' },
          { title: 'Transaction: the debit', html: code('c.setAutoCommit(false);\ndebit(c, "A", 30);   // inside the open transaction') + bal('what other sessions see', 100, 50, 'Other sessions do not see the debit until COMMIT.'), caption: 'With autocommit off, the debit belongs to a transaction that is still open. PostgreSQL never shows uncommitted changes to other sessions.' },
          { title: 'Transaction: crash before COMMIT', html: code('Runtime.getRuntime().halt(1);') + bal('accounts after the crash', 100, 50, 'Total 150.'), caption: 'The connection dies, so the server rolls the open transaction back. Our run printed balances: A=100 B=50. That is atomicity.' },
          { title: 'Transaction: an error, handled', html: code('credit(c, "Z", 30);   // no such account -> SQLException\nc.rollback();') + bal('accounts', 100, 50), caption: 'The application sees the failure and rolls back both updates. Without the rollback the connection would hold an open transaction until it is closed.' },
          { title: 'Server crash after COMMIT', html: bal('after podman kill + restart', 70, 80, 'The committed transfer survived; a second, uncommitted debit of 50 did not.'), caption: 'Durability: we committed one transfer, left a second debit open, killed the server with SIGKILL, and restarted it. The log showed "database system was not properly shut down; automatic recovery in progress", then "redo starts"; balances were A=70 B=80.' }
        ]
      }
    },
    {
      id: 'errors',
      title: 'Errors inside a transaction, and savepoints',
      html: `
<p>PostgreSQL treats an error as fatal to the whole transaction. Later statements are refused, and even <code>COMMIT</code> rolls back:</p>
<pre><code class="language-sql">BEGIN;
INSERT INTO customers VALUES (3,'Chen');
INSERT INTO customers VALUES (1,'Duplicate');
-- ERROR:  duplicate key value violates unique constraint "customers_pkey"
INSERT INTO customers VALUES (4,'Dev');
-- ERROR:  current transaction is aborted, commands ignored until end of transaction block
COMMIT;
-- ROLLBACK            ← the server answers COMMIT with ROLLBACK; Chen is not saved either</code></pre>
<p>A <dfn data-g="savepoint">savepoint</dfn> marks a point you can roll back to without losing the whole transaction:</p>
<pre><code class="language-sql">BEGIN;
INSERT INTO customers VALUES (3,'Chen');
SAVEPOINT before_risky;
INSERT INTO customers VALUES (1,'Duplicate');   -- ERROR: duplicate key
ROLLBACK TO SAVEPOINT before_risky;
INSERT INTO customers VALUES (4,'Dev');
COMMIT;                                          -- COMMIT: Chen and Dev are saved</code></pre>
<p>In JDBC this is <code>Connection.setSavepoint()</code> and <code>rollback(savepoint)</code>. Use savepoints sparingly: if one step can fail on purpose, it usually deserves its own check before the insert (or <code>INSERT … ON CONFLICT</code>, lesson 10.3).</p>`
    },
    {
      id: 'durability',
      title: 'Durability: the write-ahead log',
      html: `
<p>Writing every changed table and index page to disk at each commit would be slow, because the pages are scattered. PostgreSQL uses a <dfn data-g="wal">write-ahead log</dfn> (WAL) instead. The rule: a change to a data file may be written only after the WAL record describing it has been flushed to durable storage. At commit, only the WAL, which is written sequentially, must be flushed. After a crash, the server replays (redoes) the log from the last checkpoint, which restores every committed change that had not reached the data files. Uncommitted work is not made visible, which is why our open debit disappeared.</p>
<p>Our crash test's log after <code>podman kill</code> and restart:</p>
<pre><code class="language-bash">LOG:  database system was not properly shut down; automatic recovery in progress
LOG:  redo starts at 0/14F4028
LOG:  redo done at 0/1568DB8 …
LOG:  database system is ready to accept connections</code></pre>
<p>The WAL page also notes that when many small transactions commit together, one log flush can commit several of them at once (group commit).</p>
<details class="deeper"><summary>🔬 Go deeper: trading durability for speed with <code>synchronous_commit</code></summary><div>
<p>PostgreSQL's default is <code>synchronous_commit = on</code> (our server showed <code>on</code>): COMMIT waits for the WAL flush. Setting it to <code>off</code>, even per transaction with <code>SET LOCAL synchronous_commit = off</code>, lets COMMIT return before the flush. The docs bound the loss window at three times <code>wal_writer_delay</code>, and stress that the risk is losing the latest commits, not corrupting the database: recovery still replays the log in order. That suits click logs, not payments. Utility commands such as <code>DROP TABLE</code> always commit synchronously. This is very different from <code>fsync = off</code>, which can corrupt data after an OS crash.</p>
<p>With replication, <code>synchronous_commit</code> also decides whether COMMIT waits for a standby (lesson 11.1). MySQL's equivalent knob for InnoDB is <code>innodb_flush_log_at_trx_commit</code> <span class="uncertain">(not researched for this lesson)</span>.</p>
</div></details>`
    },
    {
      id: 'ddl',
      title: 'DELETE vs TRUNCATE vs DROP, engine by engine',
      html: `
<p>All three remove data, at different levels:</p>
<ul>
<li><strong>DELETE</strong> (DML) removes the rows that match a <code>WHERE</code> (all rows if there is none). It is one statement that logs each deleted row, fires <code>ON DELETE</code> triggers, and checks FKs row by row.</li>
<li><strong>TRUNCATE</strong> removes all rows at once by replacing the table's storage. It is much faster on big tables and writes far less log. No <code>WHERE</code>, no <code>ON DELETE</code> triggers.</li>
<li><strong>DROP TABLE</strong> removes the table itself: data, indexes, constraints and definition.</li>
</ul>
<p>Whether TRUNCATE and DROP can be <strong>rolled back</strong> depends on the engine. PostgreSQL has <dfn data-g="transactional-ddl">transactional DDL</dfn>: <code>CREATE</code>, <code>DROP</code>, <code>TRUNCATE</code> and most other DDL take part in the transaction (a few commands, such as <code>CREATE INDEX CONCURRENTLY</code>, refuse to run inside one; ours said <code>cannot run inside a transaction block</code>). MySQL causes an <dfn data-g="implicit-commit">implicit commit</dfn> before and after DDL statements, and its "atomic DDL" only means each single DDL statement completes fully or not at all.</p>
<div class="callout"><span class="callout-title">Worked example: an implicit commit takes your pending INSERT with it</span>
<pre><code class="language-sql">-- MySQL 8.4.13
START TRANSACTION;
INSERT INTO orders(amount) VALUES (999);
DROP TABLE scratch;          -- DDL: implicit COMMIT before it runs
ROLLBACK;                    -- nothing left to roll back
SELECT COUNT(*) AS orders_now, SUM(amount = 999) AS the_999_row FROM orders;
--  orders_now = 4, the_999_row = 1     ← the INSERT was committed; scratch is gone too</code></pre>
<p>On PostgreSQL 17, <code>BEGIN; DROP TABLE orders; ROLLBACK;</code> left <code>orders</code> with all 3 rows.</p></div>`,
      widget: {
        type: 'tableviz',
        title: 'DELETE vs TRUNCATE vs DROP: measured and documented',
        frames: [
          { caption: '<p><strong>PostgreSQL 17.11</strong>, all run except the cell marked not tested. <code>orders</code> held 3 rows; an <code>AFTER DELETE</code> trigger wrote to <code>audit</code>.</p>',
            tables: [{ title: 'PostgreSQL 17 (ran)', columns: ['test', 'DELETE', 'TRUNCATE', 'DROP TABLE'],
              rows: [
                ['BEGIN; …; ROLLBACK → rows back?', 'yes (3)', 'yes (3)', 'yes (table and 3 rows)'],
                ['fires ON DELETE trigger', 'yes (audit row)', 'no (audit unchanged)', 'n/a'],
                ['identity restarts', 'no', 'no by default (next id 4); yes with RESTART IDENTITY (next id 1)', 'n/a'],
                ['parent referenced by an FK', 'checked per row', 'refused unless CASCADE (or child truncated too)', 'not tested']],
              mark: { cells: { '0,2': 'match', '0,3': 'match', '1,2': 'warn' } } }] },
          { caption: '<p><strong>MySQL 8.4.13</strong>, all run except the cells marked not tested. <code>@@autocommit = 1</code>; each test used <code>START TRANSACTION … ROLLBACK</code>.</p>',
            tables: [{ title: 'MySQL 8.4 InnoDB (ran)', columns: ['test', 'DELETE', 'TRUNCATE', 'DROP TABLE'],
              rows: [
                ['START TRANSACTION; …; ROLLBACK → rows back?', 'yes (4)', 'no (0 rows): implicit commit', 'no: table gone, and pending DML committed'],
                ['AUTO_INCREMENT restarts', 'no', 'yes (new rows got ids 1–3)', 'n/a'],
                ['parent referenced by an FK', 'checked per row', 'ERROR 1701: cannot truncate a referenced table', 'not tested']],
              mark: { cells: { '0,2': 'del', '0,3': 'del', '1,2': 'warn', '2,2': 'warn' } } }] },
          { caption: '<p><strong>Other engines</strong>, from the vendors\' documentation only (not executed here).</p>',
            tables: [{ title: 'Documented behaviour', columns: ['engine', 'TRUNCATE can roll back', 'TRUNCATE resets identity', 'DROP TABLE recoverable'],
              rows: [
                ['SQL Server', 'yes', 'yes, to the seed', 'reportedly transactional (dated source)'],
                ['Oracle', 'no', 'not checked', 'from the recycle bin with FLASHBACK TABLE, unless PURGE']] }] }
        ]
      }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, legacy models and the interview angle',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Two related writes in autocommit mode.</strong> A crash between them leaves half a business operation committed (A = 70, B = 50).</li>
<li><strong>Catching an exception without <code>rollback()</code></strong>, then reusing the connection; in PostgreSQL every later statement fails with "current transaction is aborted".</li>
<li><strong>Using the seat-booking race as an atomicity example</strong> (notes, DB p8). It is isolation.</li>
<li><strong>"DROP cannot be undone"</strong> (notes, DB p9). Inside a PostgreSQL transaction it can; Oracle has a recycle bin. In MySQL it is final, and it commits your pending work too.</li>
<li><strong>"TRUNCATE does not log individual row deletions" as the whole story</strong> (notes, DB p9). Also: it rolls back in PostgreSQL and SQL Server but not in MySQL or Oracle, skips ON DELETE triggers, is blocked by referencing FKs, and resets AUTO_INCREMENT in MySQL.</li>
<li><strong>"DELETE generates individual row delete statements"</strong> (notes, DB p9). It is one statement that logs each row.</li>
<li><strong>Running TRUNCATE on a busy PostgreSQL table.</strong> It takes an ACCESS EXCLUSIVE lock, which blocks even plain SELECTs, and the docs warn it is not MVCC-safe: a concurrent transaction using an older snapshot sees the table as empty.</li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: the textbook transaction-state diagram (notes, DB p7)</span>
<p>Active → Partially committed → Committed, with Failed → Aborted on errors, then Terminated. It is a teaching model from database textbooks, <span class="uncertain">not something PostgreSQL or MySQL expose as states (no primary source was checked for the model itself)</span>. What you can observe is simpler: in a transaction, aborted (PostgreSQL's "current transaction is aborted"), committed or rolled back.</p></aside>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Which ACID property does a unique constraint protect, and which does a crash between two UPDATEs test?" Consistency (a declared rule), and atomicity (plus durability for the committed part).</li>
<li>"What is autocommit, and why does it matter for JDBC code?" Each statement commits on its own; group related writes with <code>setAutoCommit(false)</code> or <code>@Transactional</code>.</li>
<li>"Can you roll back a TRUNCATE?" On PostgreSQL and SQL Server yes; on MySQL and Oracle no. Bonus: MySQL's implicit commit also commits the DML before it.</li>
<li>Senior: "How does a database make COMMIT durable without writing every page?" Write-ahead logging, sequential log flush, redo on recovery, group commit; and when <code>synchronous_commit = off</code> is acceptable.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Atomicity is all-or-nothing for one transaction; competing transactions are an isolation problem.',
    'JDBC connections and MySQL sessions start in autocommit mode: each statement commits alone. Group related writes with <code>setAutoCommit(false)</code> and commit or roll back explicitly.',
    'Consistency = declared constraints plus application rules; isolation = what concurrent transactions may see (only SERIALIZABLE is serial-equivalent; PostgreSQL defaults to READ COMMITTED, InnoDB to REPEATABLE READ).',
    'Durability comes from the write-ahead log: COMMIT waits for the log flush, and recovery replays it. A killed server kept the committed transfer and dropped the open one.',
    'In PostgreSQL an error aborts the whole transaction until ROLLBACK (COMMIT answers ROLLBACK); savepoints limit the damage.',
    'PostgreSQL rolls back TRUNCATE and DROP inside a transaction; MySQL commits implicitly before DDL, taking any pending DML with it. TRUNCATE skips ON DELETE triggers and is blocked by referencing FKs.'
  ],
  quiz: [
    { id: 'q1', type: 'scenario', stem: '<p>Two users try to book the last seat at the same moment. One booking succeeds; the other is told the seat is gone.</p>',
      prompt: 'Which ACID property, and which mechanism, decides this outcome?',
      choices: ['Atomicity, through rollback of the second booking', 'Isolation, through concurrency control such as row locks, a unique constraint or a serialization failure', 'Durability, through the write-ahead log', 'Consistency, through the commit record'], answer: 1,
      explain: '<p>Two concurrent transactions competing for the same data is the isolation problem. The engine resolves it with locks, a constraint violation or a serialization error, and the application retries or reports. Atomicity is about one booking being all-or-nothing (seat and payment together). The notes use this example for atomicity (DB p8).</p>' },
    { id: 'q2', type: 'mcq', prompt: 'A JDBC method runs <code>UPDATE … balance - 30 WHERE id=\'A\'</code> then <code>UPDATE … balance + 30 WHERE id=\'B\'</code> on a fresh connection. The JVM dies between them. What are the balances (start A = 100, B = 50)?',
      choices: ['A = 100, B = 50', 'A = 70, B = 50', 'A = 70, B = 80', 'The database refuses to restart until an administrator decides'], answer: 1,
      explain: '<p>A new JDBC connection is in autocommit mode, so the debit committed on its own. Our run printed <code>balances: A=70 B=50</code>. With <code>setAutoCommit(false)</code> the same crash left A = 100, B = 50.</p>' },
    { id: 'q3', type: 'fill', prompt: 'What is PostgreSQL\'s default transaction isolation level? (two words)',
      answer: 'read committed', accept: ['READ COMMITTED', 'Read Committed', 'read-committed'],
      explain: '<p><code>SHOW default_transaction_isolation</code> returned <code>read committed</code> on PostgreSQL 17. MySQL InnoDB defaults to REPEATABLE READ. Neither default is serializable (lesson 10.6).</p>' },
    { id: 'q4', type: 'tf', prompt: 'On PostgreSQL, <code>BEGIN; TRUNCATE orders; ROLLBACK;</code> leaves the rows in <code>orders</code>.', answer: true,
      explain: '<p>True. PostgreSQL DDL, including TRUNCATE and DROP TABLE, is transactional; our count went 3 → 0 inside the transaction and back to 3 after ROLLBACK. On MySQL 8.4 the same sequence left 0 rows.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'On MySQL 8.4: <code>START TRANSACTION; INSERT INTO orders(amount) VALUES (999); DROP TABLE scratch; ROLLBACK;</code>. What remains?',
      choices: ['Neither the 999 row nor any change: everything rolls back', 'The 999 row is committed and <code>scratch</code> is dropped', '<code>scratch</code> still exists, but the 999 row is gone', 'An error: DDL is not allowed inside a transaction'], answer: 1,
      explain: '<p>DDL causes an implicit commit <em>before</em> it runs, which commits the pending INSERT, and the DROP then commits itself. ROLLBACK has nothing to undo. Our run: <code>orders_now = 4, the_999_row = 1</code> and <code>SHOW TABLES LIKE \'scratch\'</code> was empty.</p>' },
    { id: 'q6', type: 'tf', prompt: 'Isolation means the database runs transactions one after another.', answer: false,
      explain: '<p>False. Transactions run concurrently. Isolation levels define which effects of concurrent transactions may be observed; only SERIALIZABLE promises a result equivalent to some serial order, and it is not the default in PostgreSQL or MySQL.</p>' },
    { id: 'q7', type: 'mcq', prompt: '<code>accounts</code> has <code>CHECK (balance &gt;= 0)</code>. A debit of 500 from an account holding 100 fails with SQLState 23514. Which ACID property is the database enforcing?',
      choices: ['Atomicity', 'Consistency', 'Isolation', 'Durability'], answer: 1,
      explain: '<p>Consistency: the database refuses a transaction that would break a declared rule (PK, UNIQUE, FK, CHECK). Rules the database does not know about remain the application\'s job.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'PostgreSQL is killed with SIGKILL just after a COMMIT returned. How is that transaction\'s change kept?',
      choices: ['It was written to every data page before COMMIT returned', 'Its WAL records were flushed before COMMIT returned, and recovery replays (redoes) them at restart', 'A standby always holds a copy', 'It is lost; durability only covers clean shutdowns'], answer: 1,
      explain: '<p>Write-ahead logging: COMMIT waits for the log flush, not the data pages. At restart our server logged "automatic recovery in progress" and "redo starts", and the committed transfer was there.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'In PostgreSQL: <code>BEGIN; INSERT (3,\'Chen\');</code> then an INSERT that violates the primary key, then <code>INSERT (4,\'Dev\'); COMMIT;</code>. What is saved?',
      choices: ['Chen and Dev', 'Only Chen', 'Nothing: the error aborted the transaction and COMMIT answers ROLLBACK', 'Only Dev'], answer: 2,
      explain: '<p>After an error PostgreSQL ignores further commands ("current transaction is aborted …") and turns COMMIT into ROLLBACK. A savepoint before the risky insert lets you roll back just that part; with it, Chen and Dev were both saved.</p>' },
    { id: 'q10', type: 'mcq', prompt: '<code>orders</code> has an <code>AFTER DELETE … FOR EACH ROW</code> trigger that writes to <code>audit</code>. What happens to <code>audit</code> on <code>TRUNCATE orders</code> in PostgreSQL?',
      choices: ['One audit row per removed order', 'One audit row in total', 'No audit rows: TRUNCATE does not fire ON DELETE triggers', 'TRUNCATE fails because a trigger exists'], answer: 2,
      explain: '<p>TRUNCATE removes the table\'s storage without visiting rows, so ON DELETE triggers do not fire (PostgreSQL has separate ON TRUNCATE triggers). In our run DELETE added an audit row and TRUNCATE added none.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Atomicity?', back: 'All of one transaction\'s changes happen, or none do. Mechanism: rollback of uncommitted work, including after a crash.' },
    { id: 'f2', front: 'Consistency (ACID)?', back: 'A transaction takes the data from one valid state to another. The DB enforces declared constraints; other invariants are the application\'s job.' },
    { id: 'f3', front: 'Isolation?', back: 'Rules for what concurrent transactions may see of each other. Only SERIALIZABLE is serial-equivalent. Defaults: PG READ COMMITTED, InnoDB REPEATABLE READ.' },
    { id: 'f4', front: 'Durability?', back: 'Once COMMIT returns, the change survives crashes: the commit\'s WAL records are flushed first, and recovery replays them.' },
    { id: 'f5', front: 'Autocommit defaults?', back: 'JDBC connections: on. MySQL sessions: on (<code>@@autocommit = 1</code>). Each statement is its own transaction until you open one.' },
    { id: 'f6', front: 'JDBC transaction pattern?', back: '<code>setAutoCommit(false)</code>; do the work; <code>commit()</code>; on exception <code>rollback()</code> and rethrow.' },
    { id: 'f7', front: 'Error inside a PostgreSQL transaction?', back: 'The transaction is aborted: later statements fail and COMMIT becomes ROLLBACK. Use a savepoint to recover part of it.' },
    { id: 'f8', front: 'TRUNCATE rollback per engine?', back: 'PostgreSQL and SQL Server: yes. MySQL and Oracle: no (MySQL commits implicitly).' },
    { id: 'f9', front: 'MySQL implicit commit?', back: 'DDL (and some other statements) commits the current transaction before running, so pending DML is committed too, and then commits itself.' },
    { id: 'f10', front: 'TRUNCATE vs DELETE besides speed?', back: 'TRUNCATE: no WHERE, no ON DELETE triggers, blocked by referencing FKs, resets AUTO_INCREMENT in MySQL (PG only with RESTART IDENTITY), ACCESS EXCLUSIVE lock in PG.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Fix the transfer.</strong> This method loses money if the JVM dies between the two calls, and leaves a half-done transfer if <code>credit</code> throws. Rewrite it.</p><pre><code class="language-java">void transfer(DataSource ds, String from, String to, int amount) throws SQLException {\n    try (Connection c = ds.getConnection()) {\n        debit(c, from, amount);\n        credit(c, to, amount);\n    }\n}</code></pre>',
      hint: '<p>What is the connection\'s autocommit mode? Where should the commit and rollback go?</p>',
      solution: '<pre><code class="language-java">void transfer(DataSource ds, String from, String to, int amount) throws SQLException {\n    try (Connection c = ds.getConnection()) {\n        c.setAutoCommit(false);\n        try {\n            debit(c, from, amount);\n            credit(c, to, amount);   // throws if no row was updated\n            c.commit();\n        } catch (SQLException | RuntimeException e) {\n            c.rollback();\n            throw e;\n        }\n    }\n}</code></pre><p>With this shape, our runs left A = 100, B = 50 both after a crash before the commit and after a failed credit. Also make <code>debit</code> compute in SQL (<code>SET balance = balance - ?</code>) and add <code>CHECK (balance &gt;= 0)</code> so an overdraft fails inside the transaction. In Spring, <code>@Transactional</code> does the same (lesson 12.10); if the pool hands out connections, restore autocommit or let the pool do it.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Vendor table.</strong> Without looking above, fill in for PostgreSQL and MySQL: (1) does <code>TRUNCATE</code> inside a transaction roll back? (2) does <code>DROP TABLE</code>? (3) does TRUNCATE restart the identity/AUTO_INCREMENT? (4) can you TRUNCATE a table that another table references with an FK?</p>',
      solution: '<p><strong>PostgreSQL 17</strong>: (1) yes; (2) yes; (3) only with <code>RESTART IDENTITY</code> (without it, the next id was 4); (4) no: "cannot truncate a table referenced in a foreign key constraint" unless you add <code>CASCADE</code> or truncate the child in the same statement. <strong>MySQL 8.4</strong>: (1) no, implicit commit (0 rows after ROLLBACK); (2) no, and it commits pending DML too; (3) yes (new rows got ids 1–3); (4) no, ERROR 1701. All observed on 2026-12-10.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Database_29Dec25.pdf', pages: '6–9', note: 'ACID, transaction states, DELETE/DROP/TRUNCATE; corrected (atomicity and isolation examples, serialized, COMMIT every change, ACID theorem, DROP cannot be undone, TRUNCATE caveats)' },
    { kind: 'web', title: 'PostgreSQL docs: 13.2 Transaction Isolation', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/transaction-iso.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'PostgreSQL docs: TRUNCATE', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/sql-truncate.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'PostgreSQL docs: Write-Ahead Logging (WAL)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/wal-intro.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'PostgreSQL docs: Asynchronous Commit', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/wal-async-commit.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'java.sql.Connection (Java SE 25 API): auto-commit mode', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.sql/java/sql/Connection.html', retrieved: '2026-12-03' },
    { kind: 'web', title: 'MySQL 8.4 Reference Manual: autocommit, Commit, and Rollback', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-autocommit-commit-rollback.html', retrieved: '2026-12-03' },
    { kind: 'web', title: 'MySQL 8.4 Reference Manual: Statements That Cause an Implicit Commit', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/implicit-commit.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4 Reference Manual: Atomic Data Definition Statement Support', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/atomic-ddl.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4 Reference Manual: TRUNCATE TABLE', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/truncate-table.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MySQL 8.4 Reference Manual: Transaction Isolation Levels', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'TRUNCATE TABLE (Transact-SQL)', publisher: 'Microsoft Learn', url: 'https://learn.microsoft.com/en-us/sql/t-sql/statements/truncate-table-transact-sql', retrieved: '2026-12-02' },
    { kind: 'web', title: 'TRUNCATE TABLE (Oracle Database 23ai SQL Language Reference)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/23/sqlrf/TRUNCATE-TABLE.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'DROP TABLE (Oracle Database 23ai SQL Language Reference)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/23/sqlrf/DROP-TABLE.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Transactional DDL in PostgreSQL: A Competitive Analysis (dated, 2012; SQL Server DROP claim)', publisher: 'PostgreSQL Wiki', url: 'https://wiki.postgresql.org/wiki/Transactional_DDL_in_PostgreSQL:_A_Competitive_Analysis', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'On 2026-12-10: Transfer.java on Temurin 25.0.5.1 with PostgreSQL JDBC 42.7.8 against PostgreSQL 17.11 (autocommit default, crash with and without a transaction, rollback, CHECK violation); the SQL for errors, savepoints, DELETE/TRUNCATE/DROP, triggers and identity on PostgreSQL 17.11; a SIGKILL crash and WAL recovery of a postgres:17-alpine container; autocommit, isolation default, TRUNCATE/DROP implicit commit, AUTO_INCREMENT reset and FK refusal on MySQL 8.4.13. SQL Server and Oracle rows come from documentation only.' }
  ]
});
})();
