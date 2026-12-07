# Phase 2 research: Spring Security, Spring Cloud & resilience, Actuator & observability

- Cluster: **new content**. The PDFs do not cover these topics; see Phase 1 `Spring.md` §2 and `Design_Patterns.md` Q36/Q45/p45 figure.
- Inventory modules: **M14 Spring Security**, **M15 Spring Cloud, Actuator & observability**.
- Retrieval date for every source: **2026-12-02**.
- Tags: FACT = a source says so (cited); OBS = observed directly (fetched page or PDF text); ASSUME = from general knowledge, not verified this phase; HYPO = inference; REC = recommendation for the page.
- Audience: mid-level and senior engineers. Teach current versions (Boot 4.2 / Security 7.2 / Cloud 2026.0) and mark older APIs **legacy**.

---

## A. Time-sensitive facts

| # | Fact | Current value (as of 2026-12-02) | Source # | Retrieved |
|---|---|---|---|---|
| A1 | Latest Spring Boot GA | **4.2.0** (blog dated 19 Nov 2026). Patch lines 4.1.3 and 4.0.10 also released 20 Nov 2026 | [2][4][6] | 2026-12-02 |
| A2 | Boot 4.2 baseline | Java 17 minimum, tested up to Java 27; Spring Framework 7.1.0+; Tomcat 11.0 / Jetty 12.1 (Servlet 6.1). **Undertow is not listed** | [68] | 2026-12-02 |
| A3 | Latest Spring Security | **7.2.0** (managed by Boot 4.2.0). 7.0.0 GA on 17 Nov 2025; 7.1.x maintenance (7.1.2 on 23 Oct 2026) | [1][8][53][69] | 2026-12-02 |
| A4 | Spring Authorization Server | Merged into Spring Security in **7.0**. Artifact is `org.springframework.security:spring-security-oauth2-authorization-server` and follows Security's version (7.2.0 in Boot 4.2) | [7][53][57] | 2026-12-02 |
| A5 | Spring Cloud release train | **2026.0.0 "Paddington"** (20 Nov 2026), based on Boot **4.2.0**; modules at 5.1.0. Previous train: 2025.1.x "Oakwood" (Boot 4.0.x, and 4.1.x from 2025.1.2), latest 2025.1.5 | [3][4][5] | 2026-12-02 |
| A6 | Boot ↔ Cloud mapping | 2026.0 = Boot 4.2; 2025.1 = Boot 4.0/4.1; 2025.0 (Northfields) = Boot 3.5; 2024.0 = 3.4; 2023.0 = 3.2/3.3; 2022.0 = 3.0/3.1 | [3][5] | 2026-12-02 |
| A7 | Spring Cloud Bus | No longer a separate project: **merged into Spring Cloud Stream** in 2026.0 (same artifact coordinates) | [5] | 2026-12-02 |
| A8 | Netflix OSS | Hystrix, Ribbon, Zuul 1 and Archaius 1 went to maintenance mode with Greenwich (announced Dec 2018). They were **removed in 2020.0 "Ilford"** (GA 22 Dec 2020). **Eureka is still shipped** (Spring Cloud Netflix 5.1.0) | [34][35][36][62] | 2026-12-02 |
| A9 | Spring Cloud OpenFeign | **Feature-complete**: bug fixes and small community PRs only. The docs say to move to Spring HTTP Service Clients (5.1.0 docs) | [31] | 2026-12-02 |
| A10 | Spring Cloud Gateway | 5.1.0; two server variants, **Server WebFlux** and **Server Web MVC**, plus Proxy Exchange. Artifacts renamed in 2025.0 (`spring-cloud-starter-gateway-server-webflux` / `-webmvc`) | [32][33] | 2026-12-02 |
| A11 | Resilience4j | **2.4.0** (in Spring Cloud CircuitBreaker 5.1.0 / Cloud 2026.0); release notes say 2.4.0 supports Boot 4 and Spring Cloud 5 | [5][44] | 2026-12-02 |
| A12 | Spring Cloud Sleuth | Not maintained. Last line 3.1 runs only on Boot 2.x. Replaced by **Micrometer Tracing** | [37] | 2026-12-02 |
| A13 | Micrometer versions in Boot 4.2 | Micrometer **1.18.0**, Micrometer Tracing **1.8.0**, OpenTelemetry **1.68.0** | [53][67] | 2026-12-02 |
| A14 | OpenTelemetry starter | `spring-boot-starter-opentelemetry` is new in **Boot 4.0**. Boot 4.2 adds opt-in OTel semantic conventions (`management.observations.conventions=open-telemetry`) and common `management.opentelemetry.otlp.*` properties | [24][25][67] | 2026-12-02 |
| A15 | Structured logging | Introduced in **Boot 3.4** (formats `ecs`, `gelf`, `logstash`) | [29][27] | 2026-12-02 |
| A16 | Graceful shutdown | **On by default since Boot 3.4**. Opt out with `server.shutdown=immediate` | [29][28] | 2026-12-02 |
| A17 | Actuator web exposure default | Only `health` is exposed over HTTP and over JMX | [22] | 2026-12-02 |
| A18 | Actuator access model | `management.endpoint.<id>.access` = `none` / `read-only` / `unrestricted`, replacing `.enabled` (**Boot 3.4**). `heapdump` defaults to `access=none` since **3.5**. `shutdown` is off by default | [22][29][23] | 2026-12-02 |
| A19 | K8s probes | Liveness/readiness health groups are **on by default in Boot 4** (opt out with `management.endpoint.health.probes.enabled=false`). In 3.x they were on only when Kubernetes (or Cloud Foundry, from 3.4) was detected | [22][70][71] | 2026-12-02 |
| A20 | RestTemplate | Deprecated (Framework 7.x; Boot 4.2 deprecates its auto-config and `TestRestTemplate`). Use `RestClient` / HTTP Service Clients | [6][51][67] | 2026-12-02 |
| A21 | Core retry in Framework | Framework **7.0** adds `@Retryable`, `@ConcurrencyLimit` and `@EnableResilientMethods` to core. Spring Cloud Config 5.1 no longer uses Spring Retry | [45][49] | 2026-12-02 |
| A22 | OWASP Top 10 | **2025 edition** is current (presented Nov 2025). A01 Broken Access Control (now includes SSRF), A02 Security Misconfiguration, A03 Software Supply Chain Failures, A10 Mishandling of Exceptional Conditions (new) | [20][21] | 2026-12-02 |
| A23 | OAuth 2.0 Security BCP | **RFC 9700** (BCP 240, Jan 2025). Password grant MUST NOT be used; implicit SHOULD NOT; PKCE required for public clients and recommended for confidential clients | [18] | 2026-12-02 |
| A24 | OAuth 2.1 | Still an **Internet-Draft** (draft-ietf-oauth-v2-1, rev -17 around Oct 2026), not an RFC | [19] | 2026-12-02 |
| A25 | Security 7 removals | `HttpSecurity.and()`, `authorizeRequests`, `AntPathRequestMatcher`/`MvcRequestMatcher` (replaced by `PathPatternRequestMatcher`), OAuth2 password grant. `AccessDecisionManager`/voters moved to a separate `spring-security-access` module | [7] | 2026-12-02 |
| A26 | WebSecurityConfigurerAdapter | Deprecated in 5.7 and **removed in 6.0** | [63][64][65] | 2026-12-02 |
| A27 | PKCE defaults in Spring Security | **Client:** `requireProofKey` defaults to true for `authorization_code` (so confidential clients use PKCE too). **Authorization Server:** PKCE is on by default (7.0) | [7][59] | 2026-12-02 |

---

## B. PDF claim verification

This is new content, so the PDFs make only a few related claims. Each PDF line below was read straight from the PDF with `pdftotext` (OBS).

