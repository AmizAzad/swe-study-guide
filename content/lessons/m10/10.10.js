/* Lesson 10.10 — JDBC, connection pooling (HikariCP) & SQL injection.
   NEW research (2026-12-10): HikariCP README and wiki "About Pool Sizing", Java SE 25 java.sql javadoc,
   OWASP SQL Injection Prevention Cheat Sheet, pgJDBC server-prepare docs, Connector/J prepared-statement
   properties, PostgreSQL connection establishment. Every output shown was produced by
   scratchpad verify/10.10/JdbcDemo.java and ConnCost.java on Temurin 25.0.5.1 against PostgreSQL 17.11
   (pgJDBC 42.7.8) and MySQL 8.4.13 (Connector/J 9.5.0), HikariCP 7.1.0, 2026-12-10. */
LP.registerLesson({
  id: '10.10',
  title: 'JDBC, connection pooling (HikariCP) & SQL injection',
  objectives: [
    'Write JDBC code with PreparedStatement, try-with-resources and an explicit transaction.',
    'Explain why string-built SQL is injectable, what a bind parameter really sends, and where parameters cannot help (identifiers, ORDER BY).',
    'Explain why connection pools exist and read HikariCP\'s main settings and timeout errors.',
    'Size a pool with Little\'s law and the HikariCP guidance, and avoid pool-locking deadlocks.'
  ],
  sections: [
    {
      id: 'jdbc',
      title: 'JDBC in one screen',
      html: `
<p>JDBC (<code>java.sql</code>) is the standard Java API every relational driver implements, and Hibernate, Spring's <code>JdbcClient</code> and jOOQ are all built on top of it. Four types do the work:</p>
<ol>
<li><code>DataSource</code>: a factory for connections, usually a pool. The <code>DriverManager</code> javadoc itself says a <code>DataSource</code> is the preferred way to connect.</li>
<li><code>Connection</code>: one session with the database (one PostgreSQL server process, one MySQL thread). It owns the transaction.</li>
<li><code>PreparedStatement</code>: SQL text with <code>?</code> <dfn data-g="bind-parameter">placeholders</dfn>, filled in with typed setters such as <code>setLong(1, id)</code>.</li>
<li><code>ResultSet</code>: a cursor over the rows.</li>
</ol>
<div class="callout"><span class="callout-title">Worked example: a correct DAO method</span>
<pre><code class="language-java">public Optional&lt;User&gt; findByName(String name) throws SQLException {
    String sql = "SELECT id, name, role FROM users WHERE name = ?";
    try (Connection c = dataSource.getConnection();               // borrowed from the pool
         PreparedStatement ps = c.prepareStatement(sql)) {
        ps.setString(1, name);                                   // value travels separately from the SQL
        try (ResultSet rs = ps.executeQuery()) {
            return rs.next() ? Optional.of(new User(rs.getInt("id"), rs.getString("name"), rs.getString("role")))
                             : Optional.empty();
        }
    }                                                            // closed in reverse order; close() returns c to the pool
}

public void transfer(long from, long to, long amount) throws SQLException {
    try (Connection c = dataSource.getConnection()) {
        c.setAutoCommit(false);                                  // new connections start in auto-commit mode
        try (PreparedStatement debit = c.prepareStatement("UPDATE accounts SET balance = balance - ? WHERE id = ?");
             PreparedStatement credit = c.prepareStatement("UPDATE accounts SET balance = balance + ? WHERE id = ?")) {
            debit.setLong(1, amount);  debit.setLong(2, from);  debit.executeUpdate();
            credit.setLong(1, amount); credit.setLong(2, to);   credit.executeUpdate();
            c.commit();
        } catch (SQLException e) {
            c.rollback();
            throw e;
        }
    }
}</code></pre>
<p>Both drivers reported <code>getAutoCommit() == true</code> for a new connection (pgJDBC 42.7.8 and Connector/J 9.5.0), as the <code>Connection</code> javadoc says. With auto-commit on, each statement commits by itself, so the two UPDATEs of a transfer would not be atomic (lesson 10.5).
<code>balance = balance - ?</code> also avoids the lost update from lesson 10.6.</p></div>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: <code>Class.forName("…Driver")</code></span>
<p>Old tutorials load the driver class by hand. Since JDBC 4.0 (Java 6), <code>DriverManager</code> finds drivers on the classpath through the service-provider mechanism, so the call is unnecessary. Our demos never call it.
Likewise <code>oracle.jdbc.driver.OracleDriver</code> is deprecated in favour of <code>oracle.jdbc.OracleDriver</code>. In application code, inject a pooled <code>DataSource</code> instead of calling <code>DriverManager</code> at all.</p></aside>`
    },
    {
      id: 'injection',
      title: 'SQL injection, demonstrated',
      html: `
<p><dfn data-g="sql-injection">SQL injection</dfn> happens when user input is glued into SQL text, so the input can change the <em>structure</em> of the query instead of just supplying a value.
OWASP's cheat sheet lists the primary defences in order: parameterized queries, allow-list input validation, and (strongly discouraged) manual escaping.</p>
<div class="callout"><span class="callout-title">Worked example: the same search, two ways (real runs)</span>
<p>Table <code>users</code>: (101, ana, admin), (102, ben, user), (103, cy, user). The attacker types the name <code>x' OR '1'='1</code>.</p>
<pre><code class="language-java">// 1. String building
String sql = "SELECT id, name, role FROM users WHERE name = '" + name + "'";
// SQL actually executed: SELECT id, name, role FROM users WHERE name = 'x' OR '1'='1'
// rows: [101:ana:admin, 102:ben:user, 103:cy:user]      ← every user, including the admin

// 2. PreparedStatement
PreparedStatement ps = c.prepareStatement("SELECT id, name, role FROM users WHERE name = ?");
ps.setString(1, name);
// rows: []                                             ← nobody is literally called "x' OR '1'='1"</code></pre>
<p>Both engines gave exactly these results. What reached each server explains why:</p>
<ul>
<li><strong>PostgreSQL</strong> (server statement log): <code>execute &lt;unnamed&gt;: SELECT … WHERE name = $1</code> with <code>Parameters: $1 = 'x'' OR ''1''=''1'</code>. The SQL text and the value travel separately; the value can never become SQL.</li>
<li><strong>MySQL</strong> (general query log): <code>SELECT … WHERE name = 'x'' OR ''1''=''1'</code>. Connector/J defaults to <code>useServerPrepStmts=false</code>, so it builds the final text on the client, escaping the value correctly. That is still safe, because the driver does the escaping with full knowledge of the server's rules. Hand-written escaping is the version OWASP discourages.</li>
</ul></div>
<p><strong>Numbers are injectable too.</strong> <code>"… WHERE id = " + id</code> with <code>id = "101 OR 1=1"</code> returned all three users in both engines. Bind numbers with a numeric setter (<code>setInt</code>, <code>setLong</code>) after parsing them.
Binding that string with <code>setString</code> is not injection, but it behaves differently per engine: PostgreSQL refused it (<code>operator does not exist: integer = character varying</code>), while MySQL silently converted <code>'101 OR 1=1'</code> to 101 and returned ana.</p>
<h3>What a placeholder cannot do</h3>
<p>Placeholders stand for <em>values</em> only. Table names, column names, <code>ASC</code>/<code>DESC</code> and keywords cannot be bound. <code>ORDER BY ?</code> bound to <code>"id"</code> is legal SQL, but it sorts by the constant string 'id', so the rows came back unsorted ([101, 102, 103] for a DESC request) in both engines.
For these parts use an <dfn data-g="allow-list">allow-list</dfn>: map the user's choice to a fixed set of identifiers you wrote yourself.</p>
<pre><code class="language-java">private static final Map&lt;String, String&gt; SORTABLE = Map.of("id", "id", "name", "name");

String column = SORTABLE.getOrDefault(requestedSort, "id");   // "id; DROP TABLE users" → "id"
String dir = "desc".equalsIgnoreCase(requestedDir) ? "DESC" : "ASC";
String sql = "SELECT id, name, role FROM users ORDER BY " + column + " " + dir;   // only our own strings are concatenated</code></pre>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li>Building SQL with <code>+</code> or <code>String.format</code>, even "just for an internal tool" or "just for numbers".</li>
<li>Escaping quotes by hand instead of binding (OWASP: do not manually escape untrusted values).</li>
<li>Binding values but concatenating an unchecked sort column or table name.</li>
<li>Assuming a stored procedure is safe: OWASP notes that binding the call does not protect dynamic SQL built <em>inside</em> the procedure.</li>
<li>Connecting as a superuser. Least privilege (no DDL, no access to other schemas) limits the damage when something slips through.</li>
</ul></aside>`
    },
    {
      id: 'spot-the-bug',
      title: 'Spot the bug: three classic JDBC mistakes',
      html: `
<p>The first bug is from the original notes (Database p.11): a <code>PreparedStatement</code> without a placeholder. We ran it on both drivers. The other two are the patterns behind most JDBC incidents.</p>`,
      widget: {
        type: 'codecompare',
        title: 'UserDao: placeholder, injection and leak',
        intro: '<p>Look at the SQL text in each method, how values get into it, and what happens to the connection if an exception is thrown.</p>',
        lang: 'java',
        buggy:
'public User findById(int userId) throws SQLException {\n' +
'    Connection conn = dataSource.getConnection();\n' +
'    String sql = "SELECT * FROM users WHERE user_id = 101";\n' +
'    PreparedStatement ps = conn.prepareStatement(sql);\n' +
'    ps.setInt(1, userId);\n' +
'    ResultSet rs = ps.executeQuery();\n' +
'    return rs.next() ? map(rs) : null;\n' +
'}\n' +
'\n' +
'public List<User> search(String name) throws SQLException {\n' +
'    try (Connection conn = dataSource.getConnection();\n' +
'         Statement st = conn.createStatement();\n' +
'         ResultSet rs = st.executeQuery(\n' +
'             "SELECT * FROM users WHERE name = \'" + name + "\'")) {\n' +
'        return mapAll(rs);\n' +
'    }\n' +
'}\n',
        bugs: [
          { lines: [3, 5], text: '<strong>No placeholder (notes, Database p.11).</strong> The SQL has no <code>?</code>, so parameter 1 does not exist and <code>setInt(1, …)</code> throws <code>SQLException</code>. pgJDBC 42.7.8: <em>"The column index is out of range: 1, number of columns: 0."</em> (SQLState 22023). Connector/J 9.5.0: <em>"Parameter index out of range (1 &gt; number of parameters, which is 0)."</em> (SQLState S1009). The literal 101 also ignores the argument. Write <code>WHERE user_id = ?</code>.' },
          { lines: [2, 4, 6, 7], text: '<strong>Leaked connection.</strong> Nothing closes the Connection, PreparedStatement or ResultSet. With a pool, each call keeps one connection borrowed forever; after <code>maximumPoolSize</code> calls (10 by default) every caller waits <code>connectionTimeout</code> (30 s) and fails. Use try-with-resources. HikariCP\'s <code>leakDetectionThreshold</code> can log the code that borrowed a connection for too long.' },
          { lines: [12, 13, 14], text: '<strong>SQL injection.</strong> The name is pasted into the SQL text. <code>x\' OR \'1\'=\'1</code> returned every user on both engines. Use a <code>PreparedStatement</code> with <code>name = ?</code> and <code>setString</code>.' }
        ],
        fixed:
'public Optional<User> findById(int userId) throws SQLException {\n' +
'    String sql = "SELECT id, name, role FROM users WHERE user_id = ?";\n' +
'    try (Connection conn = dataSource.getConnection();\n' +
'         PreparedStatement ps = conn.prepareStatement(sql)) {\n' +
'        ps.setInt(1, userId);\n' +
'        try (ResultSet rs = ps.executeQuery()) {\n' +
'            return rs.next() ? Optional.of(map(rs)) : Optional.empty();\n' +
'        }\n' +
'    }\n' +
'}\n' +
'\n' +
'public List<User> search(String name) throws SQLException {\n' +
'    String sql = "SELECT id, name, role FROM users WHERE name = ?";\n' +
'    try (Connection conn = dataSource.getConnection();\n' +
'         PreparedStatement ps = conn.prepareStatement(sql)) {\n' +
'        ps.setString(1, name);\n' +
'        try (ResultSet rs = ps.executeQuery()) {\n' +
'            return mapAll(rs);\n' +
'        }\n' +
'    }\n' +
'}\n',
        fixedNote: '<p>Every resource is closed in reverse order, even when an exception is thrown, and both values are bound. Selecting named columns instead of <code>*</code> keeps the mapping stable when columns are added.</p>'
      }
    },
    {
      id: 'pooling',
      title: 'Why connection pools exist, and HikariCP',
      html: `
<p>Opening a database connection is expensive: a TCP handshake, authentication, and in PostgreSQL a brand-new server process for each connection (its "process per user" model). A <dfn data-g="connection-pool">connection pool</dfn> opens a few connections once and lends them out. <code>close()</code> on a pooled connection returns it to the pool instead of closing it.</p>
<div class="callout"><span class="callout-title">Worked example: open versus borrow (measured)</span>
<p>50 timed calls each, after a warm-up, from JDK 25 to the local PostgreSQL 17 container:</p>
<ul><li><code>DriverManager.getConnection(…)</code>: median <strong>18.26 ms</strong> (min 11.97, max 58.30).</li>
<li><code>hikariDataSource.getConnection()</code> from a warm pool: median <strong>0.005 ms</strong>.</li></ul>
<p>One laptop and a local container, so treat the numbers as an order of magnitude. Over a real network, with TLS, the gap is usually larger.</p></div>
<p>HikariCP is the pool in Spring Boot's managed dependency set (Boot 4.2 manages HikariCP 7.1.0). Its defaults, read from the running pool (HikariCP 7.1.0) and matching the README:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Setting</th><th scope="col">Default</th><th scope="col">Meaning</th></tr></thead><tbody>
<tr><td><code>maximumPoolSize</code></td><td>10</td><td>Maximum connections, idle and in use.</td></tr>
<tr><td><code>minimumIdle</code></td><td>same as maximumPoolSize</td><td>The README recommends leaving it unset, so the pool stays fixed-size.</td></tr>
<tr><td><code>connectionTimeout</code></td><td>30,000 ms</td><td>How long <code>getConnection()</code> waits before throwing <code>SQLTransientConnectionException</code>.</td></tr>
<tr><td><code>idleTimeout</code></td><td>600,000 ms</td><td>Idle connections above minimumIdle are retired.</td></tr>
<tr><td><code>maxLifetime</code></td><td>1,800,000 ms</td><td>Connections are replaced after 30 minutes. Set it a few seconds shorter than any database or network connection time limit.</td></tr>
<tr><td><code>keepaliveTime</code></td><td>120,000 ms</td><td>How often idle connections are pinged to keep them from timing out (must be less than maxLifetime).</td></tr>
<tr><td><code>leakDetectionThreshold</code></td><td>0 (off)</td><td>If set, logs a warning with the borrower's stack trace when a connection is out longer than this.</td></tr>
<tr><td><code>autoCommit</code></td><td>true</td><td>Auto-commit state of connections handed out.</td></tr></tbody></table></div>
<p>When the pool is empty, callers wait. With <code>maximumPoolSize=2</code>, <code>connectionTimeout=1000</code> and both connections borrowed, a third borrower failed after about one second with:</p>
<pre><code class="language-bash">java.sql.SQLTransientConnectionException: demo - Connection is not available, request timed out after 1005ms (total=2, active=2, idle=0, waiting=0)</code></pre>
<p>Read the numbers in that message during an incident: <code>active</code> equal to <code>total</code> means every connection is busy, either with slow queries or because code is holding connections (leaks, long transactions, remote calls inside a transaction).</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: Hibernate's built-in pool (notes, Hibernate p.3)</span>
<p><code>hibernate.connection.pool_size=10</code> configures Hibernate's own simple pool. The Hibernate 7 user guide says that pool is not supported for production use. Use HikariCP (or another production pool) through a <code>DataSource</code>.</p></aside>`
    },
    {
      id: 'sizing',
      title: 'How big should the pool be?',
      html: `
<p>Bigger is not better. A database server has a fixed number of CPU cores and disks; past a point, more concurrent queries just queue inside the database and compete for locks and memory.
The HikariCP wiki page "About Pool Sizing" describes an Oracle performance demonstration in which cutting the pool from 2,048 to 96 connections dropped response times from about 100 ms to about 2 ms. Its advice: "You want a small pool, saturated with threads waiting for connections."</p>
<p>Two tools give a starting number:</p>
<ul>
<li><strong><dfn data-g="littles-law">Little's law</dfn></strong>: connections in use on average = request rate × time each request holds a connection. 400 requests/s × 0.020 s of database time = <strong>8</strong> busy connections on average. Add headroom for bursts, not a factor of 25.</li>
<li><strong>The HikariCP / PostgreSQL rule of thumb</strong>: connections ≈ (database cores × 2) + effective spindle count (0 if the data fits in memory). For a 4-core server with one disk: (4 × 2) + 1 = 9. The wiki calls this a starting point to test around, not a law.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: pool-locking deadlock (real run)</span>
<p>Some code needs two connections at once, for example Spring <code>REQUIRES_NEW</code>, which suspends the outer transaction and opens a new one on a second connection (lesson 12.10). With a pool of 2, two threads each borrowed one connection and then asked for a second:</p>
<pre><code class="language-bash">thread 1 second getConnection() failed after 1006 ms: SQLTransientConnectionException
thread 2 second getConnection() failed after 1006 ms: SQLTransientConnectionException</code></pre>
<p>Each thread waits for a connection the other one holds. The wiki's minimum to rule this out is <strong>pool size = T<sub>n</sub> × (C<sub>m</sub> − 1) + 1</strong>, where T<sub>n</sub> is the maximum number of threads and C<sub>m</sub> the most connections one thread holds at once: 2 × (2 − 1) + 1 = 3 here. Better still, avoid needing two connections per thread.</p></div>`,
      widget: { type: 'calc', title: 'Pool size estimate',
        intro: '<p>A starting point to load-test around, not an answer. Measure your real database time per request.</p>',
        inputs: [
          { id: 'rps', label: 'Requests per second at peak', value: 400, min: 0, max: 1000000, step: 1 },
          { id: 'dbms', label: 'Time each request holds a connection (ms)', value: 20, min: 0, max: 600000, step: 1, help: 'With open-in-view or a transaction around remote calls, this is the whole request time, not just query time.' },
          { id: 'threads', label: 'Max concurrent request threads using the DB', value: 50, min: 1, max: 100000, step: 1 },
          { id: 'cm', label: 'Connections one thread holds at once (REQUIRES_NEW depth + 1)', value: 1, min: 1, max: 10, step: 1 },
          { id: 'cores', label: 'Database server cores', value: 4, min: 1, max: 512, step: 1 }
        ],
        compute: function (v) {
          var busy = v.rps * v.dbms / 1000;
          var deadlockMin = v.cm > 1 ? v.threads * (v.cm - 1) + 1 : 1;
          var rule = v.cores * 2 + 1;
          var rows = [
            { label: 'Busy connections on average (Little\'s law)', value: (Math.round(busy * 10) / 10).toLocaleString('en-US') },
            { label: 'Rule-of-thumb start (cores × 2 + 1 disk)', value: rule },
            { label: 'Minimum to avoid pool-locking (Tn × (Cm − 1) + 1)', value: v.cm > 1 ? deadlockMin.toLocaleString('en-US') : 'n/a (one connection per thread)', emph: v.cm > 1 }
          ];
          var warn = '';
          if (busy > rule * 2) warn = 'Average demand is far above what the database cores can run in parallel. Shorten the time a connection is held (faster queries, no remote calls inside transactions) before adding connections.';
          else if (v.cm > 1 && deadlockMin > rule * 4) warn = 'Holding several connections per thread forces a large pool. Remove the nested connection (REQUIRES_NEW) or cap the number of threads that can reach this code.';
          return { rows: rows, warn: warn || undefined,
            explain: '<p>' + v.rps + ' req/s × ' + v.dbms + ' ms = ' + (Math.round(busy * 10) / 10) + ' connections busy on average. Leave headroom for bursts, then load-test. Requests beyond the pool wait (up to connectionTimeout) rather than overloading the database.</p>' };
        } }
    },
    {
      id: 'wrap-up',
      title: 'Mistakes, interview angle and going deeper',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes, collected</span><ul>
<li>A <code>PreparedStatement</code> whose SQL has no <code>?</code>, then <code>setInt(1, …)</code> (notes, Database p.11): <code>SQLException</code>, parameter index out of range.</li>
<li>Literal values pasted into SQL with <code>Statement</code> (the notes' p.11 snippets do this with constants; with user input it is injection).</li>
<li>Not closing connections: use try-with-resources every time, and turn on <code>leakDetectionThreshold</code> in test environments.</li>
<li>"Huge pool for safety": hundreds of connections overload the database; size from measurements.</li>
<li><code>hibernate.connection.pool_size</code> in production (notes, Hibernate p.3).</li>
<li>Holding a connection across an HTTP call, a message send or user think-time.</li>
</ul></aside>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why is a pool of 500 connections usually slower than 20?" The database can only run about as many queries as it has cores (plus I/O waits); extra connections add context switching, lock contention and memory, and the HikariCP wiki reports 2,048 → 96 connections cutting latency from ~100 ms to ~2 ms.</li>
<li>"Can PreparedStatement prevent injection in ORDER BY?" No: identifiers cannot be bound (<code>ORDER BY ?</code> sorts by a constant). Use an allow-list.</li>
<li>"Is MySQL's PreparedStatement really parameterized?" By default Connector/J escapes and inlines values on the client (<code>useServerPrepStmts=false</code>). It is still safe because the driver escapes correctly; set <code>useServerPrepStmts=true</code> for server-side prepared statements.</li>
<li>Senior: "Pool exhaustion started after we added REQUIRES_NEW audit logging." Each request now needs two connections; under load threads hold one and wait for another. Use T<sub>n</sub> × (C<sub>m</sub> − 1) + 1 or remove the nested transaction.</li></ul></aside>
<details class="deeper"><summary>🔬 Go deeper: server-side prepares, batching and virtual threads</summary><div>
<p><strong>pgJDBC server-side prepares.</strong> pgJDBC always sends parameters separately (extended protocol). After a <code>PreparedStatement</code> has been executed <code>prepareThreshold</code> times (default 5), the driver switches to a named server-side statement, so later executions skip parsing.</p>
<p><strong>Batching.</strong> <code>addBatch()</code>/<code>executeBatch()</code> sends many parameter sets in one round trip. Connector/J can additionally rewrite batched INSERTs into multi-row statements (<code>rewriteBatchedStatements</code>) <span class="uncertain">(default and exact behaviour not re-checked for Connector/J 9.5)</span>. Lesson 12.11 covers batching through Hibernate.</p>
<p><strong>Virtual threads.</strong> Java 21+ virtual threads (lesson 6.9) make it cheap to have thousands of request threads, but the pool still has, say, 10 connections. The pool becomes the concurrency limit, which is what you want; just make sure <code>connectionTimeout</code> and request timeouts are set deliberately. Lesson 14.5 discusses the trade-off.</p>
</div></details>`
    }
  ],
  takeaways: [
    'JDBC: DataSource → Connection → PreparedStatement → ResultSet, all in try-with-resources. New connections are in auto-commit mode; turn it off for multi-statement transactions.',
    'String-built SQL is injectable: x\' OR \'1\'=\'1 returned every user. Bound parameters returned none, because the value never becomes SQL.',
    'Placeholders bind values only. Table names, columns and ASC/DESC need an allow-list.',
    'Pools exist because opening a connection is slow (about 18 ms here, versus 0.005 ms to borrow) and each PostgreSQL connection is a server process.',
    'HikariCP defaults: 10 connections, 30 s connectionTimeout, 30 min maxLifetime. A timeout message with active = total means every connection is busy or leaked.',
    'Size pools small: Little\'s law (rps × hold time) and cores × 2 + spindles as a start, then load-test. Threads needing two connections need Tn × (Cm − 1) + 1.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'The notes\' code (Database p.11) prepares <code>"SELECT * FROM users WHERE user_id = 101"</code> and then calls <code>ps.setInt(1, 101)</code>. What happens?',
      choices: ['<code>setInt</code> throws SQLException: parameter index 1 does not exist', 'The query runs and returns user 101', 'The query returns no rows', 'It compiles to <code>user_id = 101 AND 101</code>'], answer: 0,
      explain: '<p>The SQL has no <code>?</code>, so there is no parameter 1. pgJDBC: "The column index is out of range: 1, number of columns: 0." Connector/J: "Parameter index out of range (1 &gt; number of parameters, which is 0)." Use <code>WHERE user_id = ?</code>.</p>' },
    { id: 'q2', type: 'tf', prompt: 'A new JDBC Connection starts with auto-commit turned on.', answer: true,
      explain: '<p>True, per the <code>Connection</code> javadoc, and both drivers reported <code>getAutoCommit() == true</code>. Each statement then commits on its own until you call <code>setAutoCommit(false)</code>.</p>' },
    { id: 'q3', type: 'scenario', stem: '<p>A search endpoint runs <code>"SELECT id, name, role FROM users WHERE name = \'" + name + "\'"</code>. A user submits <code>x\' OR \'1\'=\'1</code>.</p>',
      prompt: 'What did the query return on PostgreSQL 17 and MySQL 8.4?',
      choices: ['All three users, including the admin', 'No rows', 'A syntax error', 'Only the first user'], answer: 0,
      explain: '<p>The quote closes the string and <code>OR \'1\'=\'1\'</code> is true for every row. With <code>PreparedStatement</code> and <code>setString</code>, the same input returned no rows on both engines.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'You bind a sort column with <code>ORDER BY ?</code> and <code>setString(1, "id")</code>, asking for DESC. What happens?',
      choices: ['The query runs, but sorts by the constant \'id\', so the order is not by id', 'The rows are sorted by id descending', 'The driver throws SQLException', 'It is an injection vulnerability'], answer: 0,
      explain: '<p>Placeholders are values, so this is <code>ORDER BY \'id\'</code>: every row has the same sort key. Both engines returned 101, 102, 103 for a DESC request. Map the requested column through an allow-list.</p>' },
    { id: 'q5', type: 'fill', prompt: 'What is HikariCP\'s default <code>maximumPoolSize</code>?',
      answer: '10', accept: ['ten'],
      explain: '<p>10, per the HikariCP README, and the running pool reported the same. <code>minimumIdle</code> defaults to the same value, which makes a fixed-size pool.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'A service handles 400 requests/s, and each request holds a database connection for 20 ms. About how many connections are busy on average?',
      choices: ['8', '20', '400', '80'], answer: 0,
      explain: '<p>Little\'s law: 400 × 0.020 s = 8. Add headroom for bursts, then load-test. Busy connections are set by hold time, so shortening transactions shrinks the pool you need.</p>' },
    { id: 'q7', type: 'scenario', stem: '<p>After adding an audit log written in a <code>REQUIRES_NEW</code> transaction, a service with a 10-connection pool and 50 request threads times out under load with <code>Connection is not available … (total=10, active=10, idle=0, waiting=…)</code>, although the database is nearly idle.</p>',
      prompt: 'What is the most likely cause?',
      choices: ['Pool-locking: threads hold one connection and wait for a second one that only other waiting threads could release', 'The database has run out of CPU', 'HikariCP\'s maxLifetime is too short', 'Auto-commit is turned on'], answer: 0,
      explain: '<p>REQUIRES_NEW needs a second connection while the first is still held. If all 10 are held by threads waiting for a second, nobody can proceed until connectionTimeout. The minimum deadlock-free size is T<sub>n</sub> × (C<sub>m</sub> − 1) + 1 = 50 × 1 + 1 = 51; better to remove the nested connection.</p>' },
    { id: 'q8', type: 'tf', prompt: 'With MySQL Connector/J\'s default settings, a PreparedStatement sends the SQL text and the parameter values to the server separately.', answer: false,
      explain: '<p>False. <code>useServerPrepStmts</code> defaults to false, and the general query log showed the escaped value inlined: <code>WHERE name = \'x\'\' OR \'\'1\'\'=\'\'1\'</code>. It is still injection-safe because the driver escapes it. PostgreSQL\'s log showed <code>$1</code> plus a separate parameter.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'According to the HikariCP wiki, what is a reasonable starting pool size for a database server with 4 cores and one disk?',
      choices: ['About 9 or 10: (4 × 2) + 1', '400, one per request per second', '4, exactly one per core', '1,000, to be safe'], answer: 0,
      explain: '<p>The wiki quotes the PostgreSQL rule of thumb connections ≈ cores × 2 + effective spindles, and calls it a starting point to test around.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'JDBC object chain', back: 'DataSource → Connection → PreparedStatement → ResultSet, each in try-with-resources (closed in reverse order).' },
    { id: 'f2', front: 'Auto-commit default', back: 'On for every new JDBC Connection (and for HikariCP\'s autoCommit). Turn it off for a multi-statement transaction, then commit or roll back.' },
    { id: 'f3', front: 'Why bind parameters stop injection', back: 'The value is sent (or correctly escaped by the driver) as data, so it cannot change the SQL structure.' },
    { id: 'f4', front: 'What cannot be a ? placeholder', back: 'Identifiers and keywords: table/column names, ORDER BY column, ASC/DESC. Use an allow-list.' },
    { id: 'f5', front: 'OWASP primary defences, in order', back: 'Parameterized queries; allow-list input validation; manual escaping (strongly discouraged). Plus least privilege.' },
    { id: 'f6', front: 'Why pool connections?', back: 'Opening one costs a handshake, authentication and (PostgreSQL) a server process: ~18 ms here vs ~0.005 ms to borrow from a warm pool.' },
    { id: 'f7', front: 'HikariCP defaults', back: 'maximumPoolSize 10, minimumIdle = max, connectionTimeout 30 s, idleTimeout 10 min, maxLifetime 30 min, keepaliveTime 2 min, leak detection off.' },
    { id: 'f8', front: 'Little\'s law for pools', back: 'Busy connections ≈ requests/s × seconds each request holds a connection. 400 × 0.020 = 8.' },
    { id: 'f9', front: 'Pool-locking minimum size', back: 'Tn × (Cm − 1) + 1: max threads × (connections per thread − 1) + 1.' },
    { id: 'f10', front: 'Class.forName(driver)?', back: 'Unneeded since JDBC 4.0: drivers are found via the service-provider mechanism. Use an injected DataSource.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Harden the DAO.</strong> Rewrite this method so it is injection-proof, leak-proof and supports sorting by <code>name</code> or <code>created_at</code> in either direction:</p><pre><code class="language-java">List&lt;User&gt; list(String role, String sort) throws SQLException {\n    Statement st = ds.getConnection().createStatement();\n    ResultSet rs = st.executeQuery("SELECT * FROM users WHERE role = \'" + role + "\' ORDER BY " + sort);\n    return mapAll(rs);\n}</code></pre>',
      hint: '<p>Which part can be a placeholder, and which part needs an allow-list?</p>',
      solution: '<pre><code class="language-java">private static final Map&lt;String, String&gt; SORT = Map.of("name", "name", "created", "created_at");\n\nList&lt;User&gt; list(String role, String sortKey, boolean desc) throws SQLException {\n    String column = SORT.get(sortKey);\n    if (column == null) throw new IllegalArgumentException("unsupported sort: " + sortKey);\n    String sql = "SELECT id, name, role, created_at FROM users WHERE role = ? ORDER BY " + column + (desc ? " DESC" : " ASC");\n    try (Connection c = ds.getConnection();\n         PreparedStatement ps = c.prepareStatement(sql)) {\n        ps.setString(1, role);\n        try (ResultSet rs = ps.executeQuery()) { return mapAll(rs); }\n    }\n}</code></pre><p>The role is bound; the sort column comes only from our own map; the direction is one of two literals; every resource is closed.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Size the pool.</strong> Peak traffic is 1,200 requests/s. Profiling shows each request holds a connection for 15 ms, but 10% of requests also run an audit write in <code>REQUIRES_NEW</code>. The database has 8 cores and its data fits in memory. Up to 200 request threads can reach the database code. Propose a pool size and the change you would make first.</p>',
      solution: '<p>Little\'s law: 1,200 × 0.015 = 18 busy connections on average. The rule of thumb gives 8 × 2 + 0 = 16, so a pool of about 20 is a sensible first load test. But with REQUIRES_NEW, a thread can hold 2 connections: the deadlock-free minimum is 200 × (2 − 1) + 1 = <strong>201</strong>, far above what 8 cores can use. Fix that first: write the audit row in the same transaction, after the commit, or asynchronously, so C<sub>m</sub> = 1. Then start at about 20 and adjust from measurements (pool wait time, active count, database CPU).</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Database_29Dec25.pdf', pages: '9–13', note: 'JDBC snippets; p.11 placeholder bug (D-P3) corrected' },
    { kind: 'pdf', file: 'Hibernate_29Dec25.pdf', pages: '2–3', note: 'connection.pool_size and driver class (H-O1, H-O4)' },
    { kind: 'web', title: 'About Pool Sizing (HikariCP wiki)', publisher: 'Brett Wooldridge / HikariCP', url: 'https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing', retrieved: '2026-12-10' },
    { kind: 'web', title: 'HikariCP README (configuration defaults)', publisher: 'Brett Wooldridge / HikariCP', url: 'https://github.com/brettwooldridge/HikariCP', retrieved: '2026-12-10' },
    { kind: 'web', title: 'SQL Injection Prevention Cheat Sheet', publisher: 'OWASP', url: 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'java.sql.PreparedStatement (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.sql/java/sql/PreparedStatement.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'java.sql.DriverManager (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.sql/java/sql/DriverManager.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'java.sql.Connection (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.sql/java/sql/Connection.html', retrieved: '2026-12-03' },
    { kind: 'web', title: 'Server Prepared Statements (pgJDBC documentation)', publisher: 'PostgreSQL JDBC Driver project', url: 'https://jdbc.postgresql.org/documentation/server-prepare/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Connector/J configuration properties: Prepared Statements', publisher: 'Oracle', url: 'https://dev.mysql.com/doc/connector-j/en/connector-j-connp-props-prepared-statements.html', retrieved: '2026-12-10' },
    { kind: 'web', title: '51.2 How Connections Are Established (PostgreSQL documentation)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/connect-estab.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Hibernate ORM 7.4 User Guide (built-in connection pool not for production)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.4/userguide/html_single/', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Boot 4.2 Managed Dependency Coordinates (HikariCP 7.1.0)', publisher: 'Spring', url: 'https://docs.spring.io/spring-boot/appendix/dependency-versions/coordinates.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework 7.1 Reference: Transaction Propagation (REQUIRES_NEW)', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Injection, placeholder, ORDER BY, auto-commit, HikariCP timeout and pool-locking demos, server-side logs and the connection-cost timing were run on Temurin 25.0.5.1 against PostgreSQL 17.11 (pgJDBC 42.7.8) and MySQL 8.4.13 (Connector/J 9.5.0) with HikariCP 7.1.0, 2026-12-10. Timings are from one laptop and a local container.' }
  ]
});
