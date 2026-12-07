# Phase 4 notes — group g6 (lessons 6.5–6.9, sims threadpool + blockingqueue)

Date: 2026-12-07. JDK for every run: Temurin 25.0.5.1 (`$USERPROFILE/.jdks/jdk-25.0.5.1+2`). Comparisons also ran on Temurin 21.0.12.1 (`temurin-21.0.12.1`).
Programs live in `SCRATCH/verify/<lessonId>/` (SCRATCH = the session scratchpad named in AUTHORING.md). JDK 25 sources were read from the JDK's own `lib/src.zip` (extracted to `SCRATCH/jdksrc/`).
Facts otherwise come from `_research/phase2/java-concurrency.md` and its cached pages in `SCRATCH/web/` (retrieved 2026-12-02/03).

## Files written
- `content/lessons/m06/6.5.js` … `6.9.js`
- `js/widgets/sim-threadpool.js`, `js/widgets/sim-blockingqueue.js` (assigned bespoke sims)
- `tests/e2e/sim-threadpool.test.js`, `tests/e2e/sim-blockingqueue.test.js`
- `_research/phase4/glossary-g6.json` (23 new terms)

## New sources (researched in this phase)
1. B. Goetz, "Java theory and practice: Thread pools and work queues", IBM developerWorks (2002), archived copy — https://web.archive.org/web/20110515120140/http://www.ibm.com/developerworks/library/j-jtp0730/index.html — retrieved 2026-12-07. Gives the sizing rule N*(1+WT/ST) and warns about other resource limits. Used in 6.7 (OUTLINE decision 4 satisfied for this form of the formula).
   - The JCiP §8.2 form with U_cpu is still **unverified** (book not available) and is shown in 6.7 inside `<span class="uncertain">`.
2. JDK 25 `src.zip` (ThreadPoolExecutor.execute, the four policies, SynchronousQueue LIFO/FIFO note, CompletableFuture Signaller implements ManagedBlocker) — local primary source, read 2026-12-07.
All other web sources cited in the lessons are Phase 2 sources (retrieved 2026-12-02/03) re-read from the cache; the Spring Boot page and JEP 444/491/505/506/533/543 texts were re-checked for exact wording.

## Per lesson: verification programs and key outputs

### 6.7 Executors & thread pools (`verify/6.7`)
- `Pool.java`: latch-controlled tasks through a real ThreadPoolExecutor, 120 ms settle after each step.
  - A core2/max4/ABQ(2)/Abort, 8 tasks: running T1,T2,T5,T6; queue [T3,T4]; T7,T8 REE. Complete T1 → worker-1 takes T3; T2 → worker-2 takes T4. Idle 800 ms with keepAlive 400 → pool 2.
  - B LBQ: pool 2, queue 6, remainingCapacity 2147483641.
  - C SQ core2/max4: T3,T4 start threads 3–4; T5,T6 rejected; after T1 completes, T7 reuses worker-1.
  - D cached shape: 3 threads; T4 reuses worker-1.
  - E CallerRuns: T7 ran on `main`; execute returned after ~328 ms.
  - F Discard: T7,T8 dropped; G DiscardOldest: queue [T4,T7] then [T7,T8]; T7,T8 later ran.
  - H core0/max4/ABQ(2): T1 → pool 1 running T1; T2,T3 queued; T4–T6 new threads; T7,T8 rejected.
  - I shutdown: T7 REE; queue still ran; terminated. I2 CallerRuns after shutdown: T2 silently discarded (ranOn null).
  - J shutdownNow: returned [T3,T4]; 4 tasks interrupted; terminated. J2 (busy-loop tasks): pool stays 4, not terminated until released.
  - K allowCoreThreadTimeOut: pool 2 → 0 after keepAlive.
  - L core1/max1/SQ/DiscardOldest: second submit → **StackOverflowError** (recursive execute).
  - N core10/max100/ABQ(300), 411 tasks: pool 100, queue 300, first rejected T401, 11 rejected.
