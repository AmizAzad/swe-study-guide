# Phase 4 notes — group g8 (lessons 8.1, 8.2, 8.3, 8.5)

Date: 2026-12-08 (used as the retrieval date for everything fetched in this phase).
Toolchain for every run: Eclipse Temurin 25.0.5.1 (`$USERPROFILE/.jdks/jdk-25.0.5.1+2`), Maven 3.9.6, JUnit 6.1.3 (BOM + `junit-jupiter`),
Mockito 5.25.0 (`mockito-junit-jupiter`), maven-surefire-plugin 3.6.1, maven-compiler-plugin 3.14.0 (`release` 25).
Verification project: `SCRATCH/verify/g8/` (SCRATCH = the session scratchpad named in AUTHORING.md). Logs: `run-*.log` in that folder.
Cached pages: `SCRATCH/web/g8/*.html|txt`. Mockito sources/javadoc jars: `SCRATCH/dl_g8/`.

## Files written
- `content/lessons/m08/8.1.js`, `8.2.js`, `8.3.js`, `8.5.js` (8.4 is Senior and not in this group; old 8.4 moved to 14.8)
- `_research/phase4/glossary-g8.json` (31 new terms; all used by at least one lesson)
- No bespoke simulator. Widgets: 8.1 decision ("which test double?"); 8.2 stepper (lifecycle) + codecompare (notes' Surefire config);
  8.3 tableviz (mock vs spy vs real) + codecompare (notes' Mockito snippets); 8.5 stepper (red-green-refactor) + codecompare (untestable vs testable).

## Versions re-checked on Maven Central (2026-12-08)
- junit-bom: latest `6.2.0-M1` (milestone, lastUpdated 2026-11-27); latest GA still 6.1.3 (docs.junit.org/current = 6.1.3).
- mockito-core: 5.25.0. mockito-inline: latest 5.2.0 (lastUpdated 2023-03-09). `mockito-inline-5.11.0.pom` → HTTP 404; `5.2.0.pom` → 200.
- maven-surefire-plugin: 3.6.1.

## New sources (researched in this phase, all retrieved 2026-12-08)
8.1 (NEW topic)
1. Ham Vocke, "The Practical Test Pyramid" (2018) — https://martinfowler.com/articles/practical-test-pyramid.html — Cohn's pyramid (Succeeding with Agile), two takeaways, ice-cream cone, sociable/solitary (Jay Fields), don't test trivial code, AAA / given-when-then.
2. Martin Fowler, "TestDouble" bliki (2006) — https://martinfowler.com/bliki/TestDouble.html — five doubles.
3. Martin Fowler, "Mocks Aren't Stubs" (2007) — https://martinfowler.com/articles/mocksArentStubs.html — state vs behaviour verification, "only mocks insist upon behavior verification", classical vs mockist, Detroit/London, outside-in vs middle-out, coupling to implementation, Fowler is a classicist.
4. Gerard Meszaros, xunitpatterns.com: Test Double, Dummy Object, Test Stub, Test Spy, Mock Object, Fake Object — http://xunitpatterns.com/… — indirect inputs/outputs, control/observation points. Cited as a `note` source because the site has no HTTPS (validator requires https for `web`).
5. Simon Stewart, "Test Sizes" (Google Testing Blog, 2010-12-13) — https://testing.googleblog.com/2010/12/test-sizes.html — Small/Medium/Large table, 60/300/900+ s.
6. Mike Wacker, "Just Say No to More End-to-End Tests" (2015-04-22) — https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html — fast/reliable/isolates failures; 70/20/10; ice-cream cone, hourglass.
7. Software Engineering at Google ch. 11 (Adam Bender) — https://abseil.io/resources/swe-book/html/ch11.html — size vs scope, small = single process, 80/15/5, ice-cream cone/hourglass, flaky arithmetic (0.1% × 10,000/day = 10/day), hermetic, coverage as goal.
8. SWE at Google ch. 12 (Erik Kuefler) — …/ch12.html — brittle test definition, test via public APIs, test state not interactions.
9. SWE at Google ch. 13 (Andrew Trenk, Dillon Bly) — …/ch13.html — prefer real implementations (fast, deterministic, simple deps), realism over isolation, fakes + contract tests, stubbing appropriateness, prefer state testing, interaction testing for state-changing functions, "classical testing".
10. Kent C. Dodds, "The Testing Trophy and Testing Classifications" (2021) — https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications — trophy tweet Feb 2018, "Write tests. Not too many. Mostly integration." (Rauch), unit/integration definitions, confidence vs time.
11. Tim Ottinger, "F.I.R.S.T" (Agile in a Flash; source Brett Schuchert & Tim Ottinger) — https://agileinaflash.blogspot.com/2009/02/first.html.
12. Mockito wiki, "How to write good tests" — https://github.com/mockito/mockito/wiki/How-to-write-good-tests — don't mock types you don't own / value objects / everything.
13. `Clock` javadoc (SE 25) — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/Clock.html — "best practice … pass a Clock", `fixed`.

8.5 (NEW topic)
14. Kent Beck, "Canon TDD" (2023-12-11) — https://tidyfirst.substack.com/p/canon-tdd — five steps, test list, listed mistakes, "two hats", "Duplication is a hint, not a command."
15. Martin Fowler, "TestDrivenDevelopment" bliki (revised 2023-12-11) — https://martinfowler.com/bliki/TestDrivenDevelopment.html — Beck, late 1990s, XP; test list then red-green-refactor; interface-first benefit; skipping refactor = most common mistake.
16. Robert C. Martin, "The Three Rules of TDD" — http://butunclebob.com/ArticleS.UncleBob.TheThreeRulesOfTdd — cited as a `note` source (no HTTPS).
17. Michael Feathers, "Seams" (InformIT excerpt of *Working Effectively with Legacy Code*, 2005) — https://www.informit.com/articles/article.aspx?p=359417&seqNum=2 — seam definition (quoted, 17 words), object seam.

8.2 / 8.3 (re-fetched or new primary docs)
18. JUnit 6.0.0 release notes — https://docs.junit.org/6.0.0/release-notes/ — baselines, unified versions, FastCSV, Surefire < 3.0.0 removed, Alphanumeric removed, @TestMethodOrder inheritance by @Nested, nested order "deterministic but intentionally nonobvious".
19. JUnit User Guide 6.1.3 pages: test-instance-lifecycle, timeouts, tags (running-tests/tags.html), migrating-from-junit4, relative execution order of user code and extensions (wrapping behaviour), built-in extensions (@TempDir), keeping state in extensions (Store), assertions (preemptive timeouts).
20. Maven Surefire 3.6.1 "Using JUnit Platform" — groups/excludedGroups; since 3.6.0 the JUnit Platform is the unified mechanism.
21. Maven Failsafe plugin overview — https://maven.apache.org/surefire/maven-failsafe-plugin/ — integration-test / verify phases.
22. Mockito 5.25.0 sources jar and javadoc jar (Maven Central) — `DefaultStubbingLookupListener` (mismatch only reported when stub and call are in different source files; stubbed invocations marked verified), `PotentialStubbingProblem` javadoc, `MockitoAnnotations.initMocks` is `@Deprecated`, `ArgumentMatchers` javadoc NPE auto-unboxing caveat.
Phase-2 sources reused without re-fetch (retrieved 2026-12-02): JUnit parameterized page, surefire test-mojo page.

## Verification programs and key outputs (`SCRATCH/verify/g8`)
Default run (`mvn test`, excludes tags `demofail`,`tddred`): 63 tests, 0 failures, BUILD SUCCESS (after parking `NonStaticBeforeAllTest`).

8.1 — `g8.shop.OrderServiceTest`
- approved: `status=PAID paidAt=2026-12-03T10:00:00Z`; verify(email, times(1)) passes.
- declined: `status=DECLINED paidAt=null`; verifyNoInteractions(email) passes.
- cancel with throwing dummies: `status=CANCELLED`. Hand-written spy recorded `[ada@example.com:o-42]`.

8.2 — `g8.jx.*`
- PER_METHOD log: @BeforeAll(static) → ctor#1 → BE → test1 → AE → ctor#2 → BE → test2 → AE → ctor#3 → Inner ctor (outer #3) → outer BE → inner BE → test3 → inner AE → outer AE → @AfterAll (3 distinct identity hashes).
- PER_CLASS: ctor once, non-static @BeforeAll, counter 1 then 2.
- Extension order (LoggingExtension + MockitoExtension): ext beforeAll → @BeforeAll → ctor (@Mock null) → ext beforeEach → @BeforeEach (@Mock set) → ext beforeTestExecution → test (ParameterResolver clock 2026-12-05T10:00:00Z) → ext afterTestExecution → @AfterEach → ext afterEach → @AfterAll → ext afterAll.
- Assertions: `For input string: "12x"`; assertThrows(RuntimeException) caught UnsupportedOperationException; assertThrowsExactly message `Unexpected exception type thrown, expected: <java.lang.RuntimeException> but was: <java.lang.UnsupportedOperationException>`; `sum of 2 and 1 ==> expected: <4> but was: <3>` (AssertionFailedError); assertAll → `MultipleFailuresError: order (2 failures)`; BigDecimal: equals false, compareTo 0, `expected: <0> but was: <0.00>`.
- assertTimeout(100 ms, sleep 300) → `execution exceeded timeout of 100 ms by 224 ms` (~331 ms); assertTimeoutPreemptively(100 ms, sleep 3000) → `execution timed out after 100 ms` (~129 ms).
- @Timeout (demofail): `defaultUnitIsSeconds() timed out after 1 second`; `millis() timed out after 200 milliseconds`; @Timeout(2) with 1.5 s sleep passed.
- @CsvSource 0.01→4.99, 49.99→4.99, 50.00→0.00, 50.01→0.00; @NullAndEmptySource+@ValueSource → null, "", " ", "\t"; @EnumSource SATURDAY, SUNDAY; @MethodSource 2 runs.
- Non-static @BeforeAll without PER_CLASS: discovery error `@BeforeAll method '…setUp()' must be static unless the test class is annotated with @TestInstance(Lifecycle.PER_CLASS).` and the whole run failed (`Tests run: 0`, BUILD FAILURE) although the class was tagged `demofail` and excluded.
- Message-first (javac 25 + java): `assertEquals("status should be PAID", expected, actual)` with Strings compiles and fails `PAID ==> expected: <status should be PAID> but was: <PAID>`; with ints it does not compile (`no suitable method found for assertEquals(String,int,int)`). Side observation: with junit-platform-commons missing from the classpath, javac 25.0.5.1 crashed with an NPE in `Flow$AssignAnalyzer` (not used in the lesson).
- `MethodOrderer$Alphanumeric` absent from junit-jupiter-api-6.1.3.jar; `ParameterizedClass`, `FieldSource` present.
- Tag runs (`verify/g8/tags`, 8 tests: t1 fast, t2 fast+critical, t3 slow, t4 slow+database, t5 integration, t6 integration+slow, t7/t8 untagged):
  - `<includeTags>fast, critical</includeTags>` → `[WARNING] Parameter 'includeTags' is unknown for plugin 'maven-surefire-plugin:3.6.1:test (default-test)'`, 8 run.
  - `-DincludeTags=fast` → 8, no warning. `-DexcludeTags=slow,database` → 8, no warning.
  - `-Dgroups=fast` → t1,t2. `"fast & !critical"` → t1. `"fast | integration"` → t1,t2,t5,t6. `"integration & !slow"` → t5. `"integration & !disabled"` → t5,t6.
  - `-DexcludedGroups=slow` → t1,t2,t5,t7,t8; `slow,database` and `"slow | database"` → same 5.
  - `"none()"` → t7,t8. Property profile with `any()` → 6 (untagged excluded); `any() | none()` → 8.
  - POM `<groups>fast | critical</groups>` → t1,t2, and `-Dgroups=slow` is ignored (still 2): POM value wins.
  - `<groups>${test.groups}</groups>`: default → 2; `-Dtest.groups=slow` → 3 (t3,t4,t6); `-Dtest.groups=any()` + `-DexcludedGroups="slow | database"` → t1,t2,t5; ci profile `-Dtest.excluded=slow` → 5; `-Dtest.groups=fast` → 2.

8.3 — `g8.mk.*`
- mock/spy/real after add("a"): size 0/1/1; get(0) null/a; doReturn(100).when(spy).size() → 100, spy.get(0) still a.
- when(spy.get(5)) → `IndexOutOfBoundsException: Index 5 out of bounds for length 0`; doReturn("x") → x.
- argThat on int → `NullPointerException: Cannot invoke "java.lang.Integer.intValue()" because the return value of "org.mockito.Mockito.argThat(org.mockito.ArgumentMatcher)" is null`; next Mockito call → `InvalidUseOfMatchersException: Misplaced or misused argument matcher detected here`; intThat: get(5)=Hello, get(4)=null.
- doAnswer String on List.add → `ClassCastException: class java.lang.String cannot be cast to class java.lang.Boolean`; on greet → `x processed`; boolean-returning answer → true, `[x processed]`.
- anyString: greet(null) → null; any(): greet(null) → hit. Mixed matchers → `Invalid use of argument matchers! 2 matchers expected, 1 recorded`; eq(5): add(1,5)=9, add(1,6)=0.
- RETURNS_DEFAULTS: int 0, Integer 0, boolean false, String null, List [], Map {}, Optional.empty, Stream count 0, int[] null.
- consecutive 1,2,3,3; thenThrow: a then `boom`.
- verify failures: WantedButNotInvoked, TooManyActualInvocations ("Wanted 1 time"), VerificationInOrderFailure; verify(timeout(1000)) passed after ~121 ms.
- final class TaxRates mocked, mock class name `g8.mk.TaxRates`; mockStatic IdGenerator → id-1 inside, 36-char UUID after; mockConstruction connect()=true, constructed=1, after close real `IllegalStateException: real network call`.
- mockStatic(LocalDate): `LocalDate.of` inside thenReturn → UnfinishedStubbingException; with the date built first: now()=2026-12-05, `LocalDate.of(2027,1,1)` = null, `LocalDate.parse("2027-01-01")` = null inside scope.
- mock() without class works (size 0).
- Strict stubs (MockitoExtension, demofail): unusedStub → `UnnecessaryStubbingException: Unnecessary stubbings detected.`; argument mismatch called from the test file → returned null (assertion failure, no PotentialStubbingProblem); called from `Welcome` (production class) → `PotentialStubbingProblem: Strict stubbing argument mismatch` naming `greeter.greet("Bob")` at Welcome.java:5 and the stub; anyString()+null from Welcome → PotentialStubbingProblem; lenient() test passed; wantedButNotInvoked failed as expected.
- MockitoSession STRICT_STUBS: greet("Bob") from the test returned null; finishMocking → UnnecessaryStubbingException.
- @InjectMocks Checkout with only repo mocked: `hasRepo=true hasGateway=false`, test passes. Captor: getValue o-2, getAllValues [o-1, o-2].
- Notes' captor without extension → NullPointerException (then UnfinishedVerificationException on cleanup); with openMocks → captured Ada. Fixed snippets (CaptureFixedTest): get(5)=Hello, processed=[x processed], captor test passes. BDDMockito given/willReturn + then().should() passes.
- No `-javaagent` (profile noagent): `Mockito is currently self-attaching to enable the inline-mock-maker. This will no longer work in future releases of the JDK. …` + `WARNING: A Java agent has been loaded dynamically (…byte-buddy-agent-1.18.17.jar)` + `Dynamic loading of agents will be disallowed by default in a future release`. With `-javaagent:${org.mockito:mockito-core:jar}`: no such lines.
- `mvn dependency:get -Dartifact=org.mockito:mockito-inline:5.11.0` with a Central-only settings file → `Could not find artifact org.mockito:mockito-inline:jar:5.11.0 in central`.

8.5 — `g8.tdd.*`, `red1/`, `single/`
- Cycle 1 red (javac 25): `ShippingTest.java:4: error: cannot find symbol … symbol: variable Shipping`.
- Cycle 2 red vs Step1: `expected: <0.00> but was: <4.99>`; `>` off-by-one variant: same message. Scale trap vs BigDecimal.ZERO: `expected: <0> but was: <0.00>`.
- Greens: step1 fee(49.99)=4.99; step2 4.99/0.00; refactored 4.99/0.00/0.00 (50.01 passes at once; also 0.00 against step2).
- Day of week: 2026-12-03 THURSDAY, 12-05 SATURDAY, 12-06 SUNDAY, 12-07 MONDAY, 12-08 TUESDAY. Promo(UTC) at 2026-12-04T23:30Z → false; Asia/Kolkata → true (local 2026-12-05T05:00). PromoUntestable on 2026-12-08 → false.
- Billing: 2026-12-30 → 2026-12-31; 2026-12-31 → `DateTimeException: Invalid value for DayOfMonth (valid values 1 - 28/31): 32`; 2026-02-28 → `Invalid date 'February 29' as '2026' is not a leap year`; plusDays(1) on 12-31 → 2027-01-01.
- PriceConverter with stub 0.92: 100.00 → 92.00. Arithmetic for exercise: 4.99+9.99=14.98; 0.00+9.99=9.99. `new BigDecimal(49.99)` = 49.99000000000000198951966012828052043914794921875.

## Fetch failures and workarounds
- testing.googleblog.com (both posts): first curl attempt returned code 000 with no file written; an immediate retry succeeded.
- xunitpatterns.com and butunclebob.com over HTTPS: connection failed (code 000); both fetched fine over HTTP and are cited as `note` sources.
- web.archive.org copy of the xunitpatterns page (to get an HTTPS URL): HTTP 429 (rate-limited). Not retried.
- First `mvn dependency:get` for mockito-inline 5.11.0 went through a private repository mirror configured in the local Maven settings and failed with HTTP 401, which proved nothing; re-run with a Central-only settings file (result above). The mirror's URL is not recorded in any lesson.

## Uncertain items
- 8.2: that `includeTags`/`excludeTags` come from JUnit's discontinued `junit-platform-surefire-provider` (phase-2 search snippet only) — wrapped in `<span class="uncertain">`.
- 8.5 go-deeper: "explore first / spike then redo test-first" is labelled as practitioner advice not stated by our sources (`uncertain` span).
- 8.1: calling `Clock.fixed` a stub vs a fake is a judgement call; the lesson presents both views.
- Not verified and therefore left out: `@AutoClose` semantics, the `*IT` naming convention for Failsafe, GOOS (Freeman & Pryce) and Beck's "triangulation" (book not available), "characterization tests".

## Deviations from the spec (improvements)
- 8.5 worked example uses `BigDecimal` from cycle 1 (the spec refactored double → BigDecimal in cycle 2, which would change the test's interface, not just structure); the refactor step extracts named constants instead.
- 8.3 adds the strict-stubs source-file rule (found in Mockito source, then reproduced) and the `mockStatic(LocalDate)` gotchas.
- 8.2 adds the POM-vs-command-line precedence trap and the property-routing fix, all verified.
- Sample name "Amiz" in the notes' Mockito snippets replaced by "Ada"/"Hello".

## Open questions
- None blocking. If the guide later adds a Gradle lesson, the Gradle `includeTags` DSL should be verified there.
