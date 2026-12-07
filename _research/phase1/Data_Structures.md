# Inventory: Data_Structures_29Dec25.pdf (25 pages)

Source text: `scratchpad\text\Data_Structures_29Dec25.txt` (1381 lines, read in full). No images in this PDF.
Phase: 1 (read-only inventory). Claims about Java/JDK behaviour below come from the reviewer's own knowledge and are marked **verify in Phase 2** where they matter.

---

## 1. One-line description

Java Collections cheat sheet (default capacities of List/Queue/Set/Map implementations) followed by hand-written "from scratch" implementations of ArrayList, singly linked list (with loop/middle/palindrome algorithms), Vector, Stack, HashSet, HashMap, Binary Tree and Binary Search Tree, with short Big-O notes.

---

## 2. Topic index (every page accounted for)

| Pages | Topic | Subtopics |
|---|---|---|
| 1 (top) | Table of contents | A. List (ArrayList, LinkedList, Vector, Stack); B. Queue (PriorityQueue, "Dequeue", "ArrayDequeue"); C. Set (HashSet, "LinkedHastSet", SortedSet, TreeSet); D. Map (HashMap, LinkedHashMap, "Sortedmap", TreeMap). Note: the TOC does **not** list Binary Tree / BST, which fill p18-25. |
| 1-3 (top) | "Sizes of different structures": default capacity per collection | ArrayList (0 -> 10 on first add, lazy allocation), LinkedList (no capacity, doubly linked, per-node allocation), Vector (10, doubles), Stack (extends Vector, 10), Queue interface (implementation-dependent), PriorityQueue (11, binary heap on array), ArrayDeque (16, circular array, "always power of two"), HashSet (16 / 0.75, backed by HashMap), LinkedHashSet (16 / 0.75, backed by LinkedHashMap), SortedSet interface, TreeSet (red-black tree, no capacity), HashMap (16 / 0.75, capacity = buckets), LinkedHashMap (16 / 0.75, insertion or access order), SortedMap interface, TreeMap (red-black tree, no capacity) |
| 3 | Summary table "Collection / Default Capacity / Size" | 15 rows, repeats p1-3 bullets |
| 3-5 | List > ArrayList: `CustomArrayList<T>` | backing `Object[]`, INITIAL_SIZE 10, add/get/contains/remove/removeAt (System.arraycopy shift)/clear/ensureCapacity (2x growth)/toString; `ArrayListDemo` main |
| 5-9 | List > LinkedList (custom **singly** linked list) | Method list (insert, insertAt, show, size, detectLoop, numberOfNodesInLoop, getLoopStartNode, removeLoop, deleteNthNodeFromEnd, getMiddleNode, reverseLinkedList, isPalindrome); `Node`; Floyd's cycle detection (tortoise/hare); loop length; loop start node (reset slow to head); loop-aware size(); iterative reversal; middle node; delete Nth from end (two-pass via size); palindrome via middle + reverse second half; `LinkedListDemo` main |
| 9-12 | List > Vector: `VectorDemo<E>` | synchronized methods, INITIAL_CAPACITY 10, ensureCapacity (1.5x growth), checkIndex, add/get/remove(int)/remove(Object)/set/size/isEmpty/clear/indexOf/contains; main with expected-output comments |
| 12-13 | List > Stack: `StackDemo<E>` | linked-node stack (top pointer), push/pop/peek/isEmpty/size; main with expected-output comments |
| 13-15 (top) | Set > HashSet: `CustomHashSet<T> implements Iterable<T>` | Big-O bullets (add/contains/remove O(1)); backed by `HashMap<T, Boolean>`; custom inner `HashSetIterator` (hasNext/next/remove with IllegalStateException guard); note: swap HashMap for LinkedHashMap to keep insertion order |
| 15-18 (top) | Map > HashMap: theory + `HashMapDemo.HashMapCustom<K,V>` | "array of LinkedList", hashing to bucket index, load factor λ = n/N, threshold K, rehashing (double buckets, re-insert), put O(λ); code: N=4 buckets, K=2.0, hashing (`Math.abs(hashCode) % N`), searchInLinkedList, rehashing, put/get/containsKey/remove/keySet/isEmpty; main with cricket players |
| 18-22 (top) | Binary Tree: theory + `BinaryTreeDemo` | build from preorder array with -1 as null; preorder/inorder/postorder (DFS, recursive); level order (BFS, queue + null as line separator); all O(n); count nodes; sum of nodes; height; diameter O(n^2) (3 cases) and optimized O(n) with `TreeInfo(ht, dia)`; subtree of another tree (isIdentical + isSubTree); "sum of nodes at Kth level" (listed, **not implemented**); main builds tree only |
| 22-25 | Binary Search Tree: theory + `BinarySearchTree` | BST property, inorder = sorted, search O(H); build (insert), inorder print, search, delete (3 cases: leaf, one child, two children via inorder successor), print in range [X, Y], root-to-leaf paths (backtracking with ArrayList); main with values {8,5,3,1,4,6,10,11,14} |

