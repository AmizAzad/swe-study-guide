/* Lesson 4.17 — Dynamic programming: memoization vs tabulation; Fibonacci, knapsack, LIS, edit distance, egg drop.
   Facts: J. Erickson "Algorithms" ch. 3; MIT 6.006 (Fall 2011) lecture 21; K. Wayne's LIS / patience-sorting slides;
   arXiv:2602.22870 for egg-drop bounds. Frames from verify/4.17/trace.js. Every number was run in DP.java on
   Temurin 25.0.5.1 on 2026-12-07. */
LP.registerLesson({
  id: '4.17',
  title: 'Dynamic programming: memoization vs tabulation; Fibonacci, knapsack, LIS, edit distance, egg drop',
  objectives: [
    'Recognise the two signs of a DP problem: optimal substructure and overlapping subproblems.',
    'Turn a recursion into a memoized version, and then into a bottom-up table (tabulation).',
    'Write and size the recurrences for 0/1 knapsack, longest increasing subsequence and edit distance.',
    'Shrink a DP table\'s memory (two rows, or one row iterated in the right direction).',
    'Solve egg drop with the minimax recurrence and with the faster "how many floors can t drops cover?" form.'
  ],
  sections: [
    {
      id: 'idea',
      title: 'The idea: never solve the same subproblem twice',
      html: `
<p>Suppose you ask a friend "what is 1 + 1 + 1 + 1 + 1?" They count: 5. You add another "+ 1" and ask again. They do not recount; they say 6, because they remember the 5. That is <dfn data-g="dynamic-programming">dynamic programming</dfn> (DP): break a problem into smaller subproblems, solve each subproblem once, store its answer, and build bigger answers from stored ones.</p>
<p>DP applies when a problem has two properties:</p>
<ul><li><strong>Optimal substructure</strong>: the best answer is built from best answers to smaller versions of the same problem.</li>
<li><strong>Overlapping subproblems</strong>: a plain recursion asks the same smaller question many times.</li></ul>
<p>Fibonacci is the classic demonstration. F(n) = F(n−1) + F(n−2), with F(0) = 0 and F(1) = 1. The naive recursion recomputes the same values over and over: Erickson shows its call tree has about 2·F(n+1) nodes, which grows exponentially. Counting calls on JDK 25: f(30) makes <strong>2,692,537</strong> calls, and f(40) makes <strong>331,160,281</strong>.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Two ways to avoid the recomputation. <dfn data-g="memoization">Memoization</dfn> (top-down): keep the recursion and cache each result. <dfn data-g="tabulation">Tabulation</dfn> (bottom-up): work out the order in which the cache fills, and fill a table in that order with plain loops. Erickson credits the memo idea to Donald Michie, and puts it this way: once you see how the array fills, replace the recursion with a loop that fills it deliberately.</p></aside>
<p>A five-step recipe, adapted from MIT 6.006: (1) define the subproblems and count them; (2) guess the choice that the best solution makes; (3) write the recurrence that relates subproblems; (4) memoize it or fill a table in a valid (acyclic) order; (5) read the answer out of the right subproblem. Running time = number of subproblems × time per subproblem.</p>`
    },
    {
      id: 'fib',
      title: 'Fibonacci three ways, and the notes’ memo version',
      html: `
<p>The notes (Code p.1) memoize Fibonacci with a static <code>HashMap</code>:</p>
<pre><code class="language-java">public static Map&lt;Integer, Long&gt; cacheFibo = new HashMap&lt;&gt;();   // the notes' version
public static long fibonacci(int index) {
    long result = 0;
    if (index == 0 || index == 1) return index;
    if (cacheFibo.containsKey(index)) return cacheFibo.get(index);
    else {
        result = fibonacci(index - 1) + fibonacci(index - 2);
        cacheFibo.put(index, result);
        return result;
    }
}</code></pre>
<p>It is O(n) instead of exponential, which is the point. Run on JDK 25, it also shows four problems that matter in real code:</p>
<ul><li><strong>Silent overflow.</strong> <code>fibonacci(92)</code> = 7540113804746346429 is the last value that fits in a <code>long</code>. <code>fibonacci(93)</code> returns <strong>−6246583658587674878</strong> with no error.</li>
<li><strong>No input check.</strong> <code>fibonacci(-1)</code> never reaches a base case and ends in <code>StackOverflowError</code>.</li>
<li><strong>Recursion depth.</strong> With an empty cache, <code>fibonacci(10000)</code> threw <code>StackOverflowError</code> (5,000 still worked) on default settings.</li>
<li><strong>A public, static, mutable cache</strong> shared by every caller and every thread. <code>HashMap</code> is not thread-safe (lesson 3.3).</li></ul>
<p>The tabulated version fixes all four. It keeps only the last two values (O(1) memory) and fails loudly on overflow:</p>
<pre><code class="language-java">static long fib(int n) {
    if (n &lt; 0) throw new IllegalArgumentException("n &lt; 0");
    if (n == 0) return 0;
    long a = 0, b = 1;                          // F(i-1), F(i)
    for (int i = 2; i &lt;= n; i++) {
        long c = Math.addExact(a, b);           // throws ArithmeticException instead of wrapping
        a = b;
        b = c;
    }
    return b;                                   // fib(92) works; fib(93) throws "long overflow"
}</code></pre>
<p>Use <code>BigInteger</code> if you really need F(1000).</p>
<div class="callout"><span class="callout-title">Worked example: counting calls</span>
<div class="table-scroll"><table><thead><tr><th scope="col">n</th><th scope="col">Naive calls</th><th scope="col">Memoized calls</th></tr></thead>
<tbody><tr><td>10</td><td>177</td><td>19</td></tr><tr><td>20</td><td>21,891</td><td>39</td></tr><tr><td>30</td><td>2,692,537</td><td>59</td></tr><tr><td>40</td><td>331,160,281</td><td>79</td></tr></tbody></table></div>
<p>The memoized recursion makes 2n − 1 calls; the naive one makes 2·F(n+1) − 1. Step through the memoized call tree for f(6) below: whole subtrees disappear because the memo answers them.</p></div>`,
      widget: {
        type: 'algoviz', kind: 'tree',
        title: 'Memoized Fibonacci: the call tree for f(6)',
        intro: '<p>Left child = the call f(n−1), right child = f(n−2). Faded nodes are answered from the memo.</p>',
        legend: { active: 'call in progress', done: 'returned', dim: 'memo hit: no further calls' },
        frames: [{"caption":"Call f(6): not in the memo, so compute f(5) + f(4).","root":"c0","nodes":{"c0":{"v":"f(6)"}},"marks":{"c0":"active"},"vars":{"calls":1,"memo":"–"}},{"caption":"Call f(5): not in the memo, so compute f(4) + f(3).","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1"},"c1":{"v":"f(5)"}},"marks":{"c1":"active"},"vars":{"calls":2,"memo":"–"}},{"caption":"Call f(4): not in the memo, so compute f(3) + f(2).","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1"},"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)"}},"marks":{"c2":"active"},"vars":{"calls":3,"memo":"–"}},{"caption":"Call f(3): not in the memo, so compute f(2) + f(1).","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1"},"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)"}},"marks":{"c3":"active"},"vars":{"calls":4,"memo":"–"}},{"caption":"Call f(2): not in the memo, so compute f(1) + f(0).","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1"},"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4"},"c4":{"v":"f(2)"}},"marks":{"c4":"active"},"vars":{"calls":5,"memo":"–"}},{"caption":"f(1) is a base case: return 1.","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1"},"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4"},"c4":{"v":"f(2)","l":"c5"},"c5":{"v":"f(1)","note":"=1"}},"marks":{"c5":"done"},"vars":{"calls":6,"memo":"–"}},{"caption":"f(0) is a base case: return 0.","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1"},"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4"},"c4":{"v":"f(2)","l":"c5","r":"c6"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"}},"marks":{"c6":"done"},"vars":{"calls":7,"memo":"–"}},{"caption":"f(2) = 1 + 0 = 1. Store it in the memo.","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1"},"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"}},"marks":{"c4":"done"},"vars":{"calls":7,"memo":"2:1"}},{"caption":"f(1) is a base case: return 1.","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1"},"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4","r":"c7"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"}},"marks":{"c7":"done"},"vars":{"calls":8,"memo":"2:1"}},{"caption":"f(3) = 1 + 1 = 2. Store it in the memo.","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1"},"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"}},"marks":{"c3":"done"},"vars":{"calls":8,"memo":"2:1 3:2"}},{"caption":"f(2) is already in the memo: return 1 without recursing. This whole subtree is saved.","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1"},"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3","r":"c8"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","note":"memo 1"}},"marks":{"c8":"dim"},"vars":{"calls":9,"memo":"2:1 3:2"}},{"caption":"f(4) = 2 + 1 = 3. Store it in the memo.","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1"},"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","note":"memo 1"}},"marks":{"c2":"done"},"vars":{"calls":9,"memo":"2:1 3:2 4:3"}},{"caption":"f(3) is already in the memo: return 2 without recursing. This whole subtree is saved.","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1"},"c1":{"v":"f(5)","l":"c2","r":"c9"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","note":"memo 1"},"c9":{"v":"f(3)","note":"memo 2"}},"marks":{"c9":"dim"},"vars":{"calls":10,"memo":"2:1 3:2 4:3"}},{"caption":"f(5) = 3 + 2 = 5. Store it in the memo.","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1"},"c1":{"v":"f(5)","l":"c2","r":"c9","note":"=5"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","note":"memo 1"},"c9":{"v":"f(3)","note":"memo 2"}},"marks":{"c1":"done"},"vars":{"calls":10,"memo":"2:1 3:2 4:3 5:5"}},{"caption":"f(4) is already in the memo: return 3 without recursing. This whole subtree is saved.","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1","r":"c10"},"c1":{"v":"f(5)","l":"c2","r":"c9","note":"=5"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","note":"memo 1"},"c9":{"v":"f(3)","note":"memo 2"},"c10":{"v":"f(4)","note":"memo 3"}},"marks":{"c10":"dim"},"vars":{"calls":11,"memo":"2:1 3:2 4:3 5:5"}},{"caption":"f(6) = 5 + 3 = 8. Store it in the memo.","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1","r":"c10","note":"=8"},"c1":{"v":"f(5)","l":"c2","r":"c9","note":"=5"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","note":"memo 1"},"c9":{"v":"f(3)","note":"memo 2"},"c10":{"v":"f(4)","note":"memo 3"}},"marks":{"c0":"done"},"vars":{"calls":11,"memo":"2:1 3:2 4:3 5:5 6:8"}},{"caption":"Done: f(6) = 8 with 11 calls. The naive recursion makes 25 calls for f(6) (and 2,692,537 for f(30)); the memoized one makes 2n − 1 = 11.","root":"c0","nodes":{"c0":{"v":"f(6)","l":"c1","r":"c10","note":"=8"},"c1":{"v":"f(5)","l":"c2","r":"c9","note":"=5"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","note":"memo 1"},"c9":{"v":"f(3)","note":"memo 2"},"c10":{"v":"f(4)","note":"memo 3"}},"marks":{},"vars":{"calls":11}}]
      }
    },
    {
      id: 'knapsack',
      title: '0/1 knapsack: take it or leave it',
      html: `
<p>You have a bag of capacity W and n items, each with a weight w<sub>i</sub> and a value v<sub>i</sub>. Each item is taken once or not at all. Maximise the total value. (A backend version: pick which batch jobs to run in a fixed time window, or which cache entries to keep within a memory budget.)</p>
<p>The choice for item i is "take it" or "leave it". To know whether it fits, the subproblem must also remember how much capacity is left. MIT 6.006 makes exactly this point: "value of items 1..i" alone is not enough information. So:</p>
<p><strong>best(i, c)</strong> = the best value using the first i items with capacity c<br>
= max( best(i−1, c), v<sub>i</sub> + best(i−1, c − w<sub>i</sub>) if w<sub>i</sub> ≤ c ).</p>
<pre><code class="language-java">static int knapsack(int[] w, int[] v, int cap) {
    int[][] dp = new int[w.length + 1][cap + 1];       // dp[0][*] = 0: no items, no value
    for (int i = 1; i &lt;= w.length; i++)
        for (int c = 0; c &lt;= cap; c++) {
            dp[i][c] = dp[i - 1][c];                    // leave item i
            if (w[i - 1] &lt;= c)                          // or take it, if it fits
                dp[i][c] = Math.max(dp[i][c], dp[i - 1][c - w[i - 1]] + v[i - 1]);
        }
    return dp[w.length][cap];
}</code></pre>
<p><strong>Cost: O(n · W).</strong> That looks polynomial but is not quite: W is a <em>number</em> in the input, and it takes only about log W bits to write it down. MIT 6.006 calls this <dfn data-g="pseudo-polynomial">pseudo-polynomial</dfn> time. Double the number of digits in W and the table squares in size. Erickson makes the same point for subset sum: when the target is huge, the table can be slower than plain recursion.</p>
<p><strong>Saving memory.</strong> Row i only reads row i−1, so one array is enough, as long as you iterate capacity <em>downwards</em>. Iterating upwards lets an item be used twice:</p>
<pre><code class="language-java">int[] dp = new int[cap + 1];
for (int i = 0; i &lt; w.length; i++)
    for (int c = cap; c &gt;= w[i]; c--)                 // downwards: dp[c - w[i]] is still the old row
        dp[c] = Math.max(dp[c], dp[c - w[i]] + v[i]);
// One item (w = 2, v = 3), capacity 4: downwards gives 3; an upward loop gives 6 (the item counted twice)</code></pre>
<div class="callout"><span class="callout-title">Worked example: capacity 7</span>
<p>Items (w, v): (1, 1), (3, 4), (4, 5), (5, 7). The best value is <strong>9</strong>, from items (3, 4) and (4, 5), which weigh exactly 7. Taking the most valuable item (5, 7) leaves room only for (1, 1): 8. Both the 2-D and the 1-D versions return 9 on JDK 25.</p></div>`
    },
    {
      id: 'lis-edit',
      title: 'Longest increasing subsequence and edit distance',
      html: `
<p><strong>Longest increasing subsequence (LIS).</strong> Given an array, find the length of the longest subsequence (not necessarily contiguous) whose values strictly increase. Let len[i] be the length of the longest increasing subsequence that <em>ends</em> at index i. It is 1 plus the best len[j] over all earlier j with a[j] &lt; a[i]:</p>
<pre><code class="language-java">static int lis(int[] a) {                          // O(n^2) time, O(n) space
    int[] len = new int[a.length];
    int best = 0;
    for (int i = 0; i &lt; a.length; i++) {
        len[i] = 1;
        for (int j = 0; j &lt; i; j++)
            if (a[j] &lt; a[i]) len[i] = Math.max(len[i], len[j] + 1);
        best = Math.max(best, len[i]);
    }
    return best;
}</code></pre>
<p>Erickson writes the mirror image (the longest subsequence that <em>starts</em> at i) and gets the same O(n²). There is a faster O(n log n) method, patience sorting: deal the numbers into piles, each onto the leftmost pile whose top is ≥ it, found by binary search. The number of piles equals the LIS length (Hammersley's theorem, as presented in Kevin Wayne's slides).</p>
<pre><code class="language-java">static int lisFast(int[] a) {                      // O(n log n)
    int[] tails = new int[a.length];               // tails[k] = smallest tail of an increasing run of length k+1
    int size = 0;
    for (int x : a) {
        int i = Arrays.binarySearch(tails, 0, size, x);
        if (i &lt; 0) i = -(i + 1);                   // insertion point (lesson 4.6)
        tails[i] = x;
        if (i == size) size++;
    }
    return size;
}</code></pre>
<p>For [10, 9, 2, 5, 3, 7, 101, 18] both return <strong>4</strong> (for example 2, 3, 7, 18).</p>
<p><strong>Edit distance.</strong> The minimum number of single-letter insertions, deletions and substitutions that turn one string into another. It powers spell checkers, <code>diff</code>, fuzzy search and DNA comparison. Let d[i][j] be the distance between the first i letters of s and the first j letters of t. The last step is a deletion, an insertion, or a substitution (free if the letters match):</p>
<p>d[i][j] = min( d[i−1][j] + 1, d[i][j−1] + 1, d[i−1][j−1] + (s<sub>i</sub> = t<sub>j</sub> ? 0 : 1) ), with d[i][0] = i and d[0][j] = j.</p>
<p>That is O(m · n) time and space, and two rows are enough if you only need the number (MIT 6.006). Erickson attributes the algorithm most often to Wagner and Fischer, notes that others found it independently, and explains that the distance is also called Levenshtein distance.</p>
<div class="callout"><span class="callout-title">Worked example: kitten → sitting</span>
<p>Substitute k → s, substitute e → i, insert g: distance <strong>3</strong>. The same code gives 4 for FOOD → MONEY and 6 for ALGORITHM → ALTRUISTIC, matching Erickson's examples (JDK 25). Fill the table row by row below.</p></div>`,
      widget: {
        type: 'tableviz',
        title: 'Edit distance table: kitten → sitting',
        intro: '<p>Row labels are letters of "kitten", columns letters of "sitting"; ε is the empty prefix.</p>',
        frames: [{"caption":"Row ε (empty prefix of \"kitten\"): turning the empty string into the first j letters of \"sitting\" costs j insertions.","tables":[{"title":"kitten → sitting","columns":["","ε","s","i","t","t","i","n","g"],"rows":[["ε","0","1","2","3","4","5","6","7"],["k","","","","","","","",""],["i","","","","","","","",""],["t","","","","","","","",""],["t","","","","","","","",""],["e","","","","","","","",""],["n","","","","","","","",""]]}]},{"caption":"Row \"k\" (prefix \"k\"): each cell = min(diagonal + (same letter ? 0 : 1), above + 1 (delete), left + 1 (insert)).","tables":[{"title":"kitten → sitting","columns":["","ε","s","i","t","t","i","n","g"],"rows":[["ε","0","1","2","3","4","5","6","7"],["k","1","1","2","3","4","5","6","7"],["i","","","","","","","",""],["t","","","","","","","",""],["t","","","","","","","",""],["e","","","","","","","",""],["n","","","","","","","",""]],"mark":{}}]},{"caption":"Row \"i\" (prefix \"ki\"): each cell = min(diagonal + (same letter ? 0 : 1), above + 1 (delete), left + 1 (insert)).","tables":[{"title":"kitten → sitting","columns":["","ε","s","i","t","t","i","n","g"],"rows":[["ε","0","1","2","3","4","5","6","7"],["k","1","1","2","3","4","5","6","7"],["i","2","2","1","2","3","4","5","6"],["t","","","","","","","",""],["t","","","","","","","",""],["e","","","","","","","",""],["n","","","","","","","",""]],"mark":{}}]},{"caption":"Row \"t\" (prefix \"kit\"): each cell = min(diagonal + (same letter ? 0 : 1), above + 1 (delete), left + 1 (insert)).","tables":[{"title":"kitten → sitting","columns":["","ε","s","i","t","t","i","n","g"],"rows":[["ε","0","1","2","3","4","5","6","7"],["k","1","1","2","3","4","5","6","7"],["i","2","2","1","2","3","4","5","6"],["t","3","3","2","1","2","3","4","5"],["t","","","","","","","",""],["e","","","","","","","",""],["n","","","","","","","",""]],"mark":{}}]},{"caption":"Row \"t\" (prefix \"kitt\"): each cell = min(diagonal + (same letter ? 0 : 1), above + 1 (delete), left + 1 (insert)).","tables":[{"title":"kitten → sitting","columns":["","ε","s","i","t","t","i","n","g"],"rows":[["ε","0","1","2","3","4","5","6","7"],["k","1","1","2","3","4","5","6","7"],["i","2","2","1","2","3","4","5","6"],["t","3","3","2","1","2","3","4","5"],["t","4","4","3","2","1","2","3","4"],["e","","","","","","","",""],["n","","","","","","","",""]],"mark":{}}]},{"caption":"Row \"e\" (prefix \"kitte\"): each cell = min(diagonal + (same letter ? 0 : 1), above + 1 (delete), left + 1 (insert)).","tables":[{"title":"kitten → sitting","columns":["","ε","s","i","t","t","i","n","g"],"rows":[["ε","0","1","2","3","4","5","6","7"],["k","1","1","2","3","4","5","6","7"],["i","2","2","1","2","3","4","5","6"],["t","3","3","2","1","2","3","4","5"],["t","4","4","3","2","1","2","3","4"],["e","5","5","4","3","2","2","3","4"],["n","","","","","","","",""]],"mark":{}}]},{"caption":"Row \"n\" (prefix \"kitten\"): each cell = min(diagonal + (same letter ? 0 : 1), above + 1 (delete), left + 1 (insert)). Bottom-right cell: distance <strong>3</strong>.","tables":[{"title":"kitten → sitting","columns":["","ε","s","i","t","t","i","n","g"],"rows":[["ε","0","1","2","3","4","5","6","7"],["k","1","1","2","3","4","5","6","7"],["i","2","2","1","2","3","4","5","6"],["t","3","3","2","1","2","3","4","5"],["t","4","4","3","2","1","2","3","4"],["e","5","5","4","3","2","2","3","4"],["n","6","6","5","4","3","3","2","3"]],"mark":{"cells":{"6,8":"match"}}}]}]
      }
    },
    {
      id: 'egg-drop',
      title: 'Egg drop: from exponential to instant',
      html: `
<p>You have e identical eggs and a building with f floors. There is an unknown threshold floor: eggs dropped from it or above break, eggs dropped below it survive. What is the minimum number of drops that finds the threshold in the <em>worst</em> case?</p>
<p><strong>The minimax recurrence.</strong> Drop from floor x. If the egg breaks, the answer is below x: e − 1 eggs and x − 1 floors. If it survives: e eggs and f − x floors. An adversary picks the worse outcome; you pick the best x:</p>
<p>D(e, f) = 1 + min over 1 ≤ x ≤ f of max( D(e−1, x−1), D(e, f−x) ), with D(1, f) = f and D(e, 0) = 0.</p>
<p>The notes (Code p.31) code exactly this recurrence, with no memo. It returns the right answer, 4, for 2 eggs and 10 floors. But it recomputes the same (e, f) pairs again and again:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Floors (2 eggs)</th><th scope="col">Answer</th><th scope="col">Calls made by the notes' code (JDK 25)</th></tr></thead>
<tbody><tr><td>10</td><td>4</td><td>1,535</td></tr><tr><td>20</td><td>6</td><td>1,572,863</td></tr><tr><td>25</td><td>7</td><td>50,331,647</td></tr><tr><td>100</td><td>14</td><td>not feasible</td></tr></tbody></table></div>
<p>The notes' image derives the 100-floor answer by hand: x(x+1)/2 ≥ 100 gives x = 14. The code beside it could never compute it.</p>
<p><strong>Fix 1: a table.</strong> There are only e · f distinct (e, f) pairs, and each takes O(f) work to minimise over x, so the DP is <strong>O(e · f²)</strong>. It gives 14 for (2, 100) and 9 for (3, 100); (2, 10,000) took about 250 ms on our machine.</p>
<p><strong>Fix 2: flip the question.</strong> Instead of "how many drops for f floors?", ask "how many floors can t drops and e eggs cover?" Drop once: if it breaks, t − 1 drops and e − 1 eggs cover the floors below; if not, t − 1 drops and e eggs cover the floors above; plus the floor you tried:</p>
<p>F(t, e) = F(t−1, e−1) + F(t−1, e) + 1, with F(0, e) = F(t, 0) = 0.</p>
<p>Increase t until F(t, e) ≥ f. That needs only O(e · answer) steps: 2 eggs and a million floors needs 1,414 drops, computed instantly. This F also equals a sum of binomial coefficients, C(t,1) + … + C(t,e), which a 2026 preprint uses with binary search for an O(e log f) algorithm <span class="uncertain">(not peer-reviewed; the binomial formula itself was re-checked by arithmetic)</span>.</p>
<div class="callout"><span class="callout-title">Worked example: 2 and 3 eggs, 100 floors</span>
<p>F(t, 2) = t + t(t−1)/2: t = 13 covers 91 floors, t = 14 covers 105 ≥ 100, so <strong>14 drops</strong>. The strategy: drop the first egg from floors 14, 27, 39, 50, 60, 69, 77, 84, 90, 95, 99, 100 (each gap one smaller), then walk up with the second egg. This matches the notes' image.
For 3 eggs, F(8, 3) = 92 &lt; 100 and F(9, 3) = 129, so <strong>9 drops</strong>. Step through the table below.</p></div>`,
      widgets: [
        {
          type: 'tableviz',
          title: 'Egg drop: floors covered by t drops and e eggs',
          intro: '<p>Each row is computed from the row above: F(t, e) = F(t−1, e−1) + F(t−1, e) + 1.</p>',
          frames: [{"caption":"F(t, e) = the most floors you can fully test with t drops and e eggs. Drop one egg: if it breaks, e − 1 eggs and t − 1 drops cover the floors below (F(t−1, e−1)); if not, F(t−1, e) floors above; plus the floor you tried. Target: 100 floors.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[]}]},{"caption":"t = 1: F(1,1) = 1, F(1,2) = 1, F(1,3) = 1.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[["1","1","1","1"]],"mark":{"rows":{"0":"add"},"cells":{}}}]},{"caption":"t = 2: F(2,1) = 2, F(2,2) = 3, F(2,3) = 3.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[["1","1","1","1"],["2","2","3","3"]],"mark":{"rows":{"1":"add"},"cells":{}}}]},{"caption":"t = 3: F(3,1) = 3, F(3,2) = 6, F(3,3) = 7.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[["1","1","1","1"],["2","2","3","3"],["3","3","6","7"]],"mark":{"rows":{"2":"add"},"cells":{}}}]},{"caption":"t = 4: F(4,1) = 4, F(4,2) = 10, F(4,3) = 14.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[["1","1","1","1"],["2","2","3","3"],["3","3","6","7"],["4","4","10","14"]],"mark":{"rows":{"3":"add"},"cells":{}}}]},{"caption":"t = 5: F(5,1) = 5, F(5,2) = 15, F(5,3) = 25.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[["1","1","1","1"],["2","2","3","3"],["3","3","6","7"],["4","4","10","14"],["5","5","15","25"]],"mark":{"rows":{"4":"add"},"cells":{}}}]},{"caption":"t = 6: F(6,1) = 6, F(6,2) = 21, F(6,3) = 41.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[["1","1","1","1"],["2","2","3","3"],["3","3","6","7"],["4","4","10","14"],["5","5","15","25"],["6","6","21","41"]],"mark":{"rows":{"5":"add"},"cells":{}}}]},{"caption":"t = 7: F(7,1) = 7, F(7,2) = 28, F(7,3) = 63.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[["1","1","1","1"],["2","2","3","3"],["3","3","6","7"],["4","4","10","14"],["5","5","15","25"],["6","6","21","41"],["7","7","28","63"]],"mark":{"rows":{"6":"add"},"cells":{}}}]},{"caption":"t = 8: F(8,1) = 8, F(8,2) = 36, F(8,3) = 92.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[["1","1","1","1"],["2","2","3","3"],["3","3","6","7"],["4","4","10","14"],["5","5","15","25"],["6","6","21","41"],["7","7","28","63"],["8","8","36","92"]],"mark":{"rows":{"7":"add"},"cells":{}}}]},{"caption":"t = 9: F(9,1) = 9, F(9,2) = 45, F(9,3) = 129. First time 3 eggs cover 100 floors: the answer is 9 drops.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[["1","1","1","1"],["2","2","3","3"],["3","3","6","7"],["4","4","10","14"],["5","5","15","25"],["6","6","21","41"],["7","7","28","63"],["8","8","36","92"],["9","9","45","129"]],"mark":{"rows":{"8":"match"},"cells":{"8,3":"match"}}}]},{"caption":"t = 10: F(10,1) = 10, F(10,2) = 55, F(10,3) = 175.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[["1","1","1","1"],["2","2","3","3"],["3","3","6","7"],["4","4","10","14"],["5","5","15","25"],["6","6","21","41"],["7","7","28","63"],["8","8","36","92"],["9","9","45","129"],["10","10","55","175"]],"mark":{"rows":{"9":"add"},"cells":{"8,3":"match"}}}]},{"caption":"t = 11: F(11,1) = 11, F(11,2) = 66, F(11,3) = 231.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[["1","1","1","1"],["2","2","3","3"],["3","3","6","7"],["4","4","10","14"],["5","5","15","25"],["6","6","21","41"],["7","7","28","63"],["8","8","36","92"],["9","9","45","129"],["10","10","55","175"],["11","11","66","231"]],"mark":{"rows":{"10":"add"},"cells":{"8,3":"match"}}}]},{"caption":"t = 12: F(12,1) = 12, F(12,2) = 78, F(12,3) = 298.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[["1","1","1","1"],["2","2","3","3"],["3","3","6","7"],["4","4","10","14"],["5","5","15","25"],["6","6","21","41"],["7","7","28","63"],["8","8","36","92"],["9","9","45","129"],["10","10","55","175"],["11","11","66","231"],["12","12","78","298"]],"mark":{"rows":{"11":"add"},"cells":{"8,3":"match"}}}]},{"caption":"t = 13: F(13,1) = 13, F(13,2) = 91, F(13,3) = 377.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[["1","1","1","1"],["2","2","3","3"],["3","3","6","7"],["4","4","10","14"],["5","5","15","25"],["6","6","21","41"],["7","7","28","63"],["8","8","36","92"],["9","9","45","129"],["10","10","55","175"],["11","11","66","231"],["12","12","78","298"],["13","13","91","377"]],"mark":{"rows":{"12":"add"},"cells":{"8,3":"match"}}}]},{"caption":"t = 14: F(14,1) = 14, F(14,2) = 105, F(14,3) = 469. First time 2 eggs cover 100 floors: the answer is 14 drops.","tables":[{"title":"F(t, e)","columns":["drops t","e = 1","e = 2","e = 3"],"rows":[["1","1","1","1"],["2","2","3","3"],["3","3","6","7"],["4","4","10","14"],["5","5","15","25"],["6","6","21","41"],["7","7","28","63"],["8","8","36","92"],["9","9","45","129"],["10","10","55","175"],["11","11","66","231"],["12","12","78","298"],["13","13","91","377"],["14","14","105","469"]],"mark":{"rows":{"13":"match"},"cells":{"8,3":"match","13,2":"match"}}}]}]
        },
        {
          type: 'calc',
          title: 'Egg drop: answer and the cost of each method',
          intro: '<p>Computes the answer with the capacity recurrence, and counts the calls the notes\' recursion would make.</p>',
          inputs: [
            { id: 'e', label: 'Eggs', value: 2, min: 1, max: 20, step: 1 },
            { id: 'f', label: 'Floors', value: 100, min: 1, max: 1000000, step: 1 }
          ],
          compute: function (v) {
            var e = Math.max(1, Math.min(20, Math.floor(v.e) || 1)), f = Math.max(1, Math.min(1000000, Math.floor(v.f) || 1));
            var F = [], t = 0, i;
            for (i = 0; i <= e; i++) F.push(0);
            while (F[e] < f) { t++; for (i = e; i >= 1; i--) F[i] = F[i - 1] + F[i] + 1; }
            var calls = null;
            if (f <= 400) {
              var c = [], ee, ff, x, s;
              for (ee = 0; ee <= e; ee++) { c.push([]); for (ff = 0; ff <= f; ff++) c[ee].push(0); }
              for (ee = 1; ee <= e; ee++) for (ff = 0; ff <= f; ff++) {
                if (ff <= 1 || ee === 1) { c[ee][ff] = 1; continue; }
                s = 1; for (x = 1; x <= ff; x++) s += c[ee - 1][x - 1] + c[ee][ff - x]; c[ee][ff] = s;
              }
              calls = c[e][f];
            }
            var callText = calls === null ? 'too many to count here' : (calls > 1e15 ? '≈ ' + calls.toExponential(2) : calls);
            return { rows: [
              { label: 'Minimum worst-case drops', value: t, emph: true },
              { label: 'Calls made by the naive recursion (notes)', value: callText },
              { label: 'DP table work (e · f²)', value: e * f * f },
              { label: 'Capacity recurrence steps (e · drops)', value: e * t }
            ], explain: '<p>The naive count follows the notes\' code exactly; for 2 eggs and 10 floors it is 1,535, as measured on JDK 25.</p>' };
          }
        }
      ]
    },
    {
      id: 'wrap-up',
      title: 'Mistakes, deeper topics and interviews',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes, collected</span><ul>
<li><strong>Shipping the exponential recursion</strong> because it passed on a small input (the notes' egg drop: fine at 10 floors, 50 million calls at 25).</li>
<li><strong>Off-by-one between floors and thresholds</strong>, or returning the floor number instead of the number of drops.</li>
<li><strong>Silent overflow</strong>: <code>long</code> Fibonacci wraps after F(92); an <code>int</code> factorial is already wrong at 13! (lesson 4.19). Use <code>Math.addExact</code>/<code>multiplyExact</code> or <code>BigInteger</code>.</li>
<li><strong>A shared, public, static, mutable memo</strong>, as in the notes. Keep the cache local to one computation, or make it thread-safe and bounded.</li>
<li><strong>Deep memoized recursion</strong> on large inputs: <code>StackOverflowError</code>. Tabulate instead.</li>
<li><strong>Iterating the 1-D knapsack array upwards</strong>, which silently reuses items.</li>
<li>A subproblem that forgets needed state (knapsack without "capacity left"), which gives wrong answers, not just slow ones.</li></ul></aside>
<details class="deeper"><summary>🔬 Go deeper: memo or table in Java, rebuilding the answer, other DP shapes</summary><div>
<p><strong>Memo or table for 10<sup>6</sup> states?</strong> In Java, prefer a table of primitives: a <code>HashMap&lt;Integer, Long&gt;</code> memo boxes every key and value and adds per-entry objects, and the recursion depth can exceed the thread stack. Memoization wins when only a small, hard-to-predict fraction of states is reachable (Erickson's subset-sum remark: a full table can waste work).</p>
<p><strong>Rebuilding the solution.</strong> The tables above give a number. To recover <em>which</em> items, letters or floors, keep a parent choice per cell (MIT 6.006 calls them parent pointers) or walk back through the table comparing neighbours.</p>
<p><strong>Other shapes.</strong> DP over intervals (matrix-chain parenthesization, MIT 6.006), over trees (combine children's answers in a post-order traversal, lesson 4.7), over subsets with bitmasks (lesson 4.18), and over DAGs: shortest paths in a DAG (lesson 4.15) are DP, and Floyd-Warshall is DP over "allowed intermediate vertices".</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Derive egg drop for 3 eggs and 100 floors." Flip the question: F(t, 3) = C(t,1) + C(t,2) + C(t,3). F(8, 3) = 8 + 28 + 56 = 92 &lt; 100, F(9, 3) = 9 + 36 + 84 = 129, so 9 drops.</li>
<li>"Memo or tabulation for a 10<sup>6</sup>-state problem in Java?" Tabulation with primitive arrays: no stack depth risk, no boxing. Mention that you can often keep just the last row or two.</li>
<li>"Is knapsack polynomial?" O(n · W) is pseudo-polynomial: polynomial in the value of W, exponential in its number of bits.</li>
<li>Talk through the recipe out loud: subproblem, choice, recurrence, order, answer, then time = subproblems × work per subproblem.</li></ul></aside>`
    }
  ],
  takeaways: [
    'DP = optimal substructure + overlapping subproblems. Solve each subproblem once and store it.',
    'Memoization keeps the recursion and caches results; tabulation fills a table bottom-up and avoids deep recursion and boxing.',
    'Time = number of subproblems × work per subproblem: knapsack O(n·W) (pseudo-polynomial), LIS O(n²) or O(n log n), edit distance O(m·n).',
    'Space can often shrink to one or two rows; for 0/1 knapsack in one row, iterate capacity downwards.',
    'Egg drop: the notes\' recursion is exponential (50,331,647 calls at 25 floors). The table is O(e·f²); the capacity form F(t,e) = F(t−1,e−1) + F(t−1,e) + 1 answers instantly (2 eggs, 100 floors → 14).'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Which pair of properties tells you dynamic programming applies?',
      choices: ['Optimal substructure and overlapping subproblems', 'Sorted input and a greedy choice', 'A graph with no cycles and unit weights', 'Immutable data and pure functions'], answer: 0,
      explain: '<p>Optimal substructure lets you build the answer from subanswers; overlapping subproblems mean caching saves work. Without overlap, plain divide and conquer is enough.</p>' },
    { id: 'q2', type: 'mcq', prompt: 'The notes\' memoized <code>fibonacci(93)</code> runs on JDK 25. What happens?',
      choices: ['It returns a negative number: <code>long</code> overflow, silently', 'It throws <code>ArithmeticException</code>', 'It returns the correct value', 'It throws <code>StackOverflowError</code>'], answer: 0,
      explain: '<p>F(93) does not fit in a <code>long</code>, and <code>+</code> wraps silently: −6246583658587674878. <code>Math.addExact</code> would throw instead.</p>' },
    { id: 'q3', type: 'fill', prompt: '0/1 knapsack, capacity 7, items (weight, value): (1,1), (3,4), (4,5), (5,7). What is the maximum total value?',
      answer: '9', accept: ['nine'],
      explain: '<p>Items (3,4) and (4,5) weigh exactly 7 and are worth 9. Grabbing (5,7) first leaves room only for (1,1): 8.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'What is the length of the longest strictly increasing subsequence of [10, 9, 2, 5, 3, 7, 101, 18]?',
      choices: ['4', '3', '5', '6'], answer: 0,
      explain: '<p>For example 2, 3, 7, 18 (or 2, 5, 7, 101). Both the O(n²) DP and patience sorting return 4.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'What is the edit distance from "kitten" to "sitting" (insert, delete, substitute, each cost 1)?',
      choices: ['3', '2', '4', '7'], answer: 0,
      explain: '<p>k→s, e→i, then insert g. The table\'s bottom-right cell is 3.</p>' },
    { id: 'q6', type: 'tf', prompt: 'An O(n · W) knapsack algorithm runs in polynomial time in the size of the input.', answer: false,
      explain: '<p>False. W needs only about log W bits, so n · W is exponential in the input size. It is pseudo-polynomial (MIT 6.006).</p>' },
    { id: 'q7', type: 'scenario', stem: '<p>A pricing engine computes the best bundle discount with a recursive function. It was fine in testing with 10 products. In production, with 30 products, a request takes minutes, and a profiler shows millions of calls with the same arguments.</p>',
      prompt: 'What is the most effective fix?',
      choices: ['Memoize on the function\'s arguments, or rewrite it as a table filled bottom-up', 'Run the recursion on a bigger thread pool', 'Increase <code>-Xss</code> so deeper recursion fits', 'Cache the final HTTP response for one minute'], answer: 0,
      explain: '<p>Repeated arguments mean overlapping subproblems; caching turns exponential work into (subproblems × work each). Threads and a larger stack do not reduce the work. Response caching hides the problem only for repeated identical requests.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'With 2 eggs and 100 floors, what is the minimum number of drops in the worst case?',
      choices: ['14', '10', '13', '50'], answer: 0,
      explain: '<p>t + t(t−1)/2 ≥ 100 first holds at t = 14 (105 floors); t = 13 covers only 91.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'You compress 0/1 knapsack to a single array <code>dp[c]</code>. In which direction must the capacity loop run?',
      choices: ['From capacity down to the item\'s weight', 'From the item\'s weight up to capacity', 'Either direction gives the same answer', 'It must alternate between items'], answer: 0,
      explain: '<p>Downwards, <code>dp[c − w]</code> still holds the previous item\'s row. Upwards it may already include the current item, so the item is counted twice: one item (w = 2, v = 3) with capacity 4 gives 6 instead of 3.</p>' },
    { id: 'q10', type: 'tf', prompt: 'The notes\' egg-drop recursion gives wrong answers.', answer: false,
      explain: '<p>False. Its answers are right (4 for 2 eggs and 10 floors); it is just exponential: 50,331,647 calls for 25 floors. Correct but unusable is still a bug in production.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Memoization vs tabulation?', back: 'Memoization: top-down recursion plus a cache. Tabulation: bottom-up loops filling a table in dependency order (no recursion depth, easy to shrink memory).' },
    { id: 'f2', front: 'DP running time formula?', back: 'Number of distinct subproblems × time per subproblem (not counting recursive calls).' },
    { id: 'f3', front: '0/1 knapsack recurrence?', back: 'best(i, c) = max(best(i−1, c), v_i + best(i−1, c − w_i) if w_i ≤ c). O(n·W), pseudo-polynomial.' },
    { id: 'f4', front: 'LIS: two algorithms?', back: 'O(n²): len[i] = 1 + max len[j] for j &lt; i with a[j] &lt; a[i]. O(n log n): patience sorting with binary search on pile tops.' },
    { id: 'f5', front: 'Edit distance recurrence?', back: 'd[i][j] = min(d[i−1][j]+1, d[i][j−1]+1, d[i−1][j−1] + (same ? 0 : 1)); d[i][0] = i, d[0][j] = j. O(m·n).' },
    { id: 'f6', front: 'Egg drop minimax recurrence?', back: 'D(e, f) = 1 + min over x of max(D(e−1, x−1), D(e, f−x)). Table: O(e·f²).' },
    { id: 'f7', front: 'Egg drop capacity form?', back: 'F(t, e) = F(t−1, e−1) + F(t−1, e) + 1 = C(t,1)+…+C(t,e). Smallest t with F(t, e) ≥ f.' },
    { id: 'f8', front: 'Why does Fibonacci in a long fail at n = 93?', back: 'F(93) exceeds Long.MAX_VALUE; + wraps silently. Use Math.addExact to fail loudly, or BigInteger.' },
    { id: 'f9', front: 'Pseudo-polynomial?', back: 'Polynomial in the numeric value of an input (like W), but exponential in its number of bits. Knapsack O(n·W) and subset sum O(n·T).' },
    { id: 'f10', front: '1-D knapsack loop direction?', back: 'Capacity from high to low, so each item is used at most once.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Knapsack.</strong> Solve 0/1 knapsack for items (1,1), (3,4), (4,5), (5,7) and capacity 7, first with a 2-D table, then with one array. Which items are chosen?</p>',
      solution: '<p>Value <strong>9</strong>, items (3,4) and (4,5). To recover them, walk back from dp[4][7]: if dp[i][c] ≠ dp[i−1][c], item i was taken, so subtract its weight. Both versions return 9 on JDK 25.</p>' },
    { id: 'e2',
      prompt: '<p><strong>LIS and edit distance.</strong> (a) LIS of [10, 9, 2, 5, 3, 7, 101, 18]. (b) Edit distance "kitten" → "sitting". Give the complexity of each method you use.</p>',
      solution: '<p>(a) <strong>4</strong>: O(n²) DP, or O(n log n) patience sorting. (b) <strong>3</strong>: O(m·n) time, O(min(m, n)) space with two rows. Checked on JDK 25.</p>' },
    { id: 'e3',
      prompt: '<p><strong>Fix the notes\' egg drop.</strong> Rewrite <code>eggDrop(e, f)</code> so that 2 eggs and 1,000,000 floors answer instantly. Then state the first three floors from which you drop the first egg for 100 floors.</p>',
      hint: '<p>Count floors covered by t drops instead of drops needed for f floors.</p>',
      solution: '<p>Keep an array F[0..e]; for t = 1, 2, …: for e down to 1, F[e] = F[e−1] + F[e] + 1; stop when F[e] ≥ f and return t. For 2 eggs and 1,000,000 floors it returns <strong>1,414</strong> (JDK 25). For 100 floors t = 14 and the first egg goes from floors 14, 27, 39 (then 50, 60, 69, …).</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '1', note: 'memoized Fibonacci: correct but overflows after F(92), no negative-input guard, shared static cache' },
    { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '31–32', note: 'egg drop: correct answers but exponential recursion; the image\'s 2-egg/100-floor derivation is correct' },
    { kind: 'web', title: 'J. Erickson, Algorithms, ch. 3 "Dynamic Programming" (memoization, LIS, edit distance, subset sum)', publisher: 'University of Illinois', url: 'https://jeffe.cs.illinois.edu/teaching/algorithms/book/03-dynprog.pdf', retrieved: '2026-12-07' },
    { kind: 'web', title: 'MIT 6.006 Fall 2011, Lecture 21: Dynamic Programming III (edit distance, knapsack, pseudopolynomial time)', publisher: 'MIT OpenCourseWare', url: 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/3484e876d81aba07911a1109f5b5e81e_MIT6_006F11_lec21.pdf', retrieved: '2026-12-07' },
    { kind: 'web', title: 'K. Wayne, Longest Increasing Subsequence (patience sorting, O(n log n)) slides', publisher: 'Princeton University', url: 'https://www.cs.princeton.edu/~wayne/kleinberg-tardos/pdf/LongestIncreasingSubsequence.pdf', retrieved: '2026-12-07' },
    { kind: 'web', title: 'K. Papadopoulos, "An O(log N) Time Algorithm for the Generalized Egg Dropping Problem", arXiv:2602.22870v2 (preprint)', publisher: 'arXiv', url: 'https://arxiv.org/html/2602.22870v2', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Math (Java SE 25 API): addExact', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Math.html', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Fibonacci values, overflow and StackOverflowError cases, naive vs memo call counts, the notes\' egg-drop answers and call counts, DP and capacity egg-drop answers, the first-egg floors, knapsack (2-D, 1-D, wrong direction), LIS and edit distances were run in DP.java on Eclipse Temurin 25.0.5.1 on 2026-12-07.' }
  ]
});
