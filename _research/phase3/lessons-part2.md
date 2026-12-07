# Lesson details — M4–M5

Phase 3 design only. Nothing here has been built or newly researched. This file applies the lesson schema in DESIGN.md §4, the widget catalogue in §5 and the practice standard in OUTLINE.md (6–10 quiz items, 6–12 flashcards, 1–3 exercises).

**Citation shorthand**
- `[R:ctg §Cn]` = `phase2/collections-trees-graphs.md` section Cn. `[R:ctg Bn]` = verdict row Bn in the same file. `[R:jvm §Cn / A / Bn]` = `phase2/java-lang-jvm.md`. `[R:db §Cn]` = `phase2/databases-sql.md`. `[R:conc …]` = `phase2/java-concurrency.md`. `[R:spring-security-cloud …]` = `phase2/spring-security-cloud-observability.md`. JVM verdict rows have no IDs, so they are cited by PDF page, e.g. `B (p52)`.
- `[PDF DS p.]` = Data_Structures_29Dec25.pdf. `[PDF Code p.]` = Code_29Dec25.pdf. `[PDF Java p.]` = Java_29Dec25.pdf. Bug IDs (Q-F*, B*, F*, O*) refer to the `phase1/*.md` inventories.
- Ideas marked **(to research)** have no Phase 2 source. They must be researched just in time in Phase 4, under the Phase 2 rules, before the lesson is written.

**Conventions for this module pair**
- Current versions: Java 25 LTS, JDK 27 latest GA. "Legacy" means behaviour from before the version that is named.
- Tree height and diameter are taught in **edges**, with a nodes/edges toggle wherever a PDF value is shown. The PDF counts nodes. The convention is unresolved by any primary source [R:ctg D6].
- W4 AlgoViz traces are precomputed JSON step lists: `{state, highlight, caption, counters}`. Every worked example below is written to be one of those traces.

---

## M4 Data structures & algorithms

### 4.1 Complexity analysis: Big-O/Θ/Ω, amortized cost, space, recursion trees · C · ~25 min
- **Prereqs:** 3.1
- **Objectives:** Classify code fragments by growth rate. Distinguish O, Θ and Ω, and worst, average and amortized cost. Derive the cost of a recurrence from its recursion tree. State the space cost, including the recursion stack.
- **Key ideas:**
  - Big-O is an upper bound and Θ is a tight bound. "HashMap is O(1)" really means O(1) *expected*, under good hash dispersion [R:ctg §C1, D14].
  - Amortized cost: an append to a resizing array is amortized O(1), because N appends cost ∝ N in total. A single resize is still O(n), which matters for tail latency [R:ctg §C2] **(to research: the formal potential and accounting methods, CLRS ch. 16 / 6.006)**.
  - Recursion trees: merge sort's T(n) = 2T(n/2) + n gives lg n levels × n per level [R:ctg B38].
  - Space includes the call stack: recursive DFS needs O(h) extra space [R:ctg B25].
  - Constants and memory layout matter in practice. Anything about cache locality is HYPO until measured (link to 5.8) [R:ctg §C1].
- **Worked example:** 50 appends to `new ArrayList<>()`. Capacity goes 0 → 10 → 15 → 22 → 33 → 49 → 73. Resizes copy 10 + 15 + 22 + 33 + 49 = 129 elements. With 50 writes that makes 179 element moves, about 3.6 per add, so the cost is constant per add, not O(n).
- **Interactive:** W5 Calculator "growth explorer". Input n and an operation rate (default 10⁸ ops/s). It outputs times for log n, n, n log n, n², 2ⁿ, flags anything over 1 s, and shows the working. Secondary: a W4 recursion-tree trace showing naive fib(5) (15 calls) beside merge sort with n = 8 (3 levels × 8).
- **Common mistakes:** Quoting "O(1)" for HashMap without "expected" [PDF DS p13, p15; R:ctg B16]. Annotating merge sort's `divide` as O(log n): log n is the recursion depth, not the cost of `divide` [PDF Code p21, F2]. Ignoring stack space.
- **Go deeper:** The Master theorem. The potential method. Why amortized O(1) does not mean bounded latency.
- **Interview angle:** "ArrayList add is O(1)? Defend it, then give the case where it hurts a p99 SLO."
- **Practice set:** Quiz (8): classify 4 loops (including the nested `j = i` triangle loop), amortized vs average, a recursion-tree item, and a scenario item (a 10⁶-element input with an O(n²) loop: is it fine?). Exercise "Count the copies": the 1.5× vs 2× totals for 1,000 appends. Flashcards: notation, the common recurrences, the cost ladder.
- **Sources:** PDF DS p13, 15, 18; PDF Code p19–22. R:ctg §C1, §C2, B38. NEW research needed: **yes** (amortized analysis).

### 4.2 Array & string patterns: two pointers, sliding window, prefix sums, hashing · C · ~35 min
- **Prereqs:** 4.1, 3.3
- **Objectives:** Choose a pattern from the problem's signals. Implement Two Sum in one pass. Implement the sorted two-pointer Three Sum. Count subarrays with sum k using prefix sums and a frequency map.
- **Key ideas:**
  - Two Sum: one pass with `Map<value,index>`, O(n) time and space [R:ctg §C36, B43].
  - Three Sum: sort, then two pointers for each i, skipping duplicates, O(n²). The PDF version is wrong [R:ctg B42].
  - Prefix-sum identity: `count += freq[sum − k]` [PDF Code p27].
  - Sliding window for "longest/shortest substring with property P". Rotation by three reversals is O(n), against the PDF's O(n·k) [PDF Code p23–24, B20].
  - Expand-around-centre palindromes: track indices, not substrings. Creating a substring per step makes it O(n³) [PDF Code p4–5, B28].
- **Worked example:** nums = [3,4,7,2,−3,1,4,2], k = 7. The prefix sums are 0,3,7,14,16,13,14,18,20. Matches occur at sum 7 (needs 0), 14 at index 3 (needs 7), 14 at index 6 (needs 7) and 20 (needs 13). **Answer 4.**
- **Interactive:** W4 array trace for the prefix sum, with a live frequency-map panel and matched subarrays highlighted. W6 CodeCompare "PDF Three Sum": run `{1,2,3}` with target 6 (PDF gives `[]`, expected (0,1,2)) and `{5,1,3,9}` with target 5 (PDF gives `[1,1,2]`, reusing index 1). Then reveal the sorted two-pointer fix.
- **Common mistakes:** The Three Sum loop bound `j < arr.length−1` plus a shared HashSet [PDF Code p19, B1]. Relying on HashSet order when removing duplicates [PDF Code p24–25, B14]. Max profit storing every pair diff (O(n²) memory) and throwing on falling prices [PDF Code p6, B5].
- **Go deeper:** Boyer–Moore majority vote for the ⌊n/3⌋ problem [PDF Code p25]. Monotonic-deque window maximum (link 4.4).
- **Interview angle:** "Three Sum must return indices, not values. What changes?" (A per-i `HashMap` over j > i.)
- **Practice set:** Quiz (8): pattern recognition from 4 problem statements, the complexity of the PDF rotation vs reversal, a scenario item (a duplicates-in-output bug report). Exercises: Three Sum regression cases (expected (0,1,2) and none); a longest substring without repeats on "abcabcbb" → 3. Flashcards: pattern ↔ signal.
- **Sources:** PDF Code p1–7, 19, 23–27. R:ctg §C36, B42, B43, B49. NEW: no.

### 4.3 Linked lists: reverse, Floyd cycle detection & removal, middle, Nth from end, palindrome · C · ~30 min
- **Prereqs:** 4.1, 3.2
- **Objectives:** Reverse a list iteratively. Detect a cycle, measure it and find its start with Floyd's algorithm. Remove the cycle correctly. Delete the Nth node from the end in one pass. Check a palindrome without corrupting the list.
- **Key ideas:**
  - Tortoise and hare: the pointers meet inside the cycle. Reset one pointer to the head, step both by 1, and they meet at the cycle start [PDF DS p7–8; R:ctg §C27].
  - Correct removal nulls the `next` of the **last cycle node**, not of the start node [R:ctg B31].
  - Nth from end: a gap of n between two pointers, one pass [PDF DS p8–9, Q-F18].
  - Palindrome: reverse the second half, compare, then **restore** it [Q-F19].
  - java.util.LinkedList is doubly linked. The PDF's custom class is singly linked and shadows the JDK name [R:ctg B2; Q-T9].
- **Worked example:** 1→2→3→4→5→6 with 6.next = 3. Slow/fast run (2,3), (3,5), (4,3), (5,5), so they meet at 5. Cycle length: 5→6→3→4→5 is **4**. Reset slow to 1: the pairs (2,6), (3,3) give a **start of 3**. Fix: set 6.next = null. The PDF's fix, 3.next = null, leaves 1→2→3 and drops 4, 5 and 6.
- **Interactive:** W4 linked-list trace with labelled S/F pointers and a draggable "tail → node k" cycle maker. W6 CodeCompare covering `removeLoop` [PDF DS p8], `insertAt` (NPE, and the tail rejected) [Q-F15] and `deleteNthNodeFromEnd` (deletes the wrong node when n == size) [Q-F18].
- **Common mistakes:** The four bugs above. `size()` double-counting when the loop starts at the head [Q-F17].
- **Go deeper:** Why Floyd's reset works: the distance argument. Brent's algorithm. Using an IdentityHashMap visited set instead.
- **Interview angle:** "Prove that the reset finds the loop start." "Detect a cycle with O(1) memory in a stream of `next` pointers."
- **Practice set:** Quiz (8): pointer-trace items, complexity (O(n) time, O(1) space), a scenario item (a palindrome check leaves the list shorter: why?). Exercises: reverse in groups of k; one-pass Nth-from-end with expected outputs for n = 1, n = size and a single node. Flashcards: each technique as one line.
- **Sources:** PDF DS p5–9. R:ctg §C27, B2, B31. NEW: no.

