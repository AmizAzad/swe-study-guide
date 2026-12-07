/* Lesson 2.1 — Generics: erasure, bounded types, wildcards & PECS.
   Facts: JLS SE 25 §4.6 (erasure), Oracle Java Tutorials (wildcard guidelines, restrictions on generics),
   phase-2 java-lang-jvm §B (Java p49, p51) and §C8. Every compile/no-compile verdict and every output below
   was produced by javac/java on Temurin 25.0.5.1 on 2026-12-07 (scratchpad verify/2.1). */
(function () {
/* PECS matrix frames: rows revealed one at a time; verdicts copied from verify/2.1/cells/results.txt. */
var PECS_STEPS = (function () {
  var cols = ['declared type', 'add(Integer)', 'add(Number)', 'add(null)', 'Number n = get(0)', 'Object o = get(0)'];
  var rows = [['List&lt;Number&gt;', '✓', '✓', '✓', '✓', '✓'],
              ['List&lt;? extends Number&gt;', '✗ CAP#1', '✗ CAP#1', '✓', '✓', '✓'],
              ['List&lt;? super Integer&gt;', '✓', '✗ CAP#1', '✓', '✗ CAP#1', '✓'],
              ['List&lt;?&gt;', '✗ CAP#1', '✗ CAP#1', '✓', '✗ CAP#1', '✓']];
  function table(shown, hi) {
    return '<table><thead><tr>' + cols.map(function (c) { return '<th scope="col">' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r, i) {
        return '<tr' + (i === hi ? ' class="tv-match"' : '') + '><th scope="row"><code>' + r[0] + '</code></th>' +
          r.slice(1).map(function (v) { return '<td>' + (i < shown ? v : '?') + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
  }
  var caps = [
    'Predict first. For each declared type, which of the five operations compile?',
    '<code>List&lt;Number&gt;</code>: no wildcard, so every operation compiles. Use it when a method both reads and writes Numbers.',
    '<code>List&lt;? extends Number&gt;</code> is a <strong>producer</strong>: reads compile, adds do not. javac: <em>"incompatible types: Integer cannot be converted to CAP#1"</em>. Only <code>null</code> can be added.',
    '<code>List&lt;? super Integer&gt;</code> is a <strong>consumer</strong>: you can add Integers, but not a general Number (it might be a <code>List&lt;Integer&gt;</code>), and reads come back as <code>Object</code>. javac: <em>"CAP#1 cannot be converted to Number"</em>.',
    '<code>List&lt;?&gt;</code>: you know nothing about the element type, so you can only add <code>null</code> and read <code>Object</code>. The notes (Java p.51) claim <code>add(1)</code> and <code>add("two")</code> work here. Both are compile errors.'];
  var titles = ['Your prediction', 'Row 1: no wildcard', 'Row 2: ? extends', 'Row 3: ? super', 'Row 4: unbounded ?'];
  return caps.map(function (c, i) { return { title: titles[i], html: table(i, i - 1), caption: c }; });
})();

LP.registerLesson({
  id: '2.1',
  title: 'Generics: erasure, bounded types, wildcards & PECS',
  objectives: [
    'Predict whether an <code>add</code> or <code>get</code> on a wildcard-typed list compiles, and explain the compiler error.',
    'Apply PECS (producer <code>extends</code>, consumer <code>super</code>) to design a method signature.',
    'Explain what type erasure removes at run time and the limits it imposes (<code>new T()</code>, <code>instanceof List&lt;String&gt;</code>, primitives).',
    'Contrast covariant, reified arrays with invariant, erased generics.',
    'Write bounded and recursive type parameters such as <code>&lt;T extends Comparable&lt;? super T&gt;&gt;</code>.'
  ],
  sections: [
    {
      id: 'why',
      title: 'Why generics exist',
      html: `
<p>Before generics, a <code>List</code> held <code>Object</code>s. You could put a <code>String</code> in and an <code>Integer</code> in, and you only found out about the mix-up when a cast failed at run time, often far from the line that caused it.
Generics, added in <strong>Java 5</strong> (2004), let you write <code>List&lt;String&gt;</code> so the <em>compiler</em> rejects the wrong element type. The notes call them "Java 8 Generics" (Java p.49); that is wrong by three major versions.</p>
<p>Some vocabulary first. In <code>class Box&lt;T&gt;</code>, <code>T</code> is a <dfn data-g="type-parameter">type parameter</dfn>. In <code>Box&lt;String&gt;</code>, <code>String</code> is the <em>type argument</em>. A method can declare its own type parameters too: <code>static &lt;T&gt; T first(List&lt;T&gt; l)</code>.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Generics are a <strong>compile-time</strong> safety net. The compiler checks the types and inserts the casts for you. At run time the type arguments are mostly gone. That one fact explains nearly every odd rule in this lesson.</p></aside>
<div class="callout"><span class="callout-title">Worked example: the bug generics prevent</span>
<p>Raw types still compile, with warnings. This code, run on JDK 25, fails on the <em>read</em>, not on the bad <em>write</em>:</p>
<pre><code class="language-java">List raw = new ArrayList&lt;String&gt;();
raw.add(42);                 // warning: unchecked call to add(E)
List&lt;String&gt; strs = raw;     // warning: unchecked conversion
String s = strs.get(0);      // ClassCastException: Integer cannot be cast to String</code></pre>
<p>This is <dfn data-g="heap-pollution">heap pollution</dfn>: a <code>List&lt;String&gt;</code> that actually holds an <code>Integer</code>. With no raw type, line 2 would not compile.</p></div>`
    },
    {
      id: 'bounds',
      title: 'Bounded type parameters',
      html: `
<p>A plain <code>&lt;T&gt;</code> can be anything, so inside the method you can only call <code>Object</code> methods on it. A <dfn data-g="bounded-type">bound</dfn> narrows the choices and unlocks methods:</p>
<pre><code class="language-java">// From the notes (Java p.49): T must be a Number AND Serializable.
class Counter&lt;T extends Number &amp; Serializable&gt; {
    T count;
    double asDouble() { return count.doubleValue(); }   // allowed: T is a Number
}</code></pre>
<p>In an intersection bound the class (if any) comes first, then interfaces, joined with <code>&amp;</code>. The keyword is always <code>extends</code>, even for interfaces.</p>
<p>The most famous bound is the <em>recursive</em> one used by <code>Collections.max</code>: <code>&lt;T extends Comparable&lt;? super T&gt;&gt;</code>. It says "T can be compared with T, or with some supertype of T".</p>
<div class="callout"><span class="callout-title">Worked example: why <code>? super T</code> in the bound</span>
<p><code>LocalDate</code> implements <code>Comparable&lt;ChronoLocalDate&gt;</code>, not <code>Comparable&lt;LocalDate&gt;</code>. On JDK 25:</p>
<pre><code class="language-java">static &lt;T extends Comparable&lt;T&gt;&gt; T strictMax(List&lt;T&gt; l) { … }
strictMax(List.of(LocalDate.now()));
// error: incompatible types: inference variable T has incompatible bounds

static &lt;T extends Comparable&lt;? super T&gt;&gt; T max(Collection&lt;? extends T&gt; c) { … }
max(List.of(LocalDate.of(2024,1,1), LocalDate.of(2025,6,30), LocalDate.of(2023,3,3)));
// 2025-06-30</code></pre></div>`
    },
    {
      id: 'wildcards',
      title: 'Wildcards and the PECS rule',
      html: `
<p>Generics are <dfn data-g="invariance">invariant</dfn>: a <code>List&lt;Integer&gt;</code> is <em>not</em> a <code>List&lt;Number&gt;</code>, even though an Integer is a Number. If it were, you could add a <code>Double</code> to a list of Integers through the wider reference. <code>List&lt;Object&gt; l = new ArrayList&lt;String&gt;();</code> fails with "incompatible types".</p>
<p>A <dfn data-g="wildcard">wildcard</dfn> (<code>?</code>) gives you flexibility back, at a price:</p>
<ul>
<li><code>List&lt;? extends Number&gt;</code>: "a list of <em>some</em> subtype of Number". It may be a <code>List&lt;Integer&gt;</code> or a <code>List&lt;Double&gt;</code>. You can <strong>read</strong> Numbers out. You cannot add anything but <code>null</code>, because the compiler does not know which subtype is safe.</li>
<li><code>List&lt;? super Integer&gt;</code>: "a list of Integer or some supertype". You can <strong>add</strong> Integers. Reading gives you only <code>Object</code>.</li>
<li><code>List&lt;?&gt;</code>: "a list of some unknown type". Read as <code>Object</code>; add only <code>null</code>.</li>
</ul>
<p>The compiler models "some unknown type" as a fresh type it calls <code>CAP#1</code> (<dfn data-g="capture-conversion">capture conversion</dfn>). That is why the errors say "cannot be converted to CAP#1". Predict each cell below before you reveal it.</p>`,
      widget: {
        type: 'stepper',
        title: 'PECS matrix: does it compile? (javac 25)',
        intro: '<p>Each cell is a separate one-line program compiled with javac 25. Predict the first frame before stepping on. ✓ = compiles, ✗ = compile error.</p>',
        steps: PECS_STEPS
      }
    },
    {
      id: 'pecs',
      title: 'Designing signatures with PECS',
      html: `
<p><dfn data-g="pecs">PECS</dfn> stands for <strong>P</strong>roducer <strong>E</strong>xtends, <strong>C</strong>onsumer <strong>S</strong>uper (Joshua Bloch's mnemonic in <em>Effective Java</em>). Oracle's wildcard guidelines say the same thing with "in" and "out" variables:</p>
<ul>
<li>A parameter you only <strong>read from</strong> (it produces T values for you): <code>? extends T</code>.</li>
<li>A parameter you only <strong>write into</strong> (it consumes T values): <code>? super T</code>.</li>
<li>Only <code>Object</code> methods needed: <code>?</code>.</li>
<li>Both read and write: <strong>no wildcard</strong>.</li>
</ul>
<p>Wildcards belong in <em>parameters</em>. Don't return <code>List&lt;? extends T&gt;</code>; that pushes the wildcard onto every caller.</p>
<div class="callout"><span class="callout-title">Worked example: <code>Collections.copy</code></span>
<p>The JDK signature is <code>static &lt;T&gt; void copy(List&lt;? super T&gt; dest, List&lt;? extends T&gt; src)</code>. <code>src</code> produces, <code>dest</code> consumes.</p>
<pre><code class="language-java">List&lt;Number&gt; dst = new ArrayList&lt;&gt;(List.of(0, 0, 0));
List&lt;Integer&gt; src = List.of(1, 2, 3);
Collections.copy(dst, src);   // T = Integer → dst is [1, 2, 3]
Collections.copy(src, dst);   // error: method copy in class Collections cannot be applied to given types</code></pre>
<p>A summing method only reads, so it takes a producer. Run on JDK 25, <code>sum(List.of(1, 2, 3))</code> gives 6.0 and <code>sum(List.&lt;Number&gt;of(1, 2.5, 3L))</code> gives 6.5:</p>
<pre><code class="language-java">static double sum(Collection&lt;? extends Number&gt; c) {
    double s = 0;
    for (Number n : c) s += n.doubleValue();
    return s;
}
static void fill(List&lt;? super Integer&gt; out, int n) {   // consumer: works for List&lt;Integer&gt;, List&lt;Number&gt;, List&lt;Object&gt;
    for (int i = 1; i &lt;= n; i++) out.add(i);
}</code></pre></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (notes, Java p.51): "unbounded wildcards let you read and write"</span>
<p>The notes say <code>List&lt;? extends Number&gt;.add(1)</code> is "OK" and that <code>List&lt;?&gt;</code> accepts both <code>1</code> and <code>"two"</code>, so <code>?</code> is the choice "when you need to read from and write to a collection". All three adds fail with "cannot be converted to CAP#1". The truth is the reverse: if you need to read <em>and</em> write, use <strong>no</strong> wildcard. The notes' "open/closed for extension" framing of upper and lower bounds is also not a real rule; use PECS instead.</p></aside>`,
      widget: {
        type: 'codecompare',
        title: 'Wildcard examples (notes, Java p.51)',
        intro: '<p>Three comments in this snippet say "OK" for lines that do not compile. Find them, then reveal.</p>',
        lang: 'java',
        buggy:
'// Upper bound wildcard\n' +
'List<? extends Number> numbers = new ArrayList<>();\n' +
'numbers.add(1); // OK\n' +
'numbers.add("two"); // Compiler error\n' +
'\n' +
'// Lower bound wildcard\n' +
'List<? super Number> numbers = new ArrayList<>();\n' +
'numbers.add(1); // OK\n' +
'numbers.add("two"); // Compiler error\n' +
'\n' +
'// Unbounded wildcard\n' +
'List<?> numbers = new ArrayList<>();\n' +
'numbers.add(1); // OK\n' +
'numbers.add("two"); // OK\n',
        bugs: [
          { lines: [3], text: '<strong>Not OK.</strong> javac 25: "incompatible types: int cannot be converted to CAP#1". The list could be a <code>List&lt;Double&gt;</code>, so no Integer may go in. Only <code>null</code> can be added to <code>? extends</code>.' },
          { lines: [13, 14], text: '<strong>Not OK, twice.</strong> <code>List&lt;?&gt;</code> is a list of an unknown type; both adds fail with "cannot be converted to CAP#1". Unbounded wildcards are for code that only needs <code>Object</code> methods (size, clear, printing).' },
          { lines: [8], text: 'This one is right: <code>List&lt;? super Number&gt;</code> is a consumer, so adding an Integer (a Number) compiles. Line 9 is correctly an error.' },
          { lines: [2, 7, 12], text: 'Also, the snippet redeclares <code>numbers</code> three times in one scope, which is itself a compile error. Treat it as three separate snippets.' }
        ],
        fixed:
'// Producer: read only\n' +
'static double sum(List<? extends Number> numbers) {\n' +
'    double s = 0;\n' +
'    for (Number n : numbers) s += n.doubleValue();   // reading is fine\n' +
'    return s;\n' +
'}\n' +
'\n' +
'// Consumer: write only\n' +
'static void addOneTwo(List<? super Integer> out) {\n' +
'    out.add(1);\n' +
'    out.add(2);\n' +
'}\n' +
'\n' +
'// Read and write: no wildcard\n' +
'static <T> void moveFirstToEnd(List<T> list) {\n' +
'    list.add(list.remove(0));\n' +
'}\n',
        fixedNote: '<p>Checked on JDK 25: all three methods compile; <code>addOneTwo</code> accepts <code>List&lt;Integer&gt;</code>, <code>List&lt;Number&gt;</code> and <code>List&lt;Object&gt;</code>.</p>'
      }
    },
    {
      id: 'erasure',
      title: 'Type erasure and its consequences',
      html: `
<p>Java implements generics by <dfn data-g="type-erasure">type erasure</dfn> (JLS §4.6). The compiler checks types, then erases each type parameter to its bound (<code>Object</code> if unbounded) and inserts casts. That kept the bytecode compatible with pre-Java-5 code. On JDK 25, <code>new ArrayList&lt;String&gt;().getClass() == new ArrayList&lt;Integer&gt;().getClass()</code> is <code>true</code>: both are just <code>java.util.ArrayList</code>.</p>
<p>The consequences, from Oracle's "Restrictions on Generics" and checked with javac 25:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">You can't…</th><th scope="col">javac 25 says</th><th scope="col">Workaround</th></tr></thead><tbody>
<tr><td><code>new T()</code></td><td>"unexpected type"</td><td>Pass a <code>Supplier&lt;T&gt;</code> or <code>Class&lt;T&gt;</code></td></tr>
<tr><td><code>o instanceof List&lt;String&gt;</code></td><td>"Object cannot be safely cast to List&lt;String&gt;"</td><td><code>instanceof List&lt;?&gt;</code>, then check elements</td></tr>
<tr><td><code>List&lt;int&gt;</code></td><td>"unexpected type"</td><td>Boxing (<code>List&lt;Integer&gt;</code>), or <code>IntStream</code>/<code>int[]</code></td></tr>
<tr><td><code>new List&lt;String&gt;[10]</code></td><td>"generic array creation"</td><td>Use <code>List&lt;List&lt;String&gt;&gt;</code></td></tr>
<tr><td>Overload <code>f(Set&lt;String&gt;)</code> and <code>f(Set&lt;Integer&gt;)</code></td><td>"name clash: … have the same erasure"</td><td>Different method names</td></tr>
</tbody></table></div>
<p>Erasure also explains <dfn data-g="bridge-method">bridge methods</dfn>. A <code>record Money(long cents) implements Comparable&lt;Money&gt;</code> compiles, according to <code>javap -p</code>, to <em>two</em> methods: <code>compareTo(Money)</code> and a synthetic <code>compareTo(Object)</code> that casts and delegates, so code written against the erased <code>Comparable</code> still calls your method.</p>
<div class="callout"><span class="callout-title">Worked example: arrays vs generics</span>
<p>Arrays are <em>covariant</em> (a <code>String[]</code> is an <code>Object[]</code>) and <em>reified</em> (they know their element type at run time). Generics are invariant and erased. So the same mistake is caught at different times:</p>
<pre><code class="language-java">Object[] arr = new String[1];
arr[0] = 1;                                   // compiles; ArrayStoreException: java.lang.Integer at run time

List&lt;Object&gt; l = new ArrayList&lt;String&gt;();      // compile error: incompatible types</code></pre></div>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: raw types (pre-Java 5 code)</span>
<p>Raw types such as <code>List list</code> exist only so pre-2004 code still compiles. They produce "unchecked" warnings and switch off type checking for that variable. Treat a raw type in new code as a bug. Boxing in <code>List&lt;Integer&gt;</code> is the cost erasure still charges; Project Valhalla's value objects (JEP 401, a preview targeted at JDK 28) are the long-term work on that cost.</p></aside>
<details class="deeper"><summary>🔬 Go deeper: capture helpers, type tokens and generic varargs</summary><div>
<p><strong>Wildcard capture helper.</strong> You cannot <code>set</code> into a <code>List&lt;?&gt;</code>, yet swapping two elements is obviously safe. Delegate to a private generic method; the compiler captures <code>?</code> as <code>E</code>:</p>
<pre><code class="language-java">static void swap(List&lt;?&gt; l, int i, int j) { swapHelper(l, i, j); }
private static &lt;E&gt; void swapHelper(List&lt;E&gt; l, int i, int j) { E t = l.get(i); l.set(i, l.get(j)); l.set(j, t); }
// swap(["a","b","c"], 0, 2) → [c, b, a]</code></pre>
<p><strong>Type tokens.</strong> Because <code>List&lt;Order&gt;</code> is erased, a JSON library cannot learn the element type from a <code>Class</code> object. Libraries such as Jackson ask for an anonymous subclass (<code>new TypeReference&lt;List&lt;Order&gt;&gt;() {}</code>), whose generic <em>superclass</em> is recorded in the class file and readable by reflection (lesson 2.5).</p>
<p><strong>Generic varargs.</strong> A varargs parameter of type <code>T...</code> is really an array, and arrays of a non-reifiable type can be polluted. javac 25 warns "Possible heap pollution from parameterized vararg type T". Mark a method <code>@SafeVarargs</code> only when it neither stores into nor exposes the array.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why can't you add an Integer to <code>List&lt;? extends Number&gt;</code>?" Because the list might be a <code>List&lt;Double&gt;</code>; the compiler only knows "some subtype of Number" (CAP#1), and nothing except null is guaranteed to fit.</li>
<li>"Design the signature of <code>max</code> for any comparable type." <code>&lt;T extends Comparable&lt;? super T&gt;&gt; T max(Collection&lt;? extends T&gt; c)</code>, and explain both wildcards (LocalDate is the classic case for <code>? super T</code>).</li>
<li>Senior: "What does erasure cost you, and when have you hit it?" Type tokens in JSON deserialisation, no overloading on type arguments, boxing in hot paths.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Generics arrived in Java 5. They give compile-time type checks; the casts are inserted for you.',
    'Generics are invariant: <code>List&lt;Integer&gt;</code> is not a <code>List&lt;Number&gt;</code>. Arrays are covariant and fail at run time with <code>ArrayStoreException</code>.',
    'PECS: read-only parameters take <code>? extends T</code>, write-only parameters take <code>? super T</code>, read-and-write takes no wildcard.',
    '<code>List&lt;?&gt;</code> and <code>List&lt;? extends X&gt;</code> accept only <code>null</code> on <code>add</code>; javac reports "cannot be converted to CAP#1".',
    'Erasure removes type arguments at run time: no <code>new T()</code>, no <code>instanceof List&lt;String&gt;</code>, no primitive type arguments, bridge methods behind the scenes.',
    'Use <code>&lt;T extends Comparable&lt;? super T&gt;&gt;</code> for comparison-based APIs so types like <code>LocalDate</code> work.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Which line compiles?',
      choices: ['<code>List&lt;?&gt; l = new ArrayList&lt;Integer&gt;(); l.add(1);</code>', '<code>List&lt;? extends Number&gt; l = new ArrayList&lt;Integer&gt;(); l.add(1);</code>', '<code>List&lt;? super Integer&gt; l = new ArrayList&lt;Number&gt;(); l.add(1);</code>', '<code>List&lt;?&gt; l = new ArrayList&lt;String&gt;(); l.add("two");</code>'], answer: 2,
      explain: '<p>Only the <code>? super Integer</code> list is a consumer of Integers. The other three fail with "cannot be converted to CAP#1": the compiler cannot prove the element fits the unknown type.</p>' },
    { id: 'q2', type: 'tf', prompt: '<code>List&lt;?&gt;</code> is the right parameter type for a method that needs to read elements from a list and also add new ones.', answer: false,
      explain: '<p>False. You can only add <code>null</code> to <code>List&lt;?&gt;</code>. A method that reads and writes should use a type parameter with no wildcard, e.g. <code>&lt;T&gt; void f(List&lt;T&gt; l)</code>. The notes (Java p.51) get this backwards.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'Given <code>List&lt;? super Integer&gt; l</code>, what is the most specific type you can assign <code>l.get(0)</code> to without a cast?',
      choices: ['<code>Integer</code>', '<code>Number</code>', '<code>Object</code>', '<code>Comparable&lt;Integer&gt;</code>'], answer: 2,
      explain: '<p>The list could be a <code>List&lt;Object&gt;</code>, so a read is only guaranteed to be an <code>Object</code>. javac 25 rejects <code>Number n = l.get(0)</code> with "CAP#1 cannot be converted to Number".</p>' },
    { id: 'q4', type: 'fill', prompt: 'In PECS, a parameter that <em>produces</em> T values for your method should be declared with <code>? ____ T</code>. Fill in the keyword.',
      answer: 'extends', accept: ['? extends T', 'extends T'],
      explain: '<p>Producer Extends, Consumer Super. You read from a <code>? extends T</code> source; you write into a <code>? super T</code> destination.</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>You are designing an event bus. <code>publishAll(…)</code> must accept a list of <code>OrderPlaced</code>, a list of <code>PaymentFailed</code>, or a <code>List&lt;Event&gt;</code>, where both classes extend <code>Event</code>. The method only reads the list.</p>',
      prompt: 'Which parameter type is best?',
      choices: ['<code>List&lt;? extends Event&gt;</code>', '<code>List&lt;Event&gt;</code>', '<code>List&lt;? super Event&gt;</code>', '<code>List&lt;Object&gt;</code>'], answer: 0,
      explain: '<p>The list is a producer of Events, so <code>? extends Event</code>. <code>List&lt;Event&gt;</code> would reject a <code>List&lt;OrderPlaced&gt;</code> because generics are invariant; <code>? super Event</code> would only accept lists of Event or its supertypes.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'On JDK 25, what does <code>new ArrayList&lt;String&gt;().getClass() == new ArrayList&lt;Integer&gt;().getClass()</code> evaluate to, and why?',
      choices: ['<code>true</code>, because type arguments are erased at run time', '<code>false</code>, because each parameterisation is a separate class', 'It does not compile', '<code>true</code>, but only with <code>-Xlint</code>'], answer: 0,
      explain: '<p>Erasure: both objects are plain <code>java.util.ArrayList</code> at run time. That is also why <code>instanceof List&lt;String&gt;</code> is rejected.</p>' },
    { id: 'q7', type: 'mcq', prompt: '<code>Object[] arr = new String[1]; arr[0] = 1;</code> What happens?',
      choices: ['It compiles and throws <code>ArrayStoreException</code> when run', 'Compile error: incompatible types', 'It stores 1 silently', 'It throws <code>ClassCastException</code> when run'], answer: 0,
      explain: '<p>Arrays are covariant, so the assignment compiles, and reified, so the JVM checks the store at run time: <code>ArrayStoreException: java.lang.Integer</code>. The generic version, <code>List&lt;Object&gt; l = new ArrayList&lt;String&gt;()</code>, is a compile error.</p>' },
    { id: 'q8', type: 'tf', prompt: 'Generics were introduced in Java 8, together with lambdas.', answer: false,
      explain: '<p>False. Generics came in Java 5 (2004). Java 8 (2014) added lambdas and streams. The notes\' heading "Java 8 Generics" is wrong.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'Why does <code>max</code> use <code>&lt;T extends Comparable&lt;? super T&gt;&gt;</code> instead of <code>&lt;T extends Comparable&lt;T&gt;&gt;</code>?',
      choices: ['So it works for types that are comparable via a supertype, such as <code>LocalDate</code> (<code>Comparable&lt;ChronoLocalDate&gt;</code>)', 'So it can compare primitives without boxing', 'Because <code>Comparable&lt;T&gt;</code> is a raw type', 'To allow <code>null</code> elements'], answer: 0,
      explain: '<p>LocalDate implements <code>Comparable&lt;ChronoLocalDate&gt;</code>. With the strict bound, javac 25 reports "inference variable T has incompatible bounds"; with <code>? super T</code> it returns 2025-06-30 for our sample.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'PECS?', back: 'Producer Extends, Consumer Super. Read from <code>? extends T</code>; write into <code>? super T</code>; both → no wildcard.' },
    { id: 'f2', front: 'What can you add to <code>List&lt;?&gt;</code> or <code>List&lt;? extends X&gt;</code>?', back: 'Only <code>null</code>. Anything else: "cannot be converted to CAP#1".' },
    { id: 'f3', front: 'What can you read from <code>List&lt;? super Integer&gt;</code>?', back: 'Only <code>Object</code>; the list might be a <code>List&lt;Object&gt;</code>.' },
    { id: 'f4', front: 'Type erasure: what is it?', back: 'The compiler checks generic types, then replaces type parameters with their bounds (Object if unbounded) and inserts casts. Type arguments are not available at run time (JLS §4.6).' },
    { id: 'f5', front: 'Four things erasure forbids', back: '<code>new T()</code>; <code>instanceof List&lt;String&gt;</code>; primitive type arguments; arrays of parameterized types (plus overloading on type arguments).' },
    { id: 'f6', front: 'Arrays vs generics?', back: 'Arrays: covariant and reified → <code>ArrayStoreException</code> at run time. Generics: invariant and erased → compile errors.' },
    { id: 'f7', front: 'When did generics arrive?', back: 'Java 5 (2004), not Java 8.' },
    { id: 'f8', front: 'Intersection bound syntax?', back: '<code>&lt;T extends Number &amp; Serializable&gt;</code>: class first, then interfaces, joined by <code>&amp;</code>.' },
    { id: 'f9', front: 'What is a bridge method?', back: 'A synthetic method javac adds so overriding still works after erasure, e.g. <code>compareTo(Object)</code> delegating to <code>compareTo(Money)</code>.' },
    { id: 'f10', front: 'What is heap pollution?', back: 'A variable of a parameterized type refers to an object that is not of that type (e.g. via raw types or generic varargs); it fails later with ClassCastException.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Write <code>sum</code>.</strong> Write a method that returns the sum, as a <code>double</code>, of any collection of numbers: <code>List&lt;Integer&gt;</code>, <code>Set&lt;Double&gt;</code> or <code>List&lt;Number&gt;</code>. Then write <code>fill(out, n)</code> that adds 1..n to any list that can hold Integers.</p>',
      hint: '<p>Is the collection a producer or a consumer in each method?</p>',
      solution: '<pre><code class="language-java">static double sum(Collection&lt;? extends Number&gt; c) {\n    double s = 0;\n    for (Number n : c) s += n.doubleValue();\n    return s;\n}\nstatic void fill(List&lt;? super Integer&gt; out, int n) {\n    for (int i = 1; i &lt;= n; i++) out.add(i);\n}</code></pre><p>On JDK 25: <code>sum(List.of(1,2,3))</code> = 6.0, <code>sum(List.of(1.5, 2.5))</code> = 4.0; <code>fill</code> works for <code>List&lt;Number&gt;</code> ([1, 2, 3]) and <code>List&lt;Object&gt;</code>.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Fix the notes\' wildcard examples.</strong> For each of the six <code>add</code> lines in the Java p.51 snippet, say whether it compiles and rewrite the guidance bullets ("upper bound = read, lower bound = write, unbounded = read and write") so they are correct.</p>',
      solution: '<p><code>? extends Number</code>: <code>add(1)</code> ✗, <code>add("two")</code> ✗. <code>? super Number</code>: <code>add(1)</code> ✓, <code>add("two")</code> ✗. <code>?</code>: <code>add(1)</code> ✗, <code>add("two")</code> ✗. Corrected guidance: upper bound for parameters you only read; lower bound for parameters you only write; unbounded when you only need Object methods; <strong>no wildcard</strong> when you read and write.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '49–51', note: 'generics, bounded types and wildcards; "Java 8 Generics" and wildcard examples corrected' },
    { kind: 'web', title: 'JLS SE 25, Chapter 4 (§4.6 Type Erasure)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html', retrieved: '2026-12-03' },
    { kind: 'web', title: 'The Java Tutorials: Guidelines for Wildcard Use', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/tutorial/java/generics/wildcardGuidelines.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'The Java Tutorials: Restrictions on Generics', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/tutorial/java/generics/restrictions.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'JEP 401: Value Objects (Preview)', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/401', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Effective Java, 3rd ed. (J. Bloch, 2018), Item 31', note: 'Origin of the PECS mnemonic; cited from the book, not retrieved online.' },
    { kind: 'note', title: 'Verified by running', note: 'All 20 PECS-matrix cells, the notes\' wildcard snippet, Collections.copy, the LocalDate max bound, erasure, ArrayStoreException, bridge methods (javap) and the varargs warning were compiled/run with javac/java on Temurin 25.0.5.1, 2026-12-07.' }
  ]
});
})();
