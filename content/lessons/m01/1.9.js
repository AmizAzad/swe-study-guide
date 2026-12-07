/* Lesson 1.9 — Modern Java syntax 17→27.
   Facts: JEPs 12, 286, 323, 361, 378, 394, 395, 409, 440, 441, 456, 507, 511, 512, 513, 530, 532 (History sections give
   each preview → final lineage), JDK 27 project page, JLS 25 §15.20.2. Every compiler message and output below was produced
   by the programs in scratchpad/verify/1.9 on Temurin 25.0.5.1 on 2026-12-07; JDK 26/27 statements come from the JEPs
   only (not run). */
(function () {
  'use strict';
  // [feature, first preview (JDK, JEP), final (JDK, JEP), finalJdk number or 0 if still preview]
  var F = [
    ['Local-variable type inference (var)', '—', '10 (JEP 286)', 10],
    ['var in lambda parameters', '—', '11 (JEP 323)', 11],
    ['Switch expressions (arrow labels, yield)', '12 (JEP 325)', '14 (JEP 361)', 14],
    ['Text blocks', '13 (JEP 355)', '15 (JEP 378)', 15],
    ['Pattern matching for instanceof', '14 (JEP 305)', '16 (JEP 394)', 16],
    ['Records', '14 (JEP 359)', '16 (JEP 395)', 16],
    ['Sealed classes', '15 (JEP 360)', '17 (JEP 409)', 17],
    ['Pattern matching for switch', '17 (JEP 406)', '21 (JEP 441)', 21],
    ['Record patterns', '19 (JEP 405)', '21 (JEP 440)', 21],
    ['Unnamed variables and patterns (_)', '21 (JEP 443)', '22 (JEP 456)', 22],
    ['Flexible constructor bodies', '22 (JEP 447)', '25 (JEP 513)', 25],
    ['Module import declarations', '23 (JEP 476)', '25 (JEP 511)', 25],
    ['Compact source files and instance main', '21 (JEP 445)', '25 (JEP 512)', 25],
    ['Primitive types in patterns, instanceof and switch', '23 (JEP 455)', 'still preview: 5th preview in 27 (JEP 532)', 0]
  ];
  var COLS = ['Feature', 'First preview (JDK)', 'Final (JDK)'];
  var rows = F.map(function (f) { return [f[0], f[1], f[2]]; });
  function marks(test, kind) { var m = {}; F.forEach(function (f, i) { if (test(f[3])) m[i] = kind; }); return { rows: m }; }
  var frames = [
    { caption: 'Every feature this lesson covers, with the release that first previewed it and the release that made it final. Use the controls to filter by LTS.', tables: [{ columns: COLS, rows: rows }] },
    { caption: '<strong>Final by Java 17 (LTS)</strong>: var, switch expressions, text blocks, pattern <code>instanceof</code>, records and sealed classes. Pattern <code>switch</code> was only a preview in 17.', tables: [{ columns: COLS, rows: rows, mark: marks(function (v) { return v > 0 && v <= 17; }, 'match') }] },
    { caption: '<strong>Added as final in 18–21 (Java 21 LTS)</strong>: pattern matching for <code>switch</code> and record patterns.', tables: [{ columns: COLS, rows: rows, mark: marks(function (v) { return v > 17 && v <= 21; }, 'match') }] },
    { caption: '<strong>Added as final in 22–25 (Java 25 LTS)</strong>: unnamed variables, flexible constructor bodies, module imports, compact source files and instance main.', tables: [{ columns: COLS, rows: rows, mark: marks(function (v) { return v > 21 && v <= 25; }, 'match') }] },
    { caption: '<strong>Still preview in JDK 27</strong>: primitive types in patterns. It needs <code>--enable-preview</code> and may still change.', tables: [{ columns: COLS, rows: rows, mark: marks(function (v) { return v === 0; }, 'warn') }] }
  ];

  LP.registerLesson({
    id: '1.9',
    title: 'Modern Java syntax 17→27',
    objectives: [
      'Say which language features are final in Java 17, 21 and 25, and which are still preview in JDK 27.',
      'Rewrite an <code>instanceof</code> chain as a sealed hierarchy with an exhaustive pattern <code>switch</code>.',
      'Predict when a pattern <code>switch</code> throws <code>NullPointerException</code>, and when a case label is dominated.',
      'Deconstruct nested records with record patterns and <code>_</code>.',
      'Use <code>var</code>, switch expressions, constructor prologues and compact source files correctly.'
    ],
    sections: [
      {
        id: 'timeline',
        title: 'Preview, then final: reading the timeline',
        html: `
<p>New language features usually arrive as a <em>preview</em> first. JEP 12 defines a preview feature as "fully specified, fully implemented, and yet impermanent": it ships so developers can try it, and it may change or disappear in the next release.
You must opt in twice, with <code>--enable-preview</code> when compiling and again when running.</p>
<p>We checked what that means on JDK 25 with primitive patterns, which are still preview:</p>
<pre><code class="language-bash">$ javac Prim.java
Prim.java:6: error: primitive patterns are a preview feature and are disabled by default.
  (use --enable-preview to enable primitive patterns)
$ javac --release 25 --enable-preview Prim.java     # compiles, with a note
$ java Prim
Error: LinkageError occurred while loading main class Prim
  java.lang.UnsupportedClassVersionError: Preview features are not enabled for Prim
  (class file version 69.65535). Try running with '--enable-preview'</code></pre>
<p>The class file's minor version 65535 marks it as depending on Java 25's previews. JEP 12 says a JVM for any other release must refuse to load it, so preview code cannot quietly run on the next JDK.</p>`,
        widget: { type: 'tableviz', title: 'Feature timeline: preview → final', frames: frames }
      },
      {
        id: 'var-switch',
        title: 'var and switch expressions',
        html: `
<p><strong><code>var</code></strong> (Java 10) lets the compiler infer a <em>local</em> variable's type from its initializer. The variable is still statically typed.</p>
<pre><code class="language-java">var map = new HashMap&lt;String, List&lt;Integer&gt;&gt;();   // HashMap&lt;String, List&lt;Integer&gt;&gt;
var list = new ArrayList&lt;&gt;();                         // ArrayList&lt;Object&gt;: diamond has nothing to infer from
// var field = 1;   (as a field)   → error: 'var' is not allowed here
// var x = null;                    → error: cannot infer type for local variable x
// var y;                           → error: cannot infer type for local variable y</code></pre>
<p>Use it when the type is obvious from the right-hand side; spell the type out when it carries meaning the reader needs.</p>
<p><strong>Switch expressions</strong> (final in 14) return a value, use arrow labels that never fall through, accept several constants per label, and must be exhaustive. A block body hands back its value with <code>yield</code>.</p>
<div class="callout"><span class="callout-title">Worked example: the fall-through bug</span>
<pre><code class="language-java">switch (d) {                     // old statement form
    case MON: hours = 8;         // no break: falls through
    case TUE: hours = 9; break;
    default:  hours = 0;
}
int h = switch (d) {             // expression form
    case MON -&gt; 8;
    case TUE -&gt; 9;
    case SAT, SUN -&gt; 0;          // exhaustive over Day {MON, TUE, SAT, SUN}: no default needed
};</code></pre>
<p>For <code>MON</code> the old form gives <strong>9</strong> and the new form gives <strong>8</strong> (run on JDK 25). The arrow form cannot fall through, and because the expression must cover every constant, adding a new <code>Day</code> breaks the build instead of silently using a default.</p></div>`
      },
      {
        id: 'patterns',
        title: 'Pattern matching: instanceof and switch',
        html: `
<p>A <dfn data-g="type-pattern">type pattern</dfn> tests a value's type and binds it to a new variable in one step:</p>
<pre><code class="language-java">if (obj instanceof String s &amp;&amp; s.length() &gt; 3) { … }   // s is in scope only where the match succeeded</code></pre>
<p><code>null instanceof X</code> is false, for any X. That has been true since Java 1.0 (JLS §15.20.2), so the notes' "Java 17 ensures instanceof returns false for null" (Java p71) credits the wrong release; what Java 16 added was the pattern variable.</p>
<p><strong>Pattern <code>switch</code></strong> (final in 21, JEP 441) lets <code>case</code> labels be patterns:</p>
<pre><code class="language-java">static String describe(Shape s) {
    return switch (s) {
        case null -&gt; "no shape";
        case Circle c when c.r() == 0 -&gt; "a dot";        // guard
        case Circle c -&gt; "circle r=" + c.r();
        case Rect(_, Point p2) -&gt; "rect ending at " + p2; // record pattern, _ ignores p1
        case Square _ -&gt; "a square";
    };
}</code></pre>
<ul>
<li><strong>Null.</strong> Without <code>case null</code>, a null selector throws <code>NullPointerException</code>, as switch always did. With it, null goes to that label.</li>
<li><strong>Guards.</strong> <code>when</code> adds a boolean condition to a pattern label. (The Java 17 preview wrote <code>case Circle c &amp;&amp; …</code>; on JDK 25 that is a syntax error.)</li>
<li><strong>Dominance.</strong> Labels are tried top to bottom, so a label that can never be reached is an error: <code>case CharSequence cs</code> before <code>case String s</code> gives <code>this case label is dominated by a preceding case label</code>. An unguarded pattern also dominates the same pattern with a guard.</li>
<li><strong>Exhaustiveness.</strong> A pattern switch must cover every possible value; if, at run time, nothing matches (a class changed after compilation), it throws <code>MatchException</code>.</li>
</ul>
<p>A <dfn data-g="record-pattern">record pattern</dfn> (final in 21) takes a record apart: <code>case Rect(Point(var x1, var y1), Point p2)</code> matches a <code>Rect</code> and binds the components of its first point, at any depth.</p>`
      },
      {
        id: 'sealed',
        title: 'Sealed types + records + switch',
        html: `
<p>A <dfn data-g="sealed-class">sealed</dfn> class or interface (final in 17) lists exactly which types may extend it. Each permitted subtype must say how the hierarchy continues: <code>final</code> (no further subclasses; records are implicitly final), <code>sealed</code> (its own closed list), or <code>non-sealed</code> (open again).
Permitted subtypes must be in the same module, or in the same package if the code is in the unnamed module (JEP 409).</p>
<pre><code class="language-java">sealed interface S permits A, B {}
class A implements S {}          // error: sealed, non-sealed or final modifiers expected
final class B implements S {}
final class C implements S {}    // error: class is not allowed to extend sealed class: S
                                 //        (as it is not listed in its 'permits' clause)</code></pre>
<p>Because the compiler knows every subtype, a switch over a sealed type can be <dfn data-g="exhaustive-switch">exhaustive</dfn> without a <code>default</code>. Sealed interfaces, records and pattern switch together give you algebraic data types: a closed set of shapes of data, with the compiler checking that every operation handles every shape.</p>
<div class="callout"><span class="callout-title">Worked example: shapes</span>
<pre><code class="language-java">sealed interface Shape permits Circle, Square, Rect {}
record Point(double x, double y) {}
record Circle(Point c, double r) implements Shape {}
record Square(Point corner, double side) implements Shape {}
record Rect(Point p1, Point p2) implements Shape {}

static double area(Shape s) {
    return switch (s) {
        case Circle c -&gt; Math.PI * c.r() * c.r();
        case Square sq -&gt; sq.side() * sq.side();
        case Rect(Point(var x1, var y1), Point p2) -&gt; Math.abs((p2.x() - x1) * (p2.y() - y1));
    };
}
area(new Rect(new Point(1, 1), new Point(4, 5)));   // 12.0</code></pre>
<ul>
<li>Add <code>record Triangle(…) implements Shape</code> and list it in <code>permits</code>: both switches fail to compile with <code>the switch expression does not cover all possible input values</code>, until you handle Triangle.</li>
<li><code>area(null)</code> throws <code>NullPointerException</code>, because this switch has no <code>case null</code>.</li>
<li>Put a <code>default</code> in such a switch and you lose the check: our payment switch with <code>default -&gt; "0%"</code> compiled after a new <code>Crypto</code> type was added, and quietly charged it 0%.</li>
</ul></div>`,
        widget: {
          type: 'codecompare',
          title: 'Modernise this: Java 8 → Java 25',
          intro: '<p>This Java 8 code works. Find what the compiler could be checking for you, then compare with the Java 25 version.</p>',
          lang: 'java',
          buggy:
'static abstract class Payment {}\n' +
'static final class Card extends Payment { final String last4; Card(String l) { last4 = l; } }\n' +
'static final class Wallet extends Payment { final String id; Wallet(String i) { id = i; } }\n' +
'\n' +
'static String describe(Payment p) {\n' +
'    if (p instanceof Card) {\n' +
'        Card c = (Card) p;\n' +
'        return "card ending " + c.last4;\n' +
'    } else if (p instanceof Wallet) {\n' +
'        Wallet w = (Wallet) p;\n' +
'        return "wallet " + w.id;\n' +
'    }\n' +
'    throw new IllegalArgumentException("unknown payment");\n' +
'}\n' +
'\n' +
'List<String> names = new ArrayList<>(Arrays.asList("bob", "Ann"));\n' +
'Collections.sort(names, new Comparator<String>() {\n' +
'    @Override public int compare(String x, String y) { return x.compareToIgnoreCase(y); }\n' +
'});\n',
          bugs: [
            { lines: [1, 2, 3], text: '<strong>Open hierarchy and boilerplate.</strong> Anyone can add a Payment subclass, and nothing tells <code>describe</code>. A sealed interface with records gives final fields, accessors, equals/hashCode and a closed list of types.' },
            { lines: [6, 7, 9, 10], text: '<strong>Test-then-cast.</strong> Each type is named twice and the cast can drift out of sync with the test. Type and record patterns test and bind in one step.' },
            { lines: [13], text: '<strong>Runtime failure instead of a compile error.</strong> A new payment type reaches this line in production. An exhaustive switch over a sealed type fails at compile time instead.' },
            { lines: [16, 17, 18, 19], text: '<strong>Anonymous class for a one-method interface.</strong> A method reference (<code>String::compareToIgnoreCase</code>) says the same thing; <code>var</code> and <code>List.of</code> trim the rest.' }
          ],
          fixed:
'sealed interface Payment permits Card, Wallet {}\n' +
'record Card(String last4) implements Payment {}\n' +
'record Wallet(String id) implements Payment {}\n' +
'\n' +
'static String describe(Payment p) {\n' +
'    return switch (p) {            // exhaustive: no default, no cast\n' +
'        case Card(var last4) -> "card ending " + last4;\n' +
'        case Wallet(var id) -> "wallet " + id;\n' +
'    };\n' +
'}\n' +
'\n' +
'var names = new ArrayList<>(List.of("bob", "Ann"));\n' +
'names.sort(String::compareToIgnoreCase);\n',
          fixedNote: '<p>Both versions print <code>[Ann, bob] card ending 4242 wallet w-9</code> on JDK 25. The difference is what happens when someone adds a third payment type: the old code throws at run time, the new code does not compile until <code>describe</code> handles it.</p>'
        }
      },
      {
        id: 'java25',
        title: 'Smaller Java 22–25 features',
        html: `
<p><strong>Unnamed variables and patterns</strong> (final in 22, JEP 456). Write <code>_</code> for something you must declare but never use: a lambda parameter, a catch parameter, a loop variable, a try-with-resources resource, or a record component in a pattern.</p>
<pre><code class="language-java">map.computeIfAbsent("k", _ -&gt; new ArrayList&lt;&gt;()).add(1);
for (var _ : List.of(1, 2, 3)) total++;
try { Integer.parseInt("x1"); } catch (NumberFormatException _) { … }
case Rect(_, Point p2) -&gt; …</code></pre>
<p>A lone <code>_</code> has been illegal as an identifier since Java 9, so no old code breaks; names like <code>_age</code> and <code>MAX_AGE</code> are still fine.</p>
<p><strong>Flexible constructor bodies</strong> (final in 25, JEP 513). Statements may come before <code>super(…)</code>, as long as they do not use <code>this</code>. Validate before an expensive superclass constructor runs:</p>
<pre><code class="language-java">Savings(String id) {
    if (id == null || id.isBlank()) throw new IllegalArgumentException("id required");
    String norm = id.trim().toUpperCase();
    super(norm);                 // Account's constructor only runs for valid ids
}</code></pre>
<p>On JDK 25, <code>new Savings(" ")</code> is rejected before <code>Account</code>'s constructor prints anything. Lesson 1.7 shows the other use: setting fields before a superclass constructor can call an overridden method.</p>
<p><strong>Compact source files and instance main</strong> (final in 25, JEP 512) and <strong>module imports</strong> (final in 25, JEP 511):</p>
<pre><code class="language-java">// Hello.java: no class declaration, no public static, no String[]
void main() {
    var names = List.of("Ann", "Bob");     // java.base packages are imported automatically
    IO.println("Hello, " + names);
}
// $ java Hello.java   →   Hello, [Ann, Bob]</code></pre>
<p>In an ordinary file, <code>import module java.base;</code> imports every package <code>java.base</code> exports. The launcher looks for <code>main(String[])</code> first, then a no-argument <code>main</code>; an instance <code>main</code> needs a non-private no-argument constructor.</p>
<p><strong>Text blocks</strong> (final in 15) strip incidental indentation at compile time, based on the closing <code>"""</code>. The notes (Java p71) say indentation is preserved and recommend <code>.stripIndent()</code>; that method is for strings built at run time. In our run, a text block indented by 12 spaces in the source started with <code>{</code> in column 0.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: Java 17 previews in the notes</span>
<p>The notes (Java pp. 69–70) present pattern matching for <code>switch</code> as Java 17 code. In 17 it was a preview (needs <code>--enable-preview</code>); it became final in 21, with guards written <code>when</code> instead of the preview's <code>&amp;&amp;</code>.
Likewise, <code>public static void main(String[] args)</code> is no longer required in 25. Anything still in preview in JDK 27 (primitive patterns, lazy constants, structured concurrency) should stay out of production code.</p></aside>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li>Teaching pattern <code>switch</code> as plain Java 17 code (notes, Java p69).</li>
<li>"Java 17 ensures instanceof returns false for null" (notes, Java p71). It always did.</li>
<li>Adding <code>default</code> to a switch over a sealed type, which turns "new subtype → compile error" into "new subtype → silent default".</li>
<li>Forgetting that a pattern switch without <code>case null</code> still throws <code>NullPointerException</code>.</li>
<li>Putting a broad pattern before a narrow one (dominance error), or <code>case X x</code> before <code>case X x when …</code>.</li>
<li>Using <code>.stripIndent()</code> on a text block literal.</li>
<li>Shipping preview features to production: class files are tied to one JDK release.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: data-oriented programming vs the Visitor pattern</summary><div>
<p>The Visitor pattern (lesson 7.5) exists to add operations to a closed class hierarchy with compile-time checking: each new operation is a visitor class, and a new type forces every visitor to change. Sealed types plus exhaustive pattern switches give the same guarantee with far less ceremony: each operation is a switch, and a new type breaks every switch that does not handle it.</p>
<p>The trade-off is the classic expression problem. Sealed + switch makes adding <em>operations</em> easy and adding <em>types</em> deliberate; ordinary polymorphism (a method on each class) makes adding types easy and adding operations harder. Choose sealed hierarchies for data whose set of shapes is genuinely fixed: payment methods, AST nodes, protocol messages, results (<code>Success | Failure</code>).</p>
<p><strong>Primitive patterns</strong> (preview) extend patterns to primitives: <code>case int i when i &gt;= 400</code>, and <code>d instanceof int n</code>, which matches only when the double converts exactly. With <code>--enable-preview</code> on JDK 25, <code>404</code> printed <code>client error 404</code> and <code>42.0 instanceof int n</code> matched. JDK 26 previewed it a fourth time with tighter rules, and JDK 27 a fifth time without change (JEPs 530, 532).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span><ul>
<li>"How do sealed types and pattern matching change domain modelling?" Closed sets of data become explicit, and the compiler checks every operation handles every case. Mention avoiding <code>default</code>.</li>
<li>"Would you ship preview features?" No for production services: they need flags at compile and run time, the class files only run on that exact release, and the feature may change. Fine for experiments and feedback.</li>
<li>"What is new between 17 and 25 that you actually use?" Pattern switch and record patterns (21), <code>_</code> (22), flexible constructors and compact source files (25), plus non-syntax features such as virtual threads (lesson 6.9).</li>
</ul></aside>`
      }
    ],
    takeaways: [
      'Final by 17: var (10), switch expressions (14), text blocks (15), pattern instanceof and records (16), sealed classes (17).',
      'Final by 21: pattern switch and record patterns. By 25: <code>_</code> (22), flexible constructor bodies, module imports, compact source files and instance main.',
      'Primitive patterns are still preview in JDK 27 (5th preview). Preview code needs <code>--enable-preview</code> twice and runs only on that release.',
      'Pattern switch: <code>case null</code> or NPE; <code>when</code> guards; dominance is a compile error; exhaustive over sealed types without <code>default</code>.',
      'Sealed permitted subtypes must be <code>final</code>, <code>sealed</code> or <code>non-sealed</code>, in the same module (or package).',
      '<code>null instanceof X</code> has always been false.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'In which release did pattern matching for <code>switch</code> become a final (non-preview) feature?',
        choices: ['Java 21', 'Java 17', 'Java 16', 'Java 25'], answer: 0,
        explain: '<p>JEP 441 finalized it in 21, after previews in 17, 18, 19 and 20 (JEPs 406, 420, 427, 433).</p>' },
      { id: 'q2', type: 'mcq', prompt: 'Which feature is <strong>still a preview</strong> in JDK 27?',
        choices: ['Primitive types in patterns, instanceof and switch', 'Unnamed variables and patterns', 'Flexible constructor bodies', 'Record patterns'], answer: 0,
        explain: '<p>JEP 532 is its fifth preview, in JDK 27. Unnamed variables were final in 22, flexible constructor bodies in 25, record patterns in 21.</p>' },
      { id: 'q3', type: 'fill', prompt: 'In which JDK release did compact source files and instance <code>main</code> methods become final? (number only)',
        answer: '25', accept: ['jdk 25', 'java 25'],
        explain: '<p>JEP 512, after previews in 21, 22, 23 and 24.</p>' },
      { id: 'q4', type: 'mcq', prompt: '<code>sealed interface S permits A, B {}</code> and <code>class A implements S {}</code>. Why does this not compile?',
        choices: ['A must be declared <code>final</code>, <code>sealed</code> or <code>non-sealed</code>', 'A must be a record', 'Interfaces cannot be sealed', 'A must be in a different package'], answer: 0,
        explain: '<p>Every permitted subtype must state how the hierarchy continues. javac: "sealed, non-sealed or final modifiers expected".</p>' },
      { id: 'q5', type: 'mcq', prompt: '<code>area(Shape s)</code> is a pattern switch over a sealed interface with no <code>case null</code>. What does <code>area(null)</code> do?',
        choices: ['Throws <code>NullPointerException</code>', 'Returns 0.0', 'Throws <code>MatchException</code>', 'Does not compile'], answer: 0,
        explain: '<p>Without a <code>case null</code> label, a null selector throws NPE, exactly as switch always has (JEP 441; checked on JDK 25).</p>' },
      { id: 'q6', type: 'tf', prompt: 'Adding <code>default -&gt; …</code> to a switch over a sealed interface keeps the compile error when a new permitted subtype is added.', answer: false,
        explain: '<p>False. With a <code>default</code>, the switch is exhaustive no matter what, so a new subtype silently goes to the default. Our run charged a new <code>Crypto</code> payment "0%".</p>' },
      { id: 'q7', type: 'mcq', prompt: 'A switch has <code>case CharSequence cs -&gt; …</code> followed by <code>case String s -&gt; …</code>. What happens?',
        choices: ['Compile error: the second label is dominated', 'Strings always go to the String case', 'It compiles; the first match wins', 'Runtime <code>MatchException</code>'], answer: 0,
        explain: '<p>Every String is a CharSequence, so the second label could never be reached. javac: "this case label is dominated by a preceding case label".</p>' },
      { id: 'q8', type: 'mcq', prompt: 'Which use of <code>_</code> is legal in Java 25?',
        choices: ['<code>catch (NumberFormatException _) { … }</code>', '<code>int _ ;</code> as a field', '<code>void _() {}</code>', '<code>String _ = "x"; System.out.println(_);</code>'], answer: 0,
        explain: '<p>JEP 456 allows <code>_</code> for local variables, catch parameters, loop variables, resources, lambda parameters and pattern components. An unnamed variable cannot be read afterwards, and it is not allowed for fields or method names.</p>' },
      { id: 'q9', type: 'tf', prompt: 'Before Java 16, <code>null instanceof String</code> could throw a NullPointerException.', answer: false,
        explain: '<p>False. <code>instanceof</code> has always returned false for null (JLS §15.20.2). Java 16 added the pattern variable, not the null behaviour.</p>' },
      { id: 'q10', type: 'scenario', stem: '<p>A payments service models <code>Card</code>, <code>Wallet</code> and <code>BankTransfer</code>. Fees, refunds and reporting each use an <code>if/else instanceof</code> chain ending in <code>throw new IllegalStateException()</code>. Next sprint adds <code>BuyNowPayLater</code>, and last time a new type caused production errors in reporting.</p>',
        prompt: 'Which design makes the compiler find every place that must change?',
        choices: ['A sealed interface permitting the record types, with exhaustive pattern switches (no <code>default</code>) in fees, refunds and reporting', 'Keep the chains but add a <code>default</code> branch that logs a warning', 'Add an abstract base class and catch <code>IllegalStateException</code> in reporting', 'Use a String type code and a <code>Map</code> of handlers'], answer: 0,
        explain: '<p>With a sealed hierarchy and exhaustive switches, adding <code>BuyNowPayLater</code> to <code>permits</code> makes every switch that does not handle it fail to compile. A default, a catch or a string map all move the failure back to run time.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'Final release of: var, switch expressions, text blocks?', back: '10, 14, 15.' },
      { id: 'f2', front: 'Final release of: records, pattern instanceof, sealed classes?', back: '16, 16, 17.' },
      { id: 'f3', front: 'Final release of: pattern switch, record patterns, unnamed _?', back: '21, 21, 22.' },
      { id: 'f4', front: 'Final in Java 25 (language)?', back: 'Flexible constructor bodies (513), module import declarations (511), compact source files and instance main (512).' },
      { id: 'f5', front: 'Still preview in JDK 27 (language)?', back: 'Primitive types in patterns, instanceof and switch (5th preview, JEP 532).' },
      { id: 'f6', front: 'Pattern switch and null?', back: 'Without <code>case null</code>, a null selector throws NPE. <code>case null</code> (optionally <code>case null, default</code>) handles it.' },
      { id: 'f7', front: 'Sealed subtype modifiers?', back: 'Each permitted subtype is <code>final</code>, <code>sealed</code> or <code>non-sealed</code> (records are implicitly final); same module, or same package in the unnamed module.' },
      { id: 'f8', front: 'Why avoid <code>default</code> in a switch over a sealed type?', back: 'It disables the exhaustiveness check, so new subtypes fall into the default silently.' },
      { id: 'f9', front: 'What does a preview feature require?', back: '<code>--enable-preview</code> at compile (with --release N) and at run time; class files are marked N.65535 and run only on release N.' },
      { id: 'f10', front: 'Where can <code>var</code> be used?', back: 'Local variables with an initializer, for-loop variables, lambda parameters (11+). Not fields, parameters of methods, or <code>var x = null</code>.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Sealed payments.</strong> Model <code>Card(String last4)</code>, <code>Wallet(String id)</code> and <code>BankTransfer(String iban)</code> as records implementing a sealed <code>Payment</code>. Write <code>fee(Payment)</code> as an exhaustive switch (2% card, 1% wallet, 0.5% bank). Then add <code>Crypto</code> to <code>permits</code> and note what the compiler says.</p>',
        hint: '<p>Do not write a <code>default</code> branch.</p>',
        solution: '<pre><code class="language-java">sealed interface Payment permits Card, Wallet, BankTransfer {}\nrecord Card(String last4) implements Payment {}\nrecord Wallet(String id) implements Payment {}\nrecord BankTransfer(String iban) implements Payment {}\n\nstatic String fee(Payment p) {\n    return switch (p) {\n        case Card _ -&gt; "2%";\n        case Wallet _ -&gt; "1%";\n        case BankTransfer _ -&gt; "0.5%";\n    };\n}</code></pre><p>After adding <code>Crypto</code> to <code>permits</code> (and declaring the record), javac 25 reports <code>the switch expression does not cover all possible input values</code> until you add a <code>case Crypto</code>.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Deconstruct nested records.</strong> Given <code>record Point(double x, double y)</code> and <code>record Rect(Point p1, Point p2)</code>, write a switch label that binds the first point\'s coordinates and the whole second point, and compute the area of <code>Rect(Point(1,1), Point(4,5))</code>. Then write a label that ignores <code>p1</code> entirely.</p>',
        solution: '<p><code>case Rect(Point(var x1, var y1), Point p2) -&gt; Math.abs((p2.x() - x1) * (p2.y() - y1))</code> gives <strong>12.0</strong> (run on JDK 25). To ignore the first point: <code>case Rect(_, Point p2) -&gt; …</code>.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '68–73', note: 'Java 17 features; previews shown as final, instanceof/null and text block claims corrected' },
      { kind: 'web', title: 'JEP 12: Preview Features', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/12', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 361: Switch Expressions', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/361', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 286: Local-Variable Type Inference', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/286', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 394: Pattern Matching for instanceof', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/394', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 409: Sealed Classes', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/409', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 440: Record Patterns', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/440', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 441: Pattern Matching for switch', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/441', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 456: Unnamed Variables & Patterns', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/456', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 511: Module Import Declarations', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/511', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 512: Compact Source Files and Instance Main Methods', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/512', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 513: Flexible Constructor Bodies', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/513', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 532: Primitive Types in Patterns, instanceof, and switch (Fifth Preview)', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/532', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JDK 27 project page (feature list)', publisher: 'OpenJDK', url: 'https://openjdk.org/projects/jdk/27/', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 378: Text Blocks', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/378', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Java Language Specification SE 25, §15.20.2 The instanceof Operator', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html', retrieved: '2026-12-07' },
      { kind: 'note', title: 'Verified by running', note: 'Shapes/area/describe, the Triangle and dominance compile errors, the default-in-sealed-switch run, sealed modifier errors, var errors, fall-through vs arrow switch, yield, _, text block, flexible constructors (and the --release 21 error), compact source file, module import, primitive patterns with and without --enable-preview, and the Java 8 vs 25 comparison were run on Eclipse Temurin 25.0.5.1 on 2026-12-07. JDK 26/27 facts come from the JEPs, not from runs.' }
    ]
  });
})();