| PDF file:page | PDF says | Sources say | Verdict | Trusted source & why |
|---|---|---|---|---|
| Java_29Dec25.pdf:26 | "Spring has Context holders that use ThreadLocal internally. Hence, we don't have to manage ThreadLocal… LocaleContextHolder, TransactioncontextHolder, RequestContextHolder, SecurityContextHolder" | `SecurityContextHolder` uses a `ThreadLocal` **by default** (`MODE_THREADLOCAL`). The strategy is pluggable: `MODE_INHERITABLETHREADLOCAL`, `MODE_GLOBAL` [10]. The docs say to create a fresh `SecurityContext` instead of mutating the shared one, to avoid races [10]. ASSUME: the context does **not** follow work to other threads (`@Async`, executors, `CompletableFuture`) without help such as `DelegatingSecurityContextExecutor` or Micrometer context propagation. "TransactioncontextHolder" is not a real class (Phase 1 F36) | **Partly correct.** "Don't have to manage" overstates it for async code; also add the strategy modes | Spring Security reference [10]: primary, current 7.2 docs |
| Spring_29Dec25.pdf:21 | Lists "Security" as a cross-cutting concern for AOP | Method security (`@PreAuthorize` etc.) is built on Spring AOP proxies [13]. Web security is **Servlet-filter based** (`DelegatingFilterProxy` → `FilterChainProxy`), not AOP [9] | **Correct but incomplete.** Add the filter-vs-AOP split | [9][13] official reference |
| Design_Patterns_29Dec25.pdf:43 | "Singular security management… a monolith ensures security is managed in one location rather than monitoring vulnerabilities throughout all microservices" | In microservices each service should validate tokens itself (resource server: signature, `iss`, `exp`, plus `aud`) [16]. RFC 9700 says tokens SHOULD be audience-restricted to one resource server [18]. Broken Access Control is OWASP A01:2025 [20] | **Oversimplified.** A gateway-only check ("perimeter security") is a known anti-pattern (HYPO/REC); teach defence in depth | RFC 9700 [18] (IETF BCP), Spring docs [16] |
| Design_Patterns_29Dec25.pdf:44 (comparison table; row alignment inferred from extracted text) | Microservices "Fault Isolation: Failures are isolated, affecting only specific services" | Isolation only happens if you add timeouts, circuit breakers and bulkheads. Resilience4j notes that a CircuitBreaker does **not** limit concurrency in CLOSED, so combine it with a Bulkhead [38] | **Overclaim** (same as Phase 1 Q45) | Resilience4j docs [38][39] |
| Design_Patterns_29Dec25.pdf:47 | Decompose by subdomain → "Resilience: Faults or failures in one microservice will not affect the rest of the system" | Same as above: cascading failure through synchronous call chains is the default unless you mitigate it | **Overclaim** | [38][39] |
| Design_Patterns_29Dec25.pdf:44 | Monitoring: "Requires monitoring of multiple services" | Correct. The modern answer is distributed tracing with W3C trace context via Micrometer Tracing/OTel, correlation IDs in logs, and Prometheus/OTLP metrics [25][26] | **Correct; extend it** | [25][26] |
| Design_Patterns_29Dec25.pdf:45 (figure) | Bulkhead under "Decomposition"; Circuit Breaker / Service Discovery / External Configuration under "Cross-Cutting"; Health Check / Distributed Tracing / Log Aggregation / Performance Metrics under "Observability" | Bulkhead is a fault-tolerance pattern, shipped as a Resilience4j core module alongside CircuitBreaker [39]. The other groupings map cleanly to Spring: Config Server [49], discovery [50][62], CircuitBreaker [46], Actuator health [22], Micrometer [54][26] | **Bulkhead misgrouped** (Phase 1 Q36); the rest are fine | [39] |

---

## C. Content per subtopic

### C1. Spring Security architecture: the filter chain

**Key facts**
- The servlet container cannot see Spring beans. `DelegatingFilterProxy` is registered with the container and looks up the Spring `Filter` bean **lazily**, on the first request, because filters are registered before the context loads [9].
- `FilterChainProxy` is that bean. It holds one or more `SecurityFilterChain`s and picks **the first chain whose `RequestMatcher` matches**; only that chain runs [9].
- `FilterChainProxy` also does non-optional work: it clears the `SecurityContext` to avoid leaks and applies the `HttpFirewall` [9]. A chain may have zero filters, which tells Spring Security to ignore those requests [9].
- Typical order: DisableEncodeUrl → WebAsyncManagerIntegration → **SecurityContextHolderFilter** → HeaderWriter → (Cors) → **CsrfFilter** → Logout → auth filters (UsernamePassword / BearerToken / Basic) → RequestCacheAware → SecurityContextHolderAwareRequest → Anonymous → **ExceptionTranslationFilter** → **AuthorizationFilter** (last) [9][12].
- To see a chain: DEBUG logging prints each chain's filter list at startup. `logging.level.org.springframework.security=TRACE` logs each filter call (e.g. "Invoking CsrfFilter (5/15)") and the rejection reason, which is **never put in the response body** [9].
- `ExceptionTranslationFilter` wraps the rest of the chain:
  - an `AuthenticationException`, or an `AccessDeniedException` for an anonymous user, clears the context, saves the request (`RequestCache`) and calls the `AuthenticationEntryPoint` → **401 / login redirect**;
  - an `AccessDeniedException` for an authenticated user calls the `AccessDeniedHandler` → **403** [9].
- Spring Security 6+: `SecurityContextHolderFilter` only **loads** the context. The app must call `SecurityContextRepository#saveContext` itself. The legacy `SecurityContextPersistenceFilter` saved it automatically [17].

**Internals**
- Request path: container `FilterChain` → `DelegatingFilterProxy` → `FilterChainProxy` → selected `SecurityFilterChain` filters → rest of the container chain → `DispatcherServlet`.
- `AuthorizationFilter` runs on every dispatch type (REQUEST, FORWARD, ERROR, INCLUDE). An error dispatch can therefore be denied unless it is permitted [12].

**Trade-offs**
- Several chains (e.g. `/actuator/**`, `/api/**`, browser UI) give each chain its own config and readable rules, but declaration order (`@Order`) becomes critical.
- `web.ignoring()` skips the whole chain, including security headers. The Spring team suggests `permitAll()` instead [63].

**Worked example (modern code sketch, Security 7 / Boot 4.2)**
```java
@Configuration
@EnableWebSecurity
@EnableMethodSecurity                       // @PreAuthorize etc.
class SecurityConfig {

  @Bean @Order(1)                           // actuator chain first
  SecurityFilterChain ops(HttpSecurity http) throws Exception {
    http.securityMatcher(EndpointRequest.toAnyEndpoint())
        .authorizeHttpRequests(a -> a
            .requestMatchers(EndpointRequest.to("health")).permitAll()
            .anyRequest().hasRole("OPS"))
        .httpBasic(Customizer.withDefaults());
    return http.build();
  }

  @Bean @Order(2)                           // stateless JSON API
  SecurityFilterChain api(HttpSecurity http) throws Exception {
    http.securityMatcher("/api/**")
        .cors(Customizer.withDefaults())
        .csrf(csrf -> csrf.disable())       // bearer token in header, no auth cookies
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(a -> a
            .dispatcherTypeMatchers(DispatcherType.ERROR, DispatcherType.FORWARD).permitAll()
            .requestMatchers(HttpMethod.GET, "/api/catalog/**").permitAll()
            .requestMatchers("/api/admin/**").hasRole("ADMIN")              // checks ROLE_ADMIN
            .requestMatchers(HttpMethod.POST, "/api/orders/**").hasAuthority("SCOPE_orders.write")
            .anyRequest().authenticated())
        .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()));
    return http.build();
  }
}
```
ASSUME: Boot 4's modularisation moved the Java package of `EndpointRequest`, so let the IDE resolve the import. The API shape (`toAnyEndpoint()`, `to(String...)`) is unchanged [22].

**Common mistakes**
- Copying legacy code: `extends WebSecurityConfigurerAdapter` (removed in 6.0), `antMatchers`/`mvcMatchers` (removed in 6.0), `authorizeRequests` and `.and()` (removed in 7.0) [7][64].
- Putting `/**` before specific matchers. First match wins [12].
- Forgetting that defining your own `SecurityFilterChain` turns off Boot's default actuator security [22].
- Expecting the 403 reason in the response body. Turn on TRACE logging instead [9].

**Senior interview angles**
- "Why does `DelegatingFilterProxy` exist?" Lifecycle mismatch between the container and the Spring context, plus lazy lookup [9].
- "401 vs 403: who decides?" `ExceptionTranslationFilter`, based on exception type and whether the user is anonymous [9].
- "How do you debug an unexpected 403?" TRACE logs; check whether CSRF rejected a POST; check ERROR dispatch; check matcher order [9][12].
- "Two chains, one request: which runs?" The first match only [9].

**Interactive visual idea**: *Filter-chain request walker.* Pick a request preset (GET /api/catalog anonymous; POST /api/orders without CSRF on a session app; POST /api/orders with an expired JWT; GET /api/admin as ROLE_USER; OPTIONS preflight). Animate it through `DelegatingFilterProxy` → `FilterChainProxy` (chain selection by matcher) → each filter. Light up the filter that short-circuits and show the final status: 200/401/403, plus the `WWW-Authenticate` header for bearer failures.

### C2. Authentication: AuthenticationManager, providers, UserDetailsService, passwords

