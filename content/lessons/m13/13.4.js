/* Lesson 13.4 — AOP: JDK vs CGLIB proxies, advice types, pointcuts, ordering, self-invocation, final methods.
   Facts: Spring Framework 7.1 reference (Proxying Mechanisms, Declaring a Pointcut, Declaring Advice), Spring Boot
   reference (AOP), Spring Boot 4.0 migration guide (starter rename), phase-2 cluster notes.
   Every outcome below comes from real runs on Spring Boot 4.2.0 (spring-aop 7.1.0, AspectJ weaver 1.9.27) and plain
   Spring Framework 7.1.0, Temurin 25.0.5.1 (2026-12-15): 96 recorded call-path combinations (the simulator's ground truth,
   tests/e2e/sim-proxy.runs.txt) plus targeted experiments. Self-invocation and @Transactional are covered in 12.10. */
LP.registerLesson({
  id: '13.4',
  title: 'AOP: proxies, advice, pointcuts and the self-invocation trap',
  objectives: [
    'Explain how a Spring AOP proxy intercepts a call, and why <code>this.method()</code> bypasses it.',
    'Predict whether a bean gets a JDK or a CGLIB proxy, and what breaks with each.',
    'Order advice within one aspect and across aspects with <code>@Order</code>.',
    'Write pointcuts with the designators Spring AOP supports.',
    'Diagnose why <code>@Transactional</code>, <code>@Async</code> or <code>@Cacheable</code> "does nothing".'
  ],
  sections: [
    {
      id: 'what',
      title: 'Cross-cutting concerns and the AOP vocabulary',
      html: `
<p>Logging, timing, security checks and transactions are needed in many classes but belong to none of them. Copying the same ten lines into every service method is the problem <dfn data-g="aop">aspect-oriented programming</dfn> (AOP) solves: you write the concern once and declare where it applies.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Term</th><th scope="col">Meaning in Spring AOP</th></tr></thead>
<tbody><tr><td><dfn data-g="aspect">Aspect</dfn></td><td>A class (<code>@Aspect</code> + <code>@Component</code>) that bundles advice and pointcuts for one concern.</td></tr>
<tr><td><dfn data-g="join-point">Join point</dfn></td><td>A point in the program where advice can run. In Spring AOP: always the <strong>execution of a method</strong> on a Spring bean.</td></tr>
<tr><td><dfn data-g="advice">Advice</dfn></td><td>The code that runs at a join point: <code>@Before</code>, <code>@AfterReturning</code>, <code>@AfterThrowing</code>, <code>@After</code>, <code>@Around</code>.</td></tr>
<tr><td><dfn data-g="pointcut">Pointcut</dfn></td><td>An expression that selects join points, e.g. <code>execution(* com.shop.order..*(..))</code>.</td></tr>
<tr><td>Target</td><td>The bean being advised (the real <code>OrderService</code> object).</td></tr>
<tr><td>Proxy</td><td>The object Spring hands to everyone else instead of the target. It runs the advice, then calls the target.</td></tr>
<tr><td><dfn data-g="weaving">Weaving</dfn></td><td>Linking aspects to code. Spring AOP weaves at run time by creating proxies; AspectJ can weave at compile time or class-load time.</td></tr></tbody></table></div>
<p>The notes' terminology table (Spring p21–22) stops at the first four rows. The last three are the ones that explain every surprising behaviour in this lesson.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: the starter's name</span>
<p>Spring Boot 4 renamed <code>spring-boot-starter-aop</code> to <code>spring-boot-starter-aspectj</code>. Our project used <code>spring-boot-starter-aspectj</code> 4.2.0, which brings <code>spring-aop</code> 7.1.0 and the AspectJ weaver 1.9.27 (for the annotation model and the pointcut parser).</p></aside>`
    },
    {
      id: 'proxies',
      title: 'JDK proxies and CGLIB proxies',
      html: `
<p>Spring creates the proxy in a bean post-processor, after the bean is initialised (lesson 13.3). It can build it in two ways:</p>
<ul>
<li>A <strong>JDK dynamic proxy</strong> (lesson 7.3) is a new class that implements the bean's <em>interfaces</em>. It is not a subclass of your class.</li>
<li>A <dfn data-g="cglib-proxy">CGLIB proxy</dfn> is a generated <em>subclass</em> of your class that overrides its methods. Spring creates the instance without running your constructor (through Objenesis), and the proxy forwards each call to the separate target object.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: which proxy do you get?</span>
<div class="table-scroll"><table><thead><tr><th scope="col">Setup (observed)</th><th scope="col">Bean implements an interface</th><th scope="col">Bean has no interface</th></tr></thead>
<tbody><tr><td>Plain Spring, <code>@EnableAspectJAutoProxy</code></td><td>JDK proxy</td><td>CGLIB proxy</td></tr>
<tr><td>Spring Boot 4.2 (default <code>spring.aop.proxy-target-class=true</code>)</td><td>CGLIB: <code>OrderService$$SpringCGLIB$$0</code></td><td>CGLIB</td></tr>
<tr><td>Boot with <code>spring.aop.proxy-target-class=false</code></td><td>JDK: <code>jdk.proxy2.$Proxy51</code></td><td>CGLIB</td></tr>
<tr><td>Class-based default + <code>@Proxyable(ProxyType.INTERFACES)</code> on the bean (Spring 7)</td><td>JDK proxy for that bean</td><td>n/a</td></tr></tbody></table></div></div>
<p>Each kind has its own failure mode, and both appear in the simulator below:</p>
<ul>
<li><strong>JDK proxy, injected by concrete class.</strong> The proxy is an <code>OrderOps</code>, not an <code>OrderService</code>. A constructor that asks for <code>OrderService</code> stopped Boot from starting: "The bean 'orderService' could not be injected because it is a JDK dynamic proxy", caused by <code>BeanNotOfRequiredTypeException</code>. This is a big part of why class-based proxies are the convenient default.</li>
<li><strong>CGLIB and <code>final</code>.</strong> A subclass cannot override a final method or extend a final class. A <code>final</code> class with an aspect applied failed at start-up ("Cannot subclass final class"). A <code>final</code> <em>method</em> is worse: start-up succeeds, the method silently runs <em>without advice</em>, and it runs on the proxy object, whose fields were never set.</li>
</ul>
<p>The notes illustrate the proxy with a subclass that calls <code>super</code> (Spring p25). Find what is wrong with that picture:</p>`,
      widget: {
        type: 'codecompare',
        title: 'The notes\' pseudo-proxy (Spring p25)',
        intro: '<p>The notes say Spring "creates" this proxy for <code>UserService</code>, and on the next line warn that internal calls are not advised. Can both be true?</p>',
        lang: 'java',
        buggy:
'public class UserService {\n' +
'    public void getUser() {\n' +
'        System.out.println("Getting user");\n' +
'    }\n' +
'}\n' +
'\n' +
'// Spring creates (conceptually):\n' +
'public class UserServiceProxy extends UserService {\n' +
'    @Override\n' +
'    public void getUser() {\n' +
'        // Aspect logic\n' +
'        super.getUser();\n' +
'    }\n' +
'}\n',
        bugs: [
          { lines: [8, 12], text: '<strong><code>super</code> is the wrong model.</strong> If the proxy called <code>super.getUser()</code>, the method would run on the proxy object itself, so <code>this</code> inside it would be the proxy and a <code>this.audit()</code> call <em>would</em> be advised, contradicting the self-invocation rule. Spring\'s proxy holds a reference to a separate target object and calls <code>target.getUser()</code>. In our runs the advised method body always saw <code>getClass() == OrderService.class</code>: the plain target, not the proxy class.' },
          { lines: [11], text: '<strong>"Aspect logic" hides the important part.</strong> The proxy runs a chain of interceptors, one per advice, in a defined order; <code>@Around</code> advice decides whether, and how often, to proceed. See the order section below.' }
        ],
        fixed:
'// What a Spring CGLIB proxy does, conceptually:\n' +
'class UserService$$SpringCGLIB$$0 extends UserService {\n' +
'    private final UserService target;          // the real bean: a separate object\n' +
'\n' +
'    @Override\n' +
'    public void getUser() {\n' +
'        // run the advice chain: @Around (before proceed), @Before, …\n' +
'        target.getUser();                      // NOT super.getUser()\n' +
'        // … @AfterReturning, @After, @Around (after proceed)\n' +
'    }\n' +
'}\n' +
'// Inside target.getUser(), "this" is the target, so this.audit() skips the proxy.\n',
        fixedNote: '<p>The real classes are generated at run time and differ in detail (method interceptors, not hand-written code), but the delegation to a separate target is what you can observe: see the "body:place@target" events in the simulator\'s recorded runs.</p>'
      }
    },
    {
      id: 'call-path',
      title: 'Follow a call through the proxy',
      html: `
<p>Here is the setup we ran on Spring Boot 4.2.0 for every combination of switches:</p>
<pre><code class="language-java">@Service
class OrderService implements OrderOps {
    private final Inventory inventory;              // constructor-injected
    @Autowired @Lazy private OrderOps self;         // this bean's own proxy (for the fix)

    public String place() {
        this.audit();          // or self.audit(), or nothing
        inventory.reserve();
        return "ok";           // or: throw new IllegalStateException("out of stock")
    }
    public void audit() { … }
}

@Aspect @Component @Order(1) class LoggingAspect { /* @Around @Before @After @AfterReturning @AfterThrowing */ }
@Aspect @Component @Order(2) class MetricsAspect { /* the same five, on execution(* OrderService.*(..)) */ }</code></pre>
<p>Both aspects advise <em>every</em> method of OrderService, including <code>audit()</code>. Watch which calls actually get advice:</p>`,
      widget: {
        type: 'sim', name: 'proxy', title: 'Proxy call path (Spring Boot 4.2.0 recordings)',
        intro: '<p>Load a scenario or set the switches, then Step or Play. The right-hand panel shows the event log recorded from the real run of the same combination.</p>',
        presets: ['basic', 'self', 'selfFix', 'throws', 'order', 'final', 'finalThis', 'finalJdk', 'jdkClass']
      }
    },
    {
      id: 'self-invocation',
      title: 'Self-invocation and final methods',
      html: `
<div class="callout"><span class="callout-title">Worked example: the audit that is never logged</span>
<p>A controller calls <code>orderService.place()</code>, and <code>place()</code> calls <code>this.audit()</code>. Both methods match the pointcut. Recorded events, CGLIB proxy:</p>
<pre><code class="language-bash">Logging.around&gt;place  Logging.before:place  Metrics.around&gt;place  Metrics.before:place
body:place@target  body:audit@target  inventory.reserve
Metrics.afterReturning:place  Metrics.after:place  Metrics.around&lt;place
Logging.afterReturning:place  Logging.after:place  Logging.around&lt;place</code></pre>
<p><code>audit()</code> ran, but no advice ran around it: inside the target, <code>this</code> is the target, so the call never leaves the object. That is <dfn data-g="self-invocation">self-invocation</dfn>, and it is the same reason a <code>this.</code> call to a <code>@Transactional</code> method gets no transaction (lesson 12.10).
With the JDK proxy the events were identical.</p></div>
<p>The Spring reference lists the fixes in order of preference:</p>
<ol>
<li><strong>Refactor</strong> so the call crosses a bean boundary: move <code>audit()</code> into an <code>AuditService</code> and inject it. This is the best fix.</li>
<li><strong>Self-injection</strong>: inject the bean's own proxy (we used <code>@Autowired @Lazy private OrderOps self;</code>) and call <code>self.audit()</code>. The recorded run shows the full advice chain around <code>audit()</code>, nested inside the chain for <code>place()</code>.</li>
<li><strong><code>AopContext.currentProxy()</code></strong> with <code>exposeProxy</code> enabled. The reference calls this "highly discouraged": it ties your code to Spring AOP.</li>
</ol>
<h3>final methods: the silent version of the bug</h3>
<p>Make <code>place()</code> <code>public final</code> and keep the CGLIB proxy. The recorded run: no advice at all for <code>place()</code>, the method body ran with <code>this</code> = the proxy object, and the caller got a <strong><code>NullPointerException</code></strong>. The proxy object was created without running the constructor, so its <code>inventory</code> field is null.
The planned <code>IllegalStateException</code> was never reached. In a variant where <code>place()</code> first calls <code>this.audit()</code>, that call <em>was</em> advised, because here <code>this</code> is the proxy.
With a JDK proxy, the same final method was advised normally: the JDK proxy implements the interface and never overrides your class.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: "it compiled and started, so the annotation works"</span>
<p>None of these fail loudly: self-invocation, <code>final</code> or <code>private</code> methods, and calling a proxied method from <code>@PostConstruct</code> all just skip the advice. When an annotation-driven feature seems to do nothing, first check whether the call actually went through a proxy.</p></aside>`
    },
    {
      id: 'advice',
      title: 'Advice types and their order',
      html: `
<pre><code class="language-java">@Aspect @Component @Order(1)
class LoggingAspect {
    @Pointcut("execution(* com.shop.order.OrderService.*(..))")
    void orderOps() { }

    @Before("orderOps()")         void before(JoinPoint jp) { … }               // before the method
    @AfterReturning(pointcut = "orderOps()", returning = "result")
                                  void ok(JoinPoint jp, Object result) { … }    // only on normal return
    @AfterThrowing(pointcut = "orderOps()", throwing = "ex")
                                  void failed(JoinPoint jp, Exception ex) { … } // only on exception
    @After("orderOps()")          void always(JoinPoint jp) { … }               // like finally
    @Around("orderOps()")
    Object around(ProceedingJoinPoint pjp) throws Throwable {                     // wraps the call
        long t = System.nanoTime();
        try { return pjp.proceed(); }
        finally { log(pjp, System.nanoTime() - t); }
    }
}</code></pre>
<p><strong>Within one aspect</strong>, the reference gives the precedence <code>@Around</code>, <code>@Before</code>, <code>@After</code>, <code>@AfterReturning</code>, <code>@AfterThrowing</code>, and notes that <code>@After</code> effectively runs after <code>@AfterReturning</code>/<code>@AfterThrowing</code>. The recorded order on a normal return was:</p>
<pre><code class="language-bash">around (before proceed) → before → method → afterReturning → after → around (after proceed)</code></pre>
<p>When the method threw, <code>afterThrowing</code> replaced <code>afterReturning</code>, <code>@After</code> still ran, and the exception reached the caller unchanged. Two advice methods of the <em>same</em> type in one aspect have an undefined order; split them into separate aspects if order matters.</p>
<p><strong>Across aspects</strong>, the lower <code>@Order</code> value has the higher precedence: it is the outer layer, first on the way in and last on the way out. With Logging <code>@Order(1)</code> and Metrics <code>@Order(2)</code>, Logging's <code>@Around</code> started first and finished last; swapping the numbers swapped the nesting. Without <code>@Order</code> (or <code>Ordered</code>) the order between aspects is undefined.</p>
<div class="callout"><span class="callout-title">Worked example: <code>@Around</code> is more than "before and after"</span>
<p>The notes describe <code>@Around</code> as advice that "executes before and after" (Spring p22). It decides whether the method runs at all. With a counter bean whose <code>work()</code> returns the number of calls so far:</p>
<ul><li>advice that calls <code>proceed()</code> twice returned <strong>2</strong>: the target ran twice (this is how retry advice works);</li>
<li>advice that never calls <code>proceed()</code> and returns −1 returned <strong>−1</strong>: the target never ran (this is how caching advice skips work).</li></ul>
<p>It can also change the arguments (<code>proceed(newArgs)</code>) and the return value. Use the weakest advice that does the job: <code>@Before</code> cannot forget to call <code>proceed()</code>.</p></div>`
    },
    {
      id: 'pointcuts',
      title: 'Pointcuts: choosing the join points',
      html: `
<p>The main designator is <code>execution</code>: <code>execution(modifiers? return-type declaring-type? name(params) throws?)</code>, where <code>*</code> matches any one element and <code>..</code> any number of parameters or sub-packages.</p>
<pre><code class="language-java">@Pointcut("execution(public * com.shop..*Service.*(..))")   // public methods of *Service classes
void services() { }
@Pointcut("within(com.shop.order..*)")                     // any method in this package tree
void orderPackage() { }
@Pointcut("@annotation(com.shop.Timed)")                    // methods annotated @Timed
void timed() { }
@Pointcut("bean(*Repository)")                              // Spring-only: by bean name
void repositories() { }
@Before("services() &amp;&amp; args(id, ..)")                         // combine, and bind arguments
void check(long id) { … }</code></pre>
<p>Spring AOP supports <code>execution</code>, <code>within</code>, <code>this</code>, <code>target</code>, <code>args</code>, <code>@target</code>, <code>@args</code>, <code>@within</code> and <code>@annotation</code>, plus the Spring-specific <code>bean</code>. AspectJ designators such as <code>call</code>, <code>get</code>, <code>set</code>, <code>handler</code> and <code>cflow</code> need real AspectJ weaving.</p>
<div class="callout"><span class="callout-title">Worked example: the notes' field-access advice (Spring p25–26)</span>
<p>The notes show <code>@Before("get(* com.example..*)")</code> to advise field reads. The reference says such designators make Spring AOP throw <code>IllegalArgumentException</code>. What we observed on Spring 7.1.0 was quieter: the context <strong>started</strong>, nothing was proxied, and the advice never ran.
Only DEBUG logging showed "Pointcut parser rejected expression [get(* *)]: … UnsupportedPointcutPrimitiveException … unsupported pointcut primitive 'get'". Field access needs AspectJ compile-time or load-time weaving.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>The pseudo-proxy that calls <code>super</code></strong> (notes, p25). Proxies delegate to a separate target.</li>
<li><strong>Treating <code>@Around</code> as "before and after"</strong> (p22), and then forgetting to return <code>proceed()</code>'s result, which makes every advised method return <code>null</code>.</li>
<li><strong>Using <code>get</code>/<code>set</code>/<code>call</code> pointcuts</strong> with Spring AOP (p25–26) and trusting a clean start-up.</li>
<li><strong>Describing AOP like ".NET attributes"</strong> (p9). An annotation is only a marker; the proxy and the pointcut make it do something.</li>
<li><strong>Relying on aspect order</strong> without <code>@Order</code>.</li>
<li><strong>Injecting by concrete class</strong> while forcing JDK proxies.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: AspectJ weaving and per-bean proxy types</summary><div>
<p><strong>AspectJ compile-time or load-time weaving</strong> changes the bytecode of your classes instead of wrapping them. There is no proxy, so self-invocation is advised, and fields, constructors and static methods can be join points. The price is a build plugin (compile-time) or a <code>-javaagent</code> (load-time) and a more complex setup. <span class="uncertain">Not executed here.</span></p>
<p><strong>Proxy type per bean (Spring 7).</strong> The reference says the core framework suggests interface-based proxies while Boot may enable class-based ones; since 7.0 a configured default applies to all proxy processors, and <code>@Proxyable(INTERFACES)</code> or <code>@Proxyable(TARGET_CLASS)</code> overrides it for one bean. We ran the <code>INTERFACES</code> case and got a JDK proxy under a class-based default.</p>
<p><strong>Everything annotation-driven is a proxy.</strong> <code>@Transactional</code>, <code>@Async</code>, <code>@Cacheable</code>, <code>@Retryable</code> and method security all add an interceptor to the same kind of proxy, and all inherit the same blind spots (lessons 12.10 and 13.5).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"JDK vs CGLIB proxy?" Interfaces only vs subclass; plain Spring picks JDK when there is an interface, Boot defaults to CGLIB; JDK proxies break injection by concrete class; CGLIB cannot advise final or private methods.</li>
<li>"In what order does advice run?" Lower <code>@Order</code> = outer layer. Within an aspect: around, before, method, afterReturning/afterThrowing, after, around ends.</li>
<li>Senior: "Why does <code>@Transactional</code> sometimes do nothing?" Self-invocation, private or final methods, a bean that Spring does not manage (created with <code>new</code>), a call from <code>@PostConstruct</code>, or the wrong proxy type. Name how you would prove it: log <code>AopUtils.isAopProxy(bean)</code>, or check <code>TransactionSynchronizationManager.isActualTransactionActive()</code> inside the method.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Spring AOP wraps beans in proxies at run time; only method executions on calls that go through the proxy are advised.',
    'JDK proxy = implements interfaces (injecting by concrete class fails); CGLIB = subclass (Boot\'s default; no final classes or methods).',
    'Self-invocation (<code>this.m()</code>) skips advice; refactor into another bean or call through an injected self proxy.',
    'A final method under CGLIB silently loses its advice and runs on the proxy object, whose fields are null.',
    'Order: lower <code>@Order</code> is the outer layer; within an aspect around → before → method → afterReturning/afterThrowing → after.',
    '<code>@Around</code> controls whether and how often the method runs; <code>get</code>/<code>set</code>/<code>call</code> pointcuts need AspectJ weaving.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'A controller calls <code>orderService.place()</code>; <code>place()</code> calls <code>this.audit()</code>. An aspect advises every OrderService method. Which advice runs?',
      choices: ['Advice around <code>place()</code> only', 'Advice around both methods', 'Advice around <code>audit()</code> only', 'None, because the methods call each other'], answer: 0,
      explain: '<p>The controller\'s call goes through the proxy; <code>this.audit()</code> runs inside the target, where <code>this</code> is not the proxy. The recorded events show <code>body:audit@target</code> with no advice around it.</p>' },
    { id: 'q2', type: 'tf', prompt: 'In a Spring Boot 4.2 application with default settings, a bean that implements an interface gets a JDK dynamic proxy.', answer: false,
      explain: '<p>False. Boot defaults to class-based proxies (<code>spring.aop.proxy-target-class=true</code>): we got <code>OrderService$$SpringCGLIB$$0</code>. Plain Spring\'s <code>@EnableAspectJAutoProxy</code> did pick a JDK proxy for the same kind of bean.</p>' },
    { id: 'q3', type: 'scenario', stem: '<p>A team sets <code>spring.aop.proxy-target-class=false</code> to "use lighter proxies". The next start-up fails: "The bean \'orderService\' could not be injected because it is a JDK dynamic proxy".</p>',
      prompt: 'What is the cause, and which fix keeps JDK proxies?',
      choices: ['A consumer injects <code>OrderService</code> by class; inject the <code>OrderOps</code> interface instead', 'JDK proxies need a no-arg constructor; add one', 'The aspect order is undefined; add <code>@Order</code>', 'JDK proxies cannot advise public methods; make them protected'], answer: 0,
      explain: '<p>A JDK proxy implements the interfaces but is not an <code>OrderService</code>, so <code>BeanNotOfRequiredTypeException</code>. Injecting by interface worked in every recorded JDK run.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'Two aspects advise the same method: Logging with <code>@Order(1)</code> and Metrics with <code>@Order(2)</code>, each with <code>@Around</code>. Whose <code>@Around</code> finishes last?',
      choices: ['Logging\'s', 'Metrics\'', 'Whichever was registered first', 'They finish at the same time'], answer: 0,
      explain: '<p>The lower order value is the outer layer: first in, last out. Recorded: <code>Logging.around&gt;</code> was the first event and <code>Logging.around&lt;</code> the last.</p>' },
    { id: 'q5', type: 'fill', prompt: 'Within one aspect, on a normal return, which advice type runs immediately after the method body: <code>@After</code> or <code>@AfterReturning</code>? (Annotation name without @.)',
      answer: 'AfterReturning', accept: ['afterreturning', '@AfterReturning'],
      explain: '<p>Recorded order: method → afterReturning → after → end of around. <code>@After</code> behaves like a <code>finally</code> block and runs after the returning/throwing advice of the same aspect.</p>' },
    { id: 'q6', type: 'scenario', stem: '<p>Boot application, default proxies. <code>OrderService.place()</code> is declared <code>public final</code> and uses an injected <code>inventory</code> field. An aspect advises it.</p>',
      prompt: 'What happens when a controller calls <code>place()</code>?',
      choices: ['No advice runs and the call throws <code>NullPointerException</code>', 'Advice runs normally; final does not matter', 'Start-up fails: cannot proxy a final method', 'Advice runs but the method body is skipped'], answer: 0,
      explain: '<p>A CGLIB subclass cannot override a final method, so the original code runs directly on the proxy object, which was created without the constructor: <code>inventory</code> is null. A final <em>class</em> fails at start-up instead.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'Which pointcut designator does Spring AOP support?',
      choices: ['<code>@annotation(com.shop.Timed)</code>', '<code>get(* com.shop..*)</code>', '<code>call(* *(..))</code>', '<code>handler(IOException)</code>'], answer: 0,
      explain: '<p><code>@annotation</code> is supported. <code>get</code>, <code>call</code> and <code>handler</code> need AspectJ weaving; on 7.1.0 the <code>get</code> pointcut was rejected only at DEBUG level and silently never matched.</p>' },
    { id: 'q8', type: 'tf', prompt: 'An <code>@Around</code> advice may call <code>proceed()</code> more than once, or not at all.', answer: true,
      explain: '<p>True, and both are legal. Proceeding twice made our counter return 2; never proceeding returned the advice\'s own value, −1.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'Which fix for self-invocation does the Spring reference recommend first?',
      choices: ['Refactor so the call goes to another bean', '<code>AopContext.currentProxy()</code>', 'Make the method private', 'Switch to JDK proxies'], answer: 0,
      explain: '<p>Refactoring first, self-injection second, and <code>AopContext.currentProxy()</code> last ("highly discouraged"). JDK proxies have the same self-invocation gap.</p>' },
    { id: 'q10', type: 'scenario', stem: '<p><code>@Cacheable("prices")</code> sits on <code>PriceService.price(id)</code>. The cache never fills. <code>price(id)</code> is only ever called from <code>PriceService.priceAll(ids)</code>, in a loop.</p>',
      prompt: 'What is the most likely cause?',
      choices: ['Self-invocation: <code>priceAll</code> calls <code>this.price()</code>, which bypasses the caching proxy', 'The cache name must match the bean name', '<code>@Cacheable</code> only works on interfaces', 'Caching needs <code>@Order</code>'], answer: 0,
      explain: '<p>Caching is proxy-based advice like any other. Calls from inside the same object never reach the proxy. Move <code>price</code> to another bean, or call it through the proxy.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Join point in Spring AOP?', back: 'Always the execution of a method on a Spring-managed bean, reached through its proxy.' },
    { id: 'f2', front: 'JDK proxy vs CGLIB proxy?', back: 'JDK: implements the bean\'s interfaces (not a subclass). CGLIB: generated subclass that delegates to the target.' },
    { id: 'f3', front: 'Default proxy type: plain Spring vs Boot?', back: 'Plain Spring: JDK if the bean has an interface, else CGLIB. Boot: CGLIB (<code>spring.aop.proxy-target-class=true</code>).' },
    { id: 'f4', front: 'What does CGLIB fail to advise?', back: 'Final classes (start-up fails), final and private methods (silently unadvised), non-visible methods.' },
    { id: 'f5', front: 'Why does <code>this.m()</code> skip advice?', back: 'The proxy delegates to the target; inside the target, <code>this</code> is the target, so the call never passes the proxy.' },
    { id: 'f6', front: 'Self-invocation fixes, in order?', back: 'Refactor into another bean; inject a self reference (proxy); <code>AopContext.currentProxy()</code> (discouraged).' },
    { id: 'f7', front: 'Advice order within one aspect (normal return)?', back: 'around (before proceed) → before → method → afterReturning → after → around (after proceed).' },
    { id: 'f8', front: 'Advice order across aspects?', back: 'Lower <code>@Order</code> = higher precedence = outer layer: first in, last out. No order = undefined.' },
    { id: 'f9', front: 'Designators Spring AOP supports?', back: 'execution, within, this, target, args, @target, @args, @within, @annotation, plus bean().' },
    { id: 'f10', front: 'Boot 4 AOP starter?', back: '<code>spring-boot-starter-aspectj</code> (renamed from spring-boot-starter-aop).' },
    { id: 'f11', front: 'What can <code>@Around</code> do that <code>@Before</code> cannot?', back: 'Skip the method, call it several times, change arguments and replace the return value or exception.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Write a timing aspect.</strong> Create an annotation <code>@Timed</code> and an aspect that logs how long each annotated method takes, including when it throws. Make sure the method\'s return value is not lost.</p>',
      hint: '<p>Use <code>@Around("@annotation(timed)")</code> with a <code>Timed timed</code> parameter, and <code>try/finally</code> around <code>proceed()</code>.</p>',
      solution: '<pre><code class="language-java">@Retention(RetentionPolicy.RUNTIME)\n@Target(ElementType.METHOD)\n@interface Timed { }\n\n@Aspect @Component\nclass TimingAspect {\n    private static final Logger log = LoggerFactory.getLogger(TimingAspect.class);\n\n    @Around("@annotation(timed)")\n    Object time(ProceedingJoinPoint pjp, Timed timed) throws Throwable {\n        long start = System.nanoTime();\n        try {\n            return pjp.proceed();                       // return the real result\n        } finally {\n            log.info("{} took {} µs", pjp.getSignature().toShortString(),\n                     (System.nanoTime() - start) / 1_000);\n        }\n    }\n}</code></pre><p>Remember the limits: it times only calls that come through the proxy. We ran this aspect on Boot 4.2.0: calls to <code>generate()</code> and to a throwing method were both logged ("ReportService.generate() took … µs"), the exception still reached the caller, and <code>run()</code> calling <code>this.generate()</code> logged nothing for the inner call. A variant whose <code>@Around</code> method was declared <code>void</code> made the advised method return <code>null</code>.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Find the bypass.</strong> Each snippet has an aspect matching <code>ReportService.*(..)</code> in a Boot app with default settings. Say whether <code>generate()</code> is advised when the caller calls it, and why.</p><ol><li><code>public void generate()</code>, called from another bean.</li><li><code>public final void generate()</code>, called from another bean.</li><li><code>public void run() { generate(); }</code>, where another bean calls <code>run()</code>.</li><li>The same as 3, but <code>run()</code> calls <code>self.generate()</code> on an injected <code>@Lazy</code> self reference.</li></ol>',
      solution: '<ol><li>Advised: the call crosses the proxy.</li><li>Not advised: CGLIB cannot override a final method; the body also runs on the proxy object, so injected fields are null.</li><li><code>run()</code> is advised, <code>generate()</code> is not: self-invocation.</li><li>Both are advised: the inner call goes back through the proxy, and the recorded run shows <code>generate</code>\'s advice nested inside <code>run</code>\'s.</li></ol><p>Cases 1–4 correspond to the simulator\'s <em>basic</em>, <em>final</em>, <em>self</em> and <em>selfFix</em> scenarios.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Spring_29Dec25.pdf', pages: '9, 21–26', note: 'AOP terminology, advice types, pointcut syntax, limitations, pseudo-proxy, AspectJ field access; corrected' },
    { kind: 'web', title: 'Spring Framework Reference: Proxying Mechanisms', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/aop/proxying.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'Spring Framework Reference: Declaring a Pointcut', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/aop/ataspectj/pointcuts.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'Spring Framework Reference: Declaring Advice (ordering, @Around)', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/aop/ataspectj/advice.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'Spring Boot Reference: Aspect-Oriented Programming', publisher: 'Spring', url: 'https://docs.spring.io/spring-boot/reference/features/aop.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Boot 4.0 Migration Guide (spring-boot-starter-aspectj)', publisher: 'spring-projects (GitHub wiki)', url: 'https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework 7.0 Release Notes (global proxy default, @Proxyable)', publisher: 'spring-projects (GitHub wiki)', url: 'https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-7.0-Release-Notes', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: '96 call-path combinations (CGLIB/JDK proxy, injection by interface/class, normal/final method, no internal call/this/self, two aspect orders, return/throw) on Spring Boot 4.2.0 with spring-aop 7.1.0 and AspectJ weaver 1.9.27, plus plain-Spring proxy selection, @Proxyable, final class, get() pointcut and @Around proceed experiments, Temurin 25.0.5.1, 2026-12-15. The Boot failure report for JDK proxy + class injection was captured from the same project.' }
  ]
});
