/* Lesson 4.2 — Array & string patterns: two pointers, sliding window, prefix sums, hashing.
   Facts: algs4 §1.4 (3-sum analysis), HashMap javadoc, Boyer & Moore's MJRTY page. Every output was produced by
   Verify42.java on Temurin 25.0.5.1 (2026-12-07); AlgoViz frames come from trace.js (Node 22), not by hand. */
LP.registerLesson({
  id: '4.2',
  title: 'Array & string patterns: two pointers, sliding window, prefix sums, hashing',
  objectives: [
    'Pick a pattern from the signals in a problem statement.',
    'Solve Two Sum in one pass with a <code>Map</code> from value to index.',
    'Write a correct Three Sum, and explain the two bugs in the notes’ version.',
    'Count subarrays with sum k using prefix sums and a frequency map, including negative numbers.',
    'Use a sliding window for "longest substring with property P" in O(n).'
  ],
  sections: [
    {
      id: 'signals',
      title: 'Four patterns and the signals that call for them',
      html: `
<p>Most array and string interview problems are one of a handful of patterns wearing a costume. Recognising the costume is most of the work. Each pattern replaces a brute-force nested loop (Θ(n²) or worse, lesson 4.1) with one or two passes.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Pattern</th><th scope="col">Signals in the problem</th><th scope="col">Typical cost</th></tr></thead><tbody>
<tr><td><strong>Hashing</strong> (complement lookup)</td><td>"find a pair / have I seen this before / count occurrences", input not sorted</td><td>O(n) expected time, O(n) space</td></tr>
<tr><td><strong>Two pointers</strong></td><td>sorted input (or you may sort), pairs or triples, "in place", "remove duplicates"</td><td>O(n) per pass, O(1) extra space</td></tr>
<tr><td><strong>Sliding window</strong></td><td>contiguous subarray or substring, "longest / shortest / at most k", the property only gets worse as the window grows</td><td>O(n): each index enters and leaves once</td></tr>
<tr><td><strong>Prefix sums</strong></td><td>"sum of a range", "number of subarrays with sum k", negative numbers allowed</td><td>O(n) build, O(1) per range query</td></tr>
</tbody></table></div>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Every pattern here trades memory or a precondition (sortedness) for time. Hashing buys speed with O(n) memory and an <em>expected</em>-time guarantee; two pointers needs sorted data; a sliding window needs a property that is <dfn data-g="monotone-property">monotone</dfn> in the window size. When the precondition is missing, the pattern silently gives wrong answers.</p></aside>`
    },
    {
      id: 'hashing',
      title: 'Hashing: Two Sum in one pass',
      html: `
<p>Two Sum: return the indices of two different elements that add up to <code>target</code>. The brute force checks every pair, Θ(n²). The hashing idea: walk the array once, and for each element ask "have I already seen the <dfn data-g="complement">complement</dfn> <code>target − a[i]</code>?" A <code>HashMap</code> answers in expected O(1) (lesson 3.3).</p>
<pre><code class="language-java">static int[] twoSum(int[] a, int target) {
    Map&lt;Integer, Integer&gt; seen = new HashMap&lt;&gt;();       // value -&gt; index
    for (int i = 0; i &lt; a.length; i++) {
        Integer j = seen.get(target - a[i]);
        if (j != null) return new int[] {j, i};          // j &lt; i always
        seen.put(a[i], i);                               // store AFTER the lookup
    }
    return new int[] {};
}
// twoSum({2, 7, 11, 15}, 9) -&gt; [0, 1]     twoSum({3, 2, 4}, 6) -&gt; [1, 2]</code></pre>
<p>Storing <em>after</em> the lookup is what stops an element pairing with itself: for <code>{3, 2, 4}</code> and target 6, the first 3 must not match itself.
The notes' version (Code p.19) gets the right answer but stores values in a <code>HashSet</code>, then rescans the array to find the partner's index, and has an <code>if (i &lt; j)</code> branch that can never be true. Map the value straight to its index instead.</p>`
    },
    {
      id: 'two-pointers',
      title: 'Two pointers: Three Sum done right',
      html: `
<p>Three Sum asks for three elements that add up to a target. Sort the array first. Then, for each anchor index <code>i</code>, the rest of the problem is Two Sum on a <em>sorted</em> suffix, which two pointers solve without extra memory:
start <code>lo</code> just after <code>i</code> and <code>hi</code> at the end. If the sum is too small, move <code>lo</code> right (the only way to grow it); if too big, move <code>hi</code> left. Each anchor costs O(n), so the whole thing is O(n²) after an O(n log n) sort.</p>
<pre><code class="language-java">static List&lt;List&lt;Integer&gt;&gt; threeSum(int[] input, int target) {
    int[] a = input.clone(); Arrays.sort(a);
    List&lt;List&lt;Integer&gt;&gt; out = new ArrayList&lt;&gt;();
    for (int i = 0; i &lt; a.length - 2; i++) {
        if (i &gt; 0 &amp;&amp; a[i] == a[i - 1]) continue;              // skip duplicate anchors
        int lo = i + 1, hi = a.length - 1;
        while (lo &lt; hi) {
            int sum = a[i] + a[lo] + a[hi];
            if (sum &lt; target) lo++;
            else if (sum &gt; target) hi--;
            else {
                out.add(List.of(a[i], a[lo], a[hi]));
                while (lo &lt; hi &amp;&amp; a[lo] == a[lo + 1]) lo++;   // skip duplicate partners
                while (lo &lt; hi &amp;&amp; a[hi] == a[hi - 1]) hi--;
                lo++; hi--;
            }
        }
    }
    return out;
}
// threeSum({-1, 0, 1, 2, -1, -4}, 0) -&gt; [[-1, -1, 2], [-1, 0, 1]]</code></pre>
<p>Without the two "skip duplicate" lines, that input reports <code>[-1, 0, 1]</code> twice, once for each −1 anchor. For comparison, algs4's <code>ThreeSumFast</code> sorts and then binary-searches for the third element, which is ~n² log n.</p>
<p>The notes return <em>indices</em>, not values, and their code is wrong. Find the bugs below.</p>`,
      widget: {
        type: 'codecompare',
        title: 'Three Sum (notes, Code p.19)',
        intro: '<p>It should return the indices of three different elements that add up to <code>target</code>. Hints: which values of <code>j</code> are ever tried, what is in the set <code>s</code> at any moment, and can <code>k</code> equal <code>i</code> or <code>j</code>?</p>',
        lang: 'java',
        buggy:
'public int[] threeSum(int[] arr, int target) {\n' +
'    Set<Integer> s = new HashSet<>();\n' +
'\n' +
'    for (int i = 0; i < arr.length - 2; i++) {\n' +
'        for (int j = i + 1; j < arr.length - 1; j++) {\n' +
'            int thirdElement = target - arr[i] - arr[j];\n' +
'\n' +
'            if (s.contains(thirdElement)) {\n' +
'                for (int k = 0; k < arr.length; k++) {\n' +
'                    if (arr[k] == thirdElement) {\n' +
'                        int[] res = new int[] {i, j, k};\n' +
'                        Arrays.sort(res);\n' +
'                        return res;\n' +
'                    }\n' +
'                }\n' +
'            }\n' +
'            s.add(arr[j]);\n' +
'        }\n' +
'    }\n' +
'    return new int[] {};\n' +
'}\n',
        bugs: [
          { lines: [5], text: '<strong>The last element is never used.</strong> <code>j &lt; arr.length - 1</code> stops one short, and the set only receives <code>arr[j]</code>, so the last value can never be the middle or the third element. Run on JDK 25: <code>{1, 2, 3}</code> with target 6 returns <code>[]</code> (expected <code>[0, 1, 2]</code>); <code>{1, 4, 6, 2}</code> with target 7 returns <code>[]</code> (expected <code>[0, 1, 3]</code>).' },
          { lines: [2, 17], text: '<strong>One set shared across all anchors.</strong> <code>s</code> is created once and never cleared, so values collected while <code>i</code> was smaller stay in it. The third element may then come from an index at or before <code>i</code>, or equal to <code>j</code>.' },
          { lines: [9, 10], text: '<strong>The index lookup ignores which index matched.</strong> <code>k</code> is simply the first index holding that value, which can be <code>i</code> or <code>j</code> itself. <code>{5, 1, 3, 9}</code> with target 5 returns <code>[1, 1, 2]</code>: index 1 is used twice (1 + 1 + 3). The correct answer is "no triple".' },
          { lines: [12], text: 'Sorting the result hides the bug in testing: <code>[1, 1, 2]</code> looks like a plausible answer at a glance. Tests should assert three <em>distinct</em> indices whose values sum to the target.' }
        ],
        fixed:
'// Same contract: indices of one triple, each index used once. O(n^2) time, O(n) space.\n' +
'static int[] threeSum(int[] a, int target) {\n' +
'    for (int i = 0; i < a.length - 2; i++) {\n' +
'        Map<Integer, Integer> seen = new HashMap<>();   // value -> index, only indices between i and j\n' +
'        for (int j = i + 1; j < a.length; j++) {        // up to the last element\n' +
'            Integer k = seen.get(target - a[i] - a[j]);\n' +
'            if (k != null) return new int[] {i, k, j};  // i < k < j: all distinct\n' +
'            seen.put(a[j], j);\n' +
'        }\n' +
'    }\n' +
'    return new int[] {};\n' +
'}\n',
        fixedNote: '<p>Checked on JDK 25: <code>{1, 2, 3}</code>, 6 → <code>[0, 1, 2]</code>; <code>{1, 4, 6, 2}</code>, 7 → <code>[0, 1, 3]</code>; <code>{5, 1, 3, 9}</code>, 5 → <code>[]</code>. A fresh map per anchor holds only indices strictly between <code>i</code> and <code>j</code>, so the three indices are always different.</p>'
      }
    },
    {
      id: 'sliding-window',
      title: 'Sliding window: longest substring without repeats',
      html: `
<p>A <dfn data-g="sliding-window">sliding window</dfn> is a range <code>[left…right]</code> that moves along the input. Grow <code>right</code> one step at a time; when the window breaks the rule, move <code>left</code> forward until it holds again. Each index enters the window once and leaves it at most once, so the whole scan is O(n), even though the code has two indices.</p>
<p>For "longest substring without repeating characters", remember where each character was last seen. When <code>right</code> reads a character whose last position is inside the window, jump <code>left</code> just past it.</p>
<pre><code class="language-java">static int longestNoRepeat(String s) {
    Map&lt;Character, Integer&gt; last = new HashMap&lt;&gt;();
    int best = 0, left = 0;
    for (int right = 0; right &lt; s.length(); right++) {
        Integer p = last.get(s.charAt(right));
        if (p != null &amp;&amp; p &gt;= left) left = p + 1;     // only if inside the window
        last.put(s.charAt(right), right);
        best = Math.max(best, right - left + 1);
    }
    return best;
}
// "abcabcbb" -&gt; 3   "bbbbb" -&gt; 1   "pwwkew" -&gt; 3   "abba" -&gt; 2</code></pre>
<p>The <code>p &gt;= left</code> check matters: in <code>"abba"</code>, when the second <code>a</code> arrives, its old position 0 is already outside the window, and jumping back would wrongly report 3.</p>`,
      widget: {
        type: 'algoviz', kind: 'array',
        title: 'Sliding window on "abcabcbb"',
        intro: '<p>Generated by running the method above. L and R mark the window ends.</p>',
        legend: { active: 'R just read this', visited: 'inside the window', done: 'best window' },
        frames: /*@frames:window*/[{"caption":"Window [left…right] holds no repeated character. Grow right; when a repeat appears inside the window, jump left past its previous position.","array":["a","b","c","a","b","c","b","b"],"vars":{"best":0}},{"caption":"right = 0 reads \"a\". New best 1.","array":["a","b","c","a","b","c","b","b"],"marks":{"0":"active"},"ptr":{"L":0,"R":0},"ranges":[{"from":0,"to":0,"label":"window"}],"vars":{"left":0,"right":0,"window size":1,"best":1}},{"caption":"right = 1 reads \"b\". New best 2.","array":["a","b","c","a","b","c","b","b"],"marks":{"0":"visited","1":"active"},"ptr":{"L":0,"R":1},"ranges":[{"from":0,"to":1,"label":"window"}],"vars":{"left":0,"right":1,"window size":2,"best":2}},{"caption":"right = 2 reads \"c\". New best 3.","array":["a","b","c","a","b","c","b","b"],"marks":{"0":"visited","1":"visited","2":"active"},"ptr":{"L":0,"R":2},"ranges":[{"from":0,"to":2,"label":"window"}],"vars":{"left":0,"right":2,"window size":3,"best":3}},{"caption":"right = 3 reads \"a\". \"a\" was last at 0, inside the window, so left jumps to 1.","array":["a","b","c","a","b","c","b","b"],"marks":{"1":"visited","2":"visited","3":"active"},"ptr":{"L":1,"R":3},"ranges":[{"from":1,"to":3,"label":"window"}],"vars":{"left":1,"right":3,"window size":3,"best":3}},{"caption":"right = 4 reads \"b\". \"b\" was last at 1, inside the window, so left jumps to 2.","array":["a","b","c","a","b","c","b","b"],"marks":{"2":"visited","3":"visited","4":"active"},"ptr":{"L":2,"R":4},"ranges":[{"from":2,"to":4,"label":"window"}],"vars":{"left":2,"right":4,"window size":3,"best":3}},{"caption":"right = 5 reads \"c\". \"c\" was last at 2, inside the window, so left jumps to 3.","array":["a","b","c","a","b","c","b","b"],"marks":{"3":"visited","4":"visited","5":"active"},"ptr":{"L":3,"R":5},"ranges":[{"from":3,"to":5,"label":"window"}],"vars":{"left":3,"right":5,"window size":3,"best":3}},{"caption":"right = 6 reads \"b\". \"b\" was last at 4, inside the window, so left jumps to 5.","array":["a","b","c","a","b","c","b","b"],"marks":{"5":"visited","6":"active"},"ptr":{"L":5,"R":6},"ranges":[{"from":5,"to":6,"label":"window"}],"vars":{"left":5,"right":6,"window size":2,"best":3}},{"caption":"right = 7 reads \"b\". \"b\" was last at 6, inside the window, so left jumps to 7.","array":["a","b","c","a","b","c","b","b"],"marks":{"7":"active"},"ptr":{"L":7,"R":7},"ranges":[{"from":7,"to":7,"label":"window"}],"vars":{"left":7,"right":7,"window size":1,"best":3}},{"caption":"Done: the longest substring without repeats has length 3 (\"abc\"). Each index enters and leaves the window at most once: O(n).","array":["a","b","c","a","b","c","b","b"],"marks":{"0":"done","1":"done","2":"done"},"vars":{"best":3}}]/*@end*/
      }
    },
    {
      id: 'prefix-sums',
      title: 'Prefix sums: counting subarrays with sum k',
      html: `
<p>A <dfn data-g="prefix-sum">prefix sum</dfn> P[i] is the sum of the first i elements, with P[0] = 0. Any subarray sum is a difference of two prefix sums: sum(a[l…r]) = P[r+1] − P[l].
So "how many subarrays ending here sum to k?" becomes "how many earlier prefix sums equal <code>sum − k</code>?", which a frequency map answers.</p>
<pre><code class="language-java">static int subarraySum(int[] a, int k) {
    Map&lt;Integer, Integer&gt; freq = new HashMap&lt;&gt;();
    freq.put(0, 1);                                // the empty prefix
    int sum = 0, count = 0;
    for (int x : a) {
        sum += x;
        count += freq.getOrDefault(sum - k, 0);    // subarrays ending here
        freq.merge(sum, 1, Integer::sum);
    }
    return count;
}</code></pre>
<p>This is the notes' algorithm (Code p.27) tidied up; their example <code>{10, 2, −2, −20, 10}</code> with k = −10 gives 3. Why not a sliding window? With negative numbers, growing a window can make its sum go <em>down</em>, so you can no longer tell which end to move.</p>
<div class="callout"><span class="callout-title">Worked example: nums = [3, 4, 7, 2, −3, 1, 4, 2], k = 7</span>
<p>Prefix sums: 0, 3, 7, 14, 16, 13, 14, 18, 20. Scan and look up <code>sum − 7</code>:</p>
<ul><li>sum 7 (after index 1) needs 0: seen once → subarray [0…1] = 3 + 4.</li>
<li>sum 14 (index 2) needs 7: seen once → [2…2] = 7.</li>
<li>sum 14 (index 5) needs 7: seen once → [2…5] = 7 + 2 − 3 + 1.</li>
<li>sum 20 (index 7) needs 13: seen once → [5…7] = 1 + 4 + 2.</li></ul>
<p><strong>Answer: 4.</strong> Step through it below and watch the map grow.</p></div>`,
      widget: {
        type: 'algoviz', kind: 'array',
        title: 'Prefix sums with a frequency map (k = 7)',
        intro: '<p>Generated by running <code>subarraySum</code> and recording each step. The ranges line lists the subarrays found at that step.</p>',
        legend: { active: 'current index', path: 'subarray just found', visited: 'already scanned' },
        frames: /*@frames:prefix*/[{"caption":"Start: sum = 0 and the map holds {0:1}, the empty prefix, so subarrays that start at index 0 can be counted.","array":[3,4,7,2,-3,1,4,2],"vars":{"k":7,"sum":0,"freq map":"{0:1}","count":0}},{"caption":"i = 0: sum = 3. Need sum − k = -4, not seen yet. Then record sum 3.","array":[3,4,7,2,-3,1,4,2],"marks":{"0":"active"},"ptr":{"i":0},"vars":{"k":7,"sum":3,"sum − k":-4,"freq map":"{0:1, 3:1}","count":0}},{"caption":"i = 1: sum = 7. Need sum − k = 0, seen 1 time(s), so count += 1. Then record sum 7.","array":[3,4,7,2,-3,1,4,2],"marks":{"0":"path","1":"active"},"ptr":{"i":1},"ranges":[{"from":0,"to":1,"label":"sum 7"}],"vars":{"k":7,"sum":7,"sum − k":0,"freq map":"{0:1, 3:1, 7:1}","count":1}},{"caption":"i = 2: sum = 14. Need sum − k = 7, seen 1 time(s), so count += 1. Then record sum 14.","array":[3,4,7,2,-3,1,4,2],"marks":{"0":"visited","1":"visited","2":"active"},"ptr":{"i":2},"ranges":[{"from":2,"to":2,"label":"sum 7"}],"vars":{"k":7,"sum":14,"sum − k":7,"freq map":"{0:1, 3:1, 7:1, 14:1}","count":2}},{"caption":"i = 3: sum = 16. Need sum − k = 9, not seen yet. Then record sum 16.","array":[3,4,7,2,-3,1,4,2],"marks":{"0":"visited","1":"visited","2":"visited","3":"active"},"ptr":{"i":3},"vars":{"k":7,"sum":16,"sum − k":9,"freq map":"{0:1, 3:1, 7:1, 14:1, 16:1}","count":2}},{"caption":"i = 4: sum = 13. Need sum − k = 6, not seen yet. Then record sum 13.","array":[3,4,7,2,-3,1,4,2],"marks":{"0":"visited","1":"visited","2":"visited","3":"visited","4":"active"},"ptr":{"i":4},"vars":{"k":7,"sum":13,"sum − k":6,"freq map":"{0:1, 3:1, 7:1, 14:1, 16:1, 13:1}","count":2}},{"caption":"i = 5: sum = 14. Need sum − k = 7, seen 1 time(s), so count += 1. Then record sum 14.","array":[3,4,7,2,-3,1,4,2],"marks":{"0":"visited","1":"visited","2":"path","3":"path","4":"path","5":"active"},"ptr":{"i":5},"ranges":[{"from":2,"to":5,"label":"sum 7"}],"vars":{"k":7,"sum":14,"sum − k":7,"freq map":"{0:1, 3:1, 7:1, 14:2, 16:1, 13:1}","count":3}},{"caption":"i = 6: sum = 18. Need sum − k = 11, not seen yet. Then record sum 18.","array":[3,4,7,2,-3,1,4,2],"marks":{"0":"visited","1":"visited","2":"visited","3":"visited","4":"visited","5":"visited","6":"active"},"ptr":{"i":6},"vars":{"k":7,"sum":18,"sum − k":11,"freq map":"{0:1, 3:1, 7:1, 14:2, 16:1, 13:1, 18:1}","count":3}},{"caption":"i = 7: sum = 20. Need sum − k = 13, seen 1 time(s), so count += 1. Then record sum 20.","array":[3,4,7,2,-3,1,4,2],"marks":{"0":"visited","1":"visited","2":"visited","3":"visited","4":"visited","5":"path","6":"path","7":"active"},"ptr":{"i":7},"ranges":[{"from":5,"to":7,"label":"sum 7"}],"vars":{"k":7,"sum":20,"sum − k":13,"freq map":"{0:1, 3:1, 7:1, 14:2, 16:1, 13:1, 18:1, 20:1}","count":4}},{"caption":"Done: 4 subarrays sum to 7: [0…1], [2…2], [2…5], [5…7]. One pass, O(n) expected time.","array":[3,4,7,2,-3,1,4,2],"ranges":[{"from":0,"to":1,"label":"match"},{"from":2,"to":2,"label":"match"},{"from":2,"to":5,"label":"match"},{"from":5,"to":7,"label":"match"}],"vars":{"count":4}}]/*@end*/
      }
    },
    {
      id: 'more-notes',
      title: 'More from the notes: rotation, palindromes, max profit',
      html: `
<p><strong>Rotation by k.</strong> The notes rotate by shifting the whole array one place, k times (Code pp. 23–24): O(n·k), and with no <code>k %= n</code>, k = 10⁹ means 10⁹ full passes. Three reversals do it in O(n) and O(1) extra space:</p>
<pre><code class="language-java">// rotate left by k: reverse [0, k), reverse [k, n), reverse all
static void rotateLeft(int[] a, int k) {
    int n = a.length; k %= n;
    reverse(a, 0, k - 1); reverse(a, k, n - 1); reverse(a, 0, n - 1);
}
// {0..9}, k = 3 -&gt; [3, 4, 5, 6, 7, 8, 9, 0, 1, 2]; k = 1_000_000_003 gives the same</code></pre>
<p><strong>Palindromic substrings.</strong> Expanding around each centre is O(n²) comparisons. The notes' version (Code pp. 4–5) also calls <code>substring</code> and adds it to a set at every expansion step; each copy costs O(length), so the worst case (for example "aaaa…") becomes O(n³). Track the best <code>(start, end)</code> indices and build one string at the end.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>The notes' Three Sum</strong> (Code p.19): a loop bound that skips the last element and one shared set that lets an index be reused. Both confirmed by running.</li>
<li><strong>Max profit by storing every pair</strong> (Code p.6): O(n²) time <em>and</em> O(n²) memory, and <code>reduce(...).get()</code> throws <code>NoSuchElementException</code> when prices only fall (<code>{7, 6, 4, 3, 1}</code>). One pass tracking the minimum so far gives 5 for <code>{7, 1, 5, 3, 6, 4}</code> and 0 for falling prices.</li>
<li><strong>Relying on HashSet order</strong> when removing duplicates (Code pp. 24–25): see lesson 3.3; use <code>LinkedHashSet</code>.</li>
<li><strong>Sliding window on negative numbers.</strong> The window property must be monotone; for sums with negatives use prefix sums.</li>
<li><strong>Forgetting <code>freq.put(0, 1)</code></strong> in the prefix-sum count, which misses every subarray that starts at index 0.</li>
<li><strong>Storing before looking up</strong> in Two Sum, which lets an element pair with itself.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: majority vote in O(1) space, and windows that need a deque</summary><div>
<p><strong>Boyer–Moore majority vote.</strong> Boyer and Moore's MJRTY algorithm (1980) finds the element that occurs more than n/2 times, if one exists, in one pass with a single candidate and a counter: matching elements increment the counter, others decrement it, and a zero counter adopts the next element as candidate. A second pass confirms the candidate.
The notes' "more than ⌊n/3⌋ times" problem (Code p.25) uses a HashMap (O(n) space). The same cancelling idea with <strong>two</strong> candidates and two counters solves it in O(1) extra space, because at most two values can exceed n/3. Our run: <code>{1, 1, 1, 3, 3, 2, 2, 2}</code> → [1, 2]; <code>{3, 2, 3}</code> → [3].</p>
<p><strong>Sliding-window maximum.</strong> When the window must report its maximum at every step, keep a deque of indices whose values decrease from front to back. That is a monotonic deque, covered in lesson 4.4.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Three Sum must return indices, not values. What changes?" You cannot sort in place without losing indices. Either sort an array of (value, index) pairs, or use a fresh <code>HashMap</code> per anchor over the indices after it, as in the fix above.</li>
<li>"Why does your sliding window not work here?" Check monotonicity: if extending the window can both break and repair the property, switch to prefix sums or another technique.</li>
<li>Senior: "Two Sum on 10⁹ numbers that do not fit in memory?" Sort externally and use two pointers, or partition by hash into files that fit, then run the in-memory version per partition.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Match the signal to the pattern: complement lookup → hashing; sorted pairs or triples → two pointers; longest/shortest contiguous range with a monotone property → sliding window; subarray sums with negatives → prefix sums + map.',
    'Two Sum: one pass with <code>Map&lt;value, index&gt;</code>; look up the complement before storing the current element.',
    'Three Sum: sort, then two pointers per anchor, skipping duplicate anchors and partners: O(n²).',
    'The notes’ Three Sum misses triples with the last element and can reuse an index (<code>{5,1,3,9}</code>, 5 → <code>[1,1,2]</code>).',
    'Subarray-sum count: <code>count += freq[sum − k]</code>, starting with <code>freq[0] = 1</code>.',
    'Rotate by three reversals in O(n), not by k single shifts.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Which pattern fits "find the length of the longest substring with at most 2 distinct characters"?',
      choices: ['Sliding window', 'Prefix sums', 'Sort then two pointers from both ends', 'Binary search'], answer: 0,
      explain: '<p>Contiguous substring, "longest", and a property (number of distinct characters) that only gets worse as the window grows: classic sliding window, O(n).</p>' },
    { id: 'q2', type: 'mcq', prompt: 'Count the subarrays whose sum is exactly k. The array can contain negative numbers. Which approach is correct and O(n) expected?',
      choices: ['Prefix sums with a frequency map', 'A sliding window that shrinks when the sum exceeds k', 'Sorting, then two pointers', 'A stack'], answer: 0,
      explain: '<p>With negatives the window sum is not monotone, so shrinking on "too big" can skip answers. Prefix sums turn the question into "how many earlier prefixes equal sum − k?", answered by a map.</p>' },
    { id: 'q3', type: 'tf', prompt: 'In the one-pass Two Sum, you should put <code>a[i]</code> into the map before looking up <code>target − a[i]</code>.', answer: false,
      explain: '<p>False. Store after the lookup. Otherwise an element can pair with itself: <code>{3, 2, 4}</code> with target 6 would wrongly return the 3 twice.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'The notes’ Three Sum is called with <code>{5, 1, 3, 9}</code> and target 5. What does it return on JDK 25?',
      choices: ['<code>[1, 1, 2]</code>', '<code>[]</code>', '<code>[0, 1, 2]</code>', '<code>[1, 2, 3]</code>'], answer: 0,
      explain: '<p>The value 1 (index 1) is in the shared set when <code>j</code> points at 3, and the lookup finds index 1 again. 1 + 1 + 3 = 5 uses index 1 twice. There is no valid triple, so the right answer is <code>[]</code>.</p>' },
    { id: 'q5', type: 'fill', prompt: 'How many subarrays of <code>[3, 4, 7, 2, −3, 1, 4, 2]</code> sum to 7?',
      answer: '4', accept: ['four'],
      explain: '<p>[3, 4], [7], [7, 2, −3, 1] and [1, 4, 2]. The prefix sums are 0, 3, 7, 14, 16, 13, 14, 18, 20, and four of them have a matching earlier prefix 7 less.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'The notes rotate an array of n elements by k places by shifting everything one place, k times. What is the cost, and of the three-reversal method?',
      choices: ['O(n·k) versus O(n)', 'O(n) versus O(n)', 'O(k) versus O(n log n)', 'O(n²) versus O(k)'], answer: 0,
      explain: '<p>Each single shift moves n elements, repeated k times. Three reversals touch each element a constant number of times after <code>k %= n</code>.</p>' },
    { id: 'q7', type: 'scenario', stem: '<p>A teammate’s Three Sum (sort plus two pointers) returns <code>[[-1, -1, 2], [-1, 0, 1], [-1, 0, 1]]</code> for input <code>{-1, 0, 1, 2, -1, -4}</code> and target 0. A bug report says "duplicates in output".</p>',
      prompt: 'What is the most likely fix?',
      choices: ['Skip an anchor equal to the previous anchor (<code>i &gt; 0 &amp;&amp; a[i] == a[i - 1]</code>) and skip equal partners after a match', 'Collect results in a <code>HashSet&lt;Integer&gt;</code> of sums', 'Do not sort the array', 'Start <code>lo</code> at 0 instead of <code>i + 1</code>'], answer: 0,
      explain: '<p>After sorting, the two −1s are adjacent, and each starts the same search. Skipping duplicate anchors and partners gives each value triple once. (A set of triples also works but hides the cause and costs memory.)</p>' },
    { id: 'q8', type: 'fill', prompt: 'What does the sliding-window method return for <code>"abcabcbb"</code> (longest substring without repeating characters)?',
      answer: '3', accept: ['three'],
      explain: '<p>"abc" is the longest window without a repeat. The step-through shows <code>left</code> jumping past each earlier copy.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'Why does the window code check <code>p &gt;= left</code> before moving <code>left</code> to <code>p + 1</code>?',
      choices: ['An earlier copy of the character may already be outside the window, and jumping back would grow the window wrongly', 'To avoid a NullPointerException', 'To make the map smaller', 'Because characters are compared with ==' ], answer: 0,
      explain: '<p>In "abba", the second <code>a</code> finds position 0, but left is already 2. Moving left back to 1 would count "bba", which has a repeat.</p>' },
    { id: 'q10', type: 'tf', prompt: 'The notes’ max-profit method returns 0 when prices only fall, such as <code>{7, 6, 4, 3, 1}</code>.', answer: false,
      explain: '<p>False. It keeps only non-negative differences, finds none, and <code>reduce(Integer::max).get()</code> throws <code>NoSuchElementException</code>. The one-pass minimum-so-far version returns 0.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Signal → pattern: "pair with sum t", unsorted input?', back: 'Hashing: one pass, <code>Map&lt;value, index&gt;</code>, look up <code>t − a[i]</code> before storing a[i].' },
    { id: 'f2', front: 'Signal → pattern: sorted input, pairs or triples, O(1) extra space?', back: 'Two pointers from both ends; move the pointer that fixes the sum.' },
    { id: 'f3', front: 'Signal → pattern: longest/shortest contiguous range with a monotone property?', back: 'Sliding window: grow right, shrink left; O(n).' },
    { id: 'f4', front: 'Signal → pattern: subarray sum = k with negatives?', back: 'Prefix sums + frequency map, starting with {0: 1}.' },
    { id: 'f5', front: 'Three Sum complexity (sort + two pointers)?', back: 'O(n log n) sort + O(n²) scan = O(n²) time, O(1) extra (plus output).' },
    { id: 'f6', front: 'Range sum from prefix sums?', back: 'sum(a[l…r]) = P[r+1] − P[l], with P[0] = 0.' },
    { id: 'f7', front: 'Rotate left by k in O(n), O(1) space?', back: 'k %= n; reverse [0,k), reverse [k,n), reverse the whole array.' },
    { id: 'f8', front: 'Max profit in one pass?', back: 'Track the minimum price so far; best = max(best, price − min). Returns 0 if prices only fall.' },
    { id: 'f9', front: 'Two bugs in the notes’ Three Sum?', back: '<code>j &lt; length − 1</code> skips the last element; one shared set plus "first index with that value" lets an index be reused.' },
    { id: 'f10', front: 'Boyer–Moore majority vote?', back: 'One candidate + counter; +1 on match, −1 otherwise, adopt a new candidate at 0; verify in a second pass. O(n) time, O(1) space.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Regression tests for Three Sum (indices).</strong> Write JUnit-style cases that the notes’ version fails and a correct version passes. Include the expected output for each.</p>',
      hint: '<p>One case where the only triple uses the last element; one case where the only "triple" would reuse an index.</p>',
      solution: '<ul><li><code>{1, 2, 3}</code>, target 6 → <code>[0, 1, 2]</code> (notes: <code>[]</code>).</li><li><code>{1, 4, 6, 2}</code>, target 7 → <code>[0, 1, 3]</code> (notes: <code>[]</code>).</li><li><code>{5, 1, 3, 9}</code>, target 5 → <code>[]</code> (notes: <code>[1, 1, 2]</code>).</li><li>Also assert that returned indices are distinct and their values sum to the target, so the test does not depend on which valid triple is found. (All outputs checked on JDK 25.)</li></ul>' },
    { id: 'e2',
      prompt: '<p><strong>Longest substring without repeats.</strong> Implement it with a sliding window and give the results for "abcabcbb", "bbbbb", "pwwkew" and "abba".</p>',
      solution: '<p>See the method in the sliding-window section. Results: 3, 1, 3, 2 (checked on JDK 25). The "abba" case catches implementations that move <code>left</code> backwards.</p>' },
    { id: 'e3',
      prompt: '<p><strong>Fix max profit.</strong> Rewrite the notes’ <code>maxProfit</code> (all pairs stored in a list) in O(n) time and O(1) space, and say what it returns for <code>{7, 1, 5, 3, 6, 4}</code> and <code>{7, 6, 4, 3, 1}</code>.</p>',
      solution: '<pre><code class="language-java">static int maxProfit(int[] p) {\n    int min = Integer.MAX_VALUE, best = 0;\n    for (int x : p) { min = Math.min(min, x); best = Math.max(best, x - min); }\n    return best;\n}</code></pre><p>Returns 5 (buy at 1, sell at 6) and 0. The notes’ version returns 5 for the first and throws <code>NoSuchElementException</code> for the second (checked on JDK 25).</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '4–6, 19, 23–27', note: 'palindromes, max profit, Two/Three Sum, rotation, remove duplicates, ⌊n/3⌋, subarray sum; corrected' },
    { kind: 'web', title: 'Algorithms 4e, §1.4 Analysis of Algorithms (3-sum, ThreeSumFast)', publisher: 'Sedgewick & Wayne, Princeton', url: 'https://algs4.cs.princeton.edu/14analysis/', retrieved: '2026-12-07' },
    { kind: 'web', title: 'HashMap (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashMap.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'J Strother Moore, "A Linear Time Majority Vote Algorithm" (MJRTY, with R. S. Boyer)', publisher: 'University of Texas at Austin', url: 'https://www.cs.utexas.edu/~moore/best-ideas/mjrty/index.html', retrieved: '2026-12-07' },
    { kind: 'note', title: 'Verified by running', note: 'All outputs (Two Sum, the notes’ Three Sum and the fix, value triples, subarray counts, sliding-window lengths, rotations, max profit and the n/3 vote) come from Verify42.java on Temurin 25.0.5.1, 2026-12-07. AlgoViz frames were generated by running trace.js (Node 22).' }
  ]
});
