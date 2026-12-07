/* Lesson 2.2 — Lambdas, functional interfaces, method references, effectively final.
   Facts: java.util.function package summary (SE 25), Function/Supplier javadoc, Oracle Java Tutorials
   (lambda expressions, method references), phase-2 java-lang-jvm §B (Java p43, p44, p48) and §C8–C9.
   Every output, compiler message and javap listing below was produced on Temurin 25.0.5.1 on 2026-12-07
   (scratchpad verify/2.2). */
LP.registerLesson({
  id: '2.2',
  title: 'Lambdas, functional interfaces, method references, effectively final',
  objectives: [
    'Map a lambda\'s shape (inputs, result) to the right <code>java.util.function</code> interface, including <code>Function&lt;T,R&gt;</code> in the right order.',
    'Classify the four kinds of method reference and say which argument becomes the receiver.',
    'Explain the effectively-final rule and what <code>this</code> means inside a lambda.',
    'Compose behaviour with <code>andThen</code>, <code>compose</code>, <code>Predicate.and</code> and <code>Comparator.comparing</code>.',
    'Handle checked exceptions inside lambdas without losing the cause.'
  ],
  sections: [
    {
      id: 'shape',
      title: 'A lambda is a function with a target type',
      html: `
<p>A <dfn data-g="lambda">lambda expression</dfn> is a short, anonymous function: <code>(a, b) -&gt; a + b</code>. Java has no separate "function type", so every lambda must be assigned to a <dfn data-g="functional-interface">functional interface</dfn>: an interface with exactly <strong>one abstract method</strong>. That method's parameters and return type decide what the lambda must look like. The compiler works out which interface from the context, called the <em>target type</em> (a variable, a method argument, a return statement).</p>
<p>Default and static methods don't count, so <code>Comparator</code> (dozens of default methods, one abstract <code>compare</code>) is a functional interface. <code>@FunctionalInterface</code> is optional; it asks the compiler to check. On an interface with two abstract methods javac 25 reports "Unexpected @FunctionalInterface annotation".</p>
<p>You rarely need to write your own. <code>java.util.function</code> has the common shapes:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Interface</th><th scope="col">Abstract method</th><th scope="col">Shape</th><th scope="col">Typical use</th></tr></thead><tbody>
<tr><td><code>Function&lt;T,R&gt;</code></td><td><code>R apply(T t)</code></td><td>T in, R out</td><td><code>map</code></td></tr>
<tr><td><code>Consumer&lt;T&gt;</code></td><td><code>void accept(T t)</code></td><td>T in, nothing out</td><td><code>forEach</code></td></tr>
<tr><td><code>Predicate&lt;T&gt;</code></td><td><code>boolean test(T t)</code></td><td>T in, boolean out</td><td><code>filter</code></td></tr>
<tr><td><code>Supplier&lt;T&gt;</code></td><td><code>T get()</code></td><td>nothing in, T out</td><td><code>orElseGet</code>, factories</td></tr>
<tr><td><code>UnaryOperator&lt;T&gt;</code></td><td><code>T apply(T t)</code></td><td>T in, same T out</td><td><code>replaceAll</code></td></tr>
<tr><td><code>BinaryOperator&lt;T&gt;</code></td><td><code>T apply(T a, T b)</code></td><td>two T in, T out</td><td><code>reduce</code></td></tr>
<tr><td><code>BiFunction&lt;T,U,R&gt;</code>, <code>BiConsumer</code>, <code>BiPredicate</code></td><td>two inputs</td><td>as above</td><td><code>Map.forEach</code>, <code>merge</code></td></tr>
</tbody></table></div>
<p>Primitive versions avoid boxing: <code>IntPredicate</code>, <code>ToIntFunction&lt;T&gt;</code>, <code>IntBinaryOperator</code>. The naming rule from the javadoc: a <code>To…</code> prefix names a primitive <em>result</em>; other prefixes name primitive <em>inputs</em>.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (notes, Java p.43–44): swapped type parameters</span>
<p>The notes write <code>Function&lt;R, T&gt;</code> and give Supplier as <code>R get()</code>. The javadoc says <code>Function&lt;T,R&gt;</code>: <strong>T is the input, R is the result</strong>, and <code>Supplier&lt;T&gt;</code> has <code>T get()</code>. Getting the order wrong is not cosmetic: <code>Function&lt;Integer, String&gt; f = String::length;</code> fails with "invalid method reference", because <code>length</code> takes a String and returns an int.</p></aside>`,
      widget: {
        type: 'decision',
        title: 'Which functional interface?',
        intro: '<p>Answer about the lambda you want to write.</p>',
        start: 'q1',
        nodes: {
          q1: { q: 'How many inputs does it take?', options: [{ label: 'None', next: 'q0' }, { label: 'One', next: 'q2' }, { label: 'Two', next: 'q5' }] },
          q0: { q: 'Does it return a value?', options: [{ label: 'Yes', result: 'supplier' }, { label: 'No (just runs)', result: 'runnable' }] },
          q2: { q: 'What does it return?', options: [{ label: 'Nothing (side effect)', result: 'consumer' }, { label: 'A boolean', next: 'q3' }, { label: 'A value', next: 'q4' }] },
          q3: { q: 'Is the input a primitive int?', options: [{ label: 'Yes', result: 'intpred' }, { label: 'No, an object', result: 'predicate' }] },
          q4: { q: 'Is the result the same type as the input?', options: [{ label: 'Yes', result: 'unary' }, { label: 'No', result: 'function' }] },
          q5: { q: 'What does it return?', options: [{ label: 'Nothing', result: 'biconsumer' }, { label: 'A boolean', result: 'bipredicate' }, { label: 'Same type as both inputs', result: 'binary' }, { label: 'Some other type', result: 'bifunction' }] }
        },
        results: {
          supplier: { title: 'Supplier<T>: T get()', html: '<p><code>Supplier&lt;List&lt;String&gt;&gt; s = ArrayList::new;</code> Used by <code>Optional.orElseGet</code> and <code>Collectors.toCollection</code>. No chaining methods, because there is no input to chain.</p>' },
          runnable: { title: 'Runnable: void run()', html: '<p>From <code>java.lang</code>, not <code>java.util.function</code>: <code>Runnable r = () -&gt; log.info("tick");</code>. If it must return a value or throw a checked exception, use <code>Callable&lt;V&gt;</code>.</p>' },
          consumer: { title: 'Consumer<T>: void accept(T t)', html: '<p><code>list.forEach(System.out::println)</code>. Chain with <code>andThen</code>.</p>' },
          intpred: { title: 'IntPredicate: boolean test(int value)', html: '<p><code>IntPredicate even = i -&gt; i % 2 == 0;</code> No boxing, so it suits <code>IntStream.filter</code>.</p>' },
          predicate: { title: 'Predicate<T>: boolean test(T t)', html: '<p><code>Predicate&lt;String&gt; notBlank = Predicate.not(String::isBlank);</code> Combine with <code>and</code>, <code>or</code>, <code>negate</code>.</p>' },
          unary: { title: 'UnaryOperator<T>: T apply(T t)', html: '<p>A <code>Function&lt;T,T&gt;</code>. <code>UnaryOperator&lt;String&gt; up = String::toUpperCase;</code> used by <code>List.replaceAll</code>.</p>' },
          function: { title: 'Function<T,R>: R apply(T t)', html: '<p>T is the <strong>input</strong>, R the <strong>result</strong>: <code>Function&lt;String,Integer&gt; len = String::length;</code>. Writing <code>Function&lt;Integer,String&gt;</code> for the same reference is a compile error ("invalid method reference"). Chain with <code>andThen</code>/<code>compose</code>.</p>' },
          biconsumer: { title: 'BiConsumer<T,U>: void accept(T t, U u)', html: '<p><code>map.forEach((k, v) -&gt; System.out.println(k + "=" + v));</code></p>' },
          bipredicate: { title: 'BiPredicate<T,U>: boolean test(T t, U u)', html: '<p><code>BiPredicate&lt;String,String&gt; starts = String::startsWith;</code> → <code>starts.test("banana", "ban")</code> is true.</p>' },
          binary: { title: 'BinaryOperator<T>: T apply(T a, T b)', html: '<p><code>BinaryOperator&lt;Integer&gt; add = Integer::sum;</code> The shape <code>reduce</code> and <code>Map.merge</code> want.</p>' },
          bifunction: { title: 'BiFunction<T,U,R>: R apply(T t, U u)', html: '<p><code>BiFunction&lt;String,Integer,Character&gt; at = String::charAt;</code></p>' }
        }
      }
    },
    {
      id: 'method-refs',
      title: 'Method references: four kinds',
      html: `
<p>A <dfn data-g="method-reference">method reference</dfn> (<code>Type::method</code>) is shorthand for a lambda that only calls one method. Oracle's tutorial lists <strong>four</strong> kinds; the notes say three (Java p.48) and explain the missing one wrongly.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Kind</th><th scope="col">Example</th><th scope="col">Equivalent lambda</th></tr></thead><tbody>
<tr><td>Static method</td><td><code>Integer::parseInt</code></td><td><code>s -&gt; Integer.parseInt(s)</code></td></tr>
<tr><td>Bound instance (a specific object)</td><td><code>System.out::println</code>, <code>str::length</code></td><td><code>x -&gt; System.out.println(x)</code></td></tr>
<tr><td>Unbound instance (an arbitrary object of a type)</td><td><code>String::length</code></td><td><code>s -&gt; s.length()</code>: the <strong>first argument becomes the receiver</strong></td></tr>
<tr><td>Constructor</td><td><code>ArrayList::new</code></td><td><code>() -&gt; new ArrayList&lt;&gt;()</code></td></tr>
</tbody></table></div>
<p>The notes say an instance method "without any input arguments" is treated "as static". It is not static. With <code>String::length</code>, the String you pass in <em>is</em> the object whose <code>length()</code> runs. That is why <code>BiPredicate&lt;String,String&gt; sw = String::startsWith</code> works: the first argument is the receiver, the second is the parameter.</p>
<div class="callout"><span class="callout-title">Worked example: all four, plus composition</span>
<pre><code class="language-java">List&lt;String&gt; words = List.of("kiwi", "fig", "banana");
words.stream().map(String::length).toList();       // [4, 3, 6]   unbound
Function&lt;String, Integer&gt; p = Integer::parseInt;  p.apply("42");   // 42   static
Supplier&lt;List&lt;String&gt;&gt; s = ArrayList::new;          // constructor: s.get() is a new ArrayList
words.forEach(System.out::println);                 // kiwi fig banana   bound

String str = "hello";
Supplier&lt;Integer&gt; bound = str::length;             // bound.get() → 5
Function&lt;String, Integer&gt; unbound = String::length; // unbound.apply("hi") → 2

Function&lt;Integer, Integer&gt; inc = x -&gt; x + 1, dbl = x -&gt; x * 2;
inc.andThen(dbl).apply(3);   // 8: inc first, then dbl
inc.compose(dbl).apply(3);   // 7: dbl first, then inc</code></pre>
<p>All outputs from a run on JDK 25. Remember: <code>a.andThen(b)</code> runs a then b; <code>a.compose(b)</code> runs b then a.</p></div>`
    },
    {
      id: 'capture',
      title: 'Capturing variables: effectively final, and what "this" means',
      html: `
<p>A lambda can use local variables from the method around it, but only if they are <dfn data-g="effectively-final">effectively final</dfn>: never reassigned after initialisation, whether or not you wrote <code>final</code>. The lambda gets a <em>copy</em> of the value, and the lambda may run later or on another thread, so allowing either side to change the variable would make the copy go stale silently.</p>
<pre><code class="language-java">int total = 0;
List.of(1, 2).forEach(x -&gt; total += x);
// error: local variables referenced from a lambda expression must be final or effectively final</code></pre>
<p>The fix is not an <code>int[1]</code> "box" (that compiles, but it hides shared mutable state). Use a reduction: <code>int total = list.stream().mapToInt(Integer::intValue).sum();</code></p>
<p>Lambdas don't create a new scope. Two consequences, both checked on JDK 25:</p>
<ul>
<li>A lambda parameter cannot reuse the name of a local variable. The notes' <code>BiPredicate&lt;Integer,Integer&gt; b = (a, b) -&gt; (a + b) &gt;= 5;</code> (Java p.44) fails: "variable b is already defined".</li>
<li><code>this</code> inside a lambda is the enclosing object. Inside an anonymous class it is the anonymous object. In our run, a lambda printed the outer field (<code>outer</code>) and an anonymous <code>Runnable</code> with its own <code>name</code> field printed <code>anon</code>.</li>
</ul>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: anonymous inner classes (before Java 8)</span>
<p>Before Java 8 (2014), callbacks were anonymous classes: <code>new Comparator&lt;Book&gt;() { public int compare(Book a, Book b) { … } }</code>. They still work and are still needed when you need state or more than one method. For single-method callbacks, use a lambda or method reference. Prefer the standard <code>java.util.function</code> types over home-made single-method interfaces.</p></aside>`
    },
    {
      id: 'pitfalls',
      title: 'Comparators and checked exceptions',
      html: `
<p><strong>Comparators.</strong> <code>Comparator.comparing(keyExtractor)</code> builds a comparator from a key; chain with <code>thenComparing</code> and flip with <code>reversed()</code> (a method call: the notes' <code>.reversed</code> without parentheses, Java p.45, does not compile). Never compare by subtraction.</p>
<div class="callout"><span class="callout-title">Worked example: subtraction comparators break</span>
<pre><code class="language-java">List&lt;Integer&gt; xs = new ArrayList&lt;&gt;(List.of(1, Integer.MIN_VALUE, 0));
xs.sort((a, b) -&gt; a - b);          // [0, 1, -2147483648]  overflow: wrong
xs.sort(Integer::compare);         // [-2147483648, 0, 1]

List&lt;Double&gt; sal = new ArrayList&lt;&gt;(List.of(1000.9, 1000.2, 999.0));
sal.sort((a, b) -&gt; (int) (a - b)); // [999.0, 1000.9, 1000.2]  0.7 truncates to 0: "equal"
sal.sort(Comparator.naturalOrder()); // [999.0, 1000.2, 1000.9]</code></pre>
<p>The notes use both patterns (Java p.44: <code>o1.getEmpId()-o2.getEmpId()</code> and <code>(int)(o1.getSalary()-o2.getSalary())</code>). Use <code>Comparator.comparingInt(Employee::getEmpId)</code> and <code>comparingDouble(Employee::getSalary)</code>.</p></div>
<p><strong>Checked exceptions.</strong> <code>Function.apply</code> declares no checked exceptions, so a lambda that calls <code>Files.readString</code> does not compile: "unreported exception IOException; must be caught or declared to be thrown". Catch inside the lambda and rethrow an unchecked exception <em>with the cause</em>:</p>
<pre><code class="language-java">paths.stream()
     .map(p -&gt; {
         try { return Files.readString(p); }
         catch (IOException e) { throw new UncheckedIOException(e); }   // keep e as the cause
     })
     .toList();
// a missing file surfaces as UncheckedIOException with cause java.nio.file.NoSuchFileException</code></pre>`,
      widget: {
        type: 'codecompare',
        title: 'Functional-interface examples (notes, Java p.43–48)',
        intro: '<p>Lines collected from the notes. Five of them have a bug: a wrong signature, a compile error, a numeric bug or a lost exception.</p>',
        lang: 'java',
        buggy:
'// Supplier: "R get()"\n' +
'Function<R, T>\n' +
'BiPredicate<Integer, Integer> b = (a,b) -> (a+b) >= 5;\n' +
'empList.stream().sorted((o1, o2) -> (int) (o1.getSalary()-o2.getSalary()))\n' +
'        .forEach(System.out::println);\n' +
'\n' +
'public static <Target> Consumer<Target> handleCheckedExceptions(\n' +
'        HandleCheckedException<Target, Exception> handler) {\n' +
'    return obj -> {\n' +
'        try {\n' +
'            handler.accept(obj);\n' +
'        } catch (Exception ex) {\n' +
'            throw new RuntimeException();\n' +
'        }\n' +
'    };\n' +
'}\n',
        bugs: [
          { lines: [1, 2], text: '<strong>Swapped type parameters.</strong> The JDK declares <code>Supplier&lt;T&gt;</code> with <code>T get()</code> and <code>Function&lt;T,R&gt;</code> with <code>R apply(T t)</code>: input first, result second.' },
          { lines: [3], text: '<strong>Does not compile when a local <code>b</code> exists</strong> (here, the variable being declared): "variable b is already defined". Lambda parameters share the enclosing scope. Rename: <code>(x, y) -&gt; x + y &gt;= 5</code>.' },
          { lines: [4], text: '<strong>Subtraction plus truncation.</strong> Salaries 1000.9 and 1000.2 differ by 0.7, which casts to 0, so they compare "equal" and stay unsorted. Use <code>Comparator.comparingDouble(Employee::getSalary)</code>.' },
          { lines: [13], text: '<strong>Lost cause.</strong> <code>new RuntimeException()</code> discards <code>ex</code>, so the stack trace no longer says what failed. Use <code>new RuntimeException(ex)</code>, or <code>UncheckedIOException</code> for an <code>IOException</code>.' }
        ],
        fixed:
'Supplier<List<String>> s = ArrayList::new;        // T get()\n' +
'Function<String, Integer> len = String::length;   // Function<T, R>: input, result\n' +
'BiPredicate<Integer, Integer> atLeastFive = (x, y) -> x + y >= 5;\n' +
'empList.stream()\n' +
'       .sorted(Comparator.comparingDouble(Employee::getSalary))\n' +
'       .forEach(System.out::println);\n' +
'\n' +
'static <T> Consumer<T> unchecked(ThrowingConsumer<T> c) {\n' +
'    return t -> {\n' +
'        try { c.accept(t); }\n' +
'        catch (RuntimeException e) { throw e; }\n' +
'        catch (Exception e) { throw new RuntimeException(e); }   // keep the cause\n' +
'    };\n' +
'}\n' +
'@FunctionalInterface interface ThrowingConsumer<T> { void accept(T t) throws Exception; }\n',
        fixedNote: '<p>Checked on JDK 25: the BiPredicate gives <code>test(5, 10)</code> = true and <code>test(1, 2)</code> = false; the comparator sorts 999.0, 1000.2, 1000.9.</p>'
      }
    },
    {
      id: 'compose',
      title: 'Composing behaviour, and what javac makes of a lambda',
      html: `
<p>Functional interfaces carry default methods for building bigger behaviour from small pieces:</p>
<div class="callout"><span class="callout-title">Worked example: a validation pipeline</span>
<pre><code class="language-java">Predicate&lt;String&gt; notBlank = Predicate.not(String::isBlank);
Predicate&lt;String&gt; shortEnough = t -&gt; t.length() &lt;= 10;
Predicate&lt;String&gt; valid = notBlank.and(shortEnough).and(t -&gt; Character.isLetter(t.charAt(0)));
// valid("alice") true, valid("  ") false, valid("9lives") false, valid("averyverylongname") false

Comparator&lt;String&gt; byLenThenAlpha =
    Comparator.comparing(String::length).thenComparing(Comparator.naturalOrder());
// ["pear","fig","apple","kiwi"] sorted → [fig, kiwi, pear, apple]</code></pre>
<p><code>and</code> short-circuits, so <code>charAt(0)</code> never runs on a blank string.</p></div>
<details class="deeper"><summary>🔬 Go deeper: how a lambda is compiled</summary><div>
<p>A lambda is not compiled into an anonymous class file. For <code>Function&lt;String,Integer&gt; f() { return s -&gt; s.length(); }</code>, <code>javap -c -p</code> on JDK 25 shows two things: the body moved into a private synthetic method, <code>private static java.lang.Integer lambda$f$0(java.lang.String)</code>, and the call site is an <code>invokedynamic</code> instruction whose bootstrap method is <code>LambdaMetafactory.metafactory</code>. The first time that instruction runs, the JVM links it to a factory that produces <code>Function</code> objects.</p>
<p>A lambda that captures nothing (no locals, no <code>this</code>) can be served by a single shared instance; a capturing lambda needs the captured values each time. <span class="uncertain">Whether a non-capturing lambda is actually cached is an implementation detail of the current JDK, not a language guarantee.</span></p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"What does effectively final mean, and why does Java require it?" Never reassigned; the lambda captures a copy of the value and may run later or on another thread, so mutation would silently diverge.</li>
<li>"<code>String::length</code> vs <code>str::length</code>?" Unbound (a <code>Function&lt;String,Integer&gt;</code>, the argument is the receiver) vs bound (a <code>Supplier&lt;Integer&gt;</code> on one specific string).</li>
<li>"How do you use a method that throws IOException inside a stream?" Catch inside the lambda and wrap in <code>UncheckedIOException</code> with the cause, or use a loop when checked exceptions are central to the logic.</li></ul></aside>`
    }
  ],
  takeaways: [
    'A functional interface has exactly one abstract method; lambdas and method references need one as their target type.',
    '<code>Function&lt;T,R&gt;</code>: T in, R out. <code>Supplier&lt;T&gt;</code>: <code>T get()</code>. Consumer accepts, Predicate tests.',
    'Four method-reference kinds: static, bound instance, unbound instance (first argument is the receiver), constructor.',
    'Lambdas capture only effectively final locals, share the enclosing scope, and <code>this</code> means the enclosing object.',
    '<code>a.andThen(b)</code> runs a first; <code>a.compose(b)</code> runs b first.',
    'Never compare by subtraction; use <code>Comparator.comparing…</code>. Wrap checked exceptions with their cause.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'You need a lambda that takes an <code>Order</code> and returns its total as a <code>BigDecimal</code>. Which type fits?',
      choices: ['<code>Function&lt;Order, BigDecimal&gt;</code>', '<code>Function&lt;BigDecimal, Order&gt;</code>', '<code>Supplier&lt;BigDecimal&gt;</code>', '<code>Consumer&lt;Order&gt;</code>'], answer: 0,
      explain: '<p><code>Function&lt;T,R&gt;</code>: the input type comes first, the result second. The notes\' <code>Function&lt;R, T&gt;</code> has them backwards.</p>' },
    { id: 'q2', type: 'mcq', prompt: 'Which functional interface does <code>Stream.filter</code> take?',
      choices: ['<code>Predicate&lt;? super T&gt;</code>', '<code>Function&lt;T, Boolean&gt;</code>', '<code>Consumer&lt;T&gt;</code>', '<code>Supplier&lt;Boolean&gt;</code>'], answer: 0,
      explain: '<p>A predicate: one input, a <code>boolean</code> result (<code>test</code>). Note the PECS wildcard from lesson 2.1: the predicate consumes T values.</p>' },
    { id: 'q3', type: 'fill', prompt: 'What is the single abstract method of <code>Supplier&lt;T&gt;</code>? Give its name.',
      answer: 'get', accept: ['get()', 'T get()'],
      explain: '<p><code>T get()</code>: no input, one result. That is why Supplier has no chaining methods.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'What kind of method reference is <code>String::length</code> when used as a <code>Function&lt;String,Integer&gt;</code>?',
      choices: ['Unbound instance method reference: the argument becomes the receiver', 'Static method reference', 'Bound instance method reference', 'Constructor reference'], answer: 0,
      explain: '<p><code>length()</code> is an instance method. With <code>Type::method</code> and no specific object, the first argument (the String passed to <code>apply</code>) is the object it runs on.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'With <code>inc = x -&gt; x + 1</code> and <code>dbl = x -&gt; x * 2</code>, what is <code>inc.compose(dbl).apply(3)</code>?',
      choices: ['7', '8', '6', '9'], answer: 0,
      explain: '<p><code>compose</code> runs the argument first: dbl(3) = 6, then inc(6) = 7. <code>inc.andThen(dbl).apply(3)</code> is 8.</p>' },
    { id: 'q6', type: 'tf', prompt: 'A lambda may read a local variable that is reassigned later in the method, as long as the lambda itself does not modify it.', answer: false,
      explain: '<p>False. The variable must be effectively final: never reassigned anywhere after initialisation. Any reassignment, before or after the lambda, makes the capture a compile error.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'Inside a lambda written in an instance method of <code>OrderService</code>, what does <code>this</code> refer to?',
      choices: ['The <code>OrderService</code> instance', 'The lambda object itself', 'The functional interface\'s class', 'It is a compile error to use <code>this</code> in a lambda'], answer: 0,
      explain: '<p>Lambdas are lexically scoped, so <code>this</code> is the enclosing instance. In an anonymous class it would be the anonymous object (our run printed <code>outer</code> vs <code>anon</code>).</p>' },
    { id: 'q8', type: 'scenario', stem: '<p>A batch job streams a list of <code>Path</code>s and must read each file with <code>Files.readString</code>, which throws <code>IOException</code>. The code <code>paths.stream().map(p -&gt; Files.readString(p)).toList()</code> does not compile.</p>',
      prompt: 'What is the best fix?',
      choices: ['Catch <code>IOException</code> inside the lambda and throw <code>new UncheckedIOException(e)</code>', 'Catch it and <code>throw new RuntimeException()</code>', 'Catch it and return <code>null</code>', 'Add <code>throws IOException</code> to the method that contains the stream'], answer: 0,
      explain: '<p><code>Function.apply</code> cannot throw checked exceptions, so declaring <code>throws</code> on the outer method does not help (the error is inside the lambda). Wrap with the cause so the failure is still diagnosable; our run reported cause <code>NoSuchFileException</code>. Returning null or dropping the cause hides the problem.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'Sorting <code>[1, Integer.MIN_VALUE, 0]</code> with <code>(a, b) -&gt; a - b</code> on JDK 25 gives which result?',
      choices: ['<code>[0, 1, -2147483648]</code>', '<code>[-2147483648, 0, 1]</code>', 'An <code>ArithmeticException</code>', '<code>[1, 0, -2147483648]</code>'], answer: 0,
      explain: '<p><code>1 - Integer.MIN_VALUE</code> overflows to a negative number, so the comparator lies. <code>Integer::compare</code> gives the correct <code>[-2147483648, 0, 1]</code>.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Functional interface?', back: 'An interface with exactly one abstract method (defaults and statics don\'t count). Target type for lambdas and method references.' },
    { id: 'f2', front: '<code>Function&lt;T,R&gt;</code> method?', back: '<code>R apply(T t)</code>. T is the input, R the result. Chain with <code>andThen</code>, <code>compose</code>.' },
    { id: 'f3', front: 'Consumer / Predicate / Supplier methods?', back: '<code>void accept(T)</code> / <code>boolean test(T)</code> / <code>T get()</code>.' },
    { id: 'f4', front: 'Four kinds of method reference', back: 'Static (<code>Integer::parseInt</code>), bound (<code>System.out::println</code>), unbound (<code>String::length</code>), constructor (<code>ArrayList::new</code>).' },
    { id: 'f5', front: 'Unbound method reference: who is the receiver?', back: 'The first argument. <code>String::startsWith</code> fits <code>BiPredicate&lt;String,String&gt;</code>.' },
    { id: 'f6', front: 'Effectively final?', back: 'A local never reassigned after initialisation. Only such locals can be captured by lambdas and inner classes.' },
    { id: 'f7', front: '<code>andThen</code> vs <code>compose</code>', back: '<code>f.andThen(g)</code> = g(f(x)); <code>f.compose(g)</code> = f(g(x)).' },
    { id: 'f8', front: '<code>this</code> in a lambda vs anonymous class', back: 'Lambda: the enclosing instance. Anonymous class: the anonymous object itself.' },
    { id: 'f9', front: 'Checked exception inside a lambda?', back: 'Catch it in the lambda and rethrow unchecked with the cause (e.g. <code>UncheckedIOException</code>).' },
    { id: 'f10', front: 'How is a lambda compiled?', back: 'Body → private synthetic method (<code>lambda$f$0</code>); call site → <code>invokedynamic</code> bootstrapped by <code>LambdaMetafactory</code>.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Classify the references.</strong> For each, name the kind and a functional interface it fits: <code>Integer::parseInt</code>, <code>System.out::println</code>, <code>String::toUpperCase</code>, <code>ArrayList::new</code>, <code>String::startsWith</code>, <code>"hello"::length</code>.</p>',
      solution: '<ul><li><code>Integer::parseInt</code>: static; <code>Function&lt;String,Integer&gt;</code> or <code>ToIntFunction&lt;String&gt;</code>.</li><li><code>System.out::println</code>: bound; <code>Consumer&lt;Object&gt;</code>.</li><li><code>String::toUpperCase</code>: unbound; <code>UnaryOperator&lt;String&gt;</code>.</li><li><code>ArrayList::new</code>: constructor; <code>Supplier&lt;List&lt;T&gt;&gt;</code>.</li><li><code>String::startsWith</code>: unbound with one extra argument; <code>BiPredicate&lt;String,String&gt;</code>.</li><li><code>"hello"::length</code>: bound; <code>Supplier&lt;Integer&gt;</code> or <code>IntSupplier</code> (gives 5).</li></ul>' },
    { id: 'e2',
      prompt: '<p><strong>Build a validation pipeline.</strong> Write a <code>Predicate&lt;String&gt;</code> for usernames: not blank, at most 10 characters, first character a letter. Check it against "alice", "  ", "9lives" and "averyverylongname".</p>',
      hint: '<p><code>Predicate.not</code>, <code>and</code>, and the order of the checks matters for <code>charAt(0)</code>.</p>',
      solution: '<pre><code class="language-java">Predicate&lt;String&gt; valid = Predicate.not(String::isBlank)\n        .and(t -&gt; t.length() &lt;= 10)\n        .and(t -&gt; Character.isLetter(t.charAt(0)));</code></pre><p>Results on JDK 25: true, false, false, false. Put the blank check first: <code>and</code> short-circuits, so <code>charAt(0)</code> never runs on an empty string.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '42–48', note: 'functional interfaces, method references, exception wrappers; corrected' },
    { kind: 'web', title: 'java.util.function package summary (Java SE 25)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/function/package-summary.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Function (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/function/Function.html', retrieved: '2026-12-03' },
    { kind: 'web', title: 'Supplier (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/function/Supplier.html', retrieved: '2026-12-03' },
    { kind: 'web', title: 'The Java Tutorials: Lambda Expressions', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/tutorial/java/javaOO/lambdaexpressions.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'The Java Tutorials: Method References', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/tutorial/java/javaOO/methodreferences.html', retrieved: '2026-12-03' },
    { kind: 'note', title: 'Verified by running', note: 'Method-reference outputs, andThen/compose, this in lambda vs anonymous class, comparator overflow, the validation predicate, UncheckedIOException wrapping, the four javac errors and the javap invokedynamic listing were run on Temurin 25.0.5.1, 2026-12-07.' }
  ]
});
