# Inventory: Spring_29Dec25.pdf (26 pages)

Source: `Study_29Dec2025\Spring_29Dec25.pdf`. I read the full extracted text (`text\Spring_29Dec25.txt`, 1294 lines, all 26 page markers) and viewed both embedded images (`img\Spring_p8_0.jpg`, `img\Spring_p8_1.jpg`). Phase 1 is read-only: I did no web research. Version and date claims are marked **[verify P2]**.

Tags: FACT = read in the PDF; OBS = what I observed; ASSUME / HYPO = my inference; REC = recommendation.

---

## 1. One-line description

These are interview-prep notes on **core Spring Framework**: IoC/DI (much of it XML), bean lifecycle, scopes, autowiring, `@Value`/SpEL, stereotype and Spring MVC/REST mapping annotations, and an AOP section. Most of the text looks like pasted AI/tutorial answers dated "2025". The notes stop at AOP. **Spring Boot internals, Data JPA, `@Transactional`, Security, Actuator, Cloud/microservices and testing are not covered.**

---

## 2. Topic index (every page accounted for)

| Pages | Topic | Subtopics |
|---|---|---|
| 1 | Spring intro, IoC | What Spring is ("plumbing"); IoC and the Hollywood Principle; **table: BeanFactory vs ApplicationContext**; start of DI (Car/Engine without DI) |
| 1–3 | Dependency Injection | Car/Engine DI example; note that `@Autowired` is optional on a single constructor; **constructor / setter / field injection** with "best for" notes; Spring 7 note; DI recap paragraph (duplicate) |
| 3–4 | DI via XML | `Student` class (constructor + setter); "Is a default constructor required?"; `applicationContext.xml` with `constructor-arg index`, `type`, `property`; Boot `@ImportResource` runner |
| 4–5 | Constructor injection (XML) | (a) primitive/String `value`+`type`; (b) dependent object `ref` (Address); (c) `<list>/<set>/<map>` in `constructor-arg` |
| 5–6 | Setter injection (XML) | (a) primitive/String; (b) `ref` Address; (c) collections in `<property>` |
| 6–8 | "How to create a Spring application" | Legacy route: pom (`spring-context` 6.1.14), Student POJO, XML, `DefaultListableBeanFactory` + `XmlBeanDefinitionReader` (lazy). Boot route: pom (`spring-boot-starter` 3.4.0), `@ImportResource`, eager loading |
| 8–9 | Spring modules by layer | **Image: Spring Framework Runtime module diagram**; **Image: Spring and JEE layers (YouTube screenshot)**; Data Access/Integration (JDBC, ORM, OXM, JMS, Transactions); Web (Web, Servlet, Portlet, Struts); AOP, Aspects, Instrumentation; Core Container (Core, Beans, Context, SpEL); Test |
| 9–11 | Bean lifecycle | 8 core stages (instantiate → populate → Aware → BPP before → init → BPP after → ready → destroy); 3 ways to hook in (annotations, InitializingBean/DisposableBean, XML init/destroy-method); **comparison table** with execution order; hybrid example; shutdown-hook note; javax→jakarta annotation note + Maven dependency |
| 11–12 | Enabling annotations | `<context:annotation-config/>` vs `<context:component-scan/>`; `@Configuration` + `@ComponentScan`; `AnnotationConfigApplicationContext`; Boot `@SpringBootApplication`; **comparison table** |
| 12–13 | Autowiring | **Table: no / byName / byType / constructor** (XML attribute vs annotation); XML examples; annotation examples (`@Autowired`, `@Qualifier`, implicit constructor) |
| 13–15 | Standalone collections | `util` namespace header; `<util:list>`/`<util:map>` + `ref`; Java-config equivalent (`@Bean` List + `@Qualifier`); **table: inline vs standalone** |
| 15 | Bean scopes | singleton, prototype, request, session, globalSession, application; `@Scope` on `@Component`/`@Bean`; XML `scope` attribute |
| 15–16 | Creating beans | `@Component` (implicit, needs scanning); `@Bean` (explicit, third-party); XML `<bean>` |
| 16–18 | Annotation glossary + `@Value`/SpEL | `@Component`, `@ComponentScan`, `@Bean`, `@Configuration`, `@Autowired`, `@Qualifier`, `@Profile`, `@Test`, `@Value` (basic, default, list, SpEL sysprop/arithmetic/map, constructor param); syntax reference `${}` / `#{}` / `${k:default}`; SpEL `T(...)` static calls and `new` |
| 18 | Spring Boot annotations | `@SpringBootApplication` (= `@Configuration` + `@EnableAutoConfiguration` + `@ComponentScan`), `@EnableAutoConfiguration`, `@SpringBootConfiguration` |
| 18–20 | Stereotypes + MVC mapping annotations | `@Controller`, `@RestController`, `@Service`, `@Repository`; `@RequestMapping`, `@GetMapping`, `@PostMapping`, `@PutMapping`, `@DeleteMapping`, `@PatchMapping`; OPTIONS via `@RequestMapping(method=OPTIONS)`; `@RequestParam`, `@RequestBody`, `@ResponseBody`, `@PathVariable` |
| 20–21 | `@Controller` vs `@RestController` | **Comparison table**; view resolution example with `Model`; REST example |
| 21 | REST formats | "Does REST only return JSON?"; content negotiation (Accept, Content-Type, URI extensions) |
| 21–26 | Spring AOP | Cross-cutting concerns; **terminology table**; Aspect; **advice types table** + one example per advice; JoinPoint + **methods table**; pointcut `execution(...)` syntax; `@Pointcut` reuse; complete example (Service/Aspect/Controller); **limitations table**; **Spring AOP vs AspectJ table** (twice); proxy-based explanation with pseudo-proxy; weaving + **weaving-types table**; AspectJ field-access example |
| 26 | (end) | Only the last 2 lines of the AspectJ example. The PDF ends abruptly, with no conclusion. |

