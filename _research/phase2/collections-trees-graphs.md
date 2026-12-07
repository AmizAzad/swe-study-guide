# Phase 2 research: Java collections, data structures, trees & graphs, algorithms

Cluster: Java collections internals, all tree types, all core graph algorithms, sorting/searching complexity, egg drop DP.
Inputs: `phase1/Data_Structures.md` (read in full), algorithm/collection parts of `phase1/Code.md` (sorting, searching, Two/Three Sum, egg drop, HashSet key mutation).
Retrieval date for every source: **2026-12-02**. Source numbers `[n]` refer to section F.

Tag legend (per CLAUDE.md): FACT (directly supported by a cited source), OBS (read in source code), ASSUME, HYPO, REC.
"Current" means: JDK source on the `openjdk/jdk` master branch (the JDK 28 development line) as fetched today, plus Java SE 25 (current LTS) javadoc. Where a value was also checked at a release tag, the tag is named.

---

## A. Time-sensitive facts

| # | Fact | Current value | Source # | Retrieved |
|---|---|---|---|---|
| A1 | Latest GA JDK | JDK 27, GA 15 Sep 2026, **non-LTS**; no java.util collection JEPs in it | [74] | 2026-12-02 |
| A2 | Current LTS | JDK 25 (GA Sep 2025); LTS cadence every 2 years, next planned LTS = 29 (Sep 2027). Oracle roadmap page itself returned 403; value comes from search snippets of Oracle's regional roadmap mirrors (see E1) | [75] | 2026-12-02 |
| A3 | `ArrayList` default capacity | 10, allocated **lazily** on first add (no-arg ctor holds a shared empty sentinel) | [2] | 2026-12-02 |
| A4 | `ArrayList` growth | `newLength(old, min, old >> 1)` = old + max(needed, old/2) → ~1.5x (10, 15, 22, 33, 49, ...); soft cap `Integer.MAX_VALUE - 8` | [2][5] | 2026-12-02 |
| A5 | `Vector` default / growth | 10 eager; grows by `capacityIncrement` if > 0, else **doubles** | [6] | 2026-12-02 |
| A6 | `ArrayDeque` no-arg | allocates `Object[16 + 1]` (holds 16); **no power-of-two requirement**; grow = +old+2 if old < 64 (≈2x) else +50% | [3][35] | 2026-12-02 |
| A7 | `ArrayDeque` history | JDK 8: power-of-two array, bitmask wrap, `doubleCapacity()`; JDK 9 rewrite: modular index helpers, no power-of-two; JDK 9 and 11 no-arg = `Object[16]`; JDK 17 = `Object[16 + 1]` | [32][33][34][35] | 2026-12-02 |
| A8 | `PriorityQueue` | default 11, allocated **eagerly**; grow +old+2 while < 64 (11 → 24 → 50 → 102), then +50% (102 → 153); heap children at 2n+1, 2n+2 | [4][5] | 2026-12-02 |
| A9 | `HashMap` constants (identical in jdk8u, jdk-25-ga, master) | capacity 16 (`1 << 4`, must be power of two), load factor 0.75, `TREEIFY_THRESHOLD` 8, `UNTREEIFY_THRESHOLD` 6, `MIN_TREEIFY_CAPACITY` 64, `MAXIMUM_CAPACITY` 2^30 | [1][1b][1c] | 2026-12-02 |
| A10 | `HashMap.hash()` | `(h = key.hashCode()) ^ (h >>> 16)`; null key → 0; index `(n - 1) & hash` | [1] | 2026-12-02 |
| A11 | `HashMap` table allocation | lazy: `table` null until first `put` triggers `resize()` | [1] | 2026-12-02 |
| A12 | Sizing factories | `HashMap.newHashMap(int)`, `HashSet.newHashSet(int)`, `LinkedHashMap.newLinkedHashMap(int)`, `LinkedHashSet.newLinkedHashSet(int)`: **@since 19**; capacity = `ceil(n / 0.75)` | [1][7][9][38] | 2026-12-02 |
| A13 | Balanced-tree bins (JEP 180) | delivered in JDK 8 for HashMap, LinkedHashMap, ConcurrentHashMap (not Hashtable, not IdentityHashMap); 7u6 alternative String hashing removed in JDK 8 | [31] | 2026-12-02 |
| A14 | Sequenced collections (JEP 431) | `SequencedCollection`, `SequencedSet`, `SequencedMap` **@since 21** | [11][12] | 2026-12-02 |
| A15 | Unmodifiable factories | `List.of` since 9, `List.copyOf` since 10; null-hostile, `UnsupportedOperationException` on mutators; `Set.of` rejects duplicates (IAE) and has unspecified iteration order | [13][14] | 2026-12-02 |
| A16 | `Arrays.sort(int[])` etc. | Dual-Pivot Quicksort (Yaroslavskiy, Bentley, Bloch, Lea; version 2018.08.18) with mixed insertion sort, run merging, **heap-sort fallback** at recursion depth 384 → O(n log n) on all inputs; counting sort for byte/short/char | [16][17] | 2026-12-02 |
| A17 | `Arrays.sort(Object[])`, `Collections.sort`, `List.sort` | stable TimSort / ComparableTimSort; `java.util.Arrays.useLegacyMergeSort` path still present, commented "To be removed in a future release" | [16][18][27] | 2026-12-02 |
| A18 | `Arrays.binarySearch` midpoint | `(low + high) >>> 1` (post-2006 fix) | [16][36] | 2026-12-02 |
| A19 | `Math.absExact` | since 15; throws for `Integer.MIN_VALUE` (whereas `Math.abs` returns it unchanged, i.e. negative) | [28] | 2026-12-02 |
| A20 | Integer cache guarantee | boxing of constant ints in -128..127 always yields identical refs; larger values: no guarantee either way | [29] | 2026-12-02 |
| A21 | `ConcurrentHashMap` | no null keys/values; CAS into empty bin, else `synchronized` on bin head; `Segment` class kept only for serialization compatibility; same treeify constants as HashMap | [24] | 2026-12-02 |
| A22 | `Stack` | javadoc still says prefer `Deque` (e.g. `ArrayDeque`) | [26] | 2026-12-02 |

---

## B. PDF claim verification

Verdict scale: **correct** / **wrong** / **outdated** / **partly**. DS = Data_Structures_29Dec25.pdf, CODE = Code_29Dec25.pdf.

