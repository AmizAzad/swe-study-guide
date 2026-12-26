/* Lesson 8.3 — Mockito 5: stubbing, verification, matchers, spies, captors, static mocks, strict stubs.
   Facts: Mockito 5.25.0 javadoc and sources (mockito-core-5.25.0-sources.jar: DefaultStubbingLookupListener,
   PotentialStubbingProblem), Mockito wiki, Maven Central metadata (2026-12-08). Every outcome, exception and message below
   comes from tests run with Mockito 5.25.0 + JUnit 6.1.3 + Surefire 3.6.1 on Temurin 25.0.5.1 (2026-12-08).
   Sample names from the notes were replaced with neutral ones. */
LP.registerLesson({
  id: '8.3',
  title: 'Mockito 5',
  objectives: [
    'Create mocks the current way and explain what the inline mock maker does, including the JDK 21+ agent setting.',
    'Stub and verify with matchers correctly, primitives included (<code>intThat</code>, not <code>argThat</code>).',
    'Choose between a mock and a spy, and use the <code>doReturn</code> family where <code>when</code> cannot work.',
    'Read strict-stubs failures (<code>UnnecessaryStubbingException</code>, <code>PotentialStubbingProblem</code>) and fix the test rather than silence it.',
    'Capture arguments, and use static and construction mocks with a scope, treating them as a design smell.'
  ],
  sections: [
    {
      id: 'first-mock',
      title: 'Mock, stub, verify',
      html: `
<p>Mockito creates <dfn data-g="test-double">test doubles</dfn> for you at run time. You use them in three moves: <strong>create</strong> a mock, <strong>stub</strong> what it returns, and sometimes <strong>verify</strong> how it was called.
The notes' first example (JUnit p.4) shows all three:</p>
<pre><code class="language-java">class CalculatorTest {
    @Test void add() {
        MathService math = mock(MathService.class);         // create
        when(math.add(10, 20)).thenReturn(30);              // stub
        assertEquals(30, new Calculator(math).add(10, 20)); // act + assert state
    }
}</code></pre>
<p>Lesson 8.1 explains why we dropped the notes' extra <code>verify(math).add(10, 20)</code>: the assertion already proves the call happened.</p>
<h3>Three ways to create mocks</h3>
<ul>
<li><code>mock(MathService.class)</code>, or plain <code>List&lt;String&gt; list = mock();</code>. Since Mockito 4.10 the type is inferred from the variable, which avoids raw-type warnings.</li>
<li><code>@Mock</code> fields plus <code>@ExtendWith(MockitoExtension.class)</code>. The extension fills the fields before each test and checks stubbing afterwards.</li>
<li><code>@Mock</code> fields plus <code>MockitoAnnotations.openMocks(this)</code> in <code>@BeforeEach</code>. It returns an <code>AutoCloseable</code> to close after the test. This is the alternative the notes say does not exist ("without [the extension] the mock fields would remain null").</li>
</ul>
<p><code>@InjectMocks</code> creates the real class under test and passes the mocks into it. <code>@Mock</code> only creates; it does not inject, despite what the notes say on p.5.</p>
<h3>What an unstubbed mock returns</h3>
<p>Mockito's default answer, <code>RETURNS_DEFAULTS</code>, is "empty" rather than just null. Measured on a mock of an interface:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Return type</th><th scope="col">Unstubbed result</th></tr></thead><tbody>
<tr><td><code>int</code>, <code>Integer</code></td><td><code>0</code> (wrapper types too)</td></tr>
<tr><td><code>boolean</code></td><td><code>false</code></td></tr>
<tr><td><code>String</code>, arrays such as <code>int[]</code></td><td><code>null</code></td></tr>
<tr><td><code>List</code>, <code>Map</code></td><td>empty: <code>[]</code>, <code>{}</code></td></tr>
<tr><td><code>Optional</code>, <code>Stream</code></td><td><code>Optional.empty</code>, an empty stream</td></tr>
</tbody></table></div>
<h3>How mocks are made: the inline mock maker</h3>
<p>Since Mockito 5.0 the default <dfn data-g="inline-mock-maker">inline mock maker</dfn> uses Byte Buddy to rewrite the bytecode of the <em>real</em> class through a Java agent. It is not a JDK dynamic proxy, as the notes claim.
That is why <code>final</code> classes, static methods and constructors can be mocked with plain <code>mockito-core</code>. A mock of our <code>final class TaxRates</code> reported its class as <code>g8.mk.TaxRates</code>, the real class, not a generated subclass.</p>
<p>The agent has to get into the JVM somehow. Without configuration Mockito attaches it at run time, and on JDK 25 every test run printed:</p>
<pre><code class="language-bash">Mockito is currently self-attaching to enable the inline-mock-maker. This will no longer work in future
releases of the JDK. Please add Mockito as an agent to your build ...
WARNING: A Java agent has been loaded dynamically (...byte-buddy-agent-1.18.17.jar)
WARNING: Dynamic loading of agents will be disallowed by default in a future release</code></pre>
<p>The fix from Mockito's javadoc is to load it as a proper <code>-javaagent</code>. With this in the POM the warnings disappeared:</p>
<pre><code class="language-xml">&lt;plugin&gt;&lt;artifactId&gt;maven-dependency-plugin&lt;/artifactId&gt;
  &lt;executions&gt;&lt;execution&gt;&lt;goals&gt;&lt;goal&gt;properties&lt;/goal&gt;&lt;/goals&gt;&lt;/execution&gt;&lt;/executions&gt;
&lt;/plugin&gt;
&lt;plugin&gt;&lt;artifactId&gt;maven-surefire-plugin&lt;/artifactId&gt;&lt;version&gt;3.6.1&lt;/version&gt;
  &lt;configuration&gt;&lt;argLine&gt;-javaagent:\${org.mockito:mockito-core:jar}&lt;/argLine&gt;&lt;/configuration&gt;
&lt;/plugin&gt;</code></pre>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: mockito-inline and initMocks</span>
<p>The notes (p.7) add <code>org.mockito:mockito-inline:5.11.0</code> "to support final classes, static methods and constructors". That version <strong>does not exist</strong>. Resolving it against Maven Central failed with <code>Could not find artifact org.mockito:mockito-inline:jar:5.11.0 in central</code>.
The last <code>mockito-inline</code> release is 5.2.0 (March 2023). It became unnecessary when Mockito 5.0 made the inline mock maker the default.
Use <code>mockito-core</code>, or <code>mockito-junit-jupiter</code>, which brings it in. The latest version is 5.25.0; Spring Boot 4.2 manages 5.24.0. Also, <code>MockitoAnnotations.initMocks</code> was deprecated in favour of <code>openMocks</code>.</p></aside>`
    },
    {
      id: 'stubbing',
      title: 'Stubbing: when/then and the do-family',
      html: `
<pre><code class="language-java">when(list.size()).thenReturn(1).thenReturn(2).thenReturn(3);   // calls give 1, 2, 3, 3, 3 ...
when(list.get(0)).thenReturn("a").thenThrow(new IllegalStateException("boom"));
doThrow(new RuntimeException("Error")).when(list).clear();      // void method: only the do-form works
doReturn("Hi").when(list).get(0);
doAnswer(inv -&gt; inv.getArgument(0) + "!").when(greeter).greet(anyString());</code></pre>
<p>Consecutive stubbing returned <code>1,2,3,3</code> for four calls: the last value repeats. The <code>thenThrow</code> chain returned <code>a</code> and then threw <code>boom</code>.</p>
<p><strong>Why two syntaxes?</strong> <code>when(mock.method())</code> needs the call to <em>return</em> a value it can wrap, so it cannot work with <code>void</code> methods. With a spy (see below) it also <em>runs the real method</em> while you are still stubbing.
The do-family (<code>doReturn</code>, <code>doThrow</code>, <code>doAnswer</code>, <code>doNothing</code>) names the result first and the call second, so nothing real runs.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (notes p.5): an answer of the wrong type</span>
<pre><code class="language-java">doAnswer(inv -&gt; inv.getArgument(0) + " processed").when(list).add(anyString());
list.add("x");
// java.lang.ClassCastException: class java.lang.String cannot be cast to class java.lang.Boolean</code></pre>
<p><code>List.add</code> returns <code>boolean</code>, but the answer returns a <code>String</code>. Mockito accepts the stub, and the cast fails only when the method is called.
The same answer on a <code>String greet(String)</code> method returned <code>x processed</code>. For <code>add</code>, do the side effect inside the answer and return a boolean: <code>doAnswer(inv -&gt; { seen.add(...); return true; })</code>.</p></aside>`
    },
    {
      id: 'matchers',
      title: 'Argument matchers',
      html: `
<p>An <dfn data-g="argument-matcher">argument matcher</dfn> matches arguments by a rule instead of by <code>equals</code>. There are three rules to remember.</p>
<p><strong>1. All or nothing.</strong> If one argument uses a matcher, every argument must. Mixing them failed at stubbing time:</p>
<pre><code class="language-java">when(math.add(anyInt(), 5)).thenReturn(9);
// InvalidUseOfMatchersException: Invalid use of argument matchers! 2 matchers expected, 1 recorded
when(math.add(anyInt(), eq(5))).thenReturn(9);   // add(1,5) = 9, add(1,6) = 0</code></pre>
<p><strong>2. Typed <code>any…</code> matchers reject null.</strong> After stubbing <code>greet(anyString())</code>, <code>greet("a")</code> returned the stub but <code>greet(null)</code> returned <code>null</code>: no match. <code>any()</code> did match null.</p>
<p><strong>3. Use the primitive matchers for primitive parameters.</strong> Matchers work by recording themselves on a hidden stack and returning a dummy value. <code>argThat</code> returns <code>null</code>. When the parameter is a primitive <code>int</code>, as in <code>List.get(int)</code>, Java unboxes that <code>null</code> and throws:</p>
<pre><code class="language-java">when(list.get(argThat(i -&gt; i == 5))).thenReturn("Hello");     // the notes, p.5
// NullPointerException: Cannot invoke "java.lang.Integer.intValue()" because the return value
//   of "org.mockito.Mockito.argThat(org.mockito.ArgumentMatcher)" is null
when(list.get(intThat(i -&gt; i == 5))).thenReturn("Hello");     // get(5) = "Hello", get(4) = null</code></pre>
<p>It gets worse: the half-finished matcher stays on Mockito's stack. The next Mockito call failed with <code>InvalidUseOfMatchersException: Misplaced or misused argument matcher detected here</code>, so the error can show up in a <em>different</em> test from the one with the bug. The <code>ArgumentMatchers</code> javadoc warns that <code>argThat</code> does not work for primitive parameters because of this auto-unboxing NPE. Use <code>intThat</code>, <code>longThat</code>, <code>booleanThat</code> and so on for primitives.</p>`
    },
    {
      id: 'verify',
      title: 'Verification and captors',
      html: `
<pre><code class="language-java">list.add("Java"); list.add("Java"); list.size();
verify(list, times(2)).add("Java");
verify(list, never()).clear();
verify(list, atLeastOnce()).size();
verify(list).add("Kotlin");   // WantedButNotInvoked: Wanted but not invoked: list.add("Kotlin"); However, there were exactly ...
verify(list).add("Java");     // TooManyActualInvocations: list.add("Java"); Wanted 1 time: ... (verify() means times(1))</code></pre>
<p>Other tools: <code>inOrder(a, b).verify(...)</code> checks order (the wrong order gave <code>VerificationInOrderFailure</code>), and <code>verifyNoInteractions(mock)</code> checks that a mock was never touched.
<code>verify(mock, timeout(1000)).call()</code> waits for an asynchronous call: in our test, a call made 100 ms later on another thread was seen after about 121 ms.
Lesson 8.1 explains why you should verify only side effects that matter.</p>
<h3>Capturing arguments</h3>
<p>Sometimes the SUT builds an object and hands it to a dependency, and you want to inspect that object. An <dfn data-g="argument-captor">ArgumentCaptor</dfn> grabs it during verification:</p>
<div class="callout"><span class="callout-title">Worked example: what did the service save?</span>
<pre><code class="language-java">@ExtendWith(MockitoExtension.class)
class CheckoutTest {
    @Mock OrderRepository repo;
    @Captor ArgumentCaptor&lt;Order&gt; orderCaptor;

    @Test void savesBothOrders() {
        repo.save(new Order("o-1", "ada@example.com", new BigDecimal("80.00")));   // stands in for the SUT's calls
        repo.save(new Order("o-2", "bob@example.com", new BigDecimal("20.00")));
        verify(repo, times(2)).save(orderCaptor.capture());
        orderCaptor.getValue().id();       // "o-2": the LAST captured value
        orderCaptor.getAllValues();        // [o-1, o-2] in call order
    }
}</code></pre>
<p>Prefer a <dfn data-g="fake-object">fake</dfn> repository when you can (lesson 8.1): then you simply read the saved order back. Use a captor when the dependency is a mock anyway, for example an event publisher.</p></div>`
    },
    {
      id: 'spies',
      title: 'Mock or spy?',
      html: `
<p>A Mockito <code>spy(realObject)</code> is a <dfn data-g="partial-mock">partial mock</dfn>: real methods run unless you stub them. A mock has no real behaviour at all. (Meszaros's "test spy" in lesson 8.1 is a different thing.)
The notes' one-line summaries are right but hide the consequences. Step through the same calls on a mock, a spy and a real list. Every value was printed on JDK 25.</p>`,
      widget: {
        type: 'tableviz',
        title: 'mock vs spy vs real ArrayList',
        intro: '<p>Each frame adds one call. Cells marked <em>check</em> are the surprises.</p>',
        frames: [
          { caption: '<p>All three receive <code>add("a")</code>. The mock records the call and does nothing else, so its size stays 0. The spy runs the real <code>add</code>.</p>',
            tables: [{ columns: ['Call', 'mock(ArrayList.class)', 'spy(new ArrayList<>())', 'new ArrayList<>()'], rows: [['add("a"); size()', '0', '1', '1']], mark: { cells: { '0,1': 'warn' } } }] },
          { caption: '<p><code>get(0)</code>: the mock returns the default for <code>String</code>, which is null. The spy returns the real element.</p>',
            tables: [{ columns: ['Call', 'mock(ArrayList.class)', 'spy(new ArrayList<>())', 'new ArrayList<>()'], rows: [['add("a"); size()', '0', '1', '1'], ['get(0)', 'null', 'a', 'a']], mark: { cells: { '1,1': 'warn' } } }] },
          { caption: '<p>Stub one method on the spy with <code>doReturn(100).when(spy).size()</code>. Only <code>size()</code> changes; <code>get(0)</code> still runs the real code and returns <code>a</code>.</p>',
            tables: [{ columns: ['Call', 'mock(ArrayList.class)', 'spy(new ArrayList<>())', 'new ArrayList<>()'], rows: [['add("a"); size()', '0', '1', '1'], ['get(0)', 'null', 'a', 'a'], ['after doReturn(100).when(spy).size(): size()', '—', '100', '—'], ['get(0)', '—', 'a', '—']], mark: { rows: { 2: 'match' } } }] },
          { caption: '<p>The trap: on a fresh, empty spy, <code>when(spy.get(5)).thenReturn("x")</code> <em>calls the real</em> <code>get(5)</code> while stubbing, and it throws. <code>doReturn("x").when(spy).get(5)</code> never calls the real method, and <code>spy.get(5)</code> then returns <code>x</code>.</p>',
            tables: [{ columns: ['Stubbing on an empty spy', 'Result'], rows: [['when(spy.get(5)).thenReturn("x")', 'IndexOutOfBoundsException: Index 5 out of bounds for length 0'], ['doReturn("x").when(spy).get(5); spy.get(5)', 'x']], mark: { rows: { 0: 'del', 1: 'add' } } }] }
        ]
      }
    },
    {
      id: 'strict',
      title: 'Strict stubs and silent injection',
      html: `
<p><code>MockitoExtension</code> runs with <dfn data-g="strict-stubs">strict stubs</dfn> by default, so you get it without configuring anything. The notes undersell it as "validates mock usage (if configured)". Strict stubs catch two kinds of mistakes:</p>
<ul>
<li><strong>Unused stubs.</strong> A test that stubbed <code>greeter.greet("Ada")</code> but never used it failed after the test body with <code>UnnecessaryStubbingException: Unnecessary stubbings detected</code>. A stub nobody uses is dead code, or a sign that the test no longer exercises the path you think it does.</li>
<li><strong>Argument mismatch.</strong> We stubbed <code>greet("Ada")</code>, and the code under test, a <code>Welcome</code> class, called <code>greet("Bob")</code>. The test failed straight away with <code>PotentialStubbingProblem: Strict stubbing argument mismatch</code>, pointing at both the stub and the call.</li>
</ul>
<p>A subtlety we found in Mockito's source: the mismatch check runs only when the call comes from a <strong>different source file</strong> than the stub, which Mockito treats as production code. When the test called <code>greeter.greet("Bob")</code> directly, it got <code>null</code> back and no <code>PotentialStubbingProblem</code>. The same rule applies to <code>anyString()</code> and null: called from <code>Welcome</code>, <code>welcome(null)</code> raised <code>PotentialStubbingProblem</code>.</p>
<p>When a stub is legitimately optional, mark just that one: <code>lenient().when(...)</code>. <code>@MockitoSettings(strictness = Strictness.LENIENT)</code> switches strictness off for the whole class. Use it rarely, because it switches off the checks for every stub.</p>
<div class="callout"><span class="callout-title">Worked example: @InjectMocks fails silently</span>
<pre><code class="language-java">final class Checkout {
    Checkout(OrderRepository repo, PaymentGateway gateway) { ... }
}
@ExtendWith(MockitoExtension.class)
class InjectMocksTest {
    @Mock OrderRepository repo;          // forgot @Mock PaymentGateway
    @InjectMocks Checkout checkout;
    @Test void t() { assertNotNull(checkout); }   // passes
}</code></pre>
<p>Output: <code>hasRepo=true hasGateway=false</code>. Mockito used the biggest constructor and passed <code>null</code> for the argument it could not resolve, without reporting anything. The javadoc documents that injection failures are not reported.
The <code>NullPointerException</code> shows up later, in whichever test first touches the gateway. Writing <code>new Checkout(repo, gateway)</code> yourself in <code>@BeforeEach</code> turns this into a compile error. That is one more argument for constructor injection (lesson 8.5).</p></div>
<h3>Static and construction mocks</h3>
<pre><code class="language-java">try (MockedStatic&lt;IdGenerator&gt; ids = mockStatic(IdGenerator.class)) {
    ids.when(IdGenerator::next).thenReturn("id-1");
    IdGenerator.next();          // "id-1"
}                                // closed: IdGenerator.next() is real again (a 36-char UUID)

try (MockedConstruction&lt;Connection&gt; mc = mockConstruction(Connection.class,
        (conn, ctx) -&gt; when(conn.open()).thenReturn(true))) {
    new Service().connect();     // true: the "new Connection()" inside Service got a mock
    mc.constructed().size();     // 1
}</code></pre>
<p>Both mocks are active only inside the <code>try</code> block and only on the current thread, so always use try-with-resources. They work, but they patch the class for everyone in that scope. Static mocks of JDK classes show how blunt that is:</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: <code>mockStatic(LocalDate.class)</code></span>
<p><code>m.when(LocalDate::now).thenReturn(LocalDate.of(2026, 12, 5))</code> failed with <code>UnfinishedStubbingException</code>. <code>LocalDate.of</code> is also a static method of the mocked class, so it was intercepted in the middle of the stubbing.
After creating the date <em>before</em> opening the mock, <code>now()</code> returned 2026-12-05, but inside the scope <code>LocalDate.of(2027, 1, 1)</code> and <code>LocalDate.parse("2027-01-01")</code> both returned <strong>null</strong>: every static method of the class was mocked.
Inject a <code>Clock</code> instead (lesson 8.5). Static mocking is a tool for legacy code you cannot change yet, not a design choice.</p></aside>`
    },
    {
      id: 'notes-bugs',
      title: 'Spot the bugs: the notes\' Mockito snippets',
      html: `
<p>These lines are from the notes (JUnit pp. 5–7), with the sample name changed. Every bug was reproduced with Mockito 5.25.0 on JDK 25. Try to find them before revealing them.</p>`,
      widget: {
        type: 'codecompare',
        title: 'Mockito snippets (notes, JUnit pp. 5–7)',
        intro: '<p>Look at the parameter types of the stubbed methods, at what each annotation really does, and at the dependency coordinates.</p>',
        lang: 'java',
        buggy:
'List<String> list = mock(List.class);\n' +
'\n' +
'// 4.4 custom matcher\n' +
'when(list.get(argThat(i -> i == 5)))\n' +
'    .thenReturn("Hello");\n' +
'\n' +
'// 4.5 doAnswer: "full control over mock behavior"\n' +
'doAnswer(inv -> inv.getArgument(0) + " processed")\n' +
'    .when(list).add(anyString());\n' +
'\n' +
'// "@Mock is used to create and inject mock objects"\n' +
'@Mock private PaymentService paymentService;\n' +
'\n' +
'// ArgumentCaptor (no @ExtendWith, no openMocks)\n' +
'@Captor private ArgumentCaptor<String> captor;\n' +
'@Test void testCapture() {\n' +
'    List<String> list = mock(List.class);\n' +
'    list.add("Ada");\n' +
'    verify(list).add(captor.capture());\n' +
'    assertEquals("Ada", captor.getValue());\n' +
'}\n' +
'\n' +
'// "Mockito now supports these via mockito-inline"\n' +
'<dependency>\n' +
'    <groupId>org.mockito</groupId>\n' +
'    <artifactId>mockito-inline</artifactId>\n' +
'    <version>5.11.0</version>\n' +
'</dependency>\n',
        bugs: [
          { lines: [4], text: '<strong><code>argThat</code> on a primitive.</strong> <code>List.get</code> takes an <code>int</code>, <code>argThat</code> returns null, and unboxing throws <code>NullPointerException</code>. The orphaned matcher then breaks the <em>next</em> Mockito call with <code>InvalidUseOfMatchersException</code>. Use <code>intThat(i -&gt; i == 5)</code>.' },
          { lines: [8, 9], text: '<strong>Wrong return type.</strong> <code>add</code> returns <code>boolean</code>; the answer returns a <code>String</code>. <code>list.add("x")</code> throws <code>ClassCastException: class java.lang.String cannot be cast to class java.lang.Boolean</code>.' },
          { lines: [11, 12], text: '<strong><code>@Mock</code> does not inject.</strong> It creates a mock. <code>@InjectMocks</code> creates the class under test and injects the mocks, and it stays silent when it cannot (lesson section above).' },
          { lines: [15, 19], text: '<strong>The captor is never created.</strong> Without <code>MockitoExtension</code> or <code>openMocks(this)</code>, <code>@Captor</code> and <code>@Mock</code> fields stay null. <code>captor.capture()</code> threw <code>NullPointerException</code> and left an unfinished verification behind.' },
          { lines: [24, 25, 26, 27, 28], text: '<strong>A version that does not exist.</strong> Maven: <code>Could not find artifact org.mockito:mockito-inline:jar:5.11.0 in central</code>. The last release of <code>mockito-inline</code> was 5.2.0, and since Mockito 5.0 <code>mockito-core</code> already uses the inline mock maker.' }
        ],
        fixed:
'List<String> list = mock();                                 // Mockito 4.10+: type inferred\n' +
'\n' +
'when(list.get(intThat(i -> i == 5)))                       // primitive int: intThat\n' +
'    .thenReturn("Hello");\n' +
'\n' +
'List<String> processed = new ArrayList<>();\n' +
'doAnswer(inv -> { processed.add(inv.getArgument(0) + " processed"); return true; })\n' +
'    .when(list).add(anyString());                          // List.add returns boolean\n' +
'\n' +
'@Mock PaymentService paymentService;      // creates the mock\n' +
'@InjectMocks OrderService orderService;   // builds the SUT and injects (silently skips what it cannot)\n' +
'\n' +
'@ExtendWith(MockitoExtension.class)       // or MockitoAnnotations.openMocks(this)\n' +
'class CaptureTest {\n' +
'    @Captor ArgumentCaptor<String> captor;\n' +
'    @Mock List<String> list;\n' +
'    @Test void capture() {\n' +
'        list.add("Ada");\n' +
'        verify(list).add(captor.capture());\n' +
'        assertEquals("Ada", captor.getValue());\n' +
'    }\n' +
'}\n' +
'\n' +
'<!-- no extra artifact: mockito-core 5.x already uses the inline mock maker -->\n' +
'<dependency>\n' +
'    <groupId>org.mockito</groupId>\n' +
'    <artifactId>mockito-junit-jupiter</artifactId>   <!-- brings mockito-core -->\n' +
'    <version>5.25.0</version>\n' +
'    <scope>test</scope>\n' +
'</dependency>\n',
        fixedNote: '<p>Run on JDK 25: <code>get(5)</code> returns <code>Hello</code>, <code>add("x")</code> returns <code>true</code> with <code>processed = [x processed]</code>, and the captor test passes under the extension\'s strict stubs.</p>'
      }
    },
    {
      id: 'wrap-up',
      title: 'Mistakes, deeper topics, interview',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes, collected</span><ul>
<li><code>argThat</code> for a primitive parameter (NPE). Use <code>intThat</code> and friends.</li>
<li>Mixing raw values and matchers. Wrap raw values in <code>eq(...)</code>.</li>
<li>Expecting <code>anyString()</code> to match null.</li>
<li><code>when(spy.method())</code> on a spy: it runs the real method. Use <code>doReturn</code>.</li>
<li>A <code>doAnswer</code> whose value does not fit the method's return type.</li>
<li>Silencing strictness for a whole class instead of fixing the stub or using <code>lenient()</code> on one line.</li>
<li>Trusting <code>@InjectMocks</code> to complain. It doesn't. Construct the SUT yourself if in doubt.</li>
<li><code>mockStatic</code> on JDK classes such as <code>LocalDate</code> instead of injecting a <code>Clock</code>.</li>
<li>Adding the non-existent <code>mockito-inline:5.11.0</code>, and forgetting the <code>-javaagent</code> on JDK 21+.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: BDD style, verifyNoMoreInteractions, sessions</summary><div>
<p><strong>BDDMockito</strong> offers <code>given(repo.find(1)).willReturn(user)</code> and <code>then(email).should().send(...)</code>, the same operations named to read as Given-When-Then.</p>
<p><strong><code>verifyNoMoreInteractions</code></strong> fails if a mock received any call you did not verify. It looks thorough, but it turns every incidental call into part of the contract. Mockito's wiki and Google's testing book both warn about over-specified tests, so keep it for mocks whose whole job is the interaction, such as an audit log.</p>
<p><strong><code>MockitoSession</code></strong> gives you strictness without the JUnit extension. With <code>strictness(STRICT_STUBS)</code>, <code>finishMocking()</code> threw <code>UnnecessaryStubbingException</code> for an unused stub in our run.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why are strict stubs good for test quality?" They delete dead setup (unused stubs), and they catch stubs with the wrong arguments at the line where the mismatch happens, instead of letting a mock quietly return null and fail somewhere confusing. You also get stubbed calls counted as verified for free.</li>
<li>"When is static mocking acceptable?" For legacy code you cannot change yet, as a temporary seam, inside a tight try-with-resources. For new code, inject the dependency (a <code>Clock</code>, an ID supplier, an interface).</li>
<li>"Mock or spy?" Mock by default. A spy is for legacy objects where you need most of the real behaviour and must override one method. Needing a spy often means the class does too much.</li>
<li>"How does Mockito mock a final class?" Since 5.0 the inline mock maker rewrites the real class's bytecode through a Java agent (Byte Buddy). On JDK 21+, load it with <code>-javaagent</code> to avoid dynamic-attach warnings.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Mockito 5 uses the inline mock maker by default: final classes, static methods and constructors work with <code>mockito-core</code>. Add <code>-javaagent:${org.mockito:mockito-core:jar}</code> on JDK 21+.',
    '<code>mockito-inline:5.11.0</code> does not exist (last release 5.2.0) and is not needed. The latest Mockito is 5.25.0.',
    'Matchers are all-or-nothing, <code>anyString()</code> rejects null, and primitives need <code>intThat</code>/<code>longThat</code>. <code>argThat</code> on an int throws NPE.',
    'Use <code>doReturn</code>/<code>doThrow</code>/<code>doAnswer</code> for void methods and spies; <code>when(spy.x())</code> runs the real method.',
    '<code>MockitoExtension</code> is strict by default: unused stubs fail, and argument mismatches from production code fail fast.',
    '<code>@InjectMocks</code> passes null silently; static mocks are thread-local and scoped, and they are a design smell.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'After <code>add("a")</code>, what do <code>mock(ArrayList.class).size()</code> and <code>spy(new ArrayList&lt;&gt;()).size()</code> return?',
      choices: ['0 and 1', '1 and 1', '0 and 0', 'null and 1'], answer: 0,
      explain: '<p>The mock only records the call, and an unstubbed <code>int</code> method returns 0. The spy runs the real <code>add</code>, so its size is 1.</p>' },
    { id: 'q2', type: 'mcq', prompt: 'What happens with <code>when(list.get(argThat(i -&gt; i == 5))).thenReturn("Hello")</code> on a mocked <code>List&lt;String&gt;</code>?',
      choices: ['NullPointerException while stubbing', 'It works and get(5) returns "Hello"', 'A compile error', 'ClassCastException when get(5) is called'], answer: 0,
      explain: '<p><code>argThat</code> returns null, which is unboxed for the <code>int</code> parameter: NPE. Use <code>intThat</code>. The leftover matcher can also break the next Mockito call with <code>InvalidUseOfMatchersException</code>.</p>' },
    { id: 'q3', type: 'fill', prompt: 'Which primitive matcher replaces <code>argThat</code> for an <code>int</code> parameter? (method name)',
      answer: 'intThat', accept: ['intThat()', 'ArgumentMatchers.intThat', 'Mockito.intThat'],
      explain: '<p><code>intThat(i -&gt; i == 5)</code> returns 0 instead of null, so no unboxing NPE. There are siblings for the other primitives: <code>longThat</code>, <code>booleanThat</code> and so on.</p>' },
    { id: 'q4', type: 'tf', prompt: 'After <code>when(greeter.greet(anyString())).thenReturn("hit")</code> on a plain mock, <code>greeter.greet(null)</code> returns "hit".', answer: false,
      explain: '<p>False: it returned null. The typed <code>any…</code> matchers reject null; use <code>any()</code> or <code>isNull()</code> if null should match. Under strict stubs, a call with null from production code raises <code>PotentialStubbingProblem</code>.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'You need a spy\'s <code>get(5)</code> to return "x". The underlying list is empty. Which line works?',
      choices: ['<code>doReturn("x").when(spy).get(5);</code>', '<code>when(spy.get(5)).thenReturn("x");</code>', '<code>when(spy).get(5).thenReturn("x");</code>', '<code>spy.get(5).thenReturn("x");</code>'], answer: 0,
      explain: '<p><code>when(spy.get(5))</code> calls the real <code>get(5)</code> first and throws <code>IndexOutOfBoundsException: Index 5 out of bounds for length 0</code>. The do-form never calls the real method.</p>' },
    { id: 'q6', type: 'scenario', stem: '<p>A test with <code>@ExtendWith(MockitoExtension.class)</code> passes, but in production the class throws an NPE. The SUT is built with <code>@InjectMocks</code> and has a two-argument constructor; the test declares <code>@Mock</code> for only one of the dependencies.</p>',
      prompt: 'What happened?',
      choices: ['Mockito used the constructor and passed null for the missing dependency without reporting it', 'MockitoExtension created a default mock for the missing dependency', 'Mockito fell back to field injection and failed the test', 'Strict stubs should have failed the test with UnnecessaryStubbingException'], answer: 0,
      explain: '<p>The run printed <code>hasGateway=false</code>, and the test passed. <code>@InjectMocks</code> failures are silent by design. Constructing the SUT by hand turns this into a compile error.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'Under <code>MockitoExtension</code>, a test stubs <code>greeter.greet("Ada")</code> but the code never calls <code>greet</code>. What happens?',
      choices: ['The test fails with UnnecessaryStubbingException', 'The test passes; unused stubs are ignored', 'Mockito logs a warning only', 'The test fails with WantedButNotInvoked'], answer: 0,
      explain: '<p>STRICT_STUBS is the extension\'s default: after the test, unused stubs are reported as failures. Use <code>lenient()</code> only when a stub is truly optional.</p>' },
    { id: 'q8', type: 'tf', prompt: 'To mock a final class with Mockito 5 you must add the <code>mockito-inline</code> artifact.', answer: false,
      explain: '<p>False. The inline mock maker has been the default since 5.0, and the final <code>TaxRates</code> class was mocked with <code>mockito-core</code> alone. The notes\' <code>mockito-inline:5.11.0</code> does not even exist.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'Inside <code>try (MockedStatic&lt;LocalDate&gt; m = mockStatic(LocalDate.class))</code> with only <code>now()</code> stubbed, what does <code>LocalDate.of(2027, 1, 1)</code> return?',
      choices: ['null', '2027-01-01', 'The stubbed now() value', 'It throws UnsupportedOperationException'], answer: 0,
      explain: '<p>Every static method of the class is mocked within the scope, so unstubbed ones return defaults. That is why <code>Clock</code> injection beats static mocking of time.</p>' },
    { id: 'q10', type: 'scenario', stem: '<p>A test stubs <code>when(greeter.greet("Ada")).thenReturn("Hi Ada")</code>. The production class <code>Welcome</code> calls <code>greeter.greet("Bob")</code>. The test uses <code>MockitoExtension</code>.</p>',
      prompt: 'What does the test see?',
      choices: ['PotentialStubbingProblem at the greet("Bob") call', 'null returned, then an assertion failure', 'UnnecessaryStubbingException only', '"Hi Ada" returned'], answer: 0,
      explain: '<p>Strict stubs flag a stubbed method called with different arguments from code in another source file. If the test itself had called <code>greet("Bob")</code>, Mockito would assume it was intentional and just return null.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Mock vs Mockito spy', back: 'Mock: no real behaviour; unstubbed calls return defaults. Spy: wraps a real object; real methods run unless stubbed (use doReturn).' },
    { id: 'f2', front: 'RETURNS_DEFAULTS', back: '0 / false for primitives and wrappers, null for String and arrays, empty List/Map, Optional.empty, empty Stream.' },
    { id: 'f3', front: 'Matcher rules', back: 'All arguments or none; anyString() and other typed any… reject null; primitives need intThat/longThat; wrap raw values in eq().' },
    { id: 'f4', front: 'When must you use doReturn/doThrow/doAnswer?', back: 'For void methods, and on spies (when(spy.m()) runs the real m()). Also when re-stubbing under strict stubs.' },
    { id: 'f5', front: 'UnnecessaryStubbingException', back: 'A stub that the test never used (STRICT_STUBS). Delete it, or mark that one stub lenient().' },
    { id: 'f6', front: 'PotentialStubbingProblem', back: 'A stubbed method called with different arguments from code under test (a different source file). Fix the arguments or the stub.' },
    { id: 'f7', front: 'ArgumentCaptor: getValue vs getAllValues', back: 'getValue() returns the last captured argument; getAllValues() returns all of them in call order.' },
    { id: 'f8', front: 'mockStatic / mockConstruction scope', back: 'Active only inside try-with-resources and only on the current thread; the real behaviour is restored on close.' },
    { id: 'f9', front: 'Inline mock maker on JDK 21+', back: 'Add <code>-javaagent:${org.mockito:mockito-core:jar}</code> to Surefire argLine (with dependency:properties) to avoid self-attach warnings.' },
    { id: 'f10', front: '@Mock vs @InjectMocks vs @ExtendWith', back: '@Mock creates a mock; @InjectMocks builds the SUT and injects mocks (silently); MockitoExtension (or openMocks) makes the annotations work.' },
    { id: 'f11', front: 'Mockito versions (Dec 2026)', back: 'Latest 5.25.0; Boot 4.2 manages 5.24.0; mockito-inline last released at 5.2.0 and is no longer needed.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Fix the notes\' snippets.</strong> Without looking at the reveal above, rewrite (a) the <code>argThat</code> stubbing, (b) the <code>doAnswer</code> on <code>List.add</code>, (c) the captor test, and (d) the dependency, so that each works on Mockito 5.25.0.</p>',
      solution: '<ol><li><code>when(list.get(intThat(i -&gt; i == 5))).thenReturn("Hello");</code></li><li><code>doAnswer(inv -&gt; { processed.add(inv.getArgument(0) + " processed"); return true; }).when(list).add(anyString());</code></li><li>Add <code>@ExtendWith(MockitoExtension.class)</code> (or call <code>openMocks(this)</code>) so the <code>@Captor</code> is created, and prefer an <code>@Mock</code> field for the list.</li><li>Drop <code>mockito-inline</code>; depend on <code>mockito-junit-jupiter</code> 5.25.0 (or <code>mockito-core</code>) and add the <code>-javaagent</code> argLine on JDK 21+.</li></ol><p>All four were compiled and run on JDK 25.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Captor for <code>repository.save</code>.</strong> <code>RegistrationService.register(email)</code> builds a <code>User</code> with a lower-cased email and status <code>PENDING</code> and passes it to <code>UserRepository.save</code>. Write the test with a mock repository and a captor. Then say how the test would look with a fake repository instead, and which you prefer.</p>',
      hint: '<p><code>verify(repo).save(captor.capture())</code>, then assert on <code>captor.getValue()</code>.</p>',
      solution: '<pre><code class="language-java">@ExtendWith(MockitoExtension.class)\nclass RegistrationServiceTest {\n    @Mock UserRepository repo;\n    @Captor ArgumentCaptor&lt;User&gt; user;\n    @Test void savesPendingUserWithLowerCasedEmail() {\n        new RegistrationService(repo).register("Ada@Example.com");\n        verify(repo).save(user.capture());\n        assertEquals("ada@example.com", user.getValue().email());\n        assertEquals(Status.PENDING, user.getValue().status());\n    }\n}</code></pre><p>With a fake: <code>var repo = new InMemoryUserRepository(); service.register(...); var saved = repo.findByEmail("ada@example.com").orElseThrow();</code> and assert on <code>saved</code>. Prefer the fake: it checks the outcome (state), keeps working if the service switches to <code>saveAll</code>, and needs no captor.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'JUnit_Mockito_29Dec25.pdf', pages: '3–8', note: 'Mockito primer, matcher and doAnswer snippets, @Mock/@InjectMocks/@ExtendWith, spy, captor, mockito-inline; corrected' },
    { kind: 'web', title: 'Mockito 5.25.0 javadoc (Mockito, ArgumentMatchers, InjectMocks, MockitoExtension, Strictness)', publisher: 'Mockito (javadoc jar on Maven Central)', url: 'https://repo1.maven.org/maven2/org/mockito/mockito-core/5.25.0/mockito-core-5.25.0-javadoc.jar', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Mockito 5.25.0 sources: DefaultStubbingLookupListener, PotentialStubbingProblem', publisher: 'Mockito (sources jar on Maven Central)', url: 'https://repo1.maven.org/maven2/org/mockito/mockito-core/5.25.0/mockito-core-5.25.0-sources.jar', retrieved: '2026-12-08' },
    { kind: 'web', title: 'mockito-core / mockito-inline metadata (latest 5.25.0; mockito-inline last 5.2.0)', publisher: 'Maven Central', url: 'https://repo1.maven.org/maven2/org/mockito/mockito-inline/maven-metadata.xml', retrieved: '2026-12-08' },
    { kind: 'web', title: 'How to write good tests', publisher: 'Mockito wiki (GitHub)', url: 'https://github.com/mockito/mockito/wiki/How-to-write-good-tests', retrieved: '2026-12-08' },
    { kind: 'note', title: 'Verified by running', note: 'Mock vs spy vs real, when-on-spy, argThat NPE and leaked matcher, doAnswer ClassCastException, anyString/null, mixed matchers, RETURNS_DEFAULTS, consecutive stubbing, verification failures, timeout(), captors, final/static/construction mocks, mockStatic(LocalDate), strict stubs (unused, mismatch from test vs production file), @InjectMocks silent null, the self-attach warning with and without -javaagent, and mockito-inline:5.11.0 resolution: Mockito 5.25.0 + JUnit 6.1.3 + Surefire 3.6.1 on Eclipse Temurin 25.0.5.1, 2026-12-08.' }
  ]
});