### Coverage of requested areas

| Area | Coverage | Where |
|---|---|---|
| IoC / DI | **Good, but XML-heavy** (about 8 of 26 pages are XML wiring) | 1–8, 11–16 |
| Bean scopes | **Thin**: list plus `@Scope`. No prototype-in-singleton problem, scoped proxies, `ObjectProvider` or websocket scope. | 15 |
| Bean lifecycle | **Medium**: stages and the 3 callback styles with order. No BeanFactoryPostProcessor, BeanDefinition phase or prototype-destroy caveat. | 9–11 |
| AOP | **Good** (most complete section) | 21–26 |
| Spring Boot auto-config | **Very thin**: one line each for `@SpringBootApplication`/`@EnableAutoConfiguration`. No starters, `@Conditional*`, `AutoConfiguration.imports`, properties/profiles, `@ConfigurationProperties` or embedded server. | 12, 18 |
| MVC / REST | **Medium**: mapping annotations, `@Controller` vs `@RestController`, content negotiation. No DispatcherServlet flow, exception handling (`@ControllerAdvice`, ProblemDetail), validation, status codes, ResponseEntity patterns or REST clients. | 18–21 |
| Spring Data JPA | **Almost none**: one `UserRepository extends JpaRepository` snippet | 19 |
| `@Transactional` (propagation / isolation) | **Absent**. "Transactions module" gets one sentence (p9) and "transaction management" appears as an AOP example (p21). | 9, 21 |
| Security | **Absent**. "Security" appears only as a cross-cutting-concern bullet. | 21 |
| Actuator | **Absent** | — |
| Microservices / Spring Cloud | **Absent** (the p8 image mentions JEE layers only) | — |
| Testing | **Absent**: "Test module" one line (p9), `@Test` one line (p17) | 9, 17 |

---

## 3. Artifacts

### 3a. Images (2, both on p8)

| ID | Page | What it shows | Adds info beyond text? |
|---|---|---|---|
| `Spring_p8_0.jpg` | 8 | Classic "Spring Framework Runtime" box diagram. **Data Access/Integration** (JDBC, ORM, OXM, JMS, Transactions); **WEB (MVC/Remoting)** (Web, Servlet, Portlet, Struts); a row with AOP, Aspects, Instrumentation; **Spring Core Container** (Core, Beans, Context, Expression Language); **Test** at the bottom. | **Some**: it shows the layering and stacking that the bullet list on p8–9 does not. The content is the same as the text. **It is outdated** (Spring 2.5/3.x era: Portlet/Struts were removed and WebFlux/WebSocket/Messaging are missing). Redraw it as a modern, interactive module map instead of reusing it. |
| `Spring_p8_1.jpg` | 8 | **Screenshot of a YouTube video** (the player bar shows 12:35/15:26; channel watermark bottom-right, partly visible "Learn code with Durge…"; book clip-art top-right). Title "Spring and JEE". Left: UI Layer → Business/Services Layer → Data Access Layer → DB. Right: ProductController ← (inject) ProductService ← (inject) ProductDao → DB. | **Yes**, a little: it is the only place the notes show layered architecture with DI wiring between Controller, Service and DAO. **Do not reuse it** (third-party copyrighted frame with player chrome). Redraw it as an original diagram. |

### 3b. Tables (13)

| # | Page | Table | Notes |
|---|---|---|---|
| T1 | 1 | BeanFactory vs ApplicationContext (loading, features, annotations, post-processors, resource usage, events) | Cells wrap badly in extraction ("Post-\nProcessors", "Resource\nUsage") |
| T2 | 10 | Lifecycle callback styles: annotations vs InitializingBean vs XML init-method (coupling, execution order, modern usage) | Useful order: @PostConstruct → afterPropertiesSet → init-method |
| T3 | 12 | Ways to enable annotations (XML annotation-config, XML component-scan, Java @ComponentScan, Boot) | |
| T4 | 12 | Autowiring modes: no/byName/byType/constructor → XML attribute → annotation | Mapping byName↔@Qualifier is imprecise (see issues) |
| T5 | 15 | Inline vs standalone collections | |
| T6 | 20 | @Controller vs @RestController (goal, return value, format, @ResponseBody, composition) | |
| T7 | 21–22 | AOP terminology: Aspect, Advice, Join Point, Pointcut | Missing Target, Proxy, Weaving, Advisor, Introduction |
| T8 | 22 | Advice types (@Before, @After, @AfterReturning, @AfterThrowing, @Around) | |
| T9 | 23 | JoinPoint methods (getSignature, getArgs, getTarget, getThis) | |
| T10 | 24 | Spring AOP limitations (proxy-based, self-invocation, method-level only, runtime weaving) | |
| T11 | 24 | Spring AOP vs AspectJ (3 rows) | **Duplicated** by T13 |
| T12 | 25 | Weaving types (compile-time, load-time, runtime) | |
| T13 | 25 | Spring AOP vs AspectJ (4 rows) | Duplicate of T11 with one more row |