Page-by-page check: p1 TOC + capacities; p2 capacities; p3 capacities end + table + CustomArrayList start; p4 CustomArrayList; p5 CustomArrayList end + demo + LinkedList method list + Node; p6-8 LinkedList methods; p9 LinkedList end + demo + Vector start; p10-11 Vector; p12 Vector main end + Stack; p13 Stack main + HashSet start; p14 HashSet; p15 HashSet end + HashMap theory + code start; p16-17 HashMap code; p18 HashMap main end + Binary Tree theory + code start; p19-21 Binary Tree code; p22 Binary Tree main + BST theory + code start; p23-24 BST code; p25 BST main. All 25 pages covered.

---

## 3. Artifacts

### 3a. Tables

| # | Page | Table | Notes |
|---|---|---|---|
| T1 | 3 | "Collection / Default Capacity / Size" (15 rows: ArrayList 0 -> 10 on first add; LinkedList no capacity; Vector 10; Stack 10; Queue depends; PriorityQueue 11; ArrayDeque 16; HashSet 16; LinkedHashSet 16; SortedSet depends; TreeSet no capacity; HashMap 16; LinkedHashMap 16; SortedMap depends; TreeMap no capacity) | Extracted as flat lines (two columns collapsed into "Name value"). Needs re-tabling. Missing columns worth adding: growth factor, load factor, ordering, nulls allowed, thread-safe, backing structure, Big-O. |

No other tables. (The p1 TOC and p5 LinkedList method list are bullet lists, not tables.)

### 3b. Formulas / numeric rules

| # | Page | Formula / rule | Status |
|---|---|---|---|
| F1 | 1 | ArrayList default capacity 0, becomes 10 on first `add()` | Correct for JDK 8+ no-arg constructor (lazy `DEFAULTCAPACITY_EMPTY_ELEMENTDATA`). ArrayList growth rule (1.5x: `old + (old >> 1)`) **not stated**. |
| F2 | 1 | Vector default 10, "doubles when full" | Correct (when `capacityIncrement` = 0; otherwise grows by `capacityIncrement`). |
| F3 | 1 | Stack = Vector capacity 10 | Correct. |
| F4 | 2 | PriorityQueue default 11 | Correct (`DEFAULT_INITIAL_CAPACITY = 11`). Growth rule (roughly double +2 while < 64, then +50%) not stated. Verify in Phase 2. |
| F5 | 2 | ArrayDeque default 16, "capacity is always a power of two" | Outdated, see Q-F3. |
| F6 | 2 | HashSet / LinkedHashSet / HashMap / LinkedHashMap: capacity 16, load factor 0.75 | Correct defaults. Derived threshold (16 x 0.75 = 12, resize on the 13th entry, capacity doubles to 32) **not stated**. |
| F7 | 15 | λ = n / N (nodes / buckets); rehash when λ > K | Conceptually correct (this is the load factor). Java's K is 0.75 by default; the custom code uses K = 2.0 and N = 4. |
| F8 | 15 | `put()` is O(λ) | Expected O(1 + λ), O(1) when λ is bounded by resizing. Thin. |
| F9 | 15 / 16 | Custom hashing `Math.abs(key.hashCode()) % N`; rehash to `N * 2` buckets | See bugs Q-C10/Q-C11. Real HashMap: `hash = h ^ (h >>> 16)`, `index = (n - 1) & hash`, n always a power of two. Verify in Phase 2. |
| F10 | 13 | HashSet add/contains/remove O(1) | Average case only; see Q-F8. |
| F11 | 18 | All tree traversals O(n) | Correct. Space O(h) recursion stack not stated. |
| F12 | 18, 20-21 | Diameter naive O(n^2), optimized O(n); diameter = max(dia(left), dia(right), ht(left)+ht(right)+1) | Correct (counts nodes, not edges). |
| F13 | 22 | BST search O(H) | Correct; should add O(log n) balanced vs O(n) skewed. |

Formulas **missing** that the interactive page should add (all verify in Phase 2): HashMap `threshold = capacity * loadFactor`; `TREEIFY_THRESHOLD = 8`, `UNTREEIFY_THRESHOLD = 6`, `MIN_TREEIFY_CAPACITY = 64`; ArrayList growth `newCap = old + (old >> 1)`; capacity for n expected entries `ceil(n / 0.75)` (or JDK 19+ `HashMap.newHashMap(n)`).

### 3c. Code blocks

