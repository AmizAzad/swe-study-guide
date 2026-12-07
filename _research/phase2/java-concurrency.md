# Phase 2 research: Java concurrency

Scope: the concurrency parts of `Java_29Dec25.pdf` (p11–19, 25–49, 60–67) and `Code_*.pdf` (producer-consumer p7–11, even/odd threads p13–14, CompletableFuture), checked against Phase 1 reports `phase1/Java.md` and `phase1/Code.md`.
Audience: mid-level and senior backend engineers. Teach current APIs and mark older ones as **legacy**.
Retrieval dates: sources fetched before the usage-limit stop are marked 2026-12-02. Sources fetched after the resume are marked 2026-12-03.

Method (OBS): most primary pages were downloaded with `curl` and searched as text, because WebFetch got HTTP 403 from openjdk.org (see G). Quotes are 25 words or fewer; everything else is paraphrased. Tags follow the project convention: FACT (backed by a cited source), OBS (seen directly in fetched material), ASSUME, HYPO, REC.

Release context on the retrieval date (FACT, [18][19][20]):
- **JDK 25** (Sep 2025) is the current LTS.
- **JDK 26** reached GA on 17 Mar 2026.
- **JDK 27** reached GA on 15 Sep 2026 and is the latest feature release.
- **JDK 28** has GA scheduled for 9 Mar 2027. Rampdown Phase One is 3 Dec 2026.
- "Current" therefore means JDK 25 LTS / JDK 27. Where behaviour changed after JDK 21, both versions are named.

---

## A. Time-sensitive facts

| # | Fact | Current value (as of retrieval) | Source # | Retrieved |
|---|---|---|---|---|
| A1 | Latest GA JDK | JDK 27, GA 15 Sep 2026 | [19] | 2026-12-02 |
| A2 | Current LTS | JDK 25. JDK 26 and 27 are non-LTS feature releases. (The LTS label comes from vendor support policy, not openjdk.org; ASSUME the 2-year LTS cadence, see E) | [18][19] | 2026-12-02 |
| A3 | Next release | JDK 28, GA 9 Mar 2027 (planned) | [20] | 2026-12-02 |
| A4 | `Thread.stop()` | **Removed in JDK 26.** History: deprecated in 1.2, deprecated for removal in JDK 18, always throws UOE since JDK 20. Code compiled against older JDKs now gets `NoSuchMethodError` | [5][10][4] | 2026-12-02 |
| A5 | `Thread.stop(Throwable)`, `Thread.destroy()` | Removed in JDK 11 (destroy() appears in the JDK 10 docs but not in JDK 11) | [10][4] | 2026-12-02 |
| A6 | `Thread.suspend()/resume()` (and the ThreadGroup versions) | **Removed in JDK 23.** History: deprecated 1.2, deprecated for removal in JDK 14, UOE since JDK 19/20 | [6][11][4] | 2026-12-02 |
| A7 | `Thread.countStackFrames()` | Present in the JDK 21 docs (throws UOE), absent from JDK 22 onward | [4] | 2026-12-02 |
| A8 | `Thread.getId()` | Deprecated since JDK 19. Use `threadId()` (since 19) | [3] | 2026-12-02 |
| A9 | Virtual threads | Final in **JDK 21** (JEP 444) | [12] | 2026-12-02 |
| A10 | `synchronized` pinning virtual threads | Fixed in **JDK 24** (JEP 491). `jdk.tracePinnedThreads` was removed in the same release | [13][7] | 2026-12-02 |
| A11 | Remaining pinning cases | Native methods and FFM calls that call back into Java and then block. Class loading and class-initialiser blocking are still pinned. Waiting for *another* thread's class initialiser unmounts "in most cases" from **JDK 26** | [13][5] | 2026-12-02 |
| A12 | Structured concurrency (`StructuredTaskScope`) | **Still preview in JDK 27** (7th preview, JEP 533). Preview history: JDK 21 (453), 22 (462), 23 (480), 24 (499), 25 (505), 26 (525), 27 (533). Incubator in 19/20. **JEP 543 (final, "without further change") has status Integrated for JDK 28**, which is not GA yet | [15][16][20] | 2026-12-02 |
| A13 | Scoped values (`ScopedValue`) | **Final in JDK 25** (JEP 506). `orElse(null)` is no longer allowed | [14] | 2026-12-02 |
| A14 | `ExecutorService implements AutoCloseable` | `close()` since **JDK 19** | [26] | 2026-12-02 |
| A15 | `Future.state()/resultNow()/exceptionNow()` | Since JDK 19 | [27] | 2026-12-02 |
| A16 | CompletableFuture default executor | **JDK 25 change.** Async methods with no executor always use `ForkJoinPool.commonPool()`. Before JDK 25, if common-pool parallelism was below 2, a new thread was created per task | [8][28] | 2026-12-02 |
| A17 | `ForkJoinPool implements ScheduledExecutorService`; new `submitWithTimeout` | Since JDK 25 | [8][39] | 2026-12-02 |
| A18 | `ThreadPoolExecutor.finalize()` | Removed in JDK 27 | [9] | 2026-12-02 |
| A19 | Virtual-thread scheduler monitoring | `jdk.management.VirtualThreadSchedulerMXBean` and the jcmd commands `Thread.vthread_scheduler` / `Thread.vthread_pollers` added in JDK 24 | [7] | 2026-12-02 |
| A20 | Legacy monitor implementation | `LockingMode` flag and the LM_LEGACY/LM_MONITOR modes deprecated in JDK 24. LM_LIGHTWEIGHT has been the default since JDK 23 | [7] | 2026-12-02 |
| A21 | Biased locking | Deprecated and disabled in JDK 15 (JEP 374). Made obsolete in JDK 18 (JDK-8256425). The JDK 18 part was seen only in search-result snippets, not fetched | [49] | 2026-12-02 |
| A22 | Spring Boot virtual threads | `spring.threads.virtual.enabled=true`. Needs Java 21+; Java 24+ "strongly recommended". When enabled, thread-pool properties no longer apply | [48] | 2026-12-02 |
| A23 | `ThreadMXBean.findDeadlockedThreads()` | Finds cycles of **platform threads only**. Cycles that include virtual threads are not found | [42] | 2026-12-02 |

---

## B. PDF claim verification

Verdicts: **correct / wrong / outdated / partly**. "J" = Java_29Dec25.pdf, "C" = Code PDF. The F/O/B codes refer to the Phase 1 issue IDs.

