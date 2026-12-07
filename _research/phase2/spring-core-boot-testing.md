# Phase 2 research: Spring core, Boot, MVC/REST, AOP, testing (JUnit + Mockito + Spring test)

Scope: the cluster covered by `phase1/Spring.md` and `phase1/JUnit_Mockito.md`. JPA/`@Transactional` and Security/Cloud/Actuator belong to other agents and are left out here.
Retrieval: sources [1]–[58] were retrieved on 2026-12-02. Sources [59]–[63] and experiment E2 were retrieved or run on 2026-12-03, after a usage-limit stop.
Tags: FACT = stated by a cited source; OBS = something I observed (a Maven Central listing, jar contents or an executed experiment); ASSUME / HYPO = my inference; REC = recommendation. Every quote is 25 words or fewer; everything else is paraphrased.

### Experiments (primary evidence I produced)
- **E1 (2026-12-02):** a throwaway Maven project in the session scratchpad (outside the repo). It used JDK 17.0.18, Maven 3.9.6, JUnit 6.1.3 (BOM), Mockito 5.25.0, spring-context 7.1.0 and Surefire 3.6.1. It ran the PDF's Mockito snippets, a strict-stubs case, mock vs spy, RETURNS_DEFAULTS and `@Value` list binding in plain Spring. It also put `<includeTags>fast</includeTags>` into the Surefire config.
- **E2 (2026-12-03):** the same project, rerun with `-Dgroups=fast`, with each test isolated, and with a `DefaultConversionService` variant of the `@Value` test.
- I also inspected jars and poms downloaded from Maven Central ([9], [55], [60]) to confirm when modules were removed and which versions Boot manages.

---

## A. Time-sensitive facts

| Fact | Current value (as of 2026-12-02/03) | Source # | Retrieved |
|---|---|---|---|
| Spring Boot latest GA | **4.2.0**, published 2026-11-19 | [9], [6], [57] | 2026-12-02 |
| Other supported Boot lines | 4.1.3 and 4.0.10 (both 2026-11-19); 3.5.16 (2026-06-25) was the last OSS 3.5 patch | [9], [11] | 2026-12-02 |
| Boot 4.0.0 GA | 2025-11-20 | [9] | 2026-12-02 |
| Boot 3.4.0 release | 2024-11-21. 3.4 OSS support ended 2025-12-31 | [9], [11] (secondary) | 2026-12-02 |
| Boot 3.5 OSS end | 2026-06-30 (ended) | [11] (secondary) | 2026-12-02 |
| Boot 4.0 / 4.1 / 4.2 OSS end | 2026-12-31 / 2027-07-31 / 2027-12-31 | [11] (secondary) | 2026-12-02 |
| Boot release cadence | A new minor every six months, in May and November. Minors get at least 12 months of support | [12] | 2026-12-02 |
| Spring Framework latest GA | **7.1.0**, 2026-11-19; 7.0.11 is the latest 7.0 patch | [9], [4] | 2026-12-02 |
| Framework 7.0.0 GA | 2025-11-13 | [7], [9] | 2026-12-02 |
| Framework 6.1 / 6.2 OSS end | 2025-06-30 / 2026-06-30 (both ended). Last patches: 6.1.21 and 6.2.19 | [10] (secondary), [9] | 2026-12-02 |
| Boot 4.2 → Framework | Boot 4.2 builds on Framework 7.1.0. Boot 4.1 builds on 7.0.x | [6], [5] | 2026-12-02 |
| Java baseline (Framework 7 / Boot 4) | Java 17 minimum. Boot 4.2 is compatible up to and including Java 27. Spring recommends JDK 25 (LTS) | [3], [57] | 2026-12-02 |
| Jakarta EE baseline | Jakarta EE 11: Servlet 6.1, JPA 3.2, Bean Validation 3.1. Tomcat 11 and Jetty 12.1. Undertow was dropped | [3], [2], [57] | 2026-12-02 |
| Kotlin / GraalVM | Kotlin 2.2+, GraalVM 25+ | [2], [3] | 2026-12-02 |
| Null safety | JSpecify annotations are used across Framework 7 and Boot 4. JSR 305 annotations are deprecated | [3], [2] | 2026-12-02 |
| Jackson | Jackson 3 (`tools.jackson` packages) is preferred and Jackson 2 is deprecated. Boot 4.2 manages Jackson BOM 3.1.8. Framework 7.1 requires Jackson 3.1 | [2], [3], [4], [60] | 2026-12-02 |
| RestTemplate | Deprecated in the Framework 7.0 reference docs. Annotated `@Deprecated` in 7.1, with removal planned for 8.0. Boot 4.2 deprecates its RestTemplate auto-configuration and `TestRestTemplate` | [3], [4], [6], [46] | 2026-12-02 |
| API versioning | First-class in Framework 7.0 for MVC, WebFlux and the clients. Boot 4 adds `spring.mvc.apiversion.*` | [3], [1], [45] | 2026-12-02 |
| HTTP service clients | `@HttpExchange` interfaces plus `@ImportHttpServices` groups (7.0). Boot 4 auto-configures them | [3], [1], [46] | 2026-12-02 |
| Boot 4 modularisation | One module and one starter per technology, plus a `-test` companion starter. `spring-boot-starter-web` was renamed `spring-boot-starter-webmvc`. `spring-boot-starter-classic` exists for transition | [2], [39] | 2026-12-02 |
| `@MockBean` / `@SpyBean` | Deprecated in Boot 3.4, **removed in Boot 4.0**. Replaced by `@MockitoBean` / `@MockitoSpyBean` from Spring Framework | [25], [2] | 2026-12-02 |
| JUnit latest GA | **6.1.3** (2026-08-07). 6.2.0-M1 milestone (2026-11-15). 5.14.5 maintenance (2026-11-27) | [9], [14] | 2026-12-02 |
| JUnit 6.0.0 GA | 2025-09-30. Java 17 and Kotlin 2.2 baseline. Unified version numbers. Vintage deprecated | [13], [9] | 2026-12-02 |
| JUnit in Boot 4.2 | junit-jupiter 6.1.3. JUnit 4.13.2 is still version-managed | [60], [6] | 2026-12-02 |
| Mockito latest | **5.25.0** (2026-11-26). Boot 4.2 manages 5.24.0. No 6.x exists | [9], [60] | 2026-12-02 |
| `mockito-inline` artifact | Last published as **5.2.0** (2023-03-09). Inline has been the default mock maker since 5.0.0 | [9], [20] | 2026-12-02 |
| Maven Surefire latest | **3.6.1** (2026-10-22). Since 3.6.0, every test runs through the JUnit Platform provider | [9], [18] | 2026-12-02 |
| Testcontainers | **2.0.5** (2026-04-20). In 2.0, artifacts are prefixed `testcontainers-` and JUnit 4 support was removed | [9], [50] | 2026-12-02 |
| jakarta.annotation-api | 3.0.0 is still the latest. `spring-boot-starter` 4.2.0 brings it in transitively | [9], [60] | 2026-12-02 |
| Circular references in Boot | Prohibited by default since 2.6. `ApplicationProperties.allowCircularReferences` defaults to false in 4.2.0 | [38], [60] | 2026-12-02 / 12-03 |
| AOP proxy default | Core Framework uses a JDK proxy if the bean has interfaces. Boot defaults to CGLIB. 7.0 applies the global default to every proxy processor and adds `@Proxyable` | [33], [35], [3] | 2026-12-02 |

---

## B. PDF claim verification

### B1. Spring_29Dec25.pdf

