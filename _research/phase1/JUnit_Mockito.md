# Inventory: JUnit_Mockito_29Dec25.pdf (8 pages)

Source text: `scratchpad\text\JUnit_Mockito_29Dec25.txt` (465 lines, read in full). No images in this PDF.
Phase: 1 (read-only inventory). Version and ecosystem claims are from the reviewer's own knowledge (cutoff mid-2026) and are marked **V2 = verify in Phase 2**.

---

## 1. One-line description

Unit-testing notes: JUnit 4 vs JUnit 5 annotations, the JUnit 5 architecture (Platform/Jupiter/Vintage), the Assertions API, a long section on `@Tag` filtering with Maven Surefire, then a Mockito primer (mock, stubbing, verify, matchers, doReturn/doThrow/doAnswer, `@Mock`/`@InjectMocks`/`@ExtendWith`, spy vs mock, ArgumentCaptor, static/constructor mocking, state vs behaviour verification, and a service + repository example).

---

## 2. Topic index (every page accounted for)

| Pages | Topic | Subtopics |
|---|---|---|
| 1 (top) | JUnit 4 | `junit` dependency; `@Test(timeout = 2000)`; `@Before`, `@After`, `@BeforeClass`, `@AfterClass`; `Assert.assertEquals` |
| 1 | JUnit 5 architecture | Platform (TestEngine API, launcher), Jupiter (engine implementation, new annotations), Vintage (JUnit 3/4 compatibility); dependencies `junit-jupiter-api`, `junit-jupiter-engine`, `junit-jupiter-params` |
| 1 | JUnit 5 annotations | `@Test` (no timeout attribute), `@BeforeEach`, `@AfterEach`, `@BeforeAll`, `@AfterAll`, `@DisplayName`, `@Disabled`, "@eEsted" (= `@Nested`), `@TestFactory`, `@Tag` |
| 1 | JUnit 5 Assertions | assertEquals/NotEquals, assertArrayEquals, assertSame/NotSame, assertNull/NotNull, assertTrue/False, assertThrows, assertTimeout, assertIterableEquals |
| 1-3 (mid) | `@Tag` deep dive | Purpose; placement (class vs method, multiple tags); use cases (fast/slow execution, categorization by domain, environment-specific); Maven Surefire include/exclude config; pom.xml example; command-line overrides table |
| 3 | Mockito intro | What mocking is; why Mockito (isolation, no real DB/services, interaction verification, deterministic tests); Maven deps `mockito-core` 5.11.0 and `mockito-junit-jupiter` 5.11.0 |
| 3-4 | Basic Mockito example | `Calculator` (class under test), `MathService` (dependency), `CalculatorTest` with mock/when/thenReturn/assertEquals/verify(times(1)) |
| 4-5 | "Most Important Mockito Concepts" (numbered 4.1-4.5) | 4.1 `mock()`; 4.2 stubbing + consecutive returns; 4.3 verify, times/never/atLeastOnce; 4.4 argument matchers (anyInt, anyString, custom `argThat`); 4.5 doReturn, doThrow, doAnswer |
| 5-7 (top) | 5. `@Mock`, `@InjectMocks`, `@ExtendWith(MockitoExtension.class)` | OrderServiceTest example; `@Mock` purpose/mechanism/programmatic alternative; `@InjectMocks` (constructor > setter > field injection; SUT is real); `@ExtendWith` (JUnit 5 extension model, before/after behaviour, fields null without it); 3-point summary |
| 7 | Spy vs Mock | Mock = fake, default return values; Spy = real object with selective overrides; `doReturn(...).when(spy)` |
| 7 | ArgumentCaptor | `@Captor`, `captor.capture()`, `getValue()` |
| 7-8 | 8. Mocking final classes, static methods, constructors | `mockito-inline` dependency; 8.1 `MockedStatic` with try-with-resources; 8.2 `MockedConstruction` |
| 8 | 9. Behaviour vs state verification | Assertions on data vs `verify` on interactions; "Mockito is mainly a behaviour verification framework" |
| 8 | 10. Advanced example: Service + Repository | `UserRepository`, `UserService.getUserName` (null -> "Unknown"), `UserServiceTest` with `@ExtendWith`, `@Mock`, `@InjectMocks` |

