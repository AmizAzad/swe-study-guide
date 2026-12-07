/* Lesson 4.5 — Sorting: comparison sorts, stability, the n lg n lower bound, counting/radix, Java's Arrays.sort.
   Facts: algs4 §2.1–2.3 and cheat sheet, Princeton COS 226 string-sorts slides, Arrays javadoc (SE 25),
   OpenJDK DualPivotQuicksort.java / Arrays.java / TimSort.java at jdk-25-ga. Every count below comes from
   Verify45.java on Temurin 25.0.5.1 (2026-12-07); AlgoViz frames come from trace-quick.js (Node 22). */
LP.registerLesson({
  id: '4.5',
  title: 'Sorting: comparison sorts, stability, lower bound, counting/radix and Java’s Arrays.sort',
  objectives: [
    'Trace insertion sort, merge sort and Lomuto quicksort, and state their best, average and worst cost and their space.',
    'Explain stability and use it to sort by two keys.',
    'State the n lg n lower bound for comparison sorts and say when counting or radix sort beats it.',
    'Describe what <code>Arrays.sort</code> does for primitives and for objects, and why they differ.',
    'Spot the classic sorting bugs: overflowing comparators, inconsistent comparators and quadratic quicksort.'
  ],
  sections: [
    {
      id: 'family',
      title: 'The comparison-sort family at a glance',
      html: `
<p>A <dfn data-g="comparison-sort">comparison sort</dfn> learns about the order only by asking "is a &lt; b?". Bubble, selection, insertion, merge, quick and heap sort all work this way. They differ in how many questions they ask, how much extra memory they use, and whether they are <dfn data-g="stable-sort">stable</dfn>: a stable sort keeps items with equal keys in their original relative order.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Algorithm</th><th scope="col">Best</th><th scope="col">Average</th><th scope="col">Worst</th><th scope="col">Extra space</th><th scope="col">Stable</th></tr></thead><tbody>
<tr><td>Selection</td><td>½n²</td><td>½n²</td><td>½n²</td><td>O(1)</td><td>no</td></tr>
<tr><td>Insertion</td><td>n</td><td>¼n²</td><td>½n²</td><td>O(1)</td><td>yes</td></tr>
<tr><td>Bubble (with early exit)</td><td>n</td><td>½n²</td><td>½n²</td><td>O(1)</td><td>yes</td></tr>
<tr><td>Merge</td><td>½n lg n</td><td>n lg n</td><td>n lg n</td><td>O(n)</td><td>yes</td></tr>
<tr><td>Quick (random pivot)</td><td>n lg n</td><td>2n ln n ≈ 1.39 n lg n</td><td>½n²</td><td>O(log n) stack w.h.p.</td><td>no</td></tr>
<tr><td>Heap</td><td>n</td><td>2n lg n</td><td>2n lg n</td><td>O(1)</td><td>no</td></tr>
</tbody></table></div>
<p>Counts are compares, from the algs4 cheat sheet. Our run with n = 1,000 matches the shapes:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Input (n = 1,000)</th><th scope="col">Insertion</th><th scope="col">Bubble, no flag</th><th scope="col">Bubble, flag</th><th scope="col">Merge</th><th scope="col">Notes’ quicksort</th></tr></thead><tbody>
<tr><td>random</td><td>253,081</td><td>499,500</td><td>496,574</td><td>8,688</td><td>10,906</td></tr>
<tr><td>sorted</td><td>999</td><td>499,500</td><td>999</td><td>4,932</td><td>499,500</td></tr>
<tr><td>reversed</td><td>499,500</td><td>499,500</td><td>499,500</td><td>5,044</td><td>499,500</td></tr></tbody></table></div>
<p>Insertion sort shines on nearly sorted data (999 compares). Bubble sort is only that fast with the "no swaps this pass, stop" flag; the notes' bubble sort has no flag. The notes' quicksort, which always takes the last element as pivot, becomes quadratic on sorted <em>and</em> reversed input.</p>`
    },
    {
      id: 'quicksort',
      title: 'Quicksort and the Lomuto partition',
      html: `
<p>Quicksort picks a <dfn data-g="pivot">pivot</dfn>, partitions the array so that smaller elements come before it and the rest after, puts the pivot in its final place, then sorts the two sides recursively. The <em>Lomuto</em> partition used in the notes scans with <code>j</code> and keeps a boundary <code>i</code>: everything at or before <code>i</code> is smaller than the pivot.</p>
<pre><code class="language-java">int partition(int[] arr, int low, int high) {
    int pivot = arr[high];                 // last element as pivot
    int i = low - 1;
    for (int j = low; j &lt; high; j++)
        if (arr[j] &lt; pivot) swap(arr, ++i, j);
    swap(arr, i + 1, high);                // pivot to its final index
    return i + 1;
}</code></pre>
<div class="callout"><span class="callout-title">Worked example: Lomuto partition of [4, 7, 2, 6, 5]</span>
<p>Pivot 5. j = 0: 4 &lt; 5, so i = 0 (4 stays). j = 1: 7 stays right. j = 2: 2 &lt; 5, so i = 1 and 2 swaps with 7 → [4, 2, 7, 6, 5]. j = 3: 6 stays. Final swap puts the pivot at index 2: <strong>[4, 2, 5, 6, 7]</strong>, pivot index 2.</p></div>
<p><strong>Cost.</strong> If pivots split the array roughly in half, there are about lg n levels of linear work: O(n log n), on average 2n ln n compares for random input. If every pivot is the smallest or largest element, each call peels off one element: ½n² compares and recursion depth n. With "last element as pivot" that is exactly what sorted input does. The fixes are a random pivot (or shuffling first, as algs4 does) and recursing on the smaller side first, which bounds the stack at O(log n).</p>`,
      widgets: [
        { type: 'algoviz', kind: 'array', title: 'Lomuto quicksort on [4, 7, 2, 6, 5]',
          intro: '<p>Generated by running the notes’ quicksort. The range line shows the part being partitioned.</p>',
          legend: { pivot: 'pivot', cmp: 'compared, stays right', swap: 'swapped into the left part', done: 'in final position' },
          frames: /*@frames:quick*/[{"caption":"Lomuto quicksort on [4, 7, 2, 6, 5], last element as pivot (the notes’ code).","array":[4,7,2,6,5],"marks":{},"vars":{"compares":0,"swaps":0,"depth":0,"max depth":0}},{"caption":"quickSort(0, 4): pivot = a[4] = 5. Everything smaller than the pivot will be moved to the left part.","array":[4,7,2,6,5],"marks":{"4":"pivot"},"ptr":{"i":0},"ranges":[{"from":0,"to":4,"label":"sorting"}],"vars":{"compares":0,"swaps":0,"depth":1,"max depth":1}},{"caption":"a[0] is smaller than 5: grow the left part to i = 0 (swap with itself).","array":[4,7,2,6,5],"marks":{"0":"swap","4":"pivot"},"ptr":{"i":0,"j":0},"ranges":[{"from":0,"to":4,"label":"sorting"}],"vars":{"compares":1,"swaps":1,"depth":1,"max depth":1}},{"caption":"a[1] = 7 is not smaller than 5: leave it.","array":[4,7,2,6,5],"marks":{"1":"cmp","4":"pivot"},"ptr":{"i":0,"j":1},"ranges":[{"from":0,"to":4,"label":"sorting"}],"vars":{"compares":2,"swaps":1,"depth":1,"max depth":1}},{"caption":"a[2] is smaller than 5: grow the left part to i = 1 and swap a[1] with a[2].","array":[4,2,7,6,5],"marks":{"1":"swap","2":"swap","4":"pivot"},"ptr":{"i":1,"j":2},"ranges":[{"from":0,"to":4,"label":"sorting"}],"vars":{"compares":3,"swaps":2,"depth":1,"max depth":1}},{"caption":"a[3] = 6 is not smaller than 5: leave it.","array":[4,2,7,6,5],"marks":{"3":"cmp","4":"pivot"},"ptr":{"i":1,"j":3},"ranges":[{"from":0,"to":4,"label":"sorting"}],"vars":{"compares":4,"swaps":2,"depth":1,"max depth":1}},{"caption":"Swap the pivot into index 2. It is now in its final place: smaller values on its left, the rest on its right.","array":[4,2,5,6,7],"marks":{"2":"done"},"ptr":{"p":2},"ranges":[{"from":0,"to":4,"label":"sorting"}],"vars":{"compares":4,"swaps":3,"depth":1,"max depth":1}},{"caption":"quickSort(0, 1): pivot = a[1] = 2. Everything smaller than the pivot will be moved to the left part.","array":[4,2,5,6,7],"marks":{"1":"pivot","2":"done"},"ptr":{"i":0},"ranges":[{"from":0,"to":1,"label":"sorting"}],"vars":{"compares":4,"swaps":3,"depth":2,"max depth":2}},{"caption":"a[0] = 4 is not smaller than 2: leave it.","array":[4,2,5,6,7],"marks":{"0":"cmp","1":"pivot","2":"done"},"ptr":{"i":0,"j":0},"ranges":[{"from":0,"to":1,"label":"sorting"}],"vars":{"compares":5,"swaps":3,"depth":2,"max depth":2}},{"caption":"Swap the pivot into index 0. It is now in its final place: smaller values on its left, the rest on its right.","array":[2,4,5,6,7],"marks":{"0":"done","2":"done"},"ptr":{"p":0},"ranges":[{"from":0,"to":1,"label":"sorting"}],"vars":{"compares":5,"swaps":4,"depth":2,"max depth":2}},{"caption":"quickSort(3, 4): pivot = a[4] = 7. Everything smaller than the pivot will be moved to the left part.","array":[2,4,5,6,7],"marks":{"0":"done","1":"done","2":"done","4":"pivot"},"ptr":{"i":3},"ranges":[{"from":3,"to":4,"label":"sorting"}],"vars":{"compares":5,"swaps":4,"depth":2,"max depth":3}},{"caption":"a[3] is smaller than 7: grow the left part to i = 3 (swap with itself).","array":[2,4,5,6,7],"marks":{"0":"done","1":"done","2":"done","3":"swap","4":"pivot"},"ptr":{"i":3,"j":3},"ranges":[{"from":3,"to":4,"label":"sorting"}],"vars":{"compares":6,"swaps":5,"depth":2,"max depth":3}},{"caption":"Swap the pivot into index 4. It is now in its final place: smaller values on its left, the rest on its right.","array":[2,4,5,6,7],"marks":{"0":"done","1":"done","2":"done","4":"done"},"ptr":{"p":4},"ranges":[{"from":3,"to":4,"label":"sorting"}],"vars":{"compares":6,"swaps":6,"depth":2,"max depth":3}},{"caption":"Sorted: [2, 4, 5, 6, 7]. 6 compares, 6 swaps, recursion depth up to 3.","array":[2,4,5,6,7],"marks":{"0":"done","1":"done","2":"done","3":"done","4":"done"},"vars":{"compares":6,"swaps":6,"depth":0,"max depth":3}}]/*@end*/ },
        { type: 'algoviz', kind: 'array', title: 'The same code on sorted input',
          intro: '<p>Every pivot is the largest element, so each partition removes only one element and the depth grows with n. On n = 1,000 sorted values it made 499,500 compares and nested 1,000 calls deep.</p>',
          legend: { pivot: 'pivot', swap: 'left part (swapped with itself)', done: 'in final position' },
          frames: /*@frames:quicksorted*/[{"caption":"The same code on already-sorted input [1, 2, 3, 4, 5, 6]. Watch the depth counter.","array":[1,2,3,4,5,6],"marks":{},"vars":{"compares":0,"swaps":0,"depth":0,"max depth":0}},{"caption":"quickSort(0, 5): pivot = a[5] = 6. Everything smaller than the pivot will be moved to the left part.","array":[1,2,3,4,5,6],"marks":{"5":"pivot"},"ptr":{"i":0},"ranges":[{"from":0,"to":5,"label":"sorting"}],"vars":{"compares":0,"swaps":0,"depth":1,"max depth":1}},{"caption":"a[0] is smaller than 6: grow the left part to i = 0 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"0":"swap","5":"pivot"},"ptr":{"i":0,"j":0},"ranges":[{"from":0,"to":5,"label":"sorting"}],"vars":{"compares":1,"swaps":1,"depth":1,"max depth":1}},{"caption":"a[1] is smaller than 6: grow the left part to i = 1 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"1":"swap","5":"pivot"},"ptr":{"i":1,"j":1},"ranges":[{"from":0,"to":5,"label":"sorting"}],"vars":{"compares":2,"swaps":2,"depth":1,"max depth":1}},{"caption":"a[2] is smaller than 6: grow the left part to i = 2 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"2":"swap","5":"pivot"},"ptr":{"i":2,"j":2},"ranges":[{"from":0,"to":5,"label":"sorting"}],"vars":{"compares":3,"swaps":3,"depth":1,"max depth":1}},{"caption":"a[3] is smaller than 6: grow the left part to i = 3 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"3":"swap","5":"pivot"},"ptr":{"i":3,"j":3},"ranges":[{"from":0,"to":5,"label":"sorting"}],"vars":{"compares":4,"swaps":4,"depth":1,"max depth":1}},{"caption":"a[4] is smaller than 6: grow the left part to i = 4 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"4":"swap","5":"pivot"},"ptr":{"i":4,"j":4},"ranges":[{"from":0,"to":5,"label":"sorting"}],"vars":{"compares":5,"swaps":5,"depth":1,"max depth":1}},{"caption":"Swap the pivot into index 5. It is now in its final place: smaller values on its left, the rest on its right.","array":[1,2,3,4,5,6],"marks":{"5":"done"},"ptr":{"p":5},"ranges":[{"from":0,"to":5,"label":"sorting"}],"vars":{"compares":5,"swaps":6,"depth":1,"max depth":1}},{"caption":"quickSort(0, 4): pivot = a[4] = 5. Everything smaller than the pivot will be moved to the left part.","array":[1,2,3,4,5,6],"marks":{"4":"pivot","5":"done"},"ptr":{"i":0},"ranges":[{"from":0,"to":4,"label":"sorting"}],"vars":{"compares":5,"swaps":6,"depth":2,"max depth":2}},{"caption":"a[0] is smaller than 5: grow the left part to i = 0 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"0":"swap","4":"pivot","5":"done"},"ptr":{"i":0,"j":0},"ranges":[{"from":0,"to":4,"label":"sorting"}],"vars":{"compares":6,"swaps":7,"depth":2,"max depth":2}},{"caption":"a[1] is smaller than 5: grow the left part to i = 1 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"1":"swap","4":"pivot","5":"done"},"ptr":{"i":1,"j":1},"ranges":[{"from":0,"to":4,"label":"sorting"}],"vars":{"compares":7,"swaps":8,"depth":2,"max depth":2}},{"caption":"a[2] is smaller than 5: grow the left part to i = 2 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"2":"swap","4":"pivot","5":"done"},"ptr":{"i":2,"j":2},"ranges":[{"from":0,"to":4,"label":"sorting"}],"vars":{"compares":8,"swaps":9,"depth":2,"max depth":2}},{"caption":"a[3] is smaller than 5: grow the left part to i = 3 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"3":"swap","4":"pivot","5":"done"},"ptr":{"i":3,"j":3},"ranges":[{"from":0,"to":4,"label":"sorting"}],"vars":{"compares":9,"swaps":10,"depth":2,"max depth":2}},{"caption":"Swap the pivot into index 4. It is now in its final place: smaller values on its left, the rest on its right.","array":[1,2,3,4,5,6],"marks":{"4":"done","5":"done"},"ptr":{"p":4},"ranges":[{"from":0,"to":4,"label":"sorting"}],"vars":{"compares":9,"swaps":11,"depth":2,"max depth":2}},{"caption":"quickSort(0, 3): pivot = a[3] = 4. Everything smaller than the pivot will be moved to the left part.","array":[1,2,3,4,5,6],"marks":{"3":"pivot","4":"done","5":"done"},"ptr":{"i":0},"ranges":[{"from":0,"to":3,"label":"sorting"}],"vars":{"compares":9,"swaps":11,"depth":3,"max depth":3}},{"caption":"a[0] is smaller than 4: grow the left part to i = 0 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"0":"swap","3":"pivot","4":"done","5":"done"},"ptr":{"i":0,"j":0},"ranges":[{"from":0,"to":3,"label":"sorting"}],"vars":{"compares":10,"swaps":12,"depth":3,"max depth":3}},{"caption":"a[1] is smaller than 4: grow the left part to i = 1 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"1":"swap","3":"pivot","4":"done","5":"done"},"ptr":{"i":1,"j":1},"ranges":[{"from":0,"to":3,"label":"sorting"}],"vars":{"compares":11,"swaps":13,"depth":3,"max depth":3}},{"caption":"a[2] is smaller than 4: grow the left part to i = 2 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"2":"swap","3":"pivot","4":"done","5":"done"},"ptr":{"i":2,"j":2},"ranges":[{"from":0,"to":3,"label":"sorting"}],"vars":{"compares":12,"swaps":14,"depth":3,"max depth":3}},{"caption":"Swap the pivot into index 3. It is now in its final place: smaller values on its left, the rest on its right.","array":[1,2,3,4,5,6],"marks":{"3":"done","4":"done","5":"done"},"ptr":{"p":3},"ranges":[{"from":0,"to":3,"label":"sorting"}],"vars":{"compares":12,"swaps":15,"depth":3,"max depth":3}},{"caption":"quickSort(0, 2): pivot = a[2] = 3. Everything smaller than the pivot will be moved to the left part.","array":[1,2,3,4,5,6],"marks":{"2":"pivot","3":"done","4":"done","5":"done"},"ptr":{"i":0},"ranges":[{"from":0,"to":2,"label":"sorting"}],"vars":{"compares":12,"swaps":15,"depth":4,"max depth":4}},{"caption":"a[0] is smaller than 3: grow the left part to i = 0 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"0":"swap","2":"pivot","3":"done","4":"done","5":"done"},"ptr":{"i":0,"j":0},"ranges":[{"from":0,"to":2,"label":"sorting"}],"vars":{"compares":13,"swaps":16,"depth":4,"max depth":4}},{"caption":"a[1] is smaller than 3: grow the left part to i = 1 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"1":"swap","2":"pivot","3":"done","4":"done","5":"done"},"ptr":{"i":1,"j":1},"ranges":[{"from":0,"to":2,"label":"sorting"}],"vars":{"compares":14,"swaps":17,"depth":4,"max depth":4}},{"caption":"Swap the pivot into index 2. It is now in its final place: smaller values on its left, the rest on its right.","array":[1,2,3,4,5,6],"marks":{"2":"done","3":"done","4":"done","5":"done"},"ptr":{"p":2},"ranges":[{"from":0,"to":2,"label":"sorting"}],"vars":{"compares":14,"swaps":18,"depth":4,"max depth":4}},{"caption":"quickSort(0, 1): pivot = a[1] = 2. Everything smaller than the pivot will be moved to the left part.","array":[1,2,3,4,5,6],"marks":{"1":"pivot","2":"done","3":"done","4":"done","5":"done"},"ptr":{"i":0},"ranges":[{"from":0,"to":1,"label":"sorting"}],"vars":{"compares":14,"swaps":18,"depth":5,"max depth":5}},{"caption":"a[0] is smaller than 2: grow the left part to i = 0 (swap with itself).","array":[1,2,3,4,5,6],"marks":{"0":"swap","1":"pivot","2":"done","3":"done","4":"done","5":"done"},"ptr":{"i":0,"j":0},"ranges":[{"from":0,"to":1,"label":"sorting"}],"vars":{"compares":15,"swaps":19,"depth":5,"max depth":5}},{"caption":"Swap the pivot into index 1. It is now in its final place: smaller values on its left, the rest on its right.","array":[1,2,3,4,5,6],"marks":{"1":"done","2":"done","3":"done","4":"done","5":"done"},"ptr":{"p":1},"ranges":[{"from":0,"to":1,"label":"sorting"}],"vars":{"compares":15,"swaps":20,"depth":5,"max depth":5}},{"caption":"Sorted: [1, 2, 3, 4, 5, 6]. 15 compares, 20 swaps, recursion depth up to 6.","array":[1,2,3,4,5,6],"marks":{"0":"done","1":"done","2":"done","3":"done","4":"done","5":"done"},"vars":{"compares":15,"swaps":20,"depth":0,"max depth":6}}]/*@end*/ }
      ]
    },
    {
      id: 'merge-stability',
      title: 'Merge sort and stability',
      html: `
<p>Merge sort splits the array in half, sorts each half, and merges them by repeatedly taking the smaller front element. It does n lg n work in every case (lesson 4.1’s recursion tree) and needs an O(n) buffer. When the two front elements are equal it takes the one from the <em>left</em> half (<code>&lt;=</code>), and that one character makes it stable.</p>
<p><strong>Why stability matters.</strong> Sorting rows by department after they were sorted by name should keep each department's names in order. With a stable sort you can sort by several keys in passes, least significant key first, or in one pass with a combined comparator.</p>
<div class="callout"><span class="callout-title">Worked example: sort employees by department</span>
<p>Input: (Bob, IT), (Ann, HR), (Cid, IT), (Dee, HR). <code>list.sort(Comparator.comparing(Emp::dept))</code> gives <strong>Ann, Dee, Bob, Cid</strong>: HR before IT, and within each department the original order is kept (Ann before Dee, Bob before Cid). An unstable sort would be allowed to put Cid before Bob.</p>
<pre><code class="language-java">emps.sort(Comparator.comparing(Emp::dept)
                    .thenComparing(Emp::name, Comparator.reverseOrder()));
// [Dee(HR), Ann(HR), Cid(IT), Bob(IT)]</code></pre></div>`
    },
    {
      id: 'lower-bound',
      title: 'The n lg n lower bound, and how counting sorts escape it',
      html: `
<p>Any comparison sort can be drawn as a decision tree: each node is a question "a[i] &lt; a[j]?", each leaf is one possible output order. There are n! possible orders, a binary tree of height h has at most 2ʰ leaves, so h ≥ lg(n!) ~ n lg n. <strong>No comparison sort can guarantee fewer than about n lg n compares.</strong> For n = 1,000, lg(1000!) ≈ 8,529; our merge sort used 8,688 on random input.</p>
<p>The bound only covers algorithms that compare. If keys are small integers, you can use the key itself as an array index. <dfn data-g="counting-sort">Counting sort</dfn> (algs4 calls it key-indexed counting) counts how many times each key occurs, turns the counts into starting positions, and copies each item to its slot: Θ(n + R) time and space for keys 0…R−1, and it is stable.
<dfn data-g="radix-sort">LSD radix sort</dfn> applies a stable counting sort once per digit, from least significant to most: W passes for W-digit keys, Θ(W(n + R)).</p>
<div class="callout"><span class="callout-title">Worked example: LSD radix sort, base 10</span>
<p>[170, 45, 75, 90, 802, 24, 2, 66]</p>
<ul><li>By the ones digit: [170, 90, 802, 2, 24, 45, 75, 66]</li>
<li>By the tens digit: [802, 2, 24, 45, 66, 170, 75, 90]</li>
<li>By the hundreds digit: [2, 24, 45, 66, 75, 90, 170, 802]</li></ul>
<p>Each pass is stable, so ties on the current digit keep the order the earlier passes produced.</p></div>`,
      widget: {
        type: 'calc', title: 'How many compares?',
        intro: '<p>Formulas from algs4 (tilde approximations). Compare the lower bound with what each algorithm needs for your n.</p>',
        inputs: [{ id: 'n', label: 'Number of elements n', value: 1000, min: 2, max: 100000000, step: 1 }],
        compute: function (v) {
          var n = v.n, lgf = 0, i;
          if (n <= 100000) { for (i = 2; i <= n; i++) lgf += Math.log(i) / Math.LN2; }
          else { lgf = (n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n)) / Math.LN2; }
          var nlg = n * Math.log(n) / Math.LN2;
          function r(x) { return Math.round(x); }
          return { rows: [
            { label: 'Lower bound lg(n!)', value: r(lgf), emph: true },
            { label: 'Merge sort, at most n lg n', value: r(nlg) },
            { label: 'Quicksort, average 2n ln n', value: r(2 * n * Math.log(n)) },
            { label: 'Insertion sort, average n²/4', value: r(n * n / 4) },
            { label: 'Quicksort worst / selection: n²/2', value: r(n * n / 2), emph: true }
          ], explain: '<p>lg(n!) is summed exactly up to n = 100,000 and approximated with Stirling’s formula above that. Counting sort needs no compares: Θ(n + R) for keys in 0…R−1.</p>' };
        }
      }
    },
    {
      id: 'java-sort',
      title: 'What Arrays.sort really does',
      html: `
<p>Java picks different algorithms for primitives and objects, and the reason is stability.</p>
<ul>
<li><strong><code>Arrays.sort(int[])</code></strong> (and long, float, double, and large enough byte/short/char arrays): the javadoc names a <strong>Dual-Pivot Quicksort</strong> by Yaroslavskiy, Bentley and Bloch that "offers O(n log(n)) performance on all data sets". The JDK 25 source shows how: insertion sort for small parts (under 44 elements at the left edge, 65 elsewhere), a scan that merges already-sorted runs, and a switch to <strong>heap sort</strong> once partitioning has gone too deep (the <code>MAX_RECURSION_DEPTH</code> constant, 64 levels in its internal units), so an adversary cannot force quadratic time. Byte arrays above 64 elements and short/char arrays above 1,750 use counting sort.</li>
<li><strong><code>Arrays.sort(Object[])</code>, <code>List.sort</code>, <code>Collections.sort</code></strong>: a stable, adaptive, iterative merge sort adapted from Tim Peters's sort for Python (<dfn data-g="timsort">TimSort</dfn>). On nearly sorted input it needs about n compares, and it uses up to n/2 temporary references on random input.</li>
</ul>
<p><strong>Why unstable for primitives?</strong> Two equal <code>int</code>s are indistinguishable, so stability cannot be observed and the faster in-place quicksort is fine. Two equal <code>Employee</code> objects can differ in other fields, so objects get the stable sort.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: <code>useLegacyMergeSort</code></span>
<p>Object sorting used to be a classic merge sort. The JDK 25 source still keeps that "old merge sort implementation", selectable with <code>-Djava.util.Arrays.useLegacyMergeSort=true</code> "for compatibility with broken comparators", and marks it "to be removed in a future release". If you find the flag in a start-up script, check whether it hides the TimSort exception below, and fix the comparator instead.</p></aside>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: comparators that lie</span>
<p><strong>Subtraction overflows.</strong> <code>(a, b) -&gt; a - b</code> looks fine until the difference leaves the int range. Sorting [MIN_VALUE, 1, 0, MAX_VALUE, −1] with it on JDK 25 gave <code>[-1, 0, 1, 2147483647, -2147483648]</code>, because <code>MIN_VALUE − 1</code> wraps to MAX_VALUE. Use <code>Integer::compare</code> or <code>Comparator.comparingInt</code>.</p>
<p><strong>Inconsistent comparators.</strong> A comparator that is not transitive or not consistent (here, one that returned a random answer) made <code>List.sort</code> throw <code>IllegalArgumentException: Comparison method violates its general contract!</code> on 5,000 elements. TimSort detects the contradiction; the javadoc lists this exception as optional, so do not rely on it to catch every bad comparator.</p></aside>`
    },
    {
      id: 'notes-demo',
      title: 'Spot the bug: the notes’ sorting demo',
      html: `<p>The notes (Code p.20) put three sorts in one <code>main</code> and print the result once.</p>`,
      widget: {
        type: 'codecompare',
        title: 'Bubble, selection and insertion sort (notes, Code p.20)',
        intro: '<p>The output is correct: <code>1 2 3 7 8</code>. Does that prove all three sorts work? Look at what each loop receives.</p>',
        lang: 'java',
        buggy:
'int[] arr = {7, 8, 3, 1, 2};\n' +
'\n' +
'// bubble sort\n' +
'for (int i = 0; i < arr.length - 1; i++) {\n' +
'    for (int j = 0; j < arr.length - i - 1; j++) {\n' +
'        if (arr[j] > arr[j + 1]) {\n' +
'            int temp = arr[j]; arr[j] = arr[j + 1]; arr[j + 1] = temp;\n' +
'        }\n' +
'    }\n' +
'}\n' +
'\n' +
'// selection sort\n' +
'for (int i = 0; i < arr.length - 1; i++) { /* ... */ }\n' +
'\n' +
'// insertion sort\n' +
'for (int i = 1; i < arr.length; i++) { /* ... */ }\n' +
'\n' +
'printArray(arr);\n',
        bugs: [
          { lines: [13, 16], text: '<strong>The demo proves nothing about two of the three sorts.</strong> Bubble sort runs first and sorts the array; selection and insertion sort then receive sorted input. Run on JDK 25: after bubble sort, selection sort moves 0 elements and insertion sort shifts 0. A broken selection or insertion sort would print the same correct output. Test each algorithm on its own fresh copy of the input, including sorted, reversed, duplicate-heavy and empty arrays.' },
          { lines: [4, 5], text: '<strong>No early exit.</strong> Without a "swapped" flag, bubble sort always does n(n−1)/2 compares: 499,500 for 1,000 already-sorted values, against 999 with the flag. That is why algs4 lists bubble sort’s best case as n only with early exit.' },
          { lines: [], text: 'The notes’ text has related errors. Quicksort is described as "O(n²) time and O(n) space" (Code p.22): that is only the worst case; the average is O(n log n) time and O(log n) stack. Merge sort’s <code>divide</code> is labelled O(log n) (Code p.21): log n is the recursion depth, not the cost of the method.' }
        ],
        fixed:
'static void bubbleSort(int[] a) {\n' +
'    for (int i = 0; i < a.length - 1; i++) {\n' +
'        boolean swapped = false;\n' +
'        for (int j = 0; j < a.length - i - 1; j++)\n' +
'            if (a[j] > a[j + 1]) { int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; swapped = true; }\n' +
'        if (!swapped) return;            // already sorted: best case n - 1 compares\n' +
'    }\n' +
'}\n' +
'\n' +
'// Test each sort separately on fresh copies:\n' +
'for (int[] input : List.of(new int[]{7, 8, 3, 1, 2}, new int[]{1, 2, 3}, new int[]{3, 2, 1}, new int[]{2, 2, 1}, new int[]{})) {\n' +
'    int[] expected = input.clone(); Arrays.sort(expected);\n' +
'    int[] a = input.clone(); bubbleSort(a);    assert Arrays.equals(a, expected);\n' +
'    a = input.clone(); selectionSort(a);       assert Arrays.equals(a, expected);\n' +
'    a = input.clone(); insertionSort(a);       assert Arrays.equals(a, expected);\n' +
'}\n',
        fixedNote: '<p>With the flag, bubble sort on 1,000 sorted values makes 999 compares (checked on JDK 25). In real code, call <code>Arrays.sort</code> or <code>List.sort</code>.</p>'
      }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, deeper topics and interview angles',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"Quicksort is O(n²) time and O(n) space"</strong> (notes, Code p.22) or "quicksort is always O(n log n)". State both: expected O(n log n) with random pivots, worst case ½n².</li>
<li><strong>Last-element pivot on sorted data.</strong> Our run of the notes' quicksort on 100,000 already-sorted ints threw <code>StackOverflowError</code> with the default stack (with <code>-Xss512k</code>, 5,000 was enough).</li>
<li><strong><code>(a, b) -&gt; a - b</code></strong> as a comparator: overflow gives a wrong order.</li>
<li><strong>Bubble sort without the swapped flag</strong>, then quoting its best case as O(n).</li>
<li><strong>Testing several sorts on the same array</strong>, as in the notes' demo.</li>
<li><strong>Assuming <code>Arrays.sort(int[])</code> is stable or that object sorts are unstable</strong>: primitives use dual-pivot quicksort (stability unobservable); objects use stable TimSort.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: 3-way quicksort, TimSort’s runs and galloping, parallel sort</summary><div>
<p><strong>3-way partitioning.</strong> With many duplicate keys, splitting into &lt; pivot, = pivot and &gt; pivot means equal keys are never touched again; algs4 shows it is entropy-optimal and linear when all keys are equal.</p>
<p><strong>TimSort.</strong> It finds natural runs (ascending, or strictly descending ones that it reverses), extends short runs to a minimum length with binary insertion sort, and merges runs while keeping a stack invariant on their lengths. When one run keeps winning during a merge, it switches to "galloping" (exponential search) after a threshold (<code>MIN_GALLOP</code> = 7 in the source), copying long stretches at once.</p>
<p><strong>Parallel sort.</strong> <code>Arrays.parallelSort</code> splits the work across the common fork/join pool. In the JDK 25 source, primitive arrays only go parallel above 4,096 elements (<code>MIN_PARALLEL_SORT_SIZE</code>) and object arrays above 8,192 (<code>MIN_ARRAY_SORT_GRAN</code>). Measure before using it in a server where the pool is shared (lesson 5.8).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why are primitives sorted with an unstable algorithm and objects with a stable one?" Stability is invisible for primitives; objects carry other fields, and multi-key sorting relies on stability.</li>
<li>"Can an attacker make <code>Arrays.sort(int[])</code> quadratic?" No: the dual-pivot implementation falls back to heap sort when recursion gets too deep, which is why the javadoc can promise O(n log n) on all data sets.</li>
<li>"Sort 10⁸ exam scores between 0 and 100." Counting sort: Θ(n + 101), no compares, beats the n lg n bound because it does not compare.</li>
<li>Senior: "A batch job started throwing 'Comparison method violates its general contract!' after a data change." The comparator is inconsistent for some values (often mixing nulls, NaN or subtraction overflow). Fix the comparator and add a property-based test of its contract; do not reach for <code>useLegacyMergeSort</code>.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Insertion sort: n best (sorted input), ½n² worst; merge sort: n lg n always, O(n) space, stable; quicksort: 2n ln n average, ½n² worst, not stable.',
    'No comparison sort can beat ~lg(n!) ≈ n lg n compares in the worst case; counting and radix sort avoid comparisons for small integer keys.',
    'Stable sorts keep equal keys in input order, which makes multi-key sorting work.',
    '<code>Arrays.sort(int[])</code>: dual-pivot quicksort with insertion sort, run merging and a heap-sort fallback, O(n log n) on all inputs. Objects and <code>List.sort</code>: stable TimSort.',
    'Use <code>Integer::compare</code> / <code>Comparator.comparingInt</code>, never <code>a - b</code>.',
    'A last-element pivot makes sorted input quadratic with recursion depth n.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'What does the Lomuto partition (last element as pivot) produce for <code>[4, 7, 2, 6, 5]</code>?',
      choices: ['[4, 2, 5, 6, 7], pivot index 2', '[2, 4, 5, 6, 7], pivot index 2', '[4, 2, 5, 7, 6], pivot index 2', '[4, 7, 2, 5, 6], pivot index 3'], answer: 0,
      explain: '<p>Only 4 and 2 are smaller than 5. They end up in indices 0–1 in scan order (4, then 2 swapped in), then the pivot goes to index 2; 6 and 7 are left as the scan left them.</p>' },
    { id: 'q2', type: 'tf', prompt: '<code>Arrays.sort(Object[])</code> is guaranteed to be stable.', answer: true,
      explain: '<p>True. The javadoc says equal elements will not be reordered. The implementation is TimSort, a stable adaptive merge sort.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'Sorting (Bob, IT), (Ann, HR), (Cid, IT), (Dee, HR) by department with <code>List.sort</code> gives…',
      choices: ['Ann, Dee, Bob, Cid', 'Dee, Ann, Bob, Cid', 'Ann, Dee, Cid, Bob', 'Bob, Cid, Ann, Dee'], answer: 0,
      explain: '<p>HR sorts before IT, and the stable sort keeps Ann before Dee and Bob before Cid, as in the input.</p>' },
    { id: 'q4', type: 'fill', prompt: 'How many compares does insertion sort make on 1,000 values that are already sorted?',
      answer: '999', accept: ['n-1', 'n − 1'],
      explain: '<p>Each new element is compared once with its left neighbour and stays put: n − 1 = 999 (measured on JDK 25).</p>' },
    { id: 'q5', type: 'mcq', prompt: 'Which statement about the comparison-sort lower bound is correct?',
      choices: ['Any comparison sort needs about lg(n!) ~ n lg n compares in the worst case', 'Any sort, including counting sort, needs n lg n steps', 'Quicksort beats the bound on average', 'The bound is n²/2 for in-place sorts'], answer: 0,
      explain: '<p>The decision tree has n! leaves, so its height is at least lg(n!). Counting and radix sort escape it because they do not compare keys.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'Which algorithm does <code>Arrays.sort(int[])</code> use on JDK 25?',
      choices: ['Dual-Pivot Quicksort with insertion sort, run merging and a heap-sort fallback', 'TimSort', 'Classic single-pivot quicksort with a random pivot', 'Heap sort only'], answer: 0,
      explain: '<p>Named in the javadoc, with the details in DualPivotQuicksort.java. TimSort is for objects.</p>' },
    { id: 'q7', type: 'scenario', stem: '<p>An import job sorts 100,000 rows by ID using a hand-written quicksort copied from the notes (last element as pivot). Rows arrive already sorted by ID. The job crashes with <code>StackOverflowError</code>.</p>',
      prompt: 'What is happening, and what is the best fix?',
      choices: ['Sorted input makes every pivot the maximum, so the recursion is 100,000 deep; use <code>Arrays.sort</code> or <code>List.sort</code>', 'The heap is too small; raise <code>-Xmx</code>', 'Quicksort is O(n) space on all inputs; switch to bubble sort', 'IDs overflow int; use long'], answer: 0,
      explain: '<p>Each partition removes one element: depth n and ½n² compares. We reproduced the crash on JDK 25 with the default stack. The library sort is O(n log n) on all inputs; a hand-written one needs a random pivot and smaller-side-first recursion.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'A list holds <code>[MIN_VALUE, 1, 0, MAX_VALUE, -1]</code> and is sorted with <code>(a, b) -&gt; a - b</code>. What is the problem?',
      choices: ['The subtraction overflows for far-apart values, so the order is wrong', 'It throws ArithmeticException', 'It sorts descending', 'Nothing; it is equivalent to Integer::compare'], answer: 0,
      explain: '<p>For example MIN_VALUE − 1 wraps to MAX_VALUE, making MIN_VALUE look larger than 1. Our run put MIN_VALUE last. Use <code>Integer::compare</code>.</p>' },
    { id: 'q9', type: 'tf', prompt: 'Counting sort of exam scores in 0–100 runs in Θ(n + 101) time and is stable.', answer: true,
      explain: '<p>True. One pass to count, one over the 101 counts, one to place items; key-indexed counting is stable when items are placed in input order.</p>' },
    { id: 'q10', type: 'fill', prompt: 'How many compares does bubble sort WITHOUT the swapped flag make on 1,000 already-sorted values?',
      answer: '499500', accept: ['499,500', '499 500'],
      explain: '<p>n(n−1)/2 = 499,500: every pass runs to the end. With the flag it stops after the first pass: 999.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Insertion sort: best / worst / stable?', back: 'n compares on sorted input; ½n² on reversed; stable; in place.' },
    { id: 'f2', front: 'Merge sort?', back: 'n lg n in every case (½n lg n best), O(n) extra space, stable.' },
    { id: 'f3', front: 'Quicksort?', back: 'Average 2n ln n ≈ 1.39 n lg n; worst ½n²; O(log n) stack w.h.p.; not stable. Randomize the pivot.' },
    { id: 'f4', front: 'Comparison-sort lower bound?', back: 'lg(n!) ~ n lg n compares in the worst case (decision-tree argument).' },
    { id: 'f5', front: 'Counting sort?', back: 'Keys in 0…R−1: count, prefix-sum to positions, place. Θ(n + R), stable, no compares.' },
    { id: 'f6', front: 'LSD radix sort?', back: 'Stable counting sort per digit, least significant first. Θ(W(n + R)) for W digits.' },
    { id: 'f7', front: 'Arrays.sort(int[])?', back: 'Dual-pivot quicksort + insertion sort for small parts + run merging + heap-sort fallback: O(n log n) on all inputs. Not stable.' },
    { id: 'f8', front: 'Arrays.sort(Object[]) / List.sort?', back: 'TimSort: stable, adaptive merge sort; ~n compares on nearly sorted input; ≤ n/2 temp references.' },
    { id: 'f9', front: '"Comparison method violates its general contract!"?', back: 'TimSort found an inconsistent comparator (not transitive / not symmetric). Fix the comparator.' },
    { id: 'f10', front: 'Safe int comparator?', back: '<code>Integer::compare</code> or <code>Comparator.comparingInt(...)</code>, never <code>a - b</code>.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Two-key sort.</strong> Sort employees by department ascending, then by name descending, in one call. What is the order for (Bob, IT), (Ann, HR), (Cid, IT), (Dee, HR)?</p>',
      solution: '<pre><code class="language-java">emps.sort(Comparator.comparing(Emp::dept)\n                    .thenComparing(Emp::name, Comparator.reverseOrder()));</code></pre><p>Result: Dee(HR), Ann(HR), Cid(IT), Bob(IT) (checked on JDK 25).</p>' },
    { id: 'e2',
      prompt: '<p><strong>Counting sort.</strong> Sort exam scores in 0–100 without comparisons. What does your method return for {72, 95, 60, 72, 100, 0, 88, 60}?</p>',
      hint: '<p>An <code>int[101]</code> of counts, then write each score as many times as it was counted.</p>',
      solution: '<pre><code class="language-java">static int[] countingSort(int[] scores, int max) {\n    int[] count = new int[max + 1];\n    for (int s : scores) count[s]++;\n    int[] out = new int[scores.length]; int k = 0;\n    for (int v = 0; v &lt;= max; v++)\n        for (int c = 0; c &lt; count[v]; c++) out[k++] = v;\n    return out;\n}</code></pre><p>Returns [0, 60, 60, 72, 72, 88, 95, 100] (checked on JDK 25). Θ(n + R) with R = 101. To sort records (not bare ints) stably, turn the counts into starting positions and copy records in input order.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '19–22', note: 'bubble/selection/insertion demo, merge sort, quicksort and their complexity claims; corrected' },
    { kind: 'web', title: 'Algorithms 4e: Algorithms and Data Structures Cheatsheet (sorting table)', publisher: 'Sedgewick & Wayne, Princeton', url: 'https://algs4.cs.princeton.edu/cheatsheet/', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Algorithms 4e, §2.2 Mergesort (lower bound)', publisher: 'Sedgewick & Wayne, Princeton', url: 'https://algs4.cs.princeton.edu/22mergesort/', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Algorithms 4e, §2.3 Quicksort', publisher: 'Sedgewick & Wayne, Princeton', url: 'https://algs4.cs.princeton.edu/23quicksort/', retrieved: '2026-12-07' },
    { kind: 'web', title: 'COS 226 lecture slides: String Sorts (key-indexed counting, LSD radix sort), Fall 2021', publisher: 'Princeton University', url: 'https://www.cs.princeton.edu/courses/archive/fall21/cos226/lectures/51StringSorts.pdf', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Arrays (Java SE 25 API): sort(int[]), sort(Object[])', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Arrays.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'DualPivotQuicksort.java (source, tag jdk-25-ga)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/jdk-25-ga/src/java.base/share/classes/java/util/DualPivotQuicksort.java', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Arrays.java (source, tag jdk-25-ga): LegacyMergeSort', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/jdk-25-ga/src/java.base/share/classes/java/util/Arrays.java', retrieved: '2026-12-07' },
    { kind: 'web', title: 'TimSort.java (source, tag jdk-25-ga)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/jdk-25-ga/src/java.base/share/classes/java/util/TimSort.java', retrieved: '2026-12-07' },
    { kind: 'note', title: 'Verified by running', note: 'Compare counts for n = 1,000, the Lomuto example, stability and two-key sorts, the a − b overflow, the TimSort contract exception, counting and radix sort, the notes’ demo and the StackOverflowError (100,000 sorted ints, default stack; 5,000 with -Xss512k) come from Verify45.java on Temurin 25.0.5.1, 2026-12-07. AlgoViz frames were generated by running trace-quick.js (Node 22).' }
  ]
});
