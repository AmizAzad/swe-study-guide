/* Lesson 3.5 — Iteration semantics: fail-fast vs weakly consistent vs snapshot; unmodifiable vs immutable.
   Facts: phase-2 collections §C8, §C9, A15, D1, E11 (ArrayList/HashMap sources, java.util.concurrent package
   summary, CopyOnWriteArrayList, List/Set/Collections javadoc). modCount values were read by reflection
   (--add-opens java.base/java.util) in verify/3.5/Run35.java; every outcome below was printed by that program on
   Temurin 25.0.5.1, 2026-12-07. */
(function () {
  function cells(items, cursor, removed) {
    return '<table><thead><tr>' + items.map(function (x, i) { return '<th scope="col">' + i + '</th>'; }).join('') + '</tr></thead><tbody><tr>' +
      items.map(function (x, i) { return '<td' + (i === cursor ? ' class="tv-match"' : '') + '><code>"' + x + '"</code>' + (i === cursor ? ' <span class="tv-tag">cursor</span>' : '') + '</td>'; }).join('') + '</tr></tbody></table>';
  }
  function counters(mod, exp) {
    return '<p><code>modCount = ' + mod + '</code> · <code>expectedModCount = ' + exp + '</code>' + (mod !== exp ? ' · <strong>mismatch</strong>' : '') + '</p>';
  }
  var STEPS = [
    { title: 'Create the iterator', html: cells(['a', '', 'b', 'c'], 0) + counters(0, 0), caption: '<code>for (String s : list)</code> creates an iterator that copies the list\'s <code>modCount</code> (0) into its own <code>expectedModCount</code>. The cursor points at index 0.' },
    { title: 'next() → "a"', html: cells(['a', '', 'b', 'c'], 1) + counters(0, 0), caption: '<code>next()</code> first checks <code>modCount == expectedModCount</code> (0 == 0), returns "a" and moves the cursor to 1.' },
    { title: 'next() → ""', html: cells(['a', '', 'b', 'c'], 2) + counters(0, 0), caption: 'Returns the empty string; the cursor is now 2. The loop body is about to call <code>list.remove(s)</code>.' },
    { title: 'list.remove("")', html: cells(['a', 'b', 'c'], 2) + counters(1, 0), caption: 'A structural change through the <em>list</em>, not the iterator: elements shift left, size becomes 3 and <code>modCount</code> becomes 1. The iterator still expects 0. Note that "b" has slid under the cursor\'s left side and will be skipped.' },
    { title: 'hasNext(), next() → CME', html: cells(['a', 'b', 'c'], 2) + counters(1, 0), caption: '<code>hasNext()</code> only compares cursor (2) with size (3): true. <code>next()</code> then sees 1 ≠ 0 and throws <code>ConcurrentModificationException</code>. Final list: <code>[a, b, c]</code>.' },
    { title: 'Fix 1: Iterator.remove()', html: '<pre><code class="language-java">Iterator&lt;String&gt; it = list.iterator();\nwhile (it.hasNext()) if (it.next().isEmpty()) it.remove();\n// modCount = 1, and the iterator updated expectedModCount to 1 → [a, b, c]</code></pre>', caption: 'Removing through the iterator changes <code>modCount</code> <em>and</em> the iterator\'s expectation, and moves the cursor back so nothing is skipped.' },
    { title: 'Fix 2: removeIf', html: '<pre><code class="language-java">list.removeIf(String::isEmpty);   // [a, b, c]</code></pre>', caption: '<code>removeIf</code> (Java 8) is shorter and lets the collection do the removal in one pass.' },
    { title: 'Contrast: CopyOnWriteArrayList', html: '<pre><code class="language-java">CopyOnWriteArrayList&lt;Integer&gt; cow = new CopyOnWriteArrayList&lt;&gt;(List.of(10, 20, 30));\nfor (Integer v : cow) if (v == 20) cow.add(40);\n// iterator saw [10, 20, 30]; list is now [10, 20, 30, 40]; no CME</code></pre>', caption: 'A snapshot iterator walks the array that existed when it was created. Every write copies the array, so the iterator never sees later changes and never throws, and <code>it.remove()</code> throws <code>UnsupportedOperationException</code>.' }
  ];

LP.registerLesson({
  id: '3.5',
  title: 'Iteration semantics; unmodifiable vs immutable collections',
  objectives: [
    'Predict when a <code>ConcurrentModificationException</code> is thrown, and fix the loop with <code>Iterator.remove</code> or <code>removeIf</code>.',
    'Distinguish the three official iterator guarantees: fail-fast, weakly consistent and snapshot.',
    'Explain why fail-fast is best-effort and is not a thread-safety mechanism.',
    'Distinguish an unmodifiable view from an unmodifiable copy, and both from a truly immutable object graph.',
    'Predict what <code>List.of</code>, <code>Set.of</code>, <code>Map.of</code> and <code>Arrays.asList</code> reject.'
  ],
  sections: [
    {
      id: 'failfast',
      title: 'Fail-fast iterators and modCount',
      html: `
<p>Every <code>java.util</code> list, set and map (ArrayList, HashMap, TreeMap…) has <dfn data-g="fail-fast">fail-fast</dfn> iterators. The collection keeps a counter, <dfn data-g="mod-count">modCount</dfn>, that goes up on every <em>structural</em> change (add, remove, resize; not <code>set</code> on an existing index or <code>put</code> on an existing key). An iterator remembers the value it saw at creation and checks it on each <code>next()</code>. If the collection changed behind its back, it throws <code>ConcurrentModificationException</code> (CME) instead of returning garbage.</p>
<div class="callout"><span class="callout-title">Worked example: removing inside a for-each loop</span>
<pre><code class="language-java">List&lt;String&gt; l = new ArrayList&lt;&gt;(List.of("a", "", "b", "c"));
for (String s : l)
    if (s.isEmpty()) l.remove(s);     // ConcurrentModificationException on the next next()
l.removeIf(String::isEmpty);          // the fix → [a, b, c]</code></pre>
<p>Step through the counters below (values read from the real <code>modCount</code> field on JDK 25).</p></div>`,
      widget: { type: 'stepper', title: 'modCount watch', intro: '<p>The list, the iterator\'s cursor and the two counters at each step.</p>', steps: STEPS }
    },
    {
      id: 'best-effort',
      title: 'Best-effort only: the quirks',
      html: `
<p>The javadoc is careful: fail-fast behaviour is provided "on a best-effort basis" and "should be used only to detect bugs". Two consequences, both observed on JDK 25:</p>
<ul>
<li><strong>Some bugs don't throw.</strong> Remove the <em>second-to-last</em> element in a for-each loop: <code>["a", "b", "c"]</code>, removing "b". After the removal the cursor (2) equals the new size (2), so <code>hasNext()</code> returns false and the loop just ends. No CME, but "c" was never visited (visited: <code>[a, b]</code>).</li>
<li><strong>Not every change is structural.</strong> <code>list.set(0, "z")</code> during iteration, or <code>map.put(existingKey, v)</code>, does not throw. <code>map.put(newKey, v)</code> during iteration of a HashMap does.</li>
</ul>
<p>The notes' own example (Java p.63) behaves as described: iterating <code>[10, 20, 30]</code> and calling <code>list.add(40)</code> at 20 prints 10 and 20, then throws.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>A CME is a <strong>bug detector for a single thread</strong> that modifies a collection while iterating it, not a concurrency control. With real threads, an unsynchronised HashMap can be corrupted without any CME at all. The "C" in the name misleads.</p></aside>`
    },
    {
      id: 'kinds',
      title: 'Three official guarantees (and the slang)',
      html: `
<div class="table-scroll"><table><thead><tr><th scope="col">Javadoc term</th><th scope="col">Who</th><th scope="col">On concurrent change</th><th scope="col">Sees later changes?</th><th scope="col"><code>it.remove()</code></th></tr></thead><tbody>
<tr><td><strong>Fail-fast</strong></td><td>ArrayList, HashMap, TreeMap, Vector's iterator…</td><td>CME (best effort)</td><td>n/a</td><td>supported</td></tr>
<tr><td><dfn data-g="weakly-consistent">Weakly consistent</dfn></td><td><code>java.util.concurrent</code>: ConcurrentHashMap, ConcurrentLinkedQueue…; also EnumMap</td><td>never throws CME</td><td>maybe: each element present at creation is seen exactly once; later changes may or may not show</td><td>supported</td></tr>
<tr><td><dfn data-g="snapshot-iterator">Snapshot</dfn></td><td>CopyOnWriteArrayList, CopyOnWriteArraySet</td><td>never throws</td><td>no: iterates the array as it was</td><td><code>UnsupportedOperationException</code></td></tr>
</tbody></table></div>
<p>Our runs: iterating a ConcurrentHashMap with keys 0–3 while removing 3 and adding 100 saw <code>[0, 1, 2, 100]</code> without error; a ConcurrentLinkedQueue <code>[1, 2]</code> saw a 3 added mid-loop. And the oldest API of all, Vector's <code>Enumeration</code> from <code>elements()</code>, is <em>not</em> fail-fast: it happily saw an element added during the loop, while Vector's <code>iterator()</code> threw CME for the same change.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes (notes, Java pp.62–64)</span><ul>
<li><strong>"Fail-safe" as a category with a "Thread safety: thread-safe" column.</strong> "Fail-safe" is blog and interview slang; the javadoc says <em>weakly consistent</em> or <em>snapshot</em>. Thread safety is a property of the <em>collection</em>, not of its iterator.</li>
<li><strong>"Fail-fast guarantees the error is detected."</strong> Best effort only; see the second-to-last quirk.</li>
<li><strong>Removing with <code>list.remove(…)</code> inside for-each.</strong> Use <code>Iterator.remove()</code> or <code>removeIf</code>.</li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: Enumeration</span>
<p><code>Enumeration</code> (<code>Vector.elements()</code>, <code>Hashtable.keys()</code>) predates Java 1.2. It has no <code>remove</code> and no fail-fast check. Use <code>Iterator</code>, or for-each.</p></aside>`
    },
    {
      id: 'unmodifiable',
      title: 'Unmodifiable views, unmodifiable copies, immutable data',
      html: `
<p>Three different promises hide behind the word "immutable":</p>
<ol>
<li>An <dfn data-g="unmodifiable-view">unmodifiable view</dfn>, <code>Collections.unmodifiableList(list)</code>: <em>you</em> can't change it through this reference, but it reads through to the original, so it changes when the original does.</li>
<li>An <strong>unmodifiable copy</strong>, <code>List.copyOf(list)</code> (Java 10), <code>List.of(…)</code> (Java 9), <code>Stream.toList()</code> (Java 16): nobody can add, remove or replace elements.</li>
<li><strong>Immutable data</strong>: an unmodifiable collection of immutable elements (Strings, records of immutable fields). Only this is safe to share freely.</li>
</ol>
<div class="callout"><span class="callout-title">Worked example: view vs copy (JDK 25 run)</span>
<pre><code class="language-java">List&lt;String&gt; base = new ArrayList&lt;&gt;(List.of("a"));
List&lt;String&gt; view = Collections.unmodifiableList(base);
List&lt;String&gt; copy = List.copyOf(base);
base.add("b");
view.size();   // 2   ← sees the change: view = [a, b]
copy.size();   // 1
view.add("c"); // UnsupportedOperationException

List&lt;StringBuilder&gt; sbs = List.of(new StringBuilder("x"));
sbs.get(0).append("!");   // [x!]: the list is unmodifiable, its elements are not</code></pre></div>
<p>What the factory methods reject (all observed on JDK 25):</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Call</th><th scope="col">Result</th></tr></thead><tbody>
<tr><td><code>List.of(1).add(2)</code>, <code>Stream.of(1).toList().set(0, 2)</code></td><td>UnsupportedOperationException</td></tr>
<tr><td><code>List.of("a", null)</code>, <code>List.copyOf(listWithNull)</code></td><td>NullPointerException</td></tr>
<tr><td><code>List.of(1).contains(null)</code></td><td>NullPointerException (the javadoc allows this)</td></tr>
<tr><td><code>Set.of("a", "a")</code></td><td>IllegalArgumentException: duplicate element: a</td></tr>
<tr><td><code>Map.of("k", 1, "k", 2)</code></td><td>IllegalArgumentException: duplicate key: k</td></tr>
<tr><td><code>Arrays.asList(1, 2).add(3)</code></td><td>UnsupportedOperationException (fixed size), but <code>set</code> works and writes through to the array</td></tr>
</tbody></table></div>
<p><code>Set.of</code> and <code>Map.of</code> iteration order is unspecified (our run printed <code>[four, three, one, two]</code>). These collections are <em>value-based</em>: don't rely on their identity or synchronise on them.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (notes, Java p.5): belt, braces and a second belt</span>
<p><code>this.skills = Collections.unmodifiableList(List.copyOf(skills));</code> is redundant: <code>List.copyOf</code> already returns an unmodifiable copy. <code>List.copyOf(skills)</code> alone is the defensive copy. (And <code>List.copyOf</code> of a list that is already an unmodifiable <code>List.of</code> list returned the same instance in our run, so it is cheap.)</p></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: <code>Collections.unmodifiable*</code> as a defensive copy</span>
<p>Before Java 10, code often returned <code>Collections.unmodifiableList(new ArrayList&lt;&gt;(list))</code>. <code>List.copyOf</code> does it in one call. Keep <code>unmodifiableList</code> for when you deliberately want a read-only <em>live</em> view of state you own.</p></aside>
<details class="deeper"><summary>🔬 Go deeper: records with collection fields</summary><div>
<p>A record's fields are final, but a final reference to a mutable list is still a mutable list. <code>record Team(List&lt;String&gt; members)</code> built from an <code>ArrayList</code> that the caller later appends to shows the new member: our run printed <code>[ann, bob]</code>. Copy in the compact constructor: <code>Team { members = List.copyOf(members); }</code> (lesson 1.6).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Fail-fast vs fail-safe?" Use the javadoc terms: fail-fast (CME, best effort, a bug detector), weakly consistent (concurrent collections, no CME, may see updates), snapshot (copy-on-write, no CME, no remove). Then say iterator behaviour is not thread safety.</li>
<li>"Is an unmodifiable list immutable?" Not necessarily: a view changes with its source, and even a copy can hold mutable elements.</li>
<li>"How do you remove while iterating?" <code>Iterator.remove()</code> or <code>removeIf</code>; for maps, <code>entrySet().removeIf(…)</code>.</li></ul></aside>`
    }
  ],
  takeaways: [
    'java.util iterators are fail-fast: a structural change outside the iterator bumps <code>modCount</code> and the next <code>next()</code> throws CME, on a best-effort basis.',
    'Remove while iterating with <code>Iterator.remove()</code> or <code>removeIf</code>. Removing the second-to-last element "works" silently and skips the last one.',
    'Concurrent collections are weakly consistent (never CME, may see updates); CopyOnWrite collections iterate a snapshot (never CME, no remove).',
    '"Fail-safe" is slang; CME is a bug detector, not thread safety.',
    '<code>Collections.unmodifiableList</code> is a live read-only view; <code>List.copyOf</code>/<code>List.of</code>/<code>toList()</code> are unmodifiable copies. Neither makes the elements immutable.',
    '<code>List.of</code>/<code>Set.of</code>/<code>Map.of</code> reject nulls (NPE) and mutation (UOE); <code>Set.of</code>/<code>Map.of</code> reject duplicates (IAE); <code>Arrays.asList</code> is fixed-size but settable.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: '<code>List&lt;String&gt; l = new ArrayList&lt;&gt;(List.of("a", "", "b", "c")); for (String s : l) if (s.isEmpty()) l.remove(s);</code> What happens?',
      choices: ['<code>ConcurrentModificationException</code>', 'The list becomes <code>[a, b, c]</code> with no error', 'An infinite loop', '<code>IndexOutOfBoundsException</code>'], answer: 0,
      explain: '<p>The removal at index 1 increments modCount; on the next <code>next()</code> the iterator sees 1 ≠ 0 and throws. The list is <code>[a, b, c]</code> afterwards, but the loop crashes.</p>' },
    { id: 'q2', type: 'mcq', prompt: 'Iterating <code>["a", "b", "c"]</code> with for-each and calling <code>list.remove("b")</code> when you reach "b". What happens on JDK 25?',
      choices: ['The loop ends without an exception and never visits "c"', 'CME on the next iteration', 'It visits "c" normally', '<code>NoSuchElementException</code>'], answer: 0,
      explain: '<p>After the removal, cursor 2 equals size 2, so <code>hasNext()</code> is false and <code>next()</code>, which holds the check, never runs. This is why fail-fast is only best-effort.</p>' },
    { id: 'q3', type: 'fill', prompt: 'Which <code>Collection</code> method (Java 8) removes every element matching a predicate, safely and in one call?',
      answer: 'removeIf', accept: ['removeIf()', 'Collection.removeIf'],
      explain: '<p><code>list.removeIf(String::isEmpty)</code>. For maps, <code>map.entrySet().removeIf(e -&gt; …)</code>.</p>' },
    { id: 'q4', type: 'tf', prompt: 'Iterators of <code>java.util.concurrent</code> collections such as ConcurrentHashMap never throw <code>ConcurrentModificationException</code>.', answer: true,
      explain: '<p>True. They are weakly consistent: they tolerate concurrent changes, see each element present at creation once, and may or may not reflect later changes.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'You iterate a <code>CopyOnWriteArrayList</code> [10, 20, 30] and call <code>list.add(40)</code> when you reach 20. What does the loop see?',
      choices: ['10, 20, 30, and the list ends as [10, 20, 30, 40]', '10, 20, 30, 40', 'CME after 20', '10, 20, then the loop stops'], answer: 0,
      explain: '<p>Snapshot iterator: it walks the array that existed when the iterator was created. The write made a new array that the iterator never sees.</p>' },
    { id: 'q6', type: 'mcq', prompt: '<code>view = Collections.unmodifiableList(base); copy = List.copyOf(base);</code> with base = [a]. After <code>base.add("b")</code>, what are the sizes of view and copy?',
      choices: ['view 2, copy 1', 'view 1, copy 1', 'view 2, copy 2', '<code>base.add</code> throws'], answer: 0,
      explain: '<p>The view reads through to <code>base</code>; the copy was taken before the add. Neither can be modified through its own reference.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'What does <code>Set.of("a", "a")</code> do?',
      choices: ['Throws <code>IllegalArgumentException</code>', 'Returns a set with one element', 'Returns a set with two elements', 'Throws <code>NullPointerException</code>'], answer: 0,
      explain: '<p>The factory rejects duplicates: "duplicate element: a". <code>new HashSet&lt;&gt;(List.of("a", "a"))</code> would quietly keep one.</p>' },
    { id: 'q8', type: 'tf', prompt: 'A ConcurrentModificationException means another thread modified the collection.', answer: false,
      explain: '<p>False. Most CMEs come from a single thread modifying the collection inside its own loop. And when threads really do race on a HashMap, there may be no CME at all: detection is best-effort.</p>' },
    { id: 'q9', type: 'scenario', stem: '<p>A scheduled job iterates a shared <code>ArrayList</code> of active sessions every minute, while request threads add and remove sessions. It occasionally fails with CME, and once it skipped a session silently.</p>',
      prompt: 'What is the best fix?',
      choices: ['Use a thread-safe collection designed for it, e.g. <code>CopyOnWriteArrayList</code> if writes are rare, or a <code>ConcurrentHashMap</code>-based set', 'Catch CME and retry the loop', 'Wrap the loop in <code>try/finally</code>', 'Switch to <code>LinkedList</code>'], answer: 0,
      explain: '<p>The ArrayList is not thread-safe at all; the CME is a symptom, not the disease. Pick a concurrent collection: copy-on-write gives snapshot iteration (good when reads dominate), <code>ConcurrentHashMap.newKeySet()</code> gives weakly consistent iteration with cheap writes.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'Which statement about <code>Arrays.asList(arr)</code> is correct?',
      choices: ['It is fixed-size: <code>add</code> throws, but <code>set</code> works and writes through to the array', 'It is a fully modifiable ArrayList copy', 'It is fully unmodifiable, like <code>List.of</code>', 'It rejects null elements'], answer: 0,
      explain: '<p>It is a list view over the array. Our run: <code>add</code> → UnsupportedOperationException; <code>set(0, "Z")</code> changed <code>arr[0]</code> to "Z".</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Fail-fast iterator', back: 'Throws ConcurrentModificationException when the collection was structurally modified outside the iterator, on a best-effort basis. Use only to detect bugs.' },
    { id: 'f2', front: 'modCount vs expectedModCount', back: 'The collection counts structural changes; the iterator stores the count at creation and compares it in next().' },
    { id: 'f3', front: 'Weakly consistent iterator', back: 'java.util.concurrent (and EnumMap): never CME; sees each element present at creation once; may reflect later changes.' },
    { id: 'f4', front: 'Snapshot iterator', back: 'CopyOnWriteArrayList/Set: iterates the array as it was; no CME; <code>remove()</code> unsupported.' },
    { id: 'f5', front: 'Safe removal during iteration', back: '<code>Iterator.remove()</code> or <code>removeIf</code> (maps: <code>entrySet().removeIf</code>).' },
    { id: 'f6', front: 'Second-to-last removal quirk', back: 'Removing it in for-each ends the loop silently (cursor == size) and skips the last element. No CME.' },
    { id: 'f7', front: 'unmodifiableList vs List.copyOf', back: 'unmodifiableList: live read-only view. copyOf: unmodifiable snapshot (and no nulls).' },
    { id: 'f8', front: 'List.of / Set.of / Map.of restrictions', back: 'NPE on nulls (even contains(null) may throw), UOE on mutation, IAE on duplicate Set elements or Map keys, unspecified Set/Map order.' },
    { id: 'f9', front: 'Arrays.asList', back: 'Fixed-size view over the array: set writes through; add/remove throw UOE.' },
    { id: 'f10', front: 'Is "fail-safe" a javadoc term?', back: 'No. Say weakly consistent or snapshot. Iterator behaviour ≠ thread safety.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Fix three CME loops.</strong> (a) Remove empty strings from a <code>List&lt;String&gt;</code> in a for-each loop. (b) Remove map entries whose value is 0 while iterating <code>keySet()</code>. (c) Add a "copy" of each element to the list you are iterating.</p>',
      solution: '<ol><li><code>list.removeIf(String::isEmpty);</code></li><li><code>map.entrySet().removeIf(e -&gt; e.getValue() == 0);</code> (or <code>map.values().removeIf(v -&gt; v == 0)</code>).</li><li>Collect first, then add: <code>List&lt;String&gt; extra = new ArrayList&lt;&gt;(); for (String s : list) extra.add(s + "-copy"); list.addAll(extra);</code> (or iterate over <code>List.copyOf(list)</code>).</li></ol>' },
    { id: 'e2',
      prompt: '<p><strong>Return a safe read-only list from a getter.</strong> A class holds <code>private final List&lt;String&gt; tags</code>, filled from a constructor argument. Make sure callers can neither modify the class\'s list nor see later changes the <em>caller</em> makes to the list it passed in.</p>',
      solution: '<pre><code class="language-java">Article(List&lt;String&gt; tags) { this.tags = List.copyOf(tags); }   // defensive copy in; also rejects nulls\npublic List&lt;String&gt; tags() { return tags; }                       // already unmodifiable: no copy needed</code></pre><p>Do not wrap it again in <code>Collections.unmodifiableList</code> (notes, Java p.5): <code>List.copyOf</code> is already unmodifiable.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '5, 62–64', note: 'immutable class example; fail-fast/fail-safe table corrected' },
    { kind: 'web', title: 'ArrayList.java (source: modCount and fail-fast iterator)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/ArrayList.java', retrieved: '2026-12-02' },
    { kind: 'web', title: 'java.util.concurrent package summary (weakly consistent iterators)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'CopyOnWriteArrayList (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/CopyOnWriteArrayList.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'List (Java SE 25 API): unmodifiable lists', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/List.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Set (Java SE 25 API): unmodifiable sets', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Set.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Collections (Java SE 25 API): unmodifiable views', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Collections.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Vector.java (source: Enumeration is not fail-fast)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/Vector.java', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'modCount trace (reflection), CME cases, the second-to-last quirk, the notes\' FailFastDemo/FailSafeDemo, non-structural changes, CHM/CLQ/COW/Vector Enumeration behaviour, views vs copies and every factory-method restriction were run on Temurin 25.0.5.1, 2026-12-07.' }
  ]
});
})();
