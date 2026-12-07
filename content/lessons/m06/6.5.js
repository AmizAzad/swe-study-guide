/* Lesson 6.5 — Synchronizers.
   Facts: java.util.concurrent javadoc (SE 27): CountDownLatch, CyclicBarrier, Phaser, Semaphore, Exchanger,
   package summary "Memory Consistency Properties". Every behaviour and timing below was run on
   Temurin 25.0.5.1 (2026-12-07); the Semaphore timeline frames come from that run (warm second round). */
(function () {
  /* Timeline frames for Semaphore(3) guarding five 100 ms calls. Start/end times (ms) are from the run:
     tasks 1–3 held permits 0–115 ms, tasks 4–5 115–225 ms (Windows sleep granularity adds ~15 ms). */
  var RUN = [[0, 115], [0, 115], [0, 115], [115, 225], [115, 225]];
  function frame(t, note) {
    var x0 = 110, scale = 1.9, rows = '';
    RUN.forEach(function (r, i) {
      var y = 26 + i * 30, state, w;
      if (t < r[0]) { state = 'waiting for a permit'; rows += '<rect x="' + x0 + '" y="' + (y - 10) + '" width="' + (t * scale) + '" height="16" fill="none" stroke="currentColor" stroke-dasharray="3 3"></rect>'; }
      else { w = (Math.min(t, r[1]) - r[0]) * scale; state = t >= r[1] ? 'done, permit released' : 'holding a permit'; rows += '<rect x="' + (x0 + r[0] * scale) + '" y="' + (y - 10) + '" width="' + w + '" height="16" fill="currentColor" opacity="' + (t >= r[1] ? '0.35' : '0.8') + '"></rect>'; }
      rows += '<text x="8" y="' + (y + 3) + '" font-size="13" fill="currentColor">task ' + (i + 1) + '</text>' +
        '<text x="' + (x0 + 8 + Math.max(t, 1) * scale) + '" y="' + (y + 3) + '" font-size="11" fill="currentColor">' + state + '</text>';
    });
    var held = RUN.filter(function (r) { return t >= r[0] && t < r[1]; }).length;
    return '<svg viewBox="0 0 640 210" width="100%" style="max-width:640px" role="img"><title>Semaphore(3) timeline at ' + t + ' ms: ' + held + ' permits in use. ' + note + '</title>' +
      '<line x1="' + x0 + '" y1="176" x2="' + (x0 + 240 * scale) + '" y2="176" stroke="currentColor"></line>' +
      [0, 100, 200].map(function (m) { return '<text x="' + (x0 + m * scale) + '" y="194" font-size="11" fill="currentColor" text-anchor="middle">' + m + ' ms</text>'; }).join('') +
      '<line x1="' + (x0 + t * scale) + '" y1="8" x2="' + (x0 + t * scale) + '" y2="180" stroke="currentColor" stroke-width="2"></line>' +
      rows + '<text x="8" y="206" font-size="12" fill="currentColor">permits in use: ' + held + ' of 3, available: ' + (3 - held) + '</text></svg>';
  }

  LP.registerLesson({
    id: '6.5',
    title: 'Synchronizers',
    objectives: [
      'Match a coordination need to CountDownLatch, CyclicBarrier, Phaser, Semaphore or Exchanger.',
      'Explain why a latch is one-shot while a barrier resets itself, and what breaks a barrier.',
      'Limit concurrent access to a resource with a Semaphore, and avoid the "stray release" bug.',
      'Use a barrier action to merge results between rounds.',
      'Say what happens-before guarantee each synchronizer gives.'
    ],
    sections: [
      {
        id: 'why',
        title: 'Coordination, not just mutual exclusion',
        html: `
<p>Locks (lessons 6.3 and 6.4) answer "may I touch this now?". Many problems ask a different question: "has everyone arrived?", "is the system ready?", "how many may run at once?". The <code>java.util.concurrent</code> <em>synchronizers</em> are ready-made answers. Think of them as the traffic signals of a program:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Synchronizer</th><th scope="col">Analogy</th><th scope="col">Question it answers</th></tr></thead><tbody>
<tr><td><dfn data-g="count-down-latch">CountDownLatch</dfn></td><td>a rocket countdown: once it hits zero, it stays at zero</td><td>Have N events happened?</td></tr>
<tr><td><dfn data-g="cyclic-barrier">CyclicBarrier</dfn></td><td>a tour group that waits at every stop until everyone is back on the bus</td><td>Have all N threads reached this point (again)?</td></tr>
<tr><td><dfn data-g="phaser">Phaser</dfn></td><td>the same bus, but people may join or leave the tour on the way</td><td>Same, with a changing number of parties.</td></tr>
<tr><td><dfn data-g="semaphore">Semaphore</dfn></td><td>a car park with N spaces and a counter at the gate</td><td>May one more thread go in?</td></tr>
<tr><td><dfn data-g="exchanger">Exchanger</dfn></td><td>two people swapping parcels at a meeting point</td><td>Can two threads trade objects?</td></tr>
</tbody></table></div>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea: they also publish memory</span>
<p>The package documentation guarantees that actions before a "release" call (<code>countDown()</code>, <code>release()</code>, arriving at a barrier) happen-before the actions after the matching successful "acquire" (<code>await()</code> returning, <code>acquire()</code>). So data a worker writes before <code>countDown()</code> is visible to the thread that returns from <code>await()</code>, with no <code>volatile</code> needed (happens-before is covered in lesson 6.2).</p></aside>`
      },
      {
        id: 'latch',
        title: 'CountDownLatch: wait for N things, once',
        html: `
<p>A latch starts at a count. <code>countDown()</code> lowers it; <code>await()</code> blocks until it reaches zero. Two typical uses:</p>
<ul>
<li><strong>Start gate:</strong> <code>new CountDownLatch(1)</code>. Workers <code>await()</code>; the test calls <code>countDown()</code> once and they all start together. In the run, four threads left the gate within 207 µs of each other.</li>
<li><strong>Completion gate:</strong> <code>new CountDownLatch(n)</code>. Each of n workers calls <code>countDown()</code> when done; the coordinator awaits all of them.</li>
</ul>
<pre><code class="language-java">CountDownLatch ready = new CountDownLatch(3);       // three services must start
for (Service s : services) executor.submit(() -&gt; { s.start(); ready.countDown(); return null; });
if (!ready.await(30, TimeUnit.SECONDS)) throw new IllegalStateException("startup timed out");</code></pre>
<p><strong>One-shot means one-shot.</strong> There is no reset method. After <code>new CountDownLatch(2)</code> and three <code>countDown()</code> calls, <code>getCount()</code> was 0 (it never goes negative) and every later <code>await()</code> returned at once. To wait again, create a new latch.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: countDown on the happy path only</span>
<p>If a worker throws before <code>countDown()</code>, the coordinator waits forever. Call <code>countDown()</code> in a <code>finally</code> block, and prefer the timed <code>await(timeout, unit)</code>.</p></aside>`
      },
      {
        id: 'barrier',
        title: 'CyclicBarrier and Phaser: rounds of work',
        html: `
<p>A barrier is for a fixed group of threads that work in rounds. Each thread calls <code>await()</code> at the end of a round and waits there until all parties have arrived. Then an optional <em>barrier action</em> runs, everyone is released, and the barrier resets for the next round.
The javadoc says the action runs once per barrier point, after the last party arrives and before any are released, <strong>on the last thread to arrive</strong>.</p>
<div class="callout"><span class="callout-title">Worked example: CyclicBarrier(3, merge) over two rounds</span>
<pre><code class="language-java">CyclicBarrier barrier = new CyclicBarrier(3, () -&gt; merge());   // merge partial results
try (var ex = Executors.newFixedThreadPool(3)) {
    for (int w = 0; w &lt; 3; w++)
        ex.submit(() -&gt; { for (int round = 0; round &lt; 2; round++) { work(round); barrier.await(); } return null; });
}</code></pre>
<p>On JDK 25 <code>merge</code> ran exactly <strong>twice</strong>, once per round, first on <code>pool-1-thread-3</code> and then on <code>pool-1-thread-2</code> (whichever arrived last). The same code with a CountDownLatch would need a <em>new</em> latch for the second round, because the first stays at zero.</p></div>
<p><strong>Broken barriers.</strong> If one waiting party is interrupted or times out, the barrier is <em>broken</em>: that thread gets <code>InterruptedException</code> and every other waiter gets <code>BrokenBarrierException</code>. In the run, after interrupting one of two waiters, <code>isBroken()</code> was true; <code>reset()</code> made it usable again. This all-or-nothing behaviour stops the group from carrying on with a missing member.</p>
<p><strong>Phaser</strong> is the flexible version. Parties can <code>register()</code> and <code>arriveAndDeregister()</code> at any time, and it counts phases. In the run, a Phaser started with 3 parties (main plus two workers); after phase 0 one worker deregistered, phase 1 completed with 2 parties, and when the last party deregistered the phaser reported <code>isTerminated() == true</code>. A single Phaser supports up to 65,535 parties; beyond that you build a tree of tiered phasers.</p>`
      },
      {
        id: 'semaphore',
        title: 'Semaphore: at most N at a time',
        html: `
<p>A semaphore holds permits. <code>acquire()</code> takes one, waiting if none are left; <code>release()</code> returns one. That makes it the simplest way to say "at most N threads may call this API at once", often called a <em>bulkhead</em>.</p>
<div class="callout"><span class="callout-title">Worked example: Semaphore(3) in front of an external API</span>
<pre><code class="language-java">Semaphore permits = new Semaphore(3);
Callable&lt;Void&gt; call = () -&gt; {
    permits.acquire();
    try { callPartnerApi(); }          // about 100 ms
    finally { permits.release(); }     // always give the permit back
    return null;
};
// submit 5 of these at once on a virtual-thread executor</code></pre>
<p>Tasks 1–3 get permits at once and run from 0 to about 100 ms; tasks 4 and 5 wait, then run from 100 to about 200 ms. Measured on JDK 25 (second run, after warm-up): 0–115 ms and 115–225 ms, total 225 ms. The very first run in a fresh JVM took about 700 ms because starting the virtual-thread machinery costs around 400 ms once.</p></div>`,
        widget: {
          type: 'stepper',
          title: 'Semaphore(3) with five 100 ms tasks (times from the JDK 25 run)',
          steps: [
            { title: 't = 0 ms', html: frame(0, 'Tasks 1 to 3 acquire; 4 and 5 wait.'), caption: 'Five tasks arrive together. Three permits, so tasks 1, 2 and 3 acquire at once. Tasks 4 and 5 block inside acquire().' },
            { title: 't = 60 ms', html: frame(60, 'Still three in use.'), caption: 'All three permits are in use. availablePermits() is 0; tasks 4 and 5 are still waiting.' },
            { title: 't = 115 ms', html: frame(115, 'Tasks 1 to 3 release; 4 and 5 acquire.'), caption: 'Tasks 1–3 finish and release in their finally blocks. Two waiting tasks acquire; one permit stays free.' },
            { title: 't = 225 ms', html: frame(225, 'All done.'), caption: 'Tasks 4 and 5 finish. Total about 225 ms on Windows: two "waves" of about 100 ms, not five.' }
          ]
        }
      },
      {
        id: 'semaphore-traps',
        title: 'Semaphore traps: no owner, and barging',
        html: `
<p><strong>No ownership.</strong> Unlike a lock, a semaphore does not know who holds a permit. The javadoc says plainly that a thread releasing a permit need not have acquired it. That is useful (one thread can signal another, as in the even/odd exercise below) and dangerous:</p>
<pre><code class="language-java">Semaphore sem = new Semaphore(2);
sem.release();                       // a code path that never acquired
sem.availablePermits();              // 3: the limit is now silently 3</code></pre>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Releasing in a path that never acquired</strong>, for example <code>release()</code> in a <code>finally</code> that also runs when <code>acquire()</code> threw <code>InterruptedException</code>. Acquire <em>before</em> the <code>try</code>, as in the worked example.</li>
<li><strong>Fair semaphore plus <code>tryAcquire()</code>, expecting FIFO.</strong> The javadoc states that the untimed <code>tryAcquire()</code> ignores the fairness setting and takes a free permit even if threads are queued ("barging"). Use <code>tryAcquire(0, TimeUnit.SECONDS)</code> to respect fairness.</li>
<li><strong>Expecting a latch to reset</strong> or a barrier to tolerate a missing party.</li>
</ul></aside>
<p><strong>Exchanger</strong>, the last one, pairs exactly two threads: each calls <code>exchange(x)</code> and gets the other's object. The javadoc calls it a bidirectional form of a SynchronousQueue (lesson 6.6). The classic use is double buffering: a filler thread hands over a full buffer and receives an empty one. In the run, the filler passed "full buffer" and got back "empty buffer", and vice versa.</p>`
      },
      {
        id: 'choose',
        title: 'Which synchronizer?',
        html: `<p>Answer the questions for your situation. Each result says why and what to watch for.</p>`,
        widget: {
          type: 'decision',
          title: 'Which synchronizer do I need?',
          start: 'q1',
          nodes: {
            q1: { q: 'What are you trying to do?', options: [
              { label: 'Limit how many threads use something at once', result: 'sem' },
              { label: 'Wait until some events have happened', next: 'q2' },
              { label: 'Make a group of threads wait for each other', next: 'q3' },
              { label: 'Swap data between exactly two threads', result: 'exch' }] },
            q2: { q: 'Will you need to wait for the same kind of events again later?', options: [
              { label: 'No, it happens once (startup, a test start gate)', result: 'latch' },
              { label: 'Yes, repeatedly', next: 'q3' }] },
            q3: { q: 'Is the number of threads in the group fixed?', options: [
              { label: 'Yes, the same N every round', result: 'barrier' },
              { label: 'No, threads join and leave between rounds', result: 'phaser' }] }
          },
          results: {
            sem: { title: 'Semaphore(n)', html: '<p>Acquire before <code>try</code>, release in <code>finally</code>. With virtual threads (lesson 6.9) this replaces a fixed pool as the way to cap calls to a database or partner API. Use a fair semaphore only if starvation is a real risk; it costs throughput.</p>' },
            exch: { title: 'Exchanger', html: '<p>Two threads trade objects, for example a full buffer for an empty one. For one-way hand-off use a SynchronousQueue instead.</p>' },
            latch: { title: 'CountDownLatch', html: '<p>Count down in <code>finally</code>, await with a timeout. It cannot be reset; create a new one if you need to wait again.</p>' },
            barrier: { title: 'CyclicBarrier', html: '<p>Resets automatically after each round, and the optional barrier action runs on the last thread to arrive. If any party fails or is interrupted, the barrier breaks for everyone.</p>' },
            phaser: { title: 'Phaser', html: '<p>Like a barrier, but parties can register and deregister as they come and go; it counts phases and can be tiered for very large groups. <code>onAdvance</code> plays the role of the barrier action.</p>' }
          }
        }
      },
      {
        id: 'mistakes',
        title: 'Common mistakes, collected',
        html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li>Expecting <code>CountDownLatch</code> to reset; it is one-shot.</li>
<li><code>countDown()</code> or <code>release()</code> outside <code>finally</code>, so a failure leaves others waiting forever (or leaks a permit).</li>
<li>A stray <code>release()</code>, which raises the limit for good: a semaphore has no owner and no upper bound.</li>
<li>Untimed <code>tryAcquire()</code> on a fair semaphore, expecting FIFO.</li>
<li>Untimed <code>await()</code> everywhere, so one dead thread hangs the whole group. Prefer timeouts and treat a timeout as a failure.</li>
<li>Using these classes where a higher-level tool fits better: <code>invokeAll</code>, <code>CompletableFuture.allOf</code> (lesson 6.8) or a structured task scope (lesson 6.9) for "wait for all results".</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: tiered phasers and bulkheads</summary><div>
<p><strong>Tiered phasers.</strong> Every arrival updates one shared state word, so thousands of parties on one Phaser contend heavily. You can build a tree: child phasers register with a parent, and a child arrives at the parent once all its own parties have arrived. That spreads the contention and lifts the 65,535-party limit.</p>
<p><strong>Bulkheads.</strong> A semaphore around each downstream dependency keeps one slow dependency from tying up every thread: calls to the slow service pile up at its own semaphore while others proceed. Resilience libraries offer semaphore bulkheads with metrics and timeouts (lesson 16.5). With millions of cheap virtual threads, a semaphore, not the thread count, is what protects the dependency.</p>
<p><strong>AbstractQueuedSynchronizer.</strong> CountDownLatch, Semaphore and ReentrantLock are all built on <code>AbstractQueuedSynchronizer</code>, a FIFO queue of parked threads plus one atomic int of state. Writing your own synchronizer usually means subclassing it.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Start N services and continue only when all are ready; then run a simulation in rounds. Which tools?" A CountDownLatch(N) with a timed await for startup; a CyclicBarrier(N, mergeStep) for the rounds (or a Phaser if workers come and go).</li>
<li>"Limit 20 concurrent DB calls from 10,000 virtual threads." A <code>Semaphore(20)</code> around the call, or simply a connection pool of 20 with a timeout: never a pool of 20 virtual threads.</li>
<li>"How is a Semaphore(1) different from a lock?" No owner (any thread may release), not reentrant, and it can be released more often than acquired.</li>
<li>"Print odd and even numbers alternately from two threads, deterministically." Two semaphores passing a single permit back and forth (exercise 1).</li></ul></aside>`
      }
    ],
    takeaways: [
      'CountDownLatch: wait for N events, once. The count never goes below 0 and cannot be reset.',
      'CyclicBarrier: N threads wait for each other every round; the barrier action runs once per round on the last arriver; one failure breaks it for all.',
      'Phaser: a barrier whose parties can register and deregister; counts phases; tier it for huge groups.',
      'Semaphore: at most N at once. Acquire before try, release in finally. No owner, so a stray release raises the limit.',
      'Untimed tryAcquire() barges past a fair semaphore\'s queue; use tryAcquire(0, unit) to respect fairness.',
      'Release-type calls (countDown, release, arriving) happen-before the matching await/acquire returns.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'You need the main thread to wait until 5 worker threads have each finished their start-up, once. Which is the simplest fit?',
        choices: ['CountDownLatch(5)', 'CyclicBarrier(5)', 'Semaphore(5)', 'Exchanger'], answer: 0,
        explain: '<p>A one-time "wait for N events" is exactly a latch: each worker calls <code>countDown()</code>, main calls <code>await()</code>. A barrier would make the workers wait for each other too.</p>' },
      { id: 'q2', type: 'tf', prompt: 'After a CountDownLatch reaches zero, you can call <code>reset()</code> to use it for the next batch.', answer: false,
        explain: '<p>False. There is no reset method: the javadoc says the count cannot be reset. Create a new latch, or use a CyclicBarrier/Phaser if the pattern repeats.</p>' },
      { id: 'q3', type: 'fill', prompt: 'Three workers use <code>new CyclicBarrier(3, merge)</code> and each calls <code>await()</code> once per round for 2 rounds. How many times does <code>merge</code> run?',
        answer: '2', accept: ['two', 'twice'],
        explain: '<p>Once per barrier point, so twice. Confirmed on JDK 25. Each time it ran on whichever thread arrived last.</p>' },
      { id: 'q4', type: 'mcq', prompt: '<code>Semaphore sem = new Semaphore(2); sem.release();</code> by a thread that never acquired. What is <code>sem.availablePermits()</code>?',
        choices: ['3', '2', '1', 'It throws IllegalMonitorStateException'], answer: 0,
        explain: '<p>A semaphore has no owner and no maximum: any thread may release, and each release adds a permit. The run printed 3. That is why a stray release is a bug that silently raises your limit.</p>' },
      { id: 'q5', type: 'scenario', stem: '<p>Five tasks each call a partner API for about 100 ms. They are guarded by <code>Semaphore(3)</code> and all start at the same moment on a virtual-thread executor.</p>',
        prompt: 'About how long until all five are done?',
        choices: ['About 200 ms', 'About 100 ms', 'About 500 ms', 'About 300 ms'], answer: 0,
        explain: '<p>Three run in the first wave and two in the second: two waves of about 100 ms. Measured 225 ms on JDK 25 after warm-up.</p>' },
      { id: 'q6', type: 'mcq', prompt: 'Two threads are waiting at a <code>CyclicBarrier(3)</code>. One of them is interrupted. What does the other waiting thread get?',
        choices: ['BrokenBarrierException', 'InterruptedException', 'Nothing; it keeps waiting for a third party', 'TimeoutException'], answer: 0,
        explain: '<p>The interrupted thread gets InterruptedException and the barrier breaks, so every other waiter gets BrokenBarrierException. <code>reset()</code> makes it usable again. Checked on JDK 25.</p>' },
      { id: 'q7', type: 'tf', prompt: 'On a fair Semaphore, the untimed <code>tryAcquire()</code> waits its turn behind threads already queued in <code>acquire()</code>.', answer: false,
        explain: '<p>False. The javadoc says untimed <code>tryAcquire()</code> does not honour fairness and grabs an available permit immediately ("barging"). <code>tryAcquire(0, TimeUnit.SECONDS)</code> respects it.</p>' },
      { id: 'q8', type: 'scenario', stem: '<p>A load test starts 200 worker threads. You want them all to begin hammering the service at the same instant, not as each thread happens to start.</p>',
        prompt: 'What do you use?',
        choices: ['A CountDownLatch(1) as a start gate: workers await, the test counts down once', 'A Semaphore(200) that every worker acquires', 'Thread.sleep(1000) in each worker', 'An Exchanger between each pair of workers'], answer: 0,
        explain: '<p>All workers block in <code>await()</code>; one <code>countDown()</code> releases them together. In the run, four threads were released within about 0.2 ms of each other.</p>' },
      { id: 'q9', type: 'mcq', prompt: 'Workers join and leave a multi-round computation while it runs. Which synchronizer supports that directly?',
        choices: ['Phaser', 'CyclicBarrier', 'CountDownLatch', 'Exchanger'], answer: 0,
        explain: '<p>Phaser parties can <code>register()</code> and <code>arriveAndDeregister()</code> at any time. A CyclicBarrier\'s party count is fixed at construction.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'CountDownLatch in one line?', back: 'await() blocks until countDown() has been called N times. One-shot: the count cannot be reset.' },
      { id: 'f2', front: 'CyclicBarrier in one line?', back: 'N threads wait in await() until all arrive; the optional barrier action runs on the last arriver; then it resets for the next round.' },
      { id: 'f3', front: 'What breaks a CyclicBarrier?', back: 'A waiting party being interrupted or timing out (or the barrier action throwing). Others get BrokenBarrierException; reset() repairs it.' },
      { id: 'f4', front: 'Phaser vs CyclicBarrier?', back: 'Phaser lets parties register/deregister dynamically, numbers its phases, and can be tiered. CyclicBarrier has a fixed party count.' },
      { id: 'f5', front: 'Semaphore in one line?', back: 'A pool of permits: acquire() takes one (waiting if none), release() returns one. No owner.' },
      { id: 'f6', front: 'Correct Semaphore idiom?', back: '<code>sem.acquire(); try { … } finally { sem.release(); }</code>: acquire outside the try, so a failed acquire never releases.' },
      { id: 'f7', front: 'Does untimed tryAcquire() respect fairness?', back: 'No, it barges. Use tryAcquire(0, TimeUnit.SECONDS) to honour a fair semaphore\'s queue.' },
      { id: 'f8', front: 'Exchanger in one line?', back: 'Two threads meet and swap one object each; a bidirectional SynchronousQueue (e.g. double buffering).' },
      { id: 'f9', front: 'Memory guarantee of synchronizers?', back: 'Actions before countDown()/release()/arriving happen-before actions after the matching await()/acquire() returns.' },
      { id: 'f10', front: 'Bulkhead?', back: 'A per-dependency limit on concurrent calls, typically a Semaphore, so one slow dependency cannot use up every thread.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Even/odd printer with two semaphores.</strong> Two tasks print 1–10: one prints odd numbers, the other even numbers, strictly alternating. Make it deterministic and make sure the program exits.</p>',
        hint: '<p>One permit is passed back and forth. Which semaphore starts with the permit?</p>',
        solution: '<pre><code class="language-java">Semaphore odd = new Semaphore(1), even = new Semaphore(0);   // odd goes first\ntry (var ex = Executors.newVirtualThreadPerTaskExecutor()) {\n    ex.submit(() -&gt; { for (int i = 1; i &lt;= 9; i += 2) { odd.acquire(); System.out.println(i); even.release(); } return null; });\n    ex.submit(() -&gt; { for (int i = 2; i &lt;= 10; i += 2) { even.acquire(); System.out.println(i); odd.release(); } return null; });\n}   // close() waits for both tasks</code></pre><p>Each task can print only after the other has released its semaphore, so the order is forced. Run 1,000 times on JDK 25: 1,000 out of 1,000 printed 1 to 10 in order. This works <em>because</em> a semaphore has no owner: one thread releases a permit the other acquires.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Parallel test start gate.</strong> Write a helper <code>runConcurrently(int threads, Runnable action)</code> for tests: it starts all threads, releases them together, waits at most 10 seconds for all to finish, and rethrows the first failure.</p>',
        solution: '<pre><code class="language-java">static void runConcurrently(int threads, Runnable action) throws Exception {\n    CountDownLatch go = new CountDownLatch(1), done = new CountDownLatch(threads);\n    AtomicReference&lt;Throwable&gt; failure = new AtomicReference&lt;&gt;();\n    for (int i = 0; i &lt; threads; i++) Thread.ofPlatform().start(() -&gt; {\n        try { go.await(); action.run(); }\n        catch (Throwable t) { failure.compareAndSet(null, t); }\n        finally { done.countDown(); }          // always count down\n    });\n    go.countDown();                            // release everyone at once\n    if (!done.await(10, TimeUnit.SECONDS)) throw new AssertionError("timed out");\n    if (failure.get() != null) throw new AssertionError(failure.get());\n}</code></pre><p>Note <code>countDown()</code> in <code>finally</code>, and the timed await so a stuck thread fails the test instead of hanging the build.</p>' },
      { id: 'e3',
        prompt: '<p><strong>Latch or barrier?</strong> Rewrite the two-round <code>CyclicBarrier(3, merge)</code> example using only CountDownLatch. How many latches do you need, and who calls <code>merge</code>?</p>',
        solution: '<p>One latch per round (two here), because a latch cannot be reset; and a second latch per round if workers must also wait for the merge before starting the next round. The coordinator awaits round r\'s latch, calls <code>merge</code> itself, then releases the workers through another latch. That is four latches and extra code for what one barrier does: it resets itself and runs the action on the last arriver before anyone continues.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '39–40', note: 'Semaphore methods and fairness; extended with ownership and barging' },
      { kind: 'web', title: 'CountDownLatch (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/CountDownLatch.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'CyclicBarrier (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/CyclicBarrier.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Phaser (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/Phaser.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Semaphore (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/Semaphore.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Exchanger (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/Exchanger.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'java.util.concurrent package summary: Memory Consistency Properties (Java SE 27)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/package-summary.html', retrieved: '2026-12-02' },
      { kind: 'note', title: 'Verified by running', note: 'Semaphore(3) timing (three rounds), stray release, cross-thread release, CyclicBarrier rounds and barrier-action thread, broken barrier and reset, latch one-shot behaviour and start gate, Phaser register/deregister/termination, Exchanger swap, and the two-semaphore even/odd printer (1,000 runs) were run on Temurin 25.0.5.1 on 2026-12-07.' }
    ]
  });
})();
