# Phase 4 notes — group g5 (lessons 5.1, 5.4, 6.1, 6.3, 6.4 + sim-gc)

Written 2026-12-07. JDK used for every run: Eclipse Temurin 25.0.5.1+2 (`$USERPROFILE/.jdks/jdk-25.0.5.1+2`).
Verification programs: `SCRATCH/verify/<lessonId>/`. Fetched pages (HTML + text): `SCRATCH/web/g5/`.
Glossary: `_research/phase4/glossary-g5.json` (44 new keys; `content/glossary.js` had only HashMap and site terms, so none were reusable).

Files written:
- `content/lessons/m05/5.1.js`, `content/lessons/m05/5.4.js`, `content/lessons/m06/6.1.js`, `content/lessons/m06/6.3.js`, `content/lessons/m06/6.4.js`
- `js/widgets/sim-gc.js` (assigned bespoke simulator), `tests/e2e/sim-gc.test.js`

## New sources fetched this session (all curl, HTTP 200, retrieved 2026-12-07)
1. JVMS SE 25 ch. 2 (§2.5 Run-Time Data Areas) — https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-2.html
2. GC Tuning Guide 25: Garbage Collector Implementation — https://docs.oracle.com/en/java/javase/25/gctuning/garbage-collector-implementation.html
3. GC Tuning Guide 25: Factors Affecting GC Performance — https://docs.oracle.com/en/java/javase/25/gctuning/factors-affecting-garbage-collection-performance.html
4. GC Tuning Guide 25: Ergonomics — https://docs.oracle.com/en/java/javase/25/gctuning/ergonomics.html
5. GC Tuning Guide 25: Available Collectors — https://docs.oracle.com/en/java/javase/25/gctuning/available-collectors.html
6. GC Tuning Guide 25: Parallel Collector — https://docs.oracle.com/en/java/javase/25/gctuning/parallel-collector1.html (read, not cited in a lesson)
7. GC Tuning Guide 25: G1 — https://docs.oracle.com/en/java/javase/25/gctuning/garbage-first-g1-garbage-collector1.html
8. JVM Guide 25: Native Memory Tracking — https://docs.oracle.com/en/java/javase/25/vm/native-memory-tracking.html
9. Troubleshooting Guide 25: memory leaks / OutOfMemoryError messages — https://docs.oracle.com/en/java/javase/25/troubleshoot/troubleshooting-memory-leaks.html
10. The java Command (JDK 25) — https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html
11. System javadoc (25) — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/System.html
12. java.lang.ref package summary (25) — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ref/package-summary.html
13. JLS SE 25 ch. 12 (§12.6) — https://docs.oracle.com/javase/specs/jls/se25/html/jls-12.html
14. HotSpot Glossary — https://openjdk.org/groups/hotspot/docs/HotSpotGlossary.html
15. Shipilëv, JVM Anatomy Quark #4: TLAB allocation — https://shipilev.net/jvm/anatomy-quarks/4-tlab-allocation/
16. Java Tutorials: Deadlock — https://docs.oracle.com/javase/tutorial/essential/concurrency/deadlock.html
17. Java Tutorials: Starvation and Livelock — https://docs.oracle.com/javase/tutorial/essential/concurrency/starvelive.html
18. AbstractQueuedSynchronizer javadoc (25) — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/locks/AbstractQueuedSynchronizer.html

Re-used phase-2 sources (dated 2026-12-02 as in phase 2): Thread/Thread.State/Object/Runtime/ThreadMXBean javadoc, ReentrantLock/RRWL/StampedLock/Condition/LongAdder javadoc (cached text in `SCRATCH/web/api/`), JLS 27 ch. 17, JEPs 122, 197, 271, 363, 374, 421, 444, 491, JDK 7/23/24/26 release notes.

**Fetch failures this session: none.** (WebFetch was not used; curl returned 200 for all 18 URLs.)

## Per lesson

### 5.1 JVM architecture & memory areas
Sources added: 1, 4, 8, 9, 10, 14, 15 (+ JEP 122/197, JDK 7 notes from phase 2).
Programs (`verify/5.1`):
- `PrintFlagsFinal` with `-XX:MaxRAM=2g`: InitialHeapSize 33554432 (32 MiB), MaxHeapSize 536870912 (512 MiB), MaxRAMPercentage 25; with `MaxRAMPercentage=75`: 1610612736 (1536 MiB). `MaxRAM=4g`: 1 GiB; at 75%: 3221225472 (3 GiB).
- Defaults: ReservedCodeCacheSize 251789312 (240 MiB), SegmentedCodeCache true, InitialTenuringThreshold 7, MaxTenuringThreshold 15, MaxMetaspaceSize unlimited, ThreadStackSize 0 (Windows: OS default), UseTLAB true, UseCompactObjectHeaders false (on 25).
- `-XX:+PrintCodeCache`: CodeHeap 'non-profiled nmethods' 120064Kb, 'profiled nmethods' 120064Kb, 'non-nmethods' 5760Kb.
- `Areas.java pools` (G1): G1 Eden Space / Old Gen / Survivor Space (heap); Metaspace, Compressed Class Space, 3 CodeHeaps (non-heap); buffer pools mapped, direct.
- Errors: `-Xmx64m` → `OutOfMemoryError: Java heap space` after 7×8 MB arrays; `Meta.java -XX:MaxMetaspaceSize=16m` → `OutOfMemoryError: Metaspace` after 2656 classes; SOE after 24448 frames (default) / 2388 (`-Xss256k`) — depth varies by run; direct buffers `-XX:MaxDirectMemorySize=16m` → "Cannot reserve 1048576 bytes of direct buffer memory (allocated: 16777216, limit: 16777216)".
- NMT summary at exit (`-XX:MaxRAM=2g`): Java Heap reserved 536870912; Class reserved ~1 GiB / committed 212276; Code reserved 253928472; GC committed 55810002; Thread committed 754328.
- `-XX:MaxPermSize=256m` / `-XX:PermSize=64m` → "Unrecognized VM option", JVM does not start.
Uncertain: container behaviour simulated with `-XX:MaxRAM` (the man page says MaxRAM defaults to the container limit); no real container was run. Stack-frame depths are run-dependent and labelled "about".

