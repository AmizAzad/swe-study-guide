/* Lesson 1.4 — Object contracts: equals/hashCode/toString, Comparable vs Comparator; the mutable-key trap.
   Facts: Object, Comparable and Comparator javadoc (Java SE 25); HotSpot globals.hpp (jdk-25-ga, hashCode=5);
   Shipilev, JVM Anatomy Quark #26; Set javadoc; JEP 395. HashMap internals are taught in lesson 3.3.
   Every output shown (including the bucket contents, read by reflection from a real HashSet) was produced on
   Temurin 25.0.5.1 on 2026-12-07. */
(function () {
  'use strict';
  // buckets: { index: [ 'label', … ] } for indexes 0..4; probe: index looked at, note: caption under the picture
  function buckets(b, probe, note) {
    var out = '<svg viewBox="0 0 560 200" style="width:100%;max-width:560px" role="img"><title>HashSet buckets 0 to 4. ' + note + '</title>';
    for (var i = 0; i < 5; i++) {
      var x = 10 + i * 108, on = i === probe;
      out += '<rect x="' + x + '" y="10" width="100" height="30" rx="4" style="fill:' + (on ? 'var(--accent-soft)' : 'var(--surface)') + ';stroke:' + (on ? 'var(--accent)' : 'currentColor') + ';stroke-width:' + (on ? 3 : 1) + '"/>' +
        '<text x="' + (x + 50) + '" y="30" text-anchor="middle" font-size="13" font-weight="700">bucket ' + i + (on ? ' ◀' : '') + '</text>';
      (b[i] || []).forEach(function (e, k) {
        var y = 52 + k * 62;
        out += '<rect x="' + x + '" y="' + y + '" width="100" height="52" rx="6" style="fill:none;stroke:currentColor"/>' +
          '<text x="' + (x + 50) + '" y="' + (y + 20) + '" text-anchor="middle" font-size="12" font-weight="700">' + e[0] + '</text>' +
          '<text x="' + (x + 50) + '" y="' + (y + 40) + '" text-anchor="middle" font-size="11">' + e[1] + '</text>';
      });
    }
    return out + '<text x="280" y="192" text-anchor="middle" font-size="12">16 buckets; 5–15 are empty</text></svg>';
  }
  var R1 = ['Rahul', 'id 1 · hash 1'], R2 = ['Rahul', 'id 2 · hash 1'], A = ['Amit', 'id 2 · hash 2'], N = ['Neha', 'id 3 · hash 3'];

  LP.registerLesson({
    id: '1.4',
    title: 'Object contracts',
    objectives: [
      'Implement <code>equals</code> and <code>hashCode</code> that satisfy every rule of the contract.',
      'Explain exactly what goes wrong in a HashSet when a key\'s fields change after insertion.',
      'Write comparators that cannot overflow, using <code>Comparator.comparing</code> and <code>Integer.compare</code>.',
      'Choose an ordering that is consistent with equals for <code>TreeSet</code> and <code>TreeMap</code>.',
      'Explain what the default <code>hashCode</code> and <code>toString</code> return on HotSpot.'
    ],
    sections: [
      {
        id: 'equals',
        title: 'equals: what "the same" means for your class',
        html: `
<p><code>==</code> asks "is this the same object?" <code>equals</code> asks "do these two objects mean the same thing?" <code>Object.equals</code> defaults to <code>==</code>; you override it when two separate objects can represent the same value, such as two <code>Coordinate(10, 20)</code> objects.</p>
<p>The <dfn data-g="equals-contract">equals contract</dfn> in the <code>Object</code> javadoc has five rules, for any non-null <code>x</code>, <code>y</code>, <code>z</code>:</p>
<ol>
<li><strong>Reflexive</strong>: <code>x.equals(x)</code> is true.</li>
<li><strong>Symmetric</strong>: <code>x.equals(y)</code> exactly when <code>y.equals(x)</code>.</li>
<li><strong>Transitive</strong>: if <code>x.equals(y)</code> and <code>y.equals(z)</code>, then <code>x.equals(z)</code>.</li>
<li><strong>Consistent</strong>: repeated calls give the same answer while the objects don't change.</li>
<li><strong>Non-null</strong>: <code>x.equals(null)</code> is false. (The notes leave this one out.)</li>
</ol>
<p>And the rule that ties it to hashing: <strong>equal objects must have equal hash codes</strong>. Unequal objects <em>may</em> share a hash code (a collision, lesson 3.3), but fewer collisions mean faster hash tables.</p>
<div class="callout"><span class="callout-title">Worked example: a correct value class (Code p.34)</span>
<pre><code class="language-java">public final class Coordinate {
    private final int x, y;
    public Coordinate(int x, int y) { this.x = x; this.y = y; }

    @Override public boolean equals(Object o) {
        if (this == o) return true;                              // fast path
        if (o == null || getClass() != o.getClass()) return false;
        Coordinate that = (Coordinate) o;
        return x == that.x &amp;&amp; y == that.y;
    }
    @Override public int hashCode() { return Objects.hash(x, y); }   // same fields as equals
}</code></pre>
<p><code>new Coordinate(10, 20).hashCode()</code> is 1291 every time (31 × (31 × 1 + 10) + 20), and a <code>HashMap</code> lookup with a new <code>Coordinate(10, 20)</code> finds the value stored under the first one.
Since Java 16 the whole class is one line: <code>record Coordinate(int x, int y) {}</code>. Records generate <code>equals</code>, <code>hashCode</code> and <code>toString</code> from their components (<code>Coordinate[x=10, y=20]</code>).</p></div>
<p><strong><code>getClass()</code> or <code>instanceof</code>?</strong> With <code>instanceof</code>, a subclass that adds a field breaks symmetry. With <code>Point.equals</code> using <code>instanceof Point</code> and <code>ColorPoint.equals</code> using <code>instanceof ColorPoint</code>, JDK 25 gives <code>point.equals(colorPoint) == true</code> but <code>colorPoint.equals(point) == false</code>.
Use <code>getClass()</code> when subclasses may add state, or make the class <code>final</code> (as records are) so the question never arises. The notes use both styles (Code pp.30–34) without saying why.</p>`
      },
      {
        id: 'hashcode',
        title: 'hashCode and toString: the defaults and the traps',
        html: `
<p>If you don't override <code>hashCode</code>, you get the <dfn data-g="identity-hash">identity hash code</dfn>. The current javadoc only promises it is distinct for distinct objects "as far as is reasonably practical".
On HotSpot it is <em>not</em> the memory address: the default (<code>-XX:hashCode=5</code> in <code>globals.hpp</code>) is a thread-local pseudo-random number, generated on first use and stored in the object header. It must stay fixed even when the garbage collector moves the object.</p>
<p>The default <code>toString()</code> is <code>getClass().getName() + "@" + Integer.toHexString(hashCode())</code>, such as <code>Contracts$Plain@</code> followed by a few hex digits. That is why a class without <code>toString</code> prints as gibberish in logs.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes with equals and hashCode</span><ul>
<li><strong><code>equals</code> without <code>hashCode</code>.</strong> Two equal objects get different identity hashes, land in different buckets, and a <code>HashSet</code> keeps both: size 2 on JDK 25.</li>
<li><strong><code>public boolean equals(Student other)</code></strong> is an <em>overload</em>, not an override (lesson 1.3). Collections call <code>equals(Object)</code>, so a <code>HashSet</code> again keeps duplicates (size 2), even though the direct call returns true. Always write <code>@Override</code> so javac catches it.</li>
<li><strong>Using fields in <code>hashCode</code> that <code>equals</code> ignores</strong>, which breaks "equal objects, equal hashes".</li>
<li><strong>"The default hashCode is the memory address"</strong> (notes, Java p.60). Not on HotSpot, and the javadoc no longer says so.</li>
</ul></aside>`
      },
      {
        id: 'mutable-key',
        title: 'The mutable-key trap',
        html: `
<p>A <code>HashSet</code> stores each element in the bucket chosen by its hash <em>at insertion time</em> and remembers that hash (lesson 3.3). It never re-checks. If you change a field that <code>equals</code> and <code>hashCode</code> use, the element is now filed under the wrong number.
The <code>Set</code> javadoc simply says the behaviour is not specified in that case. Here is what actually happens.</p>
<div class="callout"><span class="callout-title">Worked example: changing a student's id (based on Code pp.32–33)</span>
<pre><code class="language-java">class Student {
    public int id; public String name;
    @Override public boolean equals(Object o) { return o instanceof Student s &amp;&amp; s.id == id; }
    @Override public int hashCode() { return id; }
}
Set&lt;Student&gt; set = new HashSet&lt;&gt;();
set.add(rahul /* id 1 */); set.add(amit /* id 2 */); set.add(neha /* id 3 */);
rahul.id = 2;
set.size();                          // 3
set.contains(new Student("x", 1));   // false
set.contains(rahul);                 // true  (but it found Amit!)
set.remove(rahul);                   // true  (removed Amit, not Rahul)
set.add(new Student("Amit", 2));     // true: now two "equal" students, size 3</code></pre>
<p>The notes stop at "the size is still 3". Step through to see the real damage; the bucket contents were read from a live <code>HashSet</code> on JDK 25.</p></div>`,
        widget: {
          type: 'stepper',
          title: 'Inside the HashSet when a key changes',
          steps: [
            { title: 'Add three students', html: buckets({ 1: [R1], 2: [A], 3: [N] }, -1, 'Rahul in bucket 1, Amit in 2, Neha in 3.'),
              caption: '<p>hashCode is the id, so Rahul (1), Amit (2) and Neha (3) go to buckets 1, 2 and 3 of the 16-bucket table. Each entry also stores the hash it was filed with.</p>' },
            { title: 'rahul.id = 2', html: buckets({ 1: [R2], 2: [A], 3: [N] }, -1, 'Rahul now has id 2 but still sits in bucket 1 with stored hash 1.'),
              caption: '<p>Changing the field does not move anything. Rahul\'s current hash is 2, but his entry is still in bucket 1 with stored hash 1. <code>size()</code> is still 3.</p>' },
            { title: 'contains(new Student("x", 1))', html: buckets({ 1: [R2], 2: [A], 3: [N] }, 1, 'Lookup for id 1 goes to bucket 1.'),
              caption: '<p>Hash 1 → bucket 1. The stored hash matches, so <code>equals</code> is called: Rahul\'s id is now 2, not 1. Result: <strong>false</strong>. The student who was added with id 1 can no longer be found by id 1.</p>' },
            { title: 'contains(rahul)', html: buckets({ 1: [R2], 2: [A], 3: [N] }, 2, 'Lookup for Rahul (hash 2) goes to bucket 2 and meets Amit.'),
              caption: '<p>Rahul\'s hash is now 2 → bucket 2, where Amit lives. Amit has id 2, so <code>equals</code> says yes. Result: <strong>true</strong>, but it found the wrong object.</p>' },
            { title: 'remove(rahul)', html: buckets({ 1: [R2], 3: [N] }, 2, 'Amit was removed from bucket 2; Rahul is still in bucket 1.'),
              caption: '<p>The same lookup finds Amit, so <code>remove</code> deletes <strong>Amit</strong>. Rahul stays stranded in bucket 1. The set now holds Rahul and Neha.</p>' },
            { title: 'add(new Student("Amit", 2))', html: buckets({ 1: [R2], 2: [A], 3: [N] }, 2, 'Bucket 2 is empty, so a new Amit is added. Two equal students now coexist.'),
              caption: '<p>Bucket 2 is empty, so the add succeeds. The set holds Rahul (id 2) and Amit (id 2), which are <code>equals</code> to each other: a "set" with a duplicate, size 3. <strong>Fix:</strong> make key fields final; use a record such as <code>record StudentKey(String name, int id)</code>.</p>' }
          ]
        }
      },
      {
        id: 'ordering',
        title: 'Comparable vs Comparator',
        html: `
<p>Equality says whether two objects are the same; ordering says which comes first. Java has two ways to define it:</p>
<ul>
<li><strong><code>Comparable&lt;T&gt;</code></strong>: the class itself implements <code>compareTo(T other)</code>. This is its <dfn data-g="natural-ordering">natural ordering</dfn>, used by <code>Collections.sort(list)</code>, <code>TreeSet</code> and <code>TreeMap</code> by default. One per class.</li>
<li><strong><code>Comparator&lt;T&gt;</code></strong>: a separate object with <code>compare(a, b)</code>. You can have as many as you like (by name, by salary, by age then name), and you can sort classes you don't own. A <dfn data-g="comparator">comparator</dfn> is usually a lambda or built from factory methods.</li>
</ul>
<p>Both return a negative number, zero or a positive number. Build comparators from the factory methods, which are readable and cannot overflow:</p>
<pre><code class="language-java">record Emp(String name, double salary, int age) {}
emps.sort(Comparator.comparingDouble(Emp::salary).thenComparing(Emp::name));
emps.sort(Comparator.comparingDouble(Emp::salary).reversed());
emps.sort(Comparator.comparingInt(Emp::age));</code></pre>
<div class="callout"><span class="callout-title">Worked example: why subtraction is wrong</span>
<p>A comparator <code>(x, y) -&gt; x - y</code> looks fine until the subtraction overflows. On JDK 25, <code>compare(Integer.MIN_VALUE, 1)</code> returns 2147483647 (positive: "MIN_VALUE is bigger"), and sorting <code>[1, MIN_VALUE, 0, MAX_VALUE, -5]</code> gives <code>[0, 1, 2147483647, -2147483648, -5]</code>.
<code>Integer::compare</code> gives the right order: <code>[-2147483648, -5, 0, 1, 2147483647]</code>.</p>
<p>Casting a difference of doubles is worse: <code>(int) (1000.5 - 1000.2)</code> is 0, so two different salaries compare as equal.</p></div>
<p><strong>Sorted collections use the ordering, not <code>equals</code>.</strong> A <code>TreeSet</code> considers two elements duplicates when <code>compare</code> returns 0. A <code>TreeSet</code> ordered only by age keeps just one of two people aged 30.
That is why the javadoc strongly recommends orderings that are <dfn data-g="consistent-with-equals">consistent with equals</dfn>. Its own example is <code>BigDecimal</code>: <code>1.0</code> and <code>1.00</code> are not <code>equals</code> but compare as 0, so a <code>HashSet</code> holds both (size 2) and a <code>TreeSet</code> holds one (size 1). Lesson 1.10 returns to this.</p>`,
        widget: {
          type: 'codecompare',
          title: 'The notes\' comparators (Java pp.44, 58)',
          intro: '<p>The notes sort employees and students with these comparators (the first two appear in commented-out and stream code on p.44, the third on p.58). Each one "works" on the notes\' sample data. Find the inputs that break them.</p>',
          lang: 'java',
          buggy:
'// sort on basis of empId in ascending order using lambda\n' +
'Collections.sort(empList, (o1, o2) -> o1.getEmpId() - o2.getEmpId());\n' +
'\n' +
'// sort on basis of salary in ascending order using the stream API\n' +
'empList.stream().sorted((o1, o2) -> (int) (o1.getSalary() - o2.getSalary()))\n' +
'       .forEach(System.out::println);\n' +
'\n' +
'Comparator<Student> ageComparator = (s1, s2) -> s1.getAge() - s2.getAge();\n',
          bugs: [
            { lines: [2, 8], text: '<strong>Integer overflow.</strong> <code>a - b</code> overflows when the values are far apart: <code>Integer.MIN_VALUE - 1</code> is <code>2147483647</code>, so the order flips. IDs and ages are usually small, which is why tests pass. Use <code>Comparator.comparingInt(Employee::getEmpId)</code> or <code>Integer.compare(a, b)</code>.' },
            { lines: [5], text: '<strong>Truncation.</strong> Casting the difference to <code>int</code> throws away the fraction (or overflows for big <code>long</code> salaries): <code>(int) (1000.5 - 1000.2)</code> is 0, so different salaries tie. Use <code>Comparator.comparingDouble(Employee::getSalary)</code> (or <code>comparingLong</code>).' },
            { lines: [], text: 'The notes get it right on p.59 (<code>Integer.compare(s1.getAge(), s2.getAge())</code>), so the same notes teach both styles without saying why one is safe.' }
          ],
          fixed:
'empList.sort(Comparator.comparingInt(Employee::getEmpId));\n' +
'empList.sort(Comparator.comparingInt(Employee::getEmpId).reversed());\n' +
'\n' +
'empList.stream()\n' +
'       .sorted(Comparator.comparingDouble(Employee::getSalary))\n' +
'       .forEach(System.out::println);\n' +
'\n' +
'Comparator<Student> byAge = Comparator.comparingInt(Student::getAge);\n' +
'Comparator<Student> byAgeThenName = byAge.thenComparing(Student::getName);\n',
          fixedNote: '<p>Checked on JDK 25 with our own sample data: <code>Integer::compare</code> sorts <code>MIN_VALUE</code> first, and <code>comparingDouble</code> orders 1000.2 before 1000.5.</p>'
        }
      },
      {
        id: 'wrap-up',
        title: 'Mistakes, legacy and going deeper',
        html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes, collected</span><ul>
<li>Overloading <code>equals(MyType)</code> instead of overriding <code>equals(Object)</code>.</li>
<li>Overriding <code>equals</code> without <code>hashCode</code>, or using different fields in each.</li>
<li>Mutating fields used by <code>equals</code>/<code>hashCode</code> while the object is a key in a hash-based collection.</li>
<li>Subtraction comparators (<code>a - b</code>, <code>(int) (x - y)</code>).</li>
<li>A <code>TreeSet</code>/<code>TreeMap</code> comparator that compares only one field, which silently drops "duplicates".</li>
<li>Mixing <code>getClass()</code> and <code>instanceof</code> equality across a hierarchy.</li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: hand-written data classes</span>
<p>Before Java 16, every data carrier needed hand-written (or IDE-generated) <code>equals</code>, <code>hashCode</code> and <code>toString</code>. Since Java 16, a <code>record</code> generates all three from its components (JEP 395). Records are immutable at the top level, which also makes them safe hash keys (lesson 1.6).</p></aside>
<details class="deeper"><summary>🔬 Go deeper: identity hash, JPA entities, BigDecimal</summary><div>
<p><strong>Why not the address?</strong> Moving collectors relocate objects, but an identity hash must never change. Addresses from bump-pointer allocation are also close together, so they would make poor hash codes. HotSpot generates the value once, stores it in the object header, and keeps it across moves (JDK 25: same value before and after <code>System.gc()</code>).</p>
<p><strong>Entities.</strong> A JPA entity's id is often assigned only when it is saved, so equality based on the id changes during the object's life. That is a mutable key in disguise; lesson 12.2 covers the usual strategies.</p>
<p><strong>BigDecimal.</strong> Its <code>equals</code> compares scale (<code>1.0</code> ≠ <code>1.00</code>) but <code>compareTo</code> doesn't. Use <code>compareTo</code> for money comparisons, and <code>stripTrailingZeros()</code> before using one as a hash key (lesson 1.10).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"What breaks if you override equals but not hashCode?" Equal objects get different hashes, so hash-based collections store duplicates and fail lookups.</li>
<li>"Why must HashMap keys be immutable?" The bucket is chosen from the hash at insertion; changing the key strands the entry, and lookups can find or remove the wrong one (walk through the stepper).</li>
<li>"Comparable or Comparator?" Comparable for the one natural order a class owns; Comparators for every other order. Keep sorted-collection orderings consistent with equals.</li></ul></aside>`
      }
    ],
    takeaways: [
      'equals must be reflexive, symmetric, transitive, consistent, and false for null; equal objects must have equal hash codes.',
      'Override <code>equals(Object)</code> with <code>@Override</code>; an <code>equals(MyType)</code> overload is ignored by collections.',
      'HotSpot\'s default hashCode is a stored pseudo-random value, not an address; default toString is <code>Class@hexHash</code>.',
      'Changing a key\'s equals/hashCode fields after insertion strands it: lookups miss, and <code>remove</code> can delete a different element. Use immutable keys or records.',
      'Build comparators with <code>comparingInt/Double</code> and <code>thenComparing</code>; never subtract.',
      'TreeSet/TreeMap treat <code>compare == 0</code> as a duplicate; keep orderings consistent with equals.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'Which property of <code>equals</code> is missing from the notes\' description of the contract?',
        choices: ['<code>x.equals(null)</code> must be false', 'Equal objects must have equal hash codes', 'Unequal objects may share a hash code', 'Overriding equals requires overriding hashCode'], answer: 0,
        explain: '<p>The notes cover the hashCode rules but not the five equals properties; the non-null rule is the one most often forgotten. The full list: reflexive, symmetric, transitive, consistent, non-null.</p>' },
      { id: 'q2', type: 'tf', prompt: 'If <code>a.equals(b)</code> is true, then <code>a.hashCode() == b.hashCode()</code> must be true.', answer: true,
        explain: '<p>True; that is the hashCode contract. The reverse does not hold: unequal objects may share a hash code.</p>' },
      { id: 'q3', type: 'mcq', prompt: 'A class declares <code>public boolean equals(Student other)</code> (and a matching hashCode). You add two equal students to a <code>HashSet</code>. What is the size?',
        choices: ['2', '1', '0', 'It does not compile'], answer: 0,
        explain: '<p>That method overloads <code>equals</code>; it does not override <code>equals(Object)</code>, which is what HashSet calls. The inherited identity <code>equals</code> sees two different objects: size 2 on JDK 25.</p>' },
      { id: 'q4', type: 'mcq', prompt: 'On HotSpot (JDK 25 defaults), what does <code>Object.hashCode()</code> return for a class that does not override it?',
        choices: ['A pseudo-random value generated on first call and stored in the object header', 'The object\'s current memory address', 'Always 0', 'A hash of the object\'s field values'], answer: 0,
        explain: '<p>The default <code>-XX:hashCode=5</code> mode uses a thread-local xor-shift generator; the value is stored in the header so it survives the object being moved by the GC.</p>' },
      { id: 'q5', type: 'scenario', stem: '<p>A cache is a <code>HashMap&lt;Order, Price&gt;</code>. <code>Order</code> has a mutable <code>status</code> field that its <code>equals</code> and <code>hashCode</code> use. After orders move from NEW to PAID, <code>cache.get(order)</code> returns <code>null</code>, yet <code>cache.size()</code> has not dropped.</p>',
        prompt: 'What is happening, and what is the right fix?',
        choices: ['The entries are filed under the old hash; key on an immutable value such as a record of the order id', 'HashMap evicts entries when they change; use ConcurrentHashMap', 'The GC collected the keys; hold strong references', 'Price is mutable; make Price a record'], answer: 0,
        explain: '<p>Each entry stays in the bucket chosen by the hash at insertion. After <code>status</code> changes, lookups go to a different bucket and miss. Key on something that never changes, e.g. <code>record OrderKey(long id)</code>.</p>' },
      { id: 'q6', type: 'mcq', prompt: 'With <code>Comparator&lt;Integer&gt; c = (x, y) -&gt; x - y;</code>, what is <code>c.compare(Integer.MIN_VALUE, 1)</code>?',
        choices: ['2147483647', '-2147483649', '-1', 'It throws ArithmeticException'], answer: 0,
        explain: '<p><code>MIN_VALUE - 1</code> wraps around to <code>MAX_VALUE</code> (int arithmetic does not throw on overflow), so the comparator claims MIN_VALUE is the larger value. <code>Integer.compare</code> returns -1.</p>' },
      { id: 'q7', type: 'fill', prompt: 'Three employees have salaries 1000.5, 1000.2 and 900.0. They are added to a <code>TreeSet</code> whose comparator is <code>comparingInt(e -&gt; (int) e.salary())</code>. What is the set\'s size?',
        answer: '2', accept: ['two'],
        explain: '<p>1000.5 and 1000.2 both become 1000, so the TreeSet sees compare == 0 and keeps only the first: size 2 on JDK 25. Sorted sets use the comparator, not equals.</p>' },
      { id: 'q8', type: 'mcq', prompt: 'What is true of <code>record Point(int x, int y) {}</code>?',
        choices: ['equals, hashCode and toString are generated from x and y', 'equals compares identity unless you override it', 'hashCode is the identity hash', 'toString prints Point@hex'], answer: 0,
        explain: '<p>Records derive all three from their components: two <code>Point(1, 2)</code> are equal with equal hashes, and <code>toString</code> prints <code>Point[x=1, y=2]</code>.</p>' },
      { id: 'q9', type: 'tf', prompt: '<code>new BigDecimal("1.0")</code> and <code>new BigDecimal("1.00")</code> are equal according to <code>equals</code>.', answer: false,
        explain: '<p>False: equals also compares the scale. <code>compareTo</code> returns 0, so a HashSet holds both (size 2) while a TreeSet holds one (size 1).</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'The five equals properties?', back: 'Reflexive, symmetric, transitive, consistent, and x.equals(null) is false.' },
      { id: 'f2', front: 'The hashCode contract?', back: 'Equal objects must have equal hash codes; consistent while unchanged; unequal objects may collide.' },
      { id: 'f3', front: 'Default hashCode on HotSpot?', back: 'A thread-local pseudo-random value (hashCode=5), generated on first call and stored in the header. Not the address.' },
      { id: 'f4', front: 'Default toString?', back: '<code>getClass().getName() + "@" + Integer.toHexString(hashCode())</code>.' },
      { id: 'f5', front: 'What happens when a HashSet element\'s key fields change?', back: 'It stays in the old bucket: lookups by the old value miss, lookups by the new value can hit a different element, and remove can delete the wrong one.' },
      { id: 'f6', front: 'Comparable vs Comparator?', back: 'Comparable: compareTo inside the class, one natural order. Comparator: compare(a, b) outside, any number of orders.' },
      { id: 'f7', front: 'Safe comparator idioms?', back: '<code>Comparator.comparingInt(...)</code>, <code>comparingDouble</code>, <code>thenComparing</code>, <code>reversed()</code>, <code>Integer.compare</code>. Never <code>a - b</code>.' },
      { id: 'f8', front: '"Consistent with equals"?', back: 'compare(a, b) == 0 exactly when a.equals(b). Sorted sets/maps rely on it; BigDecimal is the classic exception.' },
      { id: 'f9', front: 'getClass() vs instanceof in equals?', back: 'instanceof lets a subclass that adds state break symmetry; getClass() or a final class (like a record) avoids it.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Write equals and hashCode for <code>Coordinate</code>.</strong> Write the class with <code>int x, y</code> so that it works as a HashMap key. Then write the same thing as a record, and check both with a <code>get</code> using a new, equal object.</p>',
        hint: '<p>Final fields, <code>@Override equals(Object)</code>, <code>Objects.hash</code> over exactly the fields used in equals.</p>',
        solution: '<p>See the worked example above (Code p.34 is correct). Record version: <code>record Coordinate(int x, int y) {}</code>. On JDK 25 both versions return <code>"Starting Point"</code> for <code>map.get(new Coordinate(10, 20))</code>, and the class version\'s hash is 1291.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Fix the salary comparator.</strong> Replace <code>(o1, o2) -&gt; (int) (o1.getSalary() - o2.getSalary())</code> with a comparator that sorts by salary descending, then by name ascending. Give two salaries that the old version treats as equal.</p>',
        solution: '<pre><code class="language-java">Comparator&lt;Employee&gt; c = Comparator.comparingDouble(Employee::getSalary).reversed()\n        .thenComparing(Employee::getName);</code></pre><p><code>reversed()</code> applies only to the salary part because it comes before <code>thenComparing</code>: on JDK 25, salaries 900, 1000.5 (Bo), 1000.5 (Al) and 1000.2 sort as <code>[Al, Bo, Di, Cy]</code>. 1000.5 and 1000.2 compare as 0 in the old version (difference 0.3, cast to 0).</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '44, 58–60', note: 'comparators, Comparable vs Comparator, equals/hashCode; corrected' },
      { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '29–35', note: 'equals/hashCode demos, mutable HashSet key, Coordinate key' },
      { kind: 'web', title: 'Object (Java SE 25 API): equals, hashCode and toString contracts', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Comparable (Java SE 25 API): consistency with equals, BigDecimal example', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Comparable.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Comparator (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Comparator.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'globals.hpp (source, tag jdk-25-ga): hashCode default 5', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/jdk-25-ga/src/hotspot/share/runtime/globals.hpp', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JVM Anatomy Quark #26: Identity Hash Code', publisher: 'Aleksey Shipilëv', url: 'https://shipilev.net/jvm/anatomy-quarks/26-identity-hash-code/', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Set (Java SE 25 API): behaviour with mutable elements', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Set.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'JEP 395: Records', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/395', retrieved: '2026-12-02' },
      { kind: 'web', title: 'TreeMap.java (source): ordering must be consistent with equals', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/TreeMap.java', retrieved: '2026-12-02' },
      { kind: 'note', title: 'Verified by running', note: 'The mutable-key sequence (bucket contents read by reflection from a real HashSet), the equals/hashCode bugs, the symmetry break, Coordinate (hash 1291), records, default toString, comparator overflow and truncation, TreeSet de-duplication and the BigDecimal case were run on Temurin 25.0.5.1 on 2026-12-07.' }
    ]
  });
})();