Page check: p1 JUnit 4 + JUnit 5 + Tag intro; p2 Tag example, placement, use cases, Maven table; p3 pom, CLI table, Mockito intro + deps; p4 basic example + 4.1-4.3; p5 verify counts, 4.4, 4.5, section 5 + `@Mock`; p6 `@Mock` alternative, `@InjectMocks`, `@ExtendWith`; p7 summary, spy vs mock, captor, section 8, 8.1; p8 8.2, 9, 10. All 8 pages covered.

---

## 3. Artifacts

### 3a. Tables

| # | Page | Table | Notes |
|---|---|---|---|
| T1 | 2 | Tag Name / Description (`fast`, `slow`) | Extracted as flat lines. |
| T2 | 2 | Action / Maven Configuration Example / Description (`<includeTags>fast,critical</includeTags>`, `<excludeTags>slow</excludeTags>`) | Content is probably wrong for current Surefire (see Q-F1). |
| T3 | 3 | Goal / Command / Description (`-DincludeTags=fast`, `-DexcludeTags=slow,database`, combination) | Row 3 split across lines by extraction (`-` / `DexcludeTags=disabled`). Same Surefire issue. |

No JUnit 4 -> 5 annotation mapping table exists; it should be added (see 4e).

### 3b. Formulas / rules

No mathematical formulas. Rule-like statements worth turning into structured data:
- R1 (p1): JUnit 4 `@Test(timeout = 2000)` is in milliseconds.
- R2 (p2): tag filters, where include `fast,critical` = OR semantics.
- R3 (p6): `@InjectMocks` injection order: constructor, then setter, then field.
- R4 (p7): mock = default answers; spy = real calls unless stubbed.
- R5 (p8): state verification = assertions; behaviour verification = `verify`.

### 3c. Code blocks

| # | Page | Code | What it demonstrates |
|---|---|---|---|
| C1 | 1 | `Assert.assertEquals(expected, actual);` | JUnit 4 assertion |
| C2 | 1-2 | `import org.junit.jupiter.api.Tag;` + `ModelTests` class with `@Tag("fast")`, `@Tag("model")`, method `@Tag("critical")` | Class-level vs method-level and repeated tags |
| C3 | 3 | pom.xml `maven-surefire-plugin` 3.2.3 with `<includeTags>fast, critical</includeTags>` | Tag filtering in build config |
| C4 | 3 | `mvn test` | Running tests |
| C5 | 3 | `mockito-core` 5.11.0 dependency | Mockito setup |
| C6 | 3 | `mockito-junit-jupiter` 5.11.0 dependency | JUnit 5 integration |
| C7 | 4 | `class Calculator` | Constructor-injected dependency (SUT) |
| C8 | 4 | `interface MathService` | Dependency to mock |
| C9 | 4 | `CalculatorTest.testAdd` | mock, stub, act, assert, verify(times(1)) |
| C10 | 4 | `List<String> list = mock(List.class);` | Creating a mock |
| C11 | 4 | `when(list.get(0)).thenReturn("Amiz");` | Stubbing |
| C12 | 4 | `when(list.size()).thenReturn(1).thenReturn(2).thenReturn(3);` | Consecutive stubbing |
| C13 | 4 | `verify(list).size();` | Basic verification |
| C14 | 5 | `verify(list, times(2)).add("Java"); never().clear(); atLeastOnce().size()` | Invocation-count verification |
| C15 | 5 | `when(mathService.add(anyInt(), anyInt())).thenReturn(999);` | Built-in matchers |
| C16 | 5 | `when(list.get(argThat(i -> i == 5))).thenReturn("Hello Amiz");` | Custom matcher (buggy, see Q-F4) |
| C17 | 5 | `doReturn("Hi").when(list).get(0);` | doReturn |
| C18 | 5 | `doThrow(new RuntimeException("Error")).when(list).clear();` | Stubbing a void method to throw |
| C19 | 5 | `doAnswer(inv -> inv.getArgument(0) + " processed").when(list).add(anyString());` | doAnswer (buggy, see Q-F5) |
| C20 | 5 | `OrderServiceTest` with `@ExtendWith`, `@Mock PaymentService`, `@InjectMocks OrderService` | Annotation-driven setup; `anyDouble()`; verify with exact arg |
| C21 | 6 | `MyDependency mockDependency = Mockito.mock(MyDependency.class);` | Programmatic alternative to `@Mock` |
| C22 | 6 | `UserServiceTest` with `@Mock UserRepository` | `@Mock` field |
| C23 | 6 | `UserServiceTest` with `@Mock` + `@InjectMocks UserService` | Injection |
| C24 | 6-7 | `UserServiceTest` with imports + `@ExtendWith(MockitoExtension.class)` | Full setup skeleton |
| C25 | 7 | `List<String> mockList = mock(ArrayList.class);` | Mock of concrete class |
| C26 | 7 | `spy(new ArrayList<>())` + `doReturn(100).when(spyList).size();` | Spy partial stubbing |
| C27 | 7 | `@Captor ArgumentCaptor<String>` + `testCapture()` | Capturing arguments |
| C28 | 7 | `mockito-inline` 5.11.0 dependency | (Outdated, see Q-O2) |
| C29 | 7 | `try (MockedStatic<Utils> mocked = mockStatic(Utils.class)) { ... }` | Static mocking, scoped |
| C30 | 8 | `try (MockedConstruction<Connection> mock = mockConstruction(Connection.class, (conn, ctx) -> when(conn.open()).thenReturn(true))) { ... }` | Constructor mocking |
| C31 | 8 | `interface UserRepository { User findById(int id); }` | Repository |
| C32 | 8 | `class UserService` with `getUserName` | Service with null-handling branch |
| C33 | 8 | `UserServiceTest.testGetUserName` | End-to-end Mockito unit test |