| # | Pages | Code | What it demonstrates |
|---|---|---|---|
| C1 | 1 | `List<Integer> list = new ArrayList<>(); list.add(1);` | Lazy allocation to capacity 10 |
| C2 | 1 | `new LinkedList<>()` | No capacity |
| C3 | 1 | `new Vector<>()` | Capacity 10 |
| C4 | 1 | `new Stack<>()` | Capacity 10 |
| C5 | 1 | `Queue<Integer> queue;` | Interface only (declaration, no instance) |
| C6 | 2 | `new PriorityQueue<>()` | Capacity 11 |
| C7 | 2 | `new ArrayDeque<>()` | Capacity 16 |
| C8 | 2 | `new HashSet<>()` | Capacity 16 |
| C9 | 2 | `new LinkedHashSet<>()` | Capacity 16 |
| C10 | 2 | `SortedSet<Integer> set;` | Interface only |
| C11 | 2 | `new TreeSet<>()` | Red-black tree |
| C12 | 2 | `new HashMap<>()` | Capacity 16 |
| C13 | 2 | `new LinkedHashMap<>()` | Capacity 16 |
| C14 | 2 | `SortedMap<Integer, String> map;` | Interface only |
| C15 | 3 | `new TreeMap<>()` | Red-black tree |
| C16 | 3-5 | `class CustomArrayList<T>` (~100 lines) | Array-backed dynamic list: add, get with bounds check, linear contains/remove, removeAt with `System.arraycopy` shift and nulling the freed slot, clear, ensureCapacity (2x), toString |
| C17 | 5 | `ArrayListDemo.main` | add 10/20/30/40, print, remove(40), print size |
| C18 | 5-9 | `class Node` + custom `class LinkedList` (~200 lines) | Singly linked list: append, insert at position, loop-aware size, show, Floyd cycle detection, loop length, loop start, removeLoop, iterative reverse, middle node, delete Nth from end, palindrome check |
| C19 | 9 | `LinkedListDemo.main` | Inserts 10..70; commented-out line creates a loop; prints size |
| C20 | 9-12 | `VectorDemo<E>` incl. main (~130 lines) | Synchronized array list: ensureCapacity (1.5x), checkIndex, add/get/remove/set/indexOf/contains/clear; main with `/* Output: */` comments |
| C21 | 12-13 | `StackDemo<E>` incl. main (~85 lines) | Linked-node stack push/pop/peek/size/isEmpty; main with `// Output:` comments |
| C22 | 13-15 | `CustomHashSet<T> implements Iterable<T>` (~70 lines) | Set on top of HashMap (`put(e, true) == null` idiom), custom Iterator with remove-state guard |
| C23 | 15-18 | `HashMapDemo` / `HashMapCustom<K,V>` incl. main (~160 lines) | Separate chaining with `LinkedList<Node>[]` buckets, load-factor-triggered rehash, CRUD, keySet |
| C24 | 18-22 | `BinaryTreeDemo` (~200 lines) | Build from preorder with -1 sentinels, 4 traversals, count/sum/height, diameter O(n^2) and O(n), isIdentical/isSubTree; main builds tree `{1,2,4,-1,-1,5,-1,-1,3,-1,6,-1,-1}` |
| C25 | 22-25 | `BinarySearchTree` (~140 lines) | insert, inorder, search, delete (3 cases + inorderSuccessor), printInRange, printRoot2Leaf (backtracking), main |

**Counts:** 25 code blocks (15 one-to-two-line snippets on p1-3, 10 substantial programs), 1 table, ~13 formula/numeric rules.

Expected outputs (computed by reviewer by hand-tracing; verify by running in Phase 2) that the page can show as worked examples, because the PDF mostly omits them:
- C17: `[10 , 20 , 30 , 40]`, `4`, `[10 , 20 , 30]`, `3`.
- C19: prints `Loop not detected` (side effect of size()) then `7`.
- C20 / C21: the PDF's inline `Output:` comments are correct as traced.
- C23 (N=4): bucket of 18 = 2, 10 = 2, 7 = 3 -> prints `18 Virat Kohli`, `10 Sachin Tendulkar`, `7 MS Dhoni`, then `MS Dhoni`, then `null`.
- C24 tree: `1(2(4,5), 3(-,6))` -> preorder `1 2 4 5 3 6`; inorder `4 2 5 1 3 6`; postorder `4 5 2 6 3 1`; levels `1 / 2 3 / 4 5 6`; count 6; sum 21; height 3; diameter 5 nodes (4-2-1-3-6). Main only prints `Root Node: 1`.
- C25: inorder `1 3 4 5 6 8 10 11 14`; `true`; after delete(5) `1 3 4 6 8 10 11 14`; range [3,12] `3 4 6 8 10 11`; paths `8->6->3->1->`, `8->6->3->4->`, `8->10->11->14->` (note: range output and first path print on the same line because printInRange emits no newline).

