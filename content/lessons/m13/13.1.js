/* Lesson 13.1 — IoC & dependency injection.
   Facts: Spring Framework 7.1 reference (Dependency Injection, Using @Autowired, Qualifiers, @Primary/@Fallback,
   The BeanFactory API), Spring Framework 6.1 release notes (parameter name retention), phase-2 cluster notes.
   Every outcome below comes from real runs on Spring Framework 7.1.0 (plain AnnotationConfigApplicationContext) and
   Spring Boot 4.2.0 on Temurin 25.0.5.1 (2026-12-15): a 224-run autowiring matrix (two Engine beans, each absent, plain,
   @Primary or @Fallback; 7 injection points; compiled with and without -parameters) plus targeted experiments. */
LP.registerLesson({
  id: '13.1',
  title: 'IoC & dependency injection',
  objectives: [
    'Explain inversion of control and what the Spring container does with your classes.',
    'Choose <code>ApplicationContext</code> over a plain <code>BeanFactory</code> and say what the plain factory leaves out.',
    'Use constructor injection by default, and know when setter or field injection is acceptable.',
    'Predict which bean Spring injects when several match: <code>@Qualifier</code>, <code>@Primary</code>, <code>@Fallback</code> and the parameter name.',
    'Read <code>NoUniqueBeanDefinitionException</code> and <code>NoSuchBeanDefinitionException</code> and fix them.'
  ],
  sections: [
    {
      id: 'ioc',
      title: 'Who builds the objects?',
      html: `
<p>The notes open with a car that builds its own engine (Spring p1):</p>
<pre><code class="language-java">class Car {
    private final Engine engine = new GasEngine();   // Car decides, and is stuck with it
}</code></pre>
<p>This works until you want an electric car, or a fake engine in a test. Car has to change for both, because it both <em>uses</em> an engine and <em>chooses</em> one.
<dfn data-g="dependency-injection">Dependency injection</dfn> (lesson 7.1) splits those jobs: Car declares what it needs, and something outside hands it over.</p>
<pre><code class="language-java">class Car {
    private final Engine engine;
    Car(Engine engine) { this.engine = engine; }      // "give me an engine"
}</code></pre>
<p>Think of a theatre. Actors do not hire each other; the casting director decides who plays opposite whom, and the actors just turn up and play their parts.
In Spring the casting director is the <em>container</em>. It reads a list of <dfn data-g="spring-bean">beans</dfn> (objects it should manage), creates them in a sensible order and passes each one the collaborators it asks for.
Because control over creating and wiring objects moves from your code to the container, this is called <dfn data-g="ioc">inversion of control</dfn> (IoC), sometimes summed up as "don't call us, we'll call you".</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Your classes say <em>what</em> they need (constructor parameters). The container decides <em>which</em> object satisfies each need. Change the wiring, and the classes do not change.</p></aside>
<p>A Spring "singleton" bean means one instance <strong>per container, per bean definition</strong>. It is not the GoF Singleton pattern from lesson 7.2, which allows one instance per class loader.
We checked: asking one context for the same bean twice returned the same object; two separate contexts each built their own.</p>
<h3>BeanFactory vs ApplicationContext</h3>
<p><code>BeanFactory</code> is the basic container interface. <dfn data-g="application-context">ApplicationContext</dfn> extends it and adds what applications need.
The Spring reference is blunt: use an <code>ApplicationContext</code> unless you have a good reason not to. The difference is not just "extra features". A plain <code>DefaultListableBeanFactory</code> does not register the bean post-processors that make annotations work:</p>
<div class="callout"><span class="callout-title">Worked example: the same class in both containers</span>
<pre><code class="language-java">class FieldCarPlain {
    @Autowired private Engine engine;
    boolean initRan;
    @PostConstruct void init() { initRan = true; }
}</code></pre>
<div class="table-scroll"><table><thead><tr><th scope="col">Container</th><th scope="col"><code>engine</code> field</th><th scope="col"><code>@PostConstruct</code> ran?</th></tr></thead>
<tbody><tr><td><code>DefaultListableBeanFactory</code> + registered definitions</td><td><strong>null</strong></td><td><strong>no</strong></td></tr>
<tr><td><code>AnnotationConfigApplicationContext</code></td><td>injected</td><td>yes</td></tr></tbody></table></div>
<p>The plain factory created the object and ignored both annotations. Auto-proxying (AOP, <code>@Transactional</code>) is missing for the same reason: it is also done by a post-processor (lesson 13.3).</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (notes, Spring p1): "BeanFactory is ideal for memory-constrained environments; ApplicationContext adds AOP"</span>
<p>Both claims are off. Choosing a bare BeanFactory to save memory silently switches off annotation processing, as shown above. And AOP is not a context "feature": the context registers BeanPostProcessors automatically, and one of them creates the AOP proxies.</p></aside>`
    },
    {
      id: 'styles',
      title: 'Three ways to inject: constructor, setter, field',
      html: `
<p>Spring can hand a dependency to a bean in three places:</p>
<pre><code class="language-java">@Component
class Car {                                   // 1. constructor injection (preferred)
    private final Engine engine;
    Car(Engine engine) { this.engine = engine; }   // single constructor: no @Autowired needed
}

@Component
class Radio {                                 // 2. setter injection (optional dependency)
    private Tuner tuner = new DefaultTuner();      // sensible default
    @Autowired(required = false)
    void setTuner(Tuner tuner) { this.tuner = tuner; }
}

@Component
class Dashboard {                             // 3. field injection (legacy style)
    @Autowired private Engine engine;
}</code></pre>
<p>The Spring team recommends constructor injection for required dependencies: the fields can be <code>final</code>, the object can never exist half-built, and the constructor lists everything the class needs.
Setters suit dependencies that are optional and have a sensible default. In our run, a <code>Radio</code>-style bean with <code>@Autowired(required = false)</code> and no matching bean simply kept its default.</p>
<div class="callout"><span class="callout-title">Worked example: testing without a container</span>
<pre><code class="language-java">new Car(new ElectricEngine()).drive();     // "driving on electric": plain Java, no Spring
new FieldCarPlain().drive();               // NullPointerException: nobody set the private field</code></pre>
<p>With field injection, a unit test needs reflection or a whole Spring context to fill the field. With constructor injection, the compiler tells you what to pass.</p></div>
<h3>Which constructor?</h3>
<ul>
<li><strong>One constructor:</strong> Spring uses it; <code>@Autowired</code> on it is optional.</li>
<li><strong>Several constructors, none annotated:</strong> Spring uses the no-argument one. Our class with <code>TwoCtors()</code> and <code>TwoCtors(Engine)</code> was built with the no-arg constructor, and the Engine was ignored.</li>
<li><strong>Several constructors, no no-arg one, none annotated:</strong> startup fails (<code>BeanCreationException</code>, caused by <code>NoSuchMethodException</code> for the missing <code>&lt;init&gt;()</code>). Mark the one you mean with <code>@Autowired</code>.</li>
</ul>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: XML wiring and field injection</span>
<p>The notes spend pages 3–8 on XML (<code>&lt;constructor-arg&gt;</code>, <code>&lt;property&gt;</code>, <code>autowire="byName"</code>). XML <code>&lt;bean&gt;</code> definitions still work in Spring Framework 7; only the <code>&lt;mvc:*&gt;</code> and <code>&lt;lang:*&gt;</code> namespaces are deprecated. Modern code uses annotations and Java configuration (lesson 13.2).
Be careful copying the notes' XML: the namespace URIs are truncated (<code>xmlns="www.springframework.org"</code>), and the examples call constructors and setters that the <code>Student</code> class on p3 does not have.
Field injection is the older annotation style; prefer constructors in new code.</p></aside>`
    },
    {
      id: 'resolution',
      title: 'Two beans match: how Spring picks one',
      html: `
<p>Autowiring starts by <strong>type</strong>: Spring collects every bean assignable to the requested type. With one candidate there is nothing to decide. With two or more, Spring narrows the list in a fixed order. We ran every combination of the setup below (224 runs on Spring Framework 7.1.0) to confirm it:</p>
<pre><code class="language-java">interface Engine { }
@Component class GasEngine implements Engine { }        // bean name "gasEngine"
@Component class ElectricEngine implements Engine { }   // bean name "electricEngine"
@Component class Car { Car(Engine engine) { … } }</code></pre>
<ol>
<li><strong><code>@Qualifier</code> on the injection point.</strong> Only beans with that qualifier stay. A bean's name is its default qualifier, so <code>@Qualifier("electricEngine")</code> picks ElectricEngine. A qualifier is decisive: it wins over <code>@Primary</code> and over the parameter name. If nothing matches, you get <code>NoSuchBeanDefinitionException</code>, even when other Engines exist.</li>
<li><strong><code>@Primary</code></strong> on exactly one candidate: that one wins. On two candidates: <code>NoUniqueBeanDefinitionException</code> ("more than one 'primary' bean found"), and a matching parameter name does not rescue it.</li>
<li><strong><code>@Fallback</code></strong> (Spring 6.2+), the opposite of <code>@Primary</code>: if exactly one candidate is <em>not</em> marked <code>@Fallback</code>, it wins.</li>
<li><strong>The parameter or field name</strong> is compared with the bean names. <code>Car(Engine gasEngine)</code> gets GasEngine. For constructor and method parameters this needs the <code>-parameters</code> compiler flag; field names are always available.</li>
<li>Otherwise: <code>NoUniqueBeanDefinitionException</code>.</li>
</ol>
<p>These are <dfn data-g="autowiring">autowiring</dfn> rules for <code>@Autowired</code> and constructor injection. <code>@Resource</code> (from <code>jakarta.annotation</code>) works the other way round: it looks up by <strong>name</strong> first. In our run, <code>@Resource private Engine electricEngine;</code> got ElectricEngine and <code>@Resource(name = "gasEngine")</code> got GasEngine.</p>
<div class="callout"><span class="callout-title">Worked example: four ways to fix the startup failure</span>
<p>With both engines as plain <code>@Component</code>s and <code>Car(Engine engine)</code>, plain Spring fails with:</p>
<pre><code class="language-bash">NoUniqueBeanDefinitionException: No qualifying bean of type 'Engine' available:
expected single matching bean but found 2: gasEngine,electricEngine</code></pre>
<p>Spring Boot 4.2 turns it into a friendlier report: "Parameter 0 of constructor in Car required a single bean, but 2 were found", followed by the suggestion to use <code>@Primary</code>, <code>@Qualifier</code> or a collection, and a reminder about <code>-parameters</code>.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Fix</th><th scope="col">Change</th><th scope="col">Car gets (observed)</th></tr></thead>
<tbody><tr><td>1</td><td><code>@Primary</code> on GasEngine</td><td>GasEngine, whatever the parameter is called</td></tr>
<tr><td>2</td><td><code>Car(@Qualifier("electricEngine") Engine engine)</code></td><td>ElectricEngine, even if GasEngine is <code>@Primary</code></td></tr>
<tr><td>3</td><td><code>@Fallback</code> on ElectricEngine</td><td>GasEngine, even for <code>Car(Engine electricEngine)</code></td></tr>
<tr><td>4</td><td><code>Car(Engine gasEngine)</code>, compiled with <code>-parameters</code></td><td>GasEngine; <strong>without</strong> the flag the original exception comes back</td></tr></tbody></table></div>
<p>The <code>spring-boot-starter-parent</code> Maven POM turns <code>-parameters</code> on for you (we checked its compiler-plugin configuration). A plain Maven or IDE build may not, which is how fix 4 "works on my machine" and fails elsewhere.</p></div>
<p>Walk through the rules yourself. Every ending below matches one of the recorded runs.</p>`,
      widget: {
        type: 'decision',
        title: 'Autowiring resolver: which Engine does Car get?',
        intro: '<p>Setup: <code>Car</code> asks for an <code>Engine</code> through its constructor (or a field). Answer for your configuration. The messages are copied from Spring Framework 7.1.0 runs.</p>',
        start: 'q1',
        nodes: {
          q1: { q: 'Does the injection point carry @Qualifier("…")?', help: '<p>For example <code>Car(@Qualifier("electricEngine") Engine engine)</code>.</p>',
            options: [{ label: 'Yes', next: 'qQual' }, { label: 'No', next: 'qCount' }] },
          qQual: { q: 'How many Engine beans match that qualifier (bean name or @Qualifier value)?',
            options: [{ label: 'None', result: 'rNoSuchQ' }, { label: 'Exactly one', result: 'rQual' }] },
          qCount: { q: 'How many beans of type Engine does the container hold?',
            options: [{ label: 'None', result: 'rNoSuch' }, { label: 'Exactly one', result: 'rOne' }, { label: 'Two or more', next: 'qPrimary' }] },
          qPrimary: { q: 'How many of the candidates are marked @Primary?',
            options: [{ label: 'Exactly one', result: 'rPrimary' }, { label: 'Two or more', result: 'rManyPrimary' }, { label: 'None', next: 'qFallback' }] },
          qFallback: { q: 'Is every candidate except one marked @Fallback?',
            options: [{ label: 'Yes: exactly one is not @Fallback', result: 'rFallback' }, { label: 'No: none or all are @Fallback', next: 'qName' }] },
          qName: { q: 'Does the parameter or field name equal one candidate\'s bean name?', help: '<p>For example <code>Engine gasEngine</code> with a bean named <code>gasEngine</code>.</p>',
            options: [{ label: 'No', result: 'rNoUnique' }, { label: 'Yes, and it is a field', result: 'rNameField' }, { label: 'Yes, and it is a constructor or method parameter', next: 'qParams' }] },
          qParams: { q: 'Was the class compiled with -parameters?', help: '<p>The Spring Boot Maven parent turns it on. Plain javac does not.</p>',
            options: [{ label: 'Yes', result: 'rName' }, { label: 'No', result: 'rNoUniqueNoParams' }] }
        },
        results: {
          rNoSuchQ: { title: 'Startup fails: NoSuchBeanDefinitionException', html: '<p><code>No qualifying bean of type \'Engine\' available: expected at least 1 bean which qualifies as autowire candidate. Dependency annotations: {@…Qualifier("dieselEngine")}</code></p><p>A qualifier filters; it never falls back to "any Engine". This happened even when exactly one other Engine existed.</p>' },
          rQual: { title: 'Injected: the bean the qualifier names', html: '<p>The qualifier decides. <code>@Primary</code> on another bean and a different parameter name are both ignored: <code>@Qualifier("electricEngine") Engine gasEngine</code> still got ElectricEngine.</p>' },
          rNoSuch: { title: 'Startup fails: NoSuchBeanDefinitionException', html: '<p><code>No qualifying bean of type \'Engine\' available: expected at least 1 bean which qualifies as autowire candidate. Dependency annotations: {}</code></p><p>Make the dependency optional (<code>ObjectProvider&lt;Engine&gt;</code>, <code>Optional&lt;Engine&gt;</code> or <code>@Autowired(required = false)</code> on a setter) or register a bean.</p>' },
          rOne: { title: 'Injected: the only candidate', html: '<p>With one Engine bean, Spring injects it whatever the parameter is called, and even if it is marked <code>@Fallback</code>.</p>' },
          rPrimary: { title: 'Injected: the @Primary bean', html: '<p><code>@Primary</code> is checked before the parameter name, so <code>Car(Engine electricEngine)</code> still got the primary GasEngine.</p>' },
          rManyPrimary: { title: 'Startup fails: NoUniqueBeanDefinitionException', html: '<p><code>No qualifying bean of type \'Engine\' available: more than one \'primary\' bean found among candidates: [gasEngine, electricEngine]</code></p><p>A matching parameter name does not help here. Remove one <code>@Primary</code> or add a <code>@Qualifier</code>.</p>' },
          rFallback: { title: 'Injected: the one bean without @Fallback', html: '<p><code>@Fallback</code> (Spring 6.2+) marks beans to use only when nothing better exists. This step comes before the name check: <code>Car(Engine electricEngine)</code> got GasEngine when ElectricEngine was the fallback.</p>' },
          rNoUnique: { title: 'Startup fails: NoUniqueBeanDefinitionException', html: '<p><code>No qualifying bean of type \'Engine\' available: expected single matching bean but found 2: gasEngine,electricEngine</code></p><p>Fix it with <code>@Primary</code>, <code>@Fallback</code>, <code>@Qualifier</code>, a matching name, or by injecting <code>List&lt;Engine&gt;</code> if you really want all of them.</p>' },
          rNameField: { title: 'Injected: the bean whose name matches the field', html: '<p>Field names are always in the class file, so <code>@Autowired private Engine gasEngine;</code> got GasEngine with and without <code>-parameters</code>.</p>' },
          rName: { title: 'Injected: the bean whose name matches the parameter', html: '<p><code>Car(Engine gasEngine)</code> got GasEngine. This is the last tie-breaker, and the most fragile: renaming a parameter changes the wiring.</p>' },
          rNoUniqueNoParams: { title: 'Startup fails: NoUniqueBeanDefinitionException', html: '<p>Without <code>-parameters</code> the constructor parameter has no name at run time, so the name step cannot match: <code>expected single matching bean but found 2: gasEngine,electricEngine</code>. Spring 6.1 removed the old trick of reading names from debug information. Boot\'s report adds "Ensure that your compiler is configured to use the \'-parameters\' flag".</p>' }
        }
      }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, collected',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"byName autowiring = <code>@Qualifier</code>"</strong> (notes' table, Spring p12). A qualifier narrows candidates <em>after</em> type matching and is not a unique id; several beans can share one. By-name lookup is <code>@Resource</code>; the name fallback of <code>@Autowired</code> is the last step, not the first.</li>
<li><strong>"<code>@Component</code> is for classes that follow the singleton pattern"</strong> (Spring p16). Singleton scope means one instance per container per definition, not a private constructor and a static <code>getInstance()</code>.</li>
<li><strong>Relying on the parameter name</strong> as your only tie-breaker. It breaks on a rename, or on a build without <code>-parameters</code>.</li>
<li><strong>Putting <code>@Primary</code> on two beans</strong> of the same type, for example one in your code and one in a shared library module.</li>
<li><strong>Field injection plus <code>new</code></strong> in tests, which gives <code>NullPointerException</code>s far from the cause.</li>
<li><strong>Using a bare <code>BeanFactory</code></strong> and wondering why <code>@Autowired</code> and <code>@PostConstruct</code> do nothing.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: bean definitions, optional dependencies and self-injection</summary><div>
<p><strong>Bean definitions come first.</strong> The container does not start from objects. It first collects <code>BeanDefinition</code>s (class, scope, constructor arguments, qualifiers, primary/fallback flags) from component scanning, <code>@Bean</code> methods or XML.
<code>BeanFactoryPostProcessor</code>s may edit those definitions (for example to resolve <code>\${…}</code> placeholders) before a single bean exists. Only then are beans instantiated and wired (lesson 13.3).</p>
<p><strong>Optional and lazy dependencies.</strong> <code>ObjectProvider&lt;Engine&gt;</code> lets a bean ask later, and choose: <code>getIfAvailable()</code>, <code>getIfUnique()</code>, or stream all candidates. It is also how a singleton gets a fresh prototype bean on every call (lesson 13.3).</p>
<p><strong>Self-injection</strong> (a bean asking for its own type) is the lowest-priority candidate: Spring considers it only if no other bean fits. Lesson 13.4 uses it to call a method through the bean's own proxy.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why constructor injection?" Final fields, no half-built objects, dependencies visible in one place, plain unit tests with <code>new</code>, and a constructor with ten parameters tells you the class does too much.</li>
<li>"Two beans of the same type. List every way Spring can pick one." Qualifier, <code>@Primary</code>, <code>@Fallback</code>, parameter or field name (with <code>-parameters</code>), <code>@Resource</code> by name, or inject <code>List</code>/<code>Map</code> of all of them. Know the order and what wins over what.</li>
<li>Senior: "A new library on the classpath broke start-up with 'required a single bean, but 2 were found'. What do you do?" Decide which bean your code should get; mark yours <code>@Primary</code> (or the library one <code>@Fallback</code> if you own it), or qualify the injection points. Do not rely on bean names.</li></ul></aside>`
    }
  ],
  takeaways: [
    'IoC: classes declare what they need; the container creates beans and decides what satisfies each need.',
    'Use <code>ApplicationContext</code>. A bare <code>BeanFactory</code> skips the post-processors behind <code>@Autowired</code>, <code>@PostConstruct</code> and AOP.',
    'Constructor injection for required dependencies, setters for optional ones with defaults; avoid field injection.',
    'With several candidates: <code>@Qualifier</code> → <code>@Primary</code> → <code>@Fallback</code> → parameter/field name → <code>NoUniqueBeanDefinitionException</code>.',
    'A qualifier that matches nothing gives <code>NoSuchBeanDefinitionException</code>; two <code>@Primary</code> beans give <code>NoUniqueBeanDefinitionException</code>.',
    'Constructor-parameter names need <code>-parameters</code> (the Boot Maven parent sets it); field names always work.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: '<code>GasEngine</code> and <code>ElectricEngine</code> are both plain <code>@Component</code>s implementing <code>Engine</code>. <code>Car</code> has one constructor, <code>Car(Engine engine)</code>. What happens at start-up?',
      choices: ['<code>NoUniqueBeanDefinitionException</code>', 'GasEngine is injected (alphabetical order)', 'The first bean found by component scanning is injected', '<code>NoSuchBeanDefinitionException</code>'], answer: 0,
      explain: '<p>Two candidates, no qualifier, no <code>@Primary</code>/<code>@Fallback</code>, and the name <code>engine</code> matches neither bean: "expected single matching bean but found 2: gasEngine,electricEngine". Spring never picks by order.</p>' },
    { id: 'q2', type: 'scenario', stem: '<p>GasEngine is marked <code>@Primary</code>. Car\'s constructor is <code>Car(Engine electricEngine)</code>, and the build uses <code>-parameters</code>.</p>',
      prompt: 'Which engine does Car get?',
      choices: ['GasEngine', 'ElectricEngine', 'Start-up fails with NoUniqueBeanDefinitionException', 'Start-up fails with NoSuchBeanDefinitionException'], answer: 0,
      explain: '<p><code>@Primary</code> is checked before the parameter name. We ran it: GasEngine, with and without <code>-parameters</code>. Only a <code>@Qualifier</code> overrides a primary bean.</p>' },
    { id: 'q3', type: 'tf', prompt: '<code>Car(@Qualifier("electricEngine") Engine engine)</code> gets ElectricEngine even when GasEngine is marked <code>@Primary</code>.', answer: true,
      explain: '<p>True. Qualifiers filter the candidates first, and a matching qualifier is decisive. <code>@Primary</code> only breaks ties among what is left.</p>' },
    { id: 'q4', type: 'fill', prompt: 'Car asks for <code>@Qualifier("dieselEngine") Engine</code>, but only gasEngine and electricEngine exist. Which exception does Spring throw (simple class name)?',
      answer: 'NoSuchBeanDefinitionException', accept: ['nosuchbeandefinitionexception', 'NoSuchBeanDefinition'],
      explain: '<p>"expected at least 1 bean which qualifies as autowire candidate. Dependency annotations: {@…Qualifier("dieselEngine")}". It arrives wrapped in an <code>UnsatisfiedDependencyException</code>.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'ElectricEngine is marked <code>@Fallback</code>; GasEngine has no annotation. Car\'s constructor is <code>Car(Engine electricEngine)</code>, built with <code>-parameters</code>. What does Car get?',
      choices: ['GasEngine', 'ElectricEngine', 'NoUniqueBeanDefinitionException', 'A new instance of both, injected as a list'], answer: 0,
      explain: '<p>The <code>@Fallback</code> step runs before the name step. Exactly one candidate is not a fallback, so it wins, and the parameter name is never consulted.</p>' },
    { id: 'q6', type: 'scenario', stem: '<p>Your service injects a <code>Clock</code> by type in 40 classes. A new shared library also registers a <code>Clock</code> bean, and start-up now fails: "required a single bean, but 2 were found".</p>',
      prompt: 'Which change restores start-up with the least churn while keeping your Clock everywhere?',
      choices: ['Mark your own Clock bean <code>@Primary</code>', 'Rename all 40 constructor parameters to match your bean name', 'Switch every class to field injection', 'Delete your own Clock bean so only the library one is left'], answer: 0,
      explain: '<p>One annotation in one place. Renaming parameters relies on the fragile last tie-breaker (and on <code>-parameters</code>), field injection does not change the resolution rules, and deleting your bean gives you the library\'s Clock instead of yours.</p>' },
    { id: 'q7', type: 'tf', prompt: 'A plain <code>DefaultListableBeanFactory</code> fills <code>@Autowired</code> fields and calls <code>@PostConstruct</code> methods, just like an <code>ApplicationContext</code>.', answer: false,
      explain: '<p>False. In our run the field stayed null and <code>@PostConstruct</code> never ran. Those annotations are handled by bean post-processors that an <code>ApplicationContext</code> registers automatically.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'Two plain Engine beans, no <code>-parameters</code> flag. Which injection point still gets GasEngine?',
      choices: ['<code>@Autowired private Engine gasEngine;</code>', '<code>Car(Engine gasEngine)</code>', '<code>void setEngine(Engine gasEngine)</code> with <code>@Autowired</code>', '<code>Car(Engine engine)</code>'], answer: 0,
      explain: '<p>Field names are always stored in the class file, so the name fallback works for fields. Constructor and method parameter names need <code>-parameters</code>; without it those fail with <code>NoUniqueBeanDefinitionException</code>.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'A class has two constructors, <code>Report()</code> and <code>Report(Engine e)</code>, and neither is annotated. An Engine bean exists. What does Spring do?',
      choices: ['Uses the no-argument constructor', 'Uses <code>Report(Engine)</code> because it is the greediest', 'Fails: ambiguous constructors', 'Calls both'], answer: 0,
      explain: '<p>Observed on 7.1.0: the no-arg constructor was used and the Engine ignored. Put <code>@Autowired</code> on the constructor you mean, or keep just one.</p>' },
    { id: 'q10', type: 'fill', prompt: 'How many instances of a singleton-scoped bean does one ApplicationContext create per bean definition?',
      answer: '1', accept: ['one'],
      explain: '<p>One per container per definition. Two contexts give two instances, which is why a Spring singleton is not the GoF Singleton pattern.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Inversion of control in one sentence?', back: 'The container, not your code, creates objects and wires their dependencies; your classes only declare what they need.' },
    { id: 'f2', front: 'BeanFactory vs ApplicationContext?', back: 'ApplicationContext extends BeanFactory and auto-registers post-processors (annotations, AOP), events, messages and lifecycle. Use it by default.' },
    { id: 'f3', front: 'Why constructor injection?', back: 'Final fields, no half-built objects, visible dependencies, plain unit tests with <code>new</code>.' },
    { id: 'f4', front: 'When is setter injection appropriate?', back: 'For optional dependencies with a sensible default, e.g. <code>@Autowired(required = false)</code> on a setter.' },
    { id: 'f5', front: 'Autowiring order with several candidates?', back: '@Qualifier → @Primary → @Fallback → parameter/field name → NoUniqueBeanDefinitionException.' },
    { id: 'f6', front: 'What does <code>@Fallback</code> do (6.2+)?', back: 'Marks a bean as a last resort: if exactly one candidate is not a fallback, that one is injected.' },
    { id: 'f7', front: 'Two <code>@Primary</code> beans of one type?', back: 'NoUniqueBeanDefinitionException: "more than one \'primary\' bean found among candidates". A matching name does not help.' },
    { id: 'f8', front: '<code>@Resource</code> vs <code>@Autowired</code>?', back: '<code>@Resource</code> (jakarta.annotation) resolves by name first; <code>@Autowired</code> by type, with the name as the last tie-breaker.' },
    { id: 'f9', front: 'Why does <code>Car(Engine gasEngine)</code> sometimes not pick gasEngine?', back: 'Without <code>-parameters</code>, constructor parameter names are not available at run time (Spring 6.1 removed the debug-info fallback).' },
    { id: 'f10', front: 'Several constructors, none annotated?', back: 'Spring uses the no-arg constructor; without one, start-up fails. Annotate the intended constructor with @Autowired.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Refactor to constructor injection.</strong> <code>InvoiceService</code> has <code>@Autowired private TaxCalculator tax;</code> and <code>@Autowired private Clock clock;</code>. Rewrite it with constructor injection and write a plain JUnit test that needs no Spring context.</p>',
      hint: '<p>Make both fields <code>final</code> and use one constructor. In the test, pass a fixed clock.</p>',
      solution: '<pre><code class="language-java">@Service\nclass InvoiceService {\n    private final TaxCalculator tax;\n    private final Clock clock;\n    InvoiceService(TaxCalculator tax, Clock clock) { this.tax = tax; this.clock = clock; }\n}\n\n@Test\nvoid addsTax() {\n    var clock = Clock.fixed(Instant.parse("2026-01-01T00:00:00Z"), ZoneOffset.UTC);\n    var service = new InvoiceService(amount -&gt; amount * 0.2, clock);\n    // assert on service behaviour; no @SpringBootTest needed\n}</code></pre><p>No <code>@Autowired</code> is needed on a single constructor. The test compiles only if every dependency is supplied, so it cannot hit a null field.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Predict the wiring.</strong> Two Engine beans, gasEngine and electricEngine. For each case, say what Car gets.</p><ol><li>No annotations; <code>Car(Engine electricEngine)</code>; built with the Boot Maven parent.</li><li>Both engines <code>@Fallback</code>; <code>Car(Engine engine)</code>.</li><li>Both engines <code>@Primary</code>; <code>Car(Engine gasEngine)</code>.</li><li>ElectricEngine <code>@Primary</code>; <code>Car(@Qualifier("gasEngine") Engine engine)</code>.</li></ol>',
      hint: '<p>Qualifier, then primary, then fallback, then name.</p>',
      solution: '<ol><li>ElectricEngine: the Boot parent sets <code>-parameters</code>, so the name matches.</li><li><code>NoUniqueBeanDefinitionException</code> (found 2): with every candidate a fallback, the step decides nothing, and <code>engine</code> matches no bean.</li><li><code>NoUniqueBeanDefinitionException</code>: more than one primary bean; the matching name does not rescue it.</li><li>GasEngine: the qualifier wins over <code>@Primary</code>.</li></ol><p>All four are recorded runs on Spring Framework 7.1.0; try them in the resolver above.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Spring_29Dec25.pdf', pages: '1–8, 12–13, 16', note: 'IoC, BeanFactory vs ApplicationContext, injection styles, XML wiring, autowiring table; corrected' },
    { kind: 'web', title: 'Spring Framework Reference: Dependency Injection', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework Reference: Using @Autowired', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/autowired.html', retrieved: '2026-12-03' },
    { kind: 'web', title: 'Spring Framework Reference: Fine-tuning Annotation-based Autowiring with Qualifiers', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/autowired-qualifiers.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework Reference: Fine-tuning with @Primary or @Fallback', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/autowired-primary.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework Reference: The BeanFactory API', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/beans/beanfactory.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework 6.1 Release Notes: Parameter Name Retention', publisher: 'spring-projects (GitHub wiki)', url: 'https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-6.1-Release-Notes', retrieved: '2026-12-15' },
    { kind: 'web', title: 'Spring Framework 7.0 Release Notes (XML namespaces, javax support removed)', publisher: 'spring-projects (GitHub wiki)', url: 'https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-7.0-Release-Notes', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework Reference: Bean Scopes (singleton per container)', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'The 224-run autowiring matrix (Spring Framework 7.1.0, with and without -parameters), the Boot 4.2.0 failure report, BeanFactory vs ApplicationContext, field-name fallback, @Resource, constructor selection, optional setter and singleton-per-container checks were run on Temurin 25.0.5.1, 2026-12-15.' }
  ]
});