| PDF file:page | PDF says (short) | Sources say | Verdict | Trusted source & why |
|---|---|---|---|---|
| J:13–14 (O4) | Lists `suspend/resume/stop/destroy` as normal Thread API | destroy removed in JDK 11; suspend/resume removed in JDK 23; stop removed in JDK 26 | **outdated** | [5][6][4]: official release notes plus docs compared across versions |
| J:14 (O5) | `getId()` | Deprecated since 19, because it can be overridden. Use `threadId()` | **outdated** | [3] javadoc |
| J:14 (F21) | On interrupt the thread "stops… throws InterruptedException" | `interrupt()` only sets the status. A thread blocked in wait/join/sleep gets InterruptedException and the status is cleared. Interruptible channels close with `ClosedByInterruptException`. Otherwise only the flag is set, so a `while(true)` loop never stops | **wrong** | [2][3] Thread javadoc; [21] JLS §17.2.3 |
| J:14 (F22) | `isInterrupted()` = whether the *current* thread is interrupted | `isInterrupted()` is an instance method that tests *this* thread and does not clear the flag. Static `interrupted()` tests the current thread and **clears** it | **wrong** | [2] |
| J:15 (F23) | sleep, timed join/wait, parkNanos, parkUntil → WAITING | Those give **TIMED_WAITING**. WAITING comes from untimed `wait()`, `join()`, `LockSupport.park()`. BLOCKED means waiting for a monitor (including re-entering after `wait`) | **wrong** | [1] Thread.State javadoc |
| J:15 (F24) | Thread scheduler is "part of JVM" and "decides the priority" | For platform threads the JDK relies on the OS scheduler. Only virtual threads use a JDK scheduler (a ForkJoinPool). Priority is set by code (or inherited) and is capped by the thread group's maximum | **wrong** | [13] JEP 491 Motivation; [12]; [3] |
| J:15 | Priorities MIN=1, NORM=5, MAX=10 | Correct for platform threads. Virtual threads are always NORM_PRIORITY and `setPriority` is ignored | **correct** (add the VT caveat) | [3][12] |
| J:16 (F25) | Sync method vs sync block "visibility…", "methods preferred" | Lock scope is the only real difference. The modern advice (JCiP §13.4, quoted in JEP 491) is to use `synchronized` where practical and narrow the lock scope | **wrong** | [13] |
| J:16 (F26) | Static sync uses "a static variable" | Static synchronized methods use the monitor of the `Class` object | **wrong** | [13] ("synchronize on the monitor associated with the Class object") |
| J:17 | Instance lock (`this`) vs class lock (`Counter.class`) walkthrough | Consistent with monitor semantics: they are different monitors and do not exclude each other | **correct** | [13][21] §17.1 |
| J:18 (F27) | wait() outside sync → InterruptedException | Throws **IllegalMonitorStateException** if the caller does not own the monitor. Always wait in a loop (spurious wakeups) | **wrong** | [21] §17.2.1; [36] Object javadoc |
| J:18 (F28) | Deadlock tips "avoid giving locks to multiple threads", "restart your application" | The real techniques are a global lock order, `tryLock` with timeout, holding fewer locks, open calls, and detection with thread dumps or ThreadMXBean | **wrong** (explanations) | [32][42]; general practice |
| J:19 (F29) | `addShutdownHook(new MyShutdownHook())` where the hook is a Runnable | The signature is `addShutdownHook(Thread hook)`, and the hook is "an initialized but unstarted thread". `halt()` skips hooks | **wrong** | [43] Runtime javadoc |
| J:25 (F33) | `value.increment` on AtomicInteger | AtomicInteger has no `increment()`. Use `incrementAndGet()/getAndIncrement()`. LongAdder does have `increment()` | **wrong** | [37] |
| J:25 (F34) | "make all shared variables volatile" for thread safety | volatile gives visibility and ordering (a happens-before edge from write to later read) but no mutual exclusion, so `count++` is still a lost update | **wrong** | [22][21] §17.4.5; [45] |
| J:25 (F35) | Threads use a "local cache" and volatile flushes to main memory | The JSR-133 FAQ uses the same flush/invalidate wording, but the normative model is happens-before (JLS §17.4.5). JLS §17.3 shows the real cause in a concrete case: the compiler may hoist a non-volatile read out of a loop | **partly** | [21] normative; [45] informal (see D1) |
| J:25 | volatile flag for visibility; `synchronized`/`AtomicInteger` for read-modify-write | Matches the spec | **correct** | [21][22][37] |
| J:26 (O9) | `ThreadLocal<SimpleDateFormat>` per pooled thread | Legacy idiom. Oracle's virtual-threads guide calls caching costly mutable objects in ThreadLocals "fundamentally at odds" with virtual threads. Use the immutable `DateTimeFormatter` | **outdated** | [47][12] |
| J:27 (F37) | JMM = visibility/atomicity/happens-before **and** "memory areas: heap, stack, method area" | JLS ch.17 defines the JMM as actions, synchronization order and happens-before. Runtime data areas are a JVM spec topic, not the JMM | **partly** | [21] |
| J:28 (F38) | BlockingQueue implementations are lock-free/wait-free with "no synchronization overhead" | ArrayBlockingQueue uses one ReentrantLock and two Conditions. LinkedBlockingQueue uses a two-lock (putLock/takeLock) design. ConcurrentLinkedQueue is the non-blocking (Michael–Scott) one | **wrong** | [44b] OpenJDK source; [31] javadoc |
| J:28 (F39) | LinkedBlockingQueue "unbounded"; ConcurrentLinkedQueue listed as a BlockingQueue | LBQ is optionally bounded (default capacity `Integer.MAX_VALUE`). CLQ is an unbounded non-blocking `Queue`, not a `BlockingQueue` | **partly** | [31] |
| J:29,31; img p29_0, p30_4 (F40) | SynchronousQueue holds one task / single slot | "does not have any internal capacity, not even a capacity of one." Each put waits for a matching take | **wrong** | [30] SynchronousQueue javadoc |
| J:29 | CachedThreadPool: new thread if all busy, idle threads killed after 60 s | Source: `new ThreadPoolExecutor(0, Integer.MAX_VALUE, 60L, SECONDS, new SynchronousQueue())` | **correct** | [25][44] |
| J:29 (img p29_1) | `scheduleAtFixedDelay` | The method is `scheduleWithFixedDelay` | **wrong** (name) | [24] |
| J:30 (img p30_3, F41) | ScheduledThreadPool keepAlive 60 s, max `Integer.MAX_VALUE`, "more threads created if required" | The constructor passes `Integer.MAX_VALUE` and a 10 ms keep-alive, but the pool acts as a fixed-size pool of corePoolSize threads with an unbounded DelayedWorkQueue, so max has no useful effect | **wrong** (keep-alive, growth) | [24] javadoc; [44] source `DEFAULT_KEEPALIVE_MILLIS = 10L` |
| J:30 (img p30_4) | Fixed/Single pools use an unbounded LBQ, so they never grow past core | Matches TPE queuing rules and the factory source | **correct** | [23][25][44] |
| J:30 (img p30_4) | Custom pool with ArrayBlockingQueue: when the queue is full, a new thread is added up to max | Matches TPE rules: below core, add a thread; at core or above, queue; if the queue is full, add a thread up to max, else reject | **correct** | [23] |
| J:30 | Core threads never die unless `allowCoreThreadTimeOut(true)` | Correct (and keepAlive must be non-zero) | **correct** | [23] |
| J:30 (F42) | `allowCoreThreadTimeOut` "determines whether core pool size can be reduced or increased" | It only lets idle *core threads* time out | **wrong** | [23] |
| J:31 (img p31_1) | Four rejection policies; CallerRuns gives feedback/back-pressure | Matches the javadoc. AbortPolicy is the default | **correct** | [23] |
| J:31 (img p31_0) | Tasks are also rejected after shutdown | Correct | **correct** | [23] |
| J:32 (F43) | `shutdownNow()` "will complete all the tasks that the threads are running" | Best-effort stop of running tasks (typically by interrupt). Returns the queued tasks that never started. Does not wait | **wrong** | [26] |
| J:48 (img p48_0) | shutdown runs queued tasks; shutdownNow returns queued tasks and *attempts* to stop running ones | Matches the javadoc | **correct** | [26] |
| J:30–33 (O10) | Lifecycle shown only as shutdown/awaitTermination | Since JDK 19 `close()` (try-with-resources) does shutdown, waits, and turns an interrupt into shutdownNow | **outdated** (incomplete) | [26] |
| J:33 (F44) | `future.cancel()` | Signature is `cancel(boolean mayInterruptIfRunning)`. The return value doesn't prove the task is cancelled; check `isCancelled()` | **wrong** | [27] |
| J:33 (imgs) | `get()` blocks; in a loop the first unfinished future blocks the rest | Correct. Mention `ExecutorCompletionService`, `invokeAll`, or CF `allOf` | **correct** | [27] |
| J:33–34 (F45) | isDone polling loop: "main thread will not be blocked" | True but a busy-wait. Use callbacks (CF), a completion service, or a timed `get` | **partly** | [27][28] |
| J:34 (F46) | `CompletableFuture<String> f = executor.submit(...)` | `submit` returns `Future`. Use `CompletableFuture.supplyAsync(supplier, executor)` | **wrong** | [26][28] |
| J:34 (img p34_1) | Future limits: can't be completed manually, chained, combined, no exception handling | Matches what CF adds: `complete`, `then*`, `thenCombine/allOf`, `exceptionally/handle` | **correct** | [28] |
| J:35 (F47) | `thenApply` = "single thread"; `thenApplyAsync` = "concurrent (multiple threads)" | Non-async stages run on whichever thread completes the previous stage, or on the caller that attaches the stage. Async variants submit to an executor. A chain still runs sequentially | **partly** | [28] |
| J:35 (F48) | With a custom executor, pool must grow from 3 to 4 threads for 4 stages | Sequential stages never need distinct threads | **wrong** | [28] |
| J:35 | Thread dumps with `jstack` / `kill -3` | Still valid for platform threads (ASSUME: not re-fetched). JEP 444 adds `jcmd <pid> Thread.dump_to_file -format=json`, which includes virtual threads | **correct** (incomplete) | [12] |
| J:36 (F49, F50) | ThreadMXBean "runs in the background and checks for deadlocks"; `ManageFactory` | It runs only when called, and the javadoc says it "might be an expensive operation". It sees **platform threads only**. The class is `ManagementFactory` | **wrong** | [42] |
| J:36 (F51) | "every thread you create will have an OS thread" | Not true since JDK 21. Virtual threads use M:N scheduling onto a few carrier OS threads | **outdated** | [12] |
| J:36 (F52) | "Java Conditions class… more efficient" | `Condition` is an interface. Its value is multiple wait-sets per lock (e.g. notFull/notEmpty) | **partly** | [35][13] |
| J:37 (F53) | `newCondition()` is "not used" | It is the only way to get a Condition from a Lock | **wrong** | [32][35] |
| J:36–37 | `lock()` + `try/finally unlock()`; hold count; reentrancy; fair lock; barging; tryLock(timeout) | Correct. Fair locks can be "often much slower", and untimed `tryLock()` ignores fairness | **correct** | [32] |
| J:38 (p38_0, p38_2) | RW lock: many readers OR one writer; code unlocks without try/finally | Rule correct. Code unsafe (no finally). Missing: no read→write upgrade; write→read downgrade allowed; non-fair mode may postpone readers or writers indefinitely | **partly** | [33] |
| J:38–39 | Interrupts are cooperative; `interrupted()` clears, `isInterrupted()` doesn't | Correct (this is the better of the two PDF sections) | **correct** | [2] |
| J:39 (F55) | InterruptedException lets "the main thread know the task thread has returned" | It is thrown *in the interrupted thread* by blocking methods, and the status is cleared | **wrong** | [2][21] §17.2.3 |
| J:39 (F56) | `if (isInterrupted()) { // resetting the status` | `isInterrupted()` does not reset the flag | **wrong** | [2] |
| J:39–40 | Semaphore acquire/release/tryAcquire; fairness = FIFO | Correct. Also: no ownership (any thread can release), and untimed `tryAcquire()` ignores fairness | **correct** | [38] |
| J:40 (F57) | `IntStream.of(1000).forEach(... execute ...)` | One-element stream, so only one task runs. Use `IntStream.range(0, 1000)` | **wrong** | (Java semantics; Phase 1 RUN/TRACE) |
| J:41 (F58) | Work stealing: "steal work from other threads that are idle" | It's the other way round: idle workers steal from busy workers' queues | **wrong** | [39] |
| J:41 (F59) | JLS: int writes atomic, "not long, double" | JLS §17.7: non-volatile long/double may be split into two 32-bit writes. Volatile long/double and all references are atomic | **partly** | [21] §17.7 |
| J:41 (img p41_1) | Calls the split 64-bit write "word tearing" | JLS uses "word tearing" (§17.6) for a different problem: updates to adjacent fields or array elements interfering. The long/double issue is "non-atomic treatment" (§17.7) | **partly** (terminology) | [21] |
| J:42 (F60) | Data race "not an issue in Java (mostly)" | JLS defines a data race as conflicting accesses not ordered by happens-before. Racy programs get only weak guarantees (stale, reordered or "out of order" values) | **wrong** | [21] §17.4.5 |
| J:42 (imgs) | `putIfAbsent` is atomic; `containsKey`+`put` is a check-then-act race; `count++` is read-modify-write | Correct. CHM's `computeIfAbsent` and friends run "atomically" | **correct** | [29] |
| J:48–49 | Stop a task with a volatile/AtomicBoolean flag; blocking JDBC/HTTP needs library timeouts | Matches the Thread javadoc advice (flag plus interrupt). Non-interruptible blocking needs its own timeouts | **correct** | [2][21] §17.3 |
| J:60–61 | CHM: segments before Java 8 → per-bin CAS + `synchronized` from Java 8; lock-free reads | Source: the first node goes into an empty bin by CAS; other updates lock the bin's first node with `synchronized`; `get` doesn't lock. JDK 7 docs describe an "internally partitioned" table sized by concurrencyLevel (16) | **correct** | [44] source; [29]; [29b] JDK 7 doc |
| J:64 | CopyOnWriteArrayList iterator is a snapshot and never throws CME | Correct. Each write copies the array, so it suits read-mostly lists | **correct** | [40] |
| J:64–67 (O16) | Virtual threads with no version and no pinning/ThreadLocal/no-pooling caveats | Final in JDK 21. Pinning on `synchronized` fixed in JDK 24. "Never be pooled". Use thread locals "only after careful consideration" | **outdated** (incomplete) | [12][13] |
| J:65 (O17) | "Ideal for Structured Concurrency (Java 21+)" | StructuredTaskScope is preview in JDK 21–27 and needs `--enable-preview`. Finalisation is targeted to JDK 28 (Mar 2027) | **outdated** | [15][16][20] |
| J:66 (F81) | `Thread.startVirtualThread(...)` in main with no join | Virtual threads are always daemon, so the JVM can exit before the task prints. Use `join()` or an executor in try-with-resources | **wrong** | [3][12] |
| J:66 (F82) | 10k platform threads "would crash or freeze the JVM" | JEP 444: 10,000 platform threads "might crash, depending on the machine and operating system". The PDF states this too strongly | **partly** | [12] |
| J:67 (O18) | `@Bean Executor taskExecutor()` is the out-of-the-box way to use VTs in Spring Boot | Boot's documented switch is `spring.threads.virtual.enabled=true` (Java 21+, 24+ recommended) | **outdated** | [48] |
| C:7 (15a, B19) | Producer/consumer guards `wait()` with `if`; swallows InterruptedException | Object/Condition docs: always wait in a loop (spurious wakeups). Swallowing an interrupt loses the cancellation signal; restore it with `Thread.currentThread().interrupt()` | **wrong** | [36][35][2] |
| C:8–11 (15b/15c, B18) | `static int count` guarded by a per-instance lock/monitor | Different instances hold different monitors, so the static state races. Guard it with one shared lock or make it an instance field | **wrong** | [21] §17.1 |
| C:10–11 (15c) | `notify()` with possibly several producers/consumers | Works for exactly 1 producer + 1 consumer. With more, notify can wake a thread of the same kind and stall. Use `notifyAll()` or two Conditions | **partly** | [36][35] |
| C:13 (B2) | Java 7 even/odd: shared `count` read outside the lock, `wait()` not in a loop | Data race on `count` (no happens-before). Phase 1 runs printed 11 or hung | **wrong** | [21] §17.4.5; Phase 1 RUN |
| C:13–14 (B3) | `newFixedThreadPool(2)` never shut down; claims alternation | The default thread factory creates **non-daemon** threads, so the JVM doesn't exit. `join()` per item makes the code sequential, so there is no alternation guarantee | **wrong** | [23] ("non-daemon status"); [26] |
| C:14 (B4) | `CompletableFuture.runAsync` ×2 + `Thread.sleep(1000)`; "printed alternately" | Common-pool workers are daemon threads (hence the sleep). Which task wins the lock first is not defined; `wait()` not in a loop | **wrong** | [39] ("Thread.isDaemon() set true"); [28][36] |
| C:14 (F6) | "Even and Odd numbers are printed alternately by 2 separate threads" | Not guaranteed by either program | **wrong** | as above |

