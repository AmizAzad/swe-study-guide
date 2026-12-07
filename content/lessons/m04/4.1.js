/* Lesson 4.1 — Complexity analysis: Big-O/Θ/Ω, amortized cost, space, recursion trees.
   Facts: algs4 §1.4, MIT 6.006 (Spring 2020) lectures 1–2, J. Erickson's notes on amortized analysis and
   recursion trees, OpenJDK ArrayList.java (jdk-25-ga). Every count below comes from Verify41.java or
   trace-fib.js, run on Temurin 25.0.5.1 / Node 22 on 2026-12-07. AlgoViz frames are generated, not hand-written. */
LP.registerLesson({
  id: '4.1',
  title: 'Complexity analysis: Big-O, amortized cost, space and recursion trees',
  objectives: [
    'Classify a code fragment by its growth rate by counting how often its innermost statement runs.',
    'Tell O, Θ and Ω apart, and say whether a bound is worst case, expected or amortized.',
    'Explain why an <code>ArrayList</code> append is amortized O(1) and still matters for tail latency.',
    'Solve a divide-and-conquer recurrence by drawing its recursion tree.',
    'Count space honestly, including the call stack used by recursion.'
  ],
  sections: [
    {
      id: 'why',
      title: 'Counting steps, not seconds',
      html: `
<p>A stopwatch tells you how long one run took on one machine. It does not tell you what happens when the input is ten or a thousand times bigger.
Complexity analysis answers that second question. We count the basic steps a program takes as a function of the input size <em>n</em>, and then keep only the part that dominates when <em>n</em> gets large.</p>
<p>Think of two delivery plans. Plan A drives to each house and back to the depot (cost grows with the number of houses). Plan B also phones every other house from each house (cost grows with the <em>square</em> of the number of houses).
For 5 houses you might not notice. For 5,000 houses, Plan B is a thousand times worse, and no faster van will save it.</p>
<p>Three notations describe growth. All three ignore constant factors and lower-order terms:</p>
<ul>
<li><dfn data-g="big-o">Big-O</dfn>, written O(f(n)): an <strong>upper bound</strong>. The cost grows no faster than f(n), up to a constant factor, for large n.</li>
<li><dfn data-g="big-omega">Big-Omega</dfn>, written Ω(f(n)): a <strong>lower bound</strong>. The cost grows at least as fast as f(n).</li>
<li><dfn data-g="big-theta">Big-Theta</dfn>, written Θ(f(n)): a <strong>tight bound</strong>. Both O and Ω hold, so the growth is exactly f(n) up to constants.</li>
</ul>
<p>Because O is only an upper bound, a linear algorithm is also O(n²), which is true but unhelpful. When engineers say "this is O(n)", they usually mean Θ(n). In an interview, say which one you mean.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>A bound is a statement about <em>some</em> case. Always say which: <strong>worst case</strong> (any input), <strong>expected</strong> (averaged over random choices or random-looking inputs, like hashing), or <strong>amortized</strong> (averaged over a sequence of operations, with no randomness at all).
"HashMap get is O(1)" really means O(1) <em>expected</em>, and only when the hash codes spread keys well (lesson 3.3).</p></aside>`
    },
    {
      id: 'reading-code',
      title: 'Reading growth straight from code',
      html: `
<p>For loops, count how many times the innermost statement runs. Here are the patterns you will meet again and again. Each count is for n = 1,000 and was produced by running the loops.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Fragment</th><th scope="col">Runs (n = 1,000)</th><th scope="col">Growth</th></tr></thead><tbody>
<tr><td><code>for (i = 0; i &lt; n; i++)</code></td><td>1,000</td><td>Θ(n)</td></tr>
<tr><td><code>for (i = 0; i &lt; n; i++) for (j = 0; j &lt; n; j++)</code></td><td>1,000,000</td><td>Θ(n²)</td></tr>
<tr><td><code>for (i = 0; i &lt; n; i++) for (j = i; j &lt; n; j++)</code></td><td>500,500 = n(n+1)/2</td><td>Θ(n²): half of n² is still n²</td></tr>
<tr><td><code>for (i = n; i &gt; 0; i /= 2)</code></td><td>10</td><td>Θ(log n)</td></tr>
<tr><td><code>for (i = 0; i &lt; n; i++) for (j = 1; j &lt; n; j *= 2)</code></td><td>10,000</td><td>Θ(n log n)</td></tr>
<tr><td><code>for (i = 1; i &lt; n; i *= 2) for (j = 0; j &lt; i; j++)</code></td><td>1,023 = 1 + 2 + … + 512</td><td>Θ(n): a geometric sum</td></tr>
</tbody></table></div>
<p>The last row surprises people. It has two nested loops, but the inner loop's length doubles each time, so the total is less than 2n. <strong>Nested loops do not automatically mean n².</strong> Count.</p>
<div class="callout"><span class="callout-title">Worked example: is an O(n²) loop fine for a million rows?</span>
<p>n = 1,000,000. An n log n algorithm does about 1.99 × 10⁷ basic steps; an n² algorithm does 10¹².
Suppose, as a round number for illustration, that the machine does 10⁸ simple steps per second <span class="uncertain">(a rule-of-thumb assumption, not a measurement)</span>.
Then n log n takes about 0.2 s and n² takes about 10,000 s, which is 2.8 hours. Constants and caches can move these numbers a lot. They cannot close a gap of five orders of magnitude.
Try other sizes below.</p></div>`,
      widget: {
        type: 'calc',
        title: 'Growth explorer',
        intro: '<p>Enter an input size and an assumed number of simple steps per second. Each row shows how long that growth rate would take. Anything over one second is flagged. The step rate is your assumption; measure real code (lesson 5.8).</p>',
        inputs: [
          { id: 'n', label: 'Input size n', value: 1000000, min: 1, max: 1000000000000, step: 1 },
          { id: 'rate', label: 'Simple steps per second', value: 100000000, min: 1, step: 1, help: '10⁸ is a common rough guess' }
        ],
        compute: function (v) {
          var n = v.n, r = v.rate, lg = Math.log(n) / Math.LN2;
          function t(ops) {
            if (!isFinite(ops)) return 'more than 10³⁰⁸ steps: never finishes';
            var s = ops / r, u;
            if (s < 1e-3) u = (s * 1e6).toPrecision(3) + ' µs';
            else if (s < 1) u = (s * 1e3).toPrecision(3) + ' ms';
            else if (s < 120) u = s.toPrecision(3) + ' s';
            else if (s < 7200) u = (s / 60).toPrecision(3) + ' min';
            else if (s < 172800) u = (s / 3600).toPrecision(3) + ' h';
            else if (s < 3.15e7 * 2) u = (s / 86400).toPrecision(3) + ' days';
            else u = (s / 3.156e7).toPrecision(3) + ' years';
            return ops.toPrecision(3) + ' steps → ' + u + (s > 1 ? '  ⚠ over 1 s' : '');
          }
          var rows = [
            { label: 'log₂ n', value: t(Math.max(lg, 1)) },
            { label: 'n', value: t(n) },
            { label: 'n log₂ n', value: t(n * Math.max(lg, 1)), emph: true },
            { label: 'n²', value: t(n * n), emph: true },
            { label: 'n³', value: t(n * n * n) },
            { label: '2ⁿ', value: t(Math.pow(2, n)) }
          ];
          return { rows: rows, explain: '<p>Working: log₂ ' + n.toLocaleString('en-US') + ' ≈ ' + lg.toFixed(2) + '. Time = steps ÷ ' + r.toLocaleString('en-US') + ' steps/s. Constants are ignored, so treat each row as an order of magnitude.</p>' };
        }
      }
    },
    {
      id: 'amortized',
      title: 'Amortized cost: why ArrayList.add is O(1) anyway',
      html: `
<p>An <code>ArrayList</code> keeps its elements in an array. When the array is full, <code>add</code> allocates a bigger one and copies everything across. That one call costs O(n). So how can <code>add</code> be "O(1)"?</p>
<p>The answer is <dfn data-g="amortized-cost">amortized cost</dfn>: the worst-case total cost of a <em>sequence</em> of operations, divided by the number of operations.
No randomness is involved. The guarantee holds for every sequence, which makes it different from an average over random inputs.
Princeton's algs4 text states it for resizing arrays: starting from empty, any sequence of N operations takes time proportional to N.</p>
<div class="callout"><span class="callout-title">Worked example: 50 appends to <code>new ArrayList&lt;&gt;()</code></span>
<p>Reading the real backing array (via reflection) on JDK 25 while adding 50 elements gives these capacities. In the OpenJDK source the no-argument constructor allocates nothing until the first add, and the growth rule is <code>old + (old &gt;&gt; 1)</code>, about 1.5×.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Add #</th><th scope="col">Capacity before → after</th><th scope="col">Elements copied</th></tr></thead><tbody>
<tr><td>1</td><td>0 → 10</td><td>0</td></tr><tr><td>11</td><td>10 → 15</td><td>10</td></tr><tr><td>16</td><td>15 → 22</td><td>15</td></tr>
<tr><td>23</td><td>22 → 33</td><td>22</td></tr><tr><td>34</td><td>33 → 49</td><td>33</td></tr><tr><td>50</td><td>49 → 73</td><td>49</td></tr></tbody></table></div>
<p>Copies: 10 + 15 + 22 + 33 + 49 = <strong>129</strong>. Add the 50 writes and the list did 179 element moves, about <strong>3.6 per add</strong>. That stays a small constant however far you go, because each copy is a fixed fraction bigger than the last, so the copies form a geometric series dominated by the final one.</p></div>
<p>There are three standard ways to prove an amortized bound (Erickson's lecture notes cover all three):</p>
<ol>
<li><strong>Aggregate (summation) method.</strong> Add up the worst-case cost of the whole sequence and divide by its length, as we just did.</li>
<li><strong>Accounting (taxation) method.</strong> Overcharge cheap operations and save the surplus as credit. For a doubling array, charge each append 3 units: 1 pays for its own write and 2 are saved. When an array of capacity m fills and doubles, the m/2 elements added since the last resize have saved m units, exactly enough to copy all m elements.</li>
<li><strong>Potential method.</strong> Define a potential Φ for the whole data structure, starting at 0 and never negative. An operation's amortized cost is its actual cost plus the change in Φ. Cheap operations raise Φ a little; expensive ones spend it.</li>
</ol>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: "amortized O(1)" means "never slow"</span>
<p>Amortized O(1) bounds the <em>total</em>, not each call. In a run of 1,000,000 appends to a default ArrayList, one single <code>add</code> copies 810,325 elements (the resize from 810,325 to 1,215,487 slots). If a request's latency budget is tight, that one call can land in your p99.
Pre-size with <code>new ArrayList&lt;&gt;(expected)</code> when you know the size, or use a structure that never copies everything at once.</p></aside>`
    },
    {
      id: 'recursion-trees',
      title: 'Recurrences and recursion trees',
      html: `
<p>A recursive algorithm's cost is a <dfn data-g="recurrence">recurrence</dfn>: the cost for size n written in terms of the cost for smaller sizes. Merge sort splits the array in half, sorts both halves, and merges them in linear time:
<strong>T(n) = 2T(n/2) + n</strong>.</p>
<p>A <dfn data-g="recursion-tree">recursion tree</dfn> solves this by drawing one node per recursive call, labelled with the work that call does itself (not counting its children). The total cost is the sum of all labels. Sum level by level:</p>
<ul>
<li>Level 0: one call on n elements does n work.</li>
<li>Level 1: two calls on n/2 each, total n.</li>
<li>Every level totals n, and there are lg n levels before the pieces reach size 1.</li>
</ul>
<p>So T(n) = n lg n. Erickson's notes name three shapes: if the level sums <strong>shrink</strong> geometrically, the root dominates (T = Θ(f(n))); if they are <strong>equal</strong>, multiply by the number of levels (merge sort); if they <strong>grow</strong>, the leaves dominate.</p>
<div class="callout"><span class="callout-title">Worked example: merge sort on 8 elements, and naive Fibonacci</span>
<p>Sorting [8, 3, 5, 1, 7, 2, 6, 4] with merge sort and counting the elements written by merges at each depth gives 8, 8 and 8: <strong>3 levels × 8 = 24</strong>, which is n lg n for n = 8.</p>
<p>Naive <code>fib(n) = fib(n−1) + fib(n−2)</code> has a very different tree. Each call spawns two more, the tree is lopsided but still grows exponentially, and the same subproblems are solved again and again. <code>fib(5)</code> makes <strong>15 calls</strong>; <code>fib(30)</code> makes 2,692,537. Step through the tree for fib(5) below. Memoization (lesson 4.17) cuts it to one call per distinct n.</p></div>`,
      widget: {
        type: 'algoviz', kind: 'tree',
        title: 'Recursion tree of naive fib(5)',
        intro: '<p>Generated by running naive Fibonacci and recording each call. Left child = fib(n−1), right child = fib(n−2). The number under a node is what it returned.</p>',
        legend: { active: 'call starting', path: 'call returning', done: 'finished', cmp: 'repeated subproblem' },
        frames: /*@frames:fib*/[{"caption":"Call #1: fib(5) starts. It needs fib(4) and fib(3).","root":"c1","nodes":{"c1":{"v":"f(5)"}},"marks":{"c1":"active"},"vars":{"calls":1,"current depth":1,"max depth":1}},{"caption":"Call #2: fib(4) starts. It needs fib(3) and fib(2).","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)"}},"marks":{"c2":"active"},"vars":{"calls":2,"current depth":2,"max depth":2}},{"caption":"Call #3: fib(3) starts. It needs fib(2) and fib(1).","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)"}},"marks":{"c3":"active"},"vars":{"calls":3,"current depth":3,"max depth":3}},{"caption":"Call #4: fib(2) starts. It needs fib(1) and fib(0).","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4"},"c4":{"v":"f(2)"}},"marks":{"c4":"active"},"vars":{"calls":4,"current depth":4,"max depth":4}},{"caption":"Call #5: fib(1) starts. Base case.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4"},"c4":{"v":"f(2)","l":"c5"},"c5":{"v":"f(1)"}},"marks":{"c5":"active"},"vars":{"calls":5,"current depth":5,"max depth":5}},{"caption":"fib(1) returns 1.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4"},"c4":{"v":"f(2)","l":"c5"},"c5":{"v":"f(1)","note":"=1"}},"marks":{"c5":"path"},"vars":{"calls":5,"current depth":4,"max depth":5}},{"caption":"Call #6: fib(0) starts. Base case.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4"},"c4":{"v":"f(2)","l":"c5","r":"c6"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)"}},"marks":{"c6":"active"},"vars":{"calls":6,"current depth":5,"max depth":5}},{"caption":"fib(0) returns 0.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4"},"c4":{"v":"f(2)","l":"c5","r":"c6"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"}},"marks":{"c5":"done","c6":"path"},"vars":{"calls":6,"current depth":4,"max depth":5}},{"caption":"fib(2) returns 1.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"}},"marks":{"c4":"path","c5":"done","c6":"done"},"vars":{"calls":6,"current depth":3,"max depth":5}},{"caption":"Call #7: fib(1) starts. Base case.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4","r":"c7"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)"}},"marks":{"c7":"active"},"vars":{"calls":7,"current depth":4,"max depth":5}},{"caption":"fib(1) returns 1.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4","r":"c7"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"}},"marks":{"c4":"done","c5":"done","c6":"done","c7":"path"},"vars":{"calls":7,"current depth":3,"max depth":5}},{"caption":"fib(3) returns 2.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"}},"marks":{"c3":"path","c4":"done","c5":"done","c6":"done","c7":"done"},"vars":{"calls":7,"current depth":2,"max depth":5}},{"caption":"Call #8: fib(2) starts. It needs fib(1) and fib(0).","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3","r":"c8"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)"}},"marks":{"c8":"active"},"vars":{"calls":8,"current depth":3,"max depth":5}},{"caption":"Call #9: fib(1) starts. Base case.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3","r":"c8"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9"},"c9":{"v":"f(1)"}},"marks":{"c9":"active"},"vars":{"calls":9,"current depth":4,"max depth":5}},{"caption":"fib(1) returns 1.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3","r":"c8"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9"},"c9":{"v":"f(1)","note":"=1"}},"marks":{"c3":"done","c4":"done","c5":"done","c6":"done","c7":"done","c9":"path"},"vars":{"calls":9,"current depth":3,"max depth":5}},{"caption":"Call #10: fib(0) starts. Base case.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3","r":"c8"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)"}},"marks":{"c10":"active"},"vars":{"calls":10,"current depth":4,"max depth":5}},{"caption":"fib(0) returns 0.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3","r":"c8"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"}},"marks":{"c3":"done","c4":"done","c5":"done","c6":"done","c7":"done","c9":"done","c10":"path"},"vars":{"calls":10,"current depth":3,"max depth":5}},{"caption":"fib(2) returns 1.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3","r":"c8"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10","note":"=1"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"}},"marks":{"c3":"done","c4":"done","c5":"done","c6":"done","c7":"done","c8":"path","c9":"done","c10":"done"},"vars":{"calls":10,"current depth":2,"max depth":5}},{"caption":"fib(4) returns 3.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10","note":"=1"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"}},"marks":{"c2":"path","c3":"done","c4":"done","c5":"done","c6":"done","c7":"done","c8":"done","c9":"done","c10":"done"},"vars":{"calls":10,"current depth":1,"max depth":5}},{"caption":"Call #11: fib(3) starts. It needs fib(2) and fib(1).","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2","r":"c11"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10","note":"=1"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"},"c11":{"v":"f(3)"}},"marks":{"c11":"active"},"vars":{"calls":11,"current depth":2,"max depth":5}},{"caption":"Call #12: fib(2) starts. It needs fib(1) and fib(0).","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2","r":"c11"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10","note":"=1"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"},"c11":{"v":"f(3)","l":"c12"},"c12":{"v":"f(2)"}},"marks":{"c12":"active"},"vars":{"calls":12,"current depth":3,"max depth":5}},{"caption":"Call #13: fib(1) starts. Base case.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2","r":"c11"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10","note":"=1"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"},"c11":{"v":"f(3)","l":"c12"},"c12":{"v":"f(2)","l":"c13"},"c13":{"v":"f(1)"}},"marks":{"c13":"active"},"vars":{"calls":13,"current depth":4,"max depth":5}},{"caption":"fib(1) returns 1.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2","r":"c11"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10","note":"=1"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"},"c11":{"v":"f(3)","l":"c12"},"c12":{"v":"f(2)","l":"c13"},"c13":{"v":"f(1)","note":"=1"}},"marks":{"c2":"done","c3":"done","c4":"done","c5":"done","c6":"done","c7":"done","c8":"done","c9":"done","c10":"done","c13":"path"},"vars":{"calls":13,"current depth":3,"max depth":5}},{"caption":"Call #14: fib(0) starts. Base case.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2","r":"c11"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10","note":"=1"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"},"c11":{"v":"f(3)","l":"c12"},"c12":{"v":"f(2)","l":"c13","r":"c14"},"c13":{"v":"f(1)","note":"=1"},"c14":{"v":"f(0)"}},"marks":{"c14":"active"},"vars":{"calls":14,"current depth":4,"max depth":5}},{"caption":"fib(0) returns 0.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2","r":"c11"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10","note":"=1"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"},"c11":{"v":"f(3)","l":"c12"},"c12":{"v":"f(2)","l":"c13","r":"c14"},"c13":{"v":"f(1)","note":"=1"},"c14":{"v":"f(0)","note":"=0"}},"marks":{"c2":"done","c3":"done","c4":"done","c5":"done","c6":"done","c7":"done","c8":"done","c9":"done","c10":"done","c13":"done","c14":"path"},"vars":{"calls":14,"current depth":3,"max depth":5}},{"caption":"fib(2) returns 1.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2","r":"c11"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10","note":"=1"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"},"c11":{"v":"f(3)","l":"c12"},"c12":{"v":"f(2)","l":"c13","r":"c14","note":"=1"},"c13":{"v":"f(1)","note":"=1"},"c14":{"v":"f(0)","note":"=0"}},"marks":{"c2":"done","c3":"done","c4":"done","c5":"done","c6":"done","c7":"done","c8":"done","c9":"done","c10":"done","c12":"path","c13":"done","c14":"done"},"vars":{"calls":14,"current depth":2,"max depth":5}},{"caption":"Call #15: fib(1) starts. Base case.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2","r":"c11"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10","note":"=1"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"},"c11":{"v":"f(3)","l":"c12","r":"c15"},"c12":{"v":"f(2)","l":"c13","r":"c14","note":"=1"},"c13":{"v":"f(1)","note":"=1"},"c14":{"v":"f(0)","note":"=0"},"c15":{"v":"f(1)"}},"marks":{"c15":"active"},"vars":{"calls":15,"current depth":3,"max depth":5}},{"caption":"fib(1) returns 1.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2","r":"c11"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10","note":"=1"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"},"c11":{"v":"f(3)","l":"c12","r":"c15"},"c12":{"v":"f(2)","l":"c13","r":"c14","note":"=1"},"c13":{"v":"f(1)","note":"=1"},"c14":{"v":"f(0)","note":"=0"},"c15":{"v":"f(1)","note":"=1"}},"marks":{"c2":"done","c3":"done","c4":"done","c5":"done","c6":"done","c7":"done","c8":"done","c9":"done","c10":"done","c12":"done","c13":"done","c14":"done","c15":"path"},"vars":{"calls":15,"current depth":2,"max depth":5}},{"caption":"fib(3) returns 2.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2","r":"c11"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10","note":"=1"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"},"c11":{"v":"f(3)","l":"c12","r":"c15","note":"=2"},"c12":{"v":"f(2)","l":"c13","r":"c14","note":"=1"},"c13":{"v":"f(1)","note":"=1"},"c14":{"v":"f(0)","note":"=0"},"c15":{"v":"f(1)","note":"=1"}},"marks":{"c2":"done","c3":"done","c4":"done","c5":"done","c6":"done","c7":"done","c8":"done","c9":"done","c10":"done","c11":"path","c12":"done","c13":"done","c14":"done","c15":"done"},"vars":{"calls":15,"current depth":1,"max depth":5}},{"caption":"fib(5) returns 5.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2","r":"c11","note":"=5"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10","note":"=1"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"},"c11":{"v":"f(3)","l":"c12","r":"c15","note":"=2"},"c12":{"v":"f(2)","l":"c13","r":"c14","note":"=1"},"c13":{"v":"f(1)","note":"=1"},"c14":{"v":"f(0)","note":"=0"},"c15":{"v":"f(1)","note":"=1"}},"marks":{"c1":"path","c2":"done","c3":"done","c4":"done","c5":"done","c6":"done","c7":"done","c8":"done","c9":"done","c10":"done","c11":"done","c12":"done","c13":"done","c14":"done","c15":"done"},"vars":{"calls":15,"current depth":0,"max depth":5}},{"caption":"Done: fib(5) = 5 after 15 calls. The marked calls (f(3) twice, f(2) three times) repeat work a memo would skip.","root":"c1","nodes":{"c1":{"v":"f(5)","l":"c2","r":"c11","note":"=5"},"c2":{"v":"f(4)","l":"c3","r":"c8","note":"=3"},"c3":{"v":"f(3)","l":"c4","r":"c7","note":"=2"},"c4":{"v":"f(2)","l":"c5","r":"c6","note":"=1"},"c5":{"v":"f(1)","note":"=1"},"c6":{"v":"f(0)","note":"=0"},"c7":{"v":"f(1)","note":"=1"},"c8":{"v":"f(2)","l":"c9","r":"c10","note":"=1"},"c9":{"v":"f(1)","note":"=1"},"c10":{"v":"f(0)","note":"=0"},"c11":{"v":"f(3)","l":"c12","r":"c15","note":"=2"},"c12":{"v":"f(2)","l":"c13","r":"c14","note":"=1"},"c13":{"v":"f(1)","note":"=1"},"c14":{"v":"f(0)","note":"=0"},"c15":{"v":"f(1)","note":"=1"}},"marks":{"c1":"done","c2":"done","c3":"cmp","c4":"cmp","c5":"done","c6":"done","c7":"done","c8":"cmp","c9":"done","c10":"done","c11":"cmp","c12":"cmp","c13":"done","c14":"done","c15":"done"},"vars":{"calls":15,"max depth":5}}]/*@end*/
      }
    },
    {
      id: 'space',
      title: 'Space: count the call stack too',
      html: `
<p><dfn data-g="auxiliary-space">Auxiliary space</dfn> is the extra memory an algorithm uses beyond its input. People remember arrays and maps and forget the call stack: every active recursive call holds a stack frame.
A recursive depth-first walk of a tree of height h needs O(h) stack frames. For a balanced tree that is O(log n); for a tree that has degenerated into a path it is O(n).</p>
<div class="callout"><span class="callout-title">Worked example: 100,000 nodes in a line</span>
<p>Build a chain of 100,000 nodes (a linked list, or a binary search tree fed sorted keys) and measure its depth recursively with <code>1 + depth(node.next)</code>.
On JDK 25 with the default thread stack size this threw <code>StackOverflowError</code>. The same walk written as a loop returned 100,000. Default stack sizes vary by platform and JVM flags, so the exact limit varies too; the lesson is that recursion depth is a resource you must budget.</p>
<pre><code class="language-java">static int depthRec(Node n) { return n == null ? 0 : 1 + depthRec(n.next); }  // O(n) stack
static int depthLoop(Node n) { int d = 0; for (; n != null; n = n.next) d++; return d; } // O(1) extra</code></pre></div>`
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, and the notes’ annotations',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"HashSet add/contains/remove are O(1)"</strong> (notes, DS pp. 13 and 15) without the word <em>expected</em>. The javadoc promises constant time only if the hash function disperses elements properly. Bad hash codes push a bucket towards O(n), or O(log n) once it becomes a tree with Comparable keys.</li>
<li><strong>Annotating merge sort's <code>divide</code> as O(log n)</strong> (notes, Code p.21). log n is the <em>depth</em> of the recursion, not the cost of one call. Each <code>divide</code> call does O(1) work itself; the merges cost O(n) per level; the total is O(n log n) time and O(n) extra space for the merge buffer.</li>
<li><strong>Calling an algorithm "O(n²)" when you mean its worst case only.</strong> The notes call quicksort "O(n²) time and O(n) space" (Code p.22). That is its worst case; its expected time is O(n log n) (lesson 4.5).</li>
<li><strong>Treating nested loops as n² automatically.</strong> Count the iterations; a doubling inner loop can make the total linear.</li>
<li><strong>Ignoring stack space</strong> in recursive solutions, and the <code>StackOverflowError</code> that comes with deep recursion.</li>
<li><strong>Confusing amortized with average.</strong> Amortized bounds hold for every sequence; average or expected bounds depend on how inputs or random choices are distributed.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: the potential method on a binary counter, and why amortized ≠ bounded latency</summary><div>
<p><strong>Binary counter.</strong> Incrementing a k-bit binary counter flips a run of trailing 1s to 0 and one 0 to 1. A single increment can flip k bits, yet n increments from zero flip fewer than 2n bits in total.
With the potential Φ = number of 1-bits: an increment that resets t ones and sets one zero costs t + 1 and changes Φ by 1 − t, so its amortized cost is (t + 1) + (1 − t) = 2. Φ starts at 0 and never goes negative, so the total actual cost is at most 2n. This is the example Erickson uses to introduce all three methods.</p>
<p><strong>Growth factor trade-off.</strong> Running 1,000 appends from capacity 10 copies 2,456 elements with the JDK's 1.5× rule and 1,270 with doubling. Doubling copies less but can leave up to half the array empty; 1.5× wastes less memory and copies more. Both are amortized O(1).</p>
<p><strong>Shrinking.</strong> MIT 6.006 points out that if a dynamic array shrinks as soon as it is half empty, alternating insert and delete at the boundary can trigger a resize on every operation. The fix is hysteresis: shrink only when it falls to a quarter full, so Θ(n) cheap operations happen between expensive ones.</p>
<p><strong>Latency.</strong> Amortized analysis says nothing about the worst single operation. Real-time and low-latency systems use incremental resizing (copy a few elements per operation) or pre-allocation to bound each call.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Is <code>ArrayList.add</code> O(1)? Defend it." Give the aggregate argument (geometric copies), then name the case where it hurts: a single resize inside a latency-sensitive request, or a huge list on a memory-tight heap where the old and new arrays briefly coexist.</li>
<li>"What is the complexity of this function?" Ask: worst case, expected or amortized? Time or space? Then count, and mention stack depth for recursion.</li>
<li>Senior: "Your service does an O(n²) de-duplication over a list that was 1,000 items at launch and is now 1,000,000. What do you do?" Estimate (about 10¹² steps), replace with a hash-based O(n) pass, and add a test with production-sized input.</li></ul></aside>`
    }
  ],
  takeaways: [
    'O is an upper bound, Ω a lower bound, Θ a tight bound. Say which case you mean: worst, expected or amortized.',
    'Count how often the innermost statement runs. A doubling inner loop can make nested loops linear; a <code>j = i</code> triangle loop is still Θ(n²).',
    'Amortized O(1) means any sequence of n operations costs O(n) in total. A single operation can still be O(n), which matters for tail latency.',
    'ArrayList grows by about 1.5× (0 → 10 → 15 → 22 → 33 → 49 → 73); 50 appends cost 129 copies plus 50 writes.',
    'Recursion trees: sum the work level by level. Merge sort has lg n levels of n work each, so n lg n.',
    'Space includes the call stack: recursive DFS needs O(height), which is O(n) for a degenerate tree.'
  ],
  quiz: [
    { id: 'q1', type: 'fill', prompt: 'How many times does the body of <code>for (int i = 0; i &lt; n; i++) for (int j = i; j &lt; n; j++) count++;</code> run when n = 1000?',
      answer: '500500', accept: ['500,500', '500 500'],
      explain: '<p>The inner loop runs n − i times, so the total is n + (n−1) + … + 1 = n(n+1)/2 = 500,500. That is about n²/2, which is still Θ(n²).</p>' },
    { id: 'q2', type: 'mcq', prompt: 'What is the growth rate of <code>for (int i = n; i &gt; 0; i /= 2) count++;</code>?',
      choices: ['Θ(log n)', 'Θ(n)', 'Θ(n/2)', 'Θ(√n)'], answer: 0,
      explain: '<p>i halves each time, so the loop runs about log₂ n + 1 times (10 times for n = 1000). Θ(n/2) is the same as Θ(n), and it is not the answer anyway.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'What is the growth rate of <code>for (int i = 1; i &lt; n; i *= 2) for (int j = 0; j &lt; i; j++) count++;</code>?',
      choices: ['Θ(n)', 'Θ(n log n)', 'Θ(n²)', 'Θ(log n)'], answer: 0,
      explain: '<p>The inner loop runs 1, 2, 4, … times up to below n. That geometric sum is less than 2n (1,023 for n = 1000), so the whole fragment is Θ(n).</p>' },
    { id: 'q4', type: 'tf', prompt: 'If an algorithm is O(n²), it is also correct to say it is O(n³).', answer: true,
      explain: '<p>True. Big-O is only an upper bound, and anything bounded by n² is also bounded by n³. It is a weak statement, which is why Θ is more informative when you can prove it.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'What exactly does "<code>ArrayList.add</code> is amortized O(1)" promise?',
      choices: ['Any sequence of n adds starting from an empty list costs O(n) in total', 'Every single add finishes in constant time', 'Adds are O(1) on average over random inputs', 'Adds are O(1) only after calling <code>ensureCapacity</code>'], answer: 0,
      explain: '<p>Amortized bounds are about the total cost of a sequence, for every sequence. A single add that triggers a resize still copies the whole array. No probability is involved, unlike an average over random inputs.</p>' },
    { id: 'q6', type: 'fill', prompt: 'Merge sort on n = 8 elements: how many levels of merging does its recursion tree have?',
      answer: '3', accept: ['three', 'lg 8', 'log 8'],
      explain: '<p>The pieces go 8 → 4 → 2 → 1, so there are lg 8 = 3 levels of merges, each writing 8 elements: 24 element writes, which is n lg n.</p>' },
    { id: 'q7', type: 'scenario', stem: '<p>A nightly job compares every pair of customer records to find duplicates. At launch there were 1,000 records. There are now 1,000,000, and the job no longer finishes overnight.</p>',
      prompt: 'What is the best diagnosis and fix?',
      choices: ['The pairwise compare is Θ(n²): about 10¹² comparisons. Group records by a normalized key in a HashMap for an O(n) expected pass.', 'The JVM needs a bigger heap; the algorithm is fine.', 'Use a faster machine; doubling CPU speed fixes a quadratic job.', 'Switch from ArrayList to LinkedList to speed up iteration.'], answer: 0,
      explain: '<p>Going from 10³ to 10⁶ records multiplies a quadratic job by 10⁶. Hardware gives constant factors; only a better algorithm closes that gap. A hash-based grouping does one pass in expected O(n).</p>' },
    { id: 'q8', type: 'mcq', prompt: 'A recursive in-order traversal runs on a binary search tree built by inserting the keys 1, 2, 3, …, n in order. What extra space does it use?',
      choices: ['O(n), because the tree is a path of height n − 1', 'O(log n), because trees are logarithmic', 'O(1), because it only prints', 'O(n²)'], answer: 0,
      explain: '<p>Sorted insertion makes every node a right child, so the height is n − 1 and the recursion holds up to n frames at once. Only a balanced tree gives O(log n).</p>' },
    { id: 'q9', type: 'fill', prompt: 'How many calls (including the first) does naive recursive <code>fib(5)</code> make, with base cases fib(0) and fib(1)?',
      answer: '15', accept: ['fifteen'],
      explain: '<p>calls(n) = 1 + calls(n−1) + calls(n−2) with calls(0) = calls(1) = 1 gives 1, 1, 3, 5, 9, 15. The step-through above shows all 15.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'Which statement about <code>HashMap.get</code> is precise?',
      choices: ['O(1) expected, assuming the hash function spreads keys well', 'O(1) worst case', 'O(log n) worst case for every key type', 'O(n) average'], answer: 0,
      explain: '<p>The javadoc promises constant time only under good dispersion. With many colliding keys a bucket degrades; tree bins help only when the colliding keys are Comparable (lesson 3.3).</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'O vs Ω vs Θ?', back: 'O: upper bound. Ω: lower bound. Θ: both, a tight bound. All ignore constants and lower-order terms.' },
    { id: 'f2', front: 'Worst case vs expected vs amortized?', back: 'Worst: any single input. Expected: averaged over random choices or random-looking inputs. Amortized: total over any sequence of operations ÷ number of operations; no randomness.' },
    { id: 'f3', front: 'Growth of <code>for (j = i; j &lt; n; j++)</code> inside <code>for (i = 0; i &lt; n; i++)</code>?', back: 'n(n+1)/2 iterations: Θ(n²).' },
    { id: 'f4', front: 'Growth of a loop that doubles i and runs an inner loop i times?', back: '1 + 2 + 4 + … &lt; 2n, so Θ(n).' },
    { id: 'f5', front: 'ArrayList capacity sequence from <code>new ArrayList&lt;&gt;()</code>?', back: '0 → 10 (first add) → 15 → 22 → 33 → 49 → 73 …, growing by <code>old + (old &gt;&gt; 1)</code>.' },
    { id: 'f6', front: 'Three methods of amortized analysis?', back: 'Aggregate (sum the sequence), accounting (prepay credits on cheap operations), potential (amortized = actual + ΔΦ, with Φ ≥ 0 and Φ₀ = 0).' },
    { id: 'f7', front: 'T(n) = 2T(n/2) + n?', back: 'Θ(n log n): lg n levels of n work each (merge sort).' },
    { id: 'f8', front: 'T(n) = T(n/2) + 1?', back: 'Θ(log n): one unit per level, lg n levels (binary search).' },
    { id: 'f9', front: 'T(n) = T(n−1) + n?', back: 'Θ(n²): n + (n−1) + … + 1 (e.g. quicksort’s worst case, selection sort).' },
    { id: 'f10', front: 'Recursion-tree shapes?', back: 'Level sums shrink → root dominates; equal → work per level × number of levels; grow → leaves dominate.' },
    { id: 'f11', front: 'Stack space of recursive DFS on a tree of height h?', back: 'O(h): O(log n) if balanced, O(n) for a path-shaped tree.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Count the copies.</strong> Starting from an empty array that allocates 10 slots on the first append, how many elements are copied by resizes during 1,000 appends if it grows by 1.5× (<code>old + (old &gt;&gt; 1)</code>)? And if it doubles?</p>',
      hint: '<p>List the capacities: each resize copies the old capacity. Stop when the capacity reaches 1,000 or more.</p>',
      solution: '<p>1.5×: 10, 15, 22, 33, 49, 73, 109, 163, 244, 366, 549 are copied, a total of <strong>2,456</strong>. Doubling: 10 + 20 + 40 + 80 + 160 + 320 + 640 = <strong>1,270</strong>. Both totals are a small constant times n, so both are amortized O(1) per append. (Checked by running on JDK 25.)</p>' },
    { id: 'e2',
      prompt: '<p><strong>Fix the notes’ annotations.</strong> The notes label merge sort’s <code>divide(arr, si, ei)</code> as O(log n) and <code>conquer</code> as O(n). Write correct annotations for one call of each, for the whole sort, and for its space.</p>',
      solution: '<ul><li><code>divide</code>, one call: O(1) work of its own (compute mid, two calls, one merge call). The recursion is lg n levels deep.</li><li><code>conquer</code>, one call on a range of size m: Θ(m) to merge.</li><li>Whole sort: every level merges n elements in total, over lg n levels: Θ(n log n) in every case.</li><li>Space: Θ(n) for the merge buffers plus Θ(log n) stack frames.</li></ul>' },
    { id: 'e3',
      prompt: '<p><strong>Recursion tree.</strong> Use a recursion tree to solve T(n) = 3T(n/2) + n. Which level dominates?</p>',
      hint: '<p>Level i has 3ⁱ nodes, each doing n/2ⁱ work. What is the level sum?</p>',
      solution: '<p>Level i sums to n·(3/2)ⁱ, which <em>grows</em> geometrically, so the leaves dominate. There are 3^(lg n) = n^(lg 3) ≈ n^1.585 leaves, so T(n) = Θ(n^1.585).</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Data_Structures_29Dec25.pdf', pages: '13, 15, 18', note: 'Big-O claims for HashSet/HashMap and tree traversals; qualified here' },
    { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '19–22', note: 'sorting complexity annotations; corrected' },
    { kind: 'web', title: 'Algorithms 4e, §1.4 Analysis of Algorithms (order of growth, amortized analysis)', publisher: 'Sedgewick & Wayne, Princeton', url: 'https://algs4.cs.princeton.edu/14analysis/', retrieved: '2026-12-07' },
    { kind: 'web', title: '6.006 Introduction to Algorithms, Spring 2020, Lecture 1 notes (asymptotic notation)', publisher: 'MIT OpenCourseWare', url: 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec1/', retrieved: '2026-12-07' },
    { kind: 'web', title: '6.006 Spring 2020, Lecture 2 notes: Data Structures and Dynamic Arrays (amortized analysis)', publisher: 'MIT OpenCourseWare', url: 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec2/', retrieved: '2026-12-07' },
    { kind: 'web', title: 'J. Erickson, Lecture notes: Amortized Analysis (summation, taxation, potential)', publisher: 'University of Illinois', url: 'https://jeffe.cs.illinois.edu/teaching/algorithms/notes/09-amortize.pdf', retrieved: '2026-12-07' },
    { kind: 'web', title: 'J. Erickson, Algorithms, Chapter 1: Recursion (recursion trees)', publisher: 'University of Illinois', url: 'https://jeffe.cs.illinois.edu/teaching/algorithms/book/01-recursion.pdf', retrieved: '2026-12-07' },
    { kind: 'web', title: 'ArrayList.java (source, tag jdk-25-ga)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/jdk-25-ga/src/java.base/share/classes/java/util/ArrayList.java', retrieved: '2026-12-07' },
    { kind: 'web', title: 'HashMap (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashMap.html', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Loop counts, ArrayList capacities (read by reflection), copy totals, fib call counts, merge-sort level work and the StackOverflowError were produced by Verify41.java on Temurin 25.0.5.1, 2026-12-07. The fib(5) recursion tree frames were generated by running trace-fib.js (Node 22).' }
  ]
});