---

## 4. Quality issues

Confidence: high / med / low. "V2" = verify in Phase 2.

### 4a. Text-extraction glitches

| ID | Page | Quote | Problem | Conf. |
|---|---|---|---|---|
| Q-X1 | 3-25 (all code) | `       if (null == head)` / `       System.out.println(list.toString());` | Indentation shifted on many lines that follow a blank line (7-space offset instead of 8/12). All code needs re-formatting before display. | high |
| Q-X2 | 3-25 | (page markers inside methods, e.g. p3->4 in `CustomArrayList`, p5->6 inside `class LinkedList {`) | Code blocks split across page boundaries; must be stitched by class, not by page. | high |
| Q-X3 | 3 | `ArrayList 0 → 10 on first add` ... | Table T1 flattened into lines; columns lost. | high |
| Q-X4 | 18 | `a. Build Tree ... b. Preorder Traversal ... a. Root b. Left subtree c. Right subtree c. Inorder traversal` | Nested list levels lost; letter sequences a/b/c restart inside items, making the outline ambiguous. | high |
| Q-X5 | 22 | `Delete a Node:\n        Cases:` | Stray indentation; minor. | low |

### 4b. Typos / naming

| ID | Page | Quote | Problem | Conf. |
|---|---|---|---|---|
| Q-T1 | 1 | `b. Dequeue` | Java interface is `Deque` ("deck"); "dequeue" is the remove operation. | high |
| Q-T2 | 1 | `c. ArrayDequeue` | Should be `ArrayDeque`. (p2 spells it correctly.) | high |
| Q-T3 | 1 | `b. LinkedHastSet` | Should be `LinkedHashSet`. | high |
| Q-T4 | 1 | `c. Sortedmap` | Should be `SortedMap`. | high |
| Q-T5 | 15 | `constainsKey(), ... keyset()` | `containsKey()`, `keySet()`. | high |
| Q-T6 | 9 | `public boolean isPlaindrome(Node head)` | Method name typo `isPalindrome` (p5 list spells it right). | high |
| Q-T7 | 5 vs 7-8 | list says `numberOfNodesInLoop`, `getLoopStartNode`, `getMiddleNode` | Code names are `getNodeCountInLoop`, `loopStartNode`, `middleNode`; list and code disagree. | high |
| Q-T8 | 15 | `(thus, we get implementation of LinkedHashMap)` | Should say **LinkedHashSet** (swapping HashMap for LinkedHashMap inside a set gives an insertion-ordered set). | high |
| Q-T9 | 5-9 | `class LinkedList {` | Custom class shadows `java.util.LinkedList`; the same name is then used on p19 as `Queue<Node> q = new LinkedList<>()` (java.util). Confusing; also it is singly linked while the p1 text says LinkedList is doubly linked. Rename e.g. `SinglyLinkedList`. | med |
| Q-T10 | 17 | `map.put(07, "MS Dhoni");` | `07` is an octal literal (works, = 7); `08`/`09` would not compile. Good trivia, but likely unintentional. | high |

### 4c. Factual errors and code bugs

