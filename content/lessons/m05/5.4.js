/* Lesson 5.4 — Garbage collection fundamentals.
   Facts: Oracle HotSpot GC Tuning Guide (JDK 25), HotSpot Glossary, JLS §12.6, java.lang.ref package docs,
   System javadoc, java man page (JDK 25), JEP 421. Every log excerpt, flag default and outcome below was produced
   on Temurin 25.0.5.1 on 2026-12-07 (programs in scratchpad verify/5.4). */
LP.registerLesson({
  id: '5.4',
  title: 'Garbage collection fundamentals',
  objectives: [
    'Decide which objects are live by tracing from GC roots, including why unreachable cycles are collected.',
    'Explain the weak generational hypothesis and follow an object through eden, the survivor spaces and promotion.',
    'Contrast copying, mark-sweep and mark-compact collection, and say where HotSpot uses each.',
    'Tell a stop-the-world pause from concurrent GC work, and read a basic <code>-Xlog:gc</code> line.',
    'Replace legacy GC advice (<code>finalize()</code>, <code>System.gc()</code>, <code>PrintTenuringDistribution</code>) with current practice.'
  ],
  sections: [
    {
      id: 'reachability',
      title: 'What counts as garbage: reachability',
      html: `
<p>Think of the heap as a set of balloons tied together with strings. Some strings are held by people (your running code). Cut the last string that leads from a person to a balloon and it floats away; it no longer matters how many balloons are tied to <em>each other</em>.</p>
<p>The JVM's <dfn data-g="garbage-collection">garbage collector</dfn> works the same way. It does not count references. It starts from a set of <dfn data-g="gc-root">GC roots</dfn> and follows every reference it can reach. The HotSpot glossary defines a root as a pointer into the heap from outside it, for example a static field or a local reference in a stack frame. Anything it reaches is live. Everything else is garbage, and its memory can be reused.</p>
<p>The Java Language Specification says the same thing in its own words (JLS §12.6): a <dfn data-g="reachability">reachable</dfn> object is one that "can be accessed in any potential continuing computation from any live thread". Oracle's GC guide adds that an object is garbage when no reference from any other live object can reach it.</p>
<div class="callout"><span class="callout-title">Worked example: a cycle with no root</span>
<p>Roots: a local variable <code>a</code> points to A, and A's field points to B. A static field <code>S</code> points to C. D and E point at each other, but no root points to either.</p>
<pre><code class="language-java">Node a = new Node("A");  a.next = new Node("B");   // local root → A → B
S = new Node("C");                                  // static root → C
Node d = new Node("D"), e = new Node("E");
d.next = e;  e.next = d;                            // D ↔ E
d = null;  e = null;                                // no root reaches the cycle now
System.gc();                                        // a request (see below)</code></pre>
<p>Watching each object through a <code>WeakReference</code> on JDK 25 printed <code>A alive=true B alive=true C alive=true D alive=false E alive=false</code>. The cycle was collected even though D and E still reference each other. With <code>-XX:+DisableExplicitGC</code> the same program printed all five as alive, because no collection ran at all.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: "objects that reference each other never get freed"</span>
<p>That is true of naive reference counting, not of the JVM. Leaks in Java come from references you <em>forgot</em> to drop from something that is still reachable: a static map used as a cache, a listener list, a <code>ThreadLocal</code> on a pooled thread. The collector cannot know you will never use them again.</p></aside>`
    },
    {
      id: 'generations',
      title: 'Generations: most objects die young',
      html: `
<p>Tracing every live object on every collection gets slow when there are millions of them. HotSpot's collectors therefore rely on the <dfn data-g="generational-hypothesis">weak generational hypothesis</dfn>: most objects survive only a short time. Iterators, request DTOs and temporary strings typically die within one request.</p>
<p>So the heap is split by age (Oracle GC Tuning Guide, "Generations"):</p>
<ul>
<li>The <strong>young generation</strong> is <dfn data-g="eden">eden</dfn> plus two <dfn data-g="survivor-space">survivor spaces</dfn> (S0 and S1). New objects are allocated in eden. One survivor space is always empty.</li>
<li>When eden fills up, a <dfn data-g="minor-gc">minor GC</dfn> runs. Live objects from eden and the in-use survivor space are copied into the empty survivor space, and each copy adds one to the object's age. Eden and the source space are then empty, and the two survivor spaces swap roles.</li>
<li>Once an object's age reaches the <dfn data-g="tenuring-threshold">tenuring threshold</dfn>, or the survivor space has no room, it is <dfn data-g="promotion">promoted</dfn> into the <dfn data-g="old-generation">old generation</dfn>.</li>
<li>When the old generation fills, a major or <dfn data-g="full-gc">full GC</dfn> collects the whole heap. It usually takes much longer, because far more objects are involved.</li>
</ul>
<p>Why is a minor GC cheap? Its cost is, to a first approximation, proportional to the number of <em>live</em> objects it copies. A young generation full of dead objects is collected very quickly, because dead objects are never touched.</p>
<div class="callout"><span class="callout-title">Worked example: watching ages in a real log</span>
<p>The program keeps two 100 KB "session" arrays alive (one created before the first GC, one before the second) while it churns about 6 MB of garbage per round. It ran with <code>-XX:+UseSerialGC -Xmn8m -Xmx64m -XX:MaxTenuringThreshold=3 -Xlog:gc,gc+age=trace</code>. Abridged output:</p>
<pre><code class="language-bash">GC(0) Age table:
GC(0) - age   1:     207224 bytes,     207224 total
GC(0) Pause Young (Allocation Failure) 7M-&gt;1M(63M) 2.570ms
GC(1) - age   1:     103456 bytes,     103456 total
GC(1) - age   2:     206184 bytes,     309640 total
GC(2) - age   2:     102416 bytes,     103456 total
GC(2) - age   3:     206184 bytes,     309640 total
GC(3) - age   3:     102416 bytes,     103456 total     ← the 206 KB group is gone: promoted
GC(4) - age   1:       1040 bytes,       1040 total     ← the second group is promoted too</code></pre>
<p>The first group is copied three times (ages 1, 2 and 3) and leaves the survivor space at GC(3). The <code>gc+heap</code> log of the same run shows the old generation ("Tenured") growing from 1171K to 1372K at GC(3) and to 1472K at GC(4). With a threshold of <em>T</em>, an object lives through <em>T</em> minor GCs in the young generation and is promoted by the next one. The simulator below follows the same rule.</p></div>
<p>Use the simulator to try it. Load <em>Aging</em> and press Step. Then load <em>Reachability</em> and tick <em>Highlight reachable objects</em> before the minor GC runs. The model is deliberately small (one cell per object, fixed threshold); its "What this model leaves out" list says what real HotSpot does differently.</p>`,
      widget: { type: 'sim', name: 'gc' }
    },
    {
      id: 'algorithms',
      title: 'Three ways to reclaim memory: copy, sweep, compact',
      html: `
<p>Once the collector knows what is live, it has three classic ways to get the free space back.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Technique</th><th scope="col">What it does</th><th scope="col">Cost grows with</th><th scope="col">Downside</th></tr></thead>
<tbody>
<tr><td><dfn data-g="copying-collection">Copying</dfn></td><td>Copies live objects into an empty area, then treats the whole old area as free</td><td>Live objects only</td><td>Needs a spare, empty area (the second survivor space)</td></tr>
<tr><td><dfn data-g="mark-sweep">Mark-sweep</dfn></td><td>Marks live objects, then adds every unmarked block to a free list</td><td>Marking: live objects. Sweeping: heap size</td><td>Leaves holes. A large object may not fit even though the total free space is enough (fragmentation)</td></tr>
<tr><td><dfn data-g="mark-compact">Mark-compact</dfn></td><td>Marks, then slides live objects together and fixes every reference to them</td><td>Live objects, plus moving and pointer updates</td><td>Slower per collection, but leaves one contiguous free block</td></tr>
</tbody></table></div>
<p>Compaction matters for allocation speed too. With one contiguous free block, allocating is just "bump a pointer". HotSpot even gives each thread its own chunk of eden for this (a <dfn data-g="tlab">TLAB</dfn>, covered in lesson 5.1).</p>
<div class="callout"><span class="callout-title">Worked example: which technique runs where?</span>
<p>The young generation uses copying: the age tables above come from survivors being copied between S0 and S1. For the old generation, the JDK 25 logs of a full GC name the phases directly:</p>
<pre><code class="language-bash"># -XX:+UseSerialGC -Xlog:gc,gc+phases=info
GC(0) Phase 1: Mark live objects 4.724ms
GC(0) Phase 2: Compute new object addresses 0.564ms
GC(0) Phase 3: Adjust pointers 1.173ms
GC(0) Phase 4: Move objects 0.147ms
GC(0) Pause Full (System.gc()) 7M-&gt;1M(367M) 7.116ms
# -XX:+UseParallelGC: Marking Phase, Summary Phase, Forward, Adjust Pointers, Compaction Phase</code></pre>
<p>Both are mark-compact. G1 normally reclaims space by copying (evacuating) live objects out of selected regions. It falls back to a full, in-place compaction only when it runs out of memory (Oracle G1 guide). The old CMS collector (removed in JDK 14) swept its old generation without compacting it, so it could fragment (lesson 5.5).</p></div>
<p>In the simulator, compare the <em>Full GC</em> scenario with <em>compaction off</em>: the same two objects are freed, but the holes stay where they were.</p>`
    },
    {
      id: 'pauses',
      title: 'Pauses, safepoints and concurrent work',
      html: `
<p>Moving an object while the program is using it would be a disaster, so collectors stop the application threads for some or all of their work. That is a <dfn data-g="stop-the-world">stop-the-world</dfn> (STW) pause. Threads can only stop at a <dfn data-g="safepoint">safepoint</dfn>: a point where the JVM knows where every reference is.</p>
<ul>
<li><strong>Serial</strong> and <strong>Parallel</strong> do all their work in STW pauses. Parallel just uses several GC threads to shorten them.</li>
<li><strong>G1</strong> (the default) does young and mixed collections in STW pauses but marks the old generation concurrently, while the application runs. Oracle describes it as "generational, incremental, parallel, mostly concurrent, stop-the-world, and evacuating".</li>
<li><strong>ZGC</strong> and <strong>Shenandoah</strong> also move objects concurrently. ZGC's pauses are under a millisecond and do not grow with heap size, "at the cost of some throughput" (Oracle). Concurrent work still uses CPU: the pause stops growing with the heap, but the GC's CPU cost does not disappear.</li>
</ul>
<p><strong>Reading a log line.</strong> <code>-Xlog:gc</code> (alias <code>-verbose:gc</code>) prints one line per collection. On JDK 25 with G1:</p>
<pre><code class="language-bash">[0.815s][info][gc] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 35M-&gt;1M(64M) 22.424ms</code></pre>
<p>That reads: time since start, level, tag, GC number, type and cause, heap used before → after (current heap size), and the pause duration. Add <code>-Xlog:gc*</code> for phase detail and <code>-Xlog:gc+age=trace</code> for age tables. Lesson 5.7 covers reading logs in production.</p>
<p><strong>System.gc() is a request.</strong> Its javadoc promises only a "best effort", and <code>-XX:+DisableExplicitGC</code> turns it into a no-op (verified above). With G1 it normally causes a <em>full</em> STW collection (<code>Pause Full (System.gc())</code> in our runs), which is usually the opposite of what a latency-sensitive service wants.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes about GC</span><ul>
<li><strong>Calling <code>System.gc()</code> to "free memory".</strong> The notes (Java p1) say the VM "diligently attempts to recycle all discarded objects". The javadoc only promises a best effort. If memory is not freed, something still references it.</li>
<li><strong>"Cycles leak in Java."</strong> They do not; reachability decides (worked example above).</li>
<li><strong>"G1 is not generational."</strong> The notes (Java p23) say G1 uses regions "instead of" young and old generations. Oracle calls G1 generational: regions are assigned the roles of eden, survivor, old or humongous.</li>
<li><strong>"A minor GC frees old garbage too."</strong> It does not look at old objects at all. Worse, a dead old object that still points to a young one keeps that young object alive until a full GC (try it in the simulator).</li>
<li><strong>Relying on <code>finalize()</code> for cleanup.</strong> See the legacy note below.</li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: finalizers and the old <code>Print*</code> flags</span>
<ul>
<li><code>finalize()</code> has been deprecated for removal since JDK 18 (JEP 421). On JDK 25, javac warns "finalize() in Object has been deprecated and marked for removal". Finalization is still enabled by default; <code>--finalization=disabled</code> turns it off. Use try-with-resources, or a <code>Cleaner</code> as a safety net (lesson 5.6).</li>
<li><code>-XX:+PrintTenuringDistribution</code> stops the JVM from starting on JDK 25 ("Unrecognized VM option"). Use <code>-Xlog:gc+age*=debug</code> (thresholds) or <code>=trace</code> (age tables).</li>
<li><code>-XX:+PrintGCDetails</code> still starts but warns "deprecated. Will use -Xlog:gc* instead". Unified logging replaced the <code>Print*</code> flags in JDK 9.</li>
<li>CMS (mark-sweep for the old generation) was removed in JDK 14.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: card tables, write barriers and concurrent marking</summary><div>
<p><strong>How does a minor GC find old→young references without scanning the old generation?</strong> Every reference store runs a small piece of extra code, a <dfn data-g="write-barrier">write barrier</dfn>. In HotSpot it marks the matching entry of a <dfn data-g="card-table">card table</dfn>, a kind of remembered set that records where references changed. A minor GC then scans only the dirty cards. G1's cards are 512-byte areas of the heap (Oracle G1 guide), and our JDK 25 run with <code>-XX:+PrintGCDetails</code> logged "CardTable entry size: 512".</p>
<p><strong>Concurrent marking has a race.</strong> The application keeps changing references while the collector is still tracing. G1 uses Snapshot-At-The-Beginning (SATB): it takes a virtual snapshot of the heap when marking starts and treats every object live at that moment as live for the rest of the marking. The price, per Oracle's G1 guide, is that objects that die during marking are retained until the next marking cycle. <span class="uncertain">Keeping that snapshot correct while the application overwrites references is, again, done with write barriers; we have not checked the details against a primary source.</span></p>
<p><strong>Allocation failure → promotion failure → full GC.</strong> If a young collection cannot fit its promotions into the old generation, collectors fall back to a full collection. If even that cannot free enough, the allocation fails with <code>OutOfMemoryError: Java heap space</code>. The simulator's <em>Leak</em> scenario walks through this chain.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul>
<li>"Why does a 30 GB heap on Parallel GC give multi-second pauses, and what would you change?" Parallel's full GC is stop-the-world mark-compact over the whole heap, so the pause grows with the live data. Oracle recommends Parallel only when "pauses of one second or longer are acceptable". Options: shrink the live set (look for a leak or an unbounded cache), move to G1 (pause-time goal, default 200 ms) or to ZGC (sub-millisecond pauses, some throughput cost). Then measure with GC logs.</li>
<li>"How does the JVM know an object is garbage?" Tracing from roots, not reference counting; cycles are fine.</li>
<li>"Why are two survivor spaces needed?" Copying needs an empty destination; the roles swap after each minor GC.</li></ul></aside>`
    }
  ],
  takeaways: [
    'An object is live if a chain of references leads to it from a GC root (stack locals, static fields and similar). Unreachable cycles are collected.',
    'Most objects die young, so new objects go to eden and a cheap minor GC copies only the survivors.',
    'Each copy adds one to an object\'s age; at the tenuring threshold (max and default 15) or on survivor overflow, it is promoted to the old generation.',
    'Copying costs ∝ live objects; mark-sweep leaves holes; mark-compact removes them at extra cost. Serial and Parallel full GCs are mark-compact.',
    'Stop-the-world pauses happen at safepoints. Concurrent collectors keep pauses short, but GC still costs CPU.',
    '<code>System.gc()</code> is only a request; <code>finalize()</code> is deprecated for removal; use <code>-Xlog:gc*</code> instead of the old <code>Print*</code> flags.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Roots: local <code>a</code> → A → B, static <code>S</code> → C. D and E reference each other and nothing else references them. Which objects can a full GC reclaim?',
      choices: ['D and E', 'None: D and E keep each other alive', 'B, D and E', 'Only E'], answer: 0,
      explain: '<p>Reachability is traced from roots. A, B and C are reachable; D and E are not, whatever they point to. On JDK 25 a <code>WeakReference</code> to each showed exactly D and E cleared after a GC.</p>' },
    { id: 'q2', type: 'tf', prompt: '<code>System.gc()</code> guarantees that a garbage collection runs before the call returns.', answer: false,
      explain: '<p>False. The javadoc only promises a "best effort", and <code>-XX:+DisableExplicitGC</code> makes it do nothing (our run then showed no GC line and all objects still present).</p>' },
    { id: 'q3', type: 'fill', prompt: 'What is the default (and maximum) value of <code>-XX:MaxTenuringThreshold</code> on JDK 25?',
      answer: '15', accept: ['fifteen'],
      explain: '<p>15, shown by <code>-XX:+PrintFlagsFinal</code> for both G1 and Serial on JDK 25; the java man page gives 15 as the largest value. HotSpot may choose a lower threshold at each young GC to keep survivor spaces about half full.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'With a fixed tenuring threshold of 3, an object allocated before minor GC #1 stays reachable. Which minor GC moves it to the old generation?',
      choices: ['#1', '#3', '#4', 'None: only a full GC promotes'], answer: 2,
      explain: '<p>Copies at GC #1, #2 and #3 give it ages 1, 2 and 3. GC #4 finds its age at the threshold and promotes it. The JDK 25 Serial log showed the same: ages 1, 2, 3 at GC(0)–GC(2), and the bytes left the survivor table at GC(3).</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>After a release that adds an in-memory <code>static Map</code> cache with no eviction, a service shows more and more <code>Pause Full</code> lines. Heap used <em>after</em> each full GC keeps rising until the pod hits <code>OutOfMemoryError: Java heap space</code>.</p>',
      prompt: 'What is the most likely cause and fix?',
      choices: ['The cache keeps entries reachable from a static root; bound it (size or time-based eviction)', 'Minor GCs are too slow; call <code>System.gc()</code> every minute', 'The entries form cycles that the GC cannot collect; break the cycles', 'Survivor spaces are too small; raise <code>-XX:MaxTenuringThreshold</code> above 15'], answer: 0,
      explain: '<p>Rising "after GC" usage means the live set grows. A static map is a GC root path, so every entry stays live and moves to the old generation until it is full. Cycles are not the problem, <code>System.gc()</code> cannot free reachable objects, and 15 is the maximum threshold.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'Which pairing matches HotSpot\'s Serial collector?',
      choices: ['Young: copying; old (full GC): mark-compact', 'Young: mark-sweep; old: copying', 'Young: reference counting; old: mark-sweep', 'Both: concurrent copying'], answer: 0,
      explain: '<p>Survivors are copied between S0 and S1. The full GC log lists "Mark live objects", "Compute new object addresses", "Adjust pointers" and "Move objects": mark-compact.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'Why is a minor GC of a young generation that is 95% garbage fast?',
      choices: ['Its cost is roughly proportional to the live objects it copies; dead ones are never touched', 'It runs concurrently, so it never pauses', 'It frees garbage in the old generation at the same time', 'It skips the GC roots'], answer: 0,
      explain: '<p>Oracle\'s guide: the cost of a minor collection is, to first order, proportional to the number of live objects; a young generation full of dead objects is collected very quickly. Minor GCs are stop-the-world in Serial, Parallel and G1.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'A minor GC does not scan the old generation. How does it learn that an old object references a young one?',
      choices: ['A write barrier marks a card table entry when the reference is stored; the GC scans dirty cards', 'It treats every young object as live', 'It asks each thread for its stack only', 'The old object is promoted back to eden'], answer: 0,
      explain: '<p>The card table is a remembered set that records where references changed; the write barrier keeps it up to date on every reference store. A side effect: a <em>dead</em> old object can keep young objects alive until a full GC.</p>' },
    { id: 'q9', type: 'tf', prompt: 'On JDK 25, <code>-XX:+PrintTenuringDistribution</code> prints the age table as before.', answer: false,
      explain: '<p>False. The JVM refuses to start: "Unrecognized VM option \'PrintTenuringDistribution\'". Use <code>-Xlog:gc+age*=debug</code> or <code>-Xlog:gc+age=trace</code>.</p>' },
    { id: 'q10', type: 'fill', prompt: 'Which <code>-XX</code> flag makes the JVM ignore calls to <code>System.gc()</code>? (flag name only)',
      answer: 'DisableExplicitGC', accept: ['-XX:+DisableExplicitGC', '+DisableExplicitGC', 'disableexplicitgc'],
      explain: '<p><code>-XX:+DisableExplicitGC</code>. The JVM still collects when it needs to; only explicit requests are ignored.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'What is a GC root?', back: 'A reference into the heap from outside it: local variables in stack frames, static fields, and similar VM-held references. Tracing starts here.' },
    { id: 'f2', front: 'Are unreachable cycles collected?', back: 'Yes. HotSpot traces reachability from roots; it does not count references.' },
    { id: 'f3', front: 'Weak generational hypothesis?', back: 'Most objects survive only a short time, so collect the young generation often and cheaply.' },
    { id: 'f4', front: 'What happens in a minor GC?', back: 'Live objects in eden and the in-use survivor space are copied to the empty survivor space (age + 1) or promoted; eden and the source space become empty; S0/S1 swap roles.' },
    { id: 'f5', front: 'When is an object promoted?', back: 'When its age has reached the tenuring threshold (max 15), or when the survivor space has no room for it (early promotion).' },
    { id: 'f6', front: 'Copying vs mark-sweep vs mark-compact?', back: 'Copying: cost ∝ live, needs an empty to-space. Mark-sweep: free list, leaves holes. Mark-compact: slides live objects together, fixes pointers, no holes.' },
    { id: 'f7', front: 'Stop-the-world and safepoint?', back: 'STW: application threads are paused for GC work. A safepoint is where a thread can stop with all its references known to the JVM.' },
    { id: 'f8', front: 'Card table and write barrier?', back: 'The write barrier runs on each reference store and dirties a card; the minor GC scans dirty cards to find old→young references.' },
    { id: 'f9', front: 'Read: <code>Pause Young (Normal) (G1 Evacuation Pause) 35M-&gt;1M(64M) 22.424ms</code>', back: 'A G1 young collection: 35 MB used before, 1 MB after, 64 MB heap, 22.4 ms stop-the-world pause.' },
    { id: 'f10', front: 'Modern replacements for <code>PrintTenuringDistribution</code> and <code>PrintGCDetails</code>?', back: '<code>-Xlog:gc+age*=debug</code> (or <code>=trace</code>) and <code>-Xlog:gc*</code>. The first old flag is fatal on JDK 25; the second warns.' },
    { id: 'f11', front: 'Status of <code>finalize()</code>?', back: 'Deprecated for removal since JDK 18 (JEP 421), still enabled by default; <code>--finalization=disabled</code> turns it off. Use try-with-resources or Cleaner.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Trace survivors and ages.</strong> Tenuring threshold 2, survivor space large enough. Before minor GC #1: a local variable references A (young), a static field references C (young), an old-generation object O is unreachable but its field references young object D, and young object E is referenced by nothing. Nothing changes between GCs. Where is each object after minor GCs #1, #2 and #3, and after a later full GC?</p>',
      hint: '<p>A minor GC treats every old→young reference as a root, whether or not the old object is alive.</p>',
      solution: '<ul><li><strong>After #1:</strong> A, C and D in a survivor space at age 1 (D is kept alive by dead O through the card table). E reclaimed. O untouched in the old generation.</li><li><strong>After #2:</strong> A, C, D at age 2 in the other survivor space.</li><li><strong>After #3:</strong> their age (2) has reached the threshold, so A, C and D are promoted. O is still there.</li><li><strong>Full GC:</strong> marks from roots: A and C live. O and D are unreachable and swept. (Replayed in the simulator with threshold 2.)</li></ul>' },
    { id: 'e2',
      prompt: '<p><strong>Read the logs.</strong> Explain each part of <code>GC(38) Pause Full (System.gc()) 69M-&gt;31M(104M) 164,581ms</code> (from Oracle\'s guide), and say what you would look for in the code.</p>',
      solution: '<p>Collection number 38; a stop-the-world <em>full</em> collection; caused by an explicit <code>System.gc()</code> call; 69 MB used before, 31 MB after, heap now 104 MB; the pause took about 165 ms (the guide uses a comma as the decimal separator). Look for <code>System.gc()</code> or <code>Runtime.gc()</code> calls in the application or its libraries; remove them, or use <code>-XX:+DisableExplicitGC</code> after checking nothing depends on them (for example, code that frees direct buffers that way).</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '1–2, 22–25, 52', note: 'finalize/System.gc, collectors, generations, flags; corrected' },
    { kind: 'web', title: 'HotSpot Virtual Machine Garbage Collection Tuning Guide (JDK 25): Garbage Collector Implementation', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/gctuning/garbage-collector-implementation.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'GC Tuning Guide (JDK 25): Factors Affecting Garbage Collection Performance', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/gctuning/factors-affecting-garbage-collection-performance.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'GC Tuning Guide (JDK 25): Available Collectors', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/gctuning/available-collectors.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'GC Tuning Guide (JDK 25): Garbage-First (G1) Garbage Collector', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/gctuning/garbage-first-g1-garbage-collector1.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'HotSpot Glossary of Terms (GC root, card table, write barrier, safepoint, TLAB)', publisher: 'OpenJDK', url: 'https://openjdk.org/groups/hotspot/docs/HotSpotGlossary.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Java Language Specification SE 25, §12.6 Finalization of Class Instances (reachability)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-12.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'java.lang.ref package summary (Java SE 25): Reachability', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ref/package-summary.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'System (Java SE 25 API): gc()', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/System.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'The java Command (JDK 25): MaxTenuringThreshold, DisableExplicitGC, --finalization', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'JEP 421: Deprecate Finalization for Removal', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/421', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JEP 271: Unified GC Logging', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/271', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JEP 363: Remove the Concurrent Mark Sweep (CMS) Garbage Collector', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/363', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Reachability (WeakReference) test, DisableExplicitGC, Serial age tables and Tenured growth, Serial/Parallel full-GC phase names, G1 log line, flag defaults (PrintFlagsFinal), PrintTenuringDistribution/PrintGCDetails behaviour and the finalize() warning were all run on Eclipse Temurin 25.0.5.1 on 2026-12-07. The simulator is a simplified model; its rules were checked against these logs.' }
  ]
});