| # | PDF file:page | PDF says (short) | Sources say | Verdict | Trusted source & why |
|---|---|---|---|---|---|
| B1 | DS:1 | ArrayList capacity 0, becomes 10 on first add | Default ctor stores `DEFAULTCAPACITY_EMPTY_ELEMENTDATA`; first `grow` allocates max(10, minCapacity) | correct | [2] OpenJDK source: primary |
| B2 | DS:1 | LinkedList: no capacity, doubly linked | "Doubly-linked list implementation of the List and Deque interfaces"; `first`/`last` pointers | correct | [10] source |
| B3 | DS:1 | Vector default 10, doubles when full | 10; doubles when `capacityIncrement <= 0` (default 0) | correct | [6] source |
| B4 | DS:1 | Stack extends Vector, capacity 10 | True; javadoc recommends `Deque<Integer> stack = new ArrayDeque<>()` instead | correct (but see B33 for legacy caveat) | [26] official javadoc |
| B5 | DS:2 | PriorityQueue default 11, binary heap on array | `DEFAULT_INITIAL_CAPACITY = 11`; balanced binary heap in `queue[]` | correct | [4] source |
| B6 | DS:2 | ArrayDeque default 16, "capacity is always a power of two" | Power-of-two was JDK 8 (`MIN_INITIAL_CAPACITY` 8 "must be a power of 2", `doubleCapacity`). JDK 9+ removed it; current no-arg allocates 17 slots to hold 16 | outdated | [32] vs [33][35][3]: sources at release tags show exactly when the rule changed |
| B7 | DS:2 | HashSet 16 / 0.75, backed by HashMap | `transient HashMap<E,Object> map`, dummy `PRESENT` value, default 16/0.75 | correct | [9] source |
| B8 | DS:2 | LinkedHashSet 16 / 0.75, backed by LinkedHashMap | No-arg ctor: capacity 16, load factor 0.75; doubly linked list through entries; insertion order | correct | [38] javadoc |
| B9 | DS:2 | TreeSet is backed by a red-black tree | "A NavigableSet implementation based on a TreeMap"; TreeMap is a red-black tree | partly (imprecise: via TreeMap) | [39][8] |
| B10 | DS:2 | `new HashMap<>()  // capacity = 16` | Default capacity 16, but `table` stays null until first put (lazy, like ArrayList) | partly | [1] source |
| B11 | DS:2 | LinkedHashMap keeps insertion or access order | Constructor flag `accessOrder`; doubly-linked `before/after` | correct | [7] source |
| B12 | DS:3 | TreeMap: red-black tree, no capacity | "A Red-Black tree based NavigableMap"; guaranteed log(n) get/put/remove/containsKey | correct | [8] source |
| B13 | DS:4 | CustomArrayList grows `oldCapacity * 2` (as model of ArrayList) | JDK ArrayList grows by old >> 1 (≈1.5x) | wrong | [2][5] |
| B14 | DS:10 | VectorDemo grows `old + (old >> 1)` | JDK Vector doubles (when increment 0). Growth factors swapped vs ArrayList; also contradicts DS:1 | wrong | [6] |
| B15 | DS:4, DS:10 | `Arrays.copyOf(this.array, newCapacity);` (result discarded) | `copyOf` returns a new array; JDK assigns `elementData = Arrays.copyOf(...)`. Array never grows → AIOOBE on 11th add | wrong (code bug) | [2] shows correct assignment pattern; Phase 1 trace |
| B16 | DS:13 | HashSet add/contains/remove O(1) | Constant time "assuming the hash function disperses the elements properly"; worst case degrades (tree bin O(log n) for comparable keys; O(n) chains of up to 8, or degenerate trees with non-comparable equal-hash keys, see E4) | partly | [9][25][1] |
| B17 | DS:15 | "Different types of hashing techniques are SHA1, SHA256" | HashMap uses `key.hashCode()` XOR-spread by `h >>> 16` and masks with `(n-1)`; no cryptographic hash | wrong | [1] |
| B18 | DS:15 | "HashMap is basically an array of LinkedList" | Array of singly linked `Node` chains; since JDK 8 a chain becomes a `TreeNode` red-black bin when a bin already holding ≥ 8 nodes receives another **and** table length ≥ 64 (else resize) | outdated | [1][31] |
| B19 | DS:15 | λ = n/N; rehash (double buckets) when λ > K | JDK: when `++size > threshold` (capacity × loadFactor) → `resize()` doubles; entries split lo/hi preserving order | correct (concept) | [1][25] |
| B20 | DS:15 | `put()` is O(λ) | Expected O(1 + λ); with λ bounded by resizing, amortized O(1) expected (uniform hashing assumption) | partly | [37] algs4 symbol-table table; [25] |
| B21 | DS:15 | `keySet()` is O(1) | Creating the view is O(1); iterating it is proportional to capacity + size | partly | [25] javadoc |
| B22 | DS:15 (code) | `Math.abs(key.hashCode()) % N` | `Math.abs(Integer.MIN_VALUE)` stays negative → negative index; null key NPE; JDK uses spread + `(n-1) & hash`. Use `Math.floorMod` or `(h & 0x7fffffff) % N` | wrong | [28][1] |
| B23 | DS:16 (code) | Key lookup with `==` (works in demo) | Works only because boxed ints -128..127 are guaranteed identical; for 1000 no guarantee; contract requires `equals` | partly (demo passes by accident) | [29] JLS |
| B24 | DS:17 | `map.put(07, "MS Dhoni")` | Legal octal literal = 7; `08`/`09` match no integer-literal production → compile error | correct (but trap) | [30] JLS |
| B25 | DS:18 | All tree traversals O(n) | Each node visited once; add O(h) stack/queue space (O(n) worst for skewed tree; BFS queue O(width)) | correct | [48] algs4 BST; analysis |
| B26 | DS:18 | Diameter = number of **nodes** on longest path | Definition-dependent; most interview platforms (e.g. LeetCode 543) count edges → answers differ by 1. Could not fetch LeetCode (403) | partly | convention; see D6/E3 |
| B27 | DS:18,20-21 | Diameter naive O(n²), optimized O(n) via (height, diameter) pair | Naive recomputes height at each node: O(n²) worst (skewed); pair-returning postorder: O(n) | correct | analysis (no external source needed) |
| B28 | DS:22 | BST search O(H) | Proportional to height; ~1.39 lg n average for random keys; n worst for sorted inserts | correct | [48][37] |
| B29 | DS:22 | Inorder traversal of BST = sorted | Stated explicitly | correct | [48] |
| B30 | DS:22 | Delete with two children: replace by inorder successor | Hibbard deletion; note asymmetry skews tree over many random deletes | correct | [48] |
| B31 | DS:8 | `removeLoop`: `loopStartNode.next = null` | Cuts after the loop start, losing the rest of the cycle; must null the `next` of the last cycle node (the one whose `next == loopStart`) | wrong (logic) | Phase 1 trace; analysis |
| B32 | DS:1-3 | Hierarchy: SortedSet / SortedMap only | Since Java 21, `SequencedCollection`/`SequencedSet`/`SequencedMap` sit above List, Deque, LinkedHashSet, SortedSet, LinkedHashMap, SortedMap; TreeSet/TreeMap implement `NavigableSet/Map` | outdated | [11][12] javadoc |
| B33 | DS:1, 9-13 | Vector/Stack presented as normal choices | Vector javadoc: use ArrayList if thread safety not needed; Stack javadoc: prefer Deque | outdated (legacy) | [6][26] |
| B34 | DS:15 | Swap HashMap for LinkedHashMap inside the set "(thus, we get implementation of LinkedHashMap)" | That yields an insertion-ordered **set** = LinkedHashSet | wrong (typo-level) | [38] |
| B35 | DS:15 | Rehashing doubles the number of buckets | "approximately twice the number of buckets"; `oldCap << 1` | correct | [25][1] |
| B36 | DS:13 | HashSet built on `HashMap<T, Boolean>` / `put(e, true) == null` idiom | Same idea as JDK (dummy `PRESENT` object; `map.put(e, PRESENT) == null`) | correct | [9] |
| B37 | CODE:22 | Quick sort "time O(n²), space O(n)" | Average ~2n ln n ≈ 1.39 n lg n compares; worst ~n²/2; recursion stack O(log n) whp, guaranteed O(log n) if recursing on smaller part first; O(n) worst for naive recursion | partly (worst case only) | [46][47] Sedgewick: textbook authority |
| B38 | CODE:21 | Merge sort O(n log n); `divide` annotated O(log n), `conquer` O(n) | ½ n lg n to n lg n compares; extra space ∝ n; log n is recursion depth, not cost of `divide` | partly | [45] |
| B39 | CODE:19-20 | Bubble / selection / insertion O(n²) | Worst & average quadratic; insertion best n; bubble best n only with an early-exit flag (PDF code lacks it); selection ½n² always | correct (as worst/avg) | [37] |
| B40 | CODE:22 | Linear O(N); binary O(log N), only for sorted arrays | Matches; JDK binarySearch result undefined if unsorted | correct | [16][15] |
| B41 | CODE:23 | Binary search `mid = (l + r) / 2` | Overflows once l + r > 2^31 − 1 (arrays ≥ ~2^30 elements); fix `l + (r - l) / 2` or `(l + r) >>> 1`; JDK itself had this bug until 2006 | wrong (latent bug) | [36] Bloch (original bug report author); [16] |
| B42 | CODE:19 | Three Sum code returns valid index triples | Misses triples using the last element; shared HashSet reuses indexes (Phase 1 RUN). Standard: sort + two pointers O(n²); algs4 ThreeSumFast n² log n | wrong | Phase 1 RUN; [49] |
| B43 | CODE:19 | Two Sum via HashSet + rescan | Correct result, O(n); idiomatic is one-pass `Map<value,index>` | correct | Phase 1 RUN |
| B44 | CODE:31 | Egg drop: 2 eggs, 10 floors → 4 | Max floors with t drops, e eggs = Σ_{i=1..e} C(t,i); t=3: 3+3=6 < 10; t=4: 4+6=10 ≥ 10 → 4 | correct | [72] (formula, citing Boardman 2004); arithmetic |
| B45 | CODE:31 (image) | 2 eggs, 100 floors: x(x+1)/2 ≥ 100 → 14 | t=13: 13+78=91 < 100; t=14: 14+91=105 ≥ 100 → 14 | correct | [72]; arithmetic |
| B46 | CODE:31 | Naive recursion as the solution | Correct values but exponential (Phase 1 RUN: 50M calls at f=25); DP O(e·f²), O(e·f) with monotonicity, O(e log f) via binomial sum + binary search | partly | [72] |
| B47 | CODE:32-33 | After mutating a key field, HashSet "does not auto-remove duplicates"; size remains 3 | Correct; Set contract: behaviour unspecified if an element's equals-relevant state changes while in the set | correct | [14] javadoc |
| B48 | CODE:11 | Duplicate letters output `[a, e, i, v]` presented as fixed | HashMap/HashSet iteration order unspecified and may change over time (and changed in JDK 8) | wrong | [40][31] |
| B49 | CODE:24-25 | Remove duplicates via HashSet then copy back (order implied preserved) | HashSet gives no order guarantee; use LinkedHashSet | wrong | [40][38] |

**Verdict count (49 rows):** correct 24, wrong 11, outdated 4, partly 10.

---

## C. Gap content per subtopic

Format per subtopic: **Key facts** (cited) · **Internals** · **Trade-offs** · **Worked example** · **Common mistakes** · **Senior interview angles** · **Visual idea**. Arithmetic in worked examples was done by hand from the cited rules (analysis), not executed.

### C1. Collections overview and Big-O table

**Key facts**
- ArrayList: size/isEmpty/get/set/getFirst/getLast/removeLast/iterator constant; `add` amortized constant; "all of the other operations run in linear time (roughly speaking)" [2].
- LinkedList: indexed ops walk from whichever end is closer (`index < size >> 1`) [10].
- ArrayDeque: most ops amortized constant; no nulls; "likely to be faster than Stack when used as a stack, and faster than LinkedList when used as a queue" [3].
- PriorityQueue: O(log n) offer/poll/remove()/add; linear remove(Object)/contains; constant peek/element/size; building from a collection uses heapify, described as O(size) [4].
- HashMap/HashSet: constant expected get/put assuming good dispersion; iteration ∝ capacity + size [25][9].
- LinkedHashMap: iteration ∝ size, regardless of capacity [7].
- TreeMap/TreeSet: guaranteed log(n) for containsKey/get/put/remove and add/remove/contains [8][39].
- EnumMap: all basic ops constant; array-based; weakly consistent iterators [20].
- CopyOnWriteArrayList: every mutation copies the array; snapshot iterators [23].

**Big-O table (REC: render as sortable/filterable table)**

| Class | Backing | lookup | add end / put | add/remove middle | remove(Object)/contains | Order | Nulls | Thread-safe |
|---|---|---|---|---|---|---|---|---|
| ArrayList | Object[] | get(i) O(1) | amortized O(1) | O(n) | O(n) | index | yes | no |
| LinkedList | doubly linked nodes | get(i) O(n) (≤ n/2 hops) | O(1) | O(1) at iterator, O(n) to reach | O(n) | index | yes | no |
| Vector / Stack | Object[] | O(1) | amortized O(1) | O(n) | O(n) | index | yes | synchronized (legacy) |
| ArrayDeque | circular Object[] | ends only | amortized O(1) both ends | n/a | O(n) | FIFO/LIFO | **no** | no |
| PriorityQueue | binary heap in Object[] | peek O(1) | O(log n) | n/a | O(n) | heap (iterator unordered) | **no** | no |
| HashMap / HashSet | table of bins (list or red-black) | O(1) expected; O(log n) tree bin | O(1) expected, amortized over resize | n/a | O(1) expected | none | one null key | no |
| LinkedHashMap / Set | hash table + doubly linked list | O(1) expected | O(1) expected | n/a | O(1) expected | insertion or access | yes | no |
| TreeMap / TreeSet | red-black tree | O(log n) | O(log n) | n/a | O(log n) | sorted | no null key with natural ordering | no |
| EnumMap | array by ordinal | O(1) | O(1) | n/a | O(1) | declaration order | values only | no |
| IdentityHashMap | linear-probe table | O(1) expected | O(1) expected | n/a | O(1) expected | none | yes | no |
| ConcurrentHashMap | bins, CAS + per-bin lock | O(1) expected | O(1) expected | n/a | O(1) expected | none | **no** | yes |
| CopyOnWriteArrayList | copied array | O(1) | O(n) | O(n) | O(n) | index | yes | yes |