### 3c. Code blocks (about 88 snippets; grouped)

| Pages | Lang | What it demonstrates |
|---|---|---|
| 1 | Java | `Car` creating `new GasEngine()` (tight coupling) |
| 1–2 | Java | `Car(Engine)` constructor DI + manual usage (`new ElectricEngine()`) |
| 2 | Java | Constructor injection `@Component Car` (final field) |
| 2 | Java | Setter injection with `@Autowired setEngine` |
| 2 | Java | Field injection `@Autowired private Engine` |
| 3 | Java | `Student` (no-arg + 2-arg ctor, `setEmail`, `display`) |
| 3–4 | XML | `applicationContext.xml`: `constructor-arg index`, `type`, `property` (**broken namespaces**) |
| 4 | Java | `@SpringBootApplication @ImportResource` runner + `getBean("studentBean", Student.class)` |
| 4 | XML | constructor-arg primitive/String with `type` |
| 4 | XML | Address bean + `constructor-arg ref` |
| 5 | XML | constructor-arg `<list>/<set>/<map>` |
| 5 | XML | property primitive/String |
| 5 | XML | Address via property + `property ref` |
| 5–6 | XML | property `<list>/<set>/<map>` |
| 6 | XML | `pom.xml` with `spring-context` **6.1.14** |
| 6–7 | Java | `Student` POJO (`setName`, `displayInfo`) |
| 7 | XML | `applicationContext.xml` with **bogus `www.xml-source.org` namespace** |
| 7 | Java | `DefaultListableBeanFactory` + `XmlBeanDefinitionReader` + `ClassPathResource` (lazy BeanFactory) |
| 7 | XML | pom `spring-boot-starter` **3.4.0** |
| 8 | Java | `@ImportResource` Boot runner (**duplicate** of p4) |
| 10–11 | Java | `MyBean implements InitializingBean, DisposableBean` with `@PostConstruct`/`@PreDestroy`/xmlInit/xmlDestroy (callback order) |
| 11 | XML | one-line `<bean ... init-method destroy-method>` (**malformed**) |
| 11 | XML | Maven `jakarta.annotation-api` 3.0.0 |
| 11 | XML | `context` namespace, `annotation-config`, `component-scan` |
| 11 | Java | `@Configuration @ComponentScan AppConfig` + `new AnnotationConfigApplicationContext(JavaCofiguration.class)` (**typo/mismatch**) |
| 12 | XML | autowire `byName`, `byType`, `constructor` (3 snippets) |
| 13 | Java | `@Autowired` field; `@Autowired @Qualifier("electricEngine")`; implicit constructor autowiring (3 snippets) |
| 13 | XML | `util` namespace header (`springbeans.xsd` typo) |
| 14 | XML | `<util:list>`, `<util:map>` + ref injection |
| 14–15 | Java | `@Bean(name="sharedCourseList") List<String>` + `@Qualifier` constructor injection |
| 15 | Java | `@Scope("prototype")` on `@Component` and `@Bean` |
| 15 | XML | `scope="prototype"` |
| 16 | XML+Java | context tags (**duplicate** of p11) + `@Component MyService` |
| 16 | Java | `@Configuration AppConfig @Bean myService()` |
| 16 | XML | plain `<bean id class>` |
| 17 | Java | `@Value`: `${app.name}`, `${app.timeout:3000}`, list from CSV, `#{systemProperties['user.home']}`, `#{10 + 20}`, `#{${my.map.property}}` (6 snippets) |
| 18 | Java | `@Value` on constructor param (`DatabaseConfig`) |
| 18 | Java | SpEL `T(java.lang.Math).sqrt(25)`, `new java.lang.String('John')` (**smart quotes**) |
| 18 | Java | `@SpringBootApplication App`, `@EnableAutoConfiguration MyConfig`, `@SpringBootConfiguration MyBootConfig` |
| 18 | Java | `@Controller WebController @RequestMapping("/home")` |
| 19 | Java | `@RestController` one-liner, `@Service`, `@Repository interface UserRepository extends JpaRepository<User, Long>` |
| 19 | Java | `@RequestMapping("/users")`, `@GetMapping("/{id}")`, `@PostMapping` (void), `@PutMapping`, `@DeleteMapping` returning `ResponseEntity`, `@PatchMapping` with `Map<String,Object>` |
| 19 | Java | OPTIONS handler with `ResponseEntity.ok().allow(...)` |
| 20 | Java | `@RequestParam`, `@RequestBody`, `@ResponseBody`, `@PathVariable("id")` (4 snippets) |
| 20–21 | Java | `@Controller` with `Model` + view name, and `@ResponseBody` JSON method |
| 21 | Java | `@RestController ApiController` returning `User` |
| 22 | Java | `@Aspect @Component LoggingAspect` skeleton |
| 22–23 | Java | `@Before`, `@After`, `@AfterReturning(returning=)`, `@AfterThrowing(throwing=)`, `@Around` with `ProceedingJoinPoint.proceed()` (5 snippets) |
| 23 | Java | `JoinPoint` signature/args logging |
| 23 | text | pointcut grammar `execution(modifiers returnType package.class.method(arguments))`; class-level and package-level examples |
| 23–24 | Java | `@Pointcut serviceLayer()` + `@Before("serviceLayer()")` |
| 24 | Java | Complete example: `UserService`, `UserAspect`, `UserController` |
| 25 | Java | `UserService.getUser()` + **pseudo `UserServiceProxy extends UserService { super.getUser(); }`** (misleading, see issues) |
| 25 | pseudo | before/after weaving (`aspect.before(); …; aspect.after();`) |
| 25–26 | Java | AspectJ `@Before("get(* com.example..*)")` field-access advice |