| ID | Page | Quote | Problem | Conf. |
|---|---|---|---|---|
| Q-F1 | 4 (C16) | `Arrays.copyOf(this.array, newCapacity);` | Result is discarded, so the array **never grows**; the 11th `add()` throws `ArrayIndexOutOfBoundsException`. Must be `this.array = Arrays.copyOf(...)`. | high |
| Q-F2 | 10 (C20) | `Arrays.copyOf(array, newCapacity);` | Same bug in VectorDemo: never grows. | high |
| Q-F3 | 4 vs 10 vs 1 | CustomArrayList: `newCapacity = oldCapacity * 2`; VectorDemo: `oldCapacity + (oldCapacity >> 1)`; p1: "Vector ... Doubles when full" | Growth factors are **swapped**: real ArrayList grows 1.5x, real Vector doubles. The VectorDemo also contradicts the PDF's own p1 claim. | high |
| Q-F4 | 3 vs 1 | `this.array = new Object[INITIAL_SIZE];` (eager) vs p1 "does not allocate memory immediately" | Custom ArrayList allocates eagerly, contradicting the lazy-allocation point on p1. Label as simplification or make lazy. | med |
| Q-F5 | 2 | `ArrayDeque ... Default initial capacity: 16 ... Capacity is always a power of two` | Outdated: the JDK 9 rewrite of ArrayDeque dropped the power-of-two requirement; no-arg constructor allocates 16 + 1 slots. V2. | med |
| Q-F6 | 2 | `HashMap<Integer, String> map = new HashMap<>(); // capacity = 16` (also HashSet, LinkedHashMap, LinkedHashSet) | HashMap's table is allocated **lazily** on the first `put()` (like ArrayList); the comment implies an eager 16-bucket array. The PDF calls out laziness for ArrayList but not HashMap. V2. | high |
| Q-F7 | 15 | `Different types of hashing techniques are SHA1, SHA256, etc.` | Wrong/misleading: HashMap uses `key.hashCode()` spread with `h ^ (h >>> 16)` and indexes with `(n-1) & hash`. SHA-1/SHA-256 are cryptographic hashes, not used by HashMap. | high |
| Q-F8 | 15 | `HashMap is basically an array of LinkedList.` | Since Java 8, a bucket chain becomes a red-black tree (TreeNode) when it has >= 8 entries **and** table capacity >= 64 (else the table is resized instead); it converts back at <= 6. Buckets are singly linked `Node`s, not `java.util.LinkedList`. Missing entirely. V2 for constants. | high |
| Q-F9 | 13, 15 | `Insert / add – O(1)` ... `O(1): put(), get(), ...` | Average/amortized only. Worst case O(n) per chain, or O(log n) with treeified bins (when keys are Comparable). Not stated. | high |
| Q-F10 | 15 | `O(1): ... keyset(), isEmpty()` | Real `keySet()` returns an O(1) view, but iterating it is O(n + capacity). The custom `keySet()` (p17) builds an ArrayList in O(N + n). Inconsistent. | med |
| Q-F11 | 16 (C23) | `if (buckets[bucketIndex].get(i).key == key)` | Uses reference equality `==` instead of `equals()`. Works for the demo only because Integers -128..127 are cached; fails for `new String(...)` keys or Integer > 127 (e.g. put(1000,...) then get(1000) returns null). Good link to the equals/hashCode contract (Java PDF p60). | high |
| Q-F12 | 16 (C23) | `buckets = new LinkedList[N * 2]; ... put(node.key, node.value);` | `rehashing()` never updates `N` (so `hashing()` keeps using `% 4` and half the new buckets go unused) and never resets `n` (re-inserting via `put()` increments `n` again, so λ stays above K, which triggers a nested rehash from inside the rehash loop, probably recursing until `StackOverflowError`). The demo inserts only 3 keys, so the bug is never hit. Fix: `N = N*2; n = 0;` before re-inserting. Hand-traced; V2 by running. | high |
| Q-F13 | 15 (C23) | `return Math.abs(key.hashCode()) % N;` | `Math.abs(Integer.MIN_VALUE)` is negative, which gives a negative index and an AIOOBE. A `null` key throws NPE (java.util.HashMap allows one null key). Use `(h & 0x7fffffff) % N` or `Math.floorMod`. | med |
| Q-F14 | 16 (C23) | `buckets[bucketIndex].get(i)` inside a `for` over `size()` | `LinkedList.get(i)` is O(i), so each bucket scan is O(k^2). Use an iterator or for-each. | med |
| Q-F15 | 6 (C18) | `insertAt`: `for (...) temp = temp.next; if (null == temp.next) { ... out of bounds }` | (a) NPE when position > length or head is null; (b) inserting at the tail (position == size) is wrongly rejected as out of bounds. | high |
| Q-F16 | 8 (C18) | `public void removeLoop(Node loopStartNode) { loopStartNode.next = null; }` | Wrong: it cuts the list right after the loop start, dropping the rest of the cycle. Correct approach: find the last node of the cycle (the one whose `next == loopStart`) and set **its** `next = null`. | high |
| Q-F17 | 6-7 (C18) | `size()`: `while (temp.next != loopStartNode) ... return count + nodesInLoop;` | Double-counts when the loop starts at head (e.g. 1->2->3->1 returns 6, should be 3). Also prints "Loop not detected" on every size() call for normal lists (side effects from helper). | med |
| Q-F18 | 8-9 (C18) | `deleteNthNodeFromEnd`: `if (this.head.next == null) return null;` and loop `i < this.size() - n` | Single-node list: returns null without deleting. n == size (delete head): deletes the 2nd node instead. Two-pass via size(); the classic interview answer is one-pass two-pointer (gap of n). | high |
| Q-F19 | 8-9 (C18) | `reverseLinkedList(Node head) { this.head = head; ... this.head = prev; }` used by `isPlaindrome` | Reversing the second half overwrites the list's `head` field and never restores the second half, so after a palindrome check the list object is corrupted. | high |
| Q-F20 | 10-11 (C20) | `remove(int index)`: `size--;` (no `array[size] = null`) | Leaves a stale reference (memory loitering) in the vacated slot. Compare CustomArrayList, which does null it out. | high |
| Q-F21 | 11 (C20) | `remove(Object)`, `indexOf`, `clear` loop `i < array.length` | Should loop to `size`. Stale slots beyond `size` can match, so `remove(Object)` then calls `remove(i)` with `i >= size` and gets an IOOBE. Also `o.equals(...)` throws NPE for `o == null`. | high |
| Q-F22 | 12 (C21) | `public E peek() { return top.data; }` | NPE on empty stack, inconsistent with `pop()` which throws IllegalStateException (java.util.Stack throws EmptyStackException). | med |
| Q-F23 | 4 (C16) | `if (this.array[i].equals(element))` | NPE if a null element was added; java.util.ArrayList supports nulls. | med |
| Q-F24 | 14 (C22) | `if (nextElement == null) throw new IllegalStateException(...)` | Uses null as "no current element" sentinel; HashSet allows a null element, so `remove()` right after `next()` returned null wrongly throws. Use a boolean flag. | low |
| Q-F25 | 18 | `Approach 1: Height of left sub tree. Approach 2: Height of right sub tree.` | Text contradicts code: cases 1 and 2 are the **diameter** of the left/right subtree (`diameter(root.left)`), not its height. | high |
| Q-F26 | 18 | `Diameter of a tree – number of nodes in the longest path` | Defined in nodes; LeetCode 543 and most interviews use **edges** (answer differs by 1). Flag the convention. Height likewise counts nodes (leaf = 1). | med |
| Q-F27 | 19 (C24) | `static int index = -1;` | Static counter is never reset, so building a second tree in the same JVM reads past the array. Make it an instance field or pass an index holder. | med |
| Q-F28 | 21 (C24) | `public TreeInfo diameter2(Node root)` | Non-static while every other helper is static; can't be called from static `main` without an instance. | low |
| Q-F29 | 23 (C25) | `delete(Node root, int val) { if (root.data > val) ...` | No `root == null` guard, so deleting a value that is not present throws NPE. | high |
| Q-F30 | 25 (C25) | `delete(root, 5);` | Return value ignored; works here but deleting the root (0/1 child) would leave `root` stale. Teach `root = delete(root, x)`. | med |
| Q-F31 | 22 | `b. One child – point child of root to parent of root.` | Garbled; should be "replace the node with its only child (the parent now points to that child)". | med |
| Q-F32 | 2 | `TreeSet is backed by a Red-Black Tree.` | Strictly: TreeSet is backed by a `TreeMap` (NavigableMap), which is a red-black tree. Minor precision. | low |

