/* Lesson 13.3 — Bean scopes & lifecycle; BeanPostProcessor; circular dependencies.
   Facts: Spring Framework 7.1 reference (Bean Scopes, Customizing the Nature of a Bean, Dependency Injection),
   BeanFactory javadoc, Spring Boot 2.6 release notes (circular references prohibited), Spring Boot 4.2.0 source/pom.
   The lifecycle order, scope behaviour and every circular-dependency outcome were produced by real runs on
   Spring Boot 4.2.0 / Spring Framework 7.1.0, Temurin 25.0.5.1 (2026-12-15). */
(function () {
  /* The lifecycle log of one run (profile "aop"), copied line by line. */
  var LOG = [
    'constructor Tracked(Dep)',
    '@Autowired setter setOther(Other)',
    'BeanNameAware.setBeanName("tracked")',
    'BeanClassLoaderAware.setBeanClassLoader',
    'BeanFactoryAware.setBeanFactory',
    'EnvironmentAware.setEnvironment',
    'ApplicationContextAware.setApplicationContext',
    'BeanPostProcessor.postProcessBeforeInitialization(tracked) sees Tracked',
    '@PostConstruct [this is Tracked]',
    'InitializingBean.afterPropertiesSet',
    '@Bean(initMethod) customInit',
    'BeanPostProcessor.postProcessAfterInitialization(tracked) sees LifeApp$Tracked$$SpringCGLIB$$0',
    'ContextRefreshedEvent (context ready)',
    'getBean(Tracked) returns LifeApp$Tracked$$SpringCGLIB$$0',
    'aspect @Before work()',
    'work() body [this is Tracked]',
    'ContextClosedEvent (close() called)',
    '@PreDestroy',
    'DisposableBean.destroy',
    '@Bean(destroyMethod) customDestroy'
  ];
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function frame(from, to, holder) {
    var rows = LOG.map(function (l, i) {
      var on = i >= from && i <= to, past = i < from;
      return '<li style="padding:2px 4px;border-radius:4px;' + (on ? 'background:var(--accent-soft);font-weight:700;color:var(--text)' : past ? 'color:var(--text)' : 'color:var(--muted);opacity:.55') + '">' + esc(l) + '</li>';
    }).join('');
    return '<div style="max-width:640px"><p style="margin:0 0 6px"><strong>Context holds:</strong> ' + holder + '</p>' +
      '<ol style="font-family:var(--font-mono);font-size:.78em;margin:0;padding-left:2.2em;overflow-wrap:anywhere">' + rows + '</ol></div>';
  }
  var RAW = 'the raw <code>Tracked</code> object (not yet published)';
  var PROXY = 'the <strong>proxy</strong> <code>Tracked$$SpringCGLIB$$0</code>, which wraps the raw object';
  var LIFE_STEPS = [
    { title: '1. Instantiate', html: frame(0, 0, RAW), caption: 'Spring calls the constructor. Constructor injection happens here: <code>Dep</code> must already exist, so Spring creates dependencies first.' },
    { title: '2. Populate properties', html: frame(1, 1, RAW), caption: 'Setter and field injection (<code>@Autowired</code> setters and fields) run after the constructor.' },
    { title: '3. Aware callbacks', html: frame(2, 6, RAW), caption: 'If the bean implements <code>…Aware</code> interfaces, Spring hands it its name, class loader, bean factory, environment and application context, in this order.' },
    { title: '4. Post-processors: before initialization', html: frame(7, 7, RAW), caption: 'Every <code>BeanPostProcessor</code> gets <code>postProcessBeforeInitialization</code>. Our own tracing post-processor saw the raw object.' },
    { title: '5. @PostConstruct', html: frame(8, 8, RAW), caption: '<code>@PostConstruct</code> runs. A stack trace showed it is called from <code>InitDestroyAnnotationBeanPostProcessor.postProcessBeforeInitialization</code>: it is itself a "before" post-processor step. <code>this</code> is the raw object.' },
    { title: '6. afterPropertiesSet', html: frame(9, 9, RAW), caption: '<code>InitializingBean.afterPropertiesSet()</code> runs next. It couples your class to a Spring interface, so <code>@PostConstruct</code> is usually preferred.' },
    { title: '7. Custom init method', html: frame(10, 10, RAW), caption: 'The <code>initMethod</code> named on <code>@Bean</code> (or <code>init-method</code> in XML) runs last of the three. Handy for third-party classes you cannot annotate.' },
    { title: '8. Post-processors: after initialization (the proxy appears)', html: frame(11, 11, PROXY), caption: 'An aspect matches this bean, so the auto-proxy creator, itself a <code>BeanPostProcessor</code>, returned a CGLIB proxy here. From now on the context holds the proxy. All the init callbacks above ran on the raw object, without advice. Without an aspect (we ran that too) this step saw plain <code>Tracked</code>.' },
    { title: '9. Ready', html: frame(12, 13, PROXY), caption: 'The context is refreshed. <code>getBean</code> and every injection point receive the proxy. For a singleton this all happened once, at start-up.' },
    { title: '10. In use', html: frame(14, 15, PROXY), caption: 'A call goes through the proxy (the aspect\'s <code>@Before</code> runs), then to the raw object, where <code>this</code> is <code>Tracked</code>. Lesson 13.4 follows that call path in detail.' },
    { title: '11. Shutdown', html: frame(16, 19, PROXY), caption: '<code>close()</code> publishes <code>ContextClosedEvent</code>, then destroys singletons: <code>@PreDestroy</code>, <code>DisposableBean.destroy()</code>, then the <code>destroyMethod</code>, mirroring the init order. A <strong>prototype</strong> bean (we ran one) went through steps 1–8 on every <code>getBean</code> and got <strong>no</strong> destroy callbacks at all.' }
  ];
  var CYCLE_STEPS = [
    { title: '1. Create A', html: '<pre><code class="language-java">@Component class A { A(B b) { } }\n@Component class B { B(A a) { } }</code></pre>', caption: 'Spring starts creating A and marks it "currently in creation". To call A\'s constructor it needs a B.' },
    { title: '2. Create B', html: '<pre><code class="language-java">A  (in creation, waiting for B)\n└─ B  (in creation, needs A)</code></pre>', caption: 'Spring starts creating B. B\'s constructor needs an A.' },
    { title: '3. A is requested again', html: '<pre><code class="language-bash">BeanCurrentlyInCreationException:\nError creating bean with name \'a\': Requested bean is currently in creation:\nIs there an unresolvable circular reference or an asynchronous initialization dependency?</code></pre>', caption: 'A cannot be handed out: its constructor has not even returned. No container can solve a pure constructor cycle. Plain Spring 7.1 threw exactly this.' },
    { title: '4. Field or setter cycle in plain Spring', html: '<pre><code class="language-java">@Component class FA { @Autowired FB b; }\n@Component class FB { @Autowired FA a; }\n// plain Spring: starts; fa.b.a == fa  → true</code></pre>', caption: 'With field injection the objects can be constructed first and linked afterwards: Spring hands B an early reference to the half-initialised A. Plain Spring started and wired both.' },
    { title: '5. The same in Spring Boot', html: '<pre><code class="language-bash">The dependencies of some of the beans in the application context form a cycle:\n┌─────┐\n|  fa (field FB FA.b)\n↑     ↓\n|  fb (field FA FB.a)\n└─────┘\nRelying upon circular references is discouraged and they are prohibited by default.</code></pre>', caption: 'Boot (since 2.6, still in 4.2) sets <code>allow-circular-references</code> to false, so even the field cycle fails at start-up, with this report. <code>spring.main.allow-circular-references=true</code> made the field cycle start, but a constructor cycle still failed ("could not be broken"). Removing the cycle is the real fix; <code>@Lazy</code> on one constructor parameter also worked.' }
  ];

LP.registerLesson({
  id: '13.3',
  title: 'Bean scopes, lifecycle, BeanPostProcessor and circular dependencies',
  objectives: [
    'Name the bean scopes and predict how many instances each one creates.',
    'Get a fresh prototype inside a singleton with <code>ObjectProvider</code>, <code>@Lookup</code> or a scoped proxy.',
    'Order the lifecycle callbacks from construction to destruction, and say where the AOP proxy is created.',
    'Explain what <code>BeanPostProcessor</code> and <code>BeanFactoryPostProcessor</code> are for.',
    'Explain why constructor cycles always fail and why Spring Boot rejects all cycles by default.'
  ],
  sections: [
    {
      id: 'scopes',
      title: 'Scopes: how many instances?',
      html: `
<p>A bean's <dfn data-g="bean-scope">scope</dfn> decides how many instances the container creates and how long each lives. The Spring reference lists six:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Scope</th><th scope="col">One instance per…</th><th scope="col">Available in</th></tr></thead>
<tbody><tr><td><code>singleton</code> (default)</td><td>container and bean definition</td><td>any context</td></tr>
<tr><td><code>prototype</code></td><td>every request for the bean (each injection, each <code>getBean</code>)</td><td>any context</td></tr>
<tr><td><code>request</code></td><td>HTTP request</td><td>web-aware context</td></tr>
<tr><td><code>session</code></td><td>HTTP session</td><td>web-aware context</td></tr>
<tr><td><code>application</code></td><td><code>ServletContext</code></td><td>web-aware context</td></tr>
<tr><td><code>websocket</code></td><td>WebSocket session</td><td>web-aware context</td></tr></tbody></table></div>
<p>Singletons are shared by every thread, so keep them stateless or make their state thread-safe (lesson 6.1). <dfn data-g="prototype-scope">Prototype</dfn> beans suit objects with per-use mutable state, such as a builder.
The container creates a prototype, wires it, runs its init callbacks and then forgets it: it never calls its destroy callbacks. In our run a prototype bean was created again on every <code>getBean</code>, and closing the context called no <code>@PreDestroy</code> on any of them.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: globalSession and javax annotations</span>
<p>The notes list a <code>globalSession</code> scope "via portlets" (Spring p15). It was removed with Portlet support in Spring Framework 5.0; the constant exists in spring-web 4.3.30 and is gone from 5.0.0.
<code>javax.annotation.PostConstruct</code> left the JDK in Java 11, and Spring Framework 7 supports only <code>jakarta.annotation</code>. Spring Boot's starter already depends on <code>jakarta.annotation-api</code>, so the manual dependency the notes add (p10–11) is only needed in plain Spring.</p></aside>
<h3>A prototype inside a singleton</h3>
<p>Injection happens once, when the singleton is created. So a prototype injected into a singleton is created once too, and then shared like a singleton:</p>
<div class="callout"><span class="callout-title">Worked example: four ways to ask for a ReportBuilder</span>
<pre><code class="language-java">@Component @Scope("prototype") class ReportBuilder { /* mutable state */ }

@Component class EagerReportService {                 // 1. constructor injection
    private final ReportBuilder builder;
    EagerReportService(ReportBuilder builder) { this.builder = builder; }
    ReportBuilder build() { return builder; }
}
@Component class ProviderReportService {              // 2. ObjectProvider
    private final ObjectProvider&lt;ReportBuilder&gt; builders;
    ProviderReportService(ObjectProvider&lt;ReportBuilder&gt; b) { builders = b; }
    ReportBuilder build() { return builders.getObject(); }
}
@Component abstract class LookupReportService {       // 3. method injection
    @Lookup protected abstract ReportBuilder newBuilder();
}</code></pre>
<div class="table-scroll"><table><thead><tr><th scope="col">Approach</th><th scope="col">Two calls to <code>build()</code></th></tr></thead>
<tbody><tr><td>1. Constructor injection</td><td>the <strong>same</strong> object (identity hash <code>5e2c3d18</code> twice)</td></tr>
<tr><td>2. <code>ObjectProvider.getObject()</code></td><td>two different objects</td></tr>
<tr><td>3. <code>@Lookup</code></td><td>two different objects; Spring made the service a CGLIB subclass (<code>LookupReportService$$SpringCGLIB$$0</code>) that implements the method</td></tr>
<tr><td>4. <code>@Scope(value = "prototype", proxyMode = TARGET_CLASS)</code></td><td>the service holds a proxy; <strong>every method call</strong> on it reached a new instance</td></tr></tbody></table></div>
<p><code>ObjectProvider</code> is the clearest. Option 4 is a <dfn data-g="scoped-proxy">scoped proxy</dfn>; it is the standard way to inject request- or session-scoped beans into singletons, but with prototypes it surprises people: two calls in a row talk to two different builders.</p></div>`
    },
    {
      id: 'lifecycle',
      title: 'The lifecycle, from a real run',
      html: `
<p>The <dfn data-g="bean-lifecycle">bean lifecycle</dfn> is the sequence of steps the container runs for each bean. To see it rather than recite it, we wrote a bean that implements every callback, registered it with <code>@Bean(initMethod = "customInit", destroyMethod = "customDestroy")</code>, added a tracing <code>BeanPostProcessor</code> and an aspect that advises one of its methods, and ran it on Spring Boot 4.2.0. Step through the log:</p>`,
      widget: { type: 'stepper', title: 'Bean lifecycle (Spring Boot 4.2.0 run)', intro: '<p>Each frame highlights the lines the container printed in that phase. The log is unedited apart from shortened class names.</p>', steps: LIFE_STEPS }
    },
    {
      id: 'post-processors',
      title: 'Post-processors: the container\'s extension points',
      html: `
<p>Two kinds of hooks let code customise the container. Both are beans themselves, detected and run automatically by an <code>ApplicationContext</code>:</p>
<ul>
<li>A <dfn data-g="bean-post-processor">BeanPostProcessor</dfn> works on bean <strong>instances</strong>. It is called before and after each bean's init callbacks and may return a different object, such as a proxy. <code>@Autowired</code>, <code>@PostConstruct</code>/<code>@PreDestroy</code>, AOP proxies and <code>@Async</code> are all implemented this way.</li>
<li>A <code>BeanFactoryPostProcessor</code> works on bean <strong>definitions</strong>, before any bean is created. Resolving <code>\${…}</code> placeholders in definitions is the classic example.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: where the proxy comes from</span>
<p>In the run above, our post-processor's <code>postProcessBeforeInitialization</code> saw <code>Tracked</code>, while its <code>postProcessAfterInitialization</code> already saw <code>Tracked$$SpringCGLIB$$0</code>: the auto-proxy creator had run its after-initialization step first and swapped the object.
Two consequences:</p>
<ul><li><code>@PostConstruct</code> runs on the raw object, before any proxy exists. A <code>@Transactional</code> method called from <code>@PostConstruct</code> gets no transaction (lesson 12.10).</li>
<li>If you write a post-processor that wraps beans, you are doing what Spring AOP does. Return the original object for beans you do not care about.</li></ul></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (notes, Spring p11): "use AbstractApplicationContext to call registerShutdownHook on the bean object"</span>
<p><code>registerShutdownHook()</code> is a method of the <strong>context</strong> (<code>ConfigurableApplicationContext</code>), not of a bean. It registers a JVM shutdown hook that closes the context, which is what triggers the destroy callbacks.
Spring Boot registers this hook by default. In plain Spring, call <code>ctx.registerShutdownHook()</code> or close the context yourself (we used try-with-resources).</p></aside>`
    },
    {
      id: 'cycles',
      title: 'Circular dependencies',
      html: `
<p>A <dfn data-g="circular-dependency">circular dependency</dfn> exists when bean A needs B and B needs A, directly or through a longer chain. Whether Spring can cope depends on how the beans are injected, and whether you use Boot:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Cycle</th><th scope="col">Plain Spring 7.1</th><th scope="col">Spring Boot 4.2 (default)</th><th scope="col">Boot with <code>allow-circular-references=true</code></th></tr></thead>
<tbody><tr><td>Constructor ↔ constructor</td><td>fails: <code>BeanCurrentlyInCreationException</code></td><td>fails, cycle report</td><td>still fails: "the dependency cycle between beans could not be broken"</td></tr>
<tr><td>Field ↔ field</td><td>starts</td><td><strong>fails</strong>, cycle report</td><td>starts</td></tr>
<tr><td>Constructor with <code>@Lazy</code> on one side</td><td colspan="3">starts: A receives a lazy proxy (<code>B$$SpringCGLIB$$0</code>) and the real B is created on first use</td></tr></tbody></table></div>`,
      widget: { type: 'stepper', title: 'Anatomy of a circular dependency', steps: CYCLE_STEPS }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, collected',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Expecting <code>@PreDestroy</code> on prototype beans.</strong> The container does not track them after handing them out; release their resources yourself.</li>
<li><strong>Injecting a prototype into a singleton</strong> and expecting a new one per call.</li>
<li><strong>Mutable fields in singletons</strong> (a "current user" field in a service): every request thread shares them.</li>
<li><strong>Calling proxied methods from <code>@PostConstruct</code></strong>: the proxy does not exist yet.</li>
<li><strong>"Fixing" a cycle with <code>allow-circular-references=true</code></strong>. It hides a design problem, and it cannot fix constructor cycles anyway.</li>
<li><strong>Listing <code>globalSession</code> as a current scope</strong>, or adding <code>javax.annotation</code> to a Spring 7 project.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: SmartLifecycle, ordering of post-processors and request scope</summary><div>
<p><strong>SmartLifecycle.</strong> Beans that must start and stop with the context (message listeners, schedulers) implement <code>SmartLifecycle</code>. Each has a phase: the lowest phase starts first and stops last, and the reference gives a default timeout of 30 seconds per shutdown phase.</p>
<p><strong>Post-processor order is an implementation detail.</strong> In our run, our plain post-processor's "before" hook ran ahead of the one that calls <code>@PostConstruct</code>. Do not write code that depends on such ordering; implement <code>Ordered</code> or <code>PriorityOrdered</code> when the order matters.</p>
<p><strong>Request scope in a singleton</strong> (not executed here). A singleton controller that needs per-request data injects a request-scoped bean through a scoped proxy; each call on the proxy is routed to the bean of the current request. Storing request data in a plain singleton field instead leaks it between users.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Walk me through the bean lifecycle." Constructor → setter/field injection → Aware callbacks → post-processors before init (including <code>@PostConstruct</code>) → <code>afterPropertiesSet</code> → init method → post-processors after init (proxies) → in use → <code>@PreDestroy</code> → <code>destroy()</code> → destroy method.</li>
<li>"Where exactly is the AOP proxy created, and what does that mean for <code>@PostConstruct</code>?" In a post-processor's after-initialization step, so init callbacks run on the raw object without advice.</li>
<li>"How do you get a new prototype per call inside a singleton?" <code>ObjectProvider.getObject()</code>, <code>@Lookup</code>, or a scoped proxy, with its every-call caveat.</li>
<li>Senior: "Why does Boot reject even field cycles?" A cycle means two classes cannot be understood or tested apart; early references to half-initialised beans can expose objects before their init callbacks or proxies are in place. Boot made the safe choice the default in 2.6.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Six scopes: singleton (default, one per container), prototype (new per request), request, session, application, websocket.',
    'Prototypes get init callbacks but never destroy callbacks.',
    'A prototype injected into a singleton is created once; use <code>ObjectProvider</code>, <code>@Lookup</code> or a scoped proxy.',
    'Order: constructor → injection → Aware → <code>@PostConstruct</code> → <code>afterPropertiesSet</code> → init method → proxy; destroy mirrors it.',
    'AOP proxies are created by a BeanPostProcessor after initialization, so init callbacks run on the raw object.',
    'Constructor cycles always fail; Spring Boot rejects field cycles too unless <code>allow-circular-references=true</code>.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Which callback runs first?',
      choices: ['<code>@PostConstruct</code>', '<code>afterPropertiesSet()</code>', 'The <code>@Bean(initMethod)</code> method', '<code>postProcessAfterInitialization</code>'], answer: 0,
      explain: '<p>Observed order: <code>@PostConstruct</code> → <code>afterPropertiesSet</code> → init method → after-initialization post-processing (where the proxy appeared).</p>' },
    { id: 'q2', type: 'tf', prompt: 'When the context closes, Spring calls <code>@PreDestroy</code> on every prototype bean it created.', answer: false,
      explain: '<p>False. The container does not keep track of prototypes after handing them out. In our run, closing the context produced no destroy callbacks for the prototype.</p>' },
    { id: 'q3', type: 'scenario', stem: '<p><code>ReportService</code> (singleton) has a constructor parameter <code>ReportBuilder builder</code>, and ReportBuilder is <code>@Scope("prototype")</code>. Reports start mixing data from previous runs.</p>',
      prompt: 'Why, and what is the cleanest fix?',
      choices: ['The builder was injected once and is shared; inject <code>ObjectProvider&lt;ReportBuilder&gt;</code> and call <code>getObject()</code> per report', 'Prototype scope is broken in Spring 7; switch to singleton', 'Add <code>@Lazy</code> to the constructor parameter', 'Make ReportService a prototype too and keep everything else'], answer: 0,
      explain: '<p>Injection happens once, so the same builder serves every call (same identity hash in our run). <code>ObjectProvider.getObject()</code> returned a new builder each time. Making the service a prototype would only move the problem to whoever injects the service.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'A bean has an aspect applied. Inside its <code>@PostConstruct</code> method, what is <code>this.getClass()</code>?',
      choices: ['The bean\'s own class (the raw object)', 'The CGLIB proxy class', 'A JDK dynamic proxy class', 'It depends on the order of the aspect'], answer: 0,
      explain: '<p>The proxy is created after initialization. Our log showed "@PostConstruct [this is Tracked]", and only the after-initialization step saw <code>Tracked$$SpringCGLIB$$0</code>.</p>' },
    { id: 'q5', type: 'fill', prompt: 'Which exception does plain Spring throw (as the root cause) for two beans whose constructors need each other? Simple class name.',
      answer: 'BeanCurrentlyInCreationException', accept: ['beancurrentlyincreationexception'],
      explain: '<p>"Requested bean is currently in creation: Is there an unresolvable circular reference…?" It arrives wrapped in <code>UnsatisfiedDependencyException</code>.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'Two beans inject each other with <code>@Autowired</code> fields. What happens in Spring Boot 4.2 with default settings?',
      choices: ['Start-up fails with the "form a cycle" report', 'It starts; field cycles are always fine', 'It starts but logs a warning', 'Spring injects null into one field'], answer: 0,
      explain: '<p>Boot has prohibited circular references by default since 2.6. Plain Spring started the same pair, and Boot did too once <code>spring.main.allow-circular-references=true</code> was set.</p>' },
    { id: 'q7', type: 'tf', prompt: 'Setting <code>spring.main.allow-circular-references=true</code> lets a constructor ↔ constructor cycle start.', answer: false,
      explain: '<p>False. Boot\'s report said "Despite circular references being allowed, the dependency cycle between beans could not be broken." Nothing can supply an object whose constructor has not returned.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'Where is <code>registerShutdownHook()</code> declared?',
      choices: ['On <code>ConfigurableApplicationContext</code>', 'On every bean, through <code>DisposableBean</code>', 'On <code>BeanPostProcessor</code>', 'On <code>java.lang.Runtime</code> only'], answer: 0,
      explain: '<p>It is a context method that registers a JVM hook to close the context. Boot does this for you.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'Which extension point changes bean <strong>definitions</strong> before any bean is created?',
      choices: ['<code>BeanFactoryPostProcessor</code>', '<code>BeanPostProcessor</code>', '<code>@PostConstruct</code>', '<code>SmartLifecycle</code>'], answer: 0,
      explain: '<p>BeanFactoryPostProcessors work on definitions (e.g. resolving placeholders). BeanPostProcessors work on instances and can wrap them in proxies.</p>' },
    { id: 'q10', type: 'scenario', stem: '<p>A singleton service gets <code>@Scope(value = "prototype", proxyMode = ScopedProxyMode.TARGET_CLASS) ReportBuilder</code> injected. The code calls <code>builder.add(row)</code> and then <code>builder.build()</code>, and the report comes out empty.</p>',
      prompt: 'What is going on?',
      choices: ['Every call on the scoped proxy reaches a new prototype, so <code>build()</code> runs on a fresh, empty builder', 'The proxy caches the first builder forever', 'Scoped proxies only work for request scope', 'CGLIB cannot proxy builders'], answer: 0,
      explain: '<p>We saw different instances across two consecutive calls on the same proxy. Scoped proxies fit request/session scopes; for prototypes, get one object with <code>ObjectProvider</code> and use it for the whole job.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'The six bean scopes?', back: 'singleton, prototype, request, session, application, websocket (the last four need a web-aware context).' },
    { id: 'f2', front: 'Init callback order?', back: '<code>@PostConstruct</code> → <code>afterPropertiesSet()</code> → custom init method.' },
    { id: 'f3', front: 'Destroy callback order?', back: '<code>@PreDestroy</code> → <code>DisposableBean.destroy()</code> → custom destroy method.' },
    { id: 'f4', front: 'Where are Aware callbacks in the lifecycle?', back: 'After injection, before any initialization callbacks.' },
    { id: 'f5', front: 'Where is the AOP proxy created?', back: 'In a BeanPostProcessor\'s <code>postProcessAfterInitialization</code>, after all init callbacks.' },
    { id: 'f6', front: 'Prototypes and destroy callbacks?', back: 'None. The container forgets prototypes once handed out.' },
    { id: 'f7', front: 'New prototype per call inside a singleton?', back: '<code>ObjectProvider.getObject()</code>, <code>@Lookup</code> method injection, or a scoped proxy (new instance on every call).' },
    { id: 'f8', front: 'BeanPostProcessor vs BeanFactoryPostProcessor?', back: 'Instances (before/after init, may wrap) vs definitions (before any bean exists).' },
    { id: 'f9', front: 'Circular references in Spring Boot?', back: 'Prohibited by default since 2.6 (<code>spring.main.allow-circular-references=false</code>); constructor cycles fail even when allowed.' },
    { id: 'f10', front: 'Ways out of a cycle?', back: 'Redesign (extract a third bean, use events), or <code>@Lazy</code> on one injection point as a stopgap.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Predict the log.</strong> A singleton <code>CacheWarmer</code> implements <code>BeanNameAware</code> and <code>DisposableBean</code>, has an <code>@Autowired</code> setter, a <code>@PostConstruct</code> method and a <code>@PreDestroy</code> method, and is advised by an aspect. Write the order of the lines it logs from start-up to <code>close()</code>, and say which class <code>getClass()</code> reports in <code>@PostConstruct</code> and in an advised method.</p>',
      hint: '<p>Use the stepper: constructor, injection, Aware, init, proxy, use, destroy.</p>',
      solution: '<ol><li>constructor</li><li>@Autowired setter</li><li>setBeanName</li><li>@PostConstruct (getClass: CacheWarmer)</li><li>(proxy created; nothing logged by the bean)</li><li>advised method body (getClass: CacheWarmer, because the proxy delegates to the raw object)</li><li>@PreDestroy</li><li>destroy()</li></ol><p>Callers receive <code>CacheWarmer$$SpringCGLIB$$0</code>. This matches the recorded run, minus the callbacks this bean does not implement.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Break the cycle.</strong> <code>OrderService(PaymentService p)</code> and <code>PaymentService(OrderService o)</code>: PaymentService only calls <code>o.markPaid(orderId)</code> when a payment succeeds. Boot fails to start. Propose a design without the cycle, and say why <code>allow-circular-references=true</code> would not help.</p>',
      solution: '<p>Constructor cycles cannot be broken even when allowed: Boot reported "could not be broken". Remove the back-reference: PaymentService publishes a <code>PaymentSucceeded</code> event (lesson 13.5) that OrderService listens to, or extract the shared state change into a third bean (<code>OrderStatusUpdater</code>) that both depend on. <code>@Lazy</code> on one parameter would start the app, but it hides the coupling.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Spring_29Dec25.pdf', pages: '9–11, 15–16', note: 'lifecycle stages and callbacks, shutdown hook, scopes, javax→jakarta note; corrected' },
    { kind: 'web', title: 'Spring Framework Reference: Bean Scopes', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework Reference: Customizing the Nature of a Bean (lifecycle callbacks, SmartLifecycle, shutdown hook)', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/beans/factory-nature.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'BeanFactory (Javadoc): standard bean lifecycle', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/beans/factory/BeanFactory.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework Reference: Dependency Injection (circular dependencies)', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Boot 2.6 Release Notes: circular references prohibited by default', publisher: 'spring-projects (GitHub wiki)', url: 'https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-2.6-Release-Notes', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework 7.0 Release Notes (javax.annotation no longer supported)', publisher: 'spring-projects (GitHub wiki)', url: 'https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-7.0-Release-Notes', retrieved: '2026-12-02' },
    { kind: 'web', title: 'spring-boot 4.2.0 sources and starter pom (ApplicationProperties, jakarta.annotation-api)', publisher: 'Maven Central', url: 'https://repo1.maven.org/maven2/org/springframework/boot/', retrieved: '2026-12-03' },
    { kind: 'note', title: 'Verified by running', note: 'The lifecycle log (with and without an aspect, and as a prototype), the @PostConstruct stack trace, prototype-in-singleton results (constructor, ObjectProvider, @Lookup, scoped proxy) and all circular-dependency outcomes (plain Spring, Boot default, allow-circular-references, @Lazy) were run on Spring Boot 4.2.0 / Spring Framework 7.1.0 with Temurin 25.0.5.1, 2026-12-15.' }
  ]
});
})();
