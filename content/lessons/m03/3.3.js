/* Lesson 3.3 — HashMap & HashSet internals (template lesson).
   Facts: OpenJDK HashMap.java / HashSet.java (master and jdk-25-ga tags), Java SE 25 javadoc,
   Java SE 8 collections changes (JEP 180). Every number in the worked examples, quiz and
   exercises was checked by running code on Temurin 25.0.5.1 on 2026-12-07. */
LP.registerLesson({
  id: '3.3',
  title: 'HashMap & HashSet internals',
  objectives: [
    'Compute which bucket a key lands in, starting from its <code>hashCode()</code>.',
    'Predict when a HashMap resizes and where each entry moves when it does.',
    'State exactly when a bucket turns into a tree, and why that rarely happens with good hash codes.',
    'Size a map for a known number of entries without wasted resizes.',
    'Explain why a HashSet is a HashMap, and why neither promises an iteration order.'
  ],
  sections: [
    {
      id: 'why',
      title: 'The job: find a value by its key, fast',
      html: `
<p>Think of a cloakroom with numbered hooks. You hand over a coat, get ticket 17, and later the attendant walks straight to hook 17: no searching along the rail.
A <code>HashMap</code> works the same way. It turns each key into a hook number (a <dfn data-g="bucket">bucket</dfn> index) and keeps the entry there.
Finding the key later means recomputing the number and looking in one place.</p>
<p>Inside, a HashMap is an array of buckets called the <em>table</em>. Each bucket holds the entries whose keys map to it. The Java documentation promises
constant-time <code>get</code> and <code>put</code> on average, as long as the hash function spreads keys well across the buckets.
HashMap allows one <code>null</code> key and <code>null</code> values, and it is not thread-safe.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Two methods do all the work. <dfn data-g="hash-code">hashCode()</dfn> chooses the bucket, and <code>equals()</code> finds the right key inside it.
If either is wrong (see lesson 1.4), the map gives wrong answers. It does not just slow down.</p></aside>`
    },
    {
      id: 'index',
      title: 'From key to bucket: hash, spread, mask',
      html: `
<p>HashMap turns a key into a bucket index in three steps:</p>
<ol>
<li><strong>hashCode</strong>: ask the key for its 32-bit hash code (for an <code>Integer</code>, the value itself).</li>
<li><strong>Spread</strong>: XOR the top 16 bits into the bottom 16: <code>h ^ (h &gt;&gt;&gt; 16)</code>. This is <dfn data-g="hash-spreading">hash spreading</dfn>.</li>
<li><strong>Mask</strong>: keep only the low bits with <code>hash &amp; (capacity − 1)</code>. The capacity is always a power of two, so this is a cheap way to take the hash modulo the capacity, and it never gives a negative number.</li>
</ol>
<pre><code class="language-java">// The same idea as HashMap.hash() in the JDK
static int hash(Object key) {
    int h;
    return (key == null) ? 0 : (h = key.hashCode()) ^ (h >>> 16);
}
int index = (table.length - 1) &amp; hash;   // table.length is a power of two</code></pre>
<p><strong>Why spread at all?</strong> The mask looks only at the low bits. Keys whose hash codes differ only in their high bits would otherwise all land in the same bucket.
The JDK's own source comments name this problem and pick XOR-ing the high half down as a cheap fix.</p>
<div class="callout"><span class="callout-title">Worked example: spreading</span>
<p>Put the <code>Integer</code> keys 65536, 131072 and 196608 into a map with 16 buckets (mask 15). Their low 16 bits are all zero.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Key (= hashCode)</th><th scope="col">Without spreading: h &amp; 15</th><th scope="col">Spread: h ^ (h&gt;&gt;&gt;16)</th><th scope="col">With spreading: &amp; 15</th></tr></thead>
<tbody><tr><td>65536</td><td>0</td><td>65537</td><td>1</td></tr><tr><td>131072</td><td>0</td><td>131074</td><td>2</td></tr><tr><td>196608</td><td>0</td><td>196611</td><td>3</td></tr></tbody></table></div>
<p>Without spreading, all three collide in bucket 0. With it, they land in buckets 1, 2 and 3. Try it below with the second scenario, then untick <em>Hash spreading</em>.</p></div>`,
      widget: { type: 'sim', name: 'hashmap' }
    },
    {
      id: 'collisions',
      title: 'Collisions: when two keys share a bucket',
      html: `
<p>There are about four billion possible hash codes but only 16, 32 or 64 buckets, so different keys will share buckets. That is a <dfn data-g="collision">collision</dfn>, and it is normal.
A HashMap keeps the entries of one bucket in a short linked chain. A lookup goes to the bucket, then walks the chain. It compares the stored hash first (cheap), then calls <code>equals()</code>.</p>
<p>Collisions only hurt when many keys pile into the same bucket, because every lookup there must walk the whole chain. Some keys even share the same hash code:
<code>"Aa".hashCode()</code> and <code>"BB".hashCode()</code> are both 2112, because 65·31 + 97 = 66·31 + 66.
Gluing such blocks together gives as many equal-hash strings as you like (<code>"AaAa"</code>, <code>"AaBB"</code>, <code>"BBAa"</code> and <code>"BBBB"</code> all hash to 2031744).</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: mutating a key after <code>put</code></span>
<p>The bucket is chosen from the key's hash at insertion time. Change the key afterwards and the map looks in the wrong bucket:</p>
<pre><code class="language-java">List&lt;Integer&gt; key = new ArrayList&lt;&gt;(List.of(1));
Map&lt;List&lt;Integer&gt;, String&gt; map = new HashMap&lt;&gt;();
map.put(key, "v");
key.add(2);                       // hashCode of the list changes
map.get(key);          // null
map.containsKey(key);  // false
map.size();            // 1: the entry is stranded</code></pre>
<p>Use immutable keys (String, Integer, records with immutable fields).</p></aside>`
    },
    {
      id: 'resize',
      title: 'Growing: load factor, threshold and resize',
      html: `
<p>A <code>new HashMap&lt;&gt;()</code> starts with <em>no</em> table. The array is allocated by the first <code>put</code>, with 16 buckets.
The map grows when it gets too full. The <dfn data-g="load-factor">load factor</dfn> (default 0.75) sets the limit:
<strong>threshold = capacity × load factor</strong>, so 16 × 0.75 = 12.
After each new entry the JDK checks <code>if (++size &gt; threshold) resize()</code>. A <dfn data-g="resize">resize</dfn> doubles the capacity and moves every entry.</p>
<p>Doubling makes the move cheap. With twice the buckets, the mask gains one bit, so each entry either stays at index <em>j</em> or moves to <em>j + oldCapacity</em>.
The JDK splits each chain into a "low" list and a "high" list by testing <code>hash &amp; oldCapacity</code>, and keeps the original order within each list.</p>
<div class="callout"><span class="callout-title">Worked example: the 13th put and the split</span>
<p>Integer keys 17 and 33 both land in bucket 1 of a 16-bucket table (17 &amp; 15 = 1, 33 &amp; 15 = 1). Add 11 more keys to reach 13 entries. The 13th put makes size 13 &gt; 12, so the table grows to 32 buckets (new threshold 24).</p>
<ul><li>17 &amp; 16 = 16 ≠ 0 → moves to bucket 1 + 16 = <strong>17</strong>.</li>
<li>33 &amp; 16 = 0 → <strong>stays</strong> in bucket 1.</li></ul>
<p>Check it with the <em>Resize split</em> scenario in the simulator above.</p></div>
<p><strong>The trade-off.</strong> The javadoc calls 0.75 a good balance between time and space. A higher load factor saves memory but makes chains longer.
A lower one wastes memory, and iterating over the map then takes longer, because iteration time grows with capacity as well as size.</p>
<div class="callout"><span class="callout-title">Worked example: sizing a map for 64 entries</span>
<ul><li><code>new HashMap&lt;&gt;(64)</code> gets 64 buckets with threshold 48, so it still resizes when the <strong>49th</strong> entry arrives.</li>
<li><code>HashMap.newHashMap(64)</code> (Java 19+) sizes for 64 entries: ceil(64 / 0.75) = 86, rounded up to a power of two = <strong>128</strong> buckets, so there is no resize.</li></ul>
<p>At scale this matters. With 1,000,000 entries, <code>new HashMap&lt;&gt;(1_000_000)</code> starts at 1,048,576 buckets and resizes once, at entry 786,433.
<code>HashMap.newHashMap(1_000_000)</code> starts at 2,097,152 and never resizes.</p></div>`
    },
    {
      id: 'treeify',
      title: 'When a bucket becomes a tree',
      html: `
<p>Since JDK 8, HashMap protects itself against very crowded buckets. It converts them from linked chains into red-black trees, a change made by JEP 180, which also covers LinkedHashMap and ConcurrentHashMap.
This step is called <dfn data-g="treeify">treeify</dfn>. The rules, from the JDK source:</p>
<ul>
<li>A bucket that already holds <strong>8</strong> nodes receives a <strong>9th</strong>. If the table has <strong>at least 64</strong> buckets, the bucket becomes a tree.</li>
<li>If the table is <strong>smaller than 64</strong>, HashMap <strong>resizes instead</strong>, because spreading entries over more buckets is the better first fix.</li>
<li>During a resize, a tree half that ends up with <strong>6 or fewer</strong> nodes becomes a plain chain again.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: 16 colliding keys</span>
<p>Insert the 16 strings built from "Aa"/"BB" blocks (all the same hash code) into a new map, which starts with 16 buckets. All 16 go to one bucket.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Put #</th><th scope="col">Nodes in the bucket</th><th scope="col">What HashMap does</th><th scope="col">Capacity after</th></tr></thead>
<tbody><tr><td>1–8</td><td>1–8</td><td>chain grows</td><td>16</td></tr>
<tr><td>9</td><td>9</td><td>table &lt; 64 → resize instead of treeify</td><td>32</td></tr>
<tr><td>10</td><td>10</td><td>still &lt; 64 → resize again</td><td>64</td></tr>
<tr><td>11</td><td>11</td><td>table ≥ 64 → bucket becomes a tree</td><td>64</td></tr>
<tr><td>12–16</td><td>12–16</td><td>inserted into the tree</td><td>64</td></tr></tbody></table></div>
<p>Run the <em>Collision attack</em> scenario in the simulator and step through it.</p></div>
<p><strong>How often does this happen in practice?</strong> Almost never with decent hash codes. The JDK source notes that with random hash codes, bucket sizes follow a Poisson distribution (mean about 0.5). The chance of a bucket reaching 8 entries is about 0.00000006.
Tree nodes are roughly twice the size of plain nodes, so trees are a safety net rather than the normal case.</p>
<p>A tree only gives fast O(log n) lookups when it can order the colliding keys. The javadoc says <code>Comparable</code> keys may help. Strings are Comparable, which is why the "Aa"/"BB" flood stays manageable. For keys that are not Comparable, the tree falls back to cruder tie-breakers.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: Java 7 and earlier</span>
<p>Before JDK 8, buckets were always linked chains, so a flood of equal-hash keys made each lookup O(n). JDK 8 added tree bins and removed the separate String hashing that Java 7u6 had introduced.
It also warned that iteration order could change between releases, one more reason never to rely on it.</p></aside>`
    },
    {
      id: 'hashset',
      title: 'HashSet is a HashMap in disguise',
      html: `
<p>A <code>HashSet</code> stores its elements as the <em>keys</em> of an internal <code>HashMap</code>, with one shared dummy object (<code>PRESENT</code>) as every value.
So everything above applies: buckets, spreading, resize and treeify.</p>
<p>Neither class promises any iteration order. The order you see comes from the bucket layout, and it can change when the map resizes.
If you need insertion order, use <code>LinkedHashSet</code> or <code>LinkedHashMap</code>.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (from the notes, Code p.25): "it printed in order, so it is ordered"</span>
<p>The notes remove duplicates by copying an array into a <code>HashSet</code> and back. With input <code>{1,2,2,3,3,3,4,4,5}</code> the output is <code>1 2 3 4 5 0 0 0 0</code>.
That looks right only because small Integers hash to themselves and land in buckets 1, 2, 3, 4, 5 in order. Run the <em>same code</em> with <code>{20, 3, 3, 17, 1}</code>
and you get <code>[17, 1, 3, 20, 0]</code>: 17 and 1 share bucket 1, 3 is in bucket 3, and 20 is in bucket 4.</p>
<pre><code class="language-java">Set&lt;Integer&gt; set = new LinkedHashSet&lt;&gt;();   // keeps first-seen order
// ... same loop ...  →  [20, 3, 17, 1, 0]</code></pre></aside>`
    },
    {
      id: 'notes-bug',
      title: 'Spot the bug: the notes’ custom HashMap',
      html: `
<p>The original notes include a hand-written hash map (Data Structures, pp. 15–17). Writing one is a good exercise, and debugging this one is better.
Find the problems before revealing them. Every bug below was confirmed by compiling and running the notes' code.</p>`,
      widget: {
        type: 'codecompare',
        title: 'HashMapCustom (notes, Data Structures pp. 15–17)',
        intro: '<p>The map starts with <code>N = 4</code> buckets and rehashes when <code>n / N &gt; 2.0</code>. Look at how the index is computed, how keys are compared, and what <code>rehashing()</code> leaves unchanged.</p>',
        lang: 'java',
        buggy:
'private static final double K = 2.0;\n' +
'private int N;                 // number of buckets, starts at 4\n' +
'private int n;                 // number of nodes\n' +
'\n' +
'public int hashing(K key) {\n' +
'    return Math.abs(key.hashCode()) % N;\n' +
'}\n' +
'\n' +
'public int searchInLinkedList(int bucketIndex, K key) {\n' +
'    for (int i = 0; i < buckets[bucketIndex].size(); i++) {\n' +
'        if (buckets[bucketIndex].get(i).key == key)\n' +
'            return i;\n' +
'    }\n' +
'    return -1;\n' +
'}\n' +
'\n' +
'public void rehashing() {\n' +
'    LinkedList<Node>[] oldBuckets = buckets;\n' +
'    buckets = new LinkedList[N * 2];\n' +
'    for (int k = 0; k < N * 2; k++) {\n' +
'        buckets[k] = new LinkedList<>();\n' +
'    }\n' +
'    for (int i = 0; i < oldBuckets.length; i++) {\n' +
'        LinkedList<Node> ll = oldBuckets[i];\n' +
'        for (int j = 0; j < ll.size(); j++) {\n' +
'            Node node = ll.get(j);\n' +
'            put(node.key, node.value);\n' +
'        }\n' +
'    }\n' +
'}\n' +
'\n' +
'public void put(K key, V value) {\n' +
'    int bucketIndex = hashing(key);\n' +
'    int dataIndex = searchInLinkedList(bucketIndex, key);\n' +
'    if (dataIndex == -1) {\n' +
'        buckets[bucketIndex].add(new Node(key, value));\n' +
'        n++;\n' +
'    } else {\n' +
'        Node node = buckets[bucketIndex].get(dataIndex);\n' +
'        node.value = value;\n' +
'    }\n' +
'    double lambda = (double) n / N;\n' +
'    if (lambda > K) {\n' +
'        rehashing();\n' +
'    }\n' +
'}\n',
        bugs: [
          { lines: [6], text: '<strong>Unsafe index.</strong> A <code>null</code> key throws <code>NullPointerException</code>, whereas the JDK map allows one null key. <code>Math.abs(Integer.MIN_VALUE)</code> is still negative, so <code>% N</code> can give a negative index (with N = 3 it is −2) and the array access fails. With this map\'s power-of-two N the result happens to be 0, so the bug hides until N changes. Use a mask on a power-of-two table, or <code>Math.floorMod</code>.' },
          { lines: [11], text: '<strong><code>==</code> instead of <code>equals()</code>.</strong> <code>==</code> compares object identity. Boxed Integers from −128 to 127 are cached and shared, so small keys "work". <code>put(1000, …)</code> twice stores <em>two</em> entries, and <code>get(1000)</code> returns <code>null</code> even though the key is there.' },
          { lines: [19, 27, 37], text: '<strong>Rehash that never finishes.</strong> <code>rehashing()</code> allocates 2N buckets but never sets <code>N = 2N</code>, so <code>hashing()</code> still uses <code>% N</code> and the new upper buckets stay empty. It re-inserts through <code>put()</code>, which increments <code>n</code> again (it is never reset) and re-checks λ, which is still above 2.0, so <code>rehashing()</code> calls itself until <strong><code>StackOverflowError</code></strong>. With N = 4 this happens on the <strong>9th</strong> put.' },
          { lines: [], text: 'The notes\' text has two related errors. "Hashing techniques are SHA1, SHA256": HashMap uses the key\'s own <code>hashCode()</code> plus spreading, not a cryptographic hash. "HashMap is basically an array of LinkedList": it uses its own singly linked nodes, and since JDK 8 a crowded bucket can be a tree.' }
        ],
        fixed:
'class SimpleHashMap<K, V> {\n' +
'    private static final class Node<K, V> { final K key; V value; Node(K k, V v) { key = k; value = v; } }\n' +
'    private static final double MAX_LOAD = 0.75;\n' +
'    private LinkedList<Node<K, V>>[] buckets = newBuckets(16);   // power of two\n' +
'    private int size;\n' +
'\n' +
'    @SuppressWarnings("unchecked")\n' +
'    private static <K, V> LinkedList<Node<K, V>>[] newBuckets(int n) {\n' +
'        LinkedList<Node<K, V>>[] b = new LinkedList[n];\n' +
'        for (int i = 0; i < n; i++) b[i] = new LinkedList<>();\n' +
'        return b;\n' +
'    }\n' +
'    private int index(Object key) {\n' +
'        int h = Objects.hashCode(key);       // null-safe: null -> 0\n' +
'        h ^= (h >>> 16);                     // mix high bits into the low bits\n' +
'        return h & (buckets.length - 1);     // never negative\n' +
'    }\n' +
'    private Node<K, V> find(Object key) {\n' +
'        for (Node<K, V> n : buckets[index(key)])\n' +
'            if (Objects.equals(n.key, key)) return n;   // equals(), not ==\n' +
'        return null;\n' +
'    }\n' +
'    public V get(Object key) { Node<K, V> n = find(key); return n == null ? null : n.value; }\n' +
'    public void put(K key, V value) {\n' +
'        Node<K, V> n = find(key);\n' +
'        if (n != null) { n.value = value; return; }\n' +
'        buckets[index(key)].add(new Node<>(key, value));\n' +
'        if (++size > buckets.length * MAX_LOAD) resize();\n' +
'    }\n' +
'    private void resize() {\n' +
'        LinkedList<Node<K, V>>[] old = buckets;\n' +
'        buckets = newBuckets(old.length * 2);   // index() now uses the new length\n' +
'        for (LinkedList<Node<K, V>> list : old)\n' +
'            for (Node<K, V> n : list) buckets[index(n.key)].add(n);   // move nodes; size unchanged\n' +
'    }\n' +
'}\n',
        fixedNote: '<p>Checked on JDK 25: after 100 Integer keys plus <code>1000</code> (twice), <code>null</code> and <code>Integer.MIN_VALUE</code>, the map has size 103 and 256 buckets, and every key is found. The simulator\'s <em>Notes\' custom map</em> mode replays the original bugs.</p>'
      }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, collected',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"HashMap hashes keys with SHA-1/SHA-256."</strong> No. It uses <code>key.hashCode()</code>, spread with <code>h ^ (h &gt;&gt;&gt; 16)</code>, then masked. (Notes, DS p.15.)</li>
<li><strong>"A bucket with more than 8 entries becomes a tree."</strong> Only if the table already has at least 64 buckets. Otherwise the map resizes.</li>
<li><strong>Comparing keys with <code>==</code></strong>, or using keys whose <code>equals</code>/<code>hashCode</code> disagree (lesson 1.4).</li>
<li><strong>Relying on iteration order</strong> of HashMap or HashSet, including in test assertions.</li>
<li><strong><code>Math.abs(h) % n</code></strong> as an index. It is negative for <code>Integer.MIN_VALUE</code> whenever n does not divide 2³¹.</li>
<li><strong>Mutating a key</strong> after inserting it.</li>
<li><strong>Under-sizing</strong>: <code>new HashMap&lt;&gt;(n)</code> sets the capacity, not the number of entries it can hold. Use <code>HashMap.newHashMap(n)</code>.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: design choices and their cousins</summary><div>
<p><strong>Power of two plus spreading, not a prime modulus.</strong> Masking with <code>&amp; (n − 1)</code> is much cheaper than integer division. The catch is that only the low bits count.
The JDK's source comments describe the XOR spread as a deliberate trade-off between speed, usefulness and how well the bits get mixed. Tree bins catch the rare bad cases.</p>
<p><strong>Hash flooding.</strong> An attacker who can choose keys (HTTP parameters or JSON field names, for example) can send many strings with one hash code, as in the "Aa"/"BB" trick.
With chains only, each lookup in that bucket costs O(n), so n inserts cost O(n²). Tree bins keep String-keyed maps at O(log n) per operation. Limits on request size and parameter count still matter.</p>
<p><strong>ConcurrentHashMap</strong> keeps the same bucket and tree ideas but makes them safe for many threads. An empty bucket is filled with a compare-and-swap, and a non-empty one is updated while holding a lock on its first node.
It rejects <code>null</code> keys and values, because <code>null</code> is how it signals "no result" (lesson 6.6).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Walk me through <code>put()</code>, step by step." Cover hashCode, spread, mask, then the chain or tree; equals() to replace a value; append and maybe treeify; then <code>++size &gt; threshold</code> and resize.</li>
<li>"Why 0.75, 8, 6 and 64?" Cover the space/time trade-off; the Poisson rarity of long chains. The source requires the untreeify limit (6) to stay below the treeify limit (8), and requires 64 to be at least 4 × 8 "to avoid conflicts between resizing and treeification thresholds", which is why small tables resize first.</li>
<li>Senior: "How could someone make your HashMap slow, and what limits the damage?" Cover equal-hash keys, tree bins for Comparable keys, input limits, and choosing a key type.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Bucket index = <code>(capacity − 1) &amp; (h ^ (h &gt;&gt;&gt; 16))</code>; capacity is always a power of two.',
    'The table is created by the first <code>put</code> (16 buckets, threshold 12). After an insert, <code>++size &gt; threshold</code> doubles it.',
    'On resize each entry stays at <em>j</em> or moves to <em>j + oldCapacity</em>, decided by one bit: <code>hash &amp; oldCapacity</code>.',
    'A bucket becomes a tree when a 9th node arrives and the table has ≥ 64 buckets; otherwise the map resizes. Below 7 nodes it becomes a chain again.',
    'HashSet is a HashMap of keys. Neither promises an order; use LinkedHashMap/LinkedHashSet when order matters.',
    'For n known entries, <code>HashMap.newHashMap(n)</code> avoids resizes; <code>new HashMap&lt;&gt;(n)</code> does not.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'You put the <code>Integer</code> key 65536 into a new <code>HashMap</code> (16 buckets). Which bucket does it land in?',
      choices: ['0', '1', '16', '65536 % 16 = 0, so bucket 0'], answer: 1,
      explain: '<p>65536 is <code>0x10000</code>. Spreading XORs in the top half: 65536 ^ (65536 &gt;&gt;&gt; 16) = 65536 ^ 1 = 65537, and 65537 &amp; 15 = 1. Without spreading it would be bucket 0.</p>' },
    { id: 'q2', type: 'tf', prompt: 'HashMap uses a cryptographic hash such as SHA-256 to choose a bucket.', answer: false,
      explain: '<p>False. It uses the key\'s own <code>hashCode()</code>, spreads it with <code>h ^ (h &gt;&gt;&gt; 16)</code>, and masks with <code>capacity − 1</code>. Cryptographic hashes would be far too slow for this job.</p>' },
    { id: 'q3', type: 'fill', prompt: 'After the first <code>put</code>, a default HashMap has 16 buckets and load factor 0.75. What is its threshold, the size it may reach before resizing?',
      answer: '12', accept: ['twelve'],
      explain: '<p>16 × 0.75 = 12. The 13th entry makes <code>size &gt; threshold</code>, which triggers a resize to 32 buckets.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'Which <code>put</code> triggers the first resize of a <code>new HashMap&lt;&gt;()</code>, counting only new keys?',
      choices: ['The 12th', 'The 13th', 'The 16th', 'The 17th'], answer: 1,
      explain: '<p>The check is <code>++size &gt; threshold</code> with threshold 12, so it fires when size becomes 13.</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>A service loads 1,000,000 user IDs into a <code>HashMap</code> at start-up. A profiler shows noticeable time in <code>HashMap.resize()</code>. The team wants to avoid all resizes during loading.</p>',
      prompt: 'Which change does that?',
      choices: ['<code>HashMap.newHashMap(1_000_000)</code>', '<code>new HashMap&lt;&gt;(1_000_000)</code>', '<code>new HashMap&lt;&gt;(16, 0.1f)</code>', 'Switch to <code>TreeMap</code>'], answer: 0,
      explain: '<p><code>newHashMap(1_000_000)</code> sizes for 1,000,000 <em>entries</em>: 2,097,152 buckets and no resize. <code>new HashMap&lt;&gt;(1_000_000)</code> sets the <em>capacity</em> to 1,048,576 (threshold 786,432), so it still resizes at entry 786,433. A 0.1 load factor would resize far more often, and TreeMap is O(log n) per operation.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'A bucket already holds 8 nodes and the table has 32 buckets. A 9th key lands in that bucket. What happens?',
      choices: ['The bucket becomes a red-black tree', 'The table resizes to 64 buckets', 'The put is rejected', 'Nothing special; the chain grows to 9'], answer: 1,
      explain: '<p>Treeify needs at least 64 buckets. With fewer, <code>treeifyBin</code> resizes instead. The next crowded insert at 64 buckets would build the tree.</p>' },
    { id: 'q7', type: 'tf', prompt: 'Once a bucket is a tree, lookups in it are guaranteed O(log n) whatever the key type.', answer: false,
      explain: '<p>False. A tree needs a way to order equal-hash keys. The javadoc says <code>Comparable</code> keys may help. Non-Comparable keys fall back to crude tie-breakers, so the guarantee is only reliable for Comparable keys such as String.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'During a resize from 16 to 32 buckets, where does the entry with hash 33 (currently in bucket 1) go?',
      choices: ['Bucket 1', 'Bucket 17', 'Bucket 33', 'Bucket 2'], answer: 0,
      explain: '<p>33 &amp; 16 = 0, so it stays in the low half at index 1. Hash 17 would move to 17, because 17 &amp; 16 ≠ 0.</p>' },
    { id: 'q9', type: 'scenario', stem: '<p>The notes\' <code>removeDups</code> copies <code>{20, 3, 3, 17, 1}</code> into a <code>HashSet</code>, writes the set back to the front of the array, and fills the rest with 0.</p>',
      prompt: 'What does it print on a current JDK, and what fixes the order?',
      choices: ['<code>[20, 3, 17, 1, 0]</code>; it is already correct', '<code>[17, 1, 3, 20, 0]</code>; use <code>LinkedHashSet</code>', '<code>[1, 3, 17, 20, 0]</code>; use <code>TreeSet</code>', 'It throws <code>ConcurrentModificationException</code>'], answer: 1,
      explain: '<p>HashSet iterates in bucket order: 17 and 1 are in bucket 1, 3 in bucket 3, 20 in bucket 4. <code>LinkedHashSet</code> keeps first-seen order: <code>[20, 3, 17, 1, 0]</code>. TreeSet would sort, which is a different requirement.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'In the notes\' custom map, you call <code>put(1000, "a")</code>, then <code>put(1000, "b")</code>, then <code>get(1000)</code>. What happens?',
      choices: ['Returns "b"; one entry', 'Returns "a"; one entry', 'Returns null; two entries are stored', 'Throws NullPointerException'], answer: 2,
      explain: '<p>The map compares keys with <code>==</code>. 1000 is outside the Integer cache (−128…127), so each autoboxed 1000 is a different object. The second put adds a duplicate, and the get finds no "identical" key.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Bucket index formula in HashMap?', back: '<code>(capacity − 1) &amp; (h ^ (h &gt;&gt;&gt; 16))</code>, with h = key.hashCode() and capacity a power of two. A null key uses hash 0.' },
    { id: 'f2', front: 'Default capacity, load factor and threshold?', back: '16 buckets, 0.75, threshold 12. The table is created by the first put.' },
    { id: 'f3', front: 'When exactly does HashMap resize?', back: 'After inserting a new key, if <code>++size &gt; threshold</code>; the capacity doubles. Also when a bucket would treeify while capacity &lt; 64.' },
    { id: 'f4', front: 'On resize, where does an entry in bucket j go?', back: 'It stays at j if <code>(hash &amp; oldCap) == 0</code>, otherwise it moves to j + oldCap. Order within each half is kept.' },
    { id: 'f5', front: 'Treeify rule (JDK 8+)?', back: 'A bucket holding 8 nodes gets a 9th, and capacity ≥ 64 → red-black tree. If capacity is under 64, the map resizes instead.' },
    { id: 'f6', front: 'When does a tree bucket become a list again?', back: 'When a resize split leaves a half with ≤ 6 nodes (UNTREEIFY_THRESHOLD).' },
    { id: 'f7', front: 'Why does HashMap spread the hash?', back: 'The mask keeps only low bits, so keys differing only in high bits would collide. <code>h ^ (h &gt;&gt;&gt; 16)</code> mixes the high bits in cheaply.' },
    { id: 'f8', front: 'How is HashSet implemented?', back: 'As a HashMap whose keys are the elements, with one shared dummy value (PRESENT).' },
    { id: 'f9', front: 'Iteration order of HashMap / HashSet vs LinkedHashMap / LinkedHashSet?', back: 'Hash versions: unspecified, and it can change on resize or between JDK versions. Linked versions: insertion order (LinkedHashMap can also use access order).' },
    { id: 'f10', front: 'How do you size a map for n entries without resizes?', back: '<code>HashMap.newHashMap(n)</code> (Java 19+), which sizes for n / 0.75. <code>new HashMap&lt;&gt;(n)</code> sets capacity, not entry count.' },
    { id: 'f11', front: 'Null keys: HashMap vs ConcurrentHashMap?', back: 'HashMap allows one null key (hash 0) and null values. ConcurrentHashMap rejects both.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Compute buckets by hand.</strong> A HashMap has 16 buckets. Which bucket does each <code>Integer</code> key go to: 5, 21, 37 and 100000? Which keys collide?</p>',
      hint: '<p>An Integer\'s hashCode is its value. For values below 65536, <code>h &gt;&gt;&gt; 16</code> is 0, so spreading changes nothing. 100000 is <code>0x186A0</code>.</p>',
      solution: '<p>5 → 5, 21 → 5, 37 → 5 (each &amp; 15 = 5), so the first three collide in bucket 5. For 100000: 100000 &gt;&gt;&gt; 16 = 1, spread = 100001 = <code>0x186A1</code>, &amp; 15 = <strong>1</strong>. (Checked on JDK 25.)</p>' },
    { id: 'e2',
      prompt: '<p><strong>Fix the notes\' map.</strong> Without looking at the reveal above, list the bugs in <code>HashMapCustom</code> and write the one-line fix for each.</p>',
      solution: '<ol><li>Index: <code>Math.abs(h) % N</code> → spread then <code>h &amp; (buckets.length − 1)</code> on a power-of-two table, or <code>Math.floorMod(h, N)</code>. Use <code>Objects.hashCode(key)</code> for null safety.</li><li>Key comparison: <code>==</code> → <code>Objects.equals(node.key, key)</code>.</li><li>Rehash: build the new array, then move the nodes with a method that does not re-check the load. Make index() use the new length, and leave the size unchanged, or recount it.</li></ol>' },
    { id: 'e3',
      prompt: '<p><strong>Generate colliding strings.</strong> Show that <code>"AaAa"</code>, <code>"AaBB"</code>, <code>"BBAa"</code> and <code>"BBBB"</code> all have the same <code>hashCode()</code>, and explain why concatenating equal-hash two-character blocks keeps the hashes equal.</p>',
      hint: '<p><code>String.hashCode()</code> is <code>s[0]·31^(n−1) + … + s[n−1]</code>. What does a two-character block contribute?</p>',
      solution: '<p>"Aa" and "BB" each contribute 2112 per block (65·31 + 97 = 66·31 + 66). For a 4-character string the hash is <code>block1 · 31² + block2</code>, so it depends only on the two block values, which are equal. All four strings hash to <strong>2031744</strong> (checked on JDK 25). Each extra block doubles the number of colliding strings.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Data_Structures_29Dec25.pdf', pages: '2, 13–18', note: 'HashSet/HashMap notes and custom map; corrected' },
    { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '24–25', note: 'remove-duplicates program; order relied on by accident' },
    { kind: 'web', title: 'HashMap.java (source, master)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/HashMap.java', retrieved: '2026-12-02' },
    { kind: 'web', title: 'HashMap.java (source, tag jdk-25-ga)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/jdk-25-ga/src/java.base/share/classes/java/util/HashMap.java', retrieved: '2026-12-02' },
    { kind: 'web', title: 'HashMap (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashMap.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'HashSet.java (source)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/HashSet.java', retrieved: '2026-12-02' },
    { kind: 'web', title: 'HashSet (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashSet.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'LinkedHashSet (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/LinkedHashSet.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Collections Framework Enhancements in Java SE 8 (JEP 180 tree bins)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/8/docs/technotes/guides/collections/changes8.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'ConcurrentHashMap.java (source)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Math (Java SE 25 API): Math.abs and Math.floorMod', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Math.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Java Language Specification SE 25, §5.1.7 Boxing Conversion (Integer cache −128…127)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-5.html', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'All worked-example numbers, quiz answers, exercise answers, the notes\' map bugs and the corrected map were run on Eclipse Temurin 25.0.5.1 on 2026-12-07.' }
  ]
});