### 4.4 Stacks & queues: monotonic stack, deque tricks, queue from stacks · C · ~25 min
- **Prereqs:** 4.1, 3.2
- **Objectives:** Use `ArrayDeque` as both stack and queue. Solve next-greater-element with a monotonic stack. Implement a queue with two stacks and argue amortized O(1). Explain ring-buffer wrap-around.
- **Key ideas:**
  - `Stack` extends `Vector`, and its javadoc says to prefer `Deque` [R:ctg A22, B4].
  - ArrayDeque is a circular array with no nulls and no power-of-two requirement since JDK 9. It grows by +old+2 below 64 slots, then by 50% [R:ctg A6, §C3].
  - Queue methods come in two styles: throwing (`add/remove/element`) and special-value (`offer/poll/peek`) [R:ctg §C3] (ASSUME, javadoc not re-fetched).
  - Monotonic stack: each index is pushed and popped once, so it runs in O(n) **(to research: canonical source, e.g. algs4 / 6.006 problem sets)**.
  - Two-stack queue: move elements from in to out only when out is empty, so each element moves once **(to research)**.
- **Worked example:** Next greater element of [2,1,2,4,3]. At i=2, pop index 1 (value 1 → 2). At i=3, pop index 2 (→ 4) and index 0 (→ 4). Indices 3 and 4 stay on the stack, so they get −1. **Result [4,2,4,−1,−1].**
- **Interactive:** W4 array and stack trace for the example. Secondary: a W3 ring-buffer view of 17 slots with head = 15. `addLast` ×4 lands in slots 15, 16, 0 and 1 [R:ctg §C3].
- **Common mistakes:** `peek()` throwing an NPE on an empty stack, inconsistent with `pop()` [PDF DS p12, Q-F22]. Inserting null into an ArrayDeque. Treating capacity as a power of two [PDF DS p2; R:ctg B6].
- **Legacy callout:** `Stack`/`Vector` (synchronized, legacy) → `ArrayDeque`. Before JDK 9, ArrayDeque used a power-of-two array and a bitmask [R:ctg A7].
- **Go deeper:** A min-stack in O(1). Sliding-window maximum with a deque. Bounded `BlockingQueue` (link 6.6).
- **Interview angle:** "Why is ArrayDeque faster than LinkedList as a queue?" (No node allocation, contiguous memory [R:ctg §C3].)
- **Practice set:** Quiz (7): API pairs, amortized analysis of the two-stack queue, ring-buffer index after wrap-around, a scenario item (a parser using `Stack` under load). Exercises: valid parentheses; daily temperatures on [73,74,75,71,69,72,76,73] → [1,1,4,2,1,1,0,0]. Flashcards: API pairs and the patterns.
- **Sources:** PDF DS p1–2, 12–13. R:ctg §C3, A6, A7, A22. NEW research needed: **yes** (monotonic stack, two-stack queue).

### 4.5 Sorting: comparison sorts, stability, lower bound, counting/radix, Java's `Arrays.sort` · C · ~40 min
- **Prereqs:** 4.1, 1.4
- **Objectives:** Trace insertion sort, merge sort and quicksort (Lomuto). State best, average and worst time and space for each. Explain stability and why Java uses different algorithms for primitives and objects. Apply the n lg n lower bound and say when counting or radix sort beats it.
- **Key ideas:**
  - Quicksort averages ~2n ln n compares and is ½n² in the worst case. Its stack is O(log n) with high probability, guaranteed only when recursing on the smaller part first. It is not stable [R:ctg B37, §C33].
  - Merge sort is n lg n with extra space ∝ n and is stable. Insertion sort is n in the best case. Bubble sort is n in the best case only with an early-exit flag [R:ctg D4].
  - Lower bound: lg(n!) ~ n lg n compares for any comparison sort [R:ctg §C33].
  - `Arrays.sort(int[])`: Dual-Pivot Quicksort with insertion sort for small parts, run merging, and a heap-sort fallback at recursion depth 384, so it is O(n log n) on all inputs. Counting sort is used for byte, short and char [R:ctg A16].
  - Objects (`Arrays.sort(Object[])`, `List.sort`): stable TimSort. It throws "Comparison method violates its general contract!" for inconsistent comparators [R:ctg A17].
  - Counting and radix sort need bounded keys **(to research: algs4 5.1 LSD/MSD)**.
- **Worked example:** Lomuto partition of [4,7,2,6,5] with pivot 5. Index j=0 keeps 4; j=2 swaps 2 to index 1 → [4,2,7,6,5]. The final swap places the pivot: [4,2,**5**,6,7], at pivot index 2. Stability check: sorting (Bob,IT), (Ann,HR), (Cid,IT), (Dee,HR) by department gives Ann, Dee, Bob, Cid.
- **Interactive:** W4 sorting race with random, sorted, reversed and many-duplicates presets, compare and swap counters, and a quicksort recursion-depth meter. A sorted input drives naive Lomuto to depth n. W6 CodeCompare: the PDF demo that sorts the same array three times [PDF Code p20, B26].
- **Common mistakes:** "Quicksort is O(n²) time and O(n) space", which is only the worst case [PDF Code p22, F1]. The `(a, b) -> a - b` comparator overflowing. Bubble sort without the swapped flag.
- **Legacy callout:** Object sorting once used legacy merge sort. `-Djava.util.Arrays.useLegacyMergeSort` still exists, marked "to be removed" [R:ctg A17].
- **Go deeper:** 3-way quicksort for duplicates. TimSort's galloping. `parallelSort`.
- **Interview angle:** "Why are primitives sorted unstably and objects stably?" (Stability is invisible for primitives [R:ctg §C33].) "Can an adversary force O(n²) on `Arrays.sort(int[])`?" (No: the heap-sort fallback.)
- **Practice set:** Quiz (10): a complexity table fill-in, stability, which algorithm Java uses, the lower bound, a scenario item (StackOverflowError sorting 20,000 already-sorted rows with the PDF quicksort [B15]). Exercises: a stable sort by two keys with `Comparator.comparing().thenComparing()`; a counting sort of exam scores 0–100. Flashcards: one per algorithm.
- **Sources:** PDF Code p19–22. R:ctg §C33, A16, A17, B37–B39, D4, D5. NEW: partial (radix).

### 4.6 Binary search & variants: bounds, overflow-safe mid, search on the answer · C · ~25 min
- **Prereqs:** 4.1, 4.5
- **Objectives:** Write lower-bound and upper-bound searches from a loop invariant. Explain and fix the midpoint overflow. Decode `Arrays.binarySearch`'s negative return value. Apply binary search on a monotone answer space.
- **Key ideas:**
  - `(l + r) / 2` overflows once l + r > 2³¹−1. The JDK carried this bug for about nine years. The fixes are `l + (r − l) / 2` or `(l + r) >>> 1` [R:ctg B41, §C34, A18].
  - `Arrays.binarySearch` returns `−(insertion point) − 1` when the key is absent, and makes no promise about which duplicate it finds [R:ctg §C34].
  - The precondition is a sorted array. On unsorted input the result is undefined [R:ctg B40].
  - Search on the answer: binary-search the smallest x where a monotone predicate becomes true [R:ctg §C34].
- **Worked example:** lower_bound(3) on [1,3,3,3,5,8], half-open [0,6): mid 3 → hi = 3; mid 1 → hi = 1; mid 0 → lo = 1. **Answer 1.** upper_bound → 4. `Arrays.binarySearch(a, 4)` → −5. Overflow: lo = 1,500,000,000 and hi = 2,000,000,000 sum to −794,967,296 in int arithmetic; `>>> 1` gives 1,750,000,000.
- **Interactive:** W4 l/m/r stepper with a "32-bit int" toggle that shows the wrapped sum and the resulting AIOOBE. Mode tabs: exact / lower / upper / on-answer.
- **Common mistakes:** The PDF's `(l + r) / 2`, inconsistent with its own merge sort (which uses the safe form) [PDF Code p21, p23; B15]. Infinite loops from `lo = mid` with `lo < hi`. Off-by-one between closed and half-open bounds.
- **Go deeper:** Searching a rotated sorted array. Exponential search on unbounded input. Fractional cascading (brief).
- **Interview angle:** "Ship packages within D days": weights 1..10, D = 5 → capacity **15**. "Why does the JDK use `>>> 1`?"
- **Practice set:** Quiz (8): return-value decoding, invariant choice, overflow, complexity, a scenario item (a search that works in tests and fails on a 2³⁰-element off-heap array). Exercises: first and last position of a target; integer sqrt(2³¹−1) → 46340. Flashcards: templates.
- **Sources:** PDF Code p21–23. R:ctg §C34, A18, B40, B41. NEW: no.

### 4.7 Trees I: binary trees, traversals (recursive & iterative), height/diameter, BST operations · C · ~40 min
- **Prereqs:** 4.3, 4.4
- **Objectives:** Produce all four traversals of a tree. Implement iterative inorder with a stack. Compute height and diameter in O(n). Implement BST search, insert and delete (all three cases) and validate a BST with bounds.
- **Key ideas:**
  - Traversals are O(n) time. DFS needs O(h) extra space, which is O(n) for a skewed tree; BFS uses a queue [R:ctg B25, §C10].
  - Diameter: the naive version is O(n²); returning a (height, diameter) pair in postorder makes it O(n) [R:ctg B27].
  - BST search costs O(h). Random insertion gives ~1.39 lg n compares; sorted insertion gives n [R:ctg B28, §C11].
  - Delete with two children uses Hibbard deletion (the inorder successor). Many deletes skew the tree [R:ctg B30].
  - Inorder traversal of a BST is sorted [R:ctg B29].