### 5.4 GC fundamentals (+ sim-gc)
Sources added: 2, 3, 5, 7, 10–14 (+ JEP 271, 363, 421 from phase 2).
Programs (`verify/5.4`):
- `Reach.java` (WeakReference per object, `System.gc()`): `A alive=true B alive=true C alive=true D alive=false E alive=false`; with `-XX:+DisableExplicitGC`: all alive, no GC line. G1 log: `Pause Full (System.gc())`.
- `Ages.java` with `-XX:+UseSerialGC -Xmn8m -Xmx64m -XX:MaxTenuringThreshold=3 -Xlog:gc,gc+age=trace`: ages 1→2→3, group leaves survivor table at GC(3) (second group at GC(4)); `gc+heap=debug`: Tenured 1171K→1372K at GC(3), →1472K at GC(4). This fixed the sim's rule: threshold T → promoted by minor GC #T+1.
- Full-GC phases: Serial "Phase 1: Mark live objects … Phase 4: Move objects"; Parallel "Marking Phase, Summary Phase, Forward, Adjust Pointers, Compaction Phase" → both mark-compact.
- G1 line: `GC(0) Pause Young (Normal) (G1 Evacuation Pause) 35M->1M(64M) 22.424ms`; `-XX:+PrintGCDetails` → "[warning][gc] -XX:+PrintGCDetails is deprecated. Will use -Xlog:gc* instead." and "CardTable entry size: 512"; `-XX:+PrintTenuringDistribution` → Unrecognized VM option; `finalize()` override → javac `[removal]` warning; defaults MaxTenuringThreshold 15, SurvivorRatio 8, NewRatio 2, MaxGCPauseMillis 200, G1HeapRegionSize 4 MiB (this machine).
- `sim-gc.test.js`: 23/23 checks (aging trail surv:1,surv:2,surv:3,old; cycle reclaimed; allocation failure; survivor overflow; compaction vs holes; leak → OOM; exercise e1 replay incl. dead-old→young nepotism; input validation; 44 px; no overflow at 360 px; no console errors).
Uncertain: SATB + write-barrier link is wrapped in `<span class="uncertain">` (G1 guide describes SATB but not the barrier). The simulator is labelled a simplified model and lists 7 omissions in-widget (sizes, adaptive threshold, TLABs, G1 regions/concurrency, card granularity, young not compacted in full GC, reference types). The "promotion would not fit → full GC first" rule is modelled after HotSpot's general behaviour as described in the G1 guide and the Serial/Parallel docs, not checked in source code.

### 6.1 Threads
Sources: phase-2 Thread/Thread.State/Runtime javadoc, JLS 17, JEP 444, JDK 23/26 release notes.
Programs (`verify/6.1`):
- `States.java`: NEW; RUNNABLE; sleep → TIMED_WAITING; TERMINATED; start twice → IllegalThreadStateException; BLOCKED on monitor; wait() → WAITING; notified while main holds monitor → BLOCKED; wait(5000)/join(1500)/parkNanos/tryLock(2s) → TIMED_WAITING; join()/park()/ReentrantLock.lock() → WAITING; busy loop → RUNNABLE.
- `Interrupts.java`: notes' loop alive & RUNNABLE 500 ms after interrupt, isInterrupted=true; fixed loop exits; sleep interrupted → flag false in catch, true after re-interrupt; isInterrupted() ×2 = true true, interrupted() ×2 = true false; pre-set flag → sleep throws after 0 ms; socket read stays RUNNABLE after interrupt, released by close ("SocketException: Socket closed"); daemon flags; vt.setDaemon(false) → IllegalArgumentException "'false' not legal for virtual threads"; setDaemon after start → IllegalThreadStateException.
- `BlockedInterrupt.java`: BLOCKED thread stays BLOCKED after interrupt, flag true once inside; waiting thread interrupted while monitor held → BLOCKED, then InterruptedException; `run()` prints main, `start()` prints worker; builder name "pool-1".
- `legacy/`: `stop()` → UnsupportedOperationException + [removal] warning; `getId()` deprecation warning; `suspend/resume` → "cannot find symbol". `hook/`: notes' `addShutdownHook(Runnable)` → "incompatible types"; fixed hook prints after non-daemon worker; `halt()` skips hook; daemon thread never printed.
Uncertain: none new (destroy()/stop(Throwable) JDK 11 removal relies on phase-2 doc comparison A5).

