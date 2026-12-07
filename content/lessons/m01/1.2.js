/* Lesson 1.2 — Values & memory: primitives vs references, stack vs heap, pass-by-value, autoboxing & the Integer cache.
   Facts: JLS SE 25 §4.2, §4.3.1, §5.1.7, §8.4.1; JVMS SE 25 §2.5–2.6; Oracle Java Tutorial "Passing Information to a
   Method"; Integer.java (jdk-25-ga); JEP 358, JEP 390; Double javadoc 24 vs 25 (JDK-8354335).
   Every output shown was produced on Temurin 25.0.5.1 (and Temurin 21.0.12.1 for the javac warning comparison) on 2026-12-07. */
(function () {
  'use strict';
  // Stack-and-heap picture. frames: [{name, vars:[[label, target|value]]}], objs: [{id, label, gone?}]
  function mem(frames, objs, note) {
    var out = '<svg viewBox="0 0 640 230" style="width:100%;max-width:640px" role="img"><title>Stack frames on the left, heap objects on the right. ' + note.replace(/<[^>]+>/g, '') + '</title>' +
      '<defs><marker id="l12arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>' +
      '<text x="120" y="16" text-anchor="middle" font-size="13" font-weight="700">Thread stack</text>' +
      '<text x="490" y="16" text-anchor="middle" font-size="13" font-weight="700">Heap</text>' +
      '<line x1="300" y1="6" x2="300" y2="224" stroke="currentColor" stroke-dasharray="4 4" opacity=".5"/>';
    var objY = {};
    objs.forEach(function (o, i) {
      var y = 34 + i * 70; objY[o.id] = y + 22;
      out += '<rect x="380" y="' + y + '" width="220" height="46" rx="6" style="fill:' + (o.gone ? 'none' : 'var(--surface)') + ';stroke:currentColor;stroke-dasharray:' + (o.gone ? '5 4' : 'none') + '"/>' +
        '<text x="490" y="' + (y + 28) + '" text-anchor="middle" font-size="13">' + o.label + '</text>';
    });
    var y = 30;
    frames.forEach(function (f) {
      var h = 26 + f.vars.length * 30;
      out += '<rect x="10" y="' + y + '" width="250" height="' + h + '" rx="6" style="fill:none;stroke:currentColor;stroke-width:' + (f.top ? 2.5 : 1) + '"/>' +
        '<text x="20" y="' + (y + 18) + '" font-size="12" font-weight="700">' + f.name + (f.top ? '  (running)' : '') + '</text>';
      f.vars.forEach(function (v, k) {
        var vy = y + 26 + k * 30;
        out += '<rect x="20" y="' + vy + '" width="150" height="24" rx="4" style="fill:var(--code-bg);stroke:currentColor;stroke-width:.5"/>' +
          '<text x="28" y="' + (vy + 16) + '" font-size="12">' + v[0] + '</text>';
        if (v[2] === 'ref') {
          out += '<circle cx="155" cy="' + (vy + 12) + '" r="4" fill="currentColor"/>' +
            '<path d="M155,' + (vy + 12) + ' C 260,' + (vy + 12) + ' 300,' + objY[v[1]] + ' 378,' + objY[v[1]] + '" fill="none" stroke="currentColor" stroke-width="1.6" marker-end="url(#l12arr)"/>';
        } else {
          out += '<text x="160" y="' + (vy + 16) + '" text-anchor="end" font-size="12" font-weight="700">' + v[1] + '</text>';
        }
      });
      y += h + 10;
    });
    return out + '</svg>';
  }

  LP.registerLesson({
    id: '1.2',
    title: 'Values & memory',
    objectives: [
      'Tell primitive variables from reference variables, and say where locals and objects live.',
      'Predict what a method can and cannot change when it reassigns or mutates a parameter.',
      'Explain why Java is always pass-by-value, and prove it with a swap method.',
      'Predict <code>==</code> results for boxed numbers, and know which results the language guarantees.',
      'Recognise the <code>NullPointerException</code> caused by unboxing <code>null</code>.'
    ],
    sections: [
      {
        id: 'values',
        title: 'Two kinds of variable: values and references',
        html: `
<p>Java has eight <dfn data-g="primitive-type">primitive types</dfn>: <code>byte</code>, <code>short</code>, <code>int</code>, <code>long</code>, <code>char</code>, <code>float</code>, <code>double</code> and <code>boolean</code>.
A primitive variable holds its value directly. Copy it and you have two independent numbers.</p>
<p>Every other variable (of a class, interface, array or enum type) holds a <dfn data-g="reference">reference</dfn>. The Java Language Specification says reference values "are pointers to these objects", plus the special <code>null</code>.
Think of a reference as a house address written on a card. Copying the card gives you two cards with the same address, not two houses.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>A variable never contains an object. It contains a primitive value or a reference. "Java has no pointers" really means Java has no pointer <em>arithmetic</em>: you cannot compute an address, only follow or copy one.</p></aside>
<p><strong>Where things live.</strong> The JVM specification gives each thread a private <em>stack</em> of <dfn data-g="stack-frame">frames</dfn>; a new frame is created for each method call and holds that call's local variables and parameters.
Objects and arrays are allocated on the <dfn data-g="java-heap">heap</dfn>, which all threads share, and are reclaimed by the garbage collector, never freed by hand.
So <code>Point p = new Point(5, 5);</code> inside a method puts the reference <code>p</code> in the frame and the <code>Point</code> object on the heap.</p>
<p>One refinement: that is the <em>model</em>. The JIT may prove that an object never escapes a method and then skip the heap allocation entirely (escape analysis, lesson 5.3). Your program cannot tell the difference.</p>`
      },
      {
        id: 'pass-by-value',
        title: 'Java is always pass-by-value',
        html: `
<p>When a method is called, the JLS says "the values of the actual argument expressions initialize newly created parameter variables". That is <dfn data-g="pass-by-value">pass-by-value</dfn>: the method gets copies.
For a primitive, the copy is the number. For an object, the copy is the <em>reference</em>. So a method can change the object both cards point to, but it cannot change which object the caller's card points to.</p>
<div class="callout"><span class="callout-title">Worked example: reassign vs mutate</span>
<pre><code class="language-java">static void reset(Point p) {
    p.x = 0;               // follows the copied reference: changes the shared object
    p = new Point(9, 9);   // rebinds only the local copy
}

Point pt = new Point(5, 5);
reset(pt);
System.out.println(pt);   // (0, 5)</code></pre>
<p>Step through it below. The <code>reset</code> frame gets its own arrow to the same object. Redirecting that arrow does nothing to <code>main</code>'s arrow.</p></div>`,
        widget: {
          type: 'stepper',
          title: 'Stack and heap during reset(pt)',
          steps: [
            { title: 'Create the point', html: mem([{ name: 'main', top: true, vars: [['pt', 'a', 'ref']] }], [{ id: 'a', label: 'Point x=5 y=5' }], 'main holds a reference to one Point.'),
              caption: '<p><code>Point pt = new Point(5, 5);</code> allocates a <code>Point</code> on the heap. The local variable <code>pt</code> in <code>main</code>\'s frame holds a reference to it.</p>' },
            { title: 'Call reset', html: mem([{ name: 'main', vars: [['pt', 'a', 'ref']] }, { name: 'reset', top: true, vars: [['p', 'a', 'ref']] }], [{ id: 'a', label: 'Point x=5 y=5' }], 'reset gets a copy of the reference.'),
              caption: '<p>Calling <code>reset(pt)</code> pushes a new frame. Its parameter <code>p</code> is a <strong>copy</strong> of the reference in <code>pt</code>, so both point at the same object.</p>' },
            { title: 'Mutate through the copy', html: mem([{ name: 'main', vars: [['pt', 'a', 'ref']] }, { name: 'reset', top: true, vars: [['p', 'a', 'ref']] }], [{ id: 'a', label: 'Point x=0 y=5' }], 'The shared object is changed.'),
              caption: '<p><code>p.x = 0</code> follows the reference and changes the object itself. <code>main</code> will see this change, because <code>pt</code> refers to the same object.</p>' },
            { title: 'Reassign the parameter', html: mem([{ name: 'main', vars: [['pt', 'a', 'ref']] }, { name: 'reset', top: true, vars: [['p', 'b', 'ref']] }], [{ id: 'a', label: 'Point x=0 y=5' }, { id: 'b', label: 'Point x=9 y=9' }], 'Only the local copy is redirected.'),
              caption: '<p><code>p = new Point(9, 9)</code> changes only <code>reset</code>\'s copy of the reference. <code>pt</code> in <code>main</code> still points to the first object.</p>' },
            { title: 'Return to main', html: mem([{ name: 'main', top: true, vars: [['pt', 'a', 'ref']] }], [{ id: 'a', label: 'Point x=0 y=5' }, { id: 'b', label: 'Point x=9 y=9 (garbage)', gone: true }], 'The reset frame is gone; the second Point is unreachable.'),
              caption: '<p>The frame is popped. Nothing refers to the (9, 9) point any more, so the garbage collector may reclaim it. <code>System.out.println(pt)</code> prints <code>(0, 5)</code>, as the JDK 25 run confirmed.</p>' }
          ]
        }
      },
      {
        id: 'swap',
        title: 'The swap test',
        html: `
<p>If Java passed objects "by reference", you could write a <code>swap</code> that exchanges the caller's variables. You can't:</p>
<pre><code class="language-java">static void swap(Integer a, Integer b) { Integer t = a; a = b; b = t; }

Integer a = 1, b = 2;
swap(a, b);
System.out.println("a=" + a + " b=" + b);   // a=1 b=2</code></pre>
<p>The method swapped its own two copies of the references, then threw them away. The same happens with mutable objects such as <code>Point</code>: swapping parameters inside the method never reaches the caller.
To "return two things", return a small object (a record, lesson 1.6) or change the fields of an object you were given.</p>
<p>Primitives behave the same way: <code>static void bump(int n) { n = n + 1; }</code> leaves the caller's <code>n</code> at 41.</p>`
      },
      {
        id: 'boxing',
        title: 'Autoboxing and the Integer cache',
        html: `
<p>Collections hold objects, not primitives, so each primitive has a <em>wrapper</em> class (<code>Integer</code>, <code>Double</code>, …).
<dfn data-g="autoboxing">Autoboxing</dfn> is the compiler converting between them for you. <code>javap -c</code> on JDK 25 shows exactly what it inserts:</p>
<pre><code class="language-java">Integer boxed = 10;   // compiles to Integer.valueOf(10)
int back = boxed;     // compiles to boxed.intValue()</code></pre>
<p><code>Integer.valueOf</code> keeps an <dfn data-g="integer-cache">Integer cache</dfn>: ready-made objects for −128 to 127. The JLS <em>requires</em> that boxing the same constant in that range always gives the identical object.
For other values it says the rule "disallows any assumptions about the identity of the boxed values". So <code>==</code> on boxed numbers compares identities, and the answer depends on the value.</p>
<div class="callout"><span class="callout-title">Worked example: predict the boxes</span>
<pre><code class="language-java">Integer a = 127, b = 127;
Integer c = 128, d = 128;
System.out.println(a == b);        // true  (cached, guaranteed)
System.out.println(c == d);        // false (two objects on a default JVM)
System.out.println(c.equals(d));   // true  (compares values)
int prim = 128;
System.out.println(prim == c);     // true  (c is unboxed, then ints are compared)</code></pre>
<p>Only the first result is guaranteed by the language. The second is what a default HotSpot JVM does: with <code>-XX:AutoBoxCacheMax=1000</code>, the same code prints <code>true</code> for 128 too (checked on JDK 25). Never write code whose correctness depends on it.</p></div>
<p><strong>Unboxing <code>null</code> throws.</strong> A wrapper variable can be <code>null</code>; a primitive cannot.</p>
<div class="callout"><span class="callout-title">Worked example: the unboxing NPE</span>
<pre><code class="language-java">Map&lt;String, Integer&gt; stock = new HashMap&lt;&gt;();
int count = stock.get("apples");   // get returns null, then null.intValue()</code></pre>
<p>On JDK 25 this throws <code>NullPointerException: Cannot invoke "java.lang.Integer.intValue()" because the return value of "java.util.Map.get(Object)" is null</code>.
Helpful messages like this one arrived in JDK 14 (JEP 358). Local variable names appear in the message only if the class was compiled with <code>-g</code>; otherwise you see <code>"&lt;local4&gt;"</code>-style placeholders.
Fix: <code>stock.getOrDefault("apples", 0)</code>, or keep the result as <code>Integer</code> and check it.</p></div>`,
        widget: {
          type: 'codecompare',
          title: 'Autoboxing example (notes, Java p.59)',
          intro: '<p>The notes explain autoboxing and unboxing with two lines. Read the comments carefully, and think about what a reader learning from this would still get wrong.</p>',
          lang: 'java',
          buggy:
'// Autoboxing: converting a primitive into its wrapper class object\n' +
'Integer num = 10;           // The compiler internally calls Integer.valueOf(10)\n' +
'\n' +
'// Unboxing: converting a wrapper class object back into its primitive type\n' +
'double d = new Double(5.5); // The compiler internally calls d.doubleValue()\n',
          bugs: [
            { lines: [5], text: '<strong>Deprecated constructor.</strong> <code>new Double(…)</code> has been deprecated since Java 9. It was marked "for removal" in 16 (JEP 390); JDK 25 changed it back to plain deprecation. javac 21 warns <code>[removal] … marked for removal</code>, javac 25 warns <code>[deprecation]</code>. Use <code>Double.valueOf(5.5)</code>, or just write <code>5.5</code>.' },
            { lines: [5], text: '<strong>Wrong comment.</strong> <code>d</code> is the primitive <code>double</code>; it has no methods. The compiler calls <code>doubleValue()</code> on the new <code>Double</code> object (javap shows <code>invokevirtual Double.doubleValue</code>).' },
            { lines: [], text: '<strong>What is missing.</strong> The two traps that hurt in production: <code>==</code> on boxed values compares identity (true for 127, false for 128 on a default JVM), and unboxing <code>null</code> throws <code>NullPointerException</code>.' }
          ],
          fixed:
'Integer num = 10;                  // Integer.valueOf(10): may return a cached object\n' +
'double d = 5.5;                    // no wrapper needed at all\n' +
'Double boxed = Double.valueOf(5.5); // if you really need the object\n' +
'\n' +
'Integer a = 1000, b = 1000;\n' +
'boolean same = a.equals(b);        // true; a == b is false on a default JVM\n' +
'boolean same2 = Objects.equals(a, b); // null-safe version\n' +
'\n' +
'Integer maybe = stock.get("apples");\n' +
'int count = (maybe != null) ? maybe : 0; // or stock.getOrDefault("apples", 0)\n',
          fixedNote: '<p>Checked on JDK 25: <code>a.equals(b)</code> and <code>Objects.equals(a, b)</code> are true for 1000, <code>a == b</code> is false.</p>'
        }
      },
      {
        id: 'mistakes',
        title: 'Common mistakes, legacy and going deeper',
        html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"Java passes objects by reference."</strong> It passes references <em>by value</em>. The swap test proves it.</li>
<li><strong>Comparing <code>Integer</code>s (or <code>Long</code>s) with <code>==</code>.</strong> It "works" for small values because of the cache. The notes' custom hash map (Data Structures p.16) compares keys this way and passes its demo only because the keys are small (see lesson 3.3).</li>
<li><strong>Unboxing a value that can be <code>null</code></strong>: <code>Map.get</code>, a nullable database column mapped to <code>Integer</code>, or a JSON field that is missing.</li>
<li><strong>"Pointers are not used in Java because they cause leaks."</strong> (notes, Java p.3–4) Java's references are pointers without arithmetic, and Java programs can still leak memory: any object you keep a reference to (in a static map, for example) is never collected.</li>
<li><strong>"Objects live on the stack if created in a method."</strong> In the language model, objects always live on the heap; only the references are in the frame.</li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: wrapper constructors</span>
<p><code>new Integer(…)</code>, <code>new Double(…)</code> and friends: deprecated since Java 9, marked for removal in 16 (JEP 390), and changed back to ordinary deprecation in JDK 25. Use <code>valueOf</code> or autoboxing.
In the long run, Project Valhalla's value objects (JEP 401, preview targeted at JDK 28) aim to remove much of the cost of boxing.</p></aside>
<details class="deeper"><summary>🔬 Go deeper: cache size, escape analysis, locking on wrappers</summary><div>
<p><strong>Enlarging the cache.</strong> The JDK 25 source of <code>Integer.IntegerCache</code> says its size "may be controlled by the <code>-XX:AutoBoxCacheMax=&lt;size&gt;</code> option"; the lower bound stays −128. Treat this as a tuning knob, never as a fix for <code>==</code> bugs. <code>Long</code>, <code>Short</code> and <code>Byte</code> cache −128…127 too (<code>Long</code> 128 <code>==</code> 128 is false on JDK 25).</p>
<p><strong>Escape analysis.</strong> If C2 proves an object never leaves a method, it can replace the object with plain local values ("scalar replacement"). This is why short-lived boxes in hot loops are often cheaper than you expect. Measure before optimising (lesson 5.8).</p>
<p><strong>Do not lock on wrappers.</strong> <code>synchronized (someInteger)</code> locks a possibly shared cached object. javac 25 warns: <code>[identity] attempt to synchronize on an instance of a value-based class</code>, and <code>-XX:DiagnoseSyncOnValueBasedClasses=2</code> logs it at run time.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Is Java pass-by-value or pass-by-reference? Prove it." Pass-by-value; write the <code>swap</code> method and show it has no effect; then show <code>p.x = 0</code> <em>does</em> have an effect, because the copied reference still points at the same object.</li>
<li>"Why can <code>Integer</code> comparison pass tests and fail in production?" Test IDs are small and cached; production IDs are larger, so <code>==</code> compares two different objects.</li>
<li>Senior: "Where does this object live?" Heap in the model; the JIT may scalar-replace it if it doesn't escape. The reference lives in the frame.</li></ul></aside>`
      }
    ],
    takeaways: [
      'Primitives hold values; all other variables hold references (pointers without arithmetic) or null.',
      'Each call gets a stack frame for its locals and parameters; objects live on the shared heap.',
      'Java is always pass-by-value. For objects, the value copied is the reference: you can mutate the object, not rebind the caller\'s variable.',
      'Autoboxing calls <code>valueOf</code>; unboxing calls <code>xxxValue()</code>, which throws NPE on null.',
      'Boxing −128…127 is guaranteed to give identical objects; for other values <code>==</code> is unreliable. Compare with <code>equals</code> or <code>Objects.equals</code>.',
      'Wrapper constructors are deprecated (no longer "for removal" since JDK 25); use <code>valueOf</code>.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: '<code>static void reset(Point p) { p.x = 0; p = new Point(9, 9); }</code> is called with <code>pt = (5, 5)</code>. What does <code>pt</code> print afterwards?',
        choices: ['(5, 5)', '(0, 5)', '(9, 9)', '(0, 9)'], answer: 1,
        explain: '<p><code>p.x = 0</code> changes the shared object. <code>p = new Point(9, 9)</code> only redirects the method\'s copy of the reference, so <code>pt</code> still refers to the first object, now (0, 5).</p>' },
      { id: 'q2', type: 'tf', prompt: 'Java passes objects by reference, so a method can make the caller\'s variable point to a different object.', answer: false,
        explain: '<p>False. Java passes everything by value; for objects the value is a reference. Reassigning the parameter never affects the caller\'s variable.</p>' },
      { id: 'q3', type: 'mcq', prompt: 'After <code>Integer a = 1, b = 2; swap(a, b);</code> where <code>swap</code> exchanges its two parameters, what are <code>a</code> and <code>b</code>?',
        choices: ['a=1 b=2', 'a=2 b=1', 'a=2 b=2', 'It does not compile'], answer: 0,
        explain: '<p>The method swaps its own copies of the references. The caller\'s variables are untouched: <code>a=1 b=2</code> (run on JDK 25).</p>' },
      { id: 'q4', type: 'fill', prompt: 'The JLS guarantees that boxing the same <code>int</code> constant gives the identical object for values from −128 up to which number?',
        answer: '127', accept: ['+127'],
        explain: '<p>127. For values outside −128…127 the JLS forbids assuming anything about identity, either way.</p>' },
      { id: 'q5', type: 'mcq', prompt: 'On a default JDK 25, what does <code>Integer c = 128, d = 128; System.out.println(c == d);</code> print?',
        choices: ['false', 'true', 'It does not compile', 'It throws NullPointerException'], answer: 0,
        explain: '<p><code>false</code>: 128 is outside the default cache, so autoboxing creates two objects. The language does not guarantee this either way (a larger <code>AutoBoxCacheMax</code> makes it true), which is exactly why <code>==</code> is wrong here.</p>' },
      { id: 'q6', type: 'mcq', prompt: 'What does <code>int n = new HashMap&lt;String, Integer&gt;().get("x");</code> do?',
        choices: ['Throws NullPointerException', 'Sets n to 0', 'Does not compile', 'Sets n to -1'], answer: 0,
        explain: '<p><code>get</code> returns <code>null</code>; unboxing calls <code>intValue()</code> on it. JDK 25 reports: <code>Cannot invoke "java.lang.Integer.intValue()" because the return value of "java.util.Map.get(Object)" is null</code>.</p>' },
      { id: 'q7', type: 'mcq', prompt: 'What is the status of <code>new Double(5.5)</code> on JDK 25?',
        choices: ['Deprecated (since 9), but no longer marked for removal', 'Removed; it does not compile', 'Deprecated for removal, as in JDK 16–24', 'Not deprecated'], answer: 0,
        explain: '<p>JDK 25 reverted the "for removal" marking (JDK-8354335). javac 25 warns <code>[deprecation]</code>; javac 21 warned <code>[removal]</code>. Use <code>Double.valueOf</code> or autoboxing.</p>' },
      { id: 'q8', type: 'scenario', stem: '<p>An order service checks <code>if (order.getCustomerId() == session.getCustomerId())</code>, where both getters return <code>Long</code>. All tests pass (test customer IDs are 1–50). In production, customers with IDs in the thousands are told the order is not theirs.</p>',
        prompt: 'What is the cause and the fix?',
        choices: ['<code>==</code> compares Long identities; IDs ≤ 127 hit the cache. Use <code>Objects.equals</code> (or compare <code>long</code> values)', 'The database returns the wrong IDs; add a retry', 'Long overflows above 127; switch to BigInteger', 'The session is shared between threads; add synchronized'], answer: 0,
        explain: '<p><code>Long</code> also caches −128…127. Small test IDs are the same cached objects, so <code>==</code> is true; larger production IDs are distinct objects. <code>Objects.equals</code> compares values and handles null.</p>' },
      { id: 'q9', type: 'tf', prompt: 'In the JVM model, a local variable of type <code>Point</code> lives in the method\'s stack frame, while the <code>Point</code> object it refers to lives on the heap.', answer: true,
        explain: '<p>True. Frames hold locals and parameters; the heap holds all objects and arrays. (The JIT may optimise a non-escaping object away, but the program cannot observe that.)</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'Is Java pass-by-value or pass-by-reference?', back: 'Always pass-by-value. For objects the value is a reference, so a method can mutate the object but not rebind the caller\'s variable.' },
      { id: 'f2', front: 'What do the stack and the heap hold?', back: 'Each thread\'s stack holds one frame per call (locals, parameters). The shared heap holds all objects and arrays, reclaimed by the GC.' },
      { id: 'f3', front: 'The 8 primitive types?', back: 'byte, short, int, long, char, float, double, boolean.' },
      { id: 'f4', front: 'What does autoboxing compile to?', back: '<code>Integer.valueOf(x)</code> for boxing; <code>x.intValue()</code> for unboxing.' },
      { id: 'f5', front: 'Integer cache: guaranteed range?', back: '−128 to 127 (JLS 5.1.7). Outside it, no identity guarantee either way. Default HotSpot: 128 == 128 is false.' },
      { id: 'f6', front: 'Unboxing null?', back: 'NullPointerException (calling intValue() on null). Helpful NPE messages (JDK 14+) name the null expression.' },
      { id: 'f7', front: 'How do you compare two Integer or Long objects?', back: '<code>a.equals(b)</code>, or <code>Objects.equals(a, b)</code> if either may be null. Never <code>==</code>.' },
      { id: 'f8', front: 'Status of new Integer(…) / new Double(…)?', back: 'Deprecated since 9; "for removal" 16–24; plain deprecated again from JDK 25. Use valueOf.' },
      { id: 'f9', front: 'Why can\'t a swap(a, b) method work in Java?', back: 'It receives copies of the references and swaps only those copies.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>The swap that doesn\'t.</strong> Explain, with a stack-and-heap sketch, why <code>swap(Integer a, Integer b)</code> leaves the caller\'s variables unchanged. Then write a version that <em>does</em> let the caller see swapped values.</p>',
        hint: '<p>A method can change an object it was given, or return a new one.</p>',
        solution: '<p>The frame of <code>swap</code> holds its own copies of the two references; exchanging them changes nothing in the caller\'s frame (JDK 25 prints <code>a=1 b=2</code>). Working options: return a new pair, e.g. <code>record Pair(Integer first, Integer second) {}</code> and <code>static Pair swap(Pair p) { return new Pair(p.second(), p.first()); }</code>; or pass a mutable holder such as an <code>int[2]</code> and swap its elements.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Predict the boxes.</strong> On a default JDK 25, what does each line print? <code>Integer x = -128, y = -128;</code> → <code>x == y</code>; <code>Integer p = -129, q = -129;</code> → <code>p == q</code>; <code>Long l = 127L, m = 127L;</code> → <code>l == m</code>; <code>Long u = 128L, v = 128L;</code> → <code>u == v</code>. Which of these are guaranteed by the JLS?</p>',
        solution: '<p>true, false, true, false (run on JDK 25). Only the two <code>true</code> results are guaranteed: −128 and 127 are inside the range the JLS requires to be cached. The two <code>false</code> results are what the default JVM does, not a rule.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '3–4, 59', note: 'pointers; autoboxing example; corrected' },
      { kind: 'pdf', file: 'Data_Structures_29Dec25.pdf', pages: '16', note: '== key lookup that works only for cached Integers' },
      { kind: 'web', title: 'JLS SE 25 Chapter 4 (§4.2 primitive types, §4.3.1 references are pointers)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JLS SE 25 Chapter 5 (§5.1.7 Boxing Conversion)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-5.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JLS SE 25 Chapter 8 (§8.4.1 formal parameters)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JVMS SE 25 Chapter 2 (§2.5.2 stacks, §2.5.3 heap, §2.6 frames)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-2.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'The Java Tutorials: Passing Information to a Method or a Constructor', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/tutorial/java/javaOO/arguments.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Integer.java (source, tag jdk-25-ga): IntegerCache and AutoBoxCacheMax', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/jdk-25-ga/src/java.base/share/classes/java/lang/Integer.java', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 358: Helpful NullPointerExceptions', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/358', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 390: Warnings for Value-Based Classes', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/390', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Double (Java SE 25 API), compared with the SE 24 page', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Double.html', retrieved: '2026-12-03' },
      { kind: 'web', title: 'JDK-8354335: No longer deprecate wrapper class constructors for removal', publisher: 'OpenJDK bug tracker', url: 'https://bugs.openjdk.org/browse/JDK-8354335', retrieved: '2026-12-03' },
      { kind: 'web', title: 'JEP 401: Value Objects (Preview)', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/401', retrieved: '2026-12-07' },
      { kind: 'note', title: 'Verified by running', note: 'reset/swap/bump, Integer and Long == results (default and -XX:AutoBoxCacheMax=1000), the unboxing NPE messages (with and without -g), javap of boxing, the wrapper-constructor warnings (javac 21 vs 25) and the synchronized-on-Integer warning were run on Temurin 25.0.5.1 (and 21.0.12.1) on 2026-12-07.' }
    ]
  });
})();