- **Worked example:** The PDF tree `{1,2,4,-1,-1,5,-1,-1,3,-1,6,-1,-1}` [PDF DS p19]. Pre: 1 2 4 5 3 6. In: 4 2 5 1 3 6. Post: 4 5 2 6 3 1. Levels: 1 / 2 3 / 4 5 6. Height 2 edges (3 nodes). Diameter 4 edges (5 nodes: 4-2-1-3-6). BST {8,5,3,1,4,6,10,11,14}: delete(5) → inorder 1 3 4 6 8 10 11 14 [PDF DS p25].
- **Interactive:** W4 tree builder (paste a preorder array with −1 sentinels). It animates each traversal with an output tape and a nodes/edges toggle. BST mode offers insert, search and delete with successor highlighting, plus an "insert sorted 1..7" button that shows the tree degenerating into a path (sets up 4.8).
- **Common mistakes:** `delete` with no null guard (NPE for a missing key) [PDF DS p23, Q-F29]. Ignoring the returned root [Q-F30]. A static `index` that is never reset [PDF DS p19, Q-F27]. The text saying "height" where the code computes diameter [PDF DS p18, Q-F25]. Validating a BST by checking parent-child pairs only.
- **Go deeper:** Morris traversal in O(1) space (to research). Serialize/deserialize. Lowest common ancestor. N-ary trees and the left-child/right-sibling encoding [R:ctg §C20] (ASSUME).
- **Interview angle:** "Rebuild a tree from preorder and inorder." "Why does recursion overflow on a 10⁵-node skewed tree, and what is the fix?"
- **Practice set:** Quiz (10): traversal outputs, space complexity, BST delete cases, a scenario item (a TreeMap-like class built on a plain BST slows down as IDs arrive in order). Exercises: the unimplemented "sum of nodes at level K" from PDF p18 (level 2, root = level 0, of the PDF tree → 15); isValidBST with min/max bounds. Flashcards: traversal orders and delete cases.
- **Sources:** PDF DS p18–25. R:ctg §C10, §C11, §C20, B25–B30, D6. NEW: partial (Morris, N-ary).

### 4.8 Trees II: self-balancing BSTs — AVL rotations, red-black rules (TreeMap), splay & treap · S · ~40 min
- **Prereqs:** 4.7, 3.4
- **Objectives:** Perform LL, RR, LR and RL rotations from balance factors. State the red-black invariants and the height bounds. Compare AVL, red-black, splay and treap trade-offs. Explain where the JDK uses red-black trees.
- **Key ideas:**
  - AVL trees (1962) keep sibling subtree heights within 1, giving height ≈ 1.44 lg n. An insert needs at most two rotations; a delete may need O(log n) [R:ctg §C12].
  - Red-black height is ≤ 2 log₂(n+1) [R:ctg §C13, D13]. The invariant list is ASSUME (CLRS ch. 13 not fetched) **(to research)**.
  - A left-leaning red-black tree is a 2-3 tree in disguise: there is a one-to-one correspondence [R:ctg §C13].
  - The JDK uses red-black trees in TreeMap/TreeSet (CLR rotations) and in HashMap/ConcurrentHashMap tree bins [R:ctg §C6, §C13].
  - Splay trees (Sleator & Tarjan 1985) are O(log n) **amortized**, and every read mutates the tree [R:ctg §C14]. Treaps are BST plus heap order on random priorities, giving expected O(log n) depth [R:ctg §C15].
  - Why Java chose red-black over AVL has no primary source; it is HYPO [R:ctg E10]. Present it only as "fewer rotations per update", tagged ASSUME.
- **Worked example:** Insert 10, 20, 30 into an AVL tree. Node 10 gets balance −2 (RR case), so rotate left: **20(10,30)**. Insert 25, then 27. Node 30 gets balance +2 while its left child 25 is right-heavy (LR case), so rotate left at 25, then right at 30: **20(10, 27(25,30))**.
- **Interactive:** W4 rotation animator. It shows balance factors on every node, has LL/RR/LR/RL presets, and offers a mode toggle: plain BST / AVL / LLRB (with the 2-3 tree shown beside it). Inserting 1..7 shows the heights side by side.
- **Common mistakes:** Rotating at the wrong ancestor (fix the lowest unbalanced node). Forgetting to update stored heights after a rotation. Claiming TreeSet *is* a red-black tree; it is backed by a TreeMap [PDF DS p2; R:ctg B9].
- **Go deeper:** 2-3-4 trees ↔ red-black trees. Order-statistic trees (store the subtree size). Concurrent skip lists (`ConcurrentSkipListMap`) as the lock-free alternative.
- **Interview angle:** "AVL vs red-black for a read-heavy, in-memory index?" "Why does HashMap treeify only when the table has at least 64 buckets?" (Link 3.3.)
- **Practice set:** Quiz (8): rotation identification from pictures, height bounds, an amortized vs worst-case item for splay trees, a scenario item (pick a structure for a cache with a hot-key skew). Exercise: insert 3, 1, 2 → LR case → root 2; draw each step. Flashcards: invariants and the cases.
- **Sources:** PDF DS p2, 22. R:ctg §C6, §C12–§C15, B9, D13, E6, E10. NEW research needed: **yes** (red-black invariants and the CLRS insert fix-up).

