/* Lesson 4.19 — Coding-interview playbook: a problem-solving framework, plus a gallery of the notes' programs
   with bugs found and fixed. Every buggy program and every fix was run in Gallery.java (and the Phase 1
   harness, re-run) on Temurin 25.0.5.1 on 2026-12-07. */
LP.registerLesson({
  id: '4.19',
  title: 'Coding-interview playbook: a problem-solving framework and the notes’ programs, fixed',
  objectives: [
    'Apply a six-step framework: clarify, examples, brute force, optimise, code, test.',
    'Find bugs in unfamiliar code by trying edge-case inputs from a checklist.',
    'State the time and space cost of a solution, including hidden costs such as string concatenation.',
    'Rewrite the notes\' programs into correct, idiomatic Java 25.'
  ],
  sections: [
    {
      id: 'framework',
      title: 'A six-step framework',
      html: `
<p>Interviewers rarely fail candidates for not knowing an algorithm. They fail them for jumping into code, solving the wrong problem, and never testing. A simple, repeatable routine fixes all three:</p>
<ol>
<li><strong>Clarify.</strong> Restate the problem. Ask about input size, value ranges (can numbers be negative? can the sum overflow an <code>int</code>?), duplicates, empty input, and what to return when there is no answer.</li>
<li><strong>Examples.</strong> Work one normal example and one edge case by hand. This catches misunderstandings before they cost you code.</li>
<li><strong>Brute force.</strong> Say the obvious solution and its cost out loud. It proves you can solve it and gives a baseline.</li>
<li><strong>Optimise.</strong> Look for repeated work: sorting, a hash map (lesson 3.3), two pointers (lesson 4.2), a heap (4.10), DP (4.17). State the new cost.</li>
<li><strong>Code.</strong> Clear names, small helper methods, no clever tricks you cannot explain.</li>
<li><strong>Test.</strong> Run your examples through the code line by line, then the edge-case checklist below. Fix, and say what you fixed.</li>
</ol>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea: the edge-case checklist</span>
<p>Empty input · a single element · all equal / duplicates · negative numbers and zero · overflow (<code>int</code> vs <code>long</code>) · <code>null</code> · already sorted and reverse sorted · the largest n you were told about. Most bugs in the notes' programs fall to one of these.</p></aside>
<div class="callout"><span class="callout-title">Worked example: maximum profit, two ways</span>
<p>Prices <code>[7, 1, 5, 3, 6, 4]</code>, buy once and sell later. Scanning once with the lowest price so far gives <strong>5</strong> (buy at 1, sell at 6) in O(n). On <code>[7, 6, 4, 3, 1]</code> the same scan gives <strong>0</strong>, while the notes' version (Code p.6) throws <code>NoSuchElementException</code>. Both results are from JDK 25. The stepper below walks through all six steps on this problem.</p></div>`,
      widget: {
        type: 'stepper',
        title: 'The framework on "maximum profit" (Code p.6)',
        steps: [
          { title: '1. Clarify', html: '<p><strong>Problem:</strong> given daily prices, buy once and sell later to maximise profit.</p><ul><li>Can I skip trading? → yes: return 0 if no profit is possible.</li><li>Size? → up to 10<sup>5</sup> prices.</li><li>Empty or one price? → profit 0.</li></ul>', caption: 'The clarifying questions already reveal the case the notes miss: no profitable trade means 0, not an exception.' },
          { title: '2. Examples', html: '<p><code>[7, 1, 5, 3, 6, 4]</code> → buy at 1, sell at 6 → <strong>5</strong>.</p><p><code>[7, 6, 4, 3, 1]</code> → prices only fall → <strong>0</strong>.</p>', caption: 'One normal example and one edge case, worked by hand before any code.' },
          { title: '3. Brute force', html: '<p>Try every pair i &lt; j: O(n²) time. The notes do this and also store every difference in a list: O(n²) <em>memory</em> too.</p>', caption: 'Say it, give its cost, then improve it.' },
          { title: '4. Optimise', html: '<p>The best sale on day j uses the lowest price <em>before</em> j. Keep <code>minSoFar</code> while scanning once: O(n) time, O(1) memory.</p>', caption: 'The repeated work in the brute force is recomputing the minimum of the prefix; remember it instead.' },
          { title: '5. Code', html: '<pre><code class="language-java">static int maxProfit(int[] prices) {\n    int minSoFar = Integer.MAX_VALUE, best = 0;\n    for (int p : prices) {\n        minSoFar = Math.min(minSoFar, p);\n        best = Math.max(best, p - minSoFar);\n    }\n    return best;\n}</code></pre>', caption: 'Short, clear names, and the "no profit" case is handled by starting best at 0.' },
          { title: '6. Test', html: '<ul><li>[7, 1, 5, 3, 6, 4] → 5 ✓</li><li>[7, 6, 4, 3, 1] → 0 ✓ (the notes\' version throws <code>NoSuchElementException</code>)</li><li>[] → 0 ✓ (the notes\' version throws)</li></ul>', caption: 'All three results come from running both versions on JDK 25.' }
        ]
      }
    },
    {
      id: 'gallery-arrays',
      title: 'Gallery 1: array programs',
      html: `
<p>Each card shows a program from the notes. Read it, decide which input breaks it, then reveal the bugs and the fix. Every "actual" output below came from compiling and running the notes' code on JDK 25 (Phase 1 had found the same results on JDK 17).</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: testing only the example in the problem statement</span>
<p>Every program in this gallery prints the right answer for the input the notes show. The bugs appear only on the edge-case checklist: falling prices, duplicates, the last element, 13!, a negative number. Make the checklist a habit, in interviews and in code review.</p></aside>`,
      widgets: [
        {
          type: 'codecompare',
          title: 'Maximum profit (Code p.6)',
          intro: '<p>Works for <code>[7, 1, 5, 3, 6, 4]</code> (prints 5). Try prices that only fall.</p>',
          lang: 'java',
          buggy: `public static int maxProfit(int[] arr) {
    List<Integer> list = new ArrayList<>();

    for (int i = 0; i < arr.length; i++) {
        for (int j = i + 1; j < arr.length; j++) {
            int diff = arr[j] - arr[i];
            if (diff >= 0) {
                list.add(diff);
            }
        }
    }
    return list.stream().reduce(Integer::max).get();
}`,
          bugs: [
            { lines: [12], text: '<strong>Crashes when no profit exists.</strong> For <code>[7, 6, 4, 3, 1]</code>, <code>[5]</code> or <code>[]</code> the list is empty, so <code>reduce</code> returns an empty Optional and <code>get()</code> throws <code>NoSuchElementException</code>. The expected answer is 0.' },
            { lines: [4, 5, 8], text: '<strong>O(n²) time and O(n²) memory.</strong> It stores every non-negative pair difference: up to about 5 × 10<sup>9</sup> boxed list entries for 10<sup>5</sup> prices. One scan with a running minimum is O(n) and O(1).' }
          ],
          fixed: `static int maxProfit(int[] prices) {
    int minSoFar = Integer.MAX_VALUE, best = 0;
    for (int p : prices) {
        minSoFar = Math.min(minSoFar, p);       // cheapest buy so far
        best = Math.max(best, p - minSoFar);    // best sale today
    }
    return best;                                // 0 when prices only fall, or the array is empty
}`,
          fixedNote: '<p>JDK 25: 5 for <code>[7, 1, 5, 3, 6, 4]</code>, 0 for <code>[7, 6, 4, 3, 1]</code>, 0 for <code>[]</code>.</p>'
        },
        {
          type: 'codecompare',
          title: 'Three Sum, returning indexes (Code p.19)',
          intro: '<p>Return the indexes of three different elements that add up to <code>target</code>. Try <code>{1, 2, 3}</code> with target 6, and <code>{5, 1, 3, 9}</code> with target 5.</p>',
          lang: 'java',
          buggy: `public int[] threeSum(int[] arr, int target) {
    Set<Integer> s = new HashSet<>();

    for(int i=0; i< arr.length-2; i++) {
        for(int j=i+1; j< arr.length-1; j++) {
            int thirdElement = target - arr[i] - arr[j];

            if(s.contains(thirdElement)) {
                for(int k=0; k<arr.length; k++) {
                    if(arr[k] == thirdElement) {
                        int[] res = new int[] {i,j,k};
                        Arrays.sort(res);
                        return res;
                    }
                }
            }
            s.add(arr[j]);
        }
    }
    return new int[] {};
}`,
          bugs: [
            { lines: [5], text: '<strong>The last element is never used.</strong> <code>j &lt; arr.length - 1</code> stops one early, so <code>{1, 2, 3}</code> with target 6 returns <code>[]</code> although 1 + 2 + 3 = 6. Same for <code>{1, 4, 6, 2}</code> with target 7.' },
            { lines: [2, 17], text: '<strong>One set for every i.</strong> <code>s</code> is never cleared, so it holds values seen with <em>earlier</em> i, including positions that are not between i and j.' },
            { lines: [9, 10], text: '<strong>Index reuse.</strong> k is the <em>first</em> index holding the value, which can be i or j itself. <code>{5, 1, 3, 9}</code> with target 5 returns <code>[1, 1, 2]</code>: index 1 used twice, although no valid triple exists.' }
          ],
          fixed: `static int[] threeSum(int[] a, int target) {
    for (int i = 0; i < a.length; i++) {
        Map<Integer, Integer> seen = new HashMap<>();   // value -> index, only for i < k < j
        for (int j = i + 1; j < a.length; j++) {
            Integer k = seen.get(target - a[i] - a[j]);
            if (k != null) return new int[]{i, k, j};   // three distinct indexes
            seen.put(a[j], j);
        }
    }
    return new int[]{};
}   // O(n^2) time, O(n) space`,
          fixedNote: '<p>JDK 25: <code>[0, 1, 2]</code> for {1, 2, 3}/6, <code>[]</code> for {5, 1, 3, 9}/5, <code>[0, 1, 3]</code> for {1, 4, 6, 2}/7. If values rather than indexes are wanted, sort and use two pointers (lesson 4.2).</p>'
        },
        {
          type: 'codecompare',
          title: 'Second highest number (Code p.12)',
          intro: '<p>Prints 6 for <code>{3, 5, 9, 1, 5, 2, 6}</code>. Try <code>{9, 9, 6}</code>, then <code>{7, 7}</code>.</p>',
          lang: 'java',
          buggy: `int[] arr = {3,5,9,1,5,2,6};
System.out.println(Arrays.stream(arr).boxed()
        .sorted(Comparator.reverseOrder())
        .skip(1)
        .findFirst().get());`,
          bugs: [
            { lines: [3, 4], text: '<strong>Duplicates of the maximum.</strong> For <code>{9, 9, 6}</code> it skips one 9 and prints the other: <strong>9</strong>. "Second highest" almost always means the second highest <em>distinct</em> value, 6. Clarify this in step 1.' },
            { lines: [5], text: '<strong><code>get()</code> on a possibly empty Optional.</strong> With fewer than two values (or fewer than two distinct ones after a fix) it throws. Return <code>OptionalInt</code>, or document the exception.' },
            { lines: [3], text: '<strong>O(n log n) to find one value.</strong> A single pass is O(n) and O(1) memory.' }
          ],
          fixed: `static OptionalInt secondHighest(int[] arr) {
    Integer first = null, second = null;
    for (int x : arr) {
        if (first == null || x > first) { second = first; first = x; }
        else if (x < first && (second == null || x > second)) second = x;   // skip copies of the max
    }
    return second == null ? OptionalInt.empty() : OptionalInt.of(second);
}`,
          fixedNote: '<p>JDK 25: 6 for {9, 9, 6}, {6, 9, 9} and {3, 5, 9, 1, 5, 2, 6}; empty for {7, 7} and {}. A stream fix also works: add <code>.distinct()</code> before sorting and return the <code>Optional</code>.</p>'
        },
        {
          type: 'codecompare',
          title: 'Rotate an array by k (Code pp.23–24)',
          intro: '<p>Correct output for the sample. Think about n = 100,000 and k = 50,000, and about k larger than n.</p>',
          lang: 'java',
          buggy: `public static void rightShift(int[] arr, int n, int k) {
    for (int i = 0; i < k; i++) {
        int j;
        int temp = arr[n - 1];

        /* shift the elements 1 position to the right */
        for (j = n - 1; j > 0; j--) {
            arr[j] = arr[j - 1];
        }

        /* place the last element at the first */
        arr[j] = temp;
    }
    System.out.println(Arrays.toString(arr));
}`,
          bugs: [
            { lines: [2, 7], text: '<strong>O(n · k).</strong> Each of the k rounds moves all n elements. For n = 100,000 and k = 50,000 that is 5,000,000,000 moves, about 4.6 s on our machine (JDK 25).' },
            { lines: [2], text: '<strong>No <code>k %= n</code>.</strong> Rotating by n changes nothing, so k = 1,000,000,003 on 10 elements does a billion rounds of useless work.' }
          ],
          fixed: `static void rotateRight(int[] a, int k) {
    int n = a.length;
    if (n == 0) return;
    k %= n;                               // rotating by n is a no-op
    reverse(a, 0, n - 1);                 // [0..9] -> [9..0]
    reverse(a, 0, k - 1);                 // first k back in order
    reverse(a, k, n - 1);                 // the rest back in order
}
static void reverse(int[] a, int i, int j) {
    while (i < j) { int t = a[i]; a[i++] = a[j]; a[j--] = t; }
}`,
          fixedNote: '<p>JDK 25: [7, 8, 9, 0, 1, 2, 3, 4, 5, 6] for k = 3 and for k = 1,000,000,003; 200,000 element writes for n = 100,000 and k = 50,000. O(n) time, O(1) extra space.</p>'
        }
      ]
    },
    {
      id: 'gallery-numbers',
      title: 'Gallery 2: numbers and overflow',
      html: `
<p>Java's <code>int</code> and <code>long</code> wrap around silently on overflow. The <code>Math.*Exact</code> methods (<code>addExact</code>, <code>multiplyExact</code>, <code>toIntExact</code>) throw <code>ArithmeticException</code> instead. Use them whenever a wrong number is worse than an error.</p>`,
      widgets: [
        {
          type: 'codecompare',
          title: 'Iterative factorial (Code p.28)',
          intro: '<p><code>factorial(5)</code> prints 120. Try 13.</p>',
          lang: 'java',
          buggy: `public static long factorial(int n) {
    int fact = 1;
    for (int i = 1; i <= n; i++) {
        fact = fact * i;
    }

    return fact;
}`,
          bugs: [
            { lines: [2, 4], text: '<strong>Accumulates in an <code>int</code> while returning <code>long</code>.</strong> 13! = 6,227,020,800 does not fit in an int; the program returns <strong>1932053504</strong> (JDK 25). The <code>long</code> return type only hides the bug.' },
            { lines: [1], text: '<strong>No input check.</strong> A negative n silently returns 1. And even a <code>long</code> overflows after 20!.' }
          ],
          fixed: `static long factorial(int n) {
    if (n < 0) throw new IllegalArgumentException("n < 0");
    long f = 1;
    for (int i = 2; i <= n; i++)
        f = Math.multiplyExact(f, i);     // throws ArithmeticException after 20!
    return f;
}   // use BigInteger if you need 21! and beyond`,
          fixedNote: '<p>JDK 25: 6227020800 for 13, 2432902008176640000 for 20, <code>ArithmeticException: long overflow</code> for 21.</p>'
        },
        {
          type: 'codecompare',
          title: 'Reverse a number (Code pp.1–2)',
          intro: '<p>Input 123. Read the print statement carefully, then try −123 and 1534236469.</p>',
          lang: 'java',
          buggy: `private static void reverseNumber(int num) {
    int sum = 0;

    while(num > 0) {
        int rem = num % 10;
        sum = sum * 10 + rem;
        num = num/10;
    }

    System.out.println("Reversed number of " + num + " is: " + sum);
}`,
          bugs: [
            { lines: [10], text: '<strong>Prints the wrong input.</strong> The loop has reduced <code>num</code> to 0, so the output is "Reversed number of 0 is: 321".' },
            { lines: [4], text: '<strong>Negative input.</strong> The loop never runs for −123, so the "reverse" is 0.' },
            { lines: [6], text: '<strong>Silent overflow.</strong> 1534236469 reversed is 9,646,324,351, which does not fit in an int; it prints 1056389759.' }
          ],
          fixed: `static int reverse(int num) {
    long rev = 0;
    for (int n = num; n != 0; n /= 10)
        rev = rev * 10 + n % 10;          // % keeps the sign, so negatives work
    return Math.toIntExact(rev);          // throws instead of returning garbage
}   // trailing zeros vanish: 120 -> 21. Say so, or return a String.`,
          fixedNote: '<p>JDK 25: 321 for 123, −321 for −123, 21 for 120, <code>ArithmeticException: integer overflow</code> for 1534236469.</p>'
        },
        {
          type: 'codecompare',
          title: 'Binary search midpoint (Code p.23)',
          intro: '<p>Correct on every small array. What happens when <code>l + r</code> exceeds 2<sup>31</sup> − 1?</p>',
          lang: 'java',
          buggy: `public static int binarySearch(int[] a, int x) {
    int l = 0;
    int r = a.length - 1;
    while (l <= r) {
        int m = (l + r) / 2;
        if (a[m] == x)
            return m;
        else if (a[m] < x)
            l = m + 1;
        else
            r = m - 1;
    }
    return -1;
}`,
          bugs: [
            { lines: [5], text: '<strong>Overflowing midpoint.</strong> With l = 1,500,000,000 and r = 2,000,000,000, <code>l + r</code> wraps to a negative number and <code>(l + r) / 2</code> = −397,483,648, so <code>a[m]</code> throws. It needs arrays of about 2<sup>30</sup> elements. Joshua Bloch reported in 2006 that the JDK\'s own binary search had this bug for about nine years. Merge sort in the same notes (p.21) already uses the safe form.' }
          ],
          fixed: `int m = (l + r) >>> 1;          // the JDK's Arrays.binarySearch form
// or: int m = l + (r - l) / 2;`,
          fixedNote: '<p>JDK 25: both forms give 1,750,000,000 for the values above. See lesson 4.6 for the variants (lower and upper bound).</p>'
        }
      ]
    },
    {
      id: 'gallery-structures',
      title: 'Gallery 3: the notes’ data-structure code',
      html: `
<p>Two bugs from the Data Structures notes that are easy to miss because the demo inputs never trigger them. (The notes' hash map is dissected in lesson 3.3, and their egg-drop recursion in lesson 4.17.)</p>`,
      widgets: [
        {
          type: 'codecompare',
          title: 'CustomArrayList growth (Data Structures pp.3–4)',
          intro: '<p>The list starts with 10 slots. Add an 11th element.</p>',
          lang: 'java',
          buggy: `public void add(T element) {
    ensureCapacity(this.size + 1);
    this.array[size] = element;
    this.size++;
}

public void ensureCapacity(int minCapacity) {
    int oldCapacity = this.array.length;

    if (minCapacity > oldCapacity) {
        int newCapacity = oldCapacity * 2;
        if (minCapacity > newCapacity)
            newCapacity = minCapacity;

        Arrays.copyOf(this.array, newCapacity);
    }
}`,
          bugs: [
            { lines: [15], text: '<strong>The new array is thrown away.</strong> <code>Arrays.copyOf</code> returns a <em>new</em> array; it does not resize the old one. Without <code>this.array = …</code> the list never grows, and the 11th <code>add</code> throws <code>ArrayIndexOutOfBoundsException: Index 10 out of bounds for length 10</code> (JDK 25).' },
            { lines: [11], text: '<strong>Not the JDK\'s growth factor.</strong> The notes present this as a model of ArrayList, which grows by about 1.5× (old + old/2), not 2×. Lesson 3.2 covers growth.' }
          ],
          fixed: `public void add(T element) {
    if (size == array.length)
        array = Arrays.copyOf(array, array.length + (array.length >> 1));   // assign the result!
    array[size++] = element;
}`,
          fixedNote: '<p>JDK 25: 11 adds succeed and the capacity becomes 15.</p>'
        },
        {
          type: 'codecompare',
          title: 'Removing a loop from a linked list (Data Structures p.8)',
          intro: '<p>List 1→2→3→4→5, and 5 points back to 3. Floyd\'s algorithm correctly finds the loop start, 3. Now "remove the loop".</p>',
          lang: 'java',
          buggy: `public void removeLoop(Node loopStartNode) {
    loopStartNode.next = null;
}`,
          bugs: [
            { lines: [2], text: '<strong>Cuts in the wrong place.</strong> Setting the loop start\'s <code>next</code> to null breaks the list right after 3, so 4 and 5 are lost: the list becomes 1→2→3 (JDK 25). The link to cut is the one that <em>closes</em> the loop: the last node, whose <code>next</code> is the loop start.' }
          ],
          fixed: `public void removeLoop(Node loopStart) {
    Node p = loopStart;
    while (p.next != loopStart) p = p.next;   // walk round the cycle to its last node
    p.next = null;
}`,
          fixedNote: '<p>JDK 25: the list becomes 1→2→3→4→5. It also works when the loop goes back to the head (1→2→3→1 becomes 1→2→3). Lesson 4.3 covers Floyd\'s cycle detection.</p>'
        }
      ]
    },
    {
      id: 'idioms',
      title: 'Hidden costs and modern idioms',
      html: `
<p><strong>Count the hidden costs.</strong> A line of code is not O(1) just because it is one line:</p>
<ul><li><code>s += c</code> in a loop copies the whole string every time, so building an n-character string is O(n²). On our machine, 80,000 appends took about 571 ms with <code>+=</code> and under 1 ms with a <code>StringBuilder</code> (one illustrative run on JDK 25, not a benchmark; see lesson 5.8 for measuring properly). The notes' palindrome check (Code p.3) builds its reversed string this way.</li>
<li>Creating and hashing a k-character <code>substring</code> costs O(k). The notes' "all palindromic substrings" (Code pp.4–5) does that at every expansion step, so it is O(n³) in the worst case instead of O(n²).</li>
<li><code>list.remove(0)</code> on an <code>ArrayList</code> shifts every element (O(n)); <code>contains</code> on a <code>List</code> scans (O(n)); <code>PriorityQueue.remove(Object)</code> is O(n) (lesson 4.10).</li>
<li>Recursion has a cost too: stack depth (lessons 4.13 and 4.17 show <code>StackOverflowError</code> at around 10,000 frames).</li></ul>
<p><strong>Modern idioms that make answers shorter and safer</strong> (Java 25):</p>
<pre><code class="language-java">counts.merge(word, 1, Integer::sum);                 // instead of containsKey + get + put
record Point(int x, int y) {}                         // equals/hashCode/toString for free (lesson 1.6)
List&lt;String&gt; names = people.stream().map(Person::name).toList();   // Java 16+, unmodifiable
int total = Math.addExact(a, b);                      // fail loudly on overflow
Map&lt;String, Integer&gt; ordered = new LinkedHashMap&lt;&gt;(); // when output order matters</code></pre>
<p>Never present <code>HashMap</code> or <code>HashSet</code> iteration order as a program's output. The notes do that for "duplicate letters" (Code p.11, printed as [a, e, i, v]; the actual order on JDK 25 is [a, e, v, i]) and for "remove duplicates" (Code pp.24–25). Lesson 3.3 explains why the order is what it is.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes, collected</span><ul>
<li>Coding before clarifying: you solve "second highest" when the interviewer meant "second highest distinct".</li>
<li>Testing only the happy path given in the problem.</li>
<li>Claiming O(n) while hiding O(n) work inside the loop (<code>+=</code>, <code>substring</code>, <code>remove(0)</code>, <code>contains</code> on a list).</li>
<li>Using <code>int</code> for sums, products and factorials without thinking about the range.</li>
<li>Calling <code>Optional.get()</code> without handling the empty case.</li>
<li>Printing hash-based collections and treating their order as part of the answer.</li></ul></aside>
<details class="deeper"><summary>🔬 Go deeper: what interviewers score, and talking through trade-offs</summary><div>
<p>Prepare as if you are judged on more than "did it pass": understanding the problem (did you clarify?), the approach (did you compare options and their costs?), code quality (names, structure), testing (did you find your own bugs?) and communication. The six steps give each of those a visible moment. Lesson 21.4 covers interview strategy as a whole.</p>
<p><strong>Trade-offs out loud.</strong> "A hash map makes this O(n) time but O(n) memory; sorting first is O(n log n) and O(1) extra. With 10<sup>9</sup> items and little memory I would sort." That sentence is worth more than silently choosing the right answer.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li><strong>"Here is a colleague's code. What breaks?"</strong> This is the senior version of the coding interview, and the gallery is practice for it. Read for intent first, then run the edge-case checklist against each branch: empty, one element, duplicates, negatives, overflow, the last index.</li>
<li>Phrase findings as a reviewer would (lesson 21.1): the input that breaks it, what happens, the fix, and how a test would catch it.</li>
<li>When you find a bug in your own interview code, say so and fix it: it shows exactly the testing habit the interviewer is looking for.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Six steps: clarify, examples, brute force, optimise, code, test. Say the cost of each solution out loud.',
    'The edge-case checklist (empty, one element, duplicates, negatives, overflow, null, sorted/reversed, huge n) breaks almost every program in the notes.',
    'Use <code>Math.addExact</code>/<code>multiplyExact</code>/<code>toIntExact</code> or <code>long</code>/<code>BigInteger</code> where overflow is possible: 13! in an int is 1932053504.',
    'Count hidden costs: <code>+=</code> on strings, <code>substring</code>, <code>remove(0)</code> and <code>List.contains</code> are all O(n).',
    'Never treat HashMap/HashSet iteration order as output; never call <code>Optional.get()</code> without handling empty.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'The notes\' <code>maxProfit</code> is called with <code>[7, 6, 4, 3, 1]</code>. What happens?',
      choices: ['It throws <code>NoSuchElementException</code>', 'It returns 0', 'It returns −1', 'It returns 6'], answer: 0,
      explain: '<p>Prices only fall, so no difference is ≥ 0, the list is empty, and <code>reduce(...).get()</code> throws. The expected answer is 0. Verified on JDK 25.</p>' },
    { id: 'q2', type: 'mcq', prompt: 'What does the notes\' iterative <code>factorial(13)</code> return (int accumulator, long return type)?',
      choices: ['1932053504', '6227020800', '−1', 'It throws <code>ArithmeticException</code>'], answer: 0,
      explain: '<p>The product is computed in an int and wraps silently: 1932053504. The true value is 6,227,020,800. <code>Math.multiplyExact</code> on a long gives the right value.</p>' },
    { id: 'q3', type: 'fill', prompt: 'What is the maximum profit for prices <code>[7, 1, 5, 3, 6, 4]</code> (one buy, one later sell)?',
      answer: '5', accept: ['five'],
      explain: '<p>Buy at 1, sell at 6. The min-so-far scan returns 5 in O(n).</p>' },
    { id: 'q4', type: 'mcq', prompt: 'The notes\' second-highest stream (sort descending, skip 1) runs on <code>{9, 9, 6}</code>. What does it print?',
      choices: ['9', '6', 'It throws', '0'], answer: 0,
      explain: '<p>It skips one 9 and returns the other. Add <code>distinct()</code>, or use a one-pass loop that ignores copies of the maximum, to get 6.</p>' },
    { id: 'q5', type: 'tf', prompt: 'Building a string with <code>s += c</code> inside a loop of n iterations takes O(n) time overall.', answer: false,
      explain: '<p>False. Strings are immutable, so each <code>+=</code> creates a new string and copies the old characters: O(n²) in total. Use a <code>StringBuilder</code>.</p>' },
    { id: 'q6', type: 'scenario', stem: '<p>In a code review you see a rotation helper that shifts an array right by one position, k times. It is called with arrays of 100,000 elements and k up to about two billion (k is derived from a timestamp).</p>',
      prompt: 'What should your review comment say?',
      choices: ['It is O(n·k) and k is not reduced modulo n; use <code>k %= n</code> and the three-reversal rotation, O(n)', 'Looks fine: rotation is always O(n)', 'Replace the array with a LinkedList so each shift is O(1)', 'Run it in a parallel stream'], answer: 0,
      explain: '<p>n = 100,000 and k = 50,000 already means 5 × 10<sup>9</sup> moves (4.6 s in our run). <code>k %= n</code> plus three reversals does about 2n writes. Parallelism does not fix the algorithm.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'Why does <code>int m = (l + r) / 2;</code> fail for very large arrays?',
      choices: ['<code>l + r</code> overflows int and becomes negative', 'Integer division rounds the wrong way', 'It is slower than <code>&gt;&gt;&gt; 1</code>', 'It cannot handle odd lengths'], answer: 0,
      explain: '<p>With l = 1.5 × 10<sup>9</sup> and r = 2 × 10<sup>9</sup>, the sum wraps and m = −397,483,648. Use <code>(l + r) &gt;&gt;&gt; 1</code> or <code>l + (r - l) / 2</code>.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'The notes\' <code>CustomArrayList</code> calls <code>Arrays.copyOf(this.array, newCapacity);</code> when full. What happens on the 11th <code>add</code>?',
      choices: ['<code>ArrayIndexOutOfBoundsException</code>, because the copy is never assigned back', 'The array doubles to 20 slots', 'The array grows to 15 slots', 'The element is silently dropped'], answer: 0,
      explain: '<p><code>Arrays.copyOf</code> returns a new array; the code discards it, so the old 10-slot array is still used. Write <code>this.array = Arrays.copyOf(...)</code>.</p>' },
    { id: 'q9', type: 'tf', prompt: 'In the framework, you should write the brute-force solution\'s cost down even if you plan to optimise it immediately.', answer: true,
      explain: '<p>True. Saying the baseline and its cost shows you can solve the problem and gives a reference point for the optimisation.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'The six steps?', back: 'Clarify → examples → brute force (with its cost) → optimise → code → test with edge cases.' },
    { id: 'f2', front: 'Edge-case checklist?', back: 'Empty, single element, duplicates/all equal, negatives and zero, overflow, null, sorted and reverse-sorted, the largest n.' },
    { id: 'f3', front: 'Max profit in O(n)?', back: 'Scan once, tracking the minimum price so far and the best price − min. Start best at 0.' },
    { id: 'f4', front: 'Overflow-safe arithmetic in Java?', back: 'Math.addExact, multiplyExact, toIntExact (throw ArithmeticException), or long/BigInteger. 13! overflows int; 21! overflows long.' },
    { id: 'f5', front: 'Safe binary-search midpoint?', back: '<code>(l + r) &gt;&gt;&gt; 1</code> or <code>l + (r - l) / 2</code>.' },
    { id: 'f6', front: 'Rotate an array by k in O(n), O(1) space?', back: 'k %= n; reverse all; reverse the first k; reverse the rest.' },
    { id: 'f7', front: 'Hidden O(n) operations?', back: 'String +=, substring + hashing, ArrayList.remove(0), List.contains, PriorityQueue.remove(Object).' },
    { id: 'f8', front: 'Arrays.copyOf pitfall?', back: 'It returns a new array. Assign it: <code>array = Arrays.copyOf(array, n)</code>.' },
    { id: 'f9', front: 'Removing a linked-list loop correctly?', back: 'Find the loop start (Floyd), walk to the node whose next is the loop start, set that node\'s next to null.' },
    { id: 'f10', front: 'Three Sum with indexes, correctly?', back: 'For each i, a fresh map of value → index for k between i and j; O(n²). For values, sort plus two pointers.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Fix three programs.</strong> Without looking at the cards, fix (a) the notes\' max profit, (b) the iterative factorial, (c) reverse-a-number. For each, give one input that breaks the original and the expected output after your fix.</p>',
      solution: '<p>(a) <code>[7, 6, 4, 3, 1]</code>: original throws, fixed returns <strong>0</strong>. (b) 13: original 1932053504, fixed <strong>6227020800</strong> (21 should throw). (c) −123: original prints "Reversed number of −123 is: 0", fixed returns <strong>−321</strong>; 1534236469 should throw instead of printing 1056389759. All from JDK 25 runs.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Three Sum regression tests.</strong> Write three JUnit-style test cases that the notes\' <code>threeSum</code> fails and a correct version passes.</p>',
      hint: '<p>Use the last element, a value that appears at index i itself, and an array with no answer.</p>',
      solution: '<p>(1) <code>{1, 2, 3}</code>, target 6 → expect <code>[0, 1, 2]</code> (notes: <code>[]</code>). (2) <code>{1, 4, 6, 2}</code>, target 7 → expect a valid triple such as <code>[0, 1, 3]</code> (notes: <code>[]</code>). (3) <code>{5, 1, 3, 9}</code>, target 5 → expect <code>[]</code> (notes: <code>[1, 1, 2]</code>, index reused). Assert that the three indexes are distinct and that their values sum to the target, rather than one exact triple.</p>' },
    { id: 'e3',
      prompt: '<p><strong>Review comment.</strong> Write the code-review comment you would leave on the notes\' <code>removeLoop</code>, including a failing input and a test.</p>',
      solution: '<p>"<code>removeLoop</code> cuts after the loop start, so nodes inside the cycle are lost: for 1→2→3→4→5→(3) the list becomes 1→2→3 instead of 1→2→3→4→5. Walk from the loop start to the node whose <code>next</code> is the loop start and null that link. Test: build that list, call removeLoop, assert the values are [1, 2, 3, 4, 5] and that Floyd detection now returns null; add a case where the loop returns to the head."</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '1–2, 6, 11–12, 19, 23–25, 28', note: 'programs in the gallery; bugs confirmed by running (Phase 1 on JDK 17, re-run on JDK 25)' },
    { kind: 'pdf', file: 'Data_Structures_29Dec25.pdf', pages: '3–4, 8', note: 'CustomArrayList growth bug; removeLoop bug' },
    { kind: 'web', title: 'J. Bloch, "Extra, Extra – Read All About It: Nearly All Binary Searches and Mergesorts are Broken" (2006)', publisher: 'Google Research blog', url: 'https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Math (Java SE 25 API): addExact, multiplyExact, toIntExact', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Math.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Stream (Java SE 25 API): toList (since 16, unmodifiable)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/Stream.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Arrays.java (source): binarySearch midpoint, copyOf', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/Arrays.java', retrieved: '2026-12-02' },
    { kind: 'web', title: 'ArrayList.java (source): growth by old + old/2', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/master/src/java.base/share/classes/java/util/ArrayList.java', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Every buggy program and every fix in the gallery (Gallery.java), the Phase 1 harness (re-run), and the string-concatenation timing (Concat.java, one illustrative run) were run on Eclipse Temurin 25.0.5.1 on 2026-12-07.' }
  ]
});