Counts: **2 images, 13 tables, about 88 code snippets** (roughly 55 Java, 30 XML, 3 pseudo/grammar).

---

## 4. Quality issues

Confidence: H = high, M = medium, L = low. **[verify P2]** = version or date claim for Phase 2 to confirm.

### 4a. Text-extraction glitches / broken source

| Page | Quote | Problem | Conf |
|---|---|---|---|
| 3, 14 | `<beans xmlns="www.springframework.org" xmlns:xsi="www.w3.org" ...` | Namespace URIs are truncated to bare hostnames. This is probably a copy-paste from an AI answer whose links were stripped. The XML is invalid; the namespace should be `http://www.springframework.org/schema/beans`. In p14, `xmlns:util` has the same value as the default namespace. | H |
| 6 | `<project xmlns="maven.apache.org" xmlns:xsi="www.w3.org" xsi:schemaLocation="maven.apache.org maven.apache.org">` | Same truncation in the pom | H |
| 7 | `<beans xmlns="www.xml-source.org" ... www.xml-source.org/spring-beans.xsd` | The namespace is fabricated. This XML would not load. | H |
| 11 | `xsi:schemaLocation="http://www.springframework.org/schema/beans  www.springframework.org ..."` | Partially truncated schema locations | H |
| 13 | `.../beans/springbeans.xsd`, `.../util/springutil.xsd` | Hyphen missing (`spring-beans.xsd`, `spring-util.xsd`). Could be a typo or a lost hyphen. | M |
| 11 | `<bean class”org.sample.MyBean” name=”myBean” init-method=” xmlInit” destroy-method=” xmlDestroy”>` | Missing `=` after `class`, curly quotes, leading spaces inside the method names, tag not closed | H |
| 13, 18 | `@Qualifier(“name”)`, `@Value(“#{ T(java.lang.Math).sqrt(25) }”)`, `‘John’` | Curly quotes (Word autocorrect), so the code would not compile | H |
| 1, 10, 12, 20 | `Post-\nProcessors`, `Resource\nUsage`, `Required\nAnnotation` | Table cells split across lines. Rebuild these tables by hand. | H (extraction) |
| 9, 21, 24, 25 | `AOP .`, `JSP ,` | Space before punctuation (kerning artifact) | H (cosmetic) |

### 4b. Typos

| Page | Quote | Fix |
|---|---|---|
| 2 | "objects which are calls Beans" | "called Beans" |
| 8 | "OXM (object SML mapper)" | "Object/XML Mapping" |
| 9 | "JMS (Java Message Server)" | "Java Message Service" |
| 9 | "application server’s use" | "application servers use" |
| 11 | `AnnotationConfigApplicationContext(JavaCofiguration.class)` | Misspelled. It also doesn't match the class just defined (`AppConfig`). |
| 13 | "@Autowire – byType autowiring…" | `@Autowired` |
| 18 | "New SpelExpressionParser()" / "@value" | `new`, `@Value` |
| 20 | heading "Controller vs RESTController" | `@Controller vs @RestController` |

### 4c. Factual errors / misleading statements