### 4d. Outdated statements (as of Dec 2026)

| ID | Page | Quote / gap | Problem | Conf. |
|---|---|---|---|---|
| Q-O1 | 1-3 | Hierarchy uses SortedSet / SortedMap only | Since **Java 21** (JEP 431), `SequencedCollection`, `SequencedSet`, `SequencedMap` sit above List/Deque/LinkedHashSet/SortedSet/LinkedHashMap/SortedMap (`getFirst()`, `getLast()`, `reversed()`, `addFirst()`, `putFirst()`...). Also `NavigableSet`/`NavigableMap` (Java 6) are what TreeSet/TreeMap actually implement. Missing. V2. | high |
| Q-O2 | 2 | `ArrayDeque ... always a power of two` | Pre-JDK 9 behaviour (see Q-F5). V2. | med |
| Q-O3 | 1, 9-13 | Vector/Stack presented without caveat | Legacy (Java PDF p8 says so). Modern advice: `ArrayList` (+ `Collections.synchronizedList`/`CopyOnWriteArrayList` when shared) and `Deque<E> stack = new ArrayDeque<>()` instead of `Stack` (the Stack javadoc itself recommends Deque). | high |
| Q-O4 | 2 | Sizing advice absent | JDK 19+ `HashMap.newHashMap(int)`, `HashSet.newHashSet(int)`, `LinkedHashMap.newLinkedHashMap(int)` size for an expected number of mappings, avoiding the classic `new HashMap<>(n)` under-sizing mistake. V2. | med |
| Q-O5 | all | No immutable factories | `List.of`/`Set.of`/`Map.of` (Java 9), `List.copyOf` (Java 10), `Stream.toList()` (Java 16): null-hostile, unmodifiable. | med |

### 4e. Thin explanations

