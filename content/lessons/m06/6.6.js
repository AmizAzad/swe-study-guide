/* Lesson 6.6 — Concurrent collections & producer-consumer.
   Facts: java.util.concurrent javadoc (SE 27): ConcurrentHashMap, CopyOnWriteArrayList, BlockingQueue,
   ArrayBlockingQueue, LinkedBlockingQueue, SynchronousQueue, ConcurrentLinkedQueue, PriorityBlockingQueue,
   DelayQueue, LinkedTransferQueue; OpenJDK source (ConcurrentHashMap, ABQ, LBQ, SynchronousQueue);
   JDK 7 ConcurrentHashMap docs (legacy). Every behaviour shown was run on Temurin 25.0.5.1 (2026-12-07). */
LP.registerLesson({
  id: '6.6',
  title: 'Concurrent collections & producer-consumer',
  objectives: [
    'Replace check-then-act code with the atomic methods of <code>ConcurrentHashMap</code>.',
    'Explain how a Java 8+ ConcurrentHashMap updates one bin without locking the whole map.',
    'Choose between CopyOnWriteArrayList and a locked list for a given read/write mix.',
    'Choose a BlockingQueue by capacity and hand-off semantics, and predict when put, offer, take and poll block or fail.',
    'Write a producer–consumer with a bounded queue and poison pills, and explain what is wrong with the notes\' wait/notify version.'
  ],
  sections: [
    {
      id: 'why',
      title: 'Thread-safe calls are not thread-safe code',
      html: `
<p>A concurrent collection makes each <em>single</em> call safe. It cannot make a <em>sequence</em> of calls safe. The classic trap is <dfn data-g="check-then-act">check-then-act</dfn>: you check something, then act on what you saw, and another thread changes the map in between.</p>
<div class="callout"><span class="callout-title">Worked example: counting words with 4 threads</span>
<p>Four threads each count 100,000 words into a shared <code>ConcurrentHashMap</code>. The right total is 400,000.</p>
<pre><code class="language-java">// Racy: two separate calls, so updates are lost
if (!counts.containsKey(w)) counts.put(w, 1);
else counts.put(w, counts.get(w) + 1);

// Atomic: one call does the read-modify-write
counts.merge(w, 1, Integer::sum);</code></pre>
<p>Three runs on JDK 25: <code>merge</code> gave <strong>400,000</strong> every time; check-then-act gave 381,927, then 382,136, then 386,546. No exception, no warning, just wrong numbers.</p></div>
<p>The atomic methods worth knowing:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Need</th><th scope="col">Method</th></tr></thead><tbody>
<tr><td>Insert only if absent</td><td><code>putIfAbsent(k, v)</code></td></tr>
<tr><td>Create a value lazily, once</td><td><code>computeIfAbsent(k, key -&gt; new LongAdder())</code></td></tr>
<tr><td>Combine with the old value</td><td><code>merge(k, 1, Integer::sum)</code></td></tr>
<tr><td>Arbitrary update</td><td><code>compute(k, (key, old) -&gt; …)</code></td></tr>
<tr><td>Replace only if unchanged</td><td><code>replace(k, expectedOld, newV)</code></td></tr>
</tbody></table></div>
<p>A hot counter idiom: <code>map.computeIfAbsent(path, p -&gt; new LongAdder()).increment()</code>. 4 threads × 50,000 increments gave exactly 200,000 in the test (LongAdder is covered in lesson 6.4).</p>`
    },
    {
      id: 'chm',
      title: 'Inside ConcurrentHashMap (Java 8+)',
      html: `
<p>ConcurrentHashMap uses the same table of bins as HashMap (lesson 3.3): a power-of-two array, created lazily, with chains that turn into trees when a bin reaches 8 nodes and the table has at least 64 slots (back to a chain at 6). What changes is how threads share it:</p>
<ul>
<li><strong>Empty bin:</strong> the first node is installed with a single compare-and-swap (CAS), no lock.</li>
<li><strong>Non-empty bin:</strong> the writer takes <code>synchronized</code> on the bin's first node. Only that one bin is locked; writers to other bins proceed in parallel.</li>
<li><strong>Reads</strong> (<code>get</code>, iteration) take no lock. Iterators are <em>weakly consistent</em>: they never throw <code>ConcurrentModificationException</code> and may or may not see changes made during the iteration.</li>
<li><strong>Resizing</strong> is shared: moved bins are marked with forwarding nodes, and threads that arrive while a resize is running help copy bins.</li>
<li><strong>Size</strong> is kept in a LongAdder-like set of counters, so <code>size()</code> is only an estimate while others are writing. Use <code>mappingCount()</code> (a <code>long</code>) and never use the size to make decisions.</li>
<li><strong>No nulls:</strong> <code>put("k", null)</code> and <code>put(null, "v")</code> both threw <code>NullPointerException</code> on JDK 25, while HashMap accepts both.
<span class="uncertain">The usual explanation, attributed to Doug Lea's mailing-list posts, is that <code>get</code> returning null would be ambiguous ("absent" or "mapped to null?") and you cannot check with <code>containsKey</code> atomically.</span></li>
</ul>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: long work inside compute</span>
<p><code>compute</code>, <code>computeIfAbsent</code> and <code>merge</code> run your function while the bin is locked. A slow function (a database call, a remote lookup) blocks every other writer to that bin, and the javadoc says the computation should be short and simple and must not modify the map. Keep the function short and side-effect free.</p></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: segments and synchronized maps</span>
<p>Up to Java 7, ConcurrentHashMap split the table into <em>segments</em>, each with its own lock, sized by the <code>concurrencyLevel</code> constructor argument (default 16). Java 8 replaced that with per-bin locking; <code>concurrencyLevel</code> is now only a sizing hint, and a <code>Segment</code> class survives only for serialization.
<code>Hashtable</code> and <code>Collections.synchronizedMap</code> lock the whole map for every call, and you must lock them by hand while iterating; prefer ConcurrentHashMap for shared maps.</p></aside>`
    },
    {
      id: 'cow',
      title: 'CopyOnWriteArrayList: snapshots for read-mostly lists',
      html: `
<p>A <dfn data-g="copy-on-write">copy-on-write</dfn> list copies its whole internal array on every write. Readers and iterators keep using the array they started with, so they need no lock and never see a half-made change.</p>
<div class="callout"><span class="callout-title">Worked example: changing a list while iterating it</span>
<pre><code class="language-java">List&lt;Integer&gt; cow = new CopyOnWriteArrayList&lt;&gt;(List.of(1, 2, 3));
for (Integer x : cow) { if (x == 1) cow.add(99); System.out.print(x + " "); }
// prints 1 2 3   (the iterator's snapshot); cow is now [1, 2, 3, 99]

List&lt;Integer&gt; al = new ArrayList&lt;&gt;(List.of(1, 2, 3));
for (Integer x : al) { if (x == 1) al.add(99); }   // ConcurrentModificationException</code></pre></div>
<p><strong>The trade-off:</strong> each <code>add</code> costs O(n) and allocates a new array. That is a bargain for event-listener lists and configuration that is read thousands of times a second and changed a few times a day, and a disaster for a list that is written often.</p>`
    },
    {
      id: 'queues',
      title: 'The BlockingQueue family',
      html: `
<p>A <dfn data-g="blocking-queue">BlockingQueue</dfn> lets threads wait for space or for items. Every implementation offers four styles of each operation:</p>
<div class="table-scroll"><table><thead><tr><th scope="col"></th><th scope="col">Throws</th><th scope="col">Returns special value</th><th scope="col">Blocks</th><th scope="col">Times out</th></tr></thead><tbody>
<tr><th scope="row">Insert</th><td><code>add(e)</code></td><td><code>offer(e)</code> → false</td><td><code>put(e)</code></td><td><code>offer(e, t, unit)</code></td></tr>
<tr><th scope="row">Remove</th><td><code>remove()</code></td><td><code>poll()</code> → null</td><td><code>take()</code></td><td><code>poll(t, unit)</code></td></tr>
<tr><th scope="row">Examine</th><td><code>element()</code></td><td><code>peek()</code> → null</td><td>—</td><td>—</td></tr>
</tbody></table></div>
<div class="table-scroll"><table><thead><tr><th scope="col">Class</th><th scope="col">Capacity</th><th scope="col">Inside</th></tr></thead><tbody>
<tr><td><code>ArrayBlockingQueue(n)</code></td><td>fixed n</td><td>an array, one <code>ReentrantLock</code> and two Conditions (not-empty, not-full); optional fairness</td></tr>
<tr><td><code>LinkedBlockingQueue(n)</code></td><td>n, or <code>Integer.MAX_VALUE</code> if you give none</td><td>linked nodes with two locks, one for putting and one for taking</td></tr>
<tr><td><code>SynchronousQueue</code></td><td><strong>0</strong></td><td>a hand-off point: each put waits for a take</td></tr>
<tr><td><code>PriorityBlockingQueue</code></td><td>unbounded</td><td>takes the smallest element first</td></tr>
<tr><td><code>DelayQueue</code></td><td>unbounded</td><td>an element can be taken only after its delay expires</td></tr>
<tr><td><code>LinkedTransferQueue</code></td><td>unbounded</td><td>adds <code>transfer(e)</code>, which waits until a consumer receives the element</td></tr>
</tbody></table></div>
<div class="callout"><span class="callout-title">Worked example: ArrayBlockingQueue(2) and SynchronousQueue (run on JDK 25)</span>
<ul>
<li><code>ArrayBlockingQueue(2)</code>: <code>put(1)</code> and <code>put(2)</code> succeed. <code>offer(3)</code> returns <code>false</code>; <code>add(4)</code> throws <code>IllegalStateException: Queue full</code>; <code>put(3)</code> blocks, and the thread state is <code>WAITING</code>. One <code>take()</code> returns 1, the blocked put completes, and the queue is <code>[2, 3]</code>.</li>
<li><code>new SynchronousQueue&lt;&gt;().offer("x")</code> with no waiting consumer returns <code>false</code>; <code>size()</code>, <code>remainingCapacity()</code> are 0 and <code>peek()</code>, <code>poll()</code> are null. Once a thread waits in <code>take()</code>, the same <code>offer("y")</code> returns <code>true</code> and the taker gets "y", while <code>size()</code> is still 0.</li>
<li>Two producers blocked in <code>put</code> on a default (non-fair) SynchronousQueue: the next <code>take()</code> received the item of the producer that arrived <strong>last</strong>. With <code>new SynchronousQueue&lt;&gt;(true)</code> it received the first. The javadoc only promises FIFO in fair mode.</li>
</ul>
<p>Every step of the simulator's scenarios was replayed against the real classes, so the states you see match what the JDK did.</p></div>`,
      widget: { type: 'sim', name: 'blockingqueue' }
    },
    {
      id: 'choose',
      title: 'Which queue?',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes from the notes (Java pp. 28–31)</span><ul>
<li>"BlockingQueue implementations are lock-free or wait-free, without any synchronization overhead." ArrayBlockingQueue and LinkedBlockingQueue use <code>ReentrantLock</code>s and Conditions. The non-blocking one is <code>ConcurrentLinkedQueue</code>.</li>
<li>"LinkedBlockingQueue is unbounded" and ConcurrentLinkedQueue listed as a BlockingQueue. LBQ takes an optional bound (without one, <code>remainingCapacity()</code> is 2,147,483,647). <code>ConcurrentLinkedQueue instanceof BlockingQueue</code> is <code>false</code>: it has no <code>put</code> or <code>take</code>.</li>
<li>"SynchronousQueue holds one task." It holds nothing at all; see the worked example.</li>
</ul></aside>`,
      widget: {
        type: 'decision',
        title: 'Which queue should I use?',
        start: 'q1',
        nodes: {
          q1: { q: 'Should a producer wait until a consumer actually receives each item (no buffering at all)?', options: [{ label: 'Yes, hand each item over directly', result: 'sq' }, { label: 'No, items may wait in a buffer', next: 'q2' }] },
          q2: { q: 'Must consumers get items in an order other than first-in, first-out?', options: [{ label: 'By priority', result: 'pbq' }, { label: 'Only after a delay has passed', result: 'dq' }, { label: 'No, FIFO is right', next: 'q3' }] },
          q3: { q: 'Do producers need to block (or be refused) when consumers fall behind?', options: [{ label: 'Yes, there must be a bound', next: 'q4' }, { label: 'No, and nobody ever needs to wait for items', result: 'clq' }] },
          q4: { q: 'Is the bound small and fixed, or do producers and consumers both run very hot?', options: [{ label: 'Small, fixed bound; simplest choice', result: 'abq' }, { label: 'Heavy traffic on both ends', result: 'lbq' }] }
        },
        results: {
          sq: { title: 'SynchronousQueue', html: '<p>Zero capacity: every put meets a take. Good for hand-offs and for executors that should create a thread rather than queue (the cached pool, lesson 6.7). Consider <code>LinkedTransferQueue.transfer</code> if you sometimes want buffering too.</p>' },
          pbq: { title: 'PriorityBlockingQueue', html: '<p>Takes the smallest element (by Comparable or a Comparator). It is <strong>unbounded</strong>, so add your own limit (for example a Semaphore) if producers can outrun consumers.</p>' },
          dq: { title: 'DelayQueue', html: '<p>Elements implement <code>Delayed</code> and become available when their delay expires: retry schedules, cache expiry. Also unbounded. For scheduled tasks, a <code>ScheduledExecutorService</code> is usually simpler.</p>' },
          clq: { title: 'ConcurrentLinkedQueue', html: '<p>Non-blocking and unbounded. Consumers poll and must decide what to do when it returns null. If they would just spin waiting, you wanted a BlockingQueue instead.</p>' },
          abq: { title: 'ArrayBlockingQueue(n)', html: '<p>A fixed array with one lock: predictable memory and simple behaviour. The usual default for a bounded producer–consumer buffer and for bounded thread-pool queues.</p>' },
          lbq: { title: 'LinkedBlockingQueue(n), always with a bound', html: '<p>Separate put and take locks let producers and consumers work at the same time. Always pass a capacity: without one it is effectively unbounded and hides overload until memory runs out.</p>' }
        }
      }
    },
    {
      id: 'producer-consumer',
      title: 'Producer–consumer done right',
      html: `
<p>In <dfn data-g="producer-consumer">producer–consumer</dfn>, a bounded queue sits between the threads that create work and the threads that do it. When consumers fall behind, the queue fills and <code>put</code> blocks the producers: back-pressure for free. To stop the consumers cleanly, the producer sends one <dfn data-g="poison-pill">poison pill</dfn> per consumer after the last real item.</p>
<pre><code class="language-java">BlockingQueue&lt;Integer&gt; buf = new ArrayBlockingQueue&lt;&gt;(5);
final int POISON = -1;
try (var ex = Executors.newVirtualThreadPerTaskExecutor()) {
    ex.submit(() -&gt; {                                   // producer
        for (int i = 1; i &lt;= 100; i++) buf.put(i);
        buf.put(POISON); buf.put(POISON);                // one pill per consumer
        return null;
    });
    for (int c = 0; c &lt; 2; c++) ex.submit(() -&gt; {       // two consumers
        while (true) {
            int x = buf.take();
            if (x == POISON) return null;
            process(x);
        }
    });
}   // close() waits for all three tasks</code></pre>
<p>On JDK 25 the two consumers processed exactly 100 items (sum 5,050) and the queue ended empty. Interrupts still work: <code>put</code> and <code>take</code> throw <code>InterruptedException</code>, which here simply ends the task.</p>`,
      widget: {
        type: 'codecompare',
        title: 'Producer–consumer 15a (notes, Code pp. 7–8)',
        intro: '<p>The notes guard <code>wait()</code> with a flag. The demo runs one producer and one consumer. What happens with two of each? Look at the <code>if</code>s and the catch blocks.</p>',
        lang: 'java',
        buggy:
'public class Company {\n' +
'    int i;\n' +
'    // when f=false; chance for producer\n' +
'    // when f=true ; chance for consumer\n' +
'    boolean f = false;\n' +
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
          { lines: [8, 21], text: '<strong><code>if</code> instead of <code>while</code> around <code>wait()</code>.</strong> A thread that wakes up must check the condition again: wake-ups can be spurious, and with several producers <code>notify()</code> can wake another producer. With 2 producers and 2 consumers on JDK 25, an instrumented copy ran for 1 second five times; each time roughly 30% of all puts overwrote an item nobody had consumed (13,742 to 26,491 per run) and the same number of items were consumed twice.' },
          { lines: [18, 30], text: '<strong><code>notify()</code> wakes one arbitrary waiter</strong>, possibly a thread of the same kind. With more than one producer or consumer use <code>notifyAll()</code>, or two Conditions as the notes\' version 15b does (lesson 6.3).' },
          { lines: [11, 12, 24, 25], text: '<strong>Swallowed interrupt.</strong> <code>printStackTrace()</code> and carry on: the cancellation request is lost and the method continues as if it had waited. Let <code>InterruptedException</code> propagate, or restore the flag with <code>Thread.currentThread().interrupt()</code>.' },
          { lines: [], text: 'The design itself is a one-slot buffer written by hand. <code>BlockingQueue</code> already does all of this correctly. (Versions 15b/15c also keep a <code>static</code> count guarded by a per-instance lock; that races as soon as there are two instances.)' }
        ],
        fixed:
'// Same behaviour, any number of producers and consumers\n' +
'class Company {\n' +
'    private final BlockingQueue<Integer> slot = new ArrayBlockingQueue<>(1);\n' +
'\n' +
'    public void produceItem(int i) throws InterruptedException {\n' +
'        slot.put(i);              // waits while the slot is full\n' +
'    }\n' +
'    public int consumeItem() throws InterruptedException {\n' +
'        return slot.take();       // waits while the slot is empty\n' +
'    }\n' +
'}\n' +
'\n' +
'// If you must hand-roll it: loop on the condition and wake everyone\n' +
'synchronized void produceItem(int i) throws InterruptedException {\n' +
'    while (full) wait();\n' +
'    value = i; full = true;\n' +
'    notifyAll();\n' +
'}\n',
        fixedNote: '<p>The instrumented PDF version with 1 producer and 1 consumer happens to work, which is why the demo looks fine. With the queue-based version, the counts always match: each item is consumed exactly once.</p>'
      }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, collected',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Check-then-act on a concurrent map</strong> (<code>containsKey</code> then <code>put</code>). Use <code>putIfAbsent</code>, <code>computeIfAbsent</code> or <code>merge</code>.</li>
<li><strong>Using <code>size()</code> for decisions</strong> ("if size &lt; 100, add"). It is an estimate, and the check-then-act race applies anyway.</li>
<li><strong>Unbounded queues between fast producers and slow consumers.</strong> Memory grows until the JVM fails; latency grows long before that.</li>
<li><strong>Calling <code>offer</code> and ignoring <code>false</code></strong>, which silently drops work.</li>
<li><strong>One poison pill for several consumers.</strong> Only one consumer stops; the rest wait in <code>take()</code> forever.</li>
<li><strong>CopyOnWriteArrayList for write-heavy data.</strong> Every write copies the array.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: resizing without stopping the world, and transfer queues</summary><div>
<p><strong>Cooperative resize.</strong> When ConcurrentHashMap grows, it allocates the new table and moves bins in chunks. Each moved bin in the old table is replaced by a <em>forwarding node</em> that points readers to the new table. A thread that tries to write into a forwarded bin first helps move a chunk of bins, so the work spreads across the writers instead of one thread stopping everyone.</p>
<p><strong>LinkedTransferQueue.</strong> It is a queue that can also act as a SynchronousQueue: <code>put</code>/<code>offer</code> buffer as usual, <code>transfer(e)</code> waits until a consumer has received e, and <code>tryTransfer(e)</code> hands over only if a consumer is already waiting. Useful when you want hand-off when possible and buffering otherwise.</p>
<p><strong>Fairness.</strong> <code>new ArrayBlockingQueue&lt;&gt;(n, true)</code> grants blocked threads access in FIFO order, at a throughput cost, the same trade-off as a fair ReentrantLock (lesson 6.4).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"How does ConcurrentHashMap handle two threads writing different keys at once?" Different bins: no shared lock at all (CAS for an empty bin, <code>synchronized</code> on that bin's head otherwise). Reads never lock.</li>
<li>"Why does ConcurrentHashMap forbid null?" An ambiguity argument: in a concurrent map, null from <code>get</code> cannot be told apart from "absent", and checking with <code>containsKey</code> first is itself a race.</li>
<li>"A dashboard thread iterates a listener list 10,000 times a second; listeners change once a day. Which list?" CopyOnWriteArrayList.</li>
<li>Senior: "Design ingestion from a socket into a slow database writer." A bounded queue with <code>put</code> for back-pressure (or <code>offer</code> with a timeout and an explicit shed policy), batching consumers, a pill or interrupt for shutdown, and metrics on queue depth.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Each call on a concurrent collection is atomic; a sequence of calls is not. Use putIfAbsent, computeIfAbsent and merge.',
    'ConcurrentHashMap: CAS into an empty bin, <code>synchronized</code> on the bin head otherwise, lock-free reads, cooperative resize, no null keys or values.',
    'CopyOnWriteArrayList copies on every write and iterates over a snapshot: great for read-mostly lists only.',
    'put/take block, offer/poll return false/null, add/remove throw. ArrayBlockingQueue is bounded; LinkedBlockingQueue is unbounded unless you pass a capacity.',
    'SynchronousQueue has zero capacity: offer fails unless a taker is already waiting, and size() is always 0.',
    'Producer–consumer = a bounded BlockingQueue plus one poison pill per consumer; hand-written wait/notify needs while-loops and notifyAll.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Four threads count words into a ConcurrentHashMap with <code>if (!m.containsKey(w)) m.put(w, 1); else m.put(w, m.get(w) + 1);</code>. What happens?',
      choices: ['Some increments are lost, without any exception', 'The counts are exact because ConcurrentHashMap is thread-safe', 'ConcurrentModificationException is thrown', 'The threads deadlock on the bin locks'], answer: 0,
      explain: '<p>Each call is atomic but the sequence is not, so two threads can read the same old value. In the test runs the total was 381,927 to 386,546 instead of 400,000. <code>merge(w, 1, Integer::sum)</code> was exact every time.</p>' },
    { id: 'q2', type: 'tf', prompt: 'A SynchronousQueue can hold exactly one element.', answer: false,
      explain: '<p>False. It has no capacity at all: <code>offer</code> with no waiting consumer returns false, and <code>size()</code> is always 0. The notes get this wrong.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'An <code>ArrayBlockingQueue(2)</code> already holds two items. What does <code>offer(3)</code> do?',
      choices: ['Returns false immediately', 'Blocks until there is space', 'Throws IllegalStateException', 'Replaces the oldest item'], answer: 0,
      explain: '<p><code>offer</code> is the "special value" form: it returns false. <code>put</code> would block and <code>add</code> would throw <code>IllegalStateException: Queue full</code>.</p>' },
    { id: 'q4', type: 'fill', prompt: 'What does <code>new LinkedBlockingQueue&lt;&gt;().remainingCapacity()</code> return on an empty queue? (a number)',
      answer: '2147483647', accept: ['2,147,483,647', 'Integer.MAX_VALUE', 'integer.max_value'],
      explain: '<p>Without a capacity argument the bound is <code>Integer.MAX_VALUE</code>, which is "unbounded" for practical purposes. Pass a capacity to get back-pressure.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'How does a Java 8+ ConcurrentHashMap add a key to a bin that already has nodes?',
      choices: ['It locks that bin\'s first node with synchronized and updates the chain or tree', 'It locks one of 16 segments chosen by concurrencyLevel', 'It locks the whole table', 'It uses a single CAS for every insert, never a lock'], answer: 0,
      explain: '<p>An empty bin gets its first node by CAS; any other update synchronizes on the bin\'s head node. Segments were the Java 7 design.</p>' },
    { id: 'q6', type: 'scenario', stem: '<p>A dashboard thread iterates a list of listeners about 10,000 times a second. Listeners are added or removed a few times a day, from other threads.</p>',
      prompt: 'Which list fits best?',
      choices: ['CopyOnWriteArrayList', 'Collections.synchronizedList(new ArrayList&lt;&gt;())', 'ArrayList', 'LinkedList guarded by a ReentrantReadWriteLock on every call'], answer: 0,
      explain: '<p>Reads vastly outnumber writes, so copying on each rare write is cheap and every iteration gets a lock-free snapshot that never throws ConcurrentModificationException. A synchronized list must be locked by hand for the whole iteration.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'Two producers are blocked in <code>put</code> on a <code>new SynchronousQueue&lt;&gt;()</code> (default constructor): P1 arrived first, P2 second. A consumer calls <code>take()</code>. On JDK 25, whose item does it get?',
      choices: ['P2\'s (the most recent waiter)', 'P1\'s (the first waiter)', 'Both, as a batch', 'Neither: take() throws because two puts are pending'], answer: 0,
      explain: '<p>Non-fair mode matches waiters like a stack, and the run on JDK 25 gave the consumer P2\'s item. Only <code>new SynchronousQueue&lt;&gt;(true)</code> promises FIFO. Don\'t rely on the non-fair order; it is unspecified.</p>' },
    { id: 'q8', type: 'tf', prompt: '<code>ConcurrentLinkedQueue</code> is a BlockingQueue whose <code>take()</code> waits for an element.', answer: false,
      explain: '<p>False. It is a non-blocking, unbounded <code>Queue</code> with no <code>put</code> or <code>take</code>; <code>instanceof BlockingQueue</code> is false.</p>' },
    { id: 'q9', type: 'scenario', stem: '<p>A producer puts 100 items and then one <code>POISON</code> item into a queue read by 3 consumer threads. After the run, the program never exits.</p>',
      prompt: 'Why?',
      choices: ['Only one consumer receives the pill; the other two wait in take() forever', 'The pill is consumed before the real items', 'take() cannot return a sentinel value', 'BlockingQueue drops the last element'], answer: 0,
      explain: '<p>Each pill stops exactly one consumer. Send one per consumer (or interrupt them, or use an executor\'s <code>shutdownNow</code>).</p>' },
    { id: 'q10', type: 'mcq', prompt: 'Why is the notes\' <code>if (f) wait();</code> producer–consumer wrong with two producers and two consumers?',
      choices: ['A woken thread does not recheck the flag, so items get overwritten or consumed twice', 'wait() outside a loop throws IllegalMonitorStateException', 'synchronized methods cannot call notify()', 'It deadlocks immediately on start'], answer: 0,
      explain: '<p>After waking, a producer may find the slot still full (another producer filled it) and overwrite it. With 2+2 threads, about 30% of puts overwrote unconsumed items in the JDK 25 runs. Use <code>while</code> and <code>notifyAll</code>, or a BlockingQueue.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'BlockingQueue insert methods: which throws, returns, blocks, times out?', back: '<code>add</code> throws, <code>offer</code> returns false, <code>put</code> blocks, <code>offer(e, t, unit)</code> times out. Remove: remove / poll (null) / take / poll(t, unit).' },
    { id: 'f2', front: 'Capacity of SynchronousQueue?', back: 'Zero. Each put waits for a take; size() is always 0; offer only succeeds if a taker is already waiting.' },
    { id: 'f3', front: 'LinkedBlockingQueue default capacity?', back: '<code>Integer.MAX_VALUE</code>: effectively unbounded. Pass a capacity for back-pressure.' },
    { id: 'f4', front: 'ArrayBlockingQueue vs LinkedBlockingQueue internals?', back: 'ABQ: array, one ReentrantLock, two Conditions, fixed capacity. LBQ: linked nodes, separate put and take locks, optional bound.' },
    { id: 'f5', front: 'How does ConcurrentHashMap (Java 8+) lock?', back: 'CAS into an empty bin; synchronized on the bin\'s first node otherwise; reads take no lock.' },
    { id: 'f6', front: 'Is ConcurrentHashMap.size() exact?', back: 'Only when nobody is writing. Under concurrent updates it is an estimate; use mappingCount() for a long and never decide on it.' },
    { id: 'f7', front: 'Atomic replacement for containsKey + put?', back: '<code>putIfAbsent</code>, <code>computeIfAbsent</code>, <code>merge</code>, <code>compute</code>.' },
    { id: 'f8', front: 'Does ConcurrentHashMap allow null?', back: 'No null keys and no null values: both throw NullPointerException. HashMap allows one null key and null values.' },
    { id: 'f9', front: 'CopyOnWriteArrayList iterator behaviour?', back: 'Iterates a snapshot taken when the iterator was created; never throws ConcurrentModificationException; does not see later writes.' },
    { id: 'f10', front: 'Poison pill rule?', back: 'Send one pill per consumer after the last real item; each consumer exits when it takes a pill.' },
    { id: 'f11', front: 'Is ConcurrentLinkedQueue a BlockingQueue?', back: 'No. It is a non-blocking unbounded Queue: poll returns null when empty.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Rewrite the notes\' producer–consumer.</strong> Replace <code>Company</code>, <code>Producer</code> and <code>Consumer</code> (Code pp. 7–8) with a version that uses a <code>BlockingQueue</code>, supports any number of producers and consumers, stops cleanly after the producers finish, and handles interrupts properly.</p>',
      hint: '<p>A bounded queue, an executor in try-with-resources, and one pill per consumer. Decide what happens to <code>InterruptedException</code> in a task: rethrow it, or restore the flag and return.</p>',
      solution: '<pre><code class="language-java">record Item(int value) {}\nstatic final Item POISON = new Item(Integer.MIN_VALUE);\n\nstatic void run(int producers, int consumers) {\n    BlockingQueue&lt;Item&gt; q = new ArrayBlockingQueue&lt;&gt;(10);\n    CountDownLatch producersDone = new CountDownLatch(producers);\n    try (var ex = Executors.newVirtualThreadPerTaskExecutor()) {\n        for (int p = 0; p &lt; producers; p++) ex.submit(() -&gt; {\n            try { for (int i = 1; i &lt;= 50; i++) q.put(new Item(i)); }\n            finally { producersDone.countDown(); }\n            return null;\n        });\n        ex.submit(() -&gt; {                      // send pills only after every producer is done\n            producersDone.await();\n            for (int c = 0; c &lt; consumers; c++) q.put(POISON);\n            return null;\n        });\n        for (int c = 0; c &lt; consumers; c++) ex.submit(() -&gt; {\n            for (Item it = q.take(); it != POISON; it = q.take()) System.out.println("Consumed " + it.value());\n            return null;\n        });\n    }\n}</code></pre><p>Tasks submitted with <code>submit(Callable)</code> may throw <code>InterruptedException</code>, so nothing is swallowed. Comparing with <code>!=</code> is safe because POISON is a single shared instance.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Thread-safe word frequency.</strong> Given a <code>List&lt;String&gt;</code> of 1,000,000 words, count them with 4 threads into one shared map, then print the 3 most frequent. The total of all counts must equal the input size.</p>',
      solution: '<pre><code class="language-java">ConcurrentHashMap&lt;String, LongAdder&gt; freq = new ConcurrentHashMap&lt;&gt;();\nint n = words.size(), chunk = (n + 3) / 4;\ntry (var ex = Executors.newFixedThreadPool(4)) {\n    for (int t = 0; t &lt; 4; t++) {\n        List&lt;String&gt; part = words.subList(Math.min(n, t * chunk), Math.min(n, (t + 1) * chunk));\n        ex.submit(() -&gt; part.forEach(w -&gt; freq.computeIfAbsent(w, k -&gt; new LongAdder()).increment()));\n    }\n}\nlong total = freq.values().stream().mapToLong(LongAdder::sum).sum();   // == n once all tasks are done\nfreq.entrySet().stream()\n    .sorted(Comparator.comparingLong((Map.Entry&lt;String, LongAdder&gt; e) -&gt; e.getValue().sum()).reversed())\n    .limit(3).forEach(e -&gt; System.out.println(e.getKey() + " " + e.getValue().sum()));</code></pre><p><code>merge(w, 1L, Long::sum)</code> on a <code>ConcurrentHashMap&lt;String, Long&gt;</code> is also correct; LongAdder scales better when a few words are very hot. (In a real program a parallel stream with <code>groupingByConcurrent</code> does the same.)</p>' },
    { id: 'e3',
      prompt: '<p><strong>Predict, then check in the simulator.</strong> An <code>ArrayBlockingQueue(1)</code>. P1 puts, P1 puts, P2 puts, then C1 takes three times. After each step, what is in the queue and which threads are blocked?</p>',
      solution: '<ol><li>Queue [1].</li><li>P1 blocked in put(2).</li><li>P2 blocked in put(101) too.</li><li>C1 gets 1; P1\'s put completes (it waited longest): queue [2], P2 still blocked.</li><li>C1 gets 2; P2\'s put completes: queue [101].</li><li>C1 gets 101; queue empty.</li></ol><p>This is the <em>two producers wait on a full queue</em> scenario, replayed against the real class on JDK 25.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '26–32, 60–64', note: 'BlockingQueue family, ConcurrentHashMap, CopyOnWrite; corrected (lock-free claim, LBQ bound, CLQ, SynchronousQueue capacity)' },
    { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '7–11', note: 'producer–consumer 15a–15c; if-guarded wait, swallowed interrupt, static state with instance lock' },
    { kind: 'web', title: 'ConcurrentHashMap (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'ConcurrentHashMap (Java SE 7 API): segments and concurrencyLevel', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/7/docs/api/java/util/concurrent/ConcurrentHashMap.html', retrieved: '2026-12-03' },
    { kind: 'web', title: 'ConcurrentHashMap.java (source)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java', retrieved: '2026-12-02' },
    { kind: 'web', title: 'BlockingQueue (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/BlockingQueue.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'SynchronousQueue (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/SynchronousQueue.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'LinkedBlockingQueue (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/LinkedBlockingQueue.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'ArrayBlockingQueue.java and LinkedBlockingQueue.java (source)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/concurrent/ArrayBlockingQueue.java', retrieved: '2026-12-03' },
    { kind: 'web', title: 'CopyOnWriteArrayList (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/CopyOnWriteArrayList.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'ConcurrentLinkedQueue, LinkedTransferQueue, PriorityBlockingQueue, DelayQueue (Java SE 27 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/concurrent/LinkedTransferQueue.html', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Word-count race vs merge, LongAdder idiom, CHM null handling and weakly consistent iteration, CopyOnWriteArrayList snapshot vs ArrayList CME, all queue results, SynchronousQueue fair/non-fair matching, every simulator scenario (stepped against the real classes), the poison-pill program and the instrumented notes\' 15a program were run on Temurin 25.0.5.1 on 2026-12-07.' }
  ]
});