| Page | Quote | Problem | Conf |
|---|---|---|---|
| 25 | `UserServiceProxy extends UserService { public void getUser() { // Aspect logic  super.getUser(); } }` | **This contradicts the self-invocation rule stated in the next line.** Spring's CGLIB proxy subclasses the target but **delegates to a separate target instance**; it does not call `super`. If it called `super`, `this` inside the bean would be the proxy and internal calls *would* be advised. Fix the illustration to `target.getUser()`. This is a key teaching point for AOP and `@Transactional`. | H |
| 9 | "The expression language module uses SpEL to receive input and display output. It’s critical to communicate between the user and the application." | Wrong. SpEL queries and manipulates the object graph at runtime (used in `@Value`, security expressions, cache keys). It has nothing to do with user I/O. | H |
| 9 | "The AOP module lets you add behavioural information to your code in way that's like how you would add .NET attributes…" | Vague and misleading. AOP modularises cross-cutting concerns via advice and pointcuts. | M |
| 9 | "Transactions module … becomes essential when your product interacts with POJOs and special interfaces." | A garbled paraphrase of the old reference docs ("programmatic and declarative transaction management for classes that implement special interfaces and for all your POJOs"). | M |
| 8–9 | "JMS module handles all incoming and outgoing Java messages without forcing you to use the JMS API" | Overstated. Spring JMS (JmsTemplate, listener containers) *simplifies* the JMS API; it doesn't replace it. | M |
| 9 | "Beans module uses BeanFactory so you can implement factory patterns that create objects without forcing you to specify an object’s class" | Muddled description | L |
| 11 | "Use AbstractApplicationContext to call registerShutdownHook on bean object." | You call `registerShutdownHook()` on the **context** (`ConfigurableApplicationContext`), not on a bean. Spring Boot registers the hook automatically. | M |
| 12 | Autowiring table: byName ↔ `@Qualifier (with @Autowired)` | Imprecise. `@Qualifier` matches a qualifier value, which falls back to the bean name. `@Resource` (JSR-250) is the true by-name injection. `@Autowired` also falls back to the field/parameter name when several candidates exist. `@Primary` is not mentioned. | M |
| 12 | "byType … If more than one exists, it throws an error." | Correct, but it should name `NoUniqueBeanDefinitionException` and the remedies (`@Primary`, `@Qualifier`, parameter name). | L (omission) |
| 19 | `@Repository public interface UserRepository extends JpaRepository<User, Long> { }` | `@Repository` is redundant on Spring Data repository interfaces; Spring Data detects them itself. Exception translation applies to `@Repository` classes via `PersistenceExceptionTranslationPostProcessor`. | M |
| 19 | "There is no @OptionsMapping. To handle OPTIONS requests specifically, you must use … @RequestMapping" | The "no @OptionsMapping" part is true. "Must" is overstated: Spring MVC answers OPTIONS automatically with an `Allow` header (since 4.3), and CORS preflight is handled by CORS config. **[verify P2]** | M |
| 21 | "URI Extensions: … /api/users/1.xml or /api/users/1.json" | Spring MVC deprecated suffix-pattern matching / path-extension content negotiation in 5.3 and turned it off by default in 6.x. It was possibly removed later. Flag it as non-recommended in Spring. **[verify P2]** | M |
| 16 | "@Component … best for your own classes that follow a standard singleton pattern" | Confuses Spring singleton scope with the GoF Singleton pattern. Cross-reference Design_Patterns p1–6. | M |
| 1 | BeanFactory "Extremely lightweight; ideal for memory-constrained environments" | Outdated advice. The reference docs say to use ApplicationContext unless you have a good reason. | L |
| 1 | ApplicationContext "adds enterprise features like i18n, AOP, and events" | AOP isn't an ApplicationContext feature as such. The context auto-registers BeanPostProcessors, which enables auto-proxying. | L |
| 3–5 | Student class (p3) vs XML (p4–5) | The XML examples assume constructors and setters the class doesn't have: an `(Address)` ctor, a 3-collection ctor, `setId`/`setName`/`setAddress`/`setSubjects`. Run against the p3 class they would fail. | M |
| 17 | `@Value("${app.servers}") private List<String> servers;` | Comma-splitting into `List` relies on a ConversionService. It works in Boot, but plain Spring may differ (arrays are safer). **[verify P2]** | L |
| 17 | `@Value("#{${my.map.property}}")` | Doesn't say the property must be a SpEL map literal (`{k1:'v1',k2:'v2'}`) | M (thin) |
| 25–26 | `@Before("get(* com.example..*)")` | AspectJ `get()` needs a field signature (e.g. `get(* com.example..*.*)`). The example also needs the ajc compiler or load-time weaving, and Spring AOP rejects the `get` designator. That context is missing. | L |
| 22 | "@Around Executes before and after method execution" | Thin. `@Around` can also skip `proceed()`, change arguments or the return value, and catch or translate exceptions. | L |

### 4d. Outdated statements as of Dec 2026 (all **[verify P2]**)

