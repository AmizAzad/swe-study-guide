/* Lesson 6.4 — Explicit locks & atomics: ReentrantLock, ReadWriteLock, StampedLock, Condition, CAS, LongAdder.
   Facts: javadoc for ReentrantLock, ReentrantReadWriteLock, StampedLock, Condition, LongAdder, the atomic package and
   AbstractQueuedSynchronizer (Java SE 25/27); JEP 491. Every behaviour and number below was produced on Temurin
   25.0.5.1 on 2026-12-07 (programs in scratchpad verify/6.4: Locks, Barging, RwQueue, NoFinally, Inc). */
(function () {
  function q(holding, queue, note) {
    function chips(list) { return list.length ? list.map(function (x) { return '<code>' + x + '</code>'; }).join(' ') : '<em>none</em>'; }
    return '<div class="table-scroll"><table><thead><tr><th scope="col">Holding the lock</th><th scope="col">Waiting queue (front first)</th></tr></thead>' +
      '<tbody><tr><td>' + chips(holding) + '</td><td>' + chips(queue) + '</td></tr></tbody></table></div>' + (note ? '<p>' + note + '</p>' : '');
  }

LP.registerLesson({
  id: '6.4',
  title: 'Explicit locks & atomics: ReentrantLock, read-write locks, StampedLock, CAS',
  objectives: [
    'Use <code>lock()</code> with <code>try/finally</code>, and explain hold counts, fairness and barging.',
    'Choose between <code>synchronized</code>, <code>ReentrantLock</code>, <code>ReentrantReadWriteLock</code>, <code>StampedLock</code>, atomics and <code>LongAdder</code> for a given need.',
    'Explain why a read lock cannot be upgraded to a write lock, and how to downgrade safely.',
    'Write a compare-and-set retry loop, and pick <code>LongAdder</code> or <code>AtomicLong</code> by contention.'
  ],
  sections: [
    {
      id: 'reentrantlock',
      title: 'ReentrantLock: a monitor with extra controls',
      html: `
<p><code>ReentrantLock</code> has the same basic meaning as <code>synchronized</code> (lesson 6.3): mutual exclusion, <dfn data-g="reentrancy">reentrancy</dfn>, and the same memory-visibility guarantees. What it adds is control:</p>
<ul>
<li><code>tryLock()</code> and <code>tryLock(timeout, unit)</code>: give up instead of waiting forever (useful against deadlock).</li>
<li><code>lockInterruptibly()</code>: a waiting thread can be interrupted. On JDK 25 a thread in <code>lockInterruptibly()</code> got <code>InterruptedException</code>, while one in plain <code>lock()</code> stayed WAITING through the interrupt and acquired the lock later with its flag set.</li>
<li>A <dfn data-g="fair-lock">fair</dfn> mode, several <dfn data-g="condition-variable">Conditions</dfn>, and introspection (<code>getHoldCount()</code>, <code>getQueueLength()</code>).</li>
</ul>
<p>The price: you must release it yourself, on every path. Always follow <code>lock()</code> immediately with <code>try</code>, and unlock in <code>finally</code>:</p>
<pre><code class="language-java">private final ReentrantLock lock = new ReentrantLock();

void update() {
    lock.lock();
    try {
        // critical section
    } finally {
        lock.unlock();
    }
}</code></pre>
<div class="callout"><span class="callout-title">Worked example: hold counts and what goes wrong (JDK 25)</span>
<ul><li><code>lock()</code> twice: <code>holdCount=2</code>. After one <code>unlock()</code>: <code>holdCount=1, isLocked=true</code>. The lock is free only when the count is back to 0.</li>
<li><code>unlock()</code> when the thread does not hold the lock: <code>IllegalMonitorStateException</code>.</li>
<li>The notes' read-write example (Java p38) unlocks without <code>finally</code>. A writer that threw <code>NumberFormatException</code> between <code>lock()</code> and <code>unlock()</code> died with <code>writeLocked=true</code>, and every later reader's <code>tryLock(1s)</code> returned <code>false</code>. The lock is gone for good.</li></ul></div>
<p><strong>Fairness.</strong> By default the lock is non-fair: a thread that arrives just as the lock is released may take it ahead of queued threads (<dfn data-g="barging">barging</dfn>). Fair mode grants it to the longest waiter, but the javadoc warns fair locks may show "lower overall throughput (i.e., are slower; often much slower)". One more trap: the untimed <code>tryLock()</code> does not honour fairness. JDK 25, a fair lock with one queued waiter, lock just released by main, 300 trials: <code>tryLock()</code> acquired it 180 times (173 in a second run) ahead of the waiter; <code>tryLock(0, SECONDS)</code> acquired it 0 times.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Which one by default?</span>
<p>Use <code>synchronized</code> unless you need one of the extra features. Since JDK 24 (JEP 491), <code>synchronized</code> no longer pins virtual threads, so there is no longer a virtual-thread reason to switch. Choose by features.</p></aside>`
    },
    {
      id: 'readwrite',
      title: 'Read-write locks: many readers or one writer',
      html: `
<p>A <code>ReentrantReadWriteLock</code> is a pair of locks. Any number of threads can hold the <dfn data-g="read-write-lock">read lock</dfn> together, or one thread can hold the write lock alone. It pays off when reads are frequent, take a while, and writes are rare (a configuration cache, a routing table).</p>
<ul>
<li><strong>Downgrade is allowed:</strong> while holding the write lock, acquire the read lock, then release the write lock. JDK 25: <code>writeLocked=false, readHoldCount=1</code> afterwards.</li>
<li><strong>Upgrade is not:</strong> a thread holding the read lock cannot get the write lock. JDK 25: <code>writeLock().tryLock(1, SECONDS)</code> returned <code>false</code>; <code>writeLock().lock()</code> would wait forever for a read lock the thread itself holds. If two readers could both upgrade, each would wait for the other to release its read lock.</li>
<li>Only the write lock supports <code>newCondition()</code>; <code>readLock().newCondition()</code> threw <code>UnsupportedOperationException</code>.</li>
<li>Non-fair mode (the default) leaves the entry order unspecified and "may indefinitely postpone" some readers or writers. In fair mode, a new reader blocks if a writer is already waiting (javadoc).</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: who gets in, and when?</span>
<p>Thread A holds the read lock. Then B (read), C (write), D (read), E (write) and F (read) arrive in that order. This is the notes' scenario (Java p38) extended by one reader. Running it on JDK 25 with a fair lock printed the grant order <code>A:R, B:R, C:W, D:R, E:W, F:R</code>. The non-fair lock gave the same order in this run, but its javadoc promises no order. Step through it below.</p></div>`,
      widget: {
        type: 'stepper',
        title: 'Fair ReentrantReadWriteLock: arrivals B(R), C(W), D(R), E(W), F(R) while A reads',
        steps: [
          { title: '1. A reads; B arrives (read)', html: q(['A (read)', 'B (read)'], [], 'No writer is waiting, so B joins A at once. JDK 25 reported 2 read holders.'), caption: '<p>Readers share the lock. B does not wait because nobody is queued ahead of it.</p>' },
          { title: '2. C arrives (write)', html: q(['A (read)', 'B (read)'], ['C (write)']), caption: '<p>A writer needs the lock alone, so C waits for A and B to finish.</p>' },
          { title: '3. D (read), E (write), F (read) arrive', html: q(['A (read)', 'B (read)'], ['C (write)', 'D (read)', 'E (write)', 'F (read)'], 'JDK 25 showed 4 queued threads.'), caption: '<p>D only wants to read and the lock is held in read mode, yet it queues: in a fair lock a new reader blocks while a writer is waiting. Otherwise a steady stream of readers could starve C forever.</p>' },
          { title: '4. A and B release: C writes', html: q(['C (write)'], ['D (read)', 'E (write)', 'F (read)']), caption: '<p>The longest waiter is a single writer, so C gets the write lock.</p>' },
          { title: '5. C releases: D reads', html: q(['D (read)'], ['E (write)', 'F (read)']), caption: '<p>D is now the longest waiter. F is also a reader, but E (a writer) waits ahead of it, so F does not join D.</p>' },
          { title: '6. D releases: E writes, then F reads', html: q(['E (write)'], ['F (read)'], 'Final order on JDK 25: A, B, C, D, E, F.'), caption: '<p>E writes alone; when it releases, F reads. Each writer got in, and no reader jumped the queue.</p>' }
        ]
      }
    },
    {
      id: 'stamped-condition',
      title: 'StampedLock and Condition',
      html: `
<p><strong>StampedLock</strong> adds an <dfn data-g="optimistic-read">optimistic read</dfn>: take a stamp without locking, read the fields into locals, then call <code>validate(stamp)</code>. If a write happened in between, the values may be inconsistent, so retry with a real read lock.</p>
<pre><code class="language-java">private final StampedLock sl = new StampedLock();
private double x, y;

double distanceFromOrigin() {
    long stamp = sl.tryOptimisticRead();
    double cx = x, cy = y;                 // copy to locals
    if (!sl.validate(stamp)) {             // a writer got in: fall back
        stamp = sl.readLock();
        try { cx = x; cy = y; } finally { sl.unlockRead(stamp); }
    }
    return Math.hypot(cx, cy);
}</code></pre>
<p>JDK 25: a stamp validated <code>true</code> before a write and <code>false</code> after it. The catches (javadoc): StampedLock is <strong>not reentrant</strong> (a second <code>tryWriteLock()</code> from the same thread returned 0, and <code>writeLock()</code> would deadlock the thread with itself); it does not implement <code>Lock</code> (use <code>asReadLock()</code>/<code>asWriteLock()</code> views); and optimistic sections must only read fields and must not act on values before validating.</p>
<p><strong>Condition</strong> is the explicit-lock version of <code>wait/notify</code>. You get one only from <code>lock.newCondition()</code> (the notes, Java p37, list <code>newCondition</code> as "not used"; it is the only way). Its advantage is several wait-sets per lock, so producers and consumers wait separately:</p>
<pre><code class="language-java">private final ReentrantLock lock = new ReentrantLock();
private final Condition notEmpty = lock.newCondition();
private final Condition notFull  = lock.newCondition();

public T take() throws InterruptedException {
    lock.lock();
    try {
        while (items.isEmpty()) notEmpty.await();   // a loop, as with wait()
        T t = items.removeFirst();
        notFull.signal();                           // wake one producer only
        return t;
    } finally { lock.unlock(); }
}</code></pre>
<p>As with <code>wait()</code>, you must hold the lock: <code>await()</code> without it threw <code>IllegalMonitorStateException</code> on JDK 25. <code>Condition</code> is an interface, not "a class that is more efficient" (notes, Java p36).</p>`
    },
    {
      id: 'atomics',
      title: 'Atomics, CAS and LongAdder',
      html: `
<p>For a single variable you often need no lock at all. The <code>java.util.concurrent.atomic</code> classes use <dfn data-g="cas">compare-and-set</dfn> (CAS): "set to <em>new</em> only if the value is still <em>expected</em>", done atomically by the hardware, returning whether it worked.</p>
<div class="callout"><span class="callout-title">Worked example: two threads, one CAS each (JDK 25)</span>
<pre><code class="language-java">AtomicInteger v = new AtomicInteger(5);
v.compareAndSet(5, 6);   // T1: true,  value 6
v.compareAndSet(5, 6);   // T2: false, its expected value 5 is stale
int cur = v.get();       // T2 re-reads 6
v.compareAndSet(cur, cur + 1);   // T2: true, value 7</code></pre>
<p>A failed CAS is not an error; it means "someone changed it, re-read and retry". That loop is what <code>incrementAndGet()</code>, <code>updateAndGet(f)</code> and <code>accumulateAndGet(x, f)</code> do for you. A max tracker updated by 64 threads with <code>accumulateAndGet(candidate, Math::max)</code> ended at exactly <code>6399999</code>, the largest value offered.</p></div>
<p>Under heavy <dfn data-g="contention">contention</dfn>, many threads retrying CAS on one variable waste work. <code>LongAdder</code> spreads updates over a set of cells that "may grow dynamically to reduce contention" and adds them up in <code>sum()</code>. Its javadoc: similar to <code>AtomicLong</code> under low contention, "significantly higher" throughput under high contention, "at the expense of higher space consumption", and best for statistics rather than fine-grained control. <code>sum()</code> is not an atomic snapshot while updates are running. With 64 threads × 100,000 increments on JDK 25, both <code>LongAdder.sum()</code> and the <code>AtomicLong</code> gave 6,400,000 once the threads had finished.</p>
<p>The trade-offs in one place. Step through the frames to see which row answers which need:</p>`,
      widget: {
        type: 'tableviz',
        title: 'Need → lock or atomic',
        frames: [
          { caption: 'The whole table. Each following frame highlights the best fit for one need.', tables: [{ columns: ['Tool', 'Use it for', 'Watch out for'], rows: [
            ['synchronized', 'Simple critical sections', 'No timeout, not interruptible, one wait-set'],
            ['ReentrantLock', 'Timeouts, interruptible waits, fairness, several Conditions', 'Must unlock in finally; untimed tryLock() barges'],
            ['ReentrantReadWriteLock', 'Read-mostly data with longer reads', 'No read→write upgrade; non-fair order unspecified'],
            ['StampedLock', 'Very hot read paths with short reads (optimistic)', 'Not reentrant; not a Lock; must validate()'],
            ['AtomicLong / AtomicInteger', 'One counter or value, CAS updates', 'Retries under heavy contention'],
            ['LongAdder', 'High-contention counters and statistics', 'More memory; sum() is not a snapshot'] ] }] },
          { caption: 'Need: guard a few lines that update two fields together. Nothing fancy → synchronized.', tables: [{ columns: ['Tool', 'Use it for'], rows: [['synchronized', 'Simple critical sections'], ['ReentrantLock', 'Timeouts, interruptible waits, fairness, Conditions']], mark: { rows: { 0: 'match' } } }] },
          { caption: 'Need: give up after 50 ms instead of risking a deadlock, or wake a waiting thread on shutdown → ReentrantLock (tryLock with timeout, lockInterruptibly).', tables: [{ columns: ['Tool', 'Use it for'], rows: [['synchronized', 'Simple critical sections'], ['ReentrantLock', 'Timeouts, interruptible waits, fairness, Conditions']], mark: { rows: { 1: 'match' } } }] },
          { caption: 'Need: a config cache read by every request (reads take a while), refreshed once a minute → ReentrantReadWriteLock.', tables: [{ columns: ['Tool', 'Use it for'], rows: [['ReentrantReadWriteLock', 'Read-mostly data with longer reads'], ['StampedLock', 'Very hot, short reads (optimistic)']], mark: { rows: { 0: 'match' } } }] },
          { caption: 'Need: a few primitive fields read millions of times per second, rarely written; you control all the code → StampedLock optimistic read (test carefully).', tables: [{ columns: ['Tool', 'Use it for'], rows: [['ReentrantReadWriteLock', 'Read-mostly data with longer reads'], ['StampedLock', 'Very hot, short reads (optimistic)']], mark: { rows: { 1: 'match' } } }] },
          { caption: 'Need: a sequence number or "current max" updated now and then → AtomicLong. Need: a request counter hit by 64 threads and read by a metrics scrape → LongAdder.', tables: [{ columns: ['Tool', 'Use it for'], rows: [['AtomicLong', 'One value, CAS updates, low/moderate contention'], ['LongAdder', 'High-contention counters and statistics']], mark: { rows: { 0: 'key', 1: 'match' } } }] }
        ]
      }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, legacy and interview',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Unlocking without <code>finally</code></strong> (notes, Java p38). One exception and the lock is held forever (verified above).</li>
<li><strong>Trying to upgrade a read lock.</strong> The thread waits for itself. Release the read lock, take the write lock, and re-check the state.</li>
<li><strong>"<code>newCondition()</code> is not used"</strong> (notes, Java p37). It is the only way to get a Condition.</li>
<li><strong><code>value.increment()</code> on an AtomicInteger</strong> (notes, Java p25): no such method; JDK 25 javac says "cannot find symbol". Use <code>incrementAndGet()</code> or <code>getAndIncrement()</code>. (<code>LongAdder</code> does have <code>increment()</code>.)</li>
<li><strong>Re-entering a StampedLock</strong>, or using values from an optimistic read before <code>validate()</code>.</li>
<li><strong>Assuming a fair lock makes <code>tryLock()</code> fair.</strong> Use <code>tryLock(0, TimeUnit.SECONDS)</code> if you want a non-waiting attempt that honours fairness.</li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: field updaters and the JDK 21 pinning advice</span>
<ul>
<li><code>AtomicIntegerFieldUpdater</code> and friends were the way to CAS a field without an extra object. For new code, the atomic package documentation points to <code>VarHandle</code> instead.</li>
<li>JEP 444 (JDK 21) advised replacing frequently used <code>synchronized</code> blocks that guard I/O with <code>ReentrantLock</code>, because a blocked virtual thread pinned its carrier. JEP 491 fixed that in JDK 24, so on 24+ choose by features only.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: AQS, the engine behind these locks</summary><div>
<p>The javadoc of <code>AbstractQueuedSynchronizer</code> (AQS) describes it as a framework for implementing blocking locks and related synchronizers (semaphores, events and so on) that rely on first-in-first-out wait queues and a single atomic <code>int</code> of state, read and changed with <code>getState</code>, <code>setState</code> and <code>compareAndSetState</code>. Acquiring means a CAS on that state; a thread that loses joins the queue and waits like <code>LockSupport.park()</code> does, which is why a thread waiting for a <code>ReentrantLock</code> shows WAITING rather than BLOCKED (lesson 6.1), and why <code>findDeadlockedThreads()</code> reports cycles of these "ownable synchronizers" as well as monitors (verified in lesson 6.3).</p>
<p><code>LongAdder</code>, per its javadoc, keeps "one or more variables" whose set "may grow dynamically to reduce contention", and <code>sum()</code> combines them. Because the combining happens while other threads may still be adding, <code>sum()</code> is accurate only when no updates are running.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul>
<li>"Why can't a read lock be upgraded?" Two readers trying to upgrade would each wait for the other to drop its read lock: a deadlock built into the API. Downgrading is safe because the writer is alone.</li>
<li>"When does StampedLock beat a read-write lock, and what makes it dangerous?" Very short, frequent reads with rare writes: optimistic reads write no shared state. Dangers: no reentrancy, no Conditions through the stamp API, inconsistent reads if you forget <code>validate()</code>.</li>
<li>"A metrics counter is hit by 64 threads. Which type?" <code>LongAdder</code>: higher throughput under contention; its <code>sum()</code> is fine for a scrape. Use <code>AtomicLong</code> if you need <code>compareAndSet</code> or an exact snapshot.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Always <code>lock(); try { … } finally { unlock(); }</code>. The lock is free only when the hold count returns to 0.',
    'ReentrantLock adds tryLock (timed), lockInterruptibly, fairness and Conditions. Untimed <code>tryLock()</code> ignores fairness.',
    'Read-write locks: many readers or one writer; downgrade write→read is allowed, upgrade read→write is not. Fair mode makes new readers queue behind a waiting writer.',
    'StampedLock: optimistic reads must <code>validate()</code>; it is not reentrant and not a <code>Lock</code>.',
    'Conditions come only from <code>newCondition()</code>, need the lock held, and are awaited in a <code>while</code> loop.',
    'CAS: compareAndSet(expected, new) succeeds only if unchanged; retry on failure. LongAdder for hot counters, AtomicLong for single values and CAS logic.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'A thread calls <code>lock.lock()</code> twice and <code>lock.unlock()</code> once on a <code>ReentrantLock</code>. What is the state?',
      choices: ['Hold count 1; the lock is still held', 'Hold count 0; the lock is free', 'IllegalMonitorStateException on the second lock()', 'The thread deadlocks on the second lock()'], answer: 0,
      explain: '<p>Reentrant: the second <code>lock()</code> increments the count. JDK 25 printed <code>holdCount=1, isLocked=true</code> after one unlock. Each lock needs its own unlock.</p>' },
    { id: 'q2', type: 'tf', prompt: 'On a fair <code>ReentrantLock</code>, the untimed <code>tryLock()</code> never acquires the lock ahead of threads that are already queued.', answer: false,
      explain: '<p>False. The javadoc says untimed <code>tryLock()</code> does not honour fairness. On JDK 25 it barged past a queued waiter in 180 of 300 trials; <code>tryLock(0, SECONDS)</code> did so 0 times.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'A thread holds the read lock of a <code>ReentrantReadWriteLock</code> and calls <code>writeLock().lock()</code>. What happens?',
      choices: ['It waits forever: upgrading is not supported, and it waits for its own read lock', 'It upgrades atomically', 'It throws UnsupportedOperationException', 'It releases the read lock and takes the write lock'], answer: 0,
      explain: '<p>Upgrade is impossible. JDK 25: <code>writeLock().tryLock(1, SECONDS)</code> returned false while the same thread held the read lock; the untimed <code>lock()</code> would never return.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'Which sequence correctly downgrades a write lock to a read lock?',
      choices: ['writeLock().lock(); … readLock().lock(); writeLock().unlock(); … readLock().unlock();', 'readLock().lock(); writeLock().lock(); readLock().unlock();', 'writeLock().unlock(); readLock().lock();', 'writeLock().downgrade();'], answer: 0,
      explain: '<p>Take the read lock while still holding the write lock, then release the write lock: no other writer can slip in between. JDK 25: <code>writeLocked=false, readHoldCount=1</code>. Releasing first (third option) leaves a gap.</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>A request counter is incremented by 64 busy threads and read once every 15 seconds by a metrics scrape. A profiler shows threads spinning in the counter\'s update loop.</p>',
      prompt: 'Which type should the counter be?',
      choices: ['LongAdder', 'AtomicLong with a CAS loop', 'A long guarded by a fair ReentrantLock', 'A volatile long with ++'], answer: 0,
      explain: '<p>LongAdder spreads contended updates over cells; its javadoc promises significantly higher throughput than AtomicLong under high contention, at some memory cost. A non-atomic snapshot is fine for a scrape. <code>volatile ++</code> loses updates; a fair lock would be slower still.</p>' },
    { id: 'q6', type: 'fill', prompt: 'Which <code>AtomicInteger</code> method sets a new value only if the current value equals an expected one, returning a boolean? (method name)',
      answer: 'compareAndSet', accept: ['compareAndSet()', 'compareandset'],
      explain: '<p><code>compareAndSet(expected, newValue)</code>. JDK 25: <code>compareAndSet(5, 6)</code> returned true once, then false for a second thread with the stale expected value 5.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'After <code>long stamp = sl.tryOptimisticRead();</code> and reading two fields, what must you do before using the values?',
      choices: ['Call <code>sl.validate(stamp)</code> and fall back to a read lock if it returns false', 'Call <code>sl.unlockRead(stamp)</code>', 'Nothing: optimistic reads are always consistent', 'Call <code>sl.readLock()</code> unconditionally'], answer: 0,
      explain: '<p>An optimistic read takes no lock, so a writer may have changed the fields. On JDK 25 a stamp validated true before a write and false after it.</p>' },
    { id: 'q8', type: 'tf', prompt: 'A thread holding a <code>StampedLock</code> write lock can safely call <code>writeLock()</code> again, like a ReentrantLock.', answer: false,
      explain: '<p>False. StampedLock is not reentrant. JDK 25: a second <code>tryWriteLock()</code> from the same thread returned 0 (failed); <code>writeLock()</code> would block forever.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'A writer does <code>rw.writeLock().lock(); prices.put(k, Integer.parseInt(raw)); rw.writeLock().unlock();</code> and <code>raw</code> is "12x". What happens to later readers?',
      choices: ['They can never get the read lock: the write lock stays held', 'They proceed: the lock is released when the exception is thrown', 'They proceed after the writer thread is garbage collected', 'They get IllegalMonitorStateException'], answer: 0,
      explain: '<p>Explicit locks are not released by exceptions. JDK 25: the writer died with <code>writeLocked=true</code> and a reader\'s <code>tryLock(1s)</code> returned false. Put <code>unlock()</code> in <code>finally</code>.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'The notes write <code>value.increment</code> on an <code>AtomicInteger</code>. What happens on JDK 25?',
      choices: ['Compile error: no such method; use incrementAndGet() or getAndIncrement()', 'It increments atomically', 'It increments but not atomically', 'It throws UnsupportedOperationException'], answer: 0,
      explain: '<p>javac reports "cannot find symbol … method increment()". AtomicInteger has <code>incrementAndGet()</code>/<code>getAndIncrement()</code>; <code>LongAdder</code> is the class with <code>increment()</code>.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'ReentrantLock idiom?', back: '<code>lock.lock(); try { … } finally { lock.unlock(); }</code>, with lock() immediately before try.' },
    { id: 'f2', front: 'What does ReentrantLock add over synchronized?', back: 'tryLock (untimed/timed), lockInterruptibly, fairness, several Conditions, introspection (hold count, queue length).' },
    { id: 'f3', front: 'Fair vs non-fair locks?', back: 'Fair: longest waiter first, prevents starvation, often much slower. Non-fair (default): allows barging, higher throughput. Untimed tryLock() always barges.' },
    { id: 'f4', front: 'Read-write lock: upgrade and downgrade?', back: 'Downgrade (hold write, take read, release write): allowed. Upgrade (read → write): not possible; it would wait forever.' },
    { id: 'f5', front: 'StampedLock caveats?', back: 'Not reentrant; not a Lock (use asReadLock/asWriteLock); optimistic reads must validate(stamp) before using values.' },
    { id: 'f6', front: 'Condition rules?', back: 'Obtain with lock.newCondition(); hold the lock to await/signal; await in a while loop; several Conditions per lock.' },
    { id: 'f7', front: 'CAS in one sentence?', back: 'compareAndSet(expected, new) writes new only if the value still equals expected, atomically, and returns whether it did.' },
    { id: 'f8', front: 'LongAdder vs AtomicLong?', back: 'LongAdder: much higher throughput under contention, more memory, sum() not a snapshot; for statistics. AtomicLong: single value, CAS, exact reads.' },
    { id: 'f9', front: 'Engine behind ReentrantLock and friends?', back: 'AbstractQueuedSynchronizer: one atomic int of state changed by CAS, plus a FIFO queue of parked threads.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Cache with a read-write lock and downgrade.</strong> Write <code>V get(K key)</code> for a cache backed by a <code>HashMap</code>: readers share the lock; on a miss, compute the value under the write lock, store it, then downgrade so the value is returned under the read lock.</p>',
      hint: '<p>You cannot upgrade, so release the read lock before taking the write lock, and check again once you have it.</p>',
      solution: '<pre><code class="language-java">private final ReentrantReadWriteLock rw = new ReentrantReadWriteLock();\nprivate final Map&lt;K, V&gt; map = new HashMap&lt;&gt;();\n\nV get(K key) {\n    rw.readLock().lock();\n    try {\n        V v = map.get(key);\n        if (v != null) return v;\n    } finally { rw.readLock().unlock(); }      // must release before writing (no upgrade)\n\n    rw.writeLock().lock();\n    try {\n        V v = map.get(key);                      // re-check: another writer may have filled it\n        if (v == null) { v = load(key); map.put(key, v); }\n        rw.readLock().lock();                    // downgrade: take read before releasing write\n        try { return v; }\n        finally { rw.readLock().unlock(); }\n    } finally { rw.writeLock().unlock(); }\n}</code></pre><p>In practice <code>ConcurrentHashMap.computeIfAbsent</code> (lesson 6.6) does this for you; the exercise is about the lock rules.</p>' },
    { id: 'e2',
      prompt: '<p><strong>CAS-based max tracker.</strong> Implement <code>void offer(long x)</code> that keeps the largest value ever offered in an <code>AtomicLong max</code>, without locks. Write the explicit retry loop, then the one-line library version.</p>',
      solution: '<pre><code class="language-java">void offer(long x) {\n    long cur;\n    do {\n        cur = max.get();\n        if (x &lt;= cur) return;                  // nothing to do\n    } while (!max.compareAndSet(cur, x));      // someone changed it: re-read and retry\n}\n\n// Library version:\nvoid offer(long x) { max.accumulateAndGet(x, Math::max); }</code></pre><p>Verified on JDK 25: 64 threads offering 0…6,399,999 ended with <code>max = 6399999</code>.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '25, 36–38', note: 'atomics, Condition, ReentrantLock, ReadWriteLock; corrected' },
    { kind: 'web', title: 'Class ReentrantLock (Java SE 27)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Class ReentrantReadWriteLock (Java SE 27)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/locks/ReentrantReadWriteLock.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Class StampedLock (Java SE 27)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/locks/StampedLock.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Interface Condition (Java SE 27)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/locks/Condition.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Class LongAdder and package java.util.concurrent.atomic (Java SE 27)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/atomic/LongAdder.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Class AbstractQueuedSynchronizer (Java SE 25)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/locks/AbstractQueuedSynchronizer.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'JEP 491: Synchronize Virtual Threads without Pinning', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/491', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JEP 444: Virtual Threads', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/444', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Hold counts, unlock/await without the lock, lockInterruptibly vs lock, fair-lock barging (300 trials, twice), read-lock upgrade failure and downgrade, readLock().newCondition(), StampedLock reentrancy and validate, the CAS sequence, the 64-thread LongAdder/AtomicLong/max run, the fair and non-fair read-write grant order, the missing-finally lock leak and the AtomicInteger.increment compile error were run on Eclipse Temurin 25.0.5.1 on 2026-12-07.' }
  ]
});
})();