**Counts:** 33 code blocks (Java 28, XML 4 (C3, C5, C6, C28), shell 1 (C4), plus the 3 CLI commands inside table T3), 3 tables, 0 formulas (5 rules).

Note: types `Utils`, `Connection` (custom, not `java.sql.Connection`), `Service`, `User`, `OrderService`, `PaymentService` are never defined; snippets are not runnable as-is.

---

## 4. Quality issues

Confidence: high / med / low. V2 = verify in Phase 2.

### 4a. Text-extraction glitches

| ID | Page | Quote | Problem | Conf. |
|---|---|---|---|---|
| Q-X1 | 6 | ` Before tests: ...` / ` After tests: ...` | Private-use glyph U+F06F (Wingdings arrow bullet) extracted as a garbage character. Replace with a normal bullet. | high |
| Q-X2 | 3 | `mvn test -DincludeTags=integration -` / `DexcludeTags=disabled` | Command split across lines inside table T3; would be copied as a broken command. | high |
| Q-X3 | 2-3 | Tables T1-T3 | Columns collapsed into lines. | high |
| Q-X4 | 3 | `<version>3.2.3</version>  \n  <configuration>` | Indentation of `<configuration>` broken. | low |
| Q-X5 | 1 | `@Disabled @eEsted @TestFactory` | Probably an OCR/typing error for `@Nested` (listed here and under typos). | high |

### 4b. Typos

| ID | Page | Quote | Fix | Conf. |
|---|---|---|---|---|
| Q-T1 | 1 | `@eEsted` | `@Nested` | high |
| Q-T2 | 1 | `Assert class has man static methods` | "many" | high |
| Q-T3 | 1 | `Junit-jupiter-params` | `junit-jupiter-params` (artifactIds are lowercase) | med |
| Q-T4 | 1 | `@Tags:` heading | The annotation is `@Tag` (`@Tags` is only its repeatable container). Minor. | low |
| Q-T5 | 2 vs 3 | `fast,critical` vs `fast, critical` | Inconsistent spacing in tag lists (whitespace is trimmed, but keep it consistent). | low |
| Q-T6 | 4-8 | Section numbers `4.1 ... 4.5`, `5.`, (unnumbered), `8.`, `8.1`, `8.2`, `9.`, `10.` | Numbering starts at 4 and skips 6-7: looks pasted from a longer source. Renumber. | med |

### 4c. Factual errors and code bugs

