# Lesson details — M15–M21 + E.1

Scope: 42 lessons (M15 Security 6 · M16 Microservices 6 · M17 Messaging & Kafka 7 · M18 Observability 4 · M19 System design 11 · M20 Networking 3 · M21 Senior toolkit 4 · E.1). Written 2026-12-03 against `OUTLINE.md` and `DESIGN.md` §4–§5. No building, no new web research.

**Citation keys**
- `[R:sec §C1]` = `phase2/spring-security-cloud-observability.md` section C1 (likewise §A time-sensitive row, §B PDF verdict, §D conflict, §E uncertain item).
- `[R:pat …]` = `phase2/patterns-microservices.md` · `[R:kafka …]` = `phase2/kafka-messaging.md` · `[R:sd …]` = `phase2/system-design-networking.md`.
- `[PDF Kafka p2 (F1)]` = PDF page plus the issue ID recorded in `phase1/<file>.md` (DP = Design_Patterns).
- Inline tags: **(to research)** = NEW, needs Phase-2-rule research before writing; **(ASSUME)** / **(DERIVED)** / **(illustrative)** follow the Phase 2 tag rules.

**Practice standard** (OUTLINE): 6–10 quiz items (MCQ/TF/fill/scenario), 6–12 flashcards, 1–3 exercises. Each lesson below names only the quiz focus, the scenario item, the exercises and the flashcard themes.

---

## M15 Security (prereq: M14)

### 15.1 Security fundamentals: authn vs authz, OWASP Top 10:2025, hashing vs encryption vs signing, password storage · C · ~30 min
- **Prereqs:** 14.2, 14.3
- **Objectives:** Distinguish authentication from authorization and 401 from 403; map each OWASP Top 10:2025 category to a Spring mitigation; choose hash, slow KDF, AEAD encryption, MAC or signature for a stated need; explain why passwords need salted, adaptive hashing.
- **Key ideas:**
  - OWASP 2025: A01 Broken Access Control now absorbs SSRF; A02 Misconfiguration rose from #5; A03 Software Supply Chain Failures (widened A06:2021); A10 Mishandling of Exceptional Conditions is new [R:sec §A22, §C7].
  - Spring mapping: default-deny + ownership checks (A01), safe Actuator defaults (A02), BOM/CVE hygiene (A03), `DelegatingPasswordEncoder` (A04), parameterised SQL (A05), MFA (A07), fail closed (A10) [R:sec §C7].
  - Passwords: `{id}hash` format allows algorithm migration; tune verification to about 1 s, then swap the password for a session or token; bcrypt / Argon2 / PBKDF2 (FIPS) / scrypt [R:sec §C2].
  - A dummy-hash comparison for unknown users stops timing-based user enumeration [R:sec §C2].
  - Hash vs encryption vs MAC vs signature: one-way vs reversible; integrity with a shared key vs proof of origin a third party can check **(to research)**.
  - Defence in depth: a gateway-only "perimeter" check is an anti-pattern; every service validates [R:sec §B, DP:43].
- **Worked example:** Login cost trade-off (DERIVED). Verify ≈ 1 s CPU. A peak of 1,000 logins/min is 16.7/s, which keeps ≈ 17 cores busy on hashing alone. That is why a slow hash needs login rate limiting: the work factor is also a DoS lever [R:sec §C2 trade-offs].
- **Interactive:** **W7 DecisionTree "Which primitive?"** Questions: must the value be recovered? Who verifies: you, or a third party? Is it a human-chosen secret? Is it at rest or in transit? Outcomes: adaptive KDF / AEAD / HMAC / signature / TLS, each with a trade-off note and a "wrong choice" explanation (e.g. SHA-256 for passwords). Secondary: **W8** OWASP 2021→2025 rank-shift table, with the Spring mitigation shown on row select.
- **Common mistakes:** "A monolith manages security in one location" [PDF DP p43] → each service enforces it. Hard-coded credentials and an `rm` deny-list in the Proxy example [PDF DP p21–22 (Q44)] → deny-lists are bypassable (`/bin/rm`, `;rm`) and secrets don't belong in code. A fast hash or `NoOpPasswordEncoder` for passwords. Separate "user not found" and "wrong password" messages.
- **Legacy callout:** OWASP 2021 numbering (SSRF was A10:2021, now inside A01). MD5/SHA-1 password hashes → migrate via the `{id}` prefix.
- **Go deeper:** Argon2id memory/time parameters; bcrypt's 72-byte input truncation (ASSUME, verify); why PBKDF2 for FIPS.
- **Interview angle:** "How do you store passwords, and how do you migrate 2 M legacy MD5 hashes without forcing resets?" (Note: the upgrade-on-login flow is unverified [R:sec §E4].)
- **Practice set:** Quiz (8) on OWASP categories, primitive choice and 401/403. Scenario: an incident report → which OWASP category and which Spring fix. Exercises: "Classify 6 incidents"; "Pick the primitive for 5 requirements". Flashcards: OWASP 2025 IDs, primitive definitions, `{id}` prefix.
- **Sources:** PDF DP p21–22, p43; [R:sec §A22, §B, §C2, §C7]. **NEW research: yes** (crypto basics): OWASP Password Storage Cheat Sheet; OWASP Cryptographic Storage Cheat Sheet; NIST SP 800-63B (current revision); RFC 2104 (HMAC); RFC 9106 (Argon2).

### 15.2 Spring Security architecture: filter chain, SecurityContext, request walk-through · C · ~30 min
- **Prereqs:** 14.2, 13.4, 15.1
- **Objectives:** Trace a request through `DelegatingFilterProxy` → `FilterChainProxy` → `SecurityFilterChain` → `DispatcherServlet`; predict which chain runs (first match); predict which filter short-circuits and whether the result is 401 or 403; configure ordered chains; debug with TRACE logging.
- **Key ideas:**
  - `DelegatingFilterProxy` exists because the container registers filters before the Spring context exists; it looks up the bean lazily [R:sec §C1].
  - `FilterChainProxy` runs **only the first** matching chain, clears the context after the request, and applies `HttpFirewall` [R:sec §C1].
  - `ExceptionTranslationFilter`: an authentication failure, or access denied for an anonymous user → entry point → 401. Access denied for an authenticated user → 403 [R:sec §C1].
  - `AuthorizationFilter` is last and runs on ERROR/FORWARD dispatches too [R:sec §C1].
  - Since 6.x, `SecurityContextHolderFilter` only loads the context; custom login code must save it [R:sec §C1].
  - The context lives in a ThreadLocal (`MODE_THREADLOCAL`) and is lost on `@Async` thread hops [R:sec §C3].
  - Web security uses servlet filters; method security uses AOP [R:sec §B].
- **Worked example:** Two chains: `@Order(1)` actuator, `@Order(2)` `/api/**` with JWT.
  - (a) `GET /actuator/health` → chain 1, permitAll → 200.
  - (b) `GET /actuator/env` without credentials → chain 1 → 401 with a Basic challenge.
  - (c) `GET /api/admin/users` with a ROLE_USER JWT → chain 2 → 403.
  - (d) `POST /api/orders` with an expired JWT → BearerToken filter → 401 + `WWW-Authenticate: Bearer`.
  - (e) `GET /static/x` → no chain matches → no security applied.
- **Interactive:** **W1 Stepper "Filter-chain request walker."** Pick a preset (a–e plus "POST without CSRF on a session app" and "OPTIONS preflight"). Frames step through each filter; the matching chain and the short-circuiting filter are highlighted; the final status and headers are shown. A second lane shows the SecurityContext set → read → cleared, and an `@Async` hop where it becomes null.
- **Common mistakes:** A broad matcher (`/**`) before specific ones. A custom chain silently disables Boot's default actuator security. Expecting the 403 reason in the response body. `web.ignoring()` also drops security headers (use `permitAll`). "Spring context holders mean we don't manage ThreadLocal" [PDF Java p26] → true until a thread hop; "TransactioncontextHolder" isn't a real class.
- **Legacy callout:** `WebSecurityConfigurerAdapter` (deprecated 5.7, removed 6.0); `antMatchers`/`mvcMatchers` (removed 6.0); `authorizeRequests` and `.and()` (removed 7.0); auto-saving `SecurityContextPersistenceFilter` [R:sec §A25–A26].
- **Go deeper:** HttpFirewall rejections; dispatcher types; `MODE_INHERITABLETHREADLOCAL` pitfalls with pools.
- **Interview angle:** "Why does `DelegatingFilterProxy` exist?" "A POST returns an unexpected 403; how do you debug it?" (TRACE log, CSRF, ERROR dispatch, matcher order.)
- **Practice set:** Quiz (8) on filter order, chain selection and 401 vs 403. Scenario: given 2 chains and a request, name the chain, the deciding filter and the status. Exercises: "Order the 10 filters"; "Port a legacy adapter config (adapter + `antMatchers` + `.and()`) to Security 7.2". Flashcards: filter roles, legacy → current API.
- **Sources:** PDF Java p26, Spring p21; [R:sec §B, §C1, §C3, §A25–A26]. NEW research: no.

### 15.3 Authentication: UserDetailsService, PasswordEncoder, sessions vs stateless, MFA · C · ~30 min
- **Prereqs:** 15.2
- **Objectives:** Explain `Authentication` as both request and result; describe the `ProviderManager` provider loop, abstention and parent manager; implement `UserDetailsService` + `DelegatingPasswordEncoder`; compare session cookies with stateless JWTs; explain session-fixation defence.
- **Key ideas:**
  - Providers succeed, fail or abstain; if none supports the token type → `ProviderNotFoundException` [R:sec §C2].
  - `ProviderManager` erases credentials by default, which can break `UserDetails` caches [R:sec §C2].
  - `DaoAuthenticationProvider` = `UserDetailsService` + `PasswordEncoder`; `JwtAuthenticationProvider` handles bearer tokens [R:sec §C2].
  - Session fixation: the default is `changeSessionId`. `STATELESS` → `NullSecurityContextRepository`. `maximumSessions(1)` needs an `HttpSessionEventPublisher` [R:sec §C2, §C5].
  - Sessions give easy revocation but need server state (Spring Session/Redis) and CSRF protection. JWTs need no server state, but revocation is hard and XSS can steal them from JS storage [R:sec §C5].
  - 7.0 added core MFA and `Authentication.Builder` [R:sec §C2].
- **Worked example:** A `ProviderManager` holds [Dao, Jwt].
  - A `UsernamePasswordAuthenticationToken` → the Jwt provider abstains and Dao handles it.
  - A wrong password → `BadCredentialsException` → 401.
  - An unknown user still costs one dummy hash (illustrative: ~250 ms vs ~2 ms without it), so response time doesn't reveal valid usernames.
- **Interactive:** **W5 Calculator "Hash cost."** Inputs: algorithm, cost factor (each bcrypt +1 doubles the work), peak logins/s. Outputs: relative verify time, cores needed, and attacker guesses/s (labelled illustrative until sourced). A panel shows `{bcrypt}`/`{argon2}` prefix routing inside `DelegatingPasswordEncoder`.
- **Common mistakes:** Mutating the shared context with `getContext().setAuthentication()` instead of creating a new context (race). Forgetting to save the context after custom login (6+). `NoOpPasswordEncoder`. JWTs in `localStorage`.
- **Legacy callout:** `configure(AuthenticationManagerBuilder)` on the adapter → `UserDetailsService`/`PasswordEncoder` beans; automatic context saving (pre-6).
- **Go deeper:** Spring Session + Redis; remember-me; 7.0 MFA API (verify details before writing).
- **Interview angle:** "Sessions or JWT for a SPA plus a mobile app? Defend your choice, including revocation." "Why is a slow hash right at login but wrong for per-request API auth?"
- **Practice set:** Quiz (8) on the provider loop, encoders and session policy. Scenario: logout must take effect within 1 minute across 20 pods; choose sessions or JWT. Exercises: "Wire a JPA-backed `UserDetailsService`"; "Session vs JWT trade-off table". Flashcards: classes and roles, defaults.
- **Sources:** [R:sec §C2, §C3, §C5, §E4]. NEW research: no (verify the MFA API surface at build time).

### 15.4 Authorization: request rules & method security · C · ~25 min
- **Prereqs:** 15.2, 13.4
- **Objectives:** Write ordered `authorizeHttpRequests` rules that end in deny or authenticated; distinguish `hasRole`, `hasAuthority` and `SCOPE_` authorities; apply `@PreAuthorize`/`@PostAuthorize` safely; explain the self-invocation bypass; design ownership checks against IDOR (A01).
- **Key ideas:**
  - The first matching rule wins; end with `anyRequest().denyAll()` or `.authenticated()` [R:sec §C4].
  - `hasRole("ADMIN")` checks `ROLE_ADMIN`; JWT scopes become `SCOPE_x` [R:sec §C4].
  - `access(AuthorizationManager)` is preferred over SpEL strings; authentication lookup is deferred [R:sec §C4].
  - `@EnableMethodSecurity` (pre/post on by default) runs on AOP proxies, so self-invocation bypasses it (HYPO [R:sec §E10]).
  - `@PostAuthorize` runs after the method, so never use it on writes; `@PostFilter` filters in memory [R:sec §C4].
  - Use both layers: URL rules as the coarse backstop, method rules for ownership [R:sec §C4].
- **Worked example:** Rules `[/api/** → authenticated, /api/admin/** → hasRole(ADMIN)]`. A ROLE_USER token on `GET /api/admin/users` → rule 1 matches → **200 (leak)**. Swap the rules → 403. Then `@PreAuthorize("#customerId == authentication.name")`: customer `c-42` calling `/customers/c-43/orders` → 403.
- **Interactive:** **W8 TableViz "Rule-order puzzle."** The rules table has up/down reorder buttons. Fire sample requests; the first matching row highlights and the outcome shows. A leak (an admin path reachable by a user) is flagged red. Secondary: **W6** `@PostAuthorize` on a `delete()` method (the bug) → `@PreAuthorize` (the fix).
- **Common mistakes:** No catch-all rule. Confusing `hasRole("ROLE_ADMIN")` with `hasAuthority`. Calling a secured method from inside the same bean. `@PostAuthorize` on writes. Using `@PostFilter` on 10k rows.
- **Legacy callout:** `authorizeRequests`/`FilterSecurityInterceptor` → `authorizeHttpRequests`/`AuthorizationFilter`; `@EnableGlobalMethodSecurity` → `@EnableMethodSecurity`; `AccessDecisionManager`/voters → `AuthorizationManager` (moved to `spring-security-access` in 7.0) [R:sec §A25].
- **Go deeper:** External policy (OPA) via `AuthorizationManager`; `@AuthorizeReturnObject`; `@HandleAuthorizationDenied`; interceptor order vs `@Transactional`.
- **Interview angle:** "Design ownership checks without N+1 queries." "Why is `AuthorizationFilter` last?"
- **Practice set:** Quiz (8) on matcher order, role vs authority, method-security timing. Scenario: a rule set plus 4 requests → outcomes. Exercises: "Fix the leaking rule set"; "Add an ownership check to `OrderService`". Flashcards: annotations, legacy mapping.
- **Sources:** [R:sec §C4, §C7, §A25, §E10]. NEW research: no.

### 15.5 OAuth2 & OIDC: roles, authorization code + PKCE, JWT validation, resource servers · C · ~40 min
- **Prereqs:** 15.3, 15.4 (20.3 helpful)
- **Objectives:** Name the OAuth roles and separate OAuth2 (authorization) from OIDC (authentication); step through authorization code + PKCE; list the JWT checks Spring performs and add `aud`; map scopes and roles to authorities; choose between JWT and opaque tokens.
- **Key ideas:**
  - PKCE: `code_challenge = BASE64URL(SHA256(code_verifier))` with S256; the verifier is 43–128 characters [R:sec §C6].
  - RFC 9700: the password grant MUST NOT be used; implicit SHOULD NOT; exact redirect-URI matching; audience-restricted and sender-constrained tokens [R:sec §A23].
  - OAuth 2.1 is still a draft [R:sec §A24].
  - The resource server checks the signature (JWKS, rotation), `exp`/`nbf` with 60 s skew, and `iss`. **`aud` is not checked by default.** RS256 is the default algorithm. Discovery is deferred to the first request [R:sec §C6].
  - Client PKCE (`requireProofKey`) defaults to on, and the Authorization Server (inside Security since 7.0) enforces PKCE by default [R:sec §A4, §A27].
  - JWT validates locally but can't be revoked; opaque tokens need an introspection call but can be revoked [R:sec §C6].
- **Worked example:**
  - **Expiry:** `exp` = 10:00:00. At 10:00:45 the token is accepted (60 s skew); at 10:01:01 it is rejected.
  - **Audience:** a token with `aud=billing-api` is accepted by orders-api by default. Add `audiences: orders-api` and it gets 401.
  - **PKCE:** an attacker who steals `code` can't redeem it without the verifier.
- **Interactive:** **W1 Stepper "Auth code + PKCE."** Lanes: browser, client, authorization server, token endpoint, resource server. Each frame reveals its parameters (`state`, `code_challenge`, `code`, `code_verifier`, decoded JWT claims). Toggles: "attacker intercepts code", "aud mismatch", "clock skew" (a slider shows the 60 s window).
- **Common mistakes:** Not validating `aud`. Accepting `alg=none` or sharing an HS256 secret across services. Using an ID token as an access token. Implicit flow in SPAs. Long-lived access tokens.
- **Legacy callout:** Password grant (removed in Security 7.0); implicit flow; the standalone Spring Authorization Server project (merged into Security 7.0) [R:sec §A4, §A25].
- **Go deeper:** DPoP and mTLS sender-constraining; token exchange vs relay at the gateway; the BFF pattern for SPAs; `kid` and key rotation.
- **Interview angle:** "Walk through code + PKCE. Why use PKCE even for confidential clients?" (code-injection defence). "How do you revoke a JWT?"
- **Practice set:** Quiz (9) on flows, claims and defaults. Scenario: service B accepts tokens minted for service A; find the cause and the fix. Exercises: "Configure a resource server with audience and roles converter"; "Annotate a PKCE trace". Flashcards: claims, RFC numbers, grants (allowed vs forbidden).
- **Sources:** [R:sec §A4, §A23, §A24, §A27, §C6]; RFC 7636, 9700, 7519 (cited there). NEW research: no (recheck OAuth 2.1 status at build time).