**Key facts**
- `Authentication` serves two roles. Before authentication it is the input (`isAuthenticated()=false`). After, it is the result, holding principal, credentials and authorities [10].
- `ProviderManager` (the usual `AuthenticationManager`) loops over `AuthenticationProvider`s. Each one can succeed, fail, or abstain. If none can handle the token type → `ProviderNotFoundException`. It can fall back to an optional **parent** manager [10].
- `ProviderManager` **erases credentials** on the returned `Authentication` by default. This can break caches of `UserDetails` objects [10].
- `DaoAuthenticationProvider` = `UserDetailsService` + `PasswordEncoder`. `JwtAuthenticationProvider` handles bearer JWTs [10][16].
- Passwords: `PasswordEncoderFactories.createDelegatingPasswordEncoder()` stores `{id}hash`. It encodes new passwords with the current default and verifies any stored id. Legacy hashes can be migrated by adding the prefix (e.g. `{bcrypt}$2a$10$…`) [11].
- Tune the adaptive hash so verification takes **about 1 second**. Then trade the password for a short-lived credential (session or token) and do not re-verify the password on every request [11].
- Encoders: bcrypt (default strength 10), Argon2 (needs BouncyCastle), PBKDF2 (pick when FIPS is required), scrypt. Spring Security 7.0 added **Password4j**-based encoders, including Argon2, bcrypt and Balloon hashing [11][7].
- Timing-attack defence: `DaoAuthenticationProvider` still runs `matches` against a dummy hash when the user does not exist [11].
- 7.0 added core **multi-factor authentication** support and `Authentication.Builder` [7].

**Internals**
- `AbstractAuthenticationProcessingFilter` success path: `SessionAuthenticationStrategy` (session-fixation defence) → set context → remember-me → publish event → success handler. Failure path: clear context → failure handler [10].
- Session fixation default is `changeSessionId` [17].

**Trade-offs**
- bcrypt is ubiquitous, but it truncates input at 72 bytes (ASSUME, not verified this phase). Argon2id is memory-hard (REC per OWASP; not fetched). PBKDF2 is the FIPS choice [11].
- The higher the work factor, the slower login gets and the cheaper it becomes for an attacker to exhaust CPU (a DoS vector). Pair it with rate limiting.

**Worked example**
```java
@Bean PasswordEncoder passwordEncoder() {
  return PasswordEncoderFactories.createDelegatingPasswordEncoder(); // {bcrypt} by default (ASSUME; docs examples use bcrypt)
}
@Bean UserDetailsService users(UserRepository repo) {
  return username -> repo.findByEmail(username)
      .map(u -> User.withUsername(u.email()).password(u.passwordHash())   // stored as "{bcrypt}$2a$..."
                    .roles(u.roles().toArray(String[]::new)).build())
      .orElseThrow(() -> new UsernameNotFoundException(username));
}
```

**Common mistakes**
- Using `NoOpPasswordEncoder` outside demos [11].
- Calling `SecurityContextHolder.getContext().setAuthentication(...)` instead of creating a new context (race risk) [10].
- Forgetting to save the context explicitly after custom login code in 6+ [17].
- Revealing "user not found" vs "wrong password".

**Senior interview angles**: Why does `DelegatingPasswordEncoder` exist? Algorithm agility and migration. Why is a slow hash good, and where do you not want it (per-request API auth)? What does `ProviderManager`'s parent do with multiple chains? Explain credential erasure and its effect on caching.

**Interactive visual idea**: *Password-hash cost slider.* Pick an algorithm and cost; show the estimated verify time and guesses/second for an attacker. Show the `{id}` prefix routing inside `DelegatingPasswordEncoder` and an "upgrade on login" flow (the upgrade path itself is unverified, see E).

### C3. SecurityContextHolder and its strategies

**Key facts**
- The default strategy is `MODE_THREADLOCAL`. Alternatives are `MODE_INHERITABLETHREADLOCAL` (child threads copy the context) and `MODE_GLOBAL` (one context per JVM, for desktop apps) [10].
- Most apps should keep the default [10]. `FilterChainProxy` clears the context after each request, which prevents leaks across pooled threads [9].

**Trade-offs / internals**
- The ThreadLocal makes the context cheap and implicit. The catch is async code: thread pools reuse threads, so the inheritable mode gives stale or wrong identities with pools (HYPO, a known issue).
- With virtual threads the ThreadLocal still works per virtual thread. Spring is moving to explicit propagation (Micrometer context-propagation). ASSUME, not verified this phase.

**Common mistakes**: Reading the context in an `@Async` method and getting null. Using `MODE_INHERITABLETHREADLOCAL` with an executor.

**Interview angle**: How does the identity reach the service layer without a parameter? ThreadLocal. What breaks it? Thread hops. Link to Java M5 ThreadLocal (PDF p25–26) and ScopedValue (Phase 1 O9).

**Visual idea**: Fold into the C1 walker as a "thread lane" showing the context set, read and cleared, then a second lane for an async hop where it goes missing.

### C4. Authorization: `authorizeHttpRequests`, `AuthorizationManager`, method security

**Key facts**
- `authorizeHttpRequests` installs `AuthorizationFilter`, which is **last** in the chain. Rules are evaluated in order and the first match wins [12].
- The docs recommend ending with `anyRequest().denyAll()` (an allowlist) or at least `authenticated()` [12].
- `hasRole("ADMIN")` checks `ROLE_ADMIN`; `hasAuthority` checks the raw string. JWT scopes become `SCOPE_x` authorities [12][16].
- `access(AuthorizationManager)` plugs in custom or external policy (e.g. OPA) and is preferred over SpEL strings [12].
- Compared with legacy `authorizeRequests`/`FilterSecurityInterceptor`: simpler API, **deferred** `Authentication` lookup (the session is read only if a rule needs it), and bean-based config [12].
- `@EnableMethodSecurity` replaces the deprecated `@EnableGlobalMethodSecurity`. `prePostEnabled` defaults to true; `@Secured` and JSR-250 annotations are opt-in. It is built on native Spring AOP [13].
- `@PostAuthorize` runs **after** the method, so do not use it on methods that write [13]. `@PostFilter` filters in memory; push filtering to the query where possible [13].
- Multiple method-security annotations on one method are ANDed. Interceptor order: `@PreFilter`=100, `@PreAuthorize`=200, … Use the `offset` attribute to order them against `@Transactional` [13].
- Newer features: meta-annotation templates (`@HasRole("ADMIN")`), `@AuthorizeReturnObject`, `@HandleAuthorizationDenied` for masking or fallback values [13]. 7.0 added `AuthorizationManagerFactory` and `AllAuthoritiesAuthorizationManager` [7].

**Internals**: Method security uses a proxy, so a **self-invocation bypasses it**. HYPO from the proxy design, the same pitfall as `@Transactional`; the docs page excerpt did not state it explicitly.

**Trade-offs**
- URL rules are coarse, centralised and cheap. Method rules are fine-grained and close to the domain, but scattered.
- REC: use both. URL rules give a default-deny backstop; method rules handle ownership checks (IDOR, OWASP A01).

**Worked example**
```java
@Service
class OrderService {
  @PreAuthorize("hasAuthority('SCOPE_orders.read') and #customerId == authentication.name")
  List<Order> ordersFor(String customerId) { … }

  @PostAuthorize("returnObject.ownerId == authentication.name")   // read-only method
  Order find(UUID id) { … }
}
```

**Common mistakes**: Mixing up `hasRole("ROLE_ADMIN")` and `hasAuthority`. Leaving no catch-all rule. Calling a secured method from inside the same bean. Using `@PostAuthorize` on writes [12][13].

**Senior interview angles**: Design ownership checks without N+1 queries. Explain why `AuthorizationFilter` is last. Compare `AccessDecisionManager`/voters (legacy, moved to `spring-security-access` in 7.0 [7]) with `AuthorizationManager`.

**Visual idea**: *Rule-order puzzle.* Drag matchers into order, then fire sample requests and see which rule matched. A wrong order shows a leak.

### C5. CSRF, CORS, sessions vs stateless tokens

**Key facts**
- CSRF protection is recommended "for any request that could be processed by a browser by normal users." Disabling it is reasonable for **non-browser-only** services [14].
- Stateless does not mean safe. If auth rides on cookies or HTTP Basic, the browser attaches it automatically, so CSRF still applies. The token must be in a part of the request the browser does not add automatically [14].
- Safe methods (GET/HEAD/OPTIONS/TRACE) must not change state [14].
- SameSite cookies are defence in depth, not the only protection [14].
- 7.0 adds `csrf.spa()` for SPA setups [7].
- CORS must run **before** authentication, because preflight requests carry no cookies. Enable it with `http.cors(withDefaults())` plus a `CorsConfigurationSource` bean, or reuse the MVC config. `PreFlightRequestFilter` handles preflight early [15].
- `SessionCreationPolicy.STATELESS` → `NullSecurityContextRepository`, and no request caching in the session [17].
- Concurrent session control: `maximumSessions(1)` needs an `HttpSessionEventPublisher` bean [17].

**Trade-offs: session cookie vs JWT bearer**
- Sessions: easy revocation and small cookies. Costs are server state (needs Spring Session/Redis to scale out) and CSRF protection.
- JWT: no server state and verifiable at every hop. Costs are revocation (short expiry plus refresh), token size, and leakage risk if stored in JS-accessible storage.
- **BFF pattern**: the SPA holds only a session cookie; a backend-for-frontend holds the tokens. HYPO/REC; RFC 9700 favours code flow plus PKCE and sender-constrained tokens [18].

