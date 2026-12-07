/* Lesson 1.6 — Immutability & records.
   Facts: JEP 395 (Records), java.lang.Record / List / Collections / Field / Object javadoc (Java SE 25), JLS 25 §17.5,
   Jakarta Persistence 3.2 §2.1/§2.6, Lombok @Value docs, JEP 500, JEP 401. Every output below was produced by running
   the programs in scratchpad/verify/1.6 on Temurin 25.0.5.1 on 2026-12-07. */
LP.registerLesson({
  id: '1.6',
  title: 'Immutability & records',
  objectives: [
    'Build an immutable class with private final fields and defensive copies on the way in and out.',
    'Explain why <code>List.copyOf</code> protects you and <code>Collections.unmodifiableList</code> on its own does not.',
    'Write a record with a compact constructor that validates and copies its components.',
    'Explain why records are only shallowly immutable, and spot the leaks.',
    'Decide between a record and a class, including where a record is the wrong tool (JPA entities).'
  ],
  sections: [
    {
      id: 'why',
      title: 'Why immutable objects are worth the effort',
      html: `
<p>Compare a printed receipt with a shared whiteboard. Once the receipt is printed, everyone who holds a copy can trust what it says, today and next year.
The whiteboard can be changed by anyone who walks past, so before you rely on it you have to ask who else is holding a pen.</p>
<p>An immutable object is the receipt: its state is fixed when the constructor finishes. That gives you three practical wins:</p>
<ul>
<li><strong>Safe sharing between threads.</strong> The Java Language Specification (§17.5) says <code>final</code> fields let you build thread-safe immutable objects without locks. Another thread that sees the object after its constructor finished is guaranteed to see the final fields' values, as long as the constructor did not leak <code>this</code>.</li>
<li><strong>Safe map keys and set elements.</strong> A key whose <code>hashCode</code> can change gets lost in a <code>HashMap</code> (lesson 3.3).</li>
<li><strong>No defensive programming at every call site.</strong> You can return the object from a getter, cache it, or pass it to untrusted code.</li>
</ul>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Immutable means <em>no one can change the state after construction</em>, not "the state is protected by a lock". The notes (Java p4) say multiple threads can "access and modify" immutable objects safely. Nobody can modify them; that is exactly why they are safe.</p></aside>`
    },
    {
      id: 'recipe',
      title: 'The recipe for an immutable class',
      html: `
<ol>
<li><strong>Stop subclasses</strong> from adding mutable state: make the class <code>final</code>, or give it only private constructors and static factories.</li>
<li><strong>Make every field <code>private final</code>.</strong> All of them, not only the mutable ones.</li>
<li><strong>No setters</strong>, and no other method that changes a field.</li>
<li><strong>Copy mutable inputs</strong> in the constructor. This is a <dfn data-g="defensive-copy">defensive copy</dfn>: the caller keeps its own list, so later changes to that list cannot reach you.</li>
<li><strong>Never hand out your mutable internals</strong>: return a copy, or store an unmodifiable copy in the first place.</li>
<li><strong>Prefer immutable field types</strong> (<code>String</code>, <code>LocalDate</code>, records, <code>List.copyOf</code> results), so there is nothing to copy.</li>
</ol>
<div class="callout"><span class="callout-title">Worked example: copy, view, or both?</span>
<pre><code class="language-java">List&lt;String&gt; base = new ArrayList&lt;&gt;(List.of("a"));
List&lt;String&gt; view = Collections.unmodifiableList(base);
base.add("b");
System.out.println(view);               // [a, b]  (a view: it shows the change)

List&lt;String&gt; copy = List.copyOf(base);  // [a, b]
base.add("c");
System.out.println(copy);               // [a, b]  (a copy: it does not)
System.out.println(List.copyOf(copy) == copy);   // true: no second copy needed</code></pre>
<p><code>Collections.unmodifiableList</code> returns a read-only <em>view</em>: you cannot change the list through it, but whoever owns the original still can.
<code>List.copyOf</code> returns an unmodifiable <em>copy</em>; the javadoc says later changes to the source are not reflected. It also rejects <code>null</code> elements, and it usually skips copying when the input is already an unmodifiable list.
So <code>Collections.unmodifiableList(List.copyOf(x))</code>, as the notes write it, is a copy wrapped in a second, useless layer.</p></div>
<p>The notes' own example (Java pp. 5–6) uses this recipe but trips over three details. Find them below.</p>`,
      widget: {
        type: 'codecompare',
        title: 'The notes’ Person and Address (Java pp. 5–6)',
        intro: '<p>The class is meant to be immutable. Look at the field types, the <code>Address</code> constructors, and the list handling.</p>',
        lang: 'java',
        buggy:
'public final class Person {\n' +
'    private final String name;\n' +
'    private final int age;\n' +
'    private final Date dob;\n' +
'    private final Address address;\n' +
'    private final List<String> skills;\n' +
'\n' +
'    public Person(String name, int age, Date dob, Address address, List<String> skills) {\n' +
'        this.name = name;\n' +
'        this.age = age;\n' +
'        this.dob = new Date(dob.getTime());\n' +
'        this.address = new Address(address);\n' +
'        this.skills = Collections.unmodifiableList(List.copyOf(skills));\n' +
'    }\n' +
'    public Date getDob() { return new Date(dob.getTime()); }\n' +
'    public Address getAddress() { return new Address(address); }\n' +
'    public List<String> getSkills() { return skills; }\n' +
'}\n' +
'\n' +
'final class Address {\n' +
'    private final String city;\n' +
'    private final String state;\n' +
'\n' +
'    // copy constructor\n' +
'    public Address(Address address) {\n' +
'        this.city = address.city;\n' +
'        this.state = address.state;\n' +
'    }\n' +
'}\n',
        bugs: [
          { lines: [4, 11, 15], text: '<strong>Legacy, mutable <code>java.util.Date</code>.</strong> The defensive copies are correct, but they are only needed because <code>Date</code> is mutable. <code>LocalDate</code> (Java 8, lesson 1.10) is immutable, so it can be stored and returned as is.' },
          { lines: [25, 26, 27, 28], text: '<strong>No way to create the first Address.</strong> The only constructor needs an existing <code>Address</code>. <code>new Address(null)</code> throws <code>NullPointerException</code> (checked on JDK 25), so no instance can ever exist. An immutable class needs a normal constructor that takes the field values.' },
          { lines: [12, 16], text: '<strong>Copying an immutable object.</strong> <code>Address</code> has only final <code>String</code> fields, so it is already immutable and the copies buy nothing.' },
          { lines: [13], text: '<strong>Redundant wrapper.</strong> <code>List.copyOf</code> already returns an unmodifiable list. The notes\' rule 3, "make all <em>mutable</em> fields final", is also off: make <em>all</em> fields final.' },
          { lines: [8], text: '<strong>No null checks.</strong> A <code>null</code> date fails later with a confusing NPE inside <code>dob.getTime()</code>; validate up front with <code>Objects.requireNonNull</code>.' }
        ],
        fixed:
'record Address(String city, String state) {\n' +
'    Address {\n' +
'        Objects.requireNonNull(city);\n' +
'        Objects.requireNonNull(state);\n' +
'    }\n' +
'}\n' +
'\n' +
'record Person(String name, int age, LocalDate dob, Address address, List<String> skills) {\n' +
'    Person {\n' +
'        Objects.requireNonNull(name);\n' +
'        Objects.requireNonNull(dob);\n' +
'        Objects.requireNonNull(address);\n' +
'        skills = List.copyOf(skills);   // copy in; the copy is unmodifiable, so no copy out\n' +
'    }\n' +
'}\n',
        fixedNote: '<p>Checked on JDK 25: after <code>skills.add("Go")</code> on the caller\'s list, the person still prints <code>skills=[Java]</code>. Every field type is now immutable, so the accessors can return fields directly.</p>'
      }
    },
    {
      id: 'records',
      title: 'Records: immutable data carriers in one line',
      html: `
<p>A <dfn data-g="record-class">record</dfn> (final in Java 16, JEP 395) is a class whose header lists its state. From <code>record Point(int x, int y) {}</code> the compiler generates:</p>
<ul>
<li>a <code>private final</code> field and a public accessor (<code>x()</code>, not <code>getX()</code>) for each component;</li>
<li>a <dfn data-g="canonical-constructor">canonical constructor</dfn> with the same parameters as the header;</li>
<li><code>equals</code> and <code>hashCode</code> based on the component values, and a <code>toString</code> that names them.</li>
</ul>
<pre><code class="language-java">record Point(int x, int y) {}
Point p1 = new Point(1, 2), p2 = new Point(1, 2);
p1.equals(p2);              // true
p1.hashCode() == p2.hashCode();   // true
p1.toString();              // Point[x=1, y=2]</code></pre>
<p><strong>The rules</strong> (JEP 395): a record cannot extend a class (its superclass is always <code>java.lang.Record</code>), it is implicitly <code>final</code>, it cannot declare extra instance fields or instance initializers, and a record nested in another class is implicitly <code>static</code>. It can implement interfaces and declare methods and static members.</p>
<p><strong>Validation goes in a <dfn data-g="compact-constructor">compact constructor</dfn></strong>: a constructor with no parameter list. Its parameters are implicit, you may reassign them, and the compiler assigns the fields at the end.</p>
<pre><code class="language-java">record Team(String name, List&lt;String&gt; members) {
    Team {
        Objects.requireNonNull(name, "name");   // validate
        members = List.copyOf(members);          // normalise: copy and freeze
    }
}</code></pre>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: hand-written value classes and Lombok <code>@Value</code></span>
<p>Before Java 16, value classes were written by hand (fields, constructor, getters, <code>equals</code>, <code>hashCode</code>, <code>toString</code>) or generated with Lombok's <code>@Value</code>, which makes fields private and final and the class final.
Records give the same shape in the language itself, with no annotation processor. Lombok still has features records lack (builders, <code>@With</code>), and records use <code>name()</code> accessors rather than <code>getName()</code>, which matters for JavaBeans-based libraries.</p></aside>`
    },
    {
      id: 'shallow',
      title: 'Records are only shallowly immutable',
      html: `
<p>The <code>java.lang.Record</code> javadoc calls a record a "shallowly immutable, transparent carrier". The <em>fields</em> are final, so they always point at the same objects. Nothing stops those objects from changing.
This is <dfn data-g="shallow-immutability">shallow immutability</dfn>.</p>
<div class="callout"><span class="callout-title">Worked example: the team that changes by itself</span>
<pre><code class="language-java">record TeamLeaky(String name, List&lt;String&gt; members) {}

List&lt;String&gt; src = new ArrayList&lt;&gt;(List.of("Ann", "Bob"));
TeamLeaky leaky = new TeamLeaky("Core", src);
src.add("Eve");                      // the caller still holds the list
System.out.println(leaky);           // TeamLeaky[name=Core, members=[Ann, Bob, Eve]]
leaky.members().add("Mallory");      // the accessor hands out the same list
System.out.println(leaky.members()); // [Ann, Bob, Eve, Mallory]</code></pre>
<p>With the compact constructor from the previous section (<code>members = List.copyOf(members)</code>), the same steps print <code>Team[name=Core, members=[Ann, Bob]]</code>, and <code>team.members().add("x")</code> throws <code>UnsupportedOperationException</code>.
<code>new Team(null, List.of())</code> throws <code>NullPointerException: name</code>.</p></div>
<p>Arrays are a second trap. A record's <code>equals</code> compares an array component by reference, so <code>new Scores(new int[]{1, 2}).equals(new Scores(new int[]{1, 2}))</code> is <strong>false</strong>. Prefer a <code>List</code> component, or override <code>equals</code>, <code>hashCode</code> and the accessor yourself.</p>`,
      widget: {
        type: 'codecompare',
        title: 'Leaky immutables: a record and a class',
        intro: '<p>Both types look immutable: final fields, no setters. Find every way a caller can still change them.</p>',
        lang: 'java',
        buggy:
'record Team(String name, List<String> members) {}\n' +
'\n' +
'record Scores(int[] values) {}\n' +
'\n' +
'final class Player {\n' +
'    private final int[] scores;\n' +
'\n' +
'    Player(int[] scores) {\n' +
'        this.scores = scores;\n' +
'    }\n' +
'\n' +
'    int[] scores() {\n' +
'        return scores;\n' +
'    }\n' +
'}\n',
        bugs: [
          { lines: [1], text: '<strong>Shared mutable list.</strong> The record stores the caller\'s <code>ArrayList</code> and returns it from <code>members()</code>. Both the caller and every reader can change it. Fix: a compact constructor with <code>members = List.copyOf(members)</code>.' },
          { lines: [3], text: '<strong>Array component.</strong> The array can be changed through <code>values()</code>, and the generated <code>equals</code> compares array references, so two records holding equal arrays are not equal (checked: <code>false</code>).' },
          { lines: [9], text: '<strong>No copy in.</strong> The constructor keeps the caller\'s array, so the caller can change the player later.' },
          { lines: [13], text: '<strong>No copy out.</strong> The getter returns the internal array. In our run, <code>player.scores()[0] = 0</code> changed the player\'s scores to <code>[0, 80]</code>.' }
        ],
        fixed:
'record Team(String name, List<String> members) {\n' +
'    Team {\n' +
'        Objects.requireNonNull(name, "name");\n' +
'        members = List.copyOf(members);      // copy + unmodifiable; rejects null elements\n' +
'    }\n' +
'}\n' +
'\n' +
'record Scores(List<Integer> values) {   // a List gives value-based equals\n' +
'    Scores { values = List.copyOf(values); }\n' +
'}\n' +
'\n' +
'final class Player {\n' +
'    private final int[] scores;\n' +
'    Player(int[] scores) { this.scores = scores.clone(); }   // copy in\n' +
'    int[] scores() { return scores.clone(); }                // copy out\n' +
'}\n',
        fixedNote: '<p>Checked on JDK 25: after the fix, changing the caller\'s list no longer changes the team, <code>members().add(…)</code> throws <code>UnsupportedOperationException</code>, and a list containing <code>null</code> is rejected with <code>NullPointerException</code>.</p>'
      }
    },
    {
      id: 'when',
      title: 'Records under the hood, and when not to use one',
      html: `
<p><strong>Deserialization uses the canonical constructor.</strong> JEP 395 says a record's components govern serialization and its canonical constructor governs deserialization. In our run, reading a serialized <code>Age(30)</code> back called the compact constructor exactly once, so its validation ran.
A normal <code>Serializable</code> class is rebuilt without running its constructor, so its checks can be bypassed by a crafted byte stream (lesson 1.11).</p>
<p><strong>Reflection cannot change a record's fields.</strong> The <code>Field.set</code> javadoc lists final fields of records as non-modifiable. On JDK 25, <code>setAccessible(true)</code> followed by <code>set</code> on a record field threw <code>IllegalAccessException</code>, while the same call on an ordinary class's <code>private final</code> field succeeded.
From JDK 26, JEP 500 makes that second case print a warning, as a step towards blocking it.</p>
<p><strong>When a record is the wrong tool:</strong></p>
<ul>
<li><strong>JPA entities.</strong> Jakarta Persistence 3.2 says a record may not be an entity: entities need a no-argument constructor and must not be final. A record <em>can</em> be an embeddable value (an address inside an order). Persistence is covered in M12.</li>
<li><strong>Objects whose state really changes</strong> (a shopping cart, a connection). Forcing these into records means rebuilding them on every change.</li>
<li><strong>Hiding the representation.</strong> A record publishes its components as its API. If you want to change the internal form later, use a class.</li>
</ul>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"Immutable objects can be modified safely by many threads"</strong> (notes, Java p4). They cannot be modified at all; that is why no locking is needed.</li>
<li><strong>"Make all <em>mutable</em> fields final"</strong> (notes, Java p5, rule 3). Make <em>every</em> field final.</li>
<li><strong>Thinking a record is deeply immutable.</strong> A <code>List</code>, array or <code>Date</code> component is still mutable unless you copy it.</li>
<li><strong>Wrapping without copying:</strong> <code>Collections.unmodifiableList(callerList)</code> is a read-only view of a list the caller can still change.</li>
<li><strong>Copying immutable things</strong> (Strings, <code>LocalDate</code>, records of immutables). It costs allocations and protects nothing.</li>
<li><strong>A record as a JPA entity.</strong> The specification forbids it.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: copies, clone() and value objects</summary><div>
<p><strong>Shallow vs deep copies.</strong> The <code>Object.clone</code> javadoc says the default clone is a "shallow copy": the new object points at the same nested objects. In our run, changing an element of a cloned <code>ArrayList&lt;StringBuilder&gt;</code> changed the original too.
<code>Cloneable</code> does not even declare <code>clone()</code>, and the protocol relies on casts and a checked exception. A copy constructor or a static factory (<code>List.copyOf</code>, <code>new ArrayList&lt;&gt;(other)</code>) is clearer. The notes' <code>Dog.clone()</code> (Java p57) works, but only because every field is immutable.</p>
<p><strong>Value objects (Project Valhalla).</strong> JEP 401 proposes value classes: objects with no identity, so the JVM can flatten them into arrays and fields. It is a preview targeted at JDK 28 and is not final. Records are the closest thing in Java 25.</p>
<p><strong>Publishing safely.</strong> The JLS §17.5 guarantee only holds if <code>this</code> does not escape during construction, for example by registering a listener from the constructor (lesson 1.7 shows another constructor trap).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span><ul>
<li>"Make this class immutable: it holds a <code>List</code> and a <code>Date</code>." Final class, private final fields, <code>List.copyOf</code> in, <code>LocalDate</code> instead of <code>Date</code> (or copy the date in and out), no setters, null checks.</li>
<li>"Records vs Lombok <code>@Value</code>?" Both give final fields and value equality. Records are part of the language, deserialize through the constructor and support record patterns (lesson 1.9). Lombok adds builders and <code>getX()</code> names.</li>
<li>Senior: "Is a record with a <code>List</code> component thread-safe?" Only if the list is an unmodifiable copy whose elements are immutable too.</li>
</ul></aside>`
    }
  ],
  takeaways: [
    'Immutable = state fixed at construction. Final class, every field <code>private final</code>, no setters, copy mutable inputs in and never hand out mutable internals.',
    '<code>List.copyOf</code> makes an unmodifiable copy; <code>Collections.unmodifiableList</code> is only a read-only view of a list someone else can still change.',
    'A record generates private final fields, accessors, a canonical constructor and value-based <code>equals</code>/<code>hashCode</code>/<code>toString</code>. It is final and cannot extend a class.',
    'Records are shallowly immutable: copy <code>List</code> components with <code>List.copyOf</code> in the compact constructor, and avoid array components.',
    'Records deserialize through the canonical constructor, so their validation always runs.',
    'Records cannot be JPA entities; they can be embeddable values.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Which constructor line makes a record\'s <code>List</code> component safe from the caller and from readers?',
      choices: ['<code>members = List.copyOf(members);</code>', '<code>members = Collections.unmodifiableList(members);</code>', '<code>this.members = members;</code>', '<code>members = new ArrayList&lt;&gt;(members);</code>'], answer: 0,
      explain: '<p><code>List.copyOf</code> copies (so the caller\'s later changes do not reach the record) and returns an unmodifiable list (so readers cannot change it). <code>unmodifiableList</code> is a view the caller can still change. <code>new ArrayList</code> copies but stays mutable through the accessor. A compact constructor cannot assign <code>this.members</code> at all.</p>' },
    { id: 'q2', type: 'tf', prompt: 'A record whose components are all <code>final</code> fields is deeply immutable.', answer: false,
      explain: '<p>False. The fields always point at the same objects, but those objects can change. The <code>Record</code> javadoc calls records "shallowly immutable".</p>' },
    { id: 'q3', type: 'mcq', prompt: '<code>List&lt;String&gt; view = Collections.unmodifiableList(base);</code> then <code>base.add("b");</code>. What does <code>view</code> show?',
      choices: ['It includes "b"', 'It does not include "b"', '<code>base.add</code> throws <code>UnsupportedOperationException</code>', 'It throws <code>ConcurrentModificationException</code> when printed'], answer: 0,
      explain: '<p>It is a view: changes to the underlying list show through. Only writes <em>through the view</em> are blocked. Checked on JDK 25: <code>[a, b]</code>.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'Which of these can a record declare?',
      choices: ['A static factory method', 'An extra private instance field', 'An <code>extends</code> clause', 'An instance initializer block'], answer: 0,
      explain: '<p>Records may declare static members, instance methods and nested types. JEP 395 forbids extra instance fields, instance initializers and an <code>extends</code> clause, so the header alone defines the state.</p>' },
    { id: 'q5', type: 'fill', prompt: 'Two <code>record Scores(int[] values)</code> objects are built from two separate arrays both holding <code>{1, 2}</code>. What does <code>s1.equals(s2)</code> return?',
      answer: 'false', accept: [],
      explain: '<p>The generated <code>equals</code> compares array components by reference, and the arrays are different objects. Use a <code>List&lt;Integer&gt;</code> component instead (checked on JDK 25).</p>' },
    { id: 'q6', type: 'mcq', prompt: 'A serialized record <code>Age(30)</code> whose compact constructor rejects negative values is read back with <code>ObjectInputStream</code>. What happens?',
      choices: ['The canonical constructor runs, so the check runs', 'The fields are filled in directly and the constructor is skipped', 'Records cannot be serialized', 'Only the no-argument constructor runs'], answer: 0,
      explain: '<p>JEP 395: the canonical constructor governs deserialization. Our run counted exactly one constructor call during <code>readObject</code>. That is safer than ordinary classes, whose constructors are skipped.</p>' },
    { id: 'q7', type: 'tf', prompt: 'A record can be used as a Jakarta Persistence (JPA) entity.', answer: false,
      explain: '<p>False. Jakarta Persistence 3.2 says an enum, record or interface may not be an entity: entities need a no-argument constructor and must not be final. A record may be an embeddable.</p>' },
    { id: 'q8', type: 'scenario', stem: '<p>A service builds one <code>record Config(String region, List&lt;String&gt; hosts)</code> at start-up and shares it with every request thread. A bug report says hosts sometimes appear that were never configured. The record has no compact constructor, and the start-up code keeps the <code>ArrayList</code> it passed in and adds discovered hosts to it later.</p>',
      prompt: 'What is the best fix?',
      choices: ['Copy in the compact constructor with <code>hosts = List.copyOf(hosts)</code>, and build a new Config when hosts change', 'Mark the <code>hosts</code> component <code>volatile</code>', 'Make the accessor <code>synchronized</code>', 'Wrap the list with <code>Collections.unmodifiableList</code> in the accessor'], answer: 0,
      explain: '<p>The record shares a mutable list with its creator. Copying it into an unmodifiable list makes the config truly fixed, and the final field then gives safe publication to every thread (JLS §17.5). Changes become a new immutable Config. A read-only view in the accessor still shows the creator\'s later changes.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'The notes build <code>Address</code> with only a copy constructor <code>Address(Address a)</code>. What is the problem?',
      choices: ['No first Address can ever be created', 'The class is not thread-safe', 'Copy constructors are not allowed in final classes', 'Its fields are not final'], answer: 0,
      explain: '<p>Every call needs an existing Address, and <code>new Address(null)</code> throws <code>NullPointerException</code>. An immutable class needs a constructor that takes the field values; a record gives you one for free.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'The recipe for an immutable class?', back: 'Final class (or private constructors); every field <code>private final</code>; no setters; defensive copies of mutable inputs; never return mutable internals; prefer immutable field types.' },
    { id: 'f2', front: 'What does a record generate?', back: 'A private final field and an accessor per component, a canonical constructor, and value-based <code>equals</code>, <code>hashCode</code> and <code>toString</code>.' },
    { id: 'f3', front: 'Record restrictions?', back: 'No <code>extends</code> (superclass is <code>Record</code>), implicitly final, no extra instance fields or instance initializers; nested records are implicitly static.' },
    { id: 'f4', front: 'Compact constructor?', back: 'A record constructor with no parameter list. Validate or reassign the implicit parameters; the fields are assigned automatically at the end.' },
    { id: 'f5', front: '<code>List.copyOf</code> vs <code>Collections.unmodifiableList</code>?', back: 'copyOf: an unmodifiable copy, rejects nulls, unaffected by later source changes. unmodifiableList: a read-only view that shows changes to the source.' },
    { id: 'f6', front: 'Shallow immutability?', back: 'Final fields keep pointing at the same objects, but those objects may change. Records are shallowly immutable.' },
    { id: 'f7', front: 'Why are immutable objects thread-safe?', back: 'Nobody can change them, and JLS §17.5 guarantees other threads see final fields correctly once the constructor finishes (if <code>this</code> did not escape).' },
    { id: 'f8', front: 'How do records deserialize?', back: 'Through the canonical constructor, so its validation always runs (JEP 395).' },
    { id: 'f9', front: 'Record as a JPA entity?', back: 'Not allowed (Jakarta Persistence 3.2 §2.1). A record can be an embeddable.' },
    { id: 'f10', front: 'Array component in a record?', back: 'Mutable through the accessor, and <code>equals</code> compares references. Use a <code>List</code> copy instead.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>A Money record.</strong> Write <code>record Money(BigDecimal amount, Currency currency)</code> that rejects nulls, negative amounts, and amounts with more decimal places than the currency allows. Add <code>plus(Money)</code>, which refuses mixed currencies.</p>',
      hint: '<p><code>amount.signum()</code> gives the sign, <code>amount.scale()</code> the number of decimal places, and <code>currency.getDefaultFractionDigits()</code> the currency\'s allowed places (lesson 1.10 covers <code>BigDecimal</code>).</p>',
      solution: '<pre><code class="language-java">record Money(BigDecimal amount, Currency currency) {\n    Money {\n        Objects.requireNonNull(amount, "amount");\n        Objects.requireNonNull(currency, "currency");\n        if (amount.signum() &lt; 0) throw new IllegalArgumentException("negative amount: " + amount);\n        if (amount.scale() &gt; currency.getDefaultFractionDigits())\n            throw new IllegalArgumentException("too many decimals for " + currency + ": " + amount);\n    }\n    Money plus(Money o) {\n        if (!currency.equals(o.currency)) throw new IllegalArgumentException("currency mismatch");\n        return new Money(amount.add(o.amount), currency);\n    }\n}</code></pre><p>Checked on JDK 25: 10.50 EUR plus 0.25 EUR gives <code>Money[amount=10.75, currency=EUR]</code>; <code>-1.00</code> EUR, <code>1.005</code> EUR and <code>100.5</code> JPY are rejected (EUR allows 2 places, JPY allows 0). <code>BigDecimal</code> and <code>Currency</code> are immutable, so no copies are needed.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Fix the notes\' Person/Address.</strong> Rewrite the example from the widget above so that it compiles, can be instantiated, is immutable, and uses no legacy date type.</p>',
      solution: '<p>Make <code>Address</code> a record (or give it a constructor taking <code>city</code> and <code>state</code>). Change <code>Date</code> to <code>LocalDate</code>. Make <code>Person</code> a record whose compact constructor null-checks and does <code>skills = List.copyOf(skills)</code>. No getter copies are needed, because every component is now immutable. Checked on JDK 25: after the caller adds "Go" to its list, the person still has <code>skills=[Java]</code>.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '4–6', note: 'immutability rules and Person/Address example; corrected' },
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '56–58, 70–71', note: 'clone, shallow vs deep copy, records' },
    { kind: 'web', title: 'JEP 395: Records', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/395', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Record (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Record.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'List (Java SE 25 API): Unmodifiable Lists, copyOf', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/List.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Collections (Java SE 25 API): unmodifiableList', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Collections.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Java Language Specification SE 25, §17.5 final Field Semantics', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Field (Java SE 25 API): set, non-modifiable final fields', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/reflect/Field.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Object (Java SE 25 API): clone', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Jakarta Persistence 3.2 specification, §2.1 The Entity Class and §2.6 Embeddable Classes', publisher: 'Eclipse Foundation', url: 'https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Lombok @Value', publisher: 'Project Lombok', url: 'https://projectlombok.org/features/Value', retrieved: '2026-12-07' },
    { kind: 'web', title: 'JEP 500: Prepare to Make Final Mean Final', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/500', retrieved: '2026-12-07' },
    { kind: 'web', title: 'JEP 401: Value Objects (Preview)', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/401', retrieved: '2026-12-07' },
    { kind: 'note', title: 'Verified by running', note: 'All outputs (leaky and fixed records, view vs copy, array equals, deserialization constructor count, reflection on record and class final fields, shallow clone, Money and Person exercises) were run on Eclipse Temurin 25.0.5.1 on 2026-12-07.' }
  ]
});
