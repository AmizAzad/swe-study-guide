# Inventory: Java_29Dec25.pdf (76 pages)

Phase 1, read-only inventory. Source text: `scratchpad/text/Java_29Dec25.txt` (3,901 lines, all read). Images: 60 files `scratchpad/img/Java_p*.{png,jpg}` (all viewed).
Tags: FACT = checked in the source; OBS = observed in the source; ASSUME / HYPO = my inference. Anything marked **verify in Phase 2** comes from my own knowledge and has not been researched yet.

---

## 1. One-line description

A long collection of Java interview-prep notes. It covers core language topics (keywords, exceptions, strings, OOP, static/inner classes), a large concurrency section (threads, synchronization, executors, CompletableFuture, locks, interrupts, ForkJoin, races), GC and JVM memory, Java 8 lambdas/streams/Optional, generics, classloaders, collections trivia, virtual threads and Java 17 features. It ends with off-topic sections on async microservice messaging and network protocols (OSI, TCP/IP). The writing is a mix of the author's own notes, text that reads as AI-generated, and screenshots from video lectures.

---

## 2. Topic index (every page covered)

| Pages | Topic | Subtopics |
|---|---|---|
| 1–2 | Finalization & GC calls | `final` keyword; `finally` block; `finalize()`; `System.gc()` vs `Runtime.getRuntime().gc()`; `-XX:+DisableExplicitGC` |
| 2–3 | Exception handling | Checked vs unchecked vs Error; Throwable hierarchy (image p2); try/catch/finally rules, catch ordering; `throws` vs `throw`; propagation; overriding rules for exceptions; custom `MyException` |
| 3–4 | OOP trivia | Why Java isn't 100% OO (primitives, static, default methods); why there are no pointers |
| 4 | JIT / compilation pipeline | JIT, profile-guided/adaptive optimisation; `source → javac → bytecode → JRE [interpreter + JIT] → machine code` |
| 4–8 | Strings | Why String is immutable (security, thread-safety, classloader, pool); literal vs `new`; String Constant Pool; why String is `final`; comparison (`equals`, `==`, `compareTo`); concatenation options; substring/split/replace/valueOf/parseInt; `StringTokenizer`; `StringBuffer` (capacity 16, growth formula); `StringBuilder`; 2 comparison tables |
| 5 | Thread safety (intro) | Definition; ways to get it (sync, immutability, concurrent structures); benefits/challenges |
| 5–6 | Immutable class | 6 rules; `Person`/`Address` example with defensive copies; String/wrappers are immutable; CharSequence |
| 8 | Legacy classes | Definition; Vector, Stack, Hashtable, Properties, Dictionary |
| 8–10 | `static` keyword & nested classes | Static variable/method/block (example); static nested class; inner class types (member, local, anonymous, static nested); outer/nested rules |
| 10–11 | `main`, `this`, `super` | Why `main` is static; running without `main` (≤ Java 6); uses of `this`/`super`; implicit `super()` |
| 11 | Inheritance & polymorphism | Static methods can't be overridden (hiding); inheritance types (single, multilevel, hierarchical, multiple/hybrid via interfaces); aggregation (HAS-A); overloading vs overriding table |
| 11–13 | Multithreading basics | Pros/cons; multitasking: multiprocessing vs multithreading table; context switching/TCB; creating threads (`extends Thread`, `implements Runnable`); `join()`; join vs synchronized |
| 13–15 | Thread API | `start/run/sleep/currentThread/join/priority/name/getId/isAlive/yield/suspend/resume/stop/destroy/daemon/interrupt/isInterrupted/interrupted/getState/notify/notifyAll`; interrupt example; isInterrupted vs interrupted |
| 15 | Thread lifecycle & scheduling | States (NEW…TERMINATED); WAITING triggers; scheduler (time-slicing, preemptive); priorities 1/5/10 |
| 15–17 | Synchronization | Mutual exclusion and cooperation; producer-consumer and reader-writer patterns named; sync method vs sync block; static synchronization; instance vs class lock walkthrough (`Counter`) |
| 17–18 | Inter-thread communication | Shared variables, semaphores, mutexes, condition variables, message passing; `wait/notify/notifyAll`; wait vs sleep table |
| 18 | Deadlock (1st time) | Definition; avoidance guidelines; remedies |
| 18–19 | Shutdown hooks | `Runtime.addShutdownHook` |
| 19–20 | Up/down-casting | Upcasting example; downcasting example and reasons |
| 20–22 | Serialization | Serializable, ObjectOutput/InputStream; Employee example (serialize/deserialize); adding a field with and without `serialVersionUID`; InvalidClassException; transient; compatibility rules |
| 22–23 | Garbage collectors | Serial, Parallel, CMS, G1, ZGC, Shenandoah, Epsilon; selection guide + "when to use" table |
| 23–25 | JVM memory | Heap/non-heap; Young (Eden, S0/S1), promotion/tenuring; Old gen; Metaspace; Code Cache; Direct memory |
| 25 | `volatile` & atomics | Visibility problem (cache diagrams p25); `volatile`; read-modify-write problem; `synchronized` vs `AtomicInteger`; incrementAndGet/getAndIncrement/compareAndSet |
| 25–26 | ThreadLocal | Per-thread copy; SimpleDateFormat example; per-request context diagram; usage tips; Spring context holders |
| 26–27 | Concurrency vs parallelism | Definitions; tools for each |
| 27 | Java Memory Model | Visibility, atomicity, happens-before, synchronization, memory areas, rules |
| 27–28 | BlockingQueue (1st time) | Definition; ArrayBQ, LinkedBQ, PriorityBQ, ConcurrentLinkedQueue |
| 28–33 | ExecutorService | Pool types: Fixed (diagram), Cached (diagram), Scheduled (diagram), SingleThread (diagram); ideal pool size + formula; ThreadPoolExecutor constructor/params (tables); core/max/keepAlive; queue types (table); BlockingQueue (2nd time); SynchronousQueue; rejection handlers and policies (table); custom handler; lifecycle methods (shutdown/shutdownNow/awaitTermination); Callable & Future (diagrams); get with timeout, cancel, isDone |
| 33–35 | CompletableFuture | Why (limits of Future, slides); runAsync / supplyAsync; thenApply/Accept/Run and the Async variants; chaining example with thread output |
| 35–36 | Deadlocks (2nd time) | Thread dumps (`jstack`, `kill -3`); ThreadMXBean detection; avoidance with lock timeouts and global lock ordering (diagrams); "each Java thread = OS thread" |
| 36 | Condition | await/signal/signalAll |
| 36–38 | ReentrantLock & ReadWriteLock | lock/unlock in finally, hold count, reentrancy, fairness / barging, tryLock, tryLock(timeout); ReentrantReadWriteLock usage; fairness scenario |
| 38–39 | Interrupts | Cooperative cancellation; isInterrupted vs interrupted; InterruptedException; blocking methods |
| 39–40 | Semaphore | Concept; acquire/release example; methods table |
| 40–41 | ForkJoinPool | Divide-and-conquer, per-thread deques, work stealing (diagrams), use cases |
| 41–42 | Data races & race conditions | Definitions; word tearing on long/double; check-then-act (CHM putIfAbsent) and read-modify-write (diagrams) |
| 42–48 | Java 8 functional & streams | Lambdas (Comparator sort); functional interfaces: Consumer, Predicate, Supplier, Function, BiPredicate, BiFunction, BiConsumer + summary table; sorting lists/maps with streams; map vs flatMap; Optional; map-reduce/reduce examples; parallel streams; exception handling in lambdas (checked/unchecked wrappers); skip/limit; method references |
| 48–49 | Stopping / timing out threads | No forced kill; interrupts vs volatile/AtomicBoolean flags; shutdown vs shutdownNow (table); blocking IO caveat; conditional timeouts |
| 49–51 | Generics | Bounded type params (`T extends Number & Serializable`); generic methods; type inference; subtyping; wildcards (unbounded/upper/lower) + usage guidance |
| 51–52 | JVM startup switches | 24 flags (-Xms, -Xmx, -Xss, PermSize, CMS, PrintGC*, HeapDump…) |
| 52 | Optimistic locking (DB) | Read/modify/validate/commit phases; pros/cons; vs pessimistic |
| 53–55 | Classloaders | Bootstrap, Platform, Extension (≤8), Application, Custom (example); hierarchy; parent-first delegation; 2 summary tables |
| 55–56 | Diamond problem | Class-wins rule; explicit override with `X.super.m()` |
| 56 | Exceptions (more) | Exception chaining; Exception vs Error table |
| 56–57 | Cloning | Cloning through an abstract base class (Animal/Dog) |
| 57–58 | Comparison tables | Singleton vs Immutable; shallow vs deep copy |
| 58–59 | Comparable vs Comparator | Table + Student example |
| 59 | Autoboxing/unboxing | Definitions & examples |
| 59–60 | Association / Aggregation / Composition | Definitions, examples, UML notation, table |
| 60 | equals/hashCode contract | Rules and consequences |
| 60–61 | HashMap vs ConcurrentHashMap | Table; why HashMap fails concurrently; segment locking (pre-8) → node-level CAS/sync (8+); lock-free reads |
| 61–62 | IS-A vs HAS-A | Definitions, table |
| 62 | Loops vs streams; interface default/static methods | Comparison table; why Java 8 added default/static methods |
| 62–64 | Fail-fast vs fail-safe iterators | modCount; examples; iterator.remove; CopyOnWriteArrayList; weakly consistent CHM; table |
| 64–67 | Virtual threads | What/why; features; 3 ways to create; 10k-thread example; table vs platform threads; when (not) to use; Spring Boot bean |
| 67–68 | Async microservice communication | Point-to-point queues; pub/sub; technologies; benefits table |
| 68–73 | Java 17 features | Sealed classes (final / non-sealed); pattern matching for switch (preview); records + compact constructor; text blocks; instanceof patterns; ZGC improvements; Shenandoah (table image only); always-strict floating point |
| 73–76 | Network protocols | Communication, security and management protocols; OSI 7 layers; protocols per layer; layered tasks (diagram p75); TCP/IP Internet model; client-server protocols (HTTP, FTP, SMTP/IMAP/POP3, WebSocket); P2P (WebRTC) |

Every page from 1 to 76 is covered above. Page boundaries often fall mid-section; the ranges overlap where a section ends and another starts on the same page.

---

## 3. Artifacts

### 3a. Images (60 total). All viewed. "Adds info?" = whether the image holds information that the text does not.

Most concurrency images (p25–p49) look like screenshots of video lectures. Some still show player UI, e.g. p36_2 shows a progress bar "8:37 / 10:56 • Avoid" and p37_0 shows "5:54 / 13:16 • Lock Core". **For the web page, redraw these instead of embedding them** (quality and third-party copyright; ASSUME the source is a YouTube concurrency series).

