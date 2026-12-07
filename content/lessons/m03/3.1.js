/* Lesson 3.1 — Collections framework map, Big-O table, SequencedCollection (JEP 431).
   Facts: phase-2 collections-trees-graphs §C1, §C8, B32 and java-lang-jvm §B (Java p8); Java SE 25 javadoc for
   SequencedCollection/SequencedMap, PriorityQueue/ArrayList/HashMap/TreeMap sources. Every behaviour shown
   (sequenced methods, reversed views, null rules, PriorityQueue order) was run by verify/3.1/Run31.java on
   Temurin 25.0.5.1, 2026-12-07. Big-O entries come from the javadoc/source, not from timing. */
LP.registerLesson({
  id: '3.1',
  title: 'Collections framework map, Big-O cheat table, SequencedCollection',
  objectives: [
    'Place each common implementation in the interface hierarchy, including the Java 21 sequenced interfaces.',
    'Quote expected vs worst-case costs correctly, saying "expected" and "amortised" where they apply.',
    'Use <code>getFirst</code>, <code>getLast</code>, <code>reversed()</code> and <code>putFirst</code>, and know which collections reject them.',
    'Know which collections reject <code>null</code>.',
    'Choose a collection from requirements: order, duplicates, keys, nulls and thread safety.'
  ],
  sections: [
    {
      id: 'map',
      title: 'The map of the territory',
      html: `
<p>The Java Collections Framework (Java 1.2) is a set of <em>interfaces</em> that describe behaviour and <em>classes</em> that implement them. Code against the interface (<code>List&lt;Order&gt; orders = new ArrayList&lt;&gt;()</code>) so you can swap the implementation later.</p>
<pre><code class="language-java">Iterable
 └─ Collection
     ├─ SequencedCollection (21)
     │   ├─ List ............ ArrayList, LinkedList, (Vector, Stack: legacy)
     │   ├─ Deque ........... ArrayDeque, LinkedList        (Deque extends Queue)
     │   └─ SequencedSet .... LinkedHashSet
     │       └─ SortedSet → NavigableSet ... TreeSet
     ├─ Set ................. HashSet (no order)
     └─ Queue ............... PriorityQueue (heap order, not sequenced)

Map  (a separate hierarchy: not a Collection)
 ├─ HashMap, IdentityHashMap, WeakHashMap, EnumMap
 └─ SequencedMap (21)
     ├─ LinkedHashMap
     └─ SortedMap → NavigableMap ... TreeMap, ConcurrentSkipListMap</code></pre>
<p>Our JDK 25 run confirms the placements: <code>ArrayList</code>, <code>ArrayDeque</code>, <code>LinkedHashSet</code> and <code>TreeSet</code> are <code>SequencedCollection</code>s; <code>HashSet</code> and <code>PriorityQueue</code> are not. <code>LinkedHashMap</code>, <code>TreeMap</code> and <code>ConcurrentSkipListMap</code> are <code>SequencedMap</code>s; <code>HashMap</code> is not.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Four questions pick the family: <strong>keyed lookup?</strong> (Map) · <strong>duplicates allowed?</strong> (List vs Set) · <strong>which order?</strong> (none, insertion, sorted, priority) · <strong>shared between threads?</strong> (lesson 6.6). The implementation then trades memory for speed.</p></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: Vector, Stack, Hashtable, Enumeration</span>
<p>These predate the framework (Java 1.0) and were retrofitted in 1.2 to implement <code>List</code> and <code>Map</code>. They are still in <code>java.util</code> (our run: <code>Vector instanceof List</code> and <code>Hashtable instanceof Map</code> are both true), so the notes' claim that legacy classes are "not part of the core API" (Java p.8) is wrong. They are simply not recommended: their per-method <code>synchronized</code> rarely gives the safety you need (lessons 3.2 and 6.6). The notes' hierarchy diagrams (Data Structures pp.1–3) also show only <code>SortedSet</code>/<code>SortedMap</code>; since Java 21 the sequenced interfaces sit above them.</p></aside>`
    },
    {
      id: 'bigo',
      title: 'Big-O cheat table',
      html: `
<p><dfn data-g="big-o">Big-O</dfn> describes how cost grows with the number of elements <em>n</em>. Two qualifiers matter. <strong>Expected</strong> means "on average, assuming the hash function spreads keys well" (HashMap). <dfn data-g="amortised">Amortised</dfn> means "averaged over a long run of operations, although a single one can be slow" (ArrayList's append, which occasionally copies the whole array; lesson 3.2).</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Class</th><th scope="col">Backed by</th><th scope="col">Lookup</th><th scope="col">Add at end / put</th><th scope="col">Insert/remove in middle</th><th scope="col">contains / remove(Object)</th><th scope="col">Order</th><th scope="col">null?</th></tr></thead><tbody>
<tr><td>ArrayList</td><td>array</td><td>get(i) O(1)</td><td>amortised O(1)</td><td>O(n) (shift)</td><td>O(n)</td><td>index</td><td>yes</td></tr>
<tr><td>LinkedList</td><td>doubly linked nodes</td><td>get(i) O(n) (≤ n/2 hops)</td><td>O(1)</td><td>O(1) at an iterator, O(n) to get there</td><td>O(n)</td><td>index</td><td>yes</td></tr>
<tr><td>ArrayDeque</td><td>circular array</td><td>ends only</td><td>amortised O(1), both ends</td><td>n/a</td><td>O(n)</td><td>FIFO/LIFO</td><td><strong>no</strong></td></tr>
<tr><td>PriorityQueue</td><td>binary heap in an array</td><td>peek O(1)</td><td>O(log n)</td><td>n/a</td><td>O(n)</td><td>heap (iteration unordered)</td><td><strong>no</strong></td></tr>
<tr><td>HashMap / HashSet</td><td>table of buckets</td><td>O(1) expected</td><td>O(1) expected, amortised</td><td>n/a</td><td>O(1) expected</td><td>none</td><td>one null key</td></tr>
<tr><td>LinkedHashMap / LinkedHashSet</td><td>hash table + linked list</td><td>O(1) expected</td><td>O(1) expected</td><td>n/a</td><td>O(1) expected</td><td>insertion (or access)</td><td>yes</td></tr>
<tr><td>TreeMap / TreeSet</td><td>red-black tree</td><td>O(log n) guaranteed</td><td>O(log n)</td><td>n/a</td><td>O(log n)</td><td>sorted</td><td>no null key (natural order)</td></tr>
<tr><td>EnumMap</td><td>array by ordinal</td><td>O(1)</td><td>O(1)</td><td>n/a</td><td>O(1)</td><td>enum declaration</td><td>values only</td></tr>
<tr><td>ConcurrentHashMap</td><td>buckets, CAS + per-bucket lock</td><td>O(1) expected</td><td>O(1) expected</td><td>n/a</td><td>O(1) expected</td><td>none</td><td><strong>no</strong></td></tr>
<tr><td>CopyOnWriteArrayList</td><td>array copied on every write</td><td>O(1)</td><td>O(n)</td><td>O(n)</td><td>O(n)</td><td>index</td><td>yes</td></tr>
</tbody></table></div>
<p>Iterating a HashMap costs time proportional to <em>capacity + size</em>; a LinkedHashMap, proportional to size only (javadoc). A HashMap lookup degrades when keys collide; since JDK 8 a crowded bucket becomes a tree, which helps when the keys are <code>Comparable</code> (lesson 3.3).</p>
<div class="callout"><span class="callout-title">Worked example: PriorityQueue does not iterate in order</span>
<pre><code class="language-java">PriorityQueue&lt;Integer&gt; pq = new PriorityQueue&lt;&gt;();
for (int x : new int[]{5, 3, 8, 1}) pq.offer(x);
System.out.println(pq);          // [1, 3, 8, 5]   ← heap array order
pq.poll(); pq.poll(); pq.poll(); pq.poll();   // 1, 3, 5, 8   ← poll() gives priority order</code></pre></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"HashMap is O(1)"</strong> without "expected". The bound assumes good hash codes; a flood of equal hashes is the worst case (lesson 3.3).</li>
<li><strong>Printing or iterating a PriorityQueue</strong> and expecting sorted output. Only <code>poll()</code>/<code>peek()</code> respect priority.</li>
<li><strong>Choosing LinkedList "because inserts are O(1)"</strong>. Finding the insertion point is O(n), and every node is a separate object. In practice <code>ArrayList</code> or <code>ArrayDeque</code> usually wins; <span class="uncertain">how much depends on the workload, so measure (lesson 5.8)</span>.</li>
<li><strong>"Legacy classes are not part of the core API"</strong> (notes, Java p.8). They are, just discouraged.</li>
</ul></aside>`
    },
    {
      id: 'sequenced',
      title: 'Sequenced collections (Java 21, JEP 431)',
      html: `
<p>Before Java 21, "give me the last element" needed a different call for each type: <code>list.get(list.size() - 1)</code>, <code>deque.getLast()</code>, <code>sortedSet.last()</code>, and for a <code>LinkedHashSet</code> a full iteration. JEP 431 added three interfaces for collections with a defined <dfn data-g="encounter-order">encounter order</dfn>:</p>
<ul>
<li><dfn data-g="sequenced-collection">SequencedCollection</dfn>: <code>getFirst</code>, <code>getLast</code>, <code>addFirst</code>, <code>addLast</code>, <code>removeFirst</code>, <code>removeLast</code>, <code>reversed()</code>.</li>
<li><code>SequencedSet</code>: the same, with <code>reversed()</code> returning a SequencedSet.</li>
<li><code>SequencedMap</code>: <code>firstEntry</code>, <code>lastEntry</code>, <code>pollFirstEntry</code>, <code>pollLastEntry</code>, <code>putFirst</code>, <code>putLast</code>, <code>reversed()</code>, <code>sequencedKeySet()</code>…</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: one API for four types (JDK 25 run)</span>
<pre><code class="language-java">List&lt;Integer&gt; list = new ArrayList&lt;&gt;(List.of(1, 2, 3));
Deque&lt;Integer&gt; deque = new ArrayDeque&lt;&gt;(List.of(1, 2, 3));
SortedSet&lt;Integer&gt; sorted = new TreeSet&lt;&gt;(List.of(3, 1, 2));
LinkedHashSet&lt;Integer&gt; lhs = new LinkedHashSet&lt;&gt;(List.of(3, 1, 2));
list.getLast(); deque.getLast(); sorted.getLast(); lhs.getLast();   // 3 3 3 2

LinkedHashMap&lt;String, Integer&gt; m = new LinkedHashMap&lt;&gt;();
m.put("a", 1); m.put("b", 2); m.putFirst("b", 3);   // {b=3, a=1}

List&lt;Integer&gt; base = new ArrayList&lt;&gt;(List.of(1, 2, 3));
List&lt;Integer&gt; rev = base.reversed();   // a VIEW, not a copy
base.add(4);        // rev is now [4, 3, 2, 1]
rev.addFirst(9);    // writes through: base is [1, 2, 3, 4, 9]</code></pre>
<p>Rules worth knowing, all observed on JDK 25:</p>
<ul>
<li><code>reversed()</code> is a live view; writes through it change the original.</li>
<li><code>LinkedHashSet.addFirst</code> of an element already present <em>moves</em> it: <code>[3, 1, 2]</code> then <code>addFirst(2)</code> gives <code>[2, 3, 1]</code>.</li>
<li>Sorted collections reject explicit positioning: <code>TreeSet.addFirst</code> and <code>TreeMap.putFirst</code> throw <code>UnsupportedOperationException</code> (the comparator decides the position).</li>
<li><code>getFirst()</code> on an empty list throws <code>NoSuchElementException</code>; unmodifiable lists reject <code>addFirst</code> with <code>UnsupportedOperationException</code>.</li>
</ul></div>`
    },
    {
      id: 'nulls',
      title: 'Nulls, and choosing a collection',
      html: `
<p>Several collections reject <code>null</code> because they use it as a signal (<code>poll()</code> returns null for "empty"; ConcurrentHashMap's <code>get</code> returns null for "absent") or because they must compare it. Our JDK 25 run:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Call</th><th scope="col">Result</th></tr></thead><tbody>
<tr><td><code>new ArrayDeque&lt;&gt;().add(null)</code></td><td>NullPointerException</td></tr>
<tr><td><code>new PriorityQueue&lt;&gt;().add(null)</code></td><td>NullPointerException</td></tr>
<tr><td><code>new TreeMap&lt;String,Integer&gt;().put(null, 1)</code> (even when empty)</td><td>NullPointerException</td></tr>
<tr><td>TreeMap with <code>Comparator.nullsFirst(naturalOrder())</code></td><td>ok</td></tr>
<tr><td><code>new ConcurrentHashMap&lt;&gt;().put(null, 1)</code> or <code>put("k", null)</code></td><td>NullPointerException</td></tr>
<tr><td><code>List.of((Object) null)</code></td><td>NullPointerException</td></tr>
<tr><td><code>HashMap.put(null, 1)</code>, <code>ArrayList.add(null)</code>, <code>LinkedList.add(null)</code></td><td>ok</td></tr>
</tbody></table></div>
<p>Use the decision tree to practise picking a collection. Each answer names the trade-off.</p>
<details class="deeper"><summary>🔬 Go deeper: memory per element</summary><div>
<p>An <code>ArrayList</code> stores one reference per slot plus some unused capacity (up to about a third after a 1.5× growth; lesson 3.2). A <code>LinkedList</code> allocates a node object per element holding the element plus two links, and a <code>HashMap</code> allocates a node per entry holding the hash, key, value and next link. More objects mean more memory and more pointer-chasing, which is why array-backed structures often beat linked ones in practice. <span class="uncertain">The size of the effect depends on the JVM (compressed references, object header size) and the workload; measure with JOL or a heap profiler rather than quoting a number.</span></p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<p>"Which collection would you use for…?" asked as a rapid series. Answer with the requirement that decided it: "Insertion order and uniqueness, so LinkedHashSet"; "Sorted keys with range queries, so TreeMap with <code>subMap</code>"; "Stack: ArrayDeque, not Stack"; "Shared counter map: ConcurrentHashMap with <code>merge</code>". Mention the cost you accept.</p></aside>`,
      widget: {
        type: 'decision',
        title: 'Which collection?',
        intro: '<p>Answer for your requirement. Single-threaded unless you say otherwise.</p>',
        start: 'q1',
        nodes: {
          q1: { q: 'Do you look values up by a key?', options: [{ label: 'Yes, key → value', next: 'm1' }, { label: 'No, just elements', next: 'c1' }] },
          m1: { q: 'Is the map shared between threads?', options: [{ label: 'Yes', next: 'm2' }, { label: 'No', next: 'm3' }] },
          m2: { q: 'Do you need sorted keys?', options: [{ label: 'Yes', result: 'cslm' }, { label: 'No', result: 'chm' }] },
          m3: { q: 'Which iteration order do you need?', options: [{ label: 'Sorted by key / range queries', result: 'treemap' }, { label: 'Insertion order (or LRU)', result: 'lhm' }, { label: 'Keys are enum constants', result: 'enummap' }, { label: 'Any order is fine', result: 'hashmap' }] },
          c1: { q: 'Are duplicates allowed?', options: [{ label: 'Yes', next: 'c2' }, { label: 'No, unique elements', next: 'c3' }] },
          c2: { q: 'How will you access elements?', options: [{ label: 'By index, or iterate', result: 'arraylist' }, { label: 'Add/remove at the ends (stack or queue)', result: 'arraydeque' }, { label: 'Always take the smallest / highest priority', result: 'pq' }] },
          c3: { q: 'Which order do you need?', options: [{ label: 'Sorted', result: 'treeset' }, { label: 'Insertion order', result: 'lhs' }, { label: 'Any', result: 'hashset' }] }
        },
        results: {
          chm: { title: 'ConcurrentHashMap', html: '<p>Thread-safe, O(1) expected, no nulls. Use atomic methods (<code>merge</code>, <code>computeIfAbsent</code>) instead of check-then-act. Details in lesson 6.6.</p>' },
          cslm: { title: 'ConcurrentSkipListMap', html: '<p>The concurrent sorted map: O(log n), a NavigableMap and a SequencedMap.</p>' },
          treemap: { title: 'TreeMap', html: '<p>Red-black tree: guaranteed O(log n), sorted keys, <code>floorKey</code>/<code>subMap</code> range queries (lesson 3.4). No null keys with natural ordering.</p>' },
          lhm: { title: 'LinkedHashMap', html: '<p>HashMap speed plus a defined order: insertion order by default, access order for an LRU cache (lesson 3.4). Slightly more memory per entry.</p>' },
          enummap: { title: 'EnumMap', html: '<p>An array indexed by the enum ordinal: compact, fast, iterates in declaration order. No null keys.</p>' },
          hashmap: { title: 'HashMap', html: '<p>O(1) expected, one null key allowed, <strong>no order promise</strong>. Size it with <code>HashMap.newHashMap(n)</code> when n is known (lesson 3.3).</p>' },
          arraylist: { title: 'ArrayList', html: '<p>The default list: O(1) index access, amortised O(1) append, compact memory. Middle inserts cost O(n) shifts.</p>' },
          arraydeque: { title: 'ArrayDeque', html: '<p>The default stack and queue: amortised O(1) at both ends, no nulls. Prefer it to <code>Stack</code> and usually to <code>LinkedList</code> (lesson 3.2).</p>' },
          pq: { title: 'PriorityQueue', html: '<p>Binary heap: <code>offer</code>/<code>poll</code> O(log n), <code>peek</code> O(1). Iteration order is <em>not</em> priority order. No nulls.</p>' },
          treeset: { title: 'TreeSet', html: '<p>Sorted unique elements, O(log n), <code>first</code>/<code>ceiling</code>/<code>subSet</code>. Uniqueness follows the comparator, not <code>equals</code> (lesson 3.4).</p>' },
          lhs: { title: 'LinkedHashSet', html: '<p>Unique elements in insertion order, O(1) expected. Since Java 21, <code>addFirst</code> moves an element to the front: handy for "recently viewed".</p>' },
          hashset: { title: 'HashSet', html: '<p>Unique elements, O(1) expected <code>contains</code>, no order. Backed by a HashMap (lesson 3.3).</p>' }
        }
      }
    }
  ],
  takeaways: [
    '<code>Collection</code> splits into List, Set and Queue/Deque; <code>Map</code> is a separate hierarchy. Code against interfaces.',
    'Since Java 21, <code>SequencedCollection</code>/<code>SequencedSet</code>/<code>SequencedMap</code> give <code>getFirst/getLast/addFirst/addLast/removeFirst/removeLast/reversed()</code> to ordered collections; <code>reversed()</code> is a view.',
    'Say "expected" for hash structures and "amortised" for ArrayList/ArrayDeque appends; TreeMap is guaranteed O(log n).',
    'ArrayDeque, PriorityQueue, ConcurrentHashMap, <code>List.of</code> and naturally ordered TreeMap reject null.',
    'PriorityQueue iterates in heap order; only <code>poll</code>/<code>peek</code> follow priority.',
    'Vector, Stack and Hashtable are legacy but still part of <code>java.util</code>.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Which of these is <strong>not</strong> a <code>SequencedCollection</code> on JDK 25?',
      choices: ['<code>HashSet</code>', '<code>ArrayDeque</code>', '<code>TreeSet</code>', '<code>LinkedHashSet</code>'], answer: 0,
      explain: '<p>HashSet has no defined encounter order, so it cannot offer <code>getFirst</code>/<code>getLast</code>. PriorityQueue is not sequenced either.</p>' },
    { id: 'q2', type: 'tf', prompt: '<code>Map</code> extends <code>Collection</code>.', answer: false,
      explain: '<p>False. Map is a separate hierarchy. Its views (<code>keySet()</code>, <code>values()</code>, <code>entrySet()</code>) are collections.</p>' },
    { id: 'q3', type: 'mcq', prompt: '<code>LinkedHashMap m</code>: <code>put("a",1); put("b",2); putFirst("b",3);</code> What does <code>m</code> print?',
      choices: ['<code>{b=3, a=1}</code>', '<code>{a=1, b=3}</code>', '<code>{b=3, a=1, b=2}</code>', 'It throws <code>UnsupportedOperationException</code>'], answer: 0,
      explain: '<p><code>putFirst</code> replaces the value and moves the entry to the front. Only sorted maps (TreeMap) reject <code>putFirst</code>.</p>' },
    { id: 'q4', type: 'mcq', prompt: '<code>List&lt;Integer&gt; rev = base.reversed();</code> then <code>base.add(4)</code>, with <code>base = [1, 2, 3]</code>. What is <code>rev</code>?',
      choices: ['<code>[4, 3, 2, 1]</code>', '<code>[3, 2, 1]</code>', '<code>[1, 2, 3, 4]</code>', 'It throws <code>ConcurrentModificationException</code>'], answer: 0,
      explain: '<p><code>reversed()</code> returns a live view, so it reflects later changes to the base list (and writes through it go back to the base).</p>' },
    { id: 'q5', type: 'fill', prompt: 'What does <code>System.out.println(pq)</code> print after offering 5, 3, 8, 1 to a new <code>PriorityQueue&lt;Integer&gt;</code>? (exact output)',
      answer: '[1, 3, 8, 5]', accept: ['[1,3,8,5]', '1, 3, 8, 5'],
      explain: '<p>toString follows the heap array: 1 at the root, then 3 and 8, then 5. It is not sorted; <code>poll()</code> returns 1, 3, 5, 8.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'Which statement about HashMap lookup cost is accurate?',
      choices: ['O(1) expected, assuming hash codes spread well; worse when keys collide', 'O(1) guaranteed in all cases', 'O(log n) always, because buckets are trees', 'O(n) always, because buckets are linked lists'], answer: 0,
      explain: '<p>The javadoc promises constant time on average with good dispersion. Collisions degrade it; tree bins (JDK 8+) limit the damage for Comparable keys.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'Which call throws <code>NullPointerException</code> on JDK 25?',
      choices: ['<code>new ArrayDeque&lt;String&gt;().add(null)</code>', '<code>new HashMap&lt;String,Integer&gt;().put(null, 1)</code>', '<code>new ArrayList&lt;String&gt;().add(null)</code>', '<code>new LinkedList&lt;String&gt;().add(null)</code>'], answer: 0,
      explain: '<p>ArrayDeque forbids nulls (its methods return null to mean "empty"). HashMap allows one null key; ArrayList and LinkedList allow null elements.</p>' },
    { id: 'q8', type: 'scenario', stem: '<p>Product pages must show "recently viewed": newest first, no duplicates, and re-viewing a product moves it back to the front.</p>',
      prompt: 'Which collection and call fit best on Java 21+?',
      choices: ['<code>LinkedHashSet</code> with <code>addFirst(product)</code>', '<code>TreeSet</code> with <code>addFirst(product)</code>', '<code>ArrayList</code> with <code>add(0, product)</code>', '<code>HashSet</code> with <code>add(product)</code>'], answer: 0,
      explain: '<p><code>LinkedHashSet.addFirst</code> moves an existing element to the front. Our run: viewing tv, phone, laptop, phone gives <code>[phone, laptop, tv]</code>. TreeSet rejects <code>addFirst</code>; ArrayList allows duplicates; HashSet has no order.</p>' },
    { id: 'q9', type: 'tf', prompt: '<code>Vector</code>, <code>Stack</code> and <code>Hashtable</code> were removed from <code>java.util</code> in recent JDKs.', answer: false,
      explain: '<p>False. They are legacy (pre-1.2, retrofitted) and discouraged, but still present and still implement List/Map on JDK 25.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'SequencedCollection methods (Java 21)', back: '<code>getFirst</code>, <code>getLast</code>, <code>addFirst</code>, <code>addLast</code>, <code>removeFirst</code>, <code>removeLast</code>, <code>reversed()</code>.' },
    { id: 'f2', front: 'SequencedMap extras', back: '<code>firstEntry</code>, <code>lastEntry</code>, <code>pollFirstEntry</code>, <code>pollLastEntry</code>, <code>putFirst</code>, <code>putLast</code>, <code>reversed()</code>, sequenced views.' },
    { id: 'f3', front: 'Is <code>reversed()</code> a copy?', back: 'No, a live view. Changes in either direction show through.' },
    { id: 'f4', front: 'Who rejects <code>putFirst</code>/<code>addFirst</code>?', back: 'Sorted collections (TreeMap, TreeSet): UnsupportedOperationException, because the comparator decides position.' },
    { id: 'f5', front: 'ArrayList cost profile', back: 'get O(1); add at end amortised O(1); insert/remove in the middle O(n); contains O(n).' },
    { id: 'f6', front: 'LinkedList cost profile', back: 'get(i) O(n) (walks from the nearer end); add/remove at ends O(1); middle O(1) only once you are there.' },
    { id: 'f7', front: 'HashMap vs TreeMap lookup', back: 'HashMap O(1) expected; TreeMap O(log n) guaranteed and sorted.' },
    { id: 'f8', front: 'Collections that reject null', back: 'ArrayDeque, PriorityQueue, ConcurrentHashMap (keys and values), List.of/Set.of/Map.of, TreeMap keys with natural ordering.' },
    { id: 'f9', front: 'PriorityQueue iteration order?', back: 'Heap array order, not sorted. Use <code>poll()</code> repeatedly for priority order.' },
    { id: 'f10', front: '"Amortised O(1)" means…', back: 'Averaged over many operations; an individual call (e.g. an ArrayList resize) can cost O(n).' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Pick the collection</strong> for each requirement and name the trade-off: (1) leaderboard, top 10 scores, updated often; (2) undo history in an editor; (3) count words in a document, output alphabetically; (4) map HTTP status enum constants to handlers; (5) cache of user sessions accessed from many request threads.</p>',
      solution: '<ol><li><code>TreeMap&lt;Integer, …&gt;</code> (or <code>TreeSet</code> with a tie-breaking comparator): sorted, O(log n) updates, <code>descendingMap().entrySet()</code> for the top 10. A PriorityQueue does not iterate in order.</li><li><code>ArrayDeque</code> as a stack (<code>push</code>/<code>pop</code>): amortised O(1), no nulls.</li><li><code>TreeMap&lt;String, Integer&gt;</code> with <code>merge(word, 1, Integer::sum)</code>: sorted output for O(log n) per word; or count in a HashMap and sort once at the end.</li><li><code>EnumMap&lt;Status, Handler&gt;</code>: array-backed, declaration order.</li><li><code>ConcurrentHashMap</code> (or a caching library with expiry); no null values.</li></ol>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Data_Structures_29Dec25.pdf', pages: '1–3', note: 'hierarchy and capacities; sequenced interfaces missing' },
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '8', note: '"legacy classes are not part of the core API" corrected' },
    { kind: 'web', title: 'JEP 431: Sequenced Collections', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/431', retrieved: '2026-12-02' },
    { kind: 'web', title: 'SequencedCollection (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/SequencedCollection.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'SequencedMap (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/SequencedMap.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'PriorityQueue.java (source)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/PriorityQueue.java', retrieved: '2026-12-02' },
    { kind: 'web', title: 'ArrayList.java (source)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/ArrayList.java', retrieved: '2026-12-02' },
    { kind: 'web', title: 'HashMap (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashMap.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'TreeMap.java (source)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/TreeMap.java', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Sequenced-interface membership, getFirst/getLast, putFirst, reversed views, addFirst on LinkedHashSet, UOE/NSEE cases, the null table and PriorityQueue order were run on Temurin 25.0.5.1, 2026-12-07.' }
  ]
});
