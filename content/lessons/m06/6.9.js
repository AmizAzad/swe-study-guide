/* Lesson 6.9 — Virtual threads, structured concurrency & scoped values.
   Facts: JEP 444 (virtual threads, JDK 21), JEP 491 (synchronized without pinning, JDK 24), JEP 506 (scoped values,
   final in JDK 25), JEP 505/533/543 (structured concurrency previews; final in JDK 28), Thread / ThreadMXBean javadoc,
   Oracle virtual-threads guide, Spring Boot reference. All behaviour shown was run on Temurin 25.0.5.1 (2026-12-07);
   the pinning comparison also ran on Temurin 21.0.12.1. StructuredTaskScope code was run with --enable-preview on 25. */
LP.registerLesson({
  id: '6.9',
  title: 'Virtual threads, structured concurrency & scoped values',
  objectives: [
    'Explain how a virtual thread mounts and unmounts a carrier, and use Little\'s Law to say when that helps.',
    'List what still pins a virtual thread on JDK 25 and what stopped pinning in JDK 24.',
    'Limit access to a scarce resource with a Semaphore instead of a thread pool.',
    'Use StructuredTaskScope (preview in JDK 25–27, final in 28) and ScopedValue (final in 25), and know their status per JDK.',
    'Enable virtual threads in Spring Boot and know what changes.'
  ],
  sections: [
    {
      id: 'model',
      title: 'What a virtual thread is',
      html: `
<p>A platform thread is a thin wrapper around an operating-system thread: one Java thread, one OS thread, for its whole life. A <dfn data-g="virtual-thread">virtual thread</dfn> (final in JDK 21, JEP 444) is a <code>java.lang.Thread</code> that the JDK schedules itself. It runs <em>mounted</em> on a platform thread called its <dfn data-g="carrier-thread">carrier</dfn>. When it blocks on I/O, a lock, <code>sleep</code> or a queue, it <em>unmounts</em>: its stack is saved on the heap and the carrier picks up another virtual thread. That is M:N scheduling: many virtual threads on a few carriers.</p>
<p>Think of a restaurant where waiters (carriers) don't stand at a table while the kitchen cooks. They take an order, leave, serve other tables, and come back when the food is ready. A few waiters serve hundreds of tables, but no meal is cooked faster.</p>
<ul>
<li>The scheduler is a work-stealing <code>ForkJoinPool</code> in FIFO mode, separate from the common pool (lesson 6.8). Its parallelism defaults to the number of processors.</li>
<li>Virtual threads are always daemon threads with normal priority. On JDK 25: <code>isDaemon()</code> was true, <code>setDaemon(false)</code> threw <code>IllegalArgumentException</code>, <code>setPriority(10)</code> was silently ignored (still 5), and the default name was empty.</li>
<li>They are <strong>not faster</strong>. JEP 444 says they exist for scale (higher throughput), not speed (lower latency). CPU-bound work gains nothing.</li>
</ul>
<pre><code class="language-java">try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i &lt; 10_000; i++)
        executor.submit(() -&gt; { Thread.sleep(1000); return null; });
}   // 10,000 tasks that each block 1 s: finished in 1,448 ms on JDK 25</code></pre>
<p>JEP 444 notes that the same program with one platform thread per task "might crash, depending on the machine and operating system". The notes (Java p.66) say it "would crash or freeze the JVM", which is too strong: it depends on the OS limits.</p>`
    },
    {
      id: 'littles-law',
      title: 'When they help: Little\'s Law',
      html: `
<p><dfn data-g="littles-law">Little's Law</dfn>: in a stable system, <strong>requests in flight = throughput × time per request</strong>. JEP 444 uses it to explain virtual threads: at a fixed latency, handling more requests per second means handling more at the same time, and with thread-per-request code that means more threads.</p>
<div class="callout"><span class="callout-title">Worked example: the bottleneck moves, it does not vanish</span>
<p>Every request blocks 100 ms on I/O.</p>
<ul>
<li><strong>Platform pool of 200 threads:</strong> at most 200 requests in flight, so throughput ≤ 200 / 0.1 s = <strong>2,000 req/s</strong>.</li>
<li><strong>Virtual threads, 10,000 in flight:</strong> up to 10,000 / 0.1 s = 100,000 req/s, as far as threads are concerned.</li>
<li><strong>But</strong> if each request also runs a 100 ms query through a connection pool of 50, the database side allows 50 / 0.1 s = <strong>500 req/s</strong>. Threads are no longer the limit; connections are.</li>
</ul></div>`,
      widget: {
        type: 'calc',
        title: 'Little\'s Law: which limit do you hit first?',
        intro: '<p>Throughput ≤ concurrency ÷ latency, for each resource a request holds. The smallest limit wins.</p>',
        inputs: [
          { id: 'lat', label: 'Time a request holds a thread', value: 100, min: 1, max: 600000, step: 1, unit: 'ms' },
          { id: 'threads', label: 'Platform thread pool size (0 = virtual threads)', value: 200, min: 0, max: 100000, step: 1 },
          { id: 'inflight', label: 'Virtual threads in flight', value: 10000, min: 1, max: 10000000, step: 1 },
          { id: 'conns', label: 'DB connection pool size (0 = no DB)', value: 50, min: 0, max: 100000, step: 1 },
          { id: 'q', label: 'Time a request holds a connection', value: 100, min: 1, max: 600000, step: 1, unit: 'ms' }
        ],
        compute: function (v) {
          var conc = v.threads > 0 ? v.threads : v.inflight;
          var tThreads = conc / (v.lat / 1000);
          var tDb = v.conns > 0 ? v.conns / (v.q / 1000) : Infinity;
          var cap = Math.min(tThreads, tDb);
          var fmt = function (x) { return isFinite(x) ? Math.round(x).toLocaleString('en-US') : 'no limit'; };
          return { rows: [
            { label: (v.threads > 0 ? 'Thread pool' : 'Virtual threads') + ' limit', value: fmt(tThreads), unit: 'req/s' },
            { label: 'Connection pool limit', value: fmt(tDb), unit: 'req/s' },
            { label: 'Maximum throughput', value: fmt(cap), unit: 'req/s', emph: true }
          ], explain: '<p>The bottleneck is the <strong>' + (tDb < tThreads ? 'connection pool' : (v.threads > 0 ? 'thread pool' : 'number of requests in flight')) + '</strong>. ' +
            (tDb < tThreads ? 'More threads, virtual or not, will only wait for connections. Size the pool for the database, and put a timeout on getting a connection.' : 'Here more concurrency would raise throughput, which is where virtual threads help.') + '</p>' };
        }
      }
    },
    {
      id: 'pinning',
      title: 'Pinning: when a virtual thread cannot let go',
      html: `
<p>A virtual thread that blocks but cannot unmount holds on to its carrier. This is <dfn data-g="pinning">pinning</dfn>. With few carriers, a handful of pinned threads can stall everything.</p>
<div class="callout"><span class="callout-title">Worked example: <code>synchronized</code> on JDK 21 vs JDK 25</span>
<p>One carrier only (<code>-Djdk.virtualThreadScheduler.parallelism=1 -Djdk.virtualThreadScheduler.maxPoolSize=1</code>). Virtual thread A enters a <code>synchronized</code> block and sleeps 500 ms inside it. 50 ms later, unrelated virtual thread B is started. When does B run?</p>
<ul>
<li><strong>JDK 21:</strong> at 510–512 ms (warm runs), the moment A left the block. A was pinned, so the only carrier was stuck sleeping with it.</li>
<li><strong>JDK 25:</strong> at 61–69 ms, straight away. A unmounted while sleeping inside <code>synchronized</code>.</li>
</ul></div>
<p>JEP 491 (JDK 24) made <code>synchronized</code>, contended monitor entry and <code>Object.wait()</code> unmount. On JDK 25 a virtual thread is still pinned when:</p>
<ul>
<li>it blocks inside native code, or Foreign Function &amp; Memory API code, that has called back into Java;</li>
<li>it blocks while loading a class, or inside a class initializer (a native frame is on the stack).</li>
</ul>
<p>Some blocking calls (many file-system operations, for example) also hold the carrier; the scheduler compensates by temporarily adding carriers. The JFR event <code>jdk.VirtualThreadPinned</code> reports pinning and, since JDK 24, the reason.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: advice for JDK 21–23</span>
<p>On JDK 21–23, <code>synchronized</code> pins. JEP 444 advised replacing frequently-run <code>synchronized</code> blocks that guard I/O with <code>ReentrantLock</code>, and the flag <code>-Djdk.tracePinnedThreads</code> printed stack traces of pinned threads. Since JDK 24 that rewrite is unnecessary (choose a lock by features, lesson 6.4), and <code>jdk.tracePinnedThreads</code> was removed; use the JFR event instead.</p></aside>`,
      widget: {
        type: 'tableviz',
        title: 'Pinning test: when did the unrelated virtual thread run?',
        intro: '<p>Three rounds per JDK, one carrier. Times in ms from the start of each round. Round 0 includes JVM warm-up.</p>',
        frames: [
          { caption: 'JDK 21.0.12.1: B waits until A leaves synchronized. A is pinned to the only carrier.',
            tables: [{ title: 'Temurin 21', columns: ['round', 'A in synchronized', 'B started', 'B ran'], rows: [[0, '300–815', 350, 815], [1, '0–511', 67, 512], [2, '0–510', 58, 510]], mark: { rows: { 0: 'warn', 1: 'warn', 2: 'warn' } } }] },
          { caption: 'JDK 25.0.5.1: B runs as soon as it starts. A unmounted while sleeping inside synchronized (JEP 491).',
            tables: [{ title: 'Temurin 25', columns: ['round', 'A in synchronized', 'B started', 'B ran'], rows: [[0, '92–610', 155, 159], [1, '4–520', 69, 69], [2, '0–514', 61, 62]], mark: { rows: { 0: 'match', 1: 'match', 2: 'match' } } }] }
        ]
      }
    },
    {
      id: 'limits',
      title: 'Never pool them; limit the resource instead',
      html: `
<p>JEP 444 is blunt: virtual threads are cheap and "should never be pooled"; create one per task. A pool of 20 virtual threads gives you the costs of a pool and none of the benefits. If what you really want is "at most 20 concurrent calls to the database", say that directly with a <code>Semaphore</code> (lesson 6.5) or let the connection pool enforce it.</p>
<pre><code class="language-java">Semaphore db = new Semaphore(50);
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    for (Request r : requests)                         // 1,000 requests
        executor.submit(() -&gt; {
            db.acquire();
            try { return query(r); }                   // about 100 ms
            finally { db.release(); }
        });
}</code></pre>
<p>On JDK 25: 1,000 tasks of 100 ms behind <code>Semaphore(50)</code> took 2,300 ms (the ideal is 20 waves × 100 ms = 2,000 ms), and peak concurrency inside the guarded section was exactly 50.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Starting a virtual thread in <code>main</code> and not joining it</strong> (notes, Java p.66). It is a daemon thread, so the JVM may exit first. <code>Thread.startVirtualThread(() -&gt; System.out.println("hello"))</code> alone printed nothing in 20 out of 20 runs. Call <code>join()</code> or use an executor in try-with-resources.</li>
<li><strong>"Every Java thread is an OS thread"</strong> (notes, Java p.36). Not since JDK 21.</li>
<li><strong>Pooling virtual threads</strong>, or using a small fixed pool to protect a database. Use a semaphore or the connection pool.</li>
<li><strong>Caching expensive objects in ThreadLocals</strong>, such as the notes' <code>ThreadLocal&lt;SimpleDateFormat&gt;</code> (Java p.26). Each task gets a new virtual thread, so the cache never gets reused; and with millions of threads it costs memory. Use the immutable <code>DateTimeFormatter</code>.</li>
<li><strong>Expecting CPU-bound code to speed up.</strong></li>
<li><strong>Debugging with old tools.</strong> <code>Thread.getAllStackTraces()</code> did not include a live virtual thread in the test, and <code>ThreadMXBean.findDeadlockedThreads()</code> only sees platform threads. Use <code>jcmd &lt;pid&gt; Thread.dump_to_file -format=json &lt;file&gt;</code>.</li>
</ul></aside>`
    },
    {
      id: 'structured',
      title: 'Structured concurrency and scoped values',
      html: `
<p><dfn data-g="structured-concurrency">Structured concurrency</dfn> applies the rule of block structure to threads: tasks forked inside a scope finish (or are cancelled) before the scope closes, so a request never leaves orphan threads behind. Java's API is <code>StructuredTaskScope</code>.</p>
<pre><code class="language-java">// JDK 25: compile and run with --enable-preview
Response handle() throws InterruptedException {
    try (var scope = StructuredTaskScope.open()) {        // default: all must succeed
        Subtask&lt;String&gt;  user  = scope.fork(() -&gt; findUser());     // ~100 ms
        Subtask&lt;Integer&gt; order = scope.fork(() -&gt; fetchOrder());   // ~300 ms
        scope.join();               // waits; throws if any subtask failed
        return new Response(user.get(), order.get());
    }
}</code></pre>
<div class="callout"><span class="callout-title">Worked example: one subtask fails</span>
<p>On JDK 25 with <code>--enable-preview</code>: when both succeed, the result arrives after the slower subtask. When <code>findUser</code> throws after 50 ms, the scope cancels its sibling at once (the order subtask was interrupted at 95 ms instead of finishing at 300 ms) and <code>join()</code> throws <code>StructuredTaskScope.FailedException</code> with the original exception as its cause, after 107 ms. Without <code>--enable-preview</code>, javac refuses: "StructuredTaskScope is a preview API and is disabled by default".</p></div>
<p>A <dfn data-g="scoped-value">scoped value</dfn> is a one-way, immutable way to pass context (a request id, the current user) to everything a call reaches, without method parameters and without ThreadLocal's problems (mutable, unbounded lifetime, costly inheritance).</p>
<pre><code class="language-java">static final ScopedValue&lt;String&gt; REQUEST_ID = ScopedValue.newInstance();

ScopedValue.where(REQUEST_ID, "req-42").run(() -&gt; handle());   // bound only inside run()
// inside handle(): REQUEST_ID.get() → "req-42"</code></pre>
<p>Checked on JDK 25, where the API is final (no flag needed): outside the binding, <code>isBound()</code> was false, <code>get()</code> threw <code>NoSuchElementException</code>, and <code>orElse(null)</code> threw <code>NullPointerException</code> (JEP 506 removed null there). A nested <code>where</code> rebinds only for its own call: <code>outer/inner/outer</code>. Subtasks forked in a <code>StructuredTaskScope</code> inherit the binding (<code>findUser</code> saw "req-1"); a thread started with plain <code>Thread.ofVirtual().start</code> inside the binding did not (<code>isBound()</code> false).</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Status by JDK version</span>
<div class="table-scroll"><table><thead><tr><th scope="col">Feature</th><th scope="col">JDK 21</th><th scope="col">JDK 25 (LTS)</th><th scope="col">JDK 27 (latest)</th><th scope="col">JDK 28 (due 9 Mar 2027)</th></tr></thead><tbody>
<tr><td>Virtual threads</td><td>final (JEP 444)</td><td>final; <code>synchronized</code> no longer pins (since 24)</td><td>final</td><td>final</td></tr>
<tr><td><code>ScopedValue</code></td><td>preview</td><td><strong>final</strong> (JEP 506)</td><td>final</td><td>final</td></tr>
<tr><td><code>StructuredTaskScope</code></td><td>preview (JEP 453)</td><td>preview (JEP 505)</td><td>preview (JEP 533): <code>join()</code> failures become <code>ExecutionException</code>, plus an exception type parameter</td><td>final, "without further change" (JEP 543)</td></tr>
</tbody></table></div>
<p>The notes (Java p.65) call virtual threads "ideal for structured concurrency (Java 21+)". The API has needed <code>--enable-preview</code> in every release from 21 to 27, and its shape changed between previews.</p></aside>`
    },
    {
      id: 'spring',
      title: 'Virtual threads in Spring Boot',
      html: `
<p>The Spring Boot reference says virtual threads need Java 21 or later, strongly recommends Java 24 or later, and turns them on with one property:</p>
<pre><code class="language-properties">spring.threads.virtual.enabled=true</code></pre>
<p>The reference adds two consequences. Properties that configure thread pools no longer have any effect, because virtual threads run on the JVM-wide scheduler, not on dedicated pools. And since virtual threads are daemon threads, a scheduler thread no longer keeps the JVM alive: an application that relies on <code>@Scheduled</code> beans to keep running should also set <code>spring.main.keep-alive=true</code>.
The notes' approach (Java p.67), a hand-written <code>@Bean Executor taskExecutor()</code>, is the older way and covers only what you wire it into.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: the pool moves to the database</span>
<p>Before, 200 Tomcat threads quietly limited how many requests could reach the database. With virtual threads, thousands can arrive at once, wait on the HikariCP pool, and time out. Keep the connection pool sized for the database, set a sensible connection timeout, and add a semaphore or rate limiter in front of anything else that is scarce.</p></aside>`
    },
    {
      id: 'mistakes',
      title: 'Go deeper and interview angle',
      html: `
<details class="deeper"><summary>🔬 Go deeper: joiners, schedulers and monitoring</summary><div>
<p><strong>Joiners.</strong> <code>StructuredTaskScope.open(joiner)</code> chooses the completion policy: <code>allSuccessfulOrThrow()</code> (results as a list), <code>anySuccessfulOrThrow()</code> (first success wins and cancels the rest), <code>awaitAll()</code>, <code>allUntil(predicate)</code>, or your own <code>Joiner</code>. JDK 27 (JEP 533) added a third type parameter for the exception <code>join()</code> throws, and the built-in joiners now throw <code>ExecutionException</code>, so JDK 25 code needs small changes on 27 and 28.</p>
<p><strong>Thread dumps.</strong> <code>jcmd &lt;pid&gt; Thread.dump_to_file -format=json &lt;file&gt;</code> includes virtual threads and groups them by the scope that forked them, so a structured scope shows up as a tree.</p>
<p><strong>Monitoring.</strong> JDK 24 added <code>jdk.management.VirtualThreadSchedulerMXBean</code> and the <code>jcmd</code> commands <code>Thread.vthread_scheduler</code> and <code>Thread.vthread_pollers</code>. JFR records <code>jdk.VirtualThreadPinned</code> (20 ms threshold by default).</p>
<p><strong>Memory.</strong> A virtual thread's stack lives on the heap as chunks that grow and shrink. <span class="uncertain">Commonly quoted figures (a platform thread reserves about 1 MB of stack; a virtual thread needs a few hundred bytes to a few KB) depend on the platform and the -Xss setting and were not measured here.</span></p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why did <code>synchronized</code> pin before JDK 24?" The JVM tracked monitor ownership by the carrier (platform) thread, so a virtual thread holding a monitor could not leave its carrier. JEP 491 changed the JVM so virtual threads own monitors themselves.</li>
<li>"After enabling virtual threads, the service started timing out on the DB connection pool. Why?" The thread pool used to throttle traffic; now everything reaches the 50 connections at once. Little's Law: 50 / 0.1 s = 500 req/s, whatever the thread count.</li>
<li>"Should you pool virtual threads?" No. One per task; limit resources with semaphores.</li>
<li>Senior: "Virtual threads or WebFlux for an I/O-heavy service?" Virtual threads keep simple blocking code and its stack traces and debuggers; reactive streams add back-pressure and streaming operators. For typical request/response services on JDBC, MVC plus virtual threads is usually simpler (lesson 14.5 compares them).</li></ul></aside>`
    }
  ],
  takeaways: [
    'Virtual threads (final in JDK 21) mount on a few carrier threads and unmount when they block: scale, not speed.',
    'Little\'s Law: throughput ≤ concurrency ÷ latency for every resource a request holds; the smallest limit wins.',
    'Since JDK 24, synchronized does not pin. Still pinned: blocking in native/FFM callbacks, class loading and class initializers.',
    'Never pool virtual threads; cap scarce resources with a Semaphore or the connection pool.',
    'Virtual threads are always daemon: join them or close their executor, or main may exit first.',
    'ScopedValue is final in JDK 25; StructuredTaskScope is preview in 21–27 (--enable-preview) and final in JDK 28.'
  ],
  quiz: [
    { id: 'q1', type: 'tf', prompt: 'Virtual threads make CPU-bound code run faster because there can be millions of them.', answer: false,
      explain: '<p>False. JEP 444: virtual threads are not faster threads; they give scale (throughput), not speed. CPU-bound work is limited by cores.</p>' },
    { id: 'q2', type: 'mcq', prompt: 'On JDK 25, a virtual thread sleeps inside a <code>synchronized</code> block. What happens to its carrier?',
      choices: ['The virtual thread unmounts and the carrier runs other virtual threads', 'The carrier is pinned until the block exits', 'The JVM throws IllegalStateException', 'The monitor is released while sleeping'], answer: 0,
      explain: '<p>Since JDK 24 (JEP 491) synchronized no longer pins. In the one-carrier test another virtual thread ran at once on JDK 25 but had to wait about 450 ms on JDK 21. The monitor itself stays held, as <code>sleep</code> never releases monitors.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'Which of these still pins a virtual thread on JDK 25?',
      choices: ['Blocking inside a class initializer', 'Blocking on a ReentrantLock', 'Object.wait() inside synchronized', 'Thread.sleep()'], answer: 0,
      explain: '<p>Class loading and class initializers (and native/FFM code that calls back into Java and blocks) still pin. Locks, wait and sleep unmount.</p>' },
    { id: 'q4', type: 'fill', prompt: 'A service holds a database connection for 100 ms per request and has a connection pool of 50. What is its maximum throughput in requests per second, however many virtual threads it uses?',
      answer: '500', accept: ['500 req/s', '500/s'],
      explain: '<p>Little\'s Law: 50 in flight ÷ 0.1 s = 500 req/s. The bottleneck moved from threads to connections.</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>After setting <code>spring.threads.virtual.enabled=true</code>, a service starts logging "Connection is not available, request timed out" from HikariCP under the same load that used to be fine.</p>',
      prompt: 'What is the most likely explanation?',
      choices: ['The 200 platform threads used to cap concurrent DB access; now many more requests wait for the same connections', 'Virtual threads cannot use JDBC', 'HikariCP pins every virtual thread, so carriers run out', 'Virtual threads leak connections because they are daemon threads'], answer: 0,
      explain: '<p>The thread pool was an accidental throttle. Size the connection pool for the database, set the timeout deliberately, and limit concurrency with a semaphore or rate limiter if needed.</p>' },
    { id: 'q6', type: 'mcq', prompt: '<code>public static void main(String[] a) { Thread.startVirtualThread(() -&gt; System.out.println("hi")); }</code>: what does it usually print on JDK 25?',
      choices: ['Nothing: the JVM exits before the daemon virtual thread runs', '"hi", always', 'It does not compile', 'IllegalThreadStateException'], answer: 0,
      explain: '<p>Virtual threads are always daemon, and main returns at once. It printed nothing in 20 out of 20 runs. Join the thread or use an executor in try-with-resources.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'What is the status of <code>StructuredTaskScope</code> in JDK 25?',
      choices: ['Preview: it needs --enable-preview', 'Final since JDK 21', 'Incubator module only', 'Removed in favour of ScopedValue'], answer: 0,
      explain: '<p>Fifth preview in JDK 25 (JEP 505), seventh in JDK 27 (JEP 533), final in JDK 28 (JEP 543). javac 25 refuses it without --enable-preview.</p>' },
    { id: 'q8', type: 'tf', prompt: 'In JDK 25, <code>ScopedValue</code> is a final API and <code>orElse(null)</code> is allowed.', answer: false,
      explain: '<p>It is final (JEP 506), but JEP 506 made <code>orElse</code> reject null: the call threw NullPointerException on JDK 25.</p>' },
    { id: 'q9', type: 'scenario', stem: '<p>10,000 virtual threads each call a partner API that allows at most 20 concurrent requests. A colleague proposes <code>Executors.newFixedThreadPool(20, Thread.ofVirtual().factory())</code>.</p>',
      prompt: 'What do you suggest instead?',
      choices: ['A new virtual thread per task, with a Semaphore(20) around the partner call', 'Keep the pool but make it 10,000 threads', 'Use platform threads only for the partner call, unbounded', 'Remove the limit; virtual threads cannot overload a partner'], answer: 0,
      explain: '<p>Virtual threads should never be pooled. Limit the resource, not the threads: acquire a permit before the call and release it in finally.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Virtual threads: which JEP and JDK made them final?', back: 'JEP 444, JDK 21.' },
    { id: 'f2', front: 'Mount / unmount?', back: 'A running virtual thread is mounted on a carrier (platform) thread; when it blocks it unmounts, its stack goes to the heap, and the carrier runs another virtual thread.' },
    { id: 'f3', front: 'What stopped pinning in JDK 24 (JEP 491)?', back: 'synchronized blocks/methods, contended monitor entry and Object.wait().' },
    { id: 'f4', front: 'What still pins on JDK 25?', back: 'Blocking in native or FFM code that called back into Java; blocking during class loading or in a class initializer.' },
    { id: 'f5', front: 'Little\'s Law?', back: 'Requests in flight = throughput × latency. So throughput ≤ concurrency ÷ latency for each limited resource.' },
    { id: 'f6', front: 'Should virtual threads be pooled?', back: 'Never. One per task. Limit scarce resources with a Semaphore or the resource\'s own pool.' },
    { id: 'f7', front: 'Daemon status and priority of virtual threads?', back: 'Always daemon (setDaemon(false) throws IllegalArgumentException); always NORM_PRIORITY (setPriority is ignored).' },
    { id: 'f8', front: 'StructuredTaskScope status by JDK?', back: 'Preview in 21–27 (JEPs 453, 462, 480, 499, 505, 525, 533); final in JDK 28 (JEP 543).' },
    { id: 'f9', front: 'ScopedValue status?', back: 'Final in JDK 25 (JEP 506). ScopedValue.where(KEY, v).run(...); orElse(null) is rejected.' },
    { id: 'f10', front: 'Thread dump that includes virtual threads?', back: '<code>jcmd &lt;pid&gt; Thread.dump_to_file -format=json &lt;file&gt;</code>. getAllStackTraces() and findDeadlockedThreads() cover platform threads only.' },
    { id: 'f11', front: 'Enable virtual threads in Spring Boot?', back: '<code>spring.threads.virtual.enabled=true</code>; Java 21+, Java 24+ strongly recommended. Thread-pool properties stop applying; consider <code>spring.main.keep-alive=true</code>.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Semaphore-guarded fan-out.</strong> Fetch 1,000 product pages with one virtual thread each, but never more than 50 at a time, and collect the results in input order.</p>',
      solution: '<pre><code class="language-java">List&lt;Page&gt; fetchAll(List&lt;String&gt; ids) throws Exception {\n    Semaphore limit = new Semaphore(50);\n    try (var ex = Executors.newVirtualThreadPerTaskExecutor()) {\n        List&lt;Future&lt;Page&gt;&gt; fs = ids.stream().map(id -&gt; ex.submit(() -&gt; {\n            limit.acquire();\n            try { return fetch(id); } finally { limit.release(); }\n        })).toList();\n        List&lt;Page&gt; out = new ArrayList&lt;&gt;();\n        for (Future&lt;Page&gt; f : fs) out.add(f.get());   // input order\n        return out;\n    }\n}</code></pre><p>The same pattern with 1,000 tasks of 100 ms took 2,300 ms on JDK 25 with peak concurrency exactly 50.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Structured "user + orders".</strong> Using <code>StructuredTaskScope</code> on JDK 25 (preview), fetch a user and their orders in parallel. If either fails, cancel the other and fail the request. Pass the request id to both subtasks without a method parameter.</p>',
      hint: '<p>Bind a <code>ScopedValue</code> around the scope; forked subtasks inherit it.</p>',
      solution: '<pre><code class="language-java">static final ScopedValue&lt;String&gt; REQUEST_ID = ScopedValue.newInstance();\n\nResponse handle(String requestId) throws Exception {\n    return ScopedValue.where(REQUEST_ID, requestId).call(() -&gt; {\n        try (var scope = StructuredTaskScope.open()) {\n            var user   = scope.fork(() -&gt; findUser());       // may read REQUEST_ID.get()\n            var orders = scope.fork(() -&gt; fetchOrders());\n            scope.join();                                  // FailedException on JDK 25 if one fails\n            return new Response(user.get(), orders.get());\n        }\n    });\n}</code></pre><p>Compile and run with <code>--release 25 --enable-preview</code>. Verified: the subtasks saw the bound id, and when one failed after 50 ms the other was interrupted at once. On JDK 27 the failure type becomes <code>ExecutionException</code>.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '26, 36, 64–67', note: 'virtual threads; corrected (OS thread per thread, no join, 10k threads, structured concurrency status, Spring config, ThreadLocal cache)' },
    { kind: 'web', title: 'JEP 444: Virtual Threads', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/444', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JEP 491: Synchronize Virtual Threads without Pinning', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/491', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JEP 506: Scoped Values', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/506', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JEP 533: Structured Concurrency (Seventh Preview)', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/533', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JEP 543: Structured Concurrency', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/543', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JDK 24 Release Notes (tracePinnedThreads removed; scheduler MXBean)', publisher: 'Oracle', url: 'https://www.oracle.com/java/technologies/javase/24-relnote-issues.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Virtual Threads (Java SE 25 Core Libraries guide)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'ThreadMXBean (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.management/java/lang/management/ThreadMXBean.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Boot reference: SpringApplication, Virtual threads', publisher: 'Spring / Broadcom', url: 'https://docs.spring.io/spring-boot/reference/features/spring-application.html', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Virtual-thread daemon/priority/name behaviour, 10,000 sleeping tasks, Semaphore(50) fan-out, getAllStackTraces, the unjoined startVirtualThread (20 runs), the synchronized pinning test (JDK 21.0.12.1 vs 25.0.5.1), ScopedValue behaviour and StructuredTaskScope success/failure with --enable-preview (plus the javac error without it) were run on Temurin 25.0.5.1 on 2026-12-07.' }
  ]
});
