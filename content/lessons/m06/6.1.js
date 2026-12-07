/* Lesson 6.1 — Threads: creation, lifecycle & states, interrupts, daemon threads.
   Facts: Thread and Thread.State javadoc (Java SE 25/27), JLS ch. 17, Runtime javadoc, JEP 444, Oracle JDK 23/26
   release notes. Every state, exception and output below was produced on Temurin 25.0.5.1 on 2026-12-07
   (programs in scratchpad verify/6.1: States, Interrupts, BlockedInterrupt, legacy/, hook/). */
LP.registerLesson({
  id: '6.1',
  title: 'Threads: creation, lifecycle, states and interrupts',
  objectives: [
    'Start a platform thread correctly and explain why <code>run()</code> is not <code>start()</code>.',
    'Predict the <code>Thread.State</code> after sleep, wait, join, park, entering <code>synchronized</code> and <code>ReentrantLock.lock()</code>.',
    'Distinguish <code>interrupt()</code>, <code>isInterrupted()</code> and <code>Thread.interrupted()</code>, and write a cancellation loop that restores the interrupt flag.',
    'Explain daemon threads, shutdown hooks and why <code>stop</code>, <code>suspend</code> and <code>resume</code> were removed.'
  ],
  sections: [
    {
      id: 'create',
      title: 'Creating and starting a thread',
      html: `
<p>A thread is an independent path of execution with its own stack (lesson 5.1) that shares the heap with every other thread. You give it work as a <code>Runnable</code> and then call <code>start()</code>:</p>
<pre><code class="language-java">Runnable task = () -&gt; System.out.println("on " + Thread.currentThread().getName());

Thread t = new Thread(task, "worker");                   // classic constructor
t.start();                                               // new thread runs task.run()

Thread p = Thread.ofPlatform().name("pool-", 1).start(task);   // builder API (JDK 21+)
Thread v = Thread.ofVirtual().start(task);               // virtual thread (lesson 6.9)</code></pre>
<p>Extending <code>Thread</code> also works (the notes, Java p13, show both), but passing a <code>Runnable</code> keeps the task separate from the mechanism that runs it, which is what executors (lesson 6.7) need. In real services you rarely create threads by hand; you submit tasks to an executor.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: calling <code>run()</code> instead of <code>start()</code></span>
<p><code>run()</code> is an ordinary method call on the <em>current</em> thread. On JDK 25, <code>r.run()</code> printed <code>run() on: main</code>, and <code>r.start()</code> printed <code>run() on: worker</code>. Calling <code>start()</code> a second time throws <code>IllegalThreadStateException</code>: a thread runs at most once.</p></aside>
<p><strong>Who decides which thread runs?</strong> For platform threads, the operating system's scheduler. The notes (Java p15) say the scheduler is "part of JVM" and "decides the priority"; it is not, and priorities (1–10, default 5) are only hints that the javadoc makes no promises about. Virtual threads are scheduled by the JDK onto a few carrier threads, and their priority is fixed at 5.</p>`
    },
    {
      id: 'states',
      title: 'The six thread states',
      html: `
<p><code>Thread.getState()</code> returns one of six <dfn data-g="thread-state">Thread.State</dfn> values. The javadoc stresses that they are JVM states and "do not reflect any operating system thread states".</p>
<div class="table-scroll"><table><thead><tr><th scope="col">State</th><th scope="col">Meaning</th><th scope="col">Typical cause</th></tr></thead>
<tbody>
<tr><td>NEW</td><td>Created, not started</td><td><code>new Thread(r)</code></td></tr>
<tr><td>RUNNABLE</td><td>Running, or ready to run, or blocked inside the OS (for example a socket read)</td><td><code>start()</code>, CPU work, native I/O</td></tr>
<tr><td>BLOCKED</td><td>Waiting to enter a monitor, or to re-enter it after <code>wait()</code></td><td><code>synchronized</code> held by another thread</td></tr>
<tr><td>WAITING</td><td>Waiting with no time limit</td><td><code>Object.wait()</code>, <code>join()</code>, <code>LockSupport.park()</code> (and so <code>ReentrantLock.lock()</code>)</td></tr>
<tr><td>TIMED_WAITING</td><td>Waiting with a time limit</td><td><code>sleep(ms)</code>, <code>wait(ms)</code>, <code>join(ms)</code>, <code>parkNanos</code>, <code>tryLock(timeout)</code></td></tr>
<tr><td>TERMINATED</td><td><code>run()</code> has returned or thrown</td><td>Task finished</td></tr>
</tbody></table></div>
<div class="callout"><span class="callout-title">Worked example: printing the state at each step (JDK 25)</span>
<pre><code class="language-bash">new Thread(r):                      NEW
after start():                      RUNNABLE
in Thread.sleep(300):               TIMED_WAITING
enter synchronized held by main:    BLOCKED
in lock.wait():                     WAITING
notified, main still holds lock:    BLOCKED      ← must re-acquire the monitor first
in target.join():                   WAITING
in target.join(1500):               TIMED_WAITING
in LockSupport.park():              WAITING
waiting in ReentrantLock.lock():    WAITING      ← parks, so not BLOCKED
waiting in tryLock(2s):             TIMED_WAITING
busy loop:                          RUNNABLE
after run() returns:                TERMINATED</code></pre>
<p>Two results surprise people. A thread woken by <code>notify()</code> goes to BLOCKED, not RUNNABLE, until the notifier leaves the <code>synchronized</code> block. And a thread queued on a <code>ReentrantLock</code> shows WAITING, because j.u.c locks park threads; only monitors (<code>synchronized</code>) produce BLOCKED.</p></div>
<p>Explore the transitions below. The red buttons are tempting moves that fail, each with the exception JDK 25 actually threw.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (notes, Java p15): "sleep and timed join/wait reach WAITING"</span>
<p>They reach <strong>TIMED_WAITING</strong>. WAITING is for the untimed forms only. The notes also list a "Running" state; Java has none. A running thread is RUNNABLE.</p></aside>`,
      widget: {
        type: 'statemachine',
        title: 'Thread.State: legal and illegal moves (JDK 25)',
        intro: '<p>Start in NEW and drive one worker thread. "Lock" means a monitor (<code>synchronized</code>) unless the label says <code>ReentrantLock</code>.</p>',
        initial: 'NEW', width: 640, height: 300,
        states: [
          { id: 'NEW', label: 'NEW', x: 90, y: 60, desc: 'created, not started' },
          { id: 'RUNNABLE', label: 'RUNNABLE', x: 320, y: 60, desc: 'running or ready to run (or inside a native blocking call)' },
          { id: 'TERMINATED', label: 'TERMINATED', x: 550, y: 60, desc: 'run() has finished; the thread can never run again' },
          { id: 'BLOCKED', label: 'BLOCKED', x: 100, y: 240, desc: 'waiting to enter (or re-enter) a monitor' },
          { id: 'WAITING', label: 'WAITING', x: 320, y: 240, desc: 'waiting with no timeout' },
          { id: 'TIMED_WAITING', label: 'TIMED_WAITING', x: 545, y: 240, desc: 'waiting with a timeout' }
        ],
        transitions: [
          { from: 'NEW', to: 'RUNNABLE', label: 'start()', note: 'The JVM creates the OS thread and it becomes RUNNABLE (whether or not it is on a CPU yet).' },
          { from: 'RUNNABLE', to: 'TERMINATED', label: 'run() returns or throws', note: 'The thread is finished. isAlive() is false from now on.' },
          { from: 'RUNNABLE', to: 'BLOCKED', label: 'enter synchronized held by another thread', note: 'Monitor entry is the only way into BLOCKED, apart from re-entry after wait().' },
          { from: 'BLOCKED', to: 'RUNNABLE', label: 'monitor becomes free and is acquired', note: 'The thread now owns the monitor and continues inside the synchronized block.' },
          { from: 'RUNNABLE', to: 'WAITING', label: 'wait() / join() / park() / ReentrantLock.lock()', note: 'Untimed waiting. wait() also releases the monitor; ReentrantLock.lock() parks, so it shows WAITING, not BLOCKED (verified on JDK 25).' },
          { from: 'WAITING', to: 'BLOCKED', label: 'notify() / interrupt() after wait()', note: 'The waiter must re-acquire the monitor before wait() can return (or throw InterruptedException). JDK 25 showed BLOCKED while the notifier still held the lock.' },
          { from: 'WAITING', to: 'RUNNABLE', label: 'joined thread ends / unpark / lock handed over', note: 'No monitor to re-acquire, so the thread is runnable again at once.' },
          { from: 'RUNNABLE', to: 'TIMED_WAITING', label: 'sleep(ms) / wait(ms) / join(ms) / parkNanos / tryLock(t)', note: 'Timed waiting. sleep() keeps any monitors it holds; wait(ms) releases the waited-on monitor.' },
          { from: 'TIMED_WAITING', to: 'RUNNABLE', label: 'time up, or interrupt() during sleep', note: 'An interrupted sleep throws InterruptedException and clears the interrupt flag (verified: flag false in the catch block).' },
          { from: 'TIMED_WAITING', to: 'BLOCKED', label: 'wait(ms) times out or is notified', note: 'Like the untimed case: the monitor has to be re-acquired first.' }
        ],
        illegal: [
          { from: 'NEW', label: 'run() instead of start()', note: 'No new thread at all: run() executes on the caller (JDK 25 printed "run() on: main"). The Thread object stays NEW.' },
          { from: 'RUNNABLE', label: 'lock.wait() without holding lock', note: 'IllegalMonitorStateException: current thread is not owner. Not InterruptedException, as the notes (Java p18) claim.' },
          { from: 'RUNNABLE', label: 'interrupt() a busy while(true) loop', note: 'Only the flag is set. JDK 25: 500 ms later the loop was still alive and RUNNABLE, isInterrupted() = true.' },
          { from: 'RUNNABLE', label: 'setDaemon(true) after start()', note: 'IllegalThreadStateException: daemon status can only be set before start().' },
          { from: 'RUNNABLE', label: 'stop()', note: 'JDK 25: UnsupportedOperationException (and a [removal] compiler warning). The method no longer exists from JDK 26.' },
          { from: 'BLOCKED', label: 'interrupt() to escape the lock', note: 'Monitor entry ignores interrupts. JDK 25: still BLOCKED 300 ms later; once it got in, its flag was true.' },
          { from: 'WAITING', label: 'suspend() / resume()', note: 'Removed in JDK 23: on JDK 25 the code does not compile ("cannot find symbol").' },
          { from: 'TERMINATED', label: 'start() again', note: 'IllegalThreadStateException. A thread runs at most once; create a new Thread (or reuse an executor).' }
        ]
      }
    },
    {
      id: 'interrupts',
      title: 'Interrupts: asking a thread to stop',
      html: `
<p>Java has no safe way to kill a thread. Instead, one thread <em>asks</em> another to stop by calling <code>interrupt()</code>, and the target decides when and how to finish. This is <dfn data-g="cooperative-cancellation">cooperative cancellation</dfn>. <code>interrupt()</code> sets the target's <dfn data-g="interrupt-status">interrupt status</dfn>, and what happens next depends on what the target is doing (Thread javadoc):</p>
<ul>
<li>Blocked in <code>sleep</code>, <code>wait</code> or <code>join</code>: it gets <code>InterruptedException</code> and the flag is <strong>cleared</strong>. If the flag is already set when it calls <code>sleep</code>, the exception comes at once (0 ms on JDK 25).</li>
<li>Blocked on an interruptible NIO channel: the channel is closed and it gets <code>ClosedByInterruptException</code>.</li>
<li>Anything else, including a CPU loop or a classic <code>java.net.Socket</code> read: only the flag is set. JDK 25: a thread blocked in a socket read stayed RUNNABLE and blocked after <code>interrupt()</code>; only closing the socket released it (<code>SocketException: Socket closed</code>).</li>
</ul>
<div class="table-scroll"><table><thead><tr><th scope="col">Method</th><th scope="col">Kind</th><th scope="col">Checks</th><th scope="col">Clears the flag?</th></tr></thead>
<tbody><tr><td><code>t.isInterrupted()</code></td><td>instance</td><td>thread <code>t</code></td><td>No (JDK 25: <code>true true</code>)</td></tr>
<tr><td><code>Thread.interrupted()</code></td><td>static</td><td>the current thread</td><td>Yes (JDK 25: <code>true false</code>)</td></tr></tbody></table></div>
<div class="callout"><span class="callout-title">Worked example: the notes' interrupt demo never stops</span>
<p>The notes (Java p14) claim that an interrupted thread "stops what it is doing" and throws <code>InterruptedException</code>. Run their code on JDK 25 (with the print replaced by a counter) and, 500 ms after <code>interrupt()</code>, the thread is still alive and RUNNABLE with <code>isInterrupted() == true</code>. Nothing in the loop looks at the flag. Spot the problems, then see the fix.</p></div>`,
      widget: {
        type: 'codecompare',
        title: 'The notes\' interrupt example (Java p14)',
        intro: '<p>The notes say this thread stops and throws InterruptedException when main interrupts it. Find why it never stops.</p>',
        lang: 'java',
        buggy:
'public class Main {\n' +
'    public static void main(String[] args) throws InterruptedException {\n' +
'        Thread thread = new Thread(() -> {\n' +
'            while (true) {\n' +
'                System.out.println("Hello from the thread!");\n' +
'            }\n' +
'        });\n' +
'\n' +
'        thread.start();\n' +
'        Thread.sleep(1000);\n' +
'        thread.interrupt();\n' +
'    }\n' +
'}\n',
        bugs: [
          { lines: [4], text: '<strong>The loop never checks the flag.</strong> <code>interrupt()</code> only sets the interrupt status; nothing here reads it and <code>println</code> does not throw <code>InterruptedException</code>. Verified on JDK 25: still alive and RUNNABLE 500 ms after the interrupt.' },
          { lines: [3, 9], text: '<strong>The JVM never exits.</strong> The thread is a non-daemon thread (inherited from main), so after <code>main</code> returns the process keeps printing forever.' },
          { lines: [11], text: '<strong>The notes\' explanation is wrong too.</strong> They say the thread "checks its isInterrupted() method" by itself. Nothing checks it automatically; only blocking methods such as <code>sleep</code>, <code>wait</code> and <code>join</code> react, and they report it by throwing <code>InterruptedException</code> in the <em>interrupted</em> thread (not, as p39 claims, to "let the main thread know").' }
        ],
        fixed:
'public class Main {\n' +
'    public static void main(String[] args) throws InterruptedException {\n' +
'        Thread worker = new Thread(() -> {\n' +
'            while (!Thread.currentThread().isInterrupted()) {   // check the flag\n' +
'                doSomeWork();\n' +
'                try {\n' +
'                    Thread.sleep(100);                       // blocking call: reacts to interrupt\n' +
'                } catch (InterruptedException e) {\n' +
'                    Thread.currentThread().interrupt();      // flag was cleared: restore it\n' +
'                    break;                                   // and stop\n' +
'                }\n' +
'            }\n' +
'            System.out.println("worker stopped cleanly");\n' +
'        }, "worker");\n' +
'        worker.start();\n' +
'        Thread.sleep(1000);\n' +
'        worker.interrupt();\n' +
'        worker.join();                                       // wait for it to finish\n' +
'    }\n' +
'    static void doSomeWork() { /* ... */ }\n' +
'}\n',
        fixedNote: '<p>JDK 25: a loop that checks <code>isInterrupted()</code> returned and <code>join()</code> completed; inside the <code>catch</code> the flag read <code>false</code> until <code>interrupt()</code> restored it to <code>true</code>.</p>'
      }
    },
    {
      id: 'daemon',
      title: 'Daemon threads, shutdown hooks and removed methods',
      html: `
<p>The JVM exits when the last <em>non-daemon</em> thread ends. A new thread inherits its creator's daemon status, so threads created from <code>main</code> are non-daemon and keep the process alive (JDK 25: a worker printed after <code>main</code> returned). A <dfn data-g="daemon-thread">daemon thread</dfn> does not: in our run, a daemon still sleeping when <code>main</code> returned never printed. Call <code>setDaemon(true)</code> before <code>start()</code>. Virtual threads are always daemon; <code>setDaemon(false)</code> on one throws <code>IllegalArgumentException: 'false' not legal for virtual threads</code>.</p>
<p><strong>Shutdown hooks</strong> run when the JVM shuts down normally (last non-daemon thread ends, <code>System.exit</code>, Ctrl-C). The API takes a <em>Thread</em>, "an initialized but unstarted thread":</p>
<pre><code class="language-java">Runtime.getRuntime().addShutdownHook(new Thread(() -&gt; flushMetrics(), "cleanup-hook"));</code></pre>
<p>The notes (Java p19) pass a <code>Runnable</code>, which does not compile on JDK 25: "incompatible types: MyShutdownHook cannot be converted to Thread". Hooks do not run after <code>Runtime.halt()</code> (verified: no hook output) or when the process is killed with SIGKILL.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Swallowing <code>InterruptedException</code></strong> with <code>e.printStackTrace()</code> (notes, Code p7–8). The flag is now cleared, so callers never learn they were asked to stop. Rethrow it, or restore it with <code>Thread.currentThread().interrupt()</code>.</li>
<li><strong>Calling <code>Thread.interrupted()</code> when you meant <code>isInterrupted()</code>.</strong> The static method clears the flag. The notes\' p39 comment "resetting the status" next to <code>isInterrupted()</code> has it backwards.</li>
<li><strong>Expecting <code>interrupt()</code> to stop a blocking JDBC or socket read.</strong> Classic blocking I/O ignores it; use timeouts (socket, query, HTTP client) or close the resource.</li>
<li><strong>Forgetting that a thread created from <code>main</code> keeps the JVM alive.</strong></li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: removed Thread methods (notes, Java p14)</span>
<ul>
<li><code>destroy()</code> and <code>stop(Throwable)</code>: removed in JDK 11.</li>
<li><code>suspend()</code> and <code>resume()</code>: threw <code>UnsupportedOperationException</code> from JDK 20, removed in JDK 23. On JDK 25 they no longer compile.</li>
<li><code>stop()</code>: deprecated since 1.2, throws <code>UnsupportedOperationException</code> since JDK 20 (verified on 25), <strong>removed in JDK 26</strong>. Old jars calling it then fail with <code>NoSuchMethodError</code>.</li>
<li><code>getId()</code>: deprecated since JDK 19 (it can be overridden); use <code>threadId()</code>. JDK 25 javac warns about it.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: why stop() and suspend() could not be fixed</summary><div>
<p><code>stop()</code> made the target throw <code>ThreadDeath</code> wherever it happened to be, which unlocked every monitor it held. Any object it was halfway through updating became visible to other threads in a broken state, and nothing could detect it. <code>suspend()</code> froze a thread <em>while it kept its locks</em>, so any thread that needed one of them, including the one meant to call <code>resume()</code>, could deadlock. Both problems are inherent in stopping a thread from outside, which is why the replacement is cooperation: a flag the thread checks, plus <code>interrupt()</code> to wake it from blocking calls. Executors build on this: <code>Future.cancel(true)</code> and <code>shutdownNow()</code> interrupt the worker threads (lesson 6.7).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul>
<li>"Why does a thread waiting on a <code>ReentrantLock</code> show WAITING, but one waiting on <code>synchronized</code> show BLOCKED?" j.u.c locks park threads (<code>LockSupport.park</code>); BLOCKED is reserved for monitor entry.</li>
<li>"How does <code>Future.cancel(true)</code> stop a running task?" It interrupts the worker thread. The task stops only if it checks the flag or is in an interruptible blocking call.</li>
<li>"What do you do in a <code>catch (InterruptedException e)</code>?" Propagate it, or restore the flag and return. Never ignore it.</li></ul></aside>`
    }
  ],
  takeaways: [
    '<code>start()</code> runs the task on a new thread; <code>run()</code> just calls it on the current thread. A thread can be started only once.',
    'Six states: NEW, RUNNABLE, BLOCKED (monitor entry only), WAITING (untimed), TIMED_WAITING (sleep and timed waits), TERMINATED.',
    'Waiting on <code>ReentrantLock.lock()</code> is WAITING, not BLOCKED; a notified waiter is BLOCKED until it re-acquires the monitor.',
    '<code>interrupt()</code> only sets a flag. sleep/wait/join throw <code>InterruptedException</code> and clear it; busy loops and classic socket reads ignore it.',
    '<code>isInterrupted()</code> reads the flag; static <code>Thread.interrupted()</code> reads and clears it. Restore the flag if you catch and do not rethrow.',
    'Non-daemon threads keep the JVM alive; virtual threads are always daemon. <code>stop()</code> is gone in JDK 26, <code>suspend/resume</code> in JDK 23.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'What does <code>t.getState()</code> return while <code>t</code> is inside <code>Thread.sleep(300)</code>?',
      choices: ['TIMED_WAITING', 'WAITING', 'BLOCKED', 'RUNNABLE'], answer: 0,
      explain: '<p>Every timed wait (sleep, wait(ms), join(ms), parkNanos, tryLock with a timeout) is TIMED_WAITING. The notes (Java p15) wrongly list sleep under WAITING.</p>' },
    { id: 'q2', type: 'mcq', prompt: 'Thread T calls <code>lock.lock()</code> on a <code>ReentrantLock</code> that another thread holds. What is T\'s state?',
      choices: ['WAITING', 'BLOCKED', 'TIMED_WAITING', 'RUNNABLE'], answer: 0,
      explain: '<p>ReentrantLock parks waiting threads with <code>LockSupport.park</code>, so they show WAITING. Only waiting to enter a <code>synchronized</code> monitor produces BLOCKED. Verified on JDK 25.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'A thread is in <code>lock.wait()</code>. Main enters <code>synchronized (lock)</code>, calls <code>lock.notify()</code> and stays in the block for another 100 ms. What is the waiter\'s state during those 100 ms?',
      choices: ['BLOCKED', 'RUNNABLE', 'WAITING', 'TERMINATED'], answer: 0,
      explain: '<p>The waiter has been notified, but it cannot return from <code>wait()</code> until it re-acquires the monitor, which main still holds. JDK 25 printed BLOCKED.</p>' },
    { id: 'q4', type: 'tf', prompt: 'Calling <code>interrupt()</code> on a thread running <code>while (true) { counter++; }</code> makes it throw <code>InterruptedException</code> and stop.', answer: false,
      explain: '<p>False. It only sets the interrupt flag. On JDK 25 the loop was still alive and RUNNABLE 500 ms later. The code must check <code>isInterrupted()</code> itself.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'The current thread\'s interrupt flag is set. What do two consecutive calls to <code>Thread.interrupted()</code> return?',
      choices: ['true, then false', 'true, then true', 'false, then false', 'It throws InterruptedException'], answer: 0,
      explain: '<p>The static method returns the flag and clears it. <code>isInterrupted()</code> would return true twice. Verified on JDK 25.</p>' },
    { id: 'q6', type: 'fill', prompt: 'Inside <code>catch (InterruptedException e)</code>, when you cannot rethrow, which call restores the interrupt flag? (write the call)',
      answer: 'Thread.currentThread().interrupt()', accept: ['Thread.currentThread().interrupt();', 'currentThread().interrupt()', 'thread.currentthread().interrupt()'],
      explain: '<p>The exception cleared the flag (JDK 25: <code>false</code> inside the catch). Calling <code>Thread.currentThread().interrupt()</code> sets it again so code further up can see the request.</p>' },
    { id: 'q7', type: 'scenario', stem: '<p>A worker thread is blocked in a JDBC query that reads from a plain blocking socket. During shutdown you call <code>worker.interrupt()</code>, but the worker does not finish and shutdown hangs.</p>',
      prompt: 'What is going on, and what fixes it?',
      choices: ['Classic blocking socket I/O ignores interrupts; set a query/socket timeout (or close the connection) and check the flag after it returns', 'interrupt() was called too early; call it twice', 'The worker is BLOCKED on a monitor; use stop() instead', 'JDBC swallows InterruptedException; catch Throwable instead'], answer: 0,
      explain: '<p>Only sleep/wait/join and interruptible NIO channels react to <code>interrupt()</code>. On JDK 25 a thread in a <code>java.net.Socket</code> read stayed RUNNABLE and blocked after <code>interrupt()</code>; closing the socket released it. Use driver timeouts or close the resource. <code>stop()</code> throws UnsupportedOperationException on 25 and is gone in 26.</p>' },
    { id: 'q8', type: 'mcq', prompt: '<code>main</code> starts one thread with <code>new Thread(task).start()</code> and returns. The task takes 5 seconds. What happens?',
      choices: ['The JVM keeps running until the task ends, because the thread is non-daemon', 'The JVM exits immediately and the task is killed', 'The task is moved to a daemon thread', 'An IllegalThreadStateException is thrown'], answer: 0,
      explain: '<p>New threads inherit daemon status from their creator, and main is non-daemon. The JVM waits for all non-daemon threads. Virtual threads, by contrast, are always daemon.</p>' },
    { id: 'q9', type: 'tf', prompt: 'On JDK 25, <code>Runtime.getRuntime().addShutdownHook(myRunnable)</code> compiles if <code>myRunnable</code> implements <code>Runnable</code>.', answer: false,
      explain: '<p>False. The parameter type is <code>Thread</code>; javac reports "incompatible types". Wrap it: <code>new Thread(myRunnable)</code>.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'Which statement about <code>Thread.stop()</code> is correct?',
      choices: ['It throws UnsupportedOperationException on JDK 20–25 and was removed in JDK 26', 'It safely stops the thread after releasing its locks', 'It was removed in JDK 11', 'It still works but prints a warning'], answer: 0,
      explain: '<p>Verified on JDK 25: <code>UnsupportedOperationException</code>, plus a [removal] warning from javac. It was removed in JDK 26. <code>destroy()</code> and <code>stop(Throwable)</code> were the ones removed in JDK 11.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'The six Thread.State values?', back: 'NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED.' },
    { id: 'f2', front: 'What leads to BLOCKED?', back: 'Only waiting to enter a monitor (<code>synchronized</code>), or to re-enter it after <code>wait()</code>.' },
    { id: 'f3', front: 'WAITING vs TIMED_WAITING triggers?', back: 'WAITING: wait(), join(), park(), ReentrantLock.lock(). TIMED_WAITING: sleep(ms), wait(ms), join(ms), parkNanos/parkUntil, tryLock(timeout).' },
    { id: 'f4', front: 'What does <code>interrupt()</code> do?', back: 'Sets the target\'s interrupt flag. sleep/wait/join then throw InterruptedException (flag cleared); interruptible channels close; otherwise nothing else happens.' },
    { id: 'f5', front: '<code>isInterrupted()</code> vs <code>Thread.interrupted()</code>?', back: 'Instance method, any thread, does not clear. Static, current thread, clears the flag.' },
    { id: 'f6', front: 'Correct handling of InterruptedException?', back: 'Rethrow it, or call <code>Thread.currentThread().interrupt()</code> and stop. Never swallow it.' },
    { id: 'f7', front: 'Daemon thread rules?', back: 'Do not keep the JVM alive; set before start(); inherited from the creator. Virtual threads are always daemon.' },
    { id: 'f8', front: 'Shutdown hook API?', back: '<code>Runtime.addShutdownHook(Thread)</code>: an unstarted Thread. Not run on <code>halt()</code> or SIGKILL.' },
    { id: 'f9', front: 'Removed Thread methods and versions?', back: 'destroy(), stop(Throwable): JDK 11. suspend(), resume(): JDK 23. stop(): JDK 26 (UOE since 20). getId(): deprecated since 19, use threadId().' },
    { id: 'f10', front: 'run() vs start()?', back: 'start() creates a new thread that calls run(); calling run() directly runs it on the current thread. start() twice → IllegalThreadStateException.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Fix the notes\' second interrupt demo.</strong> The notes (Java p38–39) poll the flag but "reset" it with <code>Thread.interrupted()</code> and keep looping:</p><pre><code class="language-java">for (int i = 0; i &lt; 10000; i++) {\n    System.out.println("Thread: " + Thread.currentThread().getName());\n    if (Thread.currentThread().isInterrupted()) {\n        Thread.interrupted();   // "resetting the status"\n    }\n}</code></pre><p>Rewrite it so the task stops promptly on interrupt and its caller can still see that it was interrupted.</p>',
      hint: '<p>Clearing the flag and continuing is the same as ignoring the request.</p>',
      solution: '<pre><code class="language-java">for (int i = 0; i &lt; 10000; i++) {\n    if (Thread.currentThread().isInterrupted()) {\n        return;               // stop; the flag stays set for whoever checks next\n    }\n    System.out.println("Thread: " + Thread.currentThread().getName());\n}</code></pre><p>If the method is declared <code>throws InterruptedException</code>, you can instead use <code>if (Thread.interrupted()) throw new InterruptedException();</code>: clearing is fine when you report the interrupt by throwing.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Shutdown hook that compiles.</strong> Rewrite the notes\' hook (Java p19: <code>addShutdownHook(new MyShutdownHook())</code> with <code>MyShutdownHook implements Runnable</code>) so it compiles, has a useful thread name, and say in which two situations it will not run.</p>',
      solution: '<pre><code class="language-java">Runtime.getRuntime().addShutdownHook(\n    new Thread(new MyShutdownHook(), "shutdown-cleanup"));</code></pre><p>It does not run after <code>Runtime.getRuntime().halt(…)</code> (verified on JDK 25: no hook output) or when the OS kills the process outright (SIGKILL, for example after a container\'s grace period). Keep hooks short and do not rely on them for data that must not be lost.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '11–19, 38–39', note: 'thread API, states, interrupts, shutdown hook; corrected' },
    { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '7–8', note: 'swallowed InterruptedException in producer-consumer' },
    { kind: 'web', title: 'Enum Thread.State (Java SE 25)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.State.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Class Thread (Java SE 25): interrupt, interrupted, isInterrupted, setDaemon', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Class Runtime (Java SE 27): addShutdownHook, halt', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/lang/Runtime.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JLS SE 27, Chapter 17: Threads and Locks (§17.2 wait sets and notification)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se27/html/jls-17.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JEP 444: Virtual Threads', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/444', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JDK 23 Release Notes (Thread.suspend/resume removed)', publisher: 'Oracle', url: 'https://www.oracle.com/java/technologies/javase/23-relnote-issues.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JDK 26 Release Notes (Thread.stop removed)', publisher: 'Oracle', url: 'https://www.oracle.com/java/technologies/javase/26-relnote-issues.html', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'All thread states, the interrupt behaviours (busy loop, sleep, pre-set flag, socket read, BLOCKED monitor entry), interrupted() vs isInterrupted(), daemon and virtual-thread rules, run() vs start(), start() twice, stop()/suspend()/getId() on JDK 25, the shutdown-hook compile error and halt() were run on Eclipse Temurin 25.0.5.1 on 2026-12-07.' }
  ]
});
