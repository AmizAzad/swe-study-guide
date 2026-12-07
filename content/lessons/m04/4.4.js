/* Lesson 4.4 — Stacks & queues: monotonic stack, deque tricks, queue from two stacks.
   Facts: Java SE 25 javadoc (Queue, Deque, ArrayDeque, Stack), OpenJDK ArrayDeque.java (jdk-25-ga, jdk8u),
   algs4 §1.3, Erickson's amortized-analysis notes, the all-nearest-smaller-values stack algorithm.
   Every output was produced by Verify44.java on Temurin 25.0.5.1 (2026-12-07). Ring-buffer frames were dumped
   from a real ArrayDeque by RingTrace.java; next-greater frames come from trace-nge.js (Node 22). */
LP.registerLesson({
  id: '4.4',
  title: 'Stacks & queues: monotonic stack, deque tricks, queue from two stacks',
  objectives: [
    'Use <code>ArrayDeque</code> as a stack and as a queue, and pick between the throwing and the null-returning methods.',
    'Explain how ArrayDeque’s circular array wraps around and grows.',
    'Solve next-greater-element problems with a monotonic stack in O(n).',
    'Build a queue from two stacks and argue that each operation is amortized O(1).',
    'Replace legacy <code>Stack</code> and <code>Vector</code> in existing code.'
  ],
  sections: [
    {
      id: 'adt',
      title: 'Two disciplines: LIFO and FIFO',
      html: `
<p>A <strong>stack</strong> is a pile of plates: you add and remove at the top, so the last one in is the first one out (LIFO). Undo history, the call stack and bracket matching are stacks.
A <strong>queue</strong> is the line at a coffee shop: join at the back, leave from the front (FIFO). Task queues, breadth-first search (lesson 4.13) and buffers between producers and consumers are queues.</p>
<p>In Java, one class does both jobs well: <code>ArrayDeque</code>, a <dfn data-g="deque">deque</dfn> (double-ended queue) that can add and remove at either end in amortized O(1). Its javadoc says it is likely to be faster than <code>Stack</code> used as a stack and faster than <code>LinkedList</code> used as a queue. It forbids <code>null</code> elements.</p>
<pre><code class="language-java">Deque&lt;Integer&gt; stack = new ArrayDeque&lt;&gt;();
stack.push(1); stack.push(2); stack.push(3);   // [3, 2, 1]: the head is the top
stack.pop();                                     // 3

Queue&lt;Integer&gt; queue = new ArrayDeque&lt;&gt;();
queue.offer(1); queue.offer(2); queue.offer(3);  // [1, 2, 3]
queue.poll();                                    // 1</code></pre>
<p>The <code>Queue</code> javadoc defines two forms of each operation. Pick deliberately:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Operation</th><th scope="col">Throws when it cannot</th><th scope="col">Returns a special value</th></tr></thead><tbody>
<tr><td>Insert</td><td><code>add(e)</code></td><td><code>offer(e)</code> (false if a bounded queue is full)</td></tr>
<tr><td>Remove</td><td><code>remove()</code></td><td><code>poll()</code> (null if empty)</td></tr>
<tr><td>Examine</td><td><code>element()</code></td><td><code>peek()</code> (null if empty)</td></tr></tbody></table></div>
<p>On an empty ArrayDeque, <code>remove()</code>, <code>element()</code> and <code>pop()</code> throw <code>NoSuchElementException</code>, while <code>poll()</code> and <code>peek()</code> return <code>null</code>. That null return is one reason the class rejects null elements: a stored null would be indistinguishable from "empty".</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: <code>Stack</code> and <code>Vector</code></span>
<p><code>java.util.Stack</code> extends <code>Vector</code>, whose methods are all synchronized. The Stack javadoc itself says the <code>Deque</code> interface and its implementations "should be used in preference to this class". Replace <code>new Stack&lt;&gt;()</code> with <code>new ArrayDeque&lt;&gt;()</code> typed as <code>Deque</code>.
Two behaviour differences to check when migrating: an empty <code>Stack.pop()</code> throws <code>EmptyStackException</code> while <code>ArrayDeque.pop()</code> throws <code>NoSuchElementException</code>; and Stack iterates bottom-to-top (it is a Vector), while an ArrayDeque used with push iterates top-to-bottom.</p></aside>`
    },
    {
      id: 'ring-buffer',
      title: 'Inside ArrayDeque: a ring buffer',
      html: `
<p>ArrayDeque stores elements in an array used as a circle, a <dfn data-g="ring-buffer">ring buffer</dfn>. <code>head</code> is the index of the first element and <code>tail</code> is the next free slot at the back. Adding at the back writes at <code>tail</code> and moves it forward; when it runs off the end of the array it wraps to index 0. Removing from the front nulls the slot and moves <code>head</code> forward. Nothing is ever shifted, which is why both ends are O(1).</p>
<p>From the JDK 25 source and a reflection dump of a real instance:</p>
<ul>
<li><code>new ArrayDeque&lt;&gt;()</code> allocates <strong>17</strong> slots to hold 16 elements; one slot always stays empty so that <code>head == tail</code> means "empty".</li>
<li>When full, it grows by old + 2 slots while the array is under 64, then by 50%. Measured: 17 → 36 → 74 → 111 → 166 → 249 → 373.</li>
<li>Capacity is <strong>not</strong> a power of two. Index wrap-around uses small helper methods rather than a bit mask.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: wrap-around with 17 slots and head = 15</span>
<p>Make the deque empty with head = tail = 15, then call <code>addLast</code> with A, B, C, D. They land in slots <strong>15, 16, 0 and 1</strong>, and tail ends at 2. Step through the real array below.</p></div>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: power-of-two ArrayDeque (JDK 8)</span>
<p>The notes say ArrayDeque capacity "is always a power of two" (DS p.2). That was JDK 8: its source required a power-of-two array, wrapped indices with a bit mask and grew with <code>doubleCapacity()</code>. The JDK 9 rewrite dropped the power-of-two rule; JDK 9 and 11 allocated 16 slots by default and current JDKs allocate 16 + 1.</p></aside>`,
      widget: {
        type: 'algoviz', kind: 'array',
        title: 'A real ArrayDeque’s backing array',
        intro: '<p>Each frame was dumped by reflection from a <code>java.util.ArrayDeque</code> on JDK 25 after the operation shown.</p>',
        legend: { active: 'slot just written', visited: 'holds an element' },
        frames: /*@frames:ring*/[{"caption":"A real ArrayDeque with 17 slots after 15 addLast + 15 pollFirst: empty, with head = tail = 15. (- marks an empty slot)","array":["-","-","-","-","-","-","-","-","-","-","-","-","-","-","-","-","-"],"marks":{},"ptr":{"head tail":15},"vars":{"head":15,"tail":15,"size":0,"slots":17}},{"caption":"addLast(A) stores it in slot 15, then tail moves to 16.","array":["-","-","-","-","-","-","-","-","-","-","-","-","-","-","-","A","-"],"marks":{"15":"active"},"ptr":{"head":15,"tail":16},"vars":{"head":15,"tail":16,"size":1,"slots":17}},{"caption":"addLast(B) stores it in slot 16, then tail moves to 0: it wrapped round to the start.","array":["-","-","-","-","-","-","-","-","-","-","-","-","-","-","-","A","B"],"marks":{"15":"visited","16":"active"},"ptr":{"head":15,"tail":0},"vars":{"head":15,"tail":0,"size":2,"slots":17}},{"caption":"addLast(C) stores it in slot 0, then tail moves to 1.","array":["C","-","-","-","-","-","-","-","-","-","-","-","-","-","-","A","B"],"marks":{"0":"active","15":"visited","16":"visited"},"ptr":{"head":15,"tail":1},"vars":{"head":15,"tail":1,"size":3,"slots":17}},{"caption":"addLast(D) stores it in slot 1, then tail moves to 2.","array":["C","D","-","-","-","-","-","-","-","-","-","-","-","-","-","A","B"],"marks":{"0":"visited","1":"active","15":"visited","16":"visited"},"ptr":{"head":15,"tail":2},"vars":{"head":15,"tail":2,"size":4,"slots":17}},{"caption":"pollFirst() returns A from slot 15 and nulls it; head moves to 16.","array":["C","D","-","-","-","-","-","-","-","-","-","-","-","-","-","-","B"],"marks":{"0":"visited","1":"visited","16":"visited"},"ptr":{"head":16,"tail":2},"vars":{"head":16,"tail":2,"size":3,"slots":17}},{"caption":"addFirst(Z) steps head back from 16 to 15 and stores Z there.","array":["C","D","-","-","-","-","-","-","-","-","-","-","-","-","-","Z","B"],"marks":{"0":"visited","1":"visited","15":"active","16":"visited"},"ptr":{"head":15,"tail":2},"vars":{"head":15,"tail":2,"size":4,"slots":17}}]/*@end*/
      }
    },
    {
      id: 'monotonic-stack',
      title: 'Monotonic stack: next greater element in O(n)',
      html: `
<p>Problem: for each element, find the first element to its right that is bigger (or −1). The brute force scans right from every index: Θ(n²) for a falling array.</p>
<p>A <dfn data-g="monotonic-stack">monotonic stack</dfn> does it in one pass. Keep a stack of indices that are still waiting for an answer; their values decrease from bottom to top. When a new value arrives, it is the answer for every waiting index with a smaller value, so pop those and record it. Then push the new index.</p>
<pre><code class="language-java">static int[] nextGreater(int[] a) {
    int[] res = new int[a.length];
    Arrays.fill(res, -1);
    Deque&lt;Integer&gt; st = new ArrayDeque&lt;&gt;();            // indices; values decrease bottom to top
    for (int i = 0; i &lt; a.length; i++) {
        while (!st.isEmpty() &amp;&amp; a[st.peek()] &lt; a[i])
            res[st.pop()] = a[i];                       // a[i] answers everyone smaller
        st.push(i);
    }
    return res;                                         // indices left on the stack keep -1
}</code></pre>
<p>Why O(n) when there is a loop inside a loop? Every index is pushed exactly once and popped at most once, so the inner loop runs at most n times <em>in total</em>. This is an aggregate (amortized) argument from lesson 4.1, and it is how the classic stack algorithm for "all nearest smaller values" is shown to be linear.</p>
<div class="callout"><span class="callout-title">Worked example: next greater element of [2, 1, 2, 4, 3]</span>
<p>At i = 2 (value 2) pop index 1 (value 1 → 2). At i = 3 (value 4) pop index 2 (→ 4) and index 0 (→ 4). Indices 3 and 4 are never popped, so they get −1. <strong>Result [4, 2, 4, −1, −1].</strong></p>
<p>Change "value" to "distance in days" and you have <em>daily temperatures</em>: [73, 74, 75, 71, 69, 72, 76, 73] → [1, 1, 4, 2, 1, 1, 0, 0].</p></div>`,
      widget: {
        type: 'algoviz', kind: 'array',
        title: 'Next greater element with a monotonic stack',
        intro: '<p>Generated by running the method above on [2, 1, 2, 4, 3]. The panel shows the stack after each step.</p>',
        legend: { active: 'current index', visited: 'waiting on the stack', swap: 'just popped', done: 'answer known' },
        frames: /*@frames:nge*/[{"caption":"Scan left to right. The stack holds indices still waiting for a bigger value; their values decrease from bottom to top.","array":[2,1,2,4,3],"vars":{"stack (bottom→top, indices)":"[]","stack values":"[]","result":"[-1, -1, -1, -1, -1]"}},{"caption":"i = 0, value 2. Stack is empty.","array":[2,1,2,4,3],"marks":{"0":"active"},"ptr":{"i":0},"vars":{"stack (bottom→top, indices)":"[]","stack values":"[]","result":"[-1, -1, -1, -1, -1]"}},{"caption":"Push index 0. Stack values: 2.","array":[2,1,2,4,3],"marks":{"0":"active"},"ptr":{"i":0},"vars":{"stack (bottom→top, indices)":"[0]","stack values":"[2]","result":"[-1, -1, -1, -1, -1]"}},{"caption":"i = 1, value 1. Compare with the top of the stack (value 2).","array":[2,1,2,4,3],"marks":{"0":"visited","1":"active"},"ptr":{"i":1},"vars":{"stack (bottom→top, indices)":"[0]","stack values":"[2]","result":"[-1, -1, -1, -1, -1]"}},{"caption":"Push index 1. Stack values: 2, 1.","array":[2,1,2,4,3],"marks":{"0":"visited","1":"active"},"ptr":{"i":1},"vars":{"stack (bottom→top, indices)":"[0, 1]","stack values":"[2, 1]","result":"[-1, -1, -1, -1, -1]"}},{"caption":"i = 2, value 2. Compare with the top of the stack (value 1).","array":[2,1,2,4,3],"marks":{"0":"visited","1":"visited","2":"active"},"ptr":{"i":2},"vars":{"stack (bottom→top, indices)":"[0, 1]","stack values":"[2, 1]","result":"[-1, -1, -1, -1, -1]"}},{"caption":"1 (index 1) is smaller than 2: pop it. Its next greater element is 2.","array":[2,1,2,4,3],"marks":{"0":"visited","1":"swap","2":"active"},"ptr":{"i":2},"vars":{"stack (bottom→top, indices)":"[0]","stack values":"[2]","result":"[-1, 2, -1, -1, -1]"}},{"caption":"Push index 2. Stack values: 2, 2.","array":[2,1,2,4,3],"marks":{"0":"visited","1":"done","2":"active"},"ptr":{"i":2},"vars":{"stack (bottom→top, indices)":"[0, 2]","stack values":"[2, 2]","result":"[-1, 2, -1, -1, -1]"}},{"caption":"i = 3, value 4. Compare with the top of the stack (value 2).","array":[2,1,2,4,3],"marks":{"0":"visited","1":"done","2":"visited","3":"active"},"ptr":{"i":3},"vars":{"stack (bottom→top, indices)":"[0, 2]","stack values":"[2, 2]","result":"[-1, 2, -1, -1, -1]"}},{"caption":"2 (index 2) is smaller than 4: pop it. Its next greater element is 4.","array":[2,1,2,4,3],"marks":{"0":"visited","1":"done","2":"swap","3":"active"},"ptr":{"i":3},"vars":{"stack (bottom→top, indices)":"[0]","stack values":"[2]","result":"[-1, 2, 4, -1, -1]"}},{"caption":"2 (index 0) is smaller than 4: pop it. Its next greater element is 4.","array":[2,1,2,4,3],"marks":{"0":"swap","1":"done","2":"done","3":"active"},"ptr":{"i":3},"vars":{"stack (bottom→top, indices)":"[]","stack values":"[]","result":"[4, 2, 4, -1, -1]"}},{"caption":"Push index 3. Stack values: 4.","array":[2,1,2,4,3],"marks":{"0":"done","1":"done","2":"done","3":"active"},"ptr":{"i":3},"vars":{"stack (bottom→top, indices)":"[3]","stack values":"[4]","result":"[4, 2, 4, -1, -1]"}},{"caption":"i = 4, value 3. Compare with the top of the stack (value 4).","array":[2,1,2,4,3],"marks":{"0":"done","1":"done","2":"done","3":"visited","4":"active"},"ptr":{"i":4},"vars":{"stack (bottom→top, indices)":"[3]","stack values":"[4]","result":"[4, 2, 4, -1, -1]"}},{"caption":"Push index 4. Stack values: 4, 3.","array":[2,1,2,4,3],"marks":{"0":"done","1":"done","2":"done","3":"visited","4":"active"},"ptr":{"i":4},"vars":{"stack (bottom→top, indices)":"[3, 4]","stack values":"[4, 3]","result":"[4, 2, 4, -1, -1]"}},{"caption":"End of input. Indices 3 and 4 are still on the stack: nothing bigger follows them, so they keep −1. Result [4, 2, 4, -1, -1]. Every index was pushed once and popped at most once: O(n).","array":[2,1,2,4,3],"marks":{"0":"done","1":"done","2":"done","3":"done","4":"done"},"vars":{"stack (bottom→top, indices)":"[3, 4]","stack values":"[4, 3]","result":"[4, 2, 4, -1, -1]"}}]/*@end*/
      }
    },
    {
      id: 'two-stacks',
      title: 'A queue from two stacks (amortized O(1))',
      html: `
<p>A classic exercise (it appears in both algs4 §1.3 and Erickson's amortization notes): build a FIFO queue using only two LIFO stacks. Push new items onto <code>in</code>. To dequeue, pop from <code>out</code>; if <code>out</code> is empty, first move <em>everything</em> from <code>in</code> to <code>out</code>, which reverses the order so the oldest item is on top.</p>
<pre><code class="language-java">class TwoStackQueue&lt;E&gt; {
    private final Deque&lt;E&gt; in = new ArrayDeque&lt;&gt;(), out = new ArrayDeque&lt;&gt;();
    void enqueue(E e) { in.push(e); }
    E dequeue() {
        if (out.isEmpty())
            while (!in.isEmpty()) out.push(in.pop());   // only when out is empty
        if (out.isEmpty()) throw new NoSuchElementException();
        return out.pop();
    }
}</code></pre>
<p><strong>Amortized O(1).</strong> One dequeue can move n items, but each item is moved at most once in its life: pushed onto <code>in</code>, popped from <code>in</code>, pushed onto <code>out</code>, popped from <code>out</code>. That is at most 4 stack operations per item. With the accounting method, charge each enqueue 4 units and the bill is always prepaid.
Our run of 1,000,000 enqueues and 1,000,000 dequeues, interleaved, performed exactly 4,000,000 stack operations: 2 per queue operation.</p>
<p>The rule "move only when <code>out</code> is empty" is essential. Moving items back and forth on every call would make each operation O(n).</p>`
    },
    {
      id: 'notes-and-mistakes',
      title: 'The notes’ stack, common mistakes and more tricks',
      html: `<p>The notes implement a linked stack (DS pp. 12–13). <code>push</code> and <code>pop</code> are fine; look at <code>peek</code>.</p>`,
      widget: {
        type: 'codecompare',
        title: 'StackDemo.peek (notes, DS p.12)',
        intro: '<p>What happens when you call <code>peek()</code> on an empty stack? Compare with <code>pop()</code>.</p>',
        lang: 'java',
        buggy:
'public E pop() {\n' +
'    if (isEmpty())\n' +
'        throw new IllegalStateException("Stack is empty");\n' +
'    E data = top.data;\n' +
'    top = top.next;\n' +
'    size--;\n' +
'    return data;\n' +
'}\n' +
'\n' +
'public E peek() {\n' +
'    return top.data;\n' +
'}\n',
        bugs: [
          { lines: [11], text: '<strong>peek() on an empty stack throws NullPointerException</strong> (confirmed on JDK 25), while <code>pop()</code> throws <code>IllegalStateException</code> with a message. Two methods of the same class fail differently for the same condition. Callers catching one exception miss the other, and the NPE hides the real cause.' },
          { lines: [3], text: 'A design note rather than a bug: the JDK uses <code>NoSuchElementException</code> for "no element" in <code>Deque</code>, and <code>Stack</code> uses <code>EmptyStackException</code>. Matching the platform convention makes the class easier to swap for <code>ArrayDeque</code>.' }
        ],
        fixed:
'public E pop() {\n' +
'    E data = peek();          // one place decides what "empty" means\n' +
'    top = top.next;\n' +
'    size--;\n' +
'    return data;\n' +
'}\n' +
'\n' +
'public E peek() {\n' +
'    if (top == null) throw new NoSuchElementException("stack is empty");\n' +
'    return top.data;\n' +
'}\n' +
'\n' +
'// Better still: Deque<E> stack = new ArrayDeque<>();\n',
        fixedNote: '<p>Both methods now fail the same way. In production code, prefer <code>ArrayDeque</code> over a hand-written stack.</p>'
      }
    },
    {
      id: 'deeper',
      title: 'Mistakes, deque tricks and interview angles',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Inconsistent empty handling</strong>, like the notes' <code>peek()</code> NPE next to <code>pop()</code>'s IllegalStateException (DS p.12).</li>
<li><strong>Adding <code>null</code> to an ArrayDeque</strong>: it throws <code>NullPointerException</code>. Wrap the value or use a sentinel object.</li>
<li><strong>Treating ArrayDeque capacity as a power of two</strong> (notes, DS p.2): true only up to JDK 8.</li>
<li><strong>Using <code>Stack</code> or <code>LinkedList</code> by default</strong>: Stack is synchronized legacy; LinkedList allocates a node per element.</li>
<li><strong>Mixing up <code>poll()</code> and <code>remove()</code></strong>: one returns null, the other throws. Code that checks for null after <code>remove()</code> never sees it.</li>
<li><strong>Calling the monotonic stack O(n²)</strong> because of the nested loop; count pushes and pops instead.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: min-stack, sliding-window maximum, bounded queues</summary><div>
<p><strong>Min-stack in O(1).</strong> Store pairs (value, minimum so far). <code>min()</code> reads the top pair. Pushing 5, 3, 7, 2 gives minimum 2; after two pops the minimum is 3 (checked on JDK 25).</p>
<p><strong>Sliding-window maximum with a monotonic deque.</strong> Keep indices whose values decrease from front to back. For each new index: drop the front if it has left the window, drop smaller values from the back, add the index, and read the maximum at the front. Each index enters and leaves once, so it is O(n) for any window size k.
For [1, 3, −1, −3, 5, 3, 6, 7] and k = 3 the maxima are [3, 3, 5, 5, 6, 7].</p>
<pre><code class="language-java">for (int i = 0; i &lt; a.length; i++) {
    if (!dq.isEmpty() &amp;&amp; dq.peekFirst() &lt;= i - k) dq.pollFirst();         // left the window
    while (!dq.isEmpty() &amp;&amp; a[dq.peekLast()] &lt;= a[i]) dq.pollLast();      // never the max again
    dq.offerLast(i);
    if (i &gt;= k - 1) out[i - k + 1] = a[dq.peekFirst()];
}</code></pre>
<p><strong>Bounded queues.</strong> Between threads, use a <code>BlockingQueue</code> with a capacity so a fast producer cannot exhaust memory; <code>offer</code> returning false and <code>put</code> blocking are the two back-pressure styles (lesson 6.6).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why is ArrayDeque faster than LinkedList as a queue?" No node object per element and contiguous memory; the javadoc states it is likely faster. Back performance claims with a benchmark (lesson 5.8).</li>
<li>"Implement a queue with two stacks and give its complexity." Move only when <code>out</code> is empty; each element moves once, so amortized O(1) per operation, O(n) worst case for one dequeue.</li>
<li>"Daily temperatures / next greater element / largest rectangle in a histogram" are all monotonic-stack problems: say "each index is pushed and popped once" to justify O(n).</li>
<li>Senior: "A parser uses <code>Stack</code> and shows lock contention under load." Each Stack call takes the object's monitor even though the stack is thread-confined; switch to <code>ArrayDeque</code> and keep it confined to one thread.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Use <code>Deque&lt;E&gt; x = new ArrayDeque&lt;&gt;()</code> for both stacks (push/pop/peek) and queues (offer/poll/peek). No nulls allowed.',
    'Queue methods come in pairs: add/remove/element throw; offer/poll/peek return false or null.',
    'ArrayDeque is a ring buffer: 17 slots by default, grows by old + 2 below 64 then by 50%, no power-of-two rule since JDK 9.',
    'Monotonic stack: each index is pushed once and popped at most once, so next-greater problems are O(n).',
    'Queue from two stacks: move in → out only when out is empty; at most 4 stack operations per element, amortized O(1).',
    '<code>Stack</code> extends synchronized <code>Vector</code>; its own javadoc says to prefer Deque.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'On an empty <code>ArrayDeque</code>, which call returns <code>null</code> instead of throwing?',
      choices: ['<code>poll()</code>', '<code>remove()</code>', '<code>element()</code>', '<code>pop()</code>'], answer: 0,
      explain: '<p><code>poll()</code> and <code>peek()</code> return null on empty; <code>remove()</code>, <code>element()</code> and <code>pop()</code> throw <code>NoSuchElementException</code> (checked on JDK 25).</p>' },
    { id: 'q2', type: 'fill', prompt: 'An ArrayDeque has 17 slots, is empty, and head = tail = 15. You call <code>addLast</code> four times. In which slot does the fourth element land?',
      answer: '1', accept: ['slot 1', 'index 1'],
      explain: '<p>Slots 15, 16, then wrap to 0, then 1. Tail ends at 2. This was dumped from a real ArrayDeque.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'What is the next-greater-element result for <code>[2, 1, 2, 4, 3]</code>?',
      choices: ['[4, 2, 4, −1, −1]', '[4, 2, 4, −1, 3]', '[2, 2, 4, −1, −1]', '[4, 4, 4, −1, −1]'], answer: 0,
      explain: '<p>1 is answered by the 2 after it; both 2s are answered by 4; nothing bigger follows 4 or 3, so they get −1.</p>' },
    { id: 'q4', type: 'tf', prompt: 'The monotonic-stack solution is O(n²) in the worst case because it has a while loop inside a for loop.', answer: false,
      explain: '<p>False. Each index is pushed once and popped at most once, so the inner loop runs at most n times in total across the whole scan. O(n).</p>' },
    { id: 'q5', type: 'mcq', prompt: 'In a queue built from two stacks, when should elements move from <code>in</code> to <code>out</code>?',
      choices: ['Only when <code>out</code> is empty, and then all of them', 'On every enqueue', 'On every dequeue, then back again', 'When <code>in</code> has more than 16 elements'], answer: 0,
      explain: '<p>Moving only when out is empty means each element is moved once, giving amortized O(1). Moving back and forth makes each operation O(n).</p>' },
    { id: 'q6', type: 'fill', prompt: 'In the two-stack queue, what is the maximum number of stack operations (push or pop) a single element ever takes part in?',
      answer: '4', accept: ['four'],
      explain: '<p>Push onto in, pop from in, push onto out, pop from out. Our run of 10⁶ enqueues and 10⁶ dequeues did exactly 4,000,000 stack operations.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'A default <code>new ArrayDeque&lt;&gt;()</code> on JDK 25 is full with 16 elements. How many slots does it have after the 17th add?',
      choices: ['36', '32', '34', '24'], answer: 0,
      explain: '<p>It starts with 17 slots. Below 64 it grows by old + 2 = 19, giving 36 (read from the real array). It is not a power of two.</p>' },
    { id: 'q8', type: 'scenario', stem: '<p>A JSON parser written years ago uses <code>java.util.Stack</code> for bracket matching. Profiling a busy service shows time spent acquiring monitors inside <code>Stack.push</code> and <code>Stack.pop</code>, although each parser instance is used by one thread only.</p>',
      prompt: 'What is the best change?',
      choices: ['Replace it with <code>Deque&lt;Character&gt; st = new ArrayDeque&lt;&gt;()</code> kept confined to the thread', 'Wrap the Stack in <code>Collections.synchronizedList</code>', 'Use <code>ConcurrentLinkedQueue</code> as the stack', 'Increase the thread pool size'], answer: 0,
      explain: '<p>Stack extends Vector, whose methods are synchronized, so every call takes a lock even when unshared. ArrayDeque has no locking and is the documented replacement. Check exception types and iteration order when migrating.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'The notes’ <code>StackDemo.peek()</code> is called on an empty stack. What happens on JDK 25?',
      choices: ['NullPointerException', 'IllegalStateException("Stack is empty")', 'It returns null', 'EmptyStackException'], answer: 0,
      explain: '<p><code>peek()</code> dereferences <code>top</code> without a check, so it throws NPE, unlike <code>pop()</code>, which throws IllegalStateException.</p>' },
    { id: 'q10', type: 'tf', prompt: 'ArrayDeque permits null elements as long as you use <code>offer</code> rather than <code>add</code>.', answer: false,
      explain: '<p>False. Null elements are prohibited for every insertion method; <code>poll</code> and <code>peek</code> use null to mean "empty".</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Stack and queue in modern Java?', back: '<code>Deque&lt;E&gt; d = new ArrayDeque&lt;&gt;()</code>: push/pop/peek for a stack, offer/poll/peek for a queue.' },
    { id: 'f2', front: 'Queue method pairs?', back: 'Insert add/offer, remove remove/poll, examine element/peek. First throws, second returns false/null.' },
    { id: 'f3', front: 'ArrayDeque internals?', back: 'Circular array; head = first element, tail = next free slot; 17 slots by default; grows +old+2 below 64, then +50%; no nulls.' },
    { id: 'f4', front: 'Before JDK 9, ArrayDeque…', back: 'used a power-of-two array, a bit mask for wrap-around and doubleCapacity().' },
    { id: 'f5', front: 'Monotonic stack invariant (next greater)?', back: 'Indices waiting for an answer, values decreasing bottom→top; a new bigger value pops and answers them.' },
    { id: 'f6', front: 'Why is a monotonic stack O(n)?', back: 'Each index is pushed once and popped at most once.' },
    { id: 'f7', front: 'Queue from two stacks?', back: 'Enqueue → push in. Dequeue → if out is empty, move all of in to out; pop out. Amortized O(1).' },
    { id: 'f8', front: 'Sliding-window maximum?', back: 'Deque of indices with decreasing values; drop expired front, drop smaller back, max at front. O(n).' },
    { id: 'f9', front: 'Min-stack?', back: 'Push (value, min so far); min() reads the top pair. All O(1).' },
    { id: 'f10', front: 'Stack class problems?', back: 'Extends synchronized Vector; javadoc says prefer Deque; empty pop throws EmptyStackException.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Valid parentheses.</strong> Write <code>boolean valid(String s)</code> for the brackets <code>()[]{}</code>. Give the results for "()[]{}", "([)]", "{[]}", "((" and ")".</p>',
      hint: '<p>On an opening bracket, push the closing bracket you expect. On a closing bracket, the stack must be non-empty and its top must match.</p>',
      solution: '<pre><code class="language-java">static boolean valid(String s) {\n    Deque&lt;Character&gt; st = new ArrayDeque&lt;&gt;();\n    for (char c : s.toCharArray()) {\n        if (c == \'(\') st.push(\')\');\n        else if (c == \'[\') st.push(\']\');\n        else if (c == \'{\') st.push(\'}\');\n        else if (st.isEmpty() || st.pop() != c) return false;\n    }\n    return st.isEmpty();          // leftovers like "((" are invalid\n}</code></pre><p>Results: true, false, true, false, false (checked on JDK 25).</p>' },
    { id: 'e2',
      prompt: '<p><strong>Daily temperatures.</strong> For each day, how many days until a warmer one (0 if none)? Solve it in O(n) for [73, 74, 75, 71, 69, 72, 76, 73].</p>',
      solution: '<p>Same monotonic stack as next-greater, but record <code>i − j</code> when index j is popped by index i. Result <strong>[1, 1, 4, 2, 1, 1, 0, 0]</strong> (checked on JDK 25).</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Data_Structures_29Dec25.pdf', pages: '1–2, 12–13', note: 'Stack/ArrayDeque capacities and the custom StackDemo; corrected' },
    { kind: 'web', title: 'Queue (Java SE 25 API): summary of Queue methods', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Queue.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'ArrayDeque (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/ArrayDeque.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Stack (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Stack.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'ArrayDeque.java (source, tag jdk-25-ga)', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/jdk-25-ga/src/java.base/share/classes/java/util/ArrayDeque.java', retrieved: '2026-12-07' },
    { kind: 'web', title: 'ArrayDeque.java (jdk8u): power-of-two array', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk8u/master/jdk/src/share/classes/java/util/ArrayDeque.java', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Algorithms 4e, §1.3 Bags, Queues, and Stacks (exercise: queue with two stacks)', publisher: 'Sedgewick & Wayne, Princeton', url: 'https://algs4.cs.princeton.edu/13stacks/', retrieved: '2026-12-07' },
    { kind: 'web', title: 'J. Erickson, Lecture notes: Amortized Analysis (exercise: queue from two stacks)', publisher: 'University of Illinois', url: 'https://jeffe.cs.illinois.edu/teaching/algorithms/notes/09-amortize.pdf', retrieved: '2026-12-07' },
    { kind: 'web', title: 'All nearest smaller values (stack-based linear algorithm)', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/All_nearest_smaller_values', retrieved: '2026-12-07' },
    { kind: 'note', title: 'Verified by running', note: 'ArrayDeque slot counts and growth, the ring-buffer positions, empty-deque behaviour, Stack’s superclass and exceptions, the notes’ StackDemo, next-greater, daily temperatures, valid parentheses, window maximum, min-stack and the two-stack operation count come from Verify44.java on Temurin 25.0.5.1, 2026-12-07. Ring frames were dumped from a real ArrayDeque (RingTrace.java); next-greater frames from trace-nge.js (Node 22).' }
  ]
});