| Page | Quote | Problem | Conf |
|---|---|---|---|
| 7 | `spring-boot-starter` `<version>3.4.0</version> <!-- Current stable for late 2025 -->` | Wrong even for late 2025: 3.5.x was the current 3.x line and Boot 4.0 went GA in Nov 2025. Pinning a starter version without the Boot parent/BOM is also unidiomatic. | H |
| 6 | `spring-context` `6.1.14 <!-- Use 6.x for stable XML support -->` and "while Spring 7.x is current, the classic spring-context library is required for XML" | Misleading. XML config is still supported in Framework 7 and spring-context is the same artifact. The 6.1.x OSS support window has likely ended. | M |
| 8 | ORM "including iBatis, Hibernate, JDO, and JPA" | iBatis support was removed in Spring 4.0 (MyBatis ships its own integration). JDO was removed in 5.0. | H |
| 8 | OXM "Xstream, JiBX, JAXB, Castor, and XMLBeans" | Castor, JiBX and XMLBeans were removed in 5.0. XStream's status in 6/7 is uncertain (it may be deprecated). | H (Castor/JiBX/XMLBeans), L (XStream) |
| 9 | Portlet module; "Struts module … consider adopting Struts 2.0" | Portlet support was removed in Spring 5.0 and Struts integration long before that. Recommending Struts 2.0 is obsolete. | H |
| 8 image / 9 | "Web (MVC/Remoting)"; "plays a role in remote support" | Remoting (RMI, HttpInvoker, Hessian, JAX-WS support) was removed in Spring 6.0. | H |
| 9 | Context module "can work with JMX, EJB, and other Java EE features" | EJB access support was removed in 6.0, and "Java EE" is now Jakarta EE. | M |
| 8 image | Module diagram overall | Spring 2.5/3.x era. WebFlux (reactive), WebSocket, Messaging, R2DBC and the Boot ecosystem are missing. | H |
| 15 | "GlobalSession: Via portlets." | The globalSession scope went away with portlet support (Spring 5). The `websocket` scope is missing. | H |
| 11 | "@PostConstruct @PreDestroy – deprecated in Java 9 and removed in Java 11" | Correct about `javax.annotation` (JEP 320). It doesn't say the package is now `jakarta.annotation.*`, nor that Boot brings the API in transitively. Also check whether `jakarta.annotation-api 3.0.0` is still current. | M |
| 10 | "Annotation-Based (Recommended in 2025) … requiring the jakarta.annotation-api dependency" | Usually transitive in Boot, so no manual dependency is needed | L |
| 3 | "As of Spring Framework 7 (released late 2025)" | Probably correct (GA Nov 2025) | verify only |
| 14 | "In modern Spring Boot 4.x (2025)" | Boot 4.0 GA was Nov 2025. Fine, but date-stamped. | verify only |
| 13 | "In modern Spring (Spring Boot 3/4), if a class has only one constructor, @Autowired is implicit" | True, but the feature dates from Framework 4.3 (2016), not Boot 3/4 | M |
| Many (1, 3, 6, 7, 10, 11, 13, 14) | "As of 2025", "in 2025", "late 2025", "Current stable for late 2025" | Date stamps that are already stale (Dec 2026). Replace them with version-scoped statements. | H |
| **Not present** | Hard-coded topics from the brief: WebSecurityConfigurerAdapter, RestTemplate vs RestClient, @MockBean→@MockitoBean, Hystrix/Zuul/Ribbon, Boot 3 Java 17 baseline + `jakarta.*` | **None of these appear in this PDF**, so Phase 2 doesn't need to correct them here. Add them as new, current content when filling the gaps (§4f). | FACT |

### 4e. Internal duplicates

| Pages | Duplicate |
|---|---|
| 4 & 8 | The `@SpringBootApplication @ImportResource TestApplication` runner, almost verbatim |
| 3 & 6–7 | Two different `Student` classes and two `applicationContext.xml` files for the same purpose |
| 1–2 & 3 | DI defined twice (p1 "design pattern where…", p3 "So, Dependency Injection is…") |
| 2, 2, 3, 13 | Implicit `@Autowired` on a single constructor stated four times |
| 2 & 13 | Field injection with `@Autowired` shown twice |
| 11 & 16 | The same `<context:annotation-config/>` + `<context:component-scan/>` block |
| 12–13, 17 | `@Qualifier` explained three times |
| 15–16 & 16–17 | `@Component`/`@Bean`/`@Configuration` explained, then repeated in the annotation glossary |
| 18 & 19–21 | `@Controller`/`@RestController` one-liners, then the full comparison |
| 24 & 25 | Spring AOP vs AspectJ table twice (T11, T13) |
| 8 text & 8 image | The module bullet list duplicates the module diagram |

### 4f. Thin explanations / missing worked examples / gaps

- **Bean lifecycle (p9–11):** no BeanDefinition / BeanFactoryPostProcessor phase; Aware interfaces not listed in order (BeanNameAware → BeanClassLoaderAware → BeanFactoryAware, then ApplicationContextAware via a BPP); **destroy callbacks don't run for prototype beans** (not mentioned); `@Bean(initMethod, destroyMethod)` and inferred `close`/`shutdown` not mentioned.
- **Scopes (p15):** no worked example of injecting a prototype into a singleton (only one instance is ever created). Missing remedies: `ObjectProvider`, `@Lookup`, `proxyMode = ScopedProxyMode.TARGET_CLASS`. Missing: thread-safety of singletons. These are classic interview questions.
- **DI:** circular dependencies (Boot 2.6+ forbids them by default), `@Primary`, `@Lazy`, optional deps (`Optional<T>`, `ObjectProvider`), and constructor vs setter for cycles are all missing.
- **Configuration:** `@Configuration` full mode (CGLIB proxy) vs lite `@Bean` mode is not explained, though it is a common question. `@Profile` gets one line with no example. `@ConfigurationProperties`, `application.yml` and property-source precedence are missing.
- **Boot:** no auto-configuration mechanics (`@Conditional*`, `META-INF/spring/...AutoConfiguration.imports`, `--debug` condition report, exclusions), no starters or embedded server.
- **MVC:** no DispatcherServlet flow (HandlerMapping → HandlerAdapter → Controller → ViewResolver / HttpMessageConverter); no `@ControllerAdvice`/`@ExceptionHandler`/ProblemDetail; no `@Valid`; no status codes (POST returns `void` instead of `201 Created`); no `@RequestHeader`; no interceptors vs filters.
- **AOP:** JDK dynamic proxy vs CGLIB (Boot defaults to class proxies) is not covered. Not explained: why `final`/`private` methods aren't advised, advice ordering (`@Order`), and that `@Transactional`, `@Async` and `@Cacheable` are built on these same proxies.
- **Entirely absent:** Spring Data JPA, `@Transactional` (propagation, isolation, rollback rules, readOnly, the self-invocation pitfall), Spring Security, Actuator/observability, Spring Cloud/microservices, testing (`@SpringBootTest`, slice tests, MockMvc, `@MockitoBean`, Testcontainers), REST clients, WebFlux, events, `@Async`/`@Scheduled`, caching, virtual threads in Boot.

