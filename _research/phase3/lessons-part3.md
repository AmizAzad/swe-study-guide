# Lesson details — M6–M9

Scope: M6 Concurrency (6.1–6.11), M7 Design principles, patterns & architecture (7.1–7.9), M8 Testing & quality (8.1–8.6), M9 Build, delivery & runtime platform (9.1–9.5). 31 lessons.
Status: design only. Nothing here was re-researched. Facts come from the Phase 2 files. NEW-tagged ideas are marked **(to research)** and must go through Phase 2 rules (primary source, URL, retrieval date) before Phase 4 writes them.

**Citation keys**
- `[R:conc §Cn]` = `phase2/java-concurrency.md`; `[R:pat §Cn]` = `phase2/patterns-microservices.md`; `[R:spr §Cn]` = `phase2/spring-core-boot-testing.md`; `[R:sec §Cn]` = `phase2/spring-security-cloud-observability.md`; `[R:jvm]` = `phase2/java-lang-jvm.md`. A/B/D/E suffixes point to the time-sensitive, verification, conflict and uncertain tables.
- `[PDF Java p15 F23]` = page plus Phase 1 issue ID (`phase1/<file>.md`). Files: Java_29Dec25, Code_29Dec25, Design_Patterns_29Dec25 (DP), JUnit_Mockito_29Dec25 (JUnit).
- Widget codes follow DESIGN.md §5 (W1 Stepper, W2 StateMachine, W3 Simulator, W4 AlgoViz, W5 Calculator, W6 CodeCompare, W7 DecisionTree, W8 TableViz).

---

## M6 Concurrency

### 6.1 Threads: creation, lifecycle & states, interrupts, daemon threads · C · ~20 min
- **Prereqs:** 1.2, 5.1
- **Objectives:** Predict the `Thread.State` after each call (sleep, wait, join, lock entry, park). Distinguish `interrupt()`, `interrupted()` and `isInterrupted()`. Write a cooperative-cancellation loop that restores the interrupt flag. Explain why `stop/suspend/resume` were removed.
- **Key ideas:**
  - There are six JVM states, and they do not mirror OS states. `sleep` and the timed forms of wait/join/park give TIMED_WAITING. The untimed forms give WAITING. BLOCKED means waiting for a monitor, including re-entry after `wait` [R:conc B J:15, §C1].
  - A thread waiting on `ReentrantLock.lock()` shows WAITING because it parks. Only monitors produce BLOCKED [R:conc §C1, OBS].
  - `interrupt()` only sets a flag. Blocking calls (sleep, wait, join) throw InterruptedException and clear the flag. A CPU loop that never checks the flag keeps running [R:conc B J:14].
  - Static `interrupted()` tests the current thread and clears the flag. `isInterrupted()` tests any thread and leaves the flag alone [R:conc B J:14].
  - The default thread factory creates non-daemon threads, so they keep the JVM alive. Virtual threads are always daemon, and `setDaemon(false)` throws [R:conc §C1].
  - For platform threads the OS does the scheduling. Priority is only a hint [R:conc B J:15].
- **Worked example:** `t = new Thread(r)` → NEW. `t.start()` → RUNNABLE. `Thread.sleep(100)` → TIMED_WAITING. Entering a `synchronized(lock)` that main holds → BLOCKED. `lock.wait()` → WAITING. After `notify` while the notifier still holds the monitor → BLOCKED, then RUNNABLE. Return → TERMINATED. Then run the PDF's `while(true)` interrupt example: it never stops. The fixed loop exits on interrupt.
- **Interactive:** **W2** thread state machine (Phase 1 V6). Buttons are `start`, `sleep(ms)`, `wait()`, `notify`, `join`, `enter synchronized`, `lock()`, `interrupt()`. Illegal moves are rejected with a reason, e.g. `wait()` without owning the monitor → IllegalMonitorStateException. A second tab is a cancellation playground (V17). The learner discovers that TIMED_WAITING ≠ WAITING and that interrupt does nothing to a busy loop.
- **Common mistakes:** sleep classed as WAITING [PDF Java p15 F23]. "An interrupted thread stops and throws InterruptedException" [PDF Java p14 F21]. Thinking `isInterrupted()` resets the flag [PDF Java p39 F56]. Swallowing InterruptedException.
- **Legacy callout:** `stop()` removed in JDK 26 (old jars now fail with `NoSuchMethodError`). `suspend/resume` removed in JDK 23. `destroy()` and `stop(Throwable)` removed in JDK 11. `getId()` deprecated since JDK 19; use `threadId()` [R:conc A4–A8; PDF Java p13–14 O4/O5].
- **Go deeper:** Why `stop()` was unsafe (it released monitors and exposed damaged objects). Interrupt behaviour on InterruptibleChannel and Selector. Shutdown hooks: `addShutdownHook(Thread)`; `halt()` skips them [PDF Java p19 F29].
- **Interview angle:** "Why does a thread waiting on ReentrantLock show WAITING but one waiting on `synchronized` show BLOCKED?" "How does `Future.cancel(true)` stop a task?"
- **Practice set:** Quiz (8): a state for each call, interrupted vs isInterrupted, a daemon/JVM-exit item, and a scenario: "a worker is stuck in a JDBC read and you call `interrupt()`; what happens?" Exercises: *Fix the interrupt demo* (PDF p14); *Shutdown hook that compiles*. Flashcards: six states and their triggers; interrupt rules; removed Thread methods by JDK version.
- **Sources:** PDF Java p11–19, 38–39; R:conc A, B, §C1. NEW research: no.

### 6.2 Java Memory Model: visibility, reordering, happens-before, volatile, final, safe publication · S · ~30 min
- **Prereqs:** 6.1
- **Objectives:** Define a data race in happens-before terms. List the hb edges (monitor, volatile, start/join, j.u.c hand-offs). Explain why volatile does not fix `count++`. Justify volatile in double-checked locking (DCL) and prefer the holder idiom. Choose a safe-publication technique.
- **Key ideas:**
  - The JMM is defined by happens-before (hb), not CPU caches. The sources of hb are program order, synchronizes-with edges and transitivity [R:conc §C2, D1].
  - The derived edges: unlock → later lock of the same monitor; volatile write → later read of the *same* field; `start()` → the started thread; a thread's actions → a successful `join()` [R:conc §C2].
  - j.u.c adds edges for executor submit → run, Future completion → `get()`, and collection put → take [R:conc §C2].
  - volatile gives visibility and ordering but no mutual exclusion [R:conc B J:25].
  - final fields are safely visible only if `this` does not escape during construction [R:conc §C2].
  - Non-volatile long/double writes may be split in two (JLS §17.7). "Word tearing" in the JLS means something else (§17.6) [R:conc B J:41, D9].
  - `sleep` has no synchronization effect. The JIT may hoist a non-volatile flag read out of a loop [R:conc §C1].
- **Worked example:** Writer: `x = 42; ready = true;`. Reader: `while (!ready); print(x)`. With non-volatile `ready`, the reader may spin forever (hoisted read) or print 0. With `volatile ready`, it must print 42 (program order + volatile edge + transitivity). Second example: two threads each run `count++` 100,000 times on a volatile int. The result is usually below 200,000. `AtomicInteger.incrementAndGet()` gives exactly 200,000.
- **Interactive:** **W3** interleaving lab. Two thread lanes. The learner picks the next step of each thread and toggles `volatile` or `synchronized`. An hb-edge overlay draws arrows, and the outcome panel lists the values the JMM allows. A **W6** tab shows broken DCL beside fixed DCL. The learner discovers that "visible" means "ordered by hb", not "flushed".
- **Common mistakes:** "Make all shared variables volatile for thread safety" [PDF Java p25 F34]. Calling an `increment()` that does not exist on AtomicInteger [PDF Java p25 F33]. "Data races are not an issue in Java" [PDF Java p42 F60]. Mixing the JMM up with heap and stack memory areas [PDF Java p27 F37].
- **Legacy callout:** The cache-flush model in the JSR-133 FAQ (2004) is an intuition, not the spec. DCL with volatile works only on JDK 5 and later.
- **Go deeper:** VarHandle access modes (Plain, Opaque, Release/Acquire, Volatile). Why `String` is safe even when published through a race (§17.5).
- **Interview angle:** "Explain why DCL without volatile breaks, using happens-before rather than caches." "When is acquire/release enough instead of volatile?"
- **Practice set:** Quiz (8): which programs have a data race; allowed outputs of a two-thread snippet; volatile vs atomic; a scenario about a config object published through a non-final field. Exercises: *Make the stop flag work*; *Rewrite DCL as a holder idiom*. Flashcards: hb rules; safe-publication options; §17.6 vs §17.7.
- **Sources:** PDF Java p25–27, 41–42; R:conc B, §C2, D1, D2, D9. NEW: no.

### 6.3 Intrinsic locks & coordination: synchronized, wait/notify, deadlock/livelock/starvation · C · ~25 min
- **Prereqs:** 6.1, 6.2
- **Objectives:** Identify which monitor a synchronized method or block locks. Write a correct guarded wait (`while` loop, `notifyAll`). Diagnose a deadlock from a wait-for cycle. Apply lock ordering or `tryLock` back-off. Tell deadlock, livelock and starvation apart.
- **Key ideas:**
  - Instance synchronized methods lock `this`. Static ones lock the `Class` object. Different instances do not exclude each other [R:conc B J:16–17].
  - Monitors are reentrant and are released on any exit, including an exception [R:conc §C3].
  - `wait()` without owning the monitor throws IllegalMonitorStateException. `wait` releases the monitor; `sleep` does not. Always wait in a loop, because spurious wakeups are allowed [R:conc B J:18, §C1].
  - `notify()` is safe only with one producer and one consumer. Otherwise use `notifyAll()` or separate Conditions [R:conc B C:10–11].
  - Deadlock fixes: a global lock order, `tryLock(timeout)` with back-off, holding fewer locks, and never calling alien methods while holding a lock. Detect with thread dumps or `ThreadMXBean.findDeadlockedThreads()`, which sees **platform threads only** [R:conc §C3, A23].
  - JEP 491 and JCiP: prefer `synchronized` where practical and keep the lock scope narrow [R:conc B J:16].
- **Worked example:** `transfer(a→b)` and `transfer(b→a)` start together. T1 holds A and waits for B; T2 holds B and waits for A, so there is a cycle and a deadlock. Fix: lock the lower id first. Then both threads try A first, one waits, and no cycle can form. Show the thread-dump excerpt "Found one Java-level deadlock".
- **Interactive:** **W3** deadlock builder (V10) plus the instance-vs-class-lock view (V9). The learner drags lock acquisitions for 2–3 threads. A wait-for graph turns red when a cycle forms. Toggles apply "global order" or "tryLock 50 ms + jitter". The learner discovers that jitter-free back-off can livelock.
- **Common mistakes:** wait() outside sync "throws InterruptedException" [PDF Java p18 F27]. "Static sync uses a static variable" [PDF Java p16 F26]. "Methods are preferred over blocks" [PDF Java p16 F25]. Deadlock advice "restart your application" [PDF Java p18 F28]. `if` instead of `while` around wait [PDF Code p7 B19].
- **Legacy callout:** "Biased → thin → fat lock" answers describe HotSpot before JDK 15. Biased locking was disabled in 15 and made obsolete in 18 (unverified detail, E7). Lightweight locking has been the default since 23 [R:conc A20–A21].
- **Go deeper:** Open calls. Why a `Condition` gives several wait-sets per lock. Lock-ordering by `System.identityHashCode` with a tie-breaker lock.
- **Interview angle:** "Two threads call `c1.inc()` and `Counter.staticInc()`. Do they block each other?" "How would you find a deadlock in production?"
- **Practice set:** Quiz (8): monitor identity; wait vs sleep; notify vs notifyAll; a scenario: "service hangs, thread dump shows two BLOCKED threads; next step?" Exercises: *Fix the bank transfer deadlock*; *Guarded blocking stack with wait/notifyAll*. Flashcards: monitor rules; deadlock conditions and remedies.
- **Sources:** PDF Java p15–19, 35–36; PDF Code p7–11; R:conc B, §C1, §C3. NEW: no.

