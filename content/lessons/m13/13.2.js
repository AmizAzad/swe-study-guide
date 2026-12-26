/* Lesson 13.2 — Configuration: @Configuration/@Bean, component scan, profiles, @Conditional, properties,
   @ConfigurationProperties, SpEL.
   Facts: Spring Framework 7.1 reference (Java-based configuration, Environment abstraction, composing configuration
   classes / @Conditional, SpEL), Spring Boot 4.2 reference (externalized configuration, developing auto-configuration),
   Spring Framework 7.0 release notes, spring-boot-autoconfigure 4.2.0 bytecode.
   Every behaviour below was produced on Spring Framework 7.1.0 / Spring Boot 4.2.0, Temurin 25.0.5.1 (2026-12-15). */
LP.registerLesson({
  id: '13.2',
  title: 'Configuration: @Configuration, profiles, conditions and properties',
  objectives: [
    'Choose between <code>@Component</code> scanning and <code>@Bean</code> methods.',
    'Predict how many instances a <code>@Bean</code> method call creates in full vs lite configuration mode.',
    'Use <code>\${…}</code> placeholders and <code>#{…}</code> SpEL correctly, including list and map values.',
    'Bind grouped settings into a validated <code>@ConfigurationProperties</code> record.',
    'Switch beans on and off with profiles, <code>@Conditional</code> and Boot\'s <code>@ConditionalOn…</code> annotations.'
  ],
  sections: [
    {
      id: 'register',
      title: 'Two ways to register a bean',
      html: `
<p>Lesson 13.1 assumed the container already knew about <code>Car</code> and the engines. There are two everyday ways to tell it:</p>
<pre><code class="language-java">@Component                       // 1. annotate your own class; component scanning finds it
class GasEngine implements Engine { }

@Configuration
class TimeConfig {               // 2. a factory method, for classes you cannot annotate
    @Bean
    Clock clock() { return Clock.systemUTC(); }
}</code></pre>
<p><dfn data-g="component-scan">Component scanning</dfn> looks for <code>@Component</code> and its specialisations (<code>@Service</code>, <code>@Repository</code>, <code>@Controller</code>, <code>@Configuration</code>) in a package and everything below it.
<code>@SpringBootApplication</code> combines <code>@SpringBootConfiguration</code>, <code>@EnableAutoConfiguration</code> and <code>@ComponentScan</code>, so in Boot the scan starts at the package of your main class (the notes get this right on p18). A class outside that package tree is silently not found.</p>
<p><code>@Bean</code> methods are for third-party classes (a <code>Clock</code>, an HTTP client, a <code>DataSource</code>) or when creating the object needs code. The method name becomes the bean name.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: XML switches</span>
<p>The notes enable annotations with <code>&lt;context:annotation-config/&gt;</code> and <code>&lt;context:component-scan base-package="…"/&gt;</code> (Spring p11–12). Java configuration replaces both with <code>@ComponentScan</code> on a <code>@Configuration</code> class, and Boot with <code>@SpringBootApplication</code>.
(The notes' example also passes a misspelled <code>JavaCofiguration.class</code> to the context instead of the <code>AppConfig</code> it just defined.)</p></aside>`
    },
    {
      id: 'full-lite',
      title: 'Full vs lite mode: what a @Bean method call returns',
      html: `
<p>Inside a configuration class, one <code>@Bean</code> method often needs another bean. The tempting way is to call the method. Whether that is safe depends on the <dfn data-g="configuration-mode">configuration mode</dfn>:</p>
<ul>
<li><strong>Full mode</strong> (<code>@Configuration</code>, the default <code>proxyBeanMethods = true</code>): Spring generates a CGLIB subclass of your configuration class. A call to <code>clock()</code> is intercepted and returns the container's singleton.</li>
<li><strong>Lite mode</strong> (<code>@Configuration(proxyBeanMethods = false)</code>, or <code>@Bean</code> methods in a plain <code>@Component</code>): no subclass. <code>clock()</code> is an ordinary Java call and runs the method body again.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: how many Clocks?</span>
<pre><code class="language-java">@Configuration(proxyBeanMethods = false)          // or true, or @Component
class AppConfig {
    @Bean Clock clock()     { return new Clock(); }
    @Bean Billing billing() { return new Billing(clock()); }
    @Bean Audit audit()     { return new Audit(clock()); }
}</code></pre>
<div class="table-scroll"><table><thead><tr><th scope="col">Variant</th><th scope="col">Runtime class of the config</th><th scope="col">Clocks created</th><th scope="col">billing.clock == audit.clock</th></tr></thead>
<tbody><tr><td><code>@Configuration</code> (full)</td><td><code>AppConfig$$SpringCGLIB$$0</code></td><td>1</td><td>true</td></tr>
<tr><td><code>proxyBeanMethods = false</code> (lite)</td><td><code>AppConfig</code></td><td><strong>3</strong></td><td>false</td></tr>
<tr><td><code>@Component</code> with <code>@Bean</code>s (lite)</td><td><code>AppConfig</code></td><td><strong>3</strong></td><td>false</td></tr>
<tr><td>lite, dependencies as parameters</td><td><code>AppConfig</code></td><td>1</td><td>true</td></tr></tbody></table></div>
<p>In lite mode, the container's Clock, Billing's Clock and Audit's Clock were three different objects. The fix that works in every mode is to ask for the dependency as a parameter:</p>
<pre><code class="language-java">@Bean Billing billing(Clock clock) { return new Billing(clock); }</code></pre></div>
<p>Why would anyone choose lite mode? It skips generating a subclass at start-up. Spring Boot's own <code>@AutoConfiguration</code> annotation is meta-annotated with <code>@Configuration(proxyBeanMethods = false)</code> (we read it from the 4.2.0 jar, and the auto-configurations we checked report <code>proxyBeanMethods=false</code>), so Boot's configurations always use parameters.
Adopt the same habit, and the mode stops mattering.</p>`
    },
    {
      id: 'properties',
      title: 'Properties: placeholders, SpEL and typed binding',
      html: `
<p>Configuration values live outside the code, in <code>application.properties</code>, environment variables or command-line arguments. Spring merges them into one <code>Environment</code>. There are two syntaxes for reading them, and they do different things:</p>
<ul>
<li><code>\${app.timeout:3000}</code> is a <dfn data-g="property-placeholder">property placeholder</dfn>: look up a key, with an optional default after the colon.</li>
<li><code>#{…}</code> is <dfn data-g="spel">SpEL</dfn>, the Spring Expression Language. It evaluates an expression against objects at run time: arithmetic, method calls, collection literals, bean references.</li>
</ul>
<p>Placeholders are resolved first, so they can feed SpEL. Observed with <code>app.n=21</code>:</p>
<pre><code class="language-java">@Value("#{2 * \${app.n}}")              int doubled;   // 42
@Value("#{T(java.lang.Math).sqrt(25)}") double root;   // 5.0
@Value("\${app.n} + 1")                 String text;   // "21 + 1": no #{ }, so no arithmetic</code></pre>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (notes, Spring p9): "SpEL receives input and displays output between the user and the application"</span>
<p>SpEL has nothing to do with user input or output. The reference describes it as a language for querying and manipulating an object graph at run time. It powers <code>@Value</code>, security expressions such as <code>hasRole('ADMIN')</code> and cache keys.</p></aside>
<h3>Lists and maps</h3>
<p>With <code>app.servers=a,b,c</code>, <code>@Value("\${app.servers}") List&lt;String&gt;</code> behaved differently in plain Spring and in Boot:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Setup</th><th scope="col"><code>List&lt;String&gt;</code></th><th scope="col"><code>String[]</code></th></tr></thead>
<tbody><tr><td>Plain Spring 7.1, no conversion service</td><td><strong>1 element</strong>: <code>"a,b,c"</code></td><td>3 elements</td></tr>
<tr><td>Plain Spring with <code>DefaultConversionService</code></td><td>3 elements</td><td>3 elements</td></tr>
<tr><td>Spring Boot 4.2 (installs a conversion service)</td><td>3 elements</td><td>3 elements</td></tr></tbody></table></div>
<p>The notes' map example <code>@Value("#{\${my.map}}")</code> (Spring p17) works only if the property is written as a SpEL map literal: <code>my.map={k1:'v1',k2:'v2'}</code> gave <code>{k1=v1, k2=v2}</code>. Written as <code>k1=v1,k2=v2</code>, start-up failed with <code>SpelParseException … EL1041E: After parsing a valid expression, there is still more data in the expression: 'comma(,)'</code>.</p>
<h3>Typed configuration: @ConfigurationProperties</h3>
<p>For a group of related settings, Spring Boot binds them into one typed object. A record is the neatest form:</p>
<div class="callout"><span class="callout-title">Worked example: payment settings as a validated record</span>
<pre><code class="language-java">@ConfigurationProperties("payment")
@Validated
record PaymentProps(@NotNull Duration timeout,
                    @NotNull URI url,
                    @DefaultValue("3") @Min(1) int retries,
                    Duration readTimeout) { }

@SpringBootApplication
@ConfigurationPropertiesScan      // or @EnableConfigurationProperties(PaymentProps.class)
class App { }</code></pre>
<pre><code class="language-properties">payment.timeout=5s
payment.url=https://pay.example.com/v1</code></pre>
<ul>
<li>Default run: <code>PaymentProps[timeout=PT5S, url=https://pay.example.com/v1, retries=3, readTimeout=null]</code>. "5s" became a <code>Duration</code>, the URL a <code>URI</code>, and <code>retries</code> took its default.</li>
<li><code>--payment.read-timeout=250ms</code> → <code>readTimeout=PT0.25S</code>. Kebab case in the file maps to the camelCase component.</li>
<li>Environment variable <code>PAYMENT_READTIMEOUT=7s</code> → <code>PT7S</code> (dots become underscores, dashes are dropped, upper case).</li>
<li><code>--payment.url= --payment.retries=0</code> → the application refused to start: "Binding to target … PaymentProps failed: Property: payment.url … Reason: must not be null; Property: payment.retries … Reason: must be greater than or equal to 1".</li>
</ul>
<p>Validation needs <code>spring-boot-starter-validation</code> (Hibernate Validator) on the classpath. A bare number for a <code>Duration</code> means milliseconds unless you add <code>@DurationUnit</code>.</p></div>
<div class="table-scroll"><table><thead><tr><th scope="col"></th><th scope="col"><code>@ConfigurationProperties</code></th><th scope="col"><code>@Value</code></th></tr></thead>
<tbody><tr><td>Relaxed binding (kebab, camel, env vars)</td><td>Yes</td><td>Limited</td></tr>
<tr><td>Validation, IDE metadata</td><td>Yes</td><td>No</td></tr>
<tr><td>SpEL</td><td>No</td><td>Yes</td></tr>
<tr><td>Good for</td><td>a group of related settings</td><td>a one-off value or an expression</td></tr></tbody></table></div>
<p>When the same key is set in several places, the more specific source wins: in our run, <code>--app.name=from-command-line</code> beat <code>app.name</code> in <code>application.properties</code>. The full precedence list is in lesson 14.1.</p>`
    },
    {
      id: 'profiles',
      title: 'Profiles and conditions: beans that may or may not exist',
      html: `
<p>Sometimes a bean should exist only in some environments (an in-memory store in development) or only when something is true (a library is on the classpath, a property is set).</p>
<h3>Profiles</h3>
<p>A <dfn data-g="spring-profile">profile</dfn> is a named switch. Beans annotated with <code>@Profile</code> are registered only when the expression matches the active profiles (set with <code>spring.profiles.active</code>, or <code>setActiveProfiles</code> in plain Spring). Expressions support <code>!</code>, <code>&amp;</code> and <code>|</code>; mixing <code>&amp;</code> and <code>|</code> requires parentheses. A list such as <code>@Profile({"dev", "test"})</code> means "any of these".</p>
<div class="callout"><span class="callout-title">Worked example: which stores get registered?</span>
<div class="table-scroll"><table><thead><tr><th scope="col">Active profiles</th><th scope="col"><code>"dev"</code></th><th scope="col"><code>"!prod"</code></th><th scope="col"><code>"dev &amp; cloud"</code></th><th scope="col"><code>{"dev","test"}</code></th><th scope="col"><code>"default"</code></th></tr></thead>
<tbody><tr><td>none</td><td></td><td>✓</td><td></td><td></td><td>✓</td></tr>
<tr><td>dev</td><td>✓</td><td>✓</td><td></td><td>✓</td><td></td></tr>
<tr><td>prod</td><td></td><td></td><td></td><td></td><td></td></tr>
<tr><td>dev, cloud</td><td>✓</td><td>✓</td><td>✓</td><td>✓</td><td></td></tr>
<tr><td>test</td><td></td><td>✓</td><td></td><td>✓</td><td></td></tr></tbody></table></div>
<p>Observed on Spring Framework 7.1.0. Note the last column: the profile named <code>default</code> is active only while no other profile is.</p></div>
<h3>@Conditional</h3>
<p><code>@Profile</code> is itself built on a more general mechanism. <code>@Conditional(SomeCondition.class)</code> asks a <code>Condition</code> object whether the bean should be registered; its <code>matches</code> method can look at the environment, the class loader and the bean registry.</p>
<pre><code class="language-java">class FastModeCondition implements Condition {
    public boolean matches(ConditionContext ctx, AnnotatedTypeMetadata md) {
        return "true".equals(ctx.getEnvironment().getProperty("feature.fast"));
    }
}
@Component @Conditional(FastModeCondition.class)
class FastCache { }          // registered with feature.fast=true, absent with false (both observed)</code></pre>
<p>Spring Boot ships ready-made <dfn data-g="conditional-bean">conditions</dfn>: <code>@ConditionalOnClass</code>, <code>@ConditionalOnBean</code>/<code>@ConditionalOnMissingBean</code>, <code>@ConditionalOnProperty</code>, <code>@ConditionalOnResource</code>, web-application conditions and <code>@ConditionalOnExpression</code>. Auto-configuration is built from them (lesson 14.1).</p>
<pre><code class="language-java">@Component @ConditionalOnProperty(name = "payment.provider", havingValue = "stripe")
class StripeGateway implements PaymentGateway { … }

@Bean @ConditionalOnMissingBean(PaymentGateway.class)
PaymentGateway logOnlyGateway() { return () -&gt; "log-only"; }</code></pre>
<p>Without the property we got the <code>log-only</code> gateway; with <code>--payment.provider=stripe</code>, <code>stripe</code>. The Boot reference recommends <code>@ConditionalOnBean</code>/<code>@ConditionalOnMissingBean</code> only on auto-configuration classes, because only those are guaranteed to be evaluated after all user bean definitions are known.</p>`
    },
    {
      id: 'traps',
      title: 'Spot the bugs: configuration traps',
      html: `
<p>This configuration combines four traps from the notes and from the cases above. It belongs to a plain Spring module (no Boot), and the properties come from a <code>@PropertySource</code> file. Find all four before revealing them; each was confirmed by running or compiling it.</p>`,
      widget: {
        type: 'codecompare',
        title: 'Configuration traps (plain Spring Framework 7.1)',
        intro: '<p>Look at how the beans get their Clock, how the list and the map are read, and the characters inside the annotations.</p>',
        lang: 'java',
        buggy:
'@Configuration(proxyBeanMethods = false)\n' +
'class AppConfig {\n' +
'    @Bean Clock clock()     { return new Clock(); }\n' +
'    @Bean Billing billing() { return new Billing(clock()); }\n' +
'    @Bean Audit audit()     { return new Audit(clock()); }\n' +
'}\n' +
'\n' +
'// servers.properties, loaded with @PropertySource:\n' +
'//   app.servers=a,b,c\n' +
'//   my.map=k1=v1,k2=v2\n' +
'class ServerList {\n' +
'    @Value("${app.servers}") List<String> servers;\n' +
'    @Value("#{${my.map}}") Map<String, String> map;\n' +
'    @Value(\u201c${app.name}\u201d) String name;\n' +
'}\n',
        bugs: [
          { lines: [1, 4, 5], text: '<strong>Lite mode, called like full mode.</strong> With <code>proxyBeanMethods = false</code>, each <code>clock()</code> call runs the method again: we counted <strong>3</strong> Clock instances, and Billing and Audit did not share one. Take <code>Clock clock</code> as a method parameter.' },
          { lines: [9, 12], text: '<strong>CSV into a List in plain Spring.</strong> Without a conversion service, the list had <strong>one</strong> element, <code>"a,b,c"</code>. Use <code>String[]</code>, register a <code>DefaultConversionService</code>, or rely on Boot, which installs one (3 elements).' },
          { lines: [10, 13], text: '<strong>Not a SpEL map.</strong> <code>#{${my.map}}</code> evaluates the property value as SpEL. <code>k1=v1,k2=v2</code> failed at start-up with <code>SpelParseException</code> (EL1041E). Write the value as a map literal: <code>{k1:\'v1\',k2:\'v2\'}</code>.' },
          { lines: [14], text: '<strong>Curly quotes</strong> (from a word processor, as in the notes on Spring p13 and p18). javac stops with <code>illegal character: \'\\u201c\'</code>. Use straight double quotes.' }
        ],
        fixed:
'@Configuration(proxyBeanMethods = false)\n' +
'class AppConfig {\n' +
'    @Bean Clock clock()                { return new Clock(); }\n' +
'    @Bean Billing billing(Clock clock) { return new Billing(clock); }   // parameter, not a call\n' +
'    @Bean Audit audit(Clock clock)     { return new Audit(clock); }\n' +
'}\n' +
'\n' +
'// servers.properties:\n' +
'//   app.servers=a,b,c\n' +
'//   my.map={k1:\'v1\',k2:\'v2\'}        <- a SpEL map literal\n' +
'class ServerList {\n' +
'    @Value("${app.servers}") String[] servers;          // or List<String> with a ConversionService\n' +
'    @Value("#{${my.map}}") Map<String, String> map;\n' +
'    @Value("${app.name}") String name;                  // straight quotes\n' +
'}\n',
        fixedNote: '<p>Checked on Spring Framework 7.1.0: one Clock shared by both beans, a 3-element array, the map <code>{k1=v1, k2=v2}</code>, and the class compiles. In a Boot application, prefer a <code>@ConfigurationProperties</code> record for these values.</p>'
      }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, collected',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Calling <code>@Bean</code> methods in lite mode</strong> (or in a <code>@Component</code>) and expecting a shared singleton.</li>
<li><strong>Assuming <code>@Value</code> splits CSV into a <code>List</code></strong> everywhere (notes, Spring p17). True in Boot, false in plain Spring without a conversion service.</li>
<li><strong>Using <code>#{\${…}}</code> on a value that is not a SpEL literal.</strong></li>
<li><strong>Dozens of <code>@Value</code> fields</strong> for one feature, instead of one validated <code>@ConfigurationProperties</code> record.</li>
<li><strong>Mixing <code>&amp;</code> and <code>|</code> in a profile expression</strong> without parentheses.</li>
<li><strong><code>@ConditionalOnMissingBean</code> in your own configuration classes</strong>, where the result depends on the order in which definitions are registered.</li>
<li><strong>Putting the main class in a sub-package</strong>, so component scanning misses sibling packages.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: SpEL limits and programmatic registration</summary><div>
<p><strong>SpEL is powerful, so it is fenced in.</strong> Spring Framework 7.0.8 added a default limit of 10,000 operations per expression evaluation, which protects against runaway expressions. Never evaluate SpEL built from user input: <code>T(…)</code> can call arbitrary static methods.</p>
<p><strong><code>BeanRegistrar</code> (Framework 7).</strong> For registering beans with plain code (loops, conditions computed at run time), Framework 7 adds a <code>BeanRegistrar</code> contract, an alternative to writing a <code>BeanDefinitionRegistryPostProcessor</code>. <span class="uncertain">We did not run it; see the 7.0 release notes before relying on details.</span></p>
<p><strong>Where values come from.</strong> In plain Spring, <code>StandardEnvironment</code> holds JVM system properties (higher priority) and OS environment variables; files are added with <code>@PropertySource</code>. Boot adds <code>application.properties</code>/YAML, profile-specific files, command-line arguments and more, in a documented order.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"What does <code>proxyBeanMethods = false</code> change, and why does Boot use it?" Calls between <code>@Bean</code> methods are no longer intercepted, so each call creates a new object; in return, no CGLIB subclass of the configuration class is generated. Boot passes dependencies as method parameters, so it loses nothing.</li>
<li>"<code>\${…}</code> vs <code>#{…}</code>?" Placeholder lookup vs expression evaluation; placeholders are resolved first and can be used inside SpEL.</li>
<li>Scenario: "A list property works in the service's Boot tests but arrives as one element in a plain-Spring batch module." The plain context has no conversion service.</li></ul></aside>`
    }
  ],
  takeaways: [
    '<code>@Component</code> + scanning for your classes; <code>@Bean</code> methods for third-party objects or construction logic.',
    'Full mode (<code>@Configuration</code>) intercepts <code>@Bean</code> calls; lite mode does not, so pass dependencies as method parameters.',
    '<code>\${key:default}</code> looks up a property; <code>#{…}</code> evaluates SpEL; placeholders resolve first.',
    'CSV → <code>List</code> needs a conversion service (Boot has one); <code>#{\${map}}</code> needs a SpEL map literal.',
    'Group settings in a <code>@ConfigurationProperties</code> record with <code>@Validated</code>; it gets relaxed binding and type conversion.',
    '<code>@Profile</code> is a <code>@Conditional</code>; Boot\'s <code>@ConditionalOn…</code> annotations drive auto-configuration.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: '<code>@Configuration(proxyBeanMethods = false)</code> declares <code>clock()</code>, and <code>billing()</code> and <code>audit()</code> each call <code>clock()</code>. How many Clock objects exist after start-up?',
      choices: ['3', '1', '2', 'It fails to start'], answer: 0,
      explain: '<p>Lite mode: each call runs the method body. One Clock for the bean itself, plus one per call. We counted 3. In full mode, or with <code>Clock clock</code> parameters, it is 1.</p>' },
    { id: 'q2', type: 'tf', prompt: 'A class annotated <code>@Component</code> that contains <code>@Bean</code> methods behaves like full-mode <code>@Configuration</code>.', answer: false,
      explain: '<p>False. <code>@Bean</code> methods in a <code>@Component</code> are lite mode: no CGLIB subclass, so method calls are plain Java calls (3 Clocks in our run).</p>' },
    { id: 'q3', type: 'mcq', prompt: 'With <code>app.n=21</code>, what does <code>@Value("#{2 * ${app.n}}") int x</code> inject?',
      choices: ['42', '21', '"2 * 21"', 'Start-up fails: SpEL cannot read properties'], answer: 0,
      explain: '<p>The placeholder resolves first to 21, then SpEL evaluates <code>2 * 21</code>. Without <code>#{ }</code>, <code>"${app.n} + 1"</code> stays the text "21 + 1".</p>' },
    { id: 'q4', type: 'scenario', stem: '<p>A batch job runs on plain Spring Framework 7.1 (no Boot). It reads <code>@Value("${app.servers}") List&lt;String&gt; servers</code> with <code>app.servers=a,b,c</code>. The same code works in the team\'s Boot service.</p>',
      prompt: 'What does the batch job get, and what is the simplest fix?',
      choices: ['One element <code>"a,b,c"</code>; use <code>String[]</code> or register a <code>DefaultConversionService</code>', 'Three elements; nothing to fix', 'An empty list; add <code>@PropertySource</code>', '<code>ConversionFailedException</code> at start-up; switch to YAML'], answer: 0,
      explain: '<p>Observed: plain Spring without a conversion service gave a 1-element list; <code>String[]</code> split into 3; with <code>DefaultConversionService</code> the list had 3. Boot installs a conversion service, which is why the service worked.</p>' },
    { id: 'q5', type: 'fill', prompt: 'A <code>@ConfigurationProperties</code> record has a <code>Duration readTimeout</code> component under prefix <code>payment</code>. What environment variable name sets it?',
      answer: 'PAYMENT_READTIMEOUT', accept: ['payment_readtimeout'],
      explain: '<p>Take the canonical name <code>payment.read-timeout</code>, replace dots with underscores, drop the dashes and upper-case it. <code>PAYMENT_READTIMEOUT=7s</code> gave <code>PT7S</code> in our run.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'Active profiles are <code>dev</code> and <code>cloud</code>. Which bean is <strong>not</strong> registered?',
      choices: ['<code>@Profile("default")</code>', '<code>@Profile("!prod")</code>', '<code>@Profile("dev &amp; cloud")</code>', '<code>@Profile({"dev", "test"})</code>'], answer: 0,
      explain: '<p>The <code>default</code> profile applies only while no profile is active. The other three matched in our run.</p>' },
    { id: 'q7', type: 'tf', prompt: '<code>@Value("#{${my.map}}")</code> works with <code>my.map=k1=v1,k2=v2</code>.', answer: false,
      explain: '<p>False. The value is parsed as SpEL, and start-up failed with <code>SpelParseException</code> (EL1041E). It must be a map literal: <code>{k1:\'v1\',k2:\'v2\'}</code>.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'A <code>@Validated</code> <code>@ConfigurationProperties</code> record has <code>@NotNull URI url</code>, and the property is missing. What happens?',
      choices: ['The application fails to start with "Binding to target … failed … Reason: must not be null"', 'The bean is created with <code>url = null</code> and fails later', 'Spring uses an empty URI', 'A warning is logged and start-up continues'], answer: 0,
      explain: '<p>Validation runs during binding, so the error appears at start-up with the property name and the reason, which is exactly where you want it.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'Why does Spring Boot\'s auto-configuration use <code>proxyBeanMethods = false</code>?',
      choices: ['It avoids generating a CGLIB subclass; dependencies are passed as <code>@Bean</code> method parameters instead', 'It makes every bean a prototype', 'It disables AOP for auto-configured beans', 'It is required for <code>@ConditionalOnProperty</code> to work'], answer: 0,
      explain: '<p><code>@AutoConfiguration</code> is meta-annotated with <code>@Configuration(proxyBeanMethods = false)</code>. No subclass is needed when no <code>@Bean</code> method calls another.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: '<code>@Component</code> vs <code>@Bean</code>?', back: 'Annotate your own class and let scanning find it, vs a factory method for classes you cannot annotate or that need construction code.' },
    { id: 'f2', front: 'Full vs lite configuration mode?', back: 'Full (<code>@Configuration</code>): CGLIB subclass, <code>@Bean</code> calls return the singleton. Lite (<code>proxyBeanMethods=false</code> or <code>@Component</code>): plain calls, new objects.' },
    { id: 'f3', front: 'Safe way for one <code>@Bean</code> to use another?', back: 'Declare it as a method parameter: <code>@Bean Billing billing(Clock clock)</code>.' },
    { id: 'f4', front: '<code>${…}</code> vs <code>#{…}</code>?', back: 'Property placeholder (with <code>:default</code>) vs SpEL expression; placeholders are resolved first.' },
    { id: 'f5', front: 'CSV → <code>List&lt;String&gt;</code> via <code>@Value</code>?', back: 'Needs a ConversionService (Boot installs one). Plain Spring without one gives a single element.' },
    { id: 'f6', front: '<code>@ConfigurationProperties</code> vs <code>@Value</code>?', back: 'Typed, relaxed, validated group binding vs a single value that can use SpEL.' },
    { id: 'f7', front: 'Relaxed binding for env vars?', back: 'Dots → underscores, remove dashes, upper case: <code>payment.read-timeout</code> → <code>PAYMENT_READTIMEOUT</code>.' },
    { id: 'f8', front: 'Profile expression operators?', back: '<code>!</code>, <code>&amp;</code>, <code>|</code>; parentheses are required when mixing <code>&amp;</code> and <code>|</code>. A list means any.' },
    { id: 'f9', front: 'When is the <code>default</code> profile active?', back: 'Only when no other profile is active.' },
    { id: 'f10', front: 'How is <code>@Profile</code> implemented?', back: 'As a <code>@Conditional</code> whose Condition checks the active profiles.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>From <code>@Value</code> sprawl to a record.</strong> A <code>MailService</code> has <code>@Value("${mail.host}") String host;</code>, <code>@Value("${mail.port:25}") int port;</code>, <code>@Value("${mail.timeout-ms:5000}") long timeoutMs;</code> and <code>@Value("${mail.from}") String from;</code>. Replace them with a validated <code>@ConfigurationProperties</code> record and show the properties.</p>',
      hint: '<p>Use <code>Duration</code> for the timeout, <code>@DefaultValue</code> for defaults, and constraint annotations for required values.</p>',
      solution: '<pre><code class="language-java">@ConfigurationProperties("mail")\n@Validated\nrecord MailProps(@NotBlank String host,\n                 @DefaultValue("25") @Min(1) @Max(65535) int port,\n                 @DefaultValue("5s") Duration timeout,\n                 @NotBlank @Email String from) { }\n\n@Service\nclass MailService {\n    private final MailProps props;\n    MailService(MailProps props) { this.props = props; }\n}</code></pre><pre><code class="language-properties">mail.host=smtp.example.com\nmail.from=noreply@example.com\nmail.timeout=2s</code></pre><p>Enable it with <code>@ConfigurationPropertiesScan</code>. A missing host now stops start-up with a clear message, and <code>MAIL_TIMEOUT=3s</code> works as an environment variable.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Choose the switch.</strong> For each requirement, pick <code>@Profile</code>, a Boot <code>@ConditionalOn…</code> annotation or a custom <code>@Conditional</code>: (a) an in-memory store for local development only; (b) a Redis cache only when Redis client classes are on the classpath; (c) a Stripe gateway only when <code>payment.provider=stripe</code>; (d) a feature that needs two properties and a system check combined.</p>',
      solution: '<p>(a) <code>@Profile("dev")</code>. (b) <code>@ConditionalOnClass</code> (in an auto-configuration style class). (c) <code>@ConditionalOnProperty(name = "payment.provider", havingValue = "stripe")</code>, which we ran. (d) a custom <code>Condition</code> with <code>@Conditional</code>, because its <code>matches</code> method can combine any checks.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Spring_29Dec25.pdf', pages: '9, 11–18', note: 'SpEL description, annotation-config/component-scan, @Value and SpEL examples, @SpringBootApplication; corrected' },
    { kind: 'web', title: 'Spring Framework Reference: Java-based Container Configuration, Basic Concepts (full vs lite)', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/beans/java/basic-concepts.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Framework Reference: Environment Abstraction (profiles, PropertySource)', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/beans/environment.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'Spring Framework Reference: Composing Java-based Configurations (@Conditional, @Import)', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/beans/java/composing-configuration-classes.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'Spring Framework Reference: Spring Expression Language (SpEL)', publisher: 'Spring', url: 'https://docs.spring.io/spring-framework/reference/core/expressions.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Boot Reference: Externalized Configuration (type-safe properties, relaxed binding, durations, validation)', publisher: 'Spring', url: 'https://docs.spring.io/spring-boot/reference/features/external-config.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'Spring Boot Reference: Creating Your Own Auto-configuration (condition annotations)', publisher: 'Spring', url: 'https://docs.spring.io/spring-boot/reference/features/developing-auto-configuration.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'Spring Framework 7.0 Release Notes (SpEL operation limit, BeanRegistrar)', publisher: 'spring-projects (GitHub wiki)', url: 'https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-7.0-Release-Notes', retrieved: '2026-12-02' },
    { kind: 'web', title: 'spring-boot-autoconfigure 4.2.0 jar (@AutoConfiguration annotation)', publisher: 'Maven Central', url: 'https://repo1.maven.org/maven2/org/springframework/boot/spring-boot-autoconfigure/4.2.0/', retrieved: '2026-12-15' },
    { kind: 'note', title: 'Verified by running', note: 'Full vs lite instance counts, @Value list/array/SpEL results, the SpEL map error, the curly-quote compile error, profile matrix, custom @Conditional, Boot @ConfigurationProperties binding/validation/relaxed names, @ConditionalOnProperty/@ConditionalOnMissingBean and command-line precedence were run on Spring Framework 7.1.0 / Spring Boot 4.2.0 with Temurin 25.0.5.1, 2026-12-15.' }
  ]
});
