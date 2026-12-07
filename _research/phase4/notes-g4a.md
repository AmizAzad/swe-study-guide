# Phase 4 notes — group g4a (lessons 4.1–4.7)

All runs: Eclipse Temurin 25.0.5.1 (`$USERPROFILE/.jdks/jdk-25.0.5.1+2`), Node 22.18, on 2026-12-07.
Programs: `SCRATCH/verify/4.x/`. AlgoViz frames are produced by tracers there and injected with `SCRATCH/verify/g4a-inject.js`
(markers `/*@frames:NAME*/…/*@end*/` stay in the lesson files, so re-running a tracer + inject regenerates them).
Fetched source copies: `SCRATCH/web4a/`.

## 4.1 Complexity analysis
- **New sources (NEW topic: amortized analysis)**
  - algs4 §1.4 https://algs4.cs.princeton.edu/14analysis/ (2026-12-07) — amortized proposition for resizing arrays.
  - MIT 6.006 S20 Lecture 1 notes https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec1/ (2026-12-07) — O/Ω/Θ.
  - MIT 6.006 S20 Lecture 2 notes https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec2/ (2026-12-07) — dynamic arrays, amortized, shrink at 1/4.
  - Erickson, Amortized Analysis notes https://jeffe.cs.illinois.edu/teaching/algorithms/notes/09-amortize.pdf (2026-12-07) — summation/taxation/potential, binary counter.
  - Erickson, Algorithms ch. 1 Recursion https://jeffe.cs.illinois.edu/teaching/algorithms/book/01-recursion.pdf (2026-12-07) — recursion trees (3 cases).
  - ArrayList.java jdk-25-ga (2026-12-07).