| ID | Page | Quote | Problem | Conf. |
|---|---|---|---|---|
| Q-F1 | 2-3 | `<includeTags>fast,critical</includeTags>`, `<excludeTags>slow</excludeTags>`, `mvn test -DincludeTags=fast`, `-DexcludeTags=slow,database` | Current Maven Surefire (2.22+/3.x, native JUnit Platform provider) filters tags with `<groups>` / `<excludedGroups>` and `-Dgroups=fast` / `-DexcludedGroups=slow`. `includeTags`/`excludeTags` were properties of the old, removed `junit-platform-surefire-provider`. As written, the filter is likely **silently ignored and all tests run**. V2. | high |
| Q-F2 | 1 | `@Test(timeout = 2000) -> in ms. This timeout parameter is not supported in JUnit 5` | Half-true: Jupiter's `@Test` has no `timeout` attribute, but JUnit 5.5+ has `@Timeout(value, unit)` (default unit **seconds**) plus `assertTimeout` / `assertTimeoutPreemptively` and a global default config property. Readers may conclude JUnit 5 lacks timeouts. | high |
| Q-F3 | 5 | `@Mock ... Mechanism: Mockito generates a dynamic proxy class at runtime` | Imprecise: Mockito uses Byte Buddy, not JDK dynamic proxies. Since Mockito 5 the default **inline** mock maker instruments the real class bytecode (that is how final classes and static methods become mockable); the subclass mock maker generates subclasses. V2. | med |
| Q-F4 | 5 | `when(list.get(argThat(i -> i == 5)))` | `List.get` takes a primitive `int`; `argThat` returns `null`, which is unboxed to `int` and throws **NPE** at stubbing time. Use `intThat(i -> i == 5)`. | high |
| Q-F5 | 5 | `doAnswer(inv -> inv.getArgument(0) + " processed").when(list).add(anyString());` | `List.add(E)` returns `boolean`; the answer returns a `String`, so calling `list.add("x")` fails with `ClassCastException` (String cannot be cast to Boolean). Example needs a method that returns String, or an answer that returns a boolean / has side effects. | high |
| Q-F6 | 5 | `The @Mock annotation is used to create and inject mock objects.` | `@Mock` only creates; `@InjectMocks` injects. Contradicts the PDF's own p6 summary. | med |
| Q-F7 | 6 | `Context: This annotation is required when using @Mock and @InjectMocks in a JUnit 5 environment. Without it, the mock fields would remain null.` | Not strictly required: `MockitoAnnotations.openMocks(this)` in `@BeforeEach` (returns AutoCloseable; `initMocks` deprecated in 3.4) also works. JUnit 4 equivalents `@RunWith(MockitoJUnitRunner.class)` / `MockitoJUnit.rule()` are not mentioned. | med |
| Q-F8 | 6 | `After tests: It validates mock usage (if configured)` | Under-states it: `MockitoExtension` defaults to **STRICT_STUBS**, so unused stubs fail the test with `UnnecessaryStubbingException`, and argument mismatches raise `PotentialStubbingProblem`. Not opt-in. Missing `lenient()` / `@MockitoSettings(strictness = Strictness.LENIENT)`. | high |
| Q-F9 | 6 | `Mockito primarily uses constructor injection, followed by setter injection, and finally field injection` | Order correct, but missing the crucial caveats: uses the biggest constructor; if constructor injection succeeds the others are skipped; **failure is silent** (no exception, fields may stay null). V2 wording. | med |
| Q-F10 | 7 | `@Captor private ArgumentCaptor<String> captor;` used in a snippet without `@ExtendWith`/`openMocks` | The captor would be null; and `mock(List.class)` + `list.add("Amiz")` then verify is fine but trivially tests itself. | low |
| Q-F11 | 7 | `Mock ... All methods return default values unless stubbed.` | "Default values" undefined: Mockito RETURNS_DEFAULTS gives 0/false/null, **empty collections**, `Optional.empty()`, empty streams. Worth a table. | med |
| Q-F12 | 5 | `doReturn ... Used for methods that cannot be stubbed using when(), e.g., spies.` | Incomplete: `doX` is required for **void** methods (as the doThrow example shows) and for spies because `when(spy.get(0))` invokes the real method first (e.g. `IndexOutOfBoundsException` on an empty spied list). Explain why. | med |
| Q-F13 | 8 | `Mockito is mainly a behaviour verification framework.` | Debatable: most Mockito usage is stubbing (to enable state verification of the SUT); over-using `verify` makes brittle tests. Add guidance. | low |
| Q-F14 | 4 | `verify(list, times(2)).add("Java");` (no prior calls shown) | Standalone, it fails; snippets should show the call sequence. | low |

### 4d. Outdated statements (as of Dec 2026)

