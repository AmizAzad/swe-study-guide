# Phase 4 notes — group g2 (lessons 2.1, 2.2, 2.3, 2.7, 3.1, 3.2, 3.4, 3.5)

Author run: 2026-12-07. JDK for every check: Temurin 25.0.5.1+2 (`$USERPROFILE/.jdks/jdk-25.0.5.1+2`), Windows 11.
Verification programs: `SCRATCH/verify/<lessonId>/` (SCRATCH = session scratchpad).
Glossary: `_research/phase4/glossary-g2.json` (38 new keys).

## Shared-engine issue found (not fixed: shared files are off limits)
- **OBS** `css/widgets.css:116` `.tv-stage { display: grid; }` has no `grid-template-columns: minmax(0,1fr)` below 900 px, so a tableviz table wider than the viewport makes the *page* scroll horizontally at 360 px (2.1's 6-column PECS matrix: scrollWidth 647 vs 360). **Workaround used:** wide tables are rendered as `stepper` frames (the stepper stage has `overflow-x:auto`). **REC** for the coordinator: add `grid-template-columns: minmax(0, 1fr)` to `.tv-stage` (and the same check for any grid container holding tables).

## Per lesson

### 2.1 Generics
- Sources: JLS 25 §4.6 (phase 2, 2026-12-03); Oracle wildcard guidelines (phase 2, 2026-12-02); **NEW** Oracle tutorial "Restrictions on Generics" https://docs.oracle.com/javase/tutorial/java/generics/restrictions.html (2026-12-07); JEP 401 (phase 2). Effective Java Item 31 cited as a book note (not retrieved; phase-2 E flags item numbers as from memory).
- Programs: `verify/2.1/cells/C1..C20.java` (one javac run per PECS cell; `results.txt`), `Run21.java`, `Bad21.java`, `Bad21b.java`, `Money.java` (javap).
- Key outputs: `? extends`: add(Integer)/add(Number) ✗ "cannot be converted to CAP#1", add(null) ✓, Number get ✓; `? super Integer`: add(Integer) ✓, add(Number) ✗, Number get ✗ "CAP#1 cannot be converted to Number", Object get ✓; `?`: only null/Object. Notes' p51 snippet: lines 3, 12, 13 errors; `? super Number`.add(1) compiles. `Collections.copy(dst,src)` → [1, 2, 3]; reverse → "cannot be applied to given types". `instanceof List<String>` → "Object cannot be safely cast to List<String>" (JDK 16+ wording). `new T()` / `List<int>` → "unexpected type"; generic array creation; "name clash … same erasure". strictMax(LocalDate) → "inference variable T has incompatible bounds"; max → 2025-06-30. ArrayStoreException: java.lang.Integer. Bridge `compareTo(java.lang.Object)` present. Varargs → "Possible heap pollution from parameterized vararg type T".
- Uncertain: none in the lesson text.

### 2.2 Lambdas
- Sources: **NEW** java.util.function package summary (SE 25) and Oracle tutorial "Lambda Expressions" (both 2026-12-07); Function/Supplier javadoc and Method References tutorial (phase 2).
- Programs: `verify/2.2/Run22.java`, `Bad22.java`, `Bad22b.java`, `Lam.java` (javap), `Fixed22.java`.
- Key outputs: [4, 3, 6]; 42; andThen 8, compose 7; bound 5, unbound 2; lambda this → "outer", anonymous → "anon"; a-b comparator [0, 1, -2147483648]; (int)(a-b) doubles [999.0, 1000.9, 1000.2]; validation predicate true/false/false/false; UncheckedIOException cause NoSuchFileException; javac: "variable b is already defined", "invalid method reference", "Unexpected @FunctionalInterface annotation", "local variables referenced from a lambda expression must be final or effectively final", "unreported exception IOException"; javap: `invokedynamic`, `LambdaMetafactory.metafactory`, `private static java.lang.Integer lambda$f$0(java.lang.String)`.
- Uncertain (marked in text): whether non-capturing lambdas are cached as one instance (implementation detail).

### 2.3 Streams
- Sources: **NEW** java.util.stream package summary and Collectors javadoc (SE 25, 2026-12-07); HashSet javadoc (phase 2); JDK 25 src.zip for `@since 16` (Stream.toList) and `@since 12` (teeing) — cited as a note source.
- Programs: `verify/2.3/Run23.java`, `Gallery.java` (generates `frames.js`, pasted into the lesson), `E2.java`.
- Decision 9: Employee data is our own 10-row sample (labelled in the lesson); no attempt to reproduce the notes' outputs.
- Key outputs: log [filter a, filter bb, map bb] → Optional[BB]; sorted barrier log has all 4 filters; reuse → "stream has already been operated upon or closed"; `List.of(1,2,3).stream().peek().count()` → 3 with **no** peek output (elided), with filter → peeks run; second highest {9,9,6}: 9 / with distinct 6; duplicate letters default HashMap [a, e, v, i] (notes say [a, e, i, v]); LinkedHashMap [i, v, e, a]; groupingBy class java.util.HashMap; toMap dup "Duplicate key a (attempted merging values apple and avocado)"; partitioningBy {false=[1, 3, 5], true=[]}; reduce(0,max) on negatives 0; toList UOE, allows null; Collectors.toList → ArrayList; teeing 108/6; gallery results Q1–Q16 as in the lesson.
- Uncertain: none.

### 2.7 I/O & NIO.2 (NEW research)
- Sources added (all retrieved 2026-12-07): JEP 400 https://openjdk.org/jeps/400 (via curl; WebFetch 403, see failures); Buffer, ByteBuffer, FileChannel, Files, Path, FileReader javadoc (SE 25, docs.oracle.com/en/java/javase/25/docs/api/...); Oracle tutorials Character Streams and Buffered Streams; JDK 25 src.zip Paths.java apiNote (note source).
- Programs: `verify/2.7/Run27.java` (run with `-Dstdout.encoding=UTF-8` to read the output), `Body.java`.
- Key outputs: defaultCharset=UTF-8, native.encoding=Cp1252, stdout.encoding=Cp1252; ByteBuffer trace allocate(8) → put×3 pos 3 → flip 0/3 → get×2 pos 2 → compact pos 1 lim 8 [cbc…] → put d → flip 0/2 → clear 0/8 (bytes kept); forgot flip remaining 6; Over/UnderflowException; BIG_ENDIAN; "café" = 6 bytes UTF-8; ISO-8859-1 read → "cafÃ©"; Files.readString on Latin-1 → MalformedInputException: Input length = 1; FileReader → U+FFFD, no exception; levels {ERROR=1, INFO=2, WARN=2}; words 12; walk order "", main, main/java, main/java/App.java, README.md; normalize logs/app.log; mapped 1 MiB isDirect true; ReadOnlyBufferException; transferTo 1,048,576 equal; read loop 256 reads; printBody prints 5 rows; limit(-1) → IAE.
- **OBS, not taught:** deleting a file while a `Files.lines` stream is still open **succeeded** on Windows (NIO opens with share-delete), so the lesson does not claim a visible delete failure; the handle-leak claim relies on the javadoc ("The file is closed by closing the stream").
- Removed (could not verify): a claim that Arena-based `FileChannel.map` lifts the 2 GB mapping limit.
- Not researched (kept out / pointed to 6.9): virtual-thread pinning on file I/O.

### 3.1 Collections map
- Sources: phase 2 only (JEP 431, SequencedCollection/Map javadoc, PriorityQueue/ArrayList/TreeMap sources, HashMap javadoc).
- Program: `verify/3.1/Run31.java`. Key outputs: getLast 3 3 3 2; LHM putFirst {b=3, a=1}; reversed view [4, 3, 2, 1] and write-through; LinkedHashSet addFirst(2) → [2, 3, 1]; TreeSet.addFirst/TreeMap.putFirst UOE; empty getFirst NSEE; sequenced membership (HashSet/PQ/HashMap false); null table; PQ [1, 3, 8, 5] / poll 1,3,5,8; recently viewed [phone, laptop, tv]; empty TreeMap put(null) → NPE.
- Uncertain (marked): LinkedList vs ArrayList practical gap; per-element memory numbers.

### 3.2 Lists & deques
- Sources: phase 2 (ArrayList, ArraysSupport, Vector, ArrayDeque master/jdk8u, LinkedList sources, Stack javadoc); Stack javadoc wording re-read in JDK 25 src.zip.
- Programs: `verify/3.2/Run32.java` (needs `--add-opens java.base/java.util=ALL-UNNAMED`; dumps `frames.txt` → `grow.js`, `ring.js` pasted into the lesson), `PdfLists.java` (notes' CustomArrayList/VectorDemo transcribed).
- Key outputs: caps 0,10,15,22,33,49,73 (grows at adds 1,11,16,23,34,50; 129 copied); n=100 → 109, 202 copied; 1M → 30 grows, 2,430,972 copied, cap 1,215,487; presized 0 grows; Vector 10,20,40,80; Vector(10,5) 10..30; ArrayDeque 17 → 36 → 74 → 111 → 166 → 249; ring frames head/tail as shown; remove(1) [1, 3] vs remove(Integer.valueOf(1)) [2, 3]; Stack [1, 2, 3] vs ArrayDeque [3, 2, 1], peek 3; notes' classes: AIOOBE "Index 10 out of bounds for length 10" on 11th add; VectorDemo contains(3) true after remove(2), remove(Object 3) → "Index [2] is out of bounds", contains(null) NPE.
- Calc widget compute() cross-checked against the run with node for n = 50, 100, 1,000,000 (Vector and notes' mode too).
- Uncertain (marked): locality explanation magnitude.

### 3.4 Ordered & special maps
- Sources: **NEW** LinkedHashMap and NavigableMap javadoc (SE 25, 2026-12-07); phase 2 TreeMap/EnumMap/IdentityHashMap sources, WeakHashMap and LinkedHashSet javadoc.
- Programs: `verify/3.4/Run34.java` (dumps LRU `frames.txt`, pasted with `<`/`>` escaped), `Weak.java`.
- Key outputs: LRU trace {A,B,C} → get A {B,C,A} → put D {C,A,D} → put C=30 {A,D,C} → putFirst D {D,A,C} → put E {A,C,E} → containsKey A unchanged → getOrDefault A {C,E,A}; insertion order unaffected by get/re-put; get during keySet iteration of access-ordered map → CME; floor/ceiling/lower/higher 20/30/10/30, floorKey(5) null; headMap(30) [10, 20], tailMap(30) [30, 40], subMap(10,30) [10, 20]; view sees put(15); view.put(35) → IAE "key out of range"; TreeMap null → NPE; salary-only TreeSet drops Bob; idle clients [[c1], [c2]]; window sums 5 / 8; EnumMap {MON=1, WED=3, FRI=5}, no CME; IdentityHashMap size 2 vs HashMap 1, get(literal) null; WeakHashMap 3 → 2 left [trapped, interned].
- Uncertain (marked): GC timing in the WeakHashMap demo; cache-library policy details deferred to 19.x.

### 3.5 Iteration semantics
- Sources: phase 2 only (ArrayList/Vector sources, java.util.concurrent summary, CopyOnWriteArrayList, List, Set, Collections javadoc).
- Programs: `verify/3.5/Run35.java` (needs `--add-opens`), `E35.java`.
- Key outputs: modCount 0 → 1 after list.remove, CME on next(), list [a, b, c]; Iterator.remove modCount 1; second-to-last removal: no CME, visited [a, b]; notes' FailFastDemo printed [10, 20] then CME; set()/put(existing) no CME, put(new key) CME; COW saw [10, 20, 30], list [10, 20, 30, 40], it.remove UOE; CHM saw [0, 1, 2, 100]; CLQ saw [1, 2, 3]; Vector Enumeration saw [1, 2, 3, 4], Vector iterator CME; view 2 / copy 1; factory restrictions as tabled (IAE messages "duplicate element: a", "duplicate key: k"); List.of(1).contains(null) NPE; Arrays.asList set writes through; List.copyOf(List.of) same instance; record leak [ann, bob], with compact-constructor copy [ann]; Set.of order [four, three, one, two].

## Fetch failures
| URL | Error | Workaround |
|---|---|---|
| https://openjdk.org/jeps/400 (WebFetch) | HTTP 403 | Fetched with curl (200), text extracted locally (`SCRATCH/web/g2/jep400.txt`) |
| https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/file/Files.html (WebFetch, first 100k chars) | Truncated (page 194k chars) | Second WebFetch with offset 100000 read the method details |
| https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/Collectors.html | Truncated at 100k chars; teeing `@since` not visible | `@since 12` read from the JDK 25 src.zip instead |
| Heredoc in Bash tool for Gallery.java | shell parse error ("unexpected EOF") | Wrote the file with the Write tool |

## Open questions
1. Fix `.tv-stage` grid overflow in `css/widgets.css` (see top). After that, the 2.1 PECS matrix and 2.3 gallery could move back to `tableviz`.
2. Glossary key collisions: other groups may also define `lambda`, `functional-interface`, `capacity`, `fail-fast`, etc. Merge by keeping one definition and unioning the `lessons` arrays.
3. Effective Java item numbers (Item 31 for PECS) are from the book, not re-checked online (same caveat as phase 2 E).
4. Lessons link forward to 4.x (heaps/red-black trees), 5.1, 5.8, 6.6, 6.9, 19.x; the coordinator may want to replace "4.x"/"19.x" with exact ids once those lessons are fixed.
