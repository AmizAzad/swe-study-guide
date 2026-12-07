/* Lesson 1.3 — OOP in Java: encapsulation, inheritance, polymorphism, overloading vs overriding,
   abstract classes vs interfaces (default/static/private methods), composition over inheritance.
   Facts: JLS SE 25 §8.3 (field hiding), §8.4.8 (inheritance, overriding, hiding), §8.4.8.4 (override-equivalent
   inherited methods), §15.12.2 (overload resolution phases), §15.12.3 (TypeName.super). Every output and compiler
   message shown was produced on Temurin 25.0.5.1 on 2026-12-07. */
(function () {
  'use strict';
  function puzzle(code, ask) { return '<pre><code class="language-java">' + code + '</code></pre><p><strong>Predict:</strong> ' + ask + ' Decide, then press Next.</p>'; }
  var ANIMAL = 'class Animal {\n    String name = "animal";\n    static String describe() { return "Animal.describe"; }\n    String speak() { return "..."; }\n    String intro() { return "I say " + speak(); }\n}\nclass Dog extends Animal {\n    String name = "dog";\n    static String describe() { return "Dog.describe"; }\n    @Override String speak() { return "Woof"; }\n}\nAnimal a = new Dog();';

  LP.registerLesson({
    id: '1.3',
    title: 'OOP in Java',
    objectives: [
      'Predict which method runs for overridden calls (run time) and overloaded calls (compile time).',
      'Explain why static methods and fields are hidden, not overridden.',
      'Resolve a default-method conflict between interfaces, and know when the class wins.',
      'Choose between an abstract class, an interface and composition for a given design.',
      'Tell a compile-time type error from a run-time <code>ClassCastException</code>.'
    ],
    sections: [
      {
        id: 'pillars',
        title: 'Four ideas, one goal: change one part without breaking the rest',
        html: `
<p>Object-oriented design is about drawing boundaries so that a change in one place does not ripple everywhere. Java gives you four tools:</p>
<ul>
<li><strong>Encapsulation</strong>: hide state behind methods. Make fields <code>private</code> and expose behaviour (<code>account.deposit(50)</code>), not data (<code>account.balance += 50</code>). Then the class can enforce its rules ("balance never negative") in one place.</li>
<li><strong>Inheritance</strong> (<code>extends</code>, IS-A): a subclass reuses and specialises a superclass. A <code>Dog</code> is an <code>Animal</code>.</li>
<li><strong>Polymorphism</strong>: code written against <code>Animal</code> works with any subclass, and each object answers in its own way.</li>
<li><strong>Abstraction</strong>: interfaces and abstract classes describe <em>what</em> something does, so callers don't depend on <em>how</em>.</li>
</ul>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Two different mechanisms both get called "polymorphism". <dfn data-g="overriding">Overriding</dfn> is decided at <strong>run time</strong> from the object's actual class (<dfn data-g="dynamic-dispatch">dynamic dispatch</dfn>).
<dfn data-g="overloading">Overloading</dfn> is decided at <strong>compile time</strong> from the declared types of the arguments. Most "predict the output" puzzles are about mixing the two up.</p></aside>
<p>Inheritance is what makes dynamic dispatch possible: <code>Animal a = new Dog(); a.speak();</code> compiles against <code>Animal</code>, and runs <code>Dog.speak()</code>.
Upcasting (treating a <code>Dog</code> as an <code>Animal</code>) is automatic and always safe. Downcasting (<code>(Dog) a</code>) needs a cast and can fail at run time.</p>`
      },
      {
        id: 'dispatch',
        title: 'Predict the output: dispatch puzzles',
        html: `
<p>Five puzzles, all run on JDK 25. Each one is followed by the answer and the rule behind it.</p>
<div class="callout"><span class="callout-title">Worked example: one object, three kinds of member</span>
<pre><code class="language-java">${ANIMAL.replace(/</g, '&lt;')}
a.speak();      // "Woof"            instance method: overridden, chosen at run time
a.describe();   // "Animal.describe" static method: hidden, chosen from the declared type
a.name;         // "animal"          field: hidden, chosen from the declared type</code></pre>
<p>Only instance methods are dispatched dynamically. <dfn data-g="method-hiding">Static methods</dfn> and fields with the same name in a subclass <em>hide</em> the superclass ones: the compiler picks them from the declared type of <code>a</code>, which is <code>Animal</code>.
javac even warns: <code>static method should be qualified by type name, Animal, instead of by an expression</code>.</p></div>`,
        widget: {
          type: 'stepper',
          title: 'Predict, then reveal',
          steps: [
            { title: 'Puzzle 1: a call inside the superclass', html: puzzle(ANIMAL.replace(/</g, '&lt;') + '\nSystem.out.println(a.intro());', 'what does <code>a.intro()</code> print?'), caption: '<p><code>intro()</code> is defined only in <code>Animal</code>, and it calls <code>speak()</code>.</p>' },
            { title: 'Answer 1: I say Woof', html: '<pre><code class="language-bash">I say Woof</code></pre>', caption: '<p>The call <code>speak()</code> inside <code>Animal.intro()</code> is still dispatched on the real object, a <code>Dog</code>. This "self-call" is exactly what makes subclassing fragile: a subclass can change the behaviour of superclass methods it never touched.</p>' },
            { title: 'Puzzle 2: widening, boxing or varargs?', html: puzzle('static String m(long x)   { return "m(long)"; }\nstatic String m(Integer x) { return "m(Integer)"; }\nstatic String m(int... x)  { return "m(int...)"; }\n\nSystem.out.println(m(5));', 'which overload does <code>m(5)</code> pick?'), caption: '<p>The argument is an <code>int</code>. No overload takes exactly <code>int</code>.</p>' },
            { title: 'Answer 2: m(long)', html: '<pre><code class="language-bash">m(long)</code></pre>', caption: '<p>Overload resolution runs in three phases (JLS 15.12.2): first without boxing or varargs (widening <code>int</code> to <code>long</code> is allowed), then with boxing, then with varargs. Phase 1 already finds <code>m(long)</code>. Remove it and you get <code>m(Integer)</code>; varargs is the last resort.</p>' },
            { title: 'Puzzle 3: the notes\' overloading puzzle (Code p.33)', html: puzzle('class Parent {\n    public void test(int i)     { System.out.println("Inside Parent"); }\n}\nclass Child extends Parent {\n    public void test(Integer i) { System.out.println("Inside child"); }\n}\n\nnew Child().test(1);', 'what does it print?'), caption: '<p><code>Child.test(Integer)</code> does not override <code>Parent.test(int)</code>: the parameter types differ. So <code>Child</code> has two overloads.</p>' },
            { title: 'Answer 3: Inside Parent', html: '<pre><code class="language-bash">Inside Parent</code></pre>', caption: '<p>Phase 1 (no boxing) finds <code>test(int)</code>, inherited from <code>Parent</code>, so boxing to <code>Integer</code> is never considered. <code>new Child().test(Integer.valueOf(1))</code> prints <code>Inside child</code>. Overloading works across a class hierarchy, not only "within a single class".</p>' },
            { title: 'Puzzle 4: overloads see the declared type', html: puzzle('class Printer {\n    String print(Animal a) { return "print(Animal)"; }\n    String print(Dog d)    { return "print(Dog)"; }\n}\nAnimal a = new Dog();\nSystem.out.println(new Printer().print(a));', 'which overload runs?'), caption: '<p>The object is a <code>Dog</code>, but the variable is declared as <code>Animal</code>.</p>' },
            { title: 'Answer 4: print(Animal)', html: '<pre><code class="language-bash">print(Animal)</code></pre>', caption: '<p>Overloads are chosen at compile time from the <em>declared</em> type of the argument. Java has single dispatch: only the receiver (the object before the dot) is looked at at run time. This is why the Visitor pattern exists (lesson 7.5).</p>' },
            { title: 'Puzzle 5: calling the parent version', html: puzzle('class Dog extends Animal {\n    @Override String speak() { return "Woof"; }\n    String parentSpeak()     { return super.speak(); }\n}\nSystem.out.println(((Dog) a).parentSpeak());', 'what does it print?'), caption: '<p><code>super.speak()</code> names the superclass version explicitly.</p>' },
            { title: 'Answer 5: ...', html: '<pre><code class="language-bash">...</code></pre>', caption: '<p><code>super.m()</code> is not dynamically dispatched: it always calls the superclass implementation, <code>Animal.speak()</code>, which returns <code>"..."</code>. Code outside the class cannot do this; it always gets the override.</p>' }
          ]
        }
      },
      {
        id: 'casts',
        title: 'Casts: what the compiler checks and what the JVM checks',
        html: `
<p>The compiler only knows declared types. Calling a method that the declared type lacks is a <strong>compile-time</strong> error from <code>javac</code>, whatever the object really is:</p>
<pre><code class="language-java">Animal animal = new Dog();
animal.sayHi();   // error: cannot find symbol  (symbol: method sayHi())</code></pre>
<p>A downcast tells the compiler "trust me". The JVM checks the claim at run time:</p>
<pre><code class="language-java">Animal plain = new Animal();
Dog d = (Dog) plain;
// ClassCastException: class Animal cannot be cast to class Dog</code></pre>
<p>Since Java 16, pattern matching for <code>instanceof</code> combines the test and the cast, so you can't get one without the other:</p>
<pre><code class="language-java">if (a instanceof Dog dog) {
    System.out.println(dog.speak());   // dog is in scope only where the test passed
}</code></pre>
<p>Better still, avoid the downcast: put the behaviour in the type (an overridden method), or use a sealed hierarchy with a pattern <code>switch</code> (lesson 1.9).</p>`,
        widget: {
          type: 'codecompare',
          title: 'Upcasting and downcasting (notes, Java pp.19–20)',
          intro: '<p>The notes explain upcasting with this program and describe downcasting in the text around it. Check the comment on line 17 and the claims listed under the code.</p>',
          lang: 'java',
          buggy:
'class Animal {\n' +
'    public void speak() {\n' +
'        System.out.println("Hello");\n' +
'    }\n' +
'}\n' +
'\n' +
'class Dog extends Animal {\n' +
'    public void sayHi() {\n' +
'        System.out.println("Hi");\n' +
'    }\n' +
'}\n' +
'\n' +
'public class Main {\n' +
'    public static void main(String[] args) {\n' +
'        Dog dog = new Dog();\n' +
'        Animal animal = dog; /* Upcasting */\n' +
'        animal.sayHi(); /* this will throw error as JVM does not know if Dog has sayHi() */\n' +
'    }\n' +
'}\n' +
'// Notes: "Downcasting ... is done using the instanceof operator and the cast operator."\n' +
'// Notes: "we can use downcasting to add objects of a subclass to a generic collection of a superclass."\n',
          bugs: [
            { lines: [17], text: '<strong>Compile-time, not the JVM.</strong> The program never runs: <code>javac</code> rejects line 17 with <code>error: cannot find symbol … method sayHi()</code>, because the declared type <code>Animal</code> has no such method. The JVM is never asked.' },
            { lines: [20], text: '<strong><code>instanceof</code> is optional.</strong> A downcast is just the cast operator. <code>instanceof</code> is how you make it safe; without it, a wrong cast throws <code>ClassCastException</code> at run time. Since Java 16, <code>if (a instanceof Dog d)</code> does both in one step.' },
            { lines: [21], text: '<strong>That is upcasting.</strong> Adding a <code>Dog</code> to a <code>List&lt;Animal&gt;</code> needs no cast at all: <code>zoo.add(new Dog())</code> compiles and works.' }
          ],
          fixed:
'Animal animal = new Dog();     // upcast: implicit and always safe\n' +
'animal.speak();                // fine: Animal declares speak()\n' +
'\n' +
'if (animal instanceof Dog dog) {   // Java 16+: test and cast together\n' +
'    dog.sayHi();\n' +
'}\n' +
'\n' +
'List<Animal> zoo = new ArrayList<>();\n' +
'zoo.add(new Dog());            // no cast needed\n',
          fixedNote: '<p>Checked on JDK 25: the original fails to compile with <code>cannot find symbol</code>; the fixed version prints <code>Hi</code>, and <code>zoo.add(new Dog())</code> compiles.</p>'
        }
      },
      {
        id: 'interfaces',
        title: 'Abstract classes, interfaces and default methods',
        html: `
<p>An <strong>abstract class</strong> can hold state (fields), constructors and a mix of finished and abstract methods. A class can extend only one.
An <strong>interface</strong> describes a capability; a class can implement many. Interfaces gained more power over time:</p>
<ul>
<li><strong>Java 8</strong>: <dfn data-g="default-method">default methods</dfn> (with a body) and <code>static</code> methods. Default methods let the JDK add <code>forEach</code> and <code>stream()</code> to existing interfaces without breaking every implementation.</li>
<li><strong>Java 9</strong>: <code>private</code> methods, so default methods can share helper code without exposing it.</li>
<li><strong>Java 17</strong>: <code>sealed</code> interfaces that list their permitted implementations (lesson 1.9).</li>
</ul>
<pre><code class="language-java">interface Greeter {
    default String hello(String n) { return wrap("Hello, " + n); }
    default String bye(String n)   { return wrap("Bye, " + n); }
    private String wrap(String s)  { return "[" + s + "]"; }   // Java 9+
    static Greeter create()        { return new Greeter() {}; }
}
// Greeter.create().hello("Ana") → "[Hello, Ana]"</code></pre>
<p>Interfaces still cannot hold instance state. If several implementations share <em>fields</em>, an abstract class (or a helper object, see composition below) is the right tool.</p>
<div class="callout"><span class="callout-title">Worked example: the diamond</span>
<pre><code class="language-java">interface InterfaceA { default String greet() { return "Hi from A"; } }
interface InterfaceB { default String greet() { return "Hi from B"; } }
class Child implements InterfaceA, InterfaceB { }   // does it compile?</code></pre>
<p>No. javac 25: <code>types InterfaceA and InterfaceB are incompatible; class Child inherits unrelated defaults for greet() from types InterfaceA and InterfaceB</code>. The class must override <code>greet()</code>, and may pick one parent with <code>InterfaceA.super.greet()</code>.
Two other rules settle most cases without your help: a method from a <strong>class</strong> beats any default method, and a default in a <strong>more specific</strong> interface (one that extends the other) wins. Try the resolver.</p></div>`,
        widget: {
          type: 'decision',
          title: 'Default-method resolver',
          intro: '<p>A class ends up with two or more methods with the same signature. Which one runs, or does it fail to compile? (Each result was checked with javac 25.)</p>',
          start: 'q1',
          nodes: {
            q1: { q: 'Does the class, or one of its superclasses, declare a concrete method with this signature?', options: [{ label: 'Yes', result: 'classWins' }, { label: 'No, only interfaces provide it', next: 'q2' }] },
            q2: { q: 'How many interfaces offer a default method with this signature?', options: [{ label: 'Just one', result: 'single' }, { label: 'Two or more', next: 'q3' }] },
            q3: { q: 'Does one of those interfaces extend the other (for example Dog extends Animal, both with a default)?', options: [{ label: 'Yes', result: 'specific' }, { label: 'No, they are unrelated', next: 'q4' }] },
            q4: { q: 'Does the class override the method itself?', options: [{ label: 'Yes', result: 'override' }, { label: 'No', result: 'error' }] }
          },
          results: {
            classWins: { title: 'The class method wins', html: '<p><code>class Main2 extends BaseClass implements BaseInterface</code> prints <code>Hello from Class</code>: the inherited class method takes priority, and the default is ignored. This is why adding a default method to an interface cannot break a class that already has that method.</p>' },
            single: { title: 'That default is inherited', html: '<p>No conflict: the class inherits the one default method. It can still override it.</p>' },
            specific: { title: 'The most specific interface wins', html: '<p>With <code>interface Dog extends Animal</code> and <code>class Puppy implements Animal, Dog</code>, <code>new Puppy().sound()</code> prints <code>Woof</code> (Dog\'s default). Dog\'s version overrides Animal\'s, so there is no conflict.</p>' },
            override: { title: 'Compiles: your override runs', html: '<p>Your method runs. Inside it, <code>InterfaceA.super.greet()</code> calls A\'s default explicitly. On JDK 25, <code>return InterfaceA.super.greet() + " (chosen by Child)"</code> printed <code>Hi from A (chosen by Child)</code>.</p>' },
            error: { title: 'Compile error: you must override', html: '<p>javac: <code>class Child inherits unrelated defaults for greet() from types InterfaceA and InterfaceB</code>. Add an override. (One special case: if an abstract superclass declares the method abstractly, the class must implement it anyway, so the conflict never arises; JLS 8.4.8.4.)</p>' }
          }
        }
      },
      {
        id: 'composition',
        title: 'Composition over inheritance',
        html: `
<p>Inheritance couples a subclass to its superclass's <em>implementation</em>, not just its interface. <dfn data-g="composition">Composition</dfn> (HAS-A) holds the other object in a field and forwards calls to it, so you depend only on its public contract.</p>
<div class="callout"><span class="callout-title">Worked example: a set that counts additions</span>
<p>We want a <code>HashSet</code> that counts how many elements were ever added. The inheritance version overrides both <code>add</code> and <code>addAll</code>:</p>
<pre><code class="language-java">class CountingSet&lt;E&gt; extends HashSet&lt;E&gt; {
    int addCount = 0;
    @Override public boolean add(E e) { addCount++; return super.add(e); }
    @Override public boolean addAll(Collection&lt;? extends E&gt; c) {
        addCount += c.size();
        return super.addAll(c);
    }
}
CountingSet&lt;String&gt; s = new CountingSet&lt;&gt;();
s.addAll(List.of("a", "b", "c"));
// addCount = 6, size = 3</code></pre>
<p>Why 6? <code>HashSet</code> inherits <code>addAll</code> from <code>AbstractCollection</code>, which calls <code>add</code> for each element, and that call is dispatched to <em>our</em> override (puzzle 1 again). Each element is counted twice.
The same counter written with composition, wrapping a <code>Set</code> field and forwarding to it, reports <code>addCount = 3</code>, and it keeps working whatever the wrapped set does internally.</p>
<p><span class="uncertain">This is the classic example Joshua Bloch uses in <em>Effective Java</em> to argue for composition.</span></p></div>
<p><strong>When is inheritance right?</strong> When the subclass truly IS-A superclass everywhere the superclass is used (Liskov substitution, lesson 7.1), and the superclass was designed to be extended. <code>java.util.Stack extends Vector</code> is the textbook counter-example: a stack inherits <code>insertElementAt</code>, so <code>stack.insertElementAt("sneaky", 0)</code> compiles and puts an element at the bottom (JDK 25 prints <code>[sneaky, a, b]</code>). Use <code>ArrayDeque</code> instead (lesson 3.2).</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (notes, Java pp.61–62): the IS-A/HAS-A table</span>
<p>The notes' table says IS-A has "Static (compile-time)" binding and HAS-A has "Dynamic (run-time)" binding. That is backwards at best: inheritance (with overriding) is exactly what gives you run-time dispatch; composition just calls methods on a field.
The same pages give "Library HAS-A Student" as aggregation after using "Library and Book" a page earlier; Library–Book is the clearer example.</p></aside>`
      },
      {
        id: 'mistakes',
        title: 'Common mistakes and going deeper',
        html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"Overloading is performed within a single class."</strong> (notes, Java p.11) It also works across a hierarchy; the Code p.33 puzzle is an overload between parent and child.</li>
<li><strong>Expecting <code>static</code> methods to be overridden.</strong> They are hidden. Declaring an instance method that "overrides" a static one is a compile error: <code>overridden method is static</code>.</li>
<li><strong>Narrowing access in an override</strong>: <code>void f()</code> overriding <code>public void f()</code> fails with <code>attempting to assign weaker access privileges; was public</code>.</li>
<li><strong>Forgetting <code>@Override</code></strong>, so a typo or a different parameter type silently creates an overload (lesson 1.4 shows the <code>equals(Student)</code> version of this bug).</li>
<li><strong>Downcasting to put a subclass into a superclass collection</strong>: no cast is needed.</li>
<li><strong>Using inheritance just to reuse code</strong> when the subtype is not substitutable.</li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: "interfaces have only abstract methods"</span>
<p>True before Java 8. Since 8: <code>default</code> and <code>static</code> methods; since 9: <code>private</code> methods; since 17: <code>sealed</code> interfaces. Cast-after-<code>instanceof</code> has been replaceable by pattern matching since 16.</p></aside>
<details class="deeper"><summary>🔬 Go deeper: fragile base classes, dispatch, "100% OO"</summary><div>
<p><strong>Fragile base class.</strong> The counting-set bug appears without any change to your code if a superclass changes which of its methods call which. Classes meant for extension should document their self-use; classes not meant for it should be <code>final</code>.</p>
<p><strong>How dispatch is found.</strong> The compiler records the method signature chosen by overload resolution. At run time, the JVM starts from the object's class and walks up the hierarchy to find an implementation of that exact signature (JLS 15.12.4). The JIT often removes the lookup by inlining when only one or two classes are seen (lesson 1.1).</p>
<p><strong>Is Java "100% object-oriented"?</strong> No: primitives are not objects, and static members belong to no object. These are deliberate trade-offs for speed and simplicity.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Overloading vs overriding: which is resolved when?" Overloads at compile time from declared argument types (phases: exact/widening, boxing, varargs). Overrides at run time from the receiver's class. Statics and fields: hidden, compile time.</li>
<li>"Abstract class or interface with default methods?" Interface for a capability, multiple implementation, and API evolution; abstract class when implementations share state or constructor logic. Often both: an interface plus an abstract skeleton.</li>
<li>Senior: "Why does <code>Stack extends Vector</code> count as a design mistake?" It exposes operations that break the stack's rules; composition (or <code>ArrayDeque</code>) would hide them.</li></ul></aside>`
      }
    ],
    takeaways: [
      'Instance methods are overridden and dispatched at run time; static methods and fields are hidden and chosen from the declared type.',
      'Overloads are chosen at compile time from declared argument types: first without boxing/varargs (widening allowed), then with boxing, then varargs.',
      'Calling a method the declared type lacks is a javac error; a bad downcast is a run-time ClassCastException. Prefer <code>instanceof</code> patterns.',
      'Default methods: a class method wins; a more specific interface wins; otherwise you must override (and may call <code>X.super.m()</code>).',
      'Interfaces: default/static (8), private (9), sealed (17). Abstract classes can hold state.',
      'Prefer composition when the subtype is not truly substitutable; inheritance exposes you to the superclass\'s self-calls.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: '<code>Animal a = new Dog();</code> Both classes declare <code>static String describe()</code>. What does <code>a.describe()</code> return?',
        choices: ['Animal\'s version', 'Dog\'s version', 'It does not compile', 'It throws at run time'], answer: 0,
        explain: '<p>Static methods are hidden, not overridden. The compiler picks the method from the declared type, <code>Animal</code>. (javac warns that the call should be qualified by the type name.)</p>' },
      { id: 'q2', type: 'mcq', prompt: 'Overloads <code>m(long)</code>, <code>m(Integer)</code> and <code>m(int...)</code> exist. Which runs for <code>m(5)</code>?',
        choices: ['m(long)', 'm(Integer)', 'm(int...)', 'Compile error: ambiguous'], answer: 0,
        explain: '<p>Phase 1 of overload resolution allows widening but not boxing or varargs, and <code>int</code> → <code>long</code> is widening. Boxing and varargs are tried only if phase 1 finds nothing.</p>' },
      { id: 'q3', type: 'mcq', prompt: '<code>Parent</code> has <code>test(int)</code>; <code>Child extends Parent</code> adds <code>test(Integer)</code>. What does <code>new Child().test(1)</code> print?',
        choices: ['Inside Parent', 'Inside child', 'Compile error: ambiguous', 'Both lines'], answer: 0,
        explain: '<p>The two methods are overloads, not an override. Phase 1 (no boxing) finds the inherited <code>test(int)</code>. Run on JDK 25: <code>Inside Parent</code>.</p>' },
      { id: 'q4', type: 'mcq', prompt: '<code>print(Animal)</code> and <code>print(Dog)</code> are overloads. <code>Animal a = new Dog();</code> Which runs for <code>print(a)</code>?',
        choices: ['print(Animal)', 'print(Dog)', 'Both', 'Compile error'], answer: 0,
        explain: '<p>Overloads are selected at compile time from the declared argument type, <code>Animal</code>. Only the receiver is dispatched at run time.</p>' },
      { id: 'q5', type: 'tf', prompt: 'In the notes\' example, <code>animal.sayHi()</code> (where <code>animal</code> is declared as <code>Animal</code>) compiles, then fails at run time because the JVM cannot find the method.', answer: false,
        explain: '<p>False. It is a compile-time error from javac: <code>cannot find symbol</code>. The compiler only knows the declared type.</p>' },
      { id: 'q6', type: 'fill', prompt: 'Since which Java version can interfaces declare <code>private</code> methods? (number only)',
        answer: '9', accept: ['java 9', 'jdk 9'],
        explain: '<p>Java 9. Default and static interface methods came in Java 8.</p>' },
      { id: 'q7', type: 'mcq', prompt: '<code>class Child implements A, B {}</code> where unrelated interfaces A and B both have <code>default void greet()</code>. What happens?',
        choices: ['Compile error until Child overrides greet()', 'A\'s version runs because it is listed first', 'B\'s version runs because it is listed last', 'Both run, in order'], answer: 0,
        explain: '<p>javac reports that Child "inherits unrelated defaults for greet()". Override it; inside, <code>A.super.greet()</code> can delegate to one of them.</p>' },
      { id: 'q8', type: 'mcq', prompt: 'A class extends <code>BaseClass</code> (with <code>public void hello()</code>) and implements <code>BaseInterface</code> (with <code>default void hello()</code>). Which <code>hello</code> runs?',
        choices: ['BaseClass\'s', 'BaseInterface\'s', 'Compile error', 'Whichever was declared last'], answer: 0,
        explain: '<p>Class methods win over default methods. JDK 25 printed <code>Hello from Class</code>.</p>' },
      { id: 'q9', type: 'scenario', stem: '<p>A <code>CountingSet extends HashSet</code> overrides <code>add</code> (count + 1) and <code>addAll</code> (count + c.size()). After <code>addAll(List.of("a", "b", "c"))</code> the count is 6, not 3.</p>',
        prompt: 'What is the root cause, and the most robust fix?',
        choices: ['HashSet.addAll calls add internally; wrap a Set in a field and forward to it (composition)', 'HashSet has a bug; call addAll twice and halve the result', 'List.of returns duplicates; use a Set argument', 'The count field is not volatile; make it volatile'], answer: 0,
        explain: '<p><code>addAll</code> (from <code>AbstractCollection</code>) calls <code>add</code> per element, which dispatches to the override. Removing the <code>addAll</code> override would "fix" it but depends on an implementation detail. A forwarding wrapper (composition) counted 3 on JDK 25 and does not care how the inner set works.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'Overloading vs overriding: when is each resolved?', back: 'Overloading: compile time, from declared argument types. Overriding: run time, from the object\'s class.' },
      { id: 'f2', front: 'The three overload-resolution phases (JLS 15.12.2)?', back: '1: no boxing, no varargs (widening allowed). 2: boxing/unboxing allowed. 3: varargs. The first phase with a match wins.' },
      { id: 'f3', front: 'Can static methods be overridden?', back: 'No, they are hidden. The call is chosen from the declared type. Fields are hidden the same way.' },
      { id: 'f4', front: 'Default-method conflict rules?', back: 'Class method wins; more specific interface wins; otherwise compile error until the class overrides (it can call X.super.m()).' },
      { id: 'f5', front: 'What can interfaces contain, by version?', back: 'Abstract methods and constants; default and static methods (8); private methods (9); sealed (17). No instance fields.' },
      { id: 'f6', front: 'Missing method via supertype reference vs bad downcast?', back: 'Missing method: javac "cannot find symbol". Bad downcast: ClassCastException at run time.' },
      { id: 'f7', front: 'IS-A vs HAS-A?', back: 'IS-A = inheritance (extends/implements), enables dynamic dispatch, tight coupling. HAS-A = a field you delegate to (composition/aggregation), looser coupling.' },
      { id: 'f8', front: 'Why prefer composition over inheritance?', back: 'A subclass depends on its superclass\'s implementation (self-calls); a wrapper depends only on the public contract.' },
      { id: 'f9', front: 'What does <code>super.m()</code> call?', back: 'The superclass implementation, without dynamic dispatch.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Resolve the diamond.</strong> <code>interface Camera { default String name() { return "camera"; } }</code> and <code>interface Phone { default String name() { return "phone"; } }</code>. Write <code>class SmartPhone implements Camera, Phone</code> so that <code>name()</code> returns <code>"phone with camera"</code>, reusing both defaults.</p>',
        hint: '<p>Inside the override, <code>X.super.name()</code> calls interface X\'s default.</p>',
        solution: '<pre><code class="language-java">class SmartPhone implements Camera, Phone {\n    @Override public String name() {\n        return Phone.super.name() + " with " + Camera.super.name();\n    }\n}</code></pre><p>Without the override, javac reports that SmartPhone inherits unrelated defaults for <code>name()</code>.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Refactor to composition.</strong> Rewrite <code>CountingSet extends HashSet</code> as a class that implements <code>Set&lt;E&gt;</code> by forwarding to a wrapped set, so that <code>addAll</code> of three elements counts 3. Which methods must count?</p>',
        solution: '<p>Hold <code>private final Set&lt;E&gt; inner</code> and implement every <code>Set</code> method by forwarding to it (a reusable <code>ForwardingSet</code> base class keeps this short). Count in <code>add</code> (+1) and <code>addAll</code> (+<code>c.size()</code>). Because <code>inner.addAll</code> calls <code>inner.add</code>, not ours, nothing is counted twice: the JDK 25 run printed <code>addCount = 3</code>.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '3, 10–11, 19–20, 55–56, 61–62', note: 'OOP, casting, diamond, IS-A/HAS-A; corrected' },
      { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '33', note: 'overloading with inheritance puzzle' },
      { kind: 'web', title: 'JLS SE 25 Chapter 8 (§8.3 field hiding, §8.4.8 inheritance, overriding and hiding, §8.4.8.4 override-equivalent methods)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JLS SE 25 Chapter 15 (§15.12.2 overload resolution phases, §15.12.3 TypeName.super, §15.12.4 run-time evaluation)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JLS SE 25 Chapter 9 (interfaces: default, static and private methods)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-9.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 394: Pattern Matching for instanceof', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/394', retrieved: '2026-12-02' },
      { kind: 'web', title: 'JEP 409: Sealed Classes', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/409', retrieved: '2026-12-02' },
      { kind: 'note', title: 'Verified by running', note: 'All five dispatch puzzles, the Code p.33 puzzle, the casting errors, the diamond and class-wins cases, the private interface method, the counting-set (6 vs 3) and the Stack.insertElementAt demo were compiled and run on Temurin 25.0.5.1 on 2026-12-07.' }
    ]
  });
})();