- **Verify41.java** (`--add-opens java.base/java.util`): capacities 0→10→15→22→33→49→73 (adds #1, 11, 16, 23, 34, 50); 129 copies, 179 moves, 3.58/add; 1,000 appends copy 2,456 (1.5×) vs 1,270 (2×); largest single copy in 10⁶ appends 810,325 → 1,215,487; loop counts 1,000 / 1,000,000 / 500,500 / 10 / 10,000 / 1,023; fib(5) 15 calls, fib(30) 2,692,537; merge-sort level work 8/8/8; recursive depth on 100,000-node chain → StackOverflowError (default stack), iterative 100,000.
- **trace-fib.js**: 31 frames, 15 calls, max depth 5.
- **Uncertain**: "10⁸ simple steps/second" is an illustrative assumption (wrapped in `.uncertain`). The accounting argument for doubling (charge 3) is my own derivation (standard, not quoted from a fetched source).

## 4.2 Array & string patterns
- **New sources**: Moore, MJRTY page https://www.cs.utexas.edu/~moore/best-ideas/mjrty/index.html (2026-12-07). Reused algs4 §1.4 (2026-12-07), HashMap javadoc (phase 2, 2026-12-02).
- **Verify42.java**: notes' Three Sum {1,2,3},6 → []; {1,4,6,2},7 → []; {5,1,3,9},5 → [1,1,2]. Fixed (per-anchor map): [0,1,2], [0,1,3], []. Value triples {-1,0,1,2,-1,-4} → [[-1,-1,2],[-1,0,1]]. Two Sum [0,1], [1,2]. Subarray sum k=7 on worked example → 4; notes' example → 3. Longest no-repeat abcabcbb 3, bbbbb 1, pwwkew 3, abba 2. Rotation results; k=1,000,000,003 same as 3. Notes' maxProfit {7,6,4,3,1} → NoSuchElementException; fixed 5 / 0. n/3 vote [1,2], [3].
- **trace.js**: prefix (10 frames, 4 matches), window (10 frames, best 3).
- **Uncertain**: none stated as fact beyond sources; the two-candidate ⌊n/3⌋ extension is described as "the same cancelling idea" and verified by running, not attributed (Misra–Gries not fetched).

## 4.3 Linked lists
- **New sources**: Wikipedia "Cycle detection" https://en.wikipedia.org/wiki/Cycle_detection (2026-12-07) — Floyd/Brent, Knuth attribution. ArrayDeque javadoc SE 25 (2026-12-07). Reused LinkedList.java (phase 2).
- **Verify43.java** (notes' class logic unchanged, renamed): Floyd pairs (2,3)(3,5)(4,3)(5,5); length 4; reset (2,6)(3,3) → start 3; notes removeLoop → 1→2→3; correct removal → 1…6; notes size() on 1→2→3→(1) = 6 (fixed 3); insertAt(3,40) on 3 nodes rejected, insertAt(5,…) NPE, empty insertAt(1,…) NPE; notes deleteNth n=5 deletes 2, single node returns null unchanged; notes palindrome leaves 1→2→3→2 and head = old tail; fixed versions all checked; middle 3 vs 4. **ReverseK.java**: k=2 → 2→1→4→3→5, k=3 → 3→2→1→4→5, k=6 unchanged.
- **trace.js**: 11 Floyd frames.
- **Uncertain**: Wikipedia is a secondary source for Floyd/Brent.

## 4.4 Stacks & queues
- **New sources (NEW: monotonic stack, two-stack queue)**: Queue / ArrayDeque / Stack javadoc SE 25 (2026-12-07) — resolves phase-2 ASSUME on Queue method pairs; ArrayDeque.java jdk-25-ga (2026-12-07); algs4 §1.3 https://algs4.cs.princeton.edu/13stacks/ (2026-12-07, "Queue with two stacks" exercise); Erickson amortized notes (two-stack exercise); Wikipedia "All nearest smaller values" https://en.wikipedia.org/wiki/All_nearest_smaller_values (2026-12-07, linear stack algorithm). Reused jdk8u ArrayDeque (phase 2).
- **Verify44.java**: Stack superclass Vector; default slots 17; 17th add → 36; growth 17→36→74→111→166→249→373; head=tail=15 then A,B,C,D at 15,16,0,1, tail 2; null → NPE; empty poll/peek null, remove/element/pop NoSuchElementException; Stack pop/peek EmptyStackException; notes StackDemo peek NPE, pop IllegalStateException; NGE [4,2,4,-1,-1]; daily temps [1,1,4,2,1,1,0,0]; parentheses; window max [3,3,5,5,6,7]; two-stack queue 4,000,000 stack ops for 10⁶+10⁶; min-stack 2,3,3. **IterOrder.java**: Stack iterates [1,2,3], ArrayDeque(push) [3,2,1].
- **RingTrace.java** dumps a real ArrayDeque (7 frames); **trace-nge.js** 15 frames.
- **Uncertain**: "monotonic stack" has no single canonical primary source; cited via the ANSV article (secondary). JDK 9/11 default of 16 slots is from phase 2 [33][34], not re-fetched.

## 4.5 Sorting
- **New sources**: algs4 cheat sheet, §2.2, §2.3 (2026-12-07); COS 226 String Sorts slides https://www.cs.princeton.edu/courses/archive/fall21/cos226/lectures/51StringSorts.pdf (2026-12-07, key-indexed counting, LSD); Arrays javadoc SE 25 (2026-12-07); DualPivotQuicksort.java, Arrays.java, TimSort.java at jdk-25-ga (2026-12-07).
- **Source facts read**: MAX_INSERTION_SORT_SIZE 44, MAX_MIXED_INSERTION_SORT_SIZE 65, MAX_RECURSION_DEPTH = 64 × DELTA (DELTA = 6), heap sort when exceeded; byte counting sort ≥ 64, short/char ≥ 1750; MIN_PARALLEL_SORT_SIZE 4096 (primitives), MIN_ARRAY_SORT_GRAN 8192 (objects); LegacyMergeSort "for compatibility with broken comparators … To be removed"; TimSort MIN_MERGE 32, MIN_GALLOP 7.
- **Verify45.java**: Lomuto [4,2,5,6,7] index 2; n=1000 compares (random/sorted/reversed): insertion 253,081/999/499,500; bubble no flag 499,500 ×3; flag 496,574/999/499,500; merge 8,688/4,932/5,044; notes quicksort 10,906 (depth 20)/499,500 (depth 1000)/499,500; lg(1000!) 8,529.4; stability Ann, Dee, Bob, Cid; two-key Dee, Ann, Cid, Bob; a−b comparator → [-1,0,1,MAX,MIN]; random comparator → IAE "Comparison method violates its general contract!"; counting sort; LSD passes; notes demo: selection moves 0, insertion shifts 0. StackOverflowError: sorted 100,000 with default stack; 20,000 OK on default stack; 5,000 fails at -Xss512k.
- **trace-quick.js**: 14 + 27 frames.
- **Note**: the spec's scenario used 20,000 rows; on JDK 25 with the default stack 20,000 did NOT overflow, so the lesson uses 100,000 (measured).
- **Uncertain**: none beyond sources.

## 4.6 Binary search
- **Sources**: Bloch 2006 blog (2026-12-07 re-fetched); Arrays javadoc + Arrays.java binarySearch0 jdk-25-ga (2026-12-07); algs4 §1.1 (2026-12-07).
- **Verify46.java**: lower_bound(3) trace mid 3→hi 3, mid 1→hi 1, mid 0→lo 1; upper 4; binarySearch(a,4) −5, (a,3) 2; overflow −794,967,296 / −397,483,648 / 1,750,000,000; virtual 2³¹−1 array: `/2` → AIOOBE index −536,870,913, `>>>1` finds 2,147,483,645; ship capacity 15 (14 fails); isqrt 46,340; first/last [3,4], [−1,−1]; rotated 4 / −1; lo=mid loop hit 1,000-iteration guard; unsorted {5,1,4,2,3} search 5 → −6; 30 halvings for 10⁹.
- **trace.js**: 5+5+5 frames.

## 4.7 Trees I
- **New sources (partial NEW: Morris)**: Wikipedia "Tree traversal" and "Threaded binary tree" (2026-12-07; Morris 1979 IPL 9(5) cited there, paper itself not fetched); algs4 §3.2 and cheat sheet (2026-12-07).
- **Verify47.java**: traversals pre/in/post/levels as in spec; iterative and Morris inorder match, tree intact; height 2 edges / 3 nodes; diameter 4 edges / 5 nodes; sum at level 2 = 15; second build with static index → AIOOBE index 13; naive diameter calls 1,003,001 (1,000-node path), 4,006,001 (2,000); BST delete(5) → 1 3 4 6 8 10 11 14; notes delete(99) NPE; ignoring returned root leaves 8 10; 5–3–7 local check true / bounds false; heights 6 vs 2; 100,000 shuffled keys height 40; 100,000-node path: recursive height and notes' recursive insert → StackOverflowError.
- **trace.js**: 14 inorder frames, 6 BST-delete frames.
- **Uncertain**: LeetCode's edge convention (page 403 in phase 2) — wrapped in `.uncertain`. N-ary / left-child-right-sibling (spec "go deeper", phase-2 ASSUME) left out rather than stated unsourced.

## Fetch failures
- `https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/mit6_006s20_lec2.pdf` → HTTP 404 (guessed URL). Recovered via the resource page's real PDF link.
- algs4 §5.1 String Sorts page fetched but "under major construction" (no key-indexed counting text) → used the COS 226 slides instead.
- No other failures. LeetCode not retried (403 in phase 2).

## Shared-file issue found
- `js/lesson.js` line 15 had a literal 0x08 byte instead of `\b` in the DEV regex, so `?dev=1` never worked and e2e could not open unbuilt lessons. Reported to the coordinator, who fixed it (`/[?&]dev=1(?:&|$)/`). All e2e runs reported here are against the real learning-page after the fix.

## Open questions
1. 4.7 remains dense (traversals + diameter + BST + validation); a split into 4.7a/4.7b is still an option.
2. Glossary keys added in `glossary-g4a.json` (29): big-o, big-omega, big-theta, amortized-cost, recurrence, recursion-tree, auxiliary-space, monotone-property, complement, sliding-window, prefix-sum, dummy-node, floyd-cycle, deque, ring-buffer, monotonic-stack, comparison-sort, stable-sort, pivot, counting-sort, radix-sort, timsort, loop-invariant, lower-bound, monotone-predicate, tree-height, tree-diameter, bst, inorder-successor — check for key clashes with other groups when merging.
3. Catalog `built` flags for 4.1–4.7 still need setting by the coordinator.
