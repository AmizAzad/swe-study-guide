/* Lesson 15.4 — Authorization: request rules & method security.
   Facts: Spring Security 7.2 reference (Authorize HttpServletRequests, Authorization Architecture, Method Security),
   What's New in Spring Security 7.0, OWASP Top 10:2025. Every status code in the rule-order puzzle, the worked examples,
   the quiz and the exercises came from real HTTP requests against a Spring Boot 4.2.0 / Spring Security 7.2.0 app
   (SCRATCH/verify/g15b, g15b.authz.AuthzApp, HTTP Basic, Temurin 25.0.5.1, 2026-12-15). */
(function () {
  /* ---- the rule-order puzzle: rules, requests and the statuses recorded from the real app ---- */
  var RULE = {
    A: ['/api/public/**', 'permitAll()'],
    B: ['/api/**', 'authenticated()'],
    C: ['/api/admin/**', 'hasRole("ADMIN")'],
    D: ['anyRequest()', 'denyAll()'],
    E: ['anyRequest()', 'permitAll()']
  };
  var REQ = [
    ['R1', 'anonymous', 'GET /api/public/info'],
    ['R2', 'anonymous', 'GET /api/orders'],
    ['R3', 'c-42 (ROLE_USER)', 'GET /api/orders'],
    ['R4', 'c-42 (ROLE_USER)', 'GET /api/admin/users'],
    ['R5', 'admin (ROLE_ADMIN)', 'GET /api/admin/users'],
    ['R6', 'c-42 (ROLE_USER)', 'GET /internal/health'],
    ['R7', 'anonymous', 'GET /internal/health']
  ];
  /* order of rules, then per request: [first matching rule, recorded status, verdict] (verdict 'bad' = leak or broken) */
  var RUNS = {
    leak:       { order: 'ABCD', res: [['A', 200], ['B', 401], ['B', 200], ['B', 200, 'bad'], ['B', 200], ['D', 403], ['D', 401]] },
    fixed:      { order: 'ACBD', res: [['A', 200], ['B', 401], ['B', 200], ['C', 403], ['C', 200], ['D', 403], ['D', 401]] },
    broadfirst: { order: 'BACD', res: [['B', 401, 'bad'], ['B', 401], ['B', 200], ['B', 200, 'bad'], ['B', 200], ['D', 403], ['D', 401]] },
    nocatchall: { order: 'ACB',  res: [['A', 200], ['B', 401], ['B', 200], ['C', 403], ['C', 200], ['none', 403], ['none', 401]] },
    permitlast: { order: 'ACBE', res: [['A', 200], ['B', 401], ['B', 200], ['C', 403], ['C', 200], ['E', 200, 'bad'], ['E', 200, 'bad']] }
  };
  function rulesTable(run, hit) {
    var o = RUNS[run].order.split(''), mark = { rows: {} };
    o.forEach(function (k, i) { if (k === hit) mark.rows[i] = 'match'; });
    return { title: 'Rules, in the order they are declared', columns: ['#', 'matcher', 'rule'],
      rows: o.map(function (k, i) { return [String(i + 1), RULE[k][0], RULE[k][1]]; }), mark: mark };
  }
  function resultsTable(run, only) {
    var r = RUNS[run], o = r.order, mark = { rows: {} }, rows = [];
    REQ.forEach(function (q, i) {
      if (only !== undefined && only !== i) return;
      var hit = r.res[i][0], n = hit === 'none' ? 'no rule matches' : '#' + (o.indexOf(hit) + 1) + ' ' + RULE[hit][0];
      rows.push([q[0], q[1], q[2], n, String(r.res[i][1])]);
      if (r.res[i][2] === 'bad') mark.rows[rows.length - 1] = 'warn';
      else if (only !== undefined) mark.rows[rows.length - 1] = 'match';
    });
    return { title: only !== undefined ? 'The request' : 'Requests fired at the real app', columns: ['id', 'caller', 'request', 'first match', 'status'], rows: rows, mark: mark };
  }
  function step(run, i, caption) { return { caption: caption, tables: [rulesTable(run, RUNS[run].res[i][0]), resultsTable(run, i)] }; }
  function summary(run, caption) { return { caption: caption, tables: [rulesTable(run, null), resultsTable(run)] }; }

  var PUZZLE = {
    type: 'tableviz',
    title: 'Rule-order puzzle: which rule wins?',
    intro: '<p>Each frame shows a rule list and requests sent to a real Spring Security 7.2 app with exactly those rules (HTTP Basic users <code>c-42</code> with ROLE_USER and <code>admin</code> with ROLE_ADMIN). Before you step forward, predict the first matching rule and the status. Rows tagged <em>check</em> are leaks or broken endpoints.</p>',
    frames: [
      step('leak', 0, '<strong>Order 1, request R1.</strong> Spring tries the rules top to bottom. <code>/api/public/info</code> matches rule #1, <code>permitAll()</code>, so the anonymous caller gets <strong>200</strong>. Later rules are never consulted.'),
      step('leak', 3, '<strong>Order 1, request R4: the leak.</strong> <code>/api/admin/users</code> also matches <code>/api/**</code>, which comes first. Rule #2 only needs an authenticated user, so c-42 (ROLE_USER) gets <strong>200</strong> from an admin endpoint. Rule #3 is dead code.'),
      step('leak', 5, '<strong>Order 1, request R6.</strong> <code>/internal/health</code> matches no path rule, so it falls through to <code>anyRequest().denyAll()</code>. An authenticated user gets <strong>403</strong>; an anonymous one (R7) gets <strong>401</strong> because Spring first asks them to log in.'),
      summary('leak', '<strong>Order 1, all requests.</strong> One leak (R4). Everything else behaves as intended.'),
      summary('fixed', '<strong>Order 2: specific before general.</strong> Moving <code>/api/admin/**</code> above <code>/api/**</code> closes the leak: c-42 now gets <strong>403</strong> on R4 and admin still gets 200. This is the order to use.'),
      summary('broadfirst', '<strong>Order 3: broad rule first.</strong> <code>/api/**</code> swallows everything under <code>/api</code>. The public endpoint now demands a login (R1: <strong>401</strong>) and the admin endpoint leaks again (R4: 200).'),
      summary('nocatchall', '<strong>Order 4: no catch-all.</strong> In this 7.2 run, requests that matched no rule were still refused (R6: 403, R7: 401), so Spring failed closed. The docs still tell you to end with <code>anyRequest()</code> so the intent is explicit.'),
      summary('permitlast', '<strong>Order 5: <code>anyRequest().permitAll()</code> last.</strong> The catch-all now <em>opens</em> every path you forgot: <code>/internal/health</code> is public (R6, R7: <strong>200</strong>). Default-deny with <code>denyAll()</code> or <code>authenticated()</code> instead.')
    ]
  };

LP.registerLesson({
  id: '15.4',
  title: 'Authorization: request rules & method security',
  objectives: [
    'Write ordered <code>authorizeHttpRequests</code> rules, specific before general, that end in a default-deny catch-all.',
    'Predict 401 versus 403 and spot a rule that can never match.',
    'Distinguish roles from authorities (<code>hasRole</code> adds <code>ROLE_</code>), and use a role hierarchy.',
    'Plug a custom <code>AuthorizationManager</code> into a request rule.',
    'Apply <code>@PreAuthorize</code>/<code>@PostAuthorize</code> safely, and explain the self-invocation bypass.',
    'Design ownership checks against broken access control (IDOR, OWASP A01).'
  ],
  sections: [
    {
      id: 'why',
      title: 'Who may do what: two layers of checks',
      html: `
<p>Authentication (lesson 15.3) answers "who are you?". Authorization answers "may you do <em>this</em>?". A hotel is a good picture.
The key card gets you through the front door (authentication). Which floors and rooms the card opens is authorization, and a hotel checks it twice: the lift only goes to your floor, and the door only opens for your room.</p>
<p>Spring Security gives you the same two layers:</p>
<ul>
<li><strong>Request rules</strong> (<code>authorizeHttpRequests</code>): checks on the URL and HTTP method, applied by a servlet filter before any controller runs. Coarse, central and cheap: the lift.</li>
<li><strong>Method security</strong> (<code>@PreAuthorize</code> and friends): checks on a Spring bean's method, applied by an AOP proxy (lesson 13.4). Fine-grained and close to the data: the room door. This is where "only the owner may read this order" lives.</li>
</ul>
<p>Getting this wrong is the most common serious web flaw. OWASP's Top 10:2025 lists <dfn data-g="broken-access-control">broken access control</dfn> as A01, and a classic case is the <dfn data-g="idor">IDOR</dfn> (insecure direct object reference): user c-42 changes <code>/orders/42</code> to <code>/orders/43</code> in the URL and reads someone else's order.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Use both layers. URL rules are a default-deny backstop that keeps whole areas closed. Method rules check ownership, which a URL pattern alone cannot see.</p></aside>`
    },
    {
      id: 'request-rules',
      title: 'Request rules: first match wins',
      html: `
<p><code>authorizeHttpRequests</code> installs <code>AuthorizationFilter</code>, which the docs say is <strong>last</strong> in the security filter chain by default (lesson 15.2), so authentication has already happened when it runs.
It walks your rules <strong>in the order you declared them</strong> and applies only the first one that matches. That makes order part of your security policy.</p>
<pre><code class="language-java">@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    http.authorizeHttpRequests(auth -&gt; auth
            .requestMatchers("/api/public/**").permitAll()
            .requestMatchers("/api/admin/**").hasRole("ADMIN")   // specific ...
            .requestMatchers("/api/**").authenticated()          // ... before general
            .anyRequest().denyAll())                              // default deny, always last
        .httpBasic(Customizer.withDefaults());
    return http.build();
}</code></pre>
<p>Two rules about the catch-all, both checked on Spring Security 7.2:</p>
<ul>
<li><code>anyRequest()</code> must be last. Adding <code>requestMatchers(…)</code> after it fails at startup with <code>IllegalStateException: Can't configure requestMatchers after anyRequest</code>.</li>
<li>The docs recommend <code>anyRequest().denyAll()</code> for an allow-list, or at least <code>anyRequest().authenticated()</code>. Never <code>permitAll()</code>: it publishes every endpoint you forgot to list.</li>
</ul>
<p><strong>401 or 403?</strong> A denied <em>anonymous</em> caller gets <strong>401</strong>, because the <code>ExceptionTranslationFilter</code> asks them to authenticate (with HTTP Basic, a <code>WWW-Authenticate</code> challenge). A denied <em>authenticated</em> caller gets <strong>403 Forbidden</strong>. Logging in again would not help them.</p>
<div class="callout"><span class="callout-title">Worked example: the leak, and the swap that fixes it</span>
<p>Rules in this order: <code>/api/**</code> → <code>authenticated()</code>, then <code>/api/admin/**</code> → <code>hasRole("ADMIN")</code>.</p>
<ul><li>c-42 (ROLE_USER) sends <code>GET /api/admin/users</code>. <code>/api/**</code> matches first, c-42 is authenticated, so the real app answered <strong>200</strong>. The admin rule never runs.</li>
<li>Swap the two rules and send the same request: <strong>403</strong>. admin still gets 200.</li></ul>
<p>Step through every ordering in the puzzle below.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: a general matcher above a specific one</span>
<p>Spring does not warn you that a later rule is unreachable. Read your rule list top to bottom and ask, for each line, "could an earlier line already match this?"</p></aside>`,
      widget: PUZZLE
    },
    {
      id: 'roles',
      title: 'Roles, authorities and hierarchies',
      html: `
<p>After authentication, the user carries a list of <dfn data-g="granted-authority">granted authorities</dfn>: plain strings such as <code>ROLE_ADMIN</code>, <code>SCOPE_orders.read</code> or <code>billing:write</code>.
A <em>role</em> is just an authority that, by convention, starts with <code>ROLE_</code>. The two families of checks differ in one thing:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Check</th><th scope="col">Looks for</th><th scope="col">admin (ROLE_ADMIN) on <code>/api/admin/users</code></th></tr></thead>
<tbody><tr><td><code>hasRole("ADMIN")</code></td><td><code>ROLE_ADMIN</code> (prefix added)</td><td>200</td></tr>
<tr><td><code>hasAuthority("ROLE_ADMIN")</code></td><td><code>ROLE_ADMIN</code> (exact string)</td><td>200</td></tr>
<tr><td><code>hasAuthority("ADMIN")</code></td><td><code>ADMIN</code> (exact string)</td><td><strong>403</strong></td></tr>
<tr><td><code>hasRole("ROLE_ADMIN")</code></td><td>rejected</td><td>app does not start</td></tr></tbody></table></div>
<p>The last row failed at startup with <code>IllegalArgumentException: ROLE_ADMIN should not start with ROLE_ since ROLE_ is automatically prepended when using hasAnyRole. Consider using hasAnyAuthority instead.</code>
You can change the prefix with a <code>GrantedAuthorityDefaults</code> bean, but almost nobody should.</p>
<p>Use <code>hasRole</code> for coarse job titles (ADMIN, SUPPORT) and <code>hasAuthority</code> for fine-grained permissions. OAuth2 access tokens turn each scope into a <code>SCOPE_</code> authority, so an API checks <code>hasAuthority("SCOPE_orders.read")</code> (lesson 15.5).</p>
<div class="callout"><span class="callout-title">Worked example: an admin locked out of the user area</span>
<p>Rule: <code>/api/user-area/**</code> → <code>hasRole("USER")</code>. admin has only ROLE_ADMIN, so the real app returned <strong>403</strong> to admin and 200 to c-42. A method guarded by <code>@PreAuthorize("hasRole('USER')")</code> did the same.</p>
<p>Declaring one <dfn data-g="role-hierarchy">role hierarchy</dfn> bean fixed both. With it, admin got <strong>200</strong> from the URL rule and from the method:</p>
<pre><code class="language-java">@Bean
static RoleHierarchy roleHierarchy() {
    return RoleHierarchyImpl.fromHierarchy("ROLE_ADMIN &gt; ROLE_USER");   // ADMIN includes USER
}</code></pre>
<p>The docs also show a builder form: <code>RoleHierarchyImpl.withDefaultRolePrefix().role("ADMIN").implies("USER").build()</code>.</p></div>`
    },
    {
      id: 'managers',
      title: 'Custom rules with AuthorizationManager',
      html: `
<p>Every rule you have seen is an <dfn data-g="authorization-manager">AuthorizationManager</dfn> underneath: <code>hasRole</code> and <code>hasAuthority</code> build an <code>AuthorityAuthorizationManager</code>, and <code>authenticated()</code> builds an <code>AuthenticatedAuthorizationManager</code>.
In Spring Security 7 the interface has one abstract method:</p>
<pre><code class="language-java">AuthorizationResult authorize(Supplier&lt;? extends Authentication&gt; authentication, T object);
// default void verify(...) calls authorize and throws AccessDeniedException on a negative decision</code></pre>
<p>The <code>Supplier</code> matters. The <code>Authentication</code> is looked up only if a rule needs it, so <code>permitAll()</code> and <code>denyAll()</code> never touch the session. The docs list this deferred lookup as a benefit over the old <code>authorizeRequests</code>.</p>
<p>Write your own when a rule needs data from the request. Here the path variable must equal the caller's name:</p>
<pre><code class="language-java">static AuthorizationResult ownPath(Supplier&lt;? extends Authentication&gt; auth,
                                   RequestAuthorizationContext ctx) {
    Authentication a = auth.get();
    boolean ok = a != null &amp;&amp; a.isAuthenticated()
            &amp;&amp; ctx.getVariables().get("customerId").equals(a.getName());
    return new AuthorizationDecision(ok);
}

http.authorizeHttpRequests(auth -&gt; auth
        .requestMatchers("/api/customers/{customerId}/**").access(AuthzApp::ownPath)
        .anyRequest().authenticated());</code></pre>
<p>Recorded results: c-42 on <code>/api/customers/c-42/orders</code> → 200; c-42 on <code>/api/customers/c-43/orders</code> → <strong>403</strong>; anonymous → 401.
The docs show the same check as SpEL with <code>new WebExpressionAuthorizationManager("#name == authentication.name")</code>, but a typed manager is easier to test. The same hook is how teams call an external policy engine such as OPA.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: authorizeRequests, voters and check()</span>
<ul><li><code>authorizeRequests</code> with <code>FilterSecurityInterceptor</code> was replaced by <code>authorizeHttpRequests</code> with <code>AuthorizationFilter</code>, and <code>authorizeRequests</code> was <strong>removed in 7.0</strong>.</li>
<li><code>AccessDecisionManager</code> and <code>AccessDecisionVoter</code> are superseded by <code>AuthorizationManager</code>. In 7.0 they moved to a separate <code>spring-security-access</code> module.</li>
<li><code>AuthorizationManager#check</code> (returning <code>AuthorizationDecision</code>) was <strong>removed in 7.0</strong> in favour of <code>authorize</code>. Code written for 6.x that implements <code>check</code> no longer compiles.</li></ul></aside>`
    },
    {
      id: 'method-security',
      title: 'Method security: @PreAuthorize and @PostAuthorize',
      html: `
<p><dfn data-g="method-security">Method security</dfn> puts the check on the service method itself. <code>@EnableMethodSecurity</code> turns on <code>@PreAuthorize</code>, <code>@PostAuthorize</code>, <code>@PreFilter</code> and <code>@PostFilter</code> by default; <code>@Secured</code> and JSR-250 annotations are opt-in.
The expressions are SpEL: <code>#customerId</code> is a method parameter, <code>authentication</code> is the current user, <code>returnObject</code> is the result, and <code>@docs</code> calls a bean named <code>docs</code>.</p>
<pre><code class="language-java">@Service
class OrderService {
    @PreAuthorize("#customerId == authentication.name")
    public List&lt;String&gt; ordersFor(String customerId) { ... }
}</code></pre>
<div class="callout"><span class="callout-title">Worked example: an ownership check that the URL rule cannot do</span>
<p>The URL rule for <code>/api/**</code> is only <code>authenticated()</code>, so every logged-in user reaches the controller. The method check decides:</p>
<ul><li>c-42 → <code>/api/customers/c-42/orders</code>: <strong>200</strong>, two orders.</li>
<li>c-42 → <code>/api/customers/c-43/orders</code>: <strong>403</strong>. The IDOR is closed.</li>
<li>admin → <code>/api/customers/c-42/orders</code>: also <strong>403</strong>. The expression says nothing about admins; add <code>or hasRole('ADMIN')</code> if support staff need access.</li></ul></div>
<p><strong>When does each annotation run?</strong> <code>@PreAuthorize</code> runs before the method body. <code>@PostAuthorize</code> runs <em>after</em> it returns, so it can inspect <code>returnObject</code>, and the docs warn against it on methods that write. Several annotations on one method are ANDed. The interceptors have fixed orders (<code>@PreFilter</code> 100, <code>@PreAuthorize</code> 200, …), which you can shift with the <code>offset</code> attribute.</p>
<p><strong>Self-invocation.</strong> The checks live in a proxy around the bean, exactly like <code>@Transactional</code> (lesson 12.10). A call from one method of the bean to another on <code>this</code> never passes through the proxy. In the real app c-42 got <strong>403</strong> from <code>adminOnly()</code> called through the proxy, but <strong>200</strong> with <code>"summary + admin data"</code> from <code>summary()</code>, which calls <code>adminOnly()</code> internally. (The Spring docs page does not spell this out; it follows from the proxy design and the run confirms it.)</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: @EnableGlobalMethodSecurity</span>
<p><code>@EnableGlobalMethodSecurity(prePostEnabled = true)</code> is deprecated and superseded by <code>@EnableMethodSecurity</code>, which enables pre/post annotations by default and is built on the <code>AuthorizationManager</code> API.</p></aside>`,
      widget: {
        type: 'codecompare',
        title: 'Spot the bug: an ownership check on delete',
        intro: '<p>The intent: a user may delete only their own documents. c-42 owns document 1, c-43 owns document 2. Find two ways this service lets c-42 destroy c-43\'s data.</p>',
        lang: 'java',
        buggy:
'@Service("docs")\n' +
'class DocService {\n' +
'    private final Map<Integer, Doc> store = new ConcurrentHashMap<>();\n' +
'\n' +
'    @PostAuthorize("returnObject.owner == authentication.name")\n' +
'    public Doc delete(int id) {\n' +
'        return store.remove(id);\n' +
'    }\n' +
'\n' +
'    public void deleteMany(List<Integer> ids) {\n' +
'        ids.forEach(this::delete);\n' +
'    }\n' +
'}\n',
        bugs: [
          { lines: [5, 6, 7], text: '<strong>The check runs after the damage.</strong> <code>@PostAuthorize</code> evaluates once <code>delete</code> has returned. In the real app c-42 sent <code>DELETE</code> for document 2: the response was <strong>403</strong>, yet the next <code>GET /api/docs</code> listed only document 1. The 403 was reported, but document 2 was already gone. Use <code>@PostAuthorize</code> only on reads.' },
          { lines: [10, 11], text: '<strong>Self-invocation skips the proxy.</strong> <code>this::delete</code> calls the raw object, not the security proxy, so no check runs at all. The same mechanism let c-42 read admin data through <code>summary()</code> in the real app.' }
        ],
        fixed:
'@Service("docs")\n' +
'class DocService {\n' +
'    private final Map<Integer, Doc> store = new ConcurrentHashMap<>();\n' +
'\n' +
'    @PreAuthorize("@docs.isOwner(#id, authentication.name)")\n' +
'    public void delete(int id) {\n' +
'        store.remove(id);                      // runs only if the check passed\n' +
'    }\n' +
'\n' +
'    public boolean isOwner(int id, String name) {\n' +
'        Doc d = store.get(id);\n' +
'        return d != null && d.owner().equals(name);\n' +
'    }\n' +
'}\n' +
'\n' +
'// deleteMany moves to another bean that calls docs.delete(id) on the injected proxy,\n' +
'// so every single delete is checked.\n',
        fixedNote: '<p>Checked on Spring Security 7.2: c-43 sending <code>DELETE /api/docs/1</code> got <strong>403</strong> and document 1 was still listed afterwards; c-42 deleting its own document 1 got 200. A missing document also yields 403 here, which avoids revealing which ids exist.</p>'
      }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, deeper topics and interviews',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>A general matcher above a specific one</strong>, which silently disables the specific rule (puzzle orders 1 and 3).</li>
<li><strong><code>anyRequest().permitAll()</code> as the catch-all</strong>, or no catch-all at all. End with <code>denyAll()</code> or <code>authenticated()</code>.</li>
<li><strong><code>hasRole("ROLE_ADMIN")</code></strong> (startup failure) or <strong><code>hasAuthority("ADMIN")</code></strong> when the user has <code>ROLE_ADMIN</code> (always 403).</li>
<li><strong>Calling a secured method on <code>this</code></strong>: no proxy, no check.</li>
<li><strong><code>@PostAuthorize</code> on a write.</strong> The write has happened before the 403.</li>
<li><strong><code>@PostFilter</code> over thousands of rows.</strong> It filters in memory after loading everything; put the ownership condition in the query.</li>
<li><strong>Relying only on URL rules for ownership.</strong> <code>/orders/{id}</code> → <code>authenticated()</code> lets any user read any order (IDOR).</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: dispatches, transactions and richer method security</summary><div>
<p><strong>Every dispatch is authorized.</strong> The docs note that <code>AuthorizationFilter</code> runs on every dispatch, including <code>FORWARD</code> and <code>ERROR</code>. With <code>anyRequest().denyAll()</code> the error page itself is denied, which most likely explains why the 401/403 responses in the puzzle had empty bodies, while the <code>permitAll()</code> catch-all let Boot's JSON error body through. To allow error dispatches explicitly, add <code>.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()</code>.</p>
<p><strong>Method security and transactions.</strong> If a <code>@PostAuthorize</code> method also runs in a transaction, whether the write is rolled back depends on which interceptor is outermost. The docs suggest declaring <code>@EnableTransactionManagement</code> before <code>@EnableMethodSecurity</code> for that case. Side effects outside the database, such as sent e-mails or published events, are never rolled back, so the simple rule stands: check before you write.</p>
<p><strong>Richer annotations.</strong> <code>@AuthorizeReturnObject</code> wraps a returned object in a proxy so that its own annotated getters are checked. <code>@HandleAuthorizationDenied</code> returns a fallback (for example a masked value) instead of throwing. Meta-annotations let you write <code>@HasRole("ADMIN")</code>-style templates.</p>
<p><strong>Ownership without N+1.</strong> Checking ownership one id at a time with a bean call costs one query per id. For lists, filter in the repository (<code>where owner = :name</code>), or load the owners of all ids in one query and check them together.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why is <code>AuthorizationFilter</code> last in the chain?" Authentication filters must have run, so the decision can see who the caller is; earlier filters also handle CORS, CSRF and logout.</li>
<li>"A user reached an admin endpoint. How?" Rule order: a broad matcher above the admin rule. Show the fix and a test that sends a ROLE_USER request to every admin path.</li>
<li>"Design ownership checks for <code>/orders/{id}</code>." URL rule for authentication, method or query-level check for ownership, 403 (or 404) on mismatch, and a list endpoint that filters in the query rather than with <code>@PostFilter</code>.</li>
<li>Senior: "Why can <code>@PreAuthorize</code> be skipped?" Self-invocation and calls on objects that are not Spring beans; the same proxy limits as <code>@Transactional</code>.</li></ul></aside>`
    }
  ],
  takeaways: [
    '<code>authorizeHttpRequests</code> applies the <strong>first</strong> matching rule: put specific matchers before general ones.',
    'End with <code>anyRequest().denyAll()</code> or <code>.authenticated()</code>; it must be the last rule. Never end with <code>permitAll()</code>.',
    'Denied anonymous callers get 401; denied authenticated callers get 403.',
    '<code>hasRole("X")</code> checks <code>ROLE_X</code>; <code>hasAuthority</code> checks the exact string. A <code>RoleHierarchy</code> bean lets one role include another.',
    'Custom request rules implement <code>AuthorizationManager.authorize(Supplier&lt;Authentication&gt;, context)</code>; <code>check</code> was removed in 7.0.',
    'Method security runs in a proxy: <code>@PreAuthorize</code> before the body, <code>@PostAuthorize</code> after it, and calls on <code>this</code> skip both.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Rules in this order: <code>/api/public/**</code> → permitAll, <code>/api/**</code> → authenticated, <code>/api/admin/**</code> → hasRole("ADMIN"), anyRequest → denyAll. User c-42 (ROLE_USER) sends <code>GET /api/admin/users</code>. What status did the real app return?',
      choices: ['200', '401', '403', '404'], answer: 0,
      explain: '<p><code>/api/**</code> is the first rule that matches, and it only needs an authenticated user. The admin rule is never reached, so the user gets <strong>200</strong>: a leak. Swapping the two rules gives 403.</p>' },
    { id: 'q2', type: 'tf', prompt: 'You can add more <code>requestMatchers(…)</code> rules after <code>anyRequest()</code> as long as they are more specific.', answer: false,
      explain: '<p>False. Spring Security 7.2 refuses to start: <code>IllegalStateException: Can\'t configure requestMatchers after anyRequest</code>. The catch-all must be last.</p>' },
    { id: 'q3', type: 'fill', prompt: '<code>hasRole("ADMIN")</code> grants access when the user holds which authority string?',
      answer: 'ROLE_ADMIN', accept: ['role_admin'],
      explain: '<p><code>hasRole</code> prepends the default prefix <code>ROLE_</code>. <code>hasAuthority("ADMIN")</code> would look for the exact string <code>ADMIN</code> and deny a ROLE_ADMIN user (403 in the run).</p>' },
    { id: 'q4', type: 'mcq', prompt: 'A rule says <code>.requestMatchers("/api/admin/**").hasRole("ROLE_ADMIN")</code>. What happens?',
      choices: ['The application fails to start with an IllegalArgumentException', 'It checks for ROLE_ROLE_ADMIN, so every request gets 403', 'It works the same as hasRole("ADMIN")', 'It logs a warning and strips the prefix'], answer: 0,
      explain: '<p>Spring rejects it while building the chain: "ROLE_ADMIN should not start with ROLE_ since ROLE_ is automatically prepended …". Use <code>hasRole("ADMIN")</code> or <code>hasAuthority("ROLE_ADMIN")</code>.</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>A service method is annotated <code>@PostAuthorize("returnObject.owner == authentication.name")</code> and its body is <code>return store.remove(id);</code>. User c-42 asks it to delete document 2, which belongs to c-43.</p>',
      prompt: 'What does c-42 see, and what happened to document 2?',
      choices: ['403, and document 2 is already deleted', '403, and document 2 is untouched', '200, and document 2 is deleted', '404, and document 2 is untouched'], answer: 0,
      explain: '<p><code>@PostAuthorize</code> runs after the method returns. The real app returned <strong>403</strong>, but the following list showed document 2 gone. Use <code>@PreAuthorize</code> with an ownership check that runs before the body.</p>' },
    { id: 'q6', type: 'mcq', prompt: '<code>ReportService.summary()</code> (no annotation) returns <code>"summary + " + adminOnly()</code>, and <code>adminOnly()</code> has <code>@PreAuthorize("hasRole(\'ADMIN\')")</code>. What does c-42 (ROLE_USER) get from an endpoint that calls <code>summary()</code>?',
      choices: ['200 with "summary + admin data"', '403', '401', '500 AccessDeniedException'], answer: 0,
      explain: '<p>The internal call goes to <code>this</code>, not through the security proxy, so the annotation never runs. Calling <code>adminOnly()</code> from the controller (through the proxy) returned 403.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'With <code>anyRequest().denyAll()</code>, an anonymous caller and a logged-in caller both request an unlisted path. What do they get?',
      choices: ['Anonymous 401, logged-in 403', 'Both 403', 'Both 401', 'Anonymous 403, logged-in 401'], answer: 0,
      explain: '<p>Access denied for an anonymous user triggers the authentication entry point (401 and a challenge). An authenticated user who is denied gets 403. The run showed exactly this for <code>/internal/health</code>.</p>' },
    { id: 'q8', type: 'scenario', stem: '<p>Admins (ROLE_ADMIN only) complain that they get 403 on <code>/api/user-area/**</code>, which is guarded by <code>hasRole("USER")</code>. Normal users get 200.</p>',
      prompt: 'What is the cleanest fix?',
      choices: ['Declare a RoleHierarchy bean: ROLE_ADMIN &gt; ROLE_USER', 'Change the rule to permitAll()', 'Use hasAuthority("USER")', 'Move the rule after anyRequest()'], answer: 0,
      explain: '<p>A <code>RoleHierarchy</code> bean makes ADMIN include USER. In the run it fixed both the URL rule and a <code>@PreAuthorize("hasRole(\'USER\')")</code> method (admin 403 → 200). <code>hasAuthority("USER")</code> would deny everyone, and nothing may follow <code>anyRequest()</code>.</p>' },
    { id: 'q9', type: 'fill', prompt: 'In Spring Security 7, which method must a custom <code>AuthorizationManager</code> implement (the old <code>check</code> was removed)?',
      answer: 'authorize', accept: ['authorize()', 'AuthorizationManager.authorize'],
      explain: '<p><code>AuthorizationResult authorize(Supplier&lt;? extends Authentication&gt;, T)</code>. A default <code>verify</code> method calls it and throws <code>AccessDeniedException</code> on a negative result.</p>' },
    { id: 'q10', type: 'tf', prompt: 'A request rule <code>/orders/{id}</code> → <code>authenticated()</code> is enough to stop users reading each other\'s orders.', answer: false,
      explain: '<p>False. It only checks that someone is logged in. Any user can change the id (an IDOR, OWASP A01). Add an ownership check: a custom <code>AuthorizationManager</code> on the path variable, <code>@PreAuthorize</code> on the service, or an owner condition in the query.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'How does <code>authorizeHttpRequests</code> pick a rule?', back: 'It tries the rules in declaration order and applies only the first match.' },
    { id: 'f2', front: 'What must the last rule be, and what should it say?', back: '<code>anyRequest()</code>, with <code>denyAll()</code> (allow-list) or at least <code>authenticated()</code>. Nothing may follow it.' },
    { id: 'f3', front: '401 vs 403 in Spring Security?', back: '401: the caller is anonymous, so the entry point asks them to authenticate. 403: the caller is authenticated but not allowed.' },
    { id: 'f4', front: '<code>hasRole</code> vs <code>hasAuthority</code>?', back: '<code>hasRole("X")</code> checks <code>ROLE_X</code>; <code>hasAuthority("X")</code> checks exactly <code>X</code>. <code>hasRole("ROLE_X")</code> fails at startup.' },
    { id: 'f5', front: 'How do OAuth2 scopes appear as authorities?', back: 'As <code>SCOPE_&lt;scope&gt;</code>, e.g. <code>hasAuthority("SCOPE_orders.read")</code>.' },
    { id: 'f6', front: 'Role hierarchy in one line?', back: '<code>@Bean static RoleHierarchy h() { return RoleHierarchyImpl.fromHierarchy("ROLE_ADMIN &gt; ROLE_USER"); }</code>: ADMIN now passes USER checks in URL and method rules.' },
    { id: 'f7', front: 'AuthorizationManager method in Security 7?', back: '<code>AuthorizationResult authorize(Supplier&lt;? extends Authentication&gt;, T)</code>; <code>check</code> was removed in 7.0.' },
    { id: 'f8', front: '<code>@PreAuthorize</code> vs <code>@PostAuthorize</code>?', back: 'Pre runs before the body (use for writes and ownership); Post runs after it and can read <code>returnObject</code> (reads only).' },
    { id: 'f9', front: 'Why can a <code>@PreAuthorize</code> method run unchecked?', back: 'Self-invocation: a call on <code>this</code> bypasses the AOP proxy that performs the check.' },
    { id: 'f10', front: 'Legacy → current mapping?', back: '<code>authorizeRequests</code> → <code>authorizeHttpRequests</code> (old one removed in 7.0); <code>@EnableGlobalMethodSecurity</code> → <code>@EnableMethodSecurity</code>; voters/<code>AccessDecisionManager</code> → <code>AuthorizationManager</code> (old API in <code>spring-security-access</code>).' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Fix the leaking rule set.</strong> Reorder and complete these rules so that public pages are open, <code>/api/admin/**</code> is admin-only, the rest of <code>/api</code> needs a login, and everything else is closed. Then predict the status for c-42 on <code>/api/admin/users</code> and for an anonymous caller on <code>/internal/health</code>.</p><pre><code class="language-java">.requestMatchers("/api/**").authenticated()\n.anyRequest().permitAll()\n.requestMatchers("/api/admin/**").hasRole("ADMIN")\n.requestMatchers("/api/public/**").permitAll()</code></pre>',
      hint: '<p>Specific before general, and the catch-all last and closed.</p>',
      solution: '<pre><code class="language-java">.requestMatchers("/api/public/**").permitAll()\n.requestMatchers("/api/admin/**").hasRole("ADMIN")\n.requestMatchers("/api/**").authenticated()\n.anyRequest().denyAll()</code></pre><p>As written, the original does not even start (a matcher follows <code>anyRequest()</code>). With the fix, the real app returned <strong>403</strong> for c-42 on <code>/api/admin/users</code> and <strong>401</strong> for the anonymous caller on <code>/internal/health</code>.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Add an ownership check to <code>OrderService</code>.</strong> <code>GET /api/customers/{customerId}/orders</code> must return orders only to that customer, and also to users with ROLE_SUPPORT. Write the annotation, and say which status c-42 gets for c-43\'s orders.</p>',
      solution: '<pre><code class="language-java">@PreAuthorize("#customerId == authentication.name or hasRole(\'SUPPORT\')")\npublic List&lt;Order&gt; ordersFor(String customerId) { ... }</code></pre><p>c-42 asking for c-43 gets <strong>403</strong> (recorded with the owner-only version of the expression). Keep the URL rule <code>/api/**</code> → <code>authenticated()</code> as the backstop, and call the method through the injected bean, never on <code>this</code>.</p>' },
    { id: 'e3',
      prompt: '<p><strong>Predict, then explain.</strong> With the rules <code>/api/**</code> → authenticated, <code>/api/public/**</code> → permitAll, <code>/api/admin/**</code> → hasRole("ADMIN"), anyRequest → denyAll, what do these get: (a) anonymous <code>GET /api/public/info</code>; (b) c-42 <code>GET /api/admin/users</code>; (c) c-42 <code>GET /internal/health</code>?</p>',
      solution: '<p>Recorded on Spring Security 7.2: (a) <strong>401</strong>: <code>/api/**</code> matches first and needs a login, so the public page is broken. (b) <strong>200</strong>: the same rule matches first, so the admin rule is dead (a leak). (c) <strong>403</strong>: only the <code>denyAll()</code> catch-all matches.</p>' }
  ],
  sources: [
    { kind: 'web', title: 'Authorize HttpServletRequests', publisher: 'Spring Security reference', url: 'https://docs.spring.io/spring-security/reference/servlet/authorization/authorize-http-requests.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'Authorization Architecture (AuthorizationManager, role prefix, RoleHierarchy)', publisher: 'Spring Security reference', url: 'https://docs.spring.io/spring-security/reference/servlet/authorization/architecture.html', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Method Security', publisher: 'Spring Security reference', url: 'https://docs.spring.io/spring-security/reference/servlet/authorization/method-security.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'What\'s New in Spring Security 7.0', publisher: 'Spring', url: 'https://docs.spring.io/spring-security/reference/7.0/whats-new.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'OAuth 2.0 Resource Server JWT (SCOPE_ authorities)', publisher: 'Spring Security reference', url: 'https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html', retrieved: '2026-12-15' },
    { kind: 'web', title: 'OWASP Top 10:2025 Introduction (A01 Broken Access Control)', publisher: 'OWASP', url: 'https://top10.owasp.org/2025/0x00_2025-Introduction', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'Every status code (the five rule orders × seven requests, role/authority variants, role hierarchy, custom AuthorizationManager, @PreAuthorize/@PostAuthorize, self-invocation) and both startup errors were recorded from real HTTP requests against Spring Boot 4.2.0 / Spring Security 7.2.0 / Spring Framework 7.1.0 on Temurin 25.0.5.1, 2026-12-15.' }
  ]
});
})();
