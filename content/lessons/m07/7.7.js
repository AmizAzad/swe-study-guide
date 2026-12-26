/* Lesson 7.7 — Clean code & refactoring: code smells and the refactorings that fix them (NEW research).
   Facts: M. Fowler & K. Beck, "Bad Smells in Code" (Refactoring 2nd ed., ch. 3, InformIT excerpt); refactoring.com
   catalog and refactoring pages; martinfowler.com (DefinitionOfRefactoring, CodeSmell, OpportunisticRefactoring,
   ParallelChange, Changes for the 2nd Edition); M. Feathers, "Characterization Testing" (2016); Google engineering
   practices "What to look for in a code review"; IntelliJ IDEA 2026.3 help (refactoring, Extract Method);
   Ellnestam & Brolund on the Mikado Method; JLS SE 25 §3.10.7. All retrieved 2026-12-08.
   Every behaviour below was run on Temurin 25.0.5.1 on 2026-12-08 (SCRATCH/verify/7.7); the characterization tests
   ran on JUnit 6.1.3 through the JUnit Platform launcher. */
(function () {
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function code(s) { return '<pre><code class="language-java">' + esc(s) + '</code></pre>'; }
  function puzzle(s, q) { return code(s) + '<p><strong>Which smell?</strong> ' + q + '</p>'; }

  LP.registerLesson({
    id: '7.7',
    title: 'Clean code & refactoring: code smells and the refactorings that fix them',
    objectives: [
      'Define refactoring precisely, and keep refactoring steps separate from behaviour changes.',
      'Name the common code smells and pair each with the refactorings from Fowler\'s catalogue that usually fix it.',
      'Put characterization tests around legacy code before changing it, and read their failures correctly.',
      'Judge names, function size and comments, and use the IDE\'s automated refactorings safely.',
      'Change a published interface without breaking its users, using parallel change.'
    ],
    sections: [
      {
        id: 'what',
        title: 'What refactoring is, and what it is not',
        html: `
<p>Martin Fowler gives two definitions. As a noun, a <dfn data-g="refactoring">refactoring</dfn> is a change to the internal structure of software that makes it easier to understand and cheaper to modify, <em>without changing its observable behaviour</em>. As a verb, to refactor is to restructure software by applying a series of such refactorings.</p>
<p>The key words are "observable behaviour". Renaming a variable, extracting a method, or moving a function to the class that owns the data does not change what the program does. Fixing a bug, adding a feature or changing an output format <em>does</em>. Both are good work, but they are different kinds of work, and mixing them in one step is how "harmless clean-ups" break production.</p>
<p>Think of tidying a kitchen while cooking. You can wipe the counter and put the knives back between steps, and the dish is the same. If you also change the recipe while tidying, nobody can tell whether a strange taste came from the recipe or from the mess.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Refactor in small steps, each one followed by running the tests, with the tests green before you start. Fowler's advice is blunt: only refactor when your tests are green. When you need to change behaviour, do it as a separate, deliberate step with its own test change.</p></aside>
<p><strong>When to refactor.</strong> Fowler prefers <dfn data-g="opportunistic-refactoring">opportunistic refactoring</dfn>: whenever someone sees code that is less clear than it should be, they fix it then and there, or within minutes. This is often called the camp-site rule: leave the code better than you found it.
A <em>preparatory</em> refactoring is the most useful kind: before adding a feature, reshape the code so the feature is easy to add. He also warns about the rabbit hole: fix what is in your way, note the rest, and know when to stop.</p>`
      },
      {
        id: 'smells',
        title: 'Code smells: quick hints that something deeper is wrong',
        html: `
<p>A <dfn data-g="code-smell">code smell</dfn> is a surface sign that usually points to a deeper problem. Kent Beck coined the term while helping Fowler with the first edition of <em>Refactoring</em>. Two things follow from Fowler's definition: a smell is quick to spot, and a smell is not always a problem.
A long method is a smell, yet some long methods are fine. The smell tells you where to look, not what to conclude. Fowler and Beck deliberately give no precise metrics; they say no set of metrics rivals informed human intuition.</p>
<p>The second edition's chapter on smells lists 24 of them, each with the refactorings that usually help. The ones you will meet most in Java backends:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Smell</th><th scope="col">What you notice</th><th scope="col">Usual refactorings (2nd-edition names)</th></tr></thead><tbody>
<tr><td>Mysterious Name</td><td>You have to read the body to know what a name means</td><td>Change Function Declaration (rename), Rename Variable, Rename Field</td></tr>
<tr><td>Duplicated Code</td><td>The same structure in several places</td><td>Extract Function; Slide Statements first if the copies differ slightly; Pull Up Method</td></tr>
<tr><td>Long Function</td><td>A comment heads each block; many temps and parameters</td><td>Extract Function (named after the comment); Replace Temp with Query; Decompose Conditional</td></tr>
<tr><td>Long Parameter List</td><td>Callers pass five things, often the same ones</td><td>Introduce Parameter Object; Preserve Whole Object; Remove Flag Argument</td></tr>
<tr><td>Mutable Data</td><td>A variable reused for different things; updates from many places</td><td>Split Variable; Encapsulate Variable; Separate Query from Modifier</td></tr>
<tr><td>Divergent Change</td><td>One class changes for unrelated reasons (a new database <em>and</em> a new product type)</td><td>Split Phase; Extract Class; Move Function (see SRP in lesson 7.1)</td></tr>
<tr><td>Shotgun Surgery</td><td>One change needs small edits in many classes</td><td>Move Function; Move Field; Combine Functions into Class</td></tr>
<tr><td>Feature Envy</td><td>A method calls many getters on another object</td><td>Move Function (Extract Function first if only part is envious)</td></tr>
<tr><td>Data Clumps</td><td>The same few values travel together</td><td>Extract Class; Introduce Parameter Object</td></tr>
<tr><td>Primitive Obsession</td><td>Money as <code>long</code>, phone numbers as <code>String</code>, "stringly typed" codes</td><td>Replace Primitive with Object; Replace Type Code with Subclasses</td></tr>
<tr><td>Repeated Switches</td><td>The same <code>switch</code>/<code>if</code> chain on a type code in several places</td><td>Replace Conditional with Polymorphism</td></tr>
<tr><td>Loops</td><td>Loops that filter and transform</td><td>Replace Loop with Pipeline (streams, lesson 2.3)</td></tr>
<tr><td>Speculative Generality</td><td>Hooks and abstractions "for later" that nothing uses</td><td>Collapse Hierarchy; Inline Function or Class; Remove Dead Code</td></tr>
<tr><td>Large Class</td><td>Too many fields; fields with a shared prefix</td><td>Extract Class; Extract Superclass</td></tr>
<tr><td>Comments</td><td>Comments used as deodorant over unclear code</td><td>Extract Function; Change Function Declaration; Introduce Assertion</td></tr>
</tbody></table></div>
<p>Two details worth remembering. For Data Clumps, Fowler's test is to delete one of the values: if the others no longer make sense alone, they want to be an object. For Repeated Switches, the first edition's smell was any <em>switch statement</em>; the second edition narrowed it to the <em>same</em> switch repeated in several places, because adding a case then means finding every copy.</p>`
      },
      {
        id: 'worked',
        title: 'Worked example: refactoring the notes\' capitalise-words program',
        html: `
<p>The notes' program (Code pp. 6–7) upper-cases the first letter of each word. It works for <code>"hello world"</code>, but fails on other input. Before touching it, pin down what it does today.</p>
<p><strong>Step 1: characterization tests.</strong> A <dfn data-g="characterization-test">characterization test</dfn> records what code actually does, right or wrong. Michael Feathers' recipe: call the code with an input, assert a deliberately wrong value, let the failure tell you the real value, then paste it in and give the test a name that says what you learned.
The point is to describe the system as it is, not to check the behaviour you wish it had. A test that records a bug is still useful: it tells you when you change that behaviour.</p>
<pre><code class="language-java">class WordsCharacterizationTest {                     // JUnit 6 (lesson 8.2)
    @Test void twoPlainWords()        { assertEquals("Hello World", capitalize("hello world")); }
    @Test void lowerCasesTheRest()    { assertEquals("Iphone Case", capitalize("iPhone case")); }
    @Test void shoutingIsCalmedDown() { assertEquals("Hello World", capitalize("HELLO WORLD")); }
    @Test void tabBecomesSpace()      { assertEquals("Hello World", capitalize("hello\\tworld")); }
    @Test void trailingSpaceDropped() { assertEquals("Hello", capitalize("hello ")); }
    @Test void singleLetter()         { assertEquals("A", capitalize("a")); }
    @Test void doubleSpaceThrows()    { assertThrows(StringIndexOutOfBoundsException.class, () -&gt; capitalize("hello  world")); }
    @Test void leadingSpaceThrows()   { assertThrows(StringIndexOutOfBoundsException.class, () -&gt; capitalize(" hello")); }
    @Test void emptyStringThrows()    { assertThrows(StringIndexOutOfBoundsException.class, () -&gt; capitalize("")); }
    @Test void nullThrowsNpe()        { assertThrows(NullPointerException.class, () -&gt; capitalize(null)); }
}</code></pre>
<p>All 10 pass against the notes' code on JDK 25. For <code>""</code>, the exception is <code>StringIndexOutOfBoundsException: Range [0, 1) out of bounds for length 0</code>: <code>split("\\\\s")</code> produces an empty token, and <code>substring(0, 1)</code> of an empty string fails.</p>
<div class="callout"><span class="callout-title">Worked example: four steps, tests after each</span>
<div class="table-scroll"><table><thead><tr><th scope="col">Step</th><th scope="col">Kind</th><th scope="col">Characterization tests (JUnit 6.1.3)</th></tr></thead><tbody>
<tr><td>1. Extract Function <code>capitalizeWord(word)</code></td><td>Refactoring</td><td>10 / 10 pass</td></tr>
<tr><td>2. Replace Loop with Pipeline: <code>Arrays.stream(...).map(...).collect(Collectors.joining(" "))</code></td><td>Refactoring</td><td>10 / 10 pass</td></tr>
<tr><td>3. <code>trim().split("\\\\s+")</code> and skip empty tokens</td><td><strong>Behaviour change</strong> (bug fix)</td><td>7 / 10 pass: the three "throws" tests fail</td></tr>
<tr><td>4. Rewrite those tests to state the new intended behaviour</td><td>Test change, deliberate</td><td>New suite: 6 / 6 pass</td></tr>
</tbody></table></div>
<p>The three failures in step 3 are not a problem; they are the tests doing their job. They prove that step 3 changed behaviour, which is why it must be its own commit with its own review. The new tests assert <code>"hello  world"</code> → <code>"Hello World"</code>, <code>"  hello "</code> → <code>"Hello"</code>, and <code>""</code> → <code>""</code>.</p>
<p><strong>A recorded decision.</strong> The old code turns <code>"iPhone"</code> into <code>"Iphone"</code>. Is that a bug? The tests cannot tell you; only the people who use the output can. Here we keep it, because existing callers may rely on it, and record the decision as a named test (<code>restOfWordStillLowerCased</code>). Feathers makes the same point: once a system is in production, it becomes its own specification.</p></div>`,
        widget: {
          type: 'codecompare',
          title: 'Capitalise each word (notes, Code pp. 6–7)',
          intro: '<p>Look at what <code>split("\\\\s")</code> returns for <code>"hello  world"</code> and for <code>""</code>, at what happens to the rest of each word, and at the names.</p>',
          lang: 'java',
          buggy:
'public class CapitalizeFirstLetterOfEachWord {\n' +
'    public static void main(String[] args) {\n' +
'        System.out.println(capitalize("hello world"));\n' +
'    }\n' +
'    public static String capitalize(String str) {\n' +
'        String[] in = str.split("\\\\s");\n' +
'        String word = "";\n' +
'        for(String input: in) {\n' +
'            String first = input.substring(0,1);\n' +
'            String rest = input.substring(1);\n' +
'            word = word + first.toUpperCase() + rest.toLowerCase() + " ";\n' +
'        }\n' +
'        return word.trim();\n' +
'    }\n' +
'}\n',
          bugs: [
            { lines: [6, 9], text: '<strong>Empty tokens crash it.</strong> Splitting on a single whitespace character gives an empty token for a double space, a leading space or an empty string, and <code>substring(0,1)</code> then throws <code>StringIndexOutOfBoundsException</code> (JDK 25: "Range [0, 1) out of bounds for length 0"). Fix: <code>trim().split("\\\\s+")</code> and skip empty tokens.' },
            { lines: [11], text: '<strong>Silent decisions.</strong> <code>rest.toLowerCase()</code> turns "iPhone" into "Iphone"; decide whether that is wanted and record it in a test. Both case conversions also use the <em>default locale</em>: with a Turkish default, JDK 25 upper-cased "istanbul" to start with U+0130 (İ), not I. Pass <code>Locale.ROOT</code> for machine-facing text.' },
            { lines: [6, 7, 8], text: '<strong>Mysterious names.</strong> <code>in</code> holds words, <code>input</code> is one word and <code>word</code> is the whole result. Rename (Rename Variable) before anything else; the next reader should not need to trace the loop to learn what each name means.' },
            { lines: [11, 13], text: '<strong>Hand-built joining.</strong> Appending <code>" "</code> after every word and trimming at the end is a roundabout <code>Collectors.joining(" ")</code>, and it builds a new String on every pass. Replace Loop with Pipeline says what it means.' }
          ],
          fixed:
'public final class WordCase {\n' +
'    private WordCase() { }\n' +
'\n' +
'    /** Upper-cases the first letter of each word and lower-cases the rest;\n' +
'        runs of whitespace become one space. */\n' +
'    public static String capitalizeWords(String text) {\n' +
'        return Arrays.stream(text.trim().split("\\\\s+"))\n' +
'                .filter(word -> !word.isEmpty())          // "" and "   " give no words\n' +
'                .map(WordCase::capitalizeWord)\n' +
'                .collect(Collectors.joining(" "));\n' +
'    }\n' +
'\n' +
'    static String capitalizeWord(String word) {\n' +
'        // Locale.ROOT: the result must not depend on the server\'s default locale (Turkish dotted I)\n' +
'        return word.substring(0, 1).toUpperCase(Locale.ROOT)\n' +
'             + word.substring(1).toLowerCase(Locale.ROOT);\n' +
'    }\n' +
'}\n',
          fixedNote: '<p>Checked on JDK 25: "hello world", "hello  world" and "hello\\tworld" all give <code>Hello World</code>; "  hello " gives <code>Hello</code>; "" and "   " give an empty string; "iPhone case" gives <code>Iphone Case</code> (the recorded decision); with a Turkish default locale, "istanbul" now starts with U+0049 (I). The <code>Locale.ROOT</code> change is a second, separate behaviour change, so it gets its own test.</p>'
        }
      },
      {
        id: 'spotter',
        title: 'Smell spotter: name the smell, then see the refactoring',
        html: `
<p>Each puzzle shows a real snippet (three from the notes). Decide which smell it has and which refactoring you would apply, then step forward to see the answer. Every "after" version was run on JDK 25 and gives the same results as its "before" version, except where the answer says a behaviour change was made on purpose.</p>`,
        widget: {
          type: 'stepper',
          title: 'Smell spotter (7 snippets)',
          steps: [
            { title: 'Puzzle 1: reverse a number (notes, Code pp. 1–2)', html: puzzle(
'private static void reverseNumber(int num) {\n' +
'    int sum = 0;\n' +
'    while (num > 0) {\n' +
'        int rem = num % 10;\n' +
'        sum = sum * 10 + rem;\n' +
'        num = num / 10;\n' +
'    }\n' +
'    System.out.println("Reversed number of " + num + " is: " + sum);\n' +
'}', 'Look at what <code>num</code> means on the first line and on the last.'), caption: '<p>JDK 25 prints <code>Reversed number of 0 is: 321</code> for 123.</p>' },
            { title: 'Answer 1: Mutable Data → Split Variable, Extract Function', html: code(
'static int reverse(int number) {\n' +
'    int remaining = number, reversed = 0;     // one variable, one job\n' +
'    while (remaining > 0) {\n' +
'        reversed = reversed * 10 + remaining % 10;\n' +
'        remaining /= 10;\n' +
'    }\n' +
'    return reversed;\n' +
'}\n' +
'// caller: "Reversed number of " + n + " is: " + reverse(n)'), caption: '<p><code>num</code> is both the input and the loop counter, so the message prints the counter (0). Fowler: when a variable stores different things, use <strong>Split Variable</strong>. Splitting makes the bug obvious; printing the input is then a small, separate fix. Record the other behaviours in tests too: on JDK 25, <code>reverse(120)</code> = 21, <code>reverse(-45)</code> = 0, and <code>reverse(1534236469)</code> silently overflows to 1056389759.</p>' },
            { title: 'Puzzle 2: "reverse in place" (notes, Code p. 3)', html: puzzle(
'// b. without using any inbuilt methods or another String to store the reversed String\n' +
'public class ReverseInPlace {\n' +
'    public static void main(String[] args) {\n' +
'        String input = "Hello World";\n' +
'        char[] chars = input.toCharArray();\n' +
'        int left = 0;\n' +
'        int right = chars.length - 1;\n' +
'        while (left < right) {\n' +
'            char temp = chars[left];\n' +
'            chars[left] = chars[right];\n' +
'            chars[right] = temp;\n' +
'            left++;\n' +
'            right--;\n' +
'        }\n' +
'        System.out.println(new String(chars));\n' +
'    }\n' +
'}', 'Compare the comment and the class name with what the code calls.'), caption: '<p>It prints <code>dlroW olleH</code>. But is the comment true?</p>' },
            { title: 'Answer 2: Comments + Mysterious Name → Change Function Declaration', html: code(
'/** Reverses the UTF-16 code units. Strings are immutable, so this copies\n' +
'    into a char[] and builds a new String. */\n' +
'static String reverseChars(String input) {\n' +
'    char[] chars = input.toCharArray();\n' +
'    for (int left = 0, right = chars.length - 1; left < right; left++, right--) {\n' +
'        char t = chars[left]; chars[left] = chars[right]; chars[right] = t;\n' +
'    }\n' +
'    return new String(chars);\n' +
'}'), caption: '<p>The comment and the name promise "no inbuilt methods, no other String, in place", but <code>toCharArray()</code> and <code>new String(chars)</code> are built-in calls that allocate. A comment that lies is worse than none. Extract the logic out of <code>main</code>, rename it (<strong>Change Function Declaration</strong>), and let the doc comment say what is true. On JDK 25 it still prints <code>dlroW olleH</code>; note it splits emoji (surrogate pairs), which <code>StringBuilder.reverse()</code> keeps intact.</p>' },
            { title: 'Puzzle 3: an invoice method', html: puzzle(
'static String invoice(List<Line> lines, String customer) {\n' +
'    // total\n' +
'    long total = 0;\n' +
'    for (Line l : lines) total += l.priceCents() * l.qty();\n' +
'    // discount: 10% when the total is over 10000 cents\n' +
'    long discount = total > 10_000 ? total / 10 : 0;\n' +
'    // format\n' +
'    return customer + ": " + (total - discount) + " cents (discount " + discount + ")";\n' +
'}', 'What are the three comments telling you?'), caption: '<p>Imagine the real version: forty lines, with the same three headings.</p>' },
            { title: 'Answer 3: Long Function → Extract Function', html: code(
'static String invoice(List<Line> lines, String customer) {\n' +
'    long total = totalOf(lines);\n' +
'    long discount = volumeDiscount(total);\n' +
'    return format(customer, total - discount, discount);\n' +
'}\n' +
'static long totalOf(List<Line> lines) {\n' +
'    return lines.stream().mapToLong(l -> l.priceCents() * l.qty()).sum();\n' +
'}\n' +
'static long volumeDiscount(long total) { return total > 10_000 ? total / 10 : 0; }'), caption: '<p>Each comment heading names a function waiting to be extracted. Fowler\'s heuristic: whenever you feel the need to comment a block, write a function named after the comment instead. Both versions gave <code>ACME: 9450 cents (discount 1050)</code> for lines 4000×2 + 2500×1 on JDK 25.</p>' },
            { title: 'Puzzle 4: a printer that knows too much', html: puzzle(
'class InvoicePrinter {\n' +
'    long lineTotal(Item i) {\n' +
'        return i.getPrice() * i.getQty() - i.getDiscount();\n' +
'    }\n' +
'}', 'Which object does this method talk to most?'), caption: '<p>Three getters on <code>Item</code>, nothing from <code>InvoicePrinter</code>.</p>' },
            { title: 'Answer 4: Feature Envy → Move Function', html: code(
'record Item(long price, int qty, long discount) {\n' +
'    long total() { return price * qty - discount; }\n' +
'}\n' +
'// InvoicePrinter now calls item.total()'), caption: '<p>The method wants to live with the data it uses. <strong>Move Function</strong> puts it there; both versions return 900 for price 250, qty 4, discount 100. If only part of a method is envious, Extract Function that part first, then move it.</p>' },
            { title: 'Puzzle 5: two switches on the same string', html: puzzle(
'static long cost(String type, long grams) {\n' +
'    switch (type) {\n' +
'        case "STANDARD": return 499;\n' +
'        case "EXPRESS":  return 999 + grams / 100;\n' +
'        case "PICKUP":   return 0;\n' +
'        default: throw new IllegalArgumentException(type);\n' +
'    }\n' +
'}\n' +
'static String label(String type) {\n' +
'    switch (type) {\n' +
'        case "STANDARD": return "3-5 days";\n' +
'        case "EXPRESS":  return "next day";\n' +
'        case "PICKUP":   return "collect in store";\n' +
'        default: throw new IllegalArgumentException(type);\n' +
'    }\n' +
'}', 'What happens the day someone adds DRONE?'), caption: '<p>Every switch on <code>type</code> must be found and updated, and the compiler will not help.</p>' },
            { title: 'Answer 5: Repeated Switches → Replace Conditional with Polymorphism', html: code(
'enum Delivery {\n' +
'    STANDARD { long cost(long g) { return 499; }           String label() { return "3-5 days"; } },\n' +
'    EXPRESS  { long cost(long g) { return 999 + g / 100; }  String label() { return "next day"; } },\n' +
'    PICKUP   { long cost(long g) { return 0; }             String label() { return "collect in store"; } };\n' +
'    abstract long cost(long grams);\n' +
'    abstract String label();\n' +
'}'), caption: '<p>Each case becomes a type that carries its own behaviour. For 2,500 g, both versions give STANDARD 499, EXPRESS 1024, PICKUP 0. Add <code>DRONE</code> without a <code>label()</code> and JDK 25 refuses: "is not abstract and does not override abstract method label()". (Unknown codes still throw <code>IllegalArgumentException</code>, now from <code>valueOf</code> with a different message: check whether anyone parses it.) A sealed interface with an exhaustive switch is the other Java form (lesson 7.5).</p>' },
            { title: 'Puzzle 6: start and end, everywhere', html: puzzle(
'long invoiced(List<Invoice> all, LocalDate start, LocalDate end) { ... }\n' +
'long received(List<Payment> all, LocalDate start, LocalDate end) { ... }\n' +
'long overdue(List<Invoice> all, LocalDate start, LocalDate end) { ... }\n' +
'// and each body repeats: !d.isBefore(start) && !d.isAfter(end)', 'Delete <code>start</code>: does <code>end</code> still make sense on its own?'), caption: '<p>The same pair travels together through every signature.</p>' },
            { title: 'Answer 6: Data Clumps → Introduce Parameter Object', html: code(
'record DateRange(LocalDate start, LocalDate end) {\n' +
'    boolean contains(LocalDate d) { return !d.isBefore(start) && !d.isAfter(end); }\n' +
'}\n' +
'long invoiced(List<Invoice> all, DateRange range) {\n' +
'    return all.stream().filter(i -> range.contains(i.date())).mapToLong(Invoice::cents).sum();\n' +
'}'), caption: '<p><strong>Introduce Parameter Object</strong> gives the clump a name and a home for the behaviour that kept being repeated (<code>contains</code>). For January 2026 with invoices of 1000 (5 Jan), 2000 (31 Jan) and 4000 (1 Feb), both versions return 3000. Validation such as "end not before start" can now live in the record, as a separate, deliberate change.</p>' },
            { title: 'Puzzle 7: money as numbers', html: puzzle(
'static long add(long aCents, String aCurrency, long bCents, String bCurrency) {\n' +
'    return aCents + bCents;\n' +
'}\n' +
'// add(500, "INR", 300, "USD") == 800', 'What is 500 rupees plus 300 dollars?'), caption: '<p>JDK 25 happily returns 800.</p>' },
            { title: 'Answer 7: Primitive Obsession → Replace Primitive with Object', html: code(
'record Money(long cents, String currency) {\n' +
'    Money plus(Money other) {\n' +
'        if (!currency.equals(other.currency))\n' +
'            throw new IllegalArgumentException("cannot add " + other.currency + " to " + currency);\n' +
'        return new Money(cents + other.cents, currency);\n' +
'    }\n' +
'}'), caption: '<p>A domain type gives rules a place to live. <code>new Money(500, "INR").plus(new Money(250, "INR"))</code> gives <code>Money[cents=750, currency=INR]</code>; adding USD throws "cannot add USD to INR". Introducing the type is the refactoring; the currency check is a new rule, so ship it as its own change with a test.</p>' }
          ]
        }
      },
      {
        id: 'safely',
        title: 'Refactoring safely: tests, tools and small commits',
        html: `
<ol>
<li><strong>Start green.</strong> If the code has no tests, write characterization tests for the part you will touch. Breaking dependencies so the code can run in a test is often the hardest part (Feathers).</li>
<li><strong>One small step</strong>: one rename, one extraction, one move.</li>
<li><strong>Run the tests.</strong> If they fail, undo the step rather than debug it; a small step is cheap to redo.</li>
<li><strong>Commit</strong> refactorings separately from behaviour changes. Google's review guide asks authors not to mix major style changes with functional changes, because it hides what changed and makes rollbacks harder (lesson 21.1).</li>
</ol>
<p>How good is your safety net? Fowler suggests making a deliberate error and checking that a test catches it. Mutation testing automates exactly that (lesson 8.4).</p>
<p><strong>Let the IDE do the mechanical part.</strong> Automated refactorings update every reference for you and are much safer than search-and-replace. In IntelliJ IDEA 2026.3 (Windows/Linux keymap): <em>Extract Method</em> Ctrl+Alt+M, <em>Rename</em> Shift+F6, <em>Change Signature</em> Ctrl+F6, <em>Inline</em> Ctrl+Alt+N, <em>Introduce Variable</em> Ctrl+Alt+V, and Ctrl+Alt+Shift+T for the full list. Some refactorings offer a preview of every usage they will change.
When a fragment has several outputs, Extract Method cannot return them all; since Java 16 the IDE can wrap them in a new <code>record</code> first.</p>
<p><strong>Published interfaces need parallel change.</strong> Renaming a method used only inside your codebase is one IDE action. Changing a method or endpoint that <em>other teams</em> call is not. <dfn data-g="parallel-change">Parallel change</dfn> (also called expand and contract) splits it into three phases:</p>
<ul>
<li><strong>Expand</strong>: add the new form next to the old one (for example <code>fetchCell(Coordinate)</code> beside <code>fetchCell(int x, int y)</code>), often with the old one delegating to the new.</li>
<li><strong>Migrate</strong>: move every caller to the new form, as slowly as they need.</li>
<li><strong>Contract</strong>: remove the old form once nothing uses it.</li>
</ul>
<p>The same three phases drive database schema changes (lesson 10.11) and releases (lesson 9.5). The risk is never reaching the contract phase, which leaves you supporting both versions; deprecation notices help.</p>`
      },
      {
        id: 'naming',
        title: 'Names, functions and comments',
        html: `
<p><strong>Names.</strong> Fowler and Beck put Mysterious Name first in their list, and say renames are probably the refactorings they do most. Google's review guide sets a practical bar: a good name is long enough to say what the thing is or does, but not so long that it becomes hard to read.
A name you cannot find is a design signal: if you cannot name a class, it may be doing two things.</p>
<pre><code class="language-java">// notes, Code p. 7 (producer-consumer)
int i;
// when f=false; chance for producer
// when f=true ; chance for consumer
boolean f = false;

// after Rename Field: the comment is no longer needed
int item;
boolean itemAvailable = false;</code></pre>
<p>(That class also has a concurrency bug, <code>if</code> instead of <code>while</code> around <code>wait()</code>. Fixing it changes behaviour, so it is a separate change; lesson 6.11 covers it.)</p>
<p><strong>Functions.</strong> Fowler's measure is not line count but the distance between <em>what</em> a function does and <em>how</em> it does it. If you need to read the body to know the purpose, extract and name. Good names are what make many small functions readable.</p>
<p><strong>Comments.</strong> Comments are not a smell in themselves; Fowler calls them a sweet smell, but often used as deodorant over bad code. Google's guide says comments are usually useful when they explain <em>why</em> code exists, not <em>what</em> it does; if the code needs a "what" comment, make the code simpler. The exceptions are things like regular expressions and complex algorithms.
API documentation (Javadoc) is different: it states purpose, usage and behaviour, and belongs on public types and methods.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: comments that restate the code</span>
<p><code>i++; // increment i</code> adds nothing and goes stale the day someone edits the line. Compare <code>// Locale.ROOT: the result must not depend on the server's default locale</code>, which records a reason the code alone cannot show.</p></aside>`
      },
      {
        id: 'mistakes',
        title: 'Common mistakes, collected',
        html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"Refactoring" that also changes behaviour.</strong> In the worked example, step 3 broke three characterization tests: it was a fix, not a refactoring. Separate the two.</li>
<li><strong>Big-bang rewrites with no tests.</strong> Without characterization tests you cannot tell which old behaviours users depended on.</li>
<li><strong>"Obviously equivalent" rewrites.</strong> Replacing <code>word + " "</code> and <code>trim()</code> with <code>Collectors.joining(" ")</code> passed all 10 tests, but on JDK 25 the input <code>"\\u0001abc def"</code> gave <code>"abc Def"</code> before and <code>"\\u0001abc Def"</code> after, because <code>trim()</code> also strips control characters. Tests only cover what they test.</li>
<li><strong>Comments that restate the code</strong>, or that are simply false (the notes' "in place" reversal).</li>
<li><strong>Refactoring everything you see</strong> while fixing one bug. Leave the code better within scope; note the rest.</li>
<li><strong>Treating every smell as a defect.</strong> A smell means "look closer". Fowler and Beck even say that nine times out of ten the Refused Bequest smell is too faint to be worth cleaning.</li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: first-edition refactoring names</span>
<p>The first edition of <em>Refactoring</em> used Java; the second (2018) uses JavaScript and renamed many refactorings to be less object-centred. <strong>Extract Method</strong> became <strong>Extract Function</strong>, Move Method became Move Function, Split Temporary Variable became Split Variable, Replace Data Value with Object and Replace Type Code with Class became Replace Primitive with Object, Introduce Null Object became Introduce Special Case, Replace Method with Method Object became Replace Function with Command, and Rename Method, Add Parameter and Remove Parameter merged into Change Function Declaration.
The smell "Switch Statements" became "Repeated Switches". IDEs still use many first-edition names: IntelliJ's menu says <em>Extract Method</em>.</p></aside>
<details class="deeper"><summary>🔬 Go deeper: Mikado method, string escapes and locales</summary><div>
<p><strong>The Mikado method</strong> (Ellnestam and Brolund) is for changes too big for one sitting. Write the goal down, try it directly, and note what breaks: those are prerequisites. Then <em>revert</em> to the last working state and work on a prerequisite instead, recording everything in a graph. Always work on leaves (prerequisites with no prerequisites of their own), so the code base is never left broken.</p>
<p><strong>A one-character trap.</strong> Since Java 15, <code>\\s</code> is also a <em>string-literal</em> escape for a single space (JLS §3.10.7). So <code>split("\\s+")</code> written with a single backslash still compiles, but it splits on runs of spaces only, not tabs: on JDK 25, <code>"hello\\tworld"</code> came out unchanged. In a regex you need the double backslash.</p>
<p><strong>Locales.</strong> <code>toUpperCase()</code> with no argument uses the default locale, so the same code gives different results on a server configured for Turkish. Pass <code>Locale.ROOT</code> for identifiers, keys and protocol text.</p>
<p><strong>Parallel change in practice.</strong> Danilo Sato's article walks a <code>Grid</code> class from <code>(int x, int y)</code> to a <code>Coordinate</code> type through expand, migrate and contract, and notes that deployments such as canary and blue-green releases follow the same idea.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Walk me through refactoring a 300-line method with no tests." Characterization tests around its inputs and outputs (break dependencies if needed); then small IDE-driven extractions named after the comments, running tests each time; commit refactorings separately from any fix; stop when the change you came for is easy.</li>
<li>"What is a code smell? Give three with their fixes." Feature Envy → Move Function; Data Clumps → Introduce Parameter Object; Repeated Switches → Replace Conditional with Polymorphism.</li>
<li>"How do you rename a public API method used by other teams?" Parallel change: expand, migrate, contract, with deprecation and a deadline.</li>
<li>Senior: "When do you <em>not</em> refactor?" When there are no tests and no time to add them for that area, when the code is about to be deleted, or when the change would spread far beyond the task; note it and plan it instead.</li></ul></aside>`
      }
    ],
    takeaways: [
      'Refactoring changes structure, never observable behaviour; do it in small steps with green tests, and keep behaviour changes in separate commits.',
      'A code smell is a quick hint, not a verdict. Pair each smell with its usual refactorings: Long Function → Extract Function, Feature Envy → Move Function, Data Clumps → Introduce Parameter Object, Primitive Obsession → Replace Primitive with Object, Repeated Switches → Replace Conditional with Polymorphism, Mutable Data → Split Variable.',
      'Characterization tests record what legacy code does today, bugs included. When they fail after a change, the change altered behaviour.',
      'Names should make the body unnecessary to read; comments should explain why. A false comment is worse than none.',
      'Use the IDE\'s automated refactorings; use parallel change (expand, migrate, contract) for interfaces others depend on.',
      'Second-edition names: Extract Method → Extract Function, Move Method → Move Function, Switch Statements → Repeated Switches.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'According to Fowler, what must a refactoring <em>not</em> change?',
        choices: ['The software\'s observable behaviour', 'The names of any classes', 'The number of methods', 'The public method signatures'], answer: 0,
        explain: '<p>A refactoring changes internal structure to make code easier to understand and cheaper to modify, without changing observable behaviour. Renaming, adding methods and changing signatures (with all callers updated) are all refactorings.</p>' },
      { id: 'q2', type: 'tf', prompt: 'A code smell always means there is a problem that must be fixed.', answer: false,
        explain: '<p>False. Fowler: smells are quick to spot but don\'t always indicate a problem; some long methods are fine. A smell tells you where to look more closely.</p>' },
      { id: 'q3', type: 'mcq', prompt: 'A method in <code>InvoicePrinter</code> calls six getters on <code>Order</code> to compute a value and uses nothing from its own class. Which smell and refactoring fit?',
        choices: ['Feature Envy; Move Function', 'Data Clumps; Introduce Parameter Object', 'Mysterious Name; Rename Variable', 'Speculative Generality; Collapse Hierarchy'], answer: 0,
        explain: '<p>The method wants to be with the data it uses. Move it to <code>Order</code>; if only part of it is envious, extract that part first.</p>' },
      { id: 'q4', type: 'fill', prompt: 'In the second edition of <em>Refactoring</em>, the first edition\'s "Extract Method" is called Extract ____.',
        answer: 'Function', accept: ['Extract Function', 'function'],
        explain: '<p>Fowler generalised many names to be less object-centred: Extract Method → Extract Function, Move Method → Move Function. IntelliJ still calls it Extract Method.</p>' },
      { id: 'q5', type: 'scenario', stem: '<p>You must add a discount rule to a 600-line <code>PricingService</code> by Friday. It has no tests, and nobody fully understands it.</p>',
        prompt: 'What is the safest approach?',
        choices: ['Write characterization tests for the paths you will touch, make small preparatory refactorings with the tests green, then add the rule as a separate change', 'Rewrite the class cleanly first, then add the rule', 'Add the rule in place and refactor everything else in the same commit', 'Add the rule, skip tests, and schedule a refactoring sprint later'], answer: 0,
        explain: '<p>Pin down current behaviour, reshape only what is in your way, and keep the behaviour change separate so it can be reviewed and rolled back. A big rewrite under deadline without tests is how behaviours users rely on disappear.</p>' },
      { id: 'q6', type: 'mcq', prompt: 'The notes\' <code>capitalize("")</code> throws <code>StringIndexOutOfBoundsException</code>. What should its characterization test assert?',
        choices: ['<code>assertThrows(StringIndexOutOfBoundsException.class, () -&gt; capitalize(""))</code>', '<code>assertEquals("", capitalize(""))</code>', 'Nothing: you only test correct behaviour', '<code>assertNull(capitalize(""))</code>'], answer: 0,
        explain: '<p>Characterization tests record what the code does today, bugs included. When you later fix it, this test fails, which proves the fix changed behaviour; then you update the test on purpose.</p>' },
      { id: 'q7', type: 'mcq', prompt: 'After you change <code>split("\\\\s")</code> to <code>trim().split("\\\\s+")</code> and skip empty tokens, 3 of the 10 characterization tests fail. What does that tell you?',
        choices: ['The change altered behaviour, so it is not a refactoring; review it as a fix and update those tests deliberately', 'The tests are wrong and should be deleted', 'The refactoring is incomplete; keep changing code until they pass', 'The JDK version is different'], answer: 0,
        explain: '<p>On JDK 25 the three "throws" tests failed, exactly the behaviours the fix was meant to change. The new tests state the intended behaviour and pass 6 / 6.</p>' },
      { id: 'q8', type: 'tf', prompt: 'Replacing a loop that appends <code>word + " "</code> and then calls <code>trim()</code> with <code>Collectors.joining(" ")</code> gives the same result for every possible input.', answer: false,
        explain: '<p>False. <code>trim()</code> also strips control characters (≤ U+0020). On JDK 25, <code>"\\u0001abc def"</code> gave <code>"abc Def"</code> with the loop and <code>"\\u0001abc Def"</code> with joining. Both versions passed all 10 characterization tests, which shows tests cover only what they test.</p>' },
      { id: 'q9', type: 'mcq', prompt: 'The same <code>switch (type)</code> on a delivery-type string appears in the cost, label and tracking code. Which refactoring does Fowler suggest?',
        choices: ['Replace Conditional with Polymorphism', 'Split Variable', 'Inline Function', 'Introduce Assertion'], answer: 0,
        explain: '<p>This is the Repeated Switches smell: adding a case means finding every copy. Moving each case into its own type (an enum with abstract methods, or a sealed hierarchy) puts the behaviour in one place, and the compiler then flags missing cases.</p>' },
      { id: 'q10', type: 'fill', prompt: 'Parallel change has three phases: expand, migrate and ____.',
        answer: 'contract', accept: ['Contract', 'contraction'],
        explain: '<p>Expand (add the new form beside the old), migrate (move all callers), contract (remove the old form). It is also called expand and contract.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'Refactoring (Fowler)?', back: 'A change to internal structure that makes code easier to understand and cheaper to modify without changing observable behaviour.' },
      { id: 'f2', front: 'Code smell?', back: 'A quick-to-spot surface sign that usually points to a deeper problem; not always a problem itself. Term coined by Kent Beck.' },
      { id: 'f3', front: 'Long Function →', back: 'Extract Function (name it after the comment you were about to write); Replace Temp with Query; Decompose Conditional.' },
      { id: 'f4', front: 'Feature Envy →', back: 'Move Function to the class whose data it uses (Extract Function first for a part).' },
      { id: 'f5', front: 'Data Clumps →', back: 'Extract Class / Introduce Parameter Object. Test: delete one value; do the others still make sense?' },
      { id: 'f6', front: 'Primitive Obsession →', back: 'Replace Primitive with Object (Money, Email, DateRange); for type codes, Replace Type Code with Subclasses then Replace Conditional with Polymorphism.' },
      { id: 'f7', front: 'Repeated Switches →', back: 'Replace Conditional with Polymorphism (enum with abstract methods or sealed types).' },
      { id: 'f8', front: 'A variable reused for two things →', back: 'Split Variable (a Mutable Data cure).' },
      { id: 'f9', front: 'Characterization test?', back: 'A test that records what code does today, right or wrong (Feathers). It detects behaviour changes during refactoring.' },
      { id: 'f10', front: 'Comments: when useful?', back: 'When they explain why (a decision, a constraint). "What" comments usually mean the code should be clearer: extract or rename.' },
      { id: 'f11', front: 'Parallel change?', back: 'Expand (old + new side by side), migrate callers, contract (remove old). For published interfaces, schemas and releases.' },
      { id: 'f12', front: 'First-edition → second-edition names?', back: 'Extract Method → Extract Function; Move Method → Move Function; Split Temporary Variable → Split Variable; Introduce Null Object → Introduce Special Case.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Refactor capitalise-words, tests first.</strong> Take the notes\' <code>capitalize</code>. (a) Write characterization tests for <code>"hello world"</code>, <code>"iPhone case"</code>, <code>"hello  world"</code>, <code>" hello"</code>, <code>""</code> and <code>null</code>. (b) Extract <code>capitalizeWord</code> and replace the loop with a stream, running the tests after each step. (c) Fix the crash on empty tokens and update the tests. Which tests change in (c), and why is that expected?</p>',
        hint: '<p>Use Feathers\' trick: assert something wrong first and let the failure message tell you the real value or exception.</p>',
        solution: '<p>(a) On JDK 25: "Hello World", "Iphone Case", then <code>StringIndexOutOfBoundsException</code> for the double space, the leading space and "", and <code>NullPointerException</code> for null. (b) Extract Function and Replace Loop with Pipeline: all characterization tests still pass (10 / 10 in the lesson\'s suite). (c) <code>trim().split("\\\\s+")</code> plus <code>filter(w -&gt; !w.isEmpty())</code>: the three exception tests fail (7 / 10). That is expected: they recorded the old behaviour, and you changed it on purpose. Replace them with tests for the new behaviour ("Hello World", "Hello", "") and keep the null test; the new suite passes 6 / 6. Commit (b) and (c) separately.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Replace a switch on type with polymorphism.</strong> Starting from the two <code>switch (type)</code> methods in puzzle 5, introduce the <code>Delivery</code> enum, then add <code>DRONE</code> (cost 1499, label "within 2 hours"). What does the compiler do if you forget <code>label()</code> for DRONE? How many places would you have edited with the string switches?</p>',
        solution: '<p>With the enum, DRONE is one constant: <code>DRONE { long cost(long g) { return 1499; } String label() { return "within 2 hours"; } }</code>. Forgetting <code>label()</code> fails to compile on JDK 25 ("is not abstract and does not override abstract method label() in Delivery"). With the string switches you would edit every switch on <code>type</code> (two here, more in real code), and a missed one would only fail at run time with <code>IllegalArgumentException</code>. After the change, JDK 25 printed STANDARD 499, EXPRESS 1024, PICKUP 0, DRONE 1499 for 2,500 g.</p>' },
      { id: 'e3',
        prompt: '<p><strong>Split a reused variable.</strong> In the notes\' <code>reverseNumber</code>, <code>num</code> is both the input and the loop counter. Apply Split Variable and Extract Function to get <code>static int reverse(int number)</code>. Then list three behaviours of the original that you would pin with tests before changing anything else.</p>',
        solution: '<p>See answer 1 in the smell spotter. Behaviours to pin, all observed on JDK 25: the original prints "Reversed number of 0 is: 321" for 123 (the bug Split Variable exposes); trailing zeros vanish (<code>reverse(120)</code> = 21); negatives give 0 (<code>reverse(-45)</code> = 0); and overflow is silent (<code>reverse(1534236469)</code> = 1056389759). Each is a decision to make on purpose: for example, reject negatives or use <code>Math.multiplyExact</code> to fail on overflow, each as its own behaviour change with a test.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '1–3, 6–7', note: 'reverse number (B8), reverse "in place" (B29), capitalise words (B13), producer flag naming; used as refactoring material' },
      { kind: 'web', title: 'Definition Of Refactoring', publisher: 'Martin Fowler', url: 'https://martinfowler.com/bliki/DefinitionOfRefactoring.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Code Smell', publisher: 'Martin Fowler', url: 'https://martinfowler.com/bliki/CodeSmell.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'When to Start Refactoring Code—and When to Stop (Refactoring 2nd ed., ch. 3 "Bad Smells in Code")', publisher: 'M. Fowler and K. Beck, InformIT', url: 'https://www.informit.com/articles/article.aspx?p=2952392', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Catalog of Refactorings', publisher: 'Martin Fowler (refactoring.com)', url: 'https://refactoring.com/catalog/', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Extract Function / Move Function / Split Variable / Introduce Parameter Object / Replace Primitive with Object / Replace Conditional with Polymorphism / Split Phase / Extract Class / Change Function Declaration', publisher: 'refactoring.com', url: 'https://refactoring.com/catalog/extractFunction.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Changes for the 2nd Edition of Refactoring', publisher: 'Martin Fowler', url: 'https://martinfowler.com/articles/refactoring-2nd-changes.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Opportunistic Refactoring', publisher: 'Martin Fowler', url: 'https://martinfowler.com/bliki/OpportunisticRefactoring.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Parallel Change', publisher: 'Danilo Sato, martinfowler.com', url: 'https://martinfowler.com/bliki/ParallelChange.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Characterization Testing', publisher: 'Michael Feathers', url: 'https://michaelfeathers.silvrback.com/characterization-testing', retrieved: '2026-12-08' },
      { kind: 'web', title: 'What to look for in a code review (naming, comments, style changes)', publisher: 'Google Engineering Practices', url: 'https://google.github.io/eng-practices/review/reviewer/looking-for.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Code refactoring (IntelliJ IDEA 2026.3 help)', publisher: 'JetBrains', url: 'https://www.jetbrains.com/help/idea/refactoring-source-code.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Extract method (IntelliJ IDEA 2026.3 help)', publisher: 'JetBrains', url: 'https://www.jetbrains.com/help/idea/extract-method.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'What is the Mikado Method?', publisher: 'O. Ellnestam and D. Brolund, Methods &amp; Tools', url: 'https://www.methodsandtools.com/archive/mikado.php', retrieved: '2026-12-08' },
      { kind: 'web', title: 'The Mikado Method, chapter 3: Goals, graphs, and guidelines', publisher: 'Manning (livebook)', url: 'https://livebook.manning.com/book/the-mikado-method/chapter-3', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Java Language Specification SE 25, §3.10.7 Escape Sequences', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-3.html', retrieved: '2026-12-08' },
      { kind: 'note', title: 'Verified by running', note: 'The notes\' programs, every refactoring step, all smell-spotter before/after pairs, the enum and sealed compile errors, the trim/joining and Turkish-locale edge cases and the \\s escape were run on Eclipse Temurin 25.0.5.1 on 2026-12-08; the characterization tests ran on JUnit 6.1.3.' }
    ]
  });
})();