| Image | Page | Kind | What it shows | Adds info? |
|---|---|---|---|---|
| p2_0 | 2 | Diagram | Throwable hierarchy: Exception → IOException, SQLException, ClassNotFoundException, RuntimeException → {ArithmeticException, NullPointerException, NumberFormatException, IndexOutOfBoundsException → {ArrayIndexOutOfBounds, StringIndexOutOfBounds}}; Error ("**Lrror**" typo in image) → StackOverflowError, VirtualMachineError, OutOfMemoryError | Yes. The text says "tree diagram" but has no tree. Redraw it (fix the typo, and note that OOME/SOE are subclasses of VirtualMachineError) |
| p25_0 | 25 | Diagram | thread-1 on core 1 and thread-2 on core 2, each with a local cache over a shared cache. thread-1 sets flag=false, which is **flushed** to shared; thread-2 **refreshes** flag=false | Yes, shows the flush/refresh mental model for volatile |
| p25_1 | 25 | Diagram | Same layout, non-volatile case: thread-1 local flag=false while shared and thread-2 still hold true | Yes (the stale-value case) |
| p26_0 | 26 | Diagram | Three options: "1 object per task = too much memory" / "1 object per thread (df)" / "Global object: no locks = not thread-safe, locks = slow" | Yes, the reason ThreadLocal exists |
| p26_1 | 26 | Diagram | Web server: each request thread runs service-1 → 2 → 3 → 4; services read `ThreadLocal<User>` ("return thread-specific user", "no synchronization required") | Yes (per-request context use case) |
| p28_0 | 28 | Table | Pool sizing (transcribed below) | Partly (adds the considerations) |
| p28_1 | 28 | Diagram | FixedThreadPool: main thread loops `service.execute(new Task())` 100× into a blocking queue; threads t0..t9 loop "fetch next task from queue, execute it" | Yes, the core visual for thread pools |
| p29_0 | 29 | Diagram | CachedThreadPool: synchronous queue "(can hold only 1 task)"; "if all threads busy, create a new thread"; "Life cycle: idle 60 s → kill thread" | Partly. Repeats the text, including the "1 task" error |
| p29_1 | 29 | Diagram | ScheduledThreadPool: delay queue; `schedule / scheduleAtFixedRate / scheduleAtFixedDelay` [sic, the real method is scheduleWithFixedDelay]; "Life Cycle: more threads are created if required" | Partly; contains a questionable claim (see §4) |
| p29_2 | 29 | Slide | "Other factors": other apps on the CPU; other executors in the same JVM; threads are heavyweight (1–2 MB), can't create thousands; switching overhead; data locality (L1/L2 flushed on switch) | Yes |
| p30_0 | 30 | Diagram | Pool size bands: core pool size (initial) → current pool size (threads added/removed by pool type and keepAlive) → max pool size | Yes |
| p30_1 | 30 | Diagram | SingleThreadExecutor: one thread t0; "Life Cycle: recreates thread if killed because of the task" | Little |
| p30_2 | 30 | Table | ThreadPoolExecutor params (transcribed below) | Yes, covers threadFactory and handler, which the text omits |
| p30_3 | 30 | Table | Params per pool type (transcribed below) | Yes |
| p30_4 | 30 | Table | Queue type per pool (transcribed below) | Yes |
| p31_0 | 31 | Diagram | Rejection: blocking queue full + all threads busy + max pool size = 10 → "reject the task"; "also rejected if pool is shutdown" | Little |
| p31_1 | 31 | Table | Rejection policies (transcribed below) | Yes. The text names only CallerRunsPolicy |
| p31_2 | 31 | Diagram | SynchronousQueue: producer `put` → slot → consumer `take` | Little |
| p33_0 | 33 | Diagram | Future: main thread `Future f = service.submit(new Task())` gets a placeholder; `f.get()` puts main in **blocked**; worker sets value 3; main becomes **runnable** | Yes |
| p33_1 | 33 | Diagram | Same, without the get: placeholder filled "once result is ready" | Yes |
| p33_2 | 33 | Diagram | Loop submitting 4 tasks: placeholders [ , ,3,5]; `f.get()` on the first blocks although 3 and 5 are ready | Yes. This is the "careful with loops" figure the text refers to |
| p34_0 | 34 | Slide | "What is CompletableFuture": non-blocking async; notifies on completion/failure | Little |
| p34_1 | 34 | Slide | "Why CompletableFuture?" Limits of Future: 1) can't be manually completed, 2) can't chain, 3) can't combine, 4) no proper exception handling | Yes. Note that the notes never show combining (thenCombine/allOf) or exception handling (exceptionally/handle) |
| p34_2 | 34 | Slide | runAsync vs supplyAsync signatures (Runnable[, Executor]) → CF<Void>; Supplier<T>[, Executor] → CF<T> | No (repeats text) |
| p36_0 | 36 | Diagram | Deadlock: Thread 1 holds A and waits for B; Thread 2 holds B and waits for A | Yes |
| p36_1 | 36 | Slide | Deadlock bullets: occurs when threads wait on each other's locks; hard to detect; detect with thread dumps; consistent lock ordering; lock timeouts | No |
| p36_2 | 36 | Diagram | Global ordering: both threads take A first; T1 gets A+B and releases; T2 then takes A+B (video player UI visible) | Yes |
| p37_0 | 37 | Code | `synchronized(this){…}` mapped to `lock.lock()` / `lock.unlock()`; `accessConcurrently()` starts t1..t4; notes: "Locks are explicit; lock/unlock in any scope and any order; tryLock and tryLock(timeout)" | Yes (code transcribed below) |
| p37_1 | 37 | Code | ReentrantLock lock/try/finally unlock + 4 threads | Yes |
| p37_2 | 37 | Code | lock() twice, getHoldCount(), unlock() twice | Yes |
| p37_3 | 37 | Code | Recursive accessResource re-locking; "getHeldCount will increase based on number of recursions" | Yes |
| p38_0 | 38 | Slide | "ReadLock and WriteLock … only 1 allowed at a time: either ReadLock (n threads) OR WriteLock (1 thread), never both" | Partly |
| p38_1 | 38 | Code | tryLock() pattern | Yes |
| p38_2 | 38 | Code | ReentrantReadWriteLock readLock/writeLock usage + 4 threads | Yes |
| p39_0 | 39 | Slide | "Why ask politely?" Abrupt stop leaves inconsistent state (data integrity, open connections, half operations); thread gets a chance to clean up | Yes |
| p39_1 | 39 | Code | Loop that does `if (Thread.interrupted()) throw new InterruptedException();` ("read and reset status") | Yes. Better than the text snippet |
| p39_2 | 39 | Diagram | Thread 1 starts a task on Thread 2; Thread 2 waits on a lock/IO/condition/sleep; Thread 1 calls `interrupt()` [stop waiting]; InterruptedException goes back | Yes |
| p40_0 | 40 | Diagram | Many arrows → semaphore → 3 arrows → "Any resource": "Restrict/manage the use of limited resources" | Little |
| p40_1 | 40 | Table | Semaphore methods (transcribed below) | Yes |
| p41_0 | 41 | Diagram | ForkJoinPool: common queue for externally submitted tasks, feeding per-thread deques (thread 0, thread 1) | Yes |
| p41_1 | 41 | Diagram | Word tearing: thread-1 writes x (2×32 bits) while thread-2 reads; "could read corrupt value (new 32 bits + old 32 bits)" | Yes |
| p41_2 | 41 | Diagram | Work stealing: thread 1 pulls from its own deque; thread 0 (thief, empty deque) steals | Yes |
| p41_3 | 41 | Diagram | thread-1 writes x=3 and thread-2 writes x=7 to main memory: "JLS mandates atomic writes of ints" | Little |
| p42_0 | 42 | Code | CHM `loanedBooks.putIfAbsent("book1","user3")` / `("book1","user7")`: "atomic guaranteed by ConcurrentHashMap" | Yes (the text refers to it) |
| p42_1 | 42 | Diagram | Timeline: both threads pass `!containsKey("book1")`, then both `put`; book ends up set for user7 ✗ | Yes |
| p42_2 | 42 | Diagram | thread-1 and thread-2 each run `lock { instruction 1; instruction 2 … }` serially | Little |
| p42_3 | 42 | Code | CHM containsKey-then-put in thread-1 / thread-3: "still 2 different operations (not atomic)" | Yes |
| p42_4 | 42 | Code | `int count = 0; count = count + 1` in two threads; 1. read 2. update 3. write | Yes |
| p42_5 | 42 | Diagram | Lost update timeline: both read 0, both set 1 ✗ | Yes |
| p45_0 | 45 | Table | map() vs flatMap() (transcribed below) | Yes. The text has only a "map() and flatMap():" heading |
| p46_0 | 46 | Slide | `T reduce(T identity, BinaryOperator<T> accumulator)`; identity = initial value; accumulator combines two values; `Stream.of(2,4,6,9,1,3,7).reduce(0,(a,b)->a+b)` | Yes. Explains reduce, which the text doesn't |
| p46_1 | 46 | Slide | Map-Reduce: map = transform, reduce = aggregate to a single value; example sum of [2,4,6,9,1,3,7] | Yes |
| p47_0 | 47 | Diagram | Sequential stream: all work on core 1, cores 2–4 idle. Parallel: work spread over 4 cores | Yes |
| p47_1 | 47 | Slide | Parallel streams (Java 8) use multiple cores; split into streams processed in parallel and combined; order of execution not under our control | Yes |
| p48_0 | 48 | Table | shutdown() vs shutdownNow() (transcribed below) | Yes. **Contradicts** the text on p32 |
| p49_0 | 49 | Code | Stopping a task with `AtomicBoolean keepRunning` + `stop()` | Yes |
| p49_1 | 49 | Code | Same with `volatile boolean keepRunning`: "Same will work for ThreadPool" | Yes |
| p49_2 | 49 | Code | Loop stuck in `jdbc.storedProcedureCall()` / `httpClient.request()`: "Need to rely on JDBC and HTTP library timeouts" | Yes |
| p73_0 | 73 | Table | ZGC vs Shenandoah (Java 17) (transcribed below) | Yes. It is the only content under the "Shenandoah GC Improvements" heading |
| p75_0 | 75 | Diagram | Layers 1–3 on two hosts: vertical "inter-layer communication" and horizontal "peer layer" arrows | Little |

#### Transcribed image tables

**p28_0: Ideal pool size**
| Task Type | Ideal pool size | Considerations |
|---|---|---|
| CPU intensive | CPU core count | How many other applications (or other executors/threads) are running on the same CPU. |
| IO intensive | High | Exact number depends on rate of task submissions and average task wait time. Too many threads will increase memory consumption too. |