**Common mistakes:** quoting HashMap O(1) without "expected"; assuming PriorityQueue iterates in priority order (it does not [4]); choosing LinkedList "for inserts" when the position must first be found in O(n).
**Senior angles:** cache locality can make ArrayList beat LinkedList even with middle inserts (HYPO: measure, do not assert); per-element memory (node objects vs array slots; algs4 memory model [49]); amortized vs worst-case latency (a single resize copies the whole array).
**Visual idea:** the matrix above with hover → best/avg/worst + source link.

### C2. ArrayList, Vector, LinkedList, Stack

**Key facts**
- ArrayList lazy default: shared empty sentinel until the first add, then 10 slots [2].
- Growth: `ArraysSupport.newLength(old, minGrowth, old >> 1)` = old + max(min, old/2), soft max `Integer.MAX_VALUE - 8` [2][5].
- Vector doubles unless `capacityIncrement > 0`; synchronized; javadoc recommends ArrayList when thread safety is not needed; `elements()` Enumerations are not fail-fast [6].
- Stack extends Vector; Deque implementations "should be used in preference to this class" [26].
- `trimToSize()` shrinks the backing array to size [2].

**Internals:** `modCount` (inherited from AbstractList) increments on structural change; iterators compare it with `expectedModCount` and throw CME [2].
**Trade-offs:** 1.5x growth wastes ≤ ~33% slack vs ≤ 50% for 2x, at the price of more frequent copies; both give amortized O(1) appends (N ops on a resizing array cost ∝ N [49]).
**Worked example:** default ArrayList, add 50 items → capacity 0 → 10 → 15 → 22 → 33 → 49 → 73. Vector: 10 → 20 → 40 → 80.
**Common mistakes:** the PDF bugs B13–B15 (discarded `Arrays.copyOf`, swapped growth factors); not nulling the freed slot after remove (memory loitering, Phase 1 Q-F20); `remove(int)` vs `remove(Object)` overload on `List<Integer>`.
**Senior angles:** pre-size when n is known; `Collections.synchronizedList` vs `CopyOnWriteArrayList` (read-mostly) [22][23]; Vector's per-method locking does not make compound check-then-act safe.
**Visual idea:** size vs capacity bars with "ArrayList 1.5x / Vector 2x / PDF bug" toggle and a cumulative copy counter.

### C3. Queue, Deque, ArrayDeque

**Key facts**
- Circular buffer: `head` = first element, `tail` = next insertion slot; at least one null slot always (at tail) [3].
- No power-of-two constraint since JDK 9; wrap uses modular helpers (`inc`, `dec`, `sub`) [33][3]; JDK 8 used a power-of-two bitmask and `doubleCapacity()` [32].
- Grow: +(old + 2) when old < 64, else +50% [3].
- Nulls prohibited; not thread-safe [3].

**Worked example:** 17-slot array, head = 15, empty; `addLast` ×4 → elements land in slots 15, 16, 0, 1 (index wraps).
**Common mistakes:** using Stack or LinkedList as the default stack/queue; inserting null (NPE); assuming capacity is a power of two (B6).
**Senior angles:** why ArrayDeque beats LinkedList (no node allocation, contiguous memory); bounded queues and `BlockingQueue` for producer–consumer (link to Java concurrency page); Queue's throwing (`add/remove/element`) vs special-value (`offer/poll/peek`) methods (ASSUME: Queue javadoc not re-fetched).
**Visual idea:** ring buffer with wrapping head/tail; grow animation that unrolls the ring into a larger array.

### C4. Heaps and PriorityQueue (binary, d-ary, Fibonacci)

**Key facts**
- Binary heap = heap-ordered complete binary tree in an array; algs4 uses 1-based indexing (parent k/2, children 2k, 2k+1) [52]; JDK uses 0-based (children 2n+1, 2n+2), least element at `queue[0]` [4].
- Insert ≤ 1 + lg n compares; delete-max ≤ 2 lg n compares [52].
- Bottom-up (sink-based) construction ≤ 2n compares, i.e. linear [52].
- Heapsort: in place, < 2n lg n compares [52]; not stable [37].
- d-ary heap: insert log_d n, del-min d·log_d n [37]; wider = shallower but more compares per level [52].
- Fibonacci heap (Fredman & Tarjan 1987): insert, decrease-key, find-min, meld Θ(1) amortized; delete O(log n) amortized; used in Dijkstra [60][37].
- PriorityQueue: eager 11-slot array; grow +old+2 below 64, else +50%; no nulls; not synchronized (PriorityBlockingQueue for concurrency); iterator order not guaranteed [4].

**Trade-offs:** Fibonacci heaps win asymptotically (Dijkstra O(E + V log V), derived from [60]) but have large constants; binary or 4-ary heaps are usually faster in practice (HYPO; measure).
**Worked example:** min-heap offer 5, 3, 8, 1 → [5] → [3,5] → [3,5,8] → 1 at index 3 swaps with 5 (idx 1) then 3 (idx 0) → [1,3,8,5]. poll → returns 1, moves 5 to the root, sinks → [3,5,8].
**Common mistakes:** printing a PriorityQueue and expecting sorted output; mutating a queued element's priority (heap invariant silently broken); `remove(Object)` in a loop (O(n) each).
**Senior angles:** top-k with a size-k min-heap, O(n log k); merge k sorted lists; no decrease-key in PriorityQueue → lazy deletion (push duplicate, skip stale on poll); why heapify is O(n).
**Visual idea:** array view and tree view side by side with swim/sink animation and compare counter.

### C5. HashMap internals (+ HashSet, LinkedHashMap/LRU, LinkedHashSet)

**Key facts**
- `hash(key) = h ^ (h >>> 16)`, null → 0; index `(n - 1) & hash`; capacity always a power of two [1].
- Why spread: with power-of-two masking, hashes that differ only above the mask always collide (source example: Float keys holding consecutive whole numbers in small tables) [1].
- Lazy table: the first `put` calls `resize()` → 16 buckets, threshold 12 [1].
- `if (++size > threshold) resize();` → doubles; each bin is split by `(hash & oldCap) == 0` into lo (stays at j) and hi (moves to j + oldCap), preserving order [1].
- Treeify: in `putVal`, after appending, `if (binCount >= TREEIFY_THRESHOLD - 1) treeifyBin(...)` → fires when a bin already holding 8 nodes gets a 9th; `treeifyBin` resizes instead when table length < 64 [1].
- Untreeify: on resize split when a half has ≤ 6 nodes; on removal by a structural test that triggers "somewhere between 2 and 6 nodes" [1].
- TreeNodes are about twice the size of plain nodes, so trees are used only for crowded bins; with random hashCodes bin sizes follow a Poisson distribution with parameter ≈ 0.5; P(size 8) ≈ 0.00000006 [1].
- Tree bins order by hash, then `compareTo` when keys share a Comparable class, else `tieBreakOrder` (class name, then identityHashCode) [1]; javadoc: Comparable keys "may" help break ties [25].
- JEP 180 (JDK 8): balanced-tree bins in HashMap, LinkedHashMap, ConcurrentHashMap; 7u6 alternative String hashing removed; iteration order may change [31].
- Null key permitted; not synchronized; fail-fast iterators [1][25].
- `newHashMap(n)` sizes with `ceil(n / 0.75)` [1].
- HashSet = HashMap with dummy `PRESENT` value [9]. LinkedHashSet keeps insertion order; re-inserting does not change it [38].
- LinkedHashMap: doubly linked list (`before/after`, `head` eldest, `tail` youngest); `accessOrder=true` orders from least to most recently accessed; accesses are put, putIfAbsent, get, getOrDefault, compute*, merge, and replace only when it replaces; `putFirst/putLast` do not count; `removeEldestEntry` runs after put/putAll inserts, default false [7].

**Trade-offs:** load factor 0.75 is "a good tradeoff between time and space costs" [25]; higher → longer chains; lower → more memory and slower iteration (∝ capacity) [25].
**Worked examples**
1. Resize: 16 buckets, threshold 12 → the 13th insertion resizes to 32 (threshold 24). Hash 17 (bucket 1): `17 & 16 != 0` → moves to 17; hash 33: `33 & 16 == 0` → stays at 1.
2. Spreading: Integer keys 65536, 131072, 196608 (hashCode = value) → without spreading all land in bucket 0 of 16; with spreading they become 65537, 131074, 196611 → buckets 1, 2, 3.
3. Collisions: `"Aa".hashCode() == "BB".hashCode() == 2112` (65·31+97 = 66·31+66). Concatenations collide too: 3 blocks → 8 colliding keys, 4 blocks → 16. Drive one bin past 8 to show resize-before-treeify (16 → 32 → 64), then treeify.
4. Sizing for 64 entries: `new HashMap<>(64)` → capacity 64, threshold 48 → resizes at entry 49; `HashMap.newHashMap(64)` → ceil(85.33) = 86 → capacity 128, no resize.
5. LRU (capacity 3, accessOrder=true, `removeEldestEntry` returns `size() > 3`): put A, B, C; get A → order B, C, A; put D → B evicted → C, A, D.

**Common mistakes:** "array of LinkedList" (B18); mutable keys (C36); `==` on keys (B23); relying on iteration order (B48); `Math.abs(hashCode) % n` (B22); reading TREEIFY_THRESHOLD as "8 entries in the map".
**Senior angles:** power-of-two mask + spreading instead of a prime modulus; hash-flooding attacks and why tree bins only fully help with Comparable keys; ConcurrentHashMap forbids null because null is the "lack of any result" signal [24]; CHM design: CAS into an empty bin, `synchronized` on the bin head, Segment kept only for serialization [24].
**Visual idea:** key → hashCode → spread → mask → bucket simulator with threshold line, lo/hi split animation, collision generator showing treeify vs resize, and an LRU panel.