### 15.6 Web/API security: CSRF, CORS, security headers, secrets, common API vulnerabilities · S · ~35 min
- **Prereqs:** 15.4, 15.5
- **Objectives:** Decide when CSRF protection is needed from how credentials travel; configure CORS so preflights pass before authentication; select security headers; design secrets handling with rotation; spot BOLA/IDOR, mass assignment and SSRF in an API.
- **Key ideas:**
  - CSRF matters for any request a browser may send with ambient credentials (cookies or Basic). Stateless does not mean safe. Disable CSRF only for non-browser clients [R:sec §C5].
  - SameSite is defence in depth; `csrf.spa()` arrived in 7.0 [R:sec §C5].
  - CORS must run before authentication, because preflights carry no credentials. `allowedOrigins("*")` with credentials is a mistake [R:sec §C5].
  - Actuator exposure is an A02 risk: `heapdump` contains in-memory secrets; `env` values are masked by default [R:sec §C10].
  - Secrets: keep them out of Git and images; use env vars vs a secret store (Vault, cloud KMS) vs K8s Secrets; plan rotation **(to research)**.
  - Security headers (CSP, HSTS, frame options) and the OWASP API Security Top 10 (BOLA, mass assignment) **(to research)**.
- **Worked example:** evil.com auto-submits `POST bank.com/transfer`. Outcomes by authentication type:

  | Auth type | Forged request outcome |
  |---|---|
  | Session cookie, `SameSite=None`, no CSRF token | Succeeds |
  | Same, with a CSRF token | 403 |
  | `SameSite=Lax` | Blocked for cross-site POST (ASSUME browser default; verify) |
  | Bearer token in header | Fails (the browser never attaches it) |
  | Cached HTTP Basic | **Succeeds** |

- **Interactive:** **W3 Simulator "CSRF/CORS sandbox."** Toggles: auth type, SameSite value, CSRF token on/off, CORS allowed origins, credentials flag. The view shows what the browser attaches, whether a preflight is sent, and the server verdict. The log explains each step.
- **Common mistakes:** `csrf.disable()` "because it's REST" while using cookie auth. Disabling CORS in Security to "fix" CORS errors. `include: "*"` on Actuator. Secrets in `application.yml` in Git.
- **Legacy callout:** `management.endpoint.<id>.enabled` → `.access` (Boot 3.4); heapdump `access=none` by default since 3.5 [R:sec §A18].
- **Go deeper:** Writing a strict CSP; SSRF defences (now inside A01:2025); DPoP.
- **Interview angle:** "Is CSRF relevant to a stateless JWT API? When does it become relevant again?" "Design secrets handling for a Spring Boot service on Kubernetes, including rotation."
- **Practice set:** Quiz (8) on the CSRF/CORS matrix, headers and Actuator exposure. Scenario: a SPA on a different origin with cookie auth gets CORS errors; give the correct fix. Exercises: "Harden this SecurityConfig + application.yml"; "Find 4 API vulnerabilities in an endpoint". Flashcards: headers, CSRF conditions.
- **Sources:** [R:sec §C5, §C7, §C10, §A18]. **NEW research: yes:** OWASP Secrets Management Cheat Sheet; OWASP API Security Top 10 (current edition); OWASP HTTP Security Response Headers Cheat Sheet; Spring Security reference "Security HTTP Response Headers"; kubernetes.io Secrets concept page.

---

## M16 Microservices architecture (prereq: M11, M14)

### 16.1 Monolith vs modular monolith vs microservices: real trade-offs · C · ~25 min
- **Prereqs:** 7.9, 14.1
- **Objectives:** Define microservice architecture precisely: independently deployable, owns subdomains, owned by a team; correct four PDF myths about monoliths; compare microservices with a modular monolith; weigh "dark energy" vs "dark matter" forces; explain Conway's law.
- **Key ideas:**
  - A monolith *can* scale horizontally. The real limit is that it cannot scale or isolate one subdomain on its own [R:pat §C5, §B Q30].
  - Microservices buy independent deployment and strong boundaries. They cost remote calls ("slow and always at risk of failure"), eventual consistency and operational overhead [R:pat §C5].
  - Monolith First: most successful microservice systems started as monoliths [R:pat §C5].
  - A modular monolith (Spring Modulith 2.2: `@ApplicationModuleListener`, Event Publication Registry) fixes maintainability without distribution [R:pat §C5].
  - Lewis & Fowler: "smart endpoints and dumb pipes" rejects ESB-style SOA [R:pat §B Q35].
- **Worked example (DERIVED):** One hot module (catalog) carries 80% of a 6,000 rps peak.
  - **Monolith:** 1,000 rps per 2 GB instance → 6 copies = 12 GB.
  - **Split:** catalog 5 × 0.5 GB, plus 3 other services × 2 instances × 0.5 GB = 5.5 GB in total.
  - **The cost:** a checkout touching 4 services at 99.9% each has 0.999⁴ ≈ 99.6% availability, and each hop adds ~0.5 ms of datacenter round trip [R:sd §C1].
- **Interactive:** **W3 Simulator "Scaling sim"** (corrected Phase 1 V19).
  - **Controls:** a load slider per module, plus scale-out buttons.
  - **What happens:** the monolith clones the whole box; microservices scale only the hot service.
  - **Costs overlay:** number of hops, compound availability, consistency lag.
  - **Secondary widget:** **W7** "Should this team split?" (team count, deploy contention, scaling skew, ops maturity).
- **Common mistakes:**
  - "Monoliths only scale vertically" [PDF DP p43 (Q30)].
  - "Horizontal scaling expands endlessly" [PDF DP p43 (Q31)].
  - The prose and the table contradict each other on development speed and testing [PDF DP p42–44 (Q33)].
  - "Microservices allow CI/CD", as if monoliths could not [PDF DP p44 (Q34)].
  - "SOA = tiny units; a design pattern" [PDF DP p45 (Q35)].
  - Building a distributed monolith.
- **Legacy callout:** SOA/ESB "smart pipes" gave way to smart endpoints and dumb pipes. This is historical context, not an API.
- **Go deeper:** Spring Modulith event externalisation; the inverse Conway manoeuvre; sacrificial architecture.
- **Interview angle:** "When would you NOT use microservices?" and "How do you scale a monolith?"
- **Practice set:**
  - **Quiz (8):** myths vs facts, the two forces, Conway's law.
  - **Scenario:** a 6-person startup wants 12 services; how do you respond?
  - **Exercises:** "Rebuild the p44 comparison table correctly"; "Draw a modular-monolith module map for a shop".
  - **Flashcards:** definitions; the 9 characteristics.
- **Sources:** PDF DP p42–45; [R:pat §B Q29–Q35, §C5]. NEW research: no.

### 16.2 Decomposition & migration: business capability or subdomain, Strangler Fig · C · ~25 min
- **Prereqs:** 16.1, 7.8
- **Objectives:** Identify services by business capability or by subdomain; reject "decompose by transaction" as non-canonical; plan a Strangler Fig migration with a façade, seams and an anti-corruption layer (ACL); pick and justify the first extraction; plan data strangling with change data capture (CDC).
- **Key ideas:**
  - Capability and subdomain are two lenses on the same goal. Both are found iteratively, from the organisation and from the domain [R:pat §C6, §D13].
  - The Strangler Fig's core mechanism is a **façade/proxy** that routes each request to the legacy system or the new one. Phases: mostly legacy → gradual shift → decommission the legacy → remove the façade [R:pat §C6].
  - Risks: shared data stores, the façade becoming a bottleneck, and cross-system calls (use an ACL). The pattern does not fit when requests cannot be intercepted [R:pat §C6].
  - Data strangling: ETL plus CDC sync → validate → cut over → only then drop the legacy tables. Rollback stays cheap until that last step [R:pat §C6].
  - "Transform / Co-exist / Eliminate" is a usable mnemonic, but its source is uncited [R:pat §D9, §E11].
- **Worked example:** An order monolith. Score the candidates on coupling, change rate, scaling need and compliance. Payments wins: low coupling, PCI scope, high change rate. The gateway route `/api/payments/**` shifts 0 → 10 → 50 → 100% over 4 weeks while CDC keeps the `payments` tables in sync. If a bug appears at 10%, flip the route back in seconds.
- **Interactive:** **W1 Stepper "Strangler timeline"** (V21). Each frame shows:
  - a routing table with the % of traffic per route;
  - monolith modules fading out;
  - a DB-sync lane (CDC arrows, cut-over, drop).

  A slider jumps between phases. Every frame has a "rollback" button that shows what rolling back costs at that point.
- **Common mistakes:**
  - No façade, which is the mechanism missing from [PDF DP p47–48].
  - "Decompose by transaction" presented as a standard pattern [PDF DP p46].
  - "Subdomain failures won't affect the rest" [PDF DP p47 (Q45)].
  - Splitting by technical layer.
- **Legacy callout:** Zuul 1 as the strangler façade → Spring Cloud Gateway (16.6). Fowler renamed "Strangler Application" to "Strangler Fig".
- **Go deeper:** ACL design; Debezium CDC; organisational change during a migration (Conway).
- **Interview angle:** "What is your first extraction candidate, and why?" "How do you keep data consistent while both systems run?" "When is a rewrite the better choice?"
- **Practice set:**
  - **Quiz (7):** phases, risks, which patterns are canonical.
  - **Scenario:** traffic is split 50/50 and the new service is corrupting data; what is the rollback path?
  - **Exercises:** "Score 4 candidate modules"; "Write the cut-over checklist".
  - **Flashcards:** Strangler phases, ACL, seams.
- **Sources:** PDF DP p45–48; [R:pat §B rows 56/61, §C6, §D9, §D13]. NEW research: no.

### 16.3 Data in microservices: database-per-service, sagas, transactional outbox, CQRS, event sourcing · C · ~45 min
- **Prereqs:** 16.1, 10.5, 12.10
- **Objectives:** Compare the three database-per-service variants with a shared DB; design a saga with compensable, pivot and retryable steps; name the anomalies a saga allows and pick countermeasures; fix the dual-write problem with an outbox plus an idempotent consumer; choose between API composition and a CQRS view.
- **Key ideas:**
  - **Database per service** comes in three variants: private tables, schema per service, server per service. Enforce it with DB grants. A shared DB is fine during a migration, but not as the end state [R:pat §C7, §D4].
  - **Saga** = a sequence of local transactions plus compensations.
    - It gives **no isolation**, so lost updates and dirty or fuzzy reads can happen.
    - Countermeasures: semantic lock, commutative updates, reordering steps, rereading values [R:pat §C7].
  - **Choreography** passes events. **Orchestration** sends commands and collects replies. The orchestrator is a critical dependency, though a durable engine can recover it [R:pat §C7, §D1].
  - **Outbox:** write the business row and the outbox row in one transaction; a relay (polling or CDC) publishes them. Delivery is at-least-once, so consumers must dedupe [R:pat §C7; R:kafka §C9].
  - **Idempotent consumer:** insert into `PROCESSED_MESSAGES(subscriber, msgId)` inside the same transaction as the business change [R:pat §C7].
  - **CQRS** separates the read and write models; a separate store is optional (Fowler).
  - **Event sourcing** gives replay and an audit trail, but the event store is hard to query, which pushes you towards CQRS [R:pat §C7, §D3].
- **Worked example:**
  - **Saga:** CreateOrder (compensable) → AuthorizePayment (compensable: void) → **ReserveInventory (pivot)** → ScheduleShipment (retryable) → Notify (retryable). If inventory fails: void the payment authorization, then reject the order. The `PENDING` status acts as a semantic lock.
  - **Outbox crash:** the relay publishes #1042, then crashes before marking it sent. On restart it republishes #1042. Billing's insert of `(billing, 1042)` violates the primary key, so the message is skipped.
- **Interactive:** **W3 Simulator "Saga + outbox lab"** (V22).
  - **Tab 1 (saga):** lanes for Order, Payment, Inventory, Shipping and Notify. Pick the step that fails. Toggle choreography vs orchestration. A marker shows the pivot. A "concurrent saga" button shows a dirty read when countermeasures are off.
  - **Tab 2 (crash lab):** kill the relay after it publishes and watch the duplicate get dropped.
- **Common mistakes:**
  - "Saga achieves ACID across services" [PDF DP p49 (Q39)].
  - Shared-DB "benefits" copied from database-per-service [PDF DP p48–49 (Q37)].
  - "CQRS uses separate databases" [PDF DP p50 (Q42)].
  - "The orchestrator is a single point of failure" [PDF DP p49 (Q40)].
  - Event sourcing conflated with event notification [PDF Java p68 (F92)].
  - `kafkaTemplate.send()` inside `@Transactional`, which is a dual write.
- **Legacy callout:** — (2PC/XA, the pre-microservices default, is covered in 19.6.)
- **Go deeper:** Spring Modulith's Event Publication Registry as an outbox; durable orchestration (Temporal); event upcasting (HYPO).
- **Interview angle:**
  - "Explain the dual-write problem and two solutions."
  - "Which ACID letter do sagas lose?"
  - "What happens if a compensation fails?"
- **Practice set:**
  - **Quiz (10):** step types, anomalies, outbox guarantees, the CQRS definition.
  - **Scenario:** a duplicate `OrderCreated` arrives after a relay restart; what prevents a double charge?
  - **Exercises:** "Mark the pivot in 3 sagas"; "Write the outbox table plus relay pseudo-code"; "Order history page: API composition vs a CQRS view".
  - **Flashcards:** each pattern ↔ the problem it solves.
- **Sources:** PDF DP p48–50, Java p68; [R:pat §B Q37–Q43, §C7, §D1, §D3, §D4]; [R:kafka §C9]. NEW research: no.

### 16.4 Communication: sync vs async, API gateway & BFF, service discovery, service mesh · C · ~30 min
- **Prereqs:** 16.1, 14.4, 20.2
- **Objectives:** Choose sync or async for each interaction; split responsibilities between the API gateway, BFF and service mesh; compare client-side and server-side discovery; explain sidecar vs ambient mesh; keep retries in a single layer.
- **Key ideas:**
  - **API gateway:** one entry point that routes, fans out and translates protocols, at the cost of an extra hop.
  - **BFF:** one backend per user experience, owned by the UI team, so one shared gateway does not bloat [R:pat §C8].
  - **Discovery:**
    - Client-side: a registry plus a client load balancer (Eureka + Spring Cloud LoadBalancer).
    - Server-side: a router, or Kubernetes Service DNS (ASSUME) [R:pat §C8; R:sec §C8].
  - **Mesh:** a sidecar runs next to every instance. Istio ambient mode needs no sidecars and has been GA since 1.24 [R:pat §C8, §A].
  - **Async** lowers the caller's latency, but end-to-end completion is not faster. It adds eventual consistency and duplicate messages [R:sd §B Java:68].
  - Give each concern (retries, mTLS, auth) to one layer only, so retries do not multiply [R:sec §C8].
- **Worked example (DERIVED):**
  - **Sync chain:** checkout → pricing → inventory → payments, each 99.9% available, gives ≈ 99.7% for the whole chain. The p50 latencies add up: 20 + 30 + 40 = 90 ms.
  - **Async:** checkout publishes `OrderPlaced` and returns 202 in about 15 ms. Fulfilment still takes seconds, so the client must poll or be notified.
  - **Retry layers:** client 3 × gateway 3 × mesh 3 = 27 attempts land on payments.
- **Interactive:** **W7 DecisionTree "Sync or async? Gateway, BFF or mesh?"**
  - **Questions:** Does the caller need an immediate answer? Are there many consumers? Do browser and mobile clients need different shapes? Is the fleet polyglot? Is it on Kubernetes?
  - **Outcome:** a recommendation, plus which layer owns retries, mTLS, auth and aggregation.
- **Common mistakes:**
  - "The message is removed once retrieved" [PDF Java p67]. It is removed only after an ack, and logs such as Kafka keep it.
  - "The producer responds instantly", presented as a pure win [PDF Java p68].
  - Retrying at the client, the gateway and the mesh.
  - One gateway team becoming a bottleneck.
  - The gateway appears only in a figure, with no text [PDF DP p43 img].
- **Legacy callout:** Zuul 1 → Spring Cloud Gateway; Ribbon → Spring Cloud LoadBalancer (both removed in 2020.0). Eureka is still maintained [R:sec §A8].
- **Go deeper:** Ambient mesh (ztunnel, waypoint proxies); Kubernetes native sidecars; gRPC for east-west traffic (20.2).
- **Interview angle:**
  - "Gateway vs BFF vs mesh: who does what?" (north-south traffic vs per-client shaping vs east-west traffic)
  - "Client-side or server-side discovery on Kubernetes?"
- **Practice set:**
  - **Quiz (8):** layer responsibilities; discovery types.
  - **Scenario:** mobile and web need different payloads built from 5 services.
  - **Exercises:** "Assign retries, mTLS and auth to layers for a given topology"; "Compute the chain availability".
  - **Flashcards:** pattern ↔ responsibility.
- **Sources:** PDF DP p43 img, p45 fig, Java p67–68; [R:pat §C8, §A]; [R:sec §A8, §C8]; [R:sd §B]. NEW research: no.

