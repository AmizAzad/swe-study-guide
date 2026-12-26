/* Lesson 8.1 — Testing strategy: test pyramid/trophy, test-double taxonomy, what to test.
   Facts: Vocke, "The Practical Test Pyramid" (martinfowler.com, 2018); Fowler, "TestDouble" (2006) and "Mocks Aren't Stubs"
   (2007); Meszaros, xunitpatterns.com (Test Double, Dummy, Stub, Spy, Mock, Fake); Google Testing Blog (Stewart 2010, Wacker 2015);
   Software Engineering at Google ch. 11–13; Dodds, "The Testing Trophy" (2021); Ottinger, "F.I.R.S.T" (Agile in a Flash);
   Mockito wiki "How to write good tests". All retrieved 2026-12-08. The OrderService example was compiled and run as JUnit 6.1.3 +
   Mockito 5.25.0 tests on Temurin 25.0.5.1 (2026-12-08). */
LP.registerLesson({
  id: '8.1',
  title: 'Testing strategy',
  objectives: [
    'Choose the cheapest test level that still proves a behaviour, and explain the pyramid, its anti-patterns and the trophy.',
    'Name the five test doubles (dummy, stub, spy, mock, fake) and pick one for each dependency of a class.',
    'Tell state verification from behaviour verification, and know when each is worth it.',
    'Write tests against behaviour and public APIs, structured as Arrange-Act-Assert.',
    'Recognise what makes a suite slow, flaky or brittle, and where to cut.'
  ],
  sections: [
    {
      id: 'why',
      title: 'What tests are for',
      html: `
<p>A test suite is a feedback loop. You change the code, the tests run, and they tell you whether you broke something. Google's testing blog lists what makes that loop good:
it is <strong>fast</strong>, it is <strong>reliable</strong> (a failure means a real problem), and it <strong>isolates failures</strong> so you can see where the bug is.
Everything in this module serves those three properties.</p>
<p>A widely used checklist for a good unit test is <strong>FIRST</strong>, from Tim Ottinger and Brett Schuchert:</p>
<ul>
<li><strong>Fast</strong>: fast enough that you never hesitate to run them.</li>
<li><strong>Isolated</strong>: a failing test tells you exactly what is wrong, without detective work.</li>
<li><strong>Repeatable</strong>: same result every run, no dependence on the network, the date or what ran before.</li>
<li><strong>Self-validating</strong>: pass or fail, nobody reads logs to decide.</li>
<li><strong>Timely</strong>: written at the right moment, ideally just before the code (lesson 8.5).</li>
</ul>
<p>The class a test is aimed at is the <dfn data-g="system-under-test">system under test</dfn> (SUT). Most tests follow the same three-part shape, called <dfn data-g="arrange-act-assert">Arrange-Act-Assert</dfn>:
set up the data, call the method, check the result. "Given, when, then" from behaviour-driven development is the same idea with different words.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>A test is worth what it costs to run and maintain compared with the bugs it catches. Fast, deterministic tests that check behaviour are cheap. Slow, flaky tests that check implementation details cost more than they save.</p></aside>`
    },
    {
      id: 'levels',
      title: 'Levels: the pyramid, its anti-patterns, and the trophy',
      html: `
<p>Mike Cohn introduced the <dfn data-g="test-pyramid">test pyramid</dfn> in <em>Succeeding with Agile</em>: many unit tests at the bottom, fewer service tests in the middle, very few UI tests on top.
Ham Vocke's article on Martin Fowler's site says the names are dated but the two lessons still hold: <strong>write tests at different granularities</strong>, and <strong>the higher the level, the fewer tests you should have</strong>.</p>
<p>Words like "unit" and "integration" mean different things to different teams. Google sidesteps the argument by also classifying tests by <strong>size</strong>, meaning the resources a test may use:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Allowed?</th><th scope="col">Small</th><th scope="col">Medium</th><th scope="col">Large</th></tr></thead><tbody>
<tr><td>Network</td><td>no</td><td>localhost only</td><td>yes</td></tr>
<tr><td>Database, file system</td><td>no</td><td>yes</td><td>yes</td></tr>
<tr><td>External systems</td><td>no</td><td>discouraged</td><td>yes</td></tr>
<tr><td>Multiple threads, sleep</td><td>no</td><td>yes</td><td>yes</td></tr>
<tr><td>Time limit</td><td>60 s</td><td>300 s</td><td>900 s +</td></tr>
</tbody></table></div>
<p>(Simon Stewart, Google Testing Blog, 2010.) <em>Software Engineering at Google</em> adds that a small test runs in a single process, often on a single thread, which is what makes it fast and deterministic.
Size is separate from <strong>scope</strong>, how much code a test exercises. As a rough guide Google aims for about <strong>80% narrow-scope unit tests, 15% integration tests and 5% end-to-end tests</strong>, counted by number of tests.
An older Google post suggested 70/20/10 as a first guess. The exact numbers matter less than the shape.</p>
<p>Two shapes to avoid, both named in the book:</p>
<ul>
<li><strong>Ice-cream cone</strong>: mostly end-to-end tests, few unit tests. Slow, unreliable, painful. Common when a prototype was rushed into production.</li>
<li><strong>Hourglass</strong>: many unit tests, many end-to-end tests, few integration tests in between. Bugs that a medium test would catch show up late, in slow end-to-end failures. It often comes from tight coupling that makes components hard to start in isolation.</li>
</ul>
<p>The <dfn data-g="testing-trophy">testing trophy</dfn> (Kent C. Dodds, 2018) comes from front-end JavaScript. From bottom to top: static checks (type checker, linter), unit, a thick band of integration, then a little end-to-end.
It grew out of the slogan "Write tests. Not too many. Mostly integration." Dodds frames the choice as return on investment, where the return is confidence and the investment is time, and argues that the more a test resembles real use, the more confidence it gives. That pushes towards integration tests, while the pyramid pushes towards speed.</p>
<p><strong>For a Java backend</strong> a practical mapping is: plain JUnit tests for domain logic (milliseconds each); Spring slice tests and Testcontainers tests for controllers, repositories and messaging (seconds, lesson 14.8); and a handful of end-to-end tests of whole user journeys.
The compiler is your free "static" layer.</p>
<details class="deeper"><summary>🔬 Go deeper: why flaky tests are so expensive</summary><div>
<p>A <dfn data-g="flaky-test">flaky test</dfn> passes and fails without any change to the code. <em>Software Engineering at Google</em> does the arithmetic: if each test has a 0.1% chance of failing wrongly and you run 10,000 tests a day, you investigate about <strong>10 false failures a day</strong>.
Rerunning failures trades CPU for engineer time and only delays the reckoning. Once a team stops trusting red builds, it starts ignoring real failures too.</p>
<p>The usual causes are the clock, thread scheduling, network latency and shared state between tests. The cure is to make tests <dfn data-g="hermetic-test">hermetic</dfn>: each test brings everything it needs, and assumes nothing about the environment or the order tests run in.
Injecting a <code>Clock</code> (lesson 8.5) removes one whole class of flakes.</p>
<p>Google's size labels can also be enforced by tooling, for example by blocking network access in small tests, so that a "unit" test cannot quietly grow into a slow one.</p>
</div></details>`
    },
    {
      id: 'doubles',
      title: 'Test doubles: dummy, stub, spy, mock, fake',
      html: `
<p>A <dfn data-g="test-double">test double</dfn> (think stunt double) is anything you put in place of a real dependency for a test. Gerard Meszaros named five kinds, and Martin Fowler popularised the names.
The key distinction is the direction of data. <strong>Indirect inputs</strong> are values the SUT gets <em>from</em> a dependency, such as a price, an approval or the current time. <strong>Indirect outputs</strong> are calls the SUT makes <em>to</em> a dependency, such as sending an email.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Double</th><th scope="col">What it does</th><th scope="col">Typical Java form</th></tr></thead><tbody>
<tr><td><dfn data-g="dummy-object">Dummy</dfn></td><td>Fills a parameter list. Never actually used on this path.</td><td><code>null</code> if allowed, or a lambda that throws if called</td></tr>
<tr><td><dfn data-g="test-stub">Stub</dfn></td><td>Feeds canned <em>indirect inputs</em> to the SUT.</td><td><code>(id, amount) -&gt; APPROVED</code>, or Mockito <code>when(...).thenReturn(...)</code></td></tr>
<tr><td><dfn data-g="test-spy">Spy</dfn></td><td>A stub that also <em>records</em> the calls it receives, so the test can check the indirect outputs afterwards.</td><td>A hand-written class with a <code>List</code> of calls</td></tr>
<tr><td><dfn data-g="mock-object">Mock</dfn></td><td>Is told which calls to <em>expect</em>, and fails the test if the calls are wrong.</td><td>Mockito <code>mock()</code> plus <code>verify(...)</code></td></tr>
<tr><td><dfn data-g="fake-object">Fake</dfn></td><td>A real, working but lightweight implementation that would not suit production.</td><td>An in-memory repository backed by a <code>HashMap</code></td></tr>
</tbody></table></div>
<p><strong>Watch the vocabulary clash.</strong> Mockito's <code>mock()</code> creates an object you can use as a dummy, a stub or a mock, depending on what you do with it. Mockito's <code>spy()</code> wraps a <em>real</em> object and lets you override some methods (a "partial mock", lesson 8.3).
That is not what Meszaros means by a spy.</p>
<div class="callout"><span class="callout-title">Worked example: one double per dependency</span>
<p><code>OrderService.pay(orderId)</code> loads an order, charges it, marks it <code>PAID</code> with a timestamp, saves it, and emails a receipt. It has four dependencies, and each gets the double that fits its job:</p>
<pre><code class="language-java">class OrderServiceTest {
    // Indirect input (time): Clock.fixed always returns the same instant
    final Clock clock = Clock.fixed(Instant.parse("2026-12-03T10:00:00Z"), ZoneOffset.UTC);
    // Fake: a real, working repository that keeps orders in a HashMap
    final InMemoryOrderRepository repo = new InMemoryOrderRepository();
    // Mock: we will verify the one side effect that matters
    final EmailSender email = mock(EmailSender.class);

    @BeforeEach void seed() { repo.save(new Order("o-42", "ada@example.com", new BigDecimal("80.00"))); }

    @Test void approvedPaymentMarksOrderPaidAndSendsOneReceipt() {
        PaymentGateway approve = (id, amount) -&gt; PaymentGateway.Result.APPROVED;   // stub
        OrderService service = new OrderService(clock, repo, approve, email);

        Order order = service.pay("o-42");                                          // act

        assertEquals(Order.Status.PAID, order.status());                            // state first
        assertEquals(Instant.parse("2026-12-03T10:00:00Z"),
                     repo.findById("o-42").orElseThrow().paidAt());
        verify(email, times(1)).sendReceipt("ada@example.com", "o-42");            // then the side effect
    }

    @Test void cancelNeedsNoGatewayOrEmail() {
        PaymentGateway dummyGateway = (id, amount) -&gt; { throw new AssertionError("dummy: must not be called"); };
        EmailSender dummyEmail = (to, id) -&gt; { throw new AssertionError("dummy: must not be called"); };
        Order order = new OrderService(clock, repo, dummyGateway, dummyEmail).cancel("o-42");
        assertEquals(Order.Status.CANCELLED, order.status());
    }
}</code></pre>
<p>Run on JDK 25 with JUnit 6.1.3 and Mockito 5.25.0, all tests pass. The approved order ends with <code>status=PAID paidAt=2026-12-03T10:00:00Z</code>. A declined charge leaves <code>status=DECLINED paidAt=null</code>, and <code>verifyNoInteractions(email)</code> passes.
A hand-written recording spy in place of the Mockito mock captured <code>[ada@example.com:o-42]</code>.</p>
<p>What kind of double is <code>Clock.fixed</code>? It controls an indirect input, so by Meszaros's definitions it does a stub's job. It is also a genuine <code>Clock</code> shipped by the JDK, which is why some people call it a fake. The job matters more than the label.</p></div>
<h3>State or behaviour verification?</h3>
<p><dfn data-g="state-verification">State verification</dfn> checks the result: the order is <code>PAID</code>. <dfn data-g="behaviour-verification">Behaviour verification</dfn> checks the calls the SUT made: <code>sendReceipt</code> was called once.
Fowler points out that of all the doubles, only mocks insist on behaviour verification. <em>Software Engineering at Google</em> recommends <strong>preferring state testing</strong>, and using interaction checks mainly for calls that change state somewhere else: sending an email, publishing an event, charging a card.
Verifying a <em>query</em>, such as <code>repo.findById</code>, is usually redundant, because if the SUT had not called it the result would already be wrong.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (notes, JUnit p.8): "Mockito is mainly a behaviour verification framework"</span>
<p>Mockito can verify calls, but in good tests it is mostly used for <em>stubbing</em>, so the test can then check state. The notes' own first example (p.4) stubs <code>add(10, 20)</code> to return 30, asserts the result is 30, and then also verifies <code>add(10, 20)</code> was called.
The verify adds nothing: if the call had not happened, the result would have been 0 and the assertion would already fail. Every extra <code>verify</code> pins down <em>how</em> the code works, and the test breaks when you refactor.</p></aside>`
    },
    {
      id: 'which-double',
      title: 'Which double, at which level?',
      html: `
<p>Google's advice on choosing, in order of preference: use the <strong>real implementation</strong> when it is fast, deterministic and has simple dependencies; otherwise a <strong>fake</strong>; otherwise <strong>stubbing</strong>; and <strong>interaction testing</strong> only for side effects.
They call this "prefer realism over isolation": a real collaborator lets the test catch bugs in it too, which is what you want. Mockito's own wiki adds three rules: don't mock value objects, don't mock everything, and don't mock a type you don't own.</p>
<p>Walk through the tree for each of these six dependencies and compare your answers: a <code>BigDecimal</code> tax calculation, a <code>Clock</code>, the <code>PaymentGateway</code>, the <code>OrderRepository</code>, the <code>EmailSender</code>, and a cloud SDK client used to upload invoices.</p>`,
      widget: {
        type: 'decision',
        title: 'Which test double?',
        intro: '<p>Describe one dependency of the class you are testing. The recommendations follow <em>Software Engineering at Google</em> ch. 13, Meszaros\'s definitions and the Mockito wiki.</p>',
        start: 'q1',
        nodes: {
          q1: { q: 'Is the dependency a value or a simple, fast, deterministic object (BigDecimal, LocalDate, a List, a domain entity, a pure calculator)?', options: [{ label: 'Yes', result: 'real' }, { label: 'No', next: 'q2' }] },
          q2: { q: 'Does it supply the current time, random numbers or fresh IDs?', options: [{ label: 'Yes', result: 'clock' }, { label: 'No', next: 'q3' }] },
          q3: { q: 'Does the code path under test call it at all?', options: [{ label: 'No, it only has to be passed in', result: 'dummy' }, { label: 'Yes', next: 'q4' }] },
          q4: { q: 'Who owns its interface?', options: [{ label: 'We do (our repository, gateway or sender interface)', next: 'q5' }, { label: 'A third party (an SDK client, HttpClient, JdbcTemplate)', result: 'wrap' }] },
          q5: { q: 'What does the code under test need from it here?', options: [{ label: 'Data it returns (a lookup, a price, an approval)', next: 'q6' }, { label: 'A side effect it performs (email, event, payment, audit)', result: 'mock' }] },
          q6: { q: 'Is there, or could you cheaply write, a working in-memory version?', options: [{ label: 'Yes', result: 'fake' }, { label: 'No, it is complex or remote', result: 'stub' }] }
        },
        results: {
          real: { title: 'Use the real thing', html: '<p>Value objects and pure logic are fast and deterministic, so a double only adds code and can hide bugs. Google\'s book names money, dates, addresses and collections as examples, and the Mockito wiki says plainly "don\'t mock value objects". If they are hard to build, write a test builder or factory method. <strong>Level:</strong> small unit test.</p>' },
          clock: { title: 'Inject it, then fix it in the test', html: '<p>Time, randomness and ID generation are hidden inputs that make tests flaky. Pass a <code>Clock</code> in through the constructor and use <code>Clock.fixed(...)</code> in tests. The <code>Clock</code> javadoc calls passing a clock in "best practice". Do the same with a seeded random generator or an ID supplier. In Meszaros\'s terms these are stubs for an indirect input. Avoid <code>mockStatic(LocalDate.class)</code> (lessons 8.3 and 8.5). <strong>Level:</strong> small unit test.</p>' },
          dummy: { title: 'Pass a dummy', html: '<p>Pass <code>null</code> if the constructor allows it, or a lambda that throws <code>AssertionError("dummy: must not be called")</code>, so the test fails loudly if the path changes. Our <code>cancel()</code> test does exactly that. If you need many dummies, the class may have too many responsibilities.</p>' },
          wrap: { title: 'Wrap it behind your own interface', html: '<p>"Don\'t mock a type you don\'t own" (Mockito wiki): a mocked SDK passes the tests even after an upgrade changes its real behaviour, and it often needs a pile of nested mocks. Write a thin adapter with an interface in <em>your</em> terms (<code>InvoiceStorage.upload(invoice)</code>). Stub or fake <em>that</em> in unit tests, and test the adapter against the real service, or a local stand-in such as a Testcontainers container, in a medium-size integration test (lesson 14.8).</p>' },
          mock: { title: 'Mock it and verify the one side effect', html: '<p>The behaviour you care about is a call that changes the outside world, so check it: <code>verify(email).sendReceipt("ada@example.com", "o-42")</code>, or a hand-written recording spy. Verify only the calls that matter, check state first, and do not add <code>verifyNoMoreInteractions</code> by reflex: each extra check couples the test to the implementation. <strong>Level:</strong> unit test; the real sender gets its own integration test.</p>' },
          fake: { title: 'Use a fake', html: '<p>A fake such as <code>InMemoryOrderRepository</code> behaves like the real thing, so tests can save and then read back. It also keeps working when the SUT starts calling a different method of the repository, where stubs would break. Google suggests running the same contract tests against the fake and the real implementation so the two cannot drift. The real JPA or JDBC repository still needs an integration test against a real database (Testcontainers, lesson 14.8).</p>' },
          stub: { title: 'Stub it', html: '<p>Give the SUT the canned answer it needs: a lambda for a one-method interface, or <code>when(gateway.charge(...)).thenReturn(APPROVED)</code>. Stub only what this test needs. Google\'s warning sign: if you have to step through the SUT in your head to understand why each stub is there, the test is too coupled to the implementation.</p>' }
        }
      }
    },
    {
      id: 'what-to-test',
      title: 'What to test, and what not to',
      html: `
<p><strong>Test behaviour through the public API.</strong> <em>Software Engineering at Google</em> calls a test <dfn data-g="brittle-test">brittle</dfn> when it fails after a change that introduced no bug. The main defence is to call the code the way its real callers do.
Private methods are implementation details: test them through the public method that uses them. If a private method is so complex that you want to test it directly, it may be a separate class.</p>
<p><strong>Skip trivial code.</strong> Vocke's article argues there is nothing to gain from testing plain getters and setters. Spend the effort on branches, calculations, boundaries and error paths.</p>
<p><strong>Coverage is a signal, not a goal.</strong> Google warns that a coverage target such as 80% soon becomes the goal itself. A line can be "covered" by a test with no meaningful assertion. Lesson 8.4 shows mutation testing, which measures whether tests actually detect changes.</p>
<p><strong>Sociable or solitary?</strong> A solitary unit test replaces every collaborator with a double. A sociable one lets the SUT use its real collaborators and replaces only the slow or side-effecting ones (terms from Jay Fields, via Vocke). The two schools behind this are covered in lesson 8.5: classicists use real objects where possible, mockists mock every collaborator with interesting behaviour.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Mocking value objects or types you don't own.</strong> Mock your own interfaces. Build real values, and wrap third-party APIs.</li>
<li><strong>Verifying every call.</strong> Check state. Verify only side effects that matter.</li>
<li><strong><code>main</code> methods used as "tests".</strong> The notes demonstrate code with programs such as <code>SingletonSerializedTest</code> (Design Patterns p.5) and <code>TestOneToMany</code> (Hibernate p.12). They print output for a human to read. They fail the S in FIRST (self-validating), and no build runs them. Write a JUnit test with assertions instead.</li>
<li><strong>Testing private methods via reflection</strong>, or making them public only for the test.</li>
<li><strong>Asserting on unspecified behaviour</strong>, such as the iteration order of a <code>HashMap</code> (lesson 3.3). The test passes today and breaks on another JDK.</li>
<li><strong>An ice-cream-cone suite</strong>: covering logic with slow end-to-end tests that a unit test could check in milliseconds.</li>
</ul></aside>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"How do you decide between a unit and an integration test for a repository query?" The query's correctness depends on the real database: its SQL dialect, indexes, constraints and the ORM mapping. A mocked repository only proves you called a method. So test the query in an integration test against the real database engine (Testcontainers, 14.8). Then use a fake or a stub of the repository when unit-testing the services that call it.</li>
<li>"What's the difference between a mock and a stub?" A stub feeds inputs and you check state; a mock checks calls (behaviour). Mention Meszaros and Fowler, and that Mockito uses "mock" for both.</li>
<li>Senior: "Our suite takes 25 minutes. What do you do?" Measure first: which tests are slow, which are flaky. Push logic checks down to unit tests, replace broad end-to-end checks with slice or contract tests, fix or quarantine flaky tests, and keep a few end-to-end journeys.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Good tests are fast, reliable and isolate failures (FIRST: Fast, Isolated, Repeatable, Self-validating, Timely).',
    'Pyramid: many small tests, fewer integration tests, very few end-to-end tests. Google aims for about 80/15/5 by scope. Avoid the ice-cream cone and the hourglass.',
    'Five doubles: a dummy fills a slot, a stub feeds inputs, a spy records calls, a mock verifies expected calls, and a fake is a lightweight working implementation.',
    'Prefer the real thing, then a fake, then a stub. Use interaction checks (mocks) for side effects only.',
    'Prefer state verification. Each extra <code>verify</code> couples the test to the implementation.',
    'Test behaviour through public APIs. Inject time and randomness so tests stay deterministic.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'A constructor needs a <code>PaymentGateway</code>, but the <code>cancel()</code> path you are testing never touches it. What kind of double do you pass?',
      choices: ['A dummy', 'A stub', 'A fake', 'A mock'], answer: 0,
      explain: '<p>A dummy only fills the parameter. Making it throw if called (as in our <code>cancel</code> test) turns a silent assumption into a loud failure.</p>' },
    { id: 'q2', type: 'mcq', prompt: 'An <code>InMemoryOrderRepository</code> stores orders in a <code>HashMap</code> and really saves and finds them. Which double is it?',
      choices: ['A stub', 'A fake', 'A spy', 'A dummy'], answer: 1,
      explain: '<p>A fake is a working implementation that takes a shortcut (memory instead of a database), so it would not suit production. A stub only returns canned answers.</p>' },
    { id: 'q3', type: 'tf', prompt: 'An object created with Mockito\'s <code>spy()</code> is what Meszaros calls a Test Spy.', answer: false,
      explain: '<p>False. Meszaros\'s spy is a stub that records the calls it receives. Mockito\'s <code>spy()</code> wraps a real object and lets you override some methods: a partial mock.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'In <code>OrderService.pay</code>, which interaction is worth verifying with <code>verify(...)</code>?',
      choices: ['<code>emailSender.sendReceipt(...)</code>', '<code>repo.findById(...)</code>', '<code>order.total()</code>', '<code>clock.instant()</code>'], answer: 0,
      explain: '<p>Sending a receipt changes the outside world and leaves no state in the SUT, so checking the call is the only way to see it. The others are queries: if they were skipped, the state assertions would already fail.</p>' },
    { id: 'q5', type: 'fill', prompt: 'In Google\'s test-size scheme, which size may not use the network, a database, the file system, sleeps or multiple threads? (one word)',
      answer: 'small', accept: ['Small', 'small test', 'small tests'],
      explain: '<p>Small tests run in one process, usually on one thread, with a 60-second limit. Medium tests may use localhost and a database; large tests may use anything.</p>' },
    { id: 'q6', type: 'scenario', stem: '<p>The CI suite takes 25 minutes. 400 of its 600 tests start the whole application with <code>@SpringBootTest</code> and call HTTP endpoints to check things like discount maths and validation rules. Developers have stopped running tests locally.</p>',
      prompt: 'What is the best first move?',
      choices: ['Move logic checks down into plain unit tests and slice tests, keeping a few end-to-end journeys', 'Buy faster CI machines and run the same tests', 'Delete the slowest 200 tests', 'Rerun failed tests automatically three times'], answer: 0,
      explain: '<p>This is the ice-cream cone. Discount maths needs no web server: a unit test checks it in milliseconds. Faster hardware hides the shape problem, deleting tests loses coverage, and reruns only hide flakiness.</p>' },
    { id: 'q7', type: 'scenario', stem: '<p>A Spring Data repository has a custom JPQL query with a join and a date filter. A teammate wants to unit-test it with a mocked <code>EntityManager</code>.</p>',
      prompt: 'What do you suggest?',
      choices: ['An integration test against the real database engine (e.g. Testcontainers)', 'A Mockito test that verifies <code>createQuery</code> was called with the right string', 'No test: the framework is already tested', 'A test against an in-memory fake of the repository'], answer: 0,
      explain: '<p>The behaviour under test is the query itself, and only the real database can check it. Mocking the EntityManager tests a type you don\'t own and proves only that a string was passed. A fake of the repository is great for testing the <em>callers</em>, but it never runs the query.</p>' },
    { id: 'q8', type: 'tf', prompt: '<em>Software Engineering at Google</em> recommends using the real implementation of a dependency when it is fast, deterministic and has simple dependencies.', answer: true,
      explain: '<p>True: "prefer realism over isolation". A test that uses real collaborators also catches their bugs. Doubles come in when the real thing is slow, nondeterministic or hard to build.</p>' },
    { id: 'q9', type: 'fill', prompt: 'Each of 10,000 tests run per day has a 0.1% chance of failing wrongly. About how many false failures do you investigate per day?',
      answer: '10', accept: ['ten', '~10', 'about 10'],
      explain: '<p>10,000 × 0.001 = 10 a day, the example from <em>Software Engineering at Google</em>. That is why flakiness must be driven close to zero, not just tolerated.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Dummy', back: 'Fills a parameter list; never used on the tested path. Pass null or a lambda that throws if called.' },
    { id: 'f2', front: 'Stub', back: 'Feeds canned indirect inputs (return values) to the SUT. You then check state.' },
    { id: 'f3', front: 'Spy (Meszaros)', back: 'A stub that also records the calls it receives, so the test can inspect the indirect outputs afterwards.' },
    { id: 'f4', front: 'Mock', back: 'Pre-programmed with expected calls and fails if they are wrong. This is behaviour verification. Mockito: mock() + verify().' },
    { id: 'f5', front: 'Fake', back: 'A real, working, lightweight implementation that would not suit production, e.g. an in-memory repository.' },
    { id: 'f6', front: 'State vs behaviour verification', back: 'State: assert on results. Behaviour: verify the calls made. Prefer state; verify only side effects.' },
    { id: 'f7', front: 'Test pyramid: the two rules worth keeping', back: 'Write tests at different granularities; the higher the level, the fewer tests.' },
    { id: 'f8', front: 'Ice-cream cone vs hourglass', back: 'Cone: mostly end-to-end tests, few unit tests. Hourglass: many unit and end-to-end tests, few integration tests in the middle.' },
    { id: 'f9', front: 'Google test sizes', back: 'Small: one process, no I/O, 60 s. Medium: localhost, DB, files, 300 s. Large: anything, 900 s +.' },
    { id: 'f10', front: 'FIRST', back: 'Fast, Isolated, Repeatable, Self-validating, Timely (Ottinger and Schuchert).' },
    { id: 'f11', front: 'Testing trophy', back: 'Dodds, 2018: static, unit, a thick band of integration, a little end-to-end. "Write tests. Not too many. Mostly integration."' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Test plan for OrderService.</strong> <code>OrderService(Clock, OrderRepository, PaymentGateway, EmailSender)</code> has <code>pay(id)</code> and <code>cancel(id)</code>. List the tests you would write, the double you would use for each dependency in each test, what you would assert, and which test(s) belong at integration level.</p>',
      hint: '<p>Cover approved, declined, unknown order and cancel. Ask of each dependency: input or output? Owned by us?</p>',
      solution: '<ul><li><strong>pay approved</strong>: fixed Clock, fake repo, stub gateway returning APPROVED, mock email. Assert status PAID and paidAt equal to the fixed instant (read back from the repo), then verify one <code>sendReceipt</code>.</li><li><strong>pay declined</strong>: same, stub returns DECLINED. Assert status DECLINED and paidAt null, then <code>verifyNoInteractions(email)</code>.</li><li><strong>unknown order</strong>: empty fake repo. <code>assertThrows(IllegalArgumentException.class, ...)</code>. Gateway and email are dummies.</li><li><strong>cancel</strong>: gateway and email are dummies that throw if called. Assert CANCELLED.</li><li><strong>Integration level</strong>: the real JPA repository against PostgreSQL in Testcontainers, the real payment adapter against a sandbox or stub server, and the email adapter against a local SMTP container.</li></ul><p>The four unit tests are the ones we ran on JDK 25; all pass.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Trim an over-specified test.</strong> The notes\' <code>CalculatorTest</code> stubs <code>mathService.add(10, 20)</code> to return 30, calls <code>calc.add(10, 20)</code>, asserts 30, and then calls <code>verify(mathService, times(1)).add(10, 20)</code>. Which line can go, and why? What would a more useful test of <code>Calculator</code> look like if <code>MathService</code> were a pure function?</p>',
      solution: '<p>Drop the <code>verify</code>. <code>add</code> is a query: if <code>Calculator</code> had not called it, the stubbed 30 could not come back and the assertion would already fail. If <code>MathService</code> is pure and fast, don\'t mock it at all. Use the real implementation and assert <code>calc.add(10, 20) == 30</code>, plus edge cases such as negative numbers and overflow. A double adds value only when the dependency is slow, nondeterministic or has side effects.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'JUnit_Mockito_29Dec25.pdf', pages: '4, 8', note: 'CalculatorTest; "mainly a behaviour verification framework"; corrected' },
    { kind: 'pdf', file: 'Design_Patterns_29Dec25.pdf', pages: '5', note: 'main-method "test" (SingletonSerializedTest)' },
    { kind: 'pdf', file: 'Hibernate_29Dec25.pdf', pages: '12, 14', note: 'main-method "tests" (TestOneToMany, TestManyToMany)' },
    { kind: 'web', title: 'The Practical Test Pyramid (Ham Vocke, 2018)', publisher: 'martinfowler.com', url: 'https://martinfowler.com/articles/practical-test-pyramid.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'TestDouble (bliki, 2006)', publisher: 'Martin Fowler', url: 'https://martinfowler.com/bliki/TestDouble.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Mocks Aren\'t Stubs (2007)', publisher: 'Martin Fowler', url: 'https://martinfowler.com/articles/mocksArentStubs.html', retrieved: '2026-12-08' },
    { kind: 'note', title: 'Gerard Meszaros, xUnit Test Patterns (xunitpatterns.com)', note: 'Pages Test Double, Dummy Object, Test Stub, Test Spy, Mock Object and Fake Object at http://xunitpatterns.com/ (the site has no HTTPS), retrieved 2026-12-08. Source of the indirect-input / indirect-output definitions.' },
    { kind: 'web', title: 'Test Sizes (Simon Stewart, 2010)', publisher: 'Google Testing Blog', url: 'https://testing.googleblog.com/2010/12/test-sizes.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Just Say No to More End-to-End Tests (Mike Wacker, 2015)', publisher: 'Google Testing Blog', url: 'https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Software Engineering at Google, ch. 11 Testing Overview', publisher: 'Abseil / O\'Reilly (free online edition)', url: 'https://abseil.io/resources/swe-book/html/ch11.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Software Engineering at Google, ch. 12 Unit Testing', publisher: 'Abseil / O\'Reilly (free online edition)', url: 'https://abseil.io/resources/swe-book/html/ch12.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Software Engineering at Google, ch. 13 Test Doubles', publisher: 'Abseil / O\'Reilly (free online edition)', url: 'https://abseil.io/resources/swe-book/html/ch13.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'The Testing Trophy and Testing Classifications', publisher: 'Kent C. Dodds', url: 'https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications', retrieved: '2026-12-08' },
    { kind: 'web', title: 'F.I.R.S.T (Tim Ottinger, Brett Schuchert)', publisher: 'Agile in a Flash', url: 'https://agileinaflash.blogspot.com/2009/02/first.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'How to write good tests', publisher: 'Mockito wiki (GitHub)', url: 'https://github.com/mockito/mockito/wiki/How-to-write-good-tests', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Clock (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/Clock.html', retrieved: '2026-12-08' },
    { kind: 'note', title: 'Verified by running', note: 'OrderServiceTest (approved, declined, cancel with dummies, hand-written spy) run as JUnit 6.1.3 + Mockito 5.25.0 tests with Maven Surefire 3.6.1 on Eclipse Temurin 25.0.5.1, 2026-12-08.' }
  ]
});
