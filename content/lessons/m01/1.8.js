/* Lesson 1.8 — Exceptions: hierarchy, checked vs unchecked, try-with-resources, finally semantics, designing exceptions.
   Facts: JLS 25 ch. 11 (§11.1.1, §11.2.3, §11.3) and §14.20.2–14.20.3; Throwable / AutoCloseable / UncheckedIOException /
   InterruptedException javadoc (Java SE 25); Oracle Java Tutorials (Unchecked Exceptions — The Controversy; Interrupts);
   Spring Framework reference (DAO exception hierarchy); javac man page (-Xlint:finally); JEP 421.
   Every output, compiler message and stepper frame comes from programs in scratchpad/verify/1.8 run on Temurin 25.0.5.1
   on 2026-12-07. */
(function () {
  'use strict';
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function listing(code, lines) {
    return '<pre><code>' + code.map(function (l, i) {
      var n = (i + 1 < 10 ? ' ' : '') + (i + 1);
      return lines.indexOf(i + 1) >= 0 ? '<mark>▶' + n + ' ' + esc(l) + '</mark>' : ' ' + n + ' ' + esc(l);
    }).join('\n') + '</code></pre>';
  }
  function frame(code, lines, flight, ret, out) {
    return listing(code, lines) +
      '<p><strong>In-flight exception:</strong> ' + (flight ? '<code>' + esc(flight) + '</code>' : 'none') +
      ' · <strong>Pending return:</strong> ' + (ret || 'none') + '</p>' +
      (out ? '<p><strong>Console:</strong></p><pre><code>' + out.map(esc).join('\n') + '</code></pre>' : '');
  }
  var A = ['static int divide(int i) {   // called as divide(0)', '    try {', '        int a = 10 / i;', '    } catch (Exception e) {',
    '        return 10;', '    } finally {', '        return 20;', '    }', '}'];
  var B = ['static int swallow() {', '    try {', '        throw new IllegalStateException("lost");', '    } finally {',
    '        return 3;', '    }', '}'];
  var C = ['try (var a = new Res("A", false);', '     var b = new Res("B", true)) {   // B.close() throws IOException("closeB")',
    '    throw new IllegalStateException("body");', '} catch (Exception e) {',
    '    System.out.println("caught " + e + " suppressed=" + Arrays.toString(e.getSuppressed()));', '}'];
  var TO = ['open A', 'open B', 'close B', 'close A', 'caught java.lang.IllegalStateException: body suppressed=[java.io.IOException: closeB]'];
  var steps = [
    { title: 'A1 · try: 10 / 0 throws', html: frame(A, [3], 'ArithmeticException: / by zero', null), caption: '<strong>Scenario A</strong> (the notes\' Code p35). Integer division by zero throws <code>ArithmeticException</code>. Control leaves the try block.' },
    { title: 'A2 · catch: return 10 is pending', html: frame(A, [5], null, '10'), caption: 'The catch clause handles the exception, so nothing is in flight. <code>return 10</code> does not leave the method yet: the finally block must run first.' },
    { title: 'A3 · finally: return 20 replaces it', html: frame(A, [7], null, '20 (10 discarded)'), caption: 'A <code>return</code> in finally completes the whole try statement abruptly, so it wins. <code>divide(0)</code> returns 20, and so does <code>divide(1)</code>. <code>javac -Xlint:finally</code> warns: "finally clause cannot complete normally".' },
    { title: 'B1 · try throws', html: frame(B, [3], 'IllegalStateException: lost', null), caption: '<strong>Scenario B.</strong> No catch clause. The exception is in flight and would normally reach the caller after finally runs.' },
    { title: 'B2 · finally returns: the exception is forgotten', html: frame(B, [5], null, '3 (exception discarded)'), caption: 'JLS §14.20.2: if finally completes abruptly, the pending exception is "discarded and forgotten". <code>swallow()</code> returns 3 and the caller never learns that anything failed.' },
    { title: 'C1 · resources open left to right', html: frame(C, [1, 2], null, null, TO.slice(0, 2)), caption: '<strong>Scenario C: try-with-resources.</strong> A is opened, then B.' },
    { title: 'C2 · the body throws', html: frame(C, [3], 'IllegalStateException: body', null, TO.slice(0, 2)), caption: 'This is the <em>primary</em> exception. Before any catch clause runs, the resources must be closed.' },
    { title: 'C3 · close B (reverse order) fails', html: frame(C, [2], 'IllegalStateException: body  +suppressed IOException: closeB', null, TO.slice(0, 3)), caption: 'Resources close in reverse order, so B first. Its <code>IOException</code> does not replace the primary exception; it is attached with <code>addSuppressed</code>.' },
    { title: 'C4 · close A anyway', html: frame(C, [1], 'IllegalStateException: body  +suppressed IOException: closeB', null, TO.slice(0, 4)), caption: 'A failure while closing B does not stop A from being closed (JLS §14.20.3).' },
    { title: 'C5 · catch sees the primary exception', html: frame(C, [5], null, null, TO), caption: 'The catch clause receives the body\'s exception, with the close failure in <code>getSuppressed()</code>. Nothing is lost. Recorded on JDK 25.' }
  ];

  LP.registerLesson({
    id: '1.8',
    title: 'Exceptions',
    objectives: [
      'Classify any throwable as checked or unchecked using the JLS rule.',
      'Predict what a method returns or throws when <code>finally</code> contains a <code>return</code> or a <code>throw</code>.',
      'Trace try-with-resources: close order and suppressed exceptions.',
      'Recognise the compile-time rules: catch or declare, catch ordering, and what overriding methods may throw.',
      'Design exceptions for a service: checked or unchecked, translation at layer boundaries, chaining causes, and interrupts.'
    ],
    sections: [
      {
        id: 'hierarchy',
        title: 'The Throwable family, and what "checked" means',
        html: `
<p>Everything you can <code>throw</code> extends <code>Throwable</code>, which has two branches:</p>
<pre><code>Throwable
├── Error                      serious JVM or system problems; usually not caught
│   └── VirtualMachineError    → OutOfMemoryError, StackOverflowError
└── Exception                  conditions a program might handle
    ├── IOException, SQLException, InterruptedException, TimeoutException …   (checked)
    └── RuntimeException       → NullPointerException, IllegalArgumentException,
                                 IllegalStateException, ArithmeticException, UncheckedIOException …</code></pre>
<p>The JLS (§11.1.1) gives the rule in one sentence: the <dfn data-g="checked-exception">checked exception</dfn> classes are <code>Throwable</code> and all its subclasses <em>other than</em> <code>RuntimeException</code>, <code>Error</code> and their subclasses.
Those two families are the <dfn data-g="unchecked-exception">unchecked exceptions</dfn>.</p>
<p>"Checked" is purely a <strong>compile-time</strong> idea. The compiler insists that a method either catches each checked exception its body can throw or declares it with <code>throws</code> (the "catch or specify" requirement). At run time, every exception propagates in exactly the same way: up the call stack to the nearest matching <code>catch</code> (JLS §11.3).</p>
<div class="callout"><span class="callout-title">Worked example: classify ten throwables</span>
<p>We applied the JLS rule with reflection on JDK 25:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Class</th><th scope="col">Kind</th></tr></thead><tbody>
<tr><td><code>FileNotFoundException</code>, <code>SQLException</code>, <code>InterruptedException</code>, <code>TimeoutException</code></td><td>checked</td></tr>
<tr><td><code>Exception</code>, <code>Throwable</code></td><td>checked (they are not under RuntimeException or Error)</td></tr>
<tr><td><code>NumberFormatException</code>, <code>UncheckedIOException</code></td><td>unchecked (RuntimeException subclasses)</td></tr>
<tr><td><code>OutOfMemoryError</code>, <code>StackOverflowError</code></td><td>unchecked (Error subclasses)</td></tr>
</tbody></table></div>
<p><code>Class.forName("java.lang.VirtualMemoryError")</code> throws <code>ClassNotFoundException</code>: the class the notes name (Java p2) does not exist. The real parent of OOME and SOE is <code>VirtualMachineError</code>.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes (from the notes, Java pp. 1–3)</span><ul>
<li>"Runtime exceptions need to be handled within the try-catch block." No: unchecked exceptions need neither a catch nor a <code>throws</code>.</li>
<li>"Unchecked exceptions are not propagated … one must use throws." All exceptions propagate the same way; <code>throws</code> only satisfies the compiler for checked ones.</li>
<li>"The finally block can be used to handle errors not caught by the catch blocks." <code>finally</code> runs, then the exception keeps propagating. It does not handle anything.</li>
<li>"VirtualMemoryError." It is <code>VirtualMachineError</code>.</li>
</ul></aside>`
      },
      {
        id: 'compile-rules',
        title: 'What the compiler checks',
        html: `
<ul>
<li><strong>Catch or specify.</strong> Calling a method that declares <code>throws IOException</code> means you catch it or declare it yourself.</li>
<li><strong>Catch order.</strong> A catch clause may not come after a clause that already catches the same type or a supertype: it could never run (JLS §11.2.3).</li>
<li><strong>Impossible catches.</strong> Catching a checked exception the try block cannot throw is an error, except for <code>Exception</code> and <code>Throwable</code> themselves.</li>
<li><strong>Overriding.</strong> An overriding method may declare fewer or narrower checked exceptions than the method it overrides, never broader or new ones. It may declare any unchecked exception.</li>
</ul>`,
        widget: {
          type: 'codecompare',
          title: 'Does this compile?',
          intro: '<p>Three compile errors are hidden here. Find them, then reveal the exact messages from javac 25.</p>',
          lang: 'java',
          buggy:
'class Reader0 {\n' +
'    String read() throws FileNotFoundException { return ""; }\n' +
'}\n' +
'class Reader1 extends Reader0 {\n' +
'    @Override String read() throws IOException { return "x"; }\n' +
'}\n' +
'class Catches {\n' +
'    void m() {\n' +
'        try {\n' +
'            new FileInputStream("data.txt").close();\n' +
'        } catch (IOException e) {\n' +
'            System.out.println("io");\n' +
'        } catch (FileNotFoundException e) {\n' +
'            System.out.println("missing");\n' +
'        }\n' +
'    }\n' +
'    void n() {\n' +
'        try {\n' +
'            System.out.println("no I/O here");\n' +
'        } catch (IOException e) {\n' +
'            System.out.println("never");\n' +
'        }\n' +
'    }\n' +
'}\n',
          bugs: [
            { lines: [5], text: '<strong>Broader checked exception in an override.</strong> javac: <code>read() in Reader1 cannot override read() in Reader0 … overridden method does not throw IOException</code>. Callers holding a <code>Reader0</code> only prepared for <code>FileNotFoundException</code>.' },
            { lines: [13], text: '<strong>Subclass caught after superclass.</strong> javac: <code>exception FileNotFoundException has already been caught</code>. Put the more specific catch first.' },
            { lines: [20], text: '<strong>Impossible checked catch.</strong> javac: <code>exception IOException is never thrown in body of corresponding try statement</code>. Catching <code>Exception</code> here would compile, because it also covers unchecked exceptions.' }
          ],
          fixed:
'class Reader0 {\n' +
'    String read() throws IOException { return ""; }\n' +
'}\n' +
'class Reader1 extends Reader0 {\n' +
'    @Override String read() throws FileNotFoundException { return "x"; }   // narrower: OK\n' +
'}\n' +
'class Reader2 extends Reader0 {\n' +
'    @Override String read() throws IllegalStateException { return "y"; }  // unchecked: OK\n' +
'}\n' +
'class Catches {\n' +
'    void m() {\n' +
'        try {\n' +
'            new FileInputStream("data.txt").close();\n' +
'        } catch (FileNotFoundException e) {     // specific first\n' +
'            System.out.println("missing");\n' +
'        } catch (IOException e) {\n' +
'            System.out.println("io");\n' +
'        }\n' +
'    }\n' +
'}\n',
          fixedNote: '<p>The fixed version compiles cleanly on JDK 25. javac stops after the override error in a file, so we compiled the catch examples separately to collect all three messages.</p>'
        }
      },
      {
        id: 'finally',
        title: 'finally: what it guarantees and how it can hurt',
        html: `
<p>A <code>finally</code> block runs when the try statement finishes, whether it finished normally, by <code>return</code>, or by an exception. Then the original outcome carries on: the pending return value is returned, or the pending exception keeps propagating.</p>
<p>The trouble starts when finally itself finishes "abruptly", with a <code>return</code>, a <code>throw</code>, a <code>break</code> or a <code>continue</code>. That new outcome replaces the pending one (JLS §14.20.2):</p>
<pre><code class="language-java">static int b() { try { return 1; } finally { return 2; } }          // 2
static int swallow() { try { throw new IllegalStateException("lost"); }
                       finally { return 3; } }                     // 3, and no exception!
static void replace() { try { throw new IllegalStateException("primary"); }
                        finally { throw new RuntimeException("from finally"); } }
// caller sees "from finally", with 0 suppressed exceptions: "primary" is gone

static int c() { int x = 1; try { return x; } finally { x = 2; } }  // 1
static StringBuilder d() { var sb = new StringBuilder("a");
                           try { return sb; } finally { sb.append("b"); } }  // "ab"</code></pre>
<p>In <code>c()</code> the value 1 was already chosen as the return value, so changing <code>x</code> later does nothing. In <code>d()</code> the returned value is a reference, and finally changes the object it points to.
Compile with <code>javac -Xlint:finally</code> and the first and third examples get the warning <code>finally clause cannot complete normally</code>.</p>`,
        widget: { type: 'stepper', title: 'Control-flow tracer', intro: '<p>Three scenarios. Watch the in-flight exception and the pending return value at each step.</p>', steps: steps }
      },
      {
        id: 'twr',
        title: 'try-with-resources',
        html: `
<p><dfn data-g="try-with-resources">try-with-resources</dfn> (Java 7) closes every resource declared in its header, any object implementing <code>AutoCloseable</code>, when the block ends. The JLS (§14.20.3) fixes the details:</p>
<ul>
<li>Resources are initialized left to right and closed in <strong>reverse</strong> order. Only those that were initialized (and are non-null) are closed.</li>
<li>A failure in one <code>close()</code> does not stop the others from being closed.</li>
<li>If an exception is already in flight, a close failure is added to it as a <dfn data-g="suppressed-exception">suppressed exception</dfn> instead of replacing it.</li>
<li>Any <code>catch</code> or <code>finally</code> on the statement runs after the resources are closed.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: when the body and a close() both fail</span>
<pre><code class="language-java">try (var a = new Res("A", false); var b = new Res("B", true)) {   // B.close() throws IOException("closeB")
    throw new IllegalStateException("body");
} catch (Exception e) {
    System.out.println("caught " + e + " suppressed=" + Arrays.toString(e.getSuppressed()));
}
// open A
// open B
// close B
// close A
// caught java.lang.IllegalStateException: body suppressed=[java.io.IOException: closeB]</code></pre>
<p>Three variations, all run on JDK 25:</p>
<ul>
<li><strong>Only the close fails:</strong> the caught exception is <code>IOException: closeB</code> with no suppressed exceptions.</li>
<li><strong>The second resource's constructor throws:</strong> output <code>open A, close A</code>, then the constructor's exception is caught. Resources opened so far are still closed.</li>
<li><strong>The hand-written version</strong> <code>try { throw body; } finally { r.close(); }</code> loses the body exception: the caller sees only <code>IOException: closeM</code>, with 0 suppressed.</li>
</ul></div>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: manual finally { close() } and finalize()</span>
<p>Before Java 7, resources were closed in finally blocks, usually with nested try/catch around each <code>close()</code>, and a close failure could hide the real error. Use try-with-resources.
The notes (Java p1) still present <code>finalize()</code> as a cleanup hook. Finalization has been deprecated for removal since JDK 18 (JEP 421): it runs late or never and on an unspecified thread. For objects with no clear scope, <code>java.lang.ref.Cleaner</code> is the replacement (lesson 5.6).</p></aside>`
      },
      {
        id: 'design',
        title: 'Designing exceptions for a service',
        html: `
<p><strong>Checked or unchecked?</strong> Oracle's Java Tutorial gives the classic guideline: if a client can reasonably be expected to recover, make it checked; if the client cannot do anything about it, make it unchecked. It also warns against making everything unchecked just to avoid declaring it.
In practice, modern frameworks lean unchecked: Spring translates <code>SQLException</code> (checked) into its unchecked <code>DataAccessException</code> hierarchy, and checked exceptions do not fit lambdas and streams. Whichever you choose, document what can be thrown.</p>
<p><strong>Translate at layer boundaries.</strong> The <code>Throwable</code> javadoc explains why: letting a lower layer's exception escape ties the upper layer's API to its implementation. Catch it at the boundary and throw an exception that makes sense at the higher level, with the original as its cause.
This is <dfn data-g="exception-translation">exception translation</dfn>, and keeping the cause is <dfn data-g="exception-chaining">exception chaining</dfn>.</p>
<div class="callout"><span class="callout-title">Worked example: an order service</span>
<pre><code class="language-java">class OrderException extends RuntimeException {             // base type for the domain
    OrderException(String m) { super(m); }
    OrderException(String m, Throwable c) { super(m, c); }
}
class OrderNotFoundException extends OrderException {      // carries data callers can act on
    final long orderId;
    OrderNotFoundException(long id) { super("order " + id + " not found"); orderId = id; }
}
class DataAccessFailure extends RuntimeException {
    DataAccessFailure(String m, Throwable c) { super(m, c); }
}

// repository boundary: translate, keep the cause
catch (SQLException e) { throw new DataAccessFailure("loading order " + id, e); }
// service: absence is a domain outcome
return repo.find(id).orElseThrow(() -&gt; new OrderNotFoundException(id));</code></pre>
<p>Run on JDK 25: <code>get(2)</code> throws <code>order 2 not found id=2</code>; a simulated database failure surfaces as <code>loading order 13 &lt;- connection reset sqlState=08S01</code>, with the original <code>SQLException</code> (and its SQL state) still available through <code>getCause()</code>.</p></div>
<p><strong>More design rules:</strong></p>
<ul>
<li><strong>Always pass the cause.</strong> The notes' lambda helper (Java p48) does <code>throw new RuntimeException()</code>; in our run its <code>getCause()</code> was <code>null</code>. Use <code>new UncheckedIOException("save failed", ex)</code> or <code>new RuntimeException("…", ex)</code>.</li>
<li><strong>Define a custom type only when callers will handle it differently</strong> (retry, return 404, ask the user). Otherwise reuse <code>IllegalArgumentException</code>, <code>IllegalStateException</code> and friends. Put useful fields on it (IDs, codes) rather than making callers parse the message.</li>
<li><strong>Do not use exceptions for normal control flow.</strong> Creating one captures a stack trace (<code>fillInStackTrace</code>), whose cost grows with stack depth. If profiling shows that cost matters, <code>Throwable</code> has a protected constructor with <code>writableStackTrace = false</code>; in our run such an exception reported 0 stack frames. Measure first (lesson 5.8).</li>
<li><strong>Do not catch <code>Throwable</code> or <code>Error</code></strong> in business code. An <code>OutOfMemoryError</code> means the JVM may be in no state to continue.</li>
<li><strong>Never swallow <code>InterruptedException</code>.</strong> The Java Tutorial notes that a method throwing it clears the thread's interrupt status. In our run <code>isInterrupted()</code> was <code>false</code> inside the catch, and <code>true</code> again after <code>Thread.currentThread().interrupt()</code>. Rethrow it, or restore the flag (lesson 6.1).</li>
</ul>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li>Losing the cause: <code>throw new RuntimeException()</code> inside a catch (notes, Java p48).</li>
<li><code>return</code> or <code>throw</code> inside <code>finally</code>, which hides the real outcome (the notes show it on Code p35 without the warning).</li>
<li>Closing resources by hand in finally and losing the primary exception.</li>
<li><code>catch (Exception e) { e.printStackTrace(); }</code> and carrying on as if nothing happened.</li>
<li>Leaking low-level exceptions (<code>SQLException</code>, HTTP client exceptions) through service APIs.</li>
<li>Catching <code>InterruptedException</code> and doing nothing.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: suppression, stackless exceptions and error contracts</summary><div>
<p><strong>Suppression is optional.</strong> The same protected <code>Throwable</code> constructor can disable suppression. The javadoc says this should only happen in exceptional circumstances, such as a JVM reusing exception objects under low memory, and that subclasses must document it.</p>
<p><strong>Multi-catch</strong> (<code>catch (IOException | SQLException e)</code>) handles several unrelated types in one block; the alternatives may not be subclasses of each other.</p>
<p><strong>Helpful NullPointerExceptions</strong> (JDK 14, JEP 358) name the expression that was null. Reading a null static field <code>name</code> gave, on JDK 25: <code>Cannot invoke "String.length()" because "Npe.name" is null</code>.</p>
<p><strong>Error contracts.</strong> At an HTTP boundary, exceptions turn into status codes and problem details (lesson 14.2 covers Spring MVC exception handling); in Spring data access, into the <code>DataAccessException</code> hierarchy (M12–13).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span><ul>
<li>"A payment gateway call times out. Checked or unchecked?" Say what the caller can do: if callers are expected to retry or fall back, a checked exception (or a result type) forces them to decide; if the timeout can only be reported, an unchecked domain exception with the cause attached, translated at the client adapter, keeps the API clean. Either way, keep the cause and add context (gateway, payment ID).</li>
<li>"What happens when both the try block and <code>close()</code> throw?" With try-with-resources, the body's exception wins and the close failure is suppressed. With a hand-written finally, the close failure replaces it.</li>
<li>"What does <code>try { return 1; } finally { return 2; }</code> return?" 2, and the same trick would swallow an exception.</li>
</ul></aside>`
      }
    ],
    takeaways: [
      'Checked = <code>Throwable</code> and subclasses except <code>RuntimeException</code>, <code>Error</code> and their subclasses (JLS §11.1.1). "Checked" is a compile-time rule; all exceptions propagate the same way.',
      'finally always runs and then lets the original outcome continue, unless finally itself returns or throws, which replaces (and can hide) that outcome.',
      'try-with-resources closes in reverse order, keeps closing after a failure, and attaches close failures to the primary exception as suppressed.',
      'Overrides may throw fewer or narrower checked exceptions, never broader; catch specific types before general ones.',
      'Translate exceptions at layer boundaries and always pass the cause; create custom types only when callers will handle them differently.',
      'Restore the interrupt flag (or rethrow) when you catch <code>InterruptedException</code>.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'Which of these is a <strong>checked</strong> exception?',
        choices: ['<code>java.util.concurrent.TimeoutException</code>', '<code>NumberFormatException</code>', '<code>UncheckedIOException</code>', '<code>StackOverflowError</code>'], answer: 0,
        explain: '<p><code>TimeoutException</code> extends <code>Exception</code> directly, so it is checked. NumberFormatException and UncheckedIOException are RuntimeExceptions; StackOverflowError is an Error.</p>' },
      { id: 'q2', type: 'tf', prompt: 'Unchecked exceptions do not propagate to the caller unless the method declares them with <code>throws</code>.', answer: false,
        explain: '<p>False. Every exception propagates the same way at run time (JLS §11.3). <code>throws</code> only matters to the compiler, and only for checked exceptions.</p>' },
      { id: 'q3', type: 'fill', prompt: 'What does <code>divide(0)</code> return? <code>try { int a = 10 / i; } catch (Exception e) { return 10; } finally { return 20; }</code>',
        answer: '20', accept: ['twenty'],
        explain: '<p>The catch clause\'s <code>return 10</code> is pending when finally runs, and finally\'s <code>return 20</code> replaces it. <code>divide(1)</code> also returns 20 (run on JDK 25).</p>' },
      { id: 'q4', type: 'mcq', prompt: '<code>static int f() { int x = 1; try { return x; } finally { x = 2; } }</code> What does <code>f()</code> return?',
        choices: ['1', '2', 'It does not compile', 'It throws'], answer: 0,
        explain: '<p>The return value (1) is evaluated before finally runs. Assigning to <code>x</code> afterwards does not change it. (With a mutable object, finally could change the object\'s contents.)</p>' },
      { id: 'q5', type: 'mcq', prompt: 'In <code>try (var a = …; var b = …) { throw new IllegalStateException("body"); }</code>, <code>b.close()</code> throws <code>IOException("closeB")</code>. What does a surrounding catch receive?',
        choices: ['<code>IllegalStateException: body</code> with <code>IOException: closeB</code> suppressed', '<code>IOException: closeB</code> with the body exception as its cause', '<code>IOException: closeB</code> only', 'Both, one after the other'], answer: 0,
        explain: '<p>The body\'s exception is primary. b closes first (reverse order), its failure is added with <code>addSuppressed</code>, a is still closed, then the catch runs.</p>' },
      { id: 'q6', type: 'mcq', prompt: 'A superclass method declares <code>throws FileNotFoundException</code>. Which override compiles?',
        choices: ['One with no <code>throws</code> clause', 'One that declares <code>throws IOException</code>', 'One that declares <code>throws Exception</code>', 'One that declares <code>throws SQLException</code>'], answer: 0,
        explain: '<p>An override may throw fewer or narrower checked exceptions (or any unchecked ones). IOException and Exception are broader, and SQLException is unrelated. javac: "overridden method does not throw IOException".</p>' },
      { id: 'q7', type: 'tf', prompt: 'With a hand-written <code>try { … } finally { resource.close(); }</code>, if both the body and <code>close()</code> throw, the caller sees the close exception and the body\'s exception is lost.', answer: true,
        explain: '<p>True. The exception thrown by finally replaces the pending one (our run: <code>IOException: closeM</code>, 0 suppressed). try-with-resources fixes this by suppressing the close failure instead.</p>' },
      { id: 'q8', type: 'scenario', stem: '<p>A <code>JdbcOrderRepository</code> throws <code>SQLException</code> through <code>OrderService</code> and <code>OrderController</code>; all three declare <code>throws SQLException</code>. The team is moving one repository to a NoSQL store and every signature will have to change.</p>',
        prompt: 'What is the best redesign?',
        choices: ['Catch <code>SQLException</code> in the repository and throw a data-access exception (unchecked) with the original as its cause; throw domain exceptions such as <code>OrderNotFoundException</code> from the service', 'Change every signature to <code>throws Exception</code>', 'Catch <code>SQLException</code> in the repository, log it, and return <code>null</code>', 'Wrap it as <code>new RuntimeException()</code> in the controller'], answer: 0,
        explain: '<p>Translating at the boundary keeps storage details out of the service API, so the NoSQL change stays inside the repository. Keeping the cause preserves the SQL state for diagnosis. <code>throws Exception</code> hides intent, returning <code>null</code> loses the failure, and a cause-less RuntimeException loses the diagnosis.</p>' },
      { id: 'q9', type: 'mcq', prompt: 'Code catches <code>InterruptedException</code> around <code>Thread.sleep</code> but cannot rethrow it. What should the catch block do?',
        choices: ['Call <code>Thread.currentThread().interrupt()</code> to restore the interrupt status', 'Nothing: the flag is still set', 'Call <code>Thread.interrupted()</code>', 'Throw <code>new RuntimeException()</code>'], answer: 0,
        explain: '<p>Throwing <code>InterruptedException</code> clears the interrupt status (our run: <code>false</code> inside the catch). Restoring it lets code further up see that cancellation was requested.</p>' },
      { id: 'q10', type: 'mcq', prompt: 'Which class does <strong>not</strong> exist in the JDK?',
        choices: ['<code>VirtualMemoryError</code>', '<code>VirtualMachineError</code>', '<code>UncheckedIOException</code>', '<code>InternalError</code>'], answer: 0,
        explain: '<p><code>Class.forName("java.lang.VirtualMemoryError")</code> throws ClassNotFoundException. The notes meant <code>VirtualMachineError</code>, the parent of OutOfMemoryError and StackOverflowError (and InternalError).</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'JLS definition of checked exceptions?', back: '<code>Throwable</code> and all subclasses except <code>RuntimeException</code>, <code>Error</code> and their subclasses (§11.1.1).' },
      { id: 'f2', front: 'Do checked and unchecked exceptions propagate differently?', back: 'No. Propagation is identical at run time; checked exceptions only add a compile-time catch-or-declare rule.' },
      { id: 'f3', front: '<code>return</code> in finally?', back: 'Replaces any pending return value and discards any in-flight exception. javac -Xlint:finally warns.' },
      { id: 'f4', front: 'try-with-resources close order?', back: 'Reverse of declaration order; every initialized resource is closed even if an earlier close fails.' },
      { id: 'f5', front: 'Suppressed exception?', back: 'A close-time failure attached to the primary exception with <code>addSuppressed</code>; read it with <code>getSuppressed()</code>.' },
      { id: 'f6', front: 'Override and checked exceptions?', back: 'Same, fewer or narrower checked exceptions only; any unchecked ones.' },
      { id: 'f7', front: 'Exception translation?', back: 'Catch a lower layer\'s exception at the boundary and throw one meaningful to the upper layer, passing the original as the cause.' },
      { id: 'f8', front: 'Oracle\'s checked vs unchecked guideline?', back: 'If the client can reasonably recover, checked; if it cannot do anything, unchecked.' },
      { id: 'f9', front: 'Catching InterruptedException?', back: 'Rethrow it, or call <code>Thread.currentThread().interrupt()</code>: throwing it cleared the flag.' },
      { id: 'f10', front: 'Replacement for finalize()?', back: 'try-with-resources for scoped resources; <code>Cleaner</code> as a safety net. Finalization is deprecated for removal (JDK 18, JEP 421).' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Trace try-with-resources.</strong> Predict the complete output when the <em>second resource\'s constructor</em> throws <code>IllegalStateException("cannot open C")</code>: <code>try (var a = new Res("A", false); var c = new Bad()) { System.out.println("never"); } catch (Exception e) { System.out.println("caught " + e); }</code>. <code>Res</code> prints "open X" in its constructor and "close X" in <code>close()</code>.</p>',
        hint: '<p>Which resources were successfully initialized when the exception happened?</p>',
        solution: '<p><code>open A</code>, <code>close A</code>, <code>caught java.lang.IllegalStateException: cannot open C</code> (run on JDK 25). Only A was initialized, so only A is closed; the body never runs.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Design an exception hierarchy</strong> for an order service with three outcomes: the order does not exist; the payment provider declined the card; the database is unreachable. Decide checked or unchecked for each, where each is thrown and translated, and what fields each carries.</p>',
        solution: '<p>One reasonable design (compiled and run on JDK 25):</p><ul><li><code>OrderException extends RuntimeException</code>, with constructors that accept a cause.</li><li><code>OrderNotFoundException(orderId)</code>: thrown by the service; the controller maps it to 404.</li><li><code>PaymentDeclinedException(reason)</code>: thrown by the payment adapter after translating the provider\'s error; the caller can show the reason or ask for another card. If you want the compiler to force callers to decide, make this one checked; that is the trade-off.</li><li><code>DataAccessFailure</code>: thrown only at the repository boundary when catching <code>SQLException</code>, with the SQLException as cause, so the SQL state survives for logs.</li></ul><p>No layer above the repository mentions <code>SQLException</code>, and nothing is created without its cause.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '1–3', note: 'finally, finalize, exception kinds, throws; corrected' },
      { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '48, 56', note: 'lambda wrapper losing the cause; exception chaining, Exception vs Error' },
      { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '35', note: 'return inside finally' },
      { kind: 'web', title: 'Java Language Specification SE 25, Chapter 11 Exceptions', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-11.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Java Language Specification SE 25, §14.20 The try statement (finally, try-with-resources)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-14.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Throwable (Java SE 25 API): causes, suppression, writable stack trace', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Throwable.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'AutoCloseable (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/AutoCloseable.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'UncheckedIOException (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/io/UncheckedIOException.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'The Java Tutorials: Unchecked Exceptions — The Controversy', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/tutorial/essential/exceptions/runtime.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'The Java Tutorials: Interrupts', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/tutorial/essential/concurrency/interrupt.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Spring Framework reference: DAO support, consistent exception hierarchy', publisher: 'Spring / Broadcom', url: 'https://docs.spring.io/spring-framework/reference/data-access/dao.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'The javac command (JDK 25): -Xlint:finally', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/specs/man/javac.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 421: Deprecate Finalization for Removal', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/421', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 358: Helpful NullPointerExceptions', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/358', retrieved: '2026-12-07' },
      { kind: 'note', title: 'Verified by running', note: 'finally/return cases, TWR order and suppression (three variants), the hand-written finally, cause loss, class existence and classification, the three compile errors, the interrupt flag, the stackless exception and the order-service design were run on Eclipse Temurin 25.0.5.1 on 2026-12-07.' }
    ]
  });
})();
