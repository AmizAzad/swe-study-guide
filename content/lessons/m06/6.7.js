/* Lesson 6.7 — Executors & thread pools.
   Facts: ThreadPoolExecutor / Executors / ExecutorService / ScheduledThreadPoolExecutor javadoc (SE 27) and the
   JDK 25 source of ThreadPoolExecutor.execute(); JDK 27 release notes (finalize removal); B. Goetz, "Thread pools
   and work queues" (IBM developerWorks, 2002) for the sizing rule. Every pool outcome below was produced by
   driving a real ThreadPoolExecutor with latch-controlled tasks on Temurin 25.0.5.1 (2026-12-07). */
LP.registerLesson({
  id: '6.7',
  title: 'Executors & thread pools',
  objectives: [
    'Trace <code>ThreadPoolExecutor.execute()</code> for any mix of core size, maximum size and queue type.',
    'Say exactly what each <code>Executors</code> factory method builds, and why max is never reached with an unbounded queue.',
    'Pick a rejection policy on purpose, including CallerRuns as back-pressure.',
    'Estimate a pool size for CPU-bound and I/O-bound work, and know where the formula comes from.',
    'Shut a pool down correctly with <code>shutdown()</code>, <code>shutdownNow()</code> or <code>close()</code>.'
  ],
  sections: [
    {
      id: 'why',
      title: 'Why pools exist',
      html: `
<p>Think of a restaurant kitchen. Orders arrive on a rail, a fixed team of cooks takes them one at a time, and when the rail is full the head chef must decide: call in extra cooks, make the waiter cook it himself, or turn customers away.
A <dfn data-g="thread-pool">thread pool</dfn> is that kitchen. Threads are expensive to create and each one holds a stack, so a pool creates a few, keeps them, and feeds them tasks from a queue.
That also <em>bounds</em> how much runs at once, which protects the CPU, memory and whatever the tasks call (lesson 6.1 covers threads themselves).</p>
<p>The workhorse is <code>ThreadPoolExecutor</code>. Its constructor takes six things:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Parameter</th><th scope="col">Meaning</th></tr></thead><tbody>
<tr><td><code>corePoolSize</code></td><td>Threads the pool tries to keep, even when idle. They start lazily, one per submitted task, unless you call <code>prestartAllCoreThreads()</code>.</td></tr>
<tr><td><code>maximumPoolSize</code></td><td>Upper limit on threads. Extra threads above core are only added when the queue refuses a task.</td></tr>
<tr><td><code>keepAliveTime</code> + unit</td><td>How long a thread above core may sit idle before it exits. <code>allowCoreThreadTimeOut(true)</code> applies it to core threads too.</td></tr>
<tr><td><code>workQueue</code></td><td>A <code>BlockingQueue&lt;Runnable&gt;</code> that holds waiting tasks (lesson 6.6).</td></tr>
<tr><td><code>threadFactory</code></td><td>Creates the threads. The default one gives them names like <code>pool-1-thread-1</code>, normal priority and <strong>non-daemon</strong> status.</td></tr>
<tr><td><code>handler</code></td><td>The <dfn data-g="rejection-policy">rejection policy</dfn>, called when a task cannot be accepted.</td></tr>
</tbody></table></div>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>The default thread factory makes non-daemon threads, and the JVM waits for every non-daemon thread before it exits. A pool you never shut down keeps your program alive after <code>main</code> returns.</p></aside>`
    },
    {
      id: 'rules',
      title: 'The submission rule: core → queue → max → reject',
      html: `
<p>Every <code>execute(task)</code> (and every <code>submit</code>, which wraps the task and calls <code>execute</code>) follows the same steps. This is the order in the JDK 25 source:</p>
<ol>
<li>If fewer than <code>corePoolSize</code> threads exist, start a <strong>new</strong> thread with this task as its first task. This happens even if other threads are idle.</li>
<li>Otherwise, try to put the task in the queue with <code>workQueue.offer(task)</code>. If that works, the task waits there. (If the pool now has zero threads, which can happen with core 0, one thread is started to drain the queue.)</li>
<li>If the queue refuses the task (it is full, or it is a <code>SynchronousQueue</code> with no idle thread waiting), start a new thread up to <code>maximumPoolSize</code>.</li>
<li>If that fails too, the task is <strong>rejected</strong> and the handler decides what happens.</li>
</ol>
<p>The surprise for most people is step 2 before step 3: the pool fills the <em>queue</em> before it grows past core. Extra threads are a last resort, not the first response to load.</p>
<div class="callout"><span class="callout-title">Worked example: core 2, max 4, ArrayBlockingQueue(2), 8 long tasks</span>
<div class="table-scroll"><table><thead><tr><th scope="col">Task</th><th scope="col">Rule that applies</th><th scope="col">Result</th></tr></thead><tbody>
<tr><td>T1, T2</td><td>threads &lt; core</td><td>worker-1 and worker-2 start and run them</td></tr>
<tr><td>T3, T4</td><td>at core, queue has room</td><td>queued: <code>[T3, T4]</code></td></tr>
<tr><td>T5, T6</td><td>queue full, threads &lt; max</td><td>worker-3 and worker-4 start and run them</td></tr>
<tr><td>T7, T8</td><td>queue full, threads = max</td><td><code>RejectedExecutionException</code> (default AbortPolicy)</td></tr>
</tbody></table></div>
<p>Note the order of execution: T5 and T6 start <em>before</em> T3 and T4, which were submitted earlier. When T1 finishes, worker-1 takes T3 from the head of the queue; when T2 finishes, worker-2 takes T4.
With a keep-alive of 400 ms, the two extra threads exit after they have been idle that long and the pool settles back at 2. All of this is what a real pool did on JDK 25.</p>
<p><strong>Variants (also run):</strong> with an unbounded <code>LinkedBlockingQueue</code> the same 8 tasks give 2 threads and 6 queued tasks, and max 4 is never used. With a <code>SynchronousQueue</code>, T3 and T4 start threads 3 and 4 at once (nothing can be stored), and T5 is rejected.
With core 0 and <code>ArrayBlockingQueue(2)</code>, T1 is queued and one thread starts to run it; T2 and T3 then wait in the queue while T4, T5 and T6 start threads 2–4.</p></div>
<p>Load a scenario and step through it. Then open <em>Configure the pool yourself</em> and try to predict each result before you press the button.</p>`,
      widget: { type: 'sim', name: 'threadpool' }
    },
    {
      id: 'factories',
      title: 'What the Executors factories actually build',
      html: `
<p>The <code>Executors</code> factory methods are shortcuts for particular configurations. Printing the configuration of each on JDK 25 gives:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Factory</th><th scope="col">What you get</th><th scope="col">Consequence</th></tr></thead><tbody>
<tr><td><code>newFixedThreadPool(n)</code></td><td>TPE(core n, max n, keepAlive 0, unbounded <code>LinkedBlockingQueue</code>)</td><td>Never more than n threads; the queue can grow until memory runs out.</td></tr>
<tr><td><code>newCachedThreadPool()</code></td><td>TPE(core 0, max <code>Integer.MAX_VALUE</code>, 60 s, <code>SynchronousQueue</code>)</td><td>Reuses idle threads, otherwise starts a new one for every task: the thread count is unbounded.</td></tr>
<tr><td><code>newSingleThreadExecutor()</code></td><td>A wrapper around a one-thread pool (not a <code>ThreadPoolExecutor</code> you can cast and resize)</td><td>Tasks run one at a time in submission order.</td></tr>
<tr><td><code>newScheduledThreadPool(n)</code></td><td><code>ScheduledThreadPoolExecutor</code>: core n, max <code>Integer.MAX_VALUE</code>, keep-alive 10 ms, <code>DelayedWorkQueue</code></td><td>The queue is unbounded, so it behaves as a <em>fixed</em> pool of n threads; max has no useful effect.</td></tr>
<tr><td><code>newWorkStealingPool()</code></td><td>A <code>ForkJoinPool</code> (lesson 6.8)</td><td>No ordering guarantee.</td></tr>
<tr><td><code>newVirtualThreadPerTaskExecutor()</code></td><td>One new virtual thread per task (lesson 6.9)</td><td>No pooling at all; limit concurrency another way.</td></tr>
</tbody></table></div>
<p><strong>Why does the cached pool use a SynchronousQueue?</strong> Because a <dfn data-g="synchronous-queue">SynchronousQueue</dfn> has no capacity. <code>offer</code> succeeds only if an idle thread is already waiting for work; otherwise step 3 starts a new thread.
That is exactly "reuse an idle thread if there is one, else make one". Run the <em>cached</em> scenario: T4 lands on worker-1, which had just finished T1.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes from the notes (Java pp. 29–30)</span><ul>
<li>"SynchronousQueue holds one task / a single slot." It holds <strong>none</strong>: on JDK 25, <code>offer("x")</code> with no waiting consumer returns <code>false</code>, and <code>size()</code> and <code>remainingCapacity()</code> are both 0.</li>
<li>"ScheduledThreadPool: keep-alive 60 seconds, more threads are created if required." The source uses a 10 ms keep-alive, and with its unbounded delay queue the pool never grows past core.</li>
<li><code>scheduleAtFixedDelay</code> does not exist. The methods are <code>scheduleAtFixedRate</code> and <code>scheduleWithFixedDelay</code>.</li>
<li>"<code>allowCoreThreadTimeOut</code> determines whether the core pool size can be reduced or increased." It only lets idle <em>core threads</em> time out; <code>corePoolSize</code> itself is unchanged.</li>
</ul></aside>`
    },
    {
      id: 'rejection',
      title: 'When the pool says no: rejection policies',
      html: `
<p>A task is rejected when the pool is saturated (queue full, threads at max) and also whenever the pool has been shut down. The four built-in policies, each checked on JDK 25 with the worked-example pool:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Policy</th><th scope="col">What happens to T7 and T8</th><th scope="col">Use it when</th></tr></thead><tbody>
<tr><td><code>AbortPolicy</code> (default)</td><td><code>execute</code> throws <code>RejectedExecutionException</code> for each</td><td>The caller can handle the failure (return 503, retry later).</td></tr>
<tr><td><code>CallerRunsPolicy</code></td><td>T7 runs <strong>on the submitting thread</strong>; <code>execute</code> returns only when T7 is done (about 300 ms in the run)</td><td>You want <dfn data-g="back-pressure">back-pressure</dfn>: a busy submitter cannot submit more.</td></tr>
<tr><td><code>DiscardPolicy</code></td><td>Both silently dropped; no exception</td><td>Losing work is genuinely fine (sampling, best-effort metrics).</td></tr>
<tr><td><code>DiscardOldestPolicy</code></td><td>T3 is dropped to make room for T7, then T4 for T8; the queue ends as <code>[T7, T8]</code></td><td>Only the newest data matters. The javadoc calls it rarely acceptable.</td></tr>
</tbody></table></div>
<div class="callout"><span class="callout-title">Worked example: two edge cases you only find by running</span>
<ul>
<li><strong>CallerRuns after shutdown:</strong> the policy checks <code>isShutdown()</code> first. After <code>shutdown()</code>, a rejected task is <em>silently discarded</em>, not run. In the test the task never ran on any thread.</li>
<li><strong>DiscardOldest with a SynchronousQueue:</strong> the policy polls the queue (nothing there) and calls <code>execute</code> again, which is rejected again. With core 1, max 1 and a busy thread, the second submit ended in <code>StackOverflowError</code> on JDK 25.</li>
</ul></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: silent loss</span>
<p><code>DiscardPolicy</code> and <code>DiscardOldestPolicy</code> lose tasks without telling anyone. If you use them, count the drops (a custom <code>RejectedExecutionHandler</code> that increments a metric and then delegates) so overload shows up on a dashboard.</p></aside>`
    },
    {
      id: 'sizing',
      title: 'How many threads?',
      html: `
<p>For <strong>CPU-bound</strong> work (parsing, hashing, compression) more threads than cores only adds switching. Start with the number of cores, as reported by <code>Runtime.getRuntime().availableProcessors()</code> (12 on the test machine).</p>
<p>For work that <strong>waits</strong> (HTTP calls, JDBC), a thread spends most of its time blocked, so you need more of them to keep the CPUs busy.
Brian Goetz gave the classic rule in 2002: if WT is the time a task waits and ST its service (CPU) time, an N-processor machine needs about <strong>N × (1 + WT/ST)</strong> threads. In the same article he warns that the scheduler, memory, sockets, file handles and database connections may limit you first.</p>
<p><span class="uncertain">His later book, <em>Java Concurrency in Practice</em> (§8.2), is widely quoted with an extra target-utilisation factor: N<sub>threads</sub> = N<sub>cpu</sub> × U<sub>cpu</sub> × (1 + W/C). We could not check the book itself, so treat that form as unverified.</span></p>
<div class="callout"><span class="callout-title">Worked example: an I/O-heavy service on 8 cores</span>
<p>Each request spends 90 ms waiting on a downstream call and 10 ms using the CPU. 8 × (1 + 90/10) = <strong>80 threads</strong> to keep 8 cores busy. If those calls go to a database with a connection pool of 20, the extra 60 threads will just queue for connections, so 20 is the real limit.
With virtual threads (lesson 6.9) you stop sizing a pool for waiting at all and limit the scarce resource instead.</p></div>`,
      widget: {
        type: 'calc',
        title: 'Pool size estimate (Goetz 2002: N × (1 + WT/ST))',
        intro: '<p>A starting point to measure from, not an answer. The bottleneck is often a downstream limit, so it is included.</p>',
        inputs: [
          { id: 'n', label: 'Cores (availableProcessors)', value: 8, min: 1, max: 512, step: 1 },
          { id: 'wt', label: 'Wait time per task', value: 90, min: 0, max: 100000, step: 1, unit: 'ms' },
          { id: 'st', label: 'CPU (service) time per task', value: 10, min: 1, max: 100000, step: 1, unit: 'ms' },
          { id: 'limit', label: 'Downstream limit (e.g. DB connections; 0 = none)', value: 20, min: 0, max: 100000, step: 1 }
        ],
        compute: function (v) {
          var raw = v.n * (1 + v.wt / v.st);
          var est = Math.ceil(raw);
          var capped = v.limit > 0 ? Math.min(est, v.limit) : est;
          var rows = [
            { label: 'WT / ST', value: (v.wt / v.st).toFixed(2) },
            { label: 'N × (1 + WT/ST)', value: est, unit: 'threads' },
            { label: 'Useful threads after the downstream limit', value: capped, unit: 'threads', emph: true }
          ];
          var res = { rows: rows, explain: '<p>' + (v.wt === 0 ? 'Pure CPU work: about one thread per core.' : 'Each thread is blocked ' + Math.round(100 * v.wt / (v.wt + v.st)) + '% of the time, so you need several per core to keep the CPUs busy.') + ' Measure WT and ST with a profiler or tracing, then load-test.</p>' };
          if (v.limit > 0 && est > v.limit) res.warn = 'Threads beyond ' + v.limit + ' would only wait for the downstream resource.';
          return res;
        }
      }
    },
    {
      id: 'shutdown',
      title: 'Shutting down: shutdown, shutdownNow and close',
      html: `
<div class="table-scroll"><table><thead><tr><th scope="col">Call</th><th scope="col">New tasks</th><th scope="col">Queued tasks</th><th scope="col">Running tasks</th><th scope="col">Waits?</th></tr></thead><tbody>
<tr><td><code>shutdown()</code></td><td>rejected</td><td>still run</td><td>finish normally</td><td>no</td></tr>
<tr><td><code>shutdownNow()</code></td><td>rejected</td><td><strong>returned</strong> as a <code>List&lt;Runnable&gt;</code>, never run</td><td>interrupted (best effort)</td><td>no</td></tr>
<tr><td><code>awaitTermination(t, unit)</code></td><td colspan="3">does nothing by itself; waits until the pool has terminated or the timeout passes</td><td>yes</td></tr>
<tr><td><code>close()</code> (JDK 19+)</td><td>rejected</td><td>still run</td><td>finish normally</td><td>yes, until terminated</td></tr>
</tbody></table></div>
<div class="callout"><span class="callout-title">Worked example: shutdownNow on the worked-example pool</span>
<p>Four tasks running (T1, T2, T5, T6) and two queued (T3, T4). <code>shutdownNow()</code> returned <code>[T3, T4]</code>.
The four running tasks were blocked in <code>await()</code>, which responds to interrupts, so each got <code>InterruptedException</code> and the pool terminated almost at once.
When the same tasks were busy loops that ignore the interrupt flag, the pool stayed at 4 running threads, <em>not</em> terminated, until each loop ended by itself. "Best effort" means exactly that.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (notes, Java p.32): "shutdownNow will complete all the tasks that the threads are running"</span>
<p>It does the opposite: it interrupts them. The notes' own table on p.48 says so correctly. Tasks that never check for interrupts (lesson 6.1) keep running, so write long tasks to stop on interrupt.</p></aside>
<pre><code class="language-java">// Java 19+: the executor closes itself; close() waits for every task
try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
    for (int i = 0; i &lt; 4; i++) pool.submit(() -&gt; { Thread.sleep(200); return null; });
}   // returned after about 470 ms in the test: 4 tasks × 200 ms on 2 threads

// Before 19, or when you need a deadline:
pool.shutdown();
if (!pool.awaitTermination(30, TimeUnit.SECONDS)) {
    List&lt;Runnable&gt; neverRan = pool.shutdownNow();   // log or persist these
}</code></pre>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: lifecycle changes</span>
<p><code>ExecutorService</code> became <code>AutoCloseable</code> in JDK 19, so try-with-resources replaces the hand-written shutdown/awaitTermination block in most code. <code>Future.state()</code>, <code>resultNow()</code> and <code>exceptionNow()</code> also arrived in 19.
<code>ThreadPoolExecutor.finalize()</code>, which never shut anything down reliably, was removed in JDK 27.</p></aside>`
    },
    {
      id: 'notes-bug',
      title: 'Spot the bug: the notes’ even/odd printer with a pool',
      html: `
<p>The notes (Code pp. 13–14) print the numbers 1–10 "alternately by 2 separate threads from executor service". Run it before you read the reveal: what does the JVM do after the last number?</p>`,
      widget: {
        type: 'codecompare',
        title: 'Even/odd with ExecutorService (notes, Code pp. 13–14)',
        intro: '<p>Look at the pool\'s lifetime, and at what each <code>join()</code> does to the order.</p>',
        lang: 'java',
        buggy:
'public static void main(String[] args) {\n' +
'    ExecutorService service = Executors.newFixedThreadPool(2);\n' +
'\n' +
'    IntStream.rangeClosed(1, 10)\n' +
'            .forEach(x -> {\n' +
'                CompletableFuture<Integer> oddFuture = CompletableFuture.completedFuture(x)\n' +
'                        .thenApplyAsync(num -> {\n' +
'                            if (num % 2 != 0) {\n' +
'                                System.out.println("Thread: " + Thread.currentThread().getName() + " value: " + num);\n' +
'                            }\n' +
'                            return x;\n' +
'                        }, service);\n' +
'                oddFuture.join();\n' +
'\n' +
'                CompletableFuture<Integer> evenFuture = CompletableFuture.completedFuture(x)\n' +
'                        .thenApplyAsync(num -> {\n' +
'                            if (num % 2 == 0) {\n' +
'                                System.out.println("Thread: " + Thread.currentThread().getName() + " value: " + num);\n' +
'                            }\n' +
'                            return x;\n' +
'                        }, service);\n' +
'                evenFuture.join();\n' +
'            });\n' +
'}\n',
        bugs: [
          { lines: [2], text: '<strong>The pool is never shut down.</strong> <code>newFixedThreadPool</code> uses the default thread factory, which makes non-daemon threads. On JDK 25 the program printed all ten numbers, printed nothing more, and the JVM never exited (killed by a 6-second timeout).' },
          { lines: [13, 22], text: '<strong>The <code>join()</code> calls make it sequential.</strong> main waits for each task before submitting the next, so at most one task runs at a time. The output happened to alternate between <code>pool-1-thread-1</code> and <code>pool-1-thread-2</code> in the run, but nothing in ThreadPoolExecutor promises which idle thread takes the next task.' },
          { lines: [6, 15], text: '<strong>Two tasks per number, one of which does nothing.</strong> Each x is sent to both "odd" and "even" lambdas. Threads are not "the odd thread" and "the even thread" at all. For real alternation between two threads, use two semaphores (lesson 6.5) and see lesson 6.11 for the other puzzle versions.' }
        ],
        fixed:
'public static void main(String[] args) throws Exception {\n' +
'    Semaphore oddTurn = new Semaphore(1), evenTurn = new Semaphore(0);\n' +
'    try (ExecutorService pool = Executors.newFixedThreadPool(2)) {   // close() waits, then the JVM can exit\n' +
'        pool.submit(() -> {\n' +
'            for (int i = 1; i <= 9; i += 2) { oddTurn.acquire(); System.out.println("odd  " + i); evenTurn.release(); }\n' +
'            return null;\n' +
'        });\n' +
'        pool.submit(() -> {\n' +
'            for (int i = 2; i <= 10; i += 2) { evenTurn.acquire(); System.out.println("even " + i); oddTurn.release(); }\n' +
'            return null;\n' +
'        });\n' +
'    }\n' +
'}\n',
        fixedNote: '<p>Checked on JDK 25: the two-semaphore version printed 1 to 10 in order in 1,000 out of 1,000 runs, and the program exits because <code>close()</code> shuts the pool down.</p>'
      }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, collected',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Expecting max to be used with an unbounded queue.</strong> Fixed and single-thread pools never grow; the queue does. Under overload that queue becomes a memory leak and a latency problem.</li>
<li><strong>Using <code>newCachedThreadPool</code> for a burst of slow tasks.</strong> One thread per task, without limit.</li>
<li><strong><code>IntStream.of(1000).forEach(i -&gt; pool.execute(...))</code></strong> (notes, Java p.40). <code>IntStream.of(1000)</code> is a one-element stream, so it submits <strong>one</strong> task (1 in the run). <code>IntStream.range(0, 1000)</code> submits 1,000.</li>
<li><strong><code>future.cancel()</code> with no argument</strong> (notes, Java p.33) does not compile. The method is <code>cancel(boolean mayInterruptIfRunning)</code>; <code>cancel(true)</code> interrupted a sleeping task in the run.</li>
<li><strong>Forgetting the pool</strong>, so the JVM never exits; or creating a new pool per request, so threads pile up.</li>
<li><strong>Anonymous threads.</strong> Pass a <code>ThreadFactory</code> that names threads (<code>orders-io-1</code>) so thread dumps make sense.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: hooks, pre-starting and the race in step 2</summary><div>
<p><strong>Hooks.</strong> <code>ThreadPoolExecutor</code> has protected <code>beforeExecute(Thread, Runnable)</code>, <code>afterExecute(Runnable, Throwable)</code> and <code>terminated()</code> methods. Subclass it to time tasks, count failures, or copy logging context (MDC) onto the worker thread and clear it afterwards.</p>
<p><strong>Pre-starting.</strong> Threads start lazily. <code>prestartAllCoreThreads()</code> starts the core threads up front, which removes the first-request delay and is needed if you put tasks in the queue directly.</p>
<p><strong>The recheck in step 2.</strong> After a successful <code>offer</code>, the source checks the pool state again: if the pool was shut down in the meantime it removes the task and rejects it, and if no threads are left it starts one. That is why core 0 with a bounded queue still runs the first task.</p>
<p><strong>Metrics to export:</strong> <code>getPoolSize()</code>, <code>getActiveCount()</code>, <code>getQueue().size()</code>, <code>getLargestPoolSize()</code>, <code>getCompletedTaskCount()</code> and a rejection counter. A queue that only ever grows is your early warning.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"core = 10, max = 100, <code>ArrayBlockingQueue(300)</code>; 411 tasks arrive at once and none finish. What happens to the 411th?" Tasks 1–10 start core threads, 11–310 fill the queue, 311–400 start threads 11–100, and <strong>every task from the 401st on is rejected</strong>, so the 411th is the 11th rejection. The real run confirmed 100 threads, 300 queued, first rejection at task 401.</li>
<li>"Why does the cached pool use a SynchronousQueue?" Because it has no capacity: the offer succeeds only if an idle thread is waiting, otherwise a new thread starts.</li>
<li>"A JVM never exits after <code>main</code> returns. Where do you look?" A thread dump: non-daemon pool threads parked in <code>LinkedBlockingQueue.take</code> mean a pool nobody shut down.</li>
<li>Senior: "Design the executor for an endpoint that calls a slow partner API." A bounded queue, a named factory, a deliberate policy (CallerRuns or Abort mapped to 503), metrics, timeouts on the calls; or virtual threads plus a semaphore (lesson 6.9).</li></ul></aside>`
    }
  ],
  takeaways: [
    'execute(): fewer than core → new thread; else queue; queue full → new thread up to max; else reject.',
    'The queue fills <em>before</em> the pool grows past core. With an unbounded queue, max is never used.',
    'Fixed = (n, n, unbounded LBQ); cached = (0, MAX, 60 s, SynchronousQueue); scheduled acts as a fixed pool with a 10 ms keep-alive.',
    'Abort throws, CallerRuns pushes back on the caller, Discard and DiscardOldest lose work silently. After shutdown, CallerRuns discards.',
    'Size I/O-bound pools with N × (1 + WT/ST) as a starting point (Goetz 2002), then cap by the real bottleneck and measure.',
    'shutdown() drains the queue; shutdownNow() returns queued tasks and interrupts running ones; close() (JDK 19+) shuts down and waits.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'A pool has core 2, max 4 and an <code>ArrayBlockingQueue(2)</code>. Eight long tasks arrive at once. How many threads run, and how many tasks wait in the queue?',
      choices: ['4 threads, 2 queued, 2 rejected', '2 threads, 2 queued, 4 rejected', '4 threads, 4 queued', '2 threads, 6 queued'], answer: 0,
      explain: '<p>T1–T2 start core threads, T3–T4 fill the queue, T5–T6 start threads 3 and 4, and T7–T8 are rejected. That is what the real pool did on JDK 25.</p>' },
    { id: 'q2', type: 'tf', prompt: 'A <code>ThreadPoolExecutor</code> adds threads above <code>corePoolSize</code> as soon as all core threads are busy.', answer: false,
      explain: '<p>False. When core threads are busy, the task goes to the <em>queue</em>. Only when the queue refuses it does the pool add a thread, up to max.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'Same 8 tasks, but the queue is an unbounded <code>LinkedBlockingQueue</code> (core 2, max 4). What do you get?',
      choices: ['2 threads and 6 queued tasks', '4 threads and 4 queued tasks', '4 threads, 2 queued, 2 rejected', '8 threads'], answer: 0,
      explain: '<p>An unbounded queue never refuses a task, so step 3 never happens and max 4 is dead configuration. This is exactly the fixed thread pool\'s design.</p>' },
    { id: 'q4', type: 'fill', prompt: 'core = 10, max = 100, <code>ArrayBlockingQueue(300)</code>, no task finishes. Which task number is the <strong>first</strong> to be rejected?',
      answer: '401', accept: ['401st', 'the 401st', 'task 401', 't401'],
      explain: '<p>10 core threads + 300 queued + 90 extra threads = 400 accepted. The 401st is rejected first. A real run confirmed 100 threads, 300 queued, first rejection T401.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'What does <code>Executors.newCachedThreadPool()</code> construct?',
      choices: ['core 0, max Integer.MAX_VALUE, 60 s keep-alive, SynchronousQueue', 'core n, max n, unbounded LinkedBlockingQueue', 'core 1, max 1, LinkedBlockingQueue', 'A ForkJoinPool with work stealing'], answer: 0,
      explain: '<p>The direct hand-off queue means idle threads are reused, otherwise a new thread starts; nothing is ever stored. Idle threads exit after 60 seconds.</p>' },
    { id: 'q6', type: 'scenario', stem: '<p>Your service submits tasks from its HTTP handler threads into a bounded pool. Under a traffic spike you want the system to slow its intake rather than drop work or throw.</p>',
      prompt: 'Which rejection policy fits?',
      choices: ['CallerRunsPolicy', 'DiscardPolicy', 'DiscardOldestPolicy', 'AbortPolicy with an empty catch block'], answer: 0,
      explain: '<p>CallerRuns runs the task on the submitting thread, so that thread cannot accept more work until it finishes: built-in back-pressure. Discard policies lose work silently, and swallowing the exception from Abort is the same thing with extra steps.</p>' },
    { id: 'q7', type: 'tf', prompt: '<code>shutdownNow()</code> lets the tasks that are already running finish, and only cancels queued ones.', answer: false,
      explain: '<p>False (the notes say this on p.32). It returns the queued tasks <em>and</em> interrupts running ones. Tasks blocked in interruptible calls end at once; tasks that ignore interrupts keep running.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'A pool using <code>CallerRunsPolicy</code> has been <code>shutdown()</code>. You call <code>execute(task)</code>. What happens?',
      choices: ['The task is silently discarded', 'The task runs on the calling thread', 'RejectedExecutionException is thrown', 'The task is queued and runs before termination'], answer: 0,
      explain: '<p>CallerRunsPolicy only runs the task if the executor is not shut down. Otherwise it does nothing, so the task is lost without an error. Verified on JDK 25: the task never ran.</p>' },
    { id: 'q9', type: 'scenario', stem: '<p>A batch job\'s <code>main</code> method prints "done" and returns, but the process never exits. A thread dump shows two threads named <code>pool-1-thread-1</code> and <code>pool-1-thread-2</code> waiting in <code>LinkedBlockingQueue.take</code>.</p>',
      prompt: 'What is the most likely cause and fix?',
      choices: ['A fixed thread pool was never shut down; use try-with-resources or call shutdown()', 'A deadlock between the two pool threads; add lock ordering', 'The tasks are still running; increase the pool size', 'The JVM waits for daemon threads; mark them non-daemon'], answer: 0,
      explain: '<p>Idle workers of a fixed pool block in <code>take()</code> on the unbounded queue. They are non-daemon, so the JVM waits for them forever. Closing the pool lets them exit.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'An 8-core service handles requests that wait 90 ms on I/O and use 10 ms of CPU. What does Goetz\'s N × (1 + WT/ST) suggest?',
      choices: ['80 threads', '8 threads', '9 threads', '720 threads'], answer: 0,
      explain: '<p>8 × (1 + 90/10) = 80. It is a starting point: if a downstream limit (say 20 DB connections) is lower, threads beyond it just wait.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'The four steps of <code>ThreadPoolExecutor.execute()</code>?', back: 'Fewer than core threads → new thread. Else offer to the queue. Queue refuses → new thread up to max. Else reject.' },
    { id: 'f2', front: 'Does the pool grow past core before or after the queue is full?', back: 'After. Extra threads are only added when <code>workQueue.offer</code> fails.' },
    { id: 'f3', front: '<code>newFixedThreadPool(n)</code> internals?', back: 'TPE(n, n, 0, unbounded <code>LinkedBlockingQueue</code>). Never more than n threads; the queue can grow without limit.' },
    { id: 'f4', front: '<code>newCachedThreadPool()</code> internals?', back: 'TPE(0, Integer.MAX_VALUE, 60 s, <code>SynchronousQueue</code>). Reuses idle threads, else creates one per task.' },
    { id: 'f5', front: '<code>newScheduledThreadPool(n)</code>: can it grow beyond n?', back: 'No. It passes max = MAX_VALUE and a 10 ms keep-alive, but its delay queue is unbounded, so it acts as a fixed pool.' },
    { id: 'f6', front: 'The four rejection policies?', back: 'Abort (throws RejectedExecutionException, default), CallerRuns (submitter runs it: back-pressure), Discard (silent), DiscardOldest (drops queue head, retries).' },
    { id: 'f7', front: 'shutdown() vs shutdownNow()?', back: 'shutdown: no new tasks, queued tasks still run, nothing interrupted. shutdownNow: returns queued tasks, interrupts running ones. Neither waits.' },
    { id: 'f8', front: 'What does <code>close()</code> on an ExecutorService do (JDK 19+)?', back: 'shutdown(), then waits until all tasks finish. If the waiting thread is interrupted it calls shutdownNow() and keeps waiting.' },
    { id: 'f9', front: 'Why can a forgotten pool keep the JVM alive?', back: 'The default ThreadFactory makes non-daemon threads, and idle workers block in <code>take()</code> forever.' },
    { id: 'f10', front: 'Thread-count rule for I/O-bound pools?', back: 'About N × (1 + WT/ST) (Goetz, 2002): N cores, WT wait time, ST service time. Then cap by the real bottleneck and measure.' },
    { id: 'f11', front: 'What does <code>allowCoreThreadTimeOut(true)</code> change?', back: 'Idle core threads may also exit after keepAlive. corePoolSize itself is unchanged. It needs keepAlive &gt; 0.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Trace four configurations.</strong> For each pool, 6 long tasks arrive at once. Give the number of threads, the queue contents and the rejected tasks. (a) core 1, max 3, <code>ArrayBlockingQueue(2)</code>; (b) core 3, max 3, <code>LinkedBlockingQueue</code>; (c) core 1, max 2, <code>SynchronousQueue</code>; (d) core 0, max 2, <code>ArrayBlockingQueue(2)</code>.</p>',
      hint: '<p>Apply the four steps one task at a time. For (d), remember the special case when the pool has zero threads after queuing. Check your answers in the simulator.</p>',
      solution: '<ol type="a"><li>T1 thread 1; T2, T3 queued; T4, T5 threads 2–3; T6 rejected.</li><li>T1–T3 threads 1–3; T4–T6 queued; nothing rejected.</li><li>T1 thread 1; T2 thread 2 (the SynchronousQueue refuses it); T3–T6 rejected.</li><li>T1 queued and thread 1 starts to run it; T2, T3 queued; T4 thread 2; T5, T6 rejected.</li></ol><p>All four were run against a real ThreadPoolExecutor on JDK 25 and gave exactly these results.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Build a production-grade pool.</strong> Write a factory method for an executor that calls a partner API: 8 core threads, at most 32, a queue of 500, threads named <code>partner-io-N</code>, and overload that is <em>visible</em> rather than silent.</p>',
      solution: '<pre><code class="language-java">static ThreadPoolExecutor partnerPool(Counter rejected) {\n    AtomicInteger n = new AtomicInteger();\n    ThreadFactory named = r -&gt; new Thread(r, "partner-io-" + n.incrementAndGet());\n    RejectedExecutionHandler countThenAbort = (r, ex) -&gt; {\n        rejected.increment();                        // shows up on a dashboard\n        throw new RejectedExecutionException("partner pool saturated");\n    };\n    return new ThreadPoolExecutor(8, 32, 30, TimeUnit.SECONDS,\n            new ArrayBlockingQueue&lt;&gt;(500), named, countThenAbort);\n}</code></pre><p>Map the exception to HTTP 503 at the edge, export pool size, active count and queue size, and close the pool on application shutdown. Remember: threads 9–32 only appear once 500 tasks are queued, so consider a smaller queue if latency matters more than throughput.</p>' },
    { id: 'e3',
      prompt: '<p><strong>Diagnose the hung program.</strong> Run the notes\' even/odd program from the "Spot the bug" section. Take a thread dump with <code>jcmd &lt;pid&gt; Thread.print</code> while it hangs. Which threads are alive, what are they doing, and which two-line change makes the JVM exit?</p>',
      solution: '<p>The two pool threads (<code>pool-1-thread-1</code>, <code>pool-1-thread-2</code>) are alive and parked, waiting for work in the pool\'s queue. They are non-daemon, so the JVM keeps running. Wrap the pool in try-with-resources (<code>try (ExecutorService service = Executors.newFixedThreadPool(2)) { … }</code>) or call <code>service.shutdown()</code> after the loop. Verified on JDK 25: without the fix the process was still running after 6 seconds.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '28–33, 40, 48', note: 'thread pools, rejection, shutdown; corrected (SynchronousQueue capacity, scheduled pool, shutdownNow, cancel(), IntStream.of)' },
    { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '13–14', note: 'even/odd with ExecutorService; never shut down' },
    { kind: 'web', title: 'ThreadPoolExecutor (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Executors (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/Executors.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'ExecutorService (Java SE 27 API): shutdown, shutdownNow, close', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/ExecutorService.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'ScheduledThreadPoolExecutor (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/ScheduledThreadPoolExecutor.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'SynchronousQueue (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/SynchronousQueue.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Future (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/Future.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'ThreadPoolExecutor.java, Executors.java (source)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/concurrent/Executors.java', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JDK 27 Release Notes (ThreadPoolExecutor.finalize removed)', publisher: 'Oracle', url: 'https://www.oracle.com/java/technologies/javase/27-relnote-issues.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Java theory and practice: Thread pools and work queues (B. Goetz, 2002; archived copy)', publisher: 'IBM developerWorks via Internet Archive', url: 'https://web.archive.org/web/20110515120140/http://www.ibm.com/developerworks/library/j-jtp0730/index.html', retrieved: '2026-12-07' },
    { kind: 'note', title: 'Verified by running', note: 'Every pool outcome (worked example, variants, rejection policies, CallerRuns after shutdown, DiscardOldest StackOverflowError, shutdownNow, 401st rejection, factory configurations, IntStream.of, cancel(true), the hung even/odd program and the two-semaphore fix) was run on Temurin 25.0.5.1 on 2026-12-07. The ThreadPoolExecutor source read was the JDK 25 src.zip.' }
  ]
});
