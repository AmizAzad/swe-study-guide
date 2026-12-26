/* Lesson 8.2 — JUnit 6: lifecycle, assertions, parameterized & nested tests, tags with Surefire, extensions.
   Facts: JUnit 6.0.0 release notes and the JUnit 6.1.3 User Guide (lifecycle, timeouts, tags, migration, extension order);
   Maven Surefire 3.6.1 "Using JUnit Platform"; Maven Central metadata (2026-12-08: junit-bom 6.2.0-M1 is the newest milestone,
   6.1.3 the newest GA; surefire 3.6.1). Every log, message and test count below comes from a Maven project run with
   JUnit 6.1.3, Mockito 5.25.0 and Surefire 3.6.1 on Temurin 25.0.5.1 (2026-12-08). */
(function () {
  'use strict';
  // Renders a log with the lines in `hi` marked by an arrow.
  function log(lines, hi) {
    return '<pre><code class="language-bash">' + lines.map(function (l, i) { return (hi.indexOf(i) >= 0 ? '▶ ' : '  ') + l; }).join('\n') + '</code></pre>';
  }
  var PM = [
    '@BeforeAll (static)',
    'constructor        → instance #1',
    '@BeforeEach',
    'test1 on instance #1',
    '@AfterEach',
    'constructor        → instance #2',
    '@BeforeEach',
    'test2 on instance #2',
    '@AfterEach',
    'constructor        → instance #3',
    '  Inner constructor (outer = instance #3)',
    '@BeforeEach',
    '  Inner @BeforeEach',
    '  Inner test3',
    '  Inner @AfterEach',
    '@AfterEach',
    '@AfterAll (static)'
  ];
  var PC = ['constructor', '@BeforeAll (non-static is allowed)', '@BeforeEach', 'test1 counter=1', '@AfterEach', '@BeforeEach', 'test2 counter=2', '@AfterEach', '@AfterAll'];
  var EXT = ['ext beforeAll', '@BeforeAll', 'constructor: @Mock field is null', 'ext beforeEach', '@BeforeEach: @Mock field is set', 'ext beforeTestExecution',
    'test, injected clock = 2026-12-05T10:00:00Z', 'ext afterTestExecution, failed=false', '@AfterEach', 'ext afterEach', '@AfterAll', 'ext afterAll'];

  LP.registerLesson({
    id: '8.2',
    title: 'JUnit 6',
    objectives: [
      'Set up JUnit 6 with Maven the current way (BOM, <code>junit-jupiter</code>, Surefire 3.x).',
      'Predict the lifecycle order under PER_METHOD and PER_CLASS, including <code>@Nested</code> classes and extensions.',
      'Use the assertions that matter: <code>assertThrows</code>, <code>assertAll</code>, timeouts, and the message-last convention.',
      'Write parameterized tests with a suitable argument source.',
      'Filter tests by tag in Maven Surefire with <code>groups</code>/<code>excludedGroups</code> and tag expressions.',
      'Migrate JUnit 4 annotations and rules to Jupiter annotations and extensions.'
    ],
    sections: [
      {
        id: 'setup',
        title: 'JUnit 6 in one page',
        html: `
<p>JUnit has three parts. The <dfn data-g="junit-platform">JUnit Platform</dfn> launches tests for IDEs and build tools. <strong>Jupiter</strong> is the engine and API you write tests with (<code>@Test</code>, <code>Assertions</code>).
<strong>Vintage</strong> is an engine that runs old JUnit 3 and 4 tests on the Platform. The notes describe this split correctly. What they miss is the version: <strong>JUnit 6.0.0</strong> came out on 2025-09-30, and the latest release is <strong>6.1.3</strong> (a 6.2.0 milestone also exists).</p>
<p>What changed in 6.0, from its release notes:</p>
<ul>
<li>Java 17 is the minimum, and Kotlin 2.2.</li>
<li>Platform, Jupiter and Vintage now share <strong>one version number</strong>. In JUnit 5 the Platform was numbered 1.x while Jupiter was 5.x.</li>
<li>The Vintage engine is <strong>deprecated</strong>. JUnit 4 tests still run through it for now, but plan to migrate.</li>
<li>Maven Surefire and Failsafe versions below 3.0.0 are no longer supported.</li>
<li><code>@CsvSource</code> and <code>@CsvFileSource</code> now parse with the FastCSV library, which is stricter. Deprecated APIs such as <code>MethodOrderer.Alphanumeric</code> were removed; the 6.1.3 jar no longer contains it.</li>
</ul>
<p>The simplest Maven setup imports the JUnit <dfn data-g="maven-bom">BOM</dfn> and the <code>junit-jupiter</code> aggregator, which brings in the API, the params module and the engine.
The notes list <code>junit-jupiter-api</code>, <code>-engine</code> and <code>-params</code> separately. That works, but you then have to keep three versions in step.</p>
<pre><code class="language-xml">&lt;dependencyManagement&gt;&lt;dependencies&gt;
  &lt;dependency&gt;
    &lt;groupId&gt;org.junit&lt;/groupId&gt;&lt;artifactId&gt;junit-bom&lt;/artifactId&gt;
    &lt;version&gt;6.1.3&lt;/version&gt;&lt;type&gt;pom&lt;/type&gt;&lt;scope&gt;import&lt;/scope&gt;
  &lt;/dependency&gt;
&lt;/dependencies&gt;&lt;/dependencyManagement&gt;
&lt;dependencies&gt;
  &lt;dependency&gt;
    &lt;groupId&gt;org.junit.jupiter&lt;/groupId&gt;&lt;artifactId&gt;junit-jupiter&lt;/artifactId&gt;&lt;scope&gt;test&lt;/scope&gt;
  &lt;/dependency&gt;
&lt;/dependencies&gt;
&lt;!-- build/plugins: maven-surefire-plugin 3.6.1 (since 3.6.0 every test runs through the JUnit Platform) --&gt;</code></pre>
<p>In Spring Boot you get the same through <code>spring-boot-starter-test</code>: Boot 4.2 manages JUnit 6.1.3. Jupiter test classes and methods don't need to be <code>public</code>.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: JUnit 4 → Jupiter (JUnit 5 and 6)</span>
<div class="table-scroll"><table><thead><tr><th scope="col">JUnit 4</th><th scope="col">Jupiter</th></tr></thead><tbody>
<tr><td><code>@Before</code> / <code>@After</code></td><td><code>@BeforeEach</code> / <code>@AfterEach</code></td></tr>
<tr><td><code>@BeforeClass</code> / <code>@AfterClass</code></td><td><code>@BeforeAll</code> / <code>@AfterAll</code></td></tr>
<tr><td><code>@Ignore</code></td><td><code>@Disabled</code></td></tr>
<tr><td><code>@Category</code></td><td><code>@Tag</code></td></tr>
<tr><td><code>@RunWith</code>, <code>@Rule</code>, <code>@ClassRule</code></td><td><code>@ExtendWith</code> and extensions</td></tr>
<tr><td><code>@RunWith(Enclosed.class)</code></td><td><code>@Nested</code></td></tr>
<tr><td><code>@RunWith(Parameterized.class)</code></td><td><code>@ParameterizedTest</code>, or <code>@ParameterizedClass</code> for a whole class</td></tr>
<tr><td><code>@Test(expected = X.class)</code>, <code>ExpectedException</code></td><td><code>assertThrows(X.class, ...)</code></td></tr>
<tr><td><code>@Test(timeout = 2000)</code> (milliseconds)</td><td><code>@Timeout(2)</code> (seconds by default) or <code>assertTimeout</code></td></tr>
<tr><td><code>Assert.assertEquals("msg", expected, actual)</code></td><td><code>Assertions.assertEquals(expected, actual, "msg")</code>: the message moves to the <strong>last</strong> parameter</td></tr>
</tbody></table></div>
<p>The notes say JUnit 4's timeout is "not supported in JUnit 5". Only the <em>attribute</em> on <code>@Test</code> is gone. <code>@Timeout</code> replaces it, together with <code>assertTimeout</code>, <code>assertTimeoutPreemptively</code> and global defaults (<code>junit.jupiter.execution.timeout.*</code>). (Also, "@eEsted" in the notes is <code>@Nested</code>.)</p></aside>`
      },
      {
        id: 'lifecycle',
        title: 'The lifecycle: who runs when, on which instance',
        html: `
<p>By default JUnit creates a <strong>new instance of the test class for every test method</strong>. This is the PER_METHOD <dfn data-g="test-instance-lifecycle">test instance lifecycle</dfn>. It keeps tests independent: a field changed by one test cannot leak into the next.
The cost is that <code>@BeforeAll</code> and <code>@AfterAll</code> must be <code>static</code>, because they run when no instance exists.</p>
<p><code>@TestInstance(Lifecycle.PER_CLASS)</code> switches to one instance for all the tests in the class. <code>@BeforeAll</code> may then be an ordinary instance method, which helps for expensive shared setup and for Kotlin. The price is that fields are shared between tests, so you must reset them yourself.</p>
<div class="callout"><span class="callout-title">Worked example: printing the order</span>
<p>A class with <code>test1</code>, <code>test2</code> and a <code>@Nested class Inner</code> with <code>test3</code>. Each lifecycle method prints a line. Running it with Surefire 3.6.1 on JDK 25 printed the log in the stepper below.
The identity hash codes showed three different outer instances (we relabelled them #1–#3). <code>@TestMethodOrder(MethodName.class)</code> fixed the method order; without it, JUnit's default order is deterministic but intentionally not obvious.</p>
<ul>
<li>Each test, including the nested one, gets a <strong>fresh outer instance</strong>.</li>
<li>For a nested test, the outer <code>@BeforeEach</code> runs before the inner one, and the inner <code>@AfterEach</code> runs before the outer one. The inner class can see the outer instance's fields.</li>
<li>Under PER_CLASS a counter field went 1 then 2 across two tests: the state is shared.</li>
</ul></div>
<p>Step through it, and look at the last frame: it shows where extensions, including Mockito's, slot in.</p>`,
        widget: {
          type: 'stepper',
          title: 'JUnit 6 lifecycle, as printed on JDK 25',
          steps: [
            { title: '1. Before any instance exists', html: log(PM, [0]), caption: '<p><code>@BeforeAll</code> runs once, before the class has any instance, so under the default PER_METHOD lifecycle it must be <code>static</code>.</p>' },
            { title: '2. test1 gets its own instance', html: log(PM, [1, 2, 3, 4]), caption: '<p>Constructor, then <code>@BeforeEach</code>, the test, and <code>@AfterEach</code>. Any field values set here die with instance #1.</p>' },
            { title: '3. test2 gets a new instance', html: log(PM, [5, 6, 7, 8]), caption: '<p>A different identity hash: instance #2. This is why tests cannot see each other\'s fields, and why test order should never matter.</p>' },
            { title: '4. A @Nested test', html: log(PM, [9, 10, 11, 12, 13, 14, 15]), caption: '<p>A new outer instance (#3) and an inner instance that belongs to it. The outer <code>@BeforeEach</code> wraps the inner one like layers of an onion; the <code>@AfterEach</code> methods unwind in reverse.</p>' },
            { title: '5. After all tests', html: log(PM, [16]), caption: '<p><code>@AfterAll</code> runs once at the end, also <code>static</code> under PER_METHOD. Use it to release class-wide resources.</p>' },
            { title: '6. PER_CLASS: one instance, shared state', html: log(PC, [0, 1, 3, 6]), caption: '<p>With <code>@TestInstance(PER_CLASS)</code> the constructor runs once and <code>@BeforeAll</code> is a normal instance method. The <code>counter</code> field reached 2: state leaks between tests unless you reset it in <code>@BeforeEach</code>.</p>' },
            { title: '7. Where extensions run', html: log(EXT, [0, 2, 3, 4, 5, 9, 11]), caption: '<p>A logging extension plus <code>MockitoExtension</code>. Extension <code>beforeEach</code> callbacks run <em>before</em> your <code>@BeforeEach</code> methods, and <code>afterEach</code> callbacks after your <code>@AfterEach</code>. So <code>@Mock</code> fields are null in the constructor but ready in <code>@BeforeEach</code>. <code>beforeTestExecution</code> runs right before the test body. A <code>ParameterResolver</code> supplied the <code>Clock</code> parameter.</p>' }
          ]
        }
      },
      {
        id: 'assertions',
        title: 'Assertions that earn their keep',
        html: `
<p>All the assertions are static methods of <code>org.junit.jupiter.api.Assertions</code>. The notes list the basic ones (<code>assertEquals</code>, <code>assertSame</code>, <code>assertNull</code>, <code>assertTrue</code>, <code>assertIterableEquals</code>…). These are the ones people misuse, each with output from a real run:</p>
<pre><code class="language-java">// 1. assertThrows returns the exception, so you can check it
NumberFormatException ex = assertThrows(NumberFormatException.class, () -&gt; Integer.parseInt("12x"));
assertEquals("For input string: \\"12x\\"", ex.getMessage());

// 2. assertThrows accepts subtypes; assertThrowsExactly does not
assertThrows(RuntimeException.class, () -&gt; List.of(1).add(2));        // passes: UnsupportedOperationException
assertThrowsExactly(RuntimeException.class, () -&gt; List.of(1).add(2)); // fails: "Unexpected exception type thrown,
                                                                      //  expected: &lt;java.lang.RuntimeException&gt; but was: &lt;java.lang.UnsupportedOperationException&gt;"
// 3. The message is the LAST parameter
assertEquals(4, 2 + 1, "sum of 2 and 1");   // "sum of 2 and 1 ==&gt; expected: &lt;4&gt; but was: &lt;3&gt;"

// 4. assertAll runs every check and reports all failures together
assertAll("order",
    () -&gt; assertEquals("PAID", order.status(), "status"),
    () -&gt; assertNotNull(order.paidAt(), "paidAt"));
// MultipleFailuresError: order (2 failures)
//   status ==&gt; expected: &lt;PAID&gt; but was: &lt;NEW&gt;
//   paidAt ==&gt; expected: not &lt;null&gt;</code></pre>
<p><strong>Timeouts.</strong> <code>@Timeout(1)</code> on a test that sleeps 1.5 s failed with <code>defaultUnitIsSeconds() timed out after 1 second</code>: the default unit is seconds. <code>@Timeout(value = 200, unit = MILLISECONDS)</code> gave <code>timed out after 200 milliseconds</code>.
For a block of code inside a test there are two assertions, and they behave differently:</p>
<ul>
<li><code>assertTimeout(ofMillis(100), () -&gt; sleep(300))</code> lets the code <strong>finish</strong>, then fails: <code>execution exceeded timeout of 100 ms by 224 ms</code> (it returned after about 331 ms).</li>
<li><code>assertTimeoutPreemptively(ofMillis(100), () -&gt; sleep(3000))</code> <strong>abandons</strong> the code after 100 ms: <code>execution timed out after 100 ms</code> (returned after about 129 ms). The code runs on a different thread, so anything that depends on the current thread, such as a <code>ThreadLocal</code> or a transaction, will not behave as usual.</li>
</ul>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: comparing BigDecimal with assertEquals</span>
<p><code>BigDecimal.equals</code> compares the scale too, so <code>assertEquals(BigDecimal.ZERO, new BigDecimal("0.00"))</code> fails with <code>expected: &lt;0&gt; but was: &lt;0.00&gt;</code>, even though <code>compareTo</code> returns 0.
Write the expected value with the scale you mean (<code>new BigDecimal("0.00")</code>), or compare with <code>compareTo</code>.</p></aside>`
      },
      {
        id: 'parameterized',
        title: 'Parameterized and nested tests',
        html: `
<p>A <dfn data-g="parameterized-test">parameterized test</dfn> runs one method several times with different arguments. Annotate it with <code>@ParameterizedTest</code> (from <code>junit-jupiter-params</code>, included in the aggregator) and give it a source:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Source</th><th scope="col">Supplies</th></tr></thead><tbody>
<tr><td><code>@ValueSource(ints = {1, 2})</code></td><td>One literal argument per run</td></tr>
<tr><td><code>@NullSource</code>, <code>@EmptySource</code>, <code>@NullAndEmptySource</code></td><td><code>null</code> and/or an empty string or collection</td></tr>
<tr><td><code>@EnumSource(value = DayOfWeek.class, names = {"SATURDAY", "SUNDAY"})</code></td><td>Enum constants, all or a filtered set</td></tr>
<tr><td><code>@CsvSource</code>, <code>@CsvFileSource</code></td><td>Rows of several arguments, inline or from a file</td></tr>
<tr><td><code>@MethodSource</code>, <code>@FieldSource</code></td><td>Arguments from a static factory method or field</td></tr>
<tr><td><code>@ArgumentsSource</code></td><td>Your own <code>ArgumentsProvider</code></td></tr>
</tbody></table></div>
<div class="callout"><span class="callout-title">Worked example: boundary tests for free shipping</span>
<p>The rule: orders of 50.00 or more ship free, smaller orders pay 4.99 (built test-first in lesson 8.5). The interesting values sit around the boundary:</p>
<pre><code class="language-java">@ParameterizedTest(name = "total {0} -&gt; fee {1}")
@CsvSource({ "0.01, 4.99", "49.99, 4.99", "50.00, 0.00", "50.01, 0.00" })
void shippingFee(BigDecimal total, BigDecimal fee) {
    assertEquals(fee, Shipping.fee(total));
}</code></pre>
<p>JUnit converts each CSV string to <code>BigDecimal</code>. All four runs passed on JDK 25. Note that <code>"0.00"</code> converts to a <code>BigDecimal</code> with scale 2, matching the code's <code>FREE</code> constant. Combining <code>@NullAndEmptySource</code> with <code>@ValueSource(strings = {" ", "\\t"})</code> gave four runs: null, empty, space and tab.</p></div>
<p><strong><code>@Nested</code></strong> groups related tests in inner (non-static) classes, often with <code>@DisplayName</code>, for example <code>class WhenOrderIsPaid</code> with its own <code>@BeforeEach</code>. Each nested class can add setup on top of the outer class's. Since 6.0, a nested class inherits <code>@TestMethodOrder</code> from its enclosing class.</p>`
      },
      {
        id: 'tags',
        title: 'Tags and Maven Surefire',
        html: `
<p><code>@Tag("fast")</code> labels a test class or method so you can choose which tests to run. A class tag applies to every method, and a method can carry several tags. The selection is a <dfn data-g="tag-expression">tag expression</dfn>: tag names combined with <code>!</code>, <code>&amp;</code>, <code>|</code> and parentheses, plus the special expressions <code>any()</code> and <code>none()</code>.</p>
<p>In Maven Surefire the parameters are <strong><code>groups</code></strong> (include) and <strong><code>excludedGroups</code></strong> (exclude), set in the POM or on the command line as <code>-Dgroups=...</code>. To check, we ran 8 tests: t1 <code>fast</code>, t2 <code>fast, critical</code>, t3 <code>slow</code>, t4 <code>slow, database</code>, t5 <code>integration</code>, t6 <code>integration, slow</code>, and t7–t8 untagged.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Command (Surefire 3.6.1)</th><th scope="col">Tests run</th></tr></thead><tbody>
<tr><td>notes' POM: <code>&lt;includeTags&gt;fast, critical&lt;/includeTags&gt;</code></td><td><strong>all 8</strong>, plus <code>[WARNING] Parameter 'includeTags' is unknown</code></td></tr>
<tr><td><code>mvn test -DincludeTags=fast</code> (notes)</td><td><strong>all 8</strong>, no warning at all</td></tr>
<tr><td><code>mvn test -DexcludeTags=slow,database</code> (notes)</td><td><strong>all 8</strong>, no warning</td></tr>
<tr><td><code>mvn test -Dgroups=fast</code></td><td>t1, t2</td></tr>
<tr><td><code>mvn test "-Dgroups=fast &amp; !critical"</code></td><td>t1</td></tr>
<tr><td><code>mvn test "-Dgroups=fast | integration"</code></td><td>t1, t2, t5, t6</td></tr>
<tr><td><code>mvn test "-Dgroups=integration &amp; !slow"</code></td><td>t5</td></tr>
<tr><td><code>mvn test -DexcludedGroups=slow</code></td><td>t1, t2, t5, t7, t8</td></tr>
<tr><td><code>mvn test "-Dgroups=none()"</code></td><td>t7, t8 (the untagged ones)</td></tr>
</tbody></table></div>
<p>The silent version is the dangerous one: a CI job meant to run only fast tests runs everything, takes longer, and nobody notices for weeks. Quote expressions on the command line, because <code>&amp;</code>, <code>|</code> and <code>!</code> mean something to the shell.</p>`,
        widget: {
          type: 'codecompare',
          title: 'Tag filtering in the notes (JUnit pp. 2–3)',
          intro: '<p>The notes configure Surefire to run only <code>fast</code> and <code>critical</code> tests, and give command-line overrides. We ran this exact configuration against the 8 tagged tests above. What runs?</p>',
          lang: 'xml',
          buggy:
'<plugin>\n' +
'    <groupId>org.apache.maven.plugins</groupId>\n' +
'    <artifactId>maven-surefire-plugin</artifactId>\n' +
'    <version>3.2.3</version>\n' +
'    <configuration>\n' +
'        <includeTags>fast, critical</includeTags>\n' +
'    </configuration>\n' +
'</plugin>\n' +
'\n' +
'<!-- command-line overrides from the notes -->\n' +
'mvn test -DincludeTags=fast\n' +
'mvn test -DexcludeTags=slow,database\n' +
'mvn test -DincludeTags=integration -DexcludeTags=disabled\n',
          bugs: [
            { lines: [6], text: '<strong>Not a Surefire parameter.</strong> Surefire 3.6.1 printed <code>Parameter \'includeTags\' is unknown for plugin \'maven-surefire-plugin:3.6.1:test\'</code> and then ran <strong>all 8</strong> tests. The include list is <code>&lt;groups&gt;</code>. <span class="uncertain">The names <code>includeTags</code>/<code>excludeTags</code> seem to come from JUnit\'s own Surefire provider, discontinued years ago; we found that only in a search snippet.</span>' },
            { lines: [11, 12, 13], text: '<strong>Silently ignored.</strong> Unknown <code>-D</code> properties are just system properties, so Maven gives no warning at all. Each of these ran all 8 tests. Use <code>-Dgroups=</code> and <code>-DexcludedGroups=</code>, which also accept expressions such as <code>"integration &amp; !disabled"</code>.' },
            { lines: [4], text: '<strong>Outdated version.</strong> 3.2.3 dates from December 2023. JUnit 6 needs Surefire 3.0.0 or later; the current release is 3.6.1, in which every test runs through the JUnit Platform provider.' }
          ],
          fixed:
'<plugin>\n' +
'    <groupId>org.apache.maven.plugins</groupId>\n' +
'    <artifactId>maven-surefire-plugin</artifactId>\n' +
'    <version>3.6.1</version>\n' +
'    <configuration>\n' +
'        <!-- default when nothing is passed on the command line -->\n' +
'        <groups>${test.groups}</groups>\n' +
'    </configuration>\n' +
'</plugin>\n' +
'<!-- in <properties>: <test.groups>fast | critical</test.groups> -->\n' +
'\n' +
'mvn test -Dtest.groups=fast\n' +
'mvn test "-Dtest.groups=any()" "-DexcludedGroups=slow | database"\n' +
'mvn test "-Dtest.groups=integration & !disabled"\n',
          fixedNote: '<p>With <code>&lt;groups&gt;fast | critical&lt;/groups&gt;</code> in the POM, exactly t1 and t2 ran. A value written directly in the POM <em>wins</em> over <code>-Dgroups</code> on the command line, which is why the fix routes it through a property you can override.</p>'
        }
      },
      {
        id: 'extensions',
        title: 'Extensions: how JUnit is customised',
        html: `
<p>JUnit 4 had runners (only one per class) and rules. Jupiter replaces both with <dfn data-g="junit-extension">extensions</dfn>, registered with <code>@ExtendWith</code>. A class can have several, and they compose.
An extension implements one or more callback interfaces: <code>BeforeAllCallback</code>, <code>BeforeEachCallback</code>, <code>BeforeTestExecutionCallback</code>, the matching <code>After…</code> ones, <code>ParameterResolver</code>, <code>TestExecutionExceptionHandler</code> and more.</p>
<pre><code class="language-java">public class FixedClockExtension implements ParameterResolver {
    public boolean supportsParameter(ParameterContext p, ExtensionContext e) {
        return p.getParameter().getType() == Clock.class;
    }
    public Object resolveParameter(ParameterContext p, ExtensionContext e) {
        return Clock.fixed(Instant.parse("2026-12-05T10:00:00Z"), ZoneOffset.UTC);
    }
}

@ExtendWith(FixedClockExtension.class)
class PromoTest {
    @Test void saturdayIsPromo(Clock clock) { assertTrue(new Promo(clock).isWeekendPromo()); }
}</code></pre>
<p>Well-known extensions: <code>MockitoExtension</code> (creates <code>@Mock</code> fields, then checks for unused stubs after each test, lesson 8.3), <code>SpringExtension</code> (loads the application context, lesson 14.8), and Testcontainers' extension.
JUnit also ships built-in extensions, such as <code>@TempDir</code>, which hands a test a temporary directory as a <code>Path</code> or <code>File</code>.</p>
<details class="deeper"><summary>🔬 Go deeper: ordering, state, and parameterized classes</summary><div>
<p><strong>Order.</strong> The User Guide's "relative execution order" diagram matches what we printed. Extension <code>before</code> callbacks wrap user <code>@BeforeEach</code> methods, and <code>after</code> callbacks run after user <code>@AfterEach</code> methods. Several extensions registered in one <code>@ExtendWith</code> run their before callbacks in declaration order and their after callbacks in reverse.</p>
<p><strong>State.</strong> When an extension needs to remember something between callbacks (a start time, a resource), the User Guide points to the <code>ExtensionContext</code> <code>Store</code>. Stores are hierarchical and scoped to their context, which is safer than fields on the extension object.</p>
<p><strong><code>@ParameterizedClass</code></strong> (experimental in 6.x) runs every test of a class once per argument set. The migration guide suggests it as the replacement for JUnit 4's <code>@RunWith(Parameterized.class)</code>.</p>
</div></details>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes, collected</span><ul>
<li><code>includeTags</code>/<code>excludeTags</code> in a Surefire configuration: every test runs (notes pp. 2–3).</li>
<li>Believing JUnit 5 and 6 have no timeouts (notes p.1). Use <code>@Timeout</code>, which counts <strong>seconds</strong> by default, not milliseconds as in JUnit 4.</li>
<li>Putting the assertion message first, JUnit 4 style. With <code>int</code> arguments it does not compile. With strings it compiles and silently treats the message as the expected value: <code>assertEquals("status should be PAID", expected, actual)</code> failed with <code>PAID ==&gt; expected: &lt;status should be PAID&gt; but was: &lt;PAID&gt;</code>.</li>
<li>Non-static <code>@BeforeAll</code> without <code>PER_CLASS</code>. JUnit 6.1.3 reported <code>@BeforeAll method ... must be static unless the test class is annotated with @TestInstance(Lifecycle.PER_CLASS)</code> as a discovery error, and the whole Maven run failed with <code>Tests run: 0</code>, even though that class was excluded by its tag.</li>
<li>Relying on test order or on fields set by another test.</li>
<li>Declaring <code>-api</code>, <code>-engine</code> and <code>-params</code> with different versions instead of using the BOM (notes p.1).</li>
</ul></aside>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"How do you run only fast tests in CI and everything nightly?" Tag the tests, and use Surefire <code>groups</code>/<code>excludedGroups</code> through a property (for example <code>-Dtest.groups=fast</code> on every push and <code>any()</code> nightly). Many teams also split by plugin: Surefire runs unit tests in the <code>test</code> phase, and the Failsafe plugin runs integration tests in the <code>integration-test</code> and <code>verify</code> phases. Mention verifying the filter by checking the test count.</li>
<li>"PER_METHOD vs PER_CLASS?" Isolation versus shared expensive setup. Explain why <code>@BeforeAll</code> must be static by default.</li>
<li>"How did JUnit 5 replace runners and rules?" With the extension model: several extensions per class, lifecycle callbacks and parameter resolution.</li></ul></aside>`
      }
    ],
    takeaways: [
      'JUnit 6 (6.0.0 GA 2025-09-30; latest 6.1.3): Java 17+, one version for Platform/Jupiter/Vintage, Vintage deprecated, Surefire 3.0.0+. Use the BOM and <code>junit-jupiter</code>.',
      'PER_METHOD (default): a fresh instance per test, so <code>@BeforeAll</code>/<code>@AfterAll</code> are static. PER_CLASS: one instance, non-static <code>@BeforeAll</code>, shared fields.',
      'Extension <code>beforeEach</code> callbacks run before your <code>@BeforeEach</code>, which is why <code>@Mock</code> fields are ready there but null in the constructor.',
      '<code>assertThrows</code> returns the exception; <code>assertAll</code> reports every failure; the message is the last parameter; <code>@Timeout</code> defaults to seconds.',
      'Surefire filters tags with <code>groups</code>/<code>excludedGroups</code> and tag expressions. <code>includeTags</code> is ignored and every test runs.',
      'Parameterized tests with <code>@CsvSource</code> or <code>@MethodSource</code> are the natural way to test boundaries.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'Under the default lifecycle, a class has <code>@BeforeAll</code>, <code>@BeforeEach</code> and two tests. In what order does JUnit start?',
        choices: ['@BeforeAll → constructor → @BeforeEach → test1 → @AfterEach → constructor → @BeforeEach → test2 …', 'constructor → @BeforeAll → @BeforeEach → test1 → @BeforeEach → test2 …', '@BeforeAll → constructor → @BeforeEach → test1 → test2 → @AfterEach …', 'constructor → @BeforeEach → @BeforeAll → test1 …'], answer: 0,
        explain: '<p><code>@BeforeAll</code> runs before any instance exists (so it is static). Each test then gets a new instance, its own <code>@BeforeEach</code> and its own <code>@AfterEach</code>. This is exactly the order printed on JDK 25.</p>' },
      { id: 'q2', type: 'fill', prompt: 'Under PER_METHOD, the outer class has two tests and a <code>@Nested</code> class with one test. How many instances of the <em>outer</em> class are created?',
        answer: '3', accept: ['three'],
        explain: '<p>One per test, including the nested test, which needs an outer instance to belong to. The run showed three different identity hashes.</p>' },
      { id: 'q3', type: 'tf', prompt: 'With <code>@TestInstance(Lifecycle.PER_CLASS)</code>, a <code>@BeforeAll</code> method may be non-static.', answer: true,
        explain: '<p>True. There is one instance for the whole class, so JUnit can call <code>@BeforeAll</code> on it. Remember that fields are then shared between tests.</p>' },
      { id: 'q4', type: 'fill', prompt: 'A test is annotated <code>@Timeout(1)</code> and takes 1.5 s. The failure says it "timed out after 1 ___". Fill in the unit.',
        answer: 'second', accept: ['seconds', 'Second', 's'],
        explain: '<p>The default unit is seconds. JUnit 4\'s <code>@Test(timeout = 2000)</code> was milliseconds, a classic migration trap. Use <code>@Timeout(value = 200, unit = MILLISECONDS)</code> for milliseconds.</p>' },
      { id: 'q5', type: 'mcq', prompt: 'Tests: t1 <code>fast</code>, t2 <code>fast</code>+<code>critical</code>, t3 <code>slow</code>, t7 untagged. Which run with <code>mvn test "-Dgroups=fast &amp; !critical"</code>?',
        choices: ['t1 only', 't1 and t2', 't1 and t7', 't1, t3 and t7'], answer: 0,
        explain: '<p>The expression keeps tests tagged <code>fast</code> that are not also tagged <code>critical</code>. Untagged tests match no tag, so they are excluded. This is what Surefire 3.6.1 ran.</p>' },
      { id: 'q6', type: 'scenario', stem: '<p>You tagged 2 of 8 tests <code>@Tag("fast")</code> and set up CI as the notes describe: <code>&lt;includeTags&gt;fast&lt;/includeTags&gt;</code> in the Surefire configuration. The CI log says <code>Tests run: 8</code>.</p>',
        prompt: 'What is wrong?',
        choices: ['Surefire has no <code>includeTags</code> parameter; use <code>&lt;groups&gt;fast&lt;/groups&gt;</code>', 'Tags only work on methods, not classes', 'JUnit 6 needs the Vintage engine for tags', 'The tag name must be upper case'], answer: 0,
        explain: '<p>Maven warned "Parameter \'includeTags\' is unknown" and ran everything. The Surefire parameters are <code>groups</code> and <code>excludedGroups</code>. Tags work on classes and methods, and are case-sensitive but otherwise free-form.</p>' },
      { id: 'q7', type: 'mcq', prompt: 'A test class uses <code>@ExtendWith(MockitoExtension.class)</code> and an <code>@Mock List&lt;String&gt; list</code> field. Where is <code>list</code> still <code>null</code>?',
        choices: ['In the constructor', 'In a <code>@BeforeEach</code> method', 'In the test method', 'In an <code>@AfterEach</code> method'], answer: 0,
        explain: '<p>Mockito fills <code>@Mock</code> fields in its <code>beforeEach</code> callback, after the instance is constructed and before user <code>@BeforeEach</code> methods. Our run printed "null" in the constructor and "set" in <code>@BeforeEach</code>.</p>' },
      { id: 'q8', type: 'mcq', prompt: 'Which call puts the failure message in the right place in Jupiter?',
        choices: ['<code>assertEquals(4, sum, "sum of 2 and 1")</code>', '<code>assertEquals("sum of 2 and 1", 4, sum)</code>', '<code>assertEquals(4, "sum of 2 and 1", sum)</code>', '<code>Assert.assertEquals(4, sum).withMessage("sum")</code>'], answer: 0,
        explain: '<p>In Jupiter the message is the last parameter: <code>sum of 2 and 1 ==&gt; expected: &lt;4&gt; but was: &lt;3&gt;</code>. JUnit 4 put it first.</p>' },
      { id: 'q9', type: 'tf', prompt: 'JUnit 6 still supports Maven Surefire 2.22.', answer: false,
        explain: '<p>False. The 6.0.0 release notes removed support for Surefire and Failsafe versions below 3.0.0. Use 3.6.1.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'JUnit 6.0.0: four headline changes', back: 'Java 17 baseline; one version for Platform, Jupiter and Vintage; Vintage deprecated; Surefire/Failsafe 3.0.0+ required. (Also FastCSV for @CsvSource.)' },
      { id: 'f2', front: 'Maven setup for JUnit 6', back: 'Import <code>junit-bom</code> 6.1.3 and add <code>junit-jupiter</code> (test scope); Surefire 3.6.1.' },
      { id: 'f3', front: 'PER_METHOD vs PER_CLASS', back: 'PER_METHOD (default): new instance per test, static @BeforeAll/@AfterAll. PER_CLASS: one instance, instance @BeforeAll allowed, shared fields.' },
      { id: 'f4', front: 'JUnit 4 → Jupiter: @Before, @BeforeClass, @Ignore, @Category, @RunWith', back: '@BeforeEach, @BeforeAll, @Disabled, @Tag, @ExtendWith.' },
      { id: 'f5', front: '@Test(expected) and @Test(timeout) in Jupiter?', back: '<code>assertThrows(...)</code> and <code>@Timeout</code> (seconds by default) or <code>assertTimeout</code>.' },
      { id: 'f6', front: 'assertTimeout vs assertTimeoutPreemptively', back: 'assertTimeout waits for the code to finish, then fails. Preemptively abandons it at the limit, running it on another thread (ThreadLocals and transactions differ).' },
      { id: 'f7', front: 'Surefire tag parameters', back: '<code>groups</code> / <code>excludedGroups</code> (or <code>-Dgroups</code>, <code>-DexcludedGroups</code>), with tag expressions using ! &amp; | () any() none().' },
      { id: 'f8', front: 'Parameterized sources', back: '@ValueSource, @NullSource/@EmptySource/@NullAndEmptySource, @EnumSource, @CsvSource/@CsvFileSource, @MethodSource/@FieldSource, @ArgumentsSource.' },
      { id: 'f9', front: 'Extension callbacks vs user methods', back: 'Extension beforeEach runs before user @BeforeEach; beforeTestExecution right before the test; user @AfterEach before extension afterEach.' },
      { id: 'f10', front: 'Why routes a POM tag filter through a property?', back: 'A value written directly in the POM overrides -Dgroups on the command line. <code>&lt;groups&gt;${test.groups}&lt;/groups&gt;</code> keeps a default but allows overrides.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Boundary tests with <code>@CsvSource</code>.</strong> A discount rule gives 10% off orders of 100.00 or more, and 0% otherwise. Write one parameterized test that covers the boundary and an ordinary value on each side. Which rows would catch someone writing <code>&gt;</code> instead of <code>&gt;=</code>?</p>',
        hint: '<p>Pick the boundary itself, one cent below and one cent above, plus a typical value.</p>',
        solution: '<pre><code class="language-java">@ParameterizedTest(name = "total {0} -&gt; discount {1}")\n@CsvSource({ "20.00, 0.00", "99.99, 0.00", "100.00, 10.00", "100.01, 10.00", "250.00, 25.00" })\nvoid discount(BigDecimal total, BigDecimal expected) {\n    assertEquals(expected, Discounts.of(total));\n}</code></pre><p>Only the <code>100.00</code> row catches <code>&gt;</code> versus <code>&gt;=</code>; the others pass either way. Keep the expected values at the same scale the code returns, or compare with <code>compareTo</code>.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Fix the CI tag setup.</strong> You want <code>fast</code> tests on every push, everything except <code>slow</code> on merge to main, and everything nightly. Write the POM fragment and the three Maven commands. How do you check that the filter really works?</p>',
        solution: '<pre><code class="language-xml">&lt;properties&gt;&lt;test.groups&gt;any() | none()&lt;/test.groups&gt;&lt;test.excluded&gt;&lt;/test.excluded&gt;&lt;/properties&gt;\n...\n&lt;configuration&gt;\n  &lt;groups&gt;${test.groups}&lt;/groups&gt;\n  &lt;excludedGroups&gt;${test.excluded}&lt;/excludedGroups&gt;\n&lt;/configuration&gt;</code></pre><pre><code class="language-bash">mvn test -Dtest.groups=fast            # every push\nmvn test -Dtest.excluded=slow          # merge to main\nmvn test                               # nightly: tagged and untagged</code></pre><p><code>any()</code> alone would skip untagged tests, so <code>any() | none()</code> selects everything. Check the filter by comparing the <code>Tests run:</code> count with the number of tests you expect for that tag. In our run the notes\' <code>includeTags</code> gave 8 instead of 2, which is how the bug shows itself.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'JUnit_Mockito_29Dec25.pdf', pages: '1–3', note: 'JUnit 4/5 annotations, timeout claim, tag filtering with Surefire; corrected' },
      { kind: 'web', title: 'JUnit 6.0.0 Release Notes', publisher: 'JUnit team', url: 'https://docs.junit.org/6.0.0/release-notes/', retrieved: '2026-12-08' },
      { kind: 'web', title: 'JUnit User Guide 6.1.3: Test Instance Lifecycle', publisher: 'JUnit team', url: 'https://docs.junit.org/current/writing-tests/test-instance-lifecycle.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'JUnit User Guide: Timeouts', publisher: 'JUnit team', url: 'https://docs.junit.org/current/writing-tests/timeouts.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'JUnit User Guide: Parameterized Classes and Tests', publisher: 'JUnit team', url: 'https://docs.junit.org/current/writing-tests/parameterized-classes-and-tests.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'JUnit User Guide: Tags (tag expressions)', publisher: 'JUnit team', url: 'https://docs.junit.org/current/running-tests/tags.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'JUnit User Guide: Migrating from JUnit 4', publisher: 'JUnit team', url: 'https://docs.junit.org/current/migrating-from-junit4.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'JUnit User Guide: Relative Execution Order of User Code and Extensions', publisher: 'JUnit team', url: 'https://docs.junit.org/current/extensions/relative-execution-order-of-user-code-and-extensions.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Using JUnit Platform (Filtering by Tags)', publisher: 'Apache Maven Surefire 3.6.1', url: 'https://maven.apache.org/surefire/maven-surefire-plugin/examples/junit-platform.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'surefire:test parameters (groups, excludedGroups)', publisher: 'Apache Maven Surefire', url: 'https://maven.apache.org/surefire/maven-surefire-plugin/test-mojo.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Maven Central metadata: junit-bom, maven-surefire-plugin', publisher: 'Maven Central', url: 'https://repo1.maven.org/maven2/org/junit/junit-bom/maven-metadata.xml', retrieved: '2026-12-08' },
      { kind: 'note', title: 'Verified by running', note: 'Lifecycle logs (PER_METHOD, PER_CLASS, @Nested, extension order), assertion and timeout messages, @CsvSource runs and all nine tag-filter commands were run with JUnit 6.1.3 and Maven Surefire 3.6.1 (Maven 3.9.6) on Eclipse Temurin 25.0.5.1, 2026-12-08. The 6.1.3 jar was inspected for removed classes.' }
    ]
  });
})();