**Verdict counts (73 rows, counted with a script over the table):** correct 20 · wrong 34 · outdated 8 · partly 11. (The J:29 method-name row counts as wrong.)

---

## C. Gap content per subtopic

### C1. Threads: lifecycle, states, interrupts, legacy methods

**Key facts**
- Six states, given by `Thread.getState()`. They are JVM states and "do not reflect any operating system thread states" [1].
  - NEW and TERMINATED are self-explanatory.
  - RUNNABLE includes a thread waiting for the OS, e.g. for a CPU [1].
  - BLOCKED means waiting to enter a monitor, or to re-enter one after `wait` [1].
  - WAITING comes from untimed `Object.wait`, `Thread.join`, `LockSupport.park` [1].
  - TIMED_WAITING comes from `sleep` and from the timed `wait`, `join`, `parkNanos` and `parkUntil` [1].
- A thread waiting on `ReentrantLock.lock()` shows WAITING (it parks), not BLOCKED. Only monitors give BLOCKED. (Inference from [1], since j.u.c locks use `LockSupport.park` [44]; OBS.)
- Interrupt semantics [2][3]:
  - A thread blocked in wait/join/sleep: the status is cleared and it gets InterruptedException.
  - Blocked on an InterruptibleChannel: the channel is closed and it gets `ClosedByInterruptException`, with the status set.
  - Blocked in a Selector: returns immediately, status set.
  - Otherwise: only the status is set.
