/* Lesson 9.1 — Maven & Gradle: lifecycle, dependency management, scopes, BOMs, version conflicts.
   Facts: maven.apache.org (Build Lifecycle, Dependency Mechanism, Reproducible Builds, Maven Wrapper, release history),
   docs.gradle.org 9.9.3 (build lifecycle, Base plugin, Java Library plugin, graph resolution, platforms, viewing dependencies,
   wrapper), Phase 2 spring-core-boot-testing (Surefire, Mockito, JUnit versions). Retrieved 2026-12-08.
   Every Maven output below came from real builds with Maven 3.9.6 on Temurin 25.0.5.1 (2026-12-08), programs in
   scratchpad verify/g9/9.1. Gradle is not installed: Gradle behaviour is taught from its documentation only. */
(function () {
  /* Dependency graph for the lib-x conflict. state: 'declared' | 'maven' | 'gradle' | 'pinned' */
  function graph(k, state) {
    var x12 = state === 'maven' ? 'chosen' : (state === 'declared' ? 'plain' : 'lost');
    var x15 = state === 'maven' ? 'lost' : (state === 'declared' ? 'plain' : 'chosen');
    function box(x, y, w, label, sub, mode) {
      var dash = mode === 'lost' ? ' stroke-dasharray="6 4"' : '';
      var sw = mode === 'chosen' ? 3.5 : 1.5;
      var s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="40" rx="6" fill="none" stroke="currentColor" stroke-width="' + sw + '"' + dash + '/>' +
        '<text x="' + (x + w / 2) + '" y="' + (y + 18) + '" text-anchor="middle" font-size="13" font-weight="700">' + label + '</text>';
      if (sub) s += '<text x="' + (x + w / 2) + '" y="' + (y + 33) + '" text-anchor="middle" font-size="10">' + sub + '</text>';
      return s;
    }
    function line(x1, y1, x2, y2) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="currentColor" stroke-width="1.5"/>'; }
    var tag = { chosen: 'SELECTED', lost: 'omitted', plain: '' };
    var s = '<svg viewBox="0 0 560 280" width="560" role="img" aria-labelledby="g91t' + k + '"><title id="g91t' + k + '">Dependency graph of app, step ' + (k + 1) + '</title>' +
      box(230, 8, 100, 'app', 'depth 0', 'plain') +
      line(260, 48, 130, 78) + line(300, 48, 420, 78) +
      box(80, 78, 100, 'lib-a 1.0', 'depth 1', 'plain') + box(370, 78, 100, 'lib-b 1.0', 'depth 1', 'plain') +
      line(130, 118, 130, 148) + line(420, 118, 420, 148) +
      box(60, 148, 140, 'lib-x 1.2', 'depth 2 ' + (state === 'pinned' ? '(managed → 1.5)' : tag[x12]), state === 'pinned' ? 'chosen' : x12) +
      box(370, 148, 100, 'lib-c 1.0', 'depth 2', 'plain') +
      line(420, 188, 420, 218) +
      box(350, 218, 140, 'lib-x 1.5', 'depth 3 ' + tag[x15], x15);
    var caption = { declared: 'Two paths reach lib-x', maven: 'Maven: nearest wins → 1.2', gradle: 'Gradle: highest wins → 1.5', pinned: 'Pinned in dependencyManagement → 1.5' }[state];
    s += '<text x="20" y="268" font-size="13" font-weight="700">' + caption + '</text>';
    return s + '</svg>';
  }

LP.registerLesson({
  id: '9.1',
  title: 'Maven & Gradle: lifecycle, dependencies, scopes, BOMs, version conflicts',
  objectives: [
    'Name the Maven default-lifecycle phases, say what <code>mvn verify</code> runs, and map them to Gradle\'s lifecycle tasks.',
    'Choose a Maven scope or Gradle configuration for a dependency, and say which ones leak to consumers.',
    'Predict which version of a library wins a conflict in Maven (nearest wins) and in Gradle (highest wins).',
    'Pin versions with <code>dependencyManagement</code>, a BOM or a Gradle platform, and prove the result with a dependency tree.',
    'Make a build repeatable with wrappers, pinned plugin versions and reproducible-build settings.'
  ],
  sections: [
    {
      id: 'why',
      title: 'What a build tool actually does',
      html: `
<p>A recipe says "flour, eggs, butter" and the shop decides which brand you get. A build file is the same: you write the ingredients you need, and the build tool fetches them, plus everything <em>they</em> need, then compiles, tests and packages your code in a fixed order.</p>
<p>Every library is named by three <dfn data-g="maven-coordinates">coordinates</dfn>: <code>groupId:artifactId:version</code>, for example <code>org.junit:junit-bom:6.1.3</code>. Maven and Gradle download artifacts from a repository (Maven Central by default) and cache them locally (Maven uses <code>~/.m2/repository</code>).
The libraries you list are <em>direct</em> dependencies; the ones they pull in are <dfn data-g="transitive-dependency">transitive dependencies</dfn>. A minimal Spring Boot 4.2 app that lists only <code>spring-boot-starter</code> ended up with 20 jars when we packaged it.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>You do not choose most of the jars on your classpath. The build tool does, using rules you should know: which phases run, which dependencies are visible where, and which version wins when two paths ask for different versions. This lesson covers those three rules.</p></aside>`
    },
    {
      id: 'lifecycle',
      title: 'Phases and tasks: what runs when you type a command',
      html: `
<p><strong>Maven</strong> has three built-in <dfn data-g="build-lifecycle">lifecycles</dfn>: <code>clean</code>, <code>default</code> and <code>site</code>. The default lifecycle is an ordered list of phases. Its main ones are:</p>
<p><code>validate → compile → test → package → verify → install → deploy</code></p>
<p>Asking for a phase runs <strong>every phase before it</strong>, in order. Phases do nothing on their own: <dfn data-g="maven-plugin-goal">plugin goals</dfn> are <em>bound</em> to them. The packaging type (default <code>jar</code>) supplies the standard bindings: <code>compiler:compile</code> on compile, <code>surefire:test</code> on test, <code>jar:jar</code> on package, <code>install:install</code> and <code>deploy:deploy</code> on the last two.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Command</th><th scope="col">What it does</th></tr></thead><tbody>
<tr><td><code>mvn verify</code></td><td>Compiles, runs unit tests, packages, then runs integration-test checks. The Maven docs call it the preferred phase "if you are uncertain".</td></tr>
<tr><td><code>mvn install</code></td><td>Everything in <code>verify</code>, plus copies the jar into your <em>local</em> repository so other projects on your machine can use it.</td></tr>
<tr><td><code>mvn clean deploy</code></td><td>Clean build, then upload to a <em>remote</em> repository (what CI does on release).</td></tr>
</tbody></table></div>
<div class="callout"><span class="callout-title">Worked example: what <code>mvn verify</code> really ran</span>
<p>On a plain jar project with no plugins declared, Maven 3.9.6 printed these goal executions, in this order:</p>
<pre><code class="language-bash">resources:3.3.1:resources   compiler:3.11.0:compile
resources:3.3.1:testResources   compiler:3.11.0:testCompile
surefire:3.2.2:test   jar:3.3.0:jar</code></pre>
<p>Notice the plugin versions. Nobody chose them: they are defaults built into that Maven release. Surefire 3.2.2 is old (the current release is 3.6.1), and a different Maven version would pick different defaults. That is why real projects <strong>pin every plugin version</strong>, usually through a parent POM.</p></div>
<p><strong>Gradle</strong> has no fixed phase list. A build is a graph of <dfn data-g="gradle-task">tasks</dfn> (a directed acyclic graph), and Gradle runs only the task you ask for plus the tasks it depends on.
Each build goes through three stages: <em>initialization</em> (find the projects), <em>configuration</em> (evaluate build scripts and build the task graph) and <em>execution</em> (run the selected tasks).
The Base plugin adds the lifecycle tasks you use day to day: <code>assemble</code> (build the artifacts), <code>check</code> (run verification such as tests) and <code>build</code>, which depends on both. <code>clean</code> deletes the build directory.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">You want to…</th><th scope="col">Maven</th><th scope="col">Gradle</th></tr></thead><tbody>
<tr><td>compile, test and package</td><td><code>mvn verify</code></td><td><code>./gradlew build</code></td></tr>
<tr><td>package without tests</td><td><code>mvn package -DskipTests</code></td><td><code>./gradlew assemble</code></td></tr>
<tr><td>run only tests</td><td><code>mvn test</code></td><td><code>./gradlew test</code></td></tr>
<tr><td>start from scratch</td><td><code>mvn clean verify</code></td><td><code>./gradlew clean build</code></td></tr>
</tbody></table></div>
<p class="muted">The Gradle column comes from the Gradle 9.9.3 documentation. Gradle was not run for this lesson.</p>`
    },
    {
      id: 'scopes',
      title: 'Scopes and configurations: where a dependency is visible',
      html: `
<p>A dependency is not just "in" or "out". It can be needed to compile, only at run time, only in tests, or supplied by the server. Maven calls this the <dfn data-g="dependency-scope">scope</dfn>; Gradle uses <em>configurations</em>.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Maven scope</th><th scope="col">Compile classpath</th><th scope="col">Test classpath</th><th scope="col">Runtime (packaged)</th><th scope="col">Passed on to your users?</th></tr></thead><tbody>
<tr><td><code>compile</code> (default)</td><td>yes</td><td>yes</td><td>yes</td><td>yes</td></tr>
<tr><td><code>provided</code></td><td>yes</td><td>yes</td><td>no (the container or JDK supplies it)</td><td>no</td></tr>
<tr><td><code>runtime</code></td><td>no</td><td>yes</td><td>yes</td><td>yes, as runtime</td></tr>
<tr><td><code>test</code></td><td>no</td><td>yes</td><td>no</td><td>no</td></tr>
<tr><td><code>system</code></td><td colspan="4">like provided, but read from a local file path. Avoid it: the build only works on machines with that file.</td></tr>
<tr><td><code>import</code></td><td colspan="4">only inside <code>&lt;dependencyManagement&gt;</code> for a <code>pom</code>: copies another POM's managed versions (a BOM, below).</td></tr>
</tbody></table></div>
<p>Gradle's Java Library plugin splits the idea differently. The key difference is between <code>api</code> and <code>implementation</code>:</p>
<ul>
<li><code>api</code>: needed to compile against your library, so it is put on your <strong>consumers'</strong> compile classpath too. Use it when the type appears in your public method signatures.</li>
<li><code>implementation</code>: used inside your code only. Consumers get it at run time but cannot compile against it. Gradle lists the benefits: no accidental use of transitive classes, smaller classpaths, faster compiles and fewer recompilations.</li>
<li><code>compileOnly</code> (≈ Maven provided), <code>runtimeOnly</code> (≈ runtime), <code>testImplementation</code> and <code>testRuntimeOnly</code> (≈ test).</li>
</ul>`,
      widget: {
        type: 'decision',
        title: 'Which scope or configuration should this dependency use?',
        start: 'q1',
        nodes: {
          q1: { q: 'Is the dependency used only by test code (JUnit, Mockito, Testcontainers)?', options: [{ label: 'Yes, tests only', result: 'test' }, { label: 'No, production code uses it', next: 'q2' }] },
          q2: { q: 'Does your code reference its classes at compile time?', options: [{ label: 'Yes, I import its types', next: 'q3' }, { label: 'No, it is only loaded at run time (a JDBC driver, a logging backend)', result: 'runtime' }] },
          q3: { q: 'Will the server or the JDK provide it at run time (for example the Servlet API inside an external servlet container)?', options: [{ label: 'Yes, the platform provides it', result: 'provided' }, { label: 'No, my artifact must bring it', next: 'q4' }] },
          q4: { q: 'Are you building a library, and do its types appear in your public API (method parameters, return types, superclasses)?', options: [{ label: 'Yes, consumers see these types', result: 'api' }, { label: 'No, or I am building an application', result: 'impl' }] }
        },
        results: {
          test: { title: 'Maven test · Gradle testImplementation', html: '<p>On the test classpath only. Never packaged and never passed to consumers. Pure test runtime engines can be <code>testRuntimeOnly</code> in Gradle.</p>' },
          runtime: { title: 'Maven runtime · Gradle runtimeOnly', html: '<p>Keeps it off the compile classpath, so nobody can code against the driver by accident, but it is packaged and present when the app runs.</p>' },
          provided: { title: 'Maven provided · Gradle compileOnly', html: '<p>Compile against it but do not package it. Getting this wrong gives two copies of the same API at run time. A Spring Boot jar with an embedded server does not need it.</p>' },
          api: { title: 'Gradle api (Maven compile)', html: '<p>Consumers must be able to compile against these types, so they belong on their compile classpath. Maven has no separate api/implementation split: compile scope is always passed on.</p>' },
          impl: { title: 'Gradle implementation (Maven compile)', html: '<p>The usual choice. In Gradle it keeps the dependency off consumers\' compile classpath. In Maven, compile scope still passes it on, so consumers can use it by accident.</p>' }
        }
      }
    },
    {
      id: 'conflicts',
      title: 'Version conflicts: nearest wins vs highest wins',
      html: `
<p>Two of your libraries can ask for different versions of the same third library. Only one version can be on the classpath, so the tool must pick. This is <dfn data-g="dependency-mediation">dependency mediation</dfn>, and the two tools use different rules:</p>
<ul>
<li><strong>Maven: nearest definition wins.</strong> It uses the version closest to your project in the dependency tree. If two versions are at the same depth, the one declared first wins.</li>
<li><strong>Gradle: highest version wins.</strong> Its docs say it looks at every requested version in the graph and "by default, selects the highest version".</li>
</ul>
<p>Neither rule checks whether the winner actually works for the library that asked for the other version.</p>
<div class="callout"><span class="callout-title">Worked example: lib-x 1.2 vs 1.5</span>
<p>We built six tiny artifacts. <code>app</code> depends on <code>lib-a</code> (which needs <code>lib-x 1.2</code>) and <code>lib-b → lib-c</code> (which needs <code>lib-x 1.5</code> and calls <code>X.newFeature()</code>, a method added in 1.5). <code>mvn dependency:tree -Dverbose</code> printed:</p>
<pre><code class="language-bash">demo.g9:app:jar:1.0
+- demo.g9:lib-a:jar:1.0:compile
|  \\- demo.g9:lib-x:jar:1.2:compile
\\- demo.g9:lib-b:jar:1.0:compile
   \\- demo.g9:lib-c:jar:1.0:compile
      \\- (demo.g9:lib-x:jar:1.5:compile - omitted for conflict with 1.2)</code></pre>
<p>1.2 is at depth 2 and 1.5 at depth 3, so Maven chose 1.2. The build compiled and packaged without a warning. Running it printed <code>A uses lib-x 1.2</code>, then failed:</p>
<pre><code class="language-bash">Exception in thread "main" java.lang.NoSuchMethodError: 'java.lang.String demo.X.newFeature()'
	at demo.C.run(C.java:2)</code></pre>
<p>Gradle, by its documented rule, would pick 1.5 for the same graph. That fixes this case, but it could break <code>lib-a</code> instead if 1.5 removed something 1.2 had. Note that the plain <code>dependency:tree</code> (without <code>-Dverbose</code>) simply leaves out the losing 1.5 line, so the conflict is invisible.</p></div>`,
      widget: {
        type: 'stepper',
        title: 'The same graph, resolved three ways',
        steps: [
          { title: '1. Two paths reach lib-x', html: graph(0, 'declared'), caption: '<p>app → lib-a → lib-x 1.2 (depth 2) and app → lib-b → lib-c → lib-x 1.5 (depth 3). Only one lib-x can be on the classpath.</p>' },
          { title: '2. Maven: nearest wins', html: graph(1, 'maven'), caption: '<p>Maven keeps 1.2 because its path is shorter. The real tree printed "omitted for conflict with 1.2" next to 1.5, and lib-c then threw <code>NoSuchMethodError</code> at run time.</p>' },
          { title: '3. Gradle: highest wins', html: graph(2, 'gradle'), caption: '<p>Gradle\'s documented default picks 1.5. <code>./gradlew dependencies</code> would show the request as <code>1.2 -&gt; 1.5</code>. (From the Gradle docs; not run here.)</p>' },
          { title: '4. Pin it: both tools agree', html: graph(3, 'pinned'), caption: '<p>Declaring lib-x 1.5 in <code>&lt;dependencyManagement&gt;</code> made Maven print "version managed from 1.2", and the app ran both paths. Pin the version you have tested; do not leave it to a tie-break rule.</p>' }
        ]
      }
    },
    {
      id: 'pinning',
      title: 'Taking control: dependencyManagement, BOMs, platforms and enforcer rules',
      html: `
<p><strong><code>&lt;dependencyManagement&gt;</code></strong> declares versions without adding dependencies. Its "very important use", in the Maven docs' words, is controlling the version of <em>transitive</em> dependencies: a managed version is used even if a library's own POM asks for another one. Managed versions beat mediation.</p>
<pre><code class="language-xml">&lt;dependencyManagement&gt;
  &lt;dependencies&gt;
    &lt;dependency&gt;
      &lt;groupId&gt;demo.g9&lt;/groupId&gt;&lt;artifactId&gt;lib-x&lt;/artifactId&gt;&lt;version&gt;1.5&lt;/version&gt;
    &lt;/dependency&gt;
  &lt;/dependencies&gt;
&lt;/dependencyManagement&gt;</code></pre>
<p>With that block, the real tree became <code>lib-x:jar:1.5:compile (version managed from 1.2)</code>, and the program printed <code>A uses lib-x 1.5</code> and <code>B -&gt; C calls newFeature() from lib-x 1.5</code>.</p>
<p>A <dfn data-g="maven-bom">BOM</dfn> ("bill of materials") is a POM that contains only a <code>dependencyManagement</code> list of versions that were tested together. You <em>import</em> it, then declare dependencies without versions:</p>
<pre><code class="language-xml">&lt;dependencyManagement&gt;
  &lt;dependencies&gt;
    &lt;dependency&gt;
      &lt;groupId&gt;org.junit&lt;/groupId&gt;&lt;artifactId&gt;junit-bom&lt;/artifactId&gt;&lt;version&gt;6.1.3&lt;/version&gt;
      &lt;type&gt;pom&lt;/type&gt;&lt;scope&gt;import&lt;/scope&gt;
    &lt;/dependency&gt;
  &lt;/dependencies&gt;
&lt;/dependencyManagement&gt;
&lt;dependencies&gt;
  &lt;dependency&gt;&lt;groupId&gt;org.junit.jupiter&lt;/groupId&gt;&lt;artifactId&gt;junit-jupiter&lt;/artifactId&gt;&lt;scope&gt;test&lt;/scope&gt;&lt;/dependency&gt;
&lt;/dependencies&gt;</code></pre>
<p>We tested the same idea with our own <code>platform-bom</code> listing lib-x 1.5: the importing app resolved lib-x 1.5 with no version written in its own POM. Two rules from the docs: if two imported BOMs manage the same artifact, the <strong>first one declared</strong> wins, and your own POM's entries beat imported ones. Spring Boot's parent POM and its <code>spring-boot-dependencies</code> BOM work this way, which is why Boot projects rarely write versions.</p>
<p><strong>Gradle</strong> imports a BOM with <code>platform()</code>. Its versions are <em>recommendations</em>: a higher version elsewhere in the graph can still win. <code>enforcedPlatform()</code> turns every BOM entry into a strict version that nothing can upgrade. Gradle's docs say to use enforced platforms only in applications, not in libraries others consume.</p>
<pre><code class="language-bash">// build.gradle.kts (from the Gradle docs, not run here)
dependencies {
    testImplementation(platform("org.junit:junit-bom:6.1.3"))
    testImplementation("org.junit.jupiter:junit-jupiter")   // version from the BOM
}</code></pre>
<p><strong>Fail the build on conflicts.</strong> The Maven Enforcer rule <code>requireUpperBoundDeps</code> fails when the resolved version is lower than one some path asked for. On our app it stopped the build at the first phase:</p>
<pre><code class="language-bash">Require upper bound dependencies error for demo.g9:lib-x:1.2 paths to dependency are:
+-demo.g9:app-enforcer:1.0
  +-demo.g9:lib-a:1.0
    +-demo.g9:lib-x:1.2
and
+-demo.g9:app-enforcer:1.0
  +-demo.g9:lib-b:1.0
    +-demo.g9:lib-c:1.0
      +-demo.g9:lib-x:1.5</code></pre>
<p>To investigate a conflict, use <code>mvn dependency:tree -Dverbose -Dincludes=groupId:artifactId</code> or <code>./gradlew dependencyInsight --dependency lib-x --configuration runtimeClasspath</code>. Gradle's report gives the reason, for example "By conflict resolution: between versions 1.7 and 1.6".</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: names and providers that changed</span>
<p>Spring Boot 4 split its starters by technology and renamed <code>spring-boot-starter-web</code> to <code>spring-boot-starter-webmvc</code>. Old guides that add the JUnit team's <code>junit-platform-surefire-provider</code> to Surefire are out of date: <span class="uncertain">that provider was deprecated in Platform 1.3 and discontinued in 1.4 (seen only in a search snippet)</span>, and Surefire's own JUnit Platform support replaced it. Since Surefire 3.6.0 every test runs through the JUnit Platform provider.</p></aside>`
    },
    {
      id: 'reproducible',
      title: 'Same input, same output: wrappers and reproducible builds',
      html: `
<p>A build that works on your laptop and fails on CI usually differs in one of three things: the build-tool version, a plugin version, or a dependency version. Fix all three.</p>
<ul>
<li><strong>Wrappers pin the tool.</strong> <code>mvn wrapper:wrapper</code> adds <code>mvnw</code>, <code>mvnw.cmd</code> and <code>.mvn/wrapper/maven-wrapper.properties</code>. Gradle's wrapper adds <code>gradlew</code>, <code>gradlew.bat</code> and <code>gradle/wrapper/*</code>. Commit them, and run <code>./mvnw</code> or <code>./gradlew</code> everywhere. Both can check a SHA-256 checksum of the downloaded distribution (<code>distributionSha256Sum</code>), which protects against tampered downloads.</li>
<li><strong>Pin plugin versions</strong> (the worked example above showed why).</li>
<li><strong>Pin dependency versions.</strong> Avoid version ranges and <code>LATEST</code>. Manage versions in one place (a BOM or a parent POM).</li>
</ul>
<p>A <dfn data-g="reproducible-build">reproducible build</dfn> goes one step further: "any party can recreate bit-by-bit identical copies" of the artifacts from the same source. Jars normally contain timestamps, so Maven plugins read the <code>project.build.outputTimestamp</code> property and write that fixed time instead. Maven's guide says this mode is on by default since Maven 3.10.0, and you can check a build with <code>mvn clean verify artifact:compare</code> after an install.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: Maven versions in December 2026</span>
<p>The Maven project maintains the 3.10.x and 3.9.x lines (3.10.2 and 3.9.16 as of 2026-11-18). Maven 4 is still a release candidate (4.0.0-rc-7, needing Java 17). This lesson's runs used Maven 3.9.6 from 2023, which shows how easy it is to drift: use the wrapper to choose the version on purpose.</p></aside>`
    },
    {
      id: 'notes-bug',
      title: 'Spot the bug: the notes’ test dependencies',
      html: `
<p>The JUnit/Mockito notes (pp. 1–3 and 7) give a Surefire tag filter and three Mockito dependencies. Every line below parses as valid XML, and that is the trouble: Maven does not reject the mistakes, it ignores them or fails late.</p>`,
      widget: {
        type: 'codecompare',
        title: 'Test setup from the notes (JUnit_Mockito pp. 2–3, 7)',
        intro: '<p>Look at the Surefire parameter name, the versions, and whether each artifact still exists.</p>',
        lang: 'xml',
        buggy:
'<dependencies>\n' +
'  <dependency>\n' +
'    <groupId>org.mockito</groupId>\n' +
'    <artifactId>mockito-core</artifactId>\n' +
'    <version>5.11.0</version>\n' +
'    <scope>test</scope>\n' +
'  </dependency>\n' +
'  <dependency>\n' +
'    <groupId>org.mockito</groupId>\n' +
'    <artifactId>mockito-inline</artifactId>\n' +
'    <version>5.11.0</version>\n' +
'    <scope>test</scope>\n' +
'  </dependency>\n' +
'</dependencies>\n' +
'<build>\n' +
'  <plugins>\n' +
'    <plugin>\n' +
'      <groupId>org.apache.maven.plugins</groupId>\n' +
'      <artifactId>maven-surefire-plugin</artifactId>\n' +
'      <version>3.2.3</version>\n' +
'      <configuration>\n' +
'        <includeTags>fast, critical</includeTags>\n' +
'      </configuration>\n' +
'    </plugin>\n' +
'  </plugins>\n' +
'</build>\n',
        bugs: [
          { lines: [22], text: '<strong>Unknown parameter, silently ignored.</strong> Surefire\'s tag filters are <code>&lt;groups&gt;</code> and <code>&lt;excludedGroups&gt;</code> (user properties <code>groups</code> / <code>excludedGroups</code>). In the Phase 2 run Maven printed "Parameter \'includeTags\' is unknown" and ran <strong>all 8 tests</strong>; <code>-Dgroups=fast</code> ran exactly the 2 tagged ones. The notes\' <code>-DincludeTags=fast</code> command line has the same problem.' },
          { lines: [10, 11], text: '<strong>A coordinate that does not exist.</strong> <code>mockito-inline</code> was last published as 5.2.0, so 5.11.0 cannot be resolved and the build fails. It is also unnecessary: the inline mock maker (final classes, static methods) has been the default in <code>mockito-core</code> since 5.0.0.' },
          { lines: [5, 20], text: '<strong>Hand-typed, stale versions.</strong> Mockito 5.11.0 is from March 2024 (5.25.0 is current) and Surefire 3.2.3 from December 2023 (3.6.1 is current; JUnit 6 needs at least 3.0.0). Versions typed in each POM drift apart. Use the JUnit BOM, and let Spring Boot\'s BOM manage Mockito in Boot projects.' }
        ],
        fixed:
'<dependencyManagement>\n' +
'  <dependencies>\n' +
'    <dependency>\n' +
'      <groupId>org.junit</groupId>\n' +
'      <artifactId>junit-bom</artifactId>\n' +
'      <version>6.1.3</version>\n' +
'      <type>pom</type>\n' +
'      <scope>import</scope>\n' +
'    </dependency>\n' +
'  </dependencies>\n' +
'</dependencyManagement>\n' +
'<dependencies>\n' +
'  <dependency>\n' +
'    <groupId>org.junit.jupiter</groupId>\n' +
'    <artifactId>junit-jupiter</artifactId>   <!-- api + params + engine -->\n' +
'    <scope>test</scope>\n' +
'  </dependency>\n' +
'  <dependency>\n' +
'    <groupId>org.mockito</groupId>\n' +
'    <artifactId>mockito-junit-jupiter</artifactId>   <!-- brings mockito-core -->\n' +
'    <version>5.25.0</version>\n' +
'    <scope>test</scope>\n' +
'  </dependency>\n' +
'</dependencies>\n' +
'<build>\n' +
'  <plugins>\n' +
'    <plugin>\n' +
'      <groupId>org.apache.maven.plugins</groupId>\n' +
'      <artifactId>maven-surefire-plugin</artifactId>\n' +
'      <version>3.6.1</version>\n' +
'      <configuration>\n' +
'        <groups>fast | critical</groups>   <!-- a JUnit tag expression -->\n' +
'      </configuration>\n' +
'    </plugin>\n' +
'  </plugins>\n' +
'</build>\n',
        fixedNote: '<p>Run a subset with <code>mvn test -Dgroups=fast</code>. On JDK 21+ Mockito also recommends adding itself as a <code>-javaagent</code> in Surefire\'s <code>argLine</code>; see lessons 8.2 (tags) and 8.3 (Mockito).</p>'
      }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, collected',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Trusting a green build after a dependency change.</strong> Mediation happens silently; a <code>NoSuchMethodError</code> or <code>ClassNotFoundException</code> at run time is the usual symptom. Read <code>dependency:tree -Dverbose</code> and add <code>requireUpperBoundDeps</code>.</li>
<li><strong>Assuming Maven and Gradle resolve the same graph the same way.</strong> Nearest wins vs highest wins: a migration between them can change versions without any edit to your dependencies.</li>
<li><strong>Fixing a conflict by re-ordering dependencies.</strong> It works only at equal depth (first declaration wins) and breaks the next time someone tidies the POM. We confirmed it: swapping two same-depth libraries flipped the winner from 1.2 to 1.5. Pin the version instead.</li>
<li><strong>Unknown plugin parameters.</strong> Maven warns but keeps going, so <code>includeTags</code> ran every test.</li>
<li><strong>Not pinning plugin versions,</strong> so CI and laptops use different Surefire or compiler versions.</li>
<li><strong>Using <code>compile</code> scope for test libraries,</strong> which puts Mockito on the production classpath (and inside a Spring Boot fat jar) and passes it on to consumers.</li>
<li><strong><code>enforcedPlatform()</code> in a library</strong>: your consumers cannot choose other versions.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: exclusions, optional dependencies, caches and Maven 4</summary><div>
<p><strong>Exclusions and optional.</strong> <code>&lt;exclusions&gt;</code> lets <em>you</em> cut a transitive dependency out of a library you use. <code>&lt;optional&gt;true&lt;/optional&gt;</code> lets a <em>library author</em> say "don't pass this on"; the Maven docs describe optional dependencies as "excluded by default". Prefer pinning to excluding when the real problem is a version.</p>
<p><strong>Gradle strict versions.</strong> <code>strictly("1.5")</code> in a dependency constraint makes a version non-negotiable; if another path needs a higher one, resolution fails rather than quietly picking. Gradle also separates the version <em>catalog</em> (<code>libs.versions.toml</code>, names and versions in one file, which does not affect resolution) from <em>platforms</em> (which do).</p>
<p><strong>Build caches.</strong> Gradle can reuse task outputs from earlier builds when the inputs are the same (the build cache) and skip re-running build scripts (the configuration cache). Both rely on tasks declaring their inputs and outputs correctly.</p>
<p><strong>Maven 4</strong> (release candidate) adds a <code>bom</code> packaging and separates the POM you build with from the "consumer POM" it publishes. Check its status before adopting it.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"A library works in tests but throws <code>NoSuchMethodError</code> in production. How do you investigate?" Compare the resolved versions in both classpaths (<code>dependency:tree -Dverbose</code>, <code>dependencyInsight</code>), look for a version that was omitted for conflict, check for shaded copies or a different classpath in the container, then pin the version and add an enforcer rule.</li>
<li>"Maven vs Gradle conflict resolution?" Nearest-wins with first-declaration tie-break vs highest-wins; both are overridden by managed or strict versions.</li>
<li>Senior: "How do you keep 40 services on consistent library versions?" A shared BOM or parent POM, automated update PRs, an enforcer/convergence check in CI, and the wrapper for the tool version.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Maven runs phases in order (<code>validate → compile → test → package → verify → install → deploy</code>); plugin goals bound to each phase do the work. <code>mvn verify</code> is the safe default.',
    'Gradle builds a task graph and runs only what the requested task needs; <code>build</code> = <code>assemble</code> + <code>check</code>.',
    'Scopes decide visibility: test and provided are not passed on; Gradle\'s <code>implementation</code> keeps a dependency off consumers\' compile classpath, <code>api</code> does not.',
    'Maven: nearest definition wins, first declaration breaks ties. Gradle: highest version wins. Neither checks compatibility.',
    'Managed versions (dependencyManagement, imported BOMs, Gradle platforms) override mediation. Prove the result with <code>dependency:tree -Dverbose</code> or <code>dependencyInsight</code>.',
    'Commit the wrapper, pin plugin and dependency versions, and fail the build on conflicts with <code>requireUpperBoundDeps</code>.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'You run <code>mvn package</code>. Which phases run?',
      choices: ['Only <code>package</code>', 'validate, compile, test and package (plus the smaller phases between them)', 'package, then install', 'compile and package; tests run only in <code>verify</code>'], answer: 1,
      explain: '<p>Invoking a phase runs every earlier phase of the default lifecycle first. So <code>mvn package</code> compiles and runs the unit tests before building the jar. <code>-DskipTests</code> skips test execution.</p>' },
    { id: 'q2', type: 'tf', prompt: 'In Maven, when two versions of a library appear in the tree, the higher version always wins.', answer: false,
      explain: '<p>False. Maven picks the <em>nearest</em> definition (shortest path from your project); at equal depth the first declaration wins. "Highest wins" is Gradle\'s default.</p>' },
    { id: 'q3', type: 'mcq', prompt: '<code>app → lib-a → lib-x 1.2</code> and <code>app → lib-b → lib-c → lib-x 1.5</code>. What does each tool resolve, with no pins?',
      choices: ['Maven 1.2, Gradle 1.5', 'Maven 1.5, Gradle 1.5', 'Maven 1.5, Gradle 1.2', 'Both fail the build'], answer: 0,
      explain: '<p>Maven: 1.2 is at depth 2 and 1.5 at depth 3, so 1.2 is nearer (our real tree said "omitted for conflict with 1.2"). Gradle: highest version, 1.5.</p>' },
    { id: 'q4', type: 'fill', prompt: 'Which Maven scope do you put on a BOM inside <code>&lt;dependencyManagement&gt;</code> (together with <code>&lt;type&gt;pom&lt;/type&gt;</code>)?',
      answer: 'import', accept: ['<scope>import</scope>', 'scope import'],
      explain: '<p><code>import</code> replaces the dependency with the BOM\'s managed versions. It is only valid on a pom-type dependency inside dependencyManagement.</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>After upgrading one starter, a service starts throwing <code>NoSuchMethodError</code> from inside Jackson at run time. Two starters pull different Jackson versions; the build is green.</p>',
      prompt: 'What is the best first fix?',
      choices: ['Pin the Jackson version once, through the Jackson/Spring Boot BOM in dependencyManagement, then check the tree', 'Move the starter that needs the newer Jackson higher in the dependency list', 'Exclude Jackson from both starters', 'Add <code>-DskipTests</code> so the build is faster to retry'], answer: 0,
      explain: '<p>Managed versions override mediation and keep all Jackson modules on one tested version. Re-ordering only helps at equal depth and is fragile. Excluding Jackson from both removes it entirely. Then verify with <code>dependency:tree -Dverbose -Dincludes=&lt;the Jackson groupId&gt;</code> and consider <code>requireUpperBoundDeps</code>.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'You publish a Gradle library whose public methods return Guava\'s <code>ImmutableList</code>. Which configuration should Guava use?',
      choices: ['<code>api</code>', '<code>implementation</code>', '<code>compileOnly</code>', '<code>runtimeOnly</code>'], answer: 0,
      explain: '<p>Consumers must compile against <code>ImmutableList</code> because it appears in your API, so it belongs on their compile classpath: <code>api</code>. With <code>implementation</code> their code would not compile.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'A Surefire configuration contains <code>&lt;includeTags&gt;fast&lt;/includeTags&gt;</code>. What happens on <code>mvn test</code>?',
      choices: ['Only @Tag("fast") tests run', 'Maven warns that the parameter is unknown and runs every test', 'The build fails with an XML error', 'No tests run'], answer: 1,
      explain: '<p>Surefire\'s parameter is <code>groups</code>. Unknown parameters only produce a warning, so the filter is silently lost and all tests run (seen in the Phase 2 run: 8 of 8).</p>' },
    { id: 'q8', type: 'tf', prompt: 'With Gradle\'s <code>platform()</code>, a dependency elsewhere in the graph can still upgrade a library past the BOM\'s version.', answer: true,
      explain: '<p>True. <code>platform()</code> versions are recommendations. <code>enforcedPlatform()</code> makes them strict, which Gradle advises only for applications.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'Which file set should you commit so every machine builds with the same Maven version?',
      choices: ['<code>mvnw</code>, <code>mvnw.cmd</code> and <code>.mvn/wrapper/maven-wrapper.properties</code>', '<code>~/.m2/settings.xml</code>', '<code>target/</code>', '<code>~/.m2/repository</code>'], answer: 0,
      explain: '<p>The wrapper scripts plus the properties file (which names the distribution URL and optionally its SHA-256) pin the Maven version for everyone, including CI.</p>' },
    { id: 'q10', type: 'scenario', stem: '<p>Two libraries at the same depth need <code>lib-x</code> 1.2 and 1.5. A teammate "fixes" the conflict by moving the 1.5 library first in the POM, and the tests pass.</p>',
      prompt: 'Why is this fragile, and what should replace it?',
      choices: ['At equal depth the first declaration wins, so any re-ordering silently changes the version; pin 1.5 in dependencyManagement', 'It is fine: Maven always remembers the first resolution', 'It only works in Gradle', 'Maven picks the highest version at equal depth, so order never matters'], answer: 0,
      explain: '<p>We ran it: with lib-a first, 1.2 won; with lib-d first, 1.5 won. The behaviour depends on line order. Pin the tested version so the choice is explicit.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Maven default lifecycle main phases?', back: 'validate → compile → test → package → verify → install → deploy. A phase runs all phases before it.' },
    { id: 'f2', front: 'What does a Maven phase do by itself?', back: 'Nothing. Plugin goals bound to it do the work (e.g. <code>surefire:test</code> on test, <code>jar:jar</code> on package).' },
    { id: 'f3', front: 'Gradle <code>build</code> depends on…?', back: '<code>assemble</code> (artifacts) and <code>check</code> (verification, including tests).' },
    { id: 'f4', front: 'Maven conflict rule?', back: 'Nearest definition wins; at equal depth, the first declaration wins. Managed versions override both.' },
    { id: 'f5', front: 'Gradle conflict rule?', back: 'Highest requested version wins by default. Strict versions or enforced platforms override it.' },
    { id: 'f6', front: 'Which Maven scopes are not passed on to consumers?', back: '<code>provided</code> and <code>test</code>. compile and runtime are passed on.' },
    { id: 'f7', front: 'Gradle <code>api</code> vs <code>implementation</code>?', back: 'api: on consumers\' compile classpath (types in your public API). implementation: runtime only for consumers; faster, no leaking.' },
    { id: 'f8', front: 'How do you import a BOM in Maven?', back: 'In <code>dependencyManagement</code>: the BOM coordinates with <code>&lt;type&gt;pom&lt;/type&gt;</code> and <code>&lt;scope&gt;import&lt;/scope&gt;</code>. Then omit versions in dependencies.' },
    { id: 'f9', front: '<code>platform()</code> vs <code>enforcedPlatform()</code>?', back: 'platform: BOM versions are recommendations and can be upgraded. enforcedPlatform: strict, nothing can upgrade them; use only in applications.' },
    { id: 'f10', front: 'Commands to see why a version was chosen?', back: '<code>mvn dependency:tree -Dverbose</code> (shows "omitted for conflict" and "version managed from"); <code>./gradlew dependencyInsight --dependency X</code>.' },
    { id: 'f11', front: 'Enforcer rule that catches a lowered version?', back: '<code>requireUpperBoundDeps</code>: fails if any path asked for a higher version than the one resolved.' },
    { id: 'f12', front: 'What makes a Maven jar byte-for-byte reproducible?', back: 'A fixed <code>project.build.outputTimestamp</code> (default since Maven 3.10.0), pinned plugin versions; check with <code>artifact:compare</code>.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Resolve the lib-x conflict both ways.</strong> For <code>app → lib-a → lib-x 1.2</code> and <code>app → lib-b → lib-c → lib-x 1.5</code>: (a) say what Maven and Gradle select; (b) write the Maven change that makes both tools agree on 1.5; (c) write the command that proves it in each tool.</p>',
      hint: '<p>Managed versions win over mediation in Maven. In Gradle, think about what highest-wins already does, and how to make it explicit.</p>',
      solution: '<p>(a) Maven 1.2 (nearest, depth 2), Gradle 1.5 (highest). (b) Add lib-x 1.5 to <code>&lt;dependencyManagement&gt;</code> (or to an imported BOM). The real tree then shows <code>lib-x:jar:1.5:compile (version managed from 1.2)</code>. In Gradle (syntax from its docs, not run), declare <code>implementation("demo.g9:lib-x") { version { strictly("1.5") } }</code> or use a platform. (c) <code>mvn dependency:tree -Dverbose -Dincludes=demo.g9:lib-x</code>; <code>./gradlew dependencyInsight --dependency lib-x --configuration runtimeClasspath</code>. Add <code>requireUpperBoundDeps</code> so a future regression fails the build; on the unpinned app it failed with "Require upper bound dependencies error for demo.g9:lib-x:1.2".</p>' },
    { id: 'e2',
      prompt: '<p><strong>Fix the notes\' test POM.</strong> Without looking at the reveal above, rewrite the notes\' Mockito and Surefire configuration so that it resolves, uses current versions from one place, and actually filters by tag.</p>',
      solution: '<p>Import <code>org.junit:junit-bom</code> (type pom, scope import); depend on <code>junit-jupiter</code> and <code>mockito-junit-jupiter</code> (test scope) and drop <code>mockito-inline</code>; pin <code>maven-surefire-plugin</code> to a current 3.x and use <code>&lt;groups&gt;fast | critical&lt;/groups&gt;</code> or <code>-Dgroups=fast</code>. In a Spring Boot project, omit the Mockito version and let the Boot BOM manage it.</p>' },
    { id: 'e3',
      prompt: '<p><strong>Choose scopes.</strong> Give the Maven scope and Gradle configuration for: (a) the PostgreSQL JDBC driver in a Spring Boot app; (b) a logging backend such as Logback in an application whose code uses only the SLF4J API; (c) Testcontainers; (d) <code>jakarta.servlet-api</code> for a war deployed to an external servlet container; (e) Jackson in a library whose public methods return <code>JsonNode</code>.</p>',
      solution: '<p>(a) runtime / runtimeOnly (code talks to JDBC interfaces, not driver classes). (b) runtime / runtimeOnly (your code compiles against SLF4J only; the backend is loaded at run time). (c) test / testImplementation. (d) provided / compileOnly (the container supplies it). (e) compile / api, because consumers see <code>JsonNode</code> in your API.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'JUnit_Mockito_29Dec25.pdf', pages: '1–3, 7', note: 'dependency list, Surefire tag filter, Mockito coordinates; corrected (includeTags, mockito-inline 5.11.0, stale versions)' },
    { kind: 'pdf', file: 'Spring_29Dec25.pdf', pages: '6–7', note: 'starter versions called current; corrected via Phase 2' },
    { kind: 'web', title: 'Introduction to the Build Lifecycle', publisher: 'Apache Maven', url: 'https://maven.apache.org/guides/introduction/introduction-to-the-lifecycle.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Introduction to the Dependency Mechanism', publisher: 'Apache Maven', url: 'https://maven.apache.org/guides/introduction/introduction-to-dependency-mechanism.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Guide to Configuring for Reproducible Builds', publisher: 'Apache Maven', url: 'https://maven.apache.org/guides/mini/guide-reproducible-builds.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Maven Wrapper', publisher: 'Apache Maven', url: 'https://maven.apache.org/tools/wrapper/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Maven Releases History', publisher: 'Apache Maven', url: 'https://maven.apache.org/docs/history.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Build Lifecycle (Gradle 9.9.3 User Manual)', publisher: 'Gradle', url: 'https://docs.gradle.org/current/userguide/build_lifecycle.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'The Base Plugin', publisher: 'Gradle', url: 'https://docs.gradle.org/current/userguide/base_plugin.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'The Java Library Plugin (api vs implementation)', publisher: 'Gradle', url: 'https://docs.gradle.org/current/userguide/java_library_plugin.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Graph Resolution (version conflict rules)', publisher: 'Gradle', url: 'https://docs.gradle.org/current/userguide/graph_resolution.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Platforms (platform and enforcedPlatform)', publisher: 'Gradle', url: 'https://docs.gradle.org/current/userguide/platforms.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Viewing and Debugging Dependencies', publisher: 'Gradle', url: 'https://docs.gradle.org/current/userguide/viewing_debugging_dependencies.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Gradle Wrapper', publisher: 'Gradle', url: 'https://docs.gradle.org/current/userguide/gradle_wrapper.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Using JUnit Platform (groups and excludedGroups)', publisher: 'Apache Maven Surefire', url: 'https://maven.apache.org/surefire/maven-surefire-plugin/examples/junit-platform.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Maven Central metadata (mockito-inline, maven-surefire-plugin, junit-bom)', publisher: 'Sonatype / Maven Central', url: 'https://repo1.maven.org/maven2/org/mockito/mockito-inline/maven-metadata.xml', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Maven 3.9.6 on Temurin 25.0.5.1, 2026-12-08: the lib-x conflict tree, the NoSuchMethodError, the dependencyManagement pin, the same-depth order flip, the imported BOM, requireUpperBoundDeps (enforcer 3.5.0) and the default goal bindings of mvn verify. The includeTags and mockito-inline results are from the Phase 2 run (2026-12-02). Gradle was not installed; its behaviour is from the Gradle 9.9.3 docs.' }
  ]
});
})();