**p30_2: ThreadPoolExecutor parameters**
| Parameter | Type | Meaning |
|---|---|---|
| corePoolSize | int | Minimum/Base size of the pool |
| maxPoolSize | int | Maximum size of the pool |
| keepAliveTime + unit | long | Time to keep an idle thread alive (after which it is killed) |
| workQueue | BlockingQueue | Queue to store the tasks from which threads fetch them |
| threadFactory | ThreadFactory | The factory to use to create new threads |
| handler | RejectedExecutionHandler | Callback to use when tasks submitted are rejected |

**p30_3: Parameters per factory pool** (handwritten "N/A" next to Fixed keepAlive)
| Parameter | FixedThreadPool | CachedThreadPool | ScheduledThreadPool | SingleThreaded |
|---|---|---|---|---|
| corePoolSize | constructor-arg | 0 | constructor-arg | 1 |
| maxPoolSize | same as corePoolSize | Integer.MAX_VALUE | Integer.MAX_VALUE | 1 |
| keepAliveTime | 0 seconds (N/A) | 60 seconds | 60 seconds | 0 seconds |
Note: "Core pool threads are never killed unless allowCoreThreadTimeOut(boolean value) is set to true."

**p30_4: Queue types**
| Pool | Queue Type | Why? |
|---|---|---|
| FixedThreadPool | LinkedBlockingQueue | Threads are limited, so an unbounded queue stores all tasks. Note: since the queue can never become full, new threads are never created. |
| SingleThreadExecutor | LinkedBlockingQueue | (same) |
| CachedThreadPool | SynchronousQueue | Threads are unbounded, so no need to store tasks. Synchronous queue is a queue with a single slot |
| ScheduledThreadPool | DelayedWorkQueue | Special queue that deals with schedules/time-delays |
| Custom | ArrayBlockingQueue | Bounded queue to store tasks. If the queue gets full, a new thread is created (as long as count < maxPoolSize). |

**p31_1: Rejection policies**
| Policy | What it means |
|---|---|
| AbortPolicy | Submitting new tasks throws RejectedExecutionException (runtime exception) |
| DiscardPolicy | Submitting new tasks silently discards it |
| DiscardOldestPolicy | Submitting new tasks drops the existing oldest task, and the new task is added to the queue |
| CallerRunsPolicy | Executes the task on the caller thread itself. This can create a feedback loop where the caller is busy executing the task and cannot submit new tasks at a fast pace |

**p40_1: Semaphore methods**
| Method | Meaning |
|---|---|
| tryAcquire | Try to acquire; if no permit available, do not block. Continue doing something else. |
| tryAcquire (timeout) | Same as above but with timeout |
| availablePermits | Returns count of permits available |
| new Semaphore(count, fairness) | FIFO. Fairness guarantee for threads waiting the longest. |

**p45_0: map() vs flatMap()**
| map() | flatMap() |
|---|---|
| Processes stream of values. | Processes stream of stream of values. |
| Does only mapping. | Performs mapping as well as flattening. |
| Mapper function produces a single value for each input value. | Mapper function produces multiple values for each input value. |
| One-to-One mapping. | One-to-Many mapping. |
| Data transformation: Stream to Stream | Data transformation: Stream<Stream> to Stream |
| Use when the mapper produces a single value per input. | Use when the mapper produces multiple values per input. |

**p48_0: Does ThreadPool shutdown kill the threads?**
| Method | Behaviour |
|---|---|
| shutdown() | 1. No new tasks accepted. 2. Previously submitted tasks are executed. |
| shutdownNow() | 1. No new tasks accepted. 2. Previously submitted tasks waiting in the queue are returned. 3. Tasks being run by the thread(s) are *attempted* to stop ("No guarantees"). |

**p73_0: ZGC vs Shenandoah (Java 17)**
| Feature | ZGC (Java 17) | Shenandoah GC (Java 17) |
|---|---|---|
| Primary Goal | Ultra-low pause times & scalability | Low-pause times with better CPU efficiency |
| Max Heap Size | 16TB | 2TB (marked with a red "no" icon) |
| Pause Time | <1ms (regardless of heap size) | ~1ms (but may increase with large heaps) |
| Reference Processing | Fully concurrent | Fully concurrent |
| Heap Compaction | Background heap compaction | On-the-fly compaction |
| Memory Fragmentation Handling | Better for large heaps | Better for mid-sized heaps |
| Best for | Large-scale cloud applications, AI, trading systems | Cloud-native, mid-sized applications, microservices |
| Performance Overhead | Minimal (better for large workloads) | Lower CPU overhead |
| Platform Support | Linux, Windows, macOS | Linux, Windows, macOS |
| How to Enable? | `-XX:+UseZGC` | `-XX:+UseShenandoahGC` |
(The table looks AI-generated. The Shenandoah "2TB" max heap is suspect; **verify in Phase 2**.)

#### Transcribed image code

```java
// p37_0: synchronized vs Lock mapping
private void accessResource() {
    synchronized (this) {        // <- lock.lock()
        // access the resource
    }                            // <- lock.unlock()
}
private void accessConcurrently() {
    Thread t1 = new Thread(() -> accessResource()); t1.start();
    Thread t2 = new Thread(() -> accessResource()); t2.start();
    Thread t3 = new Thread(() -> accessResource()); t3.start();
    Thread t4 = new Thread(() -> accessResource()); t4.start();
}
// - Locks are explicit  - Locks allow locking/unlocking in any scopes and in any order  - Ability to tryLock and tryLock(timeout)

// p37_1
private static ReentrantLock lock = new ReentrantLock();
private static void accessResource() {
    lock.lock();
    try {
        // access the resource
    } finally {
        lock.unlock();
    }
}
public static void main(String[] args) { /* t1..t4 as above */ }

// p37_2
private static void accessResource() {
    lock.lock();
    lock.lock();
    int number = lock.getHoldCount();
    lock.unlock();
    lock.unlock();
}

// p37_3
private static void accessResource() {
    lock.lock();
    // update shared resource
    if (someCondition()) {
        accessResource();        // getHoldCount will increase with recursion depth
    }
    lock.unlock();
}

// p38_1: "Check if lock is available, don't block"
boolean lockAcquired = lock.tryLock();
if (lockAcquired) {
    try { /* access resource */ } finally { lock.unlock(); }
} else {
    // do alternate thing
}

// p38_2
private ReentrantReadWriteLock lock = new ReentrantReadWriteLock();
private ReentrantReadWriteLock.ReadLock readLock = lock.readLock();
private ReentrantReadWriteLock.WriteLock writeLock = lock.writeLock();
private void readResource()  { readLock.lock();  /* view the resource */   readLock.unlock(); }
private void writeResource() { writeLock.lock(); /* update the resource */ writeLock.unlock(); }
// main: t1,t2 -> obj.readResource(); t3,t4 -> obj.writeResource()

// p39_1
for (int i = 0; i < 10000; i++) {
    processThisNumber(i);
    // read and reset status
    if (Thread.interrupted()) {
        throw new InterruptedException();
    }
}

// p42_0
Map<String, String> loanedBooks = new ConcurrentHashMap<>();
loanedBooks.putIfAbsent("book1", "user3");   // thread-1: atomic guaranteed by CHM
loanedBooks.putIfAbsent("book1", "user7");   // thread-2

// p42_3: still 2 different operations (not atomic)
if (!loanedBooks.containsKey("book1")) { loanedBooks.put("book1", "user3"); }  // thread-1
if (!loanedBooks.containsKey("book1")) { loanedBooks.put("book1", "user7"); }  // thread-3

// p42_4
int count = 0;
count = count + 1;   // thread-1   (1. read 2. update 3. write)
count = count + 1;   // thread-2

// p49_0
public void process() {
    MyTask task = new MyTask();
    Thread t1 = new Thread(task); t1.start();
    // TODO: timeout for 10 minutes
    task.stop();
}
private class MyTask implements Runnable {
    public AtomicBoolean keepRunning = new AtomicBoolean(true);
    @Override public void run() { while (keepRunning.get() == true) { /* steps */ } }
    public void stop() { keepRunning.set(false); }
}

// p49_1: same with `public volatile boolean keepRunning = true;` and `task.keepRunning = false;`
//        annotation: "Same will work for ThreadPool"

// p49_2
while (keepRunning.get() == true) {
    // step 1
    jdbc.storedProcedureCall();   // step 2: stuck here for 15 minutes..
    httpClient.request();         // step 3: HTTP call
}   // "Need to rely on JDBC and HTTP library timeouts"
```

### 3b. Tables in the text (21)

| # | Page | Table |
|---|---|---|
| T1 | 8 | String vs StringBuffer (mutability, speed, equals, pool vs heap, hashCode) |
| T2 | 8 | StringBuffer vs StringBuilder (sync, efficiency, version 1.0 vs 1.5) |
| T3 | 11 | Method overloading vs overriding |
| T4 | 12 | Multiprocessing vs multithreading |
| T5 | 18 | wait() vs sleep() |
| T6 | 23 | Garbage collector → when to use |
| T7 | 44 | Functional interfaces: return type / inputs / abstract method / chaining |
| T8 | 48 | Sample `data.txt` (ID/Name/Quantity/Price + totals row) for the skip/limit example |
| T9 | 54–55 | ClassLoader "Topic → Keynote" |
| T10 | 55 | ClassLoader → Java version → purpose |
| T11 | 56 | Exception vs Error |
| T12 | 57–58 | Singleton vs Immutable class |
| T13 | 58 | Shallow vs deep copy |
| T14 | 58 | Comparable vs Comparator |
| T15 | 60 | Association / Aggregation / Composition |
| T16 | 60–61 | HashMap vs ConcurrentHashMap |
| T17 | 61–62 | IS-A vs HAS-A |
| T18 | 62 | Traditional loop vs Java 8 stream |
| T19 | 64 | Fail-fast vs fail-safe |
| T20 | 66–67 | Virtual vs platform thread |
| T21 | 68 | Benefits of asynchronous communication |

Plus 9 tables that exist only as images (see §3a), for **30 tables in total**.

### 3c. Formulas / numeric rules

| Page | Formula / rule |
|---|---|
| 7 | StringBuffer growth: `newCapacity = oldCapacity × 2 + 2`; default capacity 16 |
| 7 | `compareTo`: 0 if equal, positive if s1 > s2, negative if s1 < s2 (Unicode lexicographic) |
| 15 | Thread priority 1..10; MIN=1, NORM=5 (default), MAX=10 |
| 28–29 | CPU-bound pool size = number of cores |
| 29 | IO-bound: **ideal threads = cores × (1 + wait time / compute time)**; wait/compute = "blocking coefficient" |
| 29 (img) | CachedThreadPool idle timeout 60 s |
| 41 | long/double = 2 × 32-bit halves (word tearing) |
| 65–66 | Platform thread ≈ 1–2 MB stack vs virtual thread ≈ few KB |
| 72 | ZGC pause < 1 ms; max heap 16 TB (vs 4 TB earlier) |

### 3d. Code blocks in the text (~92), by page

