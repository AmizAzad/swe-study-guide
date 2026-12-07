# Inventory: Code_29Dec25.pdf (35 pages)

Source text: `scratchpad\text\Code_29Dec25.txt` (2031 lines, read in full). Image: `scratchpad\img\Code_p31_0.png` (viewed).
Verification: programs were re-run on **Java 17.0.18** using the harness at
`C:\Users\AMIZ~1.AZA\AppData\Local\Temp\claude\08f649cf503a79af\061def44-0bf6-43e2-925a-36de61108fbc\scratchpad\verify_code\Verify.java` (single-threaded programs) and `verify_code\conc\*.java` (the three even/odd threading programs). Tag "RUN" = confirmed by execution; "TRACE" = reasoned by hand, not executed; "KNOW" = from general knowledge, verify in Phase 2.

---

## 1. One-line description

A personal collection of about 60 Java coding-interview programs and "predict the output" snippets. It covers strings and arrays, Java 8 streams (including a 15-question Employee stream exercise), classic algorithms (sorting, searching, Two/Three Sum, prefix sums, egg drop), multithreading (producer-consumer, even/odd printing), and core-Java gotchas (String pool, equals/hashCode, init order, overloading, finally), plus one SQL query. Nearly all of it is bare code with very little explanation.

---

## 2. Topic index (every page accounted for)

| Pages | Topic | Subtopics |
|---|---|---|
| 1–7 | Numbered string/number programs #1–#14 | Memoised Fibonacci, vowel counts, reverse number, repeated-char words, string reversal, palindromes (5 variants), anagram grouping, array flattening, String `==`/`equals`, max profit, stream array reversal, recursive factorial, capitalise words |
| 7–11 | #15 Producer–Consumer (3 variants) | `synchronized` + `wait/notify` with a flag; `ReentrantLock` + `Condition`; `synchronized` + `while` guard |
| 11–13 | Stream one-liners on strings and arrays | Letter frequency, duplicate / non-repeating / first non-repeating letter, second highest, longest string, numbers starting with "1", `String.join`, nth-highest salary from a Map |
| 13–14 | Even/odd printing with 2 threads (3 variants) | Java 7 `wait/notify`; `ExecutorService` + `CompletableFuture.thenApplyAsync`; `CompletableFuture.runAsync` + `IntPredicate` |
| 14–17 | "Java 8 coding questions": Employee stream exercise | 15 queries (groupingBy, counting, averaging, mapping, partitioningBy, LinkedHashMap ordering) plus the full output block on p17 |
| 17–18 | Merging two maps | `Map.merge`, `Stream.concat` + `toMap` (4-arg), stream pipeline with a seeded map supplier, outputs |
| 18–19 | More stream one-liners | Fibonacci via `Stream.iterate`, palindrome via `IntStream.noneMatch`, anagram via sorted join |
| 19 | Hashing problems | Two Sum (indices), Three Sum (indices) |
| 19–22 | Sorting | Bubble, selection, insertion (prose + one combined program); merge sort; quick sort (Lomuto) |
| 22–23 | Searching | Linear and binary search |
| 23–27 | Array problems | Left/right rotate by k; merge two sorted arrays; remove duplicates and pad with 0; elements appearing more than ⌊n/3⌋ times; union/intersection counts; itinerary from tickets; count of subarrays summing to K (prefix sums) |
| 27–29 | Small modelling problems | Knight-move validator; iterative factorial; deck of cards (enum Suit/Rank, shuffle, draw) |
| 29–31 | Core-Java behaviour | equals/hashCode contract with HashSet; order of static block, main, instance block, constructor and method |
| 31–32 | Egg drop problem | Naive recursive solution (2 eggs, 10 floors → 4) plus a screenshot image explaining the 2-egg/100-floor strategy |
| 32–33 | HashSet internals: mutating a key after insertion | `Student` with id-based equals/hashCode; mutation demo; "What HashSet does NOT do" explanation |
| 33 | Method overloading with inheritance | `test(int)` in parent vs `test(Integer)` in child → "Inside Parent" |
| 33 | SQL | Sum of marks per student, ordered descending |
| 33–35 | Custom HashMap key | Why override `hashCode`/`equals`; `Coordinate` class; `MapDemo` client |
| 35 | try/catch/finally | `return` inside `finally` overrides the earlier return |

Page check: p1–35 are all covered. p31 holds the end of the init-order demo, the egg-drop code and the image. p32 holds the egg-drop output and the start of the HashSet demo.

### 2a. Full program catalogue

C = stated complexity in the PDF; A = actual complexity. n = input length unless noted.

