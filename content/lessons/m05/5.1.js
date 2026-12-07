/* Lesson 5.1 — JVM architecture & runtime memory areas.
   Facts: JVMS SE 25 §2.5, Oracle GC Tuning Guide (ergonomics, JDK 25), java man page (JDK 25), Oracle
   Troubleshooting Guide (OutOfMemoryError messages), Oracle NMT guide, HotSpot Glossary, JEP 122, JEP 197.
   Every number below (heap sizes, code cache segments, memory pools, error messages, NMT categories) comes
   from runs on Temurin 25.0.5.1 on 2026-12-07 (programs in scratchpad verify/5.1). */
(function () {
  /* One diagram, drawn for each step of the stepper. k = step index 0–5. */
  function memSvg(k) {
    var on = function (area) {
      var hot = { stack: [0, 1, 2, 5], heap: [1, 2, 5], meta: [3], code: [4] }[area].indexOf(k) >= 0;
      return hot ? 'stroke-width="3.5"' : 'stroke-width="1.2" stroke-dasharray="5 4"';
    };
    var s = '<svg viewBox="0 0 620 300" width="620" role="img" aria-labelledby="m51t' + k + '"><title id="m51t' + k + '">JVM memory areas, step ' + (k + 1) + '</title>' +
      '<defs><marker id="m51a' + k + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>' +
      // thread stack
      '<rect x="8" y="24" width="170" height="268" rx="8" fill="none" stroke="currentColor" ' + on('stack') + '/>' +
      '<text x="93" y="16" text-anchor="middle" font-size="13" font-weight="700">Thread stack (one per thread)</text>' +
      '<rect x="20" y="236" width="146" height="44" rx="5" fill="none" stroke="currentColor"/><text x="93" y="262" text-anchor="middle" font-size="12">caller frames…</text>';
    if (k <= 4) {
      s += '<rect x="20" y="96" width="146" height="132" rx="5" fill="none" stroke="currentColor" stroke-width="' + (k === 0 ? 3.5 : 1.5) + '"/>' +
        '<text x="93" y="114" text-anchor="middle" font-size="12" font-weight="700">frame: handle()</text>' +
        '<text x="30" y="140" font-size="12">n = ' + (k >= 1 ? '5' : '?') + '</text>' +
        '<text x="30" y="168" font-size="12">p = ' + (k >= 1 ? 'ref' : '?') + '</text>' +
        '<text x="30" y="196" font-size="12">s = ' + (k >= 2 ? 'ref' : '?') + '</text>' +
        '<text x="30" y="220" font-size="11">+ pc register</text>';
    } else {
      s += '<text x="93" y="160" text-anchor="middle" font-size="12">frame popped</text>';
    }
    // heap
    s += '<rect x="196" y="24" width="230" height="268" rx="8" fill="none" stroke="currentColor" ' + on('heap') + '/>' +
      '<text x="311" y="16" text-anchor="middle" font-size="13" font-weight="700">Java heap (shared)</text>' +
      '<rect x="208" y="36" width="206" height="96" rx="5" fill="none" stroke="currentColor"/><text x="216" y="52" font-size="12" font-weight="700">Eden</text>' +
      '<rect x="292" y="60" width="114" height="62" rx="4" fill="none" stroke="currentColor" stroke-dasharray="3 3"/><text x="349" y="74" text-anchor="middle" font-size="10">this thread\'s TLAB</text>' +
      '<rect x="208" y="140" width="100" height="30" rx="5" fill="none" stroke="currentColor"/><text x="258" y="160" text-anchor="middle" font-size="11">Survivor S0</text>' +
      '<rect x="314" y="140" width="100" height="30" rx="5" fill="none" stroke="currentColor"/><text x="364" y="160" text-anchor="middle" font-size="11">Survivor S1</text>' +
      '<rect x="208" y="178" width="206" height="104" rx="5" fill="none" stroke="currentColor"/><text x="216" y="194" font-size="12" font-weight="700">Old generation</text>';
    if (k >= 1) s += '<rect x="304" y="82" width="90" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><text x="349" y="101" text-anchor="middle" font-size="11">Point(1,2)' + (k === 5 ? ' ✗' : '') + '</text>';
    if (k >= 2) s += '<rect x="212" y="80" width="76" height="44" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><text x="250" y="98" text-anchor="middle" font-size="11">String "hi"</text><text x="250" y="114" text-anchor="middle" font-size="10">(interned)</text>';
    if (k >= 1 && k <= 4) s += '<path d="M64,164 C200,168 310,150 344,116" fill="none" stroke="currentColor" stroke-width="1.6" marker-end="url(#m51a' + k + ')"/>';
    if (k >= 2 && k <= 4) s += '<path d="M64,192 C150,190 170,120 210,108" fill="none" stroke="currentColor" stroke-width="1.6" marker-end="url(#m51a' + k + ')"/>';
    // native
    s += '<text x="523" y="16" text-anchor="middle" font-size="13" font-weight="700">Native memory</text>' +
      '<rect x="444" y="24" width="168" height="128" rx="8" fill="none" stroke="currentColor" ' + on('meta') + '/><text x="528" y="44" text-anchor="middle" font-size="12" font-weight="700">Metaspace</text>' +
      '<rect x="444" y="162" width="168" height="130" rx="8" fill="none" stroke="currentColor" ' + on('code') + '/><text x="528" y="182" text-anchor="middle" font-size="12" font-weight="700">Code cache</text>' +
      '<text x="528" y="198" text-anchor="middle" font-size="10">non-method · profiled · non-profiled</text>';
    if (k >= 3) s += '<text x="528" y="72" text-anchor="middle" font-size="11">class Point:</text><text x="528" y="90" text-anchor="middle" font-size="11">fields, methods,</text><text x="528" y="108" text-anchor="middle" font-size="11">constant pool</text>';
    if (k >= 4) s += '<rect x="456" y="214" width="144" height="40" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><text x="528" y="238" text-anchor="middle" font-size="11">handle() machine code</text>';
    return s + '</svg>';
  }

LP.registerLesson({
  id: '5.1',
  title: 'JVM architecture & runtime memory areas',
  objectives: [
    'Name the JVM\'s runtime areas (heap with young and old generations, thread stacks, pc registers, native stacks, metaspace, code cache, direct memory) and say what each holds.',
    'Map a line of code to the memory areas it touches.',
    'Match <code>OutOfMemoryError: Java heap space</code>, <code>OutOfMemoryError: Metaspace</code> and <code>StackOverflowError</code> to their area and the flag that sizes it.',
    'Work out the default heap size in a container and leave room for non-heap memory.'
  ],
  sections: [
    {
      id: 'map',
      title: 'The map: what the JVM keeps where',
      html: `
<p>A running JVM is one operating-system process, and its memory is split into areas with different owners and lifetimes. The Java Virtual Machine Specification (JVMS §2.5) defines the logical areas. Some are shared by every thread and live as long as the JVM. Others belong to one thread and disappear with it.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Area</th><th scope="col">Shared or per thread</th><th scope="col">Holds</th><th scope="col">Sized by</th></tr></thead>
<tbody>
<tr><td><dfn data-g="jvm-heap">Java heap</dfn></td><td>Shared</td><td>Every object and array, including interned strings and the static fields of classes</td><td><code>-Xms</code>, <code>-Xmx</code>, <code>-XX:MaxRAMPercentage</code></td></tr>
<tr><td><dfn data-g="jvm-stack">JVM stack</dfn></td><td>Per thread</td><td>One <dfn data-g="stack-frame">frame</dfn> per active method call: local variables (primitives and references) and partial results</td><td><code>-Xss</code></td></tr>
<tr><td>pc register</td><td>Per thread</td><td>The address of the bytecode instruction being executed</td><td>—</td></tr>
<tr><td>Native method stack</td><td>Per thread</td><td>Frames of native (C/C++) code called through JNI</td><td>—</td></tr>
<tr><td><dfn data-g="metaspace">Metaspace</dfn></td><td>Shared, native memory</td><td>Class metadata: field and method data, bytecode, run-time constant pools</td><td><code>-XX:MaxMetaspaceSize</code> (no limit by default)</td></tr>
<tr><td><dfn data-g="code-cache">Code cache</dfn></td><td>Shared, native memory</td><td>Machine code produced by the JIT compilers</td><td><code>-XX:ReservedCodeCacheSize</code> (240 MB default)</td></tr>
<tr><td><dfn data-g="direct-memory">Direct memory</dfn></td><td>Shared, native memory</td><td>Direct NIO <code>ByteBuffer</code>s, used by network and file I/O libraries</td><td><code>-XX:MaxDirectMemorySize</code></td></tr>
</tbody></table></div>
<p>The JVMS calls the class-metadata area the "method area" and leaves its location to the implementation. HotSpot puts it in Metaspace, in native memory outside the heap. On JDK 25 the management API lists the pools directly. A run with the default G1 collector printed: <code>G1 Eden Space</code>, <code>G1 Survivor Space</code> and <code>G1 Old Gen</code> (heap), plus <code>Metaspace</code>, <code>Compressed Class Space</code> and three <code>CodeHeap</code> segments (non-heap).</p>
<p>Inside the heap, HotSpot keeps generations: new objects go to <dfn data-g="eden">eden</dfn>, survivors move through two survivor spaces, and long-lived objects end up in the <dfn data-g="old-generation">old generation</dfn>. Lesson 5.4 explains why and how.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Objects always live in the heap; local variables live in a stack frame and hold only primitive values or <em>references</em>. "Is this on the stack or the heap?" is really "is this a local variable or an object?"</p></aside>`
    },
    {
      id: 'walkthrough',
      title: 'One method call through memory',
      html: `
<div class="callout"><span class="callout-title">Worked example: which area does each line touch?</span>
<pre><code class="language-java">void handle() {
    int n = 5;                    // value 5 in handle()'s stack frame
    Point p = new Point(1, 2);    // reference p in the frame; the Point object in the heap (eden)
    String s = "hi";              // reference s in the frame; the interned String object in the heap
}                                 // frame popped: the Point is now unreachable</code></pre>
<ul>
<li><code>n</code> and the references <code>p</code> and <code>s</code> are slots in the frame on the calling thread's stack.</li>
<li>The <code>Point</code> object is allocated in eden, normally inside the thread's own <dfn data-g="tlab">TLAB</dfn>. (The JIT may avoid the allocation entirely if the object never escapes the method; see escape analysis in lesson 5.3.)</li>
<li>The literal <code>"hi"</code> is an interned <code>String</code> object in the heap; the string table has been in the heap since JDK 7.</li>
<li>Point's class metadata (fields, methods, constant pool) is in Metaspace, loaded the first time the class is used (lesson 5.2).</li>
<li>Once <code>handle()</code> is hot, its JIT-compiled machine code sits in the code cache (lesson 5.3).</li>
</ul></div>
<p>Step through the same call below. The heavy outline shows the area each step touches.</p>`,
      widget: {
        type: 'stepper',
        title: 'One call to handle() through the JVM\'s memory',
        steps: [
          { title: '1. Call: a frame is pushed', html: memSvg(0), caption: '<p>The request thread calls <code>handle()</code>. The JVM pushes a new frame on <em>that thread\'s</em> stack, with slots for <code>n</code>, <code>p</code> and <code>s</code>. The thread\'s pc register points at the first bytecode. Stack size per thread: <code>-Xss</code> (1024 KB on Linux/x64 per the JDK 25 man page).</p>' },
          { title: '2. new Point(1, 2): allocation in eden', html: memSvg(1), caption: '<p><code>n = 5</code> is stored straight into the frame. <code>new Point(1, 2)</code> bumps a pointer in the thread\'s TLAB inside eden; the frame\'s slot <code>p</code> now holds a reference to it. Heap limit: <code>-Xmx</code> or <code>-XX:MaxRAMPercentage</code>.</p>' },
          { title: '3. "hi": a string literal', html: memSvg(2), caption: '<p>The literal resolves to an interned <code>String</code> object in the heap (string table). Every class that uses the literal <code>"hi"</code> gets the same object. Since JDK 7 the string table lives in the heap, not in PermGen.</p>' },
          { title: '4. Class metadata in Metaspace', html: memSvg(3), caption: '<p>To create a <code>Point</code> the JVM needs the class itself: its field layout, methods and run-time constant pool. That metadata is in Metaspace, in native memory. Limit: <code>-XX:MaxMetaspaceSize</code> (unlimited by default on JDK 25).</p>' },
          { title: '5. Hot code in the code cache', html: memSvg(4), caption: '<p>After many calls the JIT compiles <code>handle()</code> to machine code and stores it in the code cache: by default 240 MB reserved, split into non-method, profiled and non-profiled segments (JDK 25 <code>-XX:+PrintCodeCache</code>). Limit: <code>-XX:ReservedCodeCacheSize</code>.</p>' },
          { title: '6. Return: the frame is popped', html: memSvg(5), caption: '<p>The frame disappears and with it the only reference to the <code>Point</code>. The object is now unreachable and will be reclaimed by the next young collection (lesson 5.4). The interned <code>"hi"</code>, the class metadata and the compiled code stay.</p>' }
        ]
      }
    },
    {
      id: 'errors',
      title: 'Which area ran out? Reading the error',
      html: `
<p>Each area fails in its own way, and the error message tells you which one. Every message below was produced on JDK 25 by a small program that deliberately exhausts one area.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">What we did</th><th scope="col">What JDK 25 reported</th><th scope="col">Area and first fix</th></tr></thead>
<tbody>
<tr><td>Kept adding 8 MB arrays to a list, <code>-Xmx64m</code></td><td><code>java.lang.OutOfMemoryError: Java heap space</code> (after 7 arrays)</td><td>Heap. Look for growing live data (a leak) before raising <code>-Xmx</code>.</td></tr>
<tr><td>Defined the same class in a new class loader each time, keeping them all, <code>-XX:MaxMetaspaceSize=16m</code></td><td><code>java.lang.OutOfMemoryError: Metaspace</code> (after 2,656 classes)</td><td>Metaspace. Usually a class-loader leak (redeploys, dynamic proxies); lesson 5.2.</td></tr>
<tr><td>Unbounded recursion</td><td><code>java.lang.StackOverflowError</code> (about 24,000 frames by default, about 2,400 with <code>-Xss256k</code>; the depth varies run to run)</td><td>The thread's stack. Fix the recursion; <code>-Xss</code> only moves the limit.</td></tr>
<tr><td>Kept allocating 1 MiB direct buffers, <code>-XX:MaxDirectMemorySize=16m</code></td><td><code>OutOfMemoryError: Cannot reserve 1048576 bytes of direct buffer memory (allocated: 16777216, limit: 16777216)</code></td><td>Direct memory. Release or pool buffers.</td></tr>
</tbody></table></div>
<p>Oracle's troubleshooting guide lists more messages, for example <code>GC overhead limit exceeded</code> (the GC runs nearly all the time and frees almost nothing) and <code>Compressed class space</code>.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"The string pool is in PermGen" or "String uses the pool, StringBuffer uses the heap"</strong> (notes, Java p8). Interned strings moved to the heap in JDK 7, and PermGen itself was removed in JDK 8. Every <code>String</code> object is a heap object.</li>
<li><strong>Setting <code>-Xmx</code> equal to the container memory limit.</strong> The heap is only part of the process. Metaspace, thread stacks, the code cache, GC data structures and direct buffers all need room too (next section).</li>
<li><strong>Forgetting the per-thread areas.</strong> The notes' memory section (Java pp. 24–25) leaves thread stacks out; 500 threads with 1 MB stacks can reserve about 500 MB outside the heap.</li>
<li><strong>"Raise <code>-Xss</code> to fix StackOverflowError."</strong> Almost always the real bug is unbounded recursion.</li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: PermGen (JDK 7 and earlier)</span>
<p>Class metadata used to live in the "permanent generation", a fixed-size part of the heap sized with <code>-XX:PermSize</code> and <code>-XX:MaxPermSize</code> (notes, Java p52). JEP 122 removed it in JDK 8 and moved class metadata to Metaspace in native memory. On JDK 25 those flags are fatal: <code>java -XX:MaxPermSize=256m</code> prints <code>Unrecognized VM option 'MaxPermSize=256m'</code> and the JVM does not start. Delete them from old start-up scripts. The code cache, by contrast, gained its three segments in JDK 9 (JEP 197).</p></aside>`
    },
    {
      id: 'containers',
      title: 'Sizing the heap in a container',
      html: `
<p>If you do not set <code>-Xmx</code>, HotSpot picks the heap size itself (Oracle, "Ergonomics"): an initial heap of 1/64 and a maximum of 1/4 of the memory available. In a Linux container, "available" means the container's memory limit, because container support is on by default. The java man page defines the default for <code>-XX:MaxRAM</code> as the smaller of physical memory and any limit set by the environment, and <code>-XX:MaxRAMPercentage</code> defaults to 25%.</p>
<div class="callout"><span class="callout-title">Worked example: a 2 GiB pod</span>
<p>Simulating a 2 GiB limit with <code>-XX:MaxRAM=2g</code> on JDK 25 and printing the final flags gave:</p>
<pre><code class="language-bash">$ java -XX:MaxRAM=2g -XX:+PrintFlagsFinal -version | grep -E ' (MaxHeapSize|InitialHeapSize) '
   size_t InitialHeapSize = 33554432     # 32 MiB = 2 GiB / 64
   size_t MaxHeapSize     = 536870912    # 512 MiB = 2 GiB / 4
$ java -XX:MaxRAM=2g -XX:MaxRAMPercentage=75 ...   → MaxHeapSize = 1610612736   # 1536 MiB</code></pre>
<p>So the default service in a 2 GiB pod gets only <strong>512 MiB</strong> of heap and leaves 1.5 GiB mostly unused. Setting <code>-XX:MaxRAMPercentage=75</code> gives 1,536 MiB and keeps 512 MiB for everything else. Prefer a percentage over a fixed <code>-Xmx</code>, so the heap follows the pod's limit when someone changes it.</p></div>
<div class="callout"><span class="callout-title">Worked example: what else uses memory?</span>
<p>Native Memory Tracking (<dfn data-g="native-memory-tracking">NMT</dfn>) breaks the JVM's own memory into categories. A tiny program run with <code>-XX:MaxRAM=2g -XX:NativeMemoryTracking=summary -XX:+UnlockDiagnosticVMOptions -XX:+PrintNMTStatistics</code> reported, among others: Java Heap (reserved 512 MiB), Class (reserved about 1 GiB of address space for compressed class pointers, but only 0.2 MB committed), Code (reserved about 242 MiB), GC (about 53 MB committed) and Thread. Reserved is address space; committed is memory actually backed. A real service with hundreds of threads, many classes and Netty buffers commits far more outside the heap.</p></div>
<details class="deeper"><summary>🔬 Go deeper: TLABs and Native Memory Tracking</summary><div>
<p><strong>TLABs.</strong> If every thread allocated from one shared eden pointer, they would contend on it. HotSpot instead hands each thread a thread-local allocation buffer inside eden. The HotSpot glossary describes the fast path as a few instructions that bump a pointer in the current thread's TLAB. Only when the TLAB is full does the thread ask the VM for a new one. Aleksey Shipilëv's "JVM Anatomy Quark #4" shows the generated machine code and notes that TLABs are still ordinary heap: other threads can see the objects once a reference is published. <code>-XX:+UseTLAB</code> is on by default (JDK 25).</p>
<p><strong>NMT in production.</strong> Enable it with <code>-XX:NativeMemoryTracking=summary</code> (Oracle quotes a 5–10% performance overhead), then run <code>jcmd &lt;pid&gt; VM.native_memory summary</code>. Take a <code>baseline</code> and later a <code>summary.diff</code> to see which category grows. NMT does not track memory allocated by third-party native code.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul>
<li>"Our pod was OOMKilled, but there is no <code>OutOfMemoryError</code> in the logs. Why?" The kernel killed the whole process because its <em>total</em> memory passed the container limit; the heap itself never filled. Suspects: <code>-Xmx</code> too close to the limit, many threads, a growing Metaspace (class-loader leak), direct buffers, or native libraries. Measure with NMT, then lower the heap percentage or raise the limit.</li>
<li>"Where do static fields live?" In the heap, with the class's <code>Class</code> object, since JDK 8. The metadata describing them is in Metaspace.</li>
<li>Senior: "What does <code>-Xss</code> trade off?" Deeper recursion per thread vs memory reserved per thread, multiplied by the thread count. Virtual threads (lesson 6.9) keep their stacks on the heap instead.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Shared areas: heap (all objects, including interned strings and statics), Metaspace (class metadata), code cache (JIT code) and direct memory. Per thread: JVM stack, pc register and native stack.',
    'Local variables live in stack frames and hold primitives or references; the objects they refer to are in the heap.',
    '<code>Java heap space</code> → heap (<code>-Xmx</code>); <code>Metaspace</code> → class metadata (<code>-XX:MaxMetaspaceSize</code>); <code>StackOverflowError</code> → one thread\'s stack (<code>-Xss</code>).',
    'Default max heap = 1/4 of available memory, so 512 MiB in a 2 GiB container. Use <code>-XX:MaxRAMPercentage</code> and leave headroom for non-heap memory.',
    'PermGen is gone (JDK 8); <code>-XX:PermSize</code>/<code>MaxPermSize</code> stop JDK 25 from starting.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Inside a method, <code>Point p = new Point(1, 2);</code> runs. Where is the <code>Point</code> object normally allocated?',
      choices: ['In the heap (eden, usually inside the thread\'s TLAB)', 'In the method\'s stack frame', 'In Metaspace', 'In the code cache'], answer: 0,
      explain: '<p>Objects are allocated in the heap. Only the reference <code>p</code> is in the frame. (The JIT can sometimes eliminate the allocation through escape analysis, lesson 5.3, but there is no "object on the stack" in the language model.)</p>' },
    { id: 'q2', type: 'mcq', prompt: 'Where does the local variable <code>int n = 5</code> live while the method runs?',
      choices: ['In the current frame on the thread\'s JVM stack', 'In eden', 'In the old generation', 'In the string table'], answer: 0,
      explain: '<p>Local primitives are stored in the frame of the method, on the stack of the thread running it. The frame disappears when the method returns.</p>' },
    { id: 'q3', type: 'fill', prompt: 'A service runs in a container with a 2 GiB memory limit and no heap flags. What maximum heap (in MiB) does JDK 25 choose?',
      answer: '512', accept: ['512 MiB', '512MiB', '512 mib', '512mb', '512 MB'],
      explain: '<p>25% of 2 GiB. <code>-XX:MaxRAM=2g -XX:+PrintFlagsFinal</code> on JDK 25 printed <code>MaxHeapSize = 536870912</code> (512 MiB) and an initial heap of 32 MiB (1/64).</p>' },
    { id: 'q4', type: 'mcq', prompt: 'A long-running app server throws <code>java.lang.OutOfMemoryError: Metaspace</code> after many redeploys. What is filling up?',
      choices: ['Class metadata in native memory, usually because old class loaders are still reachable', 'The Java heap\'s old generation', 'A thread\'s stack', 'Direct NIO buffers'], answer: 0,
      explain: '<p>Metaspace holds class metadata. Each redeploy loads classes again through a new loader; if something keeps the old loader reachable, its classes can never be unloaded. Our JDK 25 test hit this message after 2,656 classes with <code>-XX:MaxMetaspaceSize=16m</code>.</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>A pod has a 4 GiB memory limit and the JVM runs with <code>-Xmx4g</code>. Under load, Kubernetes restarts it with reason <em>OOMKilled</em>. The application logs show no <code>OutOfMemoryError</code>.</p>',
      prompt: 'What is the best explanation and first step?',
      choices: ['Heap plus non-heap memory (Metaspace, thread stacks, code cache, GC structures, direct buffers) exceeded the limit; lower the heap (for example <code>-XX:MaxRAMPercentage=75</code>) and measure with NMT', 'The heap ran out, but the error was swallowed; add <code>-XX:+HeapDumpOnOutOfMemoryError</code> and keep <code>-Xmx4g</code>', 'The GC is too slow; call <code>System.gc()</code> more often', 'Thread stacks are too small; raise <code>-Xss</code>'], answer: 0,
      explain: '<p>The container limit applies to the whole process. With the heap allowed to grow to the full 4 GiB, everything outside the heap pushes the process over and the kernel kills it before any Java error can be thrown. Leave headroom and use Native Memory Tracking to see where non-heap memory goes. Raising <code>-Xss</code> would use <em>more</em> memory.</p>' },
    { id: 'q6', type: 'tf', prompt: 'On a current JDK, interned string literals are stored in PermGen.', answer: false,
      explain: '<p>False twice over: interned strings moved into the main heap in JDK 7, and PermGen was removed in JDK 8 (JEP 122).</p>' },
    { id: 'q7', type: 'mcq', prompt: 'Which situation produces <code>java.lang.StackOverflowError</code>?',
      choices: ['A recursive method that never reaches its base case', 'Allocating a very large array', 'Loading too many classes', 'Too many direct ByteBuffers'], answer: 0,
      explain: '<p>Each call pushes a frame on the thread\'s stack; unbounded recursion exceeds the stack size set by <code>-Xss</code>. On JDK 25 our test overflowed after about 24,000 frames by default and about 2,400 with <code>-Xss256k</code>.</p>' },
    { id: 'q8', type: 'tf', prompt: 'On JDK 25, <code>-XX:MaxPermSize=256m</code> is ignored with a warning, so old start-up scripts still work.', answer: false,
      explain: '<p>False. JDK 25 prints <code>Unrecognized VM option \'MaxPermSize=256m\'</code> and refuses to start. Remove the flag.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'Which three segments does the HotSpot code cache have by default on JDK 25?',
      choices: ['non-method, profiled and non-profiled code', 'eden, survivor and old', 'bootstrap, platform and application', 'interpreter, C1 and C2 stacks'], answer: 0,
      explain: '<p>Since JDK 9 (JEP 197) the code cache is segmented when tiered compilation is on and at least 240 MB is reserved. <code>-XX:+PrintCodeCache</code> on JDK 25 lists <code>CodeHeap \'non-nmethods\'</code>, <code>\'profiled nmethods\'</code> and <code>\'non-profiled nmethods\'</code>.</p>' },
    { id: 'q10', type: 'fill', prompt: 'Which <code>-XX</code> option sets the maximum heap as a percentage of the memory available to the JVM (for example the container limit)? (option name only)',
      answer: 'MaxRAMPercentage', accept: ['-XX:MaxRAMPercentage', 'maxrampercentage', '-XX:MaxRAMPercentage=75'],
      explain: '<p><code>-XX:MaxRAMPercentage</code>, default 25. With 75 in a 2 GiB container, JDK 25 chose a 1,536 MiB heap.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Which runtime areas are per thread?', back: 'The JVM stack (frames), the pc register and the native method stack.' },
    { id: 'f2', front: 'What is in a stack frame?', back: 'The method\'s local variables (primitive values and references) and partial results. Never objects themselves.' },
    { id: 'f3', front: 'What is in Metaspace, and which flag caps it?', back: 'Class metadata (fields, methods, bytecode, constant pools), in native memory. <code>-XX:MaxMetaspaceSize</code>; unlimited by default.' },
    { id: 'f4', front: 'Code cache: contents, default size, segments?', back: 'JIT-compiled machine code. 240 MB reserved by default (<code>-XX:ReservedCodeCacheSize</code>). Segments: non-method, profiled, non-profiled (JDK 9+).' },
    { id: 'f5', front: '<code>OutOfMemoryError: Java heap space</code>', back: 'The heap could not fit an allocation even after GC. Check for a growing live set (leak) before raising <code>-Xmx</code>.' },
    { id: 'f6', front: '<code>StackOverflowError</code>', back: 'One thread\'s stack is full, almost always from unbounded recursion. <code>-Xss</code> sets the per-thread size.' },
    { id: 'f7', front: 'Default heap sizes (no flags)?', back: 'Initial 1/64 and maximum 1/4 of available memory (the container limit in a container). 2 GiB → 32 MiB initial, 512 MiB max.' },
    { id: 'f8', front: 'Where do interned strings and static fields live today?', back: 'In the heap. Strings moved there in JDK 7; PermGen (and with it the old home of statics) was removed in JDK 8.' },
    { id: 'f9', front: 'Direct memory?', back: 'Native memory for direct NIO ByteBuffers, outside the heap; limit <code>-XX:MaxDirectMemorySize</code>. Error: "Cannot reserve … bytes of direct buffer memory".' },
    { id: 'f10', front: 'How do you see the JVM\'s non-heap memory use?', back: 'Native Memory Tracking: <code>-XX:NativeMemoryTracking=summary</code>, then <code>jcmd &lt;pid&gt; VM.native_memory summary</code> (5–10% overhead per Oracle).' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Label the memory map.</strong> For this code, say where each named thing lives while <code>greet</code> runs: <code>count</code>, <code>name</code>, the <code>StringBuilder</code> object, <code>CACHE</code> and the map it refers to, the literal <code>"Hello, "</code>, and the bytecode of <code>greet</code>.</p><pre><code class="language-java">class Greeter {\n    static final Map&lt;String, String&gt; CACHE = new HashMap&lt;&gt;();\n    String greet(String name) {\n        int count = name.length();\n        StringBuilder sb = new StringBuilder("Hello, ");\n        return sb.append(name).append(count).toString();\n    }\n}</code></pre>',
      hint: '<p>Ask of each thing: is it a variable (a slot) or an object? If it is a variable, is it a local or a static field?</p>',
      solution: '<ul><li><code>count</code>: a primitive in <code>greet</code>\'s frame on the calling thread\'s stack.</li><li><code>name</code> and <code>sb</code>: references in the same frame; the String and the <code>StringBuilder</code> objects are in the heap.</li><li><code>CACHE</code>: a static field, stored with the class\'s <code>Class</code> object in the heap; the <code>HashMap</code> it points to is a heap object. Being reachable from a static field, it lives as long as the class.</li><li><code>"Hello, "</code>: an interned String in the heap.</li><li>The bytecode of <code>greet</code> and the class\'s constant pool: Metaspace. If <code>greet</code> becomes hot, its machine code goes into the code cache.</li></ul>' },
    { id: 'e2',
      prompt: '<p><strong>Size a pod.</strong> A service needs about 2.5 GiB of heap at peak, runs 200 platform threads with 1 MiB stacks, and NMT shows about 300 MiB of other non-heap memory (Metaspace, code, GC, direct buffers). The team proposes a 3 GiB pod with <code>-XX:MaxRAMPercentage=75</code>. Is that enough? What would you choose?</p>',
      solution: '<p>75% of 3 GiB is 2.25 GiB of heap, which is below the 2.5 GiB peak, so the heap would be too small. Total need is roughly 2.5 GiB + up to 200 MiB of stacks + 300 MiB ≈ 3 GiB, leaving no headroom. A 4 GiB pod at 75% gives a 3 GiB heap (JDK 25 printed <code>MaxHeapSize = 3221225472</code> for <code>-XX:MaxRAM=4g -XX:MaxRAMPercentage=75</code>) and 1 GiB for everything else: enough, with margin. Confirm with NMT under load rather than trusting the estimate; stack memory is committed only as threads actually use it.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '8, 22–25, 51–52', note: 'string pool, heap and non-heap memory, start-up flags; corrected and completed' },
    { kind: 'web', title: 'The Java Virtual Machine Specification, Java SE 25: §2.5 Run-Time Data Areas', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-2.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'GC Tuning Guide (JDK 25): Ergonomics (default heap 1/64 and 1/4)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/gctuning/ergonomics.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'The java Command (JDK 25): -Xss, MaxRAM, MaxRAMPercentage, ReservedCodeCacheSize, SegmentedCodeCache, UseContainerSupport', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Troubleshooting Guide (JDK 25): Troubleshoot Memory Leaks / Understand the OutOfMemoryError Exception', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/troubleshoot/troubleshooting-memory-leaks.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Java Virtual Machine Guide (JDK 25): Native Memory Tracking', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/vm/native-memory-tracking.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'HotSpot Glossary of Terms (TLAB, code cache, eden)', publisher: 'OpenJDK', url: 'https://openjdk.org/groups/hotspot/docs/HotSpotGlossary.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'JVM Anatomy Quark #4: TLAB Allocation', publisher: 'Aleksey Shipilëv', url: 'https://shipilev.net/jvm/anatomy-quarks/4-tlab-allocation/', retrieved: '2026-12-07' },
    { kind: 'web', title: 'JEP 122: Remove the Permanent Generation', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/122', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JEP 197: Segmented Code Cache', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/197', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JDK 7 Release Notes (interned strings moved to the Java heap)', publisher: 'Oracle', url: 'https://www.oracle.com/java/technologies/javase/jdk7-relnotes.html', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Heap defaults (-XX:MaxRAM=2g/4g with PrintFlagsFinal), code cache and stack flags, memory pool names (MemoryPoolMXBean), PrintCodeCache segments, each OutOfMemoryError/StackOverflowError message, NMT categories and the PermGen flag failures were run on Eclipse Temurin 25.0.5.1 on 2026-12-07. The container case was simulated with -XX:MaxRAM; no real container was started.' }
  ]
});
})();