### 6.4 Explicit locks & atomics: ReentrantLock, ReadWriteLock, StampedLock, Condition, CAS, LongAdder · C · ~25 min
- **Prereqs:** 6.3
- **Objectives:** Use `lock()` with `try/finally`. Choose a lock type from a trade-off table. Explain why a read lock cannot be upgraded to a write lock. Write a CAS retry loop. Pick LongAdder or AtomicLong for a given contention level.
- **Key ideas:**
  - ReentrantLock has monitor semantics plus tryLock (timed or untimed), interruptible acquisition, fairness and several Conditions. Fair mode is "often much slower". Untimed `tryLock()` barges past fairness [R:conc §C3].
  - ReentrantReadWriteLock allows downgrade (write → read) but not upgrade. Non-fair mode can postpone some threads indefinitely. Only the write lock supports a Condition [R:conc §C3].
  - StampedLock offers optimistic reads that must be checked with `validate()`. It is **not reentrant** and does not implement `Lock` [R:conc §C3].
  - `newCondition()` is the only way to get a Condition, and Condition waits also need a loop [R:conc B J:37].
  - Atomics use CAS. LongAdder beats AtomicLong under heavy contention but uses more memory, and its `sum()` is not an atomic snapshot [R:conc §C3].
  - After JDK 24 there is no virtual-thread reason to prefer ReentrantLock over `synchronized`. Choose by the features you need [R:conc D3].
- **Worked example:** A fair `ReentrantReadWriteLock` is held for reading by A. Arrivals: B(R), C(W), D(R), E(W), F(R). B joins A at once because no writer is waiting yet. C waits. D, E and F queue behind C. After A and B release, C writes, then D reads, then E writes, then F reads. CAS: value=5. T1 runs `compareAndSet(5,6)` → true. T2 runs `compareAndSet(5,6)` → false, re-reads 6 and retries `compareAndSet(6,7)`.
- **Interactive:** **W3** lock-queue simulator (V14). Fair/unfair toggle; reader and writer arrivals; a step button. The grants panel highlights barging in unfair mode. A **W8** table shows "need → lock type" with highlighted rows.
- **Common mistakes:** Unlocking without `finally` [PDF Java p38]. "`newCondition()` is not used" [PDF Java p37 F53]. "Condition is a class and more efficient" [PDF Java p36 F52]. Trying to upgrade a read lock, which self-deadlocks.
- **Legacy callout:** AtomicXFieldUpdater → VarHandle for new code [R:conc §C2].
- **Go deeper:** AQS (AbstractQueuedSynchronizer) as the engine behind these locks. How CounterCells work inside LongAdder and CHM.
- **Interview angle:** "When does StampedLock beat an RW lock, and what makes it dangerous?" "Why can't an RW lock upgrade?" (Two upgrading readers would deadlock each other.)
- **Practice set:** Quiz (8): hold counts; fairness vs untimed tryLock; downgrade vs upgrade; a scenario: "a metrics counter is hit by 64 threads; which type?" Exercises: *Cache with RW lock and downgrade*; *CAS-based max tracker*. Flashcards: lock trade-off table; StampedLock caveats.
- **Sources:** PDF Java p25, 36–40; R:conc B, §C3, D3. NEW: no.

### 6.5 Synchronizers: CountDownLatch, CyclicBarrier, Phaser, Semaphore, Exchanger · C · ~20 min
- **Prereqs:** 6.3
- **Objectives:** Match a coordination need to the right synchronizer. Explain why CountDownLatch is one-shot and a barrier is reusable. Limit concurrency with a Semaphore. Use a barrier action correctly.
- **Key ideas:**
  - CountDownLatch is one-shot: "the count cannot be reset" [R:conc §C4].
  - CyclicBarrier is reusable, has an optional barrier action, and breaks with BrokenBarrierException [R:conc §C4].
  - Phaser is a reusable barrier with dynamic `register` and `arriveAndDeregister` [R:conc §C4].
  - A Semaphore holds permits but no ownership, so any thread can release one. Untimed `tryAcquire()` ignores fairness [R:conc B J:39–40].
  - Exchanger pairs two threads to swap objects [R:conc §C4].
  - Release-type calls (countDown, release) happen-before the matching acquire [R:conc §C2].
- **Worked example:** `Semaphore(3)` guards an external API. Five tasks each hold a permit for 100 ms. Tasks 1–3 run from t=0 to 100 ms, tasks 4–5 from 100 to 200 ms, so the total is about 200 ms. Second example: `CyclicBarrier(3, merge)` with 3 workers over 2 rounds runs `merge` twice. Rewritten as a CountDownLatch, the second round needs a new latch.
- **Interactive:** **W3** synchronizer simulator (V15) with Latch, Barrier and Semaphore tabs. It shows permits or the count, waiting threads and arrivals. A "reuse" button errors on the latch and works on the barrier.
- **Common mistakes:** Expecting a latch to reset. Releasing a semaphore in a path that never acquired, which inflates the permits. Fair semaphore plus `tryAcquire()` and expecting FIFO.
- **Legacy callout:** None. These APIs are stable.
- **Go deeper:** Tiered Phasers. Bulkheads built with semaphores, especially with virtual threads (link 16.5) [R:pat §C9].
- **Interview angle:** "Start N services and continue when all are ready; then run rounds of a simulation. Which tools?"
- **Practice set:** Quiz (7): matching; reuse; ownership; a scenario: "limit 20 concurrent DB calls from 10k virtual threads". Exercises: *Even/odd printer with two semaphores* [R:conc §C4 code]; *Parallel test start gate*. Flashcards: one card per synchronizer.
- **Sources:** PDF Java p38–40; R:conc §C4. NEW: no.

### 6.6 Concurrent collections & producer-consumer: ConcurrentHashMap, CopyOnWrite, BlockingQueue family · C · ~25 min
- **Prereqs:** 3.3, 6.4
- **Objectives:** Replace check-then-act with atomic CHM methods. Explain how CHM locks a bin in Java 8+. Choose a BlockingQueue by capacity and semantics. Implement producer-consumer with `put`/`take` and a poison pill.
- **Key ideas:**
  - CHM puts the first node into an empty bin by CAS. Other updates `synchronized` on the bin's head. Reads don't lock. Bins treeify at 8 nodes when the table has ≥64 slots and revert at 6. Resizes are cooperative. No nulls are allowed [R:conc §C4].
  - `compute*` and `merge` are atomic, so keep the function short. `size()` is only an estimate under concurrency [R:conc §C4].
  - ArrayBlockingQueue uses one lock and two Conditions. LinkedBlockingQueue is optionally bounded (default `Integer.MAX_VALUE`) and uses two locks. **SynchronousQueue has zero capacity.** ConcurrentLinkedQueue is non-blocking and not a BlockingQueue [R:conc B J:28–29].
  - CopyOnWriteArrayList copies the array on each write. Its iterators are snapshots and never throw CME [R:conc B J:64].