| ID | Page | Topic | What is missing |
|---|---|---|---|
| Q-H1 | 1-2 | Every collection | One-line descriptions only; no ordering, null-handling, thread-safety, fail-fast iterator / `ConcurrentModificationException`, or Big-O per operation. |
| Q-H2 | 15 | HashMap internals | No hash spreading, `(n-1) & hash`, power-of-two capacity, resize at threshold 12, treeification, null key, equals/hashCode contract, `Hashtable` vs `HashMap` vs `ConcurrentHashMap`. This is the most-asked interview topic in this area. |
| Q-H3 | 1-2 | Queue / Deque / PriorityQueue / ArrayDeque | Listed in the TOC but **no section, no code, no operations** (offer/poll/peek vs add/remove/element, heap sift-up/down, circular buffer head/tail). |
| Q-H4 | 2-3 | TreeSet / TreeMap / SortedSet / SortedMap / LinkedHashMap | TOC entries with no dedicated section: no Comparable/Comparator requirement, no floor/ceiling/headMap/tailMap, no LRU cache via `LinkedHashMap(accessOrder=true)` + `removeEldestEntry`. |
| Q-H5 | 22 | BST | No balance discussion (skewed BST degrades to O(n), so Java uses red-black trees in TreeMap and in HashMap bins). |
| Q-H6 | 18 | Level order | "Null is used to print new line" explained only tersely; the size-per-level loop is the more common idiom. |
| Q-H7 | 22 | Root-to-leaf | `Root to leaf paths: Preorder (...), Remove` is cryptic: the "Remove" is the backtracking step. |
| Q-H8 | 15 | put O(λ) | No explanation of amortized cost of resizing. |

### 4f. Missing worked examples

- No expected output for C17, C19, C23, C24, C25 (C20/C21 do have them). Hand-traced outputs are in section 3c.
- C19 only demonstrates `size()`; loop detection/start/removal, reverse, middle, Nth-from-end, palindrome are never called.
- C24 `main` only prints the root; none of the traversals, height, diameter or subtree check are exercised.
- "Sum of nodes at Kth level" (p18, item 6) is listed but **not implemented**.
- No complexity summary table (operation x collection).
- No example of a HashMap resize or collision with concrete numbers.

### 4g. Internal duplicates

| Pages | Duplicate |
|---|---|
| 1-3 vs 3 | The bullet capacities and the summary table T1 carry identical data. |
| 7-8 | Floyd tortoise/hare loop repeated three times (`detectLoop`, `getNodeCountInLoop`, `loopStartNode`); could share one `meetingPoint()` helper. |
| 19 vs 23 | `inorder()` implemented twice (BinaryTreeDemo, BinarySearchTree). |
| 5, 12, 18, 22 | Four separate `Node` classes (list, stack, tree, BST): fine pedagogically, but name-clash prone. |

---

## 5. Overlaps with other PDFs in the set

| Topic | This PDF | Other PDF (page) | Note |
|---|---|---|---|
| Legacy collections (Vector, Stack, Hashtable) | p1, 9-13 | Java p8 ("legacy classes: Vector, Stack, HashTable, Properties, Dictionary") | Merge: Java PDF supplies the "avoid in new code" caveat. |
| equals()/hashCode() contract | p13-17 (HashSet/HashMap) | Java p60 | Directly explains bug Q-F11; link the two. |
| Comparable vs Comparator | p2-3 (TreeSet/TreeMap/PriorityQueue ordering, implied) | Java p58-59; Java p42-45 (`Collections.sort` with lambdas, `Comparator.comparing`); Design_Patterns p24 (Strategy = `Collections.sort(list, comparator)`) | Needed prerequisite for sorted collections. |
| Concurrent collections | none (gap) | Java p26 (ConcurrentHashMap, BlockingQueue), Java p27-28 (ArrayBlockingQueue, LinkedBlockingQueue, PriorityBlockingQueue, ConcurrentLinkedQueue), Java p42 (race conditions even with ConcurrentHashMap) | Fill DS thread-safety gap from Java PDF. |
| Immutable / defensive-copy lists | none (gap) | Java p5 (`Collections.unmodifiableList(List.copyOf(...))`) | |
| Autoboxing in collections | p16 (`==` on Integer keys) | Java p59 (boxing for `ArrayList<Integer>`) | Integer cache explains why the demo "works". |
| Generics with collections | all generic classes | Java p51 (wildcards `? extends` / `? super` with List) | |
| Iterator | p13-15 (`HashSetIterator`) | Design_Patterns p34 (Iterator pattern) | |
| Big-O / searching / sorting | p13, 15, 18, 22 | Code p19-22 (bubble/selection/insertion/merge/quick sort complexities; linear O(N) vs binary search O(log N)) | Combine into one Big-O comparison view. |
| HashMap/HashSet in coding problems | p13-18 | Code p1 (memoized Fibonacci HashMap), p4-5 (HashSet palindromes, anagram grouping `computeIfAbsent`), p12-18 (LinkedHashMap with `groupingBy`, `toMap` merging), p19, p25-27 (majority element, union with HashSet, itinerary) | Good "apply it" exercises. |
| Palindrome | p9 (linked list) | Code p3-5 (string/number palindromes) | |
| HashSet in entities | p13 | Hibernate p12-14 (`Set<Employee> = new HashSet<>()` in mappings) | equals/hashCode for entities in sets. |
| Collections in config | — | Spring p5, p14 (`util:list` ArrayList, `util:map` HashMap) | Minor. |
| Pointers / linked lists | p5-9 | Java p4 (pointers mention linked lists) | Minor. |