- `Ex1.java` (exercise e1): a) threads 3, queue [T2,T3], rej [T6]; b) 3, [T4,T5,T6], none; c) 2, [], [T3..T6]; d) 2, [T2,T3], [T5,T6].
- `Factories.java`: fixed = TPE(4,4,0,LBQ); cached = TPE(0,MAX,60000ms,SQ); scheduled = STPE core2 max MAX keepAlive 10 ms DelayedWorkQueue; single = AutoShutdownDelegatedExecutorService; workStealing = ForkJoinPool; VT = ThreadPerTaskExecutor. Default factory thread daemon=false. IntStream.of(1000) → 1 task; range → 1000. close() ~467 ms for 4×200 ms on 2 threads. Future.cancel(true) interrupted a sleeping task; state CANCELLED. availableProcessors 12.
- `EvenOddExec.java` (notes Code p13–14): printed 1–10 then hung; killed by 6 s timeout (exit 124).

### 6.6 Concurrent collections (`verify/6.6`)
- `Coll.java`: ABQ(2) offer(3)=false, put(3) thread WAITING, take→1 then queue [2,3], add → IllegalStateException "Queue full", offer(4,50ms)=false. SQ offer=false, size 0, remainingCapacity 0, peek/poll null; with waiting taker offer=true. LBQ() remainingCapacity 2147483647; CLQ instanceof BlockingQueue false. Word count 4×100,000: merge 400,000 ×3; check-then-act 381,927 / 382,136 / 386,546. CHM null key/value NPE; HashMap accepts. COW iterate+add saw "1 2 3", list [1,2,3,99]; ArrayList CME; CHM put during iteration no exception. computeIfAbsent+LongAdder 200,000. Poison pill: consumed 100, sum 5050.
- `BQSteps.java`: step-by-step actor harness for all seven simulator scenarios (abq, sq, sqfair, pill, waiters, producers, lbq); output `bqsteps-out.txt`. Key: non-fair SQ matched the most recent waiting producer (P2), fair SQ the first (P1); ABQ waiters released FIFO.
- `Company15a.java`: notes' 15a with 2 producers + 2 consumers, 1 s × 5 runs: overwritten 13,742–26,491 and double-consumed ≈ equal per run (≈30% of puts).
- `Exercises.java`: e1 (3 producers × 50, 4 consumers) consumed 150 and exited; e2 word frequency total 1,000,000.

### 6.5 Synchronizers (`verify/6.5`)
- `Sync.java`: CyclicBarrier(3, merge) 2 rounds → merges 2 (on pool-1-thread-3, then -2); latch(2) after 3 countDowns count 0, await immediate; Semaphore(2)+release → 3; cross-thread release OK; Phaser 3 parties → phase 1 → phase 2 with 2 parties → terminated; Exchanger swap; broken barrier: w1 InterruptedException, w2 BrokenBarrierException, reset() → not broken; two-semaphore even/odd 1000/1000; start gate spread 207 µs.
- `SemTiming.java`: Semaphore(3), 5×100 ms: round 0 739 ms (startup), rounds 1–2: tasks 1–3 0–115 ms, 4–5 115–225/233 ms.
- `Gate.java`: start-gate exercise helper works and rethrows failures.

### 6.8 Fork/Join & CompletableFuture (`verify/6.8`)
- `CF.java`: commonPool parallelism 11 (12 CPUs), worker daemon=true. thenCombine 300/500 ms (first run 582 ms). orTimeout(400)+exceptionally → plain TimeoutException at 448 ms; with a thenApply between → CompletionException(TimeoutException). completeOnTimeout → "default". Stage threads: before completion → pool-A; after completion → main; Async no executor → commonPool-worker-1; Async(pool) → pool-A. cancel(true): true, task finished normally, join → CancellationException. supplyAsync failure: join CompletionException, get ExecutionException, exceptionally sees CompletionException (source and after thenApply); completeExceptionally(ISE) → ISE. anyOf a, allOf null. FJ sum 50000005000000, leaves 1024, steals 43. ForkJoinPool instanceof ScheduledExecutorService true.
- `Combine.java`: thenCombine runs 728 / 520 / 517 / 508 ms.
- `Par1.java` with common.parallelism=1: JDK 21 → Thread-0/1/2; JDK 25 → commonPool-worker-1 ×3.
- `Chain1.java`: notes' 4-stage chain on a 1-thread pool: all on pool-1-thread-1.
- `F46.java`: javac 25 error "incompatible types: no instance(s) of type variable(s) T exist so that Future<T> conforms to CompletableFuture<String>".
- `FanOut.java`: [A=650, B=660, C=-2, D=-1] in 542 ms.