### 6.3 Intrinsic locks
Sources added: 16, 17 (+ phase-2 JLS 17, Object, ThreadMXBean, JEP 491, JEP 374, JDK 24 notes).
Programs (`verify/6.3`):
- `Monitors.java`: IMSE "current thread is not owner" for wait/notify; static sync not blocked by instance lock (0 ms); other instance not blocked; same instance BLOCKED; reentrancy; holdsLock false after exception; wait releases, sleep keeps (probe BLOCKED).
- `IfVsWhile.java` (2 runs): if → `[consumer-1 took 42, consumer-2 took null]`; while → one take, other still waiting.
- `Deadlock.java` + `SelfDump.java`: both BLOCKED, findDeadlockedThreads 2 threads, jcmd "Found one Java-level deadlock … Found 1 deadlock."; ordered version terminates, findDeadlockedThreads null.
- `VtDeadlock.java`: ReentrantLock cycle, platform threads → 2 threads (states WAITING), virtual threads → null.
- `-XX:+UseBiasedLocking` → Unrecognized VM option.
Uncertain: exact JDK version that made biased locking obsolete (phase 2 E7: JDK 18 from search snippets) — lesson says only "later made obsolete". Starvation remedies (shorter critical sections, fairness) are general practice, consistent with the Oracle tutorial's definition and the ReentrantLock fairness javadoc.
Spec deviation: spec asked for a W3 "deadlock builder" simulator; not assigned to g5, so the lesson uses a stepper (wait-for graph, 6 frames) + codecompare (Code p7).

### 6.4 Explicit locks & atomics
Sources added: 18 (+ phase-2 lock/atomic javadoc, JEP 444/491).
Programs (`verify/6.4`):
- `Locks.java`: holdCount 2→1 (still locked); unlock not held → IMSE; await without lock → IMSE; lockInterruptibly → InterruptedException, lock() stays WAITING and acquires later with flag true; read-lock upgrade tryLock(1s)=false; downgrade writeLocked=false readHoldCount=1; readLock().newCondition() → UOE; StampedLock second tryWriteLock()=0; validate true→false; StampedLock instanceof Lock false; CAS 5→6 true, stale false, 6→7 true; 64×100000: LongAdder 6400000, AtomicLong 6400000, max 6399999.
- `Barging.java` (2 runs, 300 trials each): untimed tryLock() barged 180 and 173; tryLock(0,SECONDS) 0 and 0. (First attempt in Locks.java was confounded because the queued thread released immediately; fixed by having it hold the lock 20 ms.)
- `RwQueue.java` (2 runs): fair and non-fair both granted A:R, B:R, C:W, D:R, E:W, F:R; 4 queued after arrivals.
- `NoFinally.java`: writer died with NumberFormatException, writeLocked=true, reader tryLock(1s)=false.
- `Inc.java`: `value.increment()` → "cannot find symbol".
Uncertain: non-fair RW order matched fair order in our runs, but the javadoc says it is unspecified — the lesson says so. LongAdder internals limited to what the javadoc states.
Spec deviation: spec asked for a W3 "lock-queue simulator"; not assigned, so the worked example is a 6-frame stepper built from the verified grant order, plus the W8 tableviz the spec also requested.

## Test results (final)
- `node tests/validate-lessons.js --glossary _research/phase4/glossary-g5.json 5.1 5.4 6.1 6.3 6.4` → 5/5 valid, no warnings.
- `node tests/e2e/lessons.test.js 5.1 5.4 6.1 6.3 6.4` → 45/45 (final run). One earlier full run reported `[360] 6.4 no horizontal scroll` once, while a killed background test run may still have been competing for the CPU; an overflow probe at 360 px found scrollWidth = clientWidth (only `<pre>` code scrolls internally), and 6 reruns (2× 6.4 alone, 3× 6.3+6.4, 1× all five) all passed. Treat as a possible timing flake in the 400 ms post-render check.
- `node tests/e2e/sim-gc.test.js` → 23/23.

## Open questions
1. 6.3 and 6.4 specs call for W3 simulators (deadlock builder, lock queue) that no group was assigned; worth building later if the stepper versions feel too passive.
2. `sim-gc.js` injects its own `<style>` element (scoped `.gc …` rules) because `css/*` is off limits; the maintainers may want to move those rules into `css/widgets.css`.
3. `sim-gc.js` exposes `slot.gcApply(op)` in addition to the `slot.gcState()` test hook, so the e2e test can replay exercise e1; remove it if test hooks should be read-only.
4. 5.1 container numbers are simulated with `-XX:MaxRAM`; a real Linux container run (cgroup v2) would confirm them on the target platform.