**Common mistakes**
- Using `csrf.disable()` "because it's a REST API" while authenticating with cookies.
- `allowedOrigins("*")` together with credentials.
- Disabling CORS in Security to "fix" CORS errors; the docs warn against this [15].

**Interview angles**: When is CSRF irrelevant? Bearer header plus no ambient credentials. Why is a JWT in localStorage risky? XSS. Explain the preflight flow.

**Visual idea**: *CSRF attack sandbox.* An evil.com page submits a form to bank.com. Toggle auth type (session cookie, Basic, bearer header), SameSite and CSRF token, and show whether the forged request succeeds.

### C6. OAuth 2.0 / OIDC: resource server, client/login, PKCE, Authorization Server

**Key facts (standards)**
- JWT registered claims: `iss`, `sub`, `aud`, `exp`, `nbf`, `iat`, `jti`. A JWT is either a JWS (signed) or a JWE (encrypted). `alg=none` means unsecured [72].
- PKCE: the client makes a random `code_verifier` (43–128 chars) and sends `code_challenge = BASE64URL(SHA256(verifier))` with `S256`. At the token endpoint it proves possession with the verifier. This stops intercepted authorization codes from being redeemed [60].
- RFC 9700 (OAuth Security BCP, Jan 2025):
  - password grant **MUST NOT** be used; implicit SHOULD NOT;
  - PKCE for public clients (recommended for confidential clients);
  - exact redirect-URI matching;
  - refresh tokens for public clients must be sender-constrained or rotated;
  - sender-constrained access tokens (mTLS/DPoP) SHOULD be used;
  - access tokens SHOULD be audience-restricted [18].
- OAuth 2.1 consolidates these rules but is **still a draft** [19].

**Key facts (Spring)**
- Resource server: setting `spring.security.oauth2.resourceserver.jwt.issuer-uri` is enough. Discovery is **deferred to the first request** (`SupplierJwtDecoder`), so startup does not depend on the IdP. `jwk-set-uri` skips discovery [16].
- Validation checks: signature (JWKS, keys rotated automatically), `exp`/`nbf` with **60 s clock skew**, and `iss`. **`aud` is NOT validated by default.** Add it with the `audiences` property or a `JwtClaimValidator` [16].
- `NimbusJwtDecoder` trusts **RS256 only** by default [16].
- The `scope`/`scp` claim becomes `SCOPE_*` authorities. Customise with `JwtGrantedAuthoritiesConverter` (claim name, prefix) or `DelegatingJwtGrantedAuthoritiesConverter` to combine scopes and roles [16].
- `getName()` = `sub` [16].
- OAuth2 login: register clients under `spring.security.oauth2.client.registration.*`. `CommonOAuth2Provider` presets exist for Google, GitHub, Facebook, X and Okta. Default redirect is `{baseUrl}/login/oauth2/code/{registrationId}`. The `openid` scope switches on OIDC (ID token, `OidcUser`) [58].
- Client PKCE: `requireProofKey` defaults to true for `authorization_code` [59].
- 7.0 removed the password grant, added OAuth2 support for HTTP Service Clients (`@ClientRegistrationId`) and Dynamic Client Registration, and made PKCE the default in the Authorization Server [7].
- 7.2: opaque-token introspectors now send form-urlencoded content [8].
- Spring Authorization Server now lives inside Spring Security (same artifactId) [57].

**Trade-offs**
- JWT (local validation, fast, no revocation) vs opaque token plus introspection (revocable, one network call per request, cacheable).
- Build your own auth server (Spring Security AS) vs a managed IdP (Keycloak/Okta/Entra). REC for most teams: managed IdP.

**Worked example (resource server with audience and roles)**
```yaml
spring.security.oauth2.resourceserver.jwt:
  issuer-uri: https://idp.example.com/realms/shop
  audiences: orders-api
```
```java
@Bean JwtAuthenticationConverter jwtAuthConverter() {
  var scopes = new JwtGrantedAuthoritiesConverter();                 // SCOPE_*
  var roles  = new JwtGrantedAuthoritiesConverter();
  roles.setAuthoritiesClaimName("roles"); roles.setAuthorityPrefix("ROLE_");
  var conv = new JwtAuthenticationConverter();
  conv.setJwtGrantedAuthoritiesConverter(new DelegatingJwtGrantedAuthoritiesConverter(scopes, roles));
  return conv;
}
```

**Common mistakes**
- Not validating `aud`: a token minted for service A is then accepted by service B [16][18].
- Accepting `alg=none` or HS256 with a shared secret across services.
- Treating an ID token as an access token.
- Long-lived access tokens with no rotation.
- Using the implicit flow in SPAs [18].

**Senior interview angles**
- Authorization code + PKCE step by step. Why PKCE even for confidential clients? Code injection defence [18].
- How do key rotation and `kid` work?
- How do you revoke a JWT? Short TTL, deny-list by `jti`, or opaque tokens.
- OAuth2 (authorisation) vs OIDC (authentication).
- Token relay through a gateway vs token exchange.

**Visual idea**: *PKCE sequence step-through.* Browser → client → auth server → token endpoint → resource server. Each step reveals its parameters (`code_challenge`, `state`, `code`, `code_verifier`, the JWT claims). An "attacker intercepts code" toggle shows the redemption failing without the verifier, and an "aud mismatch" toggle shows the resource server returning 401.

### C7. OWASP Top 10:2025 mapped to Spring