- `interrupted()` (static) tests the current thread and clears the status. `isInterrupted()` tests any thread and leaves the status alone [2].
- `Thread.sleep` and `yield` have **no synchronization semantics**. A non-volatile `done` flag polled around `sleep` may be read only once by the compiler, so the loop never ends [21 §17.3].
- `sleep` does not release monitors [21 §17.3]. `wait` releases the waited-on monitor and re-acquires it before returning [21 §17.2].
- Legacy, now removed: `stop()` in JDK 26, `suspend/resume` in JDK 23, `stop(Throwable)` and `destroy()` in JDK 11, `countStackFrames` in JDK 22 [4][5][6][10]. Reasons [4]:
  - stop unlocked every monitor the thread held, so damaged objects became visible to other threads.
  - suspend was deadlock-prone: the suspended thread kept its locks.
  - The replacement is a flag checked by the thread, plus `interrupt()` for long waits.
- Virtual threads [3][12]:
  - Always daemon; `setDaemon(false)` throws IllegalArgumentException.
  - Fixed NORM_PRIORITY.
  - No name by default.
- Platform-thread priority is capped by the thread group's maximum. The javadoc promises nothing about scheduling effect (OBS [3]).

**Worked example idea.** Use a state-machine stepper (visual V6). The correct cancellation idiom:
```java
// Cooperative cancellation: exit on interrupt, or restore the flag if you can't rethrow
while (!Thread.currentThread().isInterrupted()) {
    try {
        Task t = queue.take();   // blocking, interruptible
        t.run();
    } catch (InterruptedException e) {
        Thread.currentThread().interrupt();   // restore the status for callers
        break;
    }
}
```
**Common mistakes**
- Swallowing InterruptedException.
- Calling `interrupted()` when you meant `isInterrupted()`.
- Expecting `interrupt()` to stop CPU-bound code.
- Expecting JDBC or socket reads (non-NIO) to respond to interrupts.

**Senior interview angles**
- Why was `stop()` unsafe, and why removed rather than fixed?
- Why does `ReentrantLock` waiting show WAITING but `synchronized` waiting shows BLOCKED?
- How does cancellation work across an executor (`Future.cancel(true)` → interrupt)?
- What happens to existing jars that call `Thread.stop` on JDK 26 (`NoSuchMethodError`)?

### C2. Java Memory Model

**Key facts**
- Happens-before (hb) [21 §17.4.5]:
  - If hb(x, y), then x is visible to and ordered before y.
  - Sources of hb: program order within a thread, synchronizes-with edges, and transitivity.
  - Derived rules:
    - unlock → every subsequent lock of the same monitor
    - volatile write → every subsequent read of the same field
    - `start()` → the actions of the started thread
    - a thread's actions → a successful `join()` on it
    - default initialization → everything else
- A **data race** is two conflicting accesses (at least one a write) that are not ordered by hb [21].
- j.u.c extends hb [22]:
  - Putting an item into a concurrent collection hb-precedes the later access or removal.
  - Submitting to an Executor hb-precedes the task's execution.
  - A Future's computation hb-precedes the return of `get()`.
  - Release methods (unlock, release, countDown) hb-precede the matching acquire methods.
  - The two sides of an Exchanger exchange, and the barrier action of CyclicBarrier/Phaser, are ordered the same way.
- volatile: each access "acts like half a synchronization". **Both threads must use the same volatile variable** for the edge to exist [45]. Volatile does not give mutual exclusion [22].
- final fields [21 §17.5]:
  - If the reference to an object is published only after its constructor finishes, other threads see the correctly initialized final fields, and objects reachable through them at least that up to date.
  - So never let `this` escape during construction.
- 64-bit values [21 §17.7]: non-volatile long/double writes may be split into two 32-bit halves. Volatile long/double and all reference reads/writes are atomic.
- §17.6 "word tearing" is a separate guarantee: adjacent array elements or fields never interfere [21].
- Double-checked locking [45]:
  - Broken without `volatile`: the reference write can be reordered with the constructor's writes, so readers can see a partly built object.
  - Works with `volatile` under the Java 5+ memory model.
  - The FAQ recommends the holder idiom instead.
- Safe-publication options (REC, from [21][22][45]): static initializer (holder idiom), a volatile field, a final field of a properly constructed object, a lock, or a concurrent collection / executor hand-off.
- VarHandle access modes, weakest to strongest: Plain, Opaque, Release/Acquire, Volatile [46]. The `java.util.concurrent.atomic` package notes that some older field-updater APIs should give way to VarHandle [37].

**Code sketch**
```java
// Lazy singleton, preferred: holder idiom (class init gives safe publication)
final class Config {
    private Config() {}
    private static final class Holder { static final Config INSTANCE = new Config(); }
    static Config get() { return Holder.INSTANCE; }
}
// If you must use DCL: the field MUST be volatile; read it into a local once
private static volatile Config instance;
static Config get() {
    Config c = instance;
    if (c == null) {
        synchronized (Config.class) {
            c = instance;
            if (c == null) instance = c = new Config();
        }
    }
    return c;
}
```
**Common mistakes**
- "volatile makes it thread-safe".
- Volatile writer and reader using different variables.
- Publishing `this` from a constructor, e.g. by registering a listener.
- Assuming `sleep` refreshes values.

**Senior interview angles**
- Explain DCL failure in terms of hb, not CPU caches.
- Why is `String` safe even when its reference is shared through a data race (final fields, §17.5-2)?
- Volatile vs AtomicX vs VarHandle acquire/release: when is the weaker mode enough?

### C3. Locks: synchronized, ReentrantLock, ReadWriteLock, StampedLock, Condition, atomics

**Key facts**
- `synchronized`:
  - Monitor-based and reentrant [21 §17.1].
  - Released automatically on normal or abrupt exit [21].
  - A static method locks the `Class` object [13].
  - JEP 491 (JDK 24) and JCiP §13.4: prefer `synchronized` where practical; use j.u.c locks when you need more flexibility [13].
- `ReentrantLock` [32]:
  - Same semantics as a monitor, plus tryLock, timed and interruptible acquisition, fairness, multiple Conditions, and introspection.
  - Up to 2,147,483,647 recursive holds.
  - Fair mode "may display lower overall throughput (… often much slower)".
  - Untimed `tryLock()` ignores fairness (barging).
- `ReentrantReadWriteLock` [33]:
  - No preference for readers or writers in non-fair mode, which can postpone some threads indefinitely.
  - Fair mode is roughly arrival order.
  - **Downgrade** (write → read) is allowed; **upgrade** (read → write) is not possible.
  - Only the write lock supports a Condition.
- `StampedLock` [34]:
  - Three modes: write, read, optimistic read (`tryOptimisticRead` + `validate`).
  - **Not reentrant.**
  - No ownership: it can be released from another thread.
  - Doesn't implement `Lock`; use the `asReadLock()` / `asWriteLock()` views when you need one.
  - Stamps may recycle after about a year.
  - Optimistic sections may read inconsistent values and must validate before using them.