| ID | Page | Quote | Problem | Conf. |
|---|---|---|---|---|
| Q-O1 | 1 | `JUNIT 4/5` | **JUnit 6** (6.0.0 GA around 30 Sep 2025) unified Platform/Jupiter/Vintage versions, needs Java 17+, and deprecated the Vintage engine; JUnit 4 has been maintenance-only since 4.13.2 (2021). The page should cover 4 (legacy), 5 and 6. V2 (dates, current 6.x patch, exact removals). | high |
| Q-O2 | 7 | `Mockito now supports these via mockito-inline dependency.` + `mockito-inline` 5.11.0 | Since **Mockito 5.0** (Jan 2023) `mockito-core` uses the inline mock maker **by default**, so final classes/methods, static methods and constructors are mockable with `mockito-core` alone. The `mockito-inline` artifact became an empty shim and, to the reviewer's knowledge, stopped being published after ~5.2.0, so **5.11.0 may not exist on Maven Central** and the build would fail. V2. | high (default) / med (artifact version) |
| Q-O3 | 3 | `mockito-core` / `mockito-junit-jupiter` `5.11.0` | 5.11.0 is ~March 2024; current 5.x is much newer by Dec 2026 (check whether a 6.x exists). Recommend importing `mockito-bom`. V2. | med |
| Q-O4 | 3 | `maven-surefire-plugin` `3.2.3` | Older (late 2023); 3.5.x current as of 2025. V2. | med |
| Q-O5 | 3-8 | No mention | On JDK 21+, Mockito's inline mock maker self-attaching an agent prints a dynamic-agent-loading warning (JEP 451), and future JDKs will block it by default; Mockito docs recommend adding mockito-core as `-javaagent` in Surefire `argLine`. V2. | med |
| Q-O6 | 1 | Dependencies `junit-jupiter-api` + `junit-jupiter-engine` + `params` | Simpler, current practice: the `junit-bom` plus the `junit-jupiter` aggregator artifact. | med |
| Q-O7 | 3-8 (gap) | Spring testing not covered | Spring Boot `@MockBean` / `@SpyBean` deprecated in Boot 3.4 for Spring Framework 6.2 `@MockitoBean` / `@MockitoSpyBean`; removed in Spring Boot 4.0 (Nov 2025). Relevant cross-link for a Spring interview. V2. | med |
| Q-O8 | 4 | `mock(List.class)` | Since Mockito 4.10, `List<String> list = mock();` infers the type (no raw-type unchecked warning). Nice-to-know. V2. | low |

### 4e. Thin explanations / gaps

| ID | Page | Topic | What is missing |
|---|---|---|---|
| Q-H1 | 1 | JUnit 4 vs 5 | No mapping table: `@Before`->`@BeforeEach`, `@After`->`@AfterEach`, `@BeforeClass`->`@BeforeAll`, `@AfterClass`->`@AfterAll`, `@Ignore`->`@Disabled`, `@Category`->`@Tag`, `@RunWith`->`@ExtendWith`, `@Rule`->extensions, `@Test(expected=)`->`assertThrows`, `@Test(timeout=)`->`@Timeout`/`assertTimeout`, package `org.junit` -> `org.junit.jupiter.api`, assertion message parameter first (JUnit 4) vs last (JUnit 5), public classes/methods no longer required. |
| Q-H2 | 1 | Lifecycle | No ordering explanation: `@BeforeAll` (static unless `@TestInstance(PER_CLASS)`) -> per test: new instance -> `@BeforeEach` -> `@Test` -> `@AfterEach` -> `@AfterAll`; new test-class instance per method by default. |
| Q-H3 | 1 | `@Nested`, `@TestFactory`, `@DisplayName` | Listed, never explained or shown. |
| Q-H4 | 1 | Parameterized tests | `junit-jupiter-params` dependency listed but `@ParameterizedTest`, `@ValueSource`, `@CsvSource`, `@MethodSource`, `@EnumSource` are absent. High interview value. |
| Q-H5 | 1 | Assertions | Missing `assertAll` (grouped), `assertDoesNotThrow`, `assertInstanceOf`, `assertTimeoutPreemptively` (and how it differs from `assertTimeout`), `assertLinesMatch`, `fail()`, assumptions (`assumeTrue`). No example code for any assertion. |
| Q-H6 | 1-3 | Tags | No tag expressions (`fast & !slow`, `smoke | critical`); Gradle (`useJUnitPlatform { includeTags 'fast' }`) mentioned but not shown; JUnit 4 `@Category` predecessor not mentioned. |
| Q-H7 | 5 | Matchers | Missing the all-or-nothing rule: if one argument uses a matcher, all must (`eq(...)`), else `InvalidUseOfMatchersException`. Missing `any()`, `eq()`, `isNull()`, note that `anyString()` does not match null since Mockito 2. |
| Q-H8 | 5 | Verification | Missing `InOrder`, `verifyNoMoreInteractions`/`verifyNoInteractions`, `timeout()`/`after()` for async, `atMost`. |
| Q-H9 | 7 | Spy | No `@Spy` annotation, no `thenCallRealMethod`, no explanation of why `when(spy...)` calls the real method. |
| Q-H10 | 7 | Captor | No `getAllValues()`; no realistic use (capturing an entity passed to `repository.save`). |
| Q-H11 | 7-8 | Static/constructor mocks | No mention that the mock is active only inside the try block / current thread and must be closed; no "prefer refactoring over static mocking" guidance. |
| Q-H12 | all | Test design | No test pyramid, unit vs integration, AAA / Given-When-Then structure, BDDMockito (`given().willReturn()`), AssertJ/Hamcrest, Testcontainers, test naming. |
| Q-H13 | 8 | Advanced example | Only the happy path; the `"Unknown"` branch (repo returns null) is untested. Real Spring Data `findById` returns `Optional<T>`, so the example teaches an outdated repository shape. |