| # | Page | Problem | Technique | C (stated) | A (actual time / space) |
|---|---|---|---|---|---|
| 1 | 1 | Fibonacci with a Map cache | Top-down memoisation, recursion | none | O(n) / O(n) (map + stack) |
| 2 | 1 | Count vowels in a string | `split("")` stream + `Set.contains` | none | O(n) / O(n) (n one-char Strings) |
| 3 | 1–2 | Reverse an integer | Digit extraction `%10`, `/10` | none | O(d) / O(1) |
| 4 | 2 | Count of each vowel | Stream `groupingBy(counting())` | none | O(n) / O(n) — **does not compile** |
| 5 | 2 | Words containing repeated characters (+ "Alternate") | groupingBy per word; alternate: `length() > chars().distinct().count()` | none | O(L) / O(longest word) |
| 6a | 2–3 | Reverse string | `StringBuilder.reverse()` | none | O(n) / O(n) |
| 6b | 3 | Reverse "without inbuilt methods or another String" | Two pointers on `char[]` | none | O(n) / O(n) (copies via `toCharArray`) |
| 7a | 3 | Palindrome (simple) | Build reversed String by concatenation | none | **O(n²)** / O(n) — **missing semicolon** |
| 7b | 3 | Palindrome (two pointers) | Two pointers | none | O(n) / O(1) |
| 7c | 4 | Palindrome "without another String / StringBuilder" | `split("")`, compare mirrored indices | none | O(n) / O(n) |
| 7d | 4–5 | All palindromic substrings + longest | Expand around centre (odd + even) | none | O(n²) expansions, **O(n³)** worst because of `substring` per step / O(n²) |
| 7e | 5 | Palindrome number | Reverse digits | none | O(d) / O(1) |
| 8 | 5 | Group anagrams | Sorted-chars key + `computeIfAbsent` | none | O(n·k log k) / O(n·k) |
| 9 | 5–6 | Flatten nested `Object[]` | Recursion, `instanceof` | none | O(total elements) / O(depth + out) |
| 10 | 6 | String `==` vs `equals` vs `intern` | Predict the output | n/a | n/a |
| 11 | 6 | Max stock profit | Brute force over all pairs, storing every diff | none | **O(n²) / O(n²)**; optimum O(n)/O(1) |
| 12 | 6 | Reverse a String[] with streams | `IntStream.rangeClosed` index mapping | none | O(n) / O(n) |
| 13 | 6 | Factorial | Recursion | none | O(n) / O(n) stack |
| 14 | 6–7 | Capitalise each word | `split`, `substring`, String concatenation | none | O(n·w) (concatenation) / O(n) |
| 15a | 7–8 | Producer–consumer | `synchronized`, `wait/notify`, boolean flag (`if` guard) | n/a | n/a |
| 15b | 8–10 | Producer–consumer | `ReentrantLock` + 2 `Condition`s, `while` guard | n/a | n/a |
| 15c | 10–11 | Producer–consumer | `synchronized` + `while` guard + `notify` | n/a | n/a |
| 16 | 11 | Occurrences of each letter | `groupingBy(counting())` | none | O(n) / O(n) |
| 17 | 11 | Duplicate letters | groupingBy, filter count>1 | none | O(n) / O(n) |
| 18 | 12 | Non-repeating letters | groupingBy, filter ==1 | none | O(n) / O(n) |
| 19 | 12 | First non-repeating letter (comment: `>1` gives first repeating) | `groupingBy(..., LinkedHashMap::new, ...)` + `findFirst` | none | O(n) / O(n) |
| 20 | 12 | Second-highest number | Sort descending, `skip(1)` | none | O(n log n) / O(n); optimum O(n)/O(1) |
| 21 | 12 | Longest string | `reduce` | none | O(n) / O(1) |
| 22 | 12 | Numbers starting with "1" | `map(i -> i + "")`, `startsWith` | none | O(n·d) / O(n) |
| 23 | 12 | `String.join` demo | API demo | n/a | O(n) |
| 24 | 12–13 | nth-highest salary from `Map<String,Integer>` | Sort entries by value desc, collect, `get(n-1)` | none | O(m log m) / O(m) |
| 25 | 13 | Even/odd with 2 threads (Java 7) | Shared static counter, `synchronized`, `wait/notify`, thread names | n/a | n/a |
| 26 | 13–14 | Even/odd (Java 8 + ExecutorService) | `CompletableFuture.completedFuture(x).thenApplyAsync(..., pool)` + `join` | n/a | n/a (actually sequential) |
| 27 | 14 | Even/odd (CompletableFuture + streams) | `runAsync`, `IntPredicate`, `synchronized` notify-then-wait ping-pong | n/a | n/a |
| 28 | 14–17 | 15 Employee stream queries | groupingBy / counting / averagingInt/Double / mapping / partitioningBy / summingDouble / sorted + LinkedHashMap grouping | none | each O(n) or O(n log n) |
| 29 | 17–18 | Merge two maps (3 ways) | `Map.merge`; `Stream.concat` + `toMap(k,v,merge,supplier)`; seeded supplier | none | O(n+m) |
| 30 | 18 | Fibonacci with streams | `Stream.iterate` over `int[]{a,b}` pairs | none | O(n) / O(1) |
| 31 | 18 | Palindrome with streams | `IntStream.range(0,n/2).noneMatch` | none | O(n) / O(1) |
| 32 | 18–19 | Anagram with streams | Uppercase, sort, `joining` | none | O(n log n) / O(n) |
| 33 | 19 | Two Sum → indices | HashSet of seen values, then linear scan for the partner's index | none | O(n) / O(n) (clumsy: second scan, dead branch) |
| 34 | 19 | Three Sum → indices | Nested loops + one shared HashSet | none | O(n²) / O(n) — **wrong results** |
| 35 | 19–20 | Bubble / selection / insertion sort | Comparison sorts | O(n²) each | O(n²) / O(1); bubble has no early exit, so its best case is also O(n²) |
| 36 | 20–21 | Merge sort | Divide and conquer | O(n log n) overall; "O(log n)" on `divide`, "O(n)" on `conquer` | O(n log n) / O(n) |
| 37 | 22 | Quick sort | Lomuto partition, last element as pivot | "O(n²) time, O(n) space" | avg O(n log n), worst O(n²) / O(log n) avg, O(n) worst stack |
| 38 | 22–23 | Linear and binary search | Iterative | O(N), O(log N) | correct |
| 39 | 23–24 | Rotate array left/right by k | Repeated single shifts | none | **O(n·k)** / O(1); optimum O(n) via reversal |
| 40 | 24 | Merge two sorted arrays | Two pointers | none | O(n+m) / O(n+m) |
| 41 | 24–25 | Remove duplicates, pad with 0 | HashSet then copy back | none | O(n) / O(n) — order not preserved in general |
| 42 | 25 | Elements appearing more than ⌊n/3⌋ times | HashMap frequency | none | O(n) / O(n); Boyer–Moore gives O(1) space |
| 43 | 25–26 | Union / intersection of 2 arrays | HashSet (returns **counts** only) | none | O(n+m) / O(n) |
| 44 | 26–27 | Print itinerary from tickets | Reverse map to find the start node, then walk | none | O(n) / O(n) |
| 45 | 27 | Number of subarrays with sum K | Prefix sum + frequency HashMap | none | O(n) / O(n) |
| 46 | 27–28 | Knight ("Chess Horse") move validator | Table of 8 offsets | none | O(1) |
| 47 | 28 | Factorial (iterative) | Loop | none | O(n) / O(1) — **int overflow** |
| 48 | 28–29 | Deck of cards: build, shuffle, draw | enums, `Collections.shuffle`, `ArrayList.remove(last)` | none | O(52) build; O(1) draw |
| 49 | 29–30 | equals/hashCode contract | `Objects.equals` / `Objects.hash`, HashSet dedup | n/a | n/a |
| 50 | 30–31 | Order of execution | static block → main → instance block → constructor → method | n/a | n/a |
| 51 | 31–32 | Egg drop (e eggs, f floors) | Naive recursion (minimax) | none | **exponential**, ~2^f calls for e=2 / O(f) stack; DP is O(e·f²) or better |
| 52 | 32–33 | Mutating a HashSet element's key fields | Predict the output + explanation | n/a | n/a |
| 53 | 33 | Overloading with inheritance | Overload resolution (exact primitive match before boxing) | n/a | n/a |
| 54 | 33 | SQL: total marks per student, descending | `GROUP BY` + `ORDER BY` | n/a | n/a — **invalid ORDER BY** |
| 55 | 33–35 | Custom HashMap key (`Coordinate`) | Immutable key, equals/hashCode | n/a | n/a |
| 56 | 35 | `return` in `finally` | Predict the output | n/a | n/a |