- `Condition` [35]: wait in a loop because spurious wakeups are allowed. One lock can have several wait-sets.
- Atomics and adders [37]:
  - CAS-based (`compareAndSet`).
  - `LongAdder` keeps a dynamic set of cells. It is better than AtomicLong under high contention for statistics and counters, and costs more memory.
  - `sum()` is not an atomic snapshot (OBS: the javadoc says it is "combined across the variables").
  - Idiom: `map.computeIfAbsent(k, x -> new LongAdder()).increment()` [29].
- HotSpot internals:
  - Biased locking disabled in JDK 15 and obsolete in JDK 18 [49].
  - Lightweight locking has been the default monitor mode since JDK 23. The legacy modes were deprecated in JDK 24 [7].
  - Interview answers that mention "biased → thin → fat lock inflation" describe pre-JDK 15 behaviour and should be labelled **legacy**.

**Trade-off table to build**

| Need | Use |
|---|---|
| Simple critical section | `synchronized` |
| Timeout, interruptible lock, fairness, several conditions | `ReentrantLock` |
| Read-mostly data with long reads | `ReentrantReadWriteLock` |
| Very hot read path, short reads | `StampedLock` optimistic read |
| Single counter | `AtomicLong` |
| High-contention statistic | `LongAdder` |

**Deadlock, livelock, starvation**
- Deadlock is a cycle of lock waits.
- Fixes: global lock ordering (e.g. by id), `tryLock(timeout)` and back off, fewer locks held together, never calling alien methods while holding a lock.
- Detection: thread dumps, or `ThreadMXBean.findDeadlockedThreads()`. That method covers monitors and ownable synchronizers but **platform threads only**, and the javadoc warns it "might be an expensive operation" [42].
- Livelock: threads keep backing off in step. Add random jitter.
- Starvation: non-fair locks [32][33] or long lock holds. (General knowledge; the definitions were not fetched.)

**Code sketch: ordered locking for a transfer**
```java
void transfer(Account a, Account b, long amt) {
    Account first = a.id() < b.id() ? a : b, second = first == a ? b : a;
    first.lock().lock();
    try {
        second.lock().lock();
        try { a.debit(amt); b.credit(amt); }
        finally { second.lock().unlock(); }
    } finally { first.lock().unlock(); }
}
```
**Senior interview angles**
- Why can't an RW lock upgrade? (Two readers trying to upgrade would deadlock.)
- When does StampedLock beat an RW lock, and why is it dangerous (no reentrancy, validation)?
- After JDK 24, is there still a reason to swap `synchronized` for ReentrantLock for virtual threads? (No; choose by features [13].)

### C4. java.util.concurrent collections and synchronizers

**Key facts**
- `BlockingQueue` family:
  - ArrayBlockingQueue: bounded, array-backed, one lock and two Conditions, optional fairness [31][44b].
  - LinkedBlockingQueue: optionally bounded (default `Integer.MAX_VALUE`), two-lock queue [31][44b].
  - PriorityBlockingQueue: unbounded, priority-ordered.
  - DelayQueue: elements become available after a delay.
  - **SynchronousQueue: zero capacity.** It's a hand-off; `peek` and iteration see nothing [30].
  - LinkedTransferQueue: `transfer` waits for a consumer.
  - The last three have javadoc pages in the download set; only names and roles are summarised here (ASSUME: details not re-read).
- `ConcurrentLinkedQueue`: unbounded, **non-blocking** (Michael & Scott algorithm). It is not a BlockingQueue [31].
- `ConcurrentHashMap` (Java 8+) [29][44]:
  - Lazily initialised power-of-two table.
  - Inserting into an empty bin uses a CAS. Other updates `synchronized` on the bin's first node.
  - A bin becomes a tree (TreeBin) at 8 nodes, but only once the table has at least 64 slots; it reverts at 6.
  - Resizing places ForwardingNodes, and other threads help transfer.
  - The size is kept with CounterCells, a LongAdder-like scheme.
  - Reads don't lock. Iterators are weakly consistent and never throw CME.
  - `size`/`isEmpty` are only estimates under concurrent updates. Use `mappingCount()` for a long count.
  - No null keys or values.
  - `compute*` and `merge` run atomically, so keep the function short: other updates may block while it runs.
  - The `concurrencyLevel` constructor argument is kept only as a sizing hint for compatibility; a `Segment` class survives only for serialization [44].
- `CopyOnWriteArrayList`: every write copies the array. Snapshot iterators. Good when traversals vastly outnumber writes [40].
- Synchronizers [38]:
  - `CountDownLatch` is one-shot: "the count cannot be reset".
  - `CyclicBarrier` is reusable, has an optional barrier action, and can break (`BrokenBarrierException`).
  - `Phaser` is a reusable barrier with dynamic registration (`register`, `arriveAndDeregister`, `arriveAndAwaitAdvance`, `onAdvance`) and tiering.
  - `Semaphore` holds permits, has no ownership, and offers optional fairness. Its untimed `tryAcquire` ignores fairness.
  - `Exchanger` pairs two threads to swap objects, a "bidirectional form of a SynchronousQueue".

**Worked example idea.** Rewrite Code PDF producer-consumer 15a/15b as a `BlockingQueue` version (`put`/`take`, a poison pill, an executor in try-with-resources). Then show even/odd printing with two `Semaphore`s. Both are deterministic.
```java
Semaphore odd = new Semaphore(1), even = new Semaphore(0);
try (var ex = Executors.newVirtualThreadPerTaskExecutor()) {
    ex.submit(() -> { for (int i = 1; i <= 9; i += 2) { odd.acquire(); System.out.println(i); even.release(); } return null; });
    ex.submit(() -> { for (int i = 2; i <= 10; i += 2) { even.acquire(); System.out.println(i); odd.release(); } return null; });
}   // close() waits for both tasks
```
**Common mistakes**
- Check-then-act on CHM; use `putIfAbsent`, `computeIfAbsent` or `merge`.
- Using `size()` for control flow.
- Expecting a CountDownLatch to reset.
- Treating SynchronousQueue as a one-slot buffer.