### 4f. Missing worked examples

- No complete runnable JUnit 4 test and no JUnit 5 test outside Mockito ones.
- No lifecycle example showing the printed order of `@BeforeAll/@BeforeEach/@Test/@AfterEach/@AfterAll`.
- No `assertThrows` example (e.g. capturing the exception and asserting its message).
- No `@ParameterizedTest`, `@Nested`, `@TestFactory` examples.
- No failing-test output (what an `AssertionFailedError` / Mockito `WantedButNotInvoked` message looks like).
- Spy vs mock: no side-by-side demonstrating different results for the same call (e.g. `add("a")` then `size()` -> mock 0, spy 1).

### 4g. Internal duplicates

| Pages | Duplicate |
|---|---|
| 1 | "`@Test(timeout = 2000)` ... not supported in JUnit 5" and "`@Test` – this does not have timeout param as JUnit 4": same point twice. |
| 5-6, 7 | `@Mock` / `@InjectMocks` / `@ExtendWith` explained in section 5 bullets, then again in the "Summary of the Test Setup" list. |
| 6, 6-7, 8 | `UserServiceTest` skeleton appears three times (C22, C23, C24), then a fourth, full version (C33). Merge into one progressive example. |
| 4, 5 | `verify` covered in 4.3 and again inline in several examples (fine). |

---

## 5. Overlaps with other PDFs in the set

| Topic | This PDF | Other PDF (page) | Note |
|---|---|---|---|
| `@Test` annotation | p1 | Spring p17 (`@Test`: "Part of the JUnit framework (used in Spring tests)") | Spring PDF only has a one-liner; link here. |
| Spring testing module | (gap) | Spring p9 ("Spring testing module: For testing") | No `@SpringBootTest`, `@WebMvcTest`, `@DataJpaTest`, `@MockitoBean` anywhere in the set. |
| Constructor vs field injection and testability | p6 (`@InjectMocks` prefers constructor injection) | Spring p3 (field injection "discouraged ... because it makes unit testing harder") | Natural cross-link: constructor injection makes the SUT mockable without `@InjectMocks`. |
| DI enables testability | p3-8 | Design_Patterns p42 ("Enables dependency injection and testability"), p38 ("Easier to maintain and test"), p25 ("hard to maintain, test, and extend") | |
| Main-method "tests" | — | Design_Patterns p5 (`SingletonSerializedTest`), p29/p31 ("Step 4: Testing/Test"), Hibernate p12/p14 (`TestOneToMany`, `TestManyToMany`), Hibernate p22 (`SecondLevelCacheTest`), Spring p4/p7-8 (`Test`, `TestApplication`) | These are demo `main` programs, not JUnit tests: candidates to be shown as proper JUnit tests on the page. |
| Assertion failures | p1 | Java p2, p56-57 (`AssertionError`) | JUnit assertions throw `AssertionError` subclasses (`AssertionFailedError` in Jupiter, from opentest4j). |
| Mocking collections | p4-7 (`mock(List.class)`, `spy(new ArrayList<>())`) | Data_Structures p1-5 (List/ArrayList) | Minor. |
| Functional interfaces / lambdas in Mockito APIs | p5, p7-8 (`argThat` lambdas, `doAnswer`, `MockedStatic` lambdas) | Java p43-44 (functional interfaces, Predicate) | `ArgumentMatcher` is a functional interface. |