- **Worked example:** `ArrayBlockingQueue(2)`: `put(1)` and `put(2)` succeed, `offer(3)` returns false, and `put(3)` blocks until a `take()`. `new SynchronousQueue<>().offer("x")` with no waiting consumer returns false, and `size()` is always 0. Word count: `map.merge(w, 1, Integer::sum)` across 4 threads is exact. `if(!containsKey) put(w,1) else put(w,get+1)` loses counts.
- **Interactive:** **W3** bounded-buffer simulator. Pick a queue type and capacity, set producer and consumer rates, press "send poison pill", and watch blocking and the queue level. A **W7** "which queue?" tree has four questions: bounded? priority? delay? hand-off?
- **Common mistakes:** "BlockingQueues are lock-free with no synchronization overhead" [PDF Java p28 F38]. "LBQ unbounded; CLQ is a BlockingQueue" [PDF Java p28 F39]. "SynchronousQueue holds one task" [PDF Java p29, 31 F40]. Static `count` guarded by an instance lock in producer-consumer [PDF Code p8–10 B18].
- **Legacy callout:** CHM segments and `concurrencyLevel` before Java 8. The argument is now only a sizing hint [R:conc B J:60–61]. `Hashtable` and `Collections.synchronizedMap` are legacy for concurrent use.
- **Go deeper:** CHM ForwardingNodes during a resize. When to use LinkedTransferQueue.
- **Interview angle:** "Why does CHM forbid null?" (Answer from Doug Lea's comments as recalled, unverified, E4.) "How does a CHM resize without stopping the world?"
- **Practice set:** Quiz (8): queue capacities; atomic CHM methods; a scenario: "a dashboard iterates a listener list 10k times/s with rare writes; which list?" Exercises: *Rewrite PDF producer-consumer 15a with BlockingQueue*; *Thread-safe word frequency*. Flashcards: queue family; CHM internals.
- **Sources:** PDF Java p26–32, 60–64; PDF Code p7–11; R:conc B, §C4. NEW: no.

### 6.7 Executors & thread pools: ThreadPoolExecutor rules, sizing, rejection, shutdown · C · ~25 min
- **Prereqs:** 6.1, 6.6
- **Objectives:** Trace the four-step submission algorithm for any configuration. Choose a queue and rejection policy for production. Explain what each `Executors` factory builds. Shut down correctly (`shutdown`, `shutdownNow`, `close()`).
- **Key ideas:**
  - The submission algorithm: below core, add a thread; otherwise queue the task; if the queue is full, add a thread up to max; otherwise reject [R:conc §C5].
  - Fixed and single pools use an unbounded LBQ, so max is never used. Cached = TPE(0, MAX, 60 s, SynchronousQueue). Scheduled pools act as fixed pools with a 10 ms keep-alive [R:conc §C5, B J:29–30].
  - Rejection policies: Abort (default), CallerRuns (back-pressure), Discard, DiscardOldest [R:conc §C5].
  - `shutdown` stops new tasks and lets queued ones run. `shutdownNow` makes a best-effort interrupt of running tasks and returns the queued ones. `close()` (JDK 19) shuts down and waits [R:conc §C5].
  - Default threads are non-daemon, so a pool you forget to shut down keeps the JVM alive [R:conc B C:13–14].
  - Sizing formula `N_cpu × U × (1 + W/C)` is **unverified** (JCiP not fetched). Mark it as such [R:conc E1].
- **Worked example:** TPE(core=2, max=4, ABQ(2), AbortPolicy) receives 8 long tasks at once. T1 and T2 start core threads. T3 and T4 are queued. T5 and T6 start threads 3 and 4. T7 and T8 get RejectedExecutionException. Variant with an unbounded LBQ: 2 threads ever, 6 queued. Variant with CallerRuns: T7 runs on the submitting thread.
- **Interactive:** **W3** thread-pool simulator (DESIGN example, V11). Controls for core, max, queue type and capacity, keepAlive, rejection policy, submit rate and task duration, plus presets for Fixed, Cached, Single and Scheduled. The view shows threads, queue slots and an event log. A **W5** pool-size calculator carries an "unverified formula" badge. The learner discovers that max is dead with an unbounded queue.
- **Common mistakes:** "shutdownNow completes running tasks" [PDF Java p32 F43]. `allowCoreThreadTimeOut` "changes core size" [PDF Java p30 F42]. `future.cancel()` with no argument [PDF Java p33 F44]. `IntStream.of(1000)` submits one task [PDF Java p40 F57]. `scheduleAtFixedDelay` [PDF Java p29].
- **Legacy callout:** `ThreadPoolExecutor.finalize()` removed in JDK 27. Since JDK 19, prefer try-with-resources `close()` over manual shutdown/awaitTermination [R:conc A14, A18].
- **Go deeper:** `beforeExecute`/`afterExecute` hooks for metrics and MDC. `prestartAllCoreThreads`. `Future.state()/resultNow()` (JDK 19).
- **Interview angle:** "core=10, max=100, ABQ(300): what happens to the 411th task?" "Why does CachedThreadPool use SynchronousQueue?"
- **Practice set:** Quiz (10): trace outcomes for 4 configs; factory internals; shutdown semantics; a scenario: "a JVM never exits after main returns". Exercises: *Production-grade TPE* (bounded queue, named factory, policy); *Diagnose the hung even/odd program* [PDF Code p13 B3]. Flashcards: algorithm steps; factories; policies.
- **Sources:** PDF Java p28–33, 48; PDF Code p13–14; R:conc B, §C5, E1. NEW: no.

### 6.8 Fork/Join, parallelism & CompletableFuture composition · C · ~30 min
- **Prereqs:** 6.7, 2.2
- **Objectives:** Explain work stealing. Compose async calls with `thenCompose`, `thenCombine` and `allOf`. Predict which thread runs a non-async stage. Handle errors and timeouts (`exceptionally`, `handle`, `orTimeout`). Keep blocking I/O off the common pool.
- **Key ideas:**
  - Work stealing: *idle* workers take tasks from busy workers' deques. Workers are daemon threads. Common-pool parallelism is `availableProcessors()-1` [R:conc §C5, B J:41].
  - Non-async stages run on whichever thread completes the previous stage, or on the caller that attaches them. `*Async` stages go to an executor. A chain is still sequential [R:conc B J:35].
  - Since JDK 25, async methods with no executor always use the common pool [R:conc A16, D4].
  - `cancel(true)` on a CompletableFuture does not interrupt. Exceptions arrive wrapped in CompletionException [R:conc §C5].
  - `submit` returns a `Future`, not a CompletableFuture. Use `supplyAsync(supplier, executor)` [R:conc B J:34].
- **Worked example:** `user` (300 ms) and `order` (500 ms) are fetched with `supplyAsync` on a virtual-thread executor, then `thenCombine`. Total ≈ 500 ms, not 800. Add `orTimeout(400, ms)` and the chain fails. `exceptionally(ex -> fallback)` receives a CompletionException that wraps a TimeoutException. Fork/Join: summing 1..10,000,000 with a 10,000 threshold creates about 1,024 leaf tasks (2¹⁰ splits).
- **Interactive:** **W1** timeline stepper (V13). Lanes for main, pool threads and VTs. Each stage is placed on the thread that runs it. Toggles: `thenApply` vs `thenApplyAsync`; "future already complete when attached". A **W3** work-stealing mini-sim (V16) has a "steal from tail" animation.
- **Common mistakes:** `CompletableFuture f = executor.submit(...)` [PDF Java p34 F46]. "thenApply = single thread, Async = concurrent" [PDF Java p35 F47]. "Grow the pool from 3 to 4 for 4 stages" [PDF Java p35 F48]. "Steal from idle threads" [PDF Java p41 F58]. An isDone busy-wait loop [PDF Java p33–34 F45].
- **Legacy callout:** Before JDK 25, a new thread per task when parallelism < 2. `ListenableFuture` was removed in Spring 7 [R:spr §C1].
- **Go deeper:** `ManagedBlocker`. `ForkJoinPool` as a ScheduledExecutorService with `submitWithTimeout` (JDK 25). Propagating MDC/trace context into stages.
- **Interview angle:** "Why might `thenApply` run on the caller thread?" "What goes wrong with blocking I/O on the common pool?"
- **Practice set:** Quiz (8): thread placement; exception wrapping; allOf vs anyOf; a scenario: "parallel streams slow down after adding an HTTP call in a CF". Exercises: *Fix PDF p34 CF code*; *Fan-out aggregator with timeout and fallback*. Flashcards: CF method families; FJ facts.
- **Sources:** PDF Java p33–35, 40–41; PDF Code p13–14; R:conc B, §C5, A16–A17, D4. NEW: no.

### 6.9 Virtual threads, structured concurrency & scoped values · C · ~30 min
- **Prereqs:** 6.7, 6.3
- **Objectives:** Explain mount/unmount and when virtual threads help (Little's Law). List the remaining pinning cases on JDK 25/27. Limit concurrency with a Semaphore instead of a pool. Use StructuredTaskScope (preview) and ScopedValue (final). Enable VTs in Spring Boot.
- **Key ideas:**
  - Virtual threads are final in JDK 21. M:N scheduling on a FIFO ForkJoinPool separate from the common pool. They add scale, not speed, and don't help CPU-bound work [R:conc A9, §C6].
  - "Never be pooled." Limit access to scarce resources with a Semaphore or the connection pool [R:conc §C6].
  - `synchronized` stopped pinning in JDK 24 (JEP 491). Native/FFM callbacks that block, and class loading or initialisation, still pin [R:conc A10–A11].
  - ScopedValue is final in JDK 25. StructuredTaskScope is still **preview in JDK 27** and is final in JDK 28 (Mar 2027, JEP 543) [R:conc A12–A13].
  - VTs are always daemon. `findDeadlockedThreads` does not see them. Dump them with `jcmd <pid> Thread.dump_to_file -format=json` [R:conc §C6, A23].
  - Spring Boot: `spring.threads.virtual.enabled=true`. Java 24+ is recommended, and the pool properties stop applying [R:conc A22].
- **Worked example:** Each request blocks 100 ms on I/O. A platform pool of 200 threads caps throughput at 200 / 0.1 s = 2,000 req/s. With VTs, 10,000 in-flight requests could reach 100,000 req/s, *until* a HikariCP pool of 50 with 100 ms queries caps DB-bound work at 500 req/s. The bottleneck moves, it doesn't vanish.
- **Interactive:** **W3** platform-vs-virtual simulator (V24). Sliders for concurrent blocking tasks and carrier count; a JDK selector (21 vs 24+) that changes pinning on `synchronized`; a memory meter. A **W5** Little's Law calculator (concurrency = throughput × latency).
- **Common mistakes:** `startVirtualThread` in main with no join, which exits before printing [PDF Java p66 F81]. "Every Java thread is an OS thread" [PDF Java p36 F51]. "10k platform threads crash the JVM" (it depends on the environment) [PDF Java p66 F82]. Pooling VTs. Caching SimpleDateFormat in ThreadLocal [PDF Java p26 O9].
- **Legacy callout:** On JDK 21–23, swap `synchronized` around I/O for ReentrantLock. Not needed on 24+ [R:conc D3]. `jdk.tracePinnedThreads` was removed in 24. `@Bean Executor` replaced by the Boot property [PDF Java p67 O18].
- **Go deeper:** Joiner policies and the JDK 27 exception type parameter. `jdk.VirtualThreadPinned` JFR event. VirtualThreadSchedulerMXBean.
- **Interview angle:** "Why did `synchronized` pin before JDK 24?" (The carrier owned the monitor.) "Virtual threads vs WebFlux for an I/O-heavy service?" (link 14.5)
- **Practice set:** Quiz (9): pinning by JDK version; preview vs final status; daemon behaviour; a scenario: "after enabling VTs, the DB connection pool times out". Exercises: *Semaphore-guarded VT fan-out*; *Structured "fetch user + orders" with cancellation*. Flashcards: JEP numbers and versions; VT do's and don'ts.
- **Sources:** PDF Java p64–67; R:conc A9–A13, A22–A23, §C6, D3, D8. NEW: no.

### 6.10 Reactive programming: Reactive Streams, Project Reactor, backpressure; when not to use it · S · ~30 min
- **Prereqs:** 6.8, 6.9, 2.3
- **Objectives:** Describe the four Reactive Streams interfaces and the `request(n)` contract. Explain backpressure with a concrete demand trace. Read a simple Flux/Mono pipeline and say where it runs. Argue for MVC + VTs vs WebFlux for a given workload.
- **Key ideas:**
  - `java.util.concurrent.Flow` (Java 9) has Publisher, Subscriber, Subscription and Processor, with backpressure via `request(n)` [R:pat A].
  - Reactive code is not inherently faster. It scales with fewer threads under I/O latency, at a steep learning-curve cost. Keep MVC if you use blocking JDBC/JPA [R:spr §C5].
  - "Reactive is still preferable for streaming and backpressure" is opinion. Present it as discussion [R:conc E10].
  - Reactor operators, schedulers (`publishOn`/`subscribeOn`) and overflow strategies (`onBackpressureBuffer/Drop/Latest`) **(to research)**.
  - R2DBC vs JDBC in reactive stacks; never block a Netty event loop; BlockHound **(to research)**.
  - Context propagation (Reactor Context vs ThreadLocal/MDC) **(to research)**.
- **Worked example:** `Flux.range(1, 100)` with a subscriber that requests 10, processes them, then requests 10 more. It produces 10 `request(10)` signals and the publisher never has more than 10 outstanding items. Change to `request(Long.MAX_VALUE)` (unbounded) with a slow consumer and `onBackpressureDrop`: show which items are dropped (exact semantics to research).
- **Interactive:** **W3** backpressure simulator. Publisher rate, consumer speed, a request(n) batch size and an overflow strategy (buffer, drop, latest, error). The view shows the demand counter, buffer level, dropped items and an event log of `onNext`/`request`. The learner discovers that demand, not the producer, sets the pace.
- **Common mistakes:** Calling blocking JDBC inside `map` on an event-loop thread (to research). Expecting `subscribe()`-less pipelines to run (nothing happens until subscription). Choosing WebFlux "for speed".
- **Legacy callout:** RxJava 1 and `Observable`-style APIs. `java.util.Observable` (deprecated since 9) is unrelated to reactive streams [R:pat A].
- **Go deeper:** Hot vs cold publishers. Reactor's `Sinks`. Kotlin coroutines as an alternative.
- **Interview angle:** "Your team wants WebFlux for a CRUD service on PostgreSQL via JPA. Your recommendation?"
- **Practice set:** Quiz (7): Flow interfaces; demand semantics; cold vs hot; a scenario: event-loop blocking symptoms. Exercises: *Trace demand in a Flow pipeline*; *MVC+VT vs WebFlux decision memo*. Flashcards: Flow contract; overflow strategies.
- **Sources:** No PDF. R:pat A (Flow); R:spr §C5 [59]; R:conc E10. **NEW research: yes**: reactive-streams.org specification and TCK rules; Project Reactor reference guide (projectreactor.io/docs); `java.util.concurrent.Flow` javadoc (SE 27); Spring Framework WebFlux reference; BlockHound README.

### 6.11 Debugging & testing concurrent code; classic puzzles corrected (even/odd, ping-pong, bounded buffer) · S · ~30 min
- **Prereqs:** 6.3, 6.5, 6.7
- **Objectives:** Capture and read a thread dump, platform and virtual. Explain why "it passed 100 times" proves nothing. Rewrite the PDF puzzles deterministically. Choose a tool (jcstress, Awaitility, JFR) for a concurrency bug.
- **Key ideas:**
  - The PDF puzzles fail non-deterministically. The Java 7 even/odd version printed 11 in 8 of 12 runs and hung in 4 [PDF Code p13 B2]. The `runAsync` version printed in order in 8 of 15 runs and in swapped pairs in 7 [PDF Code p14 B4].
  - A fixed pool that is never shut down keeps the JVM alive [PDF Code p13–14 B3; R:conc B C:13–14].
  - Deterministic fixes: two Semaphores, `SynchronousQueue` or Exchanger ping-pong, a BlockingQueue bounded buffer [R:conc §C4].
  - Dumps: `jstack`/`kill -3` for platform threads (assumed still valid, E3); `jcmd Thread.dump_to_file -format=json` includes VTs [R:conc B J:35].
  - Stress and model testing with jcstress; async assertions with Awaitility instead of `sleep`; JFR lock-contention events **(to research)**.
  - Formal checking (TLA+) for protocols too costly to get wrong (link 19.5) **(to research)**.
- **Worked example:** Run the PDF's B4 program 15 times and tally "1 2 3…" vs "2 1 4 3…". Then run the two-Semaphore version 1,000 times: 1,000 × `1..10` in order. Ping-pong: `SynchronousQueue` hand-off between two VTs prints ping/pong alternately 5 times and both tasks end with the executor's `close()`.
- **Interactive:** **W6** "spot the concurrency bug" gallery: PDF Code 15a (if-wait, swallowed interrupt), 15b/15c (static count + instance lock), 25 (B2), 26 (B3), 27 (B4). Each reveals the fix and the recorded run statistics. A **W3** interleaving explorer replays B2's failing schedule step by step.
- **Common mistakes:** Claiming "printed alternately" [PDF Code p14 F6]. Using `Thread.sleep` to "wait for" async work in tests. `notify` with several producers [PDF Code p10–11].
- **Legacy callout:** `Thread.getAllStackTraces()` returns platform threads only [R:conc §C6].
- **Go deeper:** Linearizability checking. Deterministic schedulers. Reading `jdk.JavaMonitorEnter` JFR events.
- **Interview angle:** "How would you test that this cache is thread-safe?" "Write odd/even printing with two threads, then explain why your version is deterministic."
- **Practice set:** Quiz (7): diagnose 3 dumps; tool choice; a scenario: "a flaky test passes locally, fails in CI 1 in 50". Exercises: *Deterministic even/odd*; *Ping-pong with SynchronousQueue*; *Bounded buffer with Conditions*. Flashcards: dump commands; tool → bug type.
- **Sources:** PDF Code p7–14; PDF Java p35–36; R:conc B, §C4, §C6, E3. **NEW research: yes (tools)**: OpenJDK jcstress project page/samples; Awaitility docs (awaitility.org); JDK Mission Control/JFR docs (docs.oracle.com, `jcmd` man page); `jcmd Thread.dump_to_file` in JEP 444.

---

## M7 Design principles, patterns & architecture

### 7.1 Design principles: SOLID (Martin's definitions), DRY/KISS/YAGNI, coupling & cohesion, Law of Demeter · C · ~25 min
- **Prereqs:** 1.3
- **Objectives:** State each SOLID principle in Martin's terms. Find SRP violations by naming *actors*. Show DIP as a change in dependency direction and tell it apart from DI and IoC. Judge where an abstraction pays for itself.
- **Key ideas:**
  - SRP: one reason to change, where reasons are **actors**. Martin's example is Employee's `calculatePay` (CFO), `reportHours` (COO) and `save` (CTO). "Do one thing" is advice for functions [R:pat §C1, B Q27].
  - OCP comes from Meyer (1988). Martin's version: extend behaviour without modifying the system, via plugins [R:pat §C1].
  - LSP is about subtyping. Implementations must not confuse users of the interface, and violations breed `instanceof` checks [R:pat §C1].
  - ISP: clients should not depend on methods they don't use [R:pat §C1].
  - DIP: both levels depend on abstractions, and the **high-level policy owns the interface**. DI is a technique and IoC a framework property [R:pat §C1].
  - Apply DIP at volatile boundaries (DB, messaging, external APIs), not to every class (HYPO) [R:pat §C1].
  - DRY, KISS, YAGNI, coupling and cohesion, and the Law of Demeter need short definitions with sources **(to research)**.
- **Worked example:** A payment module. Split `PaymentService` by actor (risk team vs finance reporting). Add a `PaymentGateway` port (owned by the domain package) with Stripe and Razorpay adapters. Split `Refundable` from `Chargeable`. A `GiftCardGateway` that throws on `refund()` breaks LSP. Dependency arrows before: `OrderService → MySqlOrderRepository`. After: `OrderService → OrderRepository ← JpaOrderRepository`.
- **Interactive:** **W6** SOLID violation spotter (Phase 1 V17). The 5 PDF violation/applied pairs are relabelled correctly. The learner picks the principle, then sees the refactor as a diff. A **W1** stepper "dependency-arrow flipper" moves the interface between packages, and the arrows invert.
- **Common mistakes:** "SRP = a class should do only one thing" [PDF DP p37 Q27]. "LSP extends OCP" [PDF DP p39 Q28]. DIP shown as "constructor injection" with the interface in the infrastructure package [PDF DP p41–42 row 53].
- **Legacy callout:** None.
- **Go deeper:** Package principles (REP/CCP/CRP) **(to research)**. SRP at service level [R:pat §C1].
- **Interview angle:** "Is DI the same as DIP?" "Where should the repository interface live?" "Show an LSP violation in the JDK" (unmodifiable `List.add` → UnsupportedOperationException).
- **Practice set:** Quiz (8): classify violations; actors for SRP; DIP vs DI vs IoC; a scenario: "finance wants a pay-rule change that breaks HR's report". Exercises: *Refactor Employee by actor*; *Invert the repository dependency*. Flashcards: one per principle plus DIP/DI/IoC.
- **Sources:** PDF DP p37–42; R:pat B Q27–Q28, row 53, §C1. NEW: partly (DRY/KISS/YAGNI/LoD): Martin's Clean Coder blog SRP/OCP posts (already [1]–[3]); *The Pragmatic Programmer* (DRY); Lieberherr's Law of Demeter paper; Fowler bliki "Yagni".

### 7.2 Creational patterns: Singleton (every variant & how to break it), Factory Method, Abstract Factory, Builder, Prototype · C · ~30 min
- **Prereqs:** 7.1, 6.2, 1.11
- **Objectives:** Rank the singleton variants by safety and laziness. Defend a singleton against reflection, serialization and cloning. Tell simple factory, static creation method, Factory Method and Abstract Factory apart. Pick Bloch's Builder or records. Distinguish alias, shallow copy and deep copy.
- **Key ideas:**
  - The ladder: eager → synchronized method → DCL + volatile (JDK 5+) → holder idiom → enum. The holder idiom or an enum is the default [R:pat §C2, R:conc D2].
  - Attacks (OBS on JDK 17): reflection makes a second instance unless the type is an enum (IllegalArgumentException). Serialization without readResolve makes a second instance. readResolve works with **any** access modifier. Enum `clone` is final [R:pat §C2].
  - Factory Method means subclasses override a creation method, e.g. `Collection.iterator()`. A static method can't be overridden, so it isn't Factory Method [R:pat §C2].
  - Abstract Factory creates *families* of compatible products [R:pat §C2].
  - GoF Builder (Director) differs from Bloch's fluent builder. Records cover simple carriers [R:pat §C2].
  - `super.clone()` is shallow, and `dup = og` is aliasing [R:pat B Q16].
  - A Spring singleton is one per container, not per JVM [R:pat §C2].
- **Worked example:** Attack × defence matrix: private constructor + reflection → 2 instances. Constructor guard → exception on the 2nd call. Serializable without readResolve → a different instance after a round trip. `private Object readResolve()` → same instance. Enum + reflection → `IllegalArgumentException: Cannot reflectively create enum objects`. Abstract Factory: `AwsFactory` produces S3 storage + SQS queue + KMS vault, so an S3 client can never pair with an Azure queue.
- **Interactive:** **W1** two-lane singleton race stepper (V3). Pick a variant; DCL without volatile shows the reference published before the field writes. A **W8** attack × defence table (V4) with step-through, results seeded from the Phase 2 experiment. A heap view for alias/shallow/deep (V5).
- **Common mistakes:** `synchronized(this)` in a static method doesn't compile [PDF DP p2–3 Q1]. `class enum Resource` [PDF DP p3 Q4]. An impossible hashCode 9876543210 [PDF DP p4 Q6]. readResolve "must be protected" [PDF DP p6 Q11]. The factory definition is a simple factory [PDF DP p6 Q13]. `dup = og` called a shallow copy [PDF DP p13 Q16].
- **Legacy callout:** Native Java serialization for singletons. Use JSON, or an enum if you must, and filter deserialization (JEP 290/415) [R:pat A, B Q9].
- **Go deeper:** Singletons under multiple class loaders. Copy constructors vs `Cloneable` (Effective Java, unverified wording E8).
- **Interview angle:** "Which singleton survives reflection, serialization and cloning?" "Factory Method vs Abstract Factory, with a JDK example."
- **Practice set:** Quiz (9): variant properties; attack outcomes; factory taxonomy; a scenario: "a test suite leaks state through a static singleton". Exercises: *Bulletproof the PDF Resource singleton*; *Cloud-provider abstract factory*. Flashcards: ladder; factory family; copy kinds.
- **Sources:** PDF DP p1–13; R:pat A, B Q1–Q17, §C2, D2, D6. NEW: no.

### 7.3 Structural patterns: Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy · C · ~30 min
- **Prereqs:** 7.1, 1.3
- **Objectives:** Tell Proxy, Decorator and Adapter apart by interface and intent. Compute the subclass savings from Bridge. Design a Façade without a god class. Apply Flyweight with intrinsic and extrinsic state. Explain why Spring proxies miss self-invocation.
- **Key ideas:**
  - Adapter changes the interface. Proxy keeps it and controls access. Decorator keeps it and stacks behaviour at runtime [R:pat §C3].
  - Bridge: N×M subclasses become N+M classes [R:pat B row 51].
  - Composite treats leaves and nodes uniformly [R:pat §C3].
  - A Façade gives a simplified entry point and doesn't forbid direct access. Spring calls `JdbcClient` a facade [R:pat §C3, D8].
  - Flyweight shares intrinsic state. `Integer.valueOf` caches −128..127, so `==` on 128 is unreliable [R:pat §C3].
  - Spring AOP uses JDK or CGLIB proxies. Self-invocation bypasses them, and final/private methods are not advised [R:pat §C3].
- **Worked example:** Decorator: Coffee 50, + Milk (10) → 60, + Sugar (5) → 65. The description shows the nesting order. Bridge: 3 shapes × 4 colours = 12 subclasses, versus 3 + 4 = 7 classes. Flyweight: `Integer a=127,b=127` → `a==b` is true; with 128 the result depends on the cache, so use `equals`.
- **Interactive:** **W3** "wrapper lab". Pick a target, wrap it in Proxy, Decorator or Adapter, and see the exposed interface, who creates the real object, and whether stacking is allowed. It includes a `this.method()` self-invocation demo that skips the proxy. A **W5** Bridge class counter (V7). Decorator stacker (V8) inside the same widget.
- **Common mistakes:** "Inheritance or composition are compile-time, so behaviour can't be added at runtime" [PDF DP p18 Q18]. A protection proxy with hard-coded credentials and a bypassable `rm` deny-list [PDF DP p21–22 Q44]. Façade and Flyweight left out entirely (missing in the PDF).
- **Legacy callout:** `javax.faces.FacesContext` as the textbook Façade is now `jakarta.faces` [R:pat D8].
- **Go deeper:** Class vs object adapter. Virtual/remote/caching proxies. Hibernate lazy proxies (link 12.5).
- **Interview angle:** "Proxy vs Decorator vs Adapter?" "Why does `@Transactional` not apply when a method calls another method on `this`?"
- **Practice set:** Quiz (9): identify the pattern in JDK classes; Integer cache; a scenario: "add logging, retry and metrics around a client without touching it". Exercises: *Checkout Façade*; *Fix the protection proxy*. Flashcards: one per pattern (intent + Java example).
- **Sources:** PDF DP p13–24; R:pat B Q18, Q44, rows 49 and 51, §C3, D8. NEW: no.

### 7.4 Behavioral patterns I: Strategy, State, Template Method, Command, Chain of Responsibility · C · ~25 min
- **Prereqs:** 7.1, 2.2
- **Objectives:** Tell Strategy and State apart by who triggers change. Implement State as an enum or a sealed type. Write Template Method with hooks and say when to prefer callbacks. Add undo to Command. Implement both CoR variants.
- **Key ideas:**
  - Both Strategy and State keep a reference in the Context. States know each other and trigger transitions; strategies are chosen from outside [R:pat B Q19, §C4].
  - Modern forms: lambdas as strategies; an enum or sealed interface + `switch` for state machines [R:pat §C4].
  - Template Method is the simplest form of IoC (`AbstractList`, `HttpServlet`). JdbcTemplate is template-*with-callbacks* [R:pat §C4, D5].
  - Command encapsulates a request (`Runnable`/`Callable`). A CQRS "command" is a different idea [R:pat §C4].
  - CoR has two variants: stop-on-handle (GoF) and pipeline. A servlet `Filter` may not call `chain.doFilter` [R:pat §C4, B Q21].
- **Worked example:** A logger chain INFO → DEBUG → ERROR, with a DEBUG message. With exact-match handlers, "stop-on-handle" and "always forward" print the same thing, which hides the PDF's mismatch. Switch to threshold handlers (write if level ≥ min): always-forward now prints from several handlers while stop-on-handle prints once. Document workflow state machine: Draft → Reviewed → Approved; `approve()` in Draft is rejected.
- **Interactive:** **W2** state machine (Fan OFF/LOW/HIGH and Document workflow, V12). Illegal transitions are rejected with an explanation. A **W1** CoR request-flow stepper (V13) with "stop when handled" and "threshold" toggles. Command undo/redo history (V16) as a W1 variant.
- **Common mistakes:** "The strategy is passed as an argument; the Context stores no field" [PDF DP p24–25 Q19]. "State follows OCP when adding states" [PDF DP p28 Q20]. CoR definition and code mismatch [PDF DP p29–31 Q21]. The try/catch analogy [PDF DP p29 Q22].
- **Legacy callout:** None (use enum/sealed state over class-per-state when the state count is small).
- **Go deeper:** Spring Statemachine vs a hand-rolled enum (to research if included). Make the template method `final`.
- **Interview angle:** "Strategy vs State vs Bridge?" "Template Method vs Strategy: inheritance vs composition, and which is more flexible?"
- **Practice set:** Quiz (8): classify snippets; who triggers transitions; JdbcTemplate nuance; a scenario: "payment flow varies by country at runtime". Exercises: *Payment processor template with hooks*; *Remote control with undo*. Flashcards: intents; Strategy/State difference.
- **Sources:** PDF DP p24–31, 35–37; R:pat B Q19–Q22, rows 50 and 64, §C4, D5. NEW: no.

### 7.5 Behavioral patterns II: Observer, Iterator, Mediator, Memento, Visitor, Interpreter · C · ~35 min
- **Prereqs:** 7.4, 1.9
- **Objectives:** Contrast Observer with pub/sub. Implement an Iterator that honours the contract. Use Mediator vs Façade appropriately. Build undo with Memento. Trace Visitor double dispatch and replace it with sealed types + `switch`. Recognise Interpreter in SpEL.
- **Key ideas:**
  - `Observable`/`Observer` have been deprecated since 9. Use PropertyChangeSupport, `Flow` or Spring events. Pub/sub adds a broker [R:pat A, §C4].
  - `Iterator.next()` must throw NoSuchElementException at the end [R:pat B Q26].
  - A Mediator encapsulates two-way interaction and risks becoming a god object [R:pat §C4, D7].
  - Memento: Originator, Caretaker and an immutable snapshot (a private nested record) [R:pat §C4].
  - Visitor: `accept` → `visitX(this)`. Easy to add operations, hard to add types. Sealed + `switch` gives exhaustiveness checks [R:pat §C4].
  - Interpreter: grammar as an AST + `interpret(ctx)`. SpEL is the Spring example. Don't compile untrusted expressions [R:pat §C4].
- **Worked example:** An order AST: Bundle(LineItem 100, LineItem 50) + ShippingFee 10. TaxVisitor applies 10% on items and 0 on shipping. The trace: `bundle.accept(v)` → `v.visitBundle` → each `item.accept(v)` → tax 10 + 5 = 15; `fee.accept(v)` → 0. Total tax 15. The Java 21 `switch` over `sealed interface OrderPart` gives the same 15, and adding a `GiftWrap` type makes the switch fail to compile until it is handled.
- **Interactive:** **W1** Visitor double-dispatch stepper. Each step highlights the dynamic types; the side panel shows the sealed-switch version. A **W1** Memento undo timeline with snapshot cards on a Caretaker shelf. A W1 Iterator cursor ends in NoSuchElementException rather than `null`. An optional Interpreter AST evaluator for `cartTotal > 100 AND tier == 'GOLD'`.
- **Common mistakes:** Observable "not widely used" (it is deprecated) [PDF DP p32 Q23]. "Observer = publish-subscribe" [PDF DP p32 Q24]. `next()` returns null [PDF DP p35 Q26]. `javax.servlet` listeners [PDF DP p32 Q25]. Shallow mementos.
- **Legacy callout:** `java.util.Observable` → Flow / PropertyChangeSupport / Spring events. `javax.servlet.*` → `jakarta.servlet.*`.
- **Go deeper:** Lapsed-listener leaks. CME during notify. `Files.walkFileTree` as a JDK Visitor.
- **Interview angle:** "Visitor vs sealed types: when does each win?" "Observer vs pub/sub in a Kafka-based system?"
- **Practice set:** Quiz (9): identify the pattern; the Iterator contract; trace a double dispatch; a scenario: "an undo stack grows to 2 GB". Exercises: *Cart editor with Memento undo*; *Tax engine: Visitor → sealed switch*. Flashcards: intents and roles; Mediator vs Façade vs Observer.
- **Sources:** PDF DP p32–35; R:pat A, B Q23–Q26, §C4, D7. NEW: no (Interpreter and Mediator from R:pat).

### 7.6 Patterns in the JDK & Spring; anti-patterns & overengineering · S · ~20 min
- **Prereqs:** 7.2, 7.3, 7.4, 7.5
- **Objectives:** Map common JDK and Spring classes to patterns, with nuance. Recognise anti-patterns (god object, anaemic domain, service locator, singleton abuse, speculative generality). Decide when *not* to apply a pattern.
- **Key ideas:**
  - Mappings: `BufferedInputStream` → Decorator. `Comparator` → Strategy. `Collection.iterator()` → Factory Method. `Integer.valueOf` → Flyweight. `FilterChain` → CoR. `AbstractList` → Template Method. `Runnable` → Command. `Files.walkFileTree` → Visitor. Spring AOP → Proxy. SpEL → Interpreter [R:pat §C2–§C4].
  - JdbcTemplate is template-with-callbacks, not pure Template Method [R:pat D5]. `BeanFactory` is better called an IoC container than GoF Abstract Factory (HYPO) [R:pat §C2].
  - Service Locator is the alternative Fowler contrasts with DI [R:pat §C1].
  - Anti-pattern catalogue and definitions (god object, anaemic domain model, golden hammer, speculative generality, lava flow) **(to research)**.
- **Worked example:** A codebase has `PaymentStrategyFactoryProviderImpl` plus 6 classes for 2 payment types. Replace it with Spring injecting `List<PaymentStrategy>`, collected into a `Map<PaymentType, PaymentStrategy>`, one class per type. That's 3 types instead of 8 and the same OCP benefit. Counter-case: a new type arrives monthly, so keep the map approach and drop the factory layer.
- **Interactive:** **W7** pattern picker (V1), extended to all 23. Questions like "create objects? one instance? many optional params? incompatible interface? add behaviour at runtime? swap algorithms? notify many?" lead to a recommended pattern, its trade-offs, and an "or none: here's the simpler code" leaf.
- **Common mistakes:** Calling JdbcTemplate pure Template Method [R:pat D5]. The Mediator JDK examples from refactoring.guru (`Executor`, `Timer`) [R:pat D7]. Patterns for 2 cases that never change.
- **Legacy callout:** Hystrix (maintenance mode) → Resilience4j / Spring 7 `@Retryable` [R:pat A].
- **Go deeper:** Patterns in Spring internals (BeanPostProcessor chains, ApplicationEventMulticaster).
- **Interview angle:** "Name three patterns in Spring and how they show up." "Tell me about a time a pattern made code worse."
- **Practice set:** Quiz (8): JDK class → pattern; anti-pattern recognition; a scenario: "a reviewer asks for an Abstract Factory for one product". Exercises: *Simplify the over-engineered payment factory*. Flashcards: JDK/Spring → pattern; anti-pattern definitions.
- **Sources:** R:pat §C1–§C4, D5, D7. **NEW research: yes (anti-patterns)**: Fowler bliki "AnemicDomainModel"; Fowler "Inversion of Control Containers and the Dependency Injection pattern" (Service Locator, already [6]); Brown et al. *AntiPatterns* (1998) catalogue; refactoring.com smell "Speculative Generality".

### 7.7 Clean code & refactoring: code smells and the refactoring moves that fix them · C · ~25 min
- **Prereqs:** 7.1 (8.2 recommended)
- **Objectives:** Name the common smells and pair each with its refactoring. Refactor safely in small steps behind characterization tests. Judge naming, function size and comments. Use IDE automated refactorings.
- **Key ideas (to research):**
  - Smell → move pairs from Fowler's catalogue: Long Function → Extract Function; Feature Envy → Move Function; Primitive Obsession → Replace Primitive with Object; Repeated Switches → Replace Conditional with Polymorphism; Data Clumps → Introduce Parameter Object; Divergent Change (an SRP link) → Split Phase/Extract Class.
  - Refactoring = behaviour-preserving change in small steps, each verified by tests.
  - Characterization tests pin current behaviour before you change legacy code (Feathers).
  - Naming and intention-revealing code; comments explain *why*.
  - "Leave it better", within scope.
- **Worked example:** The PDF's capitalise-words program [PDF Code p6–7 B13] throws on `"hello  world"` and `""` and turns "iPhone" into "Iphone". Step 1: characterization tests record today's behaviour, including the exceptions. Step 2: Extract Function `capitalize(word)`. Step 3: `trim().split("\\s+")` plus skipping empty tokens, so `""` gives `""`. Step 4: `Collectors.joining(" ")`. Tests now assert `"hello  world" → "Hello World"`, and a deliberate decision is recorded for "iPhone".
- **Interactive:** **W6** smell spotter. Show a snippet; the learner names the smell; the reveal shows the refactoring as a diff with its catalogue name. Five or six items, several taken from PDF Code programs (B8 reverse-number variable reuse, B13, B29).
- **Common mistakes:** "Refactoring" that also changes behaviour. Big-bang rewrites with no tests. Comments that restate code.
- **Legacy callout:** First-edition (1999) refactoring names, e.g. "Extract Method" became "Extract Function" (to verify).
- **Go deeper:** Parallel change (expand-contract) for public APIs (links 10.11, 9.5). Mikado method.
- **Interview angle:** "Walk me through refactoring a 300-line method with no tests."
- **Practice set:** Quiz (7): smell ↔ move matching; a scenario: "add a feature to a messy legacy class under deadline". Exercises: *Refactor capitalise-words with tests first*; *Replace switch on type with polymorphism*. Flashcards: smells → moves.
- **Sources:** PDF Code p6–7 (B13), p1–3 (B8, B29) as material. **NEW research: yes**: refactoring.com online catalogue (Fowler, 2nd ed.); Feathers, *Working Effectively with Legacy Code* (characterization tests); Martin, *Clean Code* (naming and functions); IntelliJ IDEA refactoring docs.

### 7.8 Domain-Driven Design: ubiquitous language, bounded contexts, entities/value objects, aggregates, domain events · S · ~35 min
- **Prereqs:** 7.1, 1.6
- **Objectives:** Model entities vs value objects (as records). Draw aggregate boundaries around invariants. Apply "reference other aggregates by id" and "one aggregate per transaction". Identify bounded contexts and context-map relationships, including the Anti-Corruption Layer. Raise domain events.
- **Key ideas:**
  - Decompose by subdomain (core, supporting, generic) [R:pat §C6].
  - Use an Anti-Corruption Layer for calls into legacy systems [R:pat §C6].
  - Spring Modulith modules communicate by events [R:pat §C5].
  - Entity = identity plus lifecycle. Value object = immutable, equal by value **(to research)**.
  - Aggregate = consistency boundary with a root. Keep aggregates small, reference others by id, use one per transaction, and get eventual consistency between them via events (Vernon) **(to research)**.
  - Bounded context and context-map patterns (shared kernel, customer/supplier, conformist, open-host service/published language, ACL) **(to research)**.
  - Repositories per aggregate root; jMolecules annotations **(to research)**.
- **Worked example:** An `Order` aggregate: root `Order` with `OrderLine`s; `Money(amount, currency)` as a record; `CustomerId` instead of a `Customer` reference. Invariants: at most 20 lines, total = sum of lines, no change after `PLACED`. Adding line 21 is rejected by `Order.addLine`. A later catalogue price change does not alter existing lines (price snapshot). "Product" means price and description in Catalog but weight and dimensions in Shipping, so there are two bounded contexts.
- **Interactive:** **W7** modelling classifier. Questions like "does identity matter over time? can it change? who enforces this rule?" classify a concept as Entity, Value Object, Aggregate root or Domain service. Six domain concepts are run through it. An optional **W1** context-map stepper.
- **Common mistakes:** One giant aggregate (lock contention). Anaemic entities with logic in services (link 7.6). Sharing JPA entities across contexts. Treating DDD as only "microservice boundaries".
- **Legacy callout:** None.
- **Go deeper:** Event storming. Strategic vs tactical DDD. Aggregates and `@Version` optimistic locking (link 12.8).
- **Interview angle:** "Where would you draw aggregate boundaries for orders, payments and inventory, and how do they stay consistent?"
- **Practice set:** Quiz (8): entity vs VO; aggregate rules; context-map vocabulary; a scenario: "two teams fight over the Customer table". Exercises: *Model the Order aggregate with invariants*; *Find the bounded contexts in an e-commerce brief*. Flashcards: tactical and strategic terms.
- **Sources:** PDF DP p47 (subdomain decomposition) as context; R:pat §C5–§C6. **NEW research: yes**: Evans, *DDD Reference* (domainlanguage.com, free PDF); Vernon, "Effective Aggregate Design" parts I–III (dddcommunity.org); Fowler bliki "BoundedContext", "ValueObject"; ddd-crew context-mapping repo (GitHub); jMolecules / Spring Modulith docs.

### 7.9 Architecture styles: layered, hexagonal (ports & adapters), clean architecture, modular monolith · S · ~30 min
- **Prereqs:** 7.1, 7.8
- **Objectives:** Compare layered, hexagonal, clean/onion and modular-monolith structures by dependency direction. Place ports and adapters for a use case. Choose package-by-feature vs package-by-layer. Enforce boundaries automatically.
- **Key ideas:**
  - DIP at boundaries: the domain owns the port [R:pat §C1].
  - A modular monolith with vertical slices is microservices.io's fix for monolith maintainability. Spring Modulith 2.2 provides modules and an event publication registry [R:pat §C5].
  - Hexagonal: driving vs driven ports, adapters at the edge (Cockburn 2005) **(to research)**.
  - Clean architecture's dependency rule; onion architecture **(to research)**.
  - Boundaries verified with ArchUnit or `ApplicationModules.verify()` (link 8.5) **(to research)**.
- **Worked example:** "Place order" two ways. Layered: `OrderController → OrderService → OrderJpaRepository`, so the domain imports JPA. Hexagonal: `OrderRestAdapter → PlaceOrderUseCase (port) → Order (domain) → OrderRepository (driven port) ← JpaOrderAdapter`. A new Kafka consumer triggering the same use case is **one new adapter class** in hexagonal; in layered it often duplicates service calls. Swapping JPA for JDBC touches only the adapter.
- **Interactive:** **W1** request-trace stepper. The same request animates through layered vs hexagonal diagrams, and arrows show compile-time dependencies (pointing inward in hexagonal). A **W7** style chooser asks about team size, domain complexity, deploy independence and expected lifetime, then recommends layered, modular monolith or hexagonal with trade-offs.
- **Common mistakes:** Hexagonal ceremony for a CRUD service. Interfaces with one implementation everywhere "for DIP". Package-by-layer hiding feature coupling.
- **Legacy callout:** None.
- **Go deeper:** Vertical slice architecture. Cell-based architecture [R:pat D10].
- **Interview angle:** "Hexagonal vs layered: what do you gain and pay?" "How do you stop a modular monolith from turning into a big ball of mud?"
- **Practice set:** Quiz (7): dependency-direction questions; port vs adapter identification; a scenario: "add gRPC alongside REST". Exercises: *Restructure a layered order service into ports & adapters*; *Write one boundary rule*. Flashcards: style definitions; dependency rule.
- **Sources:** R:pat §C1, §C5. **NEW research: yes**: Cockburn, "Hexagonal Architecture" (alistair.cockburn.us, 2005); Martin, "The Clean Architecture" (blog.cleancoder.com, 2012); Palermo, "The Onion Architecture"; Spring Modulith reference (already [26]); archunit.org user guide.

---

## M8 Testing & quality

### 8.1 Testing strategy: test pyramid/trophy, test-double taxonomy, what to test · C · ~20 min
- **Prereqs:** 1.3, 7.1
- **Objectives:** Choose the lowest test level that proves a behaviour. Name the five test doubles and pick one per dependency. Contrast state and behaviour verification. Structure tests as Arrange-Act-Assert / Given-When-Then.
- **Key ideas:**
  - Mockito is mostly used for stubbing; over-using `verify` makes tests brittle [PDF JUnit p8 Q-F13].
  - Test pyramid: slices vs `@SpringBootTest` vs Testcontainers [R:spr §C7].
  - Pyramid (Cohn) vs trophy; unit/integration/e2e definitions and test sizes **(to research)**.
  - Doubles (Meszaros): dummy, stub, spy, mock, fake. Classicist vs mockist (Fowler, "Mocks Aren't Stubs") **(to research)**.
  - Test behaviour, not implementation. FIRST properties **(to research)**.
- **Worked example:** `OrderService` depends on `Clock`, `OrderRepository`, `PaymentGateway` and `EmailSender`. Doubles: `Clock.fixed(2026-12-03T10:00Z)` is a fake (real object, controlled). An in-memory repository is a fake, or Testcontainers at integration level. PaymentGateway is a stub returning `APPROVED`/`DECLINED`. EmailSender is a mock verified once. Assert state (order status `PAID`) first and verify interactions only for the email side effect.
- **Interactive:** **W7** "which double / which level?" tree. The learner describes the dependency (deterministic? slow? has side effects? owned by us?) and gets a recommendation with trade-offs. Six scenarios.
- **Common mistakes:** Mocking value objects or types you don't own. Verifying every call. `main`-method "tests" in the notes [PDF DP p5, Hibernate p12 etc. per JUnit.md §5].
- **Legacy callout:** None.
- **Go deeper:** Test sizes at Google. Flaky-test economics.
- **Interview angle:** "How do you decide unit vs integration for a repository query?"
- **Practice set:** Quiz (7): double naming; level choice; a scenario: "suite takes 25 min; where do you cut?" Exercises: *Test plan for OrderService*. Flashcards: doubles; pyramid levels.
- **Sources:** PDF JUnit p8; R:spr §C7. **NEW research: yes**: Fowler/Vocke, "The Practical Test Pyramid" (martinfowler.com); Fowler, "Mocks Aren't Stubs"; xunitpatterns.com (Meszaros test doubles); *Software Engineering at Google* ch. 11–14 (abseil.io/resources/swe-book).

### 8.2 JUnit 6: lifecycle, assertions, parameterized & nested tests, tags with Surefire, extensions · C · ~25 min
- **Prereqs:** 8.1
- **Objectives:** Predict the lifecycle order under PER_METHOD and PER_CLASS. Write parameterized tests with suitable sources. Filter tags correctly in Maven Surefire. Apply `@Timeout` and `assertThrows`. Migrate JUnit 4 annotations.
- **Key ideas:**
  - JUnit 6.0.0 went GA on 2025-09-30. It needs Java 17, uses unified versions and deprecates Vintage. The latest is 6.1.3 [R:spr A, §C7].
  - `@Timeout` defaults to **seconds**. `@CsvSource` uses stricter FastCSV parsing. `MethodOrderer.Alphanumeric` was removed. Parameterized sources include Value, Null/Empty, Enum, Method, Field, Csv, CsvFile and Arguments [R:spr §C7].
  - Surefire filters tags with `<groups>`/`<excludedGroups>` (`-Dgroups=`), which accept tag expressions (`fast & !slow`). Surefire must be ≥3.0.0; the latest is 3.6.1 [R:spr B2, §C7].
  - Use the BOM plus the `junit-jupiter` aggregator [R:spr B2].
- **Worked example:** A class with 2 tests under PER_METHOD prints `@BeforeAll(static) → ctor → @BeforeEach → test1 → @AfterEach → ctor → @BeforeEach → test2 → @AfterEach → @AfterAll` (2 instances). Under PER_CLASS the constructor runs once and `@BeforeAll` may be non-static. Tags (OBS E1/E2): 8 tests, 2 tagged `fast`. `<includeTags>fast</includeTags>` → all 8 run with "Parameter 'includeTags' is unknown". `-Dgroups=fast` → 2 run.
- **Interactive:** **W1** lifecycle timeline (PER_METHOD vs PER_CLASS, with a `@Nested` class), showing where Mockito's extension hooks in. A **W3** tag-filter sandbox: type a `groups` expression and see which tests run; an "old includeTags syntax" toggle shows it being ignored.
- **Common mistakes:** `includeTags`/`excludeTags` in Surefire [PDF JUnit p2–3 Q-F1]. "Timeouts not supported in JUnit 5" [PDF JUnit p1 Q-F2]. `@eEsted` typo [PDF JUnit p1]. Separate api/engine artifacts instead of the BOM [PDF JUnit p1 Q-O6].
- **Legacy callout:** JUnit 4 → 6 mapping: `@Before`→`@BeforeEach`, `@BeforeClass`→`@BeforeAll`, `@Ignore`→`@Disabled`, `@Category`→`@Tag`, `@RunWith`→`@ExtendWith`, `@Test(expected)`→`assertThrows`, `@Test(timeout)` (ms)→`@Timeout` (s). The assertion message moves from first to last parameter. Vintage is deprecated [PDF JUnit p1 Q-O1, Q-H1].
- **Go deeper:** Writing an extension (`BeforeEachCallback`, `ParameterResolver`). `@ParameterizedClass` (experimental).
- **Interview angle:** "How do you run only fast tests in CI and everything nightly?"
- **Practice set:** Quiz (9): lifecycle order; tag expressions; timeout units; a scenario: "CI says 8 tests ran but you tagged 2". Exercises: *Parameterized boundary tests with @CsvSource*; *Fix the Surefire tag config*. Flashcards: JUnit 4→6 map; sources.
- **Sources:** PDF JUnit p1–3; R:spr A, B2, §C7, D7. NEW: no.

### 8.3 Mockito 5: stubbing, verification, matchers, spies, captors, static mocks, strict stubs · C · ~30 min
- **Prereqs:** 8.2
- **Objectives:** Stub and verify with correct matchers, primitives included. Choose mock or spy and use `doReturn` where it is needed. Read strict-stubs failures. Capture arguments. Use static and construction mocks with scope, and treat them as a design smell.
- **Key ideas:**
  - The inline mock maker has been the default since 5.0, so final and static mocking work with `mockito-core` alone. On JDK 21+, add the `-javaagent` argLine [R:spr §C7].
  - MockitoExtension defaults to STRICT_STUBS, so an unused stub fails with UnnecessaryStubbingException [R:spr B2].
  - `argThat` on an `int` parameter → NPE; use `intThat`. `anyString()` doesn't match null [R:spr B2].
  - `when(spy.get(5))` calls the real method; `doReturn` is needed for spies and void methods [R:spr B2].
  - RETURNS_DEFAULTS gives 0/null, empty collections, `Optional.empty()` and empty streams [R:spr B2].
  - `@InjectMocks` failures are silent [R:spr §C7].
- **Worked example (OBS E1):** Script `add("a")`, `size()`. Mock → 0. Spy over `ArrayList` → 1. Real → 1. `when(spy.get(5)).thenReturn("x")` → IndexOutOfBoundsException; `doReturn("x").when(spy).get(5)` works. `when(list.get(argThat(i -> i == 5)))` → NPE. `doAnswer(inv -> arg + " processed").when(list).add(anyString())` then `list.add("x")` → ClassCastException (String → Boolean).
- **Interactive:** **W3** mock/spy/real side-by-side runner with stubbing toggles. A **W6** "spot the bug" for PDF p5 lines, showing the real exception text and the fix.
- **Common mistakes:** `argThat` on int [PDF JUnit p5 Q-F4]. `doAnswer` wrong return type [PDF JUnit p5 Q-F5]. "`@Mock` creates and injects" [PDF JUnit p5 Q-F6]. "`@ExtendWith` required" (openMocks is the alternative) [PDF JUnit p6 Q-F7]. "Dynamic proxy" mechanism [PDF JUnit p5 Q-F3].
- **Legacy callout:** `mockito-inline` 5.11.0 doesn't exist; the artifact's last release was 5.2.0 and it is unnecessary [PDF JUnit p7 Q-O2]. `initMocks` → `openMocks`. Latest is 5.25.0; Boot 4.2 manages 5.24.0 [R:spr A].
- **Go deeper:** `InOrder`, `verifyNoMoreInteractions` trade-offs. `timeout()` for async verification. BDDMockito.
- **Interview angle:** "Why are strict stubs good for test quality?" "When is static mocking acceptable?"
- **Practice set:** Quiz (10): outcomes of the E1 scripts; matcher rules; strictness; a scenario: "a test passes but the mocked repository field is null in the SUT". Exercises: *Fix the PDF p5 snippets*; *Captor for `repository.save`*. Flashcards: matcher rules; mock vs spy; doX family.
- **Sources:** PDF JUnit p3–8; R:spr A, B2, §C7, D6. NEW: no.

### 14.8 Testing Spring Boot apps: test slices, @MockitoBean, Testcontainers · C · ~30 min  (moved from 8.4; see OUTLINE decision 7)
- **Prereqs:** 8.3, 13.1, 14.2
- **Objectives:** Choose a slice (`@WebMvcTest`, `@DataJpaTest`) or `@SpringBootTest`. Replace beans with `@MockitoBean`. Keep the context cache effective. Run real dependencies with Testcontainers 2 and `@ServiceConnection`.
- **Key ideas:**
  - `@MockBean`/`@SpyBean` were deprecated in Boot 3.4 and removed in 4.0. `@MockitoBean` can't go on `@Configuration`, and its field names act as qualifiers that change cache keys [R:spr A, §C7].
  - `@WebMvcTest` scans only MVC components and lives in `spring-boot-webmvc-test` [R:spr §C7].
  - `@SpringBootTest` defaults to MOCK and no longer auto-provides MockMvc; add `@AutoConfigureMockMvc`. `TestRestTemplate` is deprecated in 4.2 [R:spr §C1, §C7].
  - The context cache is shared and unused contexts are paused [R:spr §C7].
  - Testcontainers 2.0.5: `testcontainers-` prefixed artifacts, JUnit 4 support removed. Use `@ServiceConnection` and container `@Bean`s [R:spr A, §C7].
- **Worked example:** Three test classes: A has `@MockitoBean PaymentClient`; B has `PaymentClient` + `EmailClient`; C has none. That's 3 distinct cached contexts and 3 startups. Moving the mocks into one shared test configuration gives 1 context. Controller slice: `OrderService.find(42)` throws → `GET /orders/42` → 404 ProblemDetail with title "Order not found" (R:spr §C7 code).
- **Interactive:** **W7** "which test annotation?" tree (logic only → plain unit; controller mapping/validation → `@WebMvcTest`; JPA query → `@DataJpaTest` + Testcontainers; wiring end-to-end → `@SpringBootTest`). A **W3** context-cache counter: add test classes with mock sets and see contexts created vs reused and the estimated startup time.
- **Common mistakes:** Varying `@MockitoBean` sets per class, which slows the suite. H2 standing in for PostgreSQL behaviour. Expecting MockMvc from a bare `@SpringBootTest` in Boot 4.
- **Legacy callout:** `@MockBean` → `@MockitoBean`. `TestRestTemplate` → `RestTestClient`. `spring-boot-starter-web` → `-webmvc`. Testcontainers 1.x artifact names.
- **Go deeper:** `@SpringExtensionConfig` for `@Nested`. `@DataJpaTest` transaction rollback (owned by the JPA cluster, E).
- **Interview angle:** "Slices vs `@SpringBootTest` vs Testcontainers: how do you balance speed and confidence?"
- **Practice set:** Quiz (8): annotation choice; context-cache keys; Boot 4 changes; a scenario: "suite went from 3 to 12 min after adding tests". Exercises: *Controller slice test returning ProblemDetail*; *Repository IT with Postgres container*. Flashcards: slice → what loads; Boot 3→4 test changes.
- **Sources:** PDF JUnit Q-O7 (gap); R:spr A, §C1, §C7, E. NEW: no.

### 8.4 Beyond unit tests: contract testing, mutation testing (PIT), ArchUnit, property-based testing · S · ~30 min
- **Prereqs:** 8.2, 7.9
- **Objectives:** Explain consumer-driven contracts and where they replace e2e tests. Read a mutation report and kill a surviving mutant. Write an architecture rule. Write a property-based test with shrinking.
- **Key ideas (to research):**
  - Consumer-driven contracts (Pact, Spring Cloud Contract) verify provider compatibility without a shared environment.
  - Mutation testing (PIT) changes bytecode (mutators) and reports killed and survived mutants. Coverage ≠ test strength.
  - ArchUnit checks package dependencies and layering as unit tests. Spring Modulith `verify()` checks module boundaries [R:pat §C5].
  - Property-based testing (jqwik) generates inputs and shrinks counterexamples.
- **Worked example:** `isAdult(age) { return age >= 18; }` with tests for 30 → true and 10 → false has 100% line coverage. PIT's conditional-boundary mutant (`>=` → `>`) **survives**. Add `isAdult(18) == true` and it is killed. ArchUnit rule: `noClasses().that().resideInAPackage("..domain..").should().dependOnClassesThat().resideInAPackage("..infrastructure..")` fails when `Order` imports a JPA repository.
- **Interactive:** **W3** mutation lab. Show a method and its tests, apply each mutator, run the tests, and mark killed or survived. The learner adds a test and re-runs, and sees mutation score vs line coverage.
- **Common mistakes:** Chasing 100% coverage. Running PIT over the whole codebase on every commit (cost). Contracts that test provider business logic instead of the interface.
- **Legacy callout:** None.
- **Go deeper:** Approval/snapshot tests. Fuzzing (Jazzer).
- **Interview angle:** "How do you stop microservices from breaking each other's APIs without a shared staging environment?"
- **Practice set:** Quiz (7): mutant outcomes; tool → purpose; a scenario: "90% coverage but bugs slip through". Exercises: *Kill the surviving mutant*; *Write a layering rule*; *Property test for a reverse function*. Flashcards: tool purposes.
- **Sources:** R:pat §C5 (Modulith). **NEW research: yes**: pitest.org (mutators, Maven plugin); archunit.org user guide; docs.pact.io + Spring Cloud Contract reference; jqwik.net user guide.

### 8.5 TDD & designing for testability · C · ~25 min
- **Prereqs:** 8.3, 7.1
- **Objectives:** Run red-green-refactor cycles on a small feature. Find testability problems (hidden time, statics, `new` inside logic). Introduce seams with constructor injection and `Clock`. Compare classicist and mockist TDD.
- **Key ideas:**
  - Constructor injection makes the SUT testable without `@InjectMocks` [PDF JUnit §5 overlap: Spring p3 vs JUnit p6].
  - Static mocking is a design smell [R:spr §C7].
  - Red-green-refactor; triangulation; small steps (Beck) **(to research)**.
  - Seams (Feathers); outside-in (London) vs inside-out (Detroit) **(to research)**.
  - Testability levers: inject `Clock`, IDs and randomness; pure functions; avoid hidden singletons [R:pat §C2 on singletons hurting tests (HYPO)].
- **Worked example:** Rule: free shipping when the order total ≥ 50.00. Cycle 1: test 49.99 → 4.99 (red); return 4.99 (green). Cycle 2: test 50.00 → 0 (red); add the `>=` condition (green); refactor to `BigDecimal` and a named constant. Cycle 3: test 50.01 → 0 (passes, so it adds confidence). Testability: `LocalDate.now()` inside `isWeekendPromo()` becomes an injected `Clock`, tested with `Clock.fixed(2026-12-05 Sat)`.
- **Interactive:** **W1** red-green-refactor stepper with code and test frames and a status light per step. A **W6** "untestable vs testable" pair (static `now()`, `new HttpClient()` inside a method).
- **Common mistakes:** Writing several failing tests at once. Skipping refactor. Mocking everything (mockist overreach). Using `mockStatic(LocalDate.class)` instead of injecting a Clock.
- **Legacy callout:** None.
- **Go deeper:** Approval tests for legacy code. TDD for concurrency (limits).
- **Interview angle:** "Do you practise TDD? When does it not pay off?"
- **Practice set:** Quiz (7): cycle order; seams; a scenario: "a test fails only on the last day of the month". Exercises: *TDD the shipping rule*; *Make `isWeekendPromo` testable*. Flashcards: TDD steps; testability levers.
- **Sources:** PDF JUnit p6 (`@InjectMocks` and constructors); R:spr §C7. **NEW research: yes**: Beck, *TDD by Example*; Fowler bliki "TestDrivenDevelopment"; Feathers, *Working Effectively with Legacy Code* (seams); Freeman & Pryce, *GOOS*; `java.time.Clock` javadoc.

---

## M9 Build, delivery & runtime platform (NEW module)

### 9.1 Maven & Gradle: lifecycle, dependency management, scopes, BOMs, version conflicts · C · ~30 min
- **Prereqs:** 1.1
- **Objectives:** Name the Maven default-lifecycle phases and what `mvn verify` runs. Choose dependency scopes and Gradle configurations. Pin versions with a BOM. Predict conflict resolution in Maven vs Gradle and debug it with dependency trees.
- **Key ideas:**
  - Prefer the JUnit BOM + `junit-jupiter` aggregator; Boot manages test versions [R:spr B2]. Surefire config is real-world evidence of misconfiguration [R:spr B2 Q-F1].
  - Lifecycle phases (validate → compile → test → package → verify → install → deploy); plugins bind goals to phases **(to research)**.
  - Scopes: compile, provided, runtime, test, system, import; Gradle `implementation` vs `api` vs `runtimeOnly` vs `testImplementation` **(to research)**.
  - Conflicts: Maven "nearest definition wins" (then first declared); Gradle picks the highest version by default **(to research)**.
  - BOMs: `<scope>import</scope>` in `dependencyManagement`; Gradle `platform()` **(to research)**.
  - Wrapper scripts (`mvnw`, `gradlew`) for reproducible builds **(to research)**.
- **Worked example:** `app → libA → lib-x 1.2` (depth 2) and `app → libB → libC → lib-x 1.5` (depth 3). Maven resolves **1.2** (nearest), so libC may hit `NoSuchMethodError` at runtime. Gradle resolves **1.5** (highest). Fix: pin `lib-x 1.5` in `dependencyManagement`/a BOM, check with `mvn dependency:tree -Dverbose` or `gradle dependencyInsight --dependency lib-x`.
- **Interactive:** **W3** dependency-resolution simulator. An editable tree; toggles for Maven or Gradle strategy; add a BOM, an exclusion or a direct pin; the resolved graph shows "omitted for conflict" markers. The learner discovers that the same pom resolves differently in the two tools.
- **Common mistakes:** Surefire `includeTags` (silently ignored) [PDF JUnit p2–3 Q-F1]. A non-existent `mockito-inline 5.11.0` coordinate breaks resolution [PDF JUnit p7 Q-O2]. Stale plugin versions (Surefire 3.2.3; JUnit 6 needs ≥3.0.0) [PDF JUnit p3 Q-O4]. Old `spring-boot-starter` 3.4.0 called "current" [PDF Spring p7].
- **Legacy callout:** The `junit-platform-surefire-provider` was discontinued (search-snippet evidence, R:spr E). `spring-boot-starter-web` → `-webmvc` in Boot 4 [R:spr A].
- **Go deeper:** Reproducible builds, Gradle build cache and configuration cache, Maven 4 changes **(to research)**.
- **Interview angle:** "A library works in tests but throws NoSuchMethodError in prod. How do you investigate?"
- **Practice set:** Quiz (8): phases; scopes; resolution outcomes; a scenario: "two starters pull different Jackson versions". Exercises: *Resolve the lib-x conflict both ways*; *Fix the PDF's test-dependency pom*. Flashcards: phases; scopes; resolution rules.
- **Sources:** PDF JUnit p1–3, p7; PDF Spring p6–7; R:spr A, B1, B2. **NEW research: yes**: maven.apache.org "Introduction to the Build Lifecycle" and "Introduction to the Dependency Mechanism"; docs.gradle.org dependency management and conflict resolution; Spring Boot "Build Tool Plugins" reference; Maven Surefire docs (already cited in R:spr).

### 9.2 Git workflows & code review practice · C · ~25 min
- **Prereqs:** none
- **Objectives:** Compare trunk-based, GitHub flow and GitFlow. Predict commit graphs after merge, rebase and squash. Write focused commits and PRs. Give review comments that are actionable and labelled by severity. Find a regression with `git bisect`.
- **Key ideas (all to research):**
  - Branching models and when each fits; trunk-based development linked to delivery performance (DORA).
  - Merge commit vs rebase (rewrites SHAs; don't rebase shared branches) vs squash.
  - Small, single-purpose changes; commit messages that say why.
  - Review standard: approve when the change improves overall code health; label comments (e.g. "Nit:"); review speed matters (Google eng-practices). Overlaps 21.1, so keep this to the mechanics and cross-link.
  - `git bisect` is a binary search over history.
- **Worked example:** `main` = C1–C2, then C3–C4; `feature` branched at C2 with F1–F2. Merge → M(parents C4, F2). Rebase → F1', F2' on C4 (new SHAs; anyone who pulled F1 now has a divergent history). Squash → one S on main. Bisect over 64 commits takes at most 6 test runs (log₂64).
- **Interactive:** **W3** git-graph simulator. Buttons commit, branch, merge, rebase, squash, force-push, plus "teammate pulls". The SVG commit graph updates, and a warning fires on rebasing a published branch.
- **Common mistakes:** Force-pushing a shared branch. 2,000-line PRs. Review comments without severity or reasoning. Committing secrets (link 15.6).
- **Legacy callout:** `master` → `main` default branch naming (to verify per Git version).
- **Go deeper:** Stacked PRs. `git reflog` recovery. Signed commits.
- **Interview angle:** "Merge vs rebase: what does your team use and why?" "How do you review a PR you don't fully understand?"
- **Practice set:** Quiz (7): graph outcomes; bisect step counts; a scenario: "a teammate force-pushed over your commits". Exercises: *Predict the graph*; *Rewrite three review comments*. Flashcards: commands → effect; review etiquette.
- **Sources:** None in PDFs or Phase 2. **NEW research: yes**: git-scm.com *Pro Git* (branching, rebasing, bisect); trunkbaseddevelopment.com; google.github.io/eng-practices (reviewer and author guides); dora.dev capability "Trunk-based development"; conventionalcommits.org (optional).

### 9.3 Containers for Java: Docker images & layers, JVM container awareness, jlink, small runtime images · C · ~30 min
- **Prereqs:** 9.1, 5.1
- **Objectives:** Write a multi-stage Dockerfile with good layer caching. Size heap vs non-heap memory under a container limit. Build a minimal runtime with jdeps + jlink. Compare Buildpacks, Jib and Dockerfiles. Run as non-root.
- **Key ideas:**
  - Default max heap is 1/4 of physical (container) memory. Size it with `-XX:MaxRAMPercentage`. `-Xmx` equal to the container limit leaves no room for metaspace, thread stacks, code cache and direct buffers [R:jvm].
  - Since Java 11 no separate JRE ships; use jlink [PDF Java p4 O2].
  - Startup options: AOT cache vs CRaC vs native image [R:jvm] **(details to research)**.
  - Image layers and build cache; multi-stage builds; `.dockerignore` **(to research)**.
  - Spring Boot layered jars / `jarmode` extraction and `spring-boot:build-image` (Buildpacks) **(to research)**.
  - jdeps → jlink `--add-modules` custom runtime; distroless or minimal base images **(to research)**.
- **Worked example:** Container limit 2 GiB, no flags → max heap ≈ 512 MiB (25%). Set `-XX:MaxRAMPercentage=75` → ≈1.5 GiB heap, leaving ≈512 MiB for metaspace, ~200 thread stacks, code cache and direct buffers. `-Xmx2g` in the same container → native allocations push the process past 2 GiB → OOMKilled (exit 137) without a Java OutOfMemoryError. Layering: with dependencies in their own layer, a one-line code change rebuilds and pushes only the small application layer.
- **Interactive:** **W5** container-memory calculator. Inputs: container limit, MaxRAMPercentage or -Xmx, thread count × -Xss, metaspace estimate, direct memory. Output: a budget bar with a red "OOMKill risk" zone and an explanation. A secondary **W1** stepper shows the layer cache hit/miss for three Dockerfile orderings.
- **Common mistakes:** Removed flags in container start scripts (`PermSize`, CMS, `PrintGCDateStamps`) stop the JVM from starting [PDF Java p51–52 O11–O13; R:jvm]. Copying the source before the dependency manifest (cache bust). Running as root.
- **Legacy callout:** Pre-JDK 10 JVMs ignored cgroup limits (to verify exact version). PermGen flags.
- **Go deeper:** CPU limits and `availableProcessors()` → GC threads and pool sizes. CDS/AOT cache in images (link 5.3).
- **Interview angle:** "Your pod is OOMKilled but heap usage looks fine. What's going on?"
- **Practice set:** Quiz (8): heap defaults; layer ordering; jlink purpose; a scenario: "exit code 137 every few hours". Exercises: *Write a cache-friendly multi-stage Dockerfile*; *Size memory for a 1 GiB pod*. Flashcards: memory areas outside the heap; image-building options.
- **Sources:** PDF Java p4, p51–52; R:jvm (O14, MaxRAMPercentage, container mistakes). **NEW research: yes**: docs.docker.com (build cache, multi-stage builds); Spring Boot reference "Container Images" (efficient images, Buildpacks); Oracle `java` man page (MaxRAMPercentage, container support); `jlink` and `jdeps` man pages (docs.oracle.com); Jib README (GoogleContainerTools).

### 9.4 Kubernetes essentials for backend engineers: pods, deployments, services, config, probes, resources · C · ~35 min
- **Prereqs:** 9.3
- **Objectives:** Explain pods, Deployments/ReplicaSets and Services. Configure liveness, readiness and startup probes correctly for Spring Boot. Set requests and limits and predict throttling vs OOMKill. Order a graceful shutdown (preStop, SIGTERM, drain). Inject config and secrets.
- **Key ideas:**
  - Boot 4 enables liveness and readiness health groups by default. **Liveness must not check external systems.** `/livez` and `/readyz` can be exposed on the main port [R:sec A19, C].
  - Graceful shutdown has been on by default since Boot 3.4. Add a `preStop` sleep so endpoints deregister before SIGTERM. Keep `terminationGracePeriodSeconds` (default 30 s) above the shutdown phase [R:sec §C12].
  - The 12-factor items config in env, stateless processes and disposability [R:sec §C12].
  - Deployment rolling-update parameters (maxSurge/maxUnavailable), Service types, Ingress vs Gateway API **(to research)**.
  - Requests vs limits: CPU is throttled, memory is OOMKilled; HPA basics **(to research)**.
  - ConfigMap/Secret and Spring Config Data integration **(to research)**.
- **Worked example:** Probe scenario: the DB goes down for 60 s. With `readiness.include=readinessState,db`, pods leave the Service endpoints, traffic stops and they recover. With the DB in *liveness*, all 4 pods restart together (restart storm), and recovery is slower. Rollout: replicas=4, maxSurge=1, maxUnavailable=0 → at most 5 pods; each step adds 1 new pod, waits for ready, removes 1 old; 4 steps.
- **Interactive:** **W3** pod/probe simulator (R:sec visual idea). A 4-pod Deployment. Inject "DB down", "deadlock" or "slow start". Configure each probe's checks and thresholds. The timeline shows traffic routing, restarts and dropped requests. A second tab is a shutdown timeline (preStop, SIGTERM, drain, SIGKILL) with sliders.
- **Common mistakes:** A DB check in liveness. No startup probe for slow JVM starts. CPU limits that throttle JIT/GC warm-up (to research). `-Xmx` equal to the memory limit (link 9.3).
- **Legacy callout:** Boot 3.x enabled probes only when Kubernetes was detected [R:sec D5]. Ingress → Gateway API (status to research).
- **Go deeper:** PodDisruptionBudgets. Topology spread. Sidecar vs ambient mesh [R:pat §C8].
- **Interview angle:** "What happens between `kubectl delete pod` and process exit, and why do you still see 502s?" "Liveness vs readiness vs startup: what should each check?"
- **Practice set:** Quiz (9): probe semantics; rollout math; requests vs limits; a scenario: "every DB blip restarts the whole fleet". Exercises: *Write probes and a shutdown config for a Boot 4 app*; *Compute a rollout*. Flashcards: object kinds; probe rules; shutdown sequence.
- **Sources:** R:sec A16, A19, §C (Actuator probes), §C12, D5; R:pat §C8. **NEW research: yes**: kubernetes.io docs (Pods, Deployments, Services, "Configure Liveness, Readiness and Startup Probes", "Resource Management for Pods and Containers", pod termination lifecycle); Spring Boot "Deploying to Kubernetes" docs; Gateway API site (gateway-api.sigs.k8s.io).

### 9.5 CI/CD & release strategies: pipelines, blue/green, canary, feature flags, rollback · S · ~30 min
- **Prereqs:** 9.2, 9.3, 9.4
- **Objectives:** Design a pipeline that builds once and promotes one immutable artifact. Compare recreate, rolling, blue/green, canary and shadow releases by risk and cost. Separate deploy from release with feature flags. Plan rollback, including database changes. Use DORA metrics to judge delivery.
- **Key ideas:**
  - Independent deployability is the microservice benefit; monoliths also have pipelines [R:pat B Q34].
  - Blue-Green Deployment appears only in the PDF taxonomy figure, with no text [PDF DP p45].
  - The 12-factor build/release/run separation [R:sec §C12].
  - Pipeline stages, artifact immutability, promotion across environments **(to research)**.
  - Strategy definitions; canary analysis against SLOs; automatic rollback **(to research)**.
  - Feature-toggle categories (release, ops, experiment, permission) and their debt **(to research)**.
  - DB changes via expand-and-contract so rollback stays possible (link 10.11) **(to research)**.
  - DORA's four keys **(to research)**.
- **Worked example:** Traffic is 20,000 req/min with a 0.2% baseline error rate. A canary at 5% shows 3.1% errors, above a 1% gate, so it rolls back automatically after a 10-min analysis window. Exposure: 1,000 req/min × 10 min = 10,000 requests, about 310 failed. A big-bang rollout would expose all 200,000 requests in the same 10 min, about 6,200 failures. Blue/green: instant switch-back, but double capacity during the cut-over.
- **Interactive:** **W3** release simulator. Pick a strategy, inject a bad version (error rate, latency) and set the gate thresholds. Charts show users affected, time to detect and rollback time. A **W7** strategy chooser (stateful? DB schema change? capacity headroom? need real-traffic validation?).
- **Common mistakes:** Rebuilding the artifact per environment. Rollbacks blocked by a destructive migration. Long-lived release flags never removed. "Microservices enable CI/CD and monoliths don't" [PDF DP p44 Q34].
- **Legacy callout:** None.
- **Go deeper:** Progressive delivery tools (Argo Rollouts, Flagger). Supply-chain security (SBOM, signing) **(to research)**.
- **Interview angle:** "Design a zero-downtime release for a service that renames a DB column." "Canary vs blue/green: when does each fit?"
- **Practice set:** Quiz (8): strategy trade-offs; flag categories; a scenario: "a bad release is found 2 h after a migration dropped a column". Exercises: *Design a pipeline for a Boot service*; *Rollback plan with expand/contract*. Flashcards: strategies; DORA keys.
- **Sources:** PDF DP p44–45; R:pat B Q34; R:sec §C12. **NEW research: yes**: martinfowler.com bliki "BlueGreenDeployment", "CanaryRelease" and Hodgson's "Feature Toggles" article; dora.dev (four key metrics); Google SRE Workbook "Canarying Releases" (sre.google); Humble & Farley, *Continuous Delivery*; Argo Rollouts docs.

---

## Cross-cutting notes for Phase 4
- **Widget use (31 lessons).**
  - W3 Simulator is primary in 17: 6.2–6.7, 6.9–6.10, 7.3, 8.3, 8.5, 9.1–9.2, 9.4–9.5, plus secondary uses.
  - W1 Stepper: 6.8, 7.2, 7.4–7.5, 7.9, 8.2, 8.6, 9.3 (secondary).
  - W2 StateMachine: 6.1, 7.4.
  - W6 CodeCompare: 6.11, 7.1, 7.7, 8.3, 8.6.
  - W7 DecisionTree: 7.6, 7.8, 8.1, 8.4, plus secondary in 6.6, 7.9 and 9.5.
  - W5 Calculator: 9.3, plus secondary in 6.7, 6.9 and 7.3.
  - W8 TableViz: 6.4 and 7.2.
  - W4 AlgoViz is not used.
  - New W3 models this part needs: interleaving lab, lock queue, synchronizer, bounded buffer, platform/virtual, backpressure, wrapper lab, mock/spy runner, tag sandbox, context-cache counter, mutation lab, dependency resolver, git graph, pod/probe, release simulator. That is the largest build cost; consider sharing a "lanes + event log" base for 6.2/6.3/6.4/6.5/6.6.
- **PDF errors used as mistakes:** about 70 distinct Phase 1 IDs (Java F21–F60, F81–F82, O4–O18; Code B2–B4, B13, B18–B19, F6; DP Q1–Q34; JUnit Q-F1–Q-F7, Q-O1–Q-O7).
- **Open questions:**
  1. The pool-sizing formula (JCiP) is unverified (R:conc E1). Show it with an "unverified" badge, or drop it until the book is checked?
  2. Code review appears in both 9.2 and 21.1. Proposal: 9.2 covers Git mechanics and PR hygiene; 21.1 owns review content.
  3. 6.10 Reactive is S-tier and fully NEW. It needs a Reactor-version check and agreement on whether WebFlux depth belongs here or in 14.5.
  4. 8.4's prereqs (13.1, 14.2) come later in the course order. Either keep M8 before M13 with a forward link, or move 8.4 after M14.
  5. 9.4 rollout defaults (maxSurge/maxUnavailable 25%) and the CPU-limit throttling advice need primary-source confirmation before the numbers are stated.
