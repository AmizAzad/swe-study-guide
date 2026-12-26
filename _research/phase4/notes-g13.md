# Phase 4 notes: group g13 (lessons 13.1, 13.2, 13.3, 13.4)

Dates: verification runs and web fetches on 2026-12-15. The 13.4 timing-aspect check ran on 2026-12-26. Phase-2 sources keep their 2026-12-02/03 dates.

## Files written
- `content/lessons/m13/13.1.js`, `13.2.js`, `13.3.js`, `13.4.js`
- `js/widgets/sim-proxy.js`: bespoke W3 simulator, "proxy call path". Spec `{type:'sim', name:'proxy', title?, intro?, controls?, initial?, presets?}`. It embeds all 96 recorded runs, and each step shows "✓ The simulation matches this real run" plus a version label.
- `tests/e2e/sim-proxy.test.js` (22 checks) and `tests/e2e/sim-proxy.runs.txt` (96 recorded combinations, the ground truth).
- `_research/phase4/glossary-g13.json`: 23 new terms, each used by one lesson. Existing keys used: `dependency-injection`, `self-invocation`.
- Widgets:
  - 13.1: decision ("autowiring resolver", 7 questions, 11 results)
  - 13.2: codecompare ("configuration traps", 4 bugs)
  - 13.3: two steppers (bean lifecycle from a real 20-line log; circular-dependency outcomes)
  - 13.4: codecompare (the notes' `super` pseudo-proxy) and the sim-proxy simulator

## Toolchain and environment
- Eclipse Temurin 25.0.5.1 and Maven 3.9.6, using `SCRATCH/verify/g13/settings.xml` (Central mirror) and `-Dmaven.repo.local=SCRATCH/m2`.
- Spring Boot 4.2.0 (parent), Spring Framework 7.1.0, `spring-boot-starter-aspectj` 4.2.0 (AspectJ weaver 1.9.27).
- No container, no server and no network port. Every program was a non-web, in-process run (Boot with no web starter, or a plain `AnnotationConfigApplicationContext`). The user's PostgreSQL and Podman containers were not touched.
- The first-session SCRATCH was deleted between sessions. Its recorded results stay valid because they are copied into the lesson files and `sim-proxy.runs.txt`. In the second session only the classpath and the 13.4 exercise program were rebuilt (`SCRATCH/verify/g13`).

## Verification programs and key outputs
13.1 (autowiring matrix + experiments):
- 224-row matrix: two `Engine` beans, each absent, plain, `@Primary` or `@Fallback`; 7 injection points; compiled with and without `-parameters`. A checker ran the decision tree against every row: 0 mismatches.
- Resolution order observed:
  1. `@Qualifier` decides.
  2. `@Primary`. Two primaries give "more than one 'primary' bean found among candidates".
  3. `@Fallback`. If exactly one candidate is not a fallback, it wins.
  4. Parameter or field name. Constructor and method parameter names need `-parameters`; field names always work.
  5. Otherwise `NoUniqueBeanDefinitionException`.
- A plain `DefaultListableBeanFactory` ignores `@Autowired` and `@PostConstruct`; `ApplicationContext` processes them.

13.2:
- Full vs lite mode: in full mode a `@Bean` method calling another returns the singleton; in lite mode (`proxyBeanMethods=false` / `@Component`) it creates a new instance.
- `@AutoConfiguration` is meta-annotated `@Configuration(proxyBeanMethods = false)`. Checked from the spring-boot-autoconfigure 4.2.0 bytecode; the docs page does not state it.
- `${}` vs `#{}` behaviour. A CSV value into a `List` needs a ConversionService in plain Spring. SpEL map literal. Curly quotes break SpEL. `@ConfigurationProperties` records and relaxed binding, profiles and `@Conditional` outcomes, as quoted in the lesson.

13.3:
- Lifecycle log (20 lines) copied into the stepper. The AOP proxy appears in post-processor after-initialization, and `@PostConstruct` is run by `InitDestroyAnnotationBeanPostProcessor.postProcessBeforeInitialization`.
- A prototype bean gets no destroy callback. `ObjectProvider`, `@Lookup` and the scoped proxy were each shown working.
- Circular dependencies:
  - Boot rejects cycles by default.
  - With `spring.main.allow-circular-references=true`, field and setter cycles work but constructor cycles still fail.
  - `@Lazy` breaks a constructor cycle.
  - The first plain-Spring run registered no beans because the `@Profile` on the beans was inactive. Fixed with `setActiveProfiles`.

13.4 (`g13.aop.AopApp`, plus the proxy-selection, final, pointcut, proceed and timing programs):
- All 96 combinations recorded in `sim-proxy.runs.txt`: proxy (CGLIB/JDK) × injection (interface/class) × aspect order × method (normal/final) × internal call (none/this/self) × outcome (return/throw).
  - JDK proxy + injection by class: start-up fails with `BeanNotOfRequiredTypeException` (24 rows, proxy class `jdk.proxy2.$Proxy51`). Boot's failure analyser prints "could not be injected because it is a JDK dynamic proxy".
  - Self-invocation: `body:audit@target`, with no advice around it.
  - Calling through the injected self proxy: the advice for `audit()` is nested inside the advice for `place()`.
  - Final method + CGLIB: `body:place@proxy`, no advice, `NullPointerException`. With a `this.audit()` call, `audit()` IS advised. With a self call: NPE.
  - Final method + JDK proxy: advised normally.
- Proxy selection:
  - Plain `@EnableAspectJAutoProxy`: an interface bean gets a JDK proxy; a class without an interface gets CGLIB.
  - Boot default: CGLIB `OrderService$$SpringCGLIB$$0`.
  - `@Proxyable(INTERFACES)` under the class-based default: JDK proxy.
  - Final class: "Cannot subclass final class".
- `@Around` calling `proceed()` twice returns 2; never proceeding returns -1.
- `get(* *)` pointcut: the context starts and nothing is advised. Only DEBUG shows "Pointcut parser rejected expression … unsupported pointcut primitive 'get'".
- Exercise e1 (`g13.timed.TimedApp`, run 2026-12-26):
  - "ReportService.generate() took 1658 µs". The throwing method was also timed, and its `IllegalStateException` still reached the caller.
  - The `run()` → `this.generate()` call was not timed.
  - An `@Around` method declared `void` made the advised method return `null`.

## Sources
- New web sources fetched on 2026-12-15 (9), no failures:
  - Framework Environment
  - Framework composing-configuration-classes
  - Boot external-config (fetched twice because of truncation)
  - Boot developing-auto-configuration
  - Maven Central spring-boot-autoconfigure 4.2.0 listing
  - Framework 6.1 release notes
  - AOP proxying
  - AOP pointcuts
  - AOP advice
- Everything else comes from the phase-2 cluster notes (2026-12-02/03).

## Uncertain or contradicting items
- The pointcuts reference says unsupported designators make Spring AOP throw `IllegalArgumentException`. On 7.1.0 we saw a DEBUG log only and a normal start-up. The lesson teaches what we observed and names the docs' claim.
- The proxying page does not state outright that CGLIB proxies delegate to a separate target. The lesson relies on the observed `body:place@target` with `getClass() == OrderService.class`.
- `BeanRegistrar` (13.2) and AspectJ compile-time/load-time weaving (13.4) were not run. Both are marked `uncertain` in the lessons.

## Shared changes needed (not made)
- `content/catalog.js`: mark 13.1–13.4 as built.
- `content/glossary.js`: merge `glossary-g13.json` (`tests/merge-glossary.js`).
- Optionally add `tests/e2e/sim-proxy.test.js` to the e2e test script. It takes about 3 minutes.
