/* Lesson 7.2 — Creational patterns: Singleton (variants, attacks, defences), Factory Method, Abstract Factory, Builder, Prototype.
   Facts: Java Object Serialization Specification ch. 3 (SE 25), JLS SE 25 §8.9, the "Double-Checked Locking is Broken"
   Declaration and the JSR-133 FAQ, Object.clone javadoc (SE 25), Spring bean scopes, refactoring.guru factory comparison,
   D. Peters' GoF course notes (MUN). Every outcome below (races, attacks, copies, compile errors) was run on
   Temurin 25.0.5.1 on 2026-12-08. The DCL reordering itself is a memory-model permission, taken from the sources, not reproduced. */
(function () {
  // Three columns: thread 1, shared memory, thread 2 (for the DCL stepper).
  function race(o) {
    var s = '<svg viewBox="0 0 640 230" style="width:100%;max-width:640px" role="img"><title>' + o.alt + '</title>';
    [['Thread 1', 10], ['Shared memory', 222], ['Thread 2', 434]].forEach(function (c) {
      s += '<rect x="' + c[1] + '" y="8" width="196" height="214" rx="8" style="fill:none;stroke:currentColor;stroke-dasharray:' + (c[0] === 'Shared memory' ? 'none' : '5 4') + '"/>' +
        '<text x="' + (c[1] + 98) + '" y="30" text-anchor="middle" font-size="13" font-weight="700">' + c[0] + '</text>';
    });
    [[o.t1, 10], [o.mem, 222], [o.t2, 434]].forEach(function (col) {
      (col[0] || []).forEach(function (line, i) {
        var hot = line.charAt(0) === '!'; var t = hot ? line.slice(1) : line;
        if (hot) s += '<rect x="' + (col[1] + 6) + '" y="' + (44 + i * 30) + '" width="184" height="26" rx="4" style="fill:var(--code-bg);stroke:currentColor;stroke-width:1.5"/>';
        s += '<text x="' + (col[1] + 98) + '" y="' + (62 + i * 30) + '" text-anchor="middle" font-size="12"' + (hot ? ' font-weight="700"' : '') + '>' + t + '</text>';
      });
    });
    return s + '</svg>';
  }
  // Variables and heap objects with reference arrows (for the copy stepper).
  function heap(o) {
    var s = '<svg viewBox="0 0 640 220" style="width:100%;max-width:640px" role="img"><title>' + o.alt + '</title>' +
      '<defs><marker id="l72arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>' +
      '<text x="50" y="18" text-anchor="middle" font-size="12" font-weight="700">variables</text>' +
      '<text x="410" y="18" text-anchor="middle" font-size="12" font-weight="700">heap objects</text>';
    var n = o.nodes;
    Object.keys(n).forEach(function (k) {
      var b = n[k];
      s += '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="40" rx="6" style="fill:' + (b[4] ? 'var(--code-bg)' : 'var(--surface)') + ';stroke:currentColor"/>' +
        '<text x="' + (b[0] + b[2] / 2) + '" y="' + (b[1] + 25) + '" text-anchor="middle" font-size="12">' + b[3] + '</text>';
    });
    o.edges.forEach(function (e) {
      var a = n[e[0]], b = n[e[1]];
      var x1 = a[0] + a[2], y1 = a[1] + 20, x2 = b[0] - 2, y2 = b[1] + 20;
      s += '<path d="M' + x1 + ',' + y1 + ' C' + (x1 + 40) + ',' + y1 + ' ' + (x2 - 40) + ',' + y2 + ' ' + x2 + ',' + y2 + '" fill="none" stroke="currentColor" stroke-width="1.6" marker-end="url(#l72arr)"/>';
    });
    return s + '</svg>';
  }

  var attackRows = [
    ['Private constructor only', 'Reflection: setAccessible(true) + newInstance()', 'A second instance is created'],
    ['Constructor guard: throw if INSTANCE != null', 'Reflection', 'InvocationTargetException caused by IllegalStateException'],
    ['enum', 'Reflection', 'IllegalArgumentException: Cannot reflectively create enum objects'],
    ['Serializable, no readResolve', 'Serialize, then deserialize', 'Different instance (== is false)'],
    ['private Object readResolve()', 'Serialize, then deserialize', 'Same instance (== is true)'],
    ['protected Object readResolve()', 'Serialize, then deserialize', 'Same instance (== is true)'],
    ['enum', 'Serialize, then deserialize', 'Same instance (== is true)'],
    ['Inherits clone() from a Cloneable superclass', 'clone()', 'New instance (== is false)'],
    ['Overrides clone() to throw', 'clone()', 'CloneNotSupportedException'],
    ['enum', 'clone() (callable only inside the enum)', 'CloneNotSupportedException; Enum.clone is final']
  ];
  function attackFrame(caption, marks) {
    return { caption: caption, tables: [{ title: 'Attack × defence on JDK 25', columns: ['Defence', 'Attack', 'Result'], rows: attackRows, mark: { rows: marks } }] };
  }

  LP.registerLesson({
    id: '7.2',
    title: 'Creational patterns',
    objectives: [
      'Rank the singleton variants by thread safety and laziness, and fix the notes\' versions that do not compile.',
      'Defend a singleton against reflection, serialization and cloning, and explain why an enum survives all three.',
      'Tell a simple factory, a static creation method, Factory Method and Abstract Factory apart, with a JDK example of each.',
      'Choose between Bloch\'s builder, the GoF Builder and a record for a given object.',
      'Distinguish aliasing, shallow copy and deep copy, and predict what each shares.'
    ],
    sections: [
      {
        id: 'why',
        title: 'Creational patterns: who calls new, and when',
        html: `
<p>A <dfn data-g="design-pattern">design pattern</dfn> is a named solution to a design problem that keeps coming back. The 1994 "Gang of Four" (GoF) book by Gamma, Helm, Johnson and Vlissides catalogued 23 of them in three groups: <em>creational</em> (this lesson), <em>structural</em> (7.3) and <em>behavioural</em> (7.4 and 7.5).</p>
<p>Creational patterns answer one question: who decides which class gets instantiated, and when? Writing <code>new MySqlOrderRepository()</code> inside business code hard-wires that decision (the DIP problem from lesson 7.1). Each pattern below moves the decision somewhere more useful: to a single shared instance, to a subclass, to a family object, to a step-by-step builder, or to an existing object you copy.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>In a Spring application the container already does most of this: it creates beans, keeps one per bean definition, and injects them. You still need these patterns for library code, for code outside the container, and to understand what the container is doing (lessons 13.1–13.3). And interviewers love them.</p></aside>`
      },
      {
        id: 'singleton',
        title: 'Singleton: five variants, from broken to bulletproof',
        html: `
<p>A <dfn data-g="singleton">Singleton</dfn> ensures one instance of a class and gives a global way to reach it. The notes (DP pp.1–3) walk up a ladder of variants. Here is the ladder with each rung checked on JDK 25:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Variant</th><th scope="col">Thread-safe?</th><th scope="col">Lazy?</th><th scope="col">Verdict</th></tr></thead><tbody>
<tr><td>Eager: <code>private static final Resource INSTANCE = new Resource();</code></td><td>Yes (class initialisation)</td><td>Created when the class is initialised</td><td>Fine when the object is cheap</td></tr>
<tr><td>Lazy, unsynchronised: <code>if (rs == null) rs = new Resource();</code></td><td><strong>No</strong></td><td>Yes</td><td>Broken under concurrency</td></tr>
<tr><td><code>synchronized</code> on <code>Resource.class</code></td><td>Yes</td><td>Yes</td><td>Correct; every call takes the lock</td></tr>
<tr><td>Double-checked locking with <code>volatile</code></td><td>Yes, from Java 5</td><td>Yes</td><td>Correct but fiddly</td></tr>
<tr><td>Holder idiom (static nested class)</td><td>Yes</td><td>Yes, on first <code>getInstance()</code></td><td><strong>Default for lazy</strong></td></tr>
<tr><td><code>enum</code> with one constant</td><td>Yes</td><td>Created when the enum class is initialised</td><td><strong>Default overall</strong>: survives every attack below</td></tr>
</tbody></table></div>
<div class="callout"><span class="callout-title">Worked example: how many instances does a race create?</span>
<p>Eight threads wait at a <code>CountDownLatch</code>, then all call <code>getResource()</code> at once. The constructor sleeps 50 ms to stand in for "heavy" set-up (the notes' "DB/IO object").</p>
<ul>
<li>Lazy, unsynchronised: <strong>8 instances</strong> created, in each of 3 runs. Every thread saw <code>rs == null</code> before any constructor finished.</li>
<li><code>synchronized (LazySync.class)</code>: <strong>1</strong>.</li>
<li>Double-checked locking with a <code>volatile</code> field: <strong>1</strong>.</li>
</ul></div>
<p><dfn data-g="double-checked-locking">Double-checked locking</dfn> (DCL) tries to avoid taking the lock once the instance exists: check without the lock, lock, check again. Without <code>volatile</code> it is broken, for a subtler reason than the race above. The Java Memory Model (lesson 6.2) lets another thread see the <em>reference</em> to the new object before it sees the writes the constructor made, so it can use an object whose fields still hold default values (<code>null</code>, 0, <code>false</code>).
Making the field <code>volatile</code> adds the happens-before edge that forbids this, but only under the Java 5+ memory model. Step through it:</p>`,
        widget: {
          type: 'stepper',
          title: 'Double-checked locking without volatile',
          intro: '<p>This interleaving is <em>permitted</em> by the memory model, as the DCL Declaration (Pugh, Bloch, Lea et al.) explains. It is rare and hardware-dependent; we did not reproduce it, so treat this as the specification\'s worst case, not a measured run.</p>',
          steps: [
            { title: 'Both threads arrive', html: race({ alt: 'Thread 1 and thread 2 both call getResource. Shared memory: rs is null.', t1: ['getResource()', '!check 1: rs == null', 'lock Resource.class'], mem: ['!rs = null'], t2: ['getResource()', '(not scheduled yet)'] }),
              caption: '<p>Thread 1 finds <code>rs == null</code>, takes the lock, and checks again. Thread 2 has not run yet.</p>' },
            { title: 'Thread 1 runs new Resource()', html: race({ alt: 'Thread 1 executes new Resource: memory holds a new object whose config field is still null, and the constructor is writing config.', t1: ['inside the lock', '!rs = new Resource()', 'constructor: config = load()'], mem: ['object #1 allocated', '!#1.config = null (default)', 'rs = null'], t2: ['(not scheduled yet)'] }),
              caption: '<p><code>new Resource()</code> allocates an object (fields at default values), runs the constructor, and assigns the reference to <code>rs</code>. Those are separate writes.</p>' },
            { title: 'The reference becomes visible first', html: race({ alt: 'Without volatile, thread 2 may see rs pointing at object 1 before it sees config being set.', t1: ['constructor still', 'writing config…'], mem: ['!rs = #1 (visible to T2)', '!#1.config = null (as seen by T2)'], t2: ['getResource()', '!check 1: rs != null', 'skip the lock!'] }),
              caption: '<p>Without <code>volatile</code>, nothing orders the write to <code>rs</code> after the constructor\'s writes <em>as seen by another thread</em>. Thread 2 can see a non-null <code>rs</code> while <code>config</code> still looks <code>null</code>. Its first check passes, so it never takes the lock.</p>' },
            { title: 'Thread 2 uses a half-built object', html: race({ alt: 'Thread 2 returns object 1 and calls config.get, which fails with a NullPointerException.', t1: ['returns #1', '(fully built)'], mem: ['rs = #1', '#1.config = {…} (T1 view)'], t2: ['returns #1', '!rs.config.get("region")', '!NullPointerException'] }),
              caption: '<p>Thread 2 returns the object and reads <code>config</code>: <code>null</code>. The bug depends on timing, the JIT and the CPU, which is why it slips through tests.</p>' },
            { title: 'The fix: volatile (Java 5+)', html: race({ alt: 'With volatile, the write to rs happens after the constructor writes, and thread 2 reading rs sees the fully built object.', t1: ['constructor finishes', '!volatile write: rs = #1'], mem: ['#1.config = {…}', '!rs = #1 (volatile)'], t2: ['!volatile read: rs', 'sees config = {…}'] }),
              caption: '<p>With <code>private static volatile Resource rs</code>, everything thread 1 wrote before the volatile write is visible to any thread that reads the new value. The JSR-133 FAQ adds that there is still little reason to write DCL: the holder idiom is simpler and just as lazy.</p>' }
          ]
        }
      },
      {
        id: 'holder-enum',
        title: 'Holder idiom and enum: the two defaults',
        html: `
<pre><code class="language-java">public final class Registry {                       // holder idiom
    private Registry() { }
    private static final class Holder {
        static final Registry INSTANCE = new Registry();
    }
    public static Registry getInstance() { return Holder.INSTANCE; }
}

public enum Resource {                               // enum singleton
    INSTANCE;
    private final Map&lt;String, String&gt; settings = Map.of("region", "eu-west-1");
    public String get(String key) { return settings.get(key); }
}</code></pre>
<p>The <dfn data-g="holder-idiom">holder idiom</dfn> relies on <dfn data-g="class-initialization">class initialisation</dfn> (lesson 1.7): the JVM initialises <code>Holder</code> once, under a lock, the first time <code>getInstance()</code> touches it, and the result is safely visible to every thread. No <code>volatile</code>, no <code>synchronized</code> in your code.</p>
<div class="callout"><span class="callout-title">Worked example: how lazy is "lazy"?</span>
<p>Both classes below also have a static <code>version()</code> method. On JDK 25:</p>
<ul>
<li>Calling <code>Registry.version()</code> initialised the outer class but did <strong>not</strong> construct the instance. It was built only when <code>getInstance()</code> ran.</li>
<li>Calling <code>Resource.version()</code> on the enum <strong>did</strong> construct <code>INSTANCE</code>, because enum constants are static fields set during the enum's class initialisation.</li>
</ul>
<p>So the notes' claim (DP p.3) that an enum gives "lazy loading" holds only in the weak sense that nothing happens until something touches the enum class. If laziness matters, use the holder.</p></div>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: double-checked locking before Java 5</span>
<p>Under the original memory model (JDK 1.4 and earlier), DCL was broken even with <code>volatile</code>. JSR-133 redefined <code>volatile</code> in Java 5 so the idiom works. Old articles that say "DCL is always broken" predate that change; articles that show DCL without <code>volatile</code> are simply wrong.</p></aside>`
      },
      {
        id: 'breaking',
        title: 'Breaking a singleton, and defending it',
        html: `
<p>A private constructor stops honest callers, not determined ones. Three standard attacks each produce a second instance; the notes (DP pp.3–6) show two of them. Here is what each attack and defence did on JDK 25:</p>
<ul>
<li><strong>Reflection.</strong> <code>getDeclaredConstructor()</code>, <code>setAccessible(true)</code>, <code>newInstance()</code> builds a second object. A constructor that throws when <code>INSTANCE</code> already exists stops it (the caller sees <code>InvocationTargetException</code> wrapping your exception). Enums are protected by the language: the JLS forbids reflective instantiation of enum classes, and the JDK throws <code>IllegalArgumentException: Cannot reflectively create enum objects</code>.</li>
<li><strong>Serialization.</strong> Deserialising a <code>Serializable</code> singleton creates a new object. A <dfn data-g="read-resolve">readResolve</dfn> method that returns the existing instance fixes it. The serialization spec gives its signature as <code>ANY-ACCESS-MODIFIER Object readResolve() throws ObjectStreamException</code>, and both <code>private</code> and <code>protected</code> versions kept identity in the run. Enums are serialised by name and resolved with <code>Enum.valueOf</code>, so they never duplicate.</li>
<li><strong>Cloning.</strong> <code>Object.clone()</code> is protected, so a singleton that doesn't implement <code>Cloneable</code> is safe by default. The risk is inheriting a public <code>clone()</code> from a <code>Cloneable</code> superclass: that produced a second instance. Override <code>clone()</code> to throw. For enums, <code>Enum.clone()</code> is <code>final</code> and always throws <code>CloneNotSupportedException</code>.</li>
</ul>`,
        widget: {
          type: 'tableviz',
          title: 'Attack × defence matrix (results from JDK 25 runs)',
          intro: '<p>Step through the three attacks. Rows tagged "check" produced a second instance; rows tagged "match" held.</p>',
          frames: [
            attackFrame('Reflection: a private constructor alone does not stop setAccessible(true). A guard in the constructor, or an enum, does.', { 0: 'warn', 1: 'match', 2: 'match' }),
            attackFrame('Serialization: without readResolve, deserialising builds a new object. readResolve with any access modifier returns the existing one; enums need nothing.', { 3: 'warn', 4: 'match', 5: 'match', 6: 'match' }),
            attackFrame('Cloning: only a problem if clone() becomes reachable, e.g. inherited from a Cloneable superclass. Overriding it to throw, or using an enum, stops it.', { 7: 'warn', 8: 'match', 9: 'match' }),
            attackFrame('The enum rows: the only variant that survives all three attacks with no extra code.', { 2: 'key', 6: 'key', 9: 'key' })
          ]
        }
      },
      {
        id: 'notes-bugs',
        title: 'Spot the bugs: the notes\' singleton code',
        html: `
<p>The listing below stitches together the notes' singleton code from pp.2–6. Several parts don't compile, and one runs but is unsafe. Find them before you reveal.</p>`,
        widget: {
          type: 'codecompare',
          title: 'Singleton listings (notes, Design Patterns pp.2–6)',
          intro: '<p>Look at the lock object, the field modifiers, the enum declaration, the <code>readResolve</code> "rule", and the reflection demo\'s output.</p>',
          lang: 'java',
          buggy:
'// p.2: lazy initialisation with double checking\n' +
'public class Resource implements Serializable {\n' +
'    private static Resource rs = null;\n' +
'\n' +
'    private Resource() { }\n' +
'\n' +
'    public static Resource getResource() {\n' +
'        if (rs == null) {                  // check 1\n' +
'            synchronized (this) {\n' +
'                if (rs == null) {          // check 2\n' +
'                    rs = new Resource();\n' +
'                }\n' +
'            }\n' +
'        }\n' +
'        return rs;\n' +
'    }\n' +
'\n' +
'    protected Object readResolve() {       // p.6: "must be protected"\n' +
'        return getResource();\n' +
'    }\n' +
'}\n' +
'\n' +
'// p.3: the enum version\n' +
'class enum Resource {\n' +
'INSTANCE;\n' +
'}\n' +
'\n' +
'// p.4: breaking it with reflection\n' +
'public static void main(String[] args) {\n' +
'    Constructor<?>[] constructors = ReflectionSingleton.class.getDeclaredConstructors();\n' +
'    constructors[0].setAccessible(true);\n' +
'    ReflectionSingleton instanceTwo = (ReflectionSingleton) constructors[0].newInstance();\n' +
'    System.out.println("HashCode of instanceTwo: " + instanceTwo.hashCode());\n' +
'}\n' +
'// Output: HashCode of instanceTwo: 9876543210\n',
          bugs: [
            { lines: [9], text: '<strong>Does not compile.</strong> A static method has no <code>this</code>. javac 25: <code>non-static variable this cannot be referenced from a static context</code>. Lock on <code>Resource.class</code>. The same line appears in all three of the notes\' synchronized listings.' },
            { lines: [3, 11], text: '<strong>Broken DCL.</strong> Without <code>volatile</code> on <code>rs</code>, another thread can see the reference before the constructor\'s writes. The notes add <code>volatile</code> in a later listing, which is the correct fix (Java 5+); better still, use the holder idiom.' },
            { lines: [18], text: '<strong>Wrong rule.</strong> The spec allows <em>any</em> access modifier: <code>ANY-ACCESS-MODIFIER Object readResolve()</code>. A <code>private</code> one kept identity on JDK 25. It is called by <code>ObjectInputStream</code> when it is about to return the object, not "by the JVM itself".' },
            { lines: [24], text: '<strong>Does not compile.</strong> javac 25: <code>as of release 5, \'enum\' is a keyword, and may not be used as an identifier</code>. Write <code>enum Resource { INSTANCE; }</code>. The notes also leave out the main reason to choose an enum: it is immune to reflection and serialization attacks.' },
            { lines: [30, 32], text: '<strong>Does not compile.</strong> <code>ReflectionSingleton</code> is never defined, and <code>newInstance()</code> throws checked exceptions that <code>main</code> neither catches nor declares. javac 25: <code>unreported exception InstantiationException; must be caught or declared to be thrown</code>.' },
            { lines: [35], text: '<strong>Impossible output.</strong> <code>hashCode()</code> returns an <code>int</code>, whose maximum is 2,147,483,647; 9876543210 is larger. The "output" was made up.' }
          ],
          fixed:
'// Default: an enum. Thread-safe, serialization-safe, reflection-proof.\n' +
'public enum Resource {\n' +
'    INSTANCE;\n' +
'    private final Map<String, String> settings = Map.of("region", "eu-west-1");\n' +
'    public String get(String key) { return settings.get(key); }\n' +
'}\n' +
'\n' +
'// When you need laziness or a superclass: holder idiom + guards.\n' +
'public final class Registry implements Serializable {\n' +
'    private Registry() {\n' +
'        if (Holder.INSTANCE != null) throw new IllegalStateException("already created");\n' +
'    }\n' +
'    private static final class Holder { static final Registry INSTANCE = new Registry(); }\n' +
'    public static Registry getInstance() { return Holder.INSTANCE; }\n' +
'    private Object readResolve() { return Holder.INSTANCE; }   // any modifier works\n' +
'}\n' +
'\n' +
'// If you must write DCL: volatile field, class lock, one volatile read on the fast path.\n' +
'private static volatile Resource rs;\n' +
'public static Resource getResource() {\n' +
'    Resource local = rs;\n' +
'    if (local == null) {\n' +
'        synchronized (Resource.class) {\n' +
'            local = rs;\n' +
'            if (local == null) rs = local = new Resource();\n' +
'        }\n' +
'    }\n' +
'    return local;\n' +
'}\n',
          fixedNote: '<p>Checked on JDK 25: <code>Resource.INSTANCE.get("region")</code> returns <code>eu-west-1</code>; reflection on <code>Registry</code> throws <code>IllegalStateException: already created</code> even when it is the <em>first</em> use of the class (the guard triggers the holder\'s initialisation); a serialization round trip returns the same instance.</p>'
        }
      },
      {
        id: 'factories',
        title: 'Four things called "factory"',
        html: `
<p>The notes (DP p.6) define the "factory design pattern" as a method that returns one of several subclasses based on an input. That is useful, but it is a <dfn data-g="simple-factory">simple factory</dfn>, not the GoF pattern. Interviewers probe this difference, so keep four ideas apart:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Name</th><th scope="col">What it is</th><th scope="col">Java example</th></tr></thead><tbody>
<tr><td>Static creation method</td><td>A named alternative to a constructor; may cache or return a hidden subtype. Not overridable.</td><td><code>List.of(1, 2)</code> returned <code>ImmutableCollections$List12</code> and <code>List.of(1, 2, 3)</code> returned <code>ImmutableCollections$ListN</code> on JDK 25; <code>Integer.valueOf</code> caches.</td></tr>
<tr><td>Simple factory</td><td>One method with a conditional that picks the class.</td><td>The notes' <code>ComputerFactory.getComputer("PC", "8GB")</code>.</td></tr>
<tr><td><dfn data-g="factory-method">Factory Method</dfn> (GoF)</td><td>A class declares a creation method; <strong>subclasses override it</strong> to decide which class is created. The rest of the class uses the product without knowing its type.</td><td><code>Collection.iterator()</code>: each collection is a factory for its own iterator.</td></tr>
<tr><td><dfn data-g="abstract-factory">Abstract Factory</dfn> (GoF)</td><td>An interface that creates a <strong>family</strong> of related objects; each implementation creates one matching family.</td><td>A <code>CloudFactory</code> per provider (below).</td></tr>
</tbody></table></div>
<p>A static method cannot be overridden, so a static creation method can never be Factory Method. On JDK 25, the iterator each collection creates is its own private class: <code>ArrayList$Itr</code>, <code>LinkedList$ListItr</code>, <code>HashMap$KeyIterator</code> (for a <code>HashSet</code>), <code>TreeMap$KeyIterator</code> (for a <code>TreeSet</code>) and <code>ArrayDeque$DeqIterator</code>. Code written against <code>Collection</code> never names any of them.</p>
<pre><code class="language-java">abstract class Notifier {
    protected abstract Notification create();             // the factory method
    final String notify(String text) { return create().deliver(text.strip()); }
}
final class EmailNotifier extends Notifier { protected Notification create() { return t -&gt; "email: " + t; } }
final class SmsNotifier   extends Notifier { protected Notification create() { return t -&gt; "sms: " + t; } }
// notify("  Order 42 shipped ")  →  "email: Order 42 shipped"  /  "sms: Order 42 shipped"</code></pre>
<div class="callout"><span class="callout-title">Worked example: an Abstract Factory for cloud providers</span>
<pre><code class="language-java">interface CloudFactory { BlobStore blobStore(); MessageQueue queue(); }

final class AwsFactory implements CloudFactory {
    public BlobStore blobStore()  { return key -&gt; "S3 stored " + key; }
    public MessageQueue queue()   { return msg -&gt; "SQS sent " + msg; }
}
final class AzureFactory implements CloudFactory {
    public BlobStore blobStore()  { return key -&gt; "Blob Storage stored " + key; }
    public MessageQueue queue()   { return msg -&gt; "Service Bus sent " + msg; }
}

static void archive(CloudFactory cloud, String orderId) {
    cloud.blobStore().put("invoice-" + orderId + ".pdf");
    cloud.queue().send("archived " + orderId);
}</code></pre>
<p><code>archive(new AwsFactory(), "A-1001")</code> printed <code>S3 stored invoice-A-1001.pdf</code> then <code>SQS sent archived A-1001</code>; the Azure factory printed the Blob Storage and Service Bus lines. Because one object hands out the whole family, an S3 client can never be paired with an Azure queue by accident. That compatibility guarantee is the point of the pattern.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (from the notes, DP pp.7–10): "a factory of factories" with a downcast</span>
<p>The notes' Abstract Factory has a <code>CarFactory</code> and a <code>BikeFactory</code>, each picking one product by a string, behind a provider that picks the factory by another string. That is two simple factories, not a family. And the client must downcast: <code>Car megaCar = (Car) factory.getVehicle("MegaCar");</code>.
Ask the provider for <code>"Bike"</code> and keep the same cast, and JDK 25 throws <code>ClassCastException: class NormalBike cannot be cast to class Car</code>. If the client needs to know concrete types, the abstraction isn't doing its job.</p></aside>`,
        widget: {
          type: 'decision',
          title: 'Which creational approach?',
          intro: '<p>Answer for the object you are about to create.</p>',
          start: 'q1',
          nodes: {
            q1: { q: 'Must there be exactly one instance for the whole application?', options: [{ label: 'Yes', next: 'q1b' }, { label: 'No', next: 'q2' }] },
            q1b: { q: 'Is the object managed by a DI container such as Spring?', options: [{ label: 'Yes', result: 'container' }, { label: 'No', result: 'single' }] },
            q2: { q: 'Does construction take many parameters, several of them optional, or need validation across fields?', options: [{ label: 'Yes', next: 'q2b' }, { label: 'No', next: 'q3' }] },
            q2b: { q: 'Is it a plain immutable data carrier where every field is required?', options: [{ label: 'Yes', result: 'record' }, { label: 'No', result: 'builder' }] },
            q3: { q: 'Do you create several related objects that must come from the same family (same provider, theme or database)?', options: [{ label: 'Yes', result: 'abstract' }, { label: 'No', next: 'q4' }] },
            q4: { q: 'Is there a reusable base class or framework whose subclasses or plug-ins should decide which product it creates?', options: [{ label: 'Yes', result: 'fm' }, { label: 'No', next: 'q5' }] },
            q5: { q: 'Is it cheaper to copy an already-configured object than to build a new one?', options: [{ label: 'Yes', result: 'proto' }, { label: 'No', result: 'staticf' }] }
          },
          results: {
            container: { title: 'Let the container own it', html: '<p>A Spring singleton is one instance <em>per container per bean definition</em>, not per JVM. Inject it; don\'t add a static <code>getInstance()</code>. Tests can then create their own instance or a fake.</p>' },
            single: { title: 'Enum (or holder idiom)', html: '<p>Use a single-element <code>enum</code>. Use the holder idiom if you need real laziness or a superclass. Prefer passing the instance to the code that needs it over calling a global accessor everywhere, so tests can substitute it.</p>' },
            record: { title: 'A record', html: '<p>A record (Java 16+, lesson 1.6) with a compact constructor for validation: <code>new Money(-1, "EUR")</code> threw <code>IllegalArgumentException: negative amount</code> on JDK 25. Add a static creation method if you want named variants.</p>' },
            builder: { title: 'Bloch\'s builder', html: '<p>A static nested <code>Builder</code> with defaults, fluent setters and a <code>build()</code> that validates and creates an immutable object. See the next section.</p>' },
            abstract: { title: 'Abstract Factory', html: '<p>One interface with a creation method per product; one implementation per family. Inject the factory, so the rest of the code never names a provider.</p>' },
            fm: { title: 'Factory Method', html: '<p>Declare an abstract or overridable creation method in the base class and let subclasses decide. The JDK\'s <code>Collection.iterator()</code> is the classic case.</p>' },
            proto: { title: 'Prototype (copy)', html: '<p>Copy a configured instance, usually with a copy constructor or copy method that deep-copies mutable fields. See the Prototype section.</p>' },
            staticf: { title: 'A constructor or a static creation method', html: '<p>No pattern needed. Use <code>new</code>, or a static method such as <code>of</code>/<code>from</code> when a name helps or you may cache or return a subtype later. Don\'t add a factory class "just in case" (YAGNI, lesson 7.1).</p>' }
          }
        }
      },
      {
        id: 'builder',
        title: 'Builder: Bloch\'s, the GoF\'s, and records',
        html: `
<p>The notes say Builder "was introduced to solve some of the problems with Factory and Abstract Factory" (DP p.10). That mixes up two different patterns that share a name:</p>
<ul>
<li><strong>GoF <dfn data-g="builder-pattern">Builder</dfn></strong>: separate the <em>construction process</em> from the representation it produces, so one process (run by a <em>Director</em>) can build different representations. The textbook example is a document reader that feeds the same parse events into different builders, one producing plain text and another a formatted document.</li>
<li><strong>Bloch's builder</strong> (<em>Effective Java</em>): a fix for constructors with many parameters, especially optional ones. This is what the notes actually show, and what most Java code means by "builder".</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: a request spec with defaults and validation</span>
<pre><code class="language-java">public final class HttpRequestSpec {
    private final String url, method; private final int timeoutMs; private final Map&lt;String, String&gt; headers;
    private HttpRequestSpec(Builder b) { url = b.url; method = b.method; timeoutMs = b.timeoutMs; headers = Map.copyOf(b.headers); }
    public static Builder builder(String url) { return new Builder(url); }

    public static final class Builder {
        private final String url;                       // required: constructor parameter
        private String method = "GET";                  // optional: defaults
        private int timeoutMs = 2_000;
        private final Map&lt;String, String&gt; headers = new TreeMap&lt;&gt;();
        private Builder(String url) { this.url = Objects.requireNonNull(url); }
        public Builder method(String m)              { method = m; return this; }
        public Builder timeoutMs(int t)              { timeoutMs = t; return this; }
        public Builder header(String k, String v)    { headers.put(k, v); return this; }
        public HttpRequestSpec build() {
            if (timeoutMs &lt;= 0) throw new IllegalStateException("timeoutMs must be &gt; 0, was " + timeoutMs);
            return new HttpRequestSpec(this);
        }
    }
}</code></pre>
<p><code>builder("https://api.example.com/orders").method("POST").header("X-Trace", "t1").timeoutMs(500).build()</code> gave <code>POST https://api.example.com/orders timeout=500 headers={X-Trace=t1}</code>. <code>timeoutMs(0)</code> failed in <code>build()</code> with <code>timeoutMs must be &gt; 0, was 0</code>.
Three things the notes' version misses: the built object's fields are <code>final</code>, the collection is copied (<code>Map.copyOf</code>, lesson 1.6), and <code>build()</code> validates, so a half-configured object can never escape.</p></div>
<p><strong>When a record is enough.</strong> If every field is required and there is little to validate, a record is shorter and just as safe: <code>record Money(long amountMinor, String currency)</code> with a compact constructor that rejects negatives. Reach for a builder when there are several optional parts or the parameter list has many values of the same type that are easy to swap.</p>`
      },
      {
        id: 'prototype',
        title: 'Prototype: alias, shallow copy, deep copy',
        html: `
<p>The <dfn data-g="prototype-pattern">Prototype</dfn> pattern makes a new object by copying an existing, already-configured one, which helps when building from scratch is expensive (the notes' example loads data from a database). Everything depends on <em>what the copy shares</em>:</p>
<ul>
<li><dfn data-g="aliasing">Aliasing</dfn>: <code>Player dup = og;</code> creates no object at all. Both variables point at the same one.</li>
<li><dfn data-g="shallow-copy">Shallow copy</dfn>: a new object, but its reference fields still point at the original's lists, arrays and other objects. The <code>Object.clone</code> javadoc says this is what <code>super.clone()</code> does.</li>
<li><dfn data-g="deep-copy">Deep copy</dfn>: a new object, and every mutable object it refers to is copied too.</li>
</ul>`,
        widget: {
          type: 'stepper',
          title: 'What does the copy share?',
          intro: '<p>Each step is a JDK 25 run. Arrows are references.</p>',
          steps: [
            { title: 'Alias: dup = og', html: heap({ alt: 'Variables og and dup both point at the same Player object named Fernando.',
                nodes: { og: [10, 50, 80, 'og', 1], dup: [10, 130, 80, 'dup', 1], p: [300, 90, 220, 'Player name = "Fernando"'] }, edges: [['og', 'p'], ['dup', 'p']] }),
              caption: '<p>The notes call this a "shallow copy" (DP p.13). It is not a copy: <code>dup.setName("Fernando")</code> changed <code>og</code> too, and <code>og == dup</code> was <code>true</code>. The run printed <code>OG: Fernando, Dup: Fernando</code>.</p>' },
            { title: 'Shallow: super.clone()', html: heap({ alt: 'Team a and its clone s are different objects but both point at the same members list, which now holds Asha, Ben and Chen.',
                nodes: { a: [10, 40, 70, 'a', 1], s: [10, 140, 70, 's', 1], t1: [150, 40, 180, 'Team "Platform"'], t2: [150, 140, 180, 'Team "Payments"'], l: [420, 90, 210, 'List [Asha, Ben, Chen]'] }, edges: [['a', 't1'], ['s', 't2'], ['t1', 'l'], ['t2', 'l']] }),
              caption: '<p><code>Team s = a.clone()</code> (implemented with <code>super.clone()</code>) gave a new object: renaming it left the original as "Platform". But <code>s.members == a.members</code> was <code>true</code>, so adding "Chen" through the copy changed the original\'s list as well.</p>' },
            { title: 'Deep: copy the mutable parts', html: heap({ alt: 'Team b and its deep copy d are different objects, each with its own list: b has Asha and Ben, d has Asha, Ben and Chen.',
                nodes: { b: [10, 40, 70, 'b', 1], d: [10, 140, 70, 'd', 1], t1: [150, 40, 180, 'Team "Platform"'], t2: [150, 140, 180, 'Team "Platform"'], l1: [420, 40, 210, 'List [Asha, Ben]'], l2: [420, 140, 210, 'List [Asha, Ben, Chen]'] }, edges: [['b', 't1'], ['d', 't2'], ['t1', 'l1'], ['t2', 'l2']] }),
              caption: '<p><code>new Team(name, new ArrayList&lt;&gt;(members))</code> copies the list. Adding "Chen" to the copy left the original at <code>[Asha, Ben]</code>. Strings are immutable, so sharing them is fine: deep-copy only what can change.</p>' }
          ]
        }
      },
      {
        id: 'prototype-java',
        title: 'Copying in Java: clone() or a copy constructor',
        html: `
<p>Java's built-in mechanism is <code>Cloneable</code> plus <code>Object.clone()</code>. Its javadoc sets the conventions: the class implements <code>Cloneable</code> (otherwise <code>super.clone()</code> throws <code>CloneNotSupportedException</code>), and the copy should be obtained by calling <code>super.clone()</code>, then fixing up mutable fields.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (from the notes, DP p.12): a clone() that never calls super.clone()</span>
<p>The notes' <code>Employee.clone()</code> returns <code>new Employee(copyOfList)</code>. It gives the right deep copy for <code>Employee</code>, but it breaks for subclasses: a <code>Manager</code> whose <code>clone()</code> casts <code>super.clone()</code> to <code>Manager</code> gets an <code>Employee</code> back, and JDK 25 throws <code>ClassCastException</code>.
Either call <code>super.clone()</code> and then replace the mutable fields, or drop <code>Cloneable</code> and write a copy constructor.
(The notes' sample employee names have been replaced throughout this lesson with neutral ones.)</p></aside>
<p>Many teams prefer a <strong>copy constructor</strong> or copy method (<code>new Team(other)</code>, <code>team.copy()</code>): it can use <code>final</code> fields, declares no checked exception and is easy to read. <span class="uncertain"><em>Effective Java</em> recommends this over <code>Cloneable</code>; we could not check the book's exact wording.</span> Immutable objects (records with immutable fields) need no copying at all: share them.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: Java serialization as a copy or persistence mechanism</span>
<p>The notes present native serialization as a normal way to store singletons and send objects between systems (DP pp.4–5). Deserialising untrusted data is a well-known attack route. JDK 9 added JVM-wide deserialization filters (JEP 290) and JDK 17 added context-specific filter factories (JEP 415); filtering is <strong>off by default</strong>.
Use JSON or Protobuf between services, and if you must deserialise, configure a filter. Lesson 1.11 covers this in depth.</p></aside>`
      },
      {
        id: 'wrap-up',
        title: 'Mistakes, depth and interviews',
        html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes, collected</span><ul>
<li><code>synchronized (this)</code> inside a static method (notes pp.2–3): does not compile. Use <code>Resource.class</code>.</li>
<li><code>class enum Resource</code> (notes p.3): does not compile. Write <code>enum Resource</code>.</li>
<li>DCL without <code>volatile</code>: compiles, passes tests, and can hand out a half-built object.</li>
<li>"readResolve must be protected" (notes p.6): any access modifier works.</li>
<li>Calling a simple factory "Factory Method" (notes p.6), and a pair of simple factories "Abstract Factory" (notes pp.7–10).</li>
<li><code>dup = og</code> called a shallow copy (notes p.13): it is an alias.</li>
<li>A singleton holding mutable state shared by every request: it is global state, with all its testing and threading problems.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: "one instance" is relative</summary><div>
<p><strong>Per class loader.</strong> A static field is per class, and a class is identified by its name <em>and</em> its class loader. An application server or plug-in system that loads the same class through two loaders gets two "singletons". The JVM-wide guarantee people assume does not exist.</p>
<p><strong>Per container.</strong> Spring's singleton scope means one instance per container per bean definition. Two application contexts, or two bean definitions of the same class, give two instances. That is usually what you want: tests can build a fresh context.</p>
<p><strong>Across JVMs.</strong> The notes suggest distributed systems "need" a serializable singleton (DP p.5). A singleton's identity cannot cross JVMs; if several service instances need one coordinator, that is a distributed problem (leader election, a lock in a database, lesson 19.5), not a creational pattern.</p>
<p><strong>Testing.</strong> A static <code>getInstance()</code> hides a dependency: callers don't declare it, and tests can't swap it. Prefer creating the single instance once at start-up and passing it in (dependency injection, lesson 7.1).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Which singleton survives reflection, serialization and cloning?" The enum: the JLS forbids reflective instantiation, enums deserialise through <code>valueOf</code>, and <code>Enum.clone</code> is final and throws.</li>
<li>"Why must the DCL field be volatile, and since when does that work?" Visibility of the constructor's writes; Java 5 (JSR-133). Then add: "I'd use the holder idiom instead."</li>
<li>"Factory Method vs Abstract Factory, with JDK examples." <code>Collection.iterator()</code> (subclass decides one product) vs a factory interface creating a matching family. Mention that <code>List.of</code> is a static creation method, neither of the two.</li>
<li>"Is a Spring singleton a GoF singleton?" No: one per container per bean definition, created and injected by the container.</li></ul></aside>`
      }
    ],
    takeaways: [
      'Lazy, unsynchronised singletons break under concurrency: 8 threads made 8 instances on JDK 25. Locking on <code>Resource.class</code> or DCL with <code>volatile</code> made 1.',
      'Defaults: an <code>enum</code> (safe against reflection, serialization and cloning) or the holder idiom (truly lazy). DCL needs <code>volatile</code> and Java 5+.',
      '<code>readResolve</code> may have any access modifier; a constructor guard stops reflection; overriding <code>clone()</code> to throw stops cloning.',
      'Static creation method ≠ simple factory ≠ Factory Method (subclasses override, e.g. <code>Collection.iterator()</code>) ≠ Abstract Factory (a matching family).',
      'Bloch\'s builder fixes long, optional parameter lists; the GoF Builder separates a construction process from its result; records cover simple required-field carriers.',
      'Alias shares the object; shallow copy (<code>super.clone()</code>) shares nested objects; deep copy copies mutable parts.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'Eight threads call the notes\' lazy <code>getResource()</code> (<code>if (rs == null) rs = new Resource();</code>, no locking) at the same moment, and the constructor takes 50 ms. How many instances were created on JDK 25?',
        choices: ['1', '2', '8', 'It deadlocks'], answer: 2,
        explain: '<p>All eight threads passed the null check before any constructor finished, so each built its own object: 8 in each of three runs. With <code>synchronized (Resource.class)</code> or volatile DCL, the count was 1.</p>' },
      { id: 'q2', type: 'fill', prompt: 'Which modifier must the instance field have for double-checked locking to be correct in Java 5 and later?',
        answer: 'volatile', accept: ['volatile keyword'],
        explain: '<p><code>volatile</code> makes the constructor\'s writes visible to any thread that reads the new reference. Without it another thread may see a reference to an object whose fields still look like defaults.</p>' },
      { id: 'q3', type: 'tf', prompt: '<code>readResolve()</code> must be declared <code>protected</code> for the serialization runtime to call it.', answer: false,
        explain: '<p>False. The spec signature is <code>ANY-ACCESS-MODIFIER Object readResolve() throws ObjectStreamException</code>. A <code>private</code> readResolve preserved identity on JDK 25.</p>' },
      { id: 'q4', type: 'mcq', prompt: 'You call <code>setAccessible(true)</code> and <code>newInstance(...)</code> on an enum\'s constructor. What happens?',
        choices: ['<code>IllegalArgumentException: Cannot reflectively create enum objects</code>', 'A second enum constant is created', '<code>InstantiationException</code> because the constructor is private', 'It returns the existing <code>INSTANCE</code>'], answer: 0,
        explain: '<p>The JLS forbids reflective instantiation of enum classes, and the JDK enforces it with that exact <code>IllegalArgumentException</code>.</p>' },
      { id: 'q5', type: 'scenario', stem: '<p>A test suite passes when tests run one at a time but fails when they run together. The production code calls <code>PriceCache.getInstance()</code>, a static holder-idiom singleton, and earlier tests leave entries in it.</p>',
        prompt: 'What is the best fix?',
        choices: ['Create one <code>PriceCache</code> at start-up and pass it to the classes that need it; tests create their own', 'Convert the singleton to an enum', 'Add <code>volatile</code> to the holder field', 'Make <code>getInstance()</code> synchronized'], answer: 0,
        explain: '<p>The problem is hidden global state, not thread safety. An enum or extra locking keeps exactly the same shared state. Injecting the instance (by hand or via Spring\'s singleton scope, one per container) lets each test start clean.</p>' },
      { id: 'q6', type: 'mcq', prompt: 'Which of these is the GoF <strong>Factory Method</strong> pattern?',
        choices: ['<code>Collection.iterator()</code>, which each collection class overrides to create its own iterator', '<code>List.of(1, 2, 3)</code>', 'A <code>ComputerFactory.getComputer(type)</code> method with an <code>if</code> on the type', '<code>Integer.valueOf(100)</code>'], answer: 0,
        explain: '<p>Factory Method lets subclasses decide which class to instantiate by overriding a creation method. Static methods cannot be overridden: <code>List.of</code> and <code>Integer.valueOf</code> are static creation methods, and the conditional is a simple factory.</p>' },
      { id: 'q7', type: 'mcq', prompt: 'What does Abstract Factory guarantee that two separate simple factories do not?',
        choices: ['The products a client gets belong to one compatible family', 'Exactly one instance of each product', 'Products are created lazily', 'Products are immutable'], answer: 0,
        explain: '<p>One factory object creates the whole family (S3 + SQS, or Blob Storage + Service Bus), so a client cannot mix families by accident.</p>' },
      { id: 'q8', type: 'tf', prompt: '<code>Player dup = og;</code> creates a shallow copy of <code>og</code>.', answer: false,
        explain: '<p>False. No object is created; <code>dup</code> is an alias (<code>og == dup</code> is true). A shallow copy is a <em>new</em> object whose reference fields still point at the same nested objects.</p>' },
      { id: 'q9', type: 'mcq', prompt: '<code>Team</code> has a <code>String name</code> and a <code>List&lt;String&gt; members</code>; <code>clone()</code> just returns <code>super.clone()</code>. After <code>Team s = a.clone(); s.members.add("Chen");</code>, what does <code>a.members</code> contain?',
        choices: ['The original members plus "Chen"', 'The original members only', 'Only "Chen"', 'It throws <code>CloneNotSupportedException</code>'], answer: 0,
        explain: '<p><code>super.clone()</code> is shallow: <code>s</code> is a new <code>Team</code>, but <code>s.members == a.members</code>. On JDK 25 the original printed <code>[Asha, Ben, Chen]</code>.</p>' },
      { id: 'q10', type: 'scenario', stem: '<p>An enum singleton <code>Config</code> has a constructor that prints a line, plus a static method <code>Config.version()</code>. Your code calls only <code>Config.version()</code>.</p>',
        prompt: 'Is the <code>INSTANCE</code> constructed?',
        choices: ['Yes: calling a static method initialises the enum class, which constructs its constants', 'No: enum constants are created only when <code>INSTANCE</code> is referenced', 'Only if the JIT has compiled the method', 'No: enums are created at JVM start-up, before main'], answer: 0,
        explain: '<p>Enum constants are static fields set during class initialisation. On JDK 25 the constructor ran as soon as <code>version()</code> was called. A holder-idiom class did not build its instance until <code>getInstance()</code>.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'The singleton ladder?', back: 'Eager → lazy (unsafe) → synchronized on the class → DCL + volatile (Java 5+) → holder idiom → enum. Defaults: enum, or holder when laziness matters.' },
      { id: 'f2', front: 'Why does DCL need volatile?', back: 'Without it another thread may see the reference before the constructor\'s writes, and use a half-built object. Volatile adds the happens-before edge (JMM, Java 5+).' },
      { id: 'f3', front: 'Three ways to break a singleton, and the defences?', back: 'Reflection → constructor guard or enum. Serialization → readResolve (any access modifier) or enum. Cloning → override clone() to throw, or enum.' },
      { id: 'f4', front: 'Why is an enum singleton attack-proof?', back: 'JLS forbids reflective enum creation (IllegalArgumentException); enums deserialise via Enum.valueOf; Enum.clone is final and throws.' },
      { id: 'f5', front: 'Holder idiom: why is it thread-safe and lazy?', back: 'The nested Holder class is initialised once, under the JVM\'s class-init lock, on first use from getInstance(). Class init publishes the instance safely.' },
      { id: 'f6', front: 'Simple factory vs Factory Method?', back: 'Simple factory: one method with a conditional. Factory Method (GoF): subclasses override a creation method, e.g. Collection.iterator(). Static methods can\'t be Factory Method.' },
      { id: 'f7', front: 'Abstract Factory?', back: 'An interface for creating a family of related products; one implementation per family guarantees they match (e.g. AwsFactory: S3 + SQS).' },
      { id: 'f8', front: 'GoF Builder vs Bloch builder?', back: 'GoF: a Director runs one construction process against different builders to get different representations. Bloch: fluent builder that replaces long/optional constructor parameter lists.' },
      { id: 'f9', front: 'Alias vs shallow vs deep copy?', back: 'Alias: same object. Shallow: new object, shared nested objects (super.clone()). Deep: new object and new copies of mutable nested objects.' },
      { id: 'f10', front: 'Is a Spring singleton a GoF singleton?', back: 'No. One instance per container per bean definition, created and injected by the container.' },
      { id: 'f11', front: 'Records vs builders?', back: 'Records for immutable carriers whose fields are all required (validate in a compact constructor). Builders for many optional parts or easily-swapped same-type parameters.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Bulletproof the notes\' Resource singleton.</strong> Start from the notes\' DCL version (with <code>synchronized (this)</code>, no <code>volatile</code>, <code>Serializable</code>, and a <code>protected readResolve</code>). Make it compile, thread-safe, lazy, and resistant to reflection and serialization. Then say what you would change if this class lived in a Spring application.</p>',
        hint: '<p>You can keep DCL and fix it, or replace it. Think about what happens if reflection is the very first thing to touch the class.</p>',
        solution: '<p>Simplest: <code>enum Resource { INSTANCE; … }</code>, which needs no extra code for any attack. If laziness matters, use a holder: a private constructor that throws <code>IllegalStateException</code> if <code>Holder.INSTANCE != null</code>, a nested <code>Holder</code> with the static final instance, and <code>private Object readResolve() { return Holder.INSTANCE; }</code>. On JDK 25 the guard stopped reflection even when reflection was the first use (the guard\'s own read of <code>Holder.INSTANCE</code> triggers initialisation), and the serialization round trip returned the same instance. In Spring: delete the static accessor, make it a normal <code>@Component</code> (singleton scope) and inject it.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Cloud-provider abstract factory.</strong> Add a <code>KeyVault</code> product (<code>encrypt(String)</code>) to the <code>CloudFactory</code> family, implement it for AWS (KMS) and Azure (Key Vault), and write <code>archive</code> so it encrypts the invoice key before storing it. What has to change when a third provider (GCP) arrives?</p>',
        solution: '<p>Add <code>KeyVault keyVault();</code> to <code>CloudFactory</code>; <code>AwsFactory.keyVault()</code> returns a KMS-backed implementation and <code>AzureFactory.keyVault()</code> a Key Vault one. <code>archive</code> calls <code>cloud.blobStore().put(cloud.keyVault().encrypt(key))</code>, still without naming a provider. A third provider is a new <code>GcpFactory</code> class plus one line in the composition root: no client code changes (OCP). The cost: adding a <em>new product type</em> means changing the interface and every factory, which is Abstract Factory\'s known weak spot.</p>' },
      { id: 'e3',
        prompt: '<p><strong>Rewrite the notes\' Prototype.</strong> The notes\' <code>Employee</code> holds a <code>List&lt;String&gt;</code> of names, implements <code>Cloneable</code>, and builds a deep copy with <code>new Employee(temp)</code>. Rewrite it twice: (a) correctly with <code>super.clone()</code>; (b) with a copy constructor. Which survives a <code>Manager extends Employee</code> subclass?</p>',
        solution: '<p>(a) <code>@Override public Employee clone() { try { Employee c = (Employee) super.clone(); c.names = new ArrayList&lt;&gt;(names); return c; } catch (CloneNotSupportedException e) { throw new AssertionError(e); } }</code> (the field cannot be <code>final</code>). Because <code>super.clone()</code> copies the runtime class, <code>Manager</code> gets a <code>Manager</code>. (b) <code>Employee(Employee other) { this.names = new ArrayList&lt;&gt;(other.names); }</code>, with <code>Manager(Manager other) { super(other); … }</code>: explicit, allows <code>final</code> fields, but each subclass must add its own. The notes\' version fails for subclasses: on JDK 25, casting its result to <code>Manager</code> threw <code>ClassCastException</code>.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Design_Patterns_29Dec25.pdf', pages: '1–13', note: 'singleton variants and attacks, factory, abstract factory, builder, prototype and copies; corrected; offensive sample names replaced' },
      { kind: 'web', title: 'Java Object Serialization Specification, ch. 3 (readResolve)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/specs/serialization/input.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Java Language Specification SE 25, §8.9 Enum Classes', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'The "Double-Checked Locking is Broken" Declaration', publisher: 'D. Bacon, J. Bloch, D. Lea, W. Pugh et al.', url: 'https://www.cs.umd.edu/~pugh/java/memoryModel/DoubleCheckedLocking.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'JSR 133 (Java Memory Model) FAQ', publisher: 'J. Manson & B. Goetz', url: 'https://www.cs.umd.edu/~pugh/java/memoryModel/jsr-133-faq.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Object.clone (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Java Serialization Filters (Java 21 core libraries guide)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/21/core/java-serialization-filters.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Bean Scopes', publisher: 'Spring Framework reference', url: 'https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Factory Comparison', publisher: 'refactoring.guru', url: 'https://refactoring.guru/design-patterns/factory-comparison', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Abstract Factory', publisher: 'refactoring.guru', url: 'https://refactoring.guru/design-patterns/abstract-factory', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Design Patterns (course notes, ENGI 9874): GoF intents for Factory Method and Builder', publisher: 'D. Peters, Memorial University of Newfoundland', url: 'https://www.engr.mun.ca/~dpeters/9874/Notes/patterns.pdf', retrieved: '2026-12-02' },
      { kind: 'note', title: 'Not fetched', note: 'GoF (1994) and Effective Java (3rd ed.) were not available; their claims are paraphrased from the sources above, and the Effective Java recommendation on copy constructors is marked uncertain.' },
      { kind: 'note', title: 'Verified by running', note: 'The race counts, holder/enum laziness, every attack and defence, the notes\' compile errors (javac 25), the iterator classes, the abstract-factory and builder outputs, the ClassCastExceptions and the alias/shallow/deep copies were run on Temurin 25.0.5.1 on 2026-12-08.' }
    ]
  });
})();
