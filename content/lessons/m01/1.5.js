/* Lesson 1.5 — Strings: immutability, pool & interning, StringBuilder, compact strings, text blocks.
   Facts: String javadoc & String.java / AbstractStringBuilder.java (jdk-25-ga); JLS SE 25 §3.10.5 and §15.29;
   JDK 7 release notes (pool moved to the heap); JEP 254 (compact strings), JEP 192 + JDK 18 release notes (dedup),
   JEP 280 (indy concatenation), JEP 378 (text blocks); StringTokenizer javadoc.
   Every output shown was produced on Temurin 25.0.5.1 on 2026-12-07 (timings: one laptop, illustrative only). */
(function () {
  'use strict';
  // objs: { id: [x, y, label, inPool] }, vars: [[name, objId]], cmp: text under the picture
  var OBJ = { halo: [175, 44, '"halo"', 1], ha: [175, 104, '"ha"', 1], lo: [175, 164, '"lo"', 1], b: [440, 44, '"halo" (new)', 0], e: [440, 124, '"halo" (built at run time)', 0] };
  function pool(show, vars, cmp) {
    var out = '<svg viewBox="0 0 640 250" style="width:100%;max-width:640px" role="img"><title>Variables on the left; the heap on the right with the string pool inside it. ' + cmp + '</title>' +
      '<defs><marker id="l15arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>' +
      '<rect x="140" y="8" width="494" height="214" rx="8" style="fill:none;stroke:currentColor;stroke-width:1.5"/>' +
      '<text x="620" y="26" text-anchor="end" font-size="13" font-weight="700">Heap</text>' +
      '<rect x="155" y="22" width="210" height="190" rx="8" style="fill:var(--accent-soft);stroke:var(--accent);stroke-dasharray:5 4"/>' +
      '<text x="260" y="38" text-anchor="middle" font-size="12" font-weight="700">string pool (in the heap)</text>';
    show.forEach(function (id) {
      var o = OBJ[id];
      out += '<rect x="' + o[0] + '" y="' + (o[1] + 4) + '" width="' + (o[3] ? 170 : 180) + '" height="36" rx="6" style="fill:var(--bg);stroke:currentColor"/>' +
        '<text x="' + (o[0] + (o[3] ? 85 : 90)) + '" y="' + (o[1] + 27) + '" text-anchor="middle" font-size="12">' + o[2] + '</text>';
    });
    vars.forEach(function (v, i) {
      var y = 30 + i * 32, o = OBJ[v[1]], ty = o[1] + 22;
      out += '<rect x="8" y="' + (y - 14) + '" width="70" height="24" rx="4" style="fill:var(--code-bg);stroke:currentColor;stroke-width:.5"/>' +
        '<text x="16" y="' + (y + 3) + '" font-size="12" font-family="monospace">' + v[0] + '</text><circle cx="68" cy="' + (y - 2) + '" r="3.5" fill="currentColor"/>' +
        '<path d="M68,' + (y - 2) + ' C 120,' + (y - 2) + ' ' + (o[0] - 50) + ',' + ty + ' ' + (o[0] - 2) + ',' + ty + '" fill="none" stroke="currentColor" stroke-width="1.4" marker-end="url(#l15arr)"/>';
    });
    return out + '<text x="320" y="242" text-anchor="middle" font-size="12" font-weight="700">' + cmp + '</text></svg>';
  }

  LP.registerLesson({
    id: '1.5',
    title: 'Strings',
    objectives: [
      'Predict <code>==</code> results for literals, constant expressions, <code>new String</code> and run-time concatenation.',
      'Explain why <code>String</code> is immutable and final, and what that buys.',
      'Choose <code>StringBuilder</code> for building strings in loops, and explain the cost of <code>+=</code>.',
      'Explain compact strings, interning and string deduplication, and when each saves memory.',
      'Write text blocks and predict how their indentation is stripped.'
    ],
    sections: [
      {
        id: 'immutable',
        title: 'Strings never change',
        html: `
<p>A <code>String</code> is an <dfn data-g="immutable-object">immutable object</dfn>: once created, its characters never change. Methods that look like they modify it return a new string instead.</p>
<pre><code class="language-java">String s = "java";
String t = s.toUpperCase();
s.concat("!");          // result thrown away
System.out.println(s + " " + t);   // java JAVA</code></pre>
<p>Why design it this way? Because strings are everywhere and get shared everywhere:</p>
<ul>
<li><strong>Safe sharing.</strong> Equal literals can share one object (the pool, below) only because nobody can change it under the others.</li>
<li><strong>Security.</strong> A file name, URL or class name checked by one piece of code cannot be swapped by another afterwards. Class loading looks classes up by name.</li>
<li><strong>Thread safety.</strong> Any number of threads can read a string without locking.</li>
<li><strong>Hash caching.</strong> <code>String</code> stores its hash code in a field after the first <code>hashCode()</code> call, which makes strings fast <code>HashMap</code> keys (lesson 3.3). That only works because the content can't change.</li>
</ul>
<p>The class is also <code>final</code>, so nobody can write a "mutable String" subclass and pass it where a <code>String</code> is expected. Immutability itself comes from the private final fields and the absence of mutators; <code>final</code> on the class protects it.</p>`
      },
      {
        id: 'pool',
        title: 'The string pool and interning',
        html: `
<p>The JVM keeps a <dfn data-g="string-pool">string pool</dfn>: a table of shared <code>String</code> objects. The JLS says string literals, and constant expressions such as <code>"ha" + "lo"</code>, are always interned "as if by execution of the method <code>String.intern</code>". So every <code>"halo"</code> literal in your program refers to the same object.</p>
<p><dfn data-g="interning">Interning</dfn> means "give me the pool's copy of this content", adding it if absent. Literals are interned automatically when the class's constant pool entry is resolved; you can intern any string by calling <code>s.intern()</code>.</p>
<p>Strings built at run time are new objects. <code>new String("halo")</code> always makes a new object, and so does <code>d + "lo"</code> when <code>d</code> is an ordinary variable.</p>
<div class="callout"><span class="callout-title">Worked example: predict the pool (Code p.6, using the notes' "halo" from Java p.6)</span>
<pre><code class="language-java">String a = "halo";
String b = new String("halo");
String c = "ha" + "lo";          // constant expression: folded by javac
String d = "ha";
String e = d + "lo";             // d is not a constant: built at run time

a == b              // false
a == c              // true
a.equals(b)         // true
a == e              // false
a == e.intern()     // true

final String fd = "ha";          // a constant variable
String fe = fd + "lo";
a == fe             // true: fd + "lo" is now a constant expression</code></pre>
<p>All results were checked on JDK 25. The notes' own version with <code>"Hello"</code> (Code p.6) prints true, false, true, false, true, as its comments say. Step through the picture below.</p></div>`,
        widget: {
          type: 'stepper',
          title: 'Pool and heap, line by line',
          steps: [
            { title: 'A literal', html: pool(['halo'], [['a', 'halo']], 'a refers to the pooled "halo"'),
              caption: '<p><code>String a = "halo";</code> The literal is taken from the pool. Note that the pool is <em>inside</em> the heap: since JDK 7, interned strings live in the main heap like other objects.</p>' },
            { title: 'A new String', html: pool(['halo', 'b'], [['a', 'halo'], ['b', 'b']], 'a == b → false'),
              caption: '<p><code>String b = new String("halo");</code> <code>new</code> always creates a new object outside the pool, with the same characters. Same content, different identity: <code>a == b</code> is false, <code>a.equals(b)</code> is true.</p>' },
            { title: 'A constant expression', html: pool(['halo', 'b'], [['a', 'halo'], ['b', 'b'], ['c', 'halo']], 'a == c → true'),
              caption: '<p><code>String c = "ha" + "lo";</code> is a constant expression, so javac folds it into the literal <code>"halo"</code> at compile time. <code>c</code> gets the pooled object: <code>a == c</code> is true.</p>' },
            { title: 'Concatenation at run time', html: pool(['halo', 'ha', 'lo', 'b', 'e'], [['a', 'halo'], ['b', 'b'], ['c', 'halo'], ['d', 'ha'], ['e', 'e']], 'a == e → false'),
              caption: '<p><code>String d = "ha"; String e = d + "lo";</code> Here <code>d</code> is an ordinary variable, so <code>d + "lo"</code> is computed at run time and produces a new, unpooled string. <code>a == e</code> is false.</p>' },
            { title: 'Interning', html: pool(['halo', 'ha', 'lo', 'b', 'e'], [['a', 'halo'], ['b', 'b'], ['c', 'halo'], ['d', 'ha'], ['e', 'e'], ['intern', 'halo']], 'a == e.intern() → true'),
              caption: '<p><code>e.intern()</code> (the box labelled <em>intern</em>) looks up the content in the pool and returns the pooled object, which already exists. <code>a == e.intern()</code> is true; <code>e</code> itself is unchanged.</p>' },
            { title: 'A final constant variable', html: pool(['halo', 'ha', 'lo', 'b', 'e'], [['a', 'halo'], ['fd', 'ha'], ['fe', 'halo']], 'a == fe → true'),
              caption: '<p><code>final String fd = "ha"; String fe = fd + "lo";</code> A <code>final</code> local initialised with a constant is a <em>constant variable</em>, so <code>fd + "lo"</code> is a constant expression again and is folded at compile time. <code>a == fe</code> is true. The lesson: never rely on <code>==</code> for content; use <code>equals</code>.</p>' }
          ]
        }
      },
      {
        id: 'builder',
        title: 'Building strings: + versus StringBuilder',
        html: `
<p>Because strings are immutable, <code>s = s + x</code> copies all of <code>s</code> into a new string every time. In a loop that builds a string of length n, the copies add up to about n²/2 characters: <strong>O(n²)</strong>.
A <code>StringBuilder</code> keeps a growable buffer and appends in place: <strong>O(n)</strong> overall.</p>
<div class="callout"><span class="callout-title">Worked example: one character at a time</span>
<pre><code class="language-java">static String plus(int n)    { String s = ""; for (int i = 0; i &lt; n; i++) s = s + 'x'; return s; }
static String builder(int n) { StringBuilder sb = new StringBuilder();
                               for (int i = 0; i &lt; n; i++) sb.append('x'); return sb.toString(); }</code></pre>
<div class="table-scroll"><table><thead><tr><th scope="col">n</th><th scope="col"><code>+=</code></th><th scope="col">StringBuilder</th></tr></thead>
<tbody><tr><td>20,000</td><td>33.9 ms</td><td>1.41 ms</td></tr><tr><td>40,000</td><td>96.4 ms</td><td>0.88 ms</td></tr><tr><td>80,000</td><td>453.1 ms</td><td>0.37 ms</td></tr></tbody></table></div>
<p>One run on one laptop (JDK 25), so treat the numbers as illustrative: doubling n multiplies the <code>+=</code> time several times over, while the builder stays near zero (it even gets faster as the JIT warms up). For a single expression like <code>"id=" + id + ", name=" + name</code>, plain <code>+</code> is fine and idiomatic.</p></div>
<p><strong>How the buffer grows.</strong> A new <code>StringBuilder</code> has capacity 16. When it runs out, it grows to about <em>old × 2 + 2</em>: on JDK 25 we saw 16 → 34 → 70 → 142 → 286. <code>StringBuffer</code> grows the same way (they share <code>AbstractStringBuilder</code>), so the notes' formula on Java p.7 is right.
If you know the final size, pass it to the constructor to skip the copies.</p>
<p><strong>StringBuilder or StringBuffer?</strong> <code>StringBuffer</code> (Java 1.0) synchronizes every method. <code>StringBuilder</code> (Java 5) does not, and a builder is almost always a local variable used by one thread. Use <code>StringBuilder</code>.</p>`,
        widget: {
          type: 'codecompare',
          title: 'Palindrome check (notes, Code p.3, #7a)',
          intro: '<p>The notes build the reversed string and compare it with the input. Look at the loop, and at the last statement.</p>',
          lang: 'java',
          buggy:
'public static boolean palindromeCheck(String input) {\n' +
'    char[] ch = input.toCharArray();\n' +
'    String rev = "";\n' +
'\n' +
'    for (int i = ch.length - 1; i >= 0; i--) {\n' +
'        rev = rev + ch[i];\n' +
'    }\n' +
'\n' +
'   return rev.equals(input)\n' +
'}\n',
          bugs: [
            { lines: [9], text: '<strong>Does not compile.</strong> The semicolon is missing; javac 25 reports <code>error: \';\' expected</code>.' },
            { lines: [6], text: '<strong>Quadratic time.</strong> Each <code>rev + ch[i]</code> copies the whole string built so far, so the loop is O(n²) time and creates n temporary strings. Use a <code>StringBuilder</code>, or avoid building a copy at all.' },
            { lines: [2], text: '<strong>No null check.</strong> <code>palindromeCheck(null)</code> throws <code>NullPointerException</code>. Decide what null should mean and handle it (the notes\' two-pointer version on the same page returns false).' }
          ],
          fixed:
'public static boolean isPalindrome(String input) {\n' +
'    if (input == null) return false;\n' +
'    int left = 0, right = input.length() - 1;\n' +
'    while (left < right) {                      // O(n) time, O(1) extra space\n' +
'        if (input.charAt(left++) != input.charAt(right--)) return false;\n' +
'    }\n' +
'    return true;\n' +
'}\n' +
'\n' +
'// or, if you want the reversed copy anyway:\n' +
'// new StringBuilder(input).reverse().toString().equals(input)\n',
          fixedNote: '<p>Checked on JDK 25: the original fails to compile; with the semicolon added it returns true for "level" and builds "avaj" from "java"; <code>new StringBuilder("racecar").reverse()</code> equals the input.</p>'
        }
      },
      {
        id: 'memory',
        title: 'Strings in memory: compact strings and deduplication',
        html: `
<p>Strings are often the biggest consumer of heap in a backend service. The JDK has two tricks.</p>
<p><strong><dfn data-g="compact-strings">Compact strings</dfn> (JDK 9, JEP 254).</strong> A <code>String</code> stores a <code>byte[]</code> plus a <em>coder</em> flag. If every character fits in Latin-1, it uses one byte per character; otherwise two bytes (UTF-16). Reading the private fields on JDK 25:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">String</th><th scope="col">length()</th><th scope="col">coder</th><th scope="col">bytes stored</th></tr></thead>
<tbody><tr><td><code>"hello"</code></td><td>5</td><td>Latin-1</td><td>5</td></tr><tr><td><code>"héllo"</code></td><td>5</td><td>Latin-1 (é is in Latin-1)</td><td>5</td></tr>
<tr><td><code>"hello€"</code></td><td>6</td><td>UTF-16 (€ is not)</td><td>12</td></tr><tr><td><code>"日本"</code></td><td>2</td><td>UTF-16</td><td>4</td></tr></tbody></table></div>
<p>One non-Latin-1 character doubles the storage of the whole string. With <code>-XX:-CompactStrings</code>, all four use UTF-16 (<code>"hello"</code> takes 10 bytes). Compact strings are on by default, and you rarely have a reason to turn them off.</p>
<p><strong>Interning vs <dfn data-g="string-dedup">deduplication</dfn>.</strong> Suppose a heap dump shows two million copies of <code>"GB"</code> read from a database.</p>
<ul>
<li><code>intern()</code> merges them into <em>one object</em>, but only where your code calls it, and each call costs a lookup in the pool's hash table.</li>
<li><code>-XX:+UseStringDeduplication</code> lets the garbage collector find equal strings and make them share <em>one backing array</em>. The <code>String</code> objects stay distinct (so <code>==</code> is unchanged), and it costs some GC work. It started with G1 (JDK 8u20, JEP 192); JDK 18 added Serial, Parallel and ZGC. It is off by default.</li>
<li>Often the best fix is in the code: map repeated values to an <code>enum</code> or a small canonical cache when they are parsed.</li>
</ul>
<details class="deeper"><summary>🔬 Go deeper: how javac compiles +, and how many objects new String creates</summary><div>
<p><strong>Indified concatenation (JEP 280, JDK 9).</strong> javac no longer emits a <code>StringBuilder</code> chain for <code>a + b</code>. It emits one <code>invokedynamic</code> call to <code>StringConcatFactory.makeConcatWithConstants</code>, so the JDK can choose the best strategy at run time without recompiling your code (javap on JDK 25 shows exactly this).
It makes each expression faster, but a <code>+=</code> loop is still O(n²), because every iteration still produces a whole new string.</p>
<p><strong>"How many objects does <code>new String("a")</code> create?"</strong> The honest answer is "it depends". It always creates one new <code>String</code>. The literal <code>"a"</code> is a pooled object created when that constant is first resolved, and it may already exist because other code used the same literal. Whether the two share a backing array is an implementation detail. Don't memorise "exactly two".</p>
<p><strong>Finding duplicates.</strong> Heap-dump tools can list duplicate strings and the memory they waste (lesson 5.7).</p>
</div></details>`
      },
      {
        id: 'text-blocks',
        title: 'Text blocks',
        html: `
<p>A <dfn data-g="text-block">text block</dfn> (Java 15, JEP 378) is a multi-line string literal between <code>"""</code> delimiters. No <code>\\n</code>, no <code>+</code>, no escaped quotes:</p>
<pre><code class="language-java">String json = """
    {
      "name": "Alice",
      "age": 25
    }
    """;</code></pre>
<p>The compiler removes <em>incidental</em> indentation: the whitespace that only exists because the text block is indented with your code. It finds the smallest indentation among the content lines <em>and the closing delimiter line</em>, and strips that much from every line.
Here the result starts at <code>{</code> in column 0, and the two inner lines keep their two extra spaces.</p>
<div class="callout"><span class="callout-title">Worked example: the closing delimiter controls the indent</span>
<pre><code class="language-java">String moved = """
        Line 1
            Line 2
        Line 3
    """;                 // closing """ is 4 spaces left of the content</code></pre>
<p>On JDK 25 each line keeps 4 leading spaces (<code>····Line 1</code>, <code>········Line 2</code>, <code>····Line 3</code>), because the closing delimiter is the least-indented line. Put the closing <code>"""</code> at the content's indentation to strip it all, or on the last content line (<code>Line 3"""</code>) to leave out the final newline.
Trailing spaces on each line are removed too; write <code>\\s</code> where you need one kept.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"By default, text blocks preserve indentation; remove it with <code>.stripIndent()</code>."</strong> (notes, Java p.71) Wrong: the compiler already strips incidental indentation. On JDK 25, calling <code>.stripIndent()</code> on the notes' own example changes nothing. <code>stripIndent()</code> exists for strings built at run time.</li>
<li><strong>"char[], <code>new String</code> and a literal are all the same."</strong> (notes, Java p.6) Same characters, different objects: a <code>char[]</code> is not a <code>String</code> at all, and <code>new String(...) == "halo"</code> is false.</li>
<li><strong>"String uses the pool; StringBuffer uses heap memory."</strong> (notes, Java p.8) Every <code>String</code> is a heap object, and the pool itself has been in the main heap since JDK 7.</li>
<li><strong>Comparing strings with <code>==</code></strong>: it can pass in tests (literals are pooled) and fail on strings read from input or built at run time.</li>
<li><strong><code>+=</code> in a loop</strong> over large or unbounded input.</li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy</span><ul>
<li><strong>PermGen string pool</strong> (JDK 6 and earlier) → interned strings live in the main heap since JDK 7; PermGen itself was removed in JDK 8.</li>
<li><strong><code>StringBuffer</code></strong> → <code>StringBuilder</code> (Java 5) for single-threaded building.</li>
<li><strong><code>StringTokenizer</code></strong>: its javadoc calls it "a legacy class that is retained for compatibility reasons" and recommends <code>String.split</code> or <code>java.util.regex</code>.</li>
</ul></aside>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why is String immutable and final?" Safe sharing (pool), security of names and paths, thread safety, cached hash codes; final so no subclass can break the guarantee.</li>
<li>"How many objects does <code>new String("a")</code> create?" One new String every time, plus the pooled literal if it was not already resolved: "it depends", with reasons.</li>
<li>Senior: "A heap dump shows 2 million copies of the same country code. What do you do?" Find the source (parsing, ORM mapping), canonicalise there (enum or cache), consider <code>-XX:+UseStringDeduplication</code>; explain why <code>intern()</code> everywhere is not the first choice.</li></ul></aside>`
      }
    ],
    takeaways: [
      'Strings are immutable; "modifying" methods return new strings. That enables pooling, safe sharing and cached hash codes.',
      'Literals and constant expressions (including <code>final</code> constant variables) are interned; <code>new String</code> and run-time concatenation create new objects.',
      'Compare strings with <code>equals</code>; <code>==</code> compares identity and depends on how each string was made.',
      'The pool is inside the heap (since JDK 7).',
      '<code>+=</code> in a loop is O(n²); use <code>StringBuilder</code> (capacity 16, grows to about old × 2 + 2).',
      'Compact strings store Latin-1 text at one byte per char; dedup shares arrays, intern shares objects.',
      'Text blocks strip incidental indentation at compile time; the closing <code>"""</code> position counts.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: '<code>String a = "halo"; String b = new String("halo");</code> What is <code>a == b</code>?',
        choices: ['false', 'true', 'It depends on the JVM', 'It does not compile'], answer: 0,
        explain: '<p><code>new</code> always creates a new object, so the identities differ. <code>a.equals(b)</code> is true.</p>' },
      { id: 'q2', type: 'mcq', prompt: '<code>String a = "halo"; String c = "ha" + "lo";</code> What is <code>a == c</code>?',
        choices: ['true', 'false', 'It depends on the JIT', 'It throws'], answer: 0,
        explain: '<p><code>"ha" + "lo"</code> is a constant expression, folded at compile time into the literal "halo", which is interned. Both refer to the pooled object.</p>' },
      { id: 'q3', type: 'mcq', prompt: '<code>String d = "ha"; String e = d + "lo";</code> What are <code>"halo" == e</code> and <code>"halo" == e.intern()</code>?',
        choices: ['false, then true', 'true, then true', 'false, then false', 'true, then false'], answer: 0,
        explain: '<p><code>d</code> is not a constant variable, so the concatenation happens at run time and creates a new object. <code>intern()</code> returns the pooled "halo".</p>' },
      { id: 'q4', type: 'tf', prompt: 'If <code>d</code> is declared <code>final String d = "ha";</code>, then <code>"halo" == d + "lo"</code> is true.', answer: true,
        explain: '<p>True. A final local initialised with a constant is a constant variable, so <code>d + "lo"</code> is a constant expression and is interned (JDK 25 prints true).</p>' },
      { id: 'q5', type: 'mcq', prompt: 'Where is the string pool on JDK 25?',
        choices: ['In the main Java heap', 'In PermGen', 'In Metaspace', 'On each thread\'s stack'], answer: 0,
        explain: '<p>Since JDK 7 interned strings are allocated in the main heap. PermGen was removed in JDK 8; Metaspace holds class metadata, not string objects.</p>' },
      { id: 'q6', type: 'fill', prompt: 'With compact strings on (the default), how many bytes does JDK 25 use to store the characters of <code>"hello€"</code>? (6 characters)',
        answer: '12', accept: ['twelve'],
        explain: '<p>€ is not in Latin-1, so the whole string uses UTF-16: 6 × 2 = 12 bytes. <code>"hello"</code> alone takes 5.</p>' },
      { id: 'q7', type: 'mcq', prompt: 'What does <code>-XX:+UseStringDeduplication</code> do?',
        choices: ['The GC makes equal String objects share one backing array; the objects stay distinct', 'It interns every string, so == works for content', 'It compresses strings to UTF-8', 'It removes duplicate entries from collections'], answer: 0,
        explain: '<p>Dedup shares the character arrays and leaves identities alone, so <code>==</code> results do not change. <code>intern()</code> is what merges identities.</p>' },
      { id: 'q8', type: 'mcq', prompt: 'Why is <code>s += x</code> inside a loop of n iterations slow?',
        choices: ['Each iteration copies the whole string so far: O(n²) total', 'String.concat is synchronized', 'The pool fills up and triggers GC on every iteration', 'invokedynamic is interpreted and never JIT-compiled'], answer: 0,
        explain: '<p>Strings are immutable, so each step builds a new string from the old one. A StringBuilder appends into one growing buffer: O(n). Indified concatenation (JEP 280) speeds up each expression but cannot remove the copying.</p>' },
      { id: 'q9', type: 'scenario', stem: '<p>A text block is written with its content indented 8 spaces and its closing <code>"""</code> indented 4 spaces. A teammate wants to call <code>.stripIndent()</code> on it, as the notes suggest, to get rid of the leading spaces.</p>',
        prompt: 'What does the string contain, and does stripIndent help?',
        choices: ['Every line keeps 4 leading spaces; stripIndent changes nothing. Move the closing """ to column 8 instead', 'Every line keeps 8 spaces; stripIndent removes them', 'No leading spaces; stripIndent is not needed', 'It does not compile: the delimiter must align with the content'], answer: 0,
        explain: '<p>The compiler strips the smallest indentation, which includes the closing delimiter line (4 spaces). The result has no further common indentation to strip, so <code>stripIndent()</code> is a no-op (checked on JDK 25). Align the delimiter with the content.</p>' },
      { id: 'q10', type: 'tf', prompt: 'A new <code>StringBuilder()</code> has capacity 16, and after the 17th <code>append</code> of one character its capacity is 34.', answer: true,
        explain: '<p>True on JDK 25: 16 → 34 → 70 → 142 → 286, i.e. about old × 2 + 2.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'Why is String immutable?', back: 'Safe sharing via the pool, security of names/paths/class names, thread safety, and a cacheable hash code. final stops subclasses breaking it.' },
      { id: 'f2', front: 'Which strings are interned automatically?', back: 'Literals and compile-time constant expressions (including final constant variables). Run-time results are not, unless you call intern().' },
      { id: 'f3', front: 'Where does the string pool live?', back: 'In the main heap, since JDK 7 (before that, PermGen).' },
      { id: 'f4', front: 'Compact strings?', back: 'JDK 9+: byte[] plus a coder flag; Latin-1 = 1 byte/char, otherwise UTF-16 = 2 bytes/char for the whole string.' },
      { id: 'f5', front: 'intern() vs string deduplication?', back: 'intern() merges identities where you call it. Dedup (-XX:+UseStringDeduplication) lets the GC share backing arrays; objects stay distinct.' },
      { id: 'f6', front: 'StringBuilder vs StringBuffer?', back: 'Same API; StringBuffer (1.0) is synchronized, StringBuilder (5) is not. Use StringBuilder.' },
      { id: 'f7', front: 'StringBuilder growth?', back: 'Default capacity 16; grows to about old × 2 + 2 (16 → 34 → 70 → 142).' },
      { id: 'f8', front: 'Text block indentation rule?', back: 'The compiler strips the smallest common indentation of the content lines and the closing """ line, and trailing spaces. Use \\s to keep a trailing space.' },
      { id: 'f9', front: 'What does javac emit for a + b on strings (JDK 9+)?', back: 'An invokedynamic call to StringConcatFactory.makeConcatWithConstants (JEP 280).' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Predict the pool.</strong> For each line, say whether it prints true or false, then run it: <code>String x = "java";</code> <code>String y = "ja" + "va";</code> <code>String z = new String("java").intern();</code> <code>String p = "ja"; String w = p + "va";</code> → <code>x == y</code>, <code>x == z</code>, <code>x == w</code>, <code>x.equals(w)</code>.</p>',
        solution: '<p>true (constant expression), true (intern returns the pooled copy), false (run-time concatenation), true (same content). Run on JDK 25: <code>true true false true</code>.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Rewrite a concatenating loop.</strong> This method joins IDs into a comma-separated list: <code>String s = ""; for (long id : ids) { if (!s.isEmpty()) s += ","; s += id; } return s;</code>. Rewrite it in O(n), first with <code>StringBuilder</code>, then with a stream.</p>',
        hint: '<p><code>StringBuilder</code> with an explicit capacity; or <code>Collectors.joining(",")</code>.</p>',
        solution: '<pre><code class="language-java">StringBuilder sb = new StringBuilder(ids.size() * 8);\nfor (long id : ids) {\n    if (sb.length() &gt; 0) sb.append(\',\');\n    sb.append(id);\n}\nreturn sb.toString();\n\n// or\nreturn ids.stream().map(String::valueOf).collect(Collectors.joining(","));</code></pre><p>Both do one pass and no repeated copying.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '4–8, 71', note: 'String immutability, pool, StringBuffer, text blocks; corrected' },
      { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '3, 6', note: 'palindrome by concatenation; == vs equals quiz' },
      { kind: 'web', title: 'String (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/String.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'String.java (source, tag jdk-25-ga): value, coder and hash fields', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/jdk-25-ga/src/java.base/share/classes/java/lang/String.java', retrieved: '2026-12-07' },
      { kind: 'web', title: 'AbstractStringBuilder.java (source, tag jdk-25-ga): newCapacity', publisher: 'OpenJDK', url: 'https://raw.githubusercontent.com/openjdk/jdk/jdk-25-ga/src/java.base/share/classes/java/lang/AbstractStringBuilder.java', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JLS SE 25 Chapter 3 (§3.10.5 String Literals)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-3.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JDK 7 Release Notes: interned strings moved to the main heap', publisher: 'Oracle', url: 'https://www.oracle.com/java/technologies/javase/jdk7-relnotes.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 254: Compact Strings', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/254', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 192: String Deduplication in G1', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/192', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JDK 18 Release Notes: Serial, Parallel and ZGC support string deduplication', publisher: 'Oracle', url: 'https://www.oracle.com/java/technologies/javase/18-relnote-issues.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 280: Indify String Concatenation', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/280', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 378: Text Blocks', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/378', retrieved: '2026-12-07' },
      { kind: 'web', title: 'StringTokenizer (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/StringTokenizer.html', retrieved: '2026-12-07' },
      { kind: 'note', title: 'Verified by running', note: 'All == / intern results (both the "halo" and the Code p.6 "Hello" versions), compact-string coders and sizes (with and without -XX:-CompactStrings), StringBuilder/StringBuffer growth, the palindrome compile error, the concatenation timings, javap of indy concatenation, text-block outputs and the dedup flag were run on Temurin 25.0.5.1 on 2026-12-07.' }
    ]
  });
})();
