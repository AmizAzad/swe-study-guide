/* Glossary: key -> { term, def, lessons[] }. Lessons mark a term with <dfn data-g="key">…</dfn>.
   Definitions are short and plain; each lesson's sources back the details.
   Maintained with tests/merge-glossary.js (merges _research/phase4/glossary-*.json). */
window.LP = window.LP || {};
LP.glossary = {
  "a-star": {
    "term": "A* search",
    "def": "A shortest-path search that orders vertices by cost so far plus a heuristic estimate of the remaining cost. It stays optimal when the heuristic never overestimates.",
    "lessons": [
      "4.15"
    ]
  },
  "access-order": {
    "term": "access order",
    "def": "A LinkedHashMap mode (third constructor argument true) in which every access moves the entry to the end, so iteration runs from least to most recently used.",
    "lessons": [
      "3.4"
    ]
  },
  "adjacency-list": {
    "term": "Adjacency list",
    "def": "A graph representation that stores, for each vertex, the list of its neighbours. It uses V + E space and is the usual choice for sparse graphs.",
    "lessons": [
      "4.13"
    ]
  },
  "amortised": {
    "term": "amortised cost",
    "def": "The average cost per operation over a long sequence. An ArrayList append is amortised O(1) even though an occasional append copies the whole array.",
    "lessons": [
      "3.1",
      "3.2"
    ]
  },
  "amortized-cost": {
    "term": "Amortized cost",
    "def": "The worst-case total cost of any sequence of operations divided by the number of operations. A single operation may still be expensive; no randomness is involved.",
    "lessons": [
      "4.1",
      "4.4"
    ]
  },
  "aot-cache": {
    "term": "AOT cache",
    "def": "A file recorded during a training run (Project Leyden, JDK 24+) holding pre-loaded, pre-linked classes and method profiles, so later runs start and warm up faster.",
    "lessons": [
      "1.1"
    ]
  },
  "autoboxing": {
    "term": "Autoboxing",
    "def": "The compiler's automatic conversion of a primitive to its wrapper object (int to Integer via Integer.valueOf), and back again (unboxing, via intValue()).",
    "lessons": [
      "1.2"
    ]
  },
  "auxiliary-space": {
    "term": "Auxiliary space",
    "def": "Extra memory an algorithm uses beyond its input, including buffers and the stack frames of active recursive calls.",
    "lessons": [
      "4.1",
      "4.7"
    ]
  },
  "back-pressure": {
    "term": "Back-pressure",
    "def": "Slowing down the producer of work when the consumer cannot keep up, instead of buffering without limit or dropping work.",
    "lessons": [
      "6.7",
      "6.6"
    ]
  },
  "backtracking": {
    "term": "Backtracking",
    "def": "Exploring candidate solutions one decision at a time (choose, explore, un-choose) and abandoning a partial solution as soon as it cannot succeed.",
    "lessons": [
      "4.18"
    ]
  },
  "barging": {
    "term": "barging",
    "def": "A newly arriving thread acquiring a lock ahead of threads already queued for it. Non-fair locks allow it; an untimed tryLock() does it even on a fair lock.",
    "lessons": [
      "6.4"
    ]
  },
  "bellman-ford": {
    "term": "Bellman-Ford algorithm",
    "def": "A single-source shortest-path algorithm that relaxes every edge V − 1 times. It handles negative edge weights in O(V·E) and detects reachable negative cycles.",
    "lessons": [
      "4.15"
    ]
  },
  "big-o": {
    "term": "Big-O notation",
    "def": "A description of how an operation's cost grows with input size n, ignoring constant factors: O(1) constant, O(log n), O(n) linear.",
    "lessons": [
      "3.1",
      "4.1"
    ]
  },
  "big-omega": {
    "term": "Big-Omega (Ω)",
    "def": "A lower bound on growth: the cost grows at least as fast as the given function, up to a constant factor.",
    "lessons": [
      "4.1"
    ]
  },
  "big-theta": {
    "term": "Big-Theta (Θ)",
    "def": "A tight bound: both O and Ω hold, so the growth is exactly the given function up to constant factors.",
    "lessons": [
      "4.1"
    ]
  },
  "binary-heap": {
    "term": "Binary heap",
    "def": "A complete binary tree stored in an array, where every parent is ordered before its children. It gives O(log n) insert and remove-min and O(1) peek.",
    "lessons": [
      "4.10"
    ]
  },
  "bst": {
    "term": "Binary search tree (BST)",
    "def": "A binary tree where every key in a node's left subtree is smaller and every key in its right subtree is larger, so inorder traversal is sorted.",
    "lessons": [
      "4.7"
    ]
  },
  "bipartite-graph": {
    "term": "Bipartite graph",
    "def": "A graph whose vertices split into two groups with every edge going between the groups. It is bipartite exactly when it has no odd-length cycle.",
    "lessons": [
      "4.13"
    ]
  },
  "blocking-queue": {
    "term": "BlockingQueue",
    "def": "A thread-safe queue whose put() waits while it is full and take() waits while it is empty; offer() and poll() return at once instead.",
    "lessons": [
      "6.6",
      "6.7"
    ]
  },
  "bounded-type": {
    "term": "bounded type parameter",
    "def": "A type parameter restricted with extends, e.g. <T extends Number & Serializable>, so the code can call the bound's methods on T.",
    "lessons": [
      "2.1"
    ]
  },
  "bfs": {
    "term": "Breadth-first search (BFS)",
    "def": "A graph traversal that uses a FIFO queue to visit vertices in rings of increasing distance. It finds fewest-edge paths in O(V + E).",
    "lessons": [
      "4.13"
    ]
  },
  "bridge-method": {
    "term": "bridge method",
    "def": "A synthetic method generated by javac so that overriding still works after erasure, e.g. compareTo(Object) delegating to compareTo(Money).",
    "lessons": [
      "2.1"
    ]
  },
  "bucket": {
    "term": "Bucket (bin)",
    "def": "One slot of a hash table's internal array. Every key whose hash maps to that slot is stored there, as a short linked chain or, in a crowded HashMap bin, a small tree.",
    "lessons": [
      "3.3"
    ]
  },
  "byte-buffer": {
    "term": "ByteBuffer",
    "def": "A fixed-capacity block of bytes with a position (next index to use) and a limit (first index not to use). NIO channels read into and write from buffers.",
    "lessons": [
      "2.7"
    ]
  },
  "bytecode": {
    "term": "Bytecode",
    "def": "The platform-neutral instruction set that javac writes into .class files. The JVM interprets it or compiles it to machine code.",
    "lessons": [
      "1.1"
    ]
  },
  "canonical-constructor": {
    "term": "Canonical constructor",
    "def": "The record constructor whose parameters match the record header. Every way of creating a record, including deserialization, goes through it.",
    "lessons": [
      "1.6"
    ]
  },
  "capacity": {
    "term": "capacity",
    "def": "The number of slots in a collection's backing array, as opposed to its size (the number of elements stored). Growing the capacity means allocating a bigger array and copying.",
    "lessons": [
      "3.2"
    ]
  },
  "capture-conversion": {
    "term": "capture conversion",
    "def": "The compiler replaces each wildcard with a fresh unknown type (shown as CAP#1 in errors) so it can type-check the expression.",
    "lessons": [
      "2.1"
    ]
  },
  "card-table": {
    "term": "card table",
    "def": "A remembered set that divides the heap into small cards (512 bytes in G1) and marks the cards where references changed, so a minor GC need not scan the whole old generation.",
    "lessons": [
      "5.4"
    ]
  },
  "carrier-thread": {
    "term": "Carrier thread",
    "def": "The platform (OS) thread a virtual thread is mounted on while it runs.",
    "lessons": [
      "6.9"
    ]
  },
  "charset": {
    "term": "charset",
    "def": "The rule for converting between characters and bytes, such as UTF-8 or ISO-8859-1. Decoding with the wrong one silently corrupts text.",
    "lessons": [
      "2.7"
    ]
  },
  "check-then-act": {
    "term": "Check-then-act",
    "def": "A race where a thread checks a condition and then acts on it, while another thread changes the state in between (for example containsKey followed by put).",
    "lessons": [
      "6.6"
    ]
  },
  "checked-exception": {
    "term": "Checked exception",
    "def": "Throwable and its subclasses except RuntimeException, Error and their subclasses. The compiler requires code to catch it or declare it with throws.",
    "lessons": [
      "1.8"
    ]
  },
  "class-initialization": {
    "term": "Class initialization",
    "def": "Running a class’s static field initializers and static blocks, once, just before its first instance creation, static method call or non-constant static field access. The superclass is initialized first.",
    "lessons": [
      "1.7"
    ]
  },
  "code-cache": {
    "term": "code cache",
    "def": "Native memory holding JIT-compiled machine code. Since JDK 9 it is split into non-method, profiled and non-profiled segments.",
    "lessons": [
      "5.1"
    ]
  },
  "collector": {
    "term": "collector",
    "def": "A recipe that tells Stream.collect how to build a result, e.g. toList(), groupingBy(...), partitioningBy(...), toMap(...).",
    "lessons": [
      "2.3"
    ]
  },
  "collision": {
    "term": "Collision",
    "def": "Two different keys that end up in the same bucket. It is normal and handled by chaining; it only hurts when many keys pile into one bucket.",
    "lessons": [
      "3.3"
    ]
  },
  "common-pool": {
    "term": "Common pool",
    "def": "The JVM-wide ForkJoinPool.commonPool(), used by parallel streams and by CompletableFuture async methods that are given no executor.",
    "lessons": [
      "6.8"
    ]
  },
  "compact-constructor": {
    "term": "Compact constructor",
    "def": "A record constructor written without a parameter list. It validates or normalises the implicit parameters; the fields are assigned automatically at the end.",
    "lessons": [
      "1.6"
    ]
  },
  "compact-strings": {
    "term": "Compact strings",
    "def": "Since JDK 9, a String stores its characters in a byte array with one byte per character when all fit in Latin-1, and two bytes (UTF-16) otherwise.",
    "lessons": [
      "1.5"
    ]
  },
  "comparator": {
    "term": "Comparator",
    "def": "An object (often a lambda) that defines an ordering outside the class, via compare(a, b). Build them with Comparator.comparing and thenComparing.",
    "lessons": [
      "1.4"
    ]
  },
  "cas": {
    "term": "compare-and-set (CAS)",
    "def": "An atomic operation that writes a new value only if the variable still holds the expected value, and reports whether it succeeded. The basis of lock-free atomics.",
    "lessons": [
      "6.4"
    ]
  },
  "comparison-sort": {
    "term": "Comparison sort",
    "def": "A sorting algorithm that learns about order only by comparing pairs of elements. Any such sort needs about n lg n compares in the worst case.",
    "lessons": [
      "4.5"
    ]
  },
  "complement": {
    "term": "Complement (in pair-sum problems)",
    "def": "The value that would complete a pair: for target t and element x, the complement is t − x.",
    "lessons": [
      "4.2"
    ]
  },
  "completable-future": {
    "term": "CompletableFuture",
    "def": "A Future you can complete yourself and chain: each then… method adds a stage that runs when the previous stage completes.",
    "lessons": [
      "6.8"
    ]
  },
  "composition": {
    "term": "Composition",
    "def": "Building a class by holding other objects as fields and delegating to them (HAS-A), instead of inheriting from them (IS-A).",
    "lessons": [
      "1.3"
    ]
  },
  "condition-variable": {
    "term": "Condition",
    "def": "A wait-set obtained from a Lock with newCondition(). Threads await() on it and are woken with signal()/signalAll(); one lock can have several.",
    "lessons": [
      "6.4"
    ]
  },
  "connected-component": {
    "term": "Connected component",
    "def": "A largest set of vertices in an undirected graph that can all reach each other. Counting them needs one traversal per unvisited vertex.",
    "lessons": [
      "4.13"
    ]
  },
  "consistent-with-equals": {
    "term": "Consistent with equals",
    "def": "An ordering where compare(a, b) == 0 exactly when a.equals(b). Sorted sets and maps need it, or they treat unequal objects as duplicates.",
    "lessons": [
      "1.4"
    ]
  },
  "contention": {
    "term": "contention",
    "def": "Several threads trying to use the same lock or variable at the same time, so some must wait or retry.",
    "lessons": [
      "6.4"
    ]
  },
  "cooperative-cancellation": {
    "term": "cooperative cancellation",
    "def": "Stopping a task by asking it (an interrupt or a flag) and letting the task check and exit cleanly, instead of killing the thread.",
    "lessons": [
      "6.1"
    ]
  },
  "copy-on-write": {
    "term": "Copy-on-write",
    "def": "A strategy where every change copies the whole underlying array, so readers and iterators work on a stable snapshot without locks.",
    "lessons": [
      "6.6"
    ]
  },
  "copying-collection": {
    "term": "copying collection",
    "def": "Reclaiming space by copying live objects into an empty area and then treating the whole source area as free. Cost grows with live objects only.",
    "lessons": [
      "5.4"
    ]
  },
  "core-lesson": {
    "term": "Core lesson",
    "def": "A lesson every mid-level backend engineer should know. Tagged \"Core\" in the sidebar and lesson header.",
    "lessons": [
      "0.1"
    ]
  },
  "count-down-latch": {
    "term": "CountDownLatch",
    "def": "A one-shot gate: threads wait in await() until countDown() has been called a set number of times. The count can never be reset.",
    "lessons": [
      "6.5"
    ]
  },
  "counting-sort": {
    "term": "Counting sort (key-indexed counting)",
    "def": "Sorts items whose keys are small integers by counting each key and computing positions from the counts. Θ(n + R) time, stable, no comparisons.",
    "lessons": [
      "4.5"
    ]
  },
  "cyclic-barrier": {
    "term": "CyclicBarrier",
    "def": "A reusable meeting point for a fixed number of threads: each waits in await() until all have arrived, then an optional barrier action runs and the barrier resets.",
    "lessons": [
      "6.5"
    ]
  },
  "d-ary-heap": {
    "term": "d-ary heap",
    "def": "A heap where each node has d children instead of 2. The tree is shallower, so inserts are cheaper, but each sink step must compare d children.",
    "lessons": [
      "4.10"
    ]
  },
  "daemon-thread": {
    "term": "daemon thread",
    "def": "A thread that does not keep the JVM alive: the JVM exits when only daemon threads remain. Virtual threads are always daemon threads.",
    "lessons": [
      "6.1"
    ]
  },
  "dag": {
    "term": "DAG (directed acyclic graph)",
    "def": "A directed graph with no directed cycle. Build graphs, course prerequisites and task schedules are usually DAGs.",
    "lessons": [
      "4.14",
      "4.15"
    ]
  },
  "deadlock": {
    "term": "deadlock",
    "def": "Two or more threads each waiting for a lock another of them holds, in a cycle, so none can ever proceed.",
    "lessons": [
      "6.3"
    ]
  },
  "default-method": {
    "term": "Default method",
    "def": "An interface method with a body (Java 8+). Implementing classes inherit it unless they or a superclass provide their own version.",
    "lessons": [
      "1.3"
    ]
  },
  "defensive-copy": {
    "term": "Defensive copy",
    "def": "A copy of a mutable argument (or field) made so that the caller and the object no longer share it. Taken in the constructor and, if needed, in getters.",
    "lessons": [
      "1.6"
    ]
  },
  "deoptimization": {
    "term": "Deoptimisation",
    "def": "Throwing away compiled code whose speculative assumption turned out false (an 'uncommon trap'), continuing in the interpreter, and recompiling later.",
    "lessons": [
      "1.1"
    ]
  },
  "dfs": {
    "term": "Depth-first search (DFS)",
    "def": "A graph traversal that follows one path as deep as possible, then backtracks, using recursion or an explicit stack. It runs in O(V + E).",
    "lessons": [
      "4.13",
      "4.14"
    ]
  },
  "deque": {
    "term": "Deque",
    "def": "A double-ended queue: elements can be added and removed at both the front and the back. In Java, the Deque interface; ArrayDeque is the usual implementation.",
    "lessons": [
      "4.4"
    ]
  },
  "tree-diameter": {
    "term": "Diameter (of a tree)",
    "def": "The number of edges on the longest path between any two nodes; the path need not pass through the root.",
    "lessons": [
      "4.7"
    ]
  },
  "direct-buffer": {
    "term": "direct buffer",
    "def": "A ByteBuffer whose memory may live outside the garbage-collected heap, so native I/O can use it without an extra copy. Costlier to allocate than a heap buffer.",
    "lessons": [
      "2.7"
    ]
  },
  "direct-memory": {
    "term": "direct memory",
    "def": "Native memory used by direct NIO ByteBuffers, outside the Java heap, limited by -XX:MaxDirectMemorySize.",
    "lessons": [
      "5.1"
    ]
  },
  "dst-gap": {
    "term": "DST gap",
    "def": "Local times that never occur because clocks jump forward. java.time moves a local time in a gap forward by the gap’s length.",
    "lessons": [
      "1.10"
    ]
  },
  "dst-overlap": {
    "term": "DST overlap",
    "def": "Local times that occur twice because clocks go back. java.time keeps the previous (or earlier) offset; withLaterOffsetAtOverlap() picks the other.",
    "lessons": [
      "1.10"
    ]
  },
  "dummy-node": {
    "term": "Dummy (sentinel) node",
    "def": "An extra node placed before the real head of a linked list so that inserting or deleting at the head needs no special case.",
    "lessons": [
      "4.3"
    ]
  },
  "dynamic-dispatch": {
    "term": "Dynamic dispatch",
    "def": "Choosing which overriding method to run at run time, from the actual class of the object, not the declared type of the variable.",
    "lessons": [
      "1.3"
    ]
  },
  "dynamic-programming": {
    "term": "Dynamic programming (DP)",
    "def": "Solving a problem by breaking it into overlapping subproblems, solving each one once, and storing the answers to build bigger answers.",
    "lessons": [
      "4.17"
    ]
  },
  "eden": {
    "term": "eden",
    "def": "The part of the young generation where new objects are allocated, usually by bumping a pointer.",
    "lessons": [
      "5.1",
      "5.4"
    ]
  },
  "effectively-final": {
    "term": "effectively final",
    "def": "A local variable that is never reassigned after initialisation, even without the final keyword. Only such variables can be captured by lambdas.",
    "lessons": [
      "2.2"
    ]
  },
  "enclosing-instance": {
    "term": "Enclosing instance",
    "def": "The outer object an inner-class object belongs to. javac stores it in a synthetic this$0 field when the inner class uses it, which keeps the outer object reachable.",
    "lessons": [
      "1.7"
    ]
  },
  "encounter-order": {
    "term": "encounter order",
    "def": "The order in which a collection presents its elements when iterated, e.g. index order for a List or insertion order for a LinkedHashSet. HashSet has none.",
    "lessons": [
      "3.1"
    ]
  },
  "equals-contract": {
    "term": "equals contract",
    "def": "The rules equals must follow: reflexive, symmetric, transitive, consistent, and x.equals(null) is false. Equal objects must also have equal hash codes.",
    "lessons": [
      "1.4"
    ]
  },
  "exception-chaining": {
    "term": "Exception chaining",
    "def": "Passing the original exception as the cause of a new one (new X(msg, cause)), so the full chain is kept for diagnosis and available via getCause().",
    "lessons": [
      "1.8"
    ]
  },
  "exception-translation": {
    "term": "Exception translation",
    "def": "Catching a lower layer’s exception at a boundary and throwing one that makes sense to the layer above, so storage or protocol details do not leak into its API.",
    "lessons": [
      "1.8"
    ]
  },
  "exchanger": {
    "term": "Exchanger",
    "def": "A meeting point where exactly two threads swap one object each.",
    "lessons": [
      "6.5"
    ]
  },
  "exhaustive-switch": {
    "term": "Exhaustive switch",
    "def": "A switch whose labels cover every possible value of the selector, checked by the compiler. Over a sealed type this needs no default, so a new subtype becomes a compile error.",
    "lessons": [
      "1.9"
    ]
  },
  "fail-fast": {
    "term": "fail-fast iterator",
    "def": "An iterator that throws ConcurrentModificationException, on a best-effort basis, if its collection is structurally modified other than through the iterator. Used by java.util collections.",
    "lessons": [
      "3.5"
    ]
  },
  "fair-lock": {
    "term": "fair lock",
    "def": "A lock that grants access roughly in arrival order (the longest waiter first). It prevents starvation but usually lowers throughput.",
    "lessons": [
      "6.4"
    ]
  },
  "floyd-warshall": {
    "term": "Floyd-Warshall algorithm",
    "def": "An all-pairs shortest-path algorithm that tries each vertex k as an intermediate stop for every pair. It takes V³ time and V² space.",
    "lessons": [
      "4.15"
    ]
  },
  "floyd-cycle": {
    "term": "Floyd’s cycle detection (tortoise and hare)",
    "def": "Two pointers move through a sequence at speeds 1 and 2; they meet if and only if there is a cycle. Uses O(1) memory.",
    "lessons": [
      "4.3"
    ]
  },
  "full-gc": {
    "term": "full GC (major collection)",
    "def": "A collection of the whole heap, including the old generation. Usually much longer than a minor GC.",
    "lessons": [
      "5.4"
    ]
  },
  "functional-interface": {
    "term": "functional interface",
    "def": "An interface with exactly one abstract method, such as Function, Predicate or Comparator. Lambdas and method references are instances of one.",
    "lessons": [
      "2.2"
    ]
  },
  "garbage-collection": {
    "term": "garbage collection (GC)",
    "def": "The JVM's automatic reclaiming of memory held by objects that the program can no longer reach. Objects are never freed explicitly.",
    "lessons": [
      "5.4"
    ]
  },
  "gc-root": {
    "term": "GC root",
    "def": "A reference into the heap from outside it, such as a local variable in a stack frame or a static field. Tracing for live objects starts from the roots.",
    "lessons": [
      "5.4"
    ]
  },
  "graph": {
    "term": "Graph",
    "def": "A set of vertices (nodes) joined by edges. Edges may be directed or undirected, and may carry weights such as cost or distance.",
    "lessons": [
      "4.13",
      "4.14",
      "4.15"
    ]
  },
  "greedy-algorithm": {
    "term": "Greedy algorithm",
    "def": "An algorithm that builds a solution step by step, always taking the choice that looks best right now and never undoing it. It is only correct when that local choice can be proved safe.",
    "lessons": [
      "4.18"
    ]
  },
  "hash-spreading": {
    "term": "Hash spreading",
    "def": "HashMap's step h ^ (h >>> 16), which mixes the high 16 bits of a hash code into the low bits before masking, so keys that differ only in high bits do not all land in one bucket.",
    "lessons": [
      "3.3"
    ]
  },
  "hash-code": {
    "term": "hashCode()",
    "def": "An int that every Java object can report. Equal objects must return equal hash codes; hash tables use it to choose a bucket.",
    "lessons": [
      "1.4",
      "3.3"
    ]
  },
  "java-heap": {
    "term": "Heap (JVM)",
    "def": "The memory area, shared by all threads, where objects and arrays are allocated. The garbage collector reclaims objects that are no longer reachable.",
    "lessons": [
      "1.2"
    ]
  },
  "heap-order": {
    "term": "Heap order",
    "def": "The rule that every parent in a heap is less than or equal to its children (min-heap) or greater than or equal to them (max-heap). Only the root is guaranteed to be the extreme value.",
    "lessons": [
      "4.10"
    ]
  },
  "heap-pollution": {
    "term": "heap pollution",
    "def": "A variable of a parameterized type refers to an object that is not of that type, usually through raw types or generic varargs. It fails later with a ClassCastException far from the cause.",
    "lessons": [
      "2.1"
    ]
  },
  "heapify": {
    "term": "Heapify",
    "def": "Building a heap from an unordered array by sinking every parent, from the last parent back to the root. It takes O(n) time, at most 2n compares.",
    "lessons": [
      "4.10"
    ]
  },
  "tree-height": {
    "term": "Height (of a tree)",
    "def": "The number of edges on the longest root-to-leaf path; a single node has height 0. Some sources, including the notes, count nodes instead (one more).",
    "lessons": [
      "4.7"
    ]
  },
  "identity-hash": {
    "term": "Identity hash code",
    "def": "The value Object.hashCode returns when a class does not override it. In HotSpot it is a random-looking number stored in the object header, not the memory address.",
    "lessons": [
      "1.4"
    ]
  },
  "immutable-object": {
    "term": "Immutable object",
    "def": "An object whose state cannot change after construction. It can be shared freely between threads and is safe to use as a map key.",
    "lessons": [
      "1.5"
    ]
  },
  "inner-class": {
    "term": "Inner class",
    "def": "A nested class that is not explicitly or implicitly static (JLS 8.1.3): a member inner class, a local class or an anonymous class. Static nested classes are not inner classes.",
    "lessons": [
      "1.7"
    ]
  },
  "inorder-successor": {
    "term": "Inorder successor",
    "def": "The node that comes next in inorder traversal; for a node with a right subtree, the smallest key in that subtree.",
    "lessons": [
      "4.7"
    ]
  },
  "instance-initializer": {
    "term": "Instance initializer",
    "def": "A { … } block in a class body (or a field initializer) that runs for every new object, after super(…) returns and before the rest of the constructor body.",
    "lessons": [
      "1.7"
    ]
  },
  "integer-cache": {
    "term": "Integer cache",
    "def": "Pre-built Integer objects for −128 to 127 that Integer.valueOf (and so autoboxing) reuses. Boxing values outside the range usually creates new objects.",
    "lessons": [
      "1.2"
    ]
  },
  "intermediate-operation": {
    "term": "intermediate operation",
    "def": "A lazy stream operation such as filter, map or sorted that returns a new stream instead of a result.",
    "lessons": [
      "2.3"
    ]
  },
  "interning": {
    "term": "Interning",
    "def": "Replacing a string with the single shared copy from the string pool, via String.intern() or automatically for literals.",
    "lessons": [
      "1.5"
    ]
  },
  "interrupt-status": {
    "term": "interrupt status (flag)",
    "def": "A per-thread boolean set by interrupt(). Blocking methods such as sleep, wait and join react by throwing InterruptedException and clearing it; other code must check it.",
    "lessons": [
      "6.1"
    ]
  },
  "invariance": {
    "term": "invariance (generics)",
    "def": "List<Integer> is not a subtype of List<Number>, even though Integer is a subtype of Number. Arrays, by contrast, are covariant.",
    "lessons": [
      "2.1"
    ]
  },
  "jvm-heap": {
    "term": "Java heap",
    "def": "The memory area shared by all threads where every object and array is allocated and garbage collected. Its maximum is set by -Xmx or by RAM percentage.",
    "lessons": [
      "5.1"
    ]
  },
  "jdk": {
    "term": "JDK (Java Development Kit)",
    "def": "The full Java toolkit: the javac compiler, tools such as javap and jlink, the class library and a JVM.",
    "lessons": [
      "1.1"
    ]
  },
  "jit-compiler": {
    "term": "JIT compiler",
    "def": "A just-in-time compiler: it turns frequently run bytecode into native machine code while the program runs. HotSpot has two, C1 (fast to compile) and C2 (highly optimising).",
    "lessons": [
      "1.1"
    ]
  },
  "jlink": {
    "term": "jlink",
    "def": "A JDK tool that assembles only the modules an application needs into a custom runtime image. It replaced the separate JRE download.",
    "lessons": [
      "1.1"
    ]
  },
  "jvm": {
    "term": "JVM (Java Virtual Machine)",
    "def": "The program that loads, verifies and runs bytecode, interpreting it at first and JIT-compiling hot code. The OpenJDK JVM is called HotSpot.",
    "lessons": [
      "1.1"
    ]
  },
  "jvm-stack": {
    "term": "JVM stack (thread stack)",
    "def": "Per-thread memory holding one frame per active method call, with its local variables and partial results. Its size is set by -Xss.",
    "lessons": [
      "5.1"
    ]
  },
  "lambda": {
    "term": "lambda expression",
    "def": "A short anonymous function such as (a, b) -> a + b. It must be assigned to a functional interface, which gives it its type.",
    "lessons": [
      "2.2"
    ]
  },
  "legacy-callout": {
    "term": "Legacy callout",
    "def": "A box that names an older API or behaviour (often from the original notes), says what replaced it, and in which version.",
    "lessons": [
      "0.1"
    ]
  },
  "littles-law": {
    "term": "Little's Law",
    "def": "In a stable system, the average number of requests in flight equals throughput × average time each request spends in the system.",
    "lessons": [
      "6.9"
    ]
  },
  "livelock": {
    "term": "livelock",
    "def": "Threads keep reacting to each other (for example backing off and retrying in step) so they stay busy but make no progress.",
    "lessons": [
      "6.3"
    ]
  },
  "load-factor": {
    "term": "Load factor",
    "def": "How full a hash table may get before it grows: entries ÷ buckets. HashMap's default is 0.75, so 16 buckets hold up to 12 entries.",
    "lessons": [
      "3.3"
    ]
  },
  "lock-ordering": {
    "term": "lock ordering",
    "def": "Making every thread acquire a set of locks in one global order (for example by account id), which makes a wait-for cycle, and so a deadlock, impossible.",
    "lessons": [
      "6.3"
    ]
  },
  "loop-invariant": {
    "term": "Loop invariant",
    "def": "A statement that is true before and after every iteration of a loop; choosing it first makes boundary updates in searches easy to get right.",
    "lessons": [
      "4.6"
    ]
  },
  "lower-bound": {
    "term": "Lower bound / upper bound (search)",
    "def": "lower_bound(key) is the first index whose value is at least key; upper_bound(key) is the first index whose value is greater than key.",
    "lessons": [
      "4.6"
    ]
  },
  "lru-cache": {
    "term": "LRU cache",
    "def": "A bounded cache that evicts the Least Recently Used entry when full. In Java: an access-ordered LinkedHashMap whose removeEldestEntry returns size() > max.",
    "lessons": [
      "3.4"
    ]
  },
  "radix-sort": {
    "term": "LSD radix sort",
    "def": "Sorts fixed-length keys by running a stable counting sort on each digit, least significant first.",
    "lessons": [
      "4.5"
    ]
  },
  "lts-release": {
    "term": "LTS release",
    "def": "A long-term-support Java release that vendors keep patching for years: 8, 11, 17, 21 and 25, with 29 planned for September 2027.",
    "lessons": [
      "1.1"
    ]
  },
  "mark-compact": {
    "term": "mark-compact",
    "def": "Marking live objects, then sliding them together and updating references, so free space becomes one contiguous block.",
    "lessons": [
      "5.4"
    ]
  },
  "mark-sweep": {
    "term": "mark-sweep",
    "def": "Marking live objects, then putting every unmarked block on a free list. Leaves holes (fragmentation).",
    "lessons": [
      "5.4"
    ]
  },
  "memoization": {
    "term": "Memoization",
    "def": "Top-down dynamic programming: keep the recursive function, but cache each result so a repeated call returns the stored answer.",
    "lessons": [
      "4.17"
    ]
  },
  "memory-mapped-file": {
    "term": "memory-mapped file",
    "def": "A file region mapped by the OS into the process's address space, read and written like memory (FileChannel.map returns a MappedByteBuffer).",
    "lessons": [
      "2.7"
    ]
  },
  "metaspace": {
    "term": "Metaspace",
    "def": "Native (non-heap) memory where HotSpot stores class metadata. It replaced PermGen in JDK 8 and is capped only if -XX:MaxMetaspaceSize is set.",
    "lessons": [
      "5.1"
    ]
  },
  "method-hiding": {
    "term": "Method hiding",
    "def": "A static method in a subclass with the same signature as a static method in its superclass. It hides, not overrides: the call is chosen from the declared type.",
    "lessons": [
      "1.3"
    ]
  },
  "method-reference": {
    "term": "method reference",
    "def": "Shorthand for a lambda that calls one existing method: static (Integer::parseInt), bound (System.out::println), unbound (String::length) or constructor (ArrayList::new).",
    "lessons": [
      "2.2"
    ]
  },
  "minor-gc": {
    "term": "minor GC (young collection)",
    "def": "A collection of the young generation only. Live objects are copied to a survivor space or promoted; everything else in eden is reclaimed without being touched.",
    "lessons": [
      "5.4"
    ]
  },
  "mod-count": {
    "term": "modCount",
    "def": "A counter inside java.util collections that increases on every structural change. Fail-fast iterators compare it with the value they saw at creation.",
    "lessons": [
      "3.5"
    ]
  },
  "monitor": {
    "term": "monitor (intrinsic lock)",
    "def": "The lock built into every Java object, acquired by synchronized and used by wait/notify. Only one thread can own it at a time.",
    "lessons": [
      "6.3"
    ]
  },
  "monotone-property": {
    "term": "Monotone (window) property",
    "def": "A rule about a range that, once broken by growing the range, stays broken until the range shrinks. Sliding windows rely on it.",
    "lessons": [
      "4.2"
    ]
  },
  "monotone-predicate": {
    "term": "Monotone predicate",
    "def": "A yes/no test over ordered values that is false up to some point and true from then on, so binary search can find the switch point.",
    "lessons": [
      "4.6"
    ]
  },
  "monotonic-stack": {
    "term": "Monotonic stack",
    "def": "A stack kept in increasing or decreasing order; each new element pops those it beats. Each element is pushed and popped once, giving O(n) for next-greater-style problems.",
    "lessons": [
      "4.4"
    ]
  },
  "native-memory-tracking": {
    "term": "Native Memory Tracking (NMT)",
    "def": "A HotSpot feature (-XX:NativeMemoryTracking=summary) that reports the JVM's own memory use by category, read with jcmd VM.native_memory.",
    "lessons": [
      "5.1"
    ]
  },
  "natural-ordering": {
    "term": "Natural ordering",
    "def": "The default order a class defines by implementing Comparable and its compareTo method, used by sorting and by TreeSet/TreeMap when no comparator is given.",
    "lessons": [
      "1.4"
    ]
  },
  "navigable-map": {
    "term": "NavigableMap",
    "def": "A sorted map with nearest-key methods (floorKey, ceilingKey, lowerKey, higherKey) and range views (headMap, tailMap, subMap, descendingMap). TreeMap implements it.",
    "lessons": [
      "3.4"
    ]
  },
  "nested-class": {
    "term": "Nested class",
    "def": "Any class declared inside another class or interface: a static nested class, a member inner class, a local class or an anonymous class.",
    "lessons": [
      "1.7"
    ]
  },
  "old-generation": {
    "term": "old generation (tenured)",
    "def": "The heap area for long-lived objects promoted from the young generation. It is collected less often, by major or full GCs.",
    "lessons": [
      "5.1",
      "5.4"
    ]
  },
  "optimistic-read": {
    "term": "optimistic read",
    "def": "A StampedLock mode where a reader takes no lock, reads, and then calls validate(stamp) to check that no write happened in between; if one did, it retries with a real lock.",
    "lessons": [
      "6.4"
    ]
  },
  "overloading": {
    "term": "Overloading",
    "def": "Several methods with the same name but different parameter lists. The compiler picks one at compile time from the static types of the arguments.",
    "lessons": [
      "1.3"
    ]
  },
  "overriding": {
    "term": "Overriding",
    "def": "A subclass instance method with the same signature as an inherited one. The JVM picks the version from the object's run-time class.",
    "lessons": [
      "1.3"
    ]
  },
  "pass-by-value": {
    "term": "Pass-by-value",
    "def": "Calling a method copies each argument's value into a new parameter variable. In Java that value is either a primitive or a reference, so a method can change an object but not the caller's variable.",
    "lessons": [
      "1.2"
    ]
  },
  "pecs": {
    "term": "PECS",
    "def": "Producer Extends, Consumer Super: read from ? extends T parameters, write into ? super T parameters, and use no wildcard when you do both.",
    "lessons": [
      "2.1"
    ]
  },
  "phaser": {
    "term": "Phaser",
    "def": "A reusable barrier whose number of parties can change: threads register and deregister while it runs, and it counts phases.",
    "lessons": [
      "6.5"
    ]
  },
  "pinning": {
    "term": "Pinning",
    "def": "When a blocked virtual thread cannot unmount and so keeps its carrier thread busy. Since JDK 24, synchronized no longer pins.",
    "lessons": [
      "6.9"
    ]
  },
  "pivot": {
    "term": "Pivot (quicksort)",
    "def": "The element a partition step compares everything against; it ends in its final sorted position, with smaller elements on one side.",
    "lessons": [
      "4.5"
    ]
  },
  "poison-pill": {
    "term": "Poison pill",
    "def": "A special item a producer puts in a queue to tell a consumer to stop, sent once per consumer after the real work.",
    "lessons": [
      "6.6"
    ]
  },
  "prefix-sum": {
    "term": "Prefix sum",
    "def": "P[i], the sum of the first i elements (P[0] = 0). Any range sum is a difference of two prefix sums.",
    "lessons": [
      "4.2"
    ]
  },
  "preview-feature": {
    "term": "Preview feature",
    "def": "A fully specified but not yet permanent language, JVM or API feature. It needs --enable-preview to compile and run, and may change before it becomes final.",
    "lessons": [
      "1.1"
    ]
  },
  "primitive-type": {
    "term": "Primitive type",
    "def": "One of Java's eight built-in value types: byte, short, int, long, char, float, double and boolean. A primitive variable holds the value itself.",
    "lessons": [
      "1.2"
    ]
  },
  "priority-queue": {
    "term": "Priority queue",
    "def": "A collection where you can insert items in any order and always remove the smallest (or most urgent) one next. Java's java.util.PriorityQueue is a binary min-heap.",
    "lessons": [
      "4.10",
      "4.15"
    ]
  },
  "producer-consumer": {
    "term": "Producer–consumer",
    "def": "A design where some threads create work items and others process them, with a bounded buffer between them so neither side can run away from the other.",
    "lessons": [
      "6.6"
    ]
  },
  "promotion": {
    "term": "promotion",
    "def": "Moving a surviving young object into the old generation, because it reached the tenuring threshold or the survivor space was full.",
    "lessons": [
      "5.4"
    ]
  },
  "pseudo-polynomial": {
    "term": "Pseudo-polynomial time",
    "def": "Running time that is polynomial in the numeric value of an input (such as a knapsack capacity W) but exponential in the number of bits needed to write it.",
    "lessons": [
      "4.17"
    ]
  },
  "reachability": {
    "term": "reachable object",
    "def": "An object that some live thread could still access by following references from a GC root. Unreachable objects, including unreachable cycles, are garbage.",
    "lessons": [
      "5.4"
    ]
  },
  "read-write-lock": {
    "term": "read-write lock",
    "def": "A lock pair that lets many readers hold the read lock together, or one writer hold the write lock alone.",
    "lessons": [
      "6.4"
    ]
  },
  "record-class": {
    "term": "Record",
    "def": "A final class (Java 16+) declared by its components, for which the compiler generates private final fields, accessors, a canonical constructor and value-based equals, hashCode and toString.",
    "lessons": [
      "1.6",
      "1.9"
    ]
  },
  "record-pattern": {
    "term": "Record pattern",
    "def": "A pattern such as Rect(Point p1, var p2) that matches a record and binds its components, nested to any depth (final in Java 21).",
    "lessons": [
      "1.9"
    ]
  },
  "recurrence": {
    "term": "Recurrence",
    "def": "An equation that gives an algorithm's cost on input size n in terms of its cost on smaller inputs, such as T(n) = 2T(n/2) + n.",
    "lessons": [
      "4.1"
    ]
  },
  "recursion-tree": {
    "term": "Recursion tree",
    "def": "A drawing with one node per recursive call, labelled with the work that call does itself. Summing the labels level by level solves the recurrence.",
    "lessons": [
      "4.1"
    ]
  },
  "reentrancy": {
    "term": "reentrant lock",
    "def": "A lock that the thread already holding it can acquire again without blocking itself; it is released when every acquisition has been released.",
    "lessons": [
      "6.3",
      "6.4"
    ]
  },
  "reference": {
    "term": "Reference",
    "def": "A value that points to an object on the heap (or is null). Variables of class, interface and array types hold references, never the objects themselves.",
    "lessons": [
      "1.2"
    ]
  },
  "rejection-policy": {
    "term": "Rejection policy",
    "def": "The RejectedExecutionHandler a ThreadPoolExecutor calls when it cannot accept a task: because it is saturated or shut down.",
    "lessons": [
      "6.7"
    ]
  },
  "relaxation": {
    "term": "Relaxation (edge)",
    "def": "Checking whether the best known distance to v plus the weight of edge v→w beats the best known distance to w, and if so updating it. Every shortest-path algorithm is an order of relaxations.",
    "lessons": [
      "4.15"
    ]
  },
  "resize": {
    "term": "Resize (rehash)",
    "def": "Doubling a HashMap's bucket array and moving entries into it. It happens when size exceeds capacity × load factor and costs time proportional to the number of entries.",
    "lessons": [
      "3.3"
    ]
  },
  "ring-buffer": {
    "term": "ring buffer (circular array)",
    "def": "An array used as a queue whose head and tail indexes wrap around the end, so adding and removing at both ends needs no shifting. ArrayDeque is one.",
    "lessons": [
      "3.2",
      "4.4"
    ]
  },
  "safepoint": {
    "term": "safepoint",
    "def": "A point in execution where a thread can stop with all its heap references known to the JVM. Threads must reach one before a stop-the-world pause.",
    "lessons": [
      "5.4"
    ]
  },
  "bigdecimal-scale": {
    "term": "Scale (BigDecimal)",
    "def": "The number of digits after the decimal point. 100.00 has unscaled value 10000 and scale 2; BigDecimal.equals compares scale as well as value.",
    "lessons": [
      "1.10"
    ]
  },
  "scoped-value": {
    "term": "Scoped value",
    "def": "An immutable value bound for the duration of a call (ScopedValue.where(...).run(...)) and readable by code it calls; final in JDK 25.",
    "lessons": [
      "6.9"
    ]
  },
  "sealed-class": {
    "term": "Sealed class or interface",
    "def": "A type whose permits clause lists every allowed direct subtype (Java 17+). Each subtype must be final, sealed or non-sealed.",
    "lessons": [
      "1.9"
    ]
  },
  "semaphore": {
    "term": "Semaphore",
    "def": "A counter of permits. acquire() takes one (waiting if none are left) and release() gives one back. Any thread may release; there is no owner.",
    "lessons": [
      "6.5",
      "6.9"
    ]
  },
  "senior-lesson": {
    "term": "Senior lesson",
    "def": "A deeper lesson on internals, trade-offs or design, aimed at senior engineers. Safe to skip on a first pass.",
    "lessons": [
      "0.1"
    ]
  },
  "sequenced-collection": {
    "term": "SequencedCollection",
    "def": "Java 21 interface (JEP 431) for collections with a defined encounter order, adding getFirst, getLast, addFirst, addLast, removeFirst, removeLast and reversed().",
    "lessons": [
      "3.1"
    ]
  },
  "shallow-immutability": {
    "term": "Shallow immutability",
    "def": "Final fields that always point at the same objects, while those objects may still change. Records are shallowly immutable unless their components are immutable too.",
    "lessons": [
      "1.6"
    ]
  },
  "short-circuiting": {
    "term": "short-circuiting operation",
    "def": "A stream operation that can finish without reading the whole source, such as findFirst, anyMatch or limit.",
    "lessons": [
      "2.3"
    ]
  },
  "shortest-path": {
    "term": "Shortest path",
    "def": "A path between two vertices whose edge weights add up to the smallest possible total. With no weights, it is the path with the fewest edges.",
    "lessons": [
      "4.15"
    ]
  },
  "sliding-window": {
    "term": "Sliding window",
    "def": "A contiguous range [left…right] that moves along an array or string, growing on the right and shrinking on the left, so each index is processed a constant number of times.",
    "lessons": [
      "4.2",
      "4.4"
    ]
  },
  "snapshot-iterator": {
    "term": "snapshot iterator",
    "def": "An iterator over the array a CopyOnWrite collection had when the iterator was created. It never sees later changes, never throws CME and does not support remove.",
    "lessons": [
      "3.5"
    ]
  },
  "spaced-repetition": {
    "term": "Spaced repetition",
    "def": "Reviewing a flashcard again after growing gaps of time. This guide uses five Leitner boxes with gaps of 0, 1, 3, 7 and 14 days.",
    "lessons": [
      "0.1"
    ]
  },
  "spurious-wakeup": {
    "term": "spurious wakeup",
    "def": "A return from wait() or await() without a matching notify or signal. The Java docs allow it, which is one reason to re-check the condition in a loop.",
    "lessons": [
      "6.3"
    ]
  },
  "stable-sort": {
    "term": "Stable sort",
    "def": "A sort that keeps elements with equal keys in their original relative order, which makes sorting by several keys work.",
    "lessons": [
      "4.5"
    ]
  },
  "stack-frame": {
    "term": "Stack frame",
    "def": "The private workspace created for each method call on a thread's stack. It holds that call's local variables and parameters and disappears when the method returns.",
    "lessons": [
      "1.2",
      "5.1"
    ]
  },
  "starvation": {
    "term": "starvation",
    "def": "A thread that is able to run repeatedly fails to get a shared resource, because other threads keep taking it.",
    "lessons": [
      "6.3"
    ]
  },
  "stateful-operation": {
    "term": "stateful operation",
    "def": "An intermediate stream operation that needs to remember earlier elements, such as sorted or distinct. sorted must see every element before emitting any.",
    "lessons": [
      "2.3"
    ]
  },
  "stop-the-world": {
    "term": "stop-the-world pause",
    "def": "A period in which all application threads are paused so the garbage collector can work safely.",
    "lessons": [
      "5.4"
    ]
  },
  "stream-pipeline": {
    "term": "stream pipeline",
    "def": "A source, zero or more intermediate operations and one terminal operation. Nothing is processed until the terminal operation runs.",
    "lessons": [
      "2.3"
    ]
  },
  "string-dedup": {
    "term": "String deduplication",
    "def": "An opt-in GC feature (-XX:+UseStringDeduplication) that makes equal String objects share one character array, while they stay separate objects.",
    "lessons": [
      "1.5"
    ]
  },
  "string-pool": {
    "term": "String pool",
    "def": "The JVM's table of interned strings. String literals and constant expressions are taken from it, so equal literals share one object. It has lived in the main heap since JDK 7.",
    "lessons": [
      "1.5"
    ]
  },
  "structured-concurrency": {
    "term": "Structured concurrency",
    "def": "Treating related tasks running in other threads as one unit of work with a single owner, so they start, fail and get cancelled together.",
    "lessons": [
      "6.9"
    ]
  },
  "suppressed-exception": {
    "term": "Suppressed exception",
    "def": "An exception (typically from close()) attached to the primary exception with addSuppressed instead of replacing it. Read it with getSuppressed().",
    "lessons": [
      "1.8"
    ]
  },
  "survivor-space": {
    "term": "survivor space",
    "def": "One of two young-generation areas (S0, S1) that receive objects surviving a minor GC. One is always empty; they swap roles after each minor GC.",
    "lessons": [
      "5.4"
    ]
  },
  "synchronous-queue": {
    "term": "SynchronousQueue",
    "def": "A BlockingQueue with zero capacity: each put waits for a matching take, so it hands items over directly instead of storing them.",
    "lessons": [
      "6.6",
      "6.7"
    ]
  },
  "tabulation": {
    "term": "Tabulation",
    "def": "Bottom-up dynamic programming: fill a table of subproblem answers with loops, in an order where every entry's dependencies are already filled.",
    "lessons": [
      "4.17"
    ]
  },
  "tenuring-threshold": {
    "term": "tenuring threshold",
    "def": "The age (number of minor GCs survived) at which an object is promoted to the old generation. HotSpot's maximum and default upper bound is 15.",
    "lessons": [
      "5.4"
    ]
  },
  "terminal-operation": {
    "term": "terminal operation",
    "def": "The stream operation that produces a result or side effect (toList, collect, count, findFirst, forEach) and starts the processing. Afterwards the stream is consumed.",
    "lessons": [
      "2.3"
    ]
  },
  "text-block": {
    "term": "Text block",
    "def": "A multi-line string literal written between triple quotes (Java 15+). The compiler removes the incidental indentation.",
    "lessons": [
      "1.5"
    ]
  },
  "thread-pool": {
    "term": "Thread pool",
    "def": "A set of reusable worker threads that take tasks from a queue, which limits how many tasks run at once and avoids creating a thread per task.",
    "lessons": [
      "6.7"
    ]
  },
  "thread-state": {
    "term": "Thread.State",
    "def": "The six JVM-level thread states: NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING and TERMINATED. They do not mirror operating-system states.",
    "lessons": [
      "6.1"
    ]
  },
  "tiered-compilation": {
    "term": "Tiered compilation",
    "def": "HotSpot's policy of moving a method through execution levels 0–4: interpreter, three C1 variants, then C2, using profiling data gathered on the way.",
    "lessons": [
      "1.1"
    ]
  },
  "timsort": {
    "term": "TimSort",
    "def": "A stable, adaptive merge sort that finds existing sorted runs and merges them; Java uses it for object arrays and List.sort.",
    "lessons": [
      "4.5"
    ]
  },
  "tlab": {
    "term": "TLAB (thread-local allocation buffer)",
    "def": "A chunk of eden reserved for one thread, so it can allocate objects by bumping a pointer without synchronizing with other threads.",
    "lessons": [
      "5.1",
      "5.4"
    ]
  },
  "topological-order": {
    "term": "Topological order",
    "def": "An ordering of a directed graph's vertices in which every edge points from an earlier vertex to a later one. It exists exactly when the graph has no directed cycle.",
    "lessons": [
      "4.14"
    ]
  },
  "treeify": {
    "term": "Treeify",
    "def": "Since JDK 8, HashMap turns a crowded bucket (a 9th node arriving in a bucket of 8, with at least 64 buckets) into a red-black tree so lookups there take O(log n) rather than O(n) when keys are Comparable.",
    "lessons": [
      "3.3"
    ]
  },
  "try-with-resources": {
    "term": "try-with-resources",
    "def": "A try statement that declares AutoCloseable resources in its header and closes them automatically, in reverse order, when the block ends.",
    "lessons": [
      "1.8"
    ]
  },
  "type-erasure": {
    "term": "type erasure",
    "def": "How Java implements generics: type arguments are checked at compile time, then removed (replaced by their bounds) with casts inserted, so they are not available at run time.",
    "lessons": [
      "2.1"
    ]
  },
  "type-parameter": {
    "term": "type parameter",
    "def": "A placeholder type such as T in class Box<T> or <T> T first(List<T>). Code using the class supplies a type argument, e.g. Box<String>.",
    "lessons": [
      "2.1"
    ]
  },
  "type-pattern": {
    "term": "Type pattern",
    "def": "A pattern such as String s that tests whether a value has a type and, if it does, binds it to a new variable, used with instanceof (Java 16+) and switch (Java 21+).",
    "lessons": [
      "1.9"
    ]
  },
  "unchecked-exception": {
    "term": "Unchecked exception",
    "def": "A RuntimeException or Error (or a subclass). No catch or throws clause is required, but it propagates exactly like a checked one.",
    "lessons": [
      "1.8"
    ]
  },
  "union-find": {
    "term": "Union-find (disjoint-set union)",
    "def": "A structure for disjoint sets with union (merge two sets) and find (return a set's representative). With union by rank and path compression each operation is almost constant time.",
    "lessons": [
      "4.14"
    ]
  },
  "unmodifiable-view": {
    "term": "unmodifiable view",
    "def": "A read-only wrapper such as Collections.unmodifiableList(list): you cannot modify through it, but it reflects later changes to the underlying collection.",
    "lessons": [
      "3.5"
    ]
  },
  "virtual-thread": {
    "term": "Virtual thread",
    "def": "A lightweight java.lang.Thread managed by the JDK (final in Java 21). It runs on a small set of OS carrier threads and gives up its carrier while it blocks.",
    "lessons": [
      "6.9"
    ]
  },
  "generational-hypothesis": {
    "term": "weak generational hypothesis",
    "def": "The observation that most objects survive only a short time. Generational collectors exploit it by collecting young objects often and cheaply.",
    "lessons": [
      "5.4"
    ]
  },
  "weak-reference": {
    "term": "weak reference",
    "def": "A reference that does not keep its object alive: once only weak references remain, the garbage collector may clear them. WeakHashMap holds its keys this way.",
    "lessons": [
      "3.4"
    ]
  },
  "weak-topic": {
    "term": "Weak topic",
    "def": "A lesson whose latest quiz score is below 70%, or where you missed the same question twice. Marked ⚑ and favoured in mixed review.",
    "lessons": [
      "0.1"
    ]
  },
  "weakly-consistent": {
    "term": "weakly consistent iterator",
    "def": "An iterator of a java.util.concurrent collection: it never throws ConcurrentModificationException, sees each element present at its creation once, and may or may not see later changes.",
    "lessons": [
      "3.5"
    ]
  },
  "wildcard": {
    "term": "wildcard (?)",
    "def": "An unknown type argument in a generic type, optionally bounded: List<?>, List<? extends Number>, List<? super Integer>.",
    "lessons": [
      "2.1"
    ]
  },
  "work-stealing": {
    "term": "Work stealing",
    "def": "A scheduling scheme where each worker has its own task deque and an idle worker takes tasks from the other end of a busy worker's deque.",
    "lessons": [
      "6.8"
    ]
  },
  "write-barrier": {
    "term": "write barrier",
    "def": "A few extra instructions the JVM runs on every reference store, for example to record old-to-young references for the next minor GC.",
    "lessons": [
      "5.4"
    ]
  },
  "zone-offset": {
    "term": "Zone offset vs zone ID",
    "def": "An offset such as +01:00 is a fixed difference from UTC. A zone ID such as Europe/London is a set of rules saying which offset applies at each moment, including daylight saving.",
    "lessons": [
      "1.10"
    ]
  }
};