---

## 6. Prerequisites per major topic

| Topic | Prerequisites |
|---|---|
| Default capacities / collection overview (p1-3) | Java generics basics; interfaces vs classes; arrays; what "capacity" vs "size" means; amortized analysis (for growth). |
| CustomArrayList (p3-5) | Arrays, `System.arraycopy`, `Arrays.copyOf`, generics + unchecked casts, exceptions (IOOBE), Big-O. |
| Linked list algorithms (p5-9) | References/nodes, iteration, Floyd's tortoise-and-hare proof idea (why resetting slow to head finds the loop start), two-pointer technique. |
| Vector (p9-12) | ArrayList internals, `synchronized` / intrinsic locks / reentrancy (Java PDF concurrency pages). |
| Stack (p12-13) | Linked nodes, LIFO; Deque API for the modern alternative. |
| HashSet (p13-15) | HashMap API, `Iterable`/`Iterator` contract (incl. `remove()` semantics), equals/hashCode (Java p60). |
| HashMap (p15-18) | hashCode/equals contract, modulo / bit masking, load factor, amortized resize cost, linked lists, (for Java 8+ internals) red-black trees at a conceptual level, autoboxing + Integer cache. |
| Binary Tree (p18-22) | Recursion and the call stack, queues (BFS), DFS orders, height/depth definitions. |
| BST (p22-25) | Binary tree traversals, recursion returning a new subtree root, inorder successor, balanced vs skewed trees. |

Suggested learning order: Big-O -> arrays/ArrayList -> linked list -> stack/queue/deque -> hashing (equals/hashCode) -> HashSet/HashMap -> trees -> BST -> (TreeMap/red-black, PriorityQueue/heap as extensions).

---

## 7. Candidate interactive visuals / simulators

1. **ArrayList growth animation**: add elements one by one; show size vs capacity bars, the lazy 0 -> 10 allocation, 1.5x growth (10 -> 15 -> 22 -> 33), copy cost per resize, amortized-O(1) running total. Toggle "Vector mode" (2x) to contrast, and a "bug mode" replaying the PDF's discarded `Arrays.copyOf` to show the AIOOBE.
2. **HashMap bucket / resize / treeify simulator**: type keys (or pick ints/strings); show `hashCode` -> spread `h ^ (h>>>16)` -> `(n-1) & hash` -> bucket; chains grow; threshold line (cap x 0.75); resize at 13th entry with entries splitting into "lo/hi" buckets; force collisions to show chain >= 8 treeifying only once capacity >= 64 (otherwise resize first). Side panel: the PDF's custom `% N` with K = 2.0 variant, and a "== vs equals" toggle reproducing Q-F11 with key 1000.
3. **Big-O comparison table** (sortable / filterable): rows ArrayList, LinkedList, ArrayDeque, PriorityQueue, HashSet/HashMap, LinkedHashMap, TreeSet/TreeMap, Vector/Stack; columns get/add/add-at-index/remove/contains/iteration order/nulls/thread-safe/default capacity/growth. Hover gives average vs worst case.
4. **Linked list playground**: build a list, drag the tail pointer to create a cycle, then step through Floyd's algorithm (tortoise/hare positions), loop length, loop start (reset slow to head) and correct loop removal; also reverse (prev/curr/next pointer animation), middle node, Nth-from-end two-pointer, palindrome.
5. **Stack / Queue / Deque / circular-buffer visualizer**: push/pop/offer/poll on an ArrayDeque ring buffer with head/tail indices wrapping; PriorityQueue as array + tree view with sift-up/sift-down.
6. **Binary tree builder + traversal stepper**: paste a preorder array with -1 sentinels (default `{1,2,4,-1,-1,5,-1,-1,3,-1,6,-1,-1}`); render the tree; animate preorder/inorder/postorder/level-order with output tape; show height and diameter path highlighted (toggle nodes vs edges convention); naive O(n^2) vs O(n) call-count counter.
7. **BST operations simulator**: insert/search/delete (3 cases with successor highlight), range query [X, Y] pruning visualization, root-to-leaf path backtracking; "insert sorted input" button to show degeneration to a linked list (motivates red-black trees / TreeMap).
8. **Collections decision tree / quiz**: "Need ordering? Duplicates? Key-value? Thread-safe? Sorted?" leading to a recommended class; plus a spot-the-bug quiz built from Q-F1, Q-F3, Q-F11, Q-F12, Q-F16.
9. **Java 21 Sequenced collections diagram**: interactive hierarchy (Collection -> SequencedCollection -> List/Deque/SequencedSet...; Map -> SequencedMap -> SortedMap/NavigableMap) with method chips.