| Page | Code block | Demonstrates |
|---|---|---|
| 3 | `MyException extends Exception` | Custom checked exception |
| 5–6 | `Person` / `Address` | Immutable class with defensive copies (Date, Address, List.copyOf) |
| 6 | `ch[] c = …; new String("halo"); "halo"` | Ways to make a String (has errors) |
| 8–9 | `MyClass` static block + main | Static block runs before main |
| 9 | `MyClass.MyStaticClass` with main | Static nested class |
| 9–10 | `Outer/Inner`, `outer.new Inner()` | Member inner class instantiation |
| 12 | `MyThread extends Thread` + Main | Thread creation (1) |
| 13 | `MyRunnable implements Runnable` + Main | Thread creation (2) |
| 13 | join example | `join()` ordering |
| 14 | `while(true)` + `thread.interrupt()` | Interrupt (wrong explanation; never terminates) |
| 16 | `MyObject` static synchronized get/set | Static synchronization |
| 17 | `Counter` + main/t1 walkthrough | Instance lock vs class lock |
| 17 | `synchronized(this)` / `synchronized(Counter.class)` | Sync blocks |
| 19 | `MyShutdownHook implements Runnable` + `addShutdownHook(...)` | Shutdown hook (doesn't compile, see §4) |
| 19 | Animal/Dog upcasting | Upcasting, compile-time method visibility |
| 20 | Animal/Dog downcast | Downcasting |
| 20 | `Employee implements Serializable` | serialVersionUID |
| 20–21 | `SerializationDemo`, `DeserializationDemo` | Object streams |
| 21 | InvalidClassException message | Missing-UID failure output |
| 22 | `serialVersionUID`, `transient password` | Compatibility / transient |
| 25 | `volatile boolean flag`, `synchronized(obj){value++}`, `AtomicInteger` | Visibility vs atomicity |
| 26 | `DateThreadLocal`, `TaskTwo`, `ThreadLocalExample` | ThreadLocal<SimpleDateFormat> with a pool |
| 28 | `FixedThreadPoolTask` | Fixed pool sized to availableProcessors |
| 29 | `newCachedThreadPool()`; `schedule / scheduleAtFixedRate / scheduleWithFixedDelay` | Pool types |
| 30 | `newFixedThreadPool` source + `ThreadPoolExecutor` ctor signature | How the factory methods work |
| 31–32 | custom `ThreadPoolExecutor(10,100,120s, ArrayBlockingQueue(300))` + catch RejectedExecutionException; `CustomRejectionHandler` | Rejection |
| 32 | shutdown/isShutdown/isTerminated/awaitTermination/shutdownNow | Lifecycle (comment on shutdownNow is wrong) |
| 32–33 | `Task implements Callable<Integer>`, `CallableAndFuture` | Futures in a loop |
| 33 | `get(1, SECONDS)`, `cancel()`, `isCancelled()`, `isDone()` | Future API (`cancel()` doesn't compile) |
| 33–34 | isDone polling loop | Avoiding a blocking get (busy-wait) |
| 34 | `CompletableFuture<String> future = executor.submit(...)` | **Doesn't compile** |
| 34 | `RunAsyncDemo` | runAsync |
| 35 | `SupplyAsyncDemo` | supplyAsync |
| 35 | `CompletableFutureChaining` + output | Async stages and which pool each runs on |
| 35 | `jstack <PID>`, `kill -3 <PID>` | Thread dumps |
| 36 | `detectDeadlock()` ThreadMXBean | Programmatic deadlock detection (typo: ManageFactory) |
| 37 | `new ReentrantLock(true)` | Fair lock |
| 38–39 | `Task01`, `InterruptsDemo` | Polling and resetting the interrupt flag |
| 39 | `if (isInterrupted()) throw new InterruptedException()` | Propagating interrupts |
| 40 | `TaskSemaphore`, `SemaphoreDemo` | Semaphore(3) with a 50-thread pool (bug: IntStream.of) |
| 42–43 | Book1 sort by lambda + output | Lambda Comparator |
| 43 | Consumer example + output; `andThen` chain | Consumer |
| 43 | Predicate example + output; and/or/negate | Predicate |
| 43–44 | Supplier + `orElseGet` | Supplier |
| 44 | Function, andThen/compose | Function chaining |
| 44 | BiPredicate, BiFunction | Two-arg FIs (BiPredicate doesn't compile) |
| 44–45 | Employees sort (lambda, `sorted`, `Comparator.comparing`) | Sorting with streams |
| 45 | `map.entrySet().stream().sorted(Map.Entry.comparingByValue())` | Map sort by value |
| 45 | map vs flatMap on employee phones | One-to-one vs one-to-many |
| 45–46 | Optional empty/of/ofNullable/get/isPresent/orElse/orElseGet/map | Optional |
| 46 | `public Optional<String> getName()` | Optional-returning getter |
| 46–47 | reduce: sum, product, max, longest string; average/sum of grade A | Reduce & numeric streams |
| 47 | `IntStream.range(...).parallel().forEach` | Parallel stream thread names |
| 47 | `handleException(Consumer, Class)` | Wrapping unchecked exceptions in lambdas |
| 47–48 | `handleCheckedExceptions` + `HandleCheckedException` FI | Wrapping checked exceptions |
| 48 | `Files.readAllLines(...).stream().skip(1).limit(n-2)` | Skip header/footer (contains a personal local path) |
| 48 | filter/map/distinct/sorted/skip/limit pipeline | Misc. pipeline |
| 48 | `Employee::print`, `emp::print`, `Employee::new` | Method refs |
| 49 | `Thread.sleep`, `Scheduler.schedule`, `Future.get(10, …)`, `cancel(true)` | Conditional timeouts (pseudo-code) |
| 49–50 | `Counter<T extends Number & Serializable>`, `GenericsDemo`, `Glass/JuiceGlass/Coke…` | Bounded generics, generic methods, wildcards |
| 51 | wildcard signatures + add examples | Wildcards (examples wrong) |
| 51–52 | 24 JVM flags list | Startup switches |
| 53–54 | `getClassLoader()` println snippets | Loader identity |
| 54 | `CustomClassLoader extends ClassLoader` | findClass/defineClass |
| 54 | ASCII hierarchy | Bootstrap → Platform → App → Custom |
| 55 | BaseClass/BaseInterface/Main | Class-wins rule |
| 55–56 | InterfaceA/InterfaceB/Child | `InterfaceA.super.greet()` |
| 56 | catch SQLException → throw DataAccessException | Exception chaining |
| 57 | Animal (abstract, Cloneable) / Dog / TestClone | Cloning via abstract base |
| 58–59 | Student Comparable + SortExample | Comparable & Comparator |
| 59 | `Integer num = 10; double d = new Double(5.5)` | Autoboxing (deprecated ctor) |
| 63 | `FailFastDemo` | ConcurrentModificationException |
| 63 | iterator.remove() | Safe removal |
| 64 | `FailSafeDemo` (CopyOnWriteArrayList) | Snapshot iteration |
| 66 | `Thread.startVirtualThread`, `Thread.ofVirtual().factory()`, `newVirtualThreadPerTaskExecutor()` | Creating virtual threads |
| 66 | `VirtualThreadLoadTest` (10k) | Scale demo |
| 67 | `@Bean Executor taskExecutor()` | Spring Boot + VT |
| 68–69 | sealed Vehicle / final Car, Bike / Main | Sealed classes |
| 69 | non-sealed Bike / ElectricBike | non-sealed |
| 69–70 | `OldSwitchExample` / `NewSwitchExample` | Pattern matching for switch |
| 70 | `record Employee` + greet | Records |
| 70–71 | compact constructor | Record validation |
| 71 | JSON concatenation vs text block; `.stripIndent()` | Text blocks |
| 71–72 | instanceof old/new/null | instanceof patterns |
| 72 | `java -XX:+UseZGC -Xmx16G -jar myapp.jar` | Enabling ZGC |
| 73 | strictfp class vs plain | Always-strict FP |

Counts: **~92 code blocks in the text + 15 code screenshots = ~107 code artifacts. 60 images: 26 diagrams, 10 slides, 15 code screenshots, 9 tables.**

---

## 4. Quality issues

Confidence is high / med / low. "V2" means verify in Phase 2.

### 4a. Factual errors (core Java)

| # | Page | Quote | Problem | Conf |
|---|---|---|---|---|
| F1 | 1 | "finally block can also be used to handle errors that are not caught by the catch blocks… display a message" | `finally` doesn't handle exceptions. An uncaught exception still propagates after `finally` runs | med |
| F2 | 1 | "the virtual machine diligently attempts to recycle all discarded objects" | Overstated, and contradicts "suggestion" earlier on the same page; the call can be a no-op | med |
| F3 | 2 | "VirtualMemoryError" | No such class. The class is `VirtualMachineError` | high |
| F4 | 2 | "Runtime exceptions … need to be handled within the try-catch block" | Not required. Unchecked exceptions need no handling | med |
| F5 | 3 | "By default, unchecked exceptions are propagated… However, unchecked exceptions are not propagated… One must use throws" | The second "unchecked" should read "checked". As written the paragraph contradicts itself | high |
| F6 | 3 | "only checked exceptions are propagated using the throws keyword" / "checked exceptions… are not propagated… by default" | Misconception. All exceptions propagate the same way at runtime; `throws` is a compile-time declaration requirement for checked exceptions | med |
| F7 | 3–4 | "pointers can be used to implement linked lists… best to avoid using pointers in Java"; "Pointers are not supported by all programming languages… less portable" | Java has no user pointers to avoid; linked lists use references. The portability argument is weak. Java can still leak memory | med |
| F8 | 4 | "multiple threads can access and modify them [immutable objects]" | Immutable objects can't be modified | med |
| F9 | 4 | "A string literal takes less time to execute than a string object because it constructs a new string every time" | Garbled: "it" means `new String`. Rewrite | med |
| F10 | 4 | "JVM checks the String Constant Pool (using the String.intern())" | Literals are interned on constant-pool resolution (`ldc`), not through a call to `intern()` | low |
| F11 | 5 | Immutable class rule 3: "Make all mutable fields final" | All fields should be final. Also `Collections.unmodifiableList(List.copyOf(...))` is redundant because `List.copyOf` is already unmodifiable | low |
| F12 | 6 | `Address` has only a copy constructor | No way to create the first Address, so the example is incomplete. Uses legacy `java.util.Date` instead of `LocalDate` | med |
| F13 | 6 | "ch[] c = {'h','a','l','o'}; String s = new String("halo"); String s = "halo"; All above 3 are same" | `ch[]` should be `char[]`; `s` is declared twice; a char[] is not a String; literal vs `new` differ in identity (`==`). "All the same" is wrong | high |
| F14 | 7 | "If s1 < s3 -> returns -ve" | Typo: `s2` | high |
| F15 | 8 | "String … Uses string constant pool. StringBuffer … Uses heap memory." | The pool is in the heap (since Java 7) and non-literal Strings live in the heap | med |
| F16 | 8 | Legacy class = "not modified since… not considered part of the core Java API… not well-documented or tested" | Wrong. Legacy classes (Vector, Hashtable, Stack, Dictionary, Properties, Enumeration) predate the Collections Framework (1.2), were retrofitted, and are part of java.util. `Properties` is still widely used | high |
| F17 | 9 | "A static class … nested within another class but is not a member of it" | A static nested class is a (static) member of the outer class | med |
| F18 | 9–10 | "four types of inner classes" includes static nested | Per the JLS, a static nested class is not an inner class | med |
| F19 | 10 | "The static members of the outer class can be accessed only by the static class" | Garbled. Inner classes can also access outer static members | med |
| F20 | 11 | Overloading "Performed within a single class" | Overloading also works across a hierarchy (Code PDF p33 shows this) | low |
| F21 | 14 | "When a thread is interrupted, it stops what it is doing and checks its isInterrupted()… the thread throws an InterruptedException" | **Wrong.** `interrupt()` only sets a flag. InterruptedException is thrown only by blocking methods (sleep/wait/join…) or by code that checks the flag. The example's `while(true)` thread **never stops** | high |
| F22 | 14 | "isInterrupted() returns… whether the current thread has been interrupted" | `isInterrupted()` is an instance method on any thread; `interrupted()` is static and applies to the current thread only | med |
| F23 | 15 | "Any thread that invokes … sleep, join with timeout, wait with timeout, parkUntil, parkNanos reaches WAITING" | These lead to **TIMED_WAITING**. WAITING comes from `wait()`, `join()` without timeout, and `LockSupport.park()` | high |
| F24 | 15 | "Thread scheduler (a part of JVM)… Thread scheduler itself decides the priority… JVM specification decides which scheduling is to be used" | HotSpot platform threads are scheduled by the OS. Priority is set by code or inherited (default 5). The JVM spec doesn't pick a scheduling policy | med |
| F25 | 16 | Sync method vs block: "Visibility: A synchronized method is visible to all threads… other threads cannot call a synchronized method"; "Synchronized blocks can be used anywhere… not just within methods"; "synchronized methods are preferred over synchronized blocks" | Mostly nonsense (reads as AI filler). Blocks must sit inside methods/initializers. Usual advice is the opposite: narrow blocks on a private lock object. The lock is per object, so threads on different instances aren't excluded. **Rewrite the section** | high |
| F26 | 16 | Static sync "implemented using the synchronized keyword and a static variable" | It uses the `Class` object's monitor | med |
| F27 | 18 | "wait() should be called from a synchronized method else InterruptedException will be thrown" | It throws **IllegalMonitorStateException**. Also missing: always call wait() in a loop (spurious wakeups) | high |
| F28 | 18 | Deadlock tips: "Avoid nested locks: avoid giving locks to multiple threads"; "provide locks only to important threads"; "Restart your application" | Meaningless or wrong explanations | med |
| F29 | 19 | `Runtime.getRuntime().addShutdownHook(new MyShutdownHook())` where MyShutdownHook implements Runnable | **Doesn't compile.** `addShutdownHook(Thread)`; needs `new Thread(new MyShutdownHook())`. Also not mentioned: hooks don't run on SIGKILL or `halt()` | high |
| F30 | 19 | `animal.sayHi(); /* this will throw error as JVM does not know… */` | It's a **compile-time** error from javac, not a JVM runtime error | med |
| F31 | 19–20 | Downcasting "done using the instanceof operator and the cast operator"; "use downcasting to add objects of a subclass to a generic collection of a superclass" | instanceof is optional (a bad cast gives ClassCastException). Adding a subclass to a superclass collection needs no cast (that's upcasting). Pattern matching (Java 16) not mentioned | med |
| F32 | 23 | G1 "divides the heap into many equally sized regions **instead of** fixed young and old generations" | G1 is still generational. Regions are logically assigned to eden/survivor/old/humongous | med |
| F33 | 25 | `value.increment – in both threads` | There's no `increment()` method. Use `incrementAndGet()` / `getAndIncrement()` | high |
| F34 | 25 | "To make a class thread-safe, you need to make sure that all its shared variables are volatile" | Wrong, and contradicts the previous paragraph: volatile doesn't make compound operations atomic | high |
| F35 | 25 | "Thread use their own local cache… not the shared memory cache"; "read from main memory, not CPU registers" | Simplified mental model. Real causes are JIT hoisting/reordering and store buffers (hardware caches are coherent). Teach happens-before instead | med |
| F36 | 26 | "TransactioncontextHolder" | No such Spring class. Spring has `TransactionSynchronizationManager`. V2 | med |
| F37 | 27 | JMM: "JMM guarantees visibility…" then "without synchronization, these changes might not be immediately visible"; "Java Memory Areas: Heap, Stack, Method Area…" | Self-contradictory. JMM is about happens-before, not runtime data areas (conflates the two) | med |
| F38 | 28 | "BlockingQueue implementations are typically implemented using lock-free or wait-free algorithms… without any synchronization overhead" | Wrong. ArrayBQ/LinkedBQ use ReentrantLock + Conditions | high |
| F39 | 28 | "LinkedBlockingQueue: An unbounded blocking queue"; ConcurrentLinkedQueue listed among BlockingQueue implementations | LBQ is optionally bounded (default capacity Integer.MAX_VALUE). CLQ doesn't implement BlockingQueue | med |
| F40 | 29, 31, img p29_0, p30_4 | SynchronousQueue "holds only one task" / "capacity of one element" / "single slot" | **Zero capacity** (direct hand-off). Text on p31 also says "does not have a size at all", which contradicts this | high |
| F41 | 30 (img p30_3) | ScheduledThreadPool keepAliveTime "60 seconds", maxPoolSize Integer.MAX_VALUE; img p29_1 "More threads are created if required" | ScheduledThreadPoolExecutor works as a fixed pool of corePoolSize (max is ignored with an unbounded DelayedWorkQueue). Default keep-alive is about 10 ms, not 60 s. V2 | med |
| F42 | 30 | "allowCoreThreadTimeOut(boolean) – determines whether the core pool size itself can be reduced or increased" | It controls whether idle **core threads** can time out and terminate | med |
| F43 | 32 | shutdownNow: "But it will complete all the tasks that the threads are running." | Wrong. shutdownNow **interrupts** running tasks (best effort). The image on p48 states this correctly, so the PDF contradicts itself | high |
| F44 | 33 | `future.cancel();` "cancels the task if it is not being executed by any thread" | `cancel(boolean mayInterruptIfRunning)`: the no-arg form doesn't compile, and `true` interrupts running tasks. Also typo "TimeOutException" (should be TimeoutException) | high |
| F45 | 33–34 | isDone polling loop "main thread will not be blocked" | It's a busy-wait that burns CPU. Not a good pattern | med |
| F46 | 34 | `CompletableFuture<String> future = executor.submit(() -> …)` | **Doesn't compile.** `submit` returns `Future`. Use `CompletableFuture.supplyAsync(…, executor)` | high |
| F47 | 35 | "thenApply… Single thread … Use thenApplyAsync… for concurrent operations (multiple threads)" | Non-async stages run on the thread that completes the previous stage (or the caller). Async variants are submitted to an executor. Stages are still sequential, not "concurrent" | med |
| F48 | 35 | "If custom Executor service is given to all operations… they will all operate on different threads. Make sure to increase the count of threads in pool from 3 to 4" | Wrong reasoning. Sequential stages don't need distinct threads; one thread is enough | med |
| F49 | 36 | `ManageFactory.getThreadMXBean()`, curly quotes in println | `ManagementFactory`; doesn't compile as written | high |
| F50 | 36 | "Java MXBean API that runs in the background and checks for deadlocks" | It runs only when called; you would schedule it yourself | low |
| F51 | 36 | "In java, every thread you create will have an OS thread" | Not true since virtual threads (Java 21). Contradicts p64–67 | high |
| F52 | 36 | "Java Conditions class… more efficient way" | `Condition` is an interface. Its main benefit is multiple wait-sets per lock, not efficiency. No code example here (one exists in Code PDF p8–10) | med |
| F53 | 37 | "Miscellaneous method (not used): isHeldByCurrentThread, getQueueLength, newCondition" | `newCondition()` is essential (that's how you get a Condition) | med |
| F54 | 38–39 | Task01 resets the flag with `Thread.interrupted()` but keeps looping | The example never stops on interrupt, so it doesn't show cancellation. Better: break/return or rethrow | med |
| F55 | 39 | "InterruptedException is a mechanism of letting the main thread know that the task thread has return…" | Wrong. It's thrown **in the interrupted thread** by blocking calls, and it clears the flag | med |
| F56 | 39 | `if (isInterrupted()) { // resetting the status; throw new InterruptedException(); }` | The comment says "resetting", but isInterrupted() doesn't reset. The image on p39 correctly uses `Thread.interrupted()` | low |
| F57 | 40 | `IntStream.of(1000).forEach(i -> service.execute(...))` | Bug: a one-element stream {1000} runs **one** task. Use `IntStream.range(0, 1000)`. The executor is also never shut down | high |
| F58 | 41 | "work-stealing… allows threads to steal work from other threads that are idle" | Inverted: **idle** threads steal from **busy** threads' deques | med |
| F59 | 41 | "JLS mandates that any write operation to int data types should be atomic (not… long, double)" | Incomplete. JLS §17.7: all primitives except non-volatile long/double, plus references, are atomic; volatile long/double are atomic | low |
| F60 | 42 | Data race: "Practically, this is not an issue in Java (mostly)" | Misleading. Data races cause visibility and reordering bugs | med |
| F61 | 43 | Supplier "R get()" | `Supplier<T>`: `T get()` | low |
| F62 | 44 | `Function<R, T>` (text and table T7) | Type parameter order is `Function<T, R>` (T = input, R = result) | high |
| F63 | 44 | `BiPredicate<Integer,Integer> b = (a,b) -> …` | Doesn't compile: lambda parameter `b` clashes with local `b` | high |
| F64 | 44, 58 | `(o1,o2) -> o1.getEmpId()-o2.getEmpId()`, `(int)(o1.getSalary()-o2.getSalary())`, `s1.getAge()-s2.getAge()` | Subtraction comparators overflow/truncate. Use `Integer.compare` / `Comparator.comparingLong`. p59 does it right, so the notes are inconsistent | med |
| F65 | 45 | `.reversed` (commented code) | Needs `.reversed()` | low |
| F66 | 46 | "other methods like orElseGet(Supplier<R>), orElseThrow(), findAny()" | `findAny` is a Stream method, not Optional | med |
| F67 | 46 | `reduce(0, (a,b) -> a>b?a:b)` for max | Identity 0 gives wrong results for all-negative lists. Prefer `max()` / `reduce(Integer::max)` | low |
| F68 | 48 | Method references: "There 3 parts"; "Function… considers the method without any input arguments as static" | There are 4 kinds (static, bound instance, **unbound instance** `Type::method`, constructor). The explanation is wrong: the receiver becomes the first argument | high |
| F69 | 48 | `handleCheckedExceptions` → `throw new RuntimeException();` | Loses the cause. Should be `new RuntimeException(ex)` (or UncheckedIOException etc.) | med |
| F70 | 49 | "Java 8 Generics" | Generics arrived in **Java 5** | high |
| F71 | 51 | `List<? extends Number> numbers…; numbers.add(1); // OK` and `List<?> numbers; numbers.add(1) // OK; numbers.add("two") // OK`; "Unbounded wildcards should be used when you need to read from and write to a collection" | **Wrong.** Both are compile errors (you can only add `null`). PECS (Producer Extends, Consumer Super) is missing. The "tips" bullets (primitive wildcards, "backed by arrays") are nonsense | high |
| F72 | 51 | "Upper bounded: keep the code open for extension…; Lower bounded: close the code…" | Dubious framing; replace with PECS | low |
| F73 | 53 | Platform loader "loads… from … extension directories (like <JAVA_HOME>/lib/ext)"; Extension loader "Deprecated from Java 9 onward" | `lib/ext` and the extension mechanism were **removed** in Java 9, not deprecated | med |
| F74 | 59 | `double d = new Double(5.5); (compiler internally calls d.doubleValue())` | `d` is the primitive; the call is on the Double object. `new Double(...)` has been deprecated for removal since Java 16 (JEP 390). Integer cache (-128..127) `==` pitfalls and NPE on unboxing null are missing | med |
| F75 | 60 | Default hashCode "based on their memory addresses" | HotSpot's identity hash isn't the address (it's a random/xor-shift value stored in the header). V2 | low |
| F76 | 61 | IS-A/HAS-A table "Binding: Static (Compile-time) vs Dynamic (Run-time)" | Dubious or backwards; inheritance is what enables dynamic dispatch | med |
| F77 | 61 | HashMap multithreading "infinite loop during a subsequent get()" | The classic resize infinite loop is a Java ≤7 issue; Java 8 changed resize. Corruption is still possible. V2 | low |
| F78 | 61 | "Aggregation: e.g., a Library HAS-A Student"; "Car HAS-A Engine" as composition | Inconsistent with p60 (Library–Book). Car–Engine is debatable | low |
| F79 | 62 | Interface static methods "ideal for… security checks" | Unsupported claim | low |
| F80 | 64 | Fail-fast vs fail-safe table "Thread safety: Not thread-safe / Thread-safe" | That's a property of the collection, not the iterator. Fail-fast is also best-effort only | low |
| F81 | 66 | `Thread.startVirtualThread(...)` in main with no join | Virtual threads are daemon threads, so main may exit before the print | med |
| F82 | 66 | "Doing this [10,000 threads] with platform threads would crash or freeze the JVM" | Overstated; 10k platform threads usually work on Linux. V2 | med |
| F83 | 71 | "By default, Text Blocks preserve indentation. We can remove extra spaces using .stripIndent()" | Wrong. The compiler strips incidental indentation automatically; `stripIndent()` is for runtime strings | med |
| F84 | 71 | "Java 17 ensures instanceof always returns false for null values" | instanceof has always returned false for null (since 1.0) | med |
| F85 | 72 | ZGC timeline: "Java 13: Class unloading", "Java 15: … concurrent thread stack processing", "Java 16: Support for macOS & Windows", "Java 17… up to 16TB compared to 4TB", "<1 ms (earlier 2–10ms)" | Several version attributions look wrong (from memory: class unloading JDK 12, 16 TB JDK 13, macOS/Windows JDK 14, production-ready JDK 15, concurrent stack processing / sub-ms JDK 16). **V2** | med |
| F86 | 73 (img) | Shenandoah "Max Heap Size 2TB" | No such limit that I know of. **V2** | med |
| F87 | 74 | TCP "ensure data reaches the destination on time" | TCP guarantees order and reliability, not timing | med |
| F88 | 74 | FTP control connection "transfers control information such as passwords to ensure data retrieval in case of data loss" | Garbled reasoning | med |
| F89 | 74 | "Open Systems Interface (OSI)" | **Open Systems Interconnection** | high |
| F90 | 76 | "HTTP: Always maintains 1 connection"; "WebSocket… even the server can initiate a request" | Oversimplified: HTTP/1.1 keep-alive, browsers' parallel connections, HTTP/2 multiplexing, HTTP/3 over QUIC/UDP. With WebSocket the client opens the connection and then the server can push messages | med |
| F91 | 76 | "POP3 downloads the mail and deletes it from server" | Deleting is the default for many clients but optional | low |
| F92 | 68 | "Event Sourcing/Notifications" under pub/sub | Conflates event sourcing (persistence pattern) with event notification | low |

### 4b. Outdated as of Dec 2026 (Java 25 is the current LTS; Java 26 expected Mar 2026, V2)

| # | Page | Quote | Problem | Conf |
|---|---|---|---|---|
| O1 | 1 | finalize() described as a valid cleanup hook | Deprecated since Java 9, **deprecated for removal** since Java 18 (JEP 421). Teach try-with-resources / `Cleaner`. The notes never mention **try-with-resources** at all (Java 7) | high |
| O2 | 4 | "JRE [Interpreter + JIT Compiler]" | No separate JRE has shipped since Java 11 (use jlink). Missing: tiered compilation C1/C2, Graal, AOT/CDS (Project Leyden AOT cache, JDK 24/25). V2 | med |
| O3 | 10 | "The JVM expects the main method to be public, static, and named main" | Java 25 finalized instance main methods and compact source files (JEP 512): `void main()` works. V2 | high |
| O4 | 14 | `Suspend() / Resume() / Stop() / Destroy()` listed as normal API | Deprecated since 1.2. `Thread.destroy()` removed (Java 11); `stop()` throws UOE (Java 20); `suspend/resume` throw UOE then removed (~JDK 23). V2 exact versions | high |
| O5 | 14 | `getId()` | Deprecated in Java 19; use `threadId()` | med |
| O6 | 22 | "CMS has been deprecated and removed in recent Java versions" | Give versions: deprecated JDK 9, removed JDK 14 | low |
| O7 | 23 | ZGC "pause times consistently below a few milliseconds" | Sub-millisecond since JDK 16. **Generational ZGC** (JDK 21; default JDK 23; non-generational removed JDK 24) not mentioned. V2 | med |
| O8 | 23 | Shenandoah "uses Brooks pointers" | Shenandoah 2.0 (JDK 13) dropped Brooks forwarding pointers in favour of load-reference barriers. Generational Shenandoah (JDK 24/25) is missing. V2 | med |
| O9 | 26 | ThreadLocal<SimpleDateFormat> | Use immutable, thread-safe `DateTimeFormatter` (Java 8), which removes the need for ThreadLocal here. Missing: **ScopedValue** (final in JDK 25, JEP 506) and ThreadLocal costs with millions of virtual threads. V2 | med |
| O10 | 30–33 | ExecutorService lifecycle | Since Java 19 ExecutorService is `AutoCloseable` (try-with-resources; the notes use it on p66 but not here) | med |
| O11 | 51–52 | `-XX:PermSize`, `-XX:MaxPermSize` | PermGen was removed in Java 8; the flags are ignored with a warning | high |
| O12 | 52 | `-XX:+UseConcMarkSweepGC` | CMS removed in JDK 14 | high |
| O13 | 52 | `-XX:+PrintGCDetails`, `PrintGCDateStamps`, `PrintHeapAtGC`, `PrintTenuringDistribution` | Replaced by unified logging `-Xlog:gc*` (JDK 9). Several are **unrecognized** on modern JVMs and stop the JVM from starting. V2 per flag | high |
| O14 | 51–52 | Flag list | Missing modern flags: `-XX:+UseZGC` (generational), `-XX:+UseShenandoahGC`, `-XX:MaxRAMPercentage` (containers), `-Xlog:gc*`, `-XX:+ExitOnOutOfMemoryError`, JFR `-XX:StartFlightRecording`, `-XX:+UseCompactObjectHeaders` (JDK 25) | med |
| O15 | 59 | `new Double(5.5)` | Deprecated for removal (Java 16) | high |
| O16 | 64–67 | Virtual threads with no version and no pinning | Final in **Java 21** (JEP 444). Pinning on `synchronized` was fixed in JDK 24 (JEP 491); native/JNI pinning remains. "Don't pool virtual threads" and the ThreadLocal caveat are missing. V2 | high |
| O17 | 65 | "Ideal for Structured Concurrency (Java 21+)" | Structured concurrency was still **preview** through JDK 25 (and likely 26). V2 | med |
| O18 | 67 | `@Bean Executor taskExecutor()` = "out-of-the-box" | The idiomatic way is `spring.threads.virtual.enabled=true` (Boot 3.2+). Spring Boot 4 / Framework 7 shipped Nov 2025. V2 | med |
| O19 | 68–73 | "Features of Java 17 (LTS)" is the newest version covered | Two LTS releases are missing: Java 21 (record patterns, pattern-matching switch final, sequenced collections, virtual threads, generational ZGC) and Java 25 (scoped values, flexible constructor bodies, module imports, compact source files/instance main, compact object headers, stream gatherers from JDK 24, unnamed variables `_` from JDK 22). V2 for the exact list | high |
| O20 | 69 | "Pattern Matching for switch (Preview)" code shown as plain Java 17 | Needs `--enable-preview` on 17. Final in **Java 21** (JEP 441) | med |
| O21 | 74 | "Secure Socket Layer (SSL)" as a current security protocol | All SSL versions are deprecated or prohibited. Use TLS 1.2/1.3 | high |
| O22 | 73–76 | Network section | No HTTP/2, HTTP/3/QUIC, gRPC, TLS handshake or DNS | low |
| O23 | 20–22 | Serialization presented without security caveats | Java deserialization is a well-known attack vector. Missing: `ObjectInputFilter` (JEP 290/415), and that records serialize via their canonical constructor. Modern practice prefers JSON/Protobuf | med |
| O24 | 1–2 | `System.gc()` / `Runtime.gc()` | Fine, but `Runtime.runFinalization()` and finalization overall are on the removal path | low |
| O25 | 56 | "As of 2025, modern Java best practices…" | The note dates itself; reword | low |

### 4c. Text-extraction glitches & typos

| Page | Quote | Issue |
|---|---|---|
| 1 | "pr ioritize" | Extraction split |
| 1–2 | "system.gc()", "runtime.gc()" headings | Lowercase class names |
| 3 | "To propagated/forward them" | Grammar |
| 3 | Orphan lines "Class extends class / Interface extends interface / Class implements interface" | Context lost |
| 6, 17, 36 | ‘h’, “halo”, “Deadlocks found” | Smart quotes inside code (won't compile) |
| 8, 61 | "HashTable" | `Hashtable` |
| 9 | "it is makes sense" | Grammar |
| 11 | "Its called method hiding" | "It's" |
| 13 | "specificied" | Typo |
| 14 | "Start(), Run(), Sleep(), Join(), Yield()…" | Capitalized method names (Java is case-sensitive) |
| 15 | "NOR<_PRIORITY=5"; "public static int MIN_PRIORITY" | `NORM_PRIORITY`; fields are `public static final` |
| 17 | `SOP()` | Shorthand for System.out.println; not compilable |
| 17 | "sychronized" | Typo |
| 25 | "The other problem faced is the / synchronization / problem. Suppose / int value = 1…" | Text wrapped around an image, fragmented lines |
| 27 | "CountdownLatch" | `CountDownLatch` |
| 28 | "ExecutorServive" | Typo |
| 29 | `schedule(new Task(), 10,SECONDS)` | Missing `TimeUnit.` (unless statically imported) |
| 29–31 | Text lines broken mid-sentence beside images (e.g. "The number of threads that can be added [to each core of CPU] / depends upon…") | Layout wrap |
| 29 (img) | "scheduleAtFixedDelay" | Should be `scheduleWithFixedDelay` |
| 32 | "RejectionExceutionException" | `RejectedExecutionException` |
| 33 | "TimeOutException" | `TimeoutException` |
| 34–35 | "CompleteableFuture", "Exceutor", "thenAccept(Consume)" | Typos |
| 36 | "specied" | Typo |
| 37 | "his tryLock()", "trylock(timeout)", "Barge-in.For" | Extraction drop ("This"), casing, missing space |
| 37 (img) | "getHeldCount" | `getHoldCount` |
| 40 | "ForkJoinTask class in an inbuilt class"; "dequeue" (for deque) | Typos |
| 42 | "Race / conditions can happen in two conditions: 1. Check and Update." | Wrapped text; the examples live in images |
| 45 | "Falttening" | Typo |
| 46 | "ornot" | Spacing |
| 47 | "ntStream.range" | `IntStream` (first char lost) |
| 48 | "There 3 parts", "stooping" | Typos |
| 49 | `Timeout.MINUTES`, `Scheduler.schedule` | `TimeUnit.MINUTES`; pseudo-code |
| 49 | "seaparted" | Typo |
| 50 | "argumenets" | Typo |
| 67 | "Very costy" | "costly" |
| 74 | "TCP ," / "HTTP ." | Stray spaces before punctuation |
| img p2 | "Lrror" | "Error" |

### 4d. Thin explanations / missing worked examples

- **p1** final: no examples of final parameters, effectively final, or blank finals.
- **p4** JIT: no tiering or hot-method threshold explanation; no diagram of the compile pipeline.
- **p10** "Can we execute without main()": no explanation of why Java 7 changed it.
- **p17** Semaphores/mutexes/condition variables listed with one generic sentence each.
- **p24** JVM memory: no single diagram of heap, stack, metaspace, code cache and direct memory; thread stacks, PC register and native stacks get only a passing mention on p27.
- **p26–27** CountDownLatch / Phaser / CyclicBarrier are named only; there are no examples.
- **p34–35** CompletableFuture: no `thenCompose`, `thenCombine`, `allOf/anyOf`, `exceptionally/handle/whenComplete`, or `orTimeout/completeOnTimeout` (Java 9), even though slide p34_1 lists "combine" and "exception handling" as the reasons to use CF.
- **p36** Condition: no code (see Code PDF p8–10).
- **p40–41** ForkJoinPool: no `RecursiveTask`/`RecursiveAction` example; common pool parallelism not explained.
- **p47** Parallel streams: no caveats (shared common pool, ordering/`forEachOrdered`, stateful lambdas, overhead for small data, blocking IO inside).
- **p52** Optimistic locking: no Java/JPA example (`@Version`, OptimisticLockException); it's really a DB topic.
- **p60** equals/hashCode: no code. The equals properties (reflexive, symmetric, transitive, consistent, non-null) are missing.
- **p62** Interface methods: Java 9 private interface methods are missing.
- **p64** Iterators: `removeIf` and the best-effort nature of fail-fast are missing.
- **p67–68** Messaging: no delivery semantics, idempotency, outbox or DLQ.
- **Missing core topics** for a Java backend interview guide: try-with-resources; `var`; JPMS modules; `Collectors.groupingBy/partitioningBy/toMap`; StampedLock; `Thread.onSpinWait`; Integer cache; String `intern`/compact strings; memory leaks and diagnosis (heap dumps, JFR/JMC); Java 21/25 features.
- Several sections (p1, p3–5, p8–9, p11–12, p16–17, p25 last paragraph, p27–28) read like generic AI-generated text: verbose and low in information, with several of the errors above. Condense them.

### 4e. Internal duplicates

| Topic | Locations | Note |
|---|---|---|
| Deadlock definition | p18 and p35 (identical paragraph) | Merge; keep p35–36 (detection + avoidance + diagrams) |
| BlockingQueue | p27–28 and p30–31 | Merge; the two lists differ (CLQ vs SynchronousQueue) |
| ClassLoader types | p53 bullet summary and p53–55 detailed section | Merge |
| Interrupts / isInterrupted vs interrupted | p14–15 and p38–39 | Merge. p38–39 is the better (correct) version |
| Stopping a thread | p14 (interrupt), p38–39, p48–49 | One "cancellation" lesson |
| String immutability reasons vs String final reasons | p4 and p6–7 | Same bullets (security, thread-safety, simplicity, performance) |
| Static nested class rules | p9 and p10 | Merge |
| Aggregation / HAS-A | p11, p59–60, p61–62 | Merge into one OO relationships lesson |
| GC collectors | p22–23, p52 (flags), p72–73 (ZGC/Shenandoah Java 17) | One GC lesson with a version timeline |
| Thread pool overview | p26 (parallelism tools), p28–33 | — |
| Exception basics vs Exception vs Error | p2–3 and p56 | Merge |
| Future limits | p33–34 text and slide p34_1 | — |
| shutdown vs shutdownNow | p32 text (wrong) and p48 image (right) | **Contradiction**; keep the image version |

### 4f. Privacy/publishing note

- **p48**: `Paths.get("C:\\Users\\amiz.azad\\Self Learning\\SelfLearningJava\\src\\data.txt")` contains the author's local username and path. Replace with a generic path before publishing.
- **p21, p44**: sample name "Amiz" in example data. Harmless, but consider neutral names.
- Video screenshots (p25–p49) are third-party content. Redraw them; don't embed.

---

## 5. Overlaps with other PDFs in the set

Pages in other PDFs come from a keyword scan of their extracted text plus headings (OBS); I haven't read them in full. Overlaps marked **(contradiction risk)** are where this PDF has known errors or a different take.

| Topic (Java pages) | Other PDF (pages) | Note |
|---|---|---|
| Producer-consumer, wait/notify, Condition (Java 15, 17–18, 36) | **Code** p7–11 (producer-consumer with synchronized/wait-notify, Condition + ReentrantLock, second synchronized variant) | Code PDF has the worked examples that Java PDF lacks. Use them together; check the Code versions use while-loops around wait/await |
| ReentrantLock (Java 36–38) | **Code** p8–9 | — |
| CompletableFuture / ExecutorService (Java 28–35) | **Code** p13–14 | Check for the same `executor.submit → CompletableFuture` error |
| String pool / `==` vs equals (Java 4, 7) | **Code** p6 (a==b, a==c… quiz) | Good quiz material for the interactive page |
| Static block / instance block order (Java 8–9) | **Code** p30–31 (Static block → main → instance block → constructor) | Code PDF covers instance initializers; Java PDF doesn't |
| equals/hashCode contract (Java 60) | **Code** p29–30, p34–35 (HashMap with custom key); **Data_Structures** p15; **Design_Patterns** p4, p6; **Hibernate** p24 | Major duplication. Pick one canonical lesson |
| HashMap vs ConcurrentHashMap, HashMap internals (Java 60–61) | **Data_Structures** p2–3, p15–17 (HashMap implementation); **Code** p32–33 (HashSet internals) | Possible contradiction on Java 7 vs 8 internals; compare |
| Overloading vs overriding (Java 11) | **Code** p33 (method overloading with inheritance) | Contradicts the Java PDF's "within a single class" (F20) |
| Diamond problem (Java 55–56) | **Code** p28 (keyword hit "diamond"; V2: may be the diamond operator) | Check |
| Legacy classes Vector/Stack/Hashtable (Java 8) | **Data_Structures** p1, p3, p9–12 (Vector synchronized, capacity 10, Stack extends Vector) | Java PDF's "not part of core API" claim conflicts with DS coverage **(contradiction risk)** |
| Fail-fast/fail-safe, Iterator (Java 62–64) | **Data_Structures** p13–14 (Iterator/HashSet); **Design_Patterns** p34–35 (Iterator pattern) | — |
| Comparable/Comparator, sorting (Java 58–59, 44–45) | **Code** p12, p15–16, p19 ("Sorting in Java"); **Design_Patterns** p24 (Strategy pattern with Comparator) | — |
| Streams / lambdas / Optional (Java 42–48, 62) | **Code** p2, p5–6, p11–19 (Java 8 coding questions); **Hibernate** p3, p23; **Spring** p2 (Optional) | Code PDF = practice problems; link to them as exercises |
| Shallow vs deep copy; cloning (Java 56–58) | **Design_Patterns** p11–13 (Prototype pattern, shallow/deep copy) | Duplicate |
| Singleton vs Immutable (Java 57–58) | **Design_Patterns** p1–6 (Singleton: eager, lazy, synchronized, double-checked + **volatile**, enum, serialization + readResolve); **Spring** p1, p15 (singleton scope) | Java PDF's singleton row is thin; DP has the depth |
| Serialization & serialVersionUID (Java 20–22) | **Design_Patterns** p3–6 (Singleton + serialization/readResolve); **Hibernate** p6, p24; **Spring** p20–21; **Apache_Kafka** p4 (serializers) | Different meanings (Java object streams vs JSON/Kafka serdes); clarify |
| volatile / double-checked locking (Java 25) | **Design_Patterns** p2 (volatile prevents reordering in DCL) | The DP explanation (reordering) is better than the Java PDF's "local cache" model |
| ThreadLocal & Spring context holders (Java 26) | **Spring** (keyword scan found no hit for ContextHolder) | No overlap found |
| Optimistic locking (Java 52) | **Hibernate** p6 (session.lock / pessimistic lock mode); **Database** p6–9 (transactions, isolation, ACID, deadlocks) | Belongs with Database/Hibernate. Move it there |
| Deadlock (Java 18, 35–36) | **Database** p9 (deadlocks from locking in ACID transactions) | Thread vs DB deadlocks: link, don't merge |
| Async microservice comms, pub/sub, RabbitMQ/Kafka (Java 67–68) | **Apache_Kafka** p1–4; **Design_Patterns** p32 (publish-subscribe/observer), p42–50 (microservices patterns) | Move to Kafka / system-design section |
| Factory/Singleton mentioned with static nested classes (Java 9) | **Design_Patterns** p1–10 | — |
| Composition / aggregation (Java 59–62) | **Design_Patterns** p8, p18, p22 (composition over inheritance, Decorator, Composite) | — |
| Exceptions (Java 2–3, 56) | **Code** p5, p7–14, p29; **Data_Structures** p4, p9–14 (exceptions from collections); **Spring** p19, p22 (exception handling) | — |
| Network protocols / OSI / HTTP (Java 73–76) | **Spring** p11–20 (HTTP/REST); **Design_Patterns** p32 | Network section doesn't belong in a Java PDF; move it to a "Networking basics" module |
| Virtual threads + Spring Boot (Java 67) | **Spring** (no VT hits) | Spring PDF may need a VT note |
| JUnit/Mockito | (none found) | No overlap |

---

## 6. Prerequisites per major topic

| Topic (pages) | Learner must know first |
|---|---|
| Keywords: final/finally/finalize (1–2) | Classes and objects, inheritance, try/catch basics, what GC is |
| Exceptions (2–3, 56) | Class hierarchy/inheritance, method signatures, call stack |
| OOP trivia, pointers (3–4) | Primitive vs reference types, heap vs stack basics |
| JIT (4) | Compilation vs interpretation, bytecode, JVM vs JDK |
| Strings (4–8) | Objects/references, `==` vs `equals`, heap, immutability concept |
| Immutable class (5–6) | final, encapsulation, reference vs value copy, collections |
| static / nested / inner classes (8–10) | Class vs instance members, scope, object creation |
| Inheritance & polymorphism (11, 19–20, 55–62) | Classes, interfaces, method signatures, compile-time vs runtime types |
| Multithreading basics & Thread API (11–15) | OS processes vs threads, CPU cores, Runnable/lambdas |
| Synchronization, wait/notify, deadlock (15–18, 35–36) | Thread basics, shared mutable state, the idea of locks/monitors |
| Serialization (20–22) | I/O streams, interfaces (marker), class evolution/versioning |
| GC & JVM memory (22–25) | Heap vs stack, object reachability, JVM architecture overview |
| volatile, atomics, JMM (25, 27, 41–42) | CPU caches/reordering idea, synchronization, race conditions |
| ThreadLocal (25–26) | Thread pools, per-request processing in servers |
| Executors & thread pools (28–33) | Threads, Runnable/Callable, queues, BlockingQueue |
| Future / CompletableFuture (32–35) | Executors, functional interfaces (Supplier/Function/Consumer), lambdas |
| Locks: ReentrantLock, RW lock, Condition, Semaphore (36–40) | synchronized/monitors, try/finally, inter-thread communication |
| Interrupts & cancellation (14, 38–39, 48–49) | Thread states, blocking calls, exceptions |
| ForkJoinPool & parallel streams (40–41, 47) | Recursion/divide-and-conquer, executors, deques, streams |
| Lambdas, functional interfaces, streams, Optional (42–48, 62) | Interfaces, anonymous classes, generics basics, collections |
| Generics & wildcards (49–51) | Inheritance/subtyping, collections, type safety |
| JVM flags (51–52) | GC and memory-areas lesson |
| Classloaders (53–55) | Classpath, packages/modules, JVM startup |
| equals/hashCode, HashMap vs CHM, iterators (60–64) | Hashing, buckets, collections framework, concurrency basics |
| Virtual threads (64–67) | Platform threads, blocking IO, executors, thread pools, (ideally) CompletableFuture to see the contrast |
| Java 17 features (68–73) | Inheritance (sealed), switch/instanceof, immutability (records), Strings (text blocks), GC lesson |
| Async messaging (67–68) | Client/server, REST, basic distributed systems; Kafka PDF |
| Network protocols (73–76) | None Java-specific; basic networking vocabulary |

Suggested learning order: Core language → Strings → OOP → Exceptions → Collections tie-ins → Generics → Lambdas/Streams → JVM (classloading, memory, GC, flags) → Concurrency fundamentals → JMM/volatile → Locks & synchronizers → Executors → Futures/CF → ForkJoin/parallel streams → Cancellation → Virtual threads → Modern Java (17/21/25). Networking and messaging go to other modules.

---

## 7. Candidate interactive visuals / simulators

| # | Visual | Source pages | What the learner does |
|---|---|---|---|
| V1 | **Exception hierarchy explorer** | 2 (img), 56 | Click a class to see checked/unchecked, a typical cause, and whether `throws` is required; quiz "does this compile?" |
| V2 | **String pool simulator** | 4, 6–8 | Type `String a = "x"`, `new String("x")`, `.intern()`, concat; watch pool vs heap boxes and `==` results (reuse the Code PDF p6 quiz) |
| V3 | **JVM memory map** | 23–25, 27, 51–52 | Diagram of heap (Eden/S0/S1/Old), Metaspace, Code Cache, Direct memory, thread stacks; hover for the related flags (`-Xmx`, `-Xmn`, `-XX:MaxMetaspaceSize`…) |
| V4 | **Generational GC step-through** | 22–24 | Allocate objects into Eden; trigger a minor GC; survivors copy S0↔S1 with age counters; promote at the threshold; a full GC/compaction toggle; compare Serial/Parallel/G1(region view)/ZGC pause bars |
| V5 | **GC chooser + version timeline** | 22–23, 72–73 | Pick goals (latency/throughput/heap size), get a recommended collector; timeline of CMS removal, G1 default, ZGC generational |
| V6 | **Thread state machine** | 15 | Animated NEW → RUNNABLE ↔ BLOCKED / WAITING / TIMED_WAITING → TERMINATED; buttons fire `start`, `sleep(ms)`, `wait()`, `notify`, `join`, enter `synchronized`; shows the correct state (fixes F23) |
| V7 | **Visibility (volatile) demo** | 25 (imgs) | Two cores with caches; toggle volatile; see stale vs fresh reads; then a lost-update counter showing why volatile ≠ atomic, then AtomicInteger CAS |
| V8 | **Race condition timeline stepper** | 41–42 (imgs) | Step interleavings of `count++` and check-then-act on a map; switch to `synchronized`/`putIfAbsent`; see the outcome |
| V9 | **Instance lock vs class lock** | 16–17 | Threads try `c1.counter()`, `c3.counter()`, `Counter.staticCounter()`; show which monitor each holds and who blocks |
| V10 | **Deadlock builder** | 18, 35–36 (imgs) | Drag lock acquisitions for 2–3 threads; show the wait-for graph cycle; apply "global ordering" or "tryLock timeout" fixes |
| V11 | **Thread pool simulator** | 28–32 (imgs + tables) | Configure core/max/queue type and capacity/keepAlive/rejection policy; submit tasks at a rate; watch threads spawn, queue fill, rejections (Abort/Discard/DiscardOldest/CallerRuns). Presets Fixed/Cached/Single/Scheduled (fix the SynchronousQueue = 0 capacity error) |
| V12 | **Pool-size calculator** | 28–29 | Input cores, wait time and compute time; output `cores × (1 + W/C)` with a memory warning |
| V13 | **Future vs CompletableFuture timeline** | 33–35 (imgs) | Main thread blocking on `get()` in a loop vs a non-blocking chain; show which pool or thread runs each stage (`thenApply` vs `thenApplyAsync`) |
| V14 | **ReentrantLock fairness / ReadWriteLock queue** | 37–38 | Queue of R/W threads (B(R), C(W), D(R), E(W), F(R)); step through grants under fair/unfair; show barging and writer-starvation prevention |
| V15 | **Semaphore permits** | 39–40 | N permits; threads acquire/release; queueing; `tryAcquire` |
| V16 | **ForkJoin work-stealing** | 40–41 (imgs) | Split a task recursively into per-thread deques; idle threads steal from the tail of busy deques |
| V17 | **Cooperative cancellation playground** | 14, 38–39, 48–49 | Task loop polls flag/interrupt; actions: `interrupt()`, `cancel(true)`, `shutdownNow()`, blocking-IO toggle (shows "can't interrupt JDBC") |
| V18 | **Stream pipeline visualizer** | 42–48 | Elements flow through filter → map/flatMap → sorted → skip/limit → reduce; lazy evaluation and short-circuiting shown; map vs flatMap side by side |
| V19 | **Functional interface matcher** | 43–44 | Given a lambda shape, pick Predicate/Function/Consumer/Supplier/Bi*; fixes the `Function<T,R>` order |
| V20 | **Generics PECS sandbox** | 49–51 | Choose `List<? extends Number>`, `List<? super Integer>`, `List<?>`; attempt add/get; compiler verdict shown (corrects F71) |
| V21 | **ClassLoader delegation animator** | 53–55 | Request `java.lang.String`, `java.sql.Driver`, `com.app.Foo`; watch parent-first delegation up and down; show `getClassLoader()` result (null/platform/app) |
| V22 | **HashMap vs ConcurrentHashMap bucket simulator** | 60–61 (+ Data_Structures PDF) | Insert keys, view buckets/collisions/treeification; concurrent puts lock only one bin; show equals/hashCode contract failures with a bad key |
| V23 | **Fail-fast iterator demo** | 63–64 | Step an iterator; modify the list directly vs via `iterator.remove()`; modCount/expectedModCount counters; switch to CopyOnWriteArrayList snapshot |
| V24 | **Platform vs virtual threads** | 64–67 | Slider for concurrent blocking tasks; carrier threads mount/unmount virtual threads on sleep/IO; memory meter; pinning toggle (synchronized pre/post JDK 24) |
| V25 | **Diamond / default-method resolver** | 55–56 | Build class + interfaces with default methods; tool says which method wins or that a compile error forces an override |
| V26 | **Serialization version-compat lab** | 20–22 | Serialize v1; edit class (add/remove field, change type, toggle explicit UID, transient); predict the deserialization result |
| V27 | **Java version feature timeline** | 68–73 (+ missing 21/25) | Interactive timeline from Java 5 to 25 (generics, lambdas, modules, var, records, sealed, patterns, VT, scoped values); fixes the "Java 8 generics" error |
| V28 | (Networking module) **OSI vs TCP/IP layer mapper + encapsulation** | 74–76 (img p75) | Drag protocols to layers; watch headers wrap/unwrap through layers |

---

## Summary counts

- Pages: 76, all mapped to topics.
- Images: 60 (26 diagrams, 10 slides, 15 code screenshots, 9 tables), all viewed. About 40 add information beyond the text.
- Tables: 21 in text + 9 in images = 30.
- Code: ~92 blocks in text + 15 code images.
- Issues logged: 92 factual (≈30 high), 25 outdated, ~40 typo/extraction, 13 duplicate clusters, plus thin areas and privacy notes.