### C6. TreeMap / TreeSet / NavigableMap

**Key facts:** red-black tree; guaranteed log(n) basic ops; algorithms adapted from Cormen, Leiserson, Rivest; private `rotateLeft/rotateRight` marked "From CLR" and called by `fixAfterInsertion` [8]. Natural-ordering maps throw NPE on a null key [8]. Ordering must be consistent with equals for the Map contract to hold [8]. `putFirst/putLast` and `addFirst/addLast` throw UOE because the comparator decides order [8][39]. TreeSet is "based on a TreeMap" [39]. SequencedMap implementers include ConcurrentSkipListMap, the concurrent sorted map [12].
**Worked example:** keys {10, 20, 30, 40}: floorKey(25) = 20, ceilingKey(25) = 30, headMap(30) = {10, 20}, tailMap(30) = {30, 40} (inclusive defaults: ASSUME, NavigableMap javadoc not re-fetched).
**Common mistakes:** comparator inconsistent with equals (comparing only salary silently drops "duplicates"); expecting O(1) lookups.
**Senior angles:** TreeMap vs HashMap + sort; `subMap` for time-window queries; skip list (CSLM) vs tree for concurrency.
**Visual idea:** tree with floor/ceiling search path highlighted.

### C7. Special-purpose maps

- **EnumMap:** array-based, declaration order, null keys forbidden (null values allowed), weakly consistent iterators that never throw CME, "likely (though not guaranteed) to be faster than" HashMap [20].
- **IdentityHashMap:** compares keys and values with `==`; intentionally violates the Map contract; for topology-preserving object-graph copies, serialization, proxies; **linear-probe** table using `System.identityHashCode`; default expected max size 21 [21].
- **WeakHashMap:** keys held via weak references; an entry disappears after the key's weak references are cleared by GC; values are strong, so a value referring to its key blocks collection; `size()` may shrink over time; null key and values supported [19].
- **Senior angles:** WeakHashMap is rarely the right cache (equals-based keys, interned Strings never die; REC: use a size/time-bounded cache); IdentityHashMap as the visited set when deep-copying cyclic graphs.
- **Visual idea:** "run GC" button that drops a key reference and shows the WeakHashMap entry vanish.

### C8. Immutable collections and SequencedCollection (Java 21)

