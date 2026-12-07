# Phase 4 notes — group g4b (lessons 4.10, 4.13, 4.14, 4.15, 4.17, 4.18, 4.19)

All runs: Eclipse Temurin 25.0.5.1 (`$USERPROFILE/.jdks/jdk-25.0.5.1+2`), Windows 11, 2026-12-07.
Programs and tracers: `SCRATCH/verify/<id>/` (Java verification program, `trace.js` that runs the algorithm and writes
`frames.json`, `lesson.src.js` template, `gloss.json`). `SCRATCH/verify/build.js` injects the frames and writes
`content/lessons/m04/<id>.js`; `SCRATCH/verify/gloss.js` merges the per-lesson glossary files into `glossary-g4b.json`.
No AlgoViz/TableViz frame was written by hand. Each tracer's results were compared with the Java program's output.

## 4.10 Heaps
- Sources added (2026-12-07): PriorityQueue SE 25 javadoc (https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/PriorityQueue.html); PriorityQueue.java master source (heapify "Floyd (1964) … O(size)", siftUp/siftDown, initFromCollection → heapify). Re-fetched algs4 §2.4 (insert ≤ 1 + lg n, delmax ≤ 2 lg n, sink-based construction linear / at most 2n compares as an exercise, IndexMinPQ). Reused phase-2: algs4 cheat sheet, NIST Fibonacci heap.
- `Heaps.java` key outputs: offer 5,3,8,1 → [1, 3, 8, 5]; poll → 1, [3, 5, 8]; PQ(7,2,9,4,1,8) prints [1, 2, 8, 4, 7, 9]; offer(null) → NPE; in-place priority change polls B:3 instead of C:1; remove/update/re-add polls C:1; kthLargest([3,2,1,5,6,4],2)=5; running median [5.0, 10.0, 5.0, 4.0]; compares n=1e6 heapify/inserts: descending 1,999,974/17,951,445, random(seed 42) 1,881,044/2,279,262, ascending 999,999/999,999; 10 values heapify 15 vs inserts 14, heap [1, 3, 2, 4, 5, 7, 6, 9, 10, 8]; `(a,b)->a-b` compare(MIN_VALUE,1) = 2147483647.
- Tracer cross-check: JS port gives the same counts (15/14 and 1982/7987 at n=1000 descending); calc widget gives the same.
- Uncertain: "binary heaps usually beat Fibonacci heaps in practice" kept in an `uncertain` span (HYPO in phase 2).

