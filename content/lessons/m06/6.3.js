/* Lesson 6.3 — Intrinsic locks & coordination: synchronized, wait/notify, deadlock, livelock, starvation.
   Facts: JLS ch. 17, Object javadoc (wait/notify), ThreadMXBean javadoc, JEP 491, JEP 374, Oracle Java Tutorials
   (Deadlock; Starvation and Livelock). Every behaviour and output below was produced on Temurin 25.0.5.1 on
   2026-12-07 (programs in scratchpad verify/6.3: Monitors, IfVsWhile, Deadlock, SelfDump, VtDeadlock). */
(function () {
  /* Wait-for graph for the transfer deadlock. Edges: lock → thread = "held by"; thread → lock = "waits for". */
  function wf(k, ordered) {
    var a = '<svg viewBox="0 0 560 230" width="560" role="img" aria-labelledby="w63t' + k + '"><title id="w63t' + k + '">Wait-for graph, step ' + (k + 1) + '</title>' +
      '<defs><marker id="w63a' + k + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>' +
      '<circle cx="90" cy="115" r="40" fill="none" stroke="currentColor" stroke-width="2"/><text x="90" y="112" text-anchor="middle" font-size="14" font-weight="700">T1</text><text x="90" y="130" text-anchor="middle" font-size="10">transfer(A→B)</text>' +
      '<circle cx="470" cy="115" r="40" fill="none" stroke="currentColor" stroke-width="2"/><text x="470" y="112" text-anchor="middle" font-size="14" font-weight="700">T2</text><text x="470" y="130" text-anchor="middle" font-size="10">transfer(B→A)</text>' +
      '<rect x="240" y="18" width="80" height="44" rx="6" fill="none" stroke="currentColor" stroke-width="2"/><text x="280" y="45" text-anchor="middle" font-size="13" font-weight="700">lock A</text>' +
      '<rect x="240" y="168" width="80" height="44" rx="6" fill="none" stroke="currentColor" stroke-width="2"/><text x="280" y="195" text-anchor="middle" font-size="13" font-weight="700">lock B</text>';
    function edge(d, label, lx, ly, dashed) {
      return '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (dashed ? 2 : 3) + '"' + (dashed ? ' stroke-dasharray="7 5"' : '') + ' marker-end="url(#w63a' + k + ')"/>' +
        '<text x="' + lx + '" y="' + ly + '" text-anchor="middle" font-size="11">' + label + '</text>';
    }
    var A_T1 = edge('M240,46 C190,50 150,70 122,90', 'held by', 175, 52), B_T2 = edge('M320,192 C380,190 420,168 442,144', 'held by', 395, 200);
    var T1_B = edge('M118,145 C150,180 200,192 236,190', 'waits for', 160, 196, true), T2_A = edge('M440,88 C410,56 370,40 324,40', 'waits for', 400, 40, true);
    var T2_A2 = edge('M440,88 C410,56 370,40 324,40', 'waits for', 400, 40, true), B_T1 = edge('M240,186 C190,180 150,165 122,142', 'held by', 170, 196);
    if (!ordered) {
      if (k >= 0) a += A_T1;
      if (k >= 1) a += B_T2;
      if (k >= 2) a += T1_B;
      if (k >= 3) a += T2_A + '<text x="280" y="120" text-anchor="middle" font-size="14" font-weight="700">CYCLE: deadlock</text>';
    } else {
      a += A_T1;
      if (k === 4) a += T2_A2 + '<text x="280" y="120" text-anchor="middle" font-size="12">T2 waits, holding nothing</text>';
      if (k === 5) a += B_T1 + T2_A2 + '<text x="280" y="120" text-anchor="middle" font-size="12">no cycle: T1 finishes</text>';
    }
    return a + '</svg>';
  }

LP.registerLesson({
  id: '6.3',
  title: 'Intrinsic locks & coordination: synchronized, wait/notify, deadlock',
  objectives: [
    'Say which monitor a synchronized method or block locks, and predict which calls exclude each other.',
    'Write a correct guarded wait: owning the monitor, a <code>while</code> loop and <code>notifyAll()</code>.',
    'Diagnose a deadlock from a thread dump or wait-for cycle and remove it with lock ordering.',
    'Tell deadlock, livelock and starvation apart, and name a remedy for each.'
  ],
  sections: [
    {
      id: 'monitors',
      title: 'synchronized: which lock, exactly?',
      html: `
<p>Every Java object has a built-in lock, its <dfn data-g="monitor">monitor</dfn>. <code>synchronized</code> acquires a monitor on entry and releases it on exit, so only one thread at a time can run code guarded by the same monitor. The whole question is <em>which</em> object's monitor:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">You write</th><th scope="col">Monitor locked</th></tr></thead>
<tbody><tr><td><code>synchronized void inc()</code></td><td><code>this</code>, the instance the method is called on</td></tr>
<tr><td><code>static synchronized void staticInc()</code></td><td>the <code>Class</code> object, <code>Counter.class</code></td></tr>
<tr><td><code>synchronized (lock) { … }</code></td><td>whatever object <code>lock</code> refers to</td></tr></tbody></table></div>
<p>Monitors are <dfn data-g="reentrancy">reentrant</dfn>: a thread that holds one can enter another block on the same monitor. They are released on <em>any</em> exit, including an exception (JLS §17.1). Synchronization also gives visibility: everything a thread did before releasing a monitor is visible to the next thread that acquires it (lesson 6.2).</p>
<div class="callout"><span class="callout-title">Worked example: who blocks whom? (JDK 25)</span>
<p>Thread t1 is inside <code>c1.inc()</code> (an instance <code>synchronized</code> method that sleeps 300 ms). Meanwhile:</p>
<ul><li>main calls <code>Counter.staticInc()</code>: it returned at once (0 ms). The class monitor is a different lock from c1's.</li>
<li>t2 calls <code>c2.inc()</code> on another instance: it went straight in (its state was TIMED_WAITING, sleeping inside the method).</li>
<li>t3 calls <code>c1.inc()</code>: <strong>BLOCKED</strong> until t1 leaves.</li>
<li><code>c1.outer()</code> calling <code>c1.inner()</code>, both synchronized: fine, the monitor is reentrant.</li>
<li>After a synchronized method threw an exception, <code>Thread.holdsLock(c1)</code> was <code>false</code> and another thread could enter.</li></ul>
<p>The notes' walkthrough (Java p17) of instance vs class locks is right. Their explanation on p16 is not: a static synchronized method uses the <code>Class</code> object's monitor, not "a static variable".</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"Synchronized methods are preferred over synchronized blocks"</strong> (notes, Java p16). The only real difference is scope. Keep the locked region small: a block on a private lock object (<code>private final Object lock = new Object()</code>) also stops outside code from locking your monitor.</li>
<li><strong>Guarding a static field with an instance lock</strong> (notes, Code p8–10: <code>static int count</code> under a per-instance lock). Two instances hold two different monitors, so both can update the static field at once.</li>
<li><strong>Locking on a value that changes</strong> (<code>synchronized (list)</code> and then <code>list = new ArrayList&lt;&gt;()</code>), or on boxed numbers and strings that may be shared.</li>
</ul></aside>`
    },
    {
      id: 'wait-notify',
      title: 'wait/notify: waiting for a condition',
      html: `
<p>Sometimes a thread must wait until some <em>state</em> is true ("the queue is not empty"). <code>Object.wait()</code> and <code>notify()/notifyAll()</code> do that, with strict rules (Object javadoc, JLS §17.2):</p>
<ul>
<li>You must own the monitor. Otherwise: <code>IllegalMonitorStateException: current thread is not owner</code> (JDK 25). The notes (Java p18) say <code>InterruptedException</code>; that is wrong.</li>
<li><code>wait()</code> <strong>releases</strong> the monitor while waiting (JDK 25: another thread entered the block meanwhile) and re-acquires it before returning. <code>sleep()</code> releases nothing: a thread sleeping inside <code>synchronized</code> kept others BLOCKED.</li>
<li>A waiter can wake without a notify (a <dfn data-g="spurious-wakeup">spurious wakeup</dfn>), and by the time it re-acquires the monitor another thread may have changed the state. So always re-check the condition in a <code>while</code> loop.</li>
<li><code>notify()</code> wakes one arbitrary waiter. With more than one kind of waiter (producers and consumers) it can wake the wrong kind; use <code>notifyAll()</code> or separate <code>Condition</code>s (lesson 6.4).</li>
</ul>
<pre><code class="language-java">synchronized Item take() throws InterruptedException {
    while (items.isEmpty()) {   // while, never if
        wait();                 // releases the monitor, re-acquires before returning
    }
    Item it = items.removeFirst();
    notifyAll();                // a slot is free: wake producers
    return it;
}</code></pre>
<div class="callout"><span class="callout-title">Worked example: <code>if</code> vs <code>while</code> with two consumers</span>
<p>Two consumer threads wait on an empty buffer. The producer adds <strong>one</strong> item and calls <code>notifyAll()</code>. On JDK 25:</p>
<ul><li>With <code>if (items.isEmpty()) wait();</code>: <code>[consumer-1 took 42, consumer-2 took null]</code>. The second consumer did not re-check and "consumed" an item that was not there.</li>
<li>With <code>while</code>: <code>[consumer-1 took 42]</code>, and the other consumer went back to waiting.</li></ul></div>`,
      widget: {
        type: 'codecompare',
        title: 'Producer-consumer from the notes (Code p7)',
        intro: '<p>One producer and one consumer share a single slot. It happens to work with exactly two threads. Find what breaks with more threads, and what hides failures.</p>',
        lang: 'java',
        buggy:
'public class Company {\n' +
'    int i;\n' +
'    boolean f = false;   // false: producer\'s turn, true: consumer\'s turn\n' +
'\n' +
'    synchronized public void produce_item(int i) {\n' +
'        if (f) {\n' +
'            try {\n' +
'                wait();\n' +
'            } catch (InterruptedException e) {\n' +
'                e.printStackTrace();\n' +
'            }\n' +
'        }\n' +
'        this.i = i;\n' +
'        System.out.println("Produced : " + this.i);\n' +
'        f = true;\n' +
'        notify();\n' +
'    }\n' +
'\n' +
'    synchronized public int consume_item() {\n' +
'        if (!f) {\n' +
'            try {\n' +
'                wait();\n' +
'            } catch (InterruptedException e) {\n' +
'                e.printStackTrace();\n' +
'            }\n' +
'        }\n' +
'        System.out.println("Consumed : " + this.i);\n' +
'        f = false;\n' +
'        notify();\n' +
'        return this.i;\n' +
'    }\n' +
'}\n',
        bugs: [
          { lines: [6, 20], text: '<strong><code>if</code> instead of <code>while</code>.</strong> After waking (spuriously, or because another thread of the same kind got there first) the condition is not re-checked. With two consumers, JDK 25 showed one consumer taking an item that did not exist.' },
          { lines: [9, 10, 23, 24], text: '<strong>Swallowed interrupt.</strong> <code>printStackTrace()</code> loses the cancellation request (the flag was cleared), and the method then carries on as if the wait had succeeded: it overwrites an unconsumed item or consumes nothing.' },
          { lines: [16, 29], text: '<strong><code>notify()</code> with several producers or consumers.</strong> It wakes one arbitrary waiter, possibly one of the same kind, which re-waits; the one that could make progress stays asleep and the system can stall. Use <code>notifyAll()</code> or two <code>Condition</code>s.' },
          { lines: [5, 19], text: 'Style: <code>synchronized public</code> and snake_case names compile but are not idiomatic; the parameter <code>i</code> shadows the field. In real code, use a <code>BlockingQueue</code> (lesson 6.6) instead of hand-written wait/notify.' }
        ],
        fixed:
'public class Slot {\n' +
'    private int value;\n' +
'    private boolean full = false;\n' +
'\n' +
'    public synchronized void put(int v) throws InterruptedException {\n' +
'        while (full) {\n' +
'            wait();               // releases the monitor while waiting\n' +
'        }\n' +
'        value = v;\n' +
'        full = true;\n' +
'        notifyAll();              // wake consumers (and anyone else)\n' +
'    }\n' +
'\n' +
'    public synchronized int take() throws InterruptedException {\n' +
'        while (!full) {\n' +
'            wait();\n' +
'        }\n' +
'        full = false;\n' +
'        notifyAll();              // wake producers\n' +
'        return value;\n' +
'    }\n' +
'}\n' +
'// Simpler still: BlockingQueue<Integer> q = new ArrayBlockingQueue<>(1); q.put(v); q.take();\n',
        fixedNote: '<p>InterruptedException now propagates to the caller, which decides whether to stop. Verified on JDK 25: with <code>while</code> and two consumers, one item is consumed exactly once and the other consumer keeps waiting.</p>'
      }
    },
    {
      id: 'deadlock',
      title: 'Deadlock: a cycle of waiting',
      html: `
<p>A <dfn data-g="deadlock">deadlock</dfn> needs threads that hold one lock while waiting for another, in a cycle. The classic case is a bank transfer that locks the source account and then the target:</p>
<pre><code class="language-java">void transfer(Account from, Account to, long amount) {
    synchronized (from) {
        synchronized (to) { /* debit and credit */ }
    }
}
// T1: transfer(a, b, …)   T2: transfer(b, a, …)   at the same time</code></pre>
<div class="callout"><span class="callout-title">Worked example: the deadlock, the thread dump and the fix</span>
<p>Run on JDK 25 with a 100 ms pause between the two locks, both threads were BLOCKED forever. <code>ThreadMXBean.findDeadlockedThreads()</code> returned both, and <code>jcmd &lt;pid&gt; Thread.print</code> ended with:</p>
<pre><code class="language-bash">Found one Java-level deadlock:
=============================
"T1-transfer-A-to-B":
  waiting to lock monitor 0x0000022c7f2707a0 (object 0x000000069bc21698, a Deadlock$Account),
  which is held by "T2-transfer-B-to-A"
"T2-transfer-B-to-A":
  waiting to lock monitor 0x0000022c7f2706d0 (object 0x000000069bc21650, a Deadlock$Account),
  which is held by "T1-transfer-A-to-B"
...
Found 1 deadlock.</code></pre>
<p>The fix is <dfn data-g="lock-ordering">lock ordering</dfn>: always lock the account with the lower id first. Then both threads go for A first, one waits <em>while holding nothing</em>, and no cycle can form. The ordered version finished and <code>findDeadlockedThreads()</code> returned <code>null</code>.</p>
<pre><code class="language-java">Account first  = from.id() &lt; to.id() ? from : to;
Account second = first == from ? to : from;
synchronized (first) { synchronized (second) { /* debit and credit */ } }</code></pre></div>`,
      widget: {
        type: 'stepper',
        title: 'Wait-for graph: how the cycle forms, and how ordering prevents it',
        steps: [
          { title: '1. T1 locks A', html: wf(0), caption: '<p>T1 runs <code>transfer(A, B)</code> and acquires A\'s monitor. Solid arrow: "lock is held by thread".</p>' },
          { title: '2. T2 locks B', html: wf(1), caption: '<p>At the same moment T2 runs <code>transfer(B, A)</code> and acquires B.</p>' },
          { title: '3. T1 waits for B', html: wf(2), caption: '<p>T1 now needs B, which T2 holds. T1 is BLOCKED. Dashed arrow: "thread waits for lock". No cycle yet: T2 could still finish.</p>' },
          { title: '4. T2 waits for A: cycle', html: wf(3), caption: '<p>T2 needs A, held by T1. T1 → B → T2 → A → T1 is a cycle, so neither can ever proceed. This is what the thread dump reports as "Found one Java-level deadlock".</p>' },
          { title: '5. Ordered: T2 also starts with A', html: wf(4, true), caption: '<p>With lock ordering, <code>transfer(B, A)</code> also locks the lower id, A, first. T1 already holds A, so T2 waits, but it holds nothing that anyone needs.</p>' },
          { title: '6. Ordered: T1 finishes', html: wf(5, true), caption: '<p>T1 takes B, completes the transfer and releases both locks; then T2 gets A and B. A cycle would need some thread to hold a higher lock while waiting for a lower one, which the ordering forbids.</p>' }
        ]
      }
    },
    {
      id: 'liveness',
      title: 'Remedies, livelock and starvation',
      html: `
<p>Ways to prevent or survive deadlocks:</p>
<ul>
<li><strong>A global lock order</strong> (by id, as above). If objects have no natural key, order by <code>System.identityHashCode</code> and use one extra "tie" lock when two hashes are equal.</li>
<li><strong>Timed attempts</strong>: <code>ReentrantLock.tryLock(timeout)</code>; if the second lock is not free in time, release the first and retry (lesson 6.4).</li>
<li><strong>Hold fewer locks, for less time</strong>, and never call unknown code (listeners, callbacks, overridable methods) while holding a lock. Calling outside code with no lock held is an "open call".</li>
<li><strong>Detect</strong>: thread dumps (<code>jcmd &lt;pid&gt; Thread.print</code>) or <code>ThreadMXBean.findDeadlockedThreads()</code>. The javadoc warns it may be expensive, and it sees <strong>platform threads only</strong>: on JDK 25 the same <code>ReentrantLock</code> cycle was found between platform threads (both WAITING) but not between virtual threads (<code>null</code>).</li>
</ul>
<p>The notes (Java p18) also advise "avoid giving locks to multiple threads" and "restart your application". Restarting clears the symptom until the same timing happens again; it is not a fix.</p>
<p>Deadlock is not the only way to stop making progress (Oracle's Java Tutorials):</p>
<ul>
<li><dfn data-g="livelock">Livelock</dfn>: threads are not blocked, but keep reacting to each other, like two people stepping aside in a corridor in the same direction again and again. Retry loops that all back off for the same fixed time can do this; add random jitter to the back-off.</li>
<li><dfn data-g="starvation">Starvation</dfn>: a thread rarely gets a shared resource because "greedy" threads hold it for long periods, for example a synchronized method that often takes a long time. Remedies: shorter critical sections; a fair lock (lesson 6.4) when ordering matters more than throughput.</li>
</ul>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: "biased → thin → fat" locking</span>
<p>Many interview answers describe HotSpot's monitor implementation as biased locking that inflates to thin and then fat locks. Biased locking was disabled by default and deprecated in JDK 15 (JEP 374) and later made obsolete; on JDK 25 <code>-XX:+UseBiasedLocking</code> is rejected with "Unrecognized VM option". Lightweight locking has been the default mode since JDK 23. Separately, since JDK 24 (JEP 491) a virtual thread blocked in <code>synchronized</code> no longer pins its carrier thread, so there is no longer a virtual-thread reason to replace <code>synchronized</code> with <code>ReentrantLock</code>.</p></aside>
<details class="deeper"><summary>🔬 Go deeper: open calls and why one Condition per lock is limiting</summary><div>
<p><strong>Open calls.</strong> If a method calls a listener while holding its own lock, and the listener locks something that another thread holds while calling back into the first object, you get a deadlock that no single class shows. Copy what you need inside the lock, release it, then call outside code.</p>
<p><strong>One wait-set per monitor.</strong> Every object has exactly one wait set, so producers and consumers waiting on the same monitor are mixed together, which is why <code>notify()</code> can wake the wrong kind. A <code>ReentrantLock</code> can create several <code>Condition</code>s (<code>notFull</code>, <code>notEmpty</code>), each with its own waiters, so <code>signal()</code> wakes exactly the kind of thread that can make progress (lesson 6.4).</p>
<p><strong>JEP 491 and JCiP.</strong> JEP 491 quotes <em>Java Concurrency in Practice</em> §13.4: use <code>synchronized</code> where practical and the j.u.c locks when you need their extra features.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul>
<li>"Thread A calls <code>c1.inc()</code> (synchronized instance method) while thread B calls <code>Counter.staticInc()</code> (static synchronized). Do they block each other?" No: different monitors (<code>c1</code> vs <code>Counter.class</code>).</li>
<li>"A service hangs. The thread dump shows two BLOCKED threads, each waiting for a monitor the other holds. What next?" Confirm the cycle from the dump, find the two code paths, and impose one lock order (or use <code>tryLock</code> with timeout); restarting only hides it.</li>
<li>"Why must <code>wait()</code> be in a loop?" Spurious wakeups are allowed, and another thread may change the state between the notify and the waiter re-acquiring the monitor.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Instance <code>synchronized</code> locks <code>this</code>; static locks the <code>Class</code> object; different instances do not exclude each other.',
    'Monitors are reentrant and released on every exit, including exceptions.',
    '<code>wait/notify</code> need the monitor (else <code>IllegalMonitorStateException</code>); <code>wait</code> releases it, <code>sleep</code> does not.',
    'Always wait in a <code>while</code> loop; prefer <code>notifyAll()</code> (or separate Conditions) when several kinds of thread wait.',
    'Deadlock = a cycle of threads holding one lock and waiting for another. Fix with a global lock order or timed tryLock; detect with thread dumps (platform threads only for ThreadMXBean).',
    'Livelock: busy but no progress (add jitter). Starvation: a thread never gets the resource (shorter critical sections, fairness).'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Thread A is inside <code>c1.inc()</code>, an instance <code>synchronized</code> method. Thread B calls <code>Counter.staticInc()</code>, a <code>static synchronized</code> method of the same class. What happens to B?',
      choices: ['It runs at once: the class monitor is a different lock', 'It is BLOCKED until A leaves inc()', 'It throws IllegalMonitorStateException', 'It waits only if c1 is the first instance created'], answer: 0,
      explain: '<p>Instance methods lock <code>this</code>; static ones lock <code>Counter.class</code>. On JDK 25 the static call returned in 0 ms while t1 held c1.</p>' },
    { id: 'q2', type: 'mcq', prompt: 'What does <code>lock.wait()</code> throw when the calling thread does not hold <code>lock</code>\'s monitor?',
      choices: ['IllegalMonitorStateException', 'InterruptedException', 'IllegalStateException', 'Nothing; it just waits'], answer: 0,
      explain: '<p>JDK 25: <code>IllegalMonitorStateException: current thread is not owner</code>. The notes (Java p18) say InterruptedException, which is thrown only when a waiting thread is interrupted.</p>' },
    { id: 'q3', type: 'tf', prompt: 'A thread that calls <code>Thread.sleep(1000)</code> inside a <code>synchronized</code> block releases the monitor while it sleeps.', answer: false,
      explain: '<p>False. <code>sleep</code> keeps every monitor the thread holds; JDK 25 showed another thread BLOCKED for the whole sleep. Only <code>wait()</code> releases the monitor it is called on.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'Two consumers wait with <code>if (items.isEmpty()) wait();</code>. A producer adds one item and calls <code>notifyAll()</code>. What can happen?',
      choices: ['Both consumers proceed; the second finds the buffer empty and takes nothing (null)', 'Only one consumer can ever wake up', 'The producer deadlocks', 'notifyAll() throws because two threads are waiting'], answer: 0,
      explain: '<p>Both wake and, one after the other, re-acquire the monitor. With <code>if</code>, neither re-checks. JDK 25 printed <code>[consumer-1 took 42, consumer-2 took null]</code>; with <code>while</code> the second consumer went back to waiting.</p>' },
    { id: 'q5', type: 'fill', prompt: 'Which <code>Object</code> method should replace <code>notify()</code> when producers and consumers wait on the same monitor? (method name)',
      answer: 'notifyAll', accept: ['notifyAll()', 'notifyall'],
      explain: '<p><code>notifyAll()</code> wakes every waiter; each re-checks its condition in its <code>while</code> loop. <code>notify()</code> might wake a thread of the same kind and leave the one that could progress asleep.</p>' },
    { id: 'q6', type: 'scenario', stem: '<p>A payment service hangs under load. A thread dump shows two threads BLOCKED: one in <code>transfer</code> holding account 17\'s monitor and waiting for account 42\'s; the other holding 42\'s and waiting for 17\'s. The on-call engineer restarts the service and it recovers.</p>',
      prompt: 'What is the right follow-up?',
      choices: ['Make every transfer lock the two accounts in a fixed order (lower id first)', 'Schedule a nightly restart', 'Add <code>Thread.sleep</code> between the two locks', 'Make the methods <code>static synchronized</code> so all transfers share one lock, and leave it at that'], answer: 0,
      explain: '<p>The dump shows a two-thread cycle. A global order makes a cycle impossible. Restarting hides it until the timing recurs (the notes even suggest it, Java p18). A sleep only changes the timing. One global lock would avoid deadlock but serialize every transfer, a heavy price to pay without measuring.</p>' },
    { id: 'q7', type: 'tf', prompt: '<code>ThreadMXBean.findDeadlockedThreads()</code> also finds deadlocks between virtual threads.', answer: false,
      explain: '<p>False. It covers platform threads only. On JDK 25 the same <code>ReentrantLock</code> cycle was reported for platform threads and returned <code>null</code> for virtual threads.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'Two threads use <code>tryLock</code> on two locks; on failure each releases what it holds, sleeps exactly 10 ms and retries. Both keep failing forever while using CPU. What is this, and the usual fix?',
      choices: ['Livelock; add random jitter to the back-off', 'Deadlock; restart the JVM', 'Starvation; make the locks unfair', 'A data race; add volatile'], answer: 0,
      explain: '<p>The threads are not blocked; they keep reacting to each other in lockstep, which Oracle\'s tutorial calls livelock. Randomizing the back-off breaks the symmetry; a global lock order avoids the retries altogether.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'A <code>synchronized</code> method throws a <code>RuntimeException</code> halfway through. What happens to the monitor?',
      choices: ['It is released as the exception leaves the method', 'It stays held until the thread ends', 'It stays held until someone calls notify()', 'The JVM throws IllegalMonitorStateException'], answer: 0,
      explain: '<p>Monitors are released on every exit, normal or abrupt (JLS §17.1). JDK 25: <code>Thread.holdsLock(c1)</code> was false afterwards and another thread entered. (Explicit locks are different: you need <code>finally</code>, lesson 6.4.)</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Which monitor does each form lock?', back: 'Instance synchronized method: <code>this</code>. Static synchronized method: the <code>Class</code> object. Block: the object in parentheses.' },
    { id: 'f2', front: 'Are monitors reentrant? Released on exceptions?', back: 'Yes and yes: a holder can re-enter, and any exit (including an exception) releases it.' },
    { id: 'f3', front: 'Rules for wait()', back: 'Hold the monitor (else IllegalMonitorStateException); call it in a while loop; it releases the monitor and re-acquires it before returning.' },
    { id: 'f4', front: 'wait() vs sleep()', back: 'wait: Object method, needs and releases the monitor, ends on notify/timeout/interrupt. sleep: static Thread method, keeps all monitors, ends after the time.' },
    { id: 'f5', front: 'notify() vs notifyAll()', back: 'notify wakes one arbitrary waiter (safe only if any waiter can make progress, e.g. 1 producer + 1 consumer). notifyAll wakes all; each re-checks its condition.' },
    { id: 'f6', front: 'Deadlock remedies', back: 'Global lock order; tryLock with timeout and back-off; fewer and shorter-held locks; open calls (no alien code under a lock).' },
    { id: 'f7', front: 'How to detect a deadlock in production?', back: '<code>jcmd &lt;pid&gt; Thread.print</code> ("Found one Java-level deadlock") or <code>ThreadMXBean.findDeadlockedThreads()</code> (platform threads only; may be expensive).' },
    { id: 'f8', front: 'Livelock vs starvation', back: 'Livelock: threads stay busy reacting to each other without progress. Starvation: a thread keeps losing access to a resource held by greedy threads.' },
    { id: 'f9', front: 'Biased locking status?', back: 'Disabled and deprecated in JDK 15 (JEP 374), later obsolete; JDK 25 rejects the flag. Lightweight locking is the default since JDK 23.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Fix the bank transfer deadlock.</strong> Rewrite <code>transfer(Account from, Account to, long amount)</code> so two opposite transfers can never deadlock. Accounts have a unique <code>long id()</code>. What should happen if <code>from == to</code>?</p>',
      hint: '<p>Decide the locking order from the ids, not from the parameter order.</p>',
      solution: '<pre><code class="language-java">void transfer(Account from, Account to, long amount) {\n    if (from == to) throw new IllegalArgumentException("same account");\n    Account first  = from.id() &lt; to.id() ? from : to;\n    Account second = first == from ? to : from;\n    synchronized (first) {\n        synchronized (second) {\n            from.debit(amount);\n            to.credit(amount);\n        }\n    }\n}</code></pre><p>Every thread now acquires the lower id first, so no thread can hold a higher lock while waiting for a lower one, and no cycle can form. Verified on JDK 25: the ordered version completed and <code>findDeadlockedThreads()</code> returned <code>null</code>. (With the same account twice, reentrancy would make it "work"; rejecting it is clearer.)</p>' },
    { id: 'e2',
      prompt: '<p><strong>Guarded blocking stack.</strong> Write a bounded stack of capacity <em>n</em> with <code>push</code> (waits while full) and <code>pop</code> (waits while empty) using only <code>synchronized</code>, <code>wait()</code> and <code>notifyAll()</code>.</p>',
      solution: '<pre><code class="language-java">final class BoundedStack&lt;T&gt; {\n    private final Deque&lt;T&gt; items = new ArrayDeque&lt;&gt;();\n    private final int capacity;\n    BoundedStack(int capacity) { this.capacity = capacity; }\n\n    public synchronized void push(T t) throws InterruptedException {\n        while (items.size() == capacity) wait();\n        items.push(t);\n        notifyAll();\n    }\n    public synchronized T pop() throws InterruptedException {\n        while (items.isEmpty()) wait();\n        T t = items.pop();\n        notifyAll();\n        return t;\n    }\n}</code></pre><p>Checklist: methods are synchronized on the same monitor that is waited on; <code>while</code> loops; <code>notifyAll</code> because pushers and poppers share one wait set; <code>InterruptedException</code> propagates.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '15–18, 35–36', note: 'synchronization, wait/notify, deadlock; corrected' },
    { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '7–11', note: 'producer-consumer programs; bugs found and fixed' },
    { kind: 'web', title: 'JLS SE 27, Chapter 17: Threads and Locks (§17.1 synchronization, §17.2 wait sets)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se27/html/jls-17.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Class Object (Java SE 27): wait, notify, notifyAll', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/lang/Object.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Interface ThreadMXBean (Java SE 27): findDeadlockedThreads', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.management/java/lang/management/ThreadMXBean.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'The Java Tutorials: Deadlock', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/tutorial/essential/concurrency/deadlock.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'The Java Tutorials: Starvation and Livelock', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/tutorial/essential/concurrency/starvelive.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'JEP 491: Synchronize Virtual Threads without Pinning', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/491', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JEP 374: Deprecate and Disable Biased Locking', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/374', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JDK 24 Release Notes (LockingMode deprecated; lightweight locking default since 23)', publisher: 'Oracle', url: 'https://www.oracle.com/java/technologies/javase/24-relnote-issues.html', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Monitor identity (instance vs class vs other instance), reentrancy, release on exception, IllegalMonitorStateException, wait vs sleep, the if-vs-while two-consumer test, the transfer deadlock with ThreadMXBean and jcmd Thread.print, the ordered fix, platform vs virtual-thread detection and the UseBiasedLocking flag were all run on Eclipse Temurin 25.0.5.1 on 2026-12-07.' }
  ]
});
})();
