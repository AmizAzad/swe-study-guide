/* Lesson 1.7 — Nested & inner classes, enums, static members, initialization order.
   Facts: JLS 25 §8.1.3, §8.9, §8.10, §12.4.1, §12.4.2, §12.5, §4.12.4; JEP 395, JEP 512, JEP 513; JDK 18 release notes
   (enclosing-instance fields); EnumMap javadoc. Every output (init order, reflection on synthetic fields, the
   overridable-method trap, statics, enums, the init deadlock, the launcher without main) was produced by the programs in
   scratchpad/verify/1.7 on Temurin 25.0.5.1 on 2026-12-07. Stepper frames replay those recorded outputs. */
(function () {
  'use strict';
  var INIT_CODE = [
    'class Parent {',
    '    static { System.out.println("P-static"); }',
    '    { System.out.println("P-init"); }',
    '    Parent() { System.out.println("P-ctor"); }',
    '}',
    'class Child extends Parent {',
    '    static { System.out.println("C-static"); }',
    '    { System.out.println("C-init"); }',
    '    Child() { System.out.println("C-ctor"); }',
    '}',
    'public class InitOrder {',
    '    public static void main(String[] args) {',
    '        System.out.println("main starts");',
    '        new Child();',
    '        System.out.println("--- second");',
    '        new Child();',
    '    }',
    '}'
  ];
  var TRAP_CODE = [
    'class Base2 {',
    '    Base2() { System.out.println("Base sees: " + describe()); }',
    '    String describe() { return "base"; }',
    '}',
    'class Gauge extends Base2 {',
    '    private String name = "gauge";',
    '    private int size = 42;',
    '    Gauge() { System.out.println("Gauge ctor: " + describe()); }',
    '    @Override String describe() { return name + "/" + size; }',
    '}',
    '// main: new Gauge();'
  ];
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function listing(code, lines) {
    return '<pre><code>' + code.map(function (l, i) {
      var n = (i + 1 < 10 ? ' ' : '') + (i + 1);
      var on = lines.indexOf(i + 1) >= 0;
      return on ? '<mark>▶' + n + ' ' + esc(l) + '</mark>' : ' ' + n + ' ' + esc(l);
    }).join('\n') + '</code></pre>';
  }
  function frame(code, lines, out, badges) {
    return listing(code, lines) +
      (badges ? '<p><strong>Class initialized?</strong> ' + badges + '</p>' : '') +
      '<p><strong>Console so far:</strong></p><pre><code>' + (out.length ? out.map(esc).join('\n') : '(nothing yet)') + '</code></pre>';
  }
  function b(p, c) { return 'Parent: ' + (p ? 'yes ✓' : 'no') + ' · Child: ' + (c ? 'yes ✓' : 'no'); }
  var O = ['main starts', 'P-static', 'C-static', 'P-init', 'P-ctor', 'C-init', 'C-ctor', '--- second', 'P-init', 'P-ctor', 'C-init', 'C-ctor'];
  function upto(k) { return O.slice(0, k); }
  var initSteps = [
    { title: '1. main runs', html: frame(INIT_CODE, [13], upto(1), b(false, false)), caption: 'Only <code>InitOrder</code> has been initialized. Parent and Child are not used yet, so their static blocks have not run.' },
    { title: '2. First use of Child: superclass first', html: frame(INIT_CODE, [14, 2], upto(2), b(true, false)), caption: '<code>new Child()</code> is the first active use of Child (JLS §12.4.1). Before a class is initialized, its superclass is, so Parent\'s static block runs first.' },
    { title: '3. Child\'s static block', html: frame(INIT_CODE, [7], upto(3), b(true, true)), caption: 'Now Child\'s static initializers run, in textual order. This happens once per class.' },
    { title: '4. Constructor chain: Parent\'s instance initializers', html: frame(INIT_CODE, [9, 3], upto(4), b(true, true)), caption: '<code>Child()</code> starts with an implicit <code>super()</code>. In Parent, after <code>Object()</code> returns, Parent\'s instance initializers and field initializers run (JLS §12.5).' },
    { title: '5. Parent\'s constructor body', html: frame(INIT_CODE, [4], upto(5), b(true, true)), caption: 'Then the rest of Parent\'s constructor body.' },
    { title: '6. Child\'s instance initializers', html: frame(INIT_CODE, [8], upto(6), b(true, true)), caption: 'Back in Child: its instance initializers run only after <code>super()</code> has returned.' },
    { title: '7. Child\'s constructor body', html: frame(INIT_CODE, [9], upto(7), b(true, true)), caption: 'Finally Child\'s constructor body. The object is complete.' },
    { title: '8. Second object: no static blocks', html: frame(INIT_CODE, [15, 16], O, b(true, true)), caption: 'The second <code>new Child()</code> repeats steps 4–7 only. Static initialization never runs twice for the same class (in the same class loader).' }
  ];
  var trapSteps = [
    { title: '1. Default values first', html: frame(TRAP_CODE, [11], []), caption: 'Memory for the Gauge is allocated and every field gets its default: <code>name = null</code>, <code>size = 0</code> (JLS §12.5).' },
    { title: '2. Base\'s constructor calls an overridable method', html: frame(TRAP_CODE, [2, 9], ['Base sees: null/0']), caption: 'Dynamic dispatch picks <code>Gauge.describe()</code>, but Gauge\'s field initializers have not run yet. It reads the defaults and prints <code>null/0</code>.' },
    { title: '3. Gauge\'s field initializers, then its body', html: frame(TRAP_CODE, [6, 7, 8], ['Base sees: null/0', 'Gauge ctor: gauge/42']), caption: 'Only after <code>super()</code> returns do <code>name</code> and <code>size</code> get their values. Recorded on JDK 25.' }
  ];

  LP.registerLesson({
    id: '1.7',
    title: 'Nested & inner classes, enums, static members, initialization order',
    objectives: [
      'Classify any nested class as static nested, inner member, local or anonymous, using the JLS definitions.',
      'Predict the order of static blocks, instance initializers and constructors across a class hierarchy.',
      'Explain when an inner class or lambda keeps its outer object alive, and how that leaks memory.',
      'Avoid calling overridable methods from constructors, and use a Java 25 constructor prologue where it helps.',
      'Model fixed sets of values with enums that carry fields and behaviour, and count them with <code>EnumMap</code>.'
    ],
    sections: [
      {
        id: 'kinds',
        title: 'Four kinds of nested class',
        html: `
<p>A <dfn data-g="nested-class">nested class</dfn> is any class declared inside another class or interface. The JLS (§8.1.3) splits them by one question: <em>does it need an outer object?</em></p>
<div class="table-scroll"><table><thead><tr><th scope="col">Kind</th><th scope="col">Declared</th><th scope="col">Has an outer instance?</th><th scope="col">Inner class?</th></tr></thead>
<tbody>
<tr><td>Static nested class</td><td>as a member, with <code>static</code></td><td>No</td><td>No</td></tr>
<tr><td>Member inner class</td><td>as a member, without <code>static</code></td><td>Yes</td><td>Yes</td></tr>
<tr><td>Local class</td><td>inside a block, e.g. a method</td><td>Yes, in an instance context</td><td>Yes</td></tr>
<tr><td>Anonymous class</td><td>in a <code>new X() { … }</code> expression</td><td>Yes, in an instance context</td><td>Yes</td></tr>
</tbody></table></div>
<p>An <dfn data-g="inner-class">inner class</dfn> is, by the JLS definition, a nested class that is not explicitly or implicitly static. So a static nested class is a <em>member</em> of its outer class but is <em>not</em> an inner class.
Some nested types are static even without the keyword: member and local enums, member and local records, and every nested interface. Nested records became implicitly static with JEP 395.</p>
<pre><code class="language-java">class Outer {
    private int counter = 1;
    private static int shared = 10;
    static class StaticNested { int get() { return shared; } }   // no Outer needed
    class Inner { int get() { return counter + shared; } }       // can read both
}
Outer.StaticNested sn = new Outer.StaticNested();
Outer.Inner in = new Outer().new Inner();   // needs an Outer object</code></pre>
<p>A static nested class cannot read <code>counter</code>: javac reports <code>non-static variable counter cannot be referenced from a static context</code>. An inner class can read the outer class's static members as well as its instance members.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (from the notes, Java pp. 9–10)</span>
<ul><li>"A static class … is not a member of [the outer class]". It is a static <em>member</em>.</li>
<li>"There are four types of inner classes", including static nested. Static nested classes are not inner classes.</li>
<li>"The static members of the outer class can be accessed only by the static class." Inner classes can access them too.</li></ul></aside>`
      },
      {
        id: 'leaks',
        title: 'The hidden outer reference, and how it leaks',
        html: `
<p>An inner class object that uses its outer object holds a hidden reference to it, its <dfn data-g="enclosing-instance">enclosing instance</dfn>. javac stores it in a synthetic field named <code>this$0</code>.
While the inner object is reachable, so is the outer one, with everything it references.</p>
<div class="callout"><span class="callout-title">Worked example: who holds a reference to the outer object?</span>
<p>We compiled a class with several nested types on JDK 25 and listed each one's synthetic fields with reflection:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Nested type</th><th scope="col">Uses the outer object?</th><th scope="col">Synthetic fields</th></tr></thead>
<tbody>
<tr><td>Inner class reading <code>counter</code></td><td>yes</td><td><code>this$0</code></td></tr>
<tr><td>Inner class reading only a static field</td><td>no</td><td>none</td></tr>
<tr><td>Anonymous <code>Runnable</code> doing <code>counter++</code></td><td>yes</td><td><code>this$0</code></td></tr>
<tr><td>Anonymous <code>Runnable</code> that ignores the outer object</td><td>no</td><td>none</td></tr>
<tr><td>Lambda reading <code>counter</code></td><td>yes</td><td>one field of the outer type</td></tr>
<tr><td>Lambda that ignores the outer object</td><td>no</td><td>none</td></tr>
</tbody></table></div>
<p>Before JDK 18, javac <em>always</em> generated <code>this$0</code> for inner classes, used or not. The JDK 18 release notes say unused enclosing-instance fields are now omitted, which can let outer objects be collected sooner.</p></div>
<p><strong>The classic leak:</strong> a request handler registers an anonymous listener with a long-lived event bus, and the listener calls one of the handler's methods. The bus holds the listener, the listener holds the handler, and the handler holds the request, its buffers and its user data. None of it can be collected until the listener is removed.
The same applies to a <code>Cleaner</code> action that captures the object it cleans (lesson 5.6 covers <code>Cleaner</code>).</p>
<p><strong>Rule of thumb:</strong> make nested classes <code>static</code> unless they really need the outer object, and unregister listeners whose owner is short-lived.</p>`
      },
      {
        id: 'statics',
        title: 'Static members and when a class is initialized',
        html: `
<p>Static fields, methods and blocks belong to the class, not to any object. A class's static initializers (static field initializers and <code>static {}</code> blocks) run once, in textual order, during <dfn data-g="class-initialization">class initialization</dfn>.
That happens lazily, immediately before the first of these (JLS §12.4.1):</p>
<ul><li>an instance of the class is created;</li><li>a static method declared by the class is invoked;</li><li>a static field declared by the class is assigned, or used when it is not a <em>constant variable</em>.</li></ul>
<p>Initializing a class first initializes its superclass. Two details surprise people:</p>
<pre><code class="language-java">class A { static final int CONST = 5; static int plain = 7;
          static { System.out.println("A initialized"); }
          static String who() { return "A.who"; } }
class B extends A { static { System.out.println("B initialized"); }
          static String who() { return "B.who"; } }

System.out.println("CONST=" + B.CONST);     // CONST=5            (no initialization!)
System.out.println("plain via B=" + B.plain); // A initialized, then plain via B=7
A ref = new B();                             // B initialized
System.out.println(ref.who());               // A.who</code></pre>
<ul>
<li><code>CONST</code> is a <em>constant variable</em> (a final primitive or String initialized with a constant expression), so the compiler copies the value 5 into the caller and A is not initialized at all.</li>
<li><code>B.plain</code> initializes only <strong>A</strong>, the class that declares the field, even though it was named through B.</li>
<li>Static methods are not overridden, they are <em>hidden</em>. <code>ref.who()</code> is chosen from the declared type <code>A</code> at compile time, so it prints <code>A.who</code>.</li>
</ul>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: "running a program without <code>main</code>" and the boilerplate main</span>
<p>The notes say a class with only a static block could run until Java 6. <span class="uncertain">We could not confirm that history from a primary source.</span> On JDK 25 we checked what happens now: the launcher prints <code>Error: Main method not found in class NoMain</code> and the static block does <em>not</em> run.
What changed for real in Java 25 is the other direction: JEP 512 made <code>main</code> simpler. An instance <code>void main()</code> with no <code>public</code>, <code>static</code> or <code>String[]</code> is launchable, and a compact source file needs no class declaration at all (lesson 1.9).</p></aside>`
      },
      {
        id: 'order',
        title: 'Object creation order across a hierarchy',
        html: `
<p>When you call <code>new Child()</code>, the JLS (§12.5) works through these steps:</p>
<ol>
<li>Load and initialize the classes if needed: superclass statics first, then subclass statics.</li>
<li>Allocate the object; every field gets its default value (<code>0</code>, <code>false</code>, <code>null</code>).</li>
<li>Run the constructor. It first calls <code>super(…)</code>, explicitly or implicitly, which repeats this step one level up, up to <code>Object</code>.</li>
<li>After <code>super(…)</code> returns, run this class's <dfn data-g="instance-initializer">instance initializers</dfn> and field initializers in textual order.</li>
<li>Run the rest of the constructor body.</li>
</ol>
<div class="callout"><span class="callout-title">Worked example: two Child objects</span>
<p>Step through the tracer below. The program prints <code>main starts, P-static, C-static, P-init, P-ctor, C-init, C-ctor, --- second, P-init, P-ctor, C-init, C-ctor</code> (recorded on JDK 25). Statics appear once; everything else appears once per object.</p>
<p>The notes' version (Code pp. 30–31) has <code>main</code> inside the same class, so its static block runs before <code>main</code>: <code>Static block, Main method, Instance block, Constructor, Instance method</code>. We reran it and got exactly that.</p></div>`,
        widget: { type: 'stepper', title: 'Init-order tracer', intro: '<p>The marked line (▶) is executing. The badge shows which classes have been initialized.</p>', steps: initSteps }
      },
      {
        id: 'ctor-trap',
        title: 'The constructor trap: calling an overridable method',
        html: `
<p>Java dispatches method calls to the real class of the object even while a superclass constructor is running. If that constructor calls a method the subclass overrides, the override runs <em>before</em> the subclass's fields are set.</p>`,
        widget: { type: 'stepper', title: 'A superclass constructor reads uninitialized subclass fields', steps: trapSteps }
      },
      {
        id: 'prologue',
        title: 'Java 25: statements before super(…)',
        html: `
<p>JEP 513 (final in Java 25) splits a constructor body into a <em>prologue</em>, the statements before <code>super(…)</code> or <code>this(…)</code>, and an <em>epilogue</em> after it.
The prologue cannot use <code>this</code> (no reading fields, no calling instance methods), but it may validate arguments and assign fields that have no initializer.
That lets a subclass set its fields before the superclass constructor can see them:</p>
<pre><code class="language-java">class Widget2 extends Base {
    private final String name;
    private final int size;
    Widget2(String name, int size) {
        if (size &lt;= 0) throw new IllegalArgumentException("size");   // fail fast
        this.name = name;   // allowed: the field has no initializer
        this.size = size;
        super();            // Base's constructor now sees dial/7
    }
    @Override String describe() { return name + "/" + size; }
}</code></pre>
<p>On JDK 25, <code>new Widget2("dial", 7)</code> prints <code>Base sees: dial/7</code>. Reading a field in the prologue (<code>System.out.println(this.v); super(1);</code>) fails with <code>cannot reference this before supertype constructor has been called</code>, and compiling with <code>--release 21</code> fails with <code>flexible constructors is not supported in -source 21</code>.
The safest design is still not to call overridable methods from constructors at all; make them <code>private</code> or <code>final</code>.</p>`
      },
      {
        id: 'enums',
        title: 'Enums: constants with fields and behaviour',
        html: `
<p>An enum is a class with a fixed set of instances, created during its class initialization. Enum constants can have fields, constructors and methods, and each constant can override a method with its own body.
A nested enum is implicitly static (JLS §8.9).</p>
<div class="callout"><span class="callout-title">Worked example: a deck of cards</span>
<pre><code class="language-java">enum Suit { CLUBS, DIAMONDS, HEARTS, SPADES }
enum Rank {
    ACE(1), TWO(2), THREE(3), FOUR(4), FIVE(5), SIX(6), SEVEN(7),
    EIGHT(8), NINE(9), TEN(10), JACK(10), QUEEN(10), KING(10);
    private final int points;
    Rank(int points) { this.points = points; }
    int points() { return points; }
}
record Card(Rank rank, Suit suit) {}

List&lt;Card&gt; deck = new ArrayList&lt;&gt;();
for (Suit s : Suit.values()) for (Rank r : Rank.values()) deck.add(new Card(r, s));
Collections.shuffle(deck, new Random(42));
List&lt;Card&gt; hand = deck.subList(0, 5);
Map&lt;Suit, Integer&gt; perSuit = new EnumMap&lt;&gt;(Suit.class);
for (Card c : hand) perSuit.merge(c.suit(), c.rank().points(), Integer::sum);
// deck size 52; hand [THREE of DIAMONDS, ACE of SPADES, NINE of HEARTS, TEN of HEARTS, SEVEN of HEARTS]
// points per suit {DIAMONDS=3, HEARTS=26, SPADES=1}   (seed 42, JDK 25)</code></pre>
<p>The notes' deck (Code pp. 28–29) names the lowest rank <code>ONE</code>. Cards have an <code>ACE</code>. The deck size is still 13 × 4 = 52.</p></div>
<p><code>EnumMap</code> stores its values in an array indexed by the constant's ordinal. Its javadoc says all basic operations run in constant time, and iteration follows the order in which the constants are declared (shown above: DIAMONDS, HEARTS, SPADES).</p>
<p>Constant-specific bodies replace a <code>switch</code> on the constant:</p>
<pre><code class="language-java">enum Op {
    PLUS("+")  { int apply(int a, int b) { return a + b; } },
    TIMES("*") { int apply(int a, int b) { return a * b; } };
    final String sym;
    Op(String s) { sym = s; }
    abstract int apply(int a, int b);
}
Op.TIMES.apply(6, 7);   // 42</code></pre>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li>Counting static nested classes as inner classes, or saying they are not members (notes, Java pp. 9–10).</li>
<li>Saying only static nested classes can use the outer class's static members (notes, Java p10).</li>
<li>Calling an overridable method from a constructor: the override sees default field values.</li>
<li>Making a nested class non-static "by default" and leaking its outer object through a long-lived listener.</li>
<li>Expecting <code>B.CONST</code> or <code>B.plain</code> to initialize class B.</li>
<li>Expecting static methods to be overridden: they are hidden and chosen by the declared type.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: initialization deadlocks, constant folding and enum singletons</summary><div>
<p><strong>Class-initialization deadlock.</strong> The JVM initializes each class under its own initialization lock (JLS §12.4.2). If class X's static initializer needs Y while another thread's Y initializer needs X, each thread waits for the other forever.
We ran exactly that on JDK 25: after 2 seconds neither thread had printed, and <code>Thread.getState()</code> still reported both as <code>RUNNABLE</code>, so a casual look at thread states will not show it as blocked. Keep static initializers small and free of cross-class cycles (lesson 6.3 covers deadlocks in general).</p>
<p><strong>When the constructor trap hides.</strong> In our first version of the trap the subclass field was <code>private final String name = "gauge"</code>. That is a constant variable, so the compiler inlined <code>"gauge"</code> and the superclass constructor printed <code>gauge/0</code>: the String looked initialized and the int did not. Non-constant fields show the defaults, as in the tracer.</p>
<p><strong>Enum singletons.</strong> An enum with one constant is a simple, serialization-safe singleton (lesson 7.2).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span><ul>
<li>"Static nested vs inner class: when does it matter?" An inner class needs an outer object to create and may hold it alive. Default to static.</li>
<li>"What does this print?" Walk the order: superclass statics, subclass statics (once), then per object: superclass initializers and constructor, subclass initializers and constructor.</li>
<li>"Why not call an overridable method from a constructor?" The override runs before the subclass's fields are set. Mention Java 25 constructor prologues as a partial remedy.</li>
<li>Senior: "Why does this listener leak?" Trace the reference chain: long-lived registry → listener → <code>this$0</code> → handler → request data.</li>
</ul></aside>`
      }
    ],
    takeaways: [
      'Inner class = nested class that is not static (member inner, local, anonymous). Static nested classes are members but not inner classes; nested enums, records and interfaces are implicitly static.',
      'An inner class or lambda that uses the outer object holds a reference to it (<code>this$0</code>), which can keep it alive. Prefer static nested classes.',
      'Class initialization runs once, lazily, superclass first; constant variables and fields reached through a subclass name do not initialize the class you might expect.',
      'Per object: superclass constructor chain first, then this class\'s instance initializers in textual order, then the rest of its constructor body.',
      'An overridable method called from a superclass constructor sees default field values. Java 25 lets you assign fields before <code>super(…)</code>.',
      'Enums can carry fields, constructors and per-constant behaviour; <code>EnumMap</code> is array-based with constant-time operations.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'Which of these is <strong>not</strong> an inner class according to the JLS?',
        choices: ['A <code>static</code> member class', 'An anonymous class created in an instance method', 'A non-static member class', 'A local class declared in an instance method'], answer: 0,
        explain: '<p>JLS §8.1.3: an inner class is a nested class that is not explicitly or implicitly static. A static member class is a nested class and a member, but not an inner class.</p>' },
      { id: 'q2', type: 'tf', prompt: 'A member record declared inside a class is implicitly static.', answer: true,
        explain: '<p>True. Member and local records, member and local enums, and nested interfaces are implicitly static (JLS §8.1.3, JEP 395).</p>' },
      { id: 'q3', type: 'mcq', prompt: '<code>main</code> (in another class) calls <code>new Child()</code> twice. Parent and Child each have a static block, an instance block and a constructor that print. What is printed fourth overall?',
        choices: ['P-ctor', 'P-init', 'C-init', 'C-static'], answer: 0,
        explain: '<p>The order is P-static, C-static, P-init, P-ctor, C-init, C-ctor, then for the second object P-init, P-ctor, C-init, C-ctor. The fourth line is P-ctor (recorded on JDK 25).</p>' },
      { id: 'q4', type: 'mcq', prompt: '<code>Base()</code> calls <code>describe()</code>; <code>Gauge</code> overrides it to return <code>name + "/" + size</code>, with fields <code>String name = "gauge"</code> and <code>int size = 42</code>. What does the Base constructor print for <code>new Gauge()</code>?',
        choices: ['null/0', 'gauge/42', 'base', 'It throws NullPointerException'], answer: 0,
        explain: '<p>The override runs while Base\'s constructor is still running, before Gauge\'s field initializers. It sees the default values null and 0.</p>' },
      { id: 'q5', type: 'fill', prompt: 'What is the name of the synthetic field javac generates in an inner class to hold its enclosing instance?',
        answer: 'this$0', accept: ['this$0 field'],
        explain: '<p><code>this$0</code>. Since JDK 18 it is only generated when the inner class actually uses its enclosing instance.</p>' },
      { id: 'q6', type: 'mcq', prompt: 'Class A declares <code>static int plain = 7</code> and a static block; B extends A with its own static block. Code reads <code>B.plain</code> for the first time. Which classes are initialized?',
        choices: ['Only A', 'Only B', 'A then B', 'Neither'], answer: 0,
        explain: '<p>JLS §12.4.1: a reference to a static field initializes only the class that declares it, even when it is named through a subclass. Our run printed <code>A initialized</code> only.</p>' },
      { id: 'q7', type: 'mcq', prompt: 'Which statement is legal in a Java 25 constructor <em>before</em> <code>super(…)</code>?',
        choices: ['Assigning a field that has no initializer', 'Reading a field with <code>this.v</code>', 'Calling an instance method', 'Assigning a field that already has an initializer'], answer: 0,
        explain: '<p>JEP 513: the prologue must not use <code>this</code>, except for simple assignments to fields of the same class that have no initializer.</p>' },
      { id: 'q8', type: 'tf', prompt: 'All basic operations of <code>EnumMap</code> run in constant time.', answer: true,
        explain: '<p>True. The EnumMap javadoc says it is represented internally as an array and all basic operations execute in constant time.</p>' },
      { id: 'q9', type: 'scenario', stem: '<p>A web handler registers <code>bus.subscribe(new Listener() { public void on(Event e) { audit(e); } })</code> with an application-wide event bus. <code>audit</code> is an instance method of the handler, which also holds the request body. Heap dumps show thousands of handler objects that are never collected.</p>',
        prompt: 'What is the cause?',
        choices: ['The anonymous listener holds the handler through its enclosing-instance field, and the bus holds the listener', 'Anonymous classes are never garbage collected', 'The bus copies each handler into a static field', 'Event objects keep their handler alive through <code>equals</code>'], answer: 0,
        explain: '<p>The listener calls an instance method, so it captures the handler (<code>this$0</code>). The long-lived bus keeps the listener reachable, so every handler and its request data stay alive. Unsubscribe when the handler finishes, or use a static listener that does not need the handler.</p>' },
      { id: 'q10', type: 'mcq', prompt: '<code>A ref = new B();</code> where both A and B declare <code>static String who()</code>. What does <code>ref.who()</code> call?',
        choices: ['A.who, chosen from the declared type', 'B.who, chosen from the runtime type', 'It does not compile', 'Both, A first'], answer: 0,
        explain: '<p>Static methods are hidden, not overridden. The call is bound to the declared type at compile time. Our run printed <code>A.who</code>.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'The four kinds of nested class?', back: 'Static nested (member, static), member inner, local, anonymous. The last three are inner classes.' },
      { id: 'f2', front: 'Which nested types are implicitly static?', back: 'Member and local enums, member and local records, and all nested interfaces.' },
      { id: 'f3', front: 'When is a class initialized?', back: 'Just before the first instance creation, static method call, static field assignment, or use of a non-constant static field. Superclass first; once per class.' },
      { id: 'f4', front: 'Object creation order?', back: 'Defaults → constructor → super(…) chain up to Object → this class\'s instance/field initializers in textual order → rest of the constructor body.' },
      { id: 'f5', front: 'Danger of calling an overridable method from a constructor?', back: 'The subclass override runs before the subclass fields are initialized, so it sees 0/false/null.' },
      { id: 'f6', front: 'Java 25 constructor prologue rules?', back: 'Statements before super(…)/this(…) may validate and assign fields without initializers, but may not read fields, call instance methods or use this.' },
      { id: 'f7', front: 'Why prefer static nested classes?', back: 'Inner classes that use the outer object hold it via <code>this$0</code> and can leak it; static nested classes hold nothing.' },
      { id: 'f8', front: 'Constant variable?', back: 'A final primitive or String initialized with a constant expression. Its value is copied into callers, so reading it does not initialize its class.' },
      { id: 'f9', front: 'Static method "override"?', back: 'Hiding: chosen by the declared type at compile time.' },
      { id: 'f10', front: 'EnumMap?', back: 'An array indexed by ordinal; constant-time operations; iterates in declaration order; no null keys.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Trace the init order.</strong> Without running it, write the output of the notes\' <code>SequenceOfExecution</code> (Code pp. 30–31): a class with a static block, an instance block, a constructor and an instance method, whose own <code>main</code> prints "Main method", creates one object and calls the method. Then predict what changes if <code>main</code> moves to a separate class.</p>',
        hint: '<p>The class must be initialized before its own <code>main</code> can run.</p>',
        solution: '<p>In the same class: <code>Static block, Main method, Instance block, Constructor, Instance method</code> (rerun on JDK 25). With <code>main</code> in another class, the static block runs at the <code>new</code>, so "Main method" prints first: <code>Main method, Static block, Instance block, Constructor, Instance method</code>, the same pattern as "main starts, P-static, …" in the tracer.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Model a card game.</strong> Write <code>Suit</code> and <code>Rank</code> enums (with ACE, and a points value per rank), a <code>Card</code> record, build a 52-card deck, shuffle it with <code>new Random(42)</code>, take five cards and total the points per suit with an <code>EnumMap</code>.</p>',
        solution: '<p>See the worked example in the Enums section. With seed 42 on JDK 25 the hand is <code>[THREE of DIAMONDS, ACE of SPADES, NINE of HEARTS, TEN of HEARTS, SEVEN of HEARTS]</code> and the totals are <code>{DIAMONDS=3, HEARTS=26, SPADES=1}</code>. The exact shuffle depends on the <code>Random</code> algorithm, so compare structure rather than these cards if you use another seed.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '8–10', note: 'static members, nested and inner classes, main; corrected' },
      { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '28–31', note: 'deck of cards (ONE instead of ACE) and sequence-of-execution demo' },
      { kind: 'web', title: 'Java Language Specification SE 25, Chapter 8 (§8.1.3 Inner Classes, §8.9 Enums, §8.10 Records)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Java Language Specification SE 25, Chapter 12 (§12.4 Initialization, §12.5 Creation of New Class Instances)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-12.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Java Language Specification SE 25, §4.12.4 final Variables (constant variables)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 513: Flexible Constructor Bodies', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/513', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 512: Compact Source Files and Instance Main Methods', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/512', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 395: Records (implicitly static nested and local records)', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/395', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JDK 18 Release Notes: Enclosing Instance Fields Omitted from Inner Classes That Don\'t Use Them', publisher: 'Oracle', url: 'https://www.oracle.com/java/technologies/javase/18-relnote-issues.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'EnumMap (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/EnumMap.html', retrieved: '2026-12-07' },
      { kind: 'note', title: 'Verified by running', note: 'Init order (both versions), synthetic-field reflection for inner/anonymous/lambda/static nested types, the constructor trap and the JEP 513 fix, static-field initialization and hiding, the enum deck, the class-init deadlock and the no-main launcher error were run on Eclipse Temurin 25.0.5.1 on 2026-12-07.' }
    ]
  });
})();