### 16.5 Resilience: timeouts, retries + jitter, circuit breaker, bulkhead, rate limiter, fallbacks · C · ~40 min
- **Prereqs:** 16.4, 6.7
- **Objectives:** Derive a timeout from a downstream percentile; configure capped exponential backoff with jitter, retrying only idempotent calls that failed for transient reasons; trace the circuit-breaker state machine with real numbers; distinguish a bulkhead, a rate limiter and a breaker; argue both sides of breakers vs retry budgets.
- **Key ideas:**
  - Every remote call needs a connect timeout and a request timeout. Pick them from the downstream p99.9, which gives about 0.1% false timeouts [R:pat §C9; R:sd §C6].
  - Retries multiply: 3 retries × 5 layers ≈ 243× the load. Retry in one layer and cap it with a token-bucket retry budget. The SRE book uses 3 attempts per request and a 10% budget [R:sd §C6, §D5].
  - **Resilience4j circuit breaker:**
    - States: CLOSED → OPEN → HALF_OPEN.
    - It opens on the failure rate **or** the slow-call rate, but only after `minimumNumberOfCalls`.
    - Defaults: 50% threshold, window of 100, 60 s wait in OPEN, 10 calls in HALF_OPEN.
    - It does **not** cap concurrency, so add a bulkhead [R:sec §C9].
  - **Aspect order:** `Retry(CircuitBreaker(RateLimiter(TimeLimiter(Bulkhead(fn)))))`. Resilience4j `maxAttempts` 3 *includes* the first call. Spring Framework 7 `@Retryable` `maxRetries` 3 means 4 calls in total [R:sec §C9].
  - **Two views on breakers [R:pat §D2]:**
    - Fowler, Nygard and Azure use breakers to stop cascading failures.
    - Brooker (AWS) says breakers add modal behaviour that is hard to test, and prefers retry budgets.
    - Present both. A reasonable synthesis: retry budgets everywhere, plus breakers on critical synchronous dependencies.
  - **Two views on fallbacks [R:sd §D2]:** degrade gracefully, vs avoid fallback paths that rarely run and so are never really tested.
- **Worked example:** A COUNT_BASED window of 20, minimum 10 calls, 50% threshold, 30 s wait, 5 trial calls in HALF_OPEN.
  1. Calls 1–9 include 6 failures. The breaker stays CLOSED because fewer than 10 calls have been recorded.
  2. Call 10 fails, making 7/10 = 70%, so the breaker goes **OPEN**.
  3. For the next 30 s, every call gets `CallNotPermittedException` and the fallback runs.
  4. The breaker moves to HALF_OPEN. Of 5 trial calls, 1 fails (20%), so it goes back to CLOSED.
- **Interactive:** **W2 StateMachine "Circuit breaker."**
  - **Controls:** success, failure, slow call, wait.
  - **Shown:** the ring-buffer window filling up. Illegal transitions, such as OPEN → CLOSED directly, are rejected with an explanation. FORCED_OPEN and DISABLED are shown too.
  - **Secondary widget:** **W3 "Retry-storm sim":** N clients, a server capacity C, layers × retries, jitter on/off. It plots the load reaching the bottom layer.
- **Common mistakes:**
  - "Failures are isolated" [PDF DP p44, p47 (Q45)]. They are isolated only with timeouts, breakers and bulkheads.
  - Bulkhead filed under "Decomposition" [PDF DP p45 (Q36)].
  - Retrying a non-idempotent POST.
  - Counting 4xx responses as failures.
  - Fallbacks that emit no metric.
  - The off-by-one between `maxAttempts` and `maxRetries`.
- **Legacy callout:** Hystrix went into maintenance in 2018 and was removed in Spring Cloud 2020.0; use Resilience4j 2.4 or Spring Cloud CircuitBreaker instead. Spring Retry → Framework 7 `@Retryable` + `@ConcurrencyLimit` [R:sec §A8, §A21].
- **Go deeper:** Nygard's stability patterns; adaptive client throttling (K = 2); bulkheads with virtual threads.
- **Interview angle:**
  - "In what order do you wrap Retry, CircuitBreaker and Timeout?"
  - "Breakers or retry budgets? Defend your choice." A good answer covers both views.
- **Practice set:**
  - **Quiz (10):** state transitions with numbers, defaults, decorator order, jitter.
  - **Scenario:** payments has a p99.9 of 700 ms and the caller's deadline is 1 s. Choose the timeout and the number of retries.
  - **Exercises:** "Tune a breaker for a 2 rps endpoint" (watch the minimum-calls trap); "Design resilience for checkout → payment".
  - **Flashcards:** pattern ↔ failure mode; defaults.
- **Sources:** PDF DP p44–47; [R:pat §C9, §D2]; [R:sec §A8, §A11, §A21, §C9, §E1]; [R:sd §C6, §D2, §D5]. NEW research: no (open item E1: confirm the Resilience4j artifact for Boot 4).

### 16.6 Spring Cloud in 2026: config, gateway, discovery, load balancer, OpenFeign → HTTP interfaces · S · ~30 min
- **Prereqs:** 16.4, 16.5, 14.4
- **Objectives:** Map each Spring Cloud project to its concern and its Netflix predecessor; configure Config Data import with retry; choose between Gateway Server WebFlux and Web MVC; migrate OpenFeign clients to HTTP Service Clients; decide, concern by concern, between Spring Cloud and Kubernetes-native features.
- **Key ideas:**
  - **Release train:** Cloud 2026.0 "Paddington" pairs with Boot 4.2, and its modules are at 5.1.0 [R:sec §A5–A6].
  - **Config:**
    - Use `spring.config.import=optional:configserver:`; the bootstrap context is legacy.
    - Retry defaults to 6 attempts, starting at 1 s and growing ×1.1.
    - Since 5.1, retry must be enabled explicitly [R:sec §C8].
  - **Gateway:** WebFlux and MVC variants, plus Proxy Exchange. Artifact names and property prefixes changed in 2025.0. `X-Forwarded-*` headers are trusted only through `trusted-proxies` [R:sec §A10, §C8].
  - **LoadBalancer:** round-robin by default, with a 35 s instance cache [R:sec §C8].
  - **Clients and messaging:** OpenFeign is feature-complete; new code uses `@HttpExchange` + `@ImportHttpServices`. Bus merged into Stream in 2026.0 [R:sec §A7, §A9].
  - **On Kubernetes:** discovery, load balancing, retries and mTLS can live in the platform. Pick one layer for each concern [R:sec §C8].
- **Worked example:** Migrating a 2020-era service.
  - **Before:** `bootstrap.yml`, `@EnableZuulProxy`, `@RibbonClient`, `@EnableHystrix`, Feign, Sleuth.
  - **After:** Config Data import, Gateway Server MVC, LoadBalancer, Resilience4j, `@HttpExchange`, Micrometer Tracing.
  - **Config retry (DERIVED):** with the Config Server down, startup fails after waits of 1 + 1.1 + 1.21 + 1.33 + 1.46 ≈ **6.1 s**.
  - **LB cache:** a dead instance can keep receiving traffic for up to 35 s unless health checks are on.
- **Interactive:** **W8 TableViz "Legacy → current map."**
  - **Rows:** Hystrix, Ribbon, Zuul 1, Archaius, Sleuth, bootstrap, Feign, Bus.
  - **Columns:** concern, 2026 project, removal date, Kubernetes-native alternative.
  - **Step-through:** highlights the order in which to migrate.
  - **Secondary:** **W7** "Spring Cloud or platform?", answered per concern.
- **Common mistakes:**
  - Copying tutorials that use `@EnableHystrix`, `@EnableZuulProxy` or `bootstrap.yml`.
  - Retrying in the client, the gateway and the mesh at the same time.
  - Unbounded `@RefreshScope`.
  - Old gateway starter names [R:sec §D2].
- **Legacy callout:**
  - Netflix Hystrix, Ribbon, Zuul 1 and Archaius 1: maintenance mode from Dec 2018, removed in 2020.0 "Ilford".
  - Sleuth → Micrometer Tracing.
  - OpenFeign is feature-complete.
  - Bus → Stream [R:sec §A7–A9, §A12].
- **Go deeper:** Spring Cloud Kubernetes discovery; Gateway filters; Eureka's AP design (ASSUME); Stream's functional model (uncertain, [R:sec §E6]).
- **Interview angle:** "Why was Hystrix replaced?" and "When would you not use Spring Cloud on Kubernetes?"
- **Practice set:**
  - **Quiz (8):** legacy ↔ current, release train ↔ Boot version, defaults.
  - **Scenario:** a Kubernetes + Istio shop asks whether to add Eureka and Resilience4j retries.
  - **Exercises:** "Migrate this 2020 `pom` and config"; "Convert a Feign client to `@HttpExchange`".
  - **Flashcards:** project ↔ concern ↔ legacy predecessor.
- **Sources:** [R:sec §A5–A12, §C8, §D2, §E2, §E6]. NEW research: no (open item E2: confirm the HTTP Service Client base-url property).

---

## M17 Messaging & Kafka (prereq: 16.4)

### 17.1 Messaging fundamentals: queues vs pub/sub, delivery semantics, ordering, idempotent consumers, DLQs · C · ~30 min
- **Prereqs:** 16.4
- **Objectives:** Distinguish point-to-point from pub/sub, and destructive queues from retained logs; predict at-most-once vs at-least-once from where the commit happens; design an idempotent consumer; set up DLQs and alert on the age of the oldest message; state the limits of ordering guarantees.
- **Key ideas:**
  - In Kafka, partitions are split *within* a consumer group (queue-like), and *every* group receives every record (pub/sub). Reading does not delete records, so they can be replayed [R:kafka §C9].
  - Committing before processing gives at-most-once. Committing after processing gives at-least-once, which is Kafka's default guarantee [R:kafka §B K:2].
  - In practice delivery is at-least-once everywhere, so consumers dedupe on an event ID or business key, or upsert [R:kafka §C9; R:pat §C7].
  - Queues hide problems: recovering from a backlog needs spare capacity. Alarm on the age of the oldest message, not on queue depth [R:sd §C5].
  - Event notification is not the same thing as event sourcing [R:sd §B Java:68].
- **Worked example (DERIVED [R:sd §C5]):**
  - **Backlog:** a consumer handles 1,000 msg/s; the producer sends 1,200 msg/s for 10 min, leaving a 120k backlog. If inflow then drops to 900 msg/s, draining takes 20 min.
  - **Redelivery:** a crash after processing 500 records (`max.poll.records`) but before the commit replays up to 500 duplicates.
- **Interactive:** **W3 Simulator "Delivery-semantics lab."** The pipeline is poll → process → commit, with a "crash here" button at each point.
  - **Mode toggle:** at-most-once / at-least-once.
  - **Counters:** lost, duplicated, processed.
  - **"Idempotent consumer" toggle:** duplicates become no-ops.