**Key facts**
- `List.of/copyOf`: unmodifiable (UOE on mutators), no nulls (NPE), value-based (don't synchronize on them or rely on identity) [13]. `Set.of` rejects duplicates with IAE; iteration order unspecified and subject to change [14].
- `Collections.unmodifiableList` is a read-through **view** and may return its argument if already unmodifiable [27].
- SequencedCollection (since 21): `reversed()`, `addFirst/addLast`, `getFirst/getLast`, `removeFirst/removeLast`; `getFirst` on empty throws NoSuchElementException; sub-interfaces Deque, List, SortedSet, NavigableSet, SequencedSet, BlockingDeque [11].
- SequencedMap (since 21): firstEntry, lastEntry, pollFirstEntry, pollLastEntry, putFirst, putLast, reversed, sequencedKeySet/Values/EntrySet; implemented by LinkedHashMap, TreeMap, ConcurrentSkipListMap [12].
- LinkedHashSet `addFirst/addLast` relocate an existing element [38].

**Worked example:** `m.put("a",1); m.put("b",2); m.putFirst("b",3);` on a LinkedHashMap → order b=3, a=1.
**Common mistakes:** `List.of(...).contains(null)` may throw NPE (optional restriction) [13]; expecting `TreeSet.addFirst` to work; confusing a view with a copy.
**Senior angles:** before Java 21 "last element" needed a different call per type (`list.get(size-1)`, `deque.getLast()`, `sortedSet.last()`, iteration for LinkedHashSet) — the motivation for JEP 431 (JEP page 403; inferred from the API [11][12]).
**Visual idea:** interactive hierarchy diagram with method chips per interface.

### C9. Iterators: fail-fast vs weakly consistent vs snapshot

**Key facts:** java.util collections are fail-fast: CME "on a best-effort basis", "should be used only to detect bugs" [2][25][8]. java.util.concurrent collections are **weakly consistent**: they may run concurrently with updates, never throw CME, see each element present at construction exactly once and may reflect later changes [22]. CopyOnWriteArrayList has **snapshot** iterators: no CME, no `remove` [23]. Vector's Enumeration is not fail-fast [6].
**Worked example:** `for (String s : list) if (s.isEmpty()) list.remove(s);` → CME (HYPO well-known quirk: no CME if the removed element is second to last; verify by running). Fix: `list.removeIf(String::isEmpty)` or `Iterator.remove()`.
**Senior angles:** "fail-safe" is blog terminology, not javadoc (D1); CME is not a thread-safety mechanism — single-threaded code triggers it, and races may not.
**Visual idea:** stepper showing `modCount` vs `expectedModCount`.

### C10. Binary trees and traversals

**Key facts:** preorder/inorder/postorder are DFS orders, level order uses a queue; each is O(n) time; extra space O(h) for DFS (O(n) for a skewed tree) [48][51].
**Worked example (PDF tree `{1,2,4,-1,-1,5,-1,-1,3,-1,6,-1,-1}`):** pre 1 2 4 5 3 6; in 4 2 5 1 3 6; post 4 5 2 6 3 1; levels 1 / 2 3 / 4 5 6; height 3 nodes = 2 edges; diameter 5 nodes = 4 edges (Phase 1 trace).
**Common mistakes:** nodes-vs-edges convention (D6); static index counter in the builder (Q-F27); deep recursion on skewed trees (StackOverflowError) — use an explicit stack.
**Senior angles:** Morris traversal in O(1) space (HYPO mention); serialize/deserialize; lowest common ancestor; rebuild from preorder + inorder.
**Visual idea:** builder + traversal stepper with output tape and a nodes/edges toggle.

### C11. Binary search trees

**Key facts:** symmetric-order invariant; search/insert follow one root-to-leaf path; random insertion order → ~2 ln n ≈ 1.39 lg n compares; cost depends on insertion order; inorder = sorted; floor/ceiling/rank/select/range ∝ height; Hibbard deletion uses the successor and its asymmetry skews trees over many deletions [48]. Cheat sheet: unbalanced BST worst case n for search/insert/delete; delete average √n under Hibbard [37].
**Worked example:** insert 1..7 in order → a path of 7 nodes; insert 4, 2, 6, 1, 3, 5, 7 → perfect tree of height 3.
**Common mistakes:** missing null guard in delete (Q-F29); ignoring the returned root (Q-F30); validating a BST by checking only parent-child pairs (carry min/max bounds).
**Senior angles:** production ordered maps are always self-balancing; augment nodes with subtree size for rank/select (algs4 stores N per node [48]).
**Visual idea:** "insert sorted input" button shows degeneration, then switch to AVL/RB mode.

### C12. AVL trees

**Key facts:** Adelson-Velskii & Landis, 1962; child subtree heights differ by at most 1; O(log n) lookup/insert/delete; "at least as balanced as a red-black tree" [54]. Height O(log n) via minimum node count N(h) = N(h−1) + N(h−2) + 1 (Fibonacci growth) [77][78]; the bound is "roughly 1.44 lg n" [78]. Insert = BST insert + at most two rotations; delete may need O(log n) rotations [77].
**Worked example:** insert 1, 2, 3 → node 1 has balance −2 (right-right) → single left rotation → root 2. Insert 3, 1, 2 → left-right case → double rotation → root 2.
**Trade-offs vs RB:** AVL is more tightly balanced (≈1.44 lg n vs ≤ 2 lg n height → faster lookups); RB usually does less rebalancing per update (ASSUME, textbook knowledge, not sourced here).
**Visual idea:** rotation animator with balance factors; LL/RR/LR/RL presets.

### C13. Red-black trees (and 2-3 trees / LLRB)

**Key facts:** Bayer 1972 ("symmetric binary B-trees"); red/black naming by Guibas & Sedgewick 1978; height ≤ 2 log2(n+1) [57]. Invariants (CLRS ch. 13, not fetched — ASSUME): each node red or black; root black; null leaves black; a red node has black children; every root-to-null path has the same number of black nodes. 2-3 tree: 2-nodes and 3-nodes, perfectly balanced, temporary 4-nodes split upward; ≤ lg n nodes per search [41]. Left-leaning RB: a 3-node is two nodes joined by a left-leaning red link; 1-1 correspondence with 2-3 trees; height ≤ 2 lg n; average path ≈ 1.00 lg n; rotations + colour flips [41]. Java uses RB trees in TreeMap/TreeSet and in HashMap/ConcurrentHashMap tree bins [8][1][24].
**Worked example:** insert 1..7 ascending: plain BST height 7; RB height stays ≤ 2 lg 7 ≈ 5.6 (exact shape: compute in simulator).
**Senior angles:** RB tree as a binary encoding of a 2-3(-4) tree, i.e. a tiny B-tree (link to C16); why Java chose RB over AVL (HYPO; no primary source found).
**Visual idea:** 2-3 tree and its LLRB encoding side by side, synchronized on insert.

### C14. Splay trees

**Key facts:** Sleator & Tarjan, JACM 1985 [55][73]. Self-adjusting BST: each access splays the node to the root using zig / zig-zig / zig-zag rotations; all standard operations O(log n) **amortized**; for long access sequences within a constant factor of the optimal static tree; no stored balance information [73].
**Trade-offs:** a single operation can be O(n); reads mutate the tree (bad for concurrency); strong for skewed or temporally local access.
**Worked example:** build a path by inserting 1..5 ascending into a plain BST, splay(1) → 1 becomes root and the path depth roughly halves (exact shape: simulator).
**Visual idea:** access-frequency heatmap; hot keys rise to the top.

### C15. Treaps (brief)

**Key facts:** BST ordered by key plus heap order on a second key (priority); name = tree + heap; Seidel & Aragon, "Randomized Search Trees" (Algorithmica 1996; FOCS 1989) [56]. With random priorities expected depth is O(log n) (algs4 randomized-BST exercise [41]). Split/merge-friendly (ASSUME).
**Visual idea:** nodes show (key, priority); insertion rotates a node up while its priority violates heap order.

### C16. B-trees and B+ trees (and why databases use them)

**Key facts**
- Bayer & McCreight (Boeing, 1972); "de facto, the standard organization for indexes" [62].
- Comer's order-d B-tree: each node holds at most 2d keys and 2d+1 pointers; non-root nodes hold between d and 2d keys; height about log_d n, so operations cost a logarithmic number of node (page) accesses [62].
- Insert overflow (2d+1 keys) splits: the smallest d stay, the largest d go to a new node, the middle key moves up; deletion underflow redistributes or concatenates with a neighbour [62].
- B*-tree (Knuth): nodes at least 2/3 full; B+-tree: all keys in leaves, the upper levels form an index, and leaves are linked as a "sequence set" for sequential processing [62][58].
- CMU 15-445: B+Tree is self-balancing with O(log n) search/insert/delete and optimized for disk-oriented systems; "almost every modern DBMS that supports order-preserving indexes uses a B+Tree"; M-way, non-root nodes at least half full (M/2−1 ≤ keys ≤ M−1); B-trees store values in all nodes, B+trees only in leaves; leaf split copies the middle key up, inner split pushes it up; delete borrows, then merges; sibling pointers come from the B-link tree [63].
- SQLite uses two variants: table b-trees keep all data in leaves (interior pages hold only keys and child pointers) and index b-trees; page size a power of two from 512 to 65536; one node = one page [64].
- PostgreSQL nbtree: Lehman & Yao high-concurrency B-tree with right-links and high keys; leaf items are TIDs pointing to heap tuples; deduplication for non-unique indexes [65].

**Why DBs use them:** high fanout → shallow trees → few page reads; sorted leaves + sibling links → range scans and prefix searches on composite keys (a B+tree can use a key prefix; a hash index needs the full key) [63].
**Worked example:** M = 4 (max 3 keys): insert 5, 15, 25 → leaf [5,15,25]; insert 35 → split into [5,15] and [25,35], copy 25 up into a new root. Capacity: fanout 500 and 3 levels → 500³ = 125,000,000 entries reachable in 3 page reads (illustrative fanout).
**Common mistakes:** "B stands for binary"; assuming inner separator keys must exist in the data (they can stay after deletes [62]); random UUID clustered keys splitting pages everywhere (HYPO, link to DB page).
**Senior angles:** clustered vs secondary index [63]; B+tree vs LSM for write-heavy loads (C23); concurrency via right-links [65].
**Visual idea:** B+tree with adjustable order, split/merge animation, range scan along leaf links, page-read counter.

### C17. Tries and radix (Patricia) trees

**Key facts:** R-way trie as a string symbol table; ternary search trie (TST) node count is independent of insertion order; prefix and wildcard matching; lazy vs eager delete; T9 application [53]. Patricia = compact trie in which an only-child node is merged with its parent; Morrison 1968; "radix tree" often means a binary Patricia tree; a suffix tree is a specialization [59].
**Complexity (analysis; not quoted in [53]):** search/insert O(L) for key length L, independent of n; R-way node memory (~R links) is the cost.
**Worked example:** insert "car", "cart", "cat" → trie c→a→{r(end)→t(end), t(end)}; radix: "ca" → {"r"(end) → "t"(end), "t"(end)}.
**Senior angles:** autocomplete with cached top-k per node; IP routing longest-prefix match (radix); memory vs HashMap<String, …>.
**Visual idea:** type words and watch the trie grow; "compress" toggle turns it into a radix tree.

### C18. Segment trees

**CP-style ("SegTree")**: CMU 15-451: RangeSum and point Assign in O(log n); any interval [i, j) is the union of at most 2 log2 n disjoint tree blocks; a perfect tree stored in an array with N = 2n − 1 nodes; works for any **associative** operation (sum, min, max) and needs no inverse [70].
**Geometry segment tree:** balanced BST over interval endpoints with canonical subsets; each query range splits into O(log n) canonical intervals (≤ 2 per level) [68]; stabbing query O(log n + k), O(n log n) storage [69].
**Worked example (from [70]):** a = [3,1,10,8,4,5,9,2]; RangeSum(2, 6) = 10+8+4+5 = 27; Assign(2, 0) updates the leaf and its 3 ancestors (log2 8).
**Common mistakes:** mixing the two meanings (D2); off-by-one between closed and half-open ranges; 4n recursive sizing vs 2n iterative layout.
**Senior angles:** lazy propagation for range updates (ASSUME, not sourced); Fenwick vs segment tree choice.
**Visual idea:** array at the bottom, sums above, highlight the ≤ 2 log n canonical nodes for a dragged range.

### C19. Fenwick tree / Binary Indexed Tree

**Key facts:** Fenwick (TR 88, 1993; journal version Software: Practice and Experience 24(3), 1994): a single array where each index stores a partial sum whose span follows the binary representation of the index; cost proportional to the number of 1 bits; all operations constant or logarithmic; designed for adaptive arithmetic coding [67]. Isolate the lowest set bit with `i & -i`; strip it with `i & (i - 1)` [67].
**Worked example (Fenwick's Figure 1, 1-based):** T[4] = sum of 1..4, T[6] = sum of 5..6; prefix(7) = T[7] + T[6] + T[4] (7 → 6 → 4 → 0 by stripping the lowest bit).
**Trade-offs:** less memory and code than a segment tree; range queries need an invertible operation (prefix(r) − prefix(l−1)); no range-min with point updates in the basic form (analysis).
**Visual idea:** index bits with responsibility ranges as bars; animate update (add lowest bit) and query (strip lowest bit).

### C20. N-ary (general) trees

No dedicated source fetched (ASSUME, general knowledge): a node holds a list of children, or the tree is encoded as a binary tree via left-child/right-sibling; preorder, postorder and level order generalize, inorder does not. Uses: file systems, org charts, DOM, JSON; serialize with child counts or end markers. B-trees, tries and d-ary heaps are N-ary trees. **Visual idea:** toggle between the N-ary drawing and its left-child/right-sibling binary form.

### C21. Interval trees

**Key facts:** MIT 6.851 (centered interval tree): preprocessing O(n log n), storage O(n) (each interval stored in one node), stabbing query O(log n + k); a segment tree answers the same query with O(n log n) storage [69]. CLRS augmented-BST variant with max endpoint per subtree: ASSUME, not fetched.
**Worked example:** intervals [1,5], [3,7], [6,9]; stab 4 → [1,5], [3,7]; overlap query [5,6] → all three.
**Senior angles:** calendar/meeting-room conflict detection; for non-overlapping intervals a `TreeMap<start,end>` with `floorEntry` suffices (analysis).
**Visual idea:** number line with a draggable stab point.

### C22. Suffix arrays and suffix trees (brief)

**Key facts:** suffix array = start positions of all suffixes in lexicographic order; supports binary-search substring queries; O(n log n) by sorting, O(n) via a suffix tree + DFS; Manber & Myers, SIAM J. Comput. 1993 [61]. A suffix tree is a specialization of the Patricia tree [59].
**Worked example:** "banana" → sorted suffixes a(5), ana(3), anana(1), banana(0), na(4), nana(2) → SA = [5,3,1,0,4,2]. Search "ana": binary search hits rows 1–2 → positions 3 and 1.
**Visual idea:** sorted suffix list with a binary search pointer.

### C23. LSM trees (brief; link to the Database page)

**Key facts:** O'Neil, Cheng, Gawlick, O'Neil (Acta Informatica 1996): a disk-based structure for high insert rates that defers and batches index changes, cascading them from a memory component (C0) to disk components (C1, …) through a rolling merge "reminiscent of merge sort"; maintaining a B-tree index in real time can effectively double transaction I/O; finds needing immediate response can lose efficiency, so it suits workloads where inserts outnumber finds [66].
**Trade-offs:** write amplification vs read amplification (lookups may check several components); compaction cost.
**Visual idea:** memtable filling, flushing to sorted runs, merging; a lookup checks newest to oldest.

### C24. Graph representations

**Key facts:** algs4 uses adjacency lists (a vertex-indexed array of lists), with adjacency-matrix variants available [51][50]; its Graph uses about 56 + 40V + 128E bytes [51]. Costs (analysis): matrix V² space, O(1) edge test, O(V) neighbour scan; lists V + E space, O(deg) edge test and scan; edge list E space, natural for Kruskal.
**Worked example:** 4 vertices, edges 0-1, 0-2, 1-2, 2-3 → lists {0:[1,2], 1:[0,2], 2:[0,1,3], 3:[2]}; matrix 4×4 with 8 ones.
**Senior angles:** sparse vs dense choice; `Map<Integer,List<Integer>>` vs `List<List<Integer>>` vs primitive CSR arrays for big graphs.

### C25. BFS and DFS

**Key facts:** DFS marks all vertices connected to s in time ∝ the sum of their degrees; BFS computes fewest-edge paths in unweighted graphs in time ∝ V + E [51]; both are "fundamentally digraph-processing algorithms" [50].
**Common mistakes:** marking visited on dequeue instead of enqueue (duplicates in the queue); recursion depth on large graphs.
**Visual idea:** same graph, BFS wavefront vs DFS stack, with discovery/finish times.

### C26. Topological sort

**Key facts:** exists iff the digraph is a DAG; reverse DFS postorder is a topological order; V + E [50]. The queue/indegree version (Kahn's algorithm) is algs4 creative problem 4.2.7 (`TopologicalX`) [50].
**Worked example (Kahn):** edges 5→2, 5→0, 4→0, 4→1, 2→3, 3→1; indegrees 0:2, 1:2, 2:1, 3:1, 4:0, 5:0 → queue [4,5] → order 4, 5, 2, 0, 3, 1. If fewer than V vertices are output, there is a cycle.
**Senior angles:** build systems, course schedules, bean initialization order (link to Spring page); cycle detection as a by-product.

### C27. Cycle detection

**Key facts:** undirected cycle detection by DFS in V + E [51]; directed cycle via DFS (`DirectedCycle`) [50]. Technique (analysis): directed graphs need three-state marking (unvisited / on stack / done), because a plain visited check reports false cycles on cross edges; undirected DFS must ignore the edge back to the parent; union-find detects cycles in an undirected edge stream (Kruskal). Linked-list cycles: Floyd tortoise–hare (PDF DS p7–8); the loop start is found by restarting one pointer from head; correct loop removal in B31.

### C28. Union-find (disjoint set union)

**Key facts:** quick-find, quick-union, weighted quick-union (depth ≤ lg n), then path compression → amortized cost "less than 5 for any conceivable value of n", expressed via the inverse Ackermann function; union by height as an exercise [42].
**Worked example:** 6 elements; union(0,1), union(2,3), union(1,3) → find(0) == find(2); union(4,5) → 2 components.
**Senior angles:** union by rank vs size (same bounds); Kruskal; no efficient delete (dynamic connectivity limits).
**Visual idea:** forest view where find() flattens the path.

### C29. Shortest paths: Dijkstra, Bellman-Ford, DAG, Floyd-Warshall, A*

**Key facts**
- Dijkstra: nonnegative weights; E log V with a binary heap, extra space V [43][37]. The variant that re-enqueues vertices is correct with negative edges (no negative cycles) but can take exponential time; the no-re-enqueue version "may yield incorrect results" with negative edges [43].
- DAG: relax in topological order, E + V, handles negative weights; longest paths by negation (critical path) [43].
- Bellman-Ford: works without negative cycles; E·V worst case; queue-based version typical; negative-cycle detection; arbitrage via −log(rates) [43]. Cheat sheet lists V(V + E) [37] (D3).
- Floyd-Warshall: all pairs, V³ time, V² space [37].
- A*: f(n) = g(n) + h(n); if h never overestimates the true cost, A* finds a minimal-cost path; the authors' 1972 correction says the optimality theorem did not need consistency, but consistency still means closed nodes never need re-opening [76].
- With a Fibonacci heap, Dijkstra runs in O(E + V log V) (derived from [60]).

**Worked example (negative edge):** A→B 1, A→C 2, C→B −2. Dijkstra finalizes B = 1, then C = 2; relaxing C→B gives 0 but B is already final → wrong. Bellman-Ford returns B = 0.
**Common mistakes:** Dijkstra with negative weights; no stale-entry check (`if (d > dist[v]) continue`) when using Java's PriorityQueue, which lacks decrease-key; BFS on weighted graphs.
**Senior angles:** 0-1 BFS with a deque; bidirectional search; A* with landmarks for routing (HYPO mentions).
**Visual idea:** grid pathfinder comparing BFS, Dijkstra and A* expansions, plus the negative-edge trap.

### C30. Minimum spanning trees

**Key facts:** cut property; Prim lazy E log E (space E), eager E log V with an indexed PQ (space V); Kruskal sorts edges and uses union-find, E log E; weights may be zero or negative; the MST is unique if weights are distinct; a disconnected graph gives a spanning forest [44].
**Worked example:** A-B 1, B-C 2, A-C 3, C-D 4, B-D 5 → Kruskal takes 1, 2, skips 3 (cycle), takes 4 → total 7.
**Common mistakes:** confusing an MST with a shortest-path tree; believing negative weights break MST algorithms.

### C31. Strongly connected components

**Key facts:** Kosaraju–Sharir: compute reverse postorder of G^R, then DFS on G in that order; each DFS tree is one SCC; V + E [50]. Tarjan 1972: a single DFS, time and space bounded by k1·V + k2·E + k3 (also finds biconnected components) [71]. Gabow's algorithm is also linear [37].
**Worked example:** 0→1→2→0, 2→3, 3→4→3 → SCCs {0,1,2} and {3,4}; condensation DAG {0,1,2} → {3,4}.
**Senior angles:** 2-SAT; dependency cycles between modules/services; deadlock detection in wait-for graphs.

### C32. Bipartite check

**Key facts:** DFS two-colouring in V + E; returns an odd cycle as a certificate when the graph is not bipartite [51].
**Worked example:** 4-cycle 0-1-2-3-0 → colours 0,1,0,1 → bipartite; triangle 0-1-2 → conflict → odd cycle.

### C33. Sorting algorithms and Java's Arrays.sort

**Compare counts (algs4 cheat sheet [37], plus [18][45][46][47][52])**

| Algorithm | In place | Stable | Best | Average | Worst | Notes |
|---|---|---|---|---|---|---|
| Selection | yes | no | ½n² | ½n² | ½n² | n exchanges |
| Insertion | yes | yes | n | ¼n² | ½n² | small or nearly sorted input |
| Bubble | yes | yes | n (needs early-exit flag) | ½n² | ½n² | dominated by insertion sort |
| Shell | yes | no | n log₃ n | unknown | c·n^(3/2) | subquadratic |
| Merge | no (extra ∝ n) | yes | ½n lg n | n lg n | n lg n | [45] |
| Quick | yes (log n stack whp) | no | n lg n | 2n ln n | ½n² | shuffle protects [46][47] |
| 3-way quick | yes | no | n (all equal) | — | — | entropy-optimal with duplicates [46] |
| Heap | yes | no | n | 2n lg n | 2n lg n | [52] |
| TimSort | no (≤ n/2 refs) | yes | ~n (presorted) | n lg n | n lg n | [18] |

- Lower bound: no compare-based sort can guarantee fewer than lg(n!) ~ n lg n compares [45].
- Quicksort space: Θ(log n) "with high probability"; guaranteed log n depth by recursing on the smaller subarray first (needs an explicit stack); quicksort is not stable [47].
- Java primitives: Dual-Pivot Quicksort with a heap-sort fallback at recursion depth 384, insertion sort below 44 (leftmost) / 65 (mixed) elements, run merging, counting sort for byte (> 64) and short/char (> 1750), parallel sort from 4096 elements [17][16].
- Java objects: TimSort — stable, adaptive, MIN_MERGE 32, MIN_GALLOP 7, binary insertion sort for short runs, throws "Comparison method violates its general contract!" for inconsistent comparators; stack-invariant fix after Auger et al. (2015) [18]. `Collections.sort` → `List.sort` → stable [27].

**Worked example (stability):** sort [(Bob, IT), (Ann, HR), (Cid, IT), (Dee, HR)] by dept with a stable sort → Ann, Dee, Bob, Cid (relative order kept); an unstable sort may output Cid before Bob.
**Common mistakes:** "quicksort is always O(n log n)" or "always O(n²)"; comparator `(a, b) -> a - b` overflow (use `Integer.compare`; ASSUME standard pitfall); non-transitive comparators → TimSort IAE.
**Senior angles:** primitives use an unstable sort because stability is invisible for them, objects need stability; adversarial inputs are neutralized by the heap-sort fallback [17]; TimSort's Python heritage [18].
**Visual idea:** sorting race with presets (random / sorted / reversed / many duplicates), compare and swap counters, quicksort recursion-depth meter.

### C34. Binary search

**Key facts:** precondition: sorted array; JDK returns `-(insertion point) - 1` when absent, so the result is ≥ 0 iff found; no guarantee which duplicate is returned [15][16]; midpoint `(low + high) >>> 1` [16]. Bloch (2006): `(low + high) / 2` overflow was in Programming Pearls and in `java.util.Arrays` for about nine years; appears around 2^30 elements; fixes `low + ((high - low) / 2)` or `(low + high) >>> 1` [36].
**Worked example:** low = 1,500,000,000, high = 2,000,000,000 → the int sum wraps to −794,967,296 → /2 = −397,483,648 (AIOOBE); `>>> 1` gives 1,750,000,000.
**Senior angles:** lower_bound/upper_bound variants; binary search on the answer (egg drop via the binomial sum, capacity planning); write the loop invariant first.
**Visual idea:** l/m/r stepper with an "int overflow" toggle.

### C35. Egg drop DP

**Key facts:** k eggs, n floors; minimize worst-case drops. The maximum number of floors testable with T trials and K eggs is E(T,K) = Σ_{i=1..K} C(T,i) (Boardman 2004, "egg-drop numbers"); if K ≥ T this equals 2^T − 1; the standard DP is O(K·N²), O(K·N) with monotonicity, and the binomial sum + binary search gives O(K log N) [72].
**Recurrences (analysis):** minimax DP D(e, f) = 1 + min over 1 ≤ x ≤ f of max(D(e−1, x−1), D(e, f−x)); capacity form F(t, e) = F(t−1, e−1) + F(t−1, e) + 1 (egg breaks → floors below; survives → floors above; plus the floor tested). Both agree with the binomial sum (F(t,1) = t, F(t,2) = t + t(t−1)/2).
**Worked example:** 2 eggs, 100 floors → smallest t with t + t(t−1)/2 ≥ 100 is 14 (105); first-egg floors 14, 27, 39, 50, 60, 69, 77, 84, 90, 95, 99, 100 — matches the PDF image.
**Common mistakes:** exponential naive recursion (the PDF version); floors vs thresholds off-by-one; returning a floor instead of a drop count.
**Visual idea:** DP table filling; a 2-egg game where the user picks floors against an adversary.

### C36. Code-PDF array/collection problems in this cluster

- **Two Sum:** one pass with `Map<value,index>`: if `target − a[i]` was seen, return the pair; else store a[i] → O(n) time and space.
- **Three Sum:** sort, then for each i run two pointers l = i+1, r = n−1, skipping duplicates → O(n²) time. For index-returning output, a per-i HashMap over j > i. algs4 ThreeSumFast is n² log n (sort + binary search) [49]. Regression cases from Phase 1: `{1,2,3}` target 6 → (0,1,2); `{5,1,3,9}` target 5 → none.
- **HashSet key mutation (Code p32–33):** the Set contract leaves behaviour unspecified [14]; Phase 1 RUN showed that after mutation `remove(st1)` removed a different element. REC: teach immutable keys / records.
- **Visual idea:** bucket view before and after mutating a key's id.

---

## D. Conflicts (between sources or with the PDF)

| # | Topic | View 1 | View 2 | Trusted & why |
|---|---|---|---|---|
| D1 | "Fail-safe" iterators | Blogs and interviews: fail-fast vs fail-safe | Javadoc: fail-fast (java.util), **weakly consistent** (j.u.concurrent), **snapshot** (CopyOnWrite) [22][23] | Javadoc (primary). Teach the official terms; mention "fail-safe" as interview slang. |
| D2 | Meaning of "segment tree" | Competitive programming: array tree for range sum/min with point updates, O(n) space [70] | Computational geometry: BST over interval endpoints for stabbing queries, O(n log n) space [68][69] | Both valid; CMU 15-451 notes the name clash and calls the first "SegTree" [70]. The page must disambiguate. |
| D3 | Bellman-Ford time | E·V worst case [43] | V(V + E) [37] | Same authors; both are O(V·E) once E ≥ V. Teach O(V·E). |
| D4 | Bubble sort best case | algs4: n [37] (assumes early exit) | PDF code: no flag → always ½n² | Both right for their code; show the flag. |
| D5 | Quicksort space | PDF: O(n) | log n whp, guaranteed log n with smaller-first recursion [47]; algs4 page only says "small auxiliary stack" [46] | Princeton slides (more specific). O(n) is the naive worst case. |
| D6 | Height/diameter units | PDF: nodes (leaf height 1) | Most interview sites: edges (LeetCode 543 not fetchable) | Unresolved by a primary source; teach both with a toggle (E3). |
| D7 | Treeify wording | Common phrasing: "a bucket with more than 8 entries becomes a tree" | Code: treeify when appending to a bin already holding ≥ 8 (the 9th node) **and** table ≥ 64, else resize; untreeify ≤ 6 only during resize split; removal uses a structural test (2–6 nodes) [1] | Source code (primary). |
| D8 | ArrayDeque default capacity | PDF / JDK 8: 16, power of two [32] | JDK 9 and 11: `Object[16]` (one slot always null) [33][34]; JDK 17+: `Object[16 + 1]` holds 16 [35][3] | Source at release tags. Teach current, flag history. |
| D9 | A* optimality condition | Original claim (as restated in the correction): optimality needs consistency | 1972 correction: the optimality proof did not need consistency; consistency still avoids re-opening closed nodes [76] | The authors' own correction. 1968 paper not retrieved. |
| D10 | Suffix array date | Often cited as Manber & Myers 1990 (SODA) | NIST cites SIAM J. Comput. 1993 [61] | Probably conference vs journal versions (ASSUME); only 1993 confirmed. |
| D11 | Fenwick tree origin | Fenwick 1994 [67] | Search snippet (Wikipedia): Ryabko 1989 | Cite Fenwick; note Ryabko as unverified (E8). |
| D12 | 3-sum brute-force cost | Phase 1 note: ~n³/6 | algs4: ~n³/2 array accesses [49] | Consistent: n³/6 triples × ~3 array accesses each. |
| D13 | Red-black height | NIST: ≤ 2 log2(n+1) [57] | algs4 LLRB: ≤ 2 lg n [41] | Same bound, different rounding. |
| D14 | HashMap worst case | Blogs: "O(log n) worst case since Java 8" | JEP 180 summary: O(n) → O(log n) [31]; javadoc: Comparable keys only "may" help [25]; equal-hash non-Comparable keys can still degrade (E4) | Source + javadoc: say "O(log n) when colliding keys are Comparable". |
| D15 | PDF self-contradiction | DS p1: Vector doubles | DS p10 VectorDemo: 1.5x | JDK source [6]: doubles. |

---

## E. Uncertain items

- **E1 (UNCERTAIN)** JDK 25 as current LTS and 29 as next LTS (Sep 2027): taken from search snippets of Oracle roadmap mirrors; the page itself returned 403. JDK 27 GA (15 Sep 2026, non-LTS) is confirmed by InfoQ [74].
- **E2 (UNCERTAIN)** Exact release where ArrayDeque's no-arg constructor changed from `Object[16]` to `Object[16 + 1]`: after jdk-11+28 and by jdk-17+35 (not bisected).
- **E3 (UNCERTAIN)** LeetCode 543 counting edges: page 403; from general knowledge.
- **E4 (HYPO)** Lookups in a tree bin of many equal-hash, non-Comparable keys may search both subtrees (O(n) worst). From memory of `TreeNode.find`; not re-fetched.
- **E5 (ASSUME)** Facts read on master (JDK 28 development line) also hold for JDK 25–27. Checked for HashMap constants at `jdk-25-ga` [1b] only. InfoQ reports no collection JEPs in JDK 27; JDK 26 not checked.
- **E6 (ASSUME)** Red-black invariant list, AVL vs RB rebalancing costs, N-ary tree content, augmented-BST interval tree, Morris traversal, lazy propagation, treap split/merge, linear-time suffix-tree construction (Weiner / McCreight / Ukkonen): textbook knowledge, no source fetched.
- **E7 (ASSUME)** Original papers not retrieved: Dijkstra 1959, Kruskal 1956, Prim 1957, Floyd 1962, Kahn 1962, Bayer & McCreight 1972, Hart–Nilsson–Raphael 1968 (only the 1972 correction), Boardman 2004. Attributions rely on secondary citations ([62], [72], [76], NIST).
- **E8 (UNCERTAIN)** Ryabko 1989 as earlier inventor of the Fenwick tree (Wikipedia snippet only).
- **E9 (UNCERTAIN)** Egg-drop bounds beyond O(K·N²) come from a 2026 arXiv preprint [72] (not peer-reviewed). The binomial formula is classical and was re-checked by arithmetic.
- **E10 (HYPO)** Performance statements tagged HYPO in C (ArrayList vs LinkedList locality, binary vs Fibonacci heap in practice, why Java chose RB over AVL) need measurement or a primary source before being stated as fact.
- **E11 (ASSUME)** `Stream.toList()` (Java 16), Queue method-pair semantics, `Arrays.asList` behaviour, `List.copyOf` being a copy rather than a view, NavigableMap inclusive defaults: standard javadoc knowledge, not re-fetched.
- **E12 (UNCERTAIN)** Integer boxing of values > 127: the JLS gives no guarantee either way [29]; the JVM option to enlarge the cache is from memory, not verified.

---

## F. Sources

All retrieved **2026-12-02**. Nothing new was fetched after the resume on 2026-12-03.

| # | Title | Publisher | URL | Type |
|---|---|---|---|---|
| 1 | HashMap.java (master) | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/HashMap.java | primary |
| 1b | HashMap.java (tag jdk-25-ga) | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/jdk-25-ga/src/java.base/share/classes/java/util/HashMap.java | primary |
| 1c | HashMap.java (jdk8u) | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk8u/master/jdk/src/share/classes/java/util/HashMap.java | primary |
| 2 | ArrayList.java | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/ArrayList.java | primary |
| 3 | ArrayDeque.java (master) | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/ArrayDeque.java | primary |
| 4 | PriorityQueue.java | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/PriorityQueue.java | primary |
| 5 | ArraysSupport.java | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/jdk/internal/util/ArraysSupport.java | primary |
| 6 | Vector.java | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/Vector.java | primary |
| 7 | LinkedHashMap.java | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/LinkedHashMap.java | primary |
| 8 | TreeMap.java | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/TreeMap.java | primary |
| 9 | HashSet.java | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/HashSet.java | primary |
| 10 | LinkedList.java | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/LinkedList.java | primary |
| 11 | SequencedCollection (Java SE 25 API) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/SequencedCollection.html | official |
| 12 | SequencedMap (Java SE 25 API) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/SequencedMap.html | official |
| 13 | List (Java SE 25 API) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/List.html | official |
| 14 | Set (Java SE 25 API) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Set.html | official |
| 15 | Arrays (Java SE 25 API; first 100k chars) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Arrays.html | official |
| 16 | Arrays.java | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/Arrays.java | primary |
| 17 | DualPivotQuicksort.java | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/DualPivotQuicksort.java | primary |
| 18 | TimSort.java | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/TimSort.java | primary |
| 19 | WeakHashMap (Java SE 25 API) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/WeakHashMap.html | official |
| 20 | EnumMap.java | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/EnumMap.java | primary |
| 21 | IdentityHashMap.java | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/IdentityHashMap.java | primary |
| 22 | java.util.concurrent package summary (SE 25) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html | official |
| 23 | CopyOnWriteArrayList (SE 25) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/CopyOnWriteArrayList.html | official |
| 24 | ConcurrentHashMap.java | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java | primary |
| 25 | HashMap (Java SE 25 API) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashMap.html | official |
| 26 | Stack (Java SE 25 API) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Stack.html | official |
| 27 | Collections (Java SE 25 API) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Collections.html | official |
| 28 | Math (Java SE 25 API) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Math.html | official |
| 29 | JLS SE 25 ch. 5 (§5.1.7 Boxing Conversion) | Oracle | https://docs.oracle.com/javase/specs/jls/se25/html/jls-5.html | official |
| 30 | JLS SE 25 ch. 3 (§3.10.1 Integer Literals) | Oracle | https://docs.oracle.com/javase/specs/jls/se25/html/jls-3.html | official |
| 31 | Collections Framework Enhancements in Java SE 8 | Oracle | https://docs.oracle.com/javase/8/docs/technotes/guides/collections/changes8.html | official |
| 32 | ArrayDeque.java (jdk8u) | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk8u/master/jdk/src/share/classes/java/util/ArrayDeque.java | primary |
| 33 | ArrayDeque.java (tag jdk-9+181) | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/jdk-9+181/jdk/src/java.base/share/classes/java/util/ArrayDeque.java | primary |
| 34 | ArrayDeque.java (tag jdk-11+28) | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/jdk-11+28/src/java.base/share/classes/java/util/ArrayDeque.java | primary |
| 35 | ArrayDeque.java (tag jdk-17+35) | OpenJDK | https://raw.githubusercontent.com/openjdk/jdk/jdk-17+35/src/java.base/share/classes/java/util/ArrayDeque.java | primary |
| 36 | J. Bloch, "Extra, Extra – Read All About It: Nearly All Binary Searches and Mergesorts are Broken" (2006) | Google Research blog | https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/ | primary (bug author) |
| 37 | Algorithms 4e: Algorithms and Data Structures Cheatsheet | Sedgewick & Wayne, Princeton | https://algs4.cs.princeton.edu/cheatsheet/ | book |
| 38 | LinkedHashSet (Java SE 25 API) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/LinkedHashSet.html | official |
| 39 | TreeSet (Java SE 25 API) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/TreeSet.html | official |
| 40 | HashSet (Java SE 25 API) | Oracle | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashSet.html | official |
| 41 | Algorithms 4e §3.3 Balanced Search Trees | Sedgewick & Wayne | https://algs4.cs.princeton.edu/33balanced/ | book |
| 42 | Algorithms 4e §1.5 Case Study: Union-Find | Sedgewick & Wayne | https://algs4.cs.princeton.edu/15uf/ | book |
| 43 | Algorithms 4e §4.4 Shortest Paths | Sedgewick & Wayne | https://algs4.cs.princeton.edu/44sp/ | book |
| 44 | Algorithms 4e §4.3 Minimum Spanning Trees | Sedgewick & Wayne | https://algs4.cs.princeton.edu/43mst/ | book |
| 45 | Algorithms 4e §2.2 Mergesort | Sedgewick & Wayne | https://algs4.cs.princeton.edu/22mergesort/ | book |
| 46 | Algorithms 4e §2.3 Quicksort | Sedgewick & Wayne | https://algs4.cs.princeton.edu/23quicksort/ | book |
| 47 | COS 226 lecture slides "Quicksort" (Fall 2021) | Princeton University | https://www.cs.princeton.edu/courses/archive/fall21/cos226/lectures/23Quicksort.pdf | course (book authors) |
| 48 | Algorithms 4e §3.2 Binary Search Trees | Sedgewick & Wayne | https://algs4.cs.princeton.edu/32bst/ | book |
| 49 | Algorithms 4e §1.4 Analysis of Algorithms | Sedgewick & Wayne | https://algs4.cs.princeton.edu/14analysis/ | book |
| 50 | Algorithms 4e §4.2 Directed Graphs | Sedgewick & Wayne | https://algs4.cs.princeton.edu/42digraph/ | book |
| 51 | Algorithms 4e §4.1 Undirected Graphs | Sedgewick & Wayne | https://algs4.cs.princeton.edu/41graph/ | book |
| 52 | Algorithms 4e §2.4 Priority Queues | Sedgewick & Wayne | https://algs4.cs.princeton.edu/24pq/ | book |
| 53 | Algorithms 4e §5.2 Tries | Sedgewick & Wayne | https://algs4.cs.princeton.edu/52trie/ | book |
| 54 | Dictionary of Algorithms and Data Structures: AVL tree | NIST | https://xlinux.nist.gov/dads/HTML/avltree.html | official reference |
| 55 | DADS: splay tree | NIST | https://xlinux.nist.gov/dads/HTML/splaytree.html | official reference |
| 56 | DADS: treap | NIST | https://xlinux.nist.gov/dads/HTML/treap.html | official reference |
| 57 | DADS: red-black tree | NIST | https://xlinux.nist.gov/dads/HTML/redblack.html | official reference |
| 58 | DADS: B+-tree | NIST | https://xlinux.nist.gov/dads/HTML/bplustree.html | official reference |
| 59 | DADS: Patricia tree | NIST | https://xlinux.nist.gov/dads/HTML/patriciatree.html | official reference |
| 60 | DADS: Fibonacci heap | NIST | https://xlinux.nist.gov/dads/HTML/fibonacciHeap.html | official reference |
| 61 | DADS: suffix array | NIST | https://xlinux.nist.gov/dads/HTML/suffixarray.html | official reference |
| 62 | D. Comer, "The Ubiquitous B-Tree", ACM Computing Surveys 11(2), 1979 (course copy) | ACM / Univ. of Utah | https://users.cs.utah.edu/~pandey/courses/cs6530/fall24/papers/trees/p121-comer.pdf | paper |
| 63 | 15-445/645 Lecture #07: Tree Indexes, notes (Fall 2021) | Carnegie Mellon University | https://15445.courses.cs.cmu.edu/fall2021/notes/07-trees.pdf | course notes |
| 64 | Database File Format | SQLite | https://www.sqlite.org/fileformat2.html | primary |
| 65 | src/backend/access/nbtree/README | PostgreSQL | https://raw.githubusercontent.com/postgres/postgres/master/src/backend/access/nbtree/README | primary |
| 66 | P. O'Neil, E. Cheng, D. Gawlick, E. O'Neil, "The Log-Structured Merge-Tree (LSM-Tree)", Acta Informatica 33, 1996 (author copy) | UMass Boston | https://www.cs.umb.edu/~poneil/lsmtree.pdf | paper |
| 67 | P. Fenwick, "A New Data Structure for Cumulative Probability Tables", TR 88, 1993 (precursor of SP&E 24(3), 1994) | Univ. of Auckland | https://www.cs.auckland.ac.nz/~peter-f/FTPfiles/TechRep88.pdf | paper |
| 68 | J. Erickson, Lecture 10: Range Trees and Segment Trees (Sp'24) | UIUC | https://jeffe.cs.illinois.edu/teaching/225H/notes/range-segment.pdf | course notes |
| 69 | 6.851 Advanced Data Structures, Spring 2010, scribe notes lecture 4 | MIT | https://courses.csail.mit.edu/6.851/spring10/scribe/lec04.pdf | course notes |
| 70 | 15-451 Range query data structures, lecture 6 (Fall 2025) | Carnegie Mellon University | https://www.cs.cmu.edu/~15451-f25/lectures/lecture06.pdf | course notes |
| 71 | R. Tarjan, "Depth-First Search and Linear Graph Algorithms", SIAM J. Comput. 1(2), 1972 (CMU copy) | SIAM | https://www.cs.cmu.edu/~cdm/resources/Tarjan1972-sccs.pdf | paper |
| 72 | K. Papadopoulos, "An O(log N) Time Algorithm for the Generalized Egg Dropping Problem", arXiv:2602.22870v2 | arXiv | https://arxiv.org/html/2602.22870v2 | paper (preprint; secondary for the classical formula) |
| 73 | D. Sleator, R. Tarjan, "Self-Adjusting Binary Search Trees", JACM 32(3), 1985 (author copy) | CMU | https://www.cs.cmu.edu/~sleator/papers/self-adjusting.pdf | paper |
| 74 | "Java 27 Released" (16 Sep 2026) | InfoQ | https://infoq.com/news/2026/09/java27-released | secondary (news) |
| 75 | Oracle Java SE Support Roadmap (search-result snippets only; page 403) | Oracle | https://www.oracle.com/java/technologies/java-se-support-roadmap.html | official (not fetched) |
| 76 | P. Hart, N. Nilsson, B. Raphael, "Correction to 'A Formal Basis for the Heuristic Determination of Minimum Cost Paths'", SIGART Newsletter, 1972 (course copy) | Univ. of South Carolina | https://www.cse.sc.edu/~mgv/csce580f12/astarHNR1972.pdf | paper |
| 77 | 6.006 Recitation 4 (Spring 2011): AVL trees | MIT | https://courses.csail.mit.edu/6.006/spring11/rec/rec04.pdf | course notes |
| 78 | D. Mount, CMSC 420 Lecture 5: AVL Trees (Fall 2020) | Univ. of Maryland | https://www.cs.umd.edu/class/fall2020/cmsc420-0201/Lects/lect05-avl.pdf | course notes |

---

## G. Fetch failures

| # | URL / item | Error | Recovery |
|---|---|---|---|
| G1 | https://raw.githubusercontent.com/openjdk/jdk/master/src/jdk.internal/share/classes/jdk/internal/util/ArraysSupport.java | HTTP 404 (wrong module path) | Correct path under java.base → [5] |
| G2 | https://openjdk.org/jeps/431 | HTTP 403 | SE 25 javadoc [11][12] |
| G3 | https://openjdk.java.net/jeps/431 | HTTP 403 | as G2 |
| G4 | https://openjdk.org/jeps/180 | Not fetched (openjdk.org returned 403 for every page tried: G2, G18); search summary only | Oracle JDK 8 changes page [31] + source [1] |
| G5 | https://algs4.cs.princeton.edu/62btree/ | Page fetched but empty ("under major construction") | Comer [62], CMU [63], SQLite [64], PostgreSQL [65] |
| G6 | https://xlinux.nist.gov/dads/HTML/binaryIndexedTree.html | HTTP 404 | Fenwick TR [67] |
| G7 | https://xlinux.nist.gov/dads/HTML/segmentTree.html | HTTP 404 | [68][69][70] |
| G8 | https://xlinux.nist.gov/dads/HTML/intervalTree.html | HTTP 404 | [69] |
| G9 | https://www.ics.uci.edu/~goodrich/teach/geom/notes/Windowing.pdf | HTTP 403 | [69] |
| G10 | PDFs [47] [62] [63] [66] [67] [68] [69] [70] [71] [73] [76] [77] [78] | WebFetch returned undecodable binary (FlateDecode/CCITT streams) | Saved binaries extracted locally with `pdftotext`; all yielded usable text (Princeton slides with an 'Adobe-Japan1' warning) |
| G11 | Read tool on the Comer PDF | "pdftoppm is not installed" | `pdftotext` (G10) |
| G12 | https://www.cse.sc.edu/~mgv/csce580f12/astarHNR1972.pdf | Contains the 1972 **correction**, not the 1968 paper | Cited as [76]; 1968 paper not retrieved (E7) |
| G13 | https://leetcode.com/problems/diameter-of-binary-tree/description/ | HTTP 403 | None (E3) |
| G14 | https://leetcode.com/problems/super-egg-drop/description/ | HTTP 403 | arXiv [72] + arithmetic |
| G15 | https://www.oracle.com/java/technologies/java-se-support-roadmap.html | HTTP 403 | Search snippets [75] (E1) |
| G16 | https://www.oracle.com/au/java/technologies/java-se-support-roadmap.html | HTTP 403 | as G15 |
| G17 | https://www.oracle.com/news/announcement/oracle-releases-java-27-2026-09-15/ | HTTP 403 | InfoQ [74] |
| G18 | https://openjdk.org/projects/jdk/27/ | HTTP 403 | InfoQ [74] |
| G19 | https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Arrays.html | Truncated at 100k of 412k chars; sort(Object[]) and binarySearch sections unread | Read from source [16] |
| G20 | Web search for Sedgewick 1978 "Implementing Quicksort Programs" | Paper not found | Princeton slides [47] |