---

## 5. Overlaps with other PDFs in the set

The page numbers come from grepping the other extracted text files.

| Topic | This PDF | Other PDF (page) | Note |
|---|---|---|---|
| Singleton scope vs GoF Singleton | 15, 16 | Design_Patterns p1–6 (Singleton, Bill Pugh, reflection/serialization breaking) | Contrast them: Spring singleton = one instance **per container per bean id**, not per JVM/classloader |
| Proxy pattern ↔ AOP proxies | 21, 24–25 | Design_Patterns p21–22 (Proxy pattern, `ExecuteCommandProxy`) | Link the AOP proxy explanation to the GoF Proxy |
| Decorator ↔ advice chaining | 22–23 | Design_Patterns p18–21 (Decorator) | Optional analogy for `@Around` stacking |
| Factory pattern ↔ BeanFactory / `@Bean` factory methods | 1, 9, 16 | Design_Patterns p6–8 (Factory, Abstract Factory) | |
| Observer ↔ ApplicationEvent | 1 (table mention) | Design_Patterns p32–34 (Observer) | Spring events aren't covered beyond the table |
| JPA / Hibernate / `JpaRepository` / ORM module | 8, 19 | Hibernate p1 (Hibernate as JPA implementation), p2/p9/p13 (`jakarta.persistence`), p9 (proxy vs real entity from get/load), p11 (session bound to transactions "like Spring or Java EE/CDI"), p22–23 (Criteria API) | Spring Data JPA belongs alongside the Hibernate content |
| Transactions / ACID / isolation | 9, 21 (mentions only) | Database p6–7 (ACID, CAP, what a transaction is) | `@Transactional` isolation levels should link to Database isolation content |
| Distributed transactions / microservices | — (absent) | Design_Patterns p42–49 (monolith vs microservices, CQRS, Saga) | Spring Cloud content, if added, would sit here |
| Async messaging / JMS | 8–9 (JMS module) | Apache_Kafka (4 pages; no Spring Kafka found by grep); Java p67 ("How do 2 microservices communicate asynchronously?") | Spring for Apache Kafka is not covered anywhere |
| ThreadLocal context holders | — | Java p26 (`LocaleContextHolder`, "TransactioncontextHolder" [sic], `RequestContextHolder`, `SecurityContextHolder`) | Ties to request/session scope and to transaction binding |
| Virtual threads in Boot | — | Java p67 ("Spring Boot 3 supports virtual threads out-of-the-box", `newVirtualThreadPerTaskExecutor` bean) | Probably outdated or simplified (`spring.threads.virtual.enabled`, Boot 3.2+). Java PDF owner should verify in P2. |
| Testing / mocks / DI in tests | 9, 17 (`@Test`) | JUnit_Mockito p4–8 (`@Mock`, `@InjectMocks` uses constructor → setter → field injection, `@ExtendWith`, Mockito dynamic proxies) | Link field vs constructor injection (p2–3) to testability. `@InjectMocks` mirrors Spring DI. |
| Annotations / reflection basics | throughout | Java PDF (annotations, reflection, if covered) | Prerequisite |

---

## 6. Prerequisites per major topic

| Topic | Prerequisites |
|---|---|
| IoC / DI | Java OOP (interfaces, polymorphism, constructors), coupling vs cohesion, annotations basics; helpful: Factory pattern (Design_Patterns p6–8) |
| XML configuration | Basic XML + namespaces/XSD, Maven `pom.xml`, classpath resources |
| Bean lifecycle | IoC/DI; interfaces/callbacks; JVM shutdown hooks; javax→jakarta namespace change |
| Bean scopes | IoC; Singleton pattern (Design_Patterns p1–6); HTTP request/session concepts; thread-safety basics (Java concurrency) |
| Autowiring / `@Qualifier` / collections | DI; generics and collections (List/Set/Map) |
| `@Value` / SpEL | Properties/YAML files, environment variables, basic expression syntax, static members, reflection |
| Spring Boot annotations | Annotations and meta-annotations, component scanning, classpath and dependencies |
| MVC / REST | HTTP methods/status codes/headers, REST principles, JSON (Jackson), Servlet basics, MVC pattern |
| Content negotiation | HTTP `Accept`/`Content-Type`, media types |
| AOP | Proxy pattern (Design_Patterns p21–22), JDK dynamic proxies vs subclassing/CGLIB, reflection, annotations; Spring beans/DI |
| AspectJ / weaving | AOP; Java compilation and class loading (bytecode, javaagent) |
| (Gap) `@Transactional` | AOP proxies (this PDF p24–25), ACID/isolation (Database p6–7), JPA/Hibernate session (Hibernate PDF) |
| (Gap) Data JPA | Hibernate/JPA entities and relationships (Hibernate PDF), SQL (Database PDF) |
| (Gap) Testing | JUnit 5 + Mockito (JUnit_Mockito PDF), DI (constructor injection) |

---

## 7. Candidate interactive visuals / simulators