| PDF file:page | PDF says (short) | Sources say | Verdict | Trusted source & why |
|---|---|---|---|---|
| Spring:7 | `spring-boot-starter` 3.4.0 is the "Current stable for late 2025" | 3.4.0 was released 2024-11-21. By late 2025 the 3.x line was at 3.5.x, and 4.0.0 went GA on 2025-11-20. 3.4 OSS support ended 2025-12-31. The current release is 4.2.0 | **wrong** (also outdated) | [9] Maven Central timestamps (primary artifact data), [11] |
| Spring:6 | `spring-context` 6.1.14 with "Use 6.x for stable XML support"; claims XML needs the "classic" spring-context | 6.1.14 dates from 2024-10-17, and 6.1 OSS ended 2025-06-30. Framework 7 deprecates only the `<mvc:*>` and `<lang:*>` namespaces. `<bean>` XML is **not** deprecated. spring-context is the same artifact in 7.x (7.1.0) | **outdated / misleading** | [3] release notes, [9], [10] |
| Spring:3 | "Spring Framework 7 (released late 2025)" | 7.0 GA on 2025-11-13 | **correct** | [7], [9] |
| Spring:14 | "modern Spring Boot 4.x (2025)" | 4.0.0 GA on 2025-11-20. Current is 4.2.0 | **correct** (needs updating to 4.2) | [9] |
| Spring:8 | ORM integrations "including iBatis, Hibernate, JDO, and JPA" | spring-orm 3.2.18 has `ibatis/`; 4.0.0 does not. `jdo/` exists through 4.3.30 and is gone in 5.0.0. 5.0 also dropped hibernate3/4 | **outdated** (iBatis removed in 4.0, JDO in 5.0) | [55] jar inspection (primary), [52] |
| Spring:8 | OXM: "Xstream, JiBX, JAXB, Castor, and XMLBeans" | spring-oxm jars show: xmlbeans gone in 5.0.0; castor present in 5.1.20, gone in 5.2.0; jibx present in 5.3.39, gone in 6.0.0. 7.1.0 has only `jaxb` and `xstream` | **outdated** (current: JAXB, XStream) | [55] jars beat the docs page, see D2. Also [52], [54] |
| Spring:9 | Portlet module; Struts module, "consider Struts 2.0" | `spring-webmvc-portlet` was last published as 4.3.30 (5.0 removed Portlet). `spring-struts` was last published as 3.2.18 (gone from 4.0) | **outdated** | [55]/[9] Maven Central, [52] |
| Spring:8 image, 9 | "Web (MVC/Remoting)", remote support | 6.0 removed Hessian, HTTP Invoker, JMS Invoker and JAX-WS remoting. The 6.0 jars have no remoting packages left (one RMI XML resource remains) | **outdated** | [53], [55] |
| Spring:9 | Context module works with "JMX, EJB…Java EE" | JMX is still supported. Dedicated EJB access was removed in 6.0; only the `jee:` XML namespace parsers for JNDI lookups remain. "Java EE" is now Jakarta EE | **partly** | [53], [55] |
| Spring:8 image | Module diagram | 2.5/3.x era. It misses WebFlux, WebSocket, messaging, RSocket and the Boot ecosystem, and shows removed modules | **outdated** | [3], [52], [53] |
| Spring:15 | Scopes include "GlobalSession: Via portlets" | The current reference lists six scopes: singleton, prototype, request, session, application, **websocket**. `WebApplicationContext.SCOPE_GLOBAL_SESSION` exists in spring-web 4.3.30 and is absent in 5.0.0 | **outdated** (removed in 5.0) | [26], [55] jar constant check |
| Spring:11 | `@PostConstruct`/`@PreDestroy` were deprecated in Java 9 and removed in Java 11 | The `javax.annotation` part is consistent with JEP 320 (not re-fetched). Framework 7 **no longer supports** `javax.annotation`/`javax.inject`; use `jakarta.*` | **correct** but incomplete | [3] |
| Spring:10–11 | Annotation callbacks require adding `jakarta.annotation-api` (3.0.0) | 3.0.0 is still the latest. `spring-boot-starter` 4.2.0 declares it as a dependency, so Boot users need no manual entry. Plain Spring users do | **partly** | [9], [60] pom |
| Spring:10 | Callback order: `@PostConstruct` → `afterPropertiesSet` → init-method | The reference gives the same order, and the destroy order mirrors it | **correct** | [28], [29] |
| Spring:11 | "Use AbstractApplicationContext to call registerShutdownHook on bean object" | `registerShutdownHook()` is declared on `ConfigurableApplicationContext` and is called on the context. Boot registers a hook by default (`registerShutdownHook = true`) | **wrong** (wrong target) | [28], [60] source |
| Spring:9 | SpEL is used "to receive input and display output…communicate between the user and the application" | SpEL "supports querying and manipulating an object graph at runtime" | **wrong** | [47] |
| Spring:1 | BeanFactory is "lightweight; ideal for memory-constrained environments" | "You should use an `ApplicationContext` unless you have a good reason." A plain `DefaultListableBeanFactory` does not auto-register BeanPostProcessors | **outdated** | [34] |
| Spring:1 | ApplicationContext "adds…AOP" | The context registers BeanPostProcessors and BeanFactoryPostProcessors automatically, which is what makes auto-proxying (AOP) work. AOP is not a context "feature" as such | **partly** | [34] |
| Spring:12 | Autowiring table maps byName ↔ `@Qualifier` | Qualifiers narrow candidates after type matching and are not unique ids. The bean name is the default qualifier. The injection-point-name fallback needs `-parameters` (since 6.1). `@Resource` is the by-name mechanism | **partly** | [30] |
| Spring:12 | byType with more than one candidate "throws an error" | True. Remedies are `@Primary`, `@Fallback` (6.2+), `@Qualifier`, or matching the parameter name | **correct** (incomplete) | [30], [31] |
| Spring:2,3,13 | `@Autowired` is implicit on a single constructor "in modern Spring (Boot 3/4)" | The current docs confirm it is not needed for a single constructor. They do not give a version. The 4.3 origin is from memory (see E) | **correct**, date attribution unverified | [61] |
| Spring:16 | `@Component` is for classes that "follow a standard singleton pattern" | A Spring singleton means one instance per container per bean definition, which is not the GoF Singleton | **wrong / misleading** | [26] |
| Spring:17 | `@Value("${app.servers}") List<String>` splits a CSV | **OBS E1/E2:** in plain Spring 7.1 without a ConversionService, the result is a **1-element list `[a,b,c]`**; `String[]` splits correctly. With `DefaultConversionService` you get 3 elements. Boot installs `ApplicationConversionService` on the bean factory, so it splits | **partly** (true in Boot, wrong in plain Spring) | E1/E2, [60] `SpringApplication` source |
| Spring:17 | `@Value("#{${my.map.property}}")` | Works when the property is a SpEL map literal, e.g. `{k1:'v1',k2:'v2'}` (OBS E1) | **correct**, with that precondition | E1 |
| Spring:18 | SpEL `T(java.lang.Math).sqrt(25)` | Evaluates to 5.0 (OBS E1). The PDF's curly quotes would not compile | **correct** (fix the quotes) | E1 |
| Spring:19 | "No @OptionsMapping; you must use @RequestMapping for OPTIONS" | OPTIONS is handled by default: the `Allow` header lists the methods of the matching mappings. HEAD is handled transparently for GET | **partly** ("must" is wrong) | [44] |
| Spring:21 | Content negotiation via URI extensions `/users/1.xml` | Framework 7.0 **removed** `favorPathExtension`, `ignoreUnknownPathExtensions`, `suffixPatternMatch` and trailing-slash matching | **outdated** (not possible in 7.x) | [3] |
| Spring:22 | `@Around` "executes before and after" | It can also skip `proceed()`, call it several times, change the arguments and replace the return value | **partly** (thin) | [63] |
| Spring:25 | Pseudo-proxy `UserServiceProxy extends UserService { super.getUser(); }` | Self-invocation through `this` bypasses advice. A CGLIB proxy is created through Objenesis and **delegates to the target instance**. A `super` call would contradict the self-invocation rule | **wrong** (misleading model) | [33] |
| Spring:24 | Spring AOP limitations: proxy-based, self-invocation, method-only, runtime | Confirmed. The full list: final classes are not proxyable; final, private and non-visible methods are not advised | **correct** | [33] |
| Spring:25–26 | AspectJ `@Before("get(* com.example..*)")` | Spring AOP rejects `get`, `set`, `call` and similar designators with `IllegalArgumentException`. The example needs AspectJ CTW/LTW and a full field signature | **partly** (missing context) | [62] |
| Spring:21 | Spring AOP vs AspectJ: CTW/LTW have no self-invocation issue | Confirmed | **correct** | [33] |
| Spring.md 4d | "XStream status in 6/7 uncertain (may be deprecated)" | spring-oxm 7.1.0 still ships `xstream`. The docs carry a security warning, not a deprecation | **resolved**: present, not deprecated | [54], [55] |
| Spring.md 4d | "Castor/JiBX/XMLBeans removed in 5.0" (Phase 1 claim) | Only XMLBeans was removed in 5.0. Castor went in 5.2, JiBX in 6.0 | **partly** (Phase 1 overstated) | [55] |