### 6.9 Virtual threads (`verify/6.9`)
- `VT.java`: VT daemon true, priority 5 (setPriority(10) ignored), name '', setDaemon(false) IAE; 10,000×sleep(1 s) 1,448 ms; Semaphore(50) 1,000×100 ms 2,300 ms peak 50; getAllStackTraces excludes VT; ScopedValue get/isBound/orElse("none")/NoSuchElementException/orElse(null) NPE/nested outer/inner/outer/plain thread not inherited.
- `Pin.java` (1 carrier): JDK 21 other VT ran at 510–512 ms (after holder left synchronized); JDK 25 at 61–69 ms.
- `NoJoin.java`: printed nothing in 20/20 runs.
- `SC.java` (--enable-preview): success after 435 ms incl. startup; failure → FailedException cause ISE at 107 ms; sibling interrupted at 95 ms. Without --enable-preview javac error "StructuredTaskScope is a preview API and is disabled by default".
- `Ex69.java`: e1 1000 pages in order, peak 50; e2 Response with scoped id; failure FailedException.

## Simulators
- `sim-threadpool.js`: models execute() exactly as in JDK 25 source (incl. the zero-worker recheck), ABQ/LBQ/SQ, 4 policies (CallerRuns discards after shutdown, DiscardOldest+SQ → StackOverflowError), keep-alive, allowCoreThreadTimeOut, shutdown/shutdownNow with interruptible toggle, constructor validation. 11 scenarios. Test hook `slot.tpState()`. 26/26 checks in `tests/e2e/sim-threadpool.test.js`, every one mapped to a JDK 25 run above.
- `sim-blockingqueue.js`: ABQ/LBQ/SQ (fair + non-fair), put/offer/take/poll/poison pill for P1,P2,C1,C2. 7 scenarios replayed step-for-step against BQSteps.java output. Test hook `slot.bqState()`. 15/15 checks.
- Both reuse the `hm-*` CSS classes from sim-hashmap (css/* is off limits) plus a few inline styles.
- Modelling simplifications (documented in the file headers): time is discrete (1 s ticks); when several workers finish in the same tick they take queue items in worker-id order; idle workers on ABQ/LBQ are fed in longest-idle order; SQ non-fair hand-off goes to the most recent waiter (verified for 2 waiters only). Real pools can race at these boundaries.

## Uncertain items (marked in pages)
- 6.7: JCiP §8.2 formula with U_cpu (book not checked) — `uncertain` span.
- 6.6: why CHM forbids null (Lea mailing-list explanation, not fetched) — `uncertain` span; interview bullet phrased as an argument, not a quote.
- 6.9: platform-thread stack ≈1 MB vs VT few KB — `uncertain` span (not measured, platform-dependent).
- Timings are from one Windows 11 machine with 12 logical CPUs; Windows sleep granularity adds ~10–15 ms. Lessons say "measured" and give the numbers.
- Spec said 6.8's orTimeout+exceptionally gets "CompletionException wrapping TimeoutException"; the run showed a plain TimeoutException when attached directly. The lesson teaches the verified behaviour (both cases).
- Spec said 6.7's interview answer is "411th task rejected"; actually the 401st is the first rejection (411th is the 11th). Lesson states this.

## Fetch failures
- Google search did not return the IBM developerWorks page directly; https://www.ibm.com/developerworks/library/j-jtp0730/index.html now redirects to an IBM Developer landing page without the article (HTTP 200, no article text). Recovered via the Internet Archive copy (2011 snapshot). No other fetch failures in this phase (all other sources were Phase 2 cached copies).

## Open questions
1. 6.5 spec asked for a W3 synchronizer simulator; only threadpool and blockingqueue sims were assigned, so 6.5 uses a stepper (timeline frames from the measured run) and a decision tree. A synchronizer sim could be added later.
2. 6.8 spec asked for a work-stealing mini-sim (V16); replaced by a leaf-count calculator and a thread-placement stepper (no bespoke sim assigned).
3. 6.9 spec asked for a platform-vs-virtual sim (V24); replaced by a Little's Law calculator and a tableviz of the measured pinning runs.
4. Glossary keys `virtual-thread`, `semaphore`, `blocking-queue` may also be defined by groups writing 6.1–6.4; merge should keep one definition.
5. JDK 27 StructuredTaskScope API (ExecutionException, R_X type parameter) is taught from JEP 533 text only; JDK 27 is not installed, so not run.