**Key facts**: 2025 list:
- A01 Broken Access Control (now includes SSRF)
- A02 Security Misconfiguration (up from #5)
- A03 Software Supply Chain Failures (widened from A06:2021)
- A04 Cryptographic Failures
- A05 Injection
- A06 Insecure Design
- A07 Authentication Failures
- A08 Software or Data Integrity Failures
- A09 Security Logging & Alerting Failures
- A10 Mishandling of Exceptional Conditions (new) [20]

**Spring mapping (REC)**

| OWASP category | Spring angle |
|---|---|
| A01 | Default-deny rules, method-level ownership checks, `aud` validation [12][13][16] |
| A02 | Exposing `env`/`heapdump`/`*` actuator endpoints. Defaults are safe: `health` only, heapdump `none` [22][23] |
| A03 | Dependency/BOM hygiene. Spring Cloud 2026.0 shipped a batch of CVE fixes (Gateway, Config, Kubernetes, Stream, Eureka) [5] |
| A04 | `DelegatingPasswordEncoder` [11] |
| A05 | Parameterised JPA/JDBC (link to Hibernate/Database modules) |
| A07 | MFA (7.0), session-fixation defence [7][17] |
| A09 | Audit events plus structured logs [22][27] |
| A10 | Fail closed: e.g. `AuthorizationManager` returning null/abstain must not grant access (HYPO); resilience fallbacks must not leak errors |

**Visual idea**: A 2021 → 2025 "rank shift" diagram with Spring mitigations on hover.

### C8. Spring Cloud landscape (Cloud 2026.0 "Paddington")

**Key facts**
- **Config**: `spring.config.import=optional:configserver:` (Config Data API). The bootstrap context is legacy and off by default since 2020.0 [35][49].
  - Without `optional:` startup fails fast if the server is down. Retry defaults: 6 attempts, 1 s initial, ×1.1 [49].
  - Since Config 5.1, retry no longer uses Spring Retry, so set `spring.cloud.config.retry.enabled=true` [49].
  - Refresh scope is unsupported in native images [49].
  - 2026.0 added OAuth2 client auth and GCS backend, plus CVE fixes [5].
- **Discovery**:
  - Eureka (still maintained in Spring Cloud Netflix 5.1.0) [62][5].
  - Consul, Zookeeper [3].
  - On Kubernetes: Spring Cloud Kubernetes `DiscoveryClient` (fabric8, k8s Java client, or HTTP discovery server) [50]. HYPO: plain K8s Service DNS is often enough if you do not need instance metadata.
- **Gateway**: Server WebFlux (reactive, Netty) or Server Web MVC (servlet; works well with virtual threads, HYPO), plus Proxy Exchange [32].
  - 2025.0 renamed artifacts and property prefixes (`spring.cloud.gateway.server.webflux.*`) [33].
  - `X-Forwarded-*` handling is off by default unless `trusted-proxies` is set [33].
  - 2026.0 gave Gateway MVC WebSocket support and a local response cache [5].
- **LoadBalancer** (replaced Ribbon):
  - Round-robin by default; also random, weighted, zone-preference, health-check, same-instance, request-based sticky, hint, subset, api-version [48].
  - Instance-list cache defaults to 35 s TTL. Disable it if discovery already caches (Eureka) [48].
  - Used through `@LoadBalanced` `RestClient.Builder`/`WebClient.Builder`, or HTTP Service Clients with `lb://` [48].
- **CircuitBreaker** (replaced Hystrix): an abstraction with a Resilience4j implementation. Starters are `spring-cloud-starter-circuitbreaker-resilience4j` and `…-reactor-resilience4j` [46]. Configure via `Customizer<Resilience4JCircuitBreakerFactory>` [47].
- **OpenFeign**: feature-complete. Migrate to Spring HTTP Service Clients (`@HttpExchange` + `@ImportHttpServices` groups) [31][51].
- **Stream**: binder abstraction with functional `Supplier/Function/Consumer` bindings [52]. Bus merged into Stream in 2026.0 [5]. The details of the functional model are ASSUME (see E).
- **Netflix removals**: Hystrix → CircuitBreaker/Resilience4j, Ribbon → LoadBalancer, Zuul 1 → Gateway, Archaius 1 → Boot config + Config Server. Maintenance mode from Greenwich (Dec 2018); removed in 2020.0 (Dec 2020) [34][35].

**Trade-offs**
- Spring Cloud vs platform-native (Kubernetes + service mesh): discovery, load balancing, retries and mTLS can live in the mesh/sidecar. Spring Cloud adds value for app-level semantics (fallbacks, config refresh) or outside K8s. REC: teach "pick one layer per concern" to avoid double retries.
- Gateway WebFlux vs MVC: WebFlux has the most mature filter set and handles high concurrency with few threads. MVC uses a familiar blocking model and is simpler to debug (HYPO; not benchmarked).

**Worked example (HTTP Service Client + load balancing)**
```java
@HttpExchange("/inventory")
interface InventoryApi {
  @GetExchange("/{sku}") Stock stock(@PathVariable String sku);
}
@Configuration
@ImportHttpServices(group = "inventory", types = InventoryApi.class)
class ClientsConfig {}
```
```yaml
spring.http.serviceclient.inventory.base-url: lb://inventory-service   # ASSUME property path; LB docs confirm lb:// support for HTTP Service Clients [48]
```

**Common mistakes**
- Tutorials still using `@EnableHystrix`, `@EnableZuulProxy`, `@RibbonClient`, `bootstrap.yml` or Sleuth (all legacy).
- Retrying at the client, the gateway and the mesh all at once (retry storms).
- Unbounded `@RefreshScope` usage.

**Senior interview angles**: Client-side vs server-side load balancing. Eureka's AP design (self-preservation; ASSUME). Why was Hystrix replaced? Thread-pool isolation overhead, maintenance mode [34]. When would you not use Spring Cloud on Kubernetes?

**Visual idea**: *Microservice map* (extends Phase 1 V20). Clicking Gateway, Config, Discovery, LB or CB shows the 2026 Spring project, the legacy Netflix equivalent with its removal date, and the K8s-native alternative.

### C9. Resilience4j and Framework 7 core resilience

**Key facts: CircuitBreaker**
- States are CLOSED → OPEN → HALF_OPEN. There are also METRICS_ONLY, DISABLED and FORCED_OPEN [38].
- OPEN rejects calls with `CallNotPermittedException` [38].
- Sliding window types [38]:
  - COUNT_BASED: circular array of the last N calls.
  - TIME_BASED: N one-second buckets holding aggregates.
  - Both give O(1) snapshots.
- The circuit opens when the failure-rate **or** the slow-call-rate threshold is met, but only after `minimumNumberOfCalls` calls [38].
- Defaults [38]:
  - failureRate 50%
  - slowCallRate 100%, slowCallDuration 60 s
  - window COUNT_BASED with size 100, minCalls 100
  - waitInOpen 60 s, halfOpen permitted calls 10
  - automatic OPEN→HALF_OPEN transition off

**Key facts: other modules**
- **Retry**: maxAttempts 3, **including the first call**; wait 500 ms. Interval functions support exponential and randomised backoff. Use `retryExceptions`/`ignoreExceptions` [40].
- **RateLimiter**: limitForPeriod 50 per limitRefreshPeriod 500 ns, timeout 5 s. Over the limit throws `RequestNotPermitted`. `AtomicRateLimiter` is the default implementation [41].
- **Bulkhead**: semaphore (maxConcurrentCalls 25, maxWait 0) or fixed thread pool (queue 100) [39].
- **TimeLimiter**: wraps a `Future`/`CompletionStage`. Non-blocking use needs a scheduler [42].

**Key facts: Spring Boot integration**
- Default aspect order is `Retry(CircuitBreaker(RateLimiter(TimeLimiter(Bulkhead(fn)))))` [43].
- Fallback method: same class, same signature plus an exception parameter. The closest exception-type match wins [43].
- CB health indicators are off by default, because an open breaker would mark the whole app DOWN [43].

**Key facts: Framework 7 core resilience**
- `@Retryable` defaults: maxRetries 3 (so up to 4 invocations), 1 s delay [45].
- It also supports jitter, multiplier, maxDelay, and Reactor types [45].
- `@ConcurrencyLimit` is a simple bulkhead, notably for virtual threads. Enable both with `@EnableResilientMethods` [45].

**Internals**
- CB state lives in an `AtomicReference`. Window updates are synchronized, but the protected call itself is **not** in the critical section, so all callers pass through in CLOSED [38].
- 2.3.0 swapped `synchronized` for `ReentrantLock` to avoid virtual-thread pinning [44].

**Trade-offs and config guidance**
- **Small window**: reacts fast but is noisy and flaps. **Large window**: stable but slow to react.
- Set `minimumNumberOfCalls` low enough for low-traffic endpoints, or the breaker never opens.
- Set `slowCallDurationThreshold` below the caller's timeout so slowness counts *before* timeouts pile up (REC).
- Retry **outside** the CB (the default order) means each retry is recorded and can trip the breaker. Retrying only idempotent operations with jitter avoids thundering herds (REC).
- Semaphore bulkheads are cheap. Thread-pool bulkheads isolate blocking calls but cost threads and context switches.

**Worked example**
```yaml
resilience4j:
  circuitbreaker:
    configs:
      default:
        sliding-window-type: COUNT_BASED
        sliding-window-size: 20
        minimum-number-of-calls: 10
        failure-rate-threshold: 50
        slow-call-duration-threshold: 2s
        slow-call-rate-threshold: 80
        wait-duration-in-open-state: 30s
        permitted-number-of-calls-in-half-open-state: 5
        record-exceptions: [java.io.IOException, java.util.concurrent.TimeoutException]
        ignore-exceptions: [com.example.shop.InvalidSkuException]
    instances:
      inventory: { base-config: default }
  retry:
    instances:
      inventory:
        max-attempts: 3            # includes the first call
        wait-duration: 200ms
        enable-exponential-backoff: true
        exponential-backoff-multiplier: 2
        retry-exceptions: [java.io.IOException]
```
```java
@Service
class StockService {
  private final InventoryApi api;
  StockService(InventoryApi api) { this.api = api; }

  @CircuitBreaker(name = "inventory", fallbackMethod = "unknownStock")
  @Retry(name = "inventory")
  public Stock stock(String sku) { return api.stock(sku); }

  Stock unknownStock(String sku, CallNotPermittedException e) { return Stock.unknown(sku); } // breaker open
  Stock unknownStock(String sku, Exception e)                 { return Stock.unknown(sku); } // other failures
}
```
Simple alternative with no extra dependency (Framework 7): `@Retryable(includes = IOException.class, maxRetries = 2, delay = 200, multiplier = 2, jitter = 50)` plus `@ConcurrencyLimit(20)` and `@EnableResilientMethods` [45].

**Common mistakes**
- Counting 4xx business errors as failures (use `ignoreExceptions`).
- Retrying non-idempotent POSTs.
- Retry × replicas × layers = load amplification.
- A fallback that silently hides an outage (no metric or alert).
- Annotating a private method or self-invoking it, so the proxy is bypassed (ASSUME; same AOP rule as C4).
- Expecting the CB to cap concurrency [38].

**Senior interview angles**
- Walk through the state machine with numbers.
- COUNT_BASED vs TIME_BASED for bursty traffic.
- Why HALF_OPEN permits only N calls.
- How retry and breaker interact (ordering).
- Bulkhead vs rate limiter: concurrency vs throughput.
- How do virtual threads change bulkheading? Threads stop being the scarce resource, so explicit concurrency limits matter more [45].

**Interactive visual idea**: *Circuit-breaker simulator.*
- Sliders: failure %, latency, window type/size, minCalls, thresholds, wait-in-open.
- A stream of call dots fills the sliding window (ring buffer or second-buckets).
- The live state badge shows CLOSED/OPEN/HALF_OPEN, with fallbacks counted.
- A retry toggle shows the amplification. A bulkhead toggle shows rejected concurrent calls.

### C10. Spring Boot Actuator

**Key facts**
- Endpoints include `health`, `info`, `metrics`, `prometheus`, `env`, `configprops`, `loggers`, `beans`, `conditions`, `mappings`, `threaddump`, `heapdump`, `httpexchanges`, `scheduledtasks`, `startup`, `sbom` (ASSUME: `sbom` exists since 3.3, not in the fetched excerpt) and `shutdown` [22].
- Default exposure is **`health` only** over web and JMX [22].
- Access model (since 3.4): `management.endpoint.<id>.access` (none/read-only/unrestricted), `management.endpoints.access.default`, and `management.endpoints.access.max-permitted` as a global cap [22][29].
- Inaccessible endpoints are removed from the context entirely [22].
- `heapdump` defaults to `none` (3.5) and `shutdown` is off by default [22][23].
- With Spring Security and **no custom chain**, Boot secures every actuator endpoint except health. A custom chain turns that off, so match with `EndpointRequest.toAnyEndpoint()` yourself [22].
- CSRF blocks POST to `loggers`/`shutdown` unless handled [22].
- `env`/`configprops` values are masked (`******`) by default. `show-values` can be `never`/`when-authorized`/`always` [22].
- Health:
  - `show-details` defaults to `never` [22].
  - DOWN and OUT_OF_SERVICE map to HTTP 503 [22].
  - Health groups are served at `/actuator/health/<group>` [22].
  - Liveness/readiness are at `/actuator/health/liveness|readiness`. They can also be exposed on the main port as `/livez`, `/readyz` [22].
  - **Liveness must not check external systems**; readiness may include chosen checks [22].
- Boot 4.0: the SSL health indicator reports `expiringChains` [24]. Boot 4.2: customising liveness/readiness groups no longer drops their default members [67].

**Trade-offs**
- A separate management port (`management.server.port`) isolates ops traffic, but probes then hit a different connector than real traffic. That is why `additional-path` on the main port exists (HYPO from [22]).
- Rich health details help ops but leak topology (OWASP A02).

**Worked example**
```yaml
management:
  endpoints.web.exposure.include: health,info,prometheus
  endpoint:
    health:
      show-details: when-authorized
      roles: OPS
      group.readiness.include: readinessState,db
      probes.add-additional-paths: true     # /livez and /readyz on the app port
  info.git.mode: simple
```

**Common mistakes**
- `include: "*"` in production.
- Putting the DB check into liveness, which causes a restart storm when the DB blips.
- Forgetting CSRF/authorization on `POST /actuator/loggers`.
- Exposing `heapdump`: a heap dump contains secrets in memory.

**Senior interview angles**: Liveness vs readiness vs startup probes and what each should check. How would you change log levels at runtime safely? Why is `heapdump` sensitive?

**Visual idea**: *Probe simulator.* A K8s pod timeline; inject "DB down" and "deadlock". Show the readiness → traffic removed vs liveness → restart decision, and how a wrong probe config causes cascading restarts.

### C11. Observability: Micrometer metrics, Micrometer Tracing, OpenTelemetry, structured logs, correlation IDs

**Key facts: metrics**
- Meter types: Counter, Gauge, Timer, DistributionSummary, LongTaskTimer, FunctionCounter, FunctionTimer, TimeGauge [55].
- A meter's identity is its name plus its tags [55].
- Names are dot-lowercase (e.g. `http.server.requests`) and each registry converts them (Prometheus `http_server_requests_seconds…`) [54].
- **Cardinality**: unbounded user-supplied tag values (raw URIs, user IDs) blow up series counts. Normalise them, e.g. 404 → `NOT_FOUND` [54].
- Add common tags before binders register [54].
- Client-side percentiles **cannot be aggregated** across instances. Percentile histograms can, with Prometheus `histogram_quantile` [56].

**Key facts: tracing**
- Micrometer Tracing (successor to Sleuth) bridges to OpenTelemetry (OTLP) or Brave (Zipkin) [26][37].
- Default sampling is **10%** (`management.tracing.sampling.probability`) [26].
- traceId/spanId go into the MDC and into a default log correlation pattern. Keys are customisable since 4.2 [26][67].
- Baggage: `remote-fields`, `correlation.fields`, `tag-fields` [26].
- Trace propagation works only through **auto-configured** `RestClient.Builder`/`WebClient.Builder`, not `RestClient.create()` [26].

**Key facts: Observation API and OpenTelemetry in Boot 4**
- One `Observation` can produce both a timer metric and a span [25][26].
- `spring-boot-starter-opentelemetry` (Boot 4.0) bundles:
  - the OTel API;
  - `micrometer-registry-otlp` for metrics;
  - `micrometer-tracing-bridge-otel` for traces [25].
- Properties [25][67]:
  - `management.otlp.metrics.export.url`
  - `management.opentelemetry.tracing.export.otlp.endpoint`
  - `management.opentelemetry.logging.export.otlp.endpoint`
  - Boot 4.2 shared `management.opentelemetry.otlp.endpoint|headers|compression`
- Logs to OTLP need the OTel Logback appender, which is still alpha [25].
- The Spring blog ranks the options: Boot starter (preferred) > OTel Java agent (zero code, but version coupling and native/AOT friction) > the OTel project's own Spring starter [25].
- Boot 4.2: `management.observations.conventions=open-telemetry` turns on stable OTel semantic conventions (metric/span names change) [67].
- Boot 4.0 renamed `management.tracing.enabled` → `management.tracing.export.enabled` [24].

**Key facts: structured logging**
- Since 3.4: `logging.structured.format.console|file = ecs|gelf|logstash` [27][29].
- MDC entries, including trace IDs, become JSON fields. SLF4J `addKeyValue` pairs are included [27].
- You can customise members with `logging.structured.json.*` or write a custom `StructuredLogFormatter` [27].

**Correlation IDs (REC)**: Prefer the W3C `traceparent` traceId as the correlation ID instead of a home-grown `X-Correlation-Id`. If clients send their own business request ID, put it in baggage and copy it to the MDC via `management.tracing.baggage.correlation.fields` [26].

**Trade-offs**
- Sampling 100% costs money; 10% head sampling misses rare errors. Collector-side tail sampling keeps errors and slow traces (HYPO/REC; OTel collector not fetched).
- Prometheus pull vs OTLP push: pull is simple with K8s service discovery; push suits short-lived jobs and vendor neutrality.
- High-cardinality data belongs in traces/logs (exemplars), not metric tags.

**Worked example**
```yaml
spring.application.name: orders
management:
  tracing.sampling.probability: 0.1
  opentelemetry.otlp.endpoint: http://otel-collector:4318     # Boot 4.2 common setting [67]
  observations.conventions: open-telemetry                    # opt-in, Boot 4.2 [67]
logging.structured.format.console: ecs
```
```java
@Service
class CheckoutService {
  private final ObservationRegistry registry;
  CheckoutService(ObservationRegistry registry) { this.registry = registry; }

  Receipt checkout(Cart cart) {
    return Observation.createNotStarted("checkout", registry)
        .lowCardinalityKeyValue("payment.method", cart.paymentMethod())    // bounded set
        .highCardinalityKeyValue("cart.id", cart.id())                     // span only, never a metric tag
        .observe(() -> doCheckout(cart));
  }
}
```

**Common mistakes**
- Tagging metrics with userId or a raw path.
- Averaging p99s across pods.
- Building `RestClient` by hand and losing trace propagation [26].
- Logging the same exception at every layer.
- Treating logs as the only signal.

**Senior interview angles**
- The three pillars and how they link: exemplars and trace IDs in logs.
- RED/USE metrics.
- Why is Sleuth gone, and what replaced it [37]?
- Agent vs starter for OTel [25].
- How do you find which service is slow in a 6-hop request?

**Interactive visual idea**: *Trace waterfall plus cardinality calculator.*
- (a) A request fans out gateway → orders → inventory/payments. Click a span to see its attributes and the matching JSON log line (same traceId).
- (b) Pick tags for a metric and multiply their cardinalities to get the live series count, with a warning past a threshold.

### C12. 12-factor and graceful shutdown

**Key facts**
- The 12 factors are codebase, dependencies, **config in env**, backing services, build/release/run, **stateless processes**, port binding, concurrency, **disposability (fast startup, graceful shutdown)**, dev/prod parity, **logs as event streams**, admin processes [61].
- The site notes the text was last updated in 2017 [61].
- Graceful shutdown is on by default since 3.4. Tomcat, Jetty and Reactor Netty stop accepting new requests, and in-flight requests finish within `spring.lifecycle.timeout-per-shutdown-phase` [28][29]. ASSUME: the default timeout is 30 s.
- Kubernetes: add a `preStop` sleep (native `sleep` action on K8s 1.32+) so endpoints are deregistered before SIGTERM. Keep `terminationGracePeriodSeconds` (default 30 s) larger than the shutdown phase [30].

**Interview angles**: What happens between `kubectl delete pod` and process exit? Why do you still get 502s without a preStop hook [30]? Map each factor to a Spring feature: Config Data/env, Actuator, structured stdout logs, Buildpacks.

**Visual idea**: *Pod shutdown timeline.* Endpoint removal, preStop sleep, SIGTERM, graceful drain, SIGKILL. Sliders for each duration show dropped requests when they are misordered.

---

## D. Conflicts between sources

| # | Topic | View 1 | View 2 | Trusted & why |
|---|---|---|---|---|
| D1 | When was `RestTemplate` deprecated? | Framework reference: "As of Spring Framework 7.0, `RestTemplate` is deprecated" [51] | Boot 4.2 release notes: "Spring Framework 7.1 deprecates `RestTemplate`" and Boot 4.2 deprecates its support [67] | HYPO: 7.0 announced the deprecation and 7.1 applied the formal `@Deprecated`. Teach it as "deprecated in the Framework 7 line, formally from 7.1 / Boot 4.2". Both are primary sources; [67] is the more specific |
| D2 | Old Gateway starter name | Northfields blog: `spring-cloud-starter-gateway-server` → `…-server-webflux` [33] | OpenRewrite recipe (secondary, via search): `spring-cloud-starter-gateway` → `…-server-webflux` | Trust the official blog [33]. Teach only the new names; both old names are legacy |
| D3 | Does Boot export OTel metrics? | Boot 4.0 notes and blog: the starter exports metrics and traces via OTLP [24][25] | Search snippet of the 4.2 docs: Boot "does not provide automatic exporting of OpenTelemetry metrics or logs" | Not a real conflict. Metrics are exported by **Micrometer's** `OtlpMeterRegistry`, not the OTel SDK metrics API [25]. Teach "Micrometer instruments, OTLP transports" |
| D4 | OWASP Top 10:2025 finality | The Register: list final, write-up in preview [21] | Other secondary coverage: November release was a release candidate with feedback until 20 Nov 2025 (search results) | The official site presents it as the 2025 release [20]. Use OWASP's own category names and numbers |
| D5 | Probes default | Boot 3.x docs: `probes.enabled` default false (auto-on only on K8s/CF) [71] | Boot 4 docs: enabled by default [22][70] | Both are correct for their versions. Teach the Boot 4 behaviour and mark the 3.x behaviour as legacy |
| D6 | Spring Security "latest" label | Project page shows 7.2.0 [1]; some doc pages and trackers show 7.1.x as latest (stale pages, per search) | Boot 4.2.0 BOM manages 7.2.0 [53] | Trust [1] + [53] |
| D7 | Resilience4j Boot 4 module name | Resilience4j releases: 2.4.0 supports Boot 4 [44] | Resilience4j docs still describe `resilience4j-spring-boot3` only [43]; a GitHub issue requests a `-boot4` module | Unresolved (see E1). Spring Cloud CircuitBreaker starters are the safe documented path on Boot 4 [46] |

---

## E. Uncertain items

- **E1 (UNCERTAIN)** The exact Resilience4j artifact for annotation-based use on Boot 4.x: `resilience4j-spring-boot3` vs a new `-boot4` module. I did not verify it on Maven Central. Check before publishing code. The `spring-cloud-starter-circuitbreaker-resilience4j` path is documented [46].
- **E2 (UNCERTAIN)** The property path for an HTTP Service Client group base URL in Boot 4 (`spring.http.serviceclient.<group>.base-url`). Inferred, not fetched. LB docs confirm only that an unset base URL defaults to `http://<groupName>` and that `lb://` works [48].
- **E3 (UNCERTAIN)** Java package of `EndpointRequest` and `HealthEndpoint` after Boot 4 modularisation. Not fetched.
- **E4 (UNCERTAIN)** Default id of `PasswordEncoderFactories.createDelegatingPasswordEncoder()`. The docs' examples use `bcrypt`, but the page did not state it explicitly [11]. The `upgradeEncoding` → `UserDetailsPasswordService` rehash-on-login flow was also not on the fetched page.
- **E5 (UNCERTAIN)** Default `spring.lifecycle.timeout-per-shutdown-phase` (believed 30 s). Not stated on the fetched page [28].
- **E6 (UNCERTAIN)** Spring Cloud Stream functional-model details (binding names `fn-in-0`; `@StreamListener`/`@EnableBinding` removed in 4.x). The fetched overview page did not contain them [52].
- **E7 (UNCERTAIN)** Resilience4j TimeLimiter defaults (1 s, cancelRunningFuture=true). Not on the fetched page [42].
- **E8 (UNCERTAIN)** OAuth 2.1 IESG status. The latest seen is draft -17 (Oct 2026), unconfirmed against the RFC index [19].
- **E9 (UNCERTAIN)** Exact OSS support end dates for Boot 3.5 / Security 6.5 / Cloud 2025.0. Not fetched. endoflife.date (secondary) listed the 2025.1 OSS end as April 2026, which looks wrong given patches kept shipping to Nov 2026 [4]. Check spring.io/projects/*#support before quoting dates.
- **E10 (UNCERTAIN)** Whether `@PreAuthorize` self-invocation bypass and async context loss are stated in the 7.2 docs. Both follow from the proxy and ThreadLocal designs (HYPO).
- **E11 (UNCERTAIN)** The CVE numbers listed in the Paddington post (CVE-2026-594xx). They were relayed by the fetch summary and not checked against the CVE database. Cite the post, not the numbers.

---

## F. Sources

All retrieved 2026-12-02.

1. Spring Security project page, Spring/Broadcom, https://spring.io/projects/spring-security (official)
2. Spring Boot project page, Spring, https://spring.io/projects/spring-boot (official)
3. Spring Cloud project page (release-train ↔ Boot table), Spring, https://spring.io/projects/spring-cloud (official)
4. Spring blog, Releases category listing, Spring, https://spring.io/blog/category/releases (official)
5. "Spring Cloud 2026.0.0 (aka Paddington) Has Been Released", Spring blog, https://spring.io/blog/2026/11/20/spring-cloud-2026-0-0-has-been-released (official)
6. "Spring Boot 4.2.0 available now", Spring blog, https://spring.io/blog/2026/11/19/spring-boot-4-2-0-available-now (official)
7. What's New in Spring Security 7.0, Spring, https://docs.spring.io/spring-security/reference/7.0/whats-new.html (primary)
8. What's New in Spring Security 7.2, Spring, https://docs.spring.io/spring-security/reference/whats-new.html (primary)
9. Spring Security: Servlet Architecture, Spring, https://docs.spring.io/spring-security/reference/servlet/architecture.html (primary)
10. Spring Security: Servlet Authentication Architecture, Spring, https://docs.spring.io/spring-security/reference/servlet/authentication/architecture.html (primary)
11. Spring Security: Password Storage, Spring, https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html (primary)
12. Spring Security: Authorize HttpServletRequests, Spring, https://docs.spring.io/spring-security/reference/servlet/authorization/authorize-http-requests.html (primary)
13. Spring Security: Method Security, Spring, https://docs.spring.io/spring-security/reference/servlet/authorization/method-security.html (primary)
14. Spring Security: CSRF, Spring, https://docs.spring.io/spring-security/reference/features/exploits/csrf.html (primary)
15. Spring Security: CORS, Spring, https://docs.spring.io/spring-security/reference/servlet/integrations/cors.html (primary)
16. Spring Security: OAuth 2.0 Resource Server JWT, Spring, https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html (primary)
17. Spring Security: Session Management, Spring, https://docs.spring.io/spring-security/reference/servlet/authentication/session-management.html (primary)
18. RFC 9700, Best Current Practice for OAuth 2.0 Security, IETF, https://datatracker.ietf.org/doc/rfc9700/ (primary/standard)
19. draft-ietf-oauth-v2-1 (OAuth 2.1), IETF datatracker, https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/ (primary; status seen via search results)
20. OWASP Top 10:2025 Introduction, OWASP, https://top10.owasp.org/2025/0x00_2025-Introduction (primary)
21. "OWASP Top 10: Broken access control still tops app security list", The Register, https://www.theregister.com/2025/11/11/new_owasp_top_ten_broken/ (secondary; via search snippet)
22. Spring Boot reference: Actuator Endpoints (4.2), Spring, https://docs.spring.io/spring-boot/reference/actuator/endpoints.html (primary)
23. Spring Boot 3.5 Release Notes, Spring/GitHub wiki, https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.5-Release-Notes (primary)
24. Spring Boot 4.0 Release Notes, Spring/GitHub wiki, https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Release-Notes (primary)
25. "OpenTelemetry with Spring Boot", Spring blog (18 Nov 2025), https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot/ (official)
26. Spring Boot reference: Tracing, Spring, https://docs.spring.io/spring-boot/reference/actuator/tracing.html (primary)
27. Spring Boot reference: Logging (Structured Logging), Spring, https://docs.spring.io/spring-boot/reference/features/logging.html (primary)
28. Spring Boot reference: Graceful Shutdown, Spring, https://docs.spring.io/spring-boot/reference/web/graceful-shutdown.html (primary)
29. Spring Boot 3.4 Release Notes, Spring/GitHub wiki, https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.4-Release-Notes (primary)
30. Spring Boot how-to: Deploying to the Cloud (Kubernetes), Spring, https://docs.spring.io/spring-boot/how-to/deployment/cloud.html (primary)
31. Spring Cloud OpenFeign reference 5.1.0, Spring, https://docs.spring.io/spring-cloud-openfeign/reference/ (primary)
32. Spring Cloud Gateway reference 5.1.0, Spring, https://docs.spring.io/spring-cloud-gateway/reference/ (primary)
33. "Spring Cloud 2025.0.0 (aka Northfields) has been released", Spring blog, https://spring.io/blog/2025/05/29/spring-cloud-2025-0-0-is-abvailable (official)
34. "Spring Cloud Greenwich.RC1 available now" (Netflix maintenance mode), Spring blog, https://spring.io/blog/2018/12/12/spring-cloud-greenwich-rc1-available-now (official)
35. Spring Cloud 2020.0 Release Notes, Spring Cloud/GitHub wiki, https://github.com/spring-cloud/spring-cloud-release/wiki/Spring-Cloud-2020.0-Release-Notes (primary)
36. "Spring Cloud 2020.0.0 (aka Ilford) Is Available", Spring blog, https://spring.io/blog/2020/12/22/spring-cloud-2020-0-0-aka-ilford-is-available (official; date via search result)
37. spring-cloud-sleuth README, Spring Cloud/GitHub, https://github.com/spring-cloud/spring-cloud-sleuth (primary)
38. Resilience4j CircuitBreaker, resilience4j.readme.io, https://resilience4j.readme.io/docs/circuitbreaker (primary)
39. Resilience4j Bulkhead, resilience4j.readme.io, https://resilience4j.readme.io/docs/bulkhead (primary)
40. Resilience4j Retry, resilience4j.readme.io, https://resilience4j.readme.io/docs/retry (primary)
41. Resilience4j RateLimiter, resilience4j.readme.io, https://resilience4j.readme.io/docs/ratelimiter (primary)
42. Resilience4j TimeLimiter, resilience4j.readme.io, https://resilience4j.readme.io/docs/timeout (primary)
43. Resilience4j Getting Started: Spring Boot 3, resilience4j.readme.io, https://resilience4j.readme.io/docs/getting-started-3 (primary)
44. Resilience4j releases, GitHub, https://github.com/resilience4j/resilience4j/releases (primary)
45. Spring Framework reference: Resilience Features, Spring, https://docs.spring.io/spring-framework/reference/core/resilience.html (primary)
46. Spring Cloud CircuitBreaker: Resilience4j starters (5.1.0), Spring, https://docs.spring.io/spring-cloud-circuitbreaker/reference/spring-cloud-circuitbreaker-resilience4j/starters.html (primary)
47. Spring Cloud CircuitBreaker: Default Configuration, Spring, https://docs.spring.io/spring-cloud-circuitbreaker/reference/spring-cloud-circuitbreaker-resilience4j/default-configuration.html (primary)
48. Spring Cloud Commons: Spring Cloud LoadBalancer (5.1.0), Spring, https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/loadbalancer.html (primary)
49. Spring Cloud Config: Client (5.1.0), Spring, https://docs.spring.io/spring-cloud-config/reference/client.html (primary)
50. Spring Cloud Kubernetes: DiscoveryClient (5.1.0), Spring, https://docs.spring.io/spring-cloud-kubernetes/reference/discovery-client.html (primary)
51. Spring Framework reference: REST Clients / HTTP Service Clients, Spring, https://docs.spring.io/spring-framework/reference/integration/rest-clients.html (primary)
52. Spring Cloud Stream: Application Model overview (5.1.0), Spring, https://docs.spring.io/spring-cloud-stream/reference/spring-cloud-stream/overview-application-model.html (primary)
53. Spring Boot 4.2 Managed Dependency Coordinates, Spring, https://docs.spring.io/spring-boot/appendix/dependency-versions/coordinates.html (primary)
54. Micrometer: Naming Meters, Micrometer, https://docs.micrometer.io/micrometer/reference/concepts/naming.html (primary)
55. Micrometer: Meters, Micrometer, https://docs.micrometer.io/micrometer/reference/concepts/meters.html (primary)
56. Micrometer: Histograms and Percentiles, Micrometer, https://docs.micrometer.io/micrometer/reference/concepts/histogram-quantiles.html (primary)
57. "Spring Authorization Server moving to Spring Security 7.0", Spring blog (11 Sep 2025), https://spring.io/blog/2025/09/11/spring-authorization-server-moving-to-spring-security-7-0/ (official)
58. Spring Security: OAuth 2.0 Login core configuration, Spring, https://docs.spring.io/spring-security/reference/servlet/oauth2/login/core.html (primary)
59. Spring Security: OAuth 2.0 Client core interfaces (`requireProofKey`), Spring, https://docs.spring.io/spring-security/reference/servlet/oauth2/client/core.html (primary)
60. RFC 7636, Proof Key for Code Exchange, IETF, https://datatracker.ietf.org/doc/html/rfc7636 (primary/standard)
61. The Twelve-Factor App, Adam Wiggins / Salesforce, https://12factor.net/ (primary)
62. Spring Cloud Netflix reference 5.1.0, Spring, https://docs.spring.io/spring-cloud-netflix/reference/ (primary)
63. "Spring Security without the WebSecurityConfigurerAdapter", Spring blog (21 Feb 2022), https://spring.io/blog/2022/02/21/spring-security-without-the-websecurityconfigureradapter (official)
64. "Remove WebSecurityConfigurerAdapter", PR #11923, spring-projects/spring-security GitHub, https://github.com/spring-projects/spring-security/pull/11923 (primary; via search snippet)
65. "v6.0.0 release notes no mention of WebSecurityConfigurerAdapter being removed", issue #12320, GitHub, https://github.com/spring-projects/spring-security/issues/12320 (primary; via search snippet)
66. Spring Security: Migrating to 7.0, Spring, https://docs.spring.io/spring-security/reference/migration/index.html (primary)
67. Spring Boot 4.2 Release Notes, Spring/GitHub wiki, https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.2-Release-Notes (primary)
68. Spring Boot System Requirements (4.2), Spring, https://docs.spring.io/spring-boot/system-requirements.html (primary)
69. "Spring Security 7.0.0, 6.5.7, 6.4.13 released", Spring blog (17 Nov 2025), https://spring.io/blog/2025/11/17/spring-security-releases/ (official)
70. Spring Boot 4.0.0-M3 Release Notes (probes on by default), GitHub wiki, https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0.0-M3-Release-Notes (primary; via search snippet)
71. Spring Boot 3.2.9 reference (`probes.enabled` default false), Spring, https://docs.spring.io/spring-boot/docs/3.2.9/reference/htmlsingle/ (primary; via search snippet)
72. RFC 7519, JSON Web Token, IETF, https://datatracker.ietf.org/doc/html/rfc7519 (primary/standard)

Not fetched this phase, so cite from the standard directly if used: RFC 6749 (OAuth 2.0), the OWASP Password Storage Cheat Sheet, and OpenTelemetry collector docs. No Baeldung or SEO blogs were used.

---

## G. Fetch failures

| URL | Error | Fallback |
|---|---|---|
| https://owasp.org/Top10/2025/0x00_2025-Introduction/ | 308 redirect to top10.owasp.org (not followed automatically) | Fetched https://top10.owasp.org/2025/0x00_2025-Introduction (OK) |
| https://docs.spring.io/spring-boot/4.2/appendix/dependency-versions/coordinates.html | 302 redirect to the unversioned URL | Fetched the unversioned URL (OK; it is Boot 4.2.0) |
| https://docs.spring.io/spring-security/reference/6.0/migration/index.html | HTTP 404 | Used spring.io blog [63] plus GitHub PR/issue search results [64][65] |
| https://docs.spring.io/spring-security/reference/servlet/authorization/method-security.html | Partial: page is 122 k chars, only the first 100 k read | Not needed further; the self-invocation note is logged as E10 |
| https://datatracker.ietf.org/doc/rfc9700/ | Partial: first 100 k of 131 k chars read | Key normative statements were in the part read |
| https://docs.spring.io/spring-boot/reference/actuator/endpoints.html | Partial: first 100 k of 120 k chars read | Enough for the needed facts |
| https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.4-Release-Notes, …-3.5-…, …-4.2-… | Partial: first 100 k chars read for each | Needed items were found in the part read |
| Resilience4j TimeLimiter page [42] | Fetched OK but has no defaults table | Logged as E7 |
| Spring Cloud Stream overview [52] | Fetched OK but the page is navigation-only for the details | Logged as E6 |
| Web searches for "resilience4j-spring-boot4" and "Spring Boot 4.2.0 GA" | No direct hit, or the index was stale | Resolved Boot 4.2.0 through the spring.io releases listing [4]; the Resilience4j module is still open (E1) |