### B2. JUnit_Mockito_29Dec25.pdf

| PDF file:page | PDF says (short) | Sources say | Verdict | Trusted source & why |
|---|---|---|---|---|
| JUnit:2–3 (Q-F1) | `<includeTags>`/`<excludeTags>` in Surefire 3.2.3; `-DincludeTags=fast` | The Surefire parameters are **`groups` / `excludedGroups`** (user properties `groups`, `excludedGroups`), and they accept tag expressions. **OBS E1:** Maven printed "Parameter 'includeTags' is unknown" and **all 8 tests ran**. **OBS E2:** `-Dgroups=fast` ran exactly the 2 `@Tag("fast")` tests | **wrong** (filter silently ignored apart from a warning) | [18], [19] official plugin docs; E1/E2 |
| JUnit:1 (Q-F2) | `@Test(timeout)` "not supported in JUnit 5" | `@Test` has no timeout attribute, but `@Timeout` exists (default unit **seconds**), along with the `junit.jupiter.execution.timeout.*` defaults and `assertTimeout`/`assertTimeoutPreemptively` | **partly** | [15] |
| JUnit:1 (Q-O1) | Covers only "JUNIT 4/5" | JUnit 6.0.0 went GA on 2025-09-30 (Java 17, unified versions, Vintage deprecated, Surefire < 3.0.0 unsupported). Current is 6.1.3. JUnit 4 is legacy: Vintage is deprecated and runs only temporarily | **outdated** | [13], [14], [9] |
| JUnit:1 | Architecture = Platform + Jupiter + Vintage | Still accurate. Since 6.0 the three share one version number | **correct** | [13], [14] |
| JUnit:1 | Separate `junit-jupiter-api`/`-engine`/`-params` dependencies | Works, but the BOM plus the `junit-jupiter` aggregator is simpler (used in E1; Boot's starter-test pulls `junit-jupiter`) | **correct** but not idiomatic | [60], E1 |
| JUnit:5 (Q-F3) | `@Mock`: "generates a dynamic proxy class at runtime" | Mockito uses Byte Buddy. The **inline** mock maker has been the default since 5.0.0 and instruments classes, which is how final and static mocking work. **OBS E2:** a final class and a static method were mocked with `mockito-core` alone | **partly / imprecise** | [20], E2 |
| JUnit:5 (Q-F6) | "`@Mock` is used to create and inject mock objects" | `@Mock` creates. `@InjectMocks` injects | **wrong** | [22] |
| JUnit:5 (Q-F4) | `when(list.get(argThat(i -> i == 5)))` | The javadoc says `argThat` "will not work with primitive int matchers due to NullPointerException auto-unboxing caveat". **OBS E1: NPE**, and the misused matcher then leaked into the next test as `InvalidUseOfMatchersException`. `intThat` works (E1) | **wrong** (code bug) | [21], E1 |
| JUnit:5 (Q-F5) | `doAnswer(inv -> inv.getArgument(0) + " processed").when(list).add(anyString())` | **OBS E1:** `list.add("x")` throws `ClassCastException`, because a String cannot be cast to the Boolean that `add` returns | **wrong** (code bug) | E1 |
| JUnit:5 (Q-F12) | `doReturn` is for "methods that cannot be stubbed using when(), e.g. spies" | Also needed for void methods. With a spy, `when(spy.get(5))` calls the real method first. **OBS E1:** `IndexOutOfBoundsException`; `doReturn` works | **partly** | E1, [20] |
| JUnit:6 (Q-F7) | `@ExtendWith(MockitoExtension.class)` is "required…Without it, the mock fields would remain null" | `MockitoAnnotations.openMocks(this)` is the documented alternative and returns an `AutoCloseable` | **partly** | [22] |
| JUnit:6 (Q-F8) | After tests it "validates mock usage (if configured)" | The `MockitoSettings.strictness` default is `STRICT_STUBS`. **OBS E1:** an unused stub failed with `UnnecessaryStubbingException` without any configuration | **partly / understated** (on by default) | [23], E1 |
| JUnit:6 (Q-F9) | Injection order: constructor, then setter, then field | The order is correct. The biggest constructor wins, null is passed for args it cannot resolve, other strategies are skipped once construction succeeds, and failures are **not reported** | **correct** but incomplete | [22] |
| JUnit:7 (Q-F11) | A mock's methods "return default values" | **OBS E1:** 0 / null for String, **empty** List/Map, `Optional.empty()`, empty Stream | **partly** (vague) | E1 |
| JUnit:7 (Q-O2) | Use `mockito-inline` 5.11.0 for final, static and construction mocks | `mockito-inline` was last published as **5.2.0**, so 5.11.0 **does not exist** and the build would fail to resolve it. The javadoc says inline became the default in 5.0.0 and the artifact "may be abolished" | **wrong** | [9] Maven Central metadata, [20] |
| JUnit:3 (Q-O3) | `mockito-core` / `mockito-junit-jupiter` 5.11.0 | 5.11.0 dates from 2024-03-01. Latest is 5.25.0 (2026-11-26); Boot 4.2 manages 5.24.0 | **outdated** | [9], [60] |
| JUnit:3 (Q-O4) | `maven-surefire-plugin` 3.2.3 | 3.2.3 dates from 2023-12-09. Latest is 3.6.1. JUnit 6 requires Surefire 3.0.0 or later | **outdated** | [9], [13] |
| JUnit:7–8 | `MockedStatic`/`MockedConstruction` in try-with-resources | Correct. Scope is the current thread and the user-defined scope. Behaviour is restored on close | **correct** | [20] |
| JUnit.md Q-O5 | JDK 21+ dynamic agent warning; use `-javaagent` | Confirmed (javadoc §0.3 shows Maven `argLine` with `-javaagent:${org.mockito:mockito-core:jar}`) | **correct** | [20] |
| JUnit.md Q-O7 | `@MockBean` deprecated in 3.4, removed in 4.0 | Confirmed. `@MockitoBean` cannot be declared on `@Configuration` classes | **correct** | [25], [2] |
| JUnit.md Q-O8 | `mock()` with no class argument since 4.10 | Confirmed (javadoc §54) | **correct** | [20] |
| JUnit.md Q-H7 | `anyString()` does not match null | **OBS E1:** stubbed `f(anyString())` returned null for `f(null)`, so it did not match | **correct** | E1 |

**Verdict counts (B1 = 34 rows, B2 = 22 rows, 56 in total):** correct 19 (B1 11, B2 8) · partly 15 (B1 9, B2 6) · wrong 10 (B1 5, B2 5) · outdated 12 (B1 9, B2 3). The Boot 3.4.0 row is counted under wrong. The XStream row is counted under correct. The Phase-1 Castor/JiBX row is counted under partly.

---

## C. Gap content per subtopic

### C1. Versions and the "what changed" map (Framework 7 / Boot 4)
- **Key facts:**
  - Framework 7 keeps Java 17 as the floor and adopts Jakarta EE 11 [3].
  - Framework 7 removes `spring-jcl`, the `javax.annotation`/`javax.inject` support, path-extension negotiation, suffix and trailing-slash matching, `ListenableFuture`, OkHttp3 support and Undertow [3].
  - Framework 7 adds JSpecify null safety, `BeanRegistrar`, `@Retryable`/`@ConcurrencyLimit` (enabled with `@EnableResilientMethods`), API versioning, `@ImportHttpServices`, `RestTestClient`, `JmsClient` and test-context pausing [3].
  - Framework 7.1 formally deprecates RestTemplate, removes `HandlerMappingIntrospector`, adds an HTTP QUERY method and opt-in ProblemDetail for unhandled exceptions [4].
  - Boot 4 modularises into one module and starter per technology, each with a `-test` starter. `@SpringBootTest` no longer auto-provides MockMvc or TestRestTemplate. `@MockBean` is removed [2], [39].
  - Boot 4.1 and 4.2 remove whatever was deprecated in 4.0 [5], [6].
- **Trade-off:** the classic starters make the 3.5 → 4 upgrade quick but keep the bloat. The team suggests going to 3.5 first and then to 4.0 [1], [2].
- **Interview angle:** "What changed in Boot 4?" A strong answer names the Java 17 floor, Jakarta EE 11, JSpecify, modular starters, Jackson 3, `@MockitoBean`, API versioning and the RestTemplate deprecation.
- **Visual:** a timeline slider (Framework 3 → 7.1, Boot 1 → 4.2). Modules fade in and out at their add and remove versions (Portlet 5.0, iBatis 4.0, JDO 5.0, Castor 5.2, JiBX/remoting/EJB 6.0, Undertow 7.0). This replaces the p8 image.

### C2. IoC container
- **Key facts:**
  - `ApplicationContext` is a superset of `BeanFactory`. It adds automatic BPP/BFPP registration, lifecycle, `MessageSource` and events, so use it by default [34].
  - The team advocates constructor injection: immutability and non-null required deps. Setters are for optional deps with sensible defaults [27].
  - `@Autowired` resolution order:
    1. Match by type.
    2. Narrow with qualifiers. The bean name is the default qualifier [30].
    3. `@Primary` / `@Fallback` (6.2+) [31].
    4. Match the injection-point name against bean names. This needs `-parameters` since 6.1, and 6.2 shortcuts the match when the name hits [30].
    5. Self-injection is the lowest-precedence fallback [61].
  - With several constructors, mark one with `@Autowired`. Otherwise the greediest satisfiable constructor, or the default one, is chosen [61].
- **Lifecycle (internals) [29]:**
  1. Instantiate and populate properties.
  2. Aware callbacks in this order: BeanNameAware → BeanClassLoaderAware → BeanFactoryAware → EnvironmentAware → EmbeddedValueResolverAware → ResourceLoaderAware → ApplicationEventPublisherAware → MessageSourceAware → ApplicationContextAware → ServletContextAware.
  3. BPP `postProcessBeforeInitialization`, where `@PostConstruct` runs via CommonAnnotationBeanPostProcessor (ASSUME, standard implementation detail).
  4. `afterPropertiesSet`, then the custom init-method.
  5. BPP `postProcessAfterInitialization`. **Auto-proxies are created here** (ASSUME/standard).
  6. On shutdown: DestructionAwareBPP (where `@PreDestroy` runs) → `destroy()` → destroy-method.
  - `@Bean` methods infer a public `close`/`shutdown` as the destroy method [28].
  - Prototype beans get **no** destroy callbacks [26].
  - `SmartLifecycle` phases: the lowest phase starts first and stops last, with a 30 s per-phase timeout by default [28].
- **Scopes [26]:**
  - The six scopes are singleton, prototype, request, session, application and websocket. A thread scope exists but is not registered.
  - A prototype injected into a singleton is resolved once. Fixes: `ObjectProvider<T>`/`ObjectFactory`, `@Lookup` method injection, or a scoped proxy (CGLIB by default).
- **Circular dependencies:**
  - Constructor cycles throw `BeanCurrentlyInCreationException` [27].
  - Boot forbids all cycles by default: `spring.main.allow-circular-references=false` since 2.6, and `allowCircularReferences` still defaults to false in 4.2 [38], [60].
- **`@Configuration`:**
  - Full mode (the default, `proxyBeanMethods=true`) CGLIB-subclasses the class, so calls between `@Bean` methods return the container singleton.
  - Lite mode (`proxyBeanMethods=false` or a plain `@Component`) turns `@Bean` methods into plain factory methods. Pass dependencies as parameters [32].
  - Boot's own auto-configs and test configs use `proxyBeanMethods = false` (see [49] examples).
- **SpEL:**
  - SpEL is an expression language for querying and manipulating an object graph at runtime [47].
  - `${…}` is property placeholder resolution; `#{…}` is SpEL evaluation.
  - 7.0.8 added a default limit of 10,000 operations per evaluation [3].
- **Worked example (modern):**
```java
@Component
class ReportService {
  private final ObjectProvider<ReportBuilder> builders;   // prototype-scoped bean
  ReportService(ObjectProvider<ReportBuilder> builders) { this.builders = builders; } // implicit @Autowired
  Report build(Input in) { return builders.getObject().with(in).build(); } // new instance per call
}
@Component @Scope(ConfigurableBeanFactory.SCOPE_PROTOTYPE)
class ReportBuilder { /* mutable, per-use state */ }
```
- **Common mistakes:**
  - Field injection, which hides dependencies and makes unit tests need reflection.
  - Calling `@Bean` methods in lite mode, which silently creates new instances.
  - Expecting `@PreDestroy` on prototypes.
  - Storing mutable state in singletons (thread safety).
  - Relying on name fallback without `-parameters`.
- **Senior angles:**
  - Where exactly is the proxy created? In BPP after-init, which is why `@PostConstruct` runs on the raw target.
  - Why can't the container resolve constructor cycles, and why does Boot also reject setter cycles?
  - Explain `@Fallback` versus `@Primary`.
  - Why does `@Configuration(proxyBeanMethods=false)` speed startup and native images? (HYPO: no CGLIB class generation, per [32].)
- **Visual:**
  - A lifecycle stepper with a scope toggle, where prototype skips destroy, and an "AOP on" toggle that shows the proxy wrapping at BPP-after.
  - An autowiring resolver with Gas/Electric engines and `@Primary`/`@Fallback`/`@Qualifier`/name controls.
  - A circular-dependency toggle that shows the exception.

### C3. Configuration and Environment (Boot)
- **Key facts:**
  - PropertySource precedence, from lowest to highest [36]: default properties → `@PropertySource` → config data files → random → OS env → Java system properties → JNDI → ServletContext/Config params → `SPRING_APPLICATION_JSON` → command-line args → test `properties` → `@DynamicPropertySource` → `@TestPropertySource` → devtools globals.
  - Config file order: in-jar < in-jar profile-specific < outside-jar < outside-jar profile-specific. `.properties` wins over YAML in the same location [36].
  - Relaxed binding applies to `@ConfigurationProperties` [36].
- **Trade-off:** `@ConfigurationProperties` gives typed, validated, IDE-friendly binding of groups of keys. `@Value` suits one-off values and SpEL.
- **Mistake (verified):** `@Value` into `List<String>` from a CSV gives a 1-element list in plain Spring with no ConversionService. Boot installs `ApplicationConversionService` [60], E1/E2.
- **Interview angle:** "Prod has the wrong value. How do you find which source won?" Answer: Actuator `/env` (other agent's cluster) or the precedence list.
- **Visual:** a precedence stack where you drop the same key into several layers and watch the winning value change.

### C4. Spring Boot auto-configuration
- **Key facts:**
  - Candidate classes are listed in `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`. Each is an `@AutoConfiguration`, which is meta-annotated `@Configuration` [37].
  - They must not be component-scanned. Order them with `before`/`after` [37].
  - Conditions: `@ConditionalOnClass/MissingClass`, `OnBean/MissingBean`, `OnProperty`/`OnBooleanProperty`, `OnResource`, `OnWebApplication`/`OnNotWebApplication`/`OnWarDeployment`, `OnExpression` [37].
  - `@ConditionalOnBean`/`MissingBean` are safe only in auto-configs, because these load after user beans [37].
  - Auto-configuration "backs away" when you define your own bean. `--debug` prints the conditions report. Exclude with `exclude`, `excludeName` or `spring.autoconfigure.exclude` [58].
  - Boot 4 moved auto-config packages, e.g. `org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration` [58].
  - Custom starters must not start with `spring-boot` [37].
  - Test custom auto-config with `ApplicationContextRunner` plus `FilteredClassLoader` [37].
- **Internals:**
  - `@SpringBootApplication` = `@SpringBootConfiguration` + `@EnableAutoConfiguration` + `@ComponentScan`.
  - The import selector reads the `.imports` files and filters them by conditions. Since Boot 4 each technology jar ships its own file [39]. (ASSUME: per-module imports files, inferred from modularisation.)
- **Worked example:**
```java
@AutoConfiguration
@ConditionalOnClass(AuditClient.class)
@EnableConfigurationProperties(AuditProperties.class)
public final class AuditAutoConfiguration {
  @Bean @ConditionalOnMissingBean
  AuditClient auditClient(AuditProperties props) { return new AuditClient(props.url()); }
}
// src/main/resources/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
// com.acme.audit.autoconfigure.AuditAutoConfiguration
```
- **Mistakes:**
  - Putting `@ConditionalOnBean` on user configuration, which is order-dependent.
  - Old `spring.factories` registration of auto-configs (legacy).
  - Naming a third-party starter `spring-boot-starter-x`.
- **Senior angles:**
  - How does Boot decide to create a `DataSource`?
  - How do you override exactly one bean?
  - Why did Boot 4 split the 2 MiB autoconfigure jar? Size, accidental auto-config, IDE noise [39].
- **Visual:** a condition evaluator with toggles for classpath jars, user beans and properties. Auto-configs turn green or grey with the matching report line.

### C5. Spring MVC / REST
- **DispatcherServlet flow [41], [42]:**
  1. Bind the context.
  2. Bind the LocaleResolver.
  3. Wrap multipart requests.
  4. `HandlerMapping` finds the handler and its interceptor chain.
  5. `HandlerAdapter` invokes the handler. Argument resolvers handle `@PathVariable`/`@RequestParam`/`@RequestBody`; for `@ResponseBody`, return-value handlers and `HttpMessageConverter`s write the response.
  6. Or `ViewResolver` turns a view name into a View.
  7. `HandlerExceptionResolver` handles exceptions.
  - The Framework 7.1 docs no longer list a ThemeResolver. Theme support was removed in 7.0 [3].
- **Boot:** registers the DispatcherServlet and filters from Spring config. There is no `web.xml` [40].
- **Mapping:**
  - `PathPattern` is the matcher; `AntPathMatcher` use in MVC is deprecated [44], [3].
  - HEAD and OPTIONS are automatic [44].
  - `version = "1.2+"` maps baseline versions. An unsupported version gives 400 [44], [45].
  - The deprecation handler emits `Deprecation`/`Sunset` headers (RFC 9745/8594) [45].
- **Errors:**
  - `ProblemDetail`/`ErrorResponse` follow RFC 9457 and render as `application/problem+json`.
  - Extend `ResponseEntityExceptionHandler` in a `@RestControllerAdvice`, or set Boot's `spring.mvc.problemdetails.enabled`.
  - In 7.1, `instance` is no longer set to the path [43].
- **Clients:** `RestClient` (sync, fluent), `WebClient` (reactive), and HTTP service interfaces (`@GetExchange` + `HttpServiceProxyFactory` or `@ImportHttpServices`). `RestTemplate` is deprecated [46].
- **MVC vs WebFlux:** keep MVC if it works or if you use blocking JPA/JDBC. Reactive code is not inherently faster; it scales with fewer threads under I/O latency, and the learning curve is steep [59].
- **Worked example:**
```java
@RestController @RequestMapping("/orders")
class OrderController {
  private final OrderService service;
  OrderController(OrderService service) { this.service = service; }

  @GetMapping(path = "/{id}", version = "1.0+")
  OrderDto get(@PathVariable long id) { return service.find(id); }

  @PostMapping
  ResponseEntity<OrderDto> create(@Valid @RequestBody CreateOrder cmd, UriComponentsBuilder ucb) {
    OrderDto o = service.create(cmd);
    return ResponseEntity.created(ucb.path("/orders/{id}").build(o.id())).body(o);   // 201 + Location
  }
}
@RestControllerAdvice
class ApiErrors extends ResponseEntityExceptionHandler {
  @ExceptionHandler(OrderNotFoundException.class)
  ProblemDetail notFound(OrderNotFoundException ex) {
    ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    pd.setTitle("Order not found");
    return pd;
  }
}
```
- **Mistakes:**
  - POST returning `void` and therefore 200 instead of 201 + Location (PDF p19).
  - Path-extension content negotiation (removed).
  - Ad-hoc error JSON instead of ProblemDetail.
  - New code built on RestTemplate.
- **Senior angles:**
  - Filter vs HandlerInterceptor vs AOP: where each sits relative to DispatcherServlet.
  - How content negotiation picks a converter.
  - Header vs path vs media-type API versioning trade-offs.
  - Why a public API should not share `@HttpExchange` interfaces between server and client (coupling) [44].
- **Visual:** a request-flow animation with an `Accept` toggle (JSON/XML/problem+json), a version header toggle and an exception toggle that shows the resolver path.

### C6. AOP
- **Key facts:**
  - Core Spring uses a JDK proxy when the target has interfaces and CGLIB otherwise [33].
  - Boot sets CGLIB as the default; `spring.aop.proxy-target-class=false` switches back to JDK proxies [35].
  - In 7.0 the global default applies to all proxy processors, including `@EnableAsync`. `@Proxyable(INTERFACES|TARGET_CLASS)` opts a bean out [3], [33].
  - CGLIB cannot proxy final classes or advise final, private or non-visible methods. The constructor is not called twice, thanks to Objenesis [33].
  - Self-invocation bypasses advice. Fixes, in the docs' order: refactor, inject a self reference, or (discouraged) `AopContext.currentProxy()` with `exposeProxy` [33].
  - Designators: `execution`, `within`, `this`, `target`, `args`, `@target`, `@args`, `@within`, `@annotation`, plus Spring's `bean`. `call`/`get`/`set` and the like throw `IllegalArgumentException` [62].
  - Ordering: `@Order` on the aspect, where lower runs first on the way in and last on the way out. Within one aspect the order is `@Around`, `@Before`, `@After`, `@AfterReturning`, `@AfterThrowing`. `@After` behaves like `finally` [63].
  - `@Around` may call `proceed` zero or more times and can change arguments or the return value [63].
  - Starter rename: `spring-boot-starter-aop` → `spring-boot-starter-aspectj` [2].
- **Trade-off:** Spring AOP is runtime, proxy-based, simple, and limited to public bean methods. AspectJ CTW/LTW weaves bytecode: no self-invocation gap and fields and constructors can be advised, at the cost of build or agent complexity [33].
- **Worked example (fixing p25):**
```java
// What the proxy actually does (conceptually):
class OrderService$$SpringCGLIB extends OrderService {
  private final OrderService target;            // separate instance, NOT super
  @Override public void place() { advice.before(); target.place(); advice.after(); }
}
// Inside target.place(): this.audit() -> 'this' is the target -> audit() advice is skipped.
```
- **Mistakes:**
  - `@Transactional`, `@Async` or `@Cacheable` on private or final methods, or called internally.
  - Relying on undefined aspect order.
  - Using `@Around` where `@Before` suffices.
- **Senior angles:**
  - Why does Boot default to CGLIB? Injecting by concrete class fails with JDK proxies. (HYPO; Boot docs state the default but not the reason.)
  - How does `@Proxyable` change things in 7.0?
  - Self-invocation and `@Transactional` (link to the JPA agent).
- **Visual:** a proxy call animation with toggles for self-invocation, JDK vs CGLIB, final method and a target exception, plus a pointcut playground that flags designators Spring AOP does not support.

### C7. Testing: JUnit 6, Mockito 5, Spring test
- **JUnit:**
  - 6.x requires Java 17. Versions are unified. Vintage is deprecated, which makes JUnit 4 legacy [13], [14].
  - `@CsvSource` now parses with FastCSV, which is stricter [13].
  - `MethodOrderer.Alphanumeric` was removed [13].
  - `@Nested` inherits `@TestMethodOrder` [13].
  - `@Timeout` defaults to seconds. Thread modes are SAME_THREAD, SEPARATE_THREAD and INFERRED. Global defaults come from `junit.jupiter.execution.timeout.*`, and `disabled_on_debug` exists [15].
  - Parameterized sources: `@ValueSource`, `@NullSource`, `@EmptySource`, `@NullAndEmptySource`, `@EnumSource`, `@MethodSource`, `@FieldSource`, `@CsvSource`, `@CsvFileSource`, `@ArgumentsSource`. `@ParameterizedClass` is experimental [16].
  - Tag expressions use `!`, `&`, `|` and parentheses, plus `any()` and `none()` [17].
  - In Surefire, tags go in `<groups>` / `<excludedGroups>` [18], [19].
  - The JUnit-team `junit-platform-surefire-provider` was deprecated in Platform 1.3 and discontinued in 1.4 (search-snippet evidence, see E).
- **Mockito:**
  - Inline mock maker by default since 5.0 [20].
  - On JDK 21+, add `-javaagent:${org.mockito:mockito-core:jar}` to the Surefire `argLine`, with the dependency plugin's `properties` goal [20].
  - `MockitoExtension` is strict-stubs by default; use `lenient()` or `@MockitoSettings(strictness = LENIENT)` sparingly [23].
  - Use `intThat`/`longThat` etc. for primitives [21].
  - `@InjectMocks` failures are silent [22].
  - Static and construction mocks are thread-local and scoped by try-with-resources [20].
  - `mock()` needs no class argument since 4.10 [20].
- **Spring test:**
  - `@MockitoBean` / `@MockitoSpyBean` (Framework) can go on fields, constructor parameters or at type level (`types=`). Field names act as qualifiers and affect context-cache keys. The strategy is REPLACE_OR_CREATE, and spies wrap the bean. They are not usable in `@Configuration` [24], [25].
  - Slices: `@WebMvcTest` (module `spring-boot-webmvc-test`, package `org.springframework.boot.webmvc.test.autoconfigure`) scans only MVC components such as `@Controller` and `@ControllerAdvice`. `@DataJpaTest` lives in `spring-boot-data-jpa-test` [51], [48].
  - `@SpringBootTest` defaults to MOCK. Add `@AutoConfigureMockMvc` for MockMvc/`MockMvcTester` and `@AutoConfigureRestTestClient` for `RestTestClient` [48], [2].
  - `TestRestTemplate` is deprecated in 4.2 [6].
  - The test context cache is shared, and unused contexts are paused [3], [48].
  - `SpringExtension` now uses a method-scoped `ExtensionContext`; `@Nested` tests may need `@SpringExtensionConfig(useTestClassScopedExtensionContext = true)` [3].
  - Testcontainers 2: artifacts are `testcontainers-postgresql` etc. and packages are `org.testcontainers.<module>` [50]. Use `@ServiceConnection`, and prefer container `@Bean`s or `@ImportTestcontainers` so the context cache does not outlive a container [49].
- **Worked example:**
```java
@WebMvcTest(OrderController.class)
class OrderControllerTest {
  @Autowired MockMvcTester mvc;
  @MockitoBean OrderService service;

  @Test void returns404AsProblemDetail() {
    given(service.find(42L)).willThrow(new OrderNotFoundException(42L));
    assertThat(mvc.get().uri("/orders/42").header("API-Version", "1.0"))
        .hasStatus(HttpStatus.NOT_FOUND)
        .bodyJson().extractingPath("$.title").isEqualTo("Order not found");
  }
}

@SpringBootTest @Testcontainers
class OrderRepositoryIT {
  @Container @ServiceConnection
  static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17"); // org.testcontainers.postgresql (TC 2.x)
}
```
  - ASSUME: the API-version header name depends on configuration. The `PostgreSQLContainer` generic signature in TC 2 was not verified.
- **Mistakes (verified in E1):**
  - `argThat` on `int` → NPE.
  - Wrong `doAnswer` return type → ClassCastException.
  - `when(spy…)` calls the real method.
  - `includeTags` in Surefire is ignored, so every test runs.
  - A `mockito-inline` 5.11.0 coordinate does not resolve.
  - Unused stubs fail under strict stubs.
  - Mixing `@MockitoBean` field names across test classes means more contexts and slower suites.
- **Senior angles:**
  - Test pyramid: slices vs `@SpringBootTest` vs Testcontainers.
  - Context-cache economics.
  - Why strict stubs reduce brittle tests.
  - Static mocking as a design smell.
  - Migrating JUnit 4 to 6 and `@MockBean` to `@MockitoBean`.
- **Visual:**
  - A lifecycle timeline (PER_METHOD vs PER_CLASS).
  - A tag-filter sandbox that shows the `includeTags` vs `groups` behaviour from E1/E2.
  - A mock vs spy vs real list side by side (E1 values: mock size 0, spy size 1).
  - A "spot the bug" for the PDF's `argThat`/`doAnswer` lines with the real exception text.

---

## D. Conflicts

| # | Conflict | View A | View B | Trusted & why |
|---|---|---|---|---|
| D1 | Is CGLIB the default proxy type in Framework 7? | The 7.0 release notes describe a global proxy-type default of CGLIB, "like in Spring Boot", applied to all processors [3] | The AOP reference says the core framework suggests interface-based proxies and Boot may enable class-based ones [33] | **Both, reconciled:** the core default is still JDK-proxy-if-interfaces. 7.0 makes a *configured* global default (Boot's CGLIB) apply consistently to every processor and adds `@Proxyable` opt-out. Teach "Boot → CGLIB; plain Spring → JDK if interfaces". |
| D2 | Does Spring still support JiBX? | The OXM reference page (7.1) still has a JiBX section [54] | The spring-oxm jars have no `oxm/jibx` package from 6.0.0 to 7.1.0 [55] | **Jars [55]:** the shipped bytecode is the ground truth, so the docs section is stale. |
| D3 | Version in which RestTemplate was deprecated | The REST clients reference: "As of Spring Framework 7.0, RestTemplate is deprecated" [46] | The 7.1 release notes: formally deprecated in 7.1 [4]. The 7.0 notes: deprecated in the docs, `@Deprecated` in 7.1 [3] | **Both, reconciled:** documentation deprecation in 7.0, `@Deprecated` annotation in 7.1, removal planned for 8.0. |
| D4 | Castor/JiBX removal version | Phase 1 (Spring.md) said they were removed in 5.0 | Jars: Castor removed in 5.2.0, JiBX in 6.0.0; the 5.0 notes name only XMLBeans among them [52], [55] | **Jars [55]** |
| D5 | Boot 4.1's Framework version | The 4.1 notes text says 7.0.8 but the link points to the 7.0.7 tag [5] | — | Unresolved patch detail and immaterial. Teach "Boot 4.1 = Framework 7.0.x". |
| D6 | Mockito latest | A web search surfaced Sonatype "5.23.0 latest" and Debian "5.24.0 available" | Maven Central metadata: 5.25.0 published 2026-11-26 [9] | **Maven Central [9]** (primary registry). |
| D7 | JUnit 6.0.0 Kotlin baseline | A search snippet of the 6.0.2 notes said "Kotlin 2.1" | The 6.0.0 notes say 2.2 [13] | **[13]**, the release's own notes. |
| D8 | PDF vs reality on `@Value` List | PDF p17 implies CSV-to-List always works | E1/E2: only with a ConversionService; Boot provides one [60] | **Experiment + Boot source.** |

---

## E. Uncertain items

- **UNCERTAIN:**
  - **Single-constructor implicit `@Autowired` "since 4.3":** from memory. The current reference states the rule but gives no version [61]. Say "long-standing" unless the 4.3 notes are checked.
  - **`junit-platform-surefire-provider` deprecated in Platform 1.3, discontinued in 1.4:** from a search-result snippet attributed to the JUnit docs. I did not fetch the page.
  - **JEP 320 (removal of `javax.annotation` in Java 11):** not re-fetched. It is consistent with Phase 1 and widely documented.
  - **Support end dates for Boot and Framework:** these come from endoflife.date (secondary). spring.io's support pages rendered without data (see G).
  - **Hibernate Validator 9.2 support "in 7.1.1":** listed in the 7.1 release notes [4], but 7.1.1 was not on Maven Central on 2026-12-02. It refers to an upcoming patch.
  - **`@DataJpaTest` behaviour** (transaction per test with rollback, embedded DB replacement, container detection since 3.4 [25]): the 4.2 testing page was truncated before that section. It is owned by the JPA agent anyway.
  - **Where `@PostConstruct` and auto-proxy creation sit in the lifecycle:** the BPP placement is standard implementation knowledge (CommonAnnotationBeanPostProcessor, AbstractAutoProxyCreator). The BeanFactory javadoc lists only the interface callbacks [29].
  - **Testcontainers 2 `PostgreSQLContainer` generics and exact package:** the package pattern `org.testcontainers.<module>` is from [50], but I did not inspect the Postgres class itself.
  - **Mockito inline mock maker for interfaces:** E1 showed a `codegen.List$MockitoMock` class for an interface mock. This is consistent with Byte Buddy subclass generation for interfaces, but the exact internal policy is not documented in [20].
  - **Maven unknown-parameter warning:** observed with Maven 3.9.6 (E1). Older Maven 3.8 may not warn, so the include filter would be fully silent there (HYPO).
- **Not verified (out of scope or owned elsewhere):** `@Repository` redundancy on Spring Data interfaces (JPA agent), virtual-thread specifics (`spring.threads.virtual.enabled` is mentioned in [1]), and the PDF's JMS-module wording.

---

## F. Sources

Type key: primary = vendor's own docs, release notes, artifacts; secondary = third party.

1. Spring Boot 4.0 Release Notes — spring-projects (GitHub wiki) — https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Release-Notes — retrieved 2026-12-02 — primary
2. Spring Boot 4.0 Migration Guide — spring-projects (GitHub wiki) — https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide — 2026-12-02 — primary
3. Spring Framework 7.0 Release Notes — spring-projects (GitHub wiki) — https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-7.0-Release-Notes — 2026-12-02 — primary
4. Spring Framework 7.1 Release Notes — spring-projects (GitHub wiki) — https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-7.1-Release-Notes — 2026-12-02 — primary
5. Spring Boot 4.1 Release Notes — spring-projects — https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.1-Release-Notes — 2026-12-02 — primary
6. Spring Boot 4.2 Release Notes — spring-projects — https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.2-Release-Notes — 2026-12-02 — primary
7. Spring Framework 7.0 General Availability — spring.io blog — https://spring.io/blog/2025/11/13/spring-framework-7-0-general-availability/ — 2026-12-02 — official
8. (unused number, kept for stability)
9. Maven Central metadata and directory listings (spring-boot, spring-context, junit-bom, mockito-core, mockito-inline, maven-surefire-plugin, testcontainers, testcontainers-postgresql, jakarta.annotation-api, spring-struts, spring-webmvc-portlet) — Sonatype/Maven Central — https://repo1.maven.org/maven2/ (e.g. …/org/mockito/mockito-inline/maven-metadata.xml) — 2026-12-02 — primary (artifact registry)
10. Spring Framework release/support table — endoflife.date — https://endoflife.date/spring-framework — 2026-12-02 — secondary
11. Spring Boot release/support table — endoflife.date — https://endoflife.date/spring-boot — 2026-12-02 — secondary
12. Supported Versions — spring-projects (GitHub wiki) — https://github.com/spring-projects/spring-boot/wiki/Supported-Versions — 2026-12-02 — primary
13. JUnit 6.0.0 Release Notes — JUnit team — https://docs.junit.org/6.0.0/release-notes/ — 2026-12-02 — primary
14. JUnit User Guide (6.1.3) overview — JUnit team — https://docs.junit.org/current/user-guide/ — 2026-12-02 — primary
15. JUnit User Guide: Timeouts — JUnit team — https://docs.junit.org/current/writing-tests/timeouts.html — 2026-12-02 — primary
16. JUnit User Guide: Parameterized Classes and Tests — JUnit team — https://docs.junit.org/current/writing-tests/parameterized-classes-and-tests.html — 2026-12-02 — primary
17. JUnit User Guide: Tags — JUnit team — https://docs.junit.org/current/running-tests/tags.html — 2026-12-02 — primary
18. Using JUnit Platform — Apache Maven Surefire — https://maven.apache.org/surefire/maven-surefire-plugin/examples/junit-platform.html — 2026-12-02 — primary
19. surefire:test goal parameters — Apache Maven Surefire — https://maven.apache.org/surefire/maven-surefire-plugin/test-mojo.html — 2026-12-02 — primary
20. Mockito class Javadoc 5.25.0 (from mockito-core-5.25.0-javadoc.jar) — Mockito — https://repo1.maven.org/maven2/org/mockito/mockito-core/5.25.0/mockito-core-5.25.0-javadoc.jar — 2026-12-02 — primary
21. ArgumentMatchers Javadoc 5.25.0 (same jar) — Mockito — same URL as [20] — 2026-12-02 — primary
22. InjectMocks Javadoc 5.25.0 (same jar) — Mockito — same URL as [20] — 2026-12-02 — primary
23. MockitoSettings / MockitoExtension / Strictness Javadoc 5.25.0 — Mockito — https://repo1.maven.org/maven2/org/mockito/mockito-junit-jupiter/5.25.0/mockito-junit-jupiter-5.25.0-javadoc.jar — 2026-12-02 — primary
24. @MockitoBean and @MockitoSpyBean — Spring Framework reference 7.1 — https://docs.spring.io/spring-framework/reference/testing/annotations/integration-spring/annotation-mockitobean.html — 2026-12-02 — primary
25. Spring Boot 3.4 Release Notes — spring-projects — https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.4-Release-Notes — 2026-12-02 — primary
26. Bean Scopes — Spring Framework reference — https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html — 2026-12-02 — primary
27. Dependency Injection — Spring Framework reference — https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html — 2026-12-02 — primary
28. Customizing the Nature of a Bean — Spring Framework reference — https://docs.spring.io/spring-framework/reference/core/beans/factory-nature.html — 2026-12-02 — primary
29. BeanFactory Javadoc — Spring Framework — https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/beans/factory/BeanFactory.html — 2026-12-02 — primary
30. Fine-tuning Annotation-based Autowiring with Qualifiers — Spring Framework reference — https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/autowired-qualifiers.html — 2026-12-02 — primary
31. Fine-tuning with @Primary or @Fallback — Spring Framework reference — https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/autowired-primary.html — 2026-12-02 — primary
32. Java-based Configuration: Basic Concepts — Spring Framework reference — https://docs.spring.io/spring-framework/reference/core/beans/java/basic-concepts.html — 2026-12-02 — primary
33. Proxying Mechanisms — Spring Framework reference — https://docs.spring.io/spring-framework/reference/core/aop/proxying.html — 2026-12-02 — primary
34. The BeanFactory API — Spring Framework reference — https://docs.spring.io/spring-framework/reference/core/beans/beanfactory.html — 2026-12-02 — primary
35. Aspect-Oriented Programming — Spring Boot reference — https://docs.spring.io/spring-boot/reference/features/aop.html — 2026-12-02 — primary
36. Externalized Configuration — Spring Boot reference — https://docs.spring.io/spring-boot/reference/features/external-config.html — 2026-12-02 — primary
37. Creating Your Own Auto-configuration — Spring Boot reference — https://docs.spring.io/spring-boot/reference/features/developing-auto-configuration.html — 2026-12-02 — primary
38. Spring Boot 2.6 Release Notes — spring-projects — https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-2.6-Release-Notes — 2026-12-02 — primary
39. Modularizing Spring Boot — spring.io blog (2025-10-28) — https://spring.io/blog/2025/10/28/modularizing-spring-boot — 2026-12-02 — official
40. DispatcherServlet — Spring Framework reference — https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet.html — 2026-12-02 — primary
41. DispatcherServlet Processing — Spring Framework reference — https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/sequence.html — 2026-12-02 — primary
42. Special Bean Types — Spring Framework reference — https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/special-bean-types.html — 2026-12-02 — primary
43. Error Responses — Spring Framework reference — https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-rest-exceptions.html — 2026-12-02 — primary
44. Mapping Requests — Spring Framework reference — https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html — 2026-12-02 — primary
45. API Versioning — Spring Framework reference — https://docs.spring.io/spring-framework/reference/web/webmvc-versioning.html — 2026-12-02 — primary
46. REST Clients — Spring Framework reference — https://docs.spring.io/spring-framework/reference/integration/rest-clients.html — 2026-12-02 — primary
47. Spring Expression Language — Spring Framework reference — https://docs.spring.io/spring-framework/reference/core/expressions.html — 2026-12-02 — primary
48. Testing Spring Boot Applications — Spring Boot reference — https://docs.spring.io/spring-boot/reference/testing/spring-boot-applications.html — 2026-12-02 — primary
49. Testcontainers — Spring Boot reference — https://docs.spring.io/spring-boot/reference/testing/testcontainers.html — 2026-12-02 — primary
50. Testcontainers for Java 2.0.0 release — testcontainers (GitHub) — https://github.com/testcontainers/testcontainers-java/releases/tag/2.0.0 — 2026-12-02 — primary
51. Test Slices appendix — Spring Boot reference — https://docs.spring.io/spring-boot/appendix/test-auto-configuration/slices.html — 2026-12-02 — primary
52. Spring Framework 5.0 Release Notes — spring-projects — https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-5.0-Release-Notes — 2026-12-02 — primary
53. Spring Framework 6.0 Release Notes — spring-projects — https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-6.0-Release-Notes — 2026-12-02 — primary
54. Marshalling XML (OXM) — Spring Framework reference — https://docs.spring.io/spring-framework/reference/data-access/oxm.html — 2026-12-02 — primary
55. Jar inspection: spring-oxm (4.3.30 … 7.1.0), spring-orm (3.2.18, 4.0.0, 4.3.30, 5.0.0), spring-web (4.3.30, 5.0.0, 5.3.39, 6.0.0, 7.1.0), spring-context (5.3.39, 6.0.0, 7.1.0) — Maven Central — https://repo1.maven.org/maven2/org/springframework/ — 2026-12-02 — primary (artifacts)
56. (unused number, kept for stability)
57. System Requirements — Spring Boot reference 4.2.0 — https://docs.spring.io/spring-boot/system-requirements.html — 2026-12-02 — primary
58. Auto-configuration — Spring Boot reference — https://docs.spring.io/spring-boot/reference/using/auto-configuration.html — 2026-12-02 — primary
59. Applicability / Concurrency Model (WebFlux overview) — Spring Framework reference — https://docs.spring.io/spring-framework/reference/web/webflux/new-framework.html — retrieved 2026-12-03 — primary
60. spring-boot-starter 4.2.0 pom, spring-boot-starter-test 4.2.0 pom, spring-boot-dependencies 4.2.0 pom (2026-12-02); spring-boot-4.2.0-sources.jar (`SpringApplication`, `ApplicationProperties`) (2026-12-03) — Maven Central — https://repo1.maven.org/maven2/org/springframework/boot/ — primary (artifacts/source)
61. Using @Autowired — Spring Framework reference — https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/autowired.html — retrieved 2026-12-03 — primary
62. Declaring a Pointcut — Spring Framework reference — https://docs.spring.io/spring-framework/reference/core/aop/ataspectj/pointcuts.html — retrieved 2026-12-03 — primary
63. Declaring Advice — Spring Framework reference — https://docs.spring.io/spring-framework/reference/core/aop/ataspectj/advice.html — retrieved 2026-12-03 — primary

Search-only evidence, not fetched and used only for leads or flagged as uncertain:
- WebSearch results that pointed to the spring.io Boot 4.0.0 announcement (2025-11-20) and InfoQ coverage.
- A snippet stating the JUnit surefire-provider was deprecated in 1.3 and discontinued in 1.4.
- Sonatype and Debian pages listing Mockito 5.23/5.24.
- The MyBatis blog on the removal of iBatis in Spring 4.

---

## G. Fetch failures

| URL | Error / outcome | Fallback used |
|---|---|---|
| https://javadoc.io/doc/org.mockito/mockito-core/latest/org/mockito/Mockito.html | Returned only the JS navigation shell, with no Javadoc body | Javadoc jar from Maven Central [20] |
| https://javadoc.io/doc/org.mockito/mockito-junit-jupiter/latest/org/mockito/junit/jupiter/MockitoExtension.html | Same: shell only (it showed version 5.23.0) | Javadoc jar [23] |
| https://javadoc.io/static/org.mockito/mockito-core/5.25.0/org/mockito/Mockito.html (curl) | First attempt: 0 bytes. Retry: **HTTP 404** | Javadoc jar [20] |
| https://spring.io/projects/spring-boot#support | Page rendered without the support table | endoflife.date [11] (secondary), Supported-Versions wiki [12] |
| https://spring.io/projects/generations | "No generations data available for the selected version" | endoflife.date [10], [11] |
| https://github.com/spring-projects/spring-framework/wiki/Upgrading-to-Spring-Framework-5.x | No removal details; links to the release notes | 5.0 Release Notes [52] |
| https://github.com/spring-projects/spring-framework/wiki/Upgrading-to-Spring-Framework-6.x | No removal details; links to the release notes | 6.0 Release Notes [53] |
| https://github.com/spring-projects/spring-framework/wiki/What%27s-New-in-Spring-Framework-5.x | No 5.0 removal list | [52] |
| https://docs.junit.org/current/user-guide/ | Overview only, with no section bodies | Section pages [15]–[17] |
| https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet.html | Intro only (sequence and bean types are on subpages) | [41], [42] |
| https://docs.spring.io/spring-boot/reference/features/external-config.html | Truncated at 100k chars; the @ConfigurationProperties vs @Value table was not read | Kept only the facts I read. The comparison is marked as general knowledge in C3 |
| https://docs.spring.io/spring-boot/reference/testing/spring-boot-applications.html | Truncated before the @DataJpaTest section | Slices appendix [51]. @DataJpaTest behaviour is listed in E |
| Boot 4.0 Migration Guide, 4.1, 4.2, 3.4 and 2.6 release notes (URLs [2], [5], [6], [25], [38]) | Each truncated at 100k chars, with the tail unread | The facts needed were in the read portion. I did not fetch the remaining offsets |
| https://docs.spring.io/spring-framework/reference/core/expressions.html | Overview only, with no evaluation-context or limit details | SpEL operation limit taken from [3] |
| Local tooling: `strings` not available in Git Bash when checking class constants | Command not found | Used `grep -a` on the class bytes instead |