---

## 6. Prerequisites per major topic

| Topic | Prerequisites |
|---|---|
| JUnit 4/5/6 basics | Java annotations, static imports, Maven/Gradle dependency scopes (`test`), what a unit test is (AAA), exceptions. |
| JUnit 5 architecture | Classpath vs build tooling; idea of a test engine/launcher; Surefire/Gradle running tests. |
| Assertions | equals vs `==` (assertEquals vs assertSame), arrays vs iterables, lambdas (`Executable` in assertThrows/assertTimeout). |
| Tags and filtering | Maven Surefire / Gradle test task configuration, CI pipelines (fast vs slow suites), boolean logic for tag expressions. |
| Mockito core (mock/when/verify) | Interfaces and dependency injection (constructor injection), test doubles vocabulary (dummy/stub/spy/mock/fake), generics, lambdas. |
| Argument matchers / captors | Generics, autoboxing (why `argThat` fails for `int`), functional interfaces. |
| `@Mock`/`@InjectMocks`/`@ExtendWith` | JUnit 5 extension model, reflection basics, Mockito strictness. |
| Spy vs mock | Real object behaviour, partial mocking, why `doReturn` vs `when`. |
| Static/constructor mocking | try-with-resources/AutoCloseable, bytecode instrumentation at a conceptual level (inline mock maker, Java agents), thread-locality. |
| State vs behaviour verification | Test design, brittleness, over-specification. |
| Service + repository test | Layered architecture (Spring PDF), repository pattern, Optional. |

Suggested order: unit-test concepts -> JUnit 5 lifecycle + assertions -> parameterized/nested/tags -> JUnit 4 differences (legacy) and JUnit 6 changes -> test doubles concept -> Mockito mock/stub/verify -> matchers/captors -> annotations + extension + strictness -> spy vs mock -> static/constructor mocks -> Spring slice tests (cross-link).

---

## 7. Candidate interactive visuals / simulators

1. **Test lifecycle annotation order timeline**: pick JUnit 4 / 5 / 6 and PER_METHOD vs PER_CLASS; add 2-3 test methods and a nested class; animate the execution order (`@BeforeAll` -> [new instance -> `@BeforeEach` -> test -> `@AfterEach`] x n -> `@AfterAll`), showing where instance creation and Mockito's extension (mock init, strict-stub check) hook in.
2. **JUnit 4 -> 5 -> 6 migration table**: interactive two/three-column mapping (annotations, packages, assertions, runners vs extensions, timeouts, expected exceptions, Java baseline) with click-to-see code before/after.
3. **Mock vs spy demo**: the same script (`add("a")`, `size()`, `get(0)`, stub `size()` -> 100) run against a mock, a spy and a real ArrayList side by side; highlight differing results and the `when(spy.get(0))` trap that `doReturn` avoids.
4. **Stub and verify playground**: build stubbing chains (`thenReturn(1,2,3)`, `thenThrow`, `thenAnswer`), "call" the mock several times and see the returned values; then write `verify(times/never/atLeast)` and see pass/fail with the real Mockito-style failure message.
5. **Argument matcher checker**: enter a stubbing line; the tool flags mixed raw values and matchers (InvalidUseOfMatchersException), `argThat` on primitives (NPE, use `intThat`), and return-type mismatches in `doAnswer` (the PDF's p5 bugs as interactive "spot the bug" items).
6. **@InjectMocks resolution visualizer**: show a SUT class with constructor/setters/fields and a set of `@Mock`s; step through constructor -> setter -> field injection by type then name, including the silent-failure case.
7. **Tag filter sandbox**: list of test methods with tags; type a Surefire `<groups>` / `-Dgroups` expression (`fast & !slow`) and see which tests run; toggle "old includeTags syntax" to show it being ignored.
8. **State vs behaviour verification quiz**: given a test, classify each assertion; show how over-verification breaks on a harmless refactor.
9. **Strict stubs demo**: a test with an unused `when(...)` that fails under `MockitoExtension` default strictness, with toggles for `lenient()` and `Strictness.LENIENT`.