---

## 3. Artifacts

### 3a. Images
| Page | What it shows | Adds info beyond the text? |
|---|---|---|
| 31 (`Code_p31_0.png`) | A video screenshot titled "4. Balancing Linear Drops". It shows a 100-floor building and two eggs, the derivation x + (x−1) + … + 1 = x(x+1)/2 = 100 → x = 13.651 (rounded up to 14), and a table: 1st-egg drop floors 14, 27, 39, 50, 60, 69, 77, 84, 90, 95, 99; for each, the floors the 2nd egg then tests linearly; worst-case drops (all 14, last row "11+1=12*"). | **Yes, substantially.** The text has only naive recursive code for 10 floors and no explanation. The image is the only intuition for the optimal 2-egg strategy. The two don't line up (10 floors in the code vs 100 in the image), and the code is exponential: f=100 is infeasible. The image is low resolution, so redraw it as an interactive widget rather than reusing it. |

The image's maths checks out (TRACE): x² + x − 200 = 0 → x = (−1 + √801)/2 ≈ 13.651.

### 3b. Tables
- No true tables in the text. The SQL sample data on p33 is a bulleted list (Name, Subject, Marks × 9 rows) with expected output (3 rows). It would render better as a table.
- The image on p31 contains a table (see above).

### 3c. Formulas and complexity statements
- p19: "Bubble/Selection Sort: Time complexity O(n^2)"; p20: "Insertion Sort … O(n^2)".
- p21: `/* O(n log n) */` (merge sort), `/* O(n) */` on `conquer`, `/* O(log n) */` on `divide` (misleading; see issues).
- p22: Quick sort "Time complexity O(n^2) and space complexity is O(n)" (incomplete/misleading).
- p22: "Linear search O(N) and Binary search (only for sorted arrays) O(logN)".
- p25: "more than [n/3] times" (should be ⌊n/3⌋, an extraction or notation glitch).
- p31 image: x(x+1)/2 = 100, x = 13.651.
- Implicit formulas worth surfacing: prefix-sum identity `count += freq[sum − k]` (p27); mid = si + (ei − si)/2 (p21) vs (l + r)/2 (p23).

### 3d. Code blocks
About **65 code listings** (counting each numbered or titled program once; the 15 Employee queries count as one listing; multi-class programs such as 15a count as one). Plus about **14 "Output:" blocks**: p11, p12 (×5), p14 (×2 prose outputs), p17 (Employee outputs 1–15), p18 (map merges), p25, p30, p31, p32, p33, p35.

Listings missing imports or a class wrapper (fragments): #2–#5, #6a, #7a–c, #7e, #8, #9, #10–#13, all of p11–13, p14–19 fragments. They won't compile as pasted; a web page would need runnable wrappers.

The **Employee class and dataset are not in the PDF.** p14 shows one `employeeList.add(...)` line followed by "………". So the p17 outputs can't be reproduced from the PDF alone. The dataset looks like a widely circulated 17-employee example (KNOW: verify in Phase 2; do not reconstruct from memory without a source).

---

## 4. Quality issues

Confidence: H/M/L. Evidence: RUN / TRACE / KNOW.

### 4a. Bugs in code (traced and, where marked, executed)

