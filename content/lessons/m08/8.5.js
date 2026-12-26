/* Lesson 8.5 — TDD & designing for testability.
   Facts: Kent Beck, "Canon TDD" (2023); Martin Fowler, "TestDrivenDevelopment" bliki (2023 revision) and "Mocks Aren't Stubs"
   (2007); Robert C. Martin, "The Three Rules of TDD"; Michael Feathers, "Seams" (excerpt of Working Effectively with Legacy
   Code, InformIT); java.time.Clock javadoc (SE 25); Software Engineering at Google ch. 13. All retrieved 2026-12-08.
   Every red and green state, failure message, date and exception below came from runs on Temurin 25.0.5.1 with
   JUnit 6.1.3 / Mockito 5.25.0 / Surefire 3.6.1 (2026-12-08). */
(function () {
  'use strict';
  function frame(state, code, out) {
    return '<p><strong>' + state + '</strong></p><pre><code class="language-java">' + code + '</code></pre>' +
      (out ? '<pre><code class="language-bash">' + out + '</code></pre>' : '');
  }
  var T1 = '@Test void flatFeeBelowThreshold() {\n    assertEquals(new BigDecimal("4.99"), Shipping.fee(new BigDecimal("49.99")));\n}';
  var T2 = '@Test void freeAtThreshold() {\n    assertEquals(new BigDecimal("0.00"), Shipping.fee(new BigDecimal("50.00")));\n}';

  LP.registerLesson({
    id: '8.5',
    title: 'TDD & designing for testability',
    objectives: [
      'Run red-green-refactor cycles from a test list on a small feature, one failing test at a time.',
      'Spot hidden inputs that make code hard to test: the clock, randomness, statics, and <code>new</code> inside logic.',
      'Introduce seams with constructor injection and <code>java.time.Clock</code>, and test time-dependent code deterministically.',
      'Compare classicist (Detroit) and mockist (London) TDD, and say when TDD pays off and when it does not.'
    ],
    sections: [
      {
        id: 'cycle',
        title: 'The TDD loop',
        html: `
<p><dfn data-g="tdd">Test-driven development</dfn> was developed by Kent Beck in the late 1990s as part of Extreme Programming. In his 2023 "Canon TDD" post Beck describes five steps:</p>
<ol>
<li>Write a <dfn data-g="test-list">test list</dfn>: the cases the change should handle. This is behavioural analysis, not design.</li>
<li>Turn <strong>exactly one</strong> item into a real, automated test that fails.</li>
<li>Change the code so this test, and every earlier one, passes. Add any new cases you notice to the list.</li>
<li>Optionally refactor to improve the design.</li>
<li>Go back to step 2 until the list is empty.</li>
</ol>
<p>Steps 2–4 are the famous <dfn data-g="red-green-refactor">red-green-refactor</dfn> cycle. <strong>Red</strong>: a test fails for the reason you expect. <strong>Green</strong>: the simplest code that makes it pass. <strong>Refactor</strong>: clean up, with all tests green, without changing behaviour.
Martin Fowler names two benefits: you get self-testing code, and writing the test first makes you design the <em>interface</em> before the implementation. He also names the most common way to get TDD wrong: skipping the refactor step.</p>
<p>Robert C. Martin states the discipline as three rules: write no production code except to make a failing unit test pass; write no more of a test than is enough to fail, and <em>compilation failures count as failures</em>; and write no more production code than is enough to pass the one failing test.
The effect is a loop measured in seconds or minutes, never hours.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>TDD is two things at once: a way to get tests, and a design tool. If a test is awkward to write, for example because you cannot control the time or must construct half the application, the test is telling you something about the design.</p></aside>`
      },
      {
        id: 'worked',
        title: 'Worked example: free shipping, test-first',
        html: `
<div class="callout"><span class="callout-title">Worked example: shipping is free from 50.00</span>
<p><strong>Rule:</strong> orders of 50.00 or more ship free; smaller orders pay a flat 4.99. Money is <code>BigDecimal</code> from the start, because <code>double</code> cannot represent 49.99 exactly (lesson 1.10).</p>
<p><strong>Test list:</strong> 49.99 pays 4.99 · 50.00 ships free · 50.01 ships free · a tiny order (0.01) pays 4.99 · <em>negative or null totals? Ask the product owner</em>, because tests surface questions as well as answers.</p>
<p>Step through the cycles. Every red state below is a real failure from JDK 25.</p></div>`,
        widget: {
          type: 'stepper',
          title: 'Red, green, refactor',
          steps: [
            { title: 'Cycle 1 · red (it does not even compile)', html: frame('🔴 RED', T1, 'ShippingTest.java:4: error: cannot find symbol\n        BigDecimal fee = Shipping.fee(new BigDecimal("49.99"));\n                         ^\n  symbol:   variable Shipping'),
              caption: '<p>The test names the API we wish we had: a static <code>Shipping.fee(BigDecimal)</code>. By the second rule a compile error is a failure, so stop writing the test and make it compile.</p>' },
            { title: 'Cycle 1 · green', html: frame('🟢 GREEN', 'public static BigDecimal fee(BigDecimal orderTotal) {\n    return new BigDecimal("4.99");\n}', 'fee(49.99) = 4.99   → 1 test, 0 failures'),
              caption: '<p>Hard-coding 4.99 looks like cheating, but it is the simplest code that passes. The next test will force the real logic, and we have already proved the test can fail and then pass.</p>' },
            { title: 'Cycle 2 · red', html: frame('🔴 RED', T2, 'org.opentest4j.AssertionFailedError: expected: &lt;0.00&gt; but was: &lt;4.99&gt;'),
              caption: '<p>The second item on the list fails for the right reason: the code has no threshold yet.</p>' },
            { title: 'Cycle 2 · green', html: frame('🟢 GREEN', 'public static BigDecimal fee(BigDecimal orderTotal) {\n    if (orderTotal.compareTo(new BigDecimal("50.00")) &gt;= 0) return new BigDecimal("0.00");\n    return new BigDecimal("4.99");\n}', 'fee(49.99) = 4.99, fee(50.00) = 0.00   → 2 tests, 0 failures\n\n(with &gt; instead of &gt;=:  expected: &lt;0.00&gt; but was: &lt;4.99&gt;)'),
              caption: '<p>Both tests pass. An off-by-one version using <code>&gt;</code> fails the 50.00 test with the same message, which is why the exact boundary belongs on the list. <code>compareTo</code> is used because <code>BigDecimal.equals</code> also compares scale.</p>' },
            { title: 'Refactor', html: frame('🔵 REFACTOR', 'static final BigDecimal FREE_SHIPPING_THRESHOLD = new BigDecimal("50.00");\nstatic final BigDecimal FLAT_FEE = new BigDecimal("4.99");\nstatic final BigDecimal FREE = new BigDecimal("0.00");\n\npublic static BigDecimal fee(BigDecimal orderTotal) {\n    return orderTotal.compareTo(FREE_SHIPPING_THRESHOLD) &gt;= 0 ? FREE : FLAT_FEE;\n}', 'fee(49.99) = 4.99, fee(50.00) = 0.00   → still green'),
              caption: '<p>Name the magic numbers and simplify, with the tests still green. Refactoring changes structure, not behaviour, so no test changes. Beck warns against doing this during the green step ("wearing two hats").</p>' },
            { title: 'Cycle 3 · already green', html: frame('🟢 GREEN at once', '@Test void freeAboveThreshold() {\n    assertEquals(new BigDecimal("0.00"), Shipping.fee(new BigDecimal("50.01")));\n}', 'fee(50.01) = 0.00   → 3 tests, 0 failures'),
              caption: '<p>This test passes without any code change. That is fine. It documents the rule above the boundary and guards against regressions. When a new test passes immediately, make sure it <em>can</em> fail, for example by temporarily breaking the code. Then cross it off the list and pick the next item.</p>' }
          ]
        }
      },
      {
        id: 'testability',
        title: 'Hidden inputs and seams',
        html: `
<p>Code is hard to test when it reaches out for its inputs instead of receiving them. The usual suspects:</p>
<ul>
<li><strong>Time</strong>: <code>LocalDate.now()</code>, <code>System.currentTimeMillis()</code>.</li>
<li><strong>Randomness and IDs</strong>: <code>new Random()</code>, <code>UUID.randomUUID()</code>.</li>
<li><strong><code>new</code> inside logic</strong>: <code>HttpClient.newHttpClient()</code> or <code>new SmtpMailer()</code> created in the middle of a method.</li>
<li><strong>Static calls and hidden singletons</strong>: global state that a test cannot replace.</li>
</ul>
<p>Michael Feathers calls the fix a <dfn data-g="seam">seam</dfn>: "a place where you can alter behavior in your program without editing in that place." In Java the most common kind is an <em>object seam</em>: the code calls an interface, and whoever constructs the object decides which implementation it gets.
<strong>Constructor injection</strong> creates exactly that seam. Spring uses it too (lesson 13.1), and it makes <code>@InjectMocks</code> unnecessary: you write <code>new PriceConverter(stubRates)</code>, and the compiler tells you if something is missing (lesson 8.3).</p>
<p>For time, the JDK already provides the seam. The <code>java.time.Clock</code> javadoc calls it best practice to pass a <code>Clock</code> into any method that needs the current instant, and <code>Clock.fixed(instant, zone)</code> always returns the same instant.</p>`,
        widget: {
          type: 'codecompare',
          title: 'Untestable vs testable',
          intro: '<p>Two small classes with hidden inputs. What would a test have to do to check them, and what does the fix change?</p>',
          lang: 'java',
          buggy:
'public final class PromoUntestable {\n' +
'    public boolean isWeekendPromo() {\n' +
'        DayOfWeek d = LocalDate.now().getDayOfWeek();\n' +
'        return d == DayOfWeek.SATURDAY || d == DayOfWeek.SUNDAY;\n' +
'    }\n' +
'}\n' +
'\n' +
'public final class PriceConverterUntestable {\n' +
'    public BigDecimal toEuro(BigDecimal usd) throws Exception {\n' +
'        HttpClient client = HttpClient.newHttpClient();\n' +
'        HttpRequest req = HttpRequest.newBuilder(URI.create("https://rates.example.com/USD/EUR")).build();\n' +
'        String body = client.send(req, HttpResponse.BodyHandlers.ofString()).body();\n' +
'        return usd.multiply(new BigDecimal(body.trim())).setScale(2, RoundingMode.HALF_EVEN);\n' +
'    }\n' +
'}\n',
          bugs: [
            { lines: [3], text: '<strong>Hidden clock.</strong> The result depends on the day the test runs: we ran it on Tuesday 2026-12-08 and got <code>false</code>, and on a Saturday it would return <code>true</code>. The only ways to test it are to wait for the weekend or to use <code>mockStatic(LocalDate.class)</code>, which mocks <em>every</em> static method of <code>LocalDate</code> (lesson 8.3). The time zone is hidden too: it is the JVM default.' },
            { lines: [10, 11, 12], text: '<strong><code>new</code> inside the logic.</strong> The method builds its own <code>HttpClient</code> and calls a real server, so every test needs the network and a live rate. The rounding logic, the part worth testing, cannot be reached without it.' }
          ],
          fixed:
'public final class Promo {\n' +
'    private final Clock clock;\n' +
'    public Promo(Clock clock) { this.clock = clock; }           // the seam\n' +
'    public boolean isWeekendPromo() {\n' +
'        DayOfWeek d = LocalDate.now(clock).getDayOfWeek();\n' +
'        return d == DayOfWeek.SATURDAY || d == DayOfWeek.SUNDAY;\n' +
'    }\n' +
'}\n' +
'\n' +
'public interface RateSource { BigDecimal rate(String from, String to); }\n' +
'\n' +
'public final class PriceConverter {\n' +
'    private final RateSource rates;\n' +
'    public PriceConverter(RateSource rates) { this.rates = rates; }   // the seam\n' +
'    public BigDecimal toEuro(BigDecimal usd) {\n' +
'        return usd.multiply(rates.rate("USD", "EUR")).setScale(2, RoundingMode.HALF_EVEN);\n' +
'    }\n' +
'}\n' +
'// The HTTP call moves into an HttpRateSource adapter with its own integration test.\n',
          fixedNote: '<p>Tests on JDK 25: <code>new Promo(Clock.fixed(Instant.parse("2026-12-05T10:00:00Z"), ZoneOffset.UTC)).isWeekendPromo()</code> is <code>true</code> (a Saturday), and the same at 2026-12-07 is <code>false</code> (Monday). <code>new PriceConverter((from, to) -&gt; new BigDecimal("0.92")).toEuro(new BigDecimal("100.00"))</code> is <code>92.00</code>. Production wiring passes <code>Clock.systemDefaultZone()</code> (or a <code>Clock</code> <code>@Bean</code> you define) and the HTTP adapter.</p>'
        }
      },
      {
        id: 'time',
        title: 'Testing time-dependent code',
        html: `
<div class="callout"><span class="callout-title">Worked example: the bug that only appears on the 31st</span>
<p>A billing class computes tomorrow's date like this:</p>
<pre><code class="language-java">public LocalDate tomorrowBuggy() {
    LocalDate t = LocalDate.now(clock);
    return t.withDayOfMonth(t.getDayOfMonth() + 1);
}</code></pre>
<p>With a fixed clock we can test any date we like, instead of waiting for the calendar:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Clock fixed at</th><th scope="col"><code>tomorrowBuggy()</code></th><th scope="col"><code>plusDays(1)</code></th></tr></thead><tbody>
<tr><td>2026-12-30</td><td>2026-12-31</td><td>2026-12-31</td></tr>
<tr><td>2026-12-31</td><td><code>DateTimeException: Invalid value for DayOfMonth (valid values 1 - 28/31): 32</code></td><td>2027-01-01</td></tr>
<tr><td>2026-02-28</td><td><code>DateTimeException: Invalid date 'February 29' as '2026' is not a leap year</code></td><td>(not run)</td></tr>
</tbody></table></div>
<p>A test that uses the real clock passes on 29 days of most months and fails on the last day: a textbook <dfn data-g="flaky-test">flaky test</dfn>. With <code>Clock.fixed</code> the failing dates become ordinary, repeatable test cases. The fix is <code>LocalDate.now(clock).plusDays(1)</code>.</p></div>
<p><strong>Pin the zone as well as the instant.</strong> The instant 2026-12-04T23:30Z is still Friday in UTC (<code>isWeekendPromo() == false</code>) but already Saturday 05:00 in <code>Asia/Kolkata</code> (<code>true</code>). A clock built with the JVM's default zone makes the test depend on the machine it runs on.
Write <code>Clock.fixed(instant, ZoneOffset.UTC)</code>, or whatever zone the business rule is defined in.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Writing several failing tests at once.</strong> Beck: when making the first pass changes your mind, all the speculative tests need rework, and you go a long time without seeing anything pass.</li>
<li><strong>Skipping refactor</strong>, or refactoring while still red. Make it pass, then make it right.</li>
<li><strong>Copying the computed output into the expected value.</strong> Beck lists this explicitly: it removes the double check that makes TDD valuable. Work out the expected value independently.</li>
<li><strong>Deleting or weakening assertions</strong> so a test "passes".</li>
<li><strong>Abstracting too soon.</strong> Beck: "Duplication is a hint, not a command."</li>
<li><strong>Mocking everything</strong> (mockist overreach). Value objects and pure logic should be real (lesson 8.1).</li>
<li><strong><code>mockStatic(LocalDate.class)</code></strong> instead of injecting a <code>Clock</code>.</li>
</ul></aside>`
      },
      {
        id: 'styles',
        title: 'Classicist vs mockist, and when TDD pays',
        html: `
<p>Fowler's "Mocks Aren't Stubs" describes two schools of TDD, the <dfn data-g="classicist-mockist">classicist and mockist</dfn> styles:</p>
<div class="table-scroll"><table><thead><tr><th scope="col"></th><th scope="col">Classicist ("Detroit")</th><th scope="col">Mockist ("London")</th></tr></thead><tbody>
<tr><td>Collaborators</td><td>Real objects where possible; a double when the real one is awkward</td><td>A mock for every collaborator with interesting behaviour</td></tr>
<tr><td>Verification</td><td>State</td><td>Behaviour (the calls made)</td></tr>
<tr><td>Typical direction</td><td>Middle-out: get the domain model working, then layer the UI on top</td><td>Outside-in: start at the UI or controller with mocked layers below, and turn each expectation into the next test</td></tr>
<tr><td>Main risk</td><td>Less guidance on what to build next; one bug can fail many tests</td><td>Tests coupled to the implementation, so refactoring breaks them</td></tr>
</tbody></table></div>
<p>The nicknames come from XP's origins on the C3 project in Detroit and the mockist style developed by early XP adopters in London. Fowler calls himself a classicist. Google's testing book also prefers real implementations, which it calls classical testing.
In practice most Java teams mix the two: mocks at the boundaries (payment, email, messaging), real objects inside the domain.</p>
<details class="deeper"><summary>🔬 Go deeper: where TDD struggles</summary><div>
<p><strong>Concurrency.</strong> A unit test that passes once proves little about a race: the bug depends on thread scheduling, a source of nondeterminism that <em>Software Engineering at Google</em> lists among the main causes of flaky tests. Use TDD for the sequential logic, design so that concurrency lives in a small, well-understood component (lesson 6.7), and test that with stress and concurrency tools (lesson 6.11).</p>
<p><strong>Legacy code.</strong> Code without seams cannot be tested first. Feathers's book is about exactly this problem: pulling a class out for testing usually means breaking dependencies first, by finding or creating seams, so the existing behaviour can be covered before you change it.</p>
<p><strong>Exploration.</strong> When you don't yet know what the interface should be (a spike, a prototype, an unfamiliar library), many practitioners explore first and then write tests, or throw the spike away and redo it test-first. <span class="uncertain">This is common practitioner advice rather than something our sources state.</span></p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Do you practise TDD? When does it not pay off?" Describe the loop concretely (test list, one failing test, simplest pass, refactor) and give an example such as a pricing rule. Name where you relax it: spikes, UI layout, thin glue code. Say what you never give up: a failing test before fixing a bug.</li>
<li>"How do you test code that uses the current time?" Inject a <code>Clock</code>; use <code>Clock.fixed</code> with an explicit zone; test the edge dates (month end, leap day, time-zone boundaries). Avoid <code>mockStatic</code>.</li>
<li>"What is a seam?" Feathers: a place where you can change behaviour without editing that place. In Java, usually a constructor parameter of an interface type.</li></ul></aside>`
      }
    ],
    takeaways: [
      'Canon TDD: write a test list, turn one item into a failing test, make it pass, optionally refactor, repeat until the list is empty.',
      'Red means it fails for the expected reason (a compile error counts); green means the simplest code that passes; refactor changes structure with the tests still green.',
      'Hidden inputs (time, randomness, IDs, <code>new</code> inside logic, statics) make code hard to test. Pass them in through constructor seams.',
      'Inject <code>java.time.Clock</code> and test with <code>Clock.fixed(instant, zone)</code>. It makes month-end and time-zone bugs repeatable.',
      'Classicists use real objects and check state; mockists mock collaborators and check calls. Most teams mock at the boundaries only.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'What is the first step of TDD in Kent Beck\'s "Canon TDD"?',
        choices: ['Write a list of the test scenarios to cover', 'Write all the failing tests for the feature', 'Sketch the class diagram', 'Write the simplest production code'], answer: 0,
        explain: '<p>The test list comes first, as behavioural analysis. Then exactly one item becomes a test. Writing all the tests up front is one of the mistakes Beck lists.</p>' },
      { id: 'q2', type: 'tf', prompt: 'Under Robert C. Martin\'s three rules of TDD, a test that does not compile counts as a failing test.', answer: true,
        explain: '<p>True. The second rule says to write no more of a test than is sufficient to fail, "and compilation failures are failures". Cycle 1 in our example stopped at <code>cannot find symbol</code>.</p>' },
      { id: 'q3', type: 'mcq', prompt: 'In cycle 2, the test <code>fee(50.00) == 0.00</code> fails against <code>return new BigDecimal("4.99")</code>. What message did JUnit print?',
        choices: ['expected: &lt;0.00&gt; but was: &lt;4.99&gt;', 'expected: &lt;4.99&gt; but was: &lt;0.00&gt;', 'expected: &lt;0&gt; but was: &lt;4.99&gt;', 'NullPointerException'], answer: 0,
        explain: '<p>Expected comes first in <code>assertEquals(expected, actual)</code>: <code>expected: &lt;0.00&gt; but was: &lt;4.99&gt;</code>. That is a correct red: it fails for the expected reason.</p>' },
      { id: 'q4', type: 'fill', prompt: 'Michael Feathers\'s term for a place where you can alter a program\'s behaviour without editing in that place. (one word)',
        answer: 'seam', accept: ['Seam', 'a seam', 'object seam'],
        explain: '<p>A seam. In Java a constructor parameter of an interface type is the classic object seam: tests pass a double, production passes the real thing.</p>' },
      { id: 'q5', type: 'scenario', stem: '<p>A test of <code>Billing.tomorrow()</code> passes every day in CI, except on the last day of each month, when it throws <code>DateTimeException</code>. The code uses <code>LocalDate.now()</code>.</p>',
        prompt: 'What is the best fix?',
        choices: ['Inject a Clock, test with Clock.fixed on the month-end dates, and fix the date arithmetic', 'Rerun the test automatically when it fails', 'Disable the test on the last day of the month', 'Mock LocalDate.now() with mockStatic in every test'], answer: 0,
        explain: '<p>The test exposed a real bug (<code>withDayOfMonth(day + 1)</code> gives 32 on the 31st). A fixed clock makes the edge dates repeatable, and <code>plusDays(1)</code> fixes the code. Reruns and skips hide the bug; <code>mockStatic</code> breaks other static calls such as <code>LocalDate.of</code>.</p>' },
      { id: 'q6', type: 'mcq', prompt: 'With <code>Clock.fixed(Instant.parse("2026-12-04T23:30:00Z"), ZoneId.of("Asia/Kolkata"))</code>, what does <code>isWeekendPromo()</code> return?',
        choices: ['true: it is already Saturday 05:00 there', 'false: it is Friday in UTC', 'It depends on the JVM default zone', 'It throws, because a fixed clock has no zone'], answer: 0,
        explain: '<p><code>LocalDate.now(clock)</code> uses the clock\'s zone. 23:30Z plus 5:30 is 05:00 on Saturday 5 December, so the result is true; with <code>ZoneOffset.UTC</code> it was false. Pin the zone in tests.</p>' },
      { id: 'q7', type: 'mcq', prompt: 'Which description fits the mockist (London) style?',
        choices: ['Outside-in, mocking collaborators and verifying interactions', 'Middle-out, using real objects and checking state', 'Testing only through the UI', 'Writing tests after the code is finished'], answer: 0,
        explain: '<p>Fowler: mockists use a mock for any collaborator with interesting behaviour and work outside-in, turning each expectation into the next test. Classicists prefer real objects and state checks, and often work middle-out from the domain.</p>' },
      { id: 'q8', type: 'tf', prompt: 'If a newly written test passes immediately, TDD says you must delete it.', answer: false,
        explain: '<p>False. It may document an important case, such as 50.01 in our example. Check that it can fail, then keep it if it adds information.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'Canon TDD (Beck, 2023): the five steps', back: 'Test list → one failing test → make it (and all earlier tests) pass → optionally refactor → repeat until the list is empty.' },
      { id: 'f2', front: 'The three rules of TDD (Robert C. Martin)', back: 'No production code except to pass a failing test; no more test than is enough to fail (a compile error counts); no more code than is enough to pass.' },
      { id: 'f3', front: 'Most common way to get TDD wrong (Fowler)', back: 'Neglecting the refactor step, which leaves a messy pile of code fragments (though at least they are tested).' },
      { id: 'f4', front: 'Seam (Feathers)', back: 'A place where you can alter behaviour without editing in that place. In Java: an interface-typed constructor parameter (object seam).' },
      { id: 'f5', front: 'Testability levers', back: 'Inject Clock, random sources and ID suppliers; avoid new inside logic; keep pure functions pure; avoid hidden singletons and static calls.' },
      { id: 'f6', front: 'Clock.fixed(instant, zone)', back: 'A Clock that always returns the same instant in the given zone. Pin the zone too: the same instant can be Friday in UTC and Saturday in Asia/Kolkata.' },
      { id: 'f7', front: 'Classicist vs mockist', back: 'Classicist (Detroit): real objects, state checks, middle-out. Mockist (London): mocks, interaction checks, outside-in.' },
      { id: 'f8', front: 'Beck\'s listed TDD mistakes', back: 'Converting the whole list into tests at once; tests without assertions; deleting assertions; copying computed values into expectations; refactoring during green; abstracting too soon.' },
      { id: 'f9', front: 'Why constructor injection helps tests', back: 'The test builds the object with doubles directly; nothing is hidden, nothing needs @InjectMocks, and a missing dependency is a compile error.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>TDD the shipping rule further.</strong> Product says: orders below 50.00 pay 4.99, orders of 50.00 or more ship free, and <em>express</em> shipping always costs 9.99 extra. Write the test list, then the order in which you would turn it into tests, and the code after each green step.</p>',
        hint: '<p>Keep the existing tests green. Add express as a parameter or a second method, and write its tests first.</p>',
        solution: '<p>Test list: express below threshold = 4.99 + 9.99 = 14.98; express at 50.00 = 0.00 + 9.99 = 9.99; standard cases unchanged (49.99 → 4.99, 50.00 → 0.00, 50.01 → 0.00). Ask how a null or negative total should be handled.</p><p>Order: (1) express at 49.99 → 14.98 (red: no method; green: <code>fee(total, Speed.EXPRESS)</code> returns <code>fee(total).add(EXPRESS_SURCHARGE)</code>); (2) express at 50.00 → 9.99 (already green: it confirms the composition); (3) refactor: make the old <code>fee(total)</code> delegate to <code>fee(total, STANDARD)</code>, with all tests green. Compare money with <code>compareTo</code>, or keep every value at scale 2.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Make <code>isWeekendPromo</code> testable.</strong> Starting from <code>PromoUntestable</code> (it calls <code>LocalDate.now()</code>), introduce a seam, write tests for Saturday, Sunday and Monday, and add one test that would have failed on a machine in a different time zone.</p>',
        solution: '<pre><code class="language-java">public Promo(Clock clock) { this.clock = clock; }\n...\nstatic Clock at(String instant, ZoneId zone) { return Clock.fixed(Instant.parse(instant), zone); }\n@Test void saturday() { assertTrue(new Promo(at("2026-12-05T10:00:00Z", ZoneOffset.UTC)).isWeekendPromo()); }\n@Test void sunday()   { assertTrue(new Promo(at("2026-12-06T10:00:00Z", ZoneOffset.UTC)).isWeekendPromo()); }\n@Test void monday()   { assertFalse(new Promo(at("2026-12-07T10:00:00Z", ZoneOffset.UTC)).isWeekendPromo()); }\n@Test void zoneMatters() {\n    Instant lateFriday = Instant.parse("2026-12-04T23:30:00Z");\n    assertFalse(new Promo(Clock.fixed(lateFriday, ZoneOffset.UTC)).isWeekendPromo());\n    assertTrue(new Promo(Clock.fixed(lateFriday, ZoneId.of("Asia/Kolkata"))).isWeekendPromo());\n}</code></pre><p>2026-12-05 is a Saturday and 2026-12-07 a Monday (checked with <code>LocalDate.getDayOfWeek()</code> on JDK 25). In production, wire <code>Clock.systemDefaultZone()</code>, or better, the zone the promotion is defined in.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'JUnit_Mockito_29Dec25.pdf', pages: '6', note: '@InjectMocks constructor/setter/field injection; contrasted with plain constructor injection' },
      { kind: 'pdf', file: 'Spring_29Dec25.pdf', pages: '3', note: 'field injection "makes unit testing harder"' },
      { kind: 'web', title: 'Canon TDD (Kent Beck, 2023)', publisher: 'Software Design: Tidy First? (Substack)', url: 'https://tidyfirst.substack.com/p/canon-tdd', retrieved: '2026-12-08' },
      { kind: 'web', title: 'TestDrivenDevelopment (bliki, revised 2023)', publisher: 'Martin Fowler', url: 'https://martinfowler.com/bliki/TestDrivenDevelopment.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Mocks Aren\'t Stubs: classical and mockist testing', publisher: 'Martin Fowler', url: 'https://martinfowler.com/articles/mocksArentStubs.html', retrieved: '2026-12-08' },
      { kind: 'note', title: 'Robert C. Martin, "The Three Rules of TDD"', note: 'http://butunclebob.com/ArticleS.UncleBob.TheThreeRulesOfTdd (the site has no HTTPS), retrieved 2026-12-08.' },
      { kind: 'web', title: 'Seams (Michael Feathers, excerpt of Working Effectively with Legacy Code)', publisher: 'InformIT', url: 'https://www.informit.com/articles/article.aspx?p=359417&seqNum=2', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Clock (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/Clock.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Software Engineering at Google, ch. 13 Test Doubles (testable code, classical testing)', publisher: 'Abseil / O\'Reilly (free online edition)', url: 'https://abseil.io/resources/swe-book/html/ch13.html', retrieved: '2026-12-08' },
      { kind: 'note', title: 'Verified by running', note: 'Cycle-1 compile error (javac 25), cycle-2 red and the > off-by-one red, the green and refactored Shipping versions, the BigDecimal scale trap, Promo with fixed clocks (UTC and Asia/Kolkata), the month-end and leap-year DateTimeExceptions, and PriceConverter with a stub rate: JUnit 6.1.3 / Surefire 3.6.1 on Eclipse Temurin 25.0.5.1, 2026-12-08.' }
    ]
  });
})();
