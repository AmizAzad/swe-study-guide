/* Lesson 1.1 — How Java runs: JDK/JVM, bytecode, JIT; release cadence & LTS.
   Facts: HotSpot compilationPolicy.hpp (jdk-25-ga), JEPs 12/410/483/512/514, Oracle Java SE Support Roadmap
   (updated 20 Oct 2026), OpenJDK project pages. Every output shown (javap, -XX:+PrintCompilation, javac errors,
   AOT cache, jlink) was produced on Temurin 25.0.5.1 (and Temurin 17.0.17 for the preview demo) on 2026-12-07. */
(function () {
  'use strict';
  var STAGES = ['Hello.java', 'javac', '.class bytecode', 'load + verify', 'interpreter (0)', 'C1 (3)', 'C2 (4)'];
  function pipe(active, note) {
    var w = 92, gap = 8, h = 40;
    var boxes = STAGES.map(function (s, i) {
      var row = i < 4 ? 0 : 1, col = row ? i - 4 : i;
      var x = 6 + col * (w + gap) + (row ? 50 : 0), y = 8 + row * 58, on = i === active;
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" style="fill:' + (on ? 'var(--accent-soft)' : 'none') + ';stroke:' + (on ? 'var(--accent)' : 'currentColor') + ';stroke-width:' + (on ? 3 : 1) + '"/>' +
        '<text x="' + (x + w / 2) + '" y="' + (y + (on ? 17 : 24)) + '" text-anchor="middle" font-size="12">' + s + '</text>' +
        (on ? '<text x="' + (x + w / 2) + '" y="' + (y + 33) + '" text-anchor="middle" font-size="11" font-weight="700">▲ now</text>' : '');
    }).join('');
    return '<svg viewBox="0 0 400 136" style="width:100%;max-width:520px" role="img"><title>Pipeline from source to machine code; current stage: ' + STAGES[active] + '</title>' + boxes +
      '<text x="200" y="128" text-anchor="middle" font-size="12">' + (note || '') + '</text></svg>';
  }
  function step(active, note, body) { return pipe(active, note) + body; }

  LP.registerLesson({
    id: '1.1',
    title: 'How Java runs',
    objectives: [
      'Trace a method from <code>.java</code> source to bytecode, to the interpreter, to JIT-compiled machine code.',
      'Name HotSpot\'s five execution levels and explain what makes compiled code fall back to the interpreter (deoptimisation).',
      'Tell the JDK, the JVM and the (legacy) JRE apart, and know what replaced the JRE.',
      'Pick an LTS or a non-LTS release for a team, using the real support dates.',
      'Predict whether code that uses a preview feature compiles without flags.'
    ],
    sections: [
      {
        id: 'big-picture',
        title: 'Compiled or interpreted? Both, in stages',
        html: `
<p>Think of a touring theatre company. The playwright writes the script once (your <code>.java</code> source). A translator turns it into a neutral stage script that any theatre can read (<dfn data-g="bytecode">bytecode</dfn>).
Each theatre then performs it with local actors (the machine code for <em>this</em> CPU). The shows that run every night get rehearsed until they are slick.</p>
<p>Java works the same way:</p>
<ol>
<li><strong><code>javac</code></strong>, the compiler in the <dfn data-g="jdk">JDK</dfn> (Java Development Kit), turns source into bytecode in <code>.class</code> files. Bytecode is the instruction set of an imaginary machine, the same on every platform.</li>
<li>The <dfn data-g="jvm">JVM</dfn> (Java Virtual Machine) loads the classes, checks the bytecode is safe (verification), and starts running it in an <strong>interpreter</strong>.</li>
<li>Methods that run often are handed to a <dfn data-g="jit-compiler">JIT compiler</dfn> ("just in time"), which turns them into native machine code while the program runs.</li>
</ol>
<p>So "Java is interpreted" and "Java is compiled" are both half-truths. Java is compiled twice: once ahead of time to bytecode, and again at run time, for hot code only, to machine code.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>The JVM starts slow and gets fast. It interprets first, watches what the code actually does, and then compiles the hot parts using what it saw. That is why a Java service is often faster after a few minutes than in its first seconds (its <em>warm-up</em>).</p></aside>
<p><strong>JDK, JVM, JRE.</strong> The JDK is the full kit: the compiler (<code>javac</code>), tools such as <code>javap</code> and <code>jlink</code>, the class library and a JVM. The JVM is the engine that runs bytecode; the JVM in the OpenJDK builds you will meet is called HotSpot.
The JRE (Java Runtime Environment) was a separate "runtime only" download. Oracle stopped shipping it with JDK 11. Today you build a trimmed runtime for your app with <dfn data-g="jlink">jlink</dfn> instead (more below).</p>`
      },
      {
        id: 'pipeline',
        title: 'From source to machine code, step by step',
        html: `
<p>Step through one method's life. The bytecode and the compiler log lines are real output from <code>javap -c</code> and <code>java -XX:+PrintCompilation</code> on JDK 25.
In the log, the third column is the execution level and <code>%</code> marks an "on-stack replacement" compile (a long-running loop switched to compiled code mid-run).</p>`,
        widget: {
          type: 'stepper',
          title: 'From source to machine code',
          steps: [
            { title: '1. Source', html: step(0, 'You write ordinary Java.', '<pre><code class="language-java">static int sumTo(int n) {\n    int sum = 0;\n    for (int i = 1; i &lt;= n; i++) sum += i;\n    return sum;\n}</code></pre>'),
              caption: '<p>A small method we will call 100,000 times. Nothing here mentions a CPU or an operating system.</p>' },
            { title: '2. javac produces bytecode', html: step(2, 'javap -c shows the bytecode javac wrote.', '<pre><code class="language-bash"> 0: iconst_0\n 1: istore_1\n 2: iconst_1\n 3: istore_2\n 4: iload_2\n 5: iload_0\n 6: if_icmpgt     19\n 9: iload_1\n10: iload_2\n11: iadd\n12: istore_1\n13: iinc          2, 1\n16: goto          4\n19: iload_1\n20: ireturn</code></pre>'),
              caption: '<p><code>javac</code> turns the method into 21 bytes of stack-machine instructions: load, add, store, compare, jump. The same <code>.class</code> file runs on Windows, Linux or macOS, on x64 or ARM.</p>' },
            { title: '3. Load and verify', html: step(3, 'Class loader finds the class; the verifier checks it.', '<p>Class loading reads the bytes, <em>linking</em> verifies them (checks that the bytecode obeys the JVM’s rules) and prepares static fields, and <em>initialization</em> runs static initializers. Lesson 5.2 covers class loading in detail.</p>'),
              caption: '<p>The verifier is why a corrupted or hostile <code>.class</code> file is rejected before it runs, rather than crashing the process.</p>' },
            { title: '4. Interpreter: level 0', html: step(4, 'Start immediately, count calls and loop back-edges.', '<p>Every method starts in the interpreter. It executes bytecode one instruction at a time and keeps <strong>counters</strong>: how many times the method was called and how many times its loops jumped back. It also starts collecting a <em>profile</em> of what actually happens.</p>'),
              caption: '<p>Level 0 starts instantly but runs slowly. Most methods in a program are called too rarely to be worth compiling, so they stay here.</p>' },
            { title: '5. C1 with full profiling: level 3', html: step(5, 'Fast compile, plus detailed profiling.', '<pre><code class="language-bash">835   13       3       Hot::sumTo (21 bytes)</code></pre><p>When the counters cross a threshold, the quick <strong>C1</strong> compiler produces machine code that also records which branches are taken and which classes show up at each call.</p>'),
              caption: '<p>Level 3 is native code, so it is much faster than the interpreter, but it still pays for profiling. The policy tries to keep a method here only as long as needed.</p>' },
            { title: '6. C2 using the profile: level 4', html: step(6, 'Slow, aggressive compile using the profile.', '<pre><code class="language-bash">841   14 %     4       Hot::sumTo @ 4 (21 bytes)\n848   15       4       Hot::sumTo (21 bytes)\n884   13       3       Hot::sumTo (21 bytes)   made not entrant: not used</code></pre><p>The optimising <strong>C2</strong> compiler uses the profile to inline calls, remove checks and keep values in registers. The level-3 copy is then retired ("made not entrant").</p>'),
              caption: '<p>Level 4 is the fast steady state. Getting here took under 15 ms of the run in this example, but on a real service warm-up can take seconds to minutes.</p>' },
            { title: '7. Deoptimisation: back to level 0', html: step(4, 'An assumption broke: drop the compiled code.', '<pre><code class="language-bash">phase 2: a Square arrives\n1166   15       4       Deopt::total (42 bytes)   made not entrant: uncommon trap\n1167   46       4       Deopt::total (42 bytes)</code></pre><p>C2 compiled <code>total(Shape[])</code> after seeing only <code>Circle</code>s, so it inlined <code>Circle.area()</code> behind a cheap class check. The first <code>Square</code> fails that check: an <em>uncommon trap</em>.</p>'),
              caption: '<p>The JVM throws the compiled code away, continues in the interpreter, and recompiles with the new profile (id 46). Correctness never depends on the guess; only speed does. This is <dfn data-g="deoptimization">deoptimisation</dfn>.</p>' }
          ]
        }
      },
      {
        id: 'tiers',
        title: 'The five execution levels and why code deoptimises',
        html: `
<p>HotSpot's <dfn data-g="tiered-compilation">tiered compilation</dfn> policy defines five levels. The list below paraphrases the comment at the top of <code>compilationPolicy.hpp</code> in the JDK 25 source.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Level</th><th scope="col">Who runs the code</th><th scope="col">Profiling</th></tr></thead>
<tbody><tr><td>0</td><td>Interpreter</td><td>Counters and profile</td></tr>
<tr><td>1</td><td>C1, full optimisation</td><td>None (used for trivial methods, where C2 could do no better)</td></tr>
<tr><td>2</td><td>C1</td><td>Invocation and back-edge counters only</td></tr>
<tr><td>3</td><td>C1</td><td>Full profiling (level 2 plus branch and type data)</td></tr>
<tr><td>4</td><td>C2</td><td>None; uses the profile collected at levels 0–3</td></tr></tbody></table></div>
<p>The usual path is <strong>0 → 3 → 4</strong>. Level 2 is a detour when C2's queue is long: level 2 runs about 30% faster than level 3 (per the source comment), so a method waits there rather than profiling slowly.</p>
<div class="callout"><span class="callout-title">Worked example: watch a method deoptimise</span>
<pre><code class="language-java">interface Shape { double area(); }
static final class Circle implements Shape { public double area() { return 3.0; } }
static final class Square implements Shape { public double area() { return 4.0; } }

static double total(Shape[] shapes) {
    double t = 0;
    for (Shape s : shapes) t += s.area();
    return t;
}
// phase 1: 50,000 calls with 100 Circles
// phase 2: 50,000 calls where shapes[50] is a Square</code></pre>
<p>Run it with <code>java -XX:+PrintCompilation Deopt</code> and filter for <code>total</code>. On JDK 25 we got:</p>
<pre><code class="language-bash">700   13       3       Deopt::total (42 bytes)
706   14 %     4       Deopt::total @ 11 (42 bytes)
725   15       4       Deopt::total (42 bytes)
736   13       3       Deopt::total (42 bytes)   made not entrant: not used
phase 1 done (Circles only) 1.5E7
phase 2: a Square arrives
1166   15       4       Deopt::total (42 bytes)   made not entrant: uncommon trap
1167   46       4       Deopt::total (42 bytes)
1167   14 %     4       Deopt::total @ 11 (42 bytes)   made not entrant: uncommon trap</code></pre>
<p>Read it as: level 3 (id 13), then C2 at level 4 (ids 14 and 15), then the level-3 copy is retired. The Square triggers an uncommon trap, both level-4 versions are discarded, and C2 recompiles (id 46) with a profile that now includes Square.
The timestamps and ids change from run to run; the sequence does not.</p></div>
<p><strong>What C2 speculates on.</strong> Which classes appear at a call site (so it can inline), which branches are never taken, and whether an object escapes the method (escape analysis, lesson 5.3). Each guess is guarded by a cheap check. When a check fails, the code deoptimises.</p>`
      },
      {
        id: 'startup',
        title: 'Faster start: AOT cache, jlink and compact source files',
        html: `
<p>Warm-up costs time at every start: loading and linking thousands of classes, then profiling. For containers that scale up and down, that matters. Two current tools help.</p>
<p><strong>The <dfn data-g="aot-cache">AOT cache</dfn> (Project Leyden).</strong> You do a <em>training run</em> of the app and record what it loaded, linked and profiled into a cache file. Later runs map the cache and skip that work.
JDK 24 added cached class loading and linking (JEP 483). JDK 25 added the one-step <code>-XX:AOTCacheOutput</code> option (JEP 514) and cached method profiles (JEP 515). JDK 26 made it work with any GC (JEP 516). Caching compiled code is targeted at JDK 28 (JEP 544), and is not final until JDK 28 ships.</p>
<pre><code class="language-bash">$ java -XX:AOTCacheOutput=hot.aot -cp . Hot      # training run, writes the cache
AOTCache creation is complete: hot.aot 9175040 bytes
$ java -XX:AOTCache=hot.aot -cp . Hot            # later runs use it</code></pre>
<p>The cache must match the JDK build and the class path it was trained with.</p>
<p><strong>jlink custom runtimes.</strong> <code>jlink</code> assembles only the modules your app needs into a runtime image. On JDK 25, <code>jlink --add-modules java.base --output rt</code> produced a 50 MB runtime that ran our test program, against 292 MB for the full JDK on the same machine.</p>
<div class="callout"><span class="callout-title">Worked example: a Java 25 compact source file</span>
<p>Since Java 25 (JEP 512) a small program needs no class declaration and no <code>static main(String[])</code>. Save this as <code>Hello.java</code>:</p>
<pre><code class="language-java">void main() {
    IO.println("Hi");
}</code></pre>
<p><code>java Hello.java</code> compiles it in memory and runs it, printing <code>Hi</code>. The launcher still prefers a classic <code>static void main(String[])</code> when one exists, so existing programs behave as before.</p></div>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: JRE downloads, Graal JIT flag, jaotc</span>
<ul><li><strong>Separate JRE</strong>: Oracle stopped shipping it with JDK 11. Use <code>jlink</code> to build a runtime (some other vendors still publish JRE packages).</li>
<li><strong><code>jaotc</code> and the experimental Graal JIT</strong> in OpenJDK: removed in JDK 17 (JEP 410). The experimental Graal JIT in Oracle JDK was removed in Oracle JDK 25. The JVMCI interface remains, so external Graal builds can still plug in.</li>
<li><strong>Startup today</strong>: the AOT cache (<code>-XX:AOTCacheOutput</code> / <code>-XX:AOTCache</code>, JDK 24+).</li></ul></aside>`
      },
      {
        id: 'releases',
        title: 'Release cadence, LTS and preview features',
        html: `
<p>A new JDK <em>feature release</em> ships every six months, in March and September. Some releases are <dfn data-g="lts-release">LTS</dfn> (long-term support): vendors keep publishing security and bug fixes for years. Oracle's LTS releases are 8, 11, 17, 21 and 25, and Oracle plans Java 29 (September 2027) as the next one, a new LTS every two years.
A non-LTS release is superseded as soon as the next one ships.</p>
<p>As of this lesson (December 2026), <strong>Java 25 is the current LTS</strong> and <strong>JDK 27</strong> (15 September 2026) is the newest release. JDK 28 is planned for 9 March 2027.</p>
<p>New features usually go through stages. An <em>incubator</em> module is an experimental API. A <dfn data-g="preview-feature">preview feature</dfn> is fully specified and implemented but not yet permanent, and you must opt in with <code>--enable-preview</code> at compile and run time. A <em>final</em> feature is permanent. Previews can change between rounds, so preview code is not production Java.</p>
<div class="callout"><span class="callout-title">Worked example: the same switch on JDK 17 and JDK 25</span>
<pre><code class="language-java">static String describe(Object o) {
    return switch (o) {
        case Integer i when i &gt; 10 -&gt; "big int " + i;
        case Integer i -&gt; "int " + i;
        case String s -&gt; "string " + s;
        default -&gt; "other";
    };
}</code></pre>
<ul><li><strong>JDK 17, no flags</strong>: <code>error: patterns in switch statements are a preview feature and are disabled by default.</code></li>
<li><strong>JDK 17, <code>--enable-preview --release 17</code></strong>: still an error, <code>: or -&gt; expected</code>. The 17 preview spelled the guard <code>case Integer i &amp;&amp; i &gt; 10</code>, and that class file then refuses to run without <code>--enable-preview</code>.</li>
<li><strong>JDK 25</strong>: compiles with no flags (pattern switch became final in Java 21) and prints <code>big int 42, int 3, string hi</code>. The old <code>&amp;&amp;</code> form is now a syntax error.</li></ul></div>
<p>What each release brought, for the features this guide teaches:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Release</th><th scope="col">Highlights taught in this guide</th></tr></thead><tbody><tr><td>8 (LTS)</td><td>Default and static interface methods; PermGen removed; HashMap tree bins</td></tr><tr><td>11 (LTS)</td><td>No separate Oracle JRE (use jlink)</td></tr><tr><td>17 (LTS)</td><td>Sealed classes; JDK internals strongly encapsulated</td></tr><tr><td>21 (LTS)</td><td>Pattern switch and record patterns final; sequenced collections; virtual threads</td></tr><tr><td>25 (LTS)</td><td>Compact source files; flexible constructor bodies; AOT method profiles</td></tr><tr><td>26</td><td>AOT cache with any GC; HTTP/3 in HttpClient</td></tr><tr><td>27</td><td>G1 default everywhere; compact object headers by default</td></tr><tr><td>28 (planned)</td><td>Targeted, not final: value objects (preview), AOT code compilation</td></tr><tr><td>29 (planned LTS)</td><td>Next planned LTS</td></tr></tbody></table></div>
<p>Use the table below to see support windows. Rows tagged <em>key</em> are LTS; <em>check</em> marks releases that are only planned.</p>`,
        widget: {
          type: 'tableviz',
          title: 'Java releases and Oracle support (roadmap of 20 Oct 2026)',
          intro: '<p>GA dates from the OpenJDK project pages; support dates from Oracle\'s Java SE Support Roadmap. Other vendors (Eclipse Temurin, Amazon Corretto, Azul, Red Hat…) publish their own support dates.</p>',
          frames: [{
            caption: '<p>8, 11, 17, 21 and 25 are LTS. A non-LTS release gets about six months of Oracle Premier Support. </p>',
            tables: [{
              columns: ['Release', 'GA', 'Oracle support until'],
              rows: [
                ['8 (LTS)', '18 Mar 2014', 'Premier Mar 2022; extended Dec 2030'],
                ['11 (LTS)', '25 Sep 2018', 'Premier Sep 2023; extended Jan 2032'],
                ['17 (LTS)', '14 Sep 2021', 'Premier Sep 2026; extended Sep 2029'],
                ['21 (LTS)', '19 Sep 2023', 'Premier Sep 2028; extended Sep 2031'],
                ['25 (LTS)', '16 Sep 2025', 'Premier Sep 2030; extended Sep 2033'],
                ['26', '17 Mar 2026', 'Premier Sep 2026; no extended support'],
                ['27', '15 Sep 2026', 'Premier Mar 2027; no extended support'],
                ['28 (planned)', '9 Mar 2027', 'Premier Sep 2027; no extended support'],
                ['29 (planned LTS)', 'Sep 2027', 'Premier Sep 2032; extended Sep 2035']
              ],
              mark: { rows: { 0: 'key', 1: 'key', 2: 'key', 3: 'key', 4: 'key', 7: 'warn', 8: 'warn' } }
            }]
          }]
        }
      },
      {
        id: 'mistakes',
        title: 'Common mistakes and going deeper',
        html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"<code>javac → bytecode → JRE [interpreter + JIT]</code>" as the whole story</strong> (notes, Java p.4). There has been no Oracle JRE since 11, the JIT is two compilers in five levels, and startup can use an AOT cache.</li>
<li><strong>"Java is interpreted, so it is slow."</strong> Hot code runs as optimised machine code. Benchmarks without warm-up measure the interpreter, not your code (use JMH, lesson 5.8).</li>
<li><strong>Treating preview code as production Java.</strong> The notes show a pattern <code>switch</code> as Java 17 code (Java p.69); on 17 it needs <code>--enable-preview</code>, and the syntax changed before it became final in 21.</li>
<li><strong>Assuming every vendor's JDK is identical.</strong> They share OpenJDK code, but builds differ: Oracle's builds leave out the Shenandoah GC, for example, while most other vendors include it.</li>
<li><strong>Reading a non-LTS release as "unsupported"</strong>: it is fully supported until the next release, six months later. The real cost is upgrading twice a year.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: code cache, training runs, licensing</summary><div>
<p><strong>Code cache.</strong> Compiled code lives in the code cache, which has been split since JDK 9 (JEP 197) into three heaps: non-method code (such as the interpreter), profiled code (lightly optimised, short-lived) and non-profiled code (fully optimised, potentially kept forever). Keeping them apart reduces fragmentation.</p>
<p><strong>Training runs.</strong> An AOT cache is only as good as the training run. Exercise the real start-up path (configuration, first requests) or the cache will miss the classes and profiles that matter.</p>
<p><strong>Licensing.</strong> Oracle JDK 25 is free to use under Oracle's No-Fee Terms. Oracle JDK 21 updates released from 20 October 2026 are under the OTN licence, which is not free for production. Many teams avoid the question by using an OpenJDK build from another vendor.</p>
<p><strong>Tuning knobs.</strong> <code>-XX:TieredStopAtLevel=1</code> stops at C1: fast start, lower peak speed. It suits short-lived command-line tools.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Is Java compiled or interpreted?" Both: <code>javac</code> to bytecode, then the interpreter, then C1 and C2 for hot methods using a run-time profile.</li>
<li>Senior: "Why does a Java service get faster after a few minutes, and how would you shorten warm-up?" Cover tiered compilation and profiling, then: an AOT cache from a realistic training run, fewer classes on the start path, sending warm-up traffic before taking real load, and a trimmed runtime.</li>
<li>"We are on 21. Should we move to 25 or 27?" Compare 25 (LTS, long support) with 27 (newest features, six-month upgrade treadmill), and check vendor support and licence terms.</li></ul></aside>`
      }
    ],
    takeaways: [
      '<code>javac</code> makes portable bytecode; the JVM verifies it, interprets it, then JIT-compiles hot methods.',
      'HotSpot levels: 0 interpreter, 1–3 C1 (none / counters / full profiling), 4 C2. The usual path is 0 → 3 → 4.',
      'C2 speculates from the profile. A broken guess hits an uncommon trap and the method deoptimises, then recompiles.',
      'No Oracle JRE since 11: build runtimes with <code>jlink</code>; speed up start-up with the AOT cache (24+).',
      'A feature release every 6 months; LTS 8, 11, 17, 21, 25; 29 planned for Sep 2027; JDK 27 is the newest release.',
      'Preview features need <code>--enable-preview</code> and can change before they become final.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'In HotSpot\'s tiered compilation, which level is "C1 with full profiling"?',
        choices: ['Level 1', 'Level 2', 'Level 3', 'Level 4'], answer: 2,
        explain: '<p>Level 3 is C1 with full profiling. Level 1 is C1 without profiling, level 2 is C1 with counters only, and level 4 is C2, which uses the profile.</p>' },
      { id: 'q2', type: 'tf', prompt: 'Java is an interpreted language, so a hot loop is always executed one bytecode at a time.', answer: false,
        explain: '<p>False. Code starts in the interpreter, but hot methods are compiled to machine code by C1 and then C2.</p>' },
      { id: 'q3', type: 'mcq', prompt: 'A method was compiled by C2 after only <code>Circle</code> objects were seen at a call site. A <code>Square</code> now arrives. What happens?',
        choices: ['The JVM throws ClassCastException', 'The compiled code hits an uncommon trap, is discarded, and the method continues in the interpreter until it is recompiled', 'C2 patches the machine code in place without leaving compiled code', 'The Square is silently treated as a Circle'], answer: 1,
        explain: '<p>C2 guarded its guess with a class check. The failed check is an uncommon trap: the code is "made not entrant", execution continues in the interpreter, and C2 recompiles later with the updated profile. Results are always correct.</p>' },
      { id: 'q4', type: 'fill', prompt: 'Which JDK tool builds a custom runtime image that contains only the modules your application needs?',
        answer: 'jlink', accept: ['jlink tool'],
        explain: '<p><code>jlink</code>. On JDK 25 a runtime with only <code>java.base</code> came to 50 MB, against 292 MB for the full JDK.</p>' },
      { id: 'q5', type: 'mcq', prompt: 'Which set lists exactly Oracle\'s LTS releases up to today?',
        choices: ['8, 11, 17, 21, 25', '8, 11, 17, 21, 25, 27', '11, 17, 21, 23, 25', '8, 11, 15, 17, 21, 25'], answer: 0,
        explain: '<p>8, 11, 17, 21 and 25. JDK 27 is the newest release but not LTS; 29 is the next planned LTS (September 2027).</p>' },
      { id: 'q6', type: 'tf', prompt: 'Code that uses a pattern-matching <code>switch</code> with a <code>when</code> guard compiles on JDK 17 if you add <code>--enable-preview --release 17</code>.', answer: false,
        explain: '<p>False. JDK 17\'s preview used the <code>&amp;&amp;</code> guard syntax; javac 17 reports <code>: or -&gt; expected</code> at <code>when</code>. The <code>when</code> form arrived later and is final since 21.</p>' },
      { id: 'q7', type: 'mcq', prompt: 'What does <code>java Hello.java</code> do with a file containing only <code>void main() { IO.println("Hi"); }</code> on JDK 25?',
        choices: ['Prints Hi', 'Compile error: class declaration expected', 'Runtime error: no static main method', 'Needs --enable-preview'], answer: 0,
        explain: '<p>Compact source files and instance main methods are final in Java 25 (JEP 512). The launcher compiles the file in memory and runs it.</p>' },
      { id: 'q8', type: 'scenario', stem: '<p>Your team runs Oracle JDK 21 in production. They want the ZGC and start-up improvements from JDK 26–27 but have a small platform team.</p>',
        prompt: 'What is the most reasonable plan?',
        choices: ['Move to 25 (LTS) now, and use non-LTS releases only if you can upgrade every six months', 'Move to 27 and stay on it for three years', 'Stay on 21 with Oracle JDK; updates are free indefinitely', 'Use JDK 28 now with --enable-preview'], answer: 0,
        explain: '<p>25 is the current LTS with long support and already has many of the improvements (AOT profiles, generational Shenandoah). A non-LTS release is superseded after six months, so you must keep upgrading. Oracle JDK 21 updates from 20 Oct 2026 are OTN-licensed, not free for production. JDK 28 is not released yet.</p>' },
      { id: 'q9', type: 'mcq', prompt: 'Which option records an AOT cache during a training run on JDK 25?',
        choices: ['<code>-XX:AOTCacheOutput=app.aot</code>', '<code>-XX:+UseGraalJIT</code>', '<code>jaotc --output app.so</code>', '<code>-XX:TieredStopAtLevel=0</code>'], answer: 0,
        explain: '<p><code>-XX:AOTCacheOutput</code> (JEP 514, JDK 25) runs the app, records what it loaded and profiled, and writes the cache. Later runs use <code>-XX:AOTCache=app.aot</code>. <code>jaotc</code> was removed in JDK 17.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'The five HotSpot execution levels?', back: '0 interpreter; 1 C1 no profiling; 2 C1 counters only; 3 C1 full profiling; 4 C2 with the profile.' },
      { id: 'f2', front: 'Typical tier path for a hot method?', back: '0 → 3 → 4. Trivial methods may go 0 → 1; level 2 is used when C2 is busy.' },
      { id: 'f3', front: 'What is deoptimisation?', back: 'Compiled code whose speculative assumption fails (an uncommon trap) is discarded; execution continues in the interpreter and the method is recompiled.' },
      { id: 'f4', front: 'JDK vs JVM vs JRE?', back: 'JDK = compiler, tools, class library and a JVM. JVM = runs bytecode (HotSpot). JRE = old runtime-only download; Oracle dropped it in 11. Use jlink.' },
      { id: 'f5', front: 'Oracle LTS releases and the next one?', back: '8, 11, 17, 21, 25. Next planned: 29 in September 2027 (every two years).' },
      { id: 'f6', front: 'Release cadence?', back: 'A feature release every six months, March and September. Latest: JDK 27 (15 Sep 2026); 28 planned 9 Mar 2027.' },
      { id: 'f7', front: 'Feature lifecycle?', back: 'Incubator (experimental API module) → preview (needs --enable-preview, may change) → final.' },
      { id: 'f8', front: 'How do you create and use an AOT cache (JDK 25)?', back: 'Training run: <code>java -XX:AOTCacheOutput=app.aot …</code>. Later runs: <code>java -XX:AOTCache=app.aot …</code>. Must match JDK build and class path.' },
      { id: 'f9', front: 'What did JEP 410 (JDK 17) remove?', back: 'The experimental AOT compiler (jaotc) and Graal JIT from OpenJDK. JVMCI stayed.' },
      { id: 'f10', front: 'Smallest Java 25 program?', back: '<code>void main() { IO.println("Hi"); }</code> in Hello.java, run with <code>java Hello.java</code> (JEP 512).' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Tier spotter.</strong> A method <code>price(Item)</code> is called 200,000 times with <code>Book</code> items, then <code>Toy</code> items start arriving. Predict the sequence of execution levels and log events. Then check it: write the program and run it with <code>-XX:+PrintCompilation</code>.</p>',
        hint: '<p>Use the Deopt example in this lesson as a template. Filter the output with <code>grep price</code> (or <code>findstr price</code> on Windows).</p>',
        solution: '<p>Expected: level 0 (not logged), a level-3 compile, a level-4 compile (often an OSR <code>%</code> line too), the level-3 copy "made not entrant: not used", then, after the first Toy, the level-4 code "made not entrant: uncommon trap" and a new level-4 compile. Ids and timestamps vary by run; on our JDK 25 run of the Deopt example the sequence was 3 → 4 → trap → 4.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Choose a release.</strong> A bank team must pass audits, upgrades twice a year at most, and uses an OpenJDK build from a vendor. Which JDK should they target in December 2026, and what would change your answer?</p>',
        solution: '<p>Java 25: the current LTS, with years of vendor fixes. Things that would change it: a hard dependency on a feature only in 26/27 (then budget for six-monthly upgrades until 29), a framework that does not yet support 25 (stay on 21 while it is supported), or vendor support dates that differ from Oracle\'s (check your vendor\'s page).</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '4, 68–73', note: 'JIT and JRE pipeline; Java 17 features; corrected and updated' },
      { kind: 'web', title: 'compilationPolicy.hpp (source, tag jdk-25-ga): tiered levels 0–4', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/jdk-25-ga/src/hotspot/share/compiler/compilationPolicy.hpp', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Oracle Java SE Support Roadmap (updated 20 Oct 2026)', publisher: 'Oracle', url: 'https://www.oracle.com/java/technologies/java-se-support-roadmap.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JDK 8 project page (GA 18 Mar 2014)', publisher: 'OpenJDK', url: 'https://openjdk.org/projects/jdk8/', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JDK 11 project page (GA 25 Sep 2018)', publisher: 'OpenJDK', url: 'https://openjdk.org/projects/jdk/11/', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JDK 27 project page', publisher: 'OpenJDK', url: 'https://openjdk.org/projects/jdk/27/', retrieved: '2026-12-02' },
      { kind: 'web', title: 'JDK 28 project page (schedule and targeted JEPs)', publisher: 'OpenJDK', url: 'https://openjdk.org/projects/jdk/28/', retrieved: '2026-12-02' },
      { kind: 'web', title: 'JEP 12: Preview Features', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/12', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 441: Pattern Matching for switch', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/441', retrieved: '2026-12-02' },
      { kind: 'web', title: 'JEP 512: Compact Source Files and Instance Main Methods', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/512', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 483: Ahead-of-Time Class Loading & Linking', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/483', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 514: Ahead-of-Time Command-Line Ergonomics', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/514', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 410: Remove the Experimental AOT and JIT Compiler', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/410', retrieved: '2026-12-02' },
      { kind: 'web', title: 'JEP 197: Segmented Code Cache', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/197', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JDK 11 Release Notes (no separate JRE)', publisher: 'Oracle', url: 'https://www.oracle.com/java/technologies/javase/11-relnote-issues.html', retrieved: '2026-12-03' },
      { kind: 'web', title: 'JDK 25 Release Notes (Graal JIT removed from Oracle JDK)', publisher: 'Oracle', url: 'https://www.oracle.com/java/technologies/javase/25all-relnotes.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'The jlink Command (JDK 25)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/specs/man/jlink.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Not all OpenJDK builds include Shenandoah', publisher: 'Red Hat Developers', url: 'https://developers.redhat.com/blog/2019/04/19/not-all-openjdk-12-builds-include-shenandoah-heres-why', retrieved: '2026-12-03' },
      { kind: 'note', title: 'Verified by running', note: 'javap output, -XX:+PrintCompilation tier and deopt logs, the compact source file, the AOT cache and the jlink image were run on Temurin 25.0.5.1 on 2026-12-07; the preview-switch errors on Temurin 17.0.17 the same day.' }
    ]
  });
})();
