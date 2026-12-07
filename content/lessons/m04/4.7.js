/* Lesson 4.7 — Trees I: binary trees, traversals (recursive & iterative), height/diameter, BST operations.
   Facts: algs4 §3.2 (BSTs, Hibbard deletion), tree-traversal and threaded-tree overviews (Morris 1979), the notes'
   BinaryTreeDemo and BinarySearchTree (DS pp. 18–25). Convention (OUTLINE decision 1): height and diameter in EDGES,
   with the notes' node counts shown alongside. Every output comes from Verify47.java on Temurin 25.0.5.1
   (2026-12-07); AlgoViz frames come from trace.js (Node 22). */
LP.registerLesson({
  id: '4.7',
  title: 'Trees I: binary trees, traversals, height & diameter, BST operations',
  objectives: [
    'Produce preorder, inorder, postorder and level-order traversals of a binary tree.',
    'Write an iterative inorder traversal with an explicit stack, and say when you need one.',
    'Compute height and diameter in O(n), in edges or in nodes, and convert between them.',
    'Implement BST search, insert and delete (all three cases), and validate a BST with min/max bounds.',
    'Explain why insertion order decides a plain BST’s height.'
  ],
  sections: [
    {
      id: 'shapes',
      title: 'Binary trees and the words we use',
      html: `
<p>A binary tree is a set of nodes where each node has at most two children, <em>left</em> and <em>right</em>. Family trees, tournament brackets and expression trees like <code>(2 + 3) × 4</code> all fit this shape. The top node is the <strong>root</strong>; nodes without children are <strong>leaves</strong>.</p>
<p>Two measurements come up constantly, and sources disagree on units, so this course fixes a convention:</p>
<ul>
<li><dfn data-g="tree-height">Height</dfn>: the number of <strong>edges</strong> on the longest path from the root down to a leaf. A single node has height 0; an empty tree −1.</li>
<li><dfn data-g="tree-diameter">Diameter</dfn>: the number of <strong>edges</strong> on the longest path between any two nodes. The path does not have to pass through the root.</li>
</ul>
<p>The notes count <strong>nodes</strong> instead (a leaf has height 1, and the diameter is "the number of nodes in the longest path"). Both are fine if you say which; the node count is always the edge count + 1. Interview platforms commonly use edges <span class="uncertain">(we could not fetch LeetCode to confirm its wording)</span>.</p>
<div class="callout"><span class="callout-title">Worked example: the notes’ tree</span>
<p>The notes build a tree from the preorder array <code>{1, 2, 4, -1, -1, 5, -1, -1, 3, -1, 6, -1, -1}</code>, where −1 means "no child here":</p>
<pre><code class="language-java">        1
      /   \\
     2     3
    / \\     \\
   4   5     6</code></pre>
<ul><li>Height: <strong>2 edges</strong> (3 nodes, the notes' value), for example 1→2→4.</li>
<li>Diameter: <strong>4 edges</strong> (5 nodes), the path 4–2–1–3–6.</li></ul></div>`
    },
    {
      id: 'traversals',
      title: 'Four traversals, recursive and iterative',
      html: `
<p>A traversal visits every node once, so each is O(n) time. The three depth-first orders differ only in <em>when</em> the node itself is visited relative to its subtrees:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Order</th><th scope="col">Rule</th><th scope="col">Notes’ tree</th><th scope="col">Typical use</th></tr></thead><tbody>
<tr><td>Preorder</td><td>node, left, right</td><td>1 2 4 5 3 6</td><td>copy or serialize a tree</td></tr>
<tr><td>Inorder</td><td>left, node, right</td><td>4 2 5 1 3 6</td><td>a BST in sorted order</td></tr>
<tr><td>Postorder</td><td>left, right, node</td><td>4 5 2 6 3 1</td><td>delete a tree, compute sizes and heights</td></tr>
<tr><td>Level order (BFS)</td><td>level by level, with a queue</td><td>1 / 2 3 / 4 5 6</td><td>shortest paths in unweighted trees, printing by level</td></tr>
</tbody></table></div>
<pre><code class="language-java">static void inorder(Node r, List&lt;Integer&gt; out) {
    if (r == null) return;
    inorder(r.left, out); out.add(r.data); inorder(r.right, out);
}
static List&lt;List&lt;Integer&gt;&gt; levels(Node r) {          // BFS, one list per level
    List&lt;List&lt;Integer&gt;&gt; out = new ArrayList&lt;&gt;();
    Deque&lt;Node&gt; q = new ArrayDeque&lt;&gt;();
    if (r != null) q.add(r);
    while (!q.isEmpty()) {
        List&lt;Integer&gt; level = new ArrayList&lt;&gt;();
        for (int i = q.size(); i &gt; 0; i--) {           // exactly the nodes of this level
            Node x = q.poll(); level.add(x.data);
            if (x.left != null) q.add(x.left);
            if (x.right != null) q.add(x.right);
        }
        out.add(level);
    }
    return out;
}</code></pre>
<p><strong>Space.</strong> Recursive DFS keeps one stack frame per level: O(h) extra space, which is O(log n) for a balanced tree but O(n) for a path-shaped one. On a 100,000-node path, our recursive height computation threw <code>StackOverflowError</code> on JDK 25; the level-order version returned 99,999. BFS needs a queue as wide as the widest level.</p>
<p><strong>Iterative inorder.</strong> Replace the call stack with a <code>Deque</code>: walk left pushing nodes, pop one, output it, then go to its right child. Same output, no recursion limit.</p>
<pre><code class="language-java">static List&lt;Integer&gt; inorderIterative(Node root) {
    List&lt;Integer&gt; out = new ArrayList&lt;&gt;();
    Deque&lt;Node&gt; st = new ArrayDeque&lt;&gt;();
    Node cur = root;
    while (cur != null || !st.isEmpty()) {
        while (cur != null) { st.push(cur); cur = cur.left; }   // go left
        cur = st.pop(); out.add(cur.data);                       // visit
        cur = cur.right;                                         // then right
    }
    return out;
}</code></pre>`,
      widget: {
        type: 'algoviz', kind: 'tree',
        title: 'Iterative inorder on the notes’ tree',
        intro: '<p>Generated by running the iterative method. The panel shows the stack and the output so far.</p>',
        legend: { active: 'just pushed', visited: 'on the stack', path: 'just popped and output', done: 'already output' },
        frames: /*@frames:inorder*/[{"caption":"Iterative inorder: go left as far as possible, pushing each node; then pop, output it, and go right.","root":"n1","nodes":{"n1":{"v":1,"l":"n2","r":"n3"},"n2":{"v":2,"l":"n4","r":"n5"},"n4":{"v":4,"l":null,"r":null},"n5":{"v":5,"l":null,"r":null},"n3":{"v":3,"l":null,"r":"n6"},"n6":{"v":6,"l":null,"r":null}},"marks":{},"vars":{"stack (bottom→top)":"[]","output":"(empty)"}},{"caption":"Push 1 and go to its left child 2.","root":"n1","nodes":{"n1":{"v":1,"l":"n2","r":"n3"},"n2":{"v":2,"l":"n4","r":"n5"},"n4":{"v":4,"l":null,"r":null},"n5":{"v":5,"l":null,"r":null},"n3":{"v":3,"l":null,"r":"n6"},"n6":{"v":6,"l":null,"r":null}},"marks":{"n1":"active"},"vars":{"stack (bottom→top)":"[1]","output":"(empty)"}},{"caption":"Push 2 and go to its left child 4.","root":"n1","nodes":{"n1":{"v":1,"l":"n2","r":"n3"},"n2":{"v":2,"l":"n4","r":"n5"},"n4":{"v":4,"l":null,"r":null},"n5":{"v":5,"l":null,"r":null},"n3":{"v":3,"l":null,"r":"n6"},"n6":{"v":6,"l":null,"r":null}},"marks":{"n1":"visited","n2":"active"},"vars":{"stack (bottom→top)":"[1, 2]","output":"(empty)"}},{"caption":"Push 4 and go to its left child (none).","root":"n1","nodes":{"n1":{"v":1,"l":"n2","r":"n3"},"n2":{"v":2,"l":"n4","r":"n5"},"n4":{"v":4,"l":null,"r":null},"n5":{"v":5,"l":null,"r":null},"n3":{"v":3,"l":null,"r":"n6"},"n6":{"v":6,"l":null,"r":null}},"marks":{"n1":"visited","n2":"visited","n4":"active"},"vars":{"stack (bottom→top)":"[1, 2, 4]","output":"(empty)"}},{"caption":"Pop 4 and output it. Then move to its right child (none).","root":"n1","nodes":{"n1":{"v":1,"l":"n2","r":"n3"},"n2":{"v":2,"l":"n4","r":"n5"},"n4":{"v":4,"l":null,"r":null},"n5":{"v":5,"l":null,"r":null},"n3":{"v":3,"l":null,"r":"n6"},"n6":{"v":6,"l":null,"r":null}},"marks":{"n4":"path","n1":"visited","n2":"visited"},"vars":{"stack (bottom→top)":"[1, 2]","output":"4"}},{"caption":"Pop 2 and output it. Then move to its right child 5.","root":"n1","nodes":{"n1":{"v":1,"l":"n2","r":"n3"},"n2":{"v":2,"l":"n4","r":"n5"},"n4":{"v":4,"l":null,"r":null},"n5":{"v":5,"l":null,"r":null},"n3":{"v":3,"l":null,"r":"n6"},"n6":{"v":6,"l":null,"r":null}},"marks":{"n4":"done","n2":"path","n1":"visited"},"vars":{"stack (bottom→top)":"[1]","output":"4 2"}},{"caption":"Push 5 and go to its left child (none).","root":"n1","nodes":{"n1":{"v":1,"l":"n2","r":"n3"},"n2":{"v":2,"l":"n4","r":"n5"},"n4":{"v":4,"l":null,"r":null},"n5":{"v":5,"l":null,"r":null},"n3":{"v":3,"l":null,"r":"n6"},"n6":{"v":6,"l":null,"r":null}},"marks":{"n4":"done","n2":"done","n1":"visited","n5":"active"},"vars":{"stack (bottom→top)":"[1, 5]","output":"4 2"}},{"caption":"Pop 5 and output it. Then move to its right child (none).","root":"n1","nodes":{"n1":{"v":1,"l":"n2","r":"n3"},"n2":{"v":2,"l":"n4","r":"n5"},"n4":{"v":4,"l":null,"r":null},"n5":{"v":5,"l":null,"r":null},"n3":{"v":3,"l":null,"r":"n6"},"n6":{"v":6,"l":null,"r":null}},"marks":{"n4":"done","n2":"done","n5":"path","n1":"visited"},"vars":{"stack (bottom→top)":"[1]","output":"4 2 5"}},{"caption":"Pop 1 and output it. Then move to its right child 3.","root":"n1","nodes":{"n1":{"v":1,"l":"n2","r":"n3"},"n2":{"v":2,"l":"n4","r":"n5"},"n4":{"v":4,"l":null,"r":null},"n5":{"v":5,"l":null,"r":null},"n3":{"v":3,"l":null,"r":"n6"},"n6":{"v":6,"l":null,"r":null}},"marks":{"n4":"done","n2":"done","n5":"done","n1":"path"},"vars":{"stack (bottom→top)":"[]","output":"4 2 5 1"}},{"caption":"Push 3 and go to its left child (none).","root":"n1","nodes":{"n1":{"v":1,"l":"n2","r":"n3"},"n2":{"v":2,"l":"n4","r":"n5"},"n4":{"v":4,"l":null,"r":null},"n5":{"v":5,"l":null,"r":null},"n3":{"v":3,"l":null,"r":"n6"},"n6":{"v":6,"l":null,"r":null}},"marks":{"n4":"done","n2":"done","n5":"done","n1":"done","n3":"active"},"vars":{"stack (bottom→top)":"[3]","output":"4 2 5 1"}},{"caption":"Pop 3 and output it. Then move to its right child 6.","root":"n1","nodes":{"n1":{"v":1,"l":"n2","r":"n3"},"n2":{"v":2,"l":"n4","r":"n5"},"n4":{"v":4,"l":null,"r":null},"n5":{"v":5,"l":null,"r":null},"n3":{"v":3,"l":null,"r":"n6"},"n6":{"v":6,"l":null,"r":null}},"marks":{"n4":"done","n2":"done","n5":"done","n1":"done","n3":"path"},"vars":{"stack (bottom→top)":"[]","output":"4 2 5 1 3"}},{"caption":"Push 6 and go to its left child (none).","root":"n1","nodes":{"n1":{"v":1,"l":"n2","r":"n3"},"n2":{"v":2,"l":"n4","r":"n5"},"n4":{"v":4,"l":null,"r":null},"n5":{"v":5,"l":null,"r":null},"n3":{"v":3,"l":null,"r":"n6"},"n6":{"v":6,"l":null,"r":null}},"marks":{"n4":"done","n2":"done","n5":"done","n1":"done","n3":"done","n6":"active"},"vars":{"stack (bottom→top)":"[6]","output":"4 2 5 1 3"}},{"caption":"Pop 6 and output it. Then move to its right child (none).","root":"n1","nodes":{"n1":{"v":1,"l":"n2","r":"n3"},"n2":{"v":2,"l":"n4","r":"n5"},"n4":{"v":4,"l":null,"r":null},"n5":{"v":5,"l":null,"r":null},"n3":{"v":3,"l":null,"r":"n6"},"n6":{"v":6,"l":null,"r":null}},"marks":{"n4":"done","n2":"done","n5":"done","n1":"done","n3":"done","n6":"path"},"vars":{"stack (bottom→top)":"[]","output":"4 2 5 1 3 6"}},{"caption":"Done. Inorder: 4 2 5 1 3 6. Every node was pushed and popped once: O(n) time, and the stack never held more than height + 1 = 3 nodes.","root":"n1","nodes":{"n1":{"v":1,"l":"n2","r":"n3"},"n2":{"v":2,"l":"n4","r":"n5"},"n4":{"v":4,"l":null,"r":null},"n5":{"v":5,"l":null,"r":null},"n3":{"v":3,"l":null,"r":"n6"},"n6":{"v":6,"l":null,"r":null}},"marks":{"n4":"done","n2":"done","n5":"done","n1":"done","n3":"done","n6":"done"},"vars":{"stack (bottom→top)":"[]","output":"4 2 5 1 3 6"}}]/*@end*/
      }
    },
    {
      id: 'height-diameter',
      title: 'Height and diameter in O(n)',
      html: `
<p>Height is a postorder computation: you need both children's heights before your own.</p>
<pre><code class="language-java">static int height(Node r) {                 // edges; empty tree = -1, leaf = 0
    return r == null ? -1 : 1 + Math.max(height(r.left), height(r.right));
}</code></pre>
<p>The notes return 0 for <code>null</code>, which counts nodes (leaf = 1). That single base case is the whole difference between the conventions.</p>
<p><strong>Diameter.</strong> The longest path either passes through a node (left depth + right depth) or lies entirely inside one subtree. The notes' first version calls <code>diameter</code> on both children <em>and</em> recomputes both heights at every node, so on a path-shaped tree it is O(n²): our run made 1,003,001 calls for 1,000 nodes and 4,006,001 for 2,000. Their second version returns (height, diameter) together and is O(n). The same idea with a field:</p>
<pre><code class="language-java">static int best;
static int diameter(Node root) { best = 0; depth(root); return best; }   // edges
static int depth(Node r) {                    // nodes on the longest downward path
    if (r == null) return 0;
    int l = depth(r.left), rr = depth(r.right);
    best = Math.max(best, l + rr);            // edges through r = left depth + right depth
    return 1 + Math.max(l, rr);
}</code></pre>
<p>On the notes' tree this gives 4 edges; the notes' node-based version gives 5.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: "height" that is really "diameter" (notes, DS p.18)</span>
<p>The notes' text says the three diameter cases are "height of left subtree", "height of right subtree" and their sum + 1. The code is right and the text is not: cases 1 and 2 are the <em>diameters</em> of the subtrees (<code>diameter(root.left)</code>), because the longest path may lie wholly inside one side.</p></aside>`
    },
    {
      id: 'bst',
      title: 'Binary search trees: search, insert, delete',
      html: `
<p>A <dfn data-g="bst">binary search tree</dfn> keeps the symmetric order: every key in a node's left subtree is smaller and every key in its right subtree is larger. So an inorder traversal lists the keys in sorted order, and search follows a single path from the root: O(h).</p>
<p>How big is h? It depends entirely on the insertion order. algs4 shows that for keys inserted in random order a search costs about 2 ln n ≈ 1.39 lg n compares on average; inserted in sorted order, the tree is a path. Our runs: inserting 1…7 in order gives height 6, while 4, 2, 6, 1, 3, 5, 7 gives a perfect tree of height 2; 100,000 shuffled keys gave height 40 (lg n ≈ 16.6).</p>
<p><strong>Delete</strong> has three cases. A leaf is simply removed. A node with one child is replaced by that child. A node with two children takes the key of its <dfn data-g="inorder-successor">inorder successor</dfn> (the smallest key in its right subtree, which has no left child), and that successor is then deleted from the right subtree. This is Hibbard deletion (1962).</p>
<pre><code class="language-java">static Node delete(Node root, int key) {
    if (root == null) return null;                          // key absent: nothing to do
    if (key &lt; root.data) root.left = delete(root.left, key);
    else if (key &gt; root.data) root.right = delete(root.right, key);
    else {
        if (root.left == null) return root.right;           // leaf or one child
        if (root.right == null) return root.left;
        Node s = root.right;                                 // two children:
        while (s.left != null) s = s.left;                   // inorder successor
        root.data = s.data;
        root.right = delete(root.right, s.data);
    }
    return root;
}
root = delete(root, 5);                                      // always use the returned root</code></pre>
<div class="callout"><span class="callout-title">Worked example: the notes’ BST, delete(5)</span>
<p>Insert 8, 5, 3, 1, 4, 6, 10, 11, 14. Inorder: 1 3 4 5 6 8 10 11 14. Node 5 has two children; its successor is 6 (right once, then no left child). Copy 6 into the node, delete the old 6 leaf. Inorder afterwards: <strong>1 3 4 6 8 10 11 14</strong>.</p></div>`,
      widget: {
        type: 'algoviz', kind: 'tree',
        title: 'BST delete(5) with the inorder successor',
        intro: '<p>Generated by running insert and Hibbard deletion on the notes’ keys.</p>',
        legend: { active: 'current node', visited: 'on the search path', pivot: 'node to delete', swap: 'inorder successor', done: 'updated node' },
        frames: /*@frames:bstdelete*/[{"caption":"The notes’ BST after inserting 8, 5, 3, 1, 4, 6, 10, 11, 14. Inorder traversal is sorted.","root":"k8","nodes":{"k8":{"v":8,"l":"k5","r":"k10"},"k5":{"v":5,"l":"k3","r":"k6"},"k3":{"v":3,"l":"k1","r":"k4"},"k1":{"v":1,"l":null,"r":null},"k4":{"v":4,"l":null,"r":null},"k6":{"v":6,"l":null,"r":null},"k10":{"v":10,"l":null,"r":"k11"},"k11":{"v":11,"l":null,"r":"k14"},"k14":{"v":14,"l":null,"r":null}},"marks":{},"vars":{"inorder":"1 3 4 5 6 8 10 11 14"}},{"caption":"delete(5): at 8, 5 is smaller: go left.","root":"k8","nodes":{"k8":{"v":8,"l":"k5","r":"k10"},"k5":{"v":5,"l":"k3","r":"k6"},"k3":{"v":3,"l":"k1","r":"k4"},"k1":{"v":1,"l":null,"r":null},"k4":{"v":4,"l":null,"r":null},"k6":{"v":6,"l":null,"r":null},"k10":{"v":10,"l":null,"r":"k11"},"k11":{"v":11,"l":null,"r":"k14"},"k14":{"v":14,"l":null,"r":null}},"marks":{"k8":"active"},"vars":{"inorder":"1 3 4 5 6 8 10 11 14"}},{"caption":"Found 5. It has two children (3 and 6), the hard case.","root":"k8","nodes":{"k8":{"v":8,"l":"k5","r":"k10"},"k5":{"v":5,"l":"k3","r":"k6"},"k3":{"v":3,"l":"k1","r":"k4"},"k1":{"v":1,"l":null,"r":null},"k4":{"v":4,"l":null,"r":null},"k6":{"v":6,"l":null,"r":null},"k10":{"v":10,"l":null,"r":"k11"},"k11":{"v":11,"l":null,"r":"k14"},"k14":{"v":14,"l":null,"r":null}},"marks":{"k5":"pivot"},"vars":{"inorder":"1 3 4 5 6 8 10 11 14"}},{"caption":"The inorder successor is the smallest key in the right subtree: step right once to 6, then left until there is no left child.","root":"k8","nodes":{"k8":{"v":8,"l":"k5","r":"k10"},"k5":{"v":5,"l":"k3","r":"k6"},"k3":{"v":3,"l":"k1","r":"k4"},"k1":{"v":1,"l":null,"r":null},"k4":{"v":4,"l":null,"r":null},"k6":{"v":6,"l":null,"r":null},"k10":{"v":10,"l":null,"r":"k11"},"k11":{"v":11,"l":null,"r":"k14"},"k14":{"v":14,"l":null,"r":null}},"marks":{"k5":"pivot","k6":"active"},"vars":{"inorder":"1 3 4 5 6 8 10 11 14"}},{"caption":"The successor is 6. It has no left child, so it has at most one child and is easy to remove.","root":"k8","nodes":{"k8":{"v":8,"l":"k5","r":"k10"},"k5":{"v":5,"l":"k3","r":"k6"},"k3":{"v":3,"l":"k1","r":"k4"},"k1":{"v":1,"l":null,"r":null},"k4":{"v":4,"l":null,"r":null},"k6":{"v":6,"l":null,"r":null},"k10":{"v":10,"l":null,"r":"k11"},"k11":{"v":11,"l":null,"r":"k14"},"k14":{"v":14,"l":null,"r":null}},"marks":{"k5":"pivot","k6":"swap"},"vars":{"inorder":"1 3 4 5 6 8 10 11 14"}},{"caption":"Copy 6 into the node that held 5, then delete the old 6 node from the right subtree (it was a leaf). Inorder is still sorted.","root":"k8","nodes":{"k8":{"v":8,"l":"k5","r":"k10"},"k5":{"v":6,"l":"k3","r":null},"k3":{"v":3,"l":"k1","r":"k4"},"k1":{"v":1,"l":null,"r":null},"k4":{"v":4,"l":null,"r":null},"k10":{"v":10,"l":null,"r":"k11"},"k11":{"v":11,"l":null,"r":"k14"},"k14":{"v":14,"l":null,"r":null}},"marks":{"k5":"done"},"vars":{"inorder":"1 3 4 6 8 10 11 14"}}]/*@end*/
      }
    },
    {
      id: 'notes-bugs',
      title: 'Spot the bugs: the notes’ tree builder and BST delete',
      html: `<p>Both snippets come from the notes (DS pp. 19 and 23–25). Each bug below was reproduced by running the notes' code on JDK 25.</p>`,
      widget: {
        type: 'codecompare',
        title: 'BinaryTree builder and BST delete (notes, DS pp. 19, 23–25)',
        intro: '<p>Build two trees in the same program. Delete a key that is not in the tree. Delete the root when it has one child.</p>',
        lang: 'java',
        buggy:
'static class BinaryTree {\n' +
'    static int index = -1;\n' +
'\n' +
'    public Node binaryTree(int[] nodes) {\n' +
'        index++;\n' +
'        if (nodes[index] == -1)\n' +
'            return null;\n' +
'        Node newNode = new Node(nodes[index]);\n' +
'        newNode.left = binaryTree(nodes);\n' +
'        newNode.right = binaryTree(nodes);\n' +
'        return newNode;\n' +
'    }\n' +
'}\n' +
'\n' +
'public static Node delete(Node root, int val) {\n' +
'    if (root.data > val)\n' +
'        root.left = delete(root.left, val);\n' +
'    else if (root.data < val)\n' +
'        root.right = delete(root.right, val);\n' +
'    else {\n' +
'        if (root.left == null && root.right == null)\n' +
'            return null;\n' +
'        if (root.left == null)\n' +
'            return root.right;\n' +
'        else if (root.right == null)\n' +
'            return root.left;\n' +
'        Node inorderSuccessor = inorderSuccessor(root.right);\n' +
'        root.data = inorderSuccessor.data;\n' +
'        root.right = delete(root.right, inorderSuccessor.data);\n' +
'    }\n' +
'    return root;\n' +
'}\n' +
'\n' +
'// main:\n' +
'delete(root, 5);\n',
        bugs: [
          { lines: [2, 5], text: '<strong>A static index that is never reset.</strong> The first tree builds correctly. Building a second tree from the same array in the same JVM continues at index 13 and throws <code>ArrayIndexOutOfBoundsException: Index 13 out of bounds for length 13</code>. Keep the position per build (a parameter or a local holder).' },
          { lines: [16], text: '<strong>No null check.</strong> Deleting a key that is not in the tree walks off a leaf and dereferences <code>null</code>: <code>delete(root, 99)</code> throws <code>NullPointerException</code>. Add <code>if (root == null) return null;</code>.' },
          { lines: [35], text: '<strong>The returned root is ignored.</strong> It works for 5, but when the root itself is removed, the method returns a different node. For the tree 8→10, <code>delete(root, 8)</code> without assignment leaves <code>root</code> pointing at 8, and inorder still prints 8 10. Deleting the only node leaves the old root in place too. Always write <code>root = delete(root, key)</code>.' },
          { lines: [21, 22], text: 'Not wrong, but redundant: the leaf case is covered by the next check (<code>root.left == null</code> returns <code>root.right</code>, which is null). The notes’ text for this case, "point child of root to parent of root", is garbled: the parent should point to the only child.' }
        ],
        fixed:
'static Node build(int[] nodes) { return build(nodes, new int[] {0}); }\n' +
'static Node build(int[] nodes, int[] pos) {     // position travels with the call\n' +
'    int v = nodes[pos[0]++];\n' +
'    if (v == -1) return null;\n' +
'    Node n = new Node(v);\n' +
'    n.left = build(nodes, pos);\n' +
'    n.right = build(nodes, pos);\n' +
'    return n;\n' +
'}\n' +
'\n' +
'static Node delete(Node root, int key) {\n' +
'    if (root == null) return null;                // absent key: no NPE\n' +
'    if (key < root.data) root.left = delete(root.left, key);\n' +
'    else if (key > root.data) root.right = delete(root.right, key);\n' +
'    else {\n' +
'        if (root.left == null) return root.right;\n' +
'        if (root.right == null) return root.left;\n' +
'        Node s = root.right;\n' +
'        while (s.left != null) s = s.left;\n' +
'        root.data = s.data;\n' +
'        root.right = delete(root.right, s.data);\n' +
'    }\n' +
'    return root;\n' +
'}\n' +
'\n' +
'root = delete(root, 5);\n',
        fixedNote: '<p>Checked on JDK 25: building twice gives the same tree both times; <code>delete(root, 99)</code> leaves the tree unchanged; <code>root = delete(root, 8)</code> on 8→10 leaves just 10.</p>'
      }
    },
    {
      id: 'validate',
      title: 'Validating a BST, mistakes and interview angles',
      html: `
<p>A tempting check compares each node only with its children. It passes this invalid tree: root 5, left child 3, and 3's right child 7. Locally, 3 &lt; 5 and 7 &gt; 3, but 7 sits in 5's <em>left</em> subtree. Carry the allowed range down instead:</p>
<pre><code class="language-java">static boolean isBST(Node r, long lo, long hi) {      // keys must lie strictly in (lo, hi)
    if (r == null) return true;
    if (r.data &lt;= lo || r.data &gt;= hi) return false;
    return isBST(r.left, lo, r.data) &amp;&amp; isBST(r.right, r.data, hi);
}
isBST(root, Long.MIN_VALUE, Long.MAX_VALUE);           // long bounds admit every int key</code></pre>
<p>On the 5–3–7 tree the local check says true and the bounds check says false (run on JDK 25). An inorder traversal that checks the output is strictly increasing works too.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong><code>delete</code> without a null guard</strong> (DS p.23): NPE for a missing key.</li>
<li><strong>Ignoring the returned root</strong> (DS p.25): deleting the root leaves a stale reference.</li>
<li><strong>A static counter in a recursive builder</strong> (DS p.19): the second build fails.</li>
<li><strong>Calling the subtree diameters "heights"</strong> (DS p.18) and mixing node and edge counts; state the convention.</li>
<li><strong>Validating a BST with parent–child comparisons only.</strong></li>
<li><strong>Recursing on unbounded-depth trees</strong>: a sorted-input BST of 100,000 keys overflowed the stack both in recursive height and in the notes' recursive insert.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: Morris traversal, Hibbard’s asymmetry, rebuilding a tree</summary><div>
<p><strong>Morris traversal (1979)</strong> does an inorder walk in O(1) extra space by temporarily "threading" the tree: before descending left, it makes the rightmost node of the left subtree point back to the current node, follows that thread later to come back up, and then removes it. The tree is restored by the end. Our run on the notes' tree output 4 2 5 1 3 6 and left the tree intact. It is O(n) time because each thread is created and removed once, but it mutates the tree while running, so it is unsafe with concurrent readers.</p>
<pre><code class="language-java">Node cur = root;
while (cur != null) {
    if (cur.left == null) { visit(cur); cur = cur.right; }
    else {
        Node p = cur.left;
        while (p.right != null &amp;&amp; p.right != cur) p = p.right;   // rightmost of left subtree
        if (p.right == null) { p.right = cur; cur = cur.left; }   // make the thread
        else { p.right = null; visit(cur); cur = cur.right; }     // remove it, visit
    }
}</code></pre>
<p><strong>Hibbard's asymmetry.</strong> Always taking the successor (never the predecessor) skews a tree under long runs of random deletes and inserts: algs4 §3.2 shows a 150-node tree drifting towards the left, and the algs4 cheat sheet lists √n as the average cost of delete in an unbalanced BST (against log n for search and insert). Self-balancing trees (lesson 4.8) remove the problem.</p>
<p><strong>Rebuild from preorder + inorder.</strong> The first preorder value is the root; its position in the inorder list splits the left and right subtrees. With a map from value to inorder index it is O(n) (keys must be distinct).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why does recursion overflow on a 10⁵-node skewed tree, and what is the fix?" Depth = n frames; use an explicit stack or queue, or keep the tree balanced (TreeMap is a red-black tree, lesson 4.8).</li>
<li>"Diameter in O(n)?" Return depth from a postorder walk and update a best value with left + right at each node. Say edges or nodes.</li>
<li>"Delete from a BST." Name the three cases, the inorder successor, and <code>root = delete(root, key)</code>.</li>
<li>Senior: "Our in-house ordered map is fast in tests but degrades as IDs arrive in increasing order." A plain BST becomes a path; use <code>TreeMap</code> or a balanced tree, or randomize insertion.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Preorder = node, left, right; inorder = left, node, right; postorder = left, right, node; level order uses a queue. All O(n).',
    'Recursive DFS uses O(h) stack; on a path-shaped tree that is O(n) and can overflow. Use an explicit stack or queue.',
    'Height and diameter here count edges (leaf height 0); the notes count nodes (add 1).',
    'Diameter in O(n): postorder depth, best = max(best, left depth + right depth).',
    'BST delete: leaf → remove; one child → replace; two children → copy the inorder successor and delete it. Guard null and use the returned root.',
    'Validate a BST with (min, max) bounds, not parent–child checks. Insertion order decides the height of a plain BST.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'What is the postorder traversal of the notes’ tree (1 with children 2 and 3; 2 with children 4 and 5; 3 with right child 6)?',
      choices: ['4 5 2 6 3 1', '4 2 5 1 3 6', '1 2 4 5 3 6', '4 5 6 2 3 1'], answer: 0,
      explain: '<p>Left subtree (4 5 2), right subtree (6 3), then the root 1. 4 2 5 1 3 6 is inorder and 1 2 4 5 3 6 is preorder.</p>' },
    { id: 'q2', type: 'fill', prompt: 'Counting edges, what is the diameter of the notes’ tree?',
      answer: '4', accept: ['four', '4 edges'],
      explain: '<p>The path 4–2–1–3–6 has 4 edges (5 nodes, which is what the notes report).</p>' },
    { id: 'q3', type: 'mcq', prompt: 'How much extra space does a recursive inorder traversal need on a tree of height h?',
      choices: ['O(h): one stack frame per level', 'O(1)', 'O(n) always', 'O(log n) always'], answer: 0,
      explain: '<p>The deepest chain of active calls equals the height. That is O(log n) for balanced trees and O(n) for a path.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'Deleting 5 from the notes’ BST (8, 5, 3, 1, 4, 6, 10, 11, 14 inserted in that order) uses which replacement key?',
      choices: ['6, the inorder successor', '4, the inorder predecessor', '3, the left child', '8, the parent'], answer: 0,
      explain: '<p>5 has two children; Hibbard deletion copies the smallest key of the right subtree (6) and deletes that node. Inorder becomes 1 3 4 6 8 10 11 14.</p>' },
    { id: 'q5', type: 'tf', prompt: 'A tree is a valid BST if every node’s left child is smaller and its right child is larger than the node.', answer: false,
      explain: '<p>False. 5 → left 3 → right 7 passes that check but 7 is in 5’s left subtree. Carry (min, max) bounds down the tree.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'The notes’ <code>delete(root, 99)</code> is called on a BST that does not contain 99. What happens?',
      choices: ['NullPointerException', 'It returns the tree unchanged', 'It deletes the largest key', 'It loops forever'], answer: 0,
      explain: '<p>There is no <code>root == null</code> check, so after passing a leaf it reads <code>root.data</code> on null (reproduced on JDK 25).</p>' },
    { id: 'q7', type: 'scenario', stem: '<p>A service keeps sessions in an in-house ordered map built on a plain (unbalanced) BST. Session IDs are increasing timestamps. Lookups get slower every hour, and a nightly recursive export now fails with <code>StackOverflowError</code>.</p>',
      prompt: 'What is happening, and what is the fix?',
      choices: ['Sorted inserts make the BST a path (height n − 1): searches are O(n) and recursion depth is n. Use TreeMap (red-black) or another balanced tree.', 'The JVM needs more heap', 'The comparator overflows', 'Inorder traversal is O(n²)'], answer: 0,
      explain: '<p>Inserting 1…n in order makes every node a right child. Our 100,000-key path overflowed recursive code. A balanced tree keeps height O(log n).</p>' },
    { id: 'q8', type: 'fill', prompt: 'With the root at level 0, what is the sum of the nodes at level 2 of the notes’ tree?',
      answer: '15', accept: ['fifteen'],
      explain: '<p>Level 2 holds 4, 5 and 6: 15. (The notes list this problem but never implement it.)</p>' },
    { id: 'q9', type: 'mcq', prompt: 'Why is the notes’ first diameter method O(n²) on a path-shaped tree?',
      choices: ['At every node it recomputes both subtree heights from scratch as well as recursing for diameters', 'It sorts the nodes', 'It uses a queue', 'It visits each node exactly once'], answer: 0,
      explain: '<p>Height costs O(size of subtree), done at every node: n + (n−1) + … ≈ n²/2. Our run: 1,003,001 calls for 1,000 nodes. Returning height and diameter together is O(n).</p>' },
    { id: 'q10', type: 'mcq', prompt: 'You insert the keys 4, 2, 6, 1, 3, 5, 7 into an empty BST. What is its height in edges?',
      choices: ['2', '6', '3', '1'], answer: 0,
      explain: '<p>It is a perfect tree: 4 at the root, 2 and 6 below, then 1, 3, 5, 7. Inserting 1…7 in order instead gives height 6.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Preorder / inorder / postorder?', back: 'Node-L-R / L-node-R / L-R-node.' },
    { id: 'f2', front: 'Level-order traversal?', back: 'BFS with a queue; process q.size() nodes per level.' },
    { id: 'f3', front: 'Iterative inorder?', back: 'Push while going left; pop, visit, go right; repeat while cur != null or the stack is non-empty.' },
    { id: 'f4', front: 'Height convention in this course?', back: 'Edges: empty −1, leaf 0. Node count = edges + 1 (the notes’ convention).' },
    { id: 'f5', front: 'Diameter in O(n)?', back: 'Postorder depth; at each node best = max(best, leftDepth + rightDepth) edges.' },
    { id: 'f6', front: 'BST delete cases?', back: 'Leaf: remove. One child: replace with it. Two children: copy the inorder successor (min of right subtree) and delete it there.' },
    { id: 'f7', front: 'Validate a BST?', back: 'Recurse with bounds (lo, hi): left gets (lo, node), right gets (node, hi). Or check inorder is strictly increasing.' },
    { id: 'f8', front: 'BST height vs insertion order?', back: 'Random order: ~1.39 lg n compares per search on average. Sorted order: a path of height n − 1.' },
    { id: 'f9', front: 'Morris traversal?', back: 'Inorder in O(1) extra space by temporarily threading the rightmost node of each left subtree back to its ancestor; restores the tree.' },
    { id: 'f10', front: 'Three bugs in the notes’ tree code?', back: 'Static index never reset (second build fails); delete with no null guard (NPE); delete’s returned root ignored.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Sum of nodes at level K</strong> (listed but not implemented in the notes, DS p.18). Write it and give the result for the notes’ tree at level 2, with the root at level 0.</p>',
      hint: '<p>Recurse with K − 1 into both children; return the node’s value when K reaches 0. Or use the level-order loop and stop at level K.</p>',
      solution: '<pre><code class="language-java">static int sumAtLevel(Node r, int k) {\n    if (r == null) return 0;\n    if (k == 0) return r.data;\n    return sumAtLevel(r.left, k - 1) + sumAtLevel(r.right, k - 1);\n}</code></pre><p>Level 2 holds 4, 5 and 6, so the result is <strong>15</strong> (checked on JDK 25). It visits only the top K + 1 levels.</p>' },
    { id: 'e2',
      prompt: '<p><strong>isValidBST.</strong> Implement it with min/max bounds so that it works for every <code>int</code> key, including <code>Integer.MIN_VALUE</code> and <code>Integer.MAX_VALUE</code>. Test it on the tree 5 → left 3 → right 7.</p>',
      solution: '<p>Use <code>long</code> bounds starting at <code>Long.MIN_VALUE</code> and <code>Long.MAX_VALUE</code> (see the code above), so no int key is excluded by a sentinel. The 5–3–7 tree returns <strong>false</strong>, while a parent–child-only check returns true (both checked on JDK 25).</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Data_Structures_29Dec25.pdf', pages: '18–25', note: 'binary tree builder, traversals, height, diameter; BST insert/search/delete; corrected' },
    { kind: 'web', title: 'Algorithms 4e, §3.2 Binary Search Trees (Hibbard deletion, average cost)', publisher: 'Sedgewick & Wayne, Princeton', url: 'https://algs4.cs.princeton.edu/32bst/', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Tree traversal (including Morris in-order traversal)', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Tree_traversal', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Threaded binary tree (J. M. Morris, "Traversing binary trees simply and cheaply", IPL 9(5), 1979)', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Threaded_binary_tree', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Algorithms 4e: Algorithms and Data Structures Cheatsheet (BST costs)', publisher: 'Sedgewick & Wayne, Princeton', url: 'https://algs4.cs.princeton.edu/cheatsheet/', retrieved: '2026-12-07' },
    { kind: 'note', title: 'Verified by running', note: 'Traversals (recursive, iterative, Morris), height and diameter in both conventions, naive-diameter call counts, sum at level 2, the static-index AIOOBE, BST delete results, the NPE and stale-root bugs, the validation counterexample, heights for sorted/balanced/shuffled inserts and the StackOverflowErrors come from Verify47.java on Temurin 25.0.5.1, 2026-12-07. AlgoViz frames were generated by running trace.js (Node 22).' }
  ]
});