Ordered by estimated value to the learner. These are suggestions (REC).

1. **Bean lifecycle step-through.** A timeline you step through: BeanDefinition load → BeanFactoryPostProcessor → instantiate → populate → Aware callbacks → BPP before → `@PostConstruct` → `afterPropertiesSet` → `init-method` → BPP after (**proxy created here**) → ready → `@PreDestroy` → `destroy()` → `destroy-method`. Toggles: scope (singleton/prototype; prototype skips destroy), "has @Transactional/@Aspect" (shows proxy wrapping), container type (BeanFactory lazy vs ApplicationContext eager). Mirrors the p10–11 `MyBean` console output.
2. **AOP proxy call-interception animation.** Caller → Proxy → advice chain (@Around before → @Before → target → @AfterReturning/@AfterThrowing → @After → @Around after) → back. Toggles: target throws or returns; **self-invocation** (`this.other()` bypasses the proxy; fixes the p25 misconception); JDK proxy vs CGLIB; `final` method. Live console log.
3. **Pointcut expression playground.** Type an `execution(...)` expression and highlight the matching methods in a fake package tree (`com.springaop.service.UserService.getUsers(..)` etc.). Uses p23 examples. Optional: an AspectJ-only designator (`get`) shows "unsupported in Spring AOP".
4. **DI wiring / autowiring resolver.** Drag beans (Engine: Gas, Electric) into a container and pick an injection point (`Engine engine`) with options `@Autowired`, `@Qualifier`, `@Primary`, parameter name, `List<Engine>`. Shows the resolved bean or the exception (`NoSuchBeanDefinitionException`, `NoUniqueBeanDefinitionException`). Covers the T4 table p12 and corrects its byName mapping.
5. **Scope simulator.** Simulate requests and sessions with multiple users. Show instance IDs for singleton/prototype/request/session/application beans, and the **prototype-injected-into-singleton** trap with fixes (ObjectProvider / scoped proxy).
6. **DispatcherServlet request flow.** An HTTP request enters Filter chain → DispatcherServlet → HandlerMapping → HandlerAdapter (argument resolvers: `@PathVariable`, `@RequestParam`, `@RequestBody`) → Controller → (a) `@Controller` view name → ViewResolver → template, or (b) `@RestController` → HttpMessageConverter (Jackson) chosen by `Accept`. Toggle `Accept: application/xml` to show content negotiation (p21). This is new content: the PDF lacks the flow.
7. **HTTP method mapper quiz.** Pick GET/POST/PUT/PATCH/DELETE/OPTIONS plus a URL to see which annotated method fires, plus idempotency and status code. Uses p19–20 snippets.
8. **`@Value` / SpEL evaluator.** An editable `application.properties` pane and a `@Value` expression; the evaluated result appears, including defaults (`${k:default}`), list splitting and `T(Math).sqrt`. Shows the `${}` vs `#{}` difference.
9. **Module map (modernized).** A clickable redraw of image `Spring_p8_0` with removed modules struck through (Portlet, Struts, Remoting, JDO, iBatis) and modern ones added (WebFlux, WebSocket, Messaging, Boot). Each box carries a "since/removed in" badge **[verify P2]**.
10. **Layered architecture DI diagram.** An original redraw of `Spring_p8_1` (Controller ← Service ← Repository/DAO → DB) with an animated "inject" arrow. Clicking a layer shows its stereotype annotation (p18–19).
11. *(If gaps are filled)* **`@Transactional` propagation simulator.** Outer/inner method calls with REQUIRED / REQUIRES_NEW / NESTED / SUPPORTS / NOT_SUPPORTED / MANDATORY / NEVER. Inject an exception in the inner or outer call and watch commits and rollbacks per physical transaction. Includes a self-invocation toggle (links back to visual 2). Add an isolation-level anomaly demo linked to the Database PDF.
12. *(If gaps are filled)* **Spring Security filter chain.** Request walks through SecurityFilterChain filters (CORS → CSRF → authentication → authorization → ExceptionTranslation) and shows 401 vs 403 outcomes. Pure new content.
13. *(If gaps are filled)* **Boot auto-configuration "condition evaluator".** Toggle classpath jars and user-defined beans to see which auto-configs activate (`@ConditionalOnClass`, `@ConditionalOnMissingBean`).

---

## 8. Summary of recommendations for the web page (REC)

- Cut the XML material (p3–8, 11–14) to one collapsible "legacy XML" section. Keep one XML example, and fix its namespaces.
- Delete the stale date stamps; state version ranges instead (Framework 6/7, Boot 3/4) after Phase 2 verifies them.
- Fix the proxy pseudo-code (p25), the SpEL module description (p9) and the scopes list (p15).
- Treat the module list (p8–9) as historical, or redraw it.
- Remove duplicates (see §4e).
- Flag gaps for new content (or for links to other PDFs): `@Transactional`, Data JPA, Boot auto-config, MVC flow + exception handling, Security, Actuator, testing (`@MockitoBean`, slices), REST clients (RestClient), Spring Cloud. The brief's version-specific items (WebSecurityConfigurerAdapter, @MockBean, Hystrix/Zuul/Ribbon, RestTemplate) only matter if that new content is written.
- Don't republish image `Spring_p8_1.jpg` (third-party YouTube frame). Redraw it.
