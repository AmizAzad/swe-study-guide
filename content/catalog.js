/* Generated from _research/phase3 on 2026-12-07; edit by hand from now on. */
window.LP = window.LP || {};
LP.catalog = {
 "version": "2026-12-07",
 "parts": [
  {
   "id": "0",
   "title": "Start here",
   "modules": [
    0
   ]
  },
  {
   "id": "I",
   "title": "Java foundations",
   "modules": [
    1,
    2,
    3,
    4,
    5,
    6
   ]
  },
  {
   "id": "II",
   "title": "Engineering practice",
   "modules": [
    7,
    8,
    9
   ]
  },
  {
   "id": "III",
   "title": "Data",
   "modules": [
    10,
    11,
    12
   ]
  },
  {
   "id": "IV",
   "title": "Spring",
   "modules": [
    13,
    14,
    15
   ]
  },
  {
   "id": "V",
   "title": "Distributed systems",
   "modules": [
    16,
    17,
    18,
    19,
    20
   ]
  },
  {
   "id": "VI",
   "title": "Career",
   "modules": [
    21,
    99
   ]
  }
 ],
 "modules": [
  {
   "id": 0,
   "title": "Start here",
   "part": "0"
  },
  {
   "id": 1,
   "title": "Java language core",
   "part": "I"
  },
  {
   "id": 2,
   "title": "Generics, functional Java & the platform",
   "part": "I"
  },
  {
   "id": 3,
   "title": "Collections internals",
   "part": "I"
  },
  {
   "id": 4,
   "title": "Data structures & algorithms",
   "part": "I"
  },
  {
   "id": 5,
   "title": "JVM internals & performance",
   "part": "I"
  },
  {
   "id": 6,
   "title": "Concurrency",
   "part": "I"
  },
  {
   "id": 7,
   "title": "Design principles, patterns & architecture",
   "part": "II"
  },
  {
   "id": 8,
   "title": "Testing & quality",
   "part": "II"
  },
  {
   "id": 9,
   "title": "Build, delivery & runtime platform",
   "part": "II"
  },
  {
   "id": 10,
   "title": "Relational databases & SQL",
   "part": "III"
  },
  {
   "id": 11,
   "title": "Distributed data & NoSQL",
   "part": "III"
  },
  {
   "id": 12,
   "title": "Persistence with JPA, Hibernate & Spring Data",
   "part": "III"
  },
  {
   "id": 13,
   "title": "Spring core",
   "part": "IV"
  },
  {
   "id": 14,
   "title": "Spring Boot & web APIs",
   "part": "IV"
  },
  {
   "id": 15,
   "title": "Security",
   "part": "IV"
  },
  {
   "id": 16,
   "title": "Microservices architecture",
   "part": "V"
  },
  {
   "id": 17,
   "title": "Messaging & Kafka",
   "part": "V"
  },
  {
   "id": 18,
   "title": "Observability & operations",
   "part": "V"
  },
  {
   "id": 19,
   "title": "System design",
   "part": "V"
  },
  {
   "id": 20,
   "title": "Networking appendix",
   "part": "V"
  },
  {
   "id": 21,
   "title": "The senior engineer's toolkit",
   "part": "VI"
  },
  {
   "id": 99,
   "title": "Elective",
   "part": "VI"
  }
 ],
 "lessons": [
  {
   "id": "0.1",
   "m": 0,
   "t": "How to use this guide",
   "full": "How to use this guide: navigation, practice, progress and sources",
   "tier": "C",
   "min": 8,
   "pre": [],
   "built": true
  },
  {
   "id": "1.1",
   "m": 1,
   "t": "How Java runs",
   "full": "How Java runs: JDK/JVM, bytecode, JIT in one picture; release cadence & LTS (21, 25; 29 next)",
   "tier": "C",
   "min": 20,
   "pre": [],
   "built": true
  },
  {
   "id": "1.2",
   "m": 1,
   "t": "Values & memory",
   "full": "Values & memory: primitives vs references, stack vs heap, pass-by-value, autoboxing & the Integer cache",
   "tier": "C",
   "min": 25,
   "pre": [
    "1.1"
   ],
   "built": true
  },
  {
   "id": "1.3",
   "m": 1,
   "t": "OOP in Java",
   "full": "OOP in Java: encapsulation, inheritance, polymorphism, overloading vs overriding, abstract classes vs interfaces (default/static/private methods), composition over inheritance",
   "tier": "C",
   "min": 30,
   "pre": [
    "1.2"
   ],
   "built": true
  },
  {
   "id": "1.4",
   "m": 1,
   "t": "Object contracts",
   "full": "Object contracts: equals/hashCode/toString, Comparable vs Comparator; the mutable-key trap",
   "tier": "C",
   "min": 25,
   "pre": [
    "1.3"
   ],
   "built": true
  },
  {
   "id": "1.5",
   "m": 1,
   "t": "Strings",
   "full": "Strings: immutability, string pool & interning, StringBuilder, compact strings, text blocks",
   "tier": "C",
   "min": 25,
   "pre": [
    "1.2",
    "1.4"
   ],
   "built": true
  },
  {
   "id": "1.6",
   "m": 1,
   "t": "Immutability & records",
   "full": "Immutability & records: final fields, immutable classes, defensive copies, records",
   "tier": "C",
   "min": 20,
   "pre": [
    "1.4",
    "1.5"
   ],
   "built": true
  },
  {
   "id": "1.7",
   "m": 1,
   "t": "Nested & inner classes, enums, static members, initialization order",
   "full": "Nested & inner classes, enums, static members, initialization order",
   "tier": "C",
   "min": 25,
   "pre": [
    "1.3"
   ],
   "built": true
  },
  {
   "id": "1.8",
   "m": 1,
   "t": "Exceptions",
   "full": "Exceptions: hierarchy, checked vs unchecked, try-with-resources, finally semantics, designing exceptions",
   "tier": "C",
   "min": 30,
   "pre": [
    "1.3"
   ],
   "built": true
  },
  {
   "id": "1.9",
   "m": 1,
   "t": "Modern Java syntax 17→27",
   "full": "Modern Java syntax 17→27: var, switch expressions, pattern matching, sealed types, record patterns, unnamed variables, flexible constructors, compact source files",
   "tier": "C",
   "min": 35,
   "pre": [
    "1.6",
    "1.7"
   ],
   "built": true
  },
  {
   "id": "1.10",
   "m": 1,
   "t": "Dates, times & numbers",
   "full": "Dates, times & numbers: java.time, time zones/DST, BigDecimal for money, floating-point & overflow pitfalls",
   "tier": "C",
   "min": 30,
   "pre": [
    "1.2",
    "1.6"
   ],
   "built": true
  },
  {
   "id": "1.11",
   "m": 1,
   "t": "Serialization",
   "full": "Serialization: how it works, why it is dangerous, filters, safer alternatives (JSON, records)",
   "tier": "S",
   "min": 25,
   "pre": [
    "1.6",
    "1.8"
   ],
   "built": false
  },
  {
   "id": "2.1",
   "m": 2,
   "t": "Generics",
   "full": "Generics: erasure, bounded types, wildcards & PECS (fix: `add` on `List<?>`)",
   "tier": "C",
   "min": 30,
   "pre": [
    "1.3",
    "1.4"
   ],
   "built": true
  },
  {
   "id": "2.2",
   "m": 2,
   "t": "Lambdas, functional interfaces (`Function<T,R>`), method references, effectively final",
   "full": "Lambdas, functional interfaces (`Function<T,R>`), method references, effectively final",
   "tier": "C",
   "min": 25,
   "pre": [
    "2.1"
   ],
   "built": true
  },
  {
   "id": "2.3",
   "m": 2,
   "t": "Streams",
   "full": "Streams: pipelines, laziness, collectors, groupingBy/partitioningBy; corrected Employee query gallery",
   "tier": "C",
   "min": 35,
   "pre": [
    "2.2"
   ],
   "built": true
  },
  {
   "id": "2.4",
   "m": 2,
   "t": "Advanced streams & Optional",
   "full": "Advanced streams & Optional: parallel-stream pitfalls, gatherers, Optional do's and don'ts",
   "tier": "S",
   "min": 30,
   "pre": [
    "2.3"
   ],
   "built": false,
   "rel": [
    "6.8"
   ]
  },
  {
   "id": "2.5",
   "m": 2,
   "t": "Reflection, annotations, annotation processing & dynamic proxies (how Spring and Hibernate work)",
   "full": "Reflection, annotations, annotation processing & dynamic proxies (how Spring and Hibernate work)",
   "tier": "S",
   "min": 35,
   "pre": [
    "1.3",
    "1.7",
    "2.1"
   ],
   "built": false
  },
  {
   "id": "2.6",
   "m": 2,
   "t": "Modules (JPMS) vs the classpath",
   "full": "Modules (JPMS) vs the classpath",
   "tier": "S",
   "min": 25,
   "pre": [
    "1.1",
    "2.5"
   ],
   "built": false
  },
  {
   "id": "2.7",
   "m": 2,
   "t": "I/O & NIO.2",
   "full": "I/O & NIO.2: streams vs readers, Files/Path, buffers & channels, memory-mapped files",
   "tier": "C",
   "min": 30,
   "pre": [
    "1.8"
   ],
   "built": true
  },
  {
   "id": "3.1",
   "m": 3,
   "t": "Collections framework map, Big-O cheat table, SequencedCollection",
   "full": "Collections framework map, Big-O cheat table, SequencedCollection",
   "tier": "C",
   "min": 20,
   "pre": [
    "2.1"
   ],
   "built": true
  },
  {
   "id": "3.2",
   "m": 3,
   "t": "Lists & deques",
   "full": "Lists & deques: ArrayList vs LinkedList vs ArrayDeque, growth & capacity (fix the swapped growth factors)",
   "tier": "C",
   "min": 25,
   "pre": [
    "3.1"
   ],
   "built": true
  },
  {
   "id": "3.3",
   "m": 3,
   "t": "HashMap & HashSet internals",
   "full": "HashMap & HashSet internals: hashing, buckets, resize, treeify (8/6/64)",
   "tier": "C",
   "min": 40,
   "pre": [
    "1.4",
    "3.1"
   ],
   "built": true
  },
  {
   "id": "3.4",
   "m": 3,
   "t": "Ordered & special maps",
   "full": "Ordered & special maps: LinkedHashMap (LRU cache), TreeMap, EnumMap, WeakHashMap, IdentityHashMap",
   "tier": "C",
   "min": 25,
   "pre": [
    "3.3"
   ],
   "built": true
  },
  {
   "id": "3.5",
   "m": 3,
   "t": "Iteration semantics",
   "full": "Iteration semantics: fail-fast vs weakly consistent vs snapshot; unmodifiable vs immutable collections",
   "tier": "C",
   "min": 20,
   "pre": [
    "3.2",
    "3.3"
   ],
   "built": true
  },
  {
   "id": "4.1",
   "m": 4,
   "t": "Complexity analysis",
   "full": "Complexity analysis: Big-O/Θ/Ω, amortized cost, space, recursion trees",
   "tier": "C",
   "min": 25,
   "pre": [
    "3.1"
   ],
   "built": true
  },
  {
   "id": "4.2",
   "m": 4,
   "t": "Array & string patterns",
   "full": "Array & string patterns: two pointers, sliding window, prefix sums, hashing (Two/Three Sum fixed)",
   "tier": "C",
   "min": 35,
   "pre": [
    "4.1",
    "3.3"
   ],
   "built": true
  },
  {
   "id": "4.3",
   "m": 4,
   "t": "Linked lists",
   "full": "Linked lists: reverse, Floyd cycle detection & removal, middle, Nth from end, palindrome",
   "tier": "C",
   "min": 30,
   "pre": [
    "4.1",
    "3.2"
   ],
   "built": true
  },
  {
   "id": "4.4",
   "m": 4,
   "t": "Stacks & queues",
   "full": "Stacks & queues: monotonic stack, deque tricks, implementing a queue with stacks",
   "tier": "C",
   "min": 25,
   "pre": [
    "4.1",
    "3.2"
   ],
   "built": true
  },
  {
   "id": "4.5",
   "m": 4,
   "t": "Sorting",
   "full": "Sorting: comparison sorts, stability, lower bound, counting/radix, Java's `Arrays.sort`",
   "tier": "C",
   "min": 40,
   "pre": [
    "4.1",
    "1.4"
   ],
   "built": true
  },
  {
   "id": "4.6",
   "m": 4,
   "t": "Binary search & variants",
   "full": "Binary search & variants: bounds, overflow-safe mid, search on the answer",
   "tier": "C",
   "min": 25,
   "pre": [
    "4.1",
    "4.5"
   ],
   "built": true
  },
  {
   "id": "4.7",
   "m": 4,
   "t": "Trees I",
   "full": "Trees I: binary trees, traversals (recursive & iterative), height/diameter, BST operations",
   "tier": "C",
   "min": 40,
   "pre": [
    "4.3",
    "4.4"
   ],
   "built": true
  },
  {
   "id": "4.8",
   "m": 4,
   "t": "Trees II",
   "full": "Trees II: self-balancing BSTs: AVL rotations, red-black rules (TreeMap), splay & treap (brief)",
   "tier": "S",
   "min": 40,
   "pre": [
    "4.7",
    "3.4"
   ],
   "built": false
  },
  {
   "id": "4.9",
   "m": 4,
   "t": "Trees III",
   "full": "Trees III: B-trees & B+ trees (why databases use them), LSM trees",
   "tier": "S",
   "min": 35,
   "pre": [
    "4.8"
   ],
   "built": false
  },
  {
   "id": "4.10",
   "m": 4,
   "t": "Heaps",
   "full": "Heaps: binary & d-ary heaps, heapify, top-K, running median",
   "tier": "C",
   "min": 30,
   "pre": [
    "4.7"
   ],
   "built": true
  },
  {
   "id": "4.11",
   "m": 4,
   "t": "Tries, radix trees & suffix structures (autocomplete)",
   "full": "Tries, radix trees & suffix structures (autocomplete)",
   "tier": "S",
   "min": 30,
   "pre": [
    "4.7",
    "3.3"
   ],
   "built": false
  },
  {
   "id": "4.12",
   "m": 4,
   "t": "Range-query trees",
   "full": "Range-query trees: segment tree (lazy propagation), Fenwick tree, interval tree",
   "tier": "S",
   "min": 40,
   "pre": [
    "4.7"
   ],
   "built": false
  },
  {
   "id": "4.13",
   "m": 4,
   "t": "Graphs I",
   "full": "Graphs I: representations, BFS, DFS, connected components, bipartite check",
   "tier": "C",
   "min": 30,
   "pre": [
    "4.4",
    "3.3"
   ],
   "built": true
  },
  {
   "id": "4.14",
   "m": 4,
   "t": "Graphs II",
   "full": "Graphs II: topological sort (Kahn/DFS), cycle detection, union-find",
   "tier": "C",
   "min": 30,
   "pre": [
    "4.13"
   ],
   "built": true
  },
  {
   "id": "4.15",
   "m": 4,
   "t": "Graphs III",
   "full": "Graphs III: shortest paths: Dijkstra, Bellman-Ford, Floyd-Warshall, A*",
   "tier": "C",
   "min": 40,
   "pre": [
    "4.10",
    "4.14"
   ],
   "built": true
  },
  {
   "id": "4.16",
   "m": 4,
   "t": "Graphs IV",
   "full": "Graphs IV: MST (Kruskal, Prim), SCC (Tarjan, Kosaraju), bridges & articulation points",
   "tier": "S",
   "min": 40,
   "pre": [
    "4.14",
    "4.15"
   ],
   "built": false
  },
  {
   "id": "4.17",
   "m": 4,
   "t": "Dynamic programming",
   "full": "Dynamic programming: memoization vs tabulation; Fibonacci, knapsack, LIS, edit distance, egg drop",
   "tier": "C",
   "min": 45,
   "pre": [
    "4.1",
    "4.6"
   ],
   "built": true
  },
  {
   "id": "4.18",
   "m": 4,
   "t": "Greedy, backtracking & bit manipulation",
   "full": "Greedy, backtracking & bit manipulation",
   "tier": "C",
   "min": 35,
   "pre": [
    "4.17"
   ],
   "built": true
  },
  {
   "id": "4.19",
   "m": 4,
   "t": "Coding-interview playbook",
   "full": "Coding-interview playbook: problem-solving framework, plus a gallery of the PDF programs with bugs found & fixed",
   "tier": "C",
   "min": 35,
   "pre": [
    "4.2",
    "4.17"
   ],
   "built": true
  },
  {
   "id": "5.1",
   "m": 5,
   "t": "JVM architecture & runtime memory areas (heap, stacks, metaspace, code cache)",
   "full": "JVM architecture & runtime memory areas (heap, stacks, metaspace, code cache)",
   "tier": "C",
   "min": 25,
   "pre": [
    "1.1",
    "1.2"
   ],
   "built": true
  },
  {
   "id": "5.2",
   "m": 5,
   "t": "Class loading",
   "full": "Class loading: loaders, delegation, linking, initialization",
   "tier": "S",
   "min": 30,
   "pre": [
    "5.1",
    "1.7"
   ],
   "built": false
  },
  {
   "id": "5.3",
   "m": 5,
   "t": "JIT & startup",
   "full": "JIT & startup: tiered C1/C2, inlining, escape analysis, deoptimization; CDS/AOT cache (Leyden), GraalVM native image",
   "tier": "S",
   "min": 35,
   "pre": [
    "5.1"
   ],
   "built": false
  },
  {
   "id": "5.4",
   "m": 5,
   "t": "Garbage collection fundamentals",
   "full": "Garbage collection fundamentals: reachability, generations, mark/sweep/compact, pauses",
   "tier": "C",
   "min": 30,
   "pre": [
    "5.1"
   ],
   "built": true
  },
  {
   "id": "5.5",
   "m": 5,
   "t": "The collectors",
   "full": "The collectors: Serial, Parallel, G1, ZGC, Shenandoah: trade-offs & how to choose; flags (legacy map)",
   "tier": "S",
   "min": 40,
   "pre": [
    "5.4"
   ],
   "built": false
  },
  {
   "id": "5.6",
   "m": 5,
   "t": "Object layout & references",
   "full": "Object layout & references: headers (compact headers), strong/soft/weak/phantom, Cleaner vs finalize",
   "tier": "S",
   "min": 30,
   "pre": [
    "5.4",
    "1.4"
   ],
   "built": false
  },
  {
   "id": "5.7",
   "m": 5,
   "t": "Diagnosing production JVMs",
   "full": "Diagnosing production JVMs: GC logs, thread & heap dumps, JFR/JMC, memory-leak hunting",
   "tier": "S",
   "min": 40,
   "pre": [
    "5.4",
    "5.5"
   ],
   "built": false,
   "rel": [
    "6.3"
   ]
  },
  {
   "id": "5.8",
   "m": 5,
   "t": "Performance methodology & JMH benchmarking",
   "full": "Performance methodology & JMH benchmarking",
   "tier": "S",
   "min": 35,
   "pre": [
    "5.3",
    "4.1"
   ],
   "built": false
  },
  {
   "id": "6.1",
   "m": 6,
   "t": "Threads",
   "full": "Threads: creation, lifecycle & states, interrupts, daemon threads",
   "tier": "C",
   "min": 20,
   "pre": [
    "1.2",
    "5.1"
   ],
   "built": true
  },
  {
   "id": "6.2",
   "m": 6,
   "t": "Java Memory Model",
   "full": "Java Memory Model: visibility, reordering, happens-before, volatile, final, safe publication",
   "tier": "S",
   "min": 30,
   "pre": [
    "6.1"
   ],
   "built": false
  },
  {
   "id": "6.3",
   "m": 6,
   "t": "Intrinsic locks & coordination",
   "full": "Intrinsic locks & coordination: synchronized, wait/notify, deadlock/livelock/starvation",
   "tier": "C",
   "min": 25,
   "pre": [
    "6.1",
    "6.2"
   ],
   "built": true
  },
  {
   "id": "6.4",
   "m": 6,
   "t": "Explicit locks & atomics",
   "full": "Explicit locks & atomics: ReentrantLock, ReadWriteLock, StampedLock, Condition, CAS, LongAdder",
   "tier": "C",
   "min": 25,
   "pre": [
    "6.3"
   ],
   "built": true
  },
  {
   "id": "6.5",
   "m": 6,
   "t": "Synchronizers",
   "full": "Synchronizers: CountDownLatch, CyclicBarrier, Phaser, Semaphore, Exchanger",
   "tier": "C",
   "min": 20,
   "pre": [
    "6.3"
   ],
   "built": true
  },
  {
   "id": "6.6",
   "m": 6,
   "t": "Concurrent collections & producer-consumer",
   "full": "Concurrent collections & producer-consumer: ConcurrentHashMap, CopyOnWrite, BlockingQueue family",
   "tier": "C",
   "min": 25,
   "pre": [
    "3.3",
    "6.4"
   ],
   "built": true
  },
  {
   "id": "6.7",
   "m": 6,
   "t": "Executors & thread pools",
   "full": "Executors & thread pools: ThreadPoolExecutor rules, sizing, rejection, shutdown",
   "tier": "C",
   "min": 25,
   "pre": [
    "6.1",
    "6.6"
   ],
   "built": true
  },
  {
   "id": "6.8",
   "m": 6,
   "t": "Fork/Join, parallelism & CompletableFuture composition",
   "full": "Fork/Join, parallelism & CompletableFuture composition",
   "tier": "C",
   "min": 30,
   "pre": [
    "6.7",
    "2.2"
   ],
   "built": true
  },
  {
   "id": "6.9",
   "m": 6,
   "t": "Virtual threads, structured concurrency & scoped values",
   "full": "Virtual threads, structured concurrency & scoped values",
   "tier": "C",
   "min": 30,
   "pre": [
    "6.7",
    "6.3"
   ],
   "built": true
  },
  {
   "id": "6.10",
   "m": 6,
   "t": "Reactive programming",
   "full": "Reactive programming: Reactive Streams, Project Reactor, backpressure; when not to use it",
   "tier": "S",
   "min": 30,
   "pre": [
    "6.8",
    "6.9",
    "2.3"
   ],
   "built": false
  },
  {
   "id": "6.11",
   "m": 6,
   "t": "Debugging & testing concurrent code; classic puzzles corrected (even/odd, ping-pong, bounded buffer)",
   "full": "Debugging & testing concurrent code; classic puzzles corrected (even/odd, ping-pong, bounded buffer)",
   "tier": "S",
   "min": 30,
   "pre": [
    "6.3",
    "6.5",
    "6.7"
   ],
   "built": false
  },
  {
   "id": "7.1",
   "m": 7,
   "t": "Design principles",
   "full": "Design principles: SOLID (Martin's definitions), DRY/KISS/YAGNI, coupling & cohesion, Law of Demeter",
   "tier": "C",
   "min": 25,
   "pre": [
    "1.3"
   ],
   "built": true
  },
  {
   "id": "7.2",
   "m": 7,
   "t": "Creational patterns",
   "full": "Creational patterns: Singleton (every variant & how to break it), Factory Method, Abstract Factory, Builder, Prototype",
   "tier": "C",
   "min": 30,
   "pre": [
    "7.1",
    "6.2",
    "1.11"
   ],
   "built": true
  },
  {
   "id": "7.3",
   "m": 7,
   "t": "Structural patterns",
   "full": "Structural patterns: Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy",
   "tier": "C",
   "min": 30,
   "pre": [
    "7.1",
    "1.3"
   ],
   "built": true
  },
  {
   "id": "7.4",
   "m": 7,
   "t": "Behavioral patterns I",
   "full": "Behavioral patterns I: Strategy, State, Template Method, Command, Chain of Responsibility",
   "tier": "C",
   "min": 25,
   "pre": [
    "7.1",
    "2.2"
   ],
   "built": true
  },
  {
   "id": "7.5",
   "m": 7,
   "t": "Behavioral patterns II",
   "full": "Behavioral patterns II: Observer, Iterator, Mediator, Memento, Visitor, Interpreter",
   "tier": "C",
   "min": 35,
   "pre": [
    "7.4",
    "1.9"
   ],
   "built": true
  },
  {
   "id": "7.6",
   "m": 7,
   "t": "Patterns in the JDK & Spring; anti-patterns & overengineering",
   "full": "Patterns in the JDK & Spring; anti-patterns & overengineering",
   "tier": "S",
   "min": 20,
   "pre": [
    "7.2",
    "7.3",
    "7.4",
    "7.5"
   ],
   "built": false
  },
  {
   "id": "7.7",
   "m": 7,
   "t": "Clean code & refactoring",
   "full": "Clean code & refactoring: code smells and the refactoring moves that fix them",
   "tier": "C",
   "min": 25,
   "pre": [
    "7.1"
   ],
   "built": true,
   "rel": [
    "8.2"
   ]
  },
  {
   "id": "7.8",
   "m": 7,
   "t": "Domain-Driven Design",
   "full": "Domain-Driven Design: ubiquitous language, bounded contexts, entities/value objects, aggregates, domain events",
   "tier": "S",
   "min": 35,
   "pre": [
    "7.1",
    "1.6"
   ],
   "built": false
  },
  {
   "id": "7.9",
   "m": 7,
   "t": "Architecture styles",
   "full": "Architecture styles: layered, hexagonal (ports & adapters), clean architecture, modular monolith",
   "tier": "S",
   "min": 30,
   "pre": [
    "7.1",
    "7.8"
   ],
   "built": false
  },
  {
   "id": "8.1",
   "m": 8,
   "t": "Testing strategy",
   "full": "Testing strategy: test pyramid/trophy, test-double taxonomy, what to test",
   "tier": "C",
   "min": 20,
   "pre": [
    "1.3",
    "7.1"
   ],
   "built": true
  },
  {
   "id": "8.2",
   "m": 8,
   "t": "JUnit 6",
   "full": "JUnit 6: lifecycle, assertions, parameterized & nested tests, tags with Surefire, extensions",
   "tier": "C",
   "min": 25,
   "pre": [
    "8.1"
   ],
   "built": true
  },
  {
   "id": "8.3",
   "m": 8,
   "t": "Mockito 5",
   "full": "Mockito 5: stubbing, verification, matchers, spies, captors, static mocks, strict stubs",
   "tier": "C",
   "min": 30,
   "pre": [
    "8.2"
   ],
   "built": true
  },
  {
   "id": "8.4",
   "m": 8,
   "t": "Beyond unit tests",
   "full": "Beyond unit tests: contract testing, mutation testing (PIT), ArchUnit, property-based testing",
   "tier": "S",
   "min": 30,
   "pre": [
    "8.2",
    "7.9"
   ],
   "built": false
  },
  {
   "id": "8.5",
   "m": 8,
   "t": "TDD & designing for testability",
   "full": "TDD & designing for testability",
   "tier": "C",
   "min": 25,
   "pre": [
    "8.3",
    "7.1"
   ],
   "built": true
  },
  {
   "id": "9.1",
   "m": 9,
   "t": "Maven & Gradle",
   "full": "Maven & Gradle: lifecycle, dependency management, scopes, BOMs, version conflicts",
   "tier": "C",
   "min": 30,
   "pre": [
    "1.1"
   ],
   "built": true
  },
  {
   "id": "9.2",
   "m": 9,
   "t": "Git workflows & pull-request hygiene",
   "full": "Git workflows & pull-request hygiene: trunk-based vs GitFlow, rebase vs merge, small PRs, commit messages",
   "tier": "C",
   "min": 25,
   "pre": [],
   "built": true
  },
  {
   "id": "9.3",
   "m": 9,
   "t": "Containers for Java",
   "full": "Containers for Java: Docker images & layers, JVM container awareness, jlink, small runtime images",
   "tier": "C",
   "min": 30,
   "pre": [
    "9.1",
    "5.1"
   ],
   "built": true
  },
  {
   "id": "9.4",
   "m": 9,
   "t": "Kubernetes essentials for backend engineers",
   "full": "Kubernetes essentials for backend engineers: pods, deployments, services, config, probes, resources",
   "tier": "C",
   "min": 35,
   "pre": [
    "9.3"
   ],
   "built": true
  },
  {
   "id": "9.5",
   "m": 9,
   "t": "CI/CD & release strategies",
   "full": "CI/CD & release strategies: pipelines, blue/green, canary, feature flags, rollback",
   "tier": "S",
   "min": 30,
   "pre": [
    "9.2",
    "9.3",
    "9.4"
   ],
   "built": false
  },
  {
   "id": "10.1",
   "m": 10,
   "t": "Relational model & keys (super, candidate, primary, alternate, foreign, surrogate)",
   "full": "Relational model & keys (super, candidate, primary, alternate, foreign, surrogate)",
   "tier": "C",
   "min": 20,
   "pre": [],
   "built": true
  },
  {
   "id": "10.2",
   "m": 10,
   "t": "SQL essentials",
   "full": "SQL essentials: joins (visualized), GROUP BY/HAVING, subqueries, CTEs",
   "tier": "C",
   "min": 30,
   "pre": [
    "10.1"
   ],
   "built": true
  },
  {
   "id": "10.3",
   "m": 10,
   "t": "Advanced SQL",
   "full": "Advanced SQL: window functions, upserts, keyset vs offset pagination",
   "tier": "S",
   "min": 30,
   "pre": [
    "10.2"
   ],
   "built": false,
   "rel": [
    "10.8"
   ]
  },
  {
   "id": "10.4",
   "m": 10,
   "t": "Normalization",
   "full": "Normalization: 1NF→BCNF→4NF/5NF, and when to denormalize",
   "tier": "C",
   "min": 30,
   "pre": [
    "10.1"
   ],
   "built": true
  },
  {
   "id": "10.5",
   "m": 10,
   "t": "Transactions & ACID done precisely; DELETE vs TRUNCATE vs DROP",
   "full": "Transactions & ACID done precisely; DELETE vs TRUNCATE vs DROP",
   "tier": "C",
   "min": 20,
   "pre": [
    "10.1"
   ],
   "built": true
  },
  {
   "id": "10.6",
   "m": 10,
   "t": "Isolation levels & anomalies, MVCC (PostgreSQL vs MySQL InnoDB)",
   "full": "Isolation levels & anomalies, MVCC (PostgreSQL vs MySQL InnoDB)",
   "tier": "C",
   "min": 35,
   "pre": [
    "10.5"
   ],
   "built": true
  },
  {
   "id": "10.7",
   "m": 10,
   "t": "Locking",
   "full": "Locking: shared/exclusive, row/gap locks, SELECT … FOR UPDATE / SKIP LOCKED, deadlocks, optimistic vs pessimistic",
   "tier": "S",
   "min": 30,
   "pre": [
    "10.6"
   ],
   "built": false
  },
  {
   "id": "10.8",
   "m": 10,
   "t": "Indexes",
   "full": "Indexes: B+tree, clustered vs secondary, composite/leftmost prefix, covering, hash/GIN/BRIN, when indexes hurt",
   "tier": "C",
   "min": 35,
   "pre": [
    "10.2",
    "4.9"
   ],
   "built": true
  },
  {
   "id": "10.9",
   "m": 10,
   "t": "Query plans & tuning",
   "full": "Query plans & tuning: EXPLAIN, join algorithms, statistics",
   "tier": "S",
   "min": 30,
   "pre": [
    "10.8"
   ],
   "built": false
  },
  {
   "id": "10.10",
   "m": 10,
   "t": "JDBC, connection pooling (HikariCP) & SQL injection",
   "full": "JDBC, connection pooling (HikariCP) & SQL injection",
   "tier": "C",
   "min": 25,
   "pre": [
    "10.5",
    "6.7"
   ],
   "built": true
  },
  {
   "id": "10.11",
   "m": 10,
   "t": "Schema migrations & zero-downtime changes",
   "full": "Schema migrations & zero-downtime changes: Flyway/Liquibase, expand-and-contract",
   "tier": "S",
   "min": 25,
   "pre": [
    "10.5",
    "10.7",
    "10.8"
   ],
   "built": false
  },
  {
   "id": "11.1",
   "m": 11,
   "t": "Replication",
   "full": "Replication: leader-follower, multi-leader, leaderless; sync vs async; replication lag",
   "tier": "S",
   "min": 25,
   "pre": [
    "10.5",
    "10.6"
   ],
   "built": false
  },
  {
   "id": "11.2",
   "m": 11,
   "t": "Partitioning & sharding",
   "full": "Partitioning & sharding: range/hash/list, shard keys, hotspots, consistent hashing, resharding",
   "tier": "C",
   "min": 30,
   "pre": [
    "10.8",
    "11.1"
   ],
   "built": true
  },
  {
   "id": "11.3",
   "m": 11,
   "t": "CAP, PACELC & consistency models (linearizable → eventual)",
   "full": "CAP, PACELC & consistency models (linearizable → eventual)",
   "tier": "C",
   "min": 25,
   "pre": [
    "11.1"
   ],
   "built": true
  },
  {
   "id": "11.4",
   "m": 11,
   "t": "Storage engines",
   "full": "Storage engines: B-tree vs LSM-tree, write/read/space amplification",
   "tier": "S",
   "min": 25,
   "pre": [
    "10.8",
    "4.9"
   ],
   "built": false
  },
  {
   "id": "11.5",
   "m": 11,
   "t": "NoSQL families",
   "full": "NoSQL families: key-value, document, wide-column, search, graph, time-series; how to choose",
   "tier": "C",
   "min": 25,
   "pre": [
    "11.2",
    "11.3"
   ],
   "built": true
  },
  {
   "id": "11.6",
   "m": 11,
   "t": "Redis in depth",
   "full": "Redis in depth: data types, persistence, eviction, cluster; cache, lock & rate-limit use cases",
   "tier": "C",
   "min": 30,
   "pre": [
    "11.5"
   ],
   "built": true
  },
  {
   "id": "12.1",
   "m": 12,
   "t": "ORM concepts",
   "full": "ORM concepts: impedance mismatch; JPA vs Hibernate vs Spring Data; legacy API map (Hibernate 5→7)",
   "tier": "C",
   "min": 15,
   "pre": [
    "10.2",
    "2.5"
   ],
   "built": true
  },
  {
   "id": "12.2",
   "m": 12,
   "t": "Entity mapping",
   "full": "Entity mapping: identifiers & generation strategies, embeddables, inheritance mapping, enums & converters",
   "tier": "C",
   "min": 30,
   "pre": [
    "12.1",
    "10.1"
   ],
   "built": true
  },
  {
   "id": "12.3",
   "m": 12,
   "t": "Persistence context & entity lifecycle",
   "full": "Persistence context & entity lifecycle: states, flush, dirty checking",
   "tier": "C",
   "min": 30,
   "pre": [
    "12.2"
   ],
   "built": true
  },
  {
   "id": "12.4",
   "m": 12,
   "t": "Associations",
   "full": "Associations: owning side & mappedBy, cascade vs orphanRemoval, collection pitfalls",
   "tier": "C",
   "min": 30,
   "pre": [
    "12.3",
    "1.4"
   ],
   "built": true
  },
  {
   "id": "12.5",
   "m": 12,
   "t": "Fetching & N+1",
   "full": "Fetching & N+1: lazy vs eager, JOIN FETCH, entity graphs, batch size, DTO projections",
   "tier": "C",
   "min": 30,
   "pre": [
    "12.4"
   ],
   "built": true
  },
  {
   "id": "12.6",
   "m": 12,
   "t": "Querying",
   "full": "Querying: JPQL/HQL, Criteria, native SQL, pagination pitfalls",
   "tier": "C",
   "min": 25,
   "pre": [
    "12.3",
    "10.2",
    "10.3"
   ],
   "built": true
  },
  {
   "id": "12.7",
   "m": 12,
   "t": "Caching",
   "full": "Caching: persistence context, second-level & query cache",
   "tier": "S",
   "min": 25,
   "pre": [
    "12.3"
   ],
   "built": false
  },
  {
   "id": "12.8",
   "m": 12,
   "t": "Concurrency control",
   "full": "Concurrency control: @Version optimistic locking, pessimistic lock modes",
   "tier": "C",
   "min": 25,
   "pre": [
    "12.3",
    "10.7"
   ],
   "built": true
  },
  {
   "id": "12.9",
   "m": 12,
   "t": "Spring Data JPA",
   "full": "Spring Data JPA: repositories, derived queries, @Query, projections, specifications, auditing",
   "tier": "C",
   "min": 30,
   "pre": [
    "12.6"
   ],
   "built": true,
   "rel": [
    "13.1"
   ]
  },
  {
   "id": "12.10",
   "m": 12,
   "t": "Spring transactions",
   "full": "Spring transactions: @Transactional internals, propagation, isolation, rollback rules, self-invocation",
   "tier": "C",
   "min": 35,
   "pre": [
    "10.6",
    "12.3"
   ],
   "built": true,
   "rel": [
    "13.4"
   ]
  },
  {
   "id": "12.11",
   "m": 12,
   "t": "ORM performance",
   "full": "ORM performance: batching, StatelessSession, open-in-view, serialization cycles",
   "tier": "S",
   "min": 30,
   "pre": [
    "12.5",
    "12.10",
    "10.10"
   ],
   "built": false
  },
  {
   "id": "13.1",
   "m": 13,
   "t": "IoC & dependency injection",
   "full": "IoC & dependency injection: container, BeanFactory vs ApplicationContext, injection styles",
   "tier": "C",
   "min": 25,
   "pre": [
    "1.3",
    "7.1"
   ],
   "built": false
  },
  {
   "id": "13.2",
   "m": 13,
   "t": "Configuration",
   "full": "Configuration: @Configuration/@Bean, component scan, profiles, @Conditional, properties, @ConfigurationProperties, SpEL",
   "tier": "C",
   "min": 25,
   "pre": [
    "13.1"
   ],
   "built": false
  },
  {
   "id": "13.3",
   "m": 13,
   "t": "Bean scopes & lifecycle; BeanPostProcessor; circular dependencies",
   "full": "Bean scopes & lifecycle; BeanPostProcessor; circular dependencies",
   "tier": "C",
   "min": 30,
   "pre": [
    "13.1"
   ],
   "built": false
  },
  {
   "id": "13.4",
   "m": 13,
   "t": "AOP",
   "full": "AOP: JDK vs CGLIB proxies, advice types, pointcuts, ordering, the self-invocation trap",
   "tier": "C",
   "min": 30,
   "pre": [
    "13.3",
    "7.3",
    "2.5"
   ],
   "built": false
  },
  {
   "id": "13.5",
   "m": 13,
   "t": "Events, @Async, scheduling & Spring's built-in resilience (@Retryable, @ConcurrencyLimit)",
   "full": "Events, @Async, scheduling & Spring's built-in resilience (@Retryable, @ConcurrencyLimit)",
   "tier": "S",
   "min": 30,
   "pre": [
    "13.4",
    "12.10",
    "6.7"
   ],
   "built": false
  },
  {
   "id": "14.1",
   "m": 14,
   "t": "Spring Boot",
   "full": "Spring Boot: starters, auto-configuration internals, externalized config precedence",
   "tier": "C",
   "min": 30,
   "pre": [
    "13.2"
   ],
   "built": false
  },
  {
   "id": "14.2",
   "m": 14,
   "t": "Spring MVC request lifecycle",
   "full": "Spring MVC request lifecycle: DispatcherServlet, handler mapping, binding, validation, exception handling",
   "tier": "C",
   "min": 30,
   "pre": [
    "14.1"
   ],
   "built": false
  },
  {
   "id": "14.3",
   "m": 14,
   "t": "REST API design",
   "full": "REST API design: resources, HTTP semantics, status codes, versioning, pagination, idempotency keys, ProblemDetail, OpenAPI",
   "tier": "C",
   "min": 35,
   "pre": [
    "14.2"
   ],
   "built": false,
   "rel": [
    "20.2"
   ]
  },
  {
   "id": "14.4",
   "m": 14,
   "t": "HTTP clients",
   "full": "HTTP clients: RestClient, HTTP interface clients, WebClient; timeouts & retries",
   "tier": "C",
   "min": 25,
   "pre": [
    "14.1"
   ],
   "built": false,
   "rel": [
    "20.1"
   ]
  },
  {
   "id": "14.5",
   "m": 14,
   "t": "Choosing a concurrency model",
   "full": "Choosing a concurrency model: MVC + virtual threads vs WebFlux",
   "tier": "S",
   "min": 25,
   "pre": [
    "6.9",
    "14.2"
   ],
   "built": false
  },
  {
   "id": "14.6",
   "m": 14,
   "t": "Caching with Spring",
   "full": "Caching with Spring: @Cacheable, cache providers, Redis",
   "tier": "C",
   "min": 25,
   "pre": [
    "13.4",
    "11.6"
   ],
   "built": false
  },
  {
   "id": "14.7",
   "m": 14,
   "t": "Beyond REST",
   "full": "Beyond REST: gRPC & GraphQL with Spring (brief, with trade-offs)",
   "tier": "E",
   "min": 20,
   "pre": [
    "14.3"
   ],
   "built": false,
   "rel": [
    "20.2"
   ]
  },
  {
   "id": "14.8",
   "m": 14,
   "t": "Testing Spring Boot apps",
   "full": "Testing Spring Boot apps: test slices, @MockitoBean, Testcontainers",
   "tier": "C",
   "min": 30,
   "pre": [
    "8.3",
    "13.1",
    "14.2"
   ],
   "built": false
  },
  {
   "id": "15.1",
   "m": 15,
   "t": "Security fundamentals",
   "full": "Security fundamentals: authn vs authz, OWASP Top 10 2025, hashing vs encryption vs signing, password storage",
   "tier": "C",
   "min": 30,
   "pre": [
    "14.2",
    "14.3"
   ],
   "built": false
  },
  {
   "id": "15.2",
   "m": 15,
   "t": "Spring Security architecture",
   "full": "Spring Security architecture: filter chain, SecurityContext, request walk-through",
   "tier": "C",
   "min": 30,
   "pre": [
    "14.2",
    "13.4",
    "15.1"
   ],
   "built": false
  },
  {
   "id": "15.3",
   "m": 15,
   "t": "Authentication",
   "full": "Authentication: UserDetailsService, PasswordEncoder, sessions vs stateless, MFA",
   "tier": "C",
   "min": 30,
   "pre": [
    "15.2"
   ],
   "built": false
  },
  {
   "id": "15.4",
   "m": 15,
   "t": "Authorization",
   "full": "Authorization: request rules & method security",
   "tier": "C",
   "min": 25,
   "pre": [
    "15.2",
    "13.4"
   ],
   "built": false
  },
  {
   "id": "15.5",
   "m": 15,
   "t": "OAuth2 & OIDC",
   "full": "OAuth2 & OIDC: roles, authorization code + PKCE, JWT validation, resource servers",
   "tier": "C",
   "min": 40,
   "pre": [
    "15.3",
    "15.4"
   ],
   "built": false,
   "rel": [
    "20.3"
   ]
  },
  {
   "id": "15.6",
   "m": 15,
   "t": "Web/API security",
   "full": "Web/API security: CSRF, CORS, security headers, secrets management, common API vulnerabilities",
   "tier": "S",
   "min": 35,
   "pre": [
    "15.4",
    "15.5"
   ],
   "built": false
  },
  {
   "id": "16.1",
   "m": 16,
   "t": "Monolith vs modular monolith vs microservices",
   "full": "Monolith vs modular monolith vs microservices: real trade-offs",
   "tier": "C",
   "min": 25,
   "pre": [
    "7.9",
    "14.1"
   ],
   "built": false
  },
  {
   "id": "16.2",
   "m": 16,
   "t": "Decomposition & migration",
   "full": "Decomposition & migration: by business capability or subdomain, Strangler Fig",
   "tier": "C",
   "min": 25,
   "pre": [
    "16.1",
    "7.8"
   ],
   "built": false
  },
  {
   "id": "16.3",
   "m": 16,
   "t": "Data in microservices",
   "full": "Data in microservices: database-per-service, sagas, transactional outbox, CQRS, event sourcing",
   "tier": "C",
   "min": 45,
   "pre": [
    "16.1",
    "10.5",
    "12.10"
   ],
   "built": false
  },
  {
   "id": "16.4",
   "m": 16,
   "t": "Communication",
   "full": "Communication: sync vs async, API gateway & BFF, service discovery, service mesh",
   "tier": "C",
   "min": 30,
   "pre": [
    "16.1",
    "14.4"
   ],
   "built": false,
   "rel": [
    "20.2"
   ]
  },
  {
   "id": "16.5",
   "m": 16,
   "t": "Resilience",
   "full": "Resilience: timeouts, retries + jitter, circuit breaker, bulkhead, rate limiter, fallbacks",
   "tier": "C",
   "min": 40,
   "pre": [
    "16.4",
    "6.7"
   ],
   "built": false
  },
  {
   "id": "16.6",
   "m": 16,
   "t": "Spring Cloud in 2026",
   "full": "Spring Cloud in 2026: config, gateway, discovery, load balancer, OpenFeign → HTTP interfaces",
   "tier": "S",
   "min": 30,
   "pre": [
    "16.4",
    "16.5",
    "14.4"
   ],
   "built": false
  },
  {
   "id": "17.1",
   "m": 17,
   "t": "Messaging fundamentals",
   "full": "Messaging fundamentals: queues vs pub/sub, delivery semantics, ordering, idempotent consumers, DLQs",
   "tier": "C",
   "min": 30,
   "pre": [
    "16.4"
   ],
   "built": false
  },
  {
   "id": "17.2",
   "m": 17,
   "t": "Kafka architecture",
   "full": "Kafka architecture: topics, partitions, offsets, segments, retention, compaction, KRaft (ZooKeeper legacy)",
   "tier": "C",
   "min": 35,
   "pre": [
    "17.1",
    "11.2"
   ],
   "built": false
  },
  {
   "id": "17.3",
   "m": 17,
   "t": "Replication & durability",
   "full": "Replication & durability: ISR, high watermark, acks × min.insync.replicas, unclean election",
   "tier": "C",
   "min": 35,
   "pre": [
    "17.2"
   ],
   "built": false
  },
  {
   "id": "17.4",
   "m": 17,
   "t": "Producers",
   "full": "Producers: partitioning, batching, compression, idempotence, transactions & exactly-once",
   "tier": "C",
   "min": 35,
   "pre": [
    "17.2",
    "17.3"
   ],
   "built": false
  },
  {
   "id": "17.5",
   "m": 17,
   "t": "Consumers",
   "full": "Consumers: groups, assignment & rebalancing (classic vs KIP-848), offsets, share groups",
   "tier": "C",
   "min": 40,
   "pre": [
    "17.2",
    "17.4"
   ],
   "built": false
  },
  {
   "id": "17.6",
   "m": 17,
   "t": "Kafka ecosystem & Spring",
   "full": "Kafka ecosystem & Spring: Streams, Connect, Schema Registry, Spring for Apache Kafka (error handling, DLT)",
   "tier": "S",
   "min": 35,
   "pre": [
    "17.4",
    "17.5",
    "14.1"
   ],
   "built": false
  },
  {
   "id": "17.7",
   "m": 17,
   "t": "Choosing a broker",
   "full": "Choosing a broker: Kafka vs RabbitMQ vs others",
   "tier": "S",
   "min": 25,
   "pre": [
    "17.1",
    "17.5"
   ],
   "built": false
  },
  {
   "id": "18.1",
   "m": 18,
   "t": "The three signals",
   "full": "The three signals: structured logs, metrics, traces; correlation IDs",
   "tier": "C",
   "min": 25,
   "pre": [
    "14.1",
    "14.2"
   ],
   "built": false
  },
  {
   "id": "18.2",
   "m": 18,
   "t": "Spring Boot Actuator",
   "full": "Spring Boot Actuator: endpoints, health groups, Kubernetes probes, securing endpoints",
   "tier": "C",
   "min": 25,
   "pre": [
    "18.1",
    "15.4",
    "9.4"
   ],
   "built": false
  },
  {
   "id": "18.3",
   "m": 18,
   "t": "Micrometer & OpenTelemetry",
   "full": "Micrometer & OpenTelemetry: meters, tags & cardinality, tracing, OTLP",
   "tier": "S",
   "min": 35,
   "pre": [
    "18.1",
    "18.2"
   ],
   "built": false
  },
  {
   "id": "18.4",
   "m": 18,
   "t": "SRE practice",
   "full": "SRE practice: SLI/SLO/SLA, error budgets, alerting, incident response & postmortems",
   "tier": "S",
   "min": 35,
   "pre": [
    "18.3"
   ],
   "built": false,
   "rel": [
    "19.1"
   ]
  },
  {
   "id": "19.1",
   "m": 19,
   "t": "The system-design interview method & back-of-the-envelope estimation",
   "full": "The system-design interview method & back-of-the-envelope estimation",
   "tier": "C",
   "min": 35,
   "pre": [
    "11.3"
   ],
   "built": false
  },
  {
   "id": "19.2",
   "m": 19,
   "t": "Scaling building blocks",
   "full": "Scaling building blocks: stateless services, load balancers (L4/L7), CDNs, autoscaling",
   "tier": "C",
   "min": 30,
   "pre": [
    "19.1"
   ],
   "built": false,
   "rel": [
    "20.1"
   ]
  },
  {
   "id": "19.3",
   "m": 19,
   "t": "Caching strategies",
   "full": "Caching strategies: cache-aside, read/write-through, write-behind, invalidation, stampedes",
   "tier": "C",
   "min": 35,
   "pre": [
    "19.1",
    "11.6"
   ],
   "built": false
  },
  {
   "id": "19.4",
   "m": 19,
   "t": "Rate limiting",
   "full": "Rate limiting: token bucket, leaky bucket, fixed/sliding windows; distributed limiters",
   "tier": "C",
   "min": 30,
   "pre": [
    "19.1",
    "11.6"
   ],
   "built": false
  },
  {
   "id": "19.5",
   "m": 19,
   "t": "Distributed systems core",
   "full": "Distributed systems core: clocks (Lamport/vector), consensus (Raft), leader election, distributed locks & fencing",
   "tier": "S",
   "min": 45,
   "pre": [
    "11.1",
    "11.3",
    "6.2"
   ],
   "built": false
  },
  {
   "id": "19.6",
   "m": 19,
   "t": "IDs, idempotency & \"exactly-once\"",
   "full": "IDs, idempotency & \"exactly-once\": UUIDv7, Snowflake IDs, idempotency keys, 2PC vs saga",
   "tier": "S",
   "min": 35,
   "pre": [
    "19.5",
    "16.3",
    "14.3"
   ],
   "built": false
  },
  {
   "id": "19.7",
   "m": 19,
   "t": "Case study",
   "full": "Case study: URL shortener",
   "tier": "C",
   "min": 40,
   "pre": [
    "19.1",
    "19.4"
   ],
   "built": false
  },
  {
   "id": "19.8",
   "m": 19,
   "t": "Case study",
   "full": "Case study: distributed rate limiter / API gateway",
   "tier": "S",
   "min": 40,
   "pre": [
    "19.4",
    "16.4",
    "16.6"
   ],
   "built": false
  },
  {
   "id": "19.9",
   "m": 19,
   "t": "Case study",
   "full": "Case study: news feed / timeline (fan-out on write vs read)",
   "tier": "S",
   "min": 40,
   "pre": [
    "19.3",
    "17.2"
   ],
   "built": false
  },
  {
   "id": "19.10",
   "m": 19,
   "t": "Case study",
   "full": "Case study: chat & notification system (WebSocket, presence, delivery)",
   "tier": "S",
   "min": 40,
   "pre": [
    "17.5",
    "19.6"
   ],
   "built": false,
   "rel": [
    "20.2"
   ]
  },
  {
   "id": "19.11",
   "m": 19,
   "t": "Case study",
   "full": "Case study: payment system (idempotency, double-entry ledger, reconciliation)",
   "tier": "S",
   "min": 45,
   "pre": [
    "19.6",
    "16.3",
    "10.5",
    "1.10"
   ],
   "built": false
  },
  {
   "id": "20.1",
   "m": 20,
   "t": "Network basics for backend engineers",
   "full": "Network basics for backend engineers: OSI vs TCP/IP, TCP vs UDP, DNS",
   "tier": "C",
   "min": 30,
   "pre": [],
   "built": false
  },
  {
   "id": "20.2",
   "m": 20,
   "t": "HTTP/1.1 → HTTP/2 → HTTP/3 (QUIC); WebSocket, SSE, gRPC transports",
   "full": "HTTP/1.1 → HTTP/2 → HTTP/3 (QUIC); WebSocket, SSE, gRPC transports",
   "tier": "C",
   "min": 35,
   "pre": [
    "20.1"
   ],
   "built": false
  },
  {
   "id": "20.3",
   "m": 20,
   "t": "TLS 1.3 (RFC 9846)",
   "full": "TLS 1.3 (RFC 9846): handshake, certificates & chains, mTLS",
   "tier": "C",
   "min": 35,
   "pre": [
    "20.1",
    "15.1"
   ],
   "built": false
  },
  {
   "id": "21.1",
   "m": 21,
   "t": "Code review that helps",
   "full": "Code review that helps: what to look for, how to comment (Google engineering practices)",
   "tier": "C",
   "min": 25,
   "pre": [
    "9.2"
   ],
   "built": false
  },
  {
   "id": "21.2",
   "m": 21,
   "t": "Design docs & ADRs",
   "full": "Design docs & ADRs: writing decisions down; trade-off tables",
   "tier": "S",
   "min": 30,
   "pre": [
    "17.7"
   ],
   "built": false
  },
  {
   "id": "21.3",
   "m": 21,
   "t": "Technical debt, estimation & prioritization",
   "full": "Technical debt, estimation & prioritization",
   "tier": "S",
   "min": 30,
   "pre": [],
   "built": false
  },
  {
   "id": "21.4",
   "m": 21,
   "t": "Interview strategy",
   "full": "Interview strategy: coding, system design & behavioral (STAR) rounds",
   "tier": "C",
   "min": 30,
   "pre": [
    "4.19",
    "19.1"
   ],
   "built": false
  },
  {
   "id": "E.1",
   "m": 99,
   "t": "LLM-powered features in Java backends",
   "full": "LLM-powered features in Java backends: Spring AI, RAG basics, guardrails, cost & latency",
   "tier": "E",
   "min": 40,
   "pre": [
    "14.4",
    "15.6",
    "16.5",
    "18.3"
   ],
   "built": false
  }
 ]
};