**Senior interview angles**
- Why does CHM forbid null? (`get` returning null would be ambiguous, and you can't check `containsKey` atomically.) Note: this reason is from Lea's mailing-list comments as remembered; it was not fetched (see E).
- How does a CHM resize proceed without stopping the world?
- When would you choose LinkedTransferQueue?

### C5. Executors, thread pools, ForkJoinPool, CompletableFuture

**Key facts (ThreadPoolExecutor rules) [23]**
- Submission algorithm:
  1. With fewer than core threads running, add a thread, even if others are idle.
  2. Otherwise queue the task.
  3. If the queue refuses it, add a thread up to max.
  4. Otherwise reject.
- Queue strategies:
  - Direct hand-off with SynchronousQueue needs an unbounded max and risks unbounded thread growth.
  - Unbounded LBQ means max is never used and the queue can grow without bound.
  - A bounded ABQ is safer but needs tuning.
- Threads start lazily unless you call `prestartCoreThread` / `prestartAllCoreThreads`.
- Threads beyond core die after keepAlive. `allowCoreThreadTimeOut` applies the timeout to core threads too.
- Default thread factory: same group, NORM_PRIORITY, **non-daemon**.
- Rejection policies:
  - Abort (default): throws RejectedExecutionException.
  - CallerRuns: back-pressure.
  - Discard: drops silently.
  - DiscardOldest: "rarely acceptable".
- Hooks: `beforeExecute`, `afterExecute`, `terminated`.

**Factory methods (source [44])**

| Factory | Construction | Notes |
|---|---|---|
| `newFixedThreadPool(n)` | TPE(n, n, 0, LBQ unbounded) | Queue can grow without bound |
| `newCachedThreadPool()` | TPE(0, MAX, 60 s, SynchronousQueue) | Thread count can grow without bound |
| `newSingleThreadExecutor()` | Can't be reconfigured | |
| `newScheduledThreadPool(n)` | STPE: fixed n threads, DelayedWorkQueue, 10 ms keep-alive | Corrects the PDF |
| `newWorkStealingPool()` | ForkJoinPool | No ordering guarantee |
| `newVirtualThreadPerTaskExecutor()` | One new virtual thread per task, unbounded [25] | |

- REC for production: build the `ThreadPoolExecutor` explicitly with a bounded queue, a named ThreadFactory, a deliberate rejection policy and metrics. Or, for blocking I/O work, use virtual threads plus a Semaphore.

**Lifecycle [26]**
- `shutdown()`: orderly; no new tasks; does not wait.
- `shutdownNow()`: best-effort interrupt of running tasks; returns the tasks that never started.
- `awaitTermination`.
- `close()` (JDK 19): shutdown + wait. If interrupted it calls shutdownNow, keeps waiting, and re-asserts the interrupt.

**Future [27]**
- `cancel(mayInterruptIfRunning)`: a task that hasn't started will never run. `true` interrupts a running task if the thread is known.
- `state()`, `resultNow()`, `exceptionNow()` were added in JDK 19.

**ForkJoinPool [39]**
- Work stealing: idle workers take tasks from other workers' queues.
- Workers are daemon threads.
- Common-pool parallelism defaults to `availableProcessors() - 1` (minimum 1) [44]. It can be set with `java.util.concurrent.ForkJoinPool.common.parallelism`, which the javadoc now discourages in favour of `setParallelism`.
- No compensation for blocking I/O unless the task uses `ManagedBlocker`.
- Since JDK 25 it implements `ScheduledExecutorService` and adds `submitWithTimeout` [8].
- Parallel streams run on the common pool [12] (JEP 444 notes the common pool is LIFO, while the VT scheduler is a separate FIFO ForkJoinPool).

**CompletableFuture [28]**
- Non-async dependents run on the completing thread or on the caller that attaches them.
- `*Async` with no executor uses the common pool. Since JDK 25 that is always true; before, parallelism < 2 meant a new thread per task [8].
- `cancel(true)`: "this value has no effect", because interrupts are not used to control processing. Cancelling completes the future with CancellationException; dependents fail with CompletionException.
- Exceptions travel down the chain wrapped in CompletionException. Recover with `exceptionally` / `handle` / `whenComplete`, plus `exceptionallyCompose` and `exceptionallyAsync`.
- Timeouts: `orTimeout`, `completeOnTimeout`.
- Combining: `thenCombine`, `allOf`, `anyOf`, `thenCompose`.

**Code sketch: corrected Java.md p34 and Code.md p13–14**
```java
try (ExecutorService io = Executors.newVirtualThreadPerTaskExecutor()) {
    CompletableFuture<User>  u = CompletableFuture.supplyAsync(() -> userClient.get(id), io);
    CompletableFuture<Order> o = CompletableFuture.supplyAsync(() -> orderClient.get(id), io);
    Response r = u.thenCombine(o, Response::new)
                  .orTimeout(2, TimeUnit.SECONDS)
                  .exceptionally(ex -> Response.fallback(ex))   // ex is usually a CompletionException
                  .join();
}
```
**Common mistakes**
- Blocking I/O on the common pool, which starves parallel streams and other CF users.
- Losing exceptions in `thenAccept` with no handler.
- Expecting `cancel(true)` to interrupt a CF.
- Unbounded queues hiding overload.
- Forgetting to shut down a pool, which keeps the JVM alive (Code.md B3).

**Senior interview angles**
- Walk through `execute()` for core=10, max=100, queue=ABQ(300) when the 411th task arrives (rejected).
- Why does CachedThreadPool use SynchronousQueue?
- Sizing for CPU-bound vs I/O-bound work (see E for the formula).
- Why might `thenApply` run on the caller thread?
- How do you propagate MDC or tracing context into CF stages?

### C6. Virtual threads, structured concurrency, scoped values, ThreadLocal

**Virtual threads (JEP 444, JDK 21) [12]**
- Model:
  - M:N scheduling.
  - The scheduler is a work-stealing ForkJoinPool in **FIFO** mode, separate from the common pool.
  - Default parallelism equals the number of available processors. Tune with `jdk.virtualThreadScheduler.parallelism` / `maxPoolSize`.
  - Stacks live on the heap as stack chunks and are not GC roots.
- "Not faster threads". They add scale (throughput, per Little's Law), not speed. They don't help CPU-bound work.
- **"Never be pooled."** Limit concurrency with a `Semaphore` instead [12][47].
- `Thread.getAllStackTraces()` returns platform threads only. Use `jcmd <pid> Thread.dump_to_file -format=json` [12].
- JFR event `jdk.VirtualThreadPinned` (enabled, 20 ms threshold) [12].

**Pinning**
- JDK 21–23: pinned inside `synchronized` and in native/FFM code [12].
- JDK 24+ (JEP 491): `synchronized`, contended monitor entry and `Object.wait()` all unmount [13].
- Still pinned [13][5]:
  - native or FFM frames that call back into Java and then block;
  - blocking during class loading;
  - blocking inside a class initialiser.
- Waiting for *another* thread's class initialiser no longer pins in most cases (JDK 26).
- Some blocking operations, e.g. many filesystem calls, capture the carrier. The scheduler compensates by temporarily adding carriers [12].

**ThreadLocal pitfalls**
- Unconstrained mutability, unbounded lifetime (leaks across pooled tasks if you forget `remove()`), and expensive inheritance [14].
- Caching costly objects per thread is pointless when every task gets a new virtual thread [47][12].
- Diagnostics: `-Djdk.traceVirtualThreadLocals=true` [12].

**Scoped values (final in JDK 25) [14]**
- Usage: `ScopedValue.where(KEY, v).run(...)` or `.call(...)`.
- Immutable, with a bounded lifetime.
- Inherited by StructuredTaskScope subtasks, but not by plain ForkJoinPool tasks.
- `isBound()` checks for a binding; `orElse(null)` is rejected.

**Structured concurrency [15][16]**
- `StructuredTaskScope.open()` + `fork` + `join` in try-with-resources.
- If one subtask fails, the others are cancelled (interrupted). Interrupting the owner cancels the subtasks.
- Thread dumps show the parent–child tree.
- `Joiner` policies:
  - `allSuccessfulOrThrow`
  - `anySuccessfulOrThrow`
  - `allUntil(predicate)`
  - custom joiners
- JDK 27 change: a third type parameter for the exception `join` throws; failures default to `ExecutionException`.
- Preview through JDK 27; final in JDK 28 (Mar 2027) per JEP 543.
```java
// JDK 25–27 need --enable-preview; the JDK 28 API is final (JEP 543)
Response handle() throws ExecutionException, InterruptedException {
    try (var scope = StructuredTaskScope.open()) {
        Subtask<String>  user  = scope.fork(() -> findUser());
        Subtask<Integer> order = scope.fork(() -> fetchOrder());
        scope.join();                          // throws if any subtask failed; siblings cancelled
        return new Response(user.get(), order.get());
    }
}
```
**Common mistakes**
- Pooling virtual threads.
- Using a fixed pool size to limit DB access instead of the connection pool or a semaphore.
- Assuming `findDeadlockedThreads` sees virtual threads [42].
- Running CPU-heavy work on virtual threads.
- Leaving ThreadLocals in pooled platform threads (security leak).
- Assuming VTs are non-daemon (Java.md p66).

**Senior interview angles**
- Explain mount/unmount and why `synchronized` pinned before JDK 24 (the monitor was owned by the carrier) [13].
- After JEP 491, should you replace ReentrantLock with synchronized? (No need either way [13].)
- How does Little's Law justify virtual threads?
- When is reactive or CF still preferable (back-pressure, streaming)? That last point is opinion, see E.

---

## D. Conflicts

| # | Topic | View 1 | View 2 | Trusted & why |
|---|---|---|---|---|
| D1 | Mental model for volatile | JSR-133 FAQ [45]: volatile writes are "flushed out of the cache to main memory" and reads invalidate the cache. The PDF's p25 diagrams use the same model | JLS ch.17 [21] defines visibility only by happens-before; Lea's memory-order notes [46] use access modes. Phase 1 F35 calls the cache model a simplification | **JLS** is normative. The FAQ is a 2004 explainer that its own authors partly revised ("Redacted -- volatiles are cheap on most platforms"). Teach hb and show the cache picture only as an intuition. PDF verdict: partly |
| D2 | Is DCL acceptable? | JSR-133 FAQ [45]: with volatile it works, but "there's still no good reason to use" it; use the holder idiom | Design_Patterns PDF p2 (per Phase 1) teaches DCL + volatile as the singleton answer | Both are technically correct. Teach the holder idiom (or an enum) as the default, and DCL + volatile as "correct but unnecessary" |
| D3 | synchronized vs ReentrantLock for virtual threads | JEP 444 [12] (JDK 21): replace frequently-run `synchronized` blocks that guard I/O with ReentrantLock | JEP 491 [13] (JDK 24): no longer needed; choose on features | Version-dependent. Trust JEP 491 for JDK 24+, and keep the JEP 444 advice only as a note for JDK 21–23 |
| D4 | CompletableFuture default executor | JDK 21–24 javadoc [28]: a new thread per task when common-pool parallelism < 2 | JDK 25+ javadoc and release notes [8][28]: always the common pool | Version-dependent. Current = always the common pool |
| D5 | ScheduledThreadPool maximum size | PDF table p30_3: max = Integer.MAX_VALUE | STPE javadoc [24]: it acts as a fixed-size pool, so max has no effect | Both are literally true (the constructor does pass MAX_VALUE [44]). The javadoc gives the behaviour, so trust [24] for teaching |
| D6 | shutdownNow | PDF p32 text: completes running tasks | PDF p48 image and the javadoc [26]: attempts to stop them | Trust [26]; PDF p32 is wrong |
| D7 | 10k platform threads | PDF p66: "would crash or freeze" | JEP 444 [12]: "might crash, depending on the machine and operating system" | Trust [12]: the outcome depends on the environment |
| D8 | Structured concurrency status | PDF p65: available "Java 21+" | JEPs [15][16]: preview in 21–27, final in 28 | Trust the JEPs |
| D9 | What "word tearing" means | PDF p41 image: a 64-bit split read/write | JLS §17.6 vs §17.7 [21] | Trust the JLS. The PDF uses a common informal meaning, but the spec term differs |

---

## E. Uncertain items (not fully verified; mark them in the page)

1. **UNVERIFIED (book not fetched): pool-sizing formula** `threads = cores × (1 + wait/compute)` (PDF p29). From memory, JCiP §8.2 gives `N_threads = N_cpu × U_cpu × (1 + W/C)`. The PDF version drops target utilisation U. Rate the PDF claim **partly** until checked against the book. With virtual threads the formula matters less for I/O-bound work (A9, C6).
2. **UNVERIFIED: platform thread stack "1–2 MB" vs virtual thread "few KB"** (PDF p65–66). JEP 444 [12] says only that VT stacks are heap chunks that grow and shrink. Platform stack size comes from `-Xss` and depends on the platform (ASSUME ~1 MB default on 64-bit Linux/Windows; not fetched).
3. **UNVERIFIED: `jstack` / `kill -3`** still work for platform-thread dumps. Not re-fetched; ASSUME true. `jcmd Thread.print` / `Thread.dump_to_file` are the documented modern tools [12].
4. **UNVERIFIED: why CHM bans null.** Usually attributed to Doug Lea's mailing-list comments (ambiguity in concurrent use). Not fetched.
5. **UNVERIFIED: the HashMap concurrent-resize infinite loop is a Java ≤7 problem** (PDF p61, Phase 1 F77). Belongs to the Data Structures cluster; not checked here.
6. **UNVERIFIED: Spring's `TransactioncontextHolder`** (PDF p26, F36). Spring cluster; not checked here.
7. **UNVERIFIED (search snippets only): biased locking obsolete in JDK 18** [49]. JEP 374 (JDK 15) was fetched; the JDK 18 obsoletion was seen only in search results (hotspot-dev "Obsolete Biased Locking in JDK 18"). bugs.openjdk.org returned 403.
8. **ASSUME: LTS labels.** openjdk.org does not label LTS releases. "JDK 25 = current LTS" relies on vendor policy (Oracle's 2-year cadence: 17, 21, 25), which was not fetched in this pass.
9. **Source version caveat:** the OpenJDK source [44] is GitHub `master` on 2026-12-02/03 (JDK 28 development). The constants quoted (10 ms STPE keep-alive, CHM thresholds, LBQ/ABQ locks, common-pool `ncpu-1`) match the JDK 27 javadoc behaviour, but a later change to master could in theory differ from JDK 27.
10. **Opinion, not sourced:** "reactive/CF is still preferable for back-pressure and streaming" (C6 interview angle). Present it as a discussion point.
11. **Not separately fetched:** JEPs 453/462/480/499/505/525 (structured concurrency previews) were downloaded but read only through the History sections of JEP 533/543. Version numbers come from those sections.

---

## F. Sources

1. Enum Thread.State (Java SE 25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.State.html — retrieved 2026-12-02 — official
2. Class Thread (Java SE 25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.html — retrieved 2026-12-02 — official
3. Class Thread (Java SE 27) — Oracle — https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/lang/Thread.html — retrieved 2026-12-02 — official
4. Class Thread across versions (JDK 10, 11, 17, 19, 20, 21, 22, 23, 24, 26) — Oracle — https://docs.oracle.com/javase/10/docs/api/java/lang/Thread.html and https://docs.oracle.com/en/java/javase/{11,17,19,20,21,22,23,24,26}/docs/api/java.base/java/lang/Thread.html — retrieved 2026-12-02 — official
5. JDK 26 Release Notes — Oracle — https://www.oracle.com/java/technologies/javase/26-relnote-issues.html — retrieved 2026-12-02 — official
6. JDK 23 Release Notes — Oracle — https://www.oracle.com/java/technologies/javase/23-relnote-issues.html — retrieved 2026-12-02 — official
7. JDK 24 Release Notes — Oracle — https://www.oracle.com/java/technologies/javase/24-relnote-issues.html — retrieved 2026-12-02 — official
8. JDK 25 Release Notes — Oracle — https://www.oracle.com/java/technologies/javase/25-relnote-issues.html — retrieved 2026-12-02 — official
9. JDK 27 Release Notes — Oracle — https://www.oracle.com/java/technologies/javase/27-relnote-issues.html — retrieved 2026-12-02 — official
10. "RFR: 8368226: Remove Thread.stop" (A. Bateman) — OpenJDK security-dev mailing list — https://mail.openjdk.org/pipermail/security-dev/2025-September/048251.html — retrieved 2026-12-02 — primary
11. "Integrated: 8320532: Remove Thread/ThreadGroup suspend/resume" — OpenJDK core-libs-dev mailing list — https://mail.openjdk.org/pipermail/core-libs-dev/2023-December/116550.html — retrieved 2026-12-02 — primary
12. JEP 444: Virtual Threads — OpenJDK — https://openjdk.org/jeps/444 — retrieved 2026-12-02 — primary
13. JEP 491: Synchronize Virtual Threads without Pinning — OpenJDK — https://openjdk.org/jeps/491 — retrieved 2026-12-02 — primary
14. JEP 506: Scoped Values — OpenJDK — https://openjdk.org/jeps/506 — retrieved 2026-12-02 — primary
15. JEP 533: Structured Concurrency (Seventh Preview) — OpenJDK — https://openjdk.org/jeps/533 — retrieved 2026-12-02 — primary
16. JEP 543: Structured Concurrency — OpenJDK — https://openjdk.org/jeps/543 — retrieved 2026-12-02 — primary
17. (unused number, kept so later references stay stable)
18. JDK 26 project page — OpenJDK — https://openjdk.org/projects/jdk/26/ — retrieved 2026-12-02 — primary
19. JDK 27 project page — OpenJDK — https://openjdk.org/projects/jdk/27/ — retrieved 2026-12-02 — primary
20. JDK 28 project page — OpenJDK — https://openjdk.org/projects/jdk/28/ — retrieved 2026-12-02 — primary
21. JLS SE 27, Chapter 17 "Threads and Locks" — Oracle — https://docs.oracle.com/javase/specs/jls/se27/html/jls-17.html — retrieved 2026-12-02 — primary (spec)
22. Package java.util.concurrent, "Memory Consistency Properties" (Java SE 27) — Oracle — https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/package-summary.html — retrieved 2026-12-02 — official
23. Class ThreadPoolExecutor (Java SE 27) — Oracle — …/java/util/concurrent/ThreadPoolExecutor.html — retrieved 2026-12-02 — official
24. Class ScheduledThreadPoolExecutor (Java SE 27) — Oracle — …/java/util/concurrent/ScheduledThreadPoolExecutor.html — retrieved 2026-12-02 — official
25. Class Executors (Java SE 27) — Oracle — …/java/util/concurrent/Executors.html — retrieved 2026-12-02 — official
26. Interface ExecutorService (Java SE 27) — Oracle — …/java/util/concurrent/ExecutorService.html — retrieved 2026-12-02 — official
27. Interface Future (Java SE 27) — Oracle — …/java/util/concurrent/Future.html — retrieved 2026-12-02 — official
28. Class CompletableFuture (Java SE 27; compared with 21, 24, 25) — Oracle — https://docs.oracle.com/en/java/javase/{27,25,24,21}/docs/api/java.base/java/util/concurrent/CompletableFuture.html — retrieved 2026-12-02 — official
29. Class ConcurrentHashMap (Java SE 27) — Oracle — …/java/util/concurrent/ConcurrentHashMap.html — retrieved 2026-12-02 — official
29b. Class ConcurrentHashMap (Java SE 7) — Oracle — https://docs.oracle.com/javase/7/docs/api/java/util/concurrent/ConcurrentHashMap.html — retrieved 2026-12-03 — official (legacy)
30. Class SynchronousQueue (Java SE 27) — Oracle — …/java/util/concurrent/SynchronousQueue.html — retrieved 2026-12-02 — official
31. LinkedBlockingQueue / ArrayBlockingQueue / ConcurrentLinkedQueue / BlockingQueue / LinkedTransferQueue / DelayQueue / PriorityBlockingQueue (Java SE 27) — Oracle — …/java/util/concurrent/<Class>.html — retrieved 2026-12-02 — official
32. Class ReentrantLock (Java SE 27) — Oracle — …/java/util/concurrent/locks/ReentrantLock.html — retrieved 2026-12-02 — official
33. Class ReentrantReadWriteLock (Java SE 27) — Oracle — …/locks/ReentrantReadWriteLock.html — retrieved 2026-12-02 — official
34. Class StampedLock (Java SE 27) — Oracle — …/locks/StampedLock.html — retrieved 2026-12-02 — official
35. Interface Condition (Java SE 27) — Oracle — …/locks/Condition.html — retrieved 2026-12-02 — official
36. Class Object (Java SE 27), wait/notify — Oracle — https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/lang/Object.html — retrieved 2026-12-02 — official
37. Class LongAdder and package java.util.concurrent.atomic (Java SE 27) — Oracle — …/java/util/concurrent/atomic/LongAdder.html, …/atomic/package-summary.html — retrieved 2026-12-02 — official
38. CountDownLatch / CyclicBarrier / Phaser / Exchanger / Semaphore (Java SE 27) — Oracle — …/java/util/concurrent/<Class>.html — retrieved 2026-12-02 — official
39. Class ForkJoinPool (Java SE 27; compared with 21, 25) — Oracle — https://docs.oracle.com/en/java/javase/{27,25,21}/docs/api/java.base/java/util/concurrent/ForkJoinPool.html — retrieved 2026-12-02 — official
40. Class CopyOnWriteArrayList (Java SE 27) — Oracle — …/java/util/concurrent/CopyOnWriteArrayList.html — retrieved 2026-12-02 — official
41. ThreadLocal, ScopedValue, StructuredTaskScope (Java SE 27) — Oracle — https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/lang/ThreadLocal.html, …/java/lang/ScopedValue.html, …/java/util/concurrent/StructuredTaskScope.html — retrieved 2026-12-02 — official
42. Interface ThreadMXBean (Java SE 27) — Oracle — https://docs.oracle.com/en/java/javase/27/docs/api/java.management/java/lang/management/ThreadMXBean.html — retrieved 2026-12-02 — official
43. Class Runtime (Java SE 27) — Oracle — https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/lang/Runtime.html — retrieved 2026-12-02 — official
44. OpenJDK source, master: ScheduledThreadPoolExecutor.java, Executors.java, ConcurrentHashMap.java, CompletableFuture.java, ForkJoinPool.java — GitHub openjdk/jdk — https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/concurrent/<File>.java — retrieved 2026-12-02 — primary (implementation)
44b. OpenJDK source, master: ArrayBlockingQueue.java, LinkedBlockingQueue.java — GitHub openjdk/jdk — same path pattern — retrieved 2026-12-03 — primary (implementation)
45. JSR 133 (Java Memory Model) FAQ — J. Manson & B. Goetz (Univ. of Maryland, W. Pugh's JMM pages) — https://www.cs.umd.edu/~pugh/java/memoryModel/jsr-133-faq.html — retrieved 2026-12-02 — primary (spec-lead FAQ, 2004)
46. "Using JDK 9 Memory Order Modes" — Doug Lea — https://gee.cs.oswego.edu/dl/html/j9mm.html — retrieved 2026-12-02 — primary (author of j.u.c)
47. Java SE 25 Core Libraries guide, "Virtual Threads" — Oracle — https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html — retrieved 2026-12-02 — official
48. Spring Boot reference, "SpringApplication" → Virtual threads — Spring/Broadcom — https://docs.spring.io/spring-boot/reference/features/spring-application.html — retrieved 2026-12-02 — official (framework)
49. JEP 374: Deprecate and Disable Biased Locking — OpenJDK — https://openjdk.org/jeps/374 — retrieved 2026-12-02 — primary; plus search-result listing for "8256425: Obsolete Biased Locking in JDK 18", https://mail.openjdk.org/pipermail/hotspot-dev/2021-June/053070.html — seen in search results only, not fetched — secondary evidence
50. Goetz et al., *Java Concurrency in Practice* (Addison-Wesley, 2006) — book — not fetched; cited only through JEP 491's quotation of §13.4 — book

(`…` = https://docs.oracle.com/en/java/javase/27/docs/api/java.base)

---

## G. Fetch failures

| URL | Tool | Error | Recovery |
|---|---|---|---|
| https://openjdk.org/jeps/491 | WebFetch | HTTP 403 Forbidden | Downloaded with curl (HTTP 200) |
| https://openjdk.org/jeps/444 | WebFetch | HTTP 403 Forbidden | Downloaded with curl (HTTP 200) |
| https://openjdk.org/jeps/8320532 | curl | HTTP 404 (wrong URL: a bug ID, not a JEP) | Used the Oracle JDK 23 release notes [6] and the mailing list [11] |
| https://bugs.openjdk.org/browse/JDK-8368370 | curl | HTTP 403 | Used the Oracle JDK 26 release notes [5] and the mailing list [10] |
| https://bugs.openjdk.org/browse/JDK-8320708 | curl | HTTP 403 | Used [6][11] |
| https://mail.openjdk.org/pipermail/security-dev/2025-September/048341.html | WebFetch | HTTP 403 | Fetched sibling message 048251 with curl [10] |
| https://mail.openjdk.org/pipermail/core-libs-dev/2023-December/116550.html | WebFetch | HTTP 403 | Same URL fetched with curl (HTTP 200) [11] |
| https://jdk.java.net/26/release-notes | curl | HTTP 404 | Used the Oracle JDK 26 release notes [5] |
| https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/lang/management/ThreadMXBean.html | curl | HTTP 302 (wrong module path) | Correct module java.management [42] |
| JDK-8256425 (biased locking obsoletion) | — | Not fetched (bugs.openjdk.org blocks automated clients) | Search-result evidence only; flagged in E7 |
| Java Concurrency in Practice | — | Not available online | Cited only through JEP 491; formula flagged in E1 |
