/* Lesson 6.8 — Fork/Join, parallelism & CompletableFuture composition.
   Facts: ForkJoinPool and CompletableFuture javadoc (SE 21, 25, 27), JDK 25 release notes (default async
   executor, ForkJoinPool as ScheduledExecutorService), JEP 444 (common pool vs virtual-thread scheduler).
   Every thread name, timing and exception type below was produced on Temurin 25.0.5.1 (2026-12-07); the
   JDK 21 comparison ran on Temurin 21.0.12.1. */
(function () {
  function lanes(rows, note) {
    return '<div class="table-scroll"><table><caption>' + note + '</caption><thead><tr><th scope="col">Stage</th><th scope="col">Ran on</th><th scope="col">Why</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td><code>' + r[0] + '</code></td><td><strong>' + r[1] + '</strong></td><td>' + r[2] + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  LP.registerLesson({
    id: '6.8',
    title: 'Fork/Join, parallelism & CompletableFuture composition',
    objectives: [
      'Explain work stealing and why the common pool must not run blocking I/O.',
      'Compose independent async calls with <code>thenCombine</code>, <code>thenCompose</code> and <code>allOf</code>, and say how long the result takes.',
      'Predict which thread runs a non-async stage and which runs an <code>*Async</code> stage.',
      'Handle failures and timeouts with <code>exceptionally</code>, <code>handle</code>, <code>orTimeout</code> and <code>completeOnTimeout</code>, knowing when exceptions arrive wrapped.',
      'State what changed for the default async executor in JDK 25.'
    ],
    sections: [
      {
        id: 'forkjoin',
        title: 'Fork/Join: divide, conquer, steal',
        html: `
<p>Some work splits naturally: sum half an array here, half there, add the results. <code>ForkJoinPool</code> is built for that. A <code>RecursiveTask</code> either solves a small piece directly or <em>forks</em> subtasks and <em>joins</em> their results.</p>
<pre><code class="language-java">final class Sum extends RecursiveTask&lt;Long&gt; {
    final long lo, hi;
    Sum(long lo, long hi) { this.lo = lo; this.hi = hi; }
    protected Long compute() {
        if (hi - lo + 1 &lt;= 10_000) {                    // small enough: just do it
            long s = 0; for (long i = lo; i &lt;= hi; i++) s += i; return s;
        }
        long mid = (lo + hi) &gt;&gt;&gt; 1;
        Sum left = new Sum(lo, mid);
        left.fork();                                     // push onto this worker's deque
        long right = new Sum(mid + 1, hi).compute();     // work on the other half ourselves
        return right + left.join();
    }
}
long total = ForkJoinPool.commonPool().invoke(new Sum(1, 10_000_000));</code></pre>
<p>Each worker keeps its own double-ended queue (deque) of tasks. It pushes and pops at one end. <dfn data-g="work-stealing">Work stealing</dfn> means that an <strong>idle</strong> worker, with an empty deque, takes a task from the <em>other</em> end of a <strong>busy</strong> worker's deque. The stolen tasks are the oldest, which in divide-and-conquer are the biggest pieces, so one steal moves a lot of work.</p>
<div class="callout"><span class="callout-title">Worked example: summing 1 to 10,000,000 with a threshold of 10,000</span>
<p>Each split halves the range. After 10 levels the pieces are 10,000,000 / 2<sup>10</sup> ≈ 9,766 numbers, below the threshold, so there are 2<sup>10</sup> = <strong>1,024 leaf tasks</strong>. The run on JDK 25 counted exactly 1,024 leaves, returned 50,000,005,000,000, and the pool reported 43 steals during that one call (a number that varies from run to run).</p></div>`,
        widget: {
          type: 'calc',
          title: 'How many leaf tasks does a split create?',
          intro: '<p>Uses the same rule as the <code>Sum</code> task above: split at the midpoint until a piece has at most <em>threshold</em> elements.</p>',
          inputs: [
            { id: 'n', label: 'Elements', value: 10000000, min: 1, max: 1000000000000, step: 1 },
            { id: 't', label: 'Threshold', value: 10000, min: 1, max: 1000000000, step: 1 },
            { id: 'p', label: 'Pool parallelism', value: 11, min: 1, max: 512, step: 1 }
          ],
          compute: function (v) {
            var memo = {}, depthMemo = {};
            function leaves(s) { if (s <= v.t) return 1; if (memo[s]) return memo[s]; var r = leaves(Math.ceil(s / 2)) + leaves(Math.floor(s / 2)); memo[s] = r; return r; }
            function depth(s) { if (s <= v.t) return 0; if (depthMemo[s] !== undefined) return depthMemo[s]; var d = 1 + depth(Math.ceil(s / 2)); depthMemo[s] = d; return d; }
            var L = leaves(v.n), D = depth(v.n);
            var res = { rows: [
              { label: 'Levels of splitting', value: D },
              { label: 'Leaf tasks', value: L, emph: true },
              { label: 'Elements per leaf (about)', value: Math.round(v.n / L) },
              { label: 'Leaf tasks per worker (about)', value: (L / v.p).toFixed(1) }
            ], explain: '<p>Enough leaves to keep every worker busy (many per worker) lets stealing balance uneven pieces. Too small a threshold creates millions of tiny tasks whose overhead outweighs the work.</p>' };
            if (L < v.p) res.warn = 'Fewer leaf tasks than workers: some workers will sit idle.';
            if (L > 5000000) res.warn = 'Millions of tiny tasks: task overhead will dominate. Raise the threshold.';
            return res;
          }
        }
      },
      {
        id: 'common-pool',
        title: 'The common pool and what not to run on it',
        html: `
<p>The JVM has one shared <dfn data-g="common-pool">common pool</dfn>, <code>ForkJoinPool.commonPool()</code>. Parallel streams use it, and so does every CompletableFuture <code>*Async</code> method you call without an executor. Its parallelism defaults to the number of processors minus one: on the 12-processor test machine, <code>getCommonPoolParallelism()</code> returned <strong>11</strong>. Its workers are daemon threads (<code>isDaemon()</code> was true), so they never keep the JVM alive.</p>
<p>The pool assumes tasks compute. A task that blocks on a socket or a database holds a worker that nobody else can use, and the pool does not add a thread to compensate unless the task uses <code>ForkJoinPool.ManagedBlocker</code>. Eleven slow HTTP calls can therefore stall every parallel stream in the application.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes from the notes (Java p.41)</span><ul>
<li>"Work stealing allows threads to steal work from other threads that are idle." Backwards: <strong>idle</strong> threads steal from <strong>busy</strong> threads' deques. An idle thread has nothing to steal.</li>
<li>Running blocking I/O inside <code>parallelStream()</code> or <code>supplyAsync(...)</code> with no executor. Give I/O its own executor, today usually <code>Executors.newVirtualThreadPerTaskExecutor()</code> (lesson 6.9).</li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: the default async executor before JDK 25</span>
<p>Up to JDK 24, if the common pool's parallelism was below 2 (for example a container with one or two CPUs), <code>CompletableFuture</code> async methods without an executor created a <strong>new thread per task</strong> instead. JDK 25 changed this: they now always use the common pool. Running <code>runAsync</code> three times with <code>-Djava.util.concurrent.ForkJoinPool.common.parallelism=1</code> printed <code>Thread-0; Thread-1; Thread-2</code> on JDK 21 and <code>ForkJoinPool.commonPool-worker-1</code> three times on JDK 25.
JDK 25 also made <code>ForkJoinPool</code> implement <code>ScheduledExecutorService</code> and added <code>submitWithTimeout</code>.</p></aside>`
      },
      {
        id: 'compose',
        title: 'Composing async calls with CompletableFuture',
        html: `
<p>A plain <code>Future</code> can only be waited on. A <dfn data-g="completable-future">CompletableFuture</dfn> can be completed by anyone and chained: each <code>then…</code> method returns a new stage that runs when the previous one completes. The main families:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">You have</th><th scope="col">You want</th><th scope="col">Method</th></tr></thead><tbody>
<tr><td>a value</td><td>another value</td><td><code>thenApply(fn)</code></td></tr>
<tr><td>a value</td><td>a side effect</td><td><code>thenAccept(consumer)</code>, <code>thenRun(runnable)</code></td></tr>
<tr><td>a value</td><td>another async call that needs it</td><td><code>thenCompose(v -&gt; callAsync(v))</code> (like <code>flatMap</code>)</td></tr>
<tr><td>two independent futures</td><td>one combined result</td><td><code>a.thenCombine(b, (x, y) -&gt; …)</code></td></tr>
<tr><td>many futures</td><td>wait for all / the first</td><td><code>allOf(...)</code> (returns <code>Void</code>) / <code>anyOf(...)</code> (returns <code>Object</code>)</td></tr>
<tr><td>a possible failure</td><td>a fallback or a cleanup</td><td><code>exceptionally</code>, <code>handle</code>, <code>whenComplete</code></td></tr>
<tr><td>a slow call</td><td>a deadline</td><td><code>orTimeout</code> (fail) / <code>completeOnTimeout</code> (default value)</td></tr>
</tbody></table></div>
<div class="callout"><span class="callout-title">Worked example: user + orders in parallel, then a deadline</span>
<pre><code class="language-java">try (ExecutorService io = Executors.newVirtualThreadPerTaskExecutor()) {
    var user  = CompletableFuture.supplyAsync(() -&gt; userClient.get(id), io);    // ~300 ms
    var order = CompletableFuture.supplyAsync(() -&gt; orderClient.get(id), io);   // ~500 ms
    String page = user.thenCombine(order, (u, o) -&gt; render(u, o)).join();
}</code></pre>
<p>Both calls start at once, so the page is ready after the slower one: about 500 ms, not 800. Measured on JDK 25: 508–520 ms (the first run in a fresh JVM took 728 ms).</p>
<p>Now add <code>.orTimeout(400, TimeUnit.MILLISECONDS).exceptionally(ex -&gt; fallback)</code> after <code>thenCombine</code>. The chain fails at about 400 ms (448 ms measured) and the fallback runs. The surprise is the exception type: because <code>exceptionally</code> was attached <em>directly</em> to the future that timed out, <code>ex</code> was a plain <code>TimeoutException</code>. Put one more stage in between (<code>.orTimeout(...).thenApply(...).exceptionally(...)</code>) and <code>ex</code> became a <code>CompletionException</code> whose cause is the <code>TimeoutException</code>. Always unwrap before you inspect.</p></div>
<p>The deadline completes the <em>future</em>; it does not stop the underlying work. The slow call keeps running on its thread, and the executor's <code>close()</code> waits for it.</p>`
      },
      {
        id: 'threads',
        title: 'Which thread runs a stage?',
        html: `
<p>The notes say <code>thenApply</code> is "single thread" and <code>thenApplyAsync</code> is "concurrent (multiple threads)". Neither is quite right. The rule is:</p>
<ul>
<li>A <strong>non-async</strong> stage runs on whichever thread completes the previous stage, or, if that stage is already complete when you attach it, on the thread that attaches it.</li>
<li>An <strong>*Async</strong> stage is submitted to an executor: the one you pass, or the common pool.</li>
<li>Either way the chain is <strong>sequential</strong>: stage 2 starts only after stage 1 completes. "Async" means "on another executor", not "in parallel with the previous stage".</li>
</ul>
<p>Step through what one run on JDK 25 printed for each case.</p>`,
        widget: {
          type: 'stepper',
          title: 'Where stages ran (thread names printed on JDK 25)',
          steps: [
            { title: 'Attached before completion', html: lanes([['supplyAsync(task, poolA)', 'pool-A', 'the executor you passed'], ['.thenApply(f)', 'pool-A', 'f was attached while the task was still running, so the thread that completed it (pool-A) ran f']], 'Case 1: the previous stage is still running'), caption: 'thenApply attached before the source completed ran on pool-A, the thread that completed the source.' },
            { title: 'Attached after completion', html: lanes([['completedFuture(1)', '(already done)', 'no thread needed'], ['.thenApply(f)', 'main', 'the source was already complete, so the attaching thread ran f immediately']], 'Case 2: the previous stage has already completed'), caption: 'thenApply on an already completed future ran on main, the caller. Slow work here blocks the caller.' },
            { title: 'Async, no executor', html: lanes([['completedFuture(1)', '(already done)', ''], ['.thenApplyAsync(f)', 'ForkJoinPool.commonPool-worker-1', 'no executor given: the common pool']], 'Case 3: *Async without an executor'), caption: 'thenApplyAsync with no executor ran on a common-pool worker.' },
            { title: 'Async, your executor', html: lanes([['completedFuture(1)', '(already done)', ''], ['.thenApplyAsync(f, poolA)', 'pool-A', 'the executor you passed']], 'Case 4: *Async with an executor'), caption: 'thenApplyAsync(f, poolA) ran on pool-A. Pass an executor for anything that blocks.' },
            { title: 'Four stages, one thread', html: lanes([['supplyAsync(..., service)', 'pool-1-thread-1', ''], ['thenApplyAsync(..., service)', 'pool-1-thread-1', ''], ['thenAcceptAsync(..., service)', 'pool-1-thread-1', ''], ['thenRunAsync(..., service)', 'pool-1-thread-1', 'a one-thread pool is enough: stages never overlap']], 'The notes\' 4-stage chain with a 1-thread pool'), caption: 'The notes say the pool must grow from 3 to 4 threads for 4 stages. With a single-thread pool all four stages ran, one after another, on pool-1-thread-1.' }
          ]
        }
      },
      {
        id: 'errors',
        title: 'Errors, cancellation and the notes\' Future code',
        html: `
<p>A failed stage completes its future exceptionally, and every dependent stage fails too, until something handles it. What you see depends on how you look:</p>
<ul>
<li><code>join()</code> threw <code>CompletionException</code> (cause: the original <code>IllegalStateException</code>); <code>get()</code> threw <code>ExecutionException</code> with the same cause.</li>
<li>For a <code>supplyAsync</code> whose supplier threw, both <code>exceptionally</code> on the source and after a <code>thenApply</code> received a <code>CompletionException</code>. For a future completed by hand with <code>completeExceptionally(new IllegalStateException())</code>, <code>exceptionally</code> received the <code>IllegalStateException</code> itself.</li>
<li><code>handle((value, ex) -&gt; …)</code> always runs and sees either a value or the (possibly wrapped) exception; <code>whenComplete</code> observes without changing the result.</li>
</ul>
<p><strong>Cancellation does not interrupt.</strong> The javadoc says the <code>mayInterruptIfRunning</code> argument of <code>cancel</code> has no effect here, because CompletableFuture does not use interrupts to control processing. In the run, <code>cancel(true)</code> returned true and <code>join()</code> threw <code>CancellationException</code>, but the sleeping task itself was never interrupted and finished normally. (A <code>Future</code> from <code>ExecutorService.submit</code> <em>does</em> interrupt on <code>cancel(true)</code>; see lesson 6.7.)</p>`,
        widget: {
          type: 'codecompare',
          title: 'Avoiding a blocked main thread (notes, Java pp. 33–34)',
          intro: '<p>The notes offer two ways to "avoid blocking the main thread". One compiles but burns a CPU; the other does not compile.</p>',
          lang: 'java',
          buggy:
'Future<String> future = executor.submit(() -> {\n' +
'  // Do some long-running task\n' +
'  return "Hello, world!";\n' +
'});\n' +
'\n' +
'while (!future.isDone()) {\n' +
'  // Do something else\n' +
'}\n' +
'\n' +
'String result = future.get();\n' +
'\n' +
'CompletableFuture<String> future = executor.submit(() -> {\n' +
'  // Do some long-running task\n' +
'  return "Hello, world!";\n' +
'});\n' +
'\n' +
'future.thenAccept(result -> {\n' +
'  // Do something with the result\n' +
'});\n',
          bugs: [
            { lines: [6, 7, 8], text: '<strong>Busy-wait.</strong> If there is nothing else to do, this loop spins a CPU core at 100% polling <code>isDone()</code>. Use a callback (CompletableFuture), a timed <code>get(timeout, unit)</code>, or <code>ExecutorCompletionService</code> to take results as they finish.' },
            { lines: [12], text: '<strong>Does not compile.</strong> <code>submit</code> returns a <code>Future</code>, not a CompletableFuture. javac 25: "incompatible types: no instance(s) of type variable(s) T exist so that Future&lt;T&gt; conforms to CompletableFuture&lt;String&gt;". Use <code>CompletableFuture.supplyAsync(supplier, executor)</code>.' },
            { lines: [17], text: '<strong>Errors vanish.</strong> If the task fails, <code>thenAccept</code> is skipped and nothing logs the failure. Add <code>exceptionally</code>/<code>whenComplete</code>, or <code>join()</code> somewhere that reports it.' },
            { lines: [], text: 'The notes also say <code>Future.cancel()</code> with no argument: the method is <code>cancel(boolean mayInterruptIfRunning)</code>.' }
          ],
          fixed:
'CompletableFuture<String> future = CompletableFuture\n' +
'        .supplyAsync(() -> longRunningTask(), executor)   // returns a CompletableFuture\n' +
'        .orTimeout(5, TimeUnit.SECONDS);\n' +
'\n' +
'future.thenAccept(result -> use(result))\n' +
'      .exceptionally(ex -> { log.warn("task failed", ex); return null; });\n' +
'\n' +
'// main continues; nothing spins and nothing blocks\n',
          fixedNote: '<p>The original line 12 was compiled with javac 25 to capture the error; the fixed pattern was run on JDK 25.</p>'
        }
      },
      {
        id: 'mistakes',
        title: 'Common mistakes, collected',
        html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><code>CompletableFuture&lt;T&gt; f = executor.submit(...)</code>: does not compile (notes, p.34).</li>
<li>"thenApply = single thread, thenApplyAsync = multiple threads" (notes, p.35). Both are sequential; Async only changes the executor.</li>
<li>"Grow the pool from 3 to 4 threads for 4 stages" (notes, p.35). Sequential stages never need separate threads; one did all four in the run.</li>
<li>"Idle threads are stolen from" (notes, p.41). Idle threads are the thieves.</li>
<li>Blocking I/O on the common pool, including inside parallel streams.</li>
<li>Expecting <code>cancel(true)</code> to interrupt a CompletableFuture's task.</li>
<li>Checking <code>ex instanceof TimeoutException</code> without unwrapping <code>CompletionException</code> first.</li>
<li>Forgetting that <code>allOf</code> returns <code>CompletableFuture&lt;Void&gt;</code>: you still <code>join()</code> each original future to get values (cheap, they are done).</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: ManagedBlocker, scheduling in ForkJoinPool, and context propagation</summary><div>
<p><strong>ManagedBlocker.</strong> A task that must block inside a ForkJoinPool can wrap the wait in <code>ForkJoinPool.managedBlock(blocker)</code>. The pool may then start a spare worker to keep parallelism up. CompletableFuture's own waiting code (its internal <code>Signaller</code>) implements <code>ManagedBlocker</code> in the JDK 25 source for this reason.</p>
<p><strong>Scheduling (JDK 25).</strong> ForkJoinPool now implements <code>ScheduledExecutorService</code> (checked: <code>ForkJoinPool.commonPool() instanceof ScheduledExecutorService</code> was true on JDK 25) and adds <code>submitWithTimeout</code>, which cancels a task, or runs another action, if it has not finished by a deadline. The release notes say this helps timeout-heavy network code where most timeouts are cancelled.</p>
<p><strong>Context propagation.</strong> MDC (logging context), security context and trace spans live in ThreadLocals, so they do not follow a stage onto another thread. Wrap the executor so it copies the context in and clears it after each task, or use your tracing library's context-aware executor. Scoped values (lesson 6.9) offer a cleaner model for structured code.</p>
<p><strong>Parallel streams</strong> split their source into a Fork/Join task tree on the common pool. They pay off for large, CPU-bound, easily split sources (arrays, ranges) and rarely for small collections or anything that blocks.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why might <code>thenApply</code> run on the caller thread?" Because the previous stage was already complete when <code>thenApply</code> was attached, so the attaching thread runs it immediately.</li>
<li>"What goes wrong with blocking I/O on the common pool?" It has about one worker per core and does not compensate for blocking, so a few slow calls starve every parallel stream and default async stage in the JVM.</li>
<li>"Two calls of 300 and 500 ms with <code>thenCombine</code>: how long?" About 500 ms, if both were started before combining and run on an executor with free threads.</li>
<li>Senior: "Design a fan-out to 4 suppliers with a 500 ms budget, partial results allowed." <code>supplyAsync</code> per supplier on an I/O executor, <code>completeOnTimeout</code> or <code>exceptionally</code> per call, then <code>allOf</code> and collect (exercise 2). Mention that the slow calls keep running and should have their own client timeouts.</li></ul></aside>`
      }
    ],
    takeaways: [
      'Fork/Join splits work recursively; idle workers steal the oldest (largest) tasks from busy workers\' deques.',
      'The common pool has processors − 1 daemon workers and no compensation for blocking: keep I/O off it.',
      'Since JDK 25, async methods without an executor always use the common pool (before: a new thread per task when parallelism < 2).',
      'Non-async stages run on the thread that completed the previous stage, or on the caller if it was already complete; *Async stages run on an executor. Chains are sequential either way.',
      'thenCombine/allOf run independent calls in parallel: total ≈ the slowest call.',
      'Exceptions often arrive wrapped in CompletionException; unwrap before inspecting. cancel(true) does not interrupt a CompletableFuture.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'In work stealing, who steals from whom?',
        choices: ['An idle worker takes tasks from a busy worker\'s deque', 'A busy worker hands tasks to idle workers when it is overloaded', 'Busy workers steal from idle workers', 'The pool moves tasks between workers on a timer'], answer: 0,
        explain: '<p>Idle workers are the thieves; they take from the opposite end of a busy worker\'s deque, where the oldest and largest tasks are. The notes state it backwards.</p>' },
      { id: 'q2', type: 'fill', prompt: 'On a machine where <code>availableProcessors()</code> is 12, what is the default common-pool parallelism?',
        answer: '11', accept: ['eleven'],
        explain: '<p>Processors minus one, so 11. Checked with <code>ForkJoinPool.getCommonPoolParallelism()</code> on JDK 25.</p>' },
      { id: 'q3', type: 'mcq', prompt: '<code>user</code> takes 300 ms and <code>order</code> 500 ms; both are started with <code>supplyAsync</code> on a virtual-thread executor and combined with <code>thenCombine</code>. About how long until the combined result?',
        choices: ['About 500 ms', 'About 800 ms', 'About 300 ms', 'About 150 ms'], answer: 0,
        explain: '<p>Both calls run at the same time, so you wait for the slower one. The run measured 508–520 ms.</p>' },
      { id: 'q4', type: 'mcq', prompt: 'You call <code>CompletableFuture.completedFuture(1).thenApply(f)</code> on the main thread. Which thread runs <code>f</code>?',
        choices: ['main', 'A common-pool worker', 'A new thread', 'It depends on the number of CPUs'], answer: 0,
        explain: '<p>The source is already complete, so the attaching thread runs the non-async stage immediately. The run printed <code>main</code>.</p>' },
      { id: 'q5', type: 'tf', prompt: 'Calling <code>cancel(true)</code> on a CompletableFuture interrupts the thread running its task.', answer: false,
        explain: '<p>False. The future is completed with a CancellationException, but the javadoc says the interrupt flag has no effect. In the run the task finished normally after being "cancelled".</p>' },
      { id: 'q6', type: 'mcq', prompt: '<code>f.orTimeout(400, MILLISECONDS).exceptionally(ex -&gt; …)</code> where <code>f</code> takes 500 ms. What is <code>ex</code>?',
        choices: ['A TimeoutException', 'A CompletionException wrapping a TimeoutException', 'An ExecutionException', 'A CancellationException'], answer: 0,
        explain: '<p><code>orTimeout</code> completes that same future with a TimeoutException, and <code>exceptionally</code> is attached directly to it, so it sees the TimeoutException unwrapped (verified). With a stage in between it would be wrapped in CompletionException.</p>' },
      { id: 'q7', type: 'scenario', stem: '<p>After someone added an HTTP call inside a <code>CompletableFuture.supplyAsync(...)</code> (no executor argument), unrelated parallel streams in the same service became slow under load.</p>',
        prompt: 'What is the best explanation and fix?',
        choices: ['The HTTP calls block common-pool workers that parallel streams also need; give the I/O its own executor', 'Parallel streams and CompletableFuture deadlock each other; remove the parallel streams', 'The common pool is single-threaded since JDK 25; raise its parallelism', 'HTTP clients are not thread-safe; synchronize the call'], answer: 0,
        explain: '<p>Both use the common pool, which has about one worker per core and does not add threads for blocking calls. Pass an I/O executor (for example a virtual-thread-per-task executor) to <code>supplyAsync</code>.</p>' },
      { id: 'q8', type: 'mcq', prompt: 'With <code>-Djava.util.concurrent.ForkJoinPool.common.parallelism=1</code>, where does <code>CompletableFuture.runAsync(r)</code> run on JDK 25?',
        choices: ['On a common-pool worker', 'On a new thread created for each task', 'On the calling thread', 'It throws because parallelism must be at least 2'], answer: 0,
        explain: '<p>Since JDK 25 async methods without an executor always use the common pool. JDK 21 created a new thread per task in this setting (it printed Thread-0, Thread-1, Thread-2).</p>' },
      { id: 'q9', type: 'tf', prompt: 'A chain of four <code>*Async</code> stages on the same executor needs a pool of at least four threads.', answer: false,
        explain: '<p>False. Each stage starts only after the previous one completes, so they never overlap; a one-thread pool ran all four in the test.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'Work stealing in one sentence?', back: 'Each worker has a deque; an idle worker takes the oldest task from the far end of a busy worker\'s deque.' },
      { id: 'f2', front: 'Common pool default parallelism?', back: 'availableProcessors() − 1 (minimum 1). Workers are daemon threads.' },
      { id: 'f3', front: 'JDK 25 change to CompletableFuture\'s default executor?', back: 'Async methods without an executor always use the common pool. Before, parallelism < 2 meant a new thread per task.' },
      { id: 'f4', front: 'Which thread runs a non-async stage?', back: 'The thread that completes the previous stage, or the attaching thread if the previous stage is already complete.' },
      { id: 'f5', front: 'thenApply vs thenCompose?', back: 'thenApply maps a value to a value; thenCompose maps a value to another CompletionStage and flattens it (like flatMap).' },
      { id: 'f6', front: 'thenCombine vs allOf?', back: 'thenCombine merges two futures with a function; allOf waits for many and returns CompletableFuture&lt;Void&gt;.' },
      { id: 'f7', front: 'orTimeout vs completeOnTimeout?', back: 'orTimeout fails the future with TimeoutException; completeOnTimeout completes it with a default value. Neither stops the underlying work.' },
      { id: 'f8', front: 'join() vs get() on failure?', back: 'join() throws unchecked CompletionException; get() throws checked ExecutionException. Both carry the original cause.' },
      { id: 'f9', front: 'Does cancel(true) interrupt a CompletableFuture task?', back: 'No. It completes the future with CancellationException; the running task carries on.' },
      { id: 'f10', front: 'How do you run blocking I/O with CompletableFuture?', back: '<code>supplyAsync(supplier, ioExecutor)</code>, e.g. a virtual-thread-per-task executor; never the common pool.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Fix the notes\' CompletableFuture code</strong> (Java p.34, shown in the "Spot the bug" section): make it compile, keep main free, log failures, and add a 5-second deadline.</p>',
        solution: '<pre><code class="language-java">try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {\n    CompletableFuture&lt;Void&gt; done = CompletableFuture\n        .supplyAsync(() -&gt; longRunningTask(), executor)\n        .orTimeout(5, TimeUnit.SECONDS)\n        .thenAccept(result -&gt; System.out.println("got " + result))\n        .exceptionally(ex -&gt; { System.err.println("failed: " + ex); return null; });\n    // main is free to do other work here\n    done.join();   // only at the very end, if the program must wait\n}</code></pre><p><code>supplyAsync(supplier, executor)</code> is the CompletableFuture equivalent of <code>submit</code>. The executor is closed by try-with-resources, so the JVM can exit.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Fan-out with a budget.</strong> Ask four suppliers A, B, C, D for a quote in parallel. Return within about 500 ms with whatever arrived: use a placeholder for a supplier that is too slow (D takes 900 ms) or fails (C throws).</p>',
        hint: '<p>Give each call its own timeout and fallback <em>before</em> combining, so one bad call cannot fail the whole result.</p>',
        solution: '<pre><code class="language-java">List&lt;CompletableFuture&lt;Quote&gt;&gt; calls = suppliers.stream().map(s -&gt;\n    CompletableFuture.supplyAsync(() -&gt; fetch(s), io)\n        .completeOnTimeout(new Quote(s, -1), 500, TimeUnit.MILLISECONDS)   // too slow\n        .exceptionally(ex -&gt; new Quote(s, -2))                             // failed\n).toList();\nList&lt;Quote&gt; quotes = CompletableFuture.allOf(calls.toArray(CompletableFuture[]::new))\n    .thenApply(v -&gt; calls.stream().map(CompletableFuture::join).toList())\n    .join();</code></pre><p>Run on JDK 25 (A 100 ms, B 200 ms, C fails, D 900 ms): <code>[A=650, B=660, C=-2, D=-1]</code> in 542 ms. D\'s call keeps running in the background after its placeholder is used, and the executor\'s <code>close()</code> waits for it, so also give the HTTP client its own timeout.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '33–35, 40–41', note: 'Future, CompletableFuture, ForkJoinPool; corrected (submit as CF, thenApply threads, 3→4 threads, work stealing direction, cancel())' },
      { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '13–14', note: 'CompletableFuture-based even/odd programs' },
      { kind: 'web', title: 'CompletableFuture (Java SE 27 API; compared with 21, 24, 25)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/CompletableFuture.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'ForkJoinPool (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ForkJoinPool.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'JDK 25 Release Notes: Updates to ForkJoinPool and CompletableFuture', publisher: 'Oracle', url: 'https://www.oracle.com/java/technologies/javase/25-relnote-issues.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Future (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/Future.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'JEP 444: Virtual Threads (common pool vs virtual-thread scheduler)', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/444', retrieved: '2026-12-02' },
      { kind: 'note', title: 'Verified by running', note: 'Fork/Join leaf count and steal count, common-pool parallelism and daemon status, thenCombine timing, orTimeout/completeOnTimeout behaviour and exception types, thread placement of stages, cancel(true), join/get wrapping, the 4-stage chain on a 1-thread pool, the fan-out exercise and the javac error for the notes\' code were run on Temurin 25.0.5.1 on 2026-12-07; the default-executor comparison also ran on Temurin 21.0.12.1.' }
    ]
  });
})();