### 4.9 Trees III: B-trees & B+ trees (why databases use them), LSM trees · S · ~35 min
- **Prereqs:** 4.8
- **Objectives:** Trace B+ tree inserts with leaf splits (copy up) and inner splits (push up). Compute height from fanout. Explain why databases prefer B+ trees for indexes. Contrast B+ trees with LSM trees for write-heavy loads.
- **Key ideas:**
  - Bayer & McCreight (1972) introduced B-trees, now "de facto, the standard organization for indexes". Non-root nodes hold d to 2d keys, so the height is about log_d n [R:ctg §C16].
  - A B+ tree keeps all values in the leaves and links the leaves for range scans. "Almost every modern DBMS" with order-preserving indexes uses one [R:ctg §C16].
  - A leaf split **copies** the middle key up; an inner split **pushes** it up [R:ctg §C16].
  - In SQLite one node is one page. PostgreSQL's nbtree is a Lehman–Yao tree with right-links [R:ctg §C16].
  - Composite keys follow the leftmost-prefix rule (link 10.8) [R:db §C4].
  - LSM trees (O'Neil et al. 1996) put writes in a memtable, flush them to sorted runs and merge them later. That trades read and space amplification for write throughput. RocksDB uses Bloom filters to skip files [R:ctg §C23; R:db §C9].
- **Worked example:** Max 3 keys per node. Insert 5, 15, 25 → leaf [5,15,25]. Insert 35 → split into [5,15] | [25,35], copy 25 up, root [25]. Insert 45, then 55 → [25,35,45,55] overflows → split into [25,35] | [45,55], copy 45 up, root **[25,45]**.
- **Interactive:** W4 B+ tree trace with an adjustable order (3–6), split animation, a range scan following the leaf links, and a page-read counter. W5 Calculator: fanout and row count → height and page reads (fanout 500, 3 levels → 125,000,000 entries in 3 reads).
- **Common mistakes:** "B stands for binary." Assuming separator keys must still exist in the data [R:ctg §C16]. Random UUID clustered keys splitting pages everywhere (HYPO; link 10.8).
- **Go deeper:** B-link trees and concurrency. Write amplification math. Fractal and Bε-trees (to research if included).
- **Interview angle:** "Why not a hash index or a red-black tree on disk?" "Your write-heavy time-series table: B+ tree or LSM?"
- **Practice set:** Quiz (8): split type, height from fanout, range-scan cost, LSM read path, a scenario item (slow inserts on a table clustered by a random UUID). Exercise: continue the trace with 65, 75 and draw the result. Flashcards: B vs B+, copy vs push.
- **Sources:** R:ctg §C16, §C23. R:db §C4, §C9. NEW: no.

### 4.10 Heaps: binary & d-ary heaps, heapify, top-K, running median · C · ~30 min
- **Prereqs:** 4.7
- **Objectives:** Map a heap between its array and tree forms (0-based). Trace sift-up and sift-down. Justify why heapify is O(n). Solve top-K in O(n log k) and running median with two heaps.
- **Key ideas:**
  - A binary heap is a complete tree in an array. In the JDK, children of n are at 2n+1 and 2n+2, and the minimum sits at `queue[0]` [R:ctg A8, §C4].
  - Insert costs ≤ 1 + lg n compares and delete-min ≤ 2 lg n. Bottom-up construction costs ≤ 2n compares [R:ctg §C4].
  - PriorityQueue: default capacity 11, allocated eagerly. It has no nulls, its iterator is **not** ordered, and `remove(Object)` is O(n) [R:ctg §C4, B5].
  - A d-ary heap is shallower: insert costs log_d n, but each level compares more children. Fibonacci heaps have O(1) amortized decrease-key, with large constants [R:ctg §C4].
  - Java's PriorityQueue has no decrease-key, so Dijkstra uses lazy deletion (link 4.15) [R:ctg §C4].
- **Worked example:** Min-heap offers 5, 3, 8, 1 → [5] → [3,5] → [3,5,8] → 1 swims past 5 and then 3 → **[1,3,8,5]**. `poll()` returns 1, moves 5 to the root and sinks it → **[3,5,8]**.
- **Interactive:** W4 with array and tree views side by side, swim/sink animation and a compare counter. A "heapify" button runs the bottom-up build on 10 random values and shows its compare total next to inserting them one by one.
- **Common mistakes:** Printing a PriorityQueue and expecting sorted output. Mutating an element's priority while it is queued. Calling `remove(Object)` in a loop [R:ctg §C4].
- **Go deeper:** Why heapify is linear (Σ h/2^h). Merging k sorted lists. Indexed priority queues.
- **Interview angle:** "Top 100 most-frequent URLs from a 10 GB log": count, then keep a size-k min-heap. "Running median at 10⁶ events per second."
- **Practice set:** Quiz (8): array index maths, complexity (heapify O(n) vs n inserts O(n log n)), iterator order, a scenario item (a job scheduler re-prioritizes queued jobs in place). Exercises: kth largest of [3,2,1,5,6,4], k = 2 → 5; running median of 5, 15, 1, 3 → 5, 10, 5, 4. Flashcards: index formulas and costs.
- **Sources:** PDF DS p2. R:ctg §C4, A8, B5. NEW: no.

### 4.11 Tries, radix trees & suffix structures (autocomplete) · S · ~30 min
- **Prereqs:** 4.7, 3.3
- **Objectives:** Build a trie and answer prefix queries in O(L). Compress a trie into a radix (Patricia) tree. Compare memory with `HashMap<String,…>`. Build a suffix array and use it for substring search.
- **Key ideas:**
  - An R-way trie has ~R links per node. A ternary search trie (TST) uses less memory, and its node count does not depend on insertion order [R:ctg §C17].
  - Search and insert cost O(L), independent of n. That is analysis, not quoted [R:ctg §C17].
  - Patricia (Morrison 1968) merges only-child chains. A suffix tree is a specialized Patricia tree [R:ctg §C17].
  - A suffix array lists suffix start positions in sorted order (Manber & Myers, SIAM 1993) and supports binary-search substring queries [R:ctg §C22, D10].
  - Real uses: autocomplete with cached top-k per node, and IP longest-prefix match [R:ctg §C17].
- **Worked example:** Insert "car", "cart", "cat" → c→a→{r(end)→t(end), t(end)}. Prefix "ca" → [car, cart, cat]. The radix form is "ca" → {"r"(end) → "t"(end), "t"(end)}. Suffix array of "banana" = **[5,3,1,0,4,2]**. Searching "ana" hits rows 1–2, at positions 3 and 1.
- **Interactive:** W4 trie trace: type words to watch it grow, toggle "compress" to see the radix tree, and type a prefix to highlight the subtree. A second tab shows the suffix array with a binary-search pointer.
- **Common mistakes:** Forgetting the end-of-word marker ("car" vs "cart"). Choosing an R-way trie for Unicode keys (memory blow-up). Treating a suffix tree as cheap to build in interviews.
- **Go deeper:** Linear-time suffix-tree construction (Ukkonen; ASSUME, to research). Aho–Corasick. LCP arrays.
- **Interview angle:** "Design autocomplete for 10⁷ queries": a trie with top-k per node, or sorted prefix ranges? Discuss the memory trade-off.
- **Practice set:** Quiz (7): complexity, node counts, end markers, a scenario item (a radix tree for a router table). Exercises: implement `startsWith` and count words with a prefix ("ca" → 3); the suffix array of "abab" → [2,0,3,1]. Flashcards: structure ↔ use case.
- **Sources:** R:ctg §C17, §C22, D10. NEW: partial (suffix-tree construction).

### 4.12 Range-query trees: segment tree (lazy propagation), Fenwick tree, interval tree · S · ~40 min
- **Prereqs:** 4.7, 4.18 (bit tricks; can be read alongside)
- **Objectives:** Build a segment tree and answer range sums with point updates in O(log n). Implement a Fenwick tree with `i & -i`. Choose between segment trees, Fenwick trees and prefix sums. Answer stabbing queries with an interval tree.
- **Key ideas:**
  - A segment tree works for any **associative** operation and needs no inverse. Any range is covered by ≤ 2 log₂ n blocks [R:ctg §C18].
  - "Segment tree" means different things in competitive programming and in computational geometry. Disambiguate [R:ctg D2].
  - Fenwick (1994): a single array, `i & -i` isolates the lowest set bit, and the cost is proportional to the number of 1 bits. Range queries need an invertible operation [R:ctg §C19, D11].
  - A centered interval tree builds in O(n log n), uses O(n) space and answers stabbing queries in O(log n + k) [R:ctg §C21].
  - Lazy propagation for range updates is ASSUME [R:ctg §C18] **(to research: CMU 15-451 notes, cp-algorithms)**.
- **Worked example:** a = [3,1,10,8,4,5,9,2]. Sum over [2,6) = 10+8+4+5 = **27**. Assign a[2] = 0 updates the leaf and 3 ancestors. Fenwick on the same data (1-based): prefix(7) = T[7] + T[6] + T[4] = 9 + 9 + 22 = **40**, walking indices 7 → 6 → 4 → 0.
- **Interactive:** W4 segment tree drawn above the array. Drag a range to highlight the canonical nodes. A Fenwick tab shows index bits with responsibility bars and animates query and update. An interval tab offers a number line with a draggable stab point over [1,5], [3,7] and [6,9].
- **Common mistakes:** Mixing closed and half-open ranges. Sizing the recursive tree at 2n instead of 4n. Using Fenwick for range-min with updates.
- **Go deeper:** Persistent segment trees. 2-D Fenwick trees. The CLRS augmented-BST interval tree (to research).
- **Interview angle:** "Meeting rooms: detect conflicts in a live calendar." For non-overlapping intervals, a `TreeMap.floorEntry` is enough [R:ctg §C21]. "Rate-limit counters per second over the last hour": Fenwick or a ring buffer?
- **Practice set:** Quiz (8): which structure fits, the canonical node count, lowest-bit maths (12 & −12 = 4), a scenario item (a leaderboard with rank queries). Exercises: implement Fenwick add/prefix and check prefix(7) = 40; stab 4 → [1,5], [3,7]. Flashcards: complexity table.
- **Sources:** R:ctg §C18, §C19, §C21, D2, D11. NEW research needed: **yes** (lazy propagation).

### 4.13 Graphs I: representations, BFS, DFS, connected components, bipartite check · C · ~30 min
- **Prereqs:** 4.4, 3.3
- **Objectives:** Choose between an adjacency list, matrix and edge list from V, E and the queries needed. Implement BFS (shortest unweighted paths) and DFS. Count connected components. Test bipartiteness by 2-colouring.
- **Key ideas:**
  - Space: matrix V², lists V + E, edge list E. A matrix answers an edge test in O(1); lists cost O(deg) [R:ctg §C24].
  - BFS finds fewest-edge paths in O(V + E). DFS reaches everything connected in time ∝ the sum of degrees [R:ctg §C25].
  - Mark vertices visited **when enqueued**, not when dequeued [R:ctg §C25].
  - Bipartite check by DFS 2-colouring in V + E. An odd cycle is the certificate when it fails [R:ctg §C32].
  - In Java, use `List<List<Integer>>` for dense integer IDs and `Map<K, List<K>>` for sparse keys. Primitive CSR arrays suit large graphs [R:ctg §C24].
- **Worked example:** V = 4, edges 0-1, 0-2, 1-2, 2-3. Lists {0:[1,2], 1:[0,2], 2:[0,1,3], 3:[2]}. BFS from 0 visits 0, 1, 2, 3 with dist [0,1,1,2]. DFS visits 0, 1, 2, 3. Bipartite? Colouring 0 → A, 1 → B, then 2 conflicts with both, because the triangle 0-1-2 is an odd cycle. **Not bipartite.**
- **Interactive:** W4 graph renderer: the same graph with a BFS wavefront (queue panel) beside a DFS (stack panel), discovery and finish times, and a "colour" mode for bipartite checking. Users can add and delete edges.
- **Common mistakes:** Marking on dequeue, which duplicates queue entries. Recursive DFS overflowing on 10⁵-vertex paths. Using BFS on weighted graphs.
- **Go deeper:** Multi-source BFS. 0-1 BFS with a deque. Grid graphs as implicit graphs.
- **Interview angle:** "Number of islands in a 10⁴ × 10⁴ grid without a recursion overflow." "Social graph: degrees of separation."
- **Practice set:** Quiz (8): representation choice, BFS/DFS order, complexity, a scenario item (BFS memory blow-up on a dense graph). Exercises: count components in 5 vertices with edges 0-1 and 3-4 → 3; a 4-cycle is bipartite. Flashcards: complexities and invariants.
- **Sources:** R:ctg §C24, §C25, §C32. NEW: no.

### 4.14 Graphs II: topological sort (Kahn/DFS), cycle detection, union-find · C · ~30 min
- **Prereqs:** 4.13
- **Objectives:** Produce a topological order with Kahn's algorithm and with reverse DFS postorder. Detect cycles in directed graphs (three colours) and undirected graphs. Implement union-find with union by size and path compression.
- **Key ideas:**
  - A topological order exists iff the graph is a DAG. Reverse postorder gives one, in V + E. In Kahn's algorithm, emitting fewer than V vertices means there is a cycle [R:ctg §C26].
  - Directed cycle detection needs unvisited / on-stack / done states, because cross edges are not cycles. Undirected DFS ignores the edge back to the parent [R:ctg §C27].
  - Weighted quick-union keeps depth ≤ lg n. Adding path compression gives amortized cost "less than 5" (inverse Ackermann) [R:ctg §C28].
  - Uses: build systems, course schedules, Spring bean ordering (link 13.x) [R:ctg §C26].
- **Worked example:** Edges 5→2, 5→0, 4→0, 4→1, 2→3, 3→1. Indegrees are 0:2, 1:2, 2:1, 3:1, 4:0, 5:0. The queue starts [4,5]. The order is **4, 5, 2, 0, 3, 1**. Union-find on 6 elements: union(0,1), union(2,3), union(1,3) → find(0) == find(2); union(4,5) → **2 sets**.
- **Interactive:** W4 graph trace showing Kahn's indegree table and queue, with a DFS mode that colours white, grey and black. A "add edge 1→5" button creates a cycle, so the output stops at fewer than V vertices. A union-find forest view where `find` visibly flattens the path.
- **Common mistakes:** Using a single "visited" flag for directed cycles. Forgetting that the topological order is not unique. Using union-find without union by size or rank (depth becomes O(n)).
- **Go deeper:** Lexicographically smallest topological order (use a heap). Dynamic connectivity limits: union-find cannot delete.
- **Interview angle:** "Detect circular dependencies between 2,000 microservices' startup configs." "Kruskal needs what from union-find?"
- **Practice set:** Quiz (8): valid orders, the cycle verdict, complexity, a scenario item (CI build graph). Exercises: course schedule n = 4 with prerequisites [[1,0],[2,1],[3,2]] → 0,1,2,3; with [0,3] added → impossible. Flashcards: algorithms and invariants.
- **Sources:** PDF DS p7–8 (linked-list cycles). R:ctg §C26–§C28. NEW: no.

### 4.15 Graphs III: shortest paths — Dijkstra, Bellman-Ford, Floyd-Warshall, A* · C · ~40 min
- **Prereqs:** 4.10, 4.14
- **Objectives:** Run Dijkstra with Java's PriorityQueue and lazy deletion. Explain why negative edges break it. Run Bellman-Ford and detect negative cycles. Pick an algorithm for single-source, DAG, all-pairs and heuristic cases.
- **Key ideas:**
  - Dijkstra needs nonnegative weights. It runs in E log V with a binary heap, or E + V log V with a Fibonacci heap [R:ctg §C29].
  - With Java's PriorityQueue, skip stale entries with `if (d > dist[v]) continue` [R:ctg §C29].
  - DAG shortest paths relax in topological order in E + V and allow negative weights [R:ctg §C29].
  - Bellman-Ford is O(V·E) and detects negative cycles [R:ctg §C29, D3]. Floyd-Warshall is V³ time and V² space [R:ctg §C29].
  - A* uses f = g + h. An admissible h gives an optimal path; a consistent h means closed nodes never reopen (the 1972 correction) [R:ctg §C29, D9].
- **Worked example:** Edges A→B 4, A→C 1, C→B 2, B→D 1, C→D 5, D→E 3. Pops: A0, C1 (B = 3, D = 6), B3 (D = 4), D4 (E = 7), E7. The stale entries (B,4) and (D,6) are skipped. **Result A0 B3 C1 D4 E7.** Negative trap: A→B 1, A→C 2, C→B −2. Dijkstra finalizes B = 1; Bellman-Ford gives B = 0.
- **Interactive:** W4 graph trace showing the PQ contents and the dist table, with stale entries struck through. A grid pathfinder runs BFS, Dijkstra and A* (Manhattan heuristic) side by side with expansion counts. A "negative edge" preset shows the trap.
- **Common mistakes:** Dijkstra with negative weights. No stale-entry check. BFS on weighted graphs. Assuming A* needs consistency for optimality [R:ctg D9].
- **Go deeper:** Bidirectional Dijkstra. Contraction hierarchies for road networks (to research). Johnson's algorithm.
- **Interview angle:** "Currency arbitrage": Bellman-Ford on −log(rate) [R:ctg §C29]. "Routing for 10⁶ nodes with an SLA of 50 ms": A*, landmarks, preprocessing.
- **Practice set:** Quiz (10): algorithm choice per case, complexities, the negative-edge item, heuristic admissibility, a scenario item (a pricing graph with discounts as negative edges). Exercises: Dijkstra on the example graph; network delay time on edges [[2,1,1],[2,3,1],[3,4,1]], n = 4, source 2 → 2. Flashcards: algorithm ↔ constraints.
- **Sources:** R:ctg §C29, D3, D9, E7. NEW: no.

### 4.16 Graphs IV: MST (Kruskal, Prim), SCC (Tarjan, Kosaraju), bridges & articulation points · S · ~40 min
- **Prereqs:** 4.14, 4.15
- **Objectives:** Build an MST with Kruskal (sort plus union-find) and with Prim (PQ), and justify both with the cut property. Find SCCs with Kosaraju and with Tarjan, and build the condensation DAG. Find bridges and articulation points with low-link values.
- **Key ideas:**
  - Cut property. Kruskal is E log E. Lazy Prim is E log E and eager Prim is E log V. Negative and zero weights are fine. Distinct weights give a unique MST, and a disconnected graph gives a forest [R:ctg §C30].
  - An MST is **not** a shortest-path tree [R:ctg §C30].
  - Kosaraju–Sharir uses two DFS passes (the reverse graph's postorder). Tarjan (1972) uses one DFS with low-links. Both are linear [R:ctg §C31].
  - Uses for SCCs: dependency cycles between modules, 2-SAT, wait-for graphs in deadlock detection [R:ctg §C31].
  - Bridges and articulation points: an edge (u,v) is a bridge if low[v] > disc[u]. A non-root u is an articulation point if low[v] ≥ disc[u] **(to research: Tarjan 1972 [71], algs4 Bridge.java, 6.006 notes)**.
- **Worked example:** MST: A-B 1, B-C 2, A-C 3, C-D 4, B-D 5. Kruskal takes 1 and 2, skips 3 (cycle) and takes 4, **total 7**. SCC: 0→1→2→0, 2→3, 3→4→3 → {0,1,2} → {3,4}. Bridges: 0-1, 1-2, 2-0, 1-3, 3-4 with DFS from 0 give disc 0..4 and low [0,0,0,3,4]. **Bridges 1-3 and 3-4; articulation points 1 and 3.**
- **Interactive:** W4 graph trace with edges sorted in a side list, accept/reject per edge with the union-find state (Kruskal) or PQ frontier (Prim). An SCC mode colours components and collapses them into the DAG. A low-link mode shows disc/low labels and highlights bridges in red.
- **Common mistakes:** Confusing an MST with a shortest-path tree. Believing negative weights break MST algorithms. Treating the DFS root as an articulation point without checking it has ≥ 2 children.
- **Go deeper:** Borůvka's algorithm (parallel MST). Biconnected components. Gabow's SCC algorithm.
- **Interview angle:** "Find services whose failure partitions the mesh" (articulation points). "Detect deploy-order cycles across 300 repos and suggest a release order" (SCC, then condensation, then topological sort).
- **Practice set:** Quiz (8): MST edge choice, uniqueness, SCC count, low-link verdicts, a scenario item (network redundancy audit). Exercises: Prim from A on the MST example → 7; critical connections in the 5-node example. Flashcards: algorithms, complexities and the low-link rules.
- **Sources:** R:ctg §C30, §C31, E6, E7. NEW research needed: **yes** (bridges and articulation points).

### 4.17 Dynamic programming: memoization vs tabulation; Fibonacci, knapsack, LIS, edit distance, egg drop · C · ~45 min
- **Prereqs:** 4.1, 4.6
- **Objectives:** Identify optimal substructure and overlapping subproblems. Convert a recursion to memoization and then to tabulation. Reduce the space of 1-D and 2-D tables. Solve egg drop with both the minimax recurrence and the capacity recurrence.
- **Key ideas:**
  - Naive Fibonacci makes ~φⁿ calls; memoized Fibonacci makes O(n). `long` overflows after fib(92), and recursion depth can overflow the stack [PDF Code p1, B16].
  - Egg drop minimax: D(e,f) = 1 + min over x of max(D(e−1,x−1), D(e,f−x)). Capacity form: F(t,e) = F(t−1,e−1) + F(t−1,e) + 1 = Σ C(t,i) [R:ctg §C35].
  - Complexity ladder for egg drop: naive is exponential (1,535 calls at f = 10, 50 M at f = 25), DP is O(e·f²), the monotone version is O(e·f), and binomial sum plus binary search is O(e log f) [R:ctg B46; PDF Code p31, B21].
  - Knapsack, LIS and edit distance **(to research: CLRS DP chapter, 6.006 DP lectures, algs4)**.
- **Worked example:** 2 eggs, 10 floors. F(t,2) runs 1, 3, 6, 10 for t = 1..4, so **4 drops** [R:ctg B44]. 2 eggs, 100 floors: t = 14 gives 105 ≥ 100, so the first egg drops at floors 14, 27, 39, 50, 60, 69, 77, 84, 90, 95, 99, 100, matching the PDF image [R:ctg B45, §C35].
- **Interactive:** W4 table-fill trace for egg drop (rows t, columns e), with a call counter that compares naive and DP. A "play the adversary" 2-egg game. Secondary: a W4 recursion tree for fib(6) with memo hits greyed out.
- **Common mistakes:** Shipping the exponential recursion [PDF Code p31]. Off-by-one between floors and thresholds. Overflowing int in factorial (13!) [PDF Code p28, B6]. A shared, public, mutable memo [B16].
- **Go deeper:** State compression. Knuth's optimization. DP on trees (link 4.7).
- **Interview angle:** "Derive egg drop for 3 eggs and 100 floors" (answer 9: F(8,3) = 8 + 28 + 56 = 92 < 100 and F(9,3) = 9 + 36 + 84 = 129 ≥ 100). "Memo or tabulation for a 10⁶-state problem in Java?" (Stack depth and boxing.)
- **Practice set:** Quiz (10): recurrence recognition, complexities, space optimization, a scenario item (a pricing engine with exponential runtime), egg-drop numbers. Exercises: 0/1 knapsack with items (w,v) (1,1), (3,4), (4,5), (5,7) and capacity 7 → **9**; LIS of [10,9,2,5,3,7,101,18] → 4; edit distance "kitten" → "sitting" = 3. Flashcards: recurrence per classic problem.
- **Sources:** PDF Code p1, 28, 31 (with image). R:ctg §C35, B44–B46. NEW research needed: **yes** (knapsack, LIS, edit distance).

### 4.18 Greedy, backtracking & bit manipulation · C · ~35 min
- **Prereqs:** 4.17
- **Objectives:** Prove or disprove a greedy choice with an exchange argument or a counterexample. Write backtracking with pruning (subsets, permutations, N-Queens). Use the bit idioms `x & (x−1)`, `x & −x`, XOR tricks and `Integer.bitCount`.
- **Key ideas (all to research unless cited):**
  - Greedy works when the greedy choice and optimal substructure both hold, for example activity selection by earliest finish time. Coin change with {1,3,4} breaks it.
  - Kruskal and Prim are greedy algorithms with a cut-property proof (link 4.16) [R:ctg §C30].
  - Backtracking means choose → explore → un-choose. The PDF's root-to-leaf path printer is one example [PDF DS p24, Q-H7].
  - `i & −i` isolates the lowest set bit and `i & (i−1)` strips it [R:ctg §C19].
  - Java has `>>>` (unsigned shift), `Integer.bitCount` and `Long.numberOfTrailingZeros` (javadoc to cite).
- **Worked example:** Coins {1,3,4}, amount 6. Greedy takes 4+1+1 (**3 coins**); the optimum is 3+3 (**2**). Bits: 12 = 1100₂, 12 & 11 = 8, 12 & −12 = 4. XOR over [4,1,2,1,2] → **4**. 4-Queens: **2 solutions**, (1,3,0,2) and (2,0,3,1).
- **Interactive:** W4 backtracking tree for 4-Queens: a board plus the search tree, with pruned branches greyed out and a node counter. A bit playground (W5-style form) takes x and shows binary, `x&(x-1)`, `x&-x`, `x>>>1` and `bitCount`.
- **Common mistakes:** Assuming greedy coin change works for any coin set. Using `>>` when `>>>` is needed on negative ints. Not undoing state in backtracking (shared mutable list).
- **Go deeper:** Matroids. Branch and bound. Gray codes and subset enumeration with bitmasks.
- **Interview angle:** "Meeting rooms II: minimum rooms" (sort plus a heap). "Generate all valid parentheses for n = 3" (5 results).
- **Practice set:** Quiz (8): greedy counterexamples, bit outputs, backtracking complexity (n! and 2ⁿ), a scenario item (a feature-flag combinatorics test generator). Exercises: subsets of [1,2,3] → 8; count set bits 0..5 → [0,1,1,2,1,2]. Flashcards: bit idioms and the greedy proof template.
- **Sources:** PDF DS p24. R:ctg §C19, §C30. NEW research needed: **yes**. Sources to consult: CLRS greedy chapter (activity selection, exchange argument); Kleinberg & Tardos ch. 4 (greedy proofs); MIT 6.006 lectures on DP/backtracking; *Hacker's Delight* ch. 2 (bit identities); `java.lang.Integer` javadoc (bitCount, numberOfTrailingZeros).

### 4.19 Coding-interview playbook: problem-solving framework, plus a gallery of the PDF programs with bugs found & fixed · C · ~35 min
- **Prereqs:** 4.2–4.17 (capstone; can be dipped into earlier)
- **Objectives:** Apply a 6-step framework: clarify, examples, brute force, optimize, code, test with edge cases. Find bugs in unfamiliar code with edge-case inputs. State time and space complexity for every solution. Refactor PDF programs into idiomatic Java 25.
- **Key ideas:**
  - Most PDF programs lack edge-case handling. The gallery is the teaching material [PDF Code p1–35].
  - The edge-case checklist: empty, single element, duplicates, negatives, overflow (int vs long), null, sorted and reversed input, huge n.
  - Prefer `Map.merge`, `Stream.toList()`, records and `Math.addExact` where they clarify (link 2.3, 1.6).
  - Never present HashMap iteration order as output [PDF Code p11, B11; R:ctg B48].
- **Worked example:** Max profit on [7,1,5,3,6,4] with a min-so-far scan gives **5**. On [7,6,4,3,1] it gives **0**, where the PDF version throws `NoSuchElementException` [PDF Code p6, B5].
- **Interactive:** W6 CodeCompare gallery, one card per bug. Each card shows the buggy code, an input that breaks it, the actual vs expected output, and the fix. Cards: B1 Three Sum, B5 max profit, B6 factorial overflow (13! = 1932053504), B8 reverse number printing 0, B10 second highest on {9,9,6} → 9, B14 lost order, B15 mid overflow, B20 rotation O(n·k), B21 exponential egg drop, Q-F1 discarded `Arrays.copyOf`, Q-F11 `==` on keys (key 1000), Q-F16 `removeLoop`.
- **Common mistakes:** Coding before clarifying. Testing only the happy path. Claiming complexity without counting the hidden costs (`substring`, `String +=`) [B9, B28].
- **Go deeper:** Mock-interview rubric. Communicating trade-offs out loud. Link to 21.4.
- **Interview angle:** "Here is a colleague's code. Find what breaks." This is the core senior-level review skill.
- **Practice set:** Quiz (8): edge-case spotting, complexity of the hidden costs, idiomatic rewrites, a scenario item (a code review comment on a PR). Exercises: fix three gallery programs; the expected outputs are given per card. Flashcards: the edge-case checklist.
- **Sources:** PDF Code (all); PDF DS p4, 8, 16. R:ctg §C36, B15, B22, B23, B41, B42, B48, B49. NEW: no.

---

## M5 JVM internals & performance

### 5.1 JVM architecture & runtime memory areas · C · ~25 min
- **Prereqs:** 1.1, 1.2
- **Objectives:** Name each runtime area: heap (young/old), thread stacks, PC register, native stacks, metaspace, code cache and direct memory. Map a given line of code to the areas it touches. Map each error to its area: `OutOfMemoryError: Java heap space`, `OutOfMemoryError: Metaspace` and `StackOverflowError`. Size the heap correctly in a container.
- **Key ideas:**
  - The heap is split into Eden, S0/S1 and Old. Metaspace lives in native memory and replaced PermGen in JDK 8 [PDF Java p23–25; R:jvm B (p23–25), A].
  - The code cache has been segmented (non-method, profiled, non-profiled) since 9 (JEP 197) [R:jvm §C5].
  - Interned strings and class statics have lived in the heap since 7/8 [R:jvm §C4, B (p8)].
  - Default heap: initial 1/64 and max 1/4 of physical memory. In containers, use `-XX:MaxRAMPercentage` [R:jvm §C4].
  - Compact object headers are on by default in 27 (details in 5.6) [R:jvm A].
- **Worked example:** `void handle() { int n = 5; Point p = new Point(1, 2); String s = "hi"; }`. `n` and the reference `p` live in the stack frame. The Point object lives in the heap, unless escape analysis scalar-replaces it (5.3). `"hi"` is in the heap string table. Point's class metadata is in metaspace, and the JIT-compiled `handle` is in the code cache. A 2 GiB container with defaults gets a max heap of **512 MiB**.
- **Interactive:** W1 Stepper "one request through memory" with 6 frames: method call → frame push → allocation in an Eden TLAB → string literal resolution → class metadata → JIT code. Hovering an area shows its flags (`-Xmx`, `-Xss`, `-XX:MaxMetaspaceSize`, `-XX:ReservedCodeCacheSize`).
- **Common mistakes:** `-Xmx` set equal to the container limit, leaving no room for metaspace, threads or direct buffers [R:jvm §C4]. "The string pool is in PermGen" [PDF Java p8; R:jvm B]. Missing diagram of thread stacks [PDF Java p24].
- **Legacy callout:** PermGen and `-XX:PermSize`/`MaxPermSize` → Metaspace. The old flags are fatal "Unrecognized VM option" on 17+ [R:jvm B (p51–52)].
- **Go deeper:** TLABs and bump-pointer allocation (to research). Native memory tracking (`-XX:NativeMemoryTracking`, to research).
- **Interview angle:** "Pod OOMKilled but no Java OOME. Why?" (Non-heap memory.)
- **Practice set:** Quiz (8): area per item, error → area, the container sizing calculation, a scenario item (an OOMKilled pod). Exercise: label a memory map for a given snippet. Flashcards: area ↔ contents ↔ flag.
- **Sources:** PDF Java p8, 22–25, 51–52. R:jvm A, §C4, §C5. NEW: partial (TLAB, NMT).

### 5.2 Class loading: loaders, delegation, linking, initialization · S · ~30 min
- **Prereqs:** 5.1, 1.7
- **Objectives:** Trace parent-first delegation for platform and application classes. Order the phases: load, verify, prepare, resolve, initialize. Predict when static initializers run. Diagnose "X cannot be cast to X" and Metaspace leaks caused by class loaders.
- **Key ideas:**
  - The hierarchy is bootstrap (shown as `null`) → platform → system/application, with parent-first delegation [R:jvm §C6, B (p53–55)].
  - Class identity = fully qualified name + defining loader [R:jvm §C6].
  - `lib/ext`, `java.ext.dirs` and `rt.jar` were **removed** in 9, not deprecated [PDF Java p53, F73; R:jvm B].
  - Phases: loading → linking (verify, prepare, resolve) → initialization. Custom loaders should be parallel-capable [R:jvm §C6].
  - Child-first loaders (servlet containers, plugins) give isolation but risk ClassCastException and Metaspace leaks [R:jvm §C6].
  - Initialization triggers, including that compile-time constants do not trigger initialization, are ASSUME **(to research: JLS §12.4.1, JVMS ch. 5)**.
- **Worked example:** `String.class.getClassLoader()` → `null`. `java.sql.Driver.class.getClassLoader()` → platform loader. `MyApp.class.getClassLoader()` → app loader. Requesting `com.app.Foo` delegates app → platform → bootstrap, every parent misses, and the app loader defines it.
- **Interactive:** W1 Stepper delegation animator. The learner requests `java.lang.String`, `java.sql.Driver` or `com.app.Foo` and watches the request travel up and the definition happen at the right level. A "child-first webapp" toggle shows two `Foo` classes and the ClassCastException.
- **Common mistakes:** Teaching the Extension ClassLoader for modern Java [PDF Java p53–55]. Assuming the same FQCN means the same class. ThreadLocals or static caches pinning a webapp loader across redeploys.
- **Legacy callout:** Extension loader, `lib/ext` and `rt.jar` (≤ 8) → platform loader plus modules (9+). `--illegal-access` is obsolete; use `--add-opens` [R:jvm §C6].
- **Go deeper:** Writing a `findClass`/`defineClass` loader [PDF Java p54]. JPMS layers. Hidden classes (to research).
- **Interview angle:** "Your app leaks Metaspace after every redeploy. Walk me through finding the pinned loader."
- **Practice set:** Quiz (8): loader output prediction, phase ordering, initialization triggers, a scenario item (CCE between identical class names). Exercise: predict the print order of static blocks for 3 classes with a constant access. Flashcards: loaders and phases.
- **Sources:** PDF Java p53–55. R:jvm §C6, B (p53–55). NEW research needed: **yes** (JLS 12.4.1 initialization rules).

### 5.3 JIT & startup: tiered C1/C2, inlining, escape analysis, deoptimization; AOT cache (Leyden), GraalVM native image · S · ~35 min
- **Prereqs:** 5.1
- **Objectives:** Describe tiers 0–4 and what moves a method between them. Explain inlining, escape analysis and deoptimization with one example each. Configure a Leyden AOT cache. Compare JIT, AOT cache and native image for startup and peak performance.
- **Key ideas:**
  - Tier 0 is the interpreter, tiers 1–3 are C1 with increasing profiling, and tier 4 is C2 using the profile. Tiered compilation is the default [R:jvm §C5].
  - C2 speculates and **deoptimizes** when an assumption breaks [R:jvm §C5]. Inlining and escape-analysis details are **(to research: HotSpot wiki/source, Shipilev posts)**.
  - Leyden: AOT class loading and linking (24, JEP 483), command-line ergonomics and method profiles (25, JEPs 514/515), any GC (26, JEP 516), AOT code compilation (28, targeted, JEP 544). Train with `-XX:AOTCacheOutput=app.aot`, then run with `-XX:AOTCache=app.aot` [R:jvm A, §C5].
  - The Graal JIT was removed from OpenJDK in 17 and from Oracle JDK in 25. JVMCI remains [R:jvm A, D1].
  - Native image is a closed-world model; that is HYPO [R:jvm §C5] **(to research: GraalVM docs)**.
- **Worked example:** A `Shape.area()` call site sees only `Circle` for 10⁴ calls. It goes tier 0 → 3 (profiled) → 4, where C2 inlines `Circle.area` behind a class check. Loading `Square` breaks the monomorphic assumption: an uncommon trap fires, the method deoptimizes to tier 0, and it recompiles later.
- **Interactive:** W2 StateMachine with states Interpreted (0), C1 (1/2/3), C2 (4) and Deoptimized. Transitions are driven by an invocation-counter slider and a "load new subclass" event, and illegal jumps are explained. Secondary: a W7 DecisionTree "startup strategy" choosing between plain JIT, AOT cache, CRaC and native image.
- **Common mistakes:** "Java is interpreted" [PDF Java p4; R:jvm B (p4)]. Microbenchmarking without warm-up (link 5.8). Expecting an AOT cache to survive a JDK or classpath change [R:jvm §C5].
- **Legacy callout:** `javac → JRE [interpreter + JIT]` → no Oracle JRE since 11 (use `jlink`). Experimental Graal JIT (10–16) → removed [R:jvm B (p4)].
- **Go deeper:** On-stack replacement (OSR). `-XX:+PrintCompilation` output (to research). Code cache exhaustion.
- **Interview angle:** "Cut a Spring Boot service's cold start from 6 s for scale-to-zero. Options and trade-offs?"
- **Practice set:** Quiz (8): tier meaning, deopt causes, Leyden flag order, a scenario item (a latency spike after deploying a plugin). Exercise: write the two-step AOT cache commands for `app.jar`. Flashcards: tiers, the JEP timeline.
- **Sources:** PDF Java p4. R:jvm A, §C5, B (p4), D1. NEW research needed: **yes**. Sources to consult: JEPs 483/514/515/516/544; HotSpot `compilationPolicy` source; Oracle "JIT compilation" docs; the GraalVM Native Image reference manual.

### 5.4 Garbage collection fundamentals: reachability, generations, mark/sweep/compact, pauses · C · ~30 min
- **Prereqs:** 5.1
- **Objectives:** Decide which objects are reachable from GC roots. Explain the generational hypothesis and minor-GC copying with ages. Contrast mark-sweep, mark-compact and copying collection. Distinguish stop-the-world pauses from concurrent work.
- **Key ideas:**
  - Reachability, not reference counting: cycles with no root path are collected **(to research: Oracle GC Tuning Guide "Garbage Collection Concepts")**.
  - Young (Eden + survivors) and old generations. Survivors age and are promoted to old [PDF Java p23–24; R:jvm B (p23–25)].
  - `System.gc()` is "best effort" with no guarantee [PDF Java p1, F2; R:jvm B (p1)].
  - Finalization is deprecated for removal (18) and still enabled by default (link 5.6) [R:jvm A].
  - Concurrent collectors keep pause times independent of heap size, but their CPU cost is not [R:jvm §C4].
- **Worked example:** Roots: local `a` → A → B, and static `S` → C. D ↔ E reference each other with no root path. After a GC, A, B and C survive and **D and E are collected despite the cycle**. In a minor GC, survivors from Eden copy to S1 with age 1, the next minor GC copies them to S0 with age 2, and they are promoted at the threshold (`-Xlog:gc+age*=debug` shows the ages [R:jvm B (p52)]).
- **Interactive:** W3 GC generations simulator. Buttons allocate objects and drop references; the learner triggers a minor GC (copy with an age counter), a mixed or full GC (compact), and watches pause bars. A "reachability" mode lets them click roots to highlight the live set.
- **Common mistakes:** Calling `System.gc()` to "free memory". Believing cycles leak in Java. Thinking G1 is not generational [PDF Java p23, F32].
- **Legacy callout:** `finalize()` as cleanup [PDF Java p1] → try-with-resources / `Cleaner`. `-XX:+PrintTenuringDistribution` → `-Xlog:gc+age*=debug` [R:jvm B].
- **Go deeper:** Card tables and write barriers (to research). Tri-colour marking. Humongous objects in G1 [R:jvm §C4].
- **Interview angle:** "Explain why a 30 GB heap on Parallel GC gives multi-second pauses, and what you would change."
- **Practice set:** Quiz (8): reachability puzzles, promotion paths, algorithm per region, a scenario item (frequent full GCs after a cache was added). Exercise: given an object graph, list survivors and their ages after 3 minor GCs. Flashcards: terms (root, STW, promotion, compaction).
- **Sources:** PDF Java p1–2, 22–25. R:jvm A, §C3, §C4, B (p1, p23–25). NEW: partial (GC concepts detail).

### 5.5 The collectors: Serial, Parallel, G1, ZGC, Shenandoah — trade-offs, choosing, flags · S · ~40 min
- **Prereqs:** 5.4
- **Objectives:** Choose a collector from latency, throughput, heap size and platform constraints. Explain G1 regions and mixed collections and ZGC's coloured pointers. Migrate a legacy flag set to JDK 25/27. Read a basic `-Xlog:gc` line.
- **Key ideas:**
  - Oracle's guide: Serial for ≤ ~100 MB or a single CPU, Parallel for throughput, G1 for balance, ZGC for strict latency "at the cost of some throughput" [R:jvm §C4].
  - G1 has been the default since 9 on server-class machines and is the default **everywhere from JDK 27** (JEP 523). It is generational and region-based, with humongous regions [R:jvm A, §C4, D6].
  - ZGC has been generational only since 24, with sub-millisecond pauses up to 16 TB. It uses coloured pointers and load barriers [R:jvm A, §C4].
  - Shenandoah has been absent from Oracle builds; its generational mode is a product feature in 25 and is planned as the default in 28 [R:jvm A, D7].
  - CMS was removed in 14, and the `Print*` flags were replaced by `-Xlog` in 9 [R:jvm A, B (p52)].
- **Worked example:** The legacy script `-XX:MaxPermSize=256m -XX:+UseConcMarkSweepGC -XX:+PrintGCDetails -XX:+PrintGCDateStamps -Xloggc:gc.log` **fails to start on 17+** ("Unrecognized VM option"). The migration: drop MaxPermSize (or use `-XX:MaxMetaspaceSize` only if needed), drop CMS (G1 is the default), and use `-Xlog:gc*:file=gc.log:time,uptime,level,tags` (decorator syntax to verify against the `java` man page).
- **Interactive:** W7 DecisionTree "which GC". Questions cover the p99 pause budget, heap size, CPU headroom, the vendor build and the JDK version; the result is a collector with its trade-offs and starter flags. Secondary: a W5-style "flag migrator" (paste flags → per-flag verdict: fatal / remapped / OK, with replacement).
- **Common mistakes:** G1 "instead of generations" [PDF Java p23, F32]. A wrong ZGC timeline [PDF Java p72, F85]. A "2 TB Shenandoah limit" [PDF Java p73, F86]. `-XX:+UseShenandoahGC` on Oracle JDK [R:jvm D7].
- **Legacy callout:** CMS (removed in 14). Non-generational ZGC and `-XX:+ZGenerational` (removed in 24). Brooks pointers in Shenandoah (replaced in 13). Serial on small machines before 27 [R:jvm A, B].
- **Go deeper:** ZGC `SoftMaxHeapSize` and allocation stalls. G1 pause-target tuning (`MaxGCPauseMillis`, to research). Epsilon for benchmarks.
- **Interview angle:** "Trading API with a p99.9 of 10 ms on a 64 GB heap: which GC, and how would you prove it works?"
- **Practice set:** Quiz (10): collector ↔ goal, version facts (CMS 14, G1 everywhere 27, ZGC generational-only 24), flag verdicts, a scenario item (a container fails to start after a base-image upgrade). Exercise: migrate a given 8-flag JDK 8 script; the expected verdict is given per flag. Flashcards: the timeline and the flags.
- **Sources:** PDF Java p22–23, 51–52, 72–73. R:jvm A, §C4, B (p22–23, p51–52, p72–73), D6, D7. NEW: no.

### 5.6 Object layout & references: headers (compact headers), strong/soft/weak/phantom, Cleaner vs finalize · S · ~30 min
- **Prereqs:** 5.4, 1.4
- **Objectives:** Estimate an object's size with and without compact headers. Explain where the identity hash lives. Choose the right reference strength for a use case. Replace `finalize()` with try-with-resources or `Cleaner` without leaking.
- **Key ideas:**
  - Compact object headers shrink headers from 96 to 64 bits. They were experimental in 24 (JEP 450), a product feature in 25 (JEP 519) and are the **default in 27** (JEP 534) [R:jvm A].
  - The identity hash is a thread-local PRNG value stored in the header on first call, not an address [PDF Java p60, F75; R:jvm §C11].
  - WeakHashMap entries vanish after the key becomes weakly reachable, but values are strong [R:ctg §C7].
  - A `Cleaner` runs after the object becomes phantom reachable, and the action must not capture the object [R:jvm §C3].
  - Finalizers have unpredictable latency and can resurrect objects. They are deprecated for removal (JEP 421); `--finalization=disabled` turns them off [R:jvm §C3, A].
  - The semantics of soft references (cleared before an OOME) are ASSUME **(to research: `java.lang.ref` package javadoc)**.
- **Worked example:** `record Point(int x, int y)`. Legacy: 12-byte header + 8 bytes of fields = 20, padded to **24 bytes**. Compact headers: 8 + 8 = **16 bytes**, saving about 33% on 10 M points (≈ 80 MB). These figures are estimates to verify with JOL (to research).
- **Interactive:** W6 CodeCompare `Cleaner`. The buggy version registers a lambda that captures `this` (never collected); the fixed version uses a static nested `State implements Runnable` [R:jvm §C3]. Secondary: a W3 reference lab where one object is held by strong, soft, weak and phantom refs. The buttons are "drop strong", "GC" and "memory pressure", and the lab shows which refs clear or enqueue.
- **Common mistakes:** Using SoftReference as a cache (use a bounded cache). Using WeakHashMap with interned String keys [R:ctg §C7]. Calling `finalize()` or `System.runFinalization()` [PDF Java p1–2].
- **Legacy callout:** `finalize()` (deprecated in 9, for removal in 18) → `Cleaner`/try-with-resources. The legacy 96-bit header → 64-bit by default in 27 [R:jvm A].
- **Go deeper:** Header bits (mark word, lock states, class pointer) (to research). Value objects (JEP 401, preview targeted for 28) [R:jvm A].
- **Interview angle:** "Your 30 GB heap is 40% small objects. What does upgrading to JDK 27 change, and what could break?" (Identity hash and locking interactions [R:jvm §C4].)
- **Practice set:** Quiz (8): size calculations, reference semantics, finalization status, a scenario item (a native-handle leak). Exercise: refactor a `finalize()` file-handle class to `AutoCloseable` + `Cleaner`. Flashcards: reference strengths and the JEP timeline.
- **Sources:** PDF Java p1–2, 60. R:jvm A, §C3, §C4, §C11. R:ctg §C7. NEW research needed: **yes** (`java.lang.ref`, JOL sizes).

### 5.7 Diagnosing production JVMs: GC logs, thread & heap dumps, JFR/JMC, memory-leak hunting · S · ~40 min
- **Prereqs:** 5.4, 5.5, 6.3
- **Objectives:** Choose the right first tool for high CPU, a hang, OOM (heap or Metaspace) and latency spikes. Capture thread dumps, heap dumps and JFR recordings with `jcmd`. Find a leak's root with the dominator tree and retained size. Handle dumps securely.
- **Key ideas (to research unless cited):**
  - Thread dumps: `jstack` / `kill -3` still work for platform threads. `jcmd <pid> Thread.dump_to_file -format=json` includes virtual threads [R:conc B (J:35), §C6]. `ThreadMXBean.findDeadlockedThreads()` sees platform threads only [R:conc §C3].
  - GC logs use unified `-Xlog:gc*` [R:jvm §C4].
  - Heap dumps: `jcmd GC.heap_dump` and `-XX:+HeapDumpOnOutOfMemoryError`. Analyse with the dominator tree and retained vs shallow size (Eclipse MAT).
  - JFR: `-XX:StartFlightRecording` or `jcmd JFR.start`, with low overhead, analysed in JMC. JDK 27 adds in-process redaction (JEP 536) [R:jvm A]. The virtual-thread pinned event is `jdk.VirtualThreadPinned` [R:conc §C6].
  - Heap dumps contain secrets, so never expose the actuator `heapdump` endpoint [R:spring-security-cloud §C10].
- **Worked example:** The heap after each full GC rises 300 → 600 → 900 MB over 3 hours. A heap dump's dominator tree shows `SessionRegistry.cache` (a static `HashMap`) retaining 700 MB across 2 M entries that are never removed on logout. The fix is a bounded, time-expiring cache plus removal on logout; the post-GC baseline is then flat.
- **Interactive:** W7 DecisionTree "symptom → tool". Each branch (high CPU, hang, OOM heap, OOM Metaspace, latency spike, container OOMKilled) ends in the first commands, what to look for, and a link to the lesson. Secondary: a W1 Stepper "leak hunt" walking through the example (GC log chart → dump → dominator → fix).
- **Common mistakes:** Restarting before capturing evidence. Treating a high heap as a leak (check the post-GC baseline). Taking one thread dump instead of 3 spaced dumps. Leaving `HeapDumpOnOutOfMemoryError` writing to a full disk.
- **Go deeper:** async-profiler flame graphs. NMT for native leaks. Continuous profiling.
- **Interview angle:** "Walk me through your last production memory issue, from the first alert to the root cause." (STAR plus tools.)
- **Practice set:** Quiz (8): tool ↔ symptom, retained vs shallow size, dump security, a scenario item (CPU at 100% with no GC activity → thread dumps). Exercise: given an excerpt from 3 thread dumps, identify a lock-contention hotspot. Flashcards: commands.
- **Sources:** PDF Java p35, 51–52. R:jvm §C4, A. R:conc B (J:35), §C3, §C6. R:spring-security-cloud §C10. NEW research needed: **yes**. Sources to consult: Oracle *Java SE Troubleshooting Guide* (JDK 25); `jcmd` man page; JEP 328 (JFR) and the JMC docs; Eclipse MAT docs (dominator tree, retained size); JEP 444 (thread dumps for virtual threads).

### 5.8 Performance methodology & JMH benchmarking · S · ~35 min
- **Prereqs:** 5.3, 4.1
- **Objectives:** Apply a measure-first loop: goal, baseline, profile, hypothesis, change, re-measure. Report latency as percentiles. Write a correct JMH benchmark (state, warm-up, forks, Blackhole). Spot microbenchmark traps: dead-code elimination, constant folding and loop optimizations.
- **Key ideas (all to research):**
  - Start from the SLO and the bottleneck. The USE method covers utilization, saturation and errors. Use percentiles rather than means.
  - JIT effects invalidate naive timing loops (link 5.3) [R:jvm §C5].
  - JMH annotations: `@Benchmark`, `@State`, `@Warmup`, `@Measurement`, `@Fork` and `@BenchmarkMode`. Return results or consume them with `Blackhole`.
  - Use JMH to settle HYPO claims from earlier lessons, such as ArrayList vs LinkedList locality and binary vs 4-ary heaps [R:ctg §C1, §C4, E10].
  - Benchmarks guide decisions; production profiling confirms them.
- **Worked example:** A naive `for` loop timing `Math.log(x)` whose result is discarded reports ~0 ns per op, because the JIT removes the dead code. The JMH version returns the value (or uses `Blackhole.consume`), forks 2 JVMs with warm-up, and reports a realistic, hardware-dependent score with error bars. The page shows illustrative numbers clearly labelled "not measured here".
- **Interactive:** W6 CodeCompare "broken benchmark": the naive timer next to a JMH class, with the fix explained per trap (DCE, constant folding, no warm-up, single fork). Secondary: a W5 Calculator "percentiles from a sample", where pasting latencies gives p50, p95, p99 and the mean, showing how the mean hides the tail.
- **Common mistakes:** Optimizing without a profile. Comparing means. Benchmarking in the IDE with a debugger attached. Generalizing a microbenchmark to a system.
- **Go deeper:** Coordinated omission. Load testing (link 19.1 / 18.4). JMH profilers (`-prof gc`).
- **Interview angle:** "A teammate claims a stream is 3× slower than a loop based on a `System.nanoTime` test. Review the claim."
- **Practice set:** Quiz (8): identify the trap in 4 snippets, percentile reasoning, JMH annotations, a scenario item (a regression detected in production but not in the benchmark). Exercise: write a JMH benchmark for `ArrayList` vs `LinkedList` iteration over 10⁶ Integers, then report and interpret it (no expected numbers; the expected *shape* is given as HYPO). Flashcards: traps and annotations.
- **Sources:** R:jvm §C5. R:ctg §C1, E10. NEW research needed: **yes**. Sources to consult: OpenJDK JMH samples (`JMHSample_08_DeadCode`, `_09_Blackholes`, `_10_ConstantFold`, `_11_Loops`); Shipilev, "Nanotrusting the Nanotime"; Brendan Gregg, USE method; async-profiler README; Gil Tene on coordinated omission (HdrHistogram).

---

## Widget usage summary (M4–M5)

| Widget | Lessons |
|---|---|
| W1 Stepper | 5.1, 5.2, 5.7 (secondary) |
| W2 StateMachine | 5.3 |
| W3 Simulator | 4.4 (ring buffer, secondary), 5.4, 5.6 (reference lab, secondary) |
| W4 AlgoViz | 4.1 (secondary), 4.2–4.18 (primary in all) |
| W5 Calculator | 4.1, 4.9 (secondary), 4.18 (bit playground), 5.5 (flag migrator), 5.8 (secondary) |
| W6 CodeCompare | 4.2, 4.3, 4.5, 4.19 (gallery), 5.6, 5.8 |
| W7 DecisionTree | 5.3 (secondary), 5.5, 5.7 |

**W4 renderer needs these modes** (flag for the Phase 4 build plan): array, linked list with pointers, binary tree, multi-key nodes (B+ tree), trie, graph with a side table, grid (A*), DP table, recursion/search tree. That is the widest engine in the course, so build it first among the M4 widgets.

## Open questions
1. **Height/diameter units.** This file teaches edges with a toggle. Confirm, or choose nodes to match the PDF [R:ctg D6].
2. **Unsourced items to research** (Phase 2 E6/E7): red-black invariants, lazy propagation, bridges and articulation points, Morris traversal, JLS init triggers, `java.lang.ref` semantics, JOL object sizes under compact headers, `-Xlog` decorator syntax.
3. **4.7 is dense** (traversals + BST + diameter). Splitting it into 4.7a and 4.7b would add one lesson to the total of 163. Decide whether to split.
4. **4.12 lists 4.18 as a prerequisite** (bit tricks) although 4.18 comes later. Either move the bit idioms into 4.12 or reorder the two lessons.
5. **5.8 needs numbers that are honestly unmeasured.** Should Phase 4 run JMH locally on JDK 17 (the only local JDK) and label the results "measured on 17", or show no numbers?