- **Common mistakes:**
  - "The message is removed once retrieved" [PDF Java p67]. It is removed only after an ack, and a log keeps it anyway.
  - "The message remains safely until the consumer recovers" [PDF Java p68]. Only within retention (Kafka's default is 7 days) or in a durable queue.
  - "Exactly once… very difficult" [PDF Kafka p2 (O4)]. Corrected in 17.4.
  - Event sourcing listed as a pub/sub use case [PDF Java p68 (F92)].
- **Legacy callout:** In-process `java.util.Observable` (deprecated since Java 9) vs broker-based pub/sub [R:pat §A].
- **Go deeper:** Load shedding vs queueing (LIFO, CoDel); RabbitMQ streams; Reactive backpressure (`Flow`).
- **Interview angle:** "Is exactly-once delivery possible?" "Guarantee per-customer ordering with 10 consumers."
- **Practice set:**
  - **Quiz (8):** semantics by commit position, ordering, DLQs.
  - **Scenario:** payment events are processed twice after a deploy. Diagnose and fix.
  - **Exercises:** "Write an idempotent handler with a processed-IDs table"; "Calculate backlog drain time".
  - **Flashcards:** delivery semantics; the difference between a queue and a log.
- **Sources:** PDF Java p67–68, Kafka p2; [R:kafka §B, §C9]; [R:sd §B, §C5]; [R:pat §C7]. NEW research: no.

### 17.2 Kafka architecture: topics, partitions, offsets, segments, retention, compaction, KRaft · C · ~35 min
- **Prereqs:** 17.1, 11.2
- **Objectives:** Describe the log model (partition → segments → offsets); compute key → partition and explain the remap when partitions are added; choose retention or compaction and explain tombstones; explain the KRaft controller quorum and its sizing; contrast KRaft with the ZooKeeper era.
- **Key ideas:**
  - Partitions are append-only logs. A segment rolls at 1 GiB or 7 days, and retention deletes whole segments [R:kafka §C2].
  - Defaults: `retention.ms` 7 days; `cleanup.policy` delete [R:kafka §A].
  - Compaction keeps the latest value per key. Tombstones are kept for `delete.retention.ms` (1 day); a consumer that lags longer than that can miss deletes [R:kafka §C2].
  - A keyed record goes to `murmur2(key) mod n`. Adding partitions remaps keys, and existing data does not move [R:kafka §C2].
  - KRaft basics:
    - `process.roles` is broker, controller, or both.
    - A Raft quorum of 3 or 5 controllers (2N+1) holds the `__cluster_metadata` log plus snapshots.
    - Combined broker+controller mode is not for critical production [R:kafka §C1].
  - Current release is 4.4.0. ZooKeeper was deprecated in 3.5 and removed in 4.0; 3.9 was the last bridge release. In 4.4, `broker.id` is deprecated in favour of `node.id` [R:kafka §A].
- **Worked example:**
  - **Key remap:** `customer-42` → P3 of 6 partitions. After growing to 8 partitions, new events may land on P5, which breaks per-key order [R:kafka §C2].
  - **Storage (DERIVED):** 50 MB/s for 7 days ≈ 30.2 TB; ×RF3 ≈ 91 TB of local disk. This motivates tiered storage.
  - **Quorum:** 3 controllers tolerate 1 failure, 5 tolerate 2, and 4 still tolerate only 1.
- **Interactive:** **W3 Simulator "Partition log"** (based on the PDF p1 figure).
  - **Produce:** keyed or keyless records.
  - **Watch:** segments roll; a retention clock deletes old segments; a compaction pass collapses keys and shows tombstones.
  - **"Add partition":** recolours the keys that move.
  - **Secondary:** **W1** ZooKeeper vs KRaft architecture toggle, plus a version timeline (2.8 → 3.3 → 3.5 → 3.6 → 3.9 → 4.0 → 4.4).
- **Common mistakes:**
  - ZooKeeper taught as current [PDF Kafka p2–4 (O1)].
  - "Messages are assigned randomly" [PDF Kafka p2 (O7)].
  - "Immutable" read as "kept forever" [PDF Kafka p1 (F7)].
  - Contradictory controller vs ZooKeeper roles [PDF Kafka p3 (F4)].
  - Combined mode in production; an even-sized controller quorum.
- **Legacy callout:** ZooKeeper mode (znodes, `/controller`, the 6-step startup on p4); `--zookeeper` tool flags; `broker.id` → `node.id` [R:kafka §A, §B K:3–4].
- **Go deeper:** Tiered storage (production-ready in 3.9); KIP-853 dynamic quorum; `kafka-metadata-shell.sh`.
- **Interview angle:** "Why did Kafka drop ZooKeeper?" "How do you choose a partition count, and why can't you reduce it later?"
- **Practice set:**
  - **Quiz (9):** storage model, compaction, quorum math.
  - **Scenario:** design a topic for per-user profile snapshots (compacted, keyed by `userId`).
  - **Exercises:** "Size the partition count"; "Rewrite PDF p2–4 for KRaft".
  - **Flashcards:** defaults; KRaft timeline.
- **Sources:** PDF Kafka p1–4; [R:kafka §A, §B, §C1, §C2, §D1, §D3]. NEW research: no.

### 17.3 Replication & durability: ISR, high watermark, acks × min.insync.replicas, unclean election · C · ~35 min
- **Prereqs:** 17.2
- **Objectives:** Define ISR, LEO and HW; predict producer and consumer outcomes for acks × `min.insync.replicas` × broker failures; compute write tolerance (N−M) vs read tolerance (N−1); explain unclean leader election as a CAP dial; describe Eligible Leader Replicas (ELR, KIP-966).
- **Key ideas:**
  - The ISR **includes** the leader. A follower drops out of the ISR after `replica.lag.time.max.ms` (30 s) without catching up [R:kafka §C3].
  - A record is committed once the whole ISR has it. The HW marks the committed prefix, which is all consumers can see [R:kafka §C3].
  - `acks=all` waits for the *current* ISR. If the ISR is smaller than min ISR, the producer gets `NotEnoughReplicas`. **The topic default for min ISR is 1**, not 2 [R:kafka §C3, §A].
  - Unclean leader election is off by default. Turning it on trades durability for availability [R:kafka §C3].
  - ELR is on for new clusters from 4.1: the HW stops advancing while ISR < min ISR [R:kafka §A, §C3].
  - Since 2.4 (KIP-392), consumers may fetch from the nearest follower [R:kafka §B K:1].
- **Worked example:** RF=3, min ISR=2, `acks=all`.
  - **One broker down:** writes still succeed.
  - **Two brokers down:** ISR=1, so writes get `NotEnoughReplicas`. The producer retries until `delivery.timeout.ms` (120 s), then fails. Consumers can still read up to the HW.
  - **Same failure with the default min ISR=1:** writes are accepted with a single copy. If that disk dies, acknowledged data is lost.
  - **Unclean election on:** a stale replica can become leader, and committed records are lost.
- **Interactive:** **W3 Simulator "acks × min.insync failover."**
  - **View:** three brokers, with LEO and HW bars for each replica.
  - **Settings:** `acks` 0/1/all, min ISR 1–3, unclean-election toggle.
  - **Buttons:** slow follower (it drops from the ISR after 30 s), kill leader, kill 2 brokers.
  - **Outcome log:** which records were lost or kept, and what error the producer saw.
- **Common mistakes:**
  - "acks=all means no data loss" [PDF Kafka p2 (F1)].
  - "RF N tolerates N−1 brokers down", applied to writes [PDF Kafka p1 (F2)].
  - "One leader and multiple ISR" (the leader is part of the ISR) [PDF Kafka p1 (F3)].
  - "Only the leader serves reads" [PDF Kafka p1 (O6)].
  - Setting min ISR = RF, so any single restart blocks writes.
- **Legacy callout:**
  - The old message-count ISR rule was replaced by the time-based `replica.lag.time.max.ms`.
  - The unclean-election default changed to false. The version is uncertain [R:kafka §D10], so teach only the current default.
- **Go deeper:** Leader epochs and log truncation; why Kafka's ISR needs only f+1 copies rather than a majority; rack awareness.
- **Interview angle:**
  - "RF=3, min ISR=2, acks=all: two brokers die. What happens to producers and to consumers?"
  - "Why can a fully caught-up consumer still show lag?"
- **Practice set:**
  - **Quiz (9):** outcome tables.
  - **Scenario:** a broker is restarted for patching while min ISR=3. What breaks?
  - **Exercises:** "Fill in the acks × min ISR × failures table"; "Choose settings for a payments topic".
  - **Flashcards:** ISR/HW/LEO; defaults.
- **Sources:** PDF Kafka p1–2; [R:kafka §A, §B, §C3, §D2, §D10, §D11]. NEW research: no.

### 17.4 Producers: partitioning, batching, compression, idempotence, transactions & exactly-once · C · ~35 min
- **Prereqs:** 17.2, 17.3
- **Objectives:** Explain how batches fill (`batch.size`, `linger.ms`) and get compressed; describe the keyed and keyless partitioners; explain idempotence (producer ID + sequence number), its prerequisites, and how it gets silently disabled; implement consume-transform-produce with EOS v2; state the scope of exactly-once.
- **Key ideas:**
  - **Defaults:**
    - `acks=all` and idempotence since 3.0.
    - `linger.ms` 5 since 4.0.
    - `batch.size` 16 KiB; `delivery.timeout.ms` 120 s; `max.in.flight` 5 [R:kafka §A].
  - **Keyless records** stick to one partition for about `batch.size` bytes. The partition is chosen uniformly, or adaptively under KIP-794 [R:kafka §C4].
  - **Idempotence:**
    - Requires `acks=all`, retries > 0 and at most 5 in-flight requests.
    - A conflicting setting silently disables it, unless idempotence was set explicitly.
    - It only covers one producer session [R:kafka §C4].
  - **Transactions:** `initTransactions` → `begin` → `send` → `sendOffsetsToTransaction` → `commit`. Downstream consumers use `read_committed` and read up to the last stable offset (LSO) [R:kafka §C5].
  - **Scope:** EOS covers Kafka → Kafka only. Database writes and HTTP calls need idempotent sinks or an outbox. KIP-939 has not shipped [R:kafka §C5, §E1].
- **Worked example (DERIVED):**
  - **Batching:** at 10,000 records/s of 1 KB to one partition, a 16 KiB batch fills in about 1.6 ms, before the 5 ms `linger.ms` expires. At 1,000 records/s, the batch closes on the 5 ms linger at about 5 KB.
  - **Transaction overhead:** about 3% at a 100 ms commit interval with 1 KB messages (a Confluent figure) [R:kafka §C5].
  - **Code:** the corrected PDF p4 producer.
- **Interactive:** **W6 CodeCompare "Fix the PDF producer."** The buggy version has the `props`/`prop` compile error, no callback and no try-with-resources. The fix sets acks and idempotence explicitly and adds a callback.
  - **Secondary:** **W1 Stepper "Transaction flow":** the log with commit/abort markers taking offsets, a `read_committed` consumer stopping at the LSO, and a zombie producer being fenced.
- **Common mistakes:**
  - The compile error in the PDF code [PDF Kafka p4 (K1)].
  - acks=1 presented as the typical choice [PDF Kafka p1–2 (O5)].
  - "Exactly once is very difficult" [PDF Kafka p2 (O4)].
  - Fire-and-forget `send()`; a new producer per request; `send().get()` inside a loop.
  - `retries=0` or 10 in-flight requests, which silently drops idempotence.
  - Committing `offset` instead of `offset+1`.
- **Legacy callout:**
  - Keyless partitioning moved from per-record round-robin to sticky (KIP-480) to uniform-sticky (KIP-794).
  - `linger.ms` changed from 0 to 5 in 4.0.
  - Before 3.0 the defaults were acks=1 and no idempotence.
  - `exactly_once` / `exactly_once_beta` → `exactly_once_v2` [R:kafka §A, §D5].
- **Go deeper:** KIP-890 defence against hanging transactions; consumers stalled behind the LSO; salting hot keys (which gives up per-key ordering).
- **Interview angle:**
  - "How does Kafka avoid duplicates when a produce request times out and is retried?"
  - "Is EOS end-to-end when the consumer writes to Postgres?"
- **Practice set:**
  - **Quiz (9):** defaults, idempotence rules, EOS scope.
  - **Scenario:** a duplicate row shows up in Postgres even though transactions are on. Explain why.
  - **Exercises:** "Fix the PDF producer"; "Write the consume-transform-produce loop".
  - **Flashcards:** each config ↔ its effect.
- **Sources:** PDF Kafka p1–2, p4; [R:kafka §A, §C4, §C5, §D4, §D5, §E1]. NEW research: no.

### 17.5 Consumers: groups, assignment & rebalancing (classic vs KIP-848), offsets, share groups · C · ~40 min
- **Prereqs:** 17.2, 17.4
- **Objectives:** Write a poll loop with manual commits for at-least-once delivery; distinguish position from committed offset and commit offset+1; compare eager, cooperative and KIP-848 rebalancing, and static membership; diagnose rebalance storms caused by `max.poll.interval.ms`; choose between a consumer group and a share group.
- **Key ideas:**
  - `KafkaConsumer` is not thread-safe. Only `wakeup()` may be called from another thread [R:kafka §C6].
  - Consumer defaults: auto-commit on (every 5 s), `auto.offset.reset=latest`, `max.poll.records` 500, `max.poll.interval.ms` 5 min [R:kafka §A].
  - Eager assignors revoke every partition on a rebalance; cooperative-sticky revokes only the partitions that move. Static membership (`group.instance.id`) avoids a rebalance on a quick restart [R:kafka §C6].
  - KIP-848 has been GA since 4.0; opt in with `group.protocol=consumer`. Assignment runs on the server and there is no global barrier. Making it the client default in 5.0 is a *plan* (KIP-1274), not a fact yet [R:kafka §A, §C6, §E11].
  - Share groups (production-ready in 4.2):
    - Consumers can outnumber partitions.
    - Each record is acknowledged individually: ACCEPT, RELEASE or REJECT.
    - The delivery-count limit is 5, and 4.4 adds a DLQ.
    - There is no ordering guarantee [R:kafka §A, §C6].
- **Worked example:**
  - **Assignment:** 6 partitions and 4 consumers gives 2, 2, 1, 1. With 7 consumers, one sits idle.
  - **Lag:** LEO 10,500 − committed 10,200 = 300. With 1,000/s arriving and 800/s processed, lag grows by 200/s.
  - **Rebalance storm:** 500 records × 1 s each = 500 s, which exceeds the 300 s poll interval. The member is evicted, its commit fails with `CommitFailedException`, and the group loops through rebalances. Fix: `max.poll.records=100`.
- **Interactive:** **W3 Simulator "Consumer groups & rebalancing"** (based on the PDF p2 figure).
  - **Setup:** partitions spread across brokers; add or remove consumers in groups A and B.
  - **Protocol selector:** eager, cooperative or KIP-848, animating which partitions pause.
  - **Indicators:** idle consumers, per-partition lag bars, a static-membership toggle for restarts.
  - **Share-group mode:** lock timers and ACCEPT/RELEASE/REJECT.
- **Common mistakes:**
  - "Never more consumers than partitions" stated as a universal rule [PDF Kafka p2 (O3)].
  - Rebalancing not covered at all [PDF Kafka p2 (O2)].
  - Auto-commit and `auto.offset.reset` not mentioned [PDF Kafka p2 (F9)].
  - Sharing one consumer across threads.
  - `latest` silently skipping a new group's backlog.
  - Expecting share groups to keep key order.
- **Legacy callout:** Consumer groups coordinated through ZooKeeper (the old Scala consumer) [PDF Kafka p3]; eager assignors; the classic protocol is planned for deprecation (a plan, not a fact).
- **Go deeper:** KIP-848 online migration and its limits (rack-aware assignment is incomplete [R:kafka §E12]); hand-off models from a poll thread to workers; the gap between lag and the LSO.
- **Interview angle:** "A rolling deploy of 50 consumers causes 50 rebalances. Fix it." "When would you choose a share group?"
- **Practice set:**
  - **Quiz (10):** commit semantics, protocols, share-group properties.
  - **Scenario:** lag keeps climbing and the logs show a rebalance every 5 minutes.
  - **Exercises:** "Write the manual-commit loop"; "Pick a group type for 3 workloads".
  - **Flashcards:** configs; protocols.
- **Sources:** PDF Kafka p2–3; [R:kafka §A, §B, §C6, §D6, §D7, §E8, §E11, §E12]. NEW research: no (open item E8: confirm `share.acknowledgement.mode`).

### 17.6 Kafka ecosystem & Spring: Streams, Connect, Schema Registry, Spring for Apache Kafka (error handling, DLT) · S · ~35 min
- **Prereqs:** 17.4, 17.5, 14.1
- **Objectives:** Choose between Kafka Streams, Kafka Connect and plain clients for a job; apply Schema Registry compatibility modes and the right upgrade order; configure `DefaultErrorHandler` with `DeadLetterPublishingRecoverer`; compare blocking and non-blocking retries in terms of ordering; build an outbox with Debezium.
- **Key ideas:**
  - **Kafka Streams** is a library, not a cluster: KStream/KTable, local state stores, `exactly_once_v2` [R:kafka §C7].
  - **Kafka Connect** has supported exactly-once source connectors since 3.3 [R:kafka §C7].
  - **Schema Registry** is a Confluent component, not part of Apache Kafka. Its default mode is BACKWARD, so you upgrade consumers first; under FORWARD you upgrade producers first [R:kafka §C7].
  - **Spring for Apache Kafka 4.2.0** [R:kafka §A, §C8]:
    - `KafkaTemplate.send` returns a `CompletableFuture`.
    - The default listener ack mode is BATCH, with Kafka auto-commit off.
    - `DefaultErrorHandler` defaults to `FixedBackOff(0, 9)`, i.e. 10 attempts.
    - Failed records go to `<topic>-dlt`, on the same partition number.
    - Poison bytes need `ErrorHandlingDeserializer`.
  - **Non-blocking retries** (`@RetryableTopic`) keep the partition flowing but break per-key order, and don't work with batch listeners [R:kafka §C8].
  - **Debezium's outbox router** keys messages by `aggregateid`, which keeps per-aggregate order [R:kafka §C9].
- **Worked example:**
  - **Retry and DLT:** `FixedBackOff(1000, 2)` gives 3 attempts over 2 s, then the record goes to `orders-dlt`.
  - **DLT sizing:** with 12 partitions on `orders`, the DLT needs at least 12.
  - **Blocking cost:** each poison record holds its partition for about 2 s.
  - **Schema change:** add an optional `currency` field (default `EUR`) under BACKWARD, and deploy consumers first.
- **Interactive:** **W1 Stepper "Retry → DLT."** A record fails, goes through the backoff attempts, then lands in the DLT with its diagnostic headers shown. Toggle to retry topics: record 2 (same key) overtakes record 1, which shows the ordering break.
- **Common mistakes:**
  - Using the `.DLT` suffix from old docs.
  - A DLT with fewer partitions than the source topic.
  - Deserialization errors without `ErrorHandlingDeserializer`, which loop forever.
  - Calling Schema Registry part of Apache Kafka.
  - Retry topics on batch listeners.
- **Legacy callout:**
  - `.DLT` → `-dlt` (3.3).
  - Spring Retry `@Backoff` → `@BackOff` (Spring Kafka 4.0).
  - `ListenableFuture` → `CompletableFuture` (removal version ASSUME).
  - Spring Cloud Stream's annotation model (status uncertain [R:sec §E6]).
- **Go deeper:** Streams state stores and KIP-1071; transactional state stores (4.4); `setMaxRecoveryFailures` (4.2).
- **Interview angle:** "Blocking vs non-blocking retries: what happens to ordering?" "How do you evolve an event schema without breaking consumers?"
- **Practice set:**
  - **Quiz (8):** compatibility modes, DLT rules, component roles.
  - **Scenario:** one poison message stalls partition 3. Choose a fix.
  - **Exercises:** "Configure the error handler and DLT"; "Plan a schema change under BACKWARD_TRANSITIVE".
  - **Flashcards:** components, compatibility modes.
- **Sources:** [R:kafka §A, §C7, §C8, §C9, §D9, §E9]; [R:pat §C7]. NEW research: no (open item E9: confirm how Boot wires `CommonErrorHandler`).

### 17.7 Choosing a broker: Kafka vs RabbitMQ vs others · S · ~25 min
- **Prereqs:** 17.1, 17.5
- **Objectives:** Compare Kafka and RabbitMQ on model, replay, ordering, consumer scaling, retry/DLQ, routing and retention; recommend a broker for 3 scenarios and justify it; explain how share groups and RabbitMQ Streams blur the line between them; name each broker's backpressure mechanism.
- **Key ideas:**
  - **Kafka** [R:kafka §C9]:
    - A partitioned log; you can replay within retention.
    - Ordering is per partition.
    - A consumer group can have no more active consumers than partitions.
    - DLQs live at the framework level, except in share groups.
  - **RabbitMQ 4.4** [R:kafka §A, §C9]:
    - Exchanges route messages to queues; an ack removes the message.
    - Quorum queues (Raft, 3 replicas) are the replicated queue type. Classic mirroring was removed in 4.0.
    - The delivery limit is 20, and dead-lettering (DLX) is native.
  - **Backpressure:** Kafka consumers pull, so lag grows instead. RabbitMQ pushes, limited by each consumer's `basic.qos` prefetch [R:kafka §C9].
  - **The line is blurring:** RabbitMQ Streams add replayable logs; Kafka share groups add queue semantics [R:kafka §C9].
  - **Others** (Pulsar, SQS, NATS) **(to research)**.
- **Worked example (DERIVED):**
  1. Audit stream, 20k events/s × 1 KB, 90-day replay: about 155 TB before replication → Kafka with tiered storage.
  2. Email jobs, 50/s, per-message retry plus DLQ → a RabbitMQ quorum queue, or a Kafka share group (4.2+).
  3. Per-customer ordered events → Kafka, keyed by `customerId`.
- **Interactive:** **W7 DecisionTree "Which broker?"**
  - **Questions:** Is replay needed? Per-key ordering? Per-message retry or DLQ? Complex routing? Throughput × retention? More consumers than partitions? Does the team already run one?
  - **Outcomes:** Kafka consumer group, Kafka share group, RabbitMQ quorum queue, RabbitMQ stream, or "research others", each with its trade-offs.
- **Common mistakes:**
  - "Add more consumers to scale", ignoring the partition cap [PDF Java p68].
  - Describing RabbitMQ with features that were removed (mirrored queues).
  - Using Kafka as a work queue with per-message retry and hitting head-of-line blocking (before 4.2).
- **Legacy callout:** RabbitMQ classic queue mirroring was removed in 4.0; use quorum queues [R:kafka §A].
- **Go deeper:** Super streams and single active consumer; global QoS on quorum queues; the change in delivery-limit counting in 4.3 [R:kafka §D12].
- **Interview angle:** "Kafka or RabbitMQ for (a) an audit trail with replay and (b) email jobs?" Expect an answer per scenario, not a single winner.
- **Practice set:**
  - **Quiz (7):** the comparison table.
  - **Scenario:** 200 consumers on a 12-partition topic.
  - **Exercise:** "Write a broker-choice ADR" (links to 21.2).
  - **Flashcards:** comparison dimension ↔ which broker wins.
- **Sources:** PDF Java p67–68; [R:kafka §A, §B J:67–68, §C9, §D12]. **NEW research: partly** (other brokers): pulsar.apache.org docs; AWS SQS Developer Guide; docs.nats.io (JetStream).

---

## M18 Observability & operations (prereq: M14)

### 18.1 The three signals: structured logs, metrics, traces; correlation IDs · C · ~25 min
- **Prereqs:** 14.1, 14.2
- **Objectives:** Choose the right signal (log, metric or trace) for a given question; configure structured JSON logging (ECS); propagate W3C `traceparent` and put the traceId into the MDC; explain why the traceId beats a home-grown correlation ID; avoid common logging anti-patterns.
- **Key ideas:**
  - **Structured logging** has been built in since Boot 3.4 (`logging.structured.format.console=ecs|gelf|logstash`). MDC entries and SLF4J key-values become JSON fields [R:sec §A15, §C11].
  - **Trace IDs:** traceId and spanId go into the MDC. Propagation works only through the **auto-configured** `RestClient.Builder` and `WebClient.Builder`. `RestClient.create()` loses it [R:sec §C11].
  - **Correlation IDs:** use the `traceparent` traceId. Carry a business request ID as baggage and copy it into the MDC with `correlation.fields` [R:sec §C11].
  - **12-factor:** logs are event streams written to stdout [R:sec §C12].
  - **Sampling:** the default rate is 10%, so rare errors are often missing from traces [R:sec §C11].
- **Worked example (DERIVED):**
  - **The trace:** a 6-hop request (gateway → orders → inventory/payments) has p99 1.8 s. Its trace waterfall shows 1.4 s spent in payments.
  - **The logs:** that span's traceId finds the matching JSON log lines in all 4 services.
  - **Sampling:** at 1,000 rps with 10% sampling, 100 traces/s are kept. A 0.1% error path (1 rps) is captured only about 0.1 times per second, which motivates tail sampling.
- **Interactive:** **W1 Stepper "Trace waterfall."**
  - Step through the spans of one request.
  - Click a span to see its attributes and the JSON log line that shares its traceId.
  - Toggle "built with `RestClient.create()`" to watch the trace break into orphan traces.
- **Common mistakes:**
  - Building HTTP clients by hand, which breaks propagation.
  - Logging the same exception at every layer.
  - Treating logs as the only signal.
  - A custom `X-Correlation-Id` that ignores the trace context.
  - Monitoring described only as "needs monitoring of multiple services" [PDF DP p44]. That is correct but incomplete; extend it with tracing.
- **Legacy callout:** Spring Cloud Sleuth (its last line, 3.1, runs only on Boot 2.x) → Micrometer Tracing [R:sec §A12]. B3 vs W3C defaults: ASSUME, verify.
- **Go deeper:** Tail sampling in the OTel Collector; exemplars; the OTel Logback appender, which is still alpha.
- **Interview angle:** "How do you find the slow service in a 6-hop request?" "Why is Sleuth gone?"
- **Practice set:**
  - **Quiz (8):** signal choice, propagation rules, sampling.
  - **Scenario:** traces stop at the inventory service. Find the cause.
  - **Exercises:** "Turn on ECS logs + trace correlation"; "Rewrite 5 log statements".
  - **Flashcards:** signals, property names.
- **Sources:** PDF DP p44–45 (figure: observability patterns); [R:sec §A12, §A15, §B, §C11, §C12]. NEW research: no.

### 18.2 Spring Boot Actuator: endpoints, health groups, Kubernetes probes, securing endpoints · C · ~25 min
- **Prereqs:** 18.1, 15.4, 9.4
- **Objectives:** Expose only the endpoints you need, using the access model; secure Actuator with its own filter chain; decide what liveness, readiness and startup probes should each check; configure graceful shutdown with a preStop hook; explain why `heapdump` and `env` are sensitive.
- **Key ideas:**
  - **Exposure:** only `health` is exposed by default.
  - **Access model** (Boot 3.4+): `none`, `read-only` or `unrestricted`.
  - **Sensitive endpoints:** `heapdump` has had `access=none` by default since 3.5, and `shutdown` is off [R:sec §A17–A18, §C10].
  - **Health:**
    - DOWN or OUT_OF_SERVICE → HTTP 503.
    - `show-details` defaults to `never`.
    - **Liveness must not check external systems** [R:sec §C10].
  - **Probes** are on by default in Boot 4. In 3.x they turned on only when Kubernetes was detected [R:sec §A19, §D5].
  - **Graceful shutdown** has been on by default since 3.4. Add a preStop sleep, and keep `terminationGracePeriodSeconds` (default 30 s) longer than the shutdown phase [R:sec §A16, §C12].
- **Worked example:**
  - **DB in the liveness probe:** a DB blip fails liveness, so all 10 pods restart in a loop.
  - **DB in readiness instead:** pods leave the Service and come back when the DB recovers.
  - **Shutdown timing:** preStop 10 s + drain 30 s (the believed default, [R:sec §E5]) = 40 s, which is more than the 30 s grace period. Kubernetes sends SIGKILL mid-drain. Fix: set the grace period to 45 s.
- **Interactive:** **W3 Simulator "Probe & shutdown."**
  - **Pod timeline:** inject "DB down" or "deadlock".
  - **Probe config:** choose which checks go into liveness and readiness.
  - **Sliders:** preStop duration, drain timeout, grace period.
  - **Outcomes:** dropped requests, restarts, and the order of events.
- **Common mistakes:**
  - `include: "*"` in production.
  - A DB check in liveness.
  - `POST /actuator/loggers` with no CSRF or authorization handling.
  - Exposing `heapdump`.
  - Forgetting that a custom `SecurityFilterChain` switches off Boot's default Actuator security.
- **Legacy callout:**
  - `.enabled` → `.access` (Boot 3.4).
  - Probes on only when Kubernetes is detected (3.x) → on by default (Boot 4).
  - Graceful shutdown was opt-in before 3.4 [R:sec §A16, §A18–A19].
- **Go deeper:** A separate management port vs `additional-path`; the SSL health indicator's `expiringChains` (Boot 4.0); the `sbom` endpoint (ASSUME).
- **Interview angle:** "What should liveness check, and what should readiness check?" "What happens between `kubectl delete pod` and process exit?"
- **Practice set:**
  - **Quiz (8):** defaults, probe semantics, the access model.
  - **Scenario:** 502s appear on every deploy.
  - **Exercises:** "Write a production Actuator config"; "Design probe groups for a service with DB + Kafka".
  - **Flashcards:** endpoints, defaults.
- **Sources:** [R:sec §A16–A19, §C10, §C12, §D5, §E3, §E5]. NEW research: no.

### 18.3 Micrometer & OpenTelemetry: meters, tags & cardinality, tracing, OTLP · S · ~35 min
- **Prereqs:** 18.1, 18.2
- **Objectives:** Pick the right meter type; compute series cardinality and keep tags bounded; aggregate percentiles correctly with histograms; instrument code with the Observation API so it produces both a metric and a span; wire OTLP export in Boot 4.2, and choose between the starter and the agent.
- **Key ideas:**
  - **Meters:** a meter's identity is its name plus its tags. Common types: Counter, Gauge, Timer, DistributionSummary, LongTaskTimer [R:sec §C11].
  - **Cardinality:** unbounded tag values (raw URIs, user IDs) explode the number of series [R:sec §C11].
  - **Percentiles:** client-side percentiles **cannot be aggregated** across instances. Use histograms with `histogram_quantile` [R:sec §C11].
  - **Observation API:** a single `Observation` produces both a timer and a span. Low-cardinality keys go to metrics; high-cardinality keys go to the span only [R:sec §C11].
  - **Boot 4 OTel setup:**
    - `spring-boot-starter-opentelemetry` ships Micrometer Tracing (OTel bridge) + `micrometer-registry-otlp`.
    - 4.2 adds shared `management.opentelemetry.otlp.*` properties and opt-in OTel semantic conventions.
    - Versions: Micrometer 1.18, Tracing 1.8, OTel 1.68 [R:sec §A13–A14].
  - **Who exports metrics:** "Micrometer instruments, OTLP transports". OTel metrics are exported by Micrometer, not the OTel SDK [R:sec §D3].
  - **Starter vs agent:** the starter is preferred over the OTel Java agent [R:sec §C11].
- **Worked example (DERIVED):**
  - **Cardinality:** `http.server.requests` with 50 URI templates × 4 methods × 8 statuses × 20 pods = 32,000 series. Adding a `userId` tag (1 M users) gives 3.2 × 10¹⁰ series.
  - **Percentiles:** pod A has p99 100 ms and pod B has p99 900 ms. Their average, 500 ms, is not the fleet p99.
- **Interactive:** **W5 Calculator "Cardinality."**
  - **Inputs:** pick tags and their cardinalities.
  - **Output:** a live series count, with a warning above a threshold.
  - **Second tab:** a "percentile averaging" demo showing the true p99 computed from merged histograms vs the naive average.
- **Common mistakes:**
  - Tagging metrics with `userId` or the raw path.
  - Averaging p99s across pods.
  - Using client-side percentiles where you need fleet aggregates.
  - Building clients with `RestClient.create()`.
  - Assuming the OTel SDK exports the metrics.
- **Legacy callout:** Sleuth; `management.tracing.enabled` → `management.tracing.export.enabled` (Boot 4.0) [R:sec §A12, §C11].
- **Go deeper:** OTel semantic conventions opt-in (4.2); exemplars; RED/USE methods.
- **Interview angle:** "OTel agent or Boot starter? Defend your choice." "Why can't you average p99s?"
- **Practice set:**
  - **Quiz (9):** meter types, cardinality math, export paths.
  - **Scenario:** the Prometheus bill tripled after a release.
  - **Exercises:** "Instrument checkout with an Observation"; "Audit tags on 5 metrics".
  - **Flashcards:** meters, properties.
- **Sources:** [R:sec §A12–A14, §C11, §D3]. NEW research: no.

### 18.4 SRE practice: SLI/SLO/SLA, error budgets, alerting, incident response & postmortems · S · ~35 min
- **Prereqs:** 18.3 (19.1 helpful)
- **Objectives:** Define SLI, SLO and SLA; compute error budgets and burn rates; design alerts on symptoms and burn rate; run an incident with clear roles and a timeline; write a blameless postmortem with corrective actions.
- **Key ideas:**
  - **Definitions:**
    - **SLI:** what you measure.
    - **SLO:** the target, set on an SLI.
    - **SLA:** a contract with consequences.
  - **Choosing SLOs:**
    - Never target 100%.
    - Keep the internal SLO tighter than the published one.
    - Have few SLOs; start loose and tighten [R:sd §C6].
  - **Error budget** = 1 − SLO. While budget remains, releases continue; when it runs out, releases stop and the work goes to reliability. 99.9% allows 43.2 min of downtime per month [R:sd §C1, §C6].
  - **Measure with percentiles,** not averages [R:sd §C1].
  - Multi-window, multi-burn-rate alerting **(to research)**.
  - Incident roles (incident commander, communications, operations) and mitigate-first **(to research)**.
  - Blameless postmortems and corrective-action tracking **(to research)**.
- **Worked example (DERIVED):**
  - **Budget:** a 99.9% monthly SLO at 50 M requests/month (≈ 19.3 rps) allows 50,000 failed requests.
  - **Partial incident:** a deploy failing 2% of traffic for 1 h fails ≈ 1,390 requests, about **2.8%** of the budget.
  - **Full outage:** the whole budget lasts ≈ 43 min (50,000 ÷ 19.3 rps ≈ 2,590 s), which matches the 43.2 min/month figure.
  - **Correction:** Phase 2 [R:sd §C6] claims the 2% case "burns more than the whole month's budget". That is an arithmetic error; use the figures above.
- **Interactive:** **W5 Calculator "Error-budget burn-down."**
  - **Inputs:** an SLO and monthly traffic.
  - **Incidents:** inject them as error % × duration.
  - **Outputs:** remaining budget, burn rate, and a release gate that flips when the budget is spent.
- **Common mistakes:**
  - Targeting 100%.
  - Alerting on causes (CPU) instead of user-facing symptoms (to research).
  - Using average latency as the SLI.
  - Postmortems that blame a person.
  - Action items with no owner.
- **Legacy callout:** The AWS Well-Architected Reliability Pillar whitepaper is now marked "historical reference" [R:sd §A].
- **Go deeper:** Error-budget policy documents; game days and chaos testing; load shedding vs SLO (19.4).
- **Interview angle:** "Design SLOs for a checkout API." "The error budget runs out mid-month: what changes?"
- **Practice set:**
  - **Quiz (8):** definitions, budget math.
  - **Scenario:** a 20-minute full outage on day 3 of the month.
  - **Exercises:** "Write the SLOs + budget policy"; "Draft a postmortem from a timeline".
  - **Flashcards:** terms, numbers (nines → minutes).
- **Sources:** [R:sd §A, §C1, §C6] (SRE book chapters cited there). **NEW research: yes:**
  - Google SRE book: "Service Level Objectives", "Embracing Risk", "Managing Incidents", "Postmortem Culture: Learning from Failure"
  - SRE Workbook: "Alerting on SLOs", "Incident Response"
  - PagerDuty Incident Response docs (response.pagerduty.com)

---

## M19 System design (prereq: M11, M16, M17)

### 19.1 The system-design interview method & back-of-the-envelope estimation · C · ~35 min
- **Prereqs:** 11.3 (helpful)
- **Objectives:** Run the 8-step method end to end; express NFRs as percentile SLOs; estimate QPS, storage and bandwidth to an order of magnitude; apply Little's law; use the latency table as ratios rather than absolutes.
- **Key ideas:**
  - **The 8 steps:** functional requirements → NFRs as SLOs → estimates → API → data model → high-level design → 1–2 deep dives → bottlenecks and evolution [R:sd §C1].
  - **Percentiles, not averages:** Dynamo's SLAs were set at p99.9 ("300 ms for 99.9% at 500 rps") [R:sd §C1].
  - **Dean's example:** reading 30 thumbnails serially takes ≈ 560 ms; reading them in parallel takes ≈ 18 ms. Estimation exists to choose between designs [R:sd §C1].
  - **Latency numbers:** Dean (2009) and Norvig (~2014) are dated. Teach ratios, not absolute values [R:sd §A, §D6, §E4].
  - **Little's law:** L = λ × W [R:sd §C1].
- **Worked example (DERIVED, URL shortener inputs):**
  - **Writes:** 100 M new URLs/month ÷ 2.59 M s ≈ **39/s**; at a 3× peak, ≈ 116/s.
  - **Reads:** 100:1 → ≈ 3,860/s on average.
  - **Storage:** over 5 years that is 6 × 10⁹ URLs × 500 B = **3 TB**, or 9 TB at RF3.
  - **Code space:** base62⁷ ≈ 3.5 × 10¹², far more than the 6 × 10⁹ codes needed.
  - **Little's law:** 2,000 rps × 200 ms = 400 requests in flight.
  - **Fan-out tail:** a request touching 100 backends hits at least one backend's p99 with probability 1 − 0.99¹⁰⁰ ≈ 63%.
- **Interactive:** **W5 Calculator "Back-of-envelope."**
  - **Inputs:** DAU, actions per user, R:W ratio, object size, retention, RF, peak factor.
  - **Outputs:** QPS, storage, bandwidth, and the cache size for the hot 20%.
  - **Second panel:** a log-scale "latency ladder" with a "human time" mode (1 ns = 1 s), clearly labelled 2009 data.
- **Common mistakes:**
  - Designing before asking about the R:W ratio, data size and consistency needs.
  - Quoting averages.
  - Using 2009 disk-seek figures as if they described current hardware.
  - False precision (one significant figure is enough).
- **Legacy callout:** Dated data rather than a legacy API: spinning-disk numbers in the classic tables [R:sd §A].
- **Go deeper:** Tail at scale and request hedging; the Dynamo SLA design; capacity planning in resources, not QPS.
- **Interview angle:** "Estimate the storage for X." "Turn 'it should be fast' into an SLO."
- **Practice set:**
  - **Quiz (8):** estimation arithmetic, method steps.
  - **Scenario:** an interviewer gives only "design Instagram stories"; ask the first 5 questions.
  - **Exercises:** "Estimate 3 systems"; "Little's law pool sizing".
  - **Flashcards:** powers of ten, seconds/day, nines.
- **Sources:** [R:sd §A, §C1, §D6, §E4]. NEW research: no.

### 19.2 Scaling building blocks: stateless services, load balancers (L4/L7), CDNs, autoscaling · C · ~30 min
- **Prereqs:** 19.1, 20.1
- **Objectives:** Compare vertical and horizontal scaling; make a service stateless; contrast L4 with L7 load balancing; choose an LB algorithm (RR, least-conn, P2C, weighted); size a fleet for zone loss; place a CDN and autoscaling in a design.
- **Key ideas:**
  - **L7 vs L4:**
    - L7 evaluates rules, then picks a target (round-robin by default).
    - L4 hashes the flow and pins each TCP connection to one target for its lifetime [R:sd §C2].
  - **Algorithms (nginx):** weighted RR (default), `least_conn`, `ip_hash`, consistent hash, and `random two` (power of two choices) [R:sd §C2].
  - **Round robin at scale:** it can leave a 2× CPU spread across backends. Least-loaded balancing can "sinkhole" traffic into a backend that fails fast. Weighted RR driven by backend utilisation narrows the spread [R:sd §C2, §D4].
  - **Statelessness:** keep sessions out of the instance; avoid sticky sessions [R:sd §C2].
  - **CDN freshness:** `stale-while-revalidate` and `stale-if-error`; 301 and 308 are heuristically cacheable [R:sd §C3].
  - **Autoscaling signals and limits (to research).**
- **Worked example (DERIVED):**
  - **Base fleet:** 30k peak rps ÷ 1,500 rps per instance at 60% CPU = 20 instances.
  - **N+2:** 22 instances.
  - **Surviving the loss of a whole zone out of 3:** 20 ÷ ⅔ = **30** (10 per zone).
  - **Correction:** Phase 2's "about 23" [R:sd §C2] mixes these two models. Teach both explicitly.
- **Interactive:** **W3 Simulator "LB algorithm race."**
  - **Setup:** N backends of different speeds, fed a stream of mixed-cost requests.
  - **Toggles:** RR, least-conn, P2C, weighted.
  - **Charts:** CPU and p99 per backend.
  - **"Kill backend":** shows the health-check detection delay and the sinkhole effect.
- **Common mistakes:**
  - "A monolith only scales vertically" [PDF DP p43 (Q30)].
  - "Horizontal scaling is endless" [PDF DP p43 (Q31)].
  - Health checks that are too shallow, or deep checks that cascade.
  - Long-lived gRPC connections behind an L4 LB.
  - Sticky sessions.
- **Legacy callout:** —
- **Go deeper:** Deterministic subsetting; lame-duck draining; Kubernetes HPA signals (to research).
- **Interview angle:** "Why isn't round robin enough at scale?" "L4 or L7 for gRPC?"
- **Practice set:**
  - **Quiz (8):** L4/L7, algorithms, sizing.
  - **Scenario:** one backend is 3× slower; RR p99 explodes. Fix it.
  - **Exercises:** "Fleet sizing with zone loss"; "Pick LB + algorithm for 3 traffic types".
  - **Flashcards:** algorithms, headers.
- **Sources:** PDF DP p43; [R:sd §C2, §C3, §D4]. **NEW research: partly:** kubernetes.io Horizontal Pod Autoscaling docs; RFC 9111 (HTTP Caching); RFC 5861 (stale-* extensions).

### 19.3 Caching strategies: cache-aside, read/write-through, write-behind, invalidation, stampedes · C · ~35 min
- **Prereqs:** 19.1, 11.6
- **Objectives:** Implement cache-aside with the correct write order; compare read-through, write-through and write-behind; explain the stale-set race and how leases fix it; mitigate stampedes with coalescing, leases, early expiry and TTL jitter; compute mean latency and DB load from the hit ratio.
- **Key ideas:**
  - **Cache-aside writes:** update the DB **then** invalidate the cache. Deleting first lets a reader re-cache stale data [R:sd §C3].
  - **Two views [R:sd §D3]:**
    - **Invalidate on write** (Azure, Facebook): "deletes are idempotent", and safer under concurrent writers.
    - **Write-through** (AWS ElastiCache): fresh reads, but writes pay twice and the cache churns.
    - Present both. Without leases or versioning, both still leave races.
  - **Facebook leases:** solve both the stampede and the stale set. Herd-prone queries dropped from 17K/s to 1.3K/s [R:sd §C3].
  - **Other protections:** request coalescing, soft vs hard TTL, negative caching, XFetch early expiry (paper only partly read [R:sd §E6]) [R:sd §C3].
  - **Cache addiction:** a flush can overload dependencies [R:sd §C3].
  - **Redis:** approximate LRU by sampling, plus LFU; 8.6 adds `lrm` policies [R:sd §A, §C3].
- **Worked example (DERIVED):** Cache 1 ms, DB 20 ms.
  - **90% hit ratio:** mean ≈ 0.9 × 1 + 0.1 × 21 = **3 ms**, and DB load drops 10×.
  - **99% hit ratio:** ≈ 1.2 ms, and DB load drops 100×.
  - **Flush:** the DB suddenly sees 10–100× its usual load.
- **Interactive:** **W3 Simulator "Cache-aside & stampede."**
  - **Flow animation:** read-miss → DB → set; write → DB → delete.
  - **Race replay:** two interleaved clients produce the stale-set race; replay with "leases" on.
  - **Herd slider:** compares no protection, coalescing, leases and XFetch, with a chart of DB QPS.
- **Common mistakes:**
  - Deleting the cache before the DB write.
  - Caching nulls forever.
  - The same TTL on every key.
  - No protection for hot keys.
  - Treating the cache as the source of truth.
- **Legacy callout:** —
- **Go deeper:** Gutter pools; local (Caffeine) vs shared (Redis) caches; hit ratio = `keyspace_hits / (hits + misses)`.
- **Interview angle:** "Walk through the stale-set race and fix it." "Delete or update on write? Defend your answer." (Expect both views.)
- **Practice set:**
  - **Quiz (9):** write order, strategies, stampede fixes.
  - **Scenario:** a celebrity profile key expires and the DB melts.
  - **Exercises:** "Cache-aside with Spring + Redis pseudo-code"; "Hit-ratio math".
  - **Flashcards:** strategies, races.
- **Sources:** [R:sd §A, §C3, §D3, §E6]. NEW research: no.

### 19.4 Rate limiting: token bucket, leaky bucket, fixed/sliding windows; distributed limiters · C · ~30 min
- **Prereqs:** 19.1, 11.6
- **Objectives:** Simulate the token bucket, leaky bucket, fixed window and sliding window; compute Cloudflare's sliding-window approximation; choose 429 or 503 with `Retry-After`; design a Redis-backed distributed limiter that fails open; distinguish rate limiting from load shedding.
- **Key ideas:**
  - **Token bucket** allows bursts (Stripe, Redis) [R:sd §C6].
  - **Leaky bucket** smooths output. nginx `limit_req` returns **503 by default** [R:sd §C6, §D8].
  - **Fixed window** lets through spikes at window boundaries.
  - **Sliding window:** `prev × overlap + current`. In Cloudflare's run it mis-decided 0.003% of 400 M requests [R:sd §C6].
  - **Status codes:**
    - 429 (RFC 6585) for per-client limits; MAY carry `Retry-After`; must not be cached.
    - 503 for shedding system overload.
    - The `RateLimit` headers are still a draft [R:sd §A, §C6, §D8].
  - **Stripe's limiter stack:** 4 layers (rate, concurrency, fleet shedder, worker shedder); fails open; dark-launches new limiters [R:sd §C6].
- **Worked example:**
  - **Token bucket** (capacity 10, refill 5/s): a burst of 20 at t=0 → 10 admitted, 10 rejected with 429. `Retry-After: 2` is the time to refill all 10.
  - **Fixed window** (100/min): 100 requests at 0:59 plus 100 at 1:00 → 200 in 2 s.
  - **Sliding window:** 42 × 0.75 + 18 = 49.5.
- **Interactive:** **W3 Simulator "Rate-limiter lab."**
  - **Algorithm:** token bucket, leaky bucket, fixed window or sliding window.
  - **Parameters:** capacity, refill, window.
  - **Patterns:** burst, steady, boundary-straddling.
  - **View:** an accept/reject timeline with a counter panel.
- **Common mistakes:**
  - A per-instance limit used as a global quota.
  - Returning 500 for overload.
  - Leaving nginx on its default 503 for per-user limits.
  - No `Retry-After` header.
  - Calling the `RateLimit` headers a standard.
- **Legacy callout:** —
- **Go deeper:** SRE adaptive throttling; shuffle sharding; GCRA (to research).
- **Interview angle:** "Token bucket or leaky bucket: when?" "Rate limiting vs load shedding."
- **Practice set:**
  - **Quiz (8):** algorithm behaviours, status codes.
  - **Scenario:** limits work per pod, but customers exceed their plan by 5×.
  - **Exercises:** "Trace 3 request patterns through 4 algorithms".
  - **Flashcards:** algorithms ↔ properties.
- **Sources:** [R:sd §A, §C6, §C11, §D8]. NEW research: no.

### 19.5 Distributed systems core: clocks, consensus (Raft), leader election, distributed locks & fencing · S · ~45 min
- **Prereqs:** 11.1, 11.3, 6.2
- **Objectives:** Compare Lamport and vector clocks and detect concurrent events; step through a Raft election and commit; size quorums; explain fencing tokens and argue both sides of the Redlock debate; use `nanoTime` rather than `currentTimeMillis` to measure durations.
- **Key ideas:**
  - **Lamport clocks** cannot detect concurrency; **vector clocks** can (neither vector dominates) [R:sd §C7].
  - **Raft:**
    - Makes progress with any majority.
    - Election timeouts are randomised in 150–300 ms.
    - A node votes only for a candidate whose log is at least as up to date as its own.
    - Timing must satisfy broadcastTime ≪ electionTimeout ≪ MTBF [R:sd §C7].
  - **Quorum sizes:** a majority is ⌈(n+1)/2⌉, so 4 nodes tolerate only 1 failure. Quorums alone are not linearizable [R:sd §C7].
  - **Wall clocks vs elapsed time:** NTP can step the wall clock; `nanoTime()` is monotonic [R:sd §C7].
  - **Two views on Redlock [R:sd §D1]:**
    - **Kleppmann:** a lease can expire during a GC pause, so you need fencing tokens; Redlock relies on timing assumptions.
    - **antirez:** pauses hurt every lease-based lock; random tokens with check-and-set are enough.
    - **Synthesis:** efficiency locks vs correctness locks.
- **Worked example:**
  1. Client 1 takes a 30 s lease with token 33, then pauses for 40 s in GC.
  2. The lease expires. Client 2 acquires the lock with token 34 and writes.
  3. Client 1 resumes and writes with token 33. Storage rejects it because 33 < 34.
  4. Without fencing, client 1's stale write would silently win.
- **Interactive:** **W1 Stepper "Raft election"** with 5 nodes and randomised timers.
  - **Actions:** kill the leader; partition the network.
  - **Displayed:** terms, votes, commit index.
  - **Secondary:** **W3 "Lock + GC pause timeline"** with a fencing on/off toggle.
- **Common mistakes:**
  - Measuring durations with `currentTimeMillis()`.
  - `SETNX` + TTL used as a correctness lock with no fencing.
  - Even-sized clusters.
  - Assuming quorum = linearizable.
  - Treating the ZooKeeper "majority quorum" on [PDF Kafka p4] as Kafka-specific rather than a general rule. The rule itself is correct.
- **Legacy callout:** —
- **Go deeper:** Paxos (prepare/promise, accept); FLP, informally (ASSUME); Jepsen's consistency map; Paxos Commit.
- **Interview angle:** "Design a lock service." "Why 5 nodes, not 4?"
- **Practice set:**
  - **Quiz (10):** clock comparisons, quorum math, fencing.
  - **Scenario:** two cron instances both ran the nightly billing job.
  - **Exercises:** "Label Lamport/vector timestamps on a diagram"; "Write the fencing check".
  - **Flashcards:** terms, timings.
- **Sources:** PDF Kafka p4; [R:sd §C7, §D1, §E8]. NEW research: no.

### 19.6 IDs, idempotency & "exactly-once": UUIDv7, Snowflake IDs, idempotency keys, 2PC vs saga · S · ~35 min
- **Prereqs:** 19.5, 16.3, 14.3
- **Objectives:** Compare UUIDv4, UUIDv7 and Snowflake on size, ordering and coordination; implement idempotency keys (atomic storage, response replay, mismatch handling); explain why 2PC blocks and what a saga trades away; restate "exactly-once" as at-least-once + idempotence.
- **Key ideas:**
  - **UUIDs (RFC 9562):** v7 is a 48-bit ms timestamp plus random bits; "SHOULD use v7 over v1/v6". Random UUIDs hurt index locality. UUIDs MUST NOT be security capabilities [R:sd §A, §C7].
  - **Snowflake:** 41-bit time + 10-bit machine + 12-bit sequence. It needs no coordination and refuses to run if the clock goes backwards [R:sd §C7].
  - **Idempotency keys:**
    - Store the key and the mutation atomically.
    - Replay the saved response, including 500s (Stripe).
    - The IETF draft uses 409 for an in-flight duplicate and 422 for a payload mismatch.
    - The header is still a draft [R:sd §A, §C6, §D9].
  - **2PC:** the coordinator is a single point of failure, and "yes" voters block until it recovers. A saga gives up isolation instead [R:sd §C7].
- **Worked example (DERIVED):**
  - **Snowflake capacity:** 4,096 IDs/ms is ≈ 4.1 M/s per worker; 2⁴¹ ms ≈ 69.7 years of IDs.
  - **Idempotent retry:**
    1. `POST /charges` with key K1 times out on the client.
    2. The client retries with K1, and the server replays the stored 201.
    3. Reusing K1 with a different amount → 422.
    4. A concurrent duplicate → 409.
- **Interactive:** **W5 Calculator "ID anatomy & capacity."**
  - **Pick a scheme:** UUIDv4, UUIDv7 or Snowflake.
  - **Bit-field view:** with editable widths; outputs IDs/ms, lifetime and collision odds.
  - **Secondary:** **W1 Stepper "Idempotent retry"**: client → server → key table, covering the timeout path.
- **Common mistakes:**
  - UUIDv4 primary keys on a clustered B-tree with a high insert rate.
  - Treating a UUID as a secret.
  - Retrying a POST without a key.
  - Writing the key in a separate transaction from the mutation.
  - 2PC named only in passing [PDF DP p46].
- **Legacy callout:** RFC 4122 → RFC 9562; UUIDv1/v6 → v7 [R:sd §A].
- **Go deeper:** UUIDv7 in the JDK (unknown [R:sd §E11]); Paxos Commit; key retention windows (≥ 24 h at Stripe).
- **Interview angle:** "Choose an ID scheme for a sharded DB." "Make a payment API safe to retry."
- **Practice set:**
  - **Quiz (9):** ID properties, idempotency status codes, 2PC.
  - **Scenario:** the mobile client double-submits orders on a flaky network.
  - **Exercises:** "Idempotency-key table + filter design"; "Decode a Snowflake ID".
  - **Flashcards:** RFC numbers, bit layouts.
- **Sources:** PDF DP p46; [R:sd §A, §C6, §C7, §D9, §E11]. NEW research: no.

### 19.7 Case study: URL shortener · C · ~40 min
- **Prereqs:** 19.1–19.4
- **Objectives:** Apply the full method to one system; estimate load and storage; choose how short codes are generated; choose between 301/308 and 302/307 and explain the analytics trade-off; design the caching and the anti-abuse rate limiting.
- **Key ideas:**
  - **Code generation:**
    - Counter or Snowflake → base62: codes are sortable and need no collision check, but they are guessable.
    - Random codes are unguessable but need a collision check.
    - Either way, IDs are not secrets [R:sd §C11, §C7].
  - **Redirect status:**
    - 301/308 are heuristically cacheable: browsers and CDNs absorb repeat clicks, but you lose per-click analytics.
    - 302/307 send every click back to you.
    - 307/308 preserve the HTTP method [R:sd §C9, §C11].
  - **Caching and abuse:** cache hot codes with cache-aside, and rate-limit creation [R:sd §C11].
- **Worked example (DERIVED):**
  - **Writes:** 100 M new URLs/month ≈ 39/s (≈ 116/s at peak).
  - **Reads:** at 100:1, ≈ 3,860/s average and ≈ 11.6k/s at peak.
  - **Storage:** 5 years = 6 B URLs × 500 B ≈ 3 TB.
  - **Code space:** 7 base62 characters give 3.5 × 10¹² codes.
  - **Cache:** caching the 20% of one month's URLs that are hottest is 20 M × 500 B = 10 GB, which fits on one Redis node.
- **Interactive:** **W3 Simulator "Redirect lab."**
  - **Setup:** pick 301, 302, 307 or 308, then fire 1,000 clicks from 50 simulated browsers through a CDN.
  - **Counters:** origin hits, analytics events, CDN hits.
  - **Generator toggle:** sequential vs random codes, to demonstrate enumeration.
  - **Secondary:** **W5** estimate presets for the shortener.
- **Common mistakes:**
  - Random codes with no collision check.
  - Using 301 when you need per-click analytics, or 302 when you wanted CDN offload.
  - Enumerable sequential codes exposing private links.
  - No rate limit on creation.
- **Legacy callout:** —
- **Go deeper:** custom aliases; expiry and clean-up jobs; multi-region writes.
- **Interview angle:** "Design a URL shortener." "How do you stop people enumerating links?"
- **Practice set:**
  - **Quiz (8):** status codes, estimates, ID schemes.
  - **Scenario:** marketing now wants per-click analytics on existing 301 links. What can and can't you do?
  - **Exercises:** "Full design write-up (template)"; "Base62 encoder".
  - **Flashcards:** redirect semantics.
- **Sources:** [R:sd §C1, §C3, §C6, §C7, §C9, §C11]. NEW research: no.

### 19.8 Case study: distributed rate limiter / API gateway · S · ~40 min
- **Prereqs:** 19.4, 16.4, 16.6
- **Objectives:** Design layered limiting (per key, concurrency, fleet shedding); choose where limiter state lives (central Redis vs local token caches) and accept the overshoot that follows; decide what happens when Redis fails; return standard responses; place the limiter in the gateway.
- **Key ideas:**
  - **Stripe's four layers:** request rate, concurrency, fleet-usage shedder, worker shedder. Fail open, dark-launch new limits and keep kill switches [R:sd §C6, §C11].
  - **Limit vs shed:** keep per-user limits separate from global load shedding [R:sd §C11].
  - **Responses:** 429 for per-client limits, 503 when shedding [R:sd §D8].
  - **Resilience4j RateLimiter** is an in-process limiter (default 50 per 500 ns period). It is not a global quota [R:sec §C9].
  - **Gateway:** Spring Cloud Gateway WebFlux or MVC sits in front. Its rate-limiter filter in 5.1 still needs verifying (ASSUME) [R:sec §C8].
- **Worked example (DERIVED):**
  - **Load:** 1 M API keys at 100 req/min each; the gateway peaks at 50k rps.
  - **Central Redis:** one INCR per request = 50k ops/s, plus ~0.5 ms of round trip on every request.
  - **Local token caches:** each node prefetches 10 tokens per key. Redis traffic drops to ~5k ops/s, at the cost of up to 10 × N(nodes) overshoot per key.
  - **If Redis fails:** failing open keeps the API up; failing closed means a Redis outage becomes an API outage.
- **Interactive:** **W7 DecisionTree "Limiter placement."**
  - **Questions:** Global or per-instance quota? Tolerance for overshoot? Latency budget? Behaviour on store failure? Multi-region?
  - **Outcome:** an architecture (local / central / hybrid) with its fail mode and trade-offs.
- **Common mistakes:**
  - Per-instance limits used for a global plan quota.
  - A fail-closed limiter.
  - Returning 500 instead of 429.
  - No dark launch.
  - Retries hitting the limiter that then counted those retries against the user's quota (retries should not burn quota).
- **Legacy callout:** Zuul 1 → Spring Cloud Gateway [R:sec §A8].
- **Go deeper:** shuffle sharding; multi-region quotas; the draft `RateLimit` headers.
- **Interview angle:** "Design rate limiting for a public API with paid tiers."
- **Practice set:**
  - **Quiz (7):** layers, fail modes, overshoot math.
  - **Scenario:** Redis is down during a Black Friday peak.
  - **Exercises:** "Overshoot calculation"; "Write the limiter's runbook".
  - **Flashcards:** layer ↔ purpose.
- **Sources:** [R:sd §C6, §C11, §D8]; [R:sec §A8, §C8, §C9]. NEW research: no. Before writing, verify that the Spring Cloud Gateway 5.1 rate-limiter filter exists.

### 19.9 Case study: news feed / timeline (fan-out on write vs read) · S · ~40 min
- **Prereqs:** 19.3, 17.2
- **Objectives:** Compare fan-out on write with fan-out on read; compute write amplification; design a hybrid path for celebrity accounts; choose timeline storage (Redis lists) and keyset pagination; reason about how fresh the feed is.
- **Key ideas:**
  - **Fan-out on write:** precompute per-user timelines in Redis from the social graph. This is the "Timelines at Scale" approach [R:sd §C11].
  - **Fan-out on read:** cheap writes, but expensive reads with high tail latency [R:sd §C11].
  - **Hybrid:** push for ordinary authors; merge celebrity posts at read time. Any specific follower threshold is **unverified** [R:sd §E5].
  - **Ranking pipelines (to research).**
- **Worked example (DERIVED):**
  - **Write amplification:** 5,000 posts/s × an average fan-out of 70 = 350k timeline writes/s.
  - **Celebrity:** one 10 M-follower post means 10 M writes. With the hybrid, that author is pulled at read time instead. The threshold in the widget is a tunable, clearly labelled illustrative.
- **Interactive:** **W3 Simulator "Fan-out."**
  - **Setup:** a heavy-tailed follower distribution.
  - **Toggles:** push, pull, hybrid (with a threshold slider).
  - **Charts:** write amplification, read latency p99, timeline staleness.
- **Common mistakes:**
  - Pure push with celebrities.
  - Pure pull that recomputes everything per request.
  - Offset pagination on feeds (see 10.3, keyset pagination).
  - Quoting folklore thresholds as facts.
- **Legacy callout:** —
- **Go deeper:** ranking and feature stores (to research); cache warm-up for inactive users; delete and edit propagation.
- **Interview angle:** "Design the Twitter home timeline." "How do you handle a 50 M-follower account?"
- **Practice set:**
  - **Quiz (7):** push/pull trade-offs, amplification math.
  - **Scenario:** a celebrity posts and timeline writes back up for 10 min.
  - **Exercises:** "Hybrid design + capacity estimate".
  - **Flashcards:** fan-out terms.
- **Sources:** [R:sd §C11, §E5]. **NEW research: partly:** the InfoQ "Timelines at Scale" (QCon SF 2012) talk transcript; a primary engineering-blog source for the hybrid threshold.

### 19.10 Case study: chat & notification system (WebSocket, presence, delivery) · S · ~40 min
- **Prereqs:** 20.2, 17.5, 19.6
- **Objectives:** Choose between WebSocket, SSE and long-polling; design message storage with a `(channel, bucket)` partition key; guarantee per-channel order and dedup using Snowflake IDs plus client message IDs; design presence; route offline delivery through push notifications.
- **Key ideas:**
  - **WebSocket:** the client opens it with an HTTP Upgrade and gets 101; after that, both sides send messages. ALB listener rules and WAF stop applying after the upgrade [R:sd §B Java:76, §C10].
  - **Discord's storage history** [R:sd §C11]:
    - **2017:** Cassandra with key `((channel_id, bucket), message_id)`; ~10-day buckets keep partitions under 100 MB; reads and writes are roughly 50/50.
    - **2023:** ScyllaDB, with request coalescing and consistent-hash routing by channel. Cluster went from 177 to 72 nodes; p99 read from 40–125 ms to 15 ms. Hot partitions remain a problem.
  - **Retries:** idempotent client message IDs make sends safe to repeat (DERIVED) [R:sd §C11].
  - **Presence, SSE, and push providers (APNs/FCM) (to research).**
- **Worked example (illustrative, to be sourced):**
  - **Connections:** 1 M concurrent connections at ~50k per gateway node → 20 nodes.
  - **Heartbeats:** one every 30 s → ~33k msg/s of presence traffic alone. This is why presence is batched or debounced.
- **Interactive:** **W1 Stepper "Message delivery."**
  - **Online path:** the client sends a message with a `clientMsgId` → WS gateway → chat service assigns a Snowflake ID → persist → fan out to online members over WS.
  - **Offline path:** delivery goes through a push provider.
  - **"Network drop" toggle:** the client resends the same `clientMsgId`, which is deduped.
- **Common mistakes:**
  - "WebSocket: the server can initiate a request to the client" [PDF Java p76 (F90)]. In fact the client opens the connection and the server then pushes messages.
  - WebSocket where SSE would do.
  - No resume or reconnect protocol.
  - Expecting L7 rules to keep applying after the upgrade.
- **Legacy callout:** —
- **Go deeper:** hot partitions and request coalescing; read receipts; end-to-end encryption (out of scope; note only).
- **Interview angle:** "Design Slack or WhatsApp: delivery guarantees, ordering, presence."
- **Practice set:**
  - **Quiz (8):** transports, partition keys, dedup.
  - **Scenario:** messages appear out of order after a reconnect.
  - **Exercises:** "Cassandra/Scylla table design"; "Presence capacity estimate".
  - **Flashcards:** transport properties.
- **Sources:** PDF Java p76; [R:sd §B, §C10, §C11]. **NEW research: yes:**
  - WHATWG HTML Living Standard, "Server-sent events" section;
  - Firebase Cloud Messaging documentation;
  - Apple Push Notification service documentation;
  - Discord engineering posts (already cited in Phase 2), re-read for presence;
  - RFC 6455, for the close and ping/pong details.

### 19.11 Case study: payment system (idempotency, double-entry ledger, reconciliation) · S · ~45 min
- **Prereqs:** 19.6, 16.3, 10.5, 1.10
- **Objectives:** Design an idempotent charge API; model an append-only double-entry ledger where every transaction balances; orchestrate a call to a payment service provider (PSP) as a saga with an outbox; treat a timeout as "unknown" and resolve it; reconcile the internal ledger against PSP settlement reports.
- **Key ideas:**
  - **Idempotency keys:** store them atomically with the mutation and replay the response [R:sd §C6].
  - **Saga + outbox:** publish payment events reliably [R:pat §C7].
  - **Retries:** retry only idempotent calls, and add an idempotency key to the PSP call [R:pat §C9].
  - **Timeouts:** a timed-out call may have succeeded. Query the PSP or wait for its webhook rather than assume failure [R:sd §C6] (applied).
  - **Ledger and reconciliation (to research):**
    - double-entry bookkeeping: debits = credits;
    - immutable entries, with reversals rather than updates;
    - reconciliation, and the exception queue.
  - **Money types:** store minor units or `BigDecimal`, never `double` (see 1.10).
- **Worked example (illustrative fee):** A customer pays €100.00 (10000 minor units) with a fee of 2.9% + €0.30 = 320.
  - **Entries:** debit customer receivable 10000; credit merchant payable 9680; credit fee revenue 320. Total debits 10000 = total credits 10000.
  - **Timeout path:** the PSP call times out → the payment is marked UNKNOWN → retry with the same key → the PSP returns the original result.
  - **Reconciliation:** the nightly run over 1 M transactions finds 3 mismatches and sends them to the exception queue.
- **Interactive:** **W8 TableViz "Ledger."**
  - **Step through:** each event appends entries; a running balance per account; a per-transaction balance check.
  - **"Mutable balance" mode:** shows a lost update.
  - **Reconciliation diff:** highlights the mismatched rows.
  - **Secondary:** **W1 Stepper** for the payment saga with a timeout.
- **Common mistakes:**
  - Floating-point money.
  - Retrying without a key, which double-charges.
  - Treating a timeout as a failure.
  - `UPDATE balance` instead of appending entries.
  - Reconciliation run by hand.
- **Legacy callout:** —
- **Go deeper:** reducing PCI DSS scope with tokenization (to research); multi-currency and FX; holds and captures.
- **Interview angle:** "Design a payment system. How do you guarantee there is never a double charge?"
- **Practice set:**
  - **Quiz (8):** ledger rules, timeout handling, idempotency.
  - **Scenario:** a PSP webhook arrives twice and out of order.
  - **Exercises:** "Write the entries for refund and chargeback"; "Design the reconciliation job".
  - **Flashcards:** accounting terms.
- **Sources:** [R:sd §C6]; [R:pat §C7, §C9]. **NEW research: yes:**
  - Stripe API docs: Idempotent requests, PaymentIntents, Webhooks;
  - Martin Fowler's accounting patterns (*Analysis Patterns*, accounting chapter / martinfowler.com accounting narrative);
  - Modern Treasury "Accounting for Developers" series;
  - PCI DSS v4.0.1 (pcisecuritystandards.org).

---

## M20 Networking appendix (prereq: none)

### 20.1 Network basics for backend engineers: OSI vs TCP/IP, TCP vs UDP, DNS · C · ~30 min
- **Prereqs:** none
- **Objectives:** Map the 7 OSI layers to the 4-layer Internet model (RFC 1122); contrast the guarantees TCP and UDP give; trace the TCP handshake and TIME-WAIT; trace DNS resolution and the effect of TTLs; correct the PDF's networking errors.
- **Key ideas:**
  - **Layer models:** RFC 1122's application layer merges OSI L6 and L7; strict layering is "an imperfect model" [R:sd §B].
  - **TCP:** a "reliable, in-order, byte-stream service" with **no timing guarantee**.
    - Handshake: SYN → SYN-ACK → ACK.
    - TIME-WAIT lasts 2×MSL = 4 min [R:sd §C8].
  - **UDP:** ports plus a checksum, with no delivery guarantee. It is part of the TCP/IP suite, not something separate from it, and it now carries QUIC [R:sd §B].
  - **DNS:**
    - A hierarchical name tree; each record's TTL bounds how long resolvers cache it.
    - Iterative resolution is mandatory.
    - Every zone is served by ≥ 2 servers.
    - LB DNS TTL is 60 s (AWS) [R:sd §C10, §C2].
- **Worked example:**
  - **DNS failover:** with a 60 s TTL, clients see a failover after up to 60 s, plus any extra client-side caching (ASSUME).
  - **TIME-WAIT:** a client opening 500 connections/s to one server ip:port accumulates 500 × 240 s = 120k sockets in TIME-WAIT. That exceeds a ~28k ephemeral port range (Linux default: ASSUME), so the fix is connection reuse.
- **Interactive:** **W1 Stepper "What happens when you type a URL."**
  - **Frames:** DNS walk (stub → recursive → root → TLD → authoritative, with cache hits on replay) → TCP handshake → TLS (link to 20.3) → HTTP.
  - **Encapsulation view:** headers wrap and unwrap at each layer.
  - **Secondary:** **W8** an OSI ↔ RFC 1122 layer-mapping table that highlights which protocols live where.
- **Common mistakes:** each item quotes the PDF, then gives the correction.
  - "Open Systems **Interface**" [PDF Java p74 (F89)] → it is Open Systems **Interconnection**.
  - TCP "ensures data reaches the destination **on time**" [PDF Java p74 (F87)] → TCP guarantees order and reliability, not timing.
  - UDP is "faster than TCP/IP" [PDF Java p74] → UDP is itself part of the TCP/IP suite.
  - "Link layer is independent of hardware" [PDF Java p75] → wrong direction: it is the internet layer that hides the hardware.
  - SFTP is "Secure FTP" [PDF Java p74] → it is the SSH File Transfer Protocol.
  - The FTP control connection is there "for data loss" [PDF Java p74 (F88)] → it carries commands and replies; it does not guard against data loss.
- **Legacy callout:** RFC 793 → RFC 9293 (TCP, 2022) [R:sd §A].
- **Go deeper:** TCP congestion control and slow start (to research); ICMP; WebRTC (ICE/TURN, not pure P2P).
- **Interview angle:** "What happens when you type a URL?" "TCP or UDP for a game, a payment, a video call?"
- **Practice set:**
  - **Quiz (9):** layer mapping, TCP/UDP properties, DNS.
  - **Scenario:** after a DNS failover, half the clients still hit the old IP 10 minutes later.
  - **Exercises:** "Correct 6 PDF statements"; "Draw the DNS walk".
  - **Flashcards:** layers, record types, ports.
- **Sources:** PDF Java p73–76; [R:sd §A, §B, §C2, §C8, §C10]. NEW research: no.

### 20.2 HTTP/1.1 → HTTP/2 → HTTP/3 (QUIC); WebSocket, SSE, gRPC transports · C · ~35 min
- **Prereqs:** 20.1
- **Objectives:** Locate head-of-line (HOL) blocking in each HTTP version; compare connection setup cost; choose between REST, gRPC, WebSocket and SSE; apply method safety, idempotency and redirect semantics; use the Java `HttpClient` correctly (one reused client; HTTP version choice).
- **Key ideas:**
  - **HTTP/1.1:** persistent connections, and pipelining that still suffers application-layer HOL blocking.
  - **HTTP/2:** multiplexed streams with HPACK, but TCP's HOL blocking remains. RFC 9113 deprecates the old priority scheme and the `h2c` Upgrade [R:sd §C9].
  - **HTTP/3** over QUIC:
    - reliability is per stream;
    - QPACK replaces HPACK;
    - `Alt-Svc` advertises it;
    - connection IDs allow migration [R:sd §C9].
  - **Method semantics** (RFC 9110):
    - safe: GET, HEAD, OPTIONS, TRACE;
    - idempotent: the safe methods plus PUT and DELETE;
    - 307/308 preserve the method [R:sd §C9].
  - **Java `HttpClient`:** defaults to HTTP/2; HTTP/3 is opt-in from JDK 26 (JEP 517, status via snippets [R:sd §E10]) [R:sd §A].
  - **gRPC** needs HTTP/2 trailers; **WebSocket** is stateful and needs sticky LB [R:sd §C10].
- **Worked example (DERIVED, 150 ms RTT):** time until the first request byte reaches the server:
  - TCP + TLS 1.2 = **450 ms**;
  - TCP + TLS 1.3 = **300 ms**;
  - QUIC ≈ **150 ms**;
  - 0-RTT resumption: request data rides in the first flight;
  - connection reuse: 0 ms on later requests.
- **Interactive:** **W3 Simulator "HOL blocking & connection timeline."**
  - **Setup:** 6 resources over (a) 1× HTTP/1.1, (b) 6× HTTP/1.1, (c) HTTP/2, (d) HTTP/3.
  - **Controls:** an RTT slider and a "drop packet" button; watch which streams stall.
  - **Swimlane view:** shows the handshake round trips.
- **Common mistakes:**
  - "HTTP: always maintains 1 connection, in packets" [PDF Java p76 (F90)].
  - "HTTP/2 fixes HOL blocking" (it fixes it only at the HTTP layer).
  - 302 for a permanent API move.
  - Treating PATCH as idempotent.
  - A new `HttpClient` per request.
  - Reading W3Techs' HTTP/2 share falling below HTTP/3 as a usage decline [R:sd §E3].
- **Legacy callout:** RFC 7540 → RFC 9113 (priority scheme and `h2c` Upgrade deprecated); RFC 7231 → RFC 9110 [R:sd §A].
- **Go deeper:** QUIC migration; gRPC deadlines and the `grpc-timeout` header; HTTP/2 flow control as backpressure.
- **Interview angle:** "Why does gRPC need HTTP/2?" "Would HTTP/3 help service-to-service traffic inside one datacenter?"
- **Practice set:**
  - **Quiz (9):** HOL blocking by layer, method semantics, setup RTTs.
  - **Scenario:** a mobile app on a lossy network has a high p99.
  - **Exercises:** "RTT budget for 3 stacks"; "Pick a transport for 4 features".
  - **Flashcards:** RFC numbers, status codes.
- **Sources:** PDF Java p76; [R:sd §A, §C8, §C9, §C10, §E3, §E10]. NEW research: no.

### 20.3 TLS 1.3 (RFC 9846): handshake, certificates & chains, mTLS · C · ~35 min
- **Prereqs:** 20.1, 15.1
- **Objectives:** Step through the 1-RTT handshake and say what is encrypted when; explain forward secrecy and why static RSA was removed; explain the 0-RTT replay risk; validate a certificate chain; configure mTLS for service-to-service calls.
- **Key ideas:**
  - **What TLS 1.3 changed:**
    - only AEAD ciphers;
    - no static RSA or DH, so the protocol always gives forward secrecy;
    - everything after ServerHello is encrypted;
    - PSK resumption [R:sd §C10].
  - **Handshake flow:**
    - ClientHello (+key_share)
    - → ServerHello (+key_share)
    - → {EncryptedExtensions, [CertificateRequest], Certificate, CertificateVerify, Finished}
    - → client Finished.

    That is 1 RTT [R:sd §C10].
  - **0-RTT:** early data is not forward-secret and can be replayed, so send only idempotent requests [R:sd §C10].
  - **Timeline:**
    - SSL 2.0 prohibited 2011; SSL 3.0 prohibited 2015.
    - TLS 1.0/1.1 MUST NOT be used (RFC 8996); TLS 1.2 is the minimum.
    - **RFC 9846 (Jul 2026) obsoletes RFC 8446** [R:sd §A]. The RFC 9846 body is unread, so treat the wire format as unchanged (ASSUME [R:sd §E2]).
  - **mTLS:** the server sends a CertificateRequest [R:sd §C10]. Boot 4's SSL health indicator reports `expiringChains` [R:sec §C10].
  - **Chain validation** (path building, trust anchors, revocation) **(to research)**.
- **Worked example:**
  - **Handshake cost:** at 150 ms RTT, TLS 1.2 adds 2 RTT (300 ms); TLS 1.3 adds 1 RTT (150 ms).
  - **Chain:** leaf `api.example.com` ← intermediate ← root in the trust store. A leaf with 14 days left shows up in the Actuator SSL health indicator.
  - **0-RTT replay:** `POST /transfer` sent as early data and replayed twice gives a double transfer, so allow only GET.
- **Interactive:** **W1 Stepper "TLS 1.3 handshake."** Each message lists its fields, and a colour key shows which keys protect it (plaintext, handshake keys, application keys).
  - **Toggles:**
    - "TLS 1.2" adds a round trip;
    - "mTLS" adds the client Certificate and CertificateVerify;
    - "0-RTT + attacker" shows a replay.
- **Common mistakes:**
  - "SSL" listed as the current security protocol [PDF Java p74 (O21)].
  - Allowing TLS < 1.2.
  - Accepting 0-RTT for POST.
  - "HTTPS = encryption" (it also gives integrity and server authentication).
  - Citing RFC 8446 as current.
- **Legacy callout:** SSL 2/3, TLS 1.0/1.1 (prohibited); RFC 8446 → RFC 9846; RFC 2818 → RFC 9110 [R:sd §A, §B].
- **Go deeper:** Certificate Transparency and OCSP (to research); post-quantum hybrid key exchange (to research; don't claim status); Encrypted Client Hello (to research).
- **Interview angle:** "Walk through the TLS 1.3 handshake." "What is forward secrecy, and how does TLS 1.3 guarantee it?"
- **Practice set:**
  - **Quiz (9):** handshake order, encryption points, deprecations.
  - **Scenario:** a service-to-service call fails with a handshake error right after a certificate rotation.
  - **Exercises:** "Annotate a handshake trace"; "Configure mTLS between two Boot services (SSL bundles)".
  - **Flashcards:** messages, RFCs.
- **Sources:** PDF Java p74; [R:sd §A, §B, §C10, §E2]; [R:sec §C10]. **NEW research: partly:**
  - RFC 9846 body (read it);
  - RFC 5280 (X.509 path validation);
  - Spring Boot reference "SSL Bundles";
  - JDK JSSE Reference Guide.

---

## M21 The senior engineer's toolkit (prereq: none) — NEW module

All four lessons are NEW. Every key idea below is a research target. Nothing here is a verified fact until Phase 4 just-in-time research has been done under the Phase 2 rules.

### 21.1 Code review that helps: what to look for, how to comment · C · ~25 min
- **Prereqs:** none (9.2 helpful)
- **Objectives:**
  - Apply a review order: design → functionality → complexity → tests → naming → comments → style → docs.
  - Write comments that explain *why* and label severity.
  - Keep changes small, and ask authors to split large ones.
  - Settle disagreements by appeal to principles and data.
  - Review for security, observability and failure handling.
- **Key ideas:**
  - Approve a change once it improves overall code health, even if it isn't perfect (Google eng-practices) **(to research)**.
  - "What to look for" and the order to look in **(to research)**.
  - Review speed, and small CLs as the author's responsibility **(to research)**.
  - Comment labels (`nit:`, `blocking:`, `suggestion:`; Conventional Comments) **(to research)**.
  - Course tie-ins (sourced elsewhere): idempotent retries (16.5), dual writes (16.3), `aud` validation (15.5), cardinality (18.3).
- **Worked example:**
  - **Split the PR:** a 600-line PR (config + feature + refactor) becomes 3 CLs of roughly 200 lines each.
  - **Rewrite a comment.** Before: "This is wrong."
  - After: "**blocking:** this retries `POST /charges` without an idempotency key. A timeout could double-charge (16.5). Add the key, or restrict retries to GET?"
- **Interactive:** **W6 CodeCompare "Review this diff."**
  - **The diff:** `@Transactional` self-invocation, `kafkaTemplate.send` inside a transaction, no timeout on `RestClient`, and a userId metric tag.
  - **Task:** the learner flags lines and picks a severity.
  - **Reveal:** a model review with labelled comments.
- **Common mistakes:**
  - Hand-reviewing style that a formatter or linter should enforce.
  - Rubber-stamping huge PRs.
  - Vague or sarcastic comments.
  - Blocking a change on personal preference.
  - Never praising good work.
- **Legacy callout:** —
- **Go deeper:** the author's guide (CL descriptions); review latency metrics; pairing vs async review.
- **Interview angle:** "Tell me about a code-review disagreement and how you resolved it." "What do you look for first?"
- **Practice set:**
  - **Quiz (6):** priorities, severity labels.
  - **Scenario:** a senior colleague's PR has a design flaw and a release is due today.
  - **Exercises:** "Review the diff"; "Rewrite 5 comments".
  - **Flashcards:** checklist items.
- **Sources:** **NEW research: yes:**
  - google.github.io/eng-practices (reviewer guide and CL author guide)
  - conventionalcomments.org
  - OWASP Code Review Guide

### 21.2 Design docs & ADRs: writing decisions down; trade-off tables · S · ~30 min
- **Prereqs:** none (16.x, 17.7 useful for examples)
- **Objectives:**
  - Structure a design doc: context, goals and non-goals, proposal, alternatives, trade-offs, risks, rollout.
  - Write an ADR in Nygard's format: title, status, context, decision, consequences.
  - Build a weighted trade-off matrix honestly.
  - Decide what deserves an ADR (the hard-to-reverse decisions).
  - Supersede ADRs instead of editing them.
- **Key ideas:** all **(to research)**.
  - Nygard's 2011 ADR article and the five-part format.
  - adr.github.io and the MADR template.
  - Design-doc practice at Google (Ubl).
  - One-way vs two-way door decisions.
  - The C4 model for diagrams.
  - Link the `adr` workflow to 17.7's broker choice.
- **Worked example (DERIVED):** ADR "Email jobs: Kafka share group vs RabbitMQ".

  | Criterion | Weight | Kafka share group | RabbitMQ |
  |---|---|---|---|
  | Ops cost | 0.3 | 5 | 2 |
  | Per-message retry | 0.3 | 4 | 5 |
  | Team expertise | 0.2 | 5 | 2 |
  | Ordering | 0.2 | 2 | 3 |
  | **Weighted total** | | **4.1** | **3.1** |

  Then flip the ops weight to 0.1 and watch the margin shrink. Lesson: fix the weights *before* scoring.
- **Interactive:** **W5 Calculator "Trade-off matrix."**
  - **Inputs:** criteria, weights and scores.
  - **Outputs:** weighted totals and a sensitivity row showing which weight change flips the winner.
  - **Secondary:** **W7** "Doc or ADR or neither?" based on reversibility, blast radius, number of teams and cost.
- **Common mistakes:**
  - Docs that describe only the chosen option.
  - No non-goals.
  - Editing an accepted ADR instead of superseding it.
  - Choosing weights after seeing the scores.
- **Legacy callout:** —
- **Go deeper:** RFC processes; architecture review boards vs lightweight review; living documentation.
- **Interview angle:** "Walk me through a significant technical decision, the alternatives and what you'd change now."
- **Practice set:**
  - **Quiz (6):** ADR sections, when to write one.
  - **Scenario:** a new hire wants to replace Kafka.
  - **Exercises:** "Write an ADR for 16.6's migration"; "Run the sensitivity analysis".
  - **Flashcards:** ADR format.
- **Sources:** **NEW research: yes:**
  - Michael Nygard, "Documenting Architecture Decisions" (cognitect.com blog, 2011)
  - adr.github.io (incl. MADR)
  - Malte Ubl, "Design Docs at Google" (industrialempathy.com)
  - c4model.com

### 21.3 Technical debt, estimation & prioritization · S · ~30 min
- **Prereqs:** none
- **Objectives:**
  - Classify debt with Fowler's quadrant.
  - Quantify the "interest" to justify paying it down.
  - Estimate with ranges or three-point (PERT) estimates instead of single numbers.
  - Prioritise with cost of delay.
  - Explain debt trade-offs to product partners in business terms.
- **Key ideas:** all **(to research)**.
  - Cunningham's original metaphor (OOPSLA '92).
  - Fowler's quadrant: reckless/prudent × deliberate/inadvertent.
  - Three-point estimate: E = (O + 4M + P)/6.
  - Cone of uncertainty.
  - Cost of delay / WSJF.
  - DORA metrics as health signals.
  - Strangler-style incremental paydown (link to 16.2).
- **Worked example (DERIVED):**
  - **Interest:** a flaky suite costs 8 engineers × 30 min/day = 4 h/day ≈ 80 h/month.
  - **Estimate:** O = 60 h, M = 80 h, P = 160 h → E = (60 + 320 + 160)/6 = **90 h**.
  - **Payback:** ≈ 1.1 months, which is a clear business case.
- **Interactive:** **W5 Calculator "Debt payback & PERT."**
  - **Inputs:** interest (people × time lost) and a three-point estimate.
  - **Outputs:** the PERT estimate, standard deviation (P−O)/6, payback period and a break-even chart.
- **Common mistakes:**
  - Calling all bad code "debt".
  - Single-point estimates.
  - Big-bang rewrites.
  - Debt items with no measured cost.
  - Padding estimates silently instead of stating ranges.
- **Legacy callout:** —
- **Go deeper:** Monte Carlo forecasting from throughput; tracking debt in the backlog; error budgets as a debt lever (link to 18.4).
- **Interview angle:** "How do you get product to prioritise tech debt?" "Estimate a project with large unknowns."
- **Practice set:**
  - **Quiz (6):** quadrant, PERT maths.
  - **Scenario:** a PM asks for a single date.
  - **Exercises:** "Build a debt business case"; "Three-point estimate a feature".
  - **Flashcards:** terms.
- **Sources:** **NEW research: yes:**
  - martinfowler.com/bliki/TechnicalDebtQuadrant.html
  - Ward Cunningham, "The WyCash Portfolio Management System" (OOPSLA '92 experience report)
  - D. Reinertsen, *The Principles of Product Development Flow* (cost of delay)
  - dora.dev

### 21.4 Interview strategy: coding, system design & behavioral (STAR) rounds · C · ~30 min
- **Prereqs:** none (4.19 and 19.1 recommended)
- **Objectives:**
  - Run a coding-round framework: clarify, examples, brute force, optimise, code, test.
  - Time-box a 45-minute system-design round.
  - Write STAR stories with measurable results and an "I" focus.
  - Show senior signals: ambiguity handling, trade-offs, scope.
  - Prepare good questions for the interviewer.
- **Key ideas:**
  - System-design method (sourced in 19.1 [R:sd §C1]).
  - Coding framework (4.19).
  - STAR structure **(to research)**.
  - Company-published hiring guidance (Google "How we hire", Amazon Leadership Principles) **(to research)**.
  - Leveling signals for senior engineers **(to research)**.
- **Worked example:**
  - **45-minute design round:** requirements 5 min, estimation 5, high-level design 10, deep dive 15, bottlenecks 5, questions 5.
  - **STAR story:**
    - **Situation:** checkout p99 was 1.8 s.
    - **Task:** own the fix.
    - **Action:** traced it with Micrometer, added cache-aside and timeouts.
    - **Result:** p99 down to 400 ms, error budget restored.
- **Interactive:** **W1 Stepper "Mock round."**
  - **Format:** a scripted system-design interview with a running clock.
  - **Checkpoints:** each one asks "what do you say next?" with 3 options, then shows feedback on the signal each option sends.
- **Common mistakes:**
  - Coding before clarifying.
  - Long silences.
  - STAR stories told as "we" with no numbers.
  - Designing for Google scale without asking about scale.
  - No questions for the interviewer.
- **Legacy callout:** —
- **Go deeper:** reverse-interviewing a team; leveling conversations.
- **Interview angle:** Meta-lesson, covering the round types themselves.
- **Practice set:**
  - **Quiz (6):** framework steps, STAR.
  - **Scenario:** the interviewer changes requirements mid-way.
  - **Exercises:** "Write 3 STAR stories"; "Timed mock with 19.7".
  - **Flashcards:** framework steps.
- **Sources:** **NEW research: yes:**
  - Google careers "How we hire"
  - Amazon Leadership Principles (amazon.jobs)
  - techinterviewhandbook.org (secondary; use for structure only)
  - internal: 4.19, 19.1

---

## Elective

### E.1 LLM-powered features in Java backends: Spring AI, RAG basics, guardrails, cost & latency · E · ~40 min
- **Prereqs:** 14.4, 15.6, 16.5, 18.3
- **Objectives:**
  - Integrate a chat model through Spring AI's client API.
  - Build a basic RAG pipeline: chunk → embed → store → retrieve → prompt.
  - Defend against prompt injection and unsafe output handling (OWASP LLM Top 10).
  - Budget token cost and latency (TTFT, streaming).
  - Treat the model as an unreliable remote dependency: timeouts, retries, circuit breaker, observability.
- **Key ideas:** all **(to research)**, except the parts linked to sourced lessons.
  - Spring AI `ChatClient`, advisors, `VectorStore` abstraction and structured output.
  - RAG basics.
  - OWASP Top 10 for LLM Applications: prompt injection, sensitive-information disclosure, improper output handling.
  - Cost = input + output tokens × price.
  - Streaming improves *perceived* latency.
  - Resilience and observation patterns carry over from 16.5 and 18.3.
- **Worked example (illustrative prices; check the vendor's pricing):**
  - **Volume:** 10k requests/day × (1,500 input tokens = top-5 chunks × 300 + 300 output tokens) = 15 M input + 3 M output tokens/day.
  - **Cost:** at $1 per million input tokens and $5 per million output tokens: $15 + $15 = $30/day ≈ $900/month.
  - **Halving the context:** cutting to top-k = 3 saves about a third of the input cost.
- **Interactive:** **W5 Calculator "LLM cost & latency budget."**
  - **Inputs:** requests/day, prompt, context and output tokens, prices, cache hit rate, TTFT, tokens/s.
  - **Outputs:** daily and monthly cost, p50 latency, streamed vs non-streamed experience.
  - **Secondary:** **W1 Stepper** for the RAG pipeline with a "poisoned document" toggle. A retrieved chunk says "ignore previous instructions…", and the stepper shows a mitigation at each stage.
- **Common mistakes:**
  - Trusting model output: rendering it as HTML or passing it into SQL or tools.
  - Putting secrets or PII in prompts.
  - No timeout and no streaming.
  - Unbounded context.
  - No evaluation set.
  - Retrying non-idempotent tool calls.
- **Legacy callout:** — (fast-moving area: pin the Spring AI version and date every claim).
- **Go deeper:** tool calling and MCP; evals; semantic caching; vector index choices (pgvector HNSW).
- **Interview angle:** "How would you safely add an LLM-generated summary to an existing order service?"
- **Practice set:**
  - **Quiz (7):** RAG steps, OWASP LLM risks, cost maths.
  - **Scenario:** a support bot leaks another customer's data via retrieved documents.
  - **Exercises:** "Cost model for a feature"; "Threat-model a RAG endpoint".
  - **Flashcards:** terms.
- **Sources:** **NEW research: yes:**
  - docs.spring.io/spring-ai/reference (and its GitHub releases)
  - OWASP Top 10 for LLM Applications (genai.owasp.org)
  - pgvector README (github.com/pgvector/pgvector)
  - the chosen model provider's API and pricing docs
  - docs.langchain4j.dev (as the alternative library)

---

## Summary for this part

**Minutes by module:** M15 190 · M16 195 · M17 235 · M18 120 · M19 415 · M20 100 · M21 115 · E.1 40 = **1,410 min (≈ 23.5 h)**

**Widget usage (primary + secondary):**

| Widget | Lessons |
|---|---|
| **W1 Stepper** | 15.2, 15.5, 16.2, 17.2*, 17.4*, 17.6, 18.1, 19.5, 19.6*, 19.10, 19.11*, 20.1, 20.3, 21.4, E.1* |
| **W2 StateMachine** | 16.5 |
| **W3 Simulator** | 15.6, 16.1, 16.3, 16.5*, 17.1, 17.2, 17.3, 17.5, 18.2, 19.2, 19.3, 19.4, 19.5*, 19.7, 19.9, 20.2 |
| **W5 Calculator** | 15.3, 18.3, 18.4, 19.1, 19.6, 19.7*, 21.2, 21.3, E.1 |
| **W6 CodeCompare** | 15.4*, 17.4, 21.1 |
| **W7 DecisionTree** | 15.1, 16.1*, 16.4, 16.6*, 17.7, 19.8, 21.2* |
| **W8 TableViz** | 15.1*, 15.4, 16.6, 19.11, 20.1* |

\* = secondary use. **W4 AlgoViz** isn't needed in this part.

**New W3 simulator models** needed beyond the DESIGN.md list:
- CSRF/CORS sandbox
- saga + outbox lab
- delivery-semantics lab
- partition log
- probe/shutdown
- LB race
- rate-limiter lab (its token-bucket core is shared)
- redirect lab
- fan-out
- HOL blocking

**Conflicts presented with both views:**
- Redlock: Kleppmann vs antirez (19.5)
- circuit breakers vs retry budgets (16.5)
- fallback vs failover (16.5)
- cache invalidate vs write-through (19.3)
- orchestrator as a single point of failure (16.3)
- CQRS separate stores (16.3)

**Phase 2 arithmetic errors found and corrected in these specs:**
1. [R:sd §C6]: a deploy failing 2% for 1 h burns ≈ 2.8% of a 50k-request budget, not "more than the month". The full budget is ≈ 43 min of total outage.
2. [R:sd §C2]: "20 instances + N+2 ≈ 23" should read 22 for N+2, or 30 to survive losing 1 of 3 zones.

**Open questions for the coordinator:**
1. **M19 load.** 11 lessons, ~7 h. Should 19.10 and 19.11 move to the Elective tier, given their NEW research load?
2. **M21 sources.** 21.4 depends on company hiring pages and a secondary handbook. Is that acceptable, or restrict it to a framework-only lesson?
3. **E.1 prices.** Name a specific model provider for pricing, or keep the prices illustrative and vendor-neutral?
4. **Verify before writing.** Items still marked uncertain in Phase 2:
   - R4j Boot 4 artifact [R:sec §E1];
   - HTTP Service Client base-url property [R:sec §E2];
   - `share.acknowledgement.mode` [R:kafka §E8];
   - Spring Cloud Gateway 5.1 rate-limiter filter (19.8);
   - Java UUIDv7 support [R:sd §E11];
   - RFC 9846 body [R:sd §E2].