| ID | Page | Quote | Problem | Conf |
|---|---|---|---|---|
| B1 | 19 | `for(int j=i+1; j< arr.length-1; j++) … s.add(arr[j]);` (Three Sum) | **Wrong results both ways.** (1) The last element is never added to `s` and never used as `j`, so valid triples that include it are missed. RUN: `{1,2,3}`, target 6 → `[]`; `{1,4,6,2}`, target 7 → `[]`. (2) `s` is shared across all `i`, and `k` is "first index with that value", so an index can be reused. RUN: `{5,1,3,9}`, target 5 → `[1,1,2]` (index 1 used twice; no valid triple exists). Fix: sort + two pointers, or a per-`i` HashMap<value,index> over j>i. | H (RUN) |
| B2 | 13 | Java 7 even/odd: `while(count <= 10) { if(count % 2 == 0 …) { … count++; obj.wait(); } if(count % 2 != 0 …) { … notify(); } }` | **Non-deterministic: either prints 11 or never terminates.** RUN, 12 runs: 8 printed "Odd Thread: odd value: 11" (check-then-act race on the unsynchronised `count` read in `while`), and 4 hung after printing 10 (the even thread `wait()`s after 10 and nobody notifies it; killed by timeout). Also: `count` is read outside the lock and isn't `volatile` (data race / visibility); the odd thread busy-spins; `throws IOException` is pointless. | H (RUN) |
| B3 | 13–14 | `ExecutorService service = Executors.newFixedThreadPool(2);` … (never shut down) | **The JVM never exits.** The non-daemon pool threads keep it alive. RUN: all 10 numbers print, then the process hangs until killed. Also each `join()` makes the program fully sequential, so the "printed alternately by 2 separate threads" claim isn't guaranteed (it happened to alternate in the run; ThreadPoolExecutor gives no such guarantee once both threads exist). Both futures run for every x, and one of them does nothing. | H (RUN) |
| B4 | 14 | `CompletableFuture.runAsync(() -> …printResult(oddCondition)); CompletableFuture.runAsync(() -> …printResult(evenCondition)); Thread.sleep(1000);` | **Order not guaranteed.** RUN, 15 runs: 8 printed `1 2 3 … 10`, 7 printed `2 1 4 3 6 5 8 7 10 9`. Whichever thread grabs the lock first wins. It relies on `Thread.sleep(1000)` to keep the daemon common-pool threads alive; the last thread is left `wait()`ing forever; `wait()` isn't in a loop (spurious wakeups). The stated output "printed alternately" is only sometimes true. | H (RUN) |
| B5 | 6 | `return list.stream().reduce(Integer::max).get();` (Max Profit) | Throws `NoSuchElementException` when no non-negative diff exists. RUN: `{7,6,4,3,1}` and `{5}` both throw; the expected answer is 0. Also O(n²) time **and O(n²) memory** (stores every pair diff). The standard one-pass min-so-far solution is O(n)/O(1). | H (RUN) |
| B6 | 28 | `public static long factorial(int n) { int fact = 1; …` | Accumulates in `int` while returning `long`, so it overflows from 13!. RUN: `factorial(13)` = 1932053504 (true value 6227020800). | H (RUN) |
| B7 | 2 | `Set<String> set = Set.of('a', 'e', 'i', 'o', 'u');` (#4) | **Compile error** (javac: "inference variable E has incompatible bounds … String … Character"). The PDF also has curly quotes `‘a’` (another compile error). If changed to `Set<Character>`, `set.contains(i)` with a String `i` silently returns false. RUN: output `{}`. Fix: `Set.of("a","e","i","o","u")`. | H (RUN) |
| B8 | 1–2 | `System.out.println("Reversed number of " + num + " is: " + sum);` (#3) | `num` has been reduced to 0 by the loop. RUN: prints "Reversed number of 0 is: 321". Also returns 0 for negatives, overflows silently (RUN: 1534236469 → 1056389759), and drops trailing zeros (120 → 21) without comment. | H (RUN) |
| B9 | 3 | `return rev.equals(input)` (#7a) | Missing semicolon (compile error). Also O(n²) String concatenation in the loop. | H (TRACE) |
| B10 | 12 | `.sorted(Comparator.reverseOrder()).skip(1).findFirst().get()` (second highest) | With a duplicated maximum it returns the max. RUN: `{9,9,6}` → 9. Needs `.distinct()`. Throws for arrays with fewer than 2 distinct values. | H (RUN) |
| B11 | 11 | Duplicate letters of "ilovejavatechie", stated `Output: [a, e, i, v]` | Actual HashMap iteration order is `[a, e, v, i]` (RUN, Java 17; also follows from bucket indices 97→1, 101→5, 118→6, 105→9). The printed output is wrong. More importantly, output that depends on HashMap order should not be presented as deterministic. The neighbouring non-repeating output `[c, t, h, j, l, o]` does match (RUN). | H (RUN) |
| B12 | 1 / 4 | `Arrays.stream(input.split(""))…c.charAt(0)` (#2); `palindromeCheck` 7c `input.charAt(j)` | Empty input: `"".split("")` returns `[""]`, so `charAt(0)` throws `StringIndexOutOfBoundsException` (RUN, both programs). | H (RUN) |
| B13 | 6–7 | `String[] in = str.split("\\s"); … input.substring(0,1)` (#14 capitalise) | Throws on double spaces, a leading space, or empty input (RUN: "hello  world" and "" both throw). Use `split("\\s+")` after `trim()`, skip empty tokens, use StringBuilder / `Collectors.joining(" ")`. Also lower-cases the rest of each word ("iPhone" → "Iphone"), which may not be intended. | H (RUN) |
| B14 | 24–25 | `Set<Integer> set = new HashSet<>(); … for (int b : set) arr[j++] = b;` (remove duplicates) | Relies on HashSet iteration order. The sample `{1..5}` looks fine only because small Integers hash to themselves. RUN: `{20,3,3,17,1}` → `[17, 1, 3, 20, 0]` (original order lost). Use LinkedHashSet, or an in-place two-pointer pass for sorted input. `if (!set.contains(a)) set.add(a)` is redundant. | H (RUN) |
| B15 | 22 / 23 | QuickSort "space complexity is O(n)"; `int m = (l + r) / 2;` | Lomuto with the last element as pivot hits O(n²) and O(n) recursion depth on already-sorted input. RUN: a sorted array of 20 000 → `StackOverflowError` (at `-Xss512k`). Binary search `(l + r) / 2` can overflow for very large arrays (the classic JDK bug); merge sort on p21 already uses the safe `si + (ei − si)/2`, so the PDF is inconsistent. | M (RUN for stack; KNOW for overflow) |
| B16 | 1 | `fibonacci(int index)` (#1) | No guard for negative input (RUN: `fibonacci(-1)` → StackOverflowError). `long` overflows after index 92 (RUN: fib(93) = −6246583658587674878). The public static mutable cache is shared. Deep recursion for large n (≈10k+) overflows the stack; an iterative or bottom-up version avoids that. Scanner is never closed. | M (RUN) |
| B17 | 6 | `if (n <= 1) return 1;` (#13 recursive factorial) | Silently returns 1 for negative n; overflows past 20!. RUN: 21! = −4249290049419214848. No mention of `BigInteger`. | M (RUN) |
| B18 | 8–10 | `private static int count = 0;` with per-instance `lock` / `synchronized` (15b, 15c) | `count` is static but guarded by an instance lock or monitor. With more than one `CompanyObject`/`ProductObject`, the threads race on shared state. Make it an instance field. 15c uses `notify()`: with more than one producer or consumer it can wake the wrong kind of thread and stall, so `notifyAll()` (or Conditions as in 15b) is safer. | M (TRACE) |
| B19 | 7 | `synchronized public void produce_item(int i) { if (f) { … wait(); …` (15a) | `wait()` guarded by `if`, not `while`, which is unsafe under spurious wakeups or more than 2 threads (15c fixes this, but the PDF doesn't explain why). `InterruptedException` is swallowed with `printStackTrace()` instead of restoring the interrupt flag. snake_case method names. The `int i` parameter shadows the field. The idiomatic modern answer, `BlockingQueue` (ArrayBlockingQueue/SynchronousQueue), isn't mentioned, although Java PDF p27/p30 covers it. | M (TRACE) |
| B20 | 23–24 | `for (int i = 0; i < k; i++) { … shift by 1 … }` (rotation) | O(n·k), and no `k %= n`, so k = 10⁹ is pathological. The reversal algorithm is O(n)/O(1). | M (TRACE) |
| B21 | 31 | `res = Math.max(eggDrop(e - 1, x - 1), eggDrop(e, f - x));` | Exponential (no memoisation). RUN: 1 535 calls for f=10, 1 572 863 for f=20, 50 331 647 for f=25. The image's f=100 is infeasible. Add memo/DP, or use the "max floors with t trials" formulation. Correct for the sample (RUN: 4). | H (RUN) |
| B22 | 2 | `.filter(Mphasis2::filterRepeat)` (#5) | References a class named `Mphasis2` that doesn't exist in the snippet (leftover from the author's scratch file, apparently named after a company), so it won't compile as shown. Uses `split("\\s")` while the "Alternate" uses `"\\s+"` (inconsistent; double spaces produce empty tokens, RUN). Case-sensitive ("Anna" isn't flagged). | M (RUN) |
| B23 | 12 | `.findFirst().get().getKey()` (first non-repeating), comment `//change this to > 1 to get first repeating char` | `.get()` throws when every character repeats (RUN: "aabb"). "First repeating character" is ambiguous: `>1` returns the first char (by first occurrence) that repeats anywhere ("i"), not the char whose repeat occurs earliest ("v" at index 7). Worth stating. | M (RUN) |
| B24 | 12–13 | `public static Map.Entry getNthHighestSalary(…)` | Raw type `Map.Entry`. Ties aren't handled (dense rank would need distinct values). `IndexOutOfBoundsException` for n > size. Collects the whole sorted list just to `get(n-1)`; `skip(n-1).findFirst()` is simpler. | M (TRACE) |
| B25 | 19 | Two Sum: `if(i<j) return {i,j}; else return {j,i};` | Correct (RUN), but the partner is always earlier, so the `i<j` branch is dead. It re-scans the array for the index. Idiomatic: `Map<value,index>`, a single pass. Complexity is O(n), not O(n²), because the inner scan runs once. | M (RUN) |
| B26 | 20 | One `main` runs bubble, then selection, then insertion on the **same** array | Only bubble sort does any work; the other two run on already-sorted data, so the demo proves nothing about them. Bubble lacks the `swapped` early-exit flag. | M (TRACE) |
| B27 | 25–26 | "Union of 2 arrays … Intersection of 2 arrays" | The methods return only counts (RUN: 6 / 2), not the union/intersection elements the title promises. No output shown. | M (RUN) |
| B28 | 4–5 | `String found = s.substring(left, right + 1); set.add(found);` (7d) | Correct output (RUN: longest "ccacc", set {b,d,c,a,cc,cac,ccacc}), but creating and hashing a substring per expansion step makes it O(n³) worst case (e.g. "aaaa…"). Track indices instead. It also reports single characters as palindromes, which is fine but should be stated. | L (TRACE) |
| B29 | 3 / 4 | 6b "without using any inbuilt methods or another String"; 7c "without creating another String" | Both claims are false. `toCharArray()` and `new String(chars)` are inbuilt and allocate. 7c's `split("")` creates n Strings plus `String.valueOf` per char. True in-place reversal isn't possible because String is immutable; the page should say so. 6b also breaks surrogate pairs (emoji); `StringBuilder.reverse()` handles them. | M (TRACE/KNOW) |
| B30 | 28–29 | `enum Rank {ONE, TWO, …, KING}`; title "…while maintaining the size of the deck" | "ONE" instead of ACE (still 13×4 = 52). The title's "maintaining the size" is unclear: `drawCard` shrinks the deck (prints 52, card, 51). Class `Cards` is plural for a single card. | L (TRACE) |
| B31 | 32 | `return s.id == this.id ? true : false;` | Redundant ternary. `equals` uses `instanceof`, but the p30 and p34 examples use `getClass()`; the inconsistency isn't explained. | L |
| B32 | 33 | `select name, sum(marks) from Student group by name order by marks desc;` | **Invalid in standard SQL.** `marks` isn't grouped or aggregated. PostgreSQL / SQL Server / Oracle reject it; MySQL rejects it under the default `ONLY_FULL_GROUP_BY` (5.7.5+). Fix: `SELECT name, SUM(marks) AS total FROM Student GROUP BY name ORDER BY total DESC;` The expected totals (Gita 225, Hari 220, Rama 155) are arithmetically correct. Not executed (a PostgreSQL server is running locally, but it's the user's; not touched). | H (KNOW, verify in Phase 2) |
| B33 | 35 | `finally { return 20; }` | Output 20 is correct (RUN; it also returns 20 with no exception). The page doesn't warn that `return` in `finally` **swallows exceptions** and is flagged by `javac -Xlint:finally`. An anti-pattern presented without that caveat. | M |
| B34 | 30 / 32 / 33 / 35 | `public class Demo02` (×4), `Test01`, `Mphasis2` | Four different public classes named `Demo02`, so they can't coexist in one package. A website should rename them. | L |

### 4b. Factual errors or misleading statements
| ID | Page | Quote | Problem | Conf |
|---|---|---|---|---|
| F1 | 22 | "Quick Sort … Time complexity O(n^2) and space complexity is O(n)." | Gives only the worst case. Average/expected time is O(n log n); recursion stack is O(log n) on average, O(n) worst. | H |
| F2 | 21 | `/* O(log n) */ public static void divide(…)` | `log n` is the recursion depth, not the cost of `divide`. Merge sort's space O(n) isn't mentioned. | M |
| F3 | 29–30 | Comment: "set will contain both the employee objects if we do not override the hashCode() method … hashCode of both … would be different" | Essentially right, but "would be different" is "almost certainly different" (identity hash collisions are possible). Fine for study notes; low priority. | L |
| F4 | 32–33 | "HashSet does not auto-remove duplicates … The output remains 3" | The output is correct, but the explanation misses the instructive consequences. RUN: after `st1.id = 2`, `contains(st1)` is true (it finds Rahul in bucket 2 via equal ids), `contains(new Student("x",1))` is false, and **`remove(st1)` removes Rahul (st2), not st1**. That demonstrates the corruption far better. The heading "Internal working of HashSet" doesn't explain that HashSet is backed by a HashMap with a dummy PRESENT value (Data_Structures p2 covers this). | M (RUN) |
| F5 | 35 | "would print 'null' because it would only compare memory addresses (default Object.equals())" | Also, and first, the default identity `hashCode()` sends the lookup to a different bucket. Minor imprecision. | L |
| F6 | 14 | "Output: Even and Odd numbers are printed alternately by 2 separate threads" (twice) | Not guaranteed for either program; see B3/B4. | H (RUN) |
| F7 | 25 | "more than [n/3] times" | Should be ⌊n/3⌋. The sample `main` uses `{1,2}` (both qualify because n/3 = 0); the meaningful example is commented out. | L |

### 4c. Text-extraction glitches and typos
| Page | Quote | Issue |
|---|---|---|
| 1, 3, 6–7, 20–27 | Leading-space misalignment (`       if`, `   synchronized`) | Indentation damaged in extraction; re-indent when rendering. |
| 2 | `‘a’, ‘e’` | Smart quotes in code (compile error). |
| 5–6 | `}}` | Closing braces merged across the page break. |
| 15, 16 | `"Product \nDevelopment"`, `Collectors.mapping(e->e, \nCollectors.toList())` | Line breaks inside string literals and calls (a string literal broken this way won't compile). |
| 18 | "merging tow maps" | Typo: "two". |
| 18, 41–42 | `() -> new \nHashMap<String, Integer>(map1)` | Line wrap. |
| 23 | `// right shift expected ouput: […]/*` … `// leftShift(arr, n, k); */` | Typo "ouput"; stray `/*` and `*/` inside `//` comments (harmless but confusing). |
| 11 | input `"ilovejavatechnie"` vs `"ilovejavatechie"` on the following examples | Inconsistent sample strings ("technie" vs "techie"). |
| 14 | `……… ` | Dataset elided; Employee class missing. |
| 33 | "SQL query for " | Problem statement missing ("…total marks per student, highest first"). |
| 31 | `eggDrop(e, \nf)` | Line wrap. |
| 30 | "if we do override the        \nhashCode()" | Whitespace artefact inside a comment. |

### 4d. Outdated or non-idiomatic as of Dec 2026 (Java 21/25 LTS era)
- Data carriers (`Coordinate`, `EmployeeEH`, `Cards`) would be `record`s (Java 16+), which removes the hand-written equals/hashCode. Note this as the modern answer while keeping the manual version for interviews. (Java PDF p70 mentions records.) KNOW.
- Producer–consumer and even/odd: modern answers use `BlockingQueue`, `Semaphore`, or `ReentrantLock` + Conditions, and executors in try-with-resources (`ExecutorService` is `AutoCloseable` since Java 19). Virtual threads (Java 21; Java PDF p64–67) aren't mentioned. KNOW, verify in Phase 2.
- `Collectors.toList()` → `Stream.toList()` (Java 16+, unmodifiable). `list.stream().reduce(Integer::max).get()` → `mapToInt(..).max().orElse(0)`.
- `str.split("")` for character streams → `str.chars()` / `codePoints()`.
- `map.containsKey` + `put(get+1)` → `merge(key, 1, Integer::sum)` / `getOrDefault`.
- `Thread` subclasses → `Runnable` / lambdas with executors.
- Java 7 even/odd: the title "[using Java 7]" is fine historically, but nothing explains when you'd choose it today.

### 4e. Thin explanations / missing worked examples
- Most programs have no problem statement beyond the title, no complexity, no edge cases, and no output (e.g. #2, #5, #8, #9, union, itinerary, subarray sum, majority).
- Producer–consumer (p7–11): three variants with no explanation of why `while` beats `if`, or of `notify` vs `notifyAll` or Lock vs synchronized.
- Merging maps (p17–18): good prose, but no note that output order depends on HashMap. (RUN: the three printed maps match exactly on Java 17.)
- Egg drop: no explanation of the recurrence (break → e−1 eggs, x−1 floors; survive → e eggs, f−x floors) or the DP. The image covers only the 2-egg intuition.
- Prefix-sum (p27): no walk-through. RUN answer for the sample = 3 (not printed in the PDF).
- Overloading (p33): no explanation of the three-phase overload resolution (exact/widening → boxing → varargs) that produces "Inside Parent".
- String pool (p6): the answers are correct (RUN: true false true false true). It's missing the instructive variant: if `d` is `final`, `d + "lo"` is a compile-time constant and `a == e` becomes **true** (RUN).
- Employee exercise (p14–17): the dataset is missing. The outputs are internally consistent: 11 + 6 = 17 employees; 21141.235… × 17 = 359401.0; male avg × 11 + female avg × 6 = 359401; department counts sum to 17; partition lists sum to 17 (TRACE). Queries #4 and #8 use a convoluted sort → groupingBy → first-entry pattern where `max/min` with a comparator (or a tie-aware `groupingBy` + `TreeMap.lastEntry`) is clearer. #9 prints a raw `Map.Entry` ("2010=[…]").

### 4f. Internal duplicates
- Factorial: recursive (#13, p6) and iterative (p28).
- Palindrome: 7a–7e (p3–5) plus the stream version (p18).
- Anagram: group anagrams (#8, p5) and the stream anagram check (p18–19).
- Fibonacci: memoised (#1, p1) and stream (p18).
- Character frequency with `groupingBy(counting())`: #4, #5, p11 (×2), p12 (×2), essentially one pattern repeated six times.
- equals/hashCode: p29–30 (EmployeeEH), p32–33 (Student), p33–35 (Coordinate); three takes on one concept.
- Even/odd threads: three variants (p13–14); producer–consumer: three variants (p7–11).
- String reversal (6a/6b) vs array reversal (#12) vs palindrome reversal (7a).

---

## 5. Overlaps with other PDFs in the set

| Topic in Code | Code page(s) | Other PDF | Page(s) | Note |
|---|---|---|---|---|
| String pool, `==` vs `equals`, `intern()` | 6 | Java | 4 (String literal / pool / intern), 7 (comparison) | Merge: Java has the theory, Code has the quiz. |
| StringBuilder reverse, string concatenation | 2–3, 7 | Java | 7–8 (StringBuffer/StringBuilder, concatenation) | |
| equals/hashCode contract, custom HashMap key | 29–30, 33–35 | Java | 60 ("Equals and Hashcode contract") | Strong duplicate. |
| HashSet / HashMap internals, mutating keys | 32–33 | Data_Structures | 2 (HashSet backed by HashMap), 13–15 (CustomHashSet), 15–17 (HashMap implementation) | Pair with a bucket visualiser. |
| Hibernate entity equals/hashCode pitfalls | 29–35 | Hibernate | 24–25 (Lombok @EqualsAndHashCode / toString cycles) | Light. |
| `finally` semantics | 35 | Java | 1–2 (final/finally/finalize; try-catch-finally) | |
| Static/instance block, init order | 30–31 | Java | 8–9 (static block) | |
| Method overloading vs overriding | 33 | Java | 11 (Overloading vs Overriding table) | |
| Threads, `synchronized`, `wait/notify`, `notifyAll` | 7–11, 13–14 | Java | 11–18 (multithreading, synchronization, wait vs sleep p18), 15/36 (notifyAll) | |
| `ReentrantLock` + `Condition` | 8–10 | Java | 36–37 (Condition, ReentrantLock) | |
| BlockingQueue (missing from Code's producer–consumer) | 7–11 | Java | 26–27, 30–32 | Recommend linking. |
| ExecutorService, CompletableFuture | 13–14 | Java | 28–33 (ExecutorService, Callable/Future), 33–35 (CompletableFuture) | |
| volatile, data races | 13 (even/odd bug) | Java | 25 (volatile/AtomicInteger), 27 (JMM), 41–42 (data races vs race conditions) | Code's bug B2 is a live example of Java p41–42. |
| Virtual threads (modern alternative) | 7–14 | Java | 64–67 | |
| Streams: groupingBy, reduce, sorted, Optional | 1–2, 11–19 | Java | 42–48 (functional interfaces, sorting with streams p44–45, Optional p45, map/reduce p46, skip/limit p48), 62 (loops vs streams) | "Longest String" with `reduce` appears in **both** Java p46 and Code p12; "average salary of employees" in Java p46 vs Code p15–16. |
| Comparator / Comparable | 12, 15–16, 19–22 | Java | 45, 58 (Comparable vs Comparator) | |
| Records (modern data carrier) | 29–35 | Java | 70 | |
| Palindrome | 3–5, 18 | Data_Structures | 5, 8–9 (`isPalindrome` on a linked list) | |
| Binary search | 22–23 | Data_Structures | 22–23 (BST search O(H)) | |
| Collection default capacities (explain HashMap iteration order) | 11, 18, 25 | Data_Structures | 1–3 | |
| SQL GROUP BY / aggregate | 33 | Database | **none** (no GROUP BY / ORDER BY / aggregate coverage found) | Gap: the SQL question in Code is the only aggregate-query material in the set. Same for "nth highest salary" (Code p12–13 does it in Java streams; the classic SQL version is absent from Database). |
| Singleton identity via hashCode prints | 30 | Design_Patterns | 4, 6 | Weak. |

---

## 6. Prerequisites per major topic

| Topic | Prerequisites |
|---|---|
| String programs (p1–7, 11–12, 18–19) | String immutability and pool (Java p4), `char` vs `String`, StringBuilder, basic loops, two-pointer idea |
| Streams exercises (p1–2, 11–19) | Lambdas and method references, functional interfaces (Java p42–44), `Collectors` (groupingBy, counting, mapping, partitioningBy, toMap), Optional (Java p45), HashMap vs LinkedHashMap ordering |
| Hashing problems (Two/Three Sum, anagrams, union, majority, itinerary, prefix sum) | HashMap/HashSet operations and O(1) average lookups (Data_Structures p1–3, p13–17), prefix-sum idea, Big-O |
| Sorting and searching (p19–24) | Arrays, recursion, divide and conquer, Big-O (best/avg/worst, space), stability |
| Recursion and DP (Fibonacci, factorial, flatten, egg drop) | Call stack, base cases, memoisation, overflow (`int`/`long` ranges), minimax recurrence |
| Concurrency (p7–11, 13–14) | Thread lifecycle, `synchronized` and monitors, wait/notify (Java p11–18), happens-before / volatile (Java p25–27), Lock/Condition (Java p36), executors and CompletableFuture (Java p28–35) |
| equals/hashCode and HashSet/HashMap internals (p29–35) | Object contract, buckets and hashing (Data_Structures p13–17), immutability (Java p5) |
| Core-Java gotchas (init order, overloading, finally) | Class loading and initialisation (Java p8–9), overload resolution vs overriding (Java p11), exceptions (Java p1–2) |
| SQL (p33) | SELECT / GROUP BY / aggregate functions / ORDER BY semantics (not covered in Database PDF) |

---

## 7. Candidate interactive visuals / simulators

1. **Recursion tree: naive vs memoised Fibonacci** (p1, p18). Animate the call tree for n ≤ 12; memo hits greyed out; call counter (naive ≈ φⁿ vs memo 2n−1); show `long` overflow at n = 93.
2. **"Predict the output" flip cards** with runnable verdicts: String pool (p6, including the `final d` variant), init order (p30–31), overloading (p33), finally (p35), HashSet mutation (p32–33). These suit a quiz with explanations.
3. **HashSet/HashMap bucket visualiser** (p29–35): insert `Student`/`Coordinate` objects into 16 buckets; mutate `id` after insertion; then run `contains` and `remove` and watch `remove(st1)` delete Rahul. Toggle "override hashCode" on/off to see duplicate entries.
4. **Two-pointer step-through** for reversal (6b) and palindrome (7b); **expand-around-centre** visualiser for 7d on "bdccacc", highlighting each centre and growing window and listing found palindromes.
5. **Sorting visualiser** (p19–22): bubble / selection / insertion / merge / quick, with comparison and swap counters. Input presets random / sorted / reversed, so quicksort's sorted-input worst case shows (and the recursion-depth meter overflows). Merge sort as a split/merge tree.
6. **Binary search stepper** with l/m/r pointers and an "overflow" toggle that shows (l + r)/2 with huge ints.
7. **Prefix-sum + HashMap visualiser** for "subarrays summing to K" (p27): running sum, frequency map, and the matched subarrays highlighted (answer 3 for the sample).
8. **Two Sum / Three Sum** (p19): HashMap lookups step by step. Include a "find the bug" mode that runs the PDF's Three Sum on `{1,2,3}` and `{5,1,3,9}` to show the miss and the reused index, then the sorted two-pointer fix.
9. **Array rotation**: naive k single shifts vs the three-reversal trick, with an operation counter.
10. **Thread timeline simulator** (p7–14): lanes for producer/consumer (or even/odd) threads showing RUNNING / BLOCKED on monitor / WAITING. Toggles: `if` vs `while` guard, `notify` vs `notifyAll`, add a second consumer, inject a spurious wakeup. Replay the Java 7 even/odd race that prints 11 or hangs, then compare with the `BlockingQueue` and Semaphore versions.
11. **Stream pipeline visualiser** (p11–19): items flowing through `split → filter → groupingBy → entrySet → filter`, with the intermediate map shown. Use the Employee exercise once a dataset source is confirmed (Phase 2).
12. **Egg-drop explorer** (p31): pick e and f; animate the 2-egg strategy (14, 27, 39, …) from the image; show the DP table filling in; compare call counts (naive 50M at f=25 vs DP).
13. **Itinerary graph** (p26–27): tickets as directed edges, the start found via the reverse map, then the path traced (Mumbai → Delhi → Goa → Chennai → Bangalore).
14. **Knight-move board** (p27–28): click a square to see the 8 targets; add board bounds (missing in the code).
15. **SQL playground** (p33): a small in-browser table where the PDF's query errors and the fixed `ORDER BY SUM(marks)` works. Needs a client-side SQL engine (e.g. sql.js), to be decided in a later phase.