## 4.13 Graphs I
- Sources added: Erickson, Algorithms ch. 5 (https://jeffe.cs.illinois.edu/teaching/algorithms/book/05-graphs.pdf, 2026-12-07); algs4 BreadthFirstPaths.java (multi-source constructor, https://algs4.cs.princeton.edu/41graph/BreadthFirstPaths.java.html, 2026-12-07). Reused algs4 §4.1/§4.2.
- `Graphs1.java`: lists [[1, 2], [0, 2], [0, 1, 3], [2]]; BFS 0,1,2,3 dist [0,1,1,2]; DFS 0,1,2,3; bipartite: spec graph false, 4-cycle true, triangle false; components 3 (both examples); matrix 8 ones; K_100 enqueues 100 vs 4,951, K_1000 1,000 vs 499,501 (mark on enqueue vs dequeue); recursive DFS StackOverflowError on a 10,000- and 100,000-vertex path (default stack), iterative fine.
- Uncertain: the 0-1 BFS paragraph (Go deeper) is technique description without a fetched source.

## 4.14 Graphs II
- Sources added: algs4 §1.5 (re-fetched 2026-12-07: depth ≤ lg n, "less than 5" exercise, union by height exercise); algs4 UF.java (rank + path halving, O(m α(n)), 2026-12-07); Erickson ch. 6 (https://jeffe.cs.illinois.edu/teaching/algorithms/book/06-dfs.pdf, 2026-12-07). Reused: algs4 §4.1/§4.2, Spring Boot 2.6 release notes (phase-2 spring cluster [38]) for circular references.
- `Graphs2.java`: Kahn 4,5,2,0,3,1; DFS reverse postorder 5,4,2,3,1,0; one-flag cycle check wrongly reports a cycle on this DAG and on the diamond, three-colour correct; with 1→5 Kahn emits [4] (1 of 6); course schedule 0,1,2,3, with [0,3] 0 of 4; undirected triangle true / path false; UF parent [0,0,0,2,4,5] → after find(3) [0,0,0,0,4,5] → after union(4,5) [0,0,0,0,4,4], 2 sets; UF triangle true,true,false; naive quick-union depth 1,023 vs rank 1 vs rank worst-case 10; quiz q1 orders validated (only 4,5,2,1,3,0 invalid).

## 4.15 Graphs III
- Sources added: Erickson ch. 8 (https://jeffe.cs.illinois.edu/teaching/algorithms/book/08-sssp.pdf) and ch. 9 (https://jeffe.cs.illinois.edu/teaching/algorithms/book/09-apsp.pdf), 2026-12-07. Reused: algs4 §4.4, cheat sheet, Hart–Nilsson–Raphael 1972 correction, NIST Fibonacci heap.
- `Paths.java`: Dijkstra A0 B3 C1 D4 E7 with pops A0, C1, B3, skip (B,4), D4, skip (D,6), E7; trap: finalized-set Dijkstra B1 (with B→D 1: D2), lazy re-relaxing Dijkstra B0, Bellman-Ford B0 / D1; negative cycle A→B 1, B→C −3, C→A 1 detected, FW diagonal −1, −1, −2; FW rows [0,4,2,5] [2,0,−2,1] [4,8,0,3] [1,5,3,0]; network delay 2; DAG relax [0,−1,3,1]; 10×10 grid: Dijkstra 96 expanded vs A* 19, both length 18.
- Uncertain: bidirectional-search savings and road-network preprocessing (contraction hierarchies, landmarks) are in `uncertain` spans; not researched.
- Note: FW "negative diagonal means negative cycle" is presented as what the run showed plus Erickson's statement that the APSP algorithms fail with negative cycles.

## 4.17 Dynamic programming (partly NEW)
- Sources added (2026-12-07): Erickson ch. 3 (https://jeffe.cs.illinois.edu/teaching/algorithms/book/03-dynprog.pdf: Michie/memoization, Fibonacci call tree 2F(n+1)−1, LIS O(n²), edit distance + Wagner–Fischer attribution, subset sum pseudo-polynomial remark); MIT 6.006 F11 lecture 21 (https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/3484e876d81aba07911a1109f5b5e81e_MIT6_006F11_lec21.pdf: 5-step DP, edit distance, knapsack O(nS) pseudo-polynomial, parent pointers); K. Wayne LIS slides (https://www.cs.princeton.edu/~wayne/kleinberg-tardos/pdf/LongestIncreasingSubsequence.pdf: patience sorting O(n log n), Hammersley). Also downloaded MIT 6.006 S20 lecture 18 (subset sum) — read, not cited. Reused: arXiv:2602.22870 (phase 2), Math javadoc.
- `DP.java`: notes' fib(92) 7540113804746346429, fib(93) −6246583658587674878, fib(−1) StackOverflowError, empty-cache fib(5000) ok / fib(10000) StackOverflowError; naive/memo calls 177/19, 21,891/39, 2,692,537/59, 331,160,281/79; fibIter(93) ArithmeticException; notes' eggDrop(2,f) f=10/20/25 → 4/6/7 with 1,535/1,572,863/50,331,647 calls; DP (2,100)=14, (3,100)=9, (2,10000)=141 in ~251 ms; capacity (2,1e6)=1,414; first-egg floors 14…100; knapsack 9 (2-D, 1-D); one item w2/v3 cap 4: 3 vs 6 with the wrong loop direction; LIS 4 (both); edit distances 3 / 4 / 6.
- Uncertain: O(e log f) egg-drop bound from a non-peer-reviewed preprint (span); the year of Wagner–Fischer not stated (lost in PDF extraction).

## 4.18 Greedy, backtracking & bit manipulation (NEW)
- Sources added (2026-12-07): K. Wayne, Kleinberg–Tardos Greedy I slides (https://www.cs.princeton.edu/~wayne/kleinberg-tardos/pdf/04GreedyAlgorithmsI.pdf: cashier's algorithm, US postage counterexample, US coins optimal, earliest finish, interval partitioning + depth); Erickson ch. 4 (https://jeffe.cs.illinois.edu/teaching/algorithms/book/04-greedy.pdf: exchange argument) and ch. 2 (https://jeffe.cs.illinois.edu/teaching/algorithms/book/02-backtracking.pdf: N-Queens, Gauss); Integer SE 25 javadoc (bitCount etc. @since 1.5, compress/expand @since 19); JLS SE 25 §15.19 (5/6 low bits of shift distance, >> floor, >>> zero fill).
- `GBB.java`: {1,3,4}/6 greedy [4,1,1] vs 2; US coins: greedy optimal for all 1..10,000; postage 140: 8 vs 2; interval scheduling (11 intervals) EFT 4 vs earliest start 3; {[0,10],[1,2],[3,4],[5,6]} 1 vs 3; rooms 2 and 1; subsets 8 (buggy shared list → 8 empty lists); permutations 6; 4-Queens 2 solutions/17 calls, 8-Queens 92/2,057; parentheses 5; 12&11=8, 12&−12=4; XOR 4; bitCount 0..5 [0,1,1,2,1,2]; −8>>1=−4, −8>>>1=2147483644; 1<<32=1, 1<<33=2; ntz(12)=2, lowestOneBit 4, highestOneBit 8, Long.ntz(0)=64; −3%2=−1; midpoint 1,750,000,000 vs −397,483,648.
- Uncertain: matroid remark in Go deeper (span; no source fetched). Hacker's Delight not consulted (not freely available); bit identities verified by running instead.

## 4.19 Coding-interview playbook
- Phase 1 harness (`verify_code/Verify.java`) re-run on JDK 25 (`SCRATCH/verify/4.19/p1/out25.txt`): the results used in 4.19 reproduce exactly (B1, B5, B6, B8, B10, B11 actual order [a, e, v, i], B14, B16, B17, B21 call counts). Other harness lines were not re-reviewed for this lesson.
- `Gallery.java` (buggy vs fixed on breaking inputs): max profit throws for falling/empty vs 5/0/0; threeSum notes [] / [1,1,2] / [] vs fixed [0,1,2] / [] / [0,1,3]; factorial(13) 1932053504 vs 6227020800, 21! throws; reverse "of 0 is: 321", −123 → 0, overflow 1056389759 vs 321 / −321 / 21 / throws; second highest {9,9,6} 9 vs 6, empty for {7,7}; mid −397,483,648 vs 1,750,000,000; rotation 5,000,000,000 moves (~4.6 s) vs 200,000; CustomArrayList AIOOBE at 11th add vs capacity 15; removeLoop 1→2→3 vs 1→2→3→4→5 (and head-loop case). `Concat.java`: 80,000 `+=` ≈ 571 ms vs StringBuilder < 1 ms (single illustrative run).
- Sources added: Stream SE 25 javadoc (toList @since 16, unmodifiable; 2026-12-07). Reused: Bloch 2006, Math javadoc, Arrays.java, ArrayList.java.

## Fetch failures
- WebFetch of https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html at offset 0 returned only §15.1–§15.10 (page truncated at 100k chars); re-fetched with offset 200000, which contained §15.19.
- WebFetch of the PriorityQueue.java source returned quotes split into ≤125-character fragments (tool limit), not a failure of the page.
- No HTTP errors. PDFs were downloaded with curl and converted with `pdftotext` (Erickson ch. 2–6, 8, 9; Wayne slides; MIT 6.006 F11 L21 and S20 L18); pdftotext printed "Syntax Warning: Invalid entry in bfchar block in ToUnicode CMap" for the MIT S20 L18 file, and Erickson's PDFs lost years and some glyphs in extraction (so no years are quoted from them).

## Environment issue found
- `js/lesson.js` had a stray 0x08 byte in the `?dev=1` regex, so unbuilt lessons rendered as "planned" in the e2e test. The coordinator fixed it in the shared file (I worked around it with a scratch copy until then). Earlier failing e2e runs were re-run after the fix.

## Open questions
- Tableviz in a CSS grid: a 9-column table overflowed the 360 px viewport by 3 px (grid item `min-width: auto`). I worked around it in 4.17 (no row-tag text); a `min-width: 0` on `.tv-stage > *` in css/widgets.css would fix it for everyone (shared file, not edited).
- 4.18 interview item on feature-flag combinations mentions pairwise coverage without a source; it is framed as a question to ask, not a fact.
- `algoviz` has no forest/union-find view; 4.14 shows union-find as the parent[] array. A forest mode would make path compression more visual.
