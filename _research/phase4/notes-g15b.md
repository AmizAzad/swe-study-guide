# Phase 4 notes: group g15b (lessons 15.4, 15.5)

Retrieval dates: 2026-12-15 (first session) and 2026-12-26 (one fetch after the pause). Container prefix `sg-g15b-`: no containers were used. App ports used: 18170–18175.

## Versions actually run (FACT, from the resolved classpath)
- Spring Boot **4.2.0** (parent POM), which manages Spring Security **7.2.0** (`spring-security-config/web/core/oauth2-*` and `spring-security-oauth2-authorization-server` 7.2.0), Spring Framework **7.1.0**, Tomcat 11.0.27, nimbus-jose-jwt 10.9.1, oauth2-oidc-sdk 11.38.2.
- Boot 4.2 has a starter for the merged authorization server: `spring-boot-starter-oauth2-authorization-server` → `spring-boot-security-oauth2-authorization-server` 4.2.0 + `spring-security-oauth2-authorization-server` 7.2.0.
- JDK: Temurin 25.0.5.1. Maven 3.9.6 with a project `settings.xml` pointing at Maven Central and `-Dmaven.repo.local=SCRATCH/m2`.

## Verification project: SCRATCH/verify/g15b
One Maven project, several `@SpringBootApplication` main classes in separate packages, each started with its own `--spring.config.name` (properties files exclude the other OAuth autoconfigurations):

| class | config | port | role |
|---|---|---|---|
| `g15b.authz.AuthzApp` | `authz` + `--rules=<variant>` [`--hierarchy=true`] | 18170 | 15.4 rule orders, roles, method security (HTTP Basic users c-42, c-43 = ROLE_USER, admin = ROLE_ADMIN) |
| `g15b.as.AuthServerApp` | `as` | 18171 | Spring Security 7.2 built-in authorization server, in-memory clients, RSA key generated at start (throwaway) |
| `g15b.rs.ResourceServerApp` | `rs` | 18172 | JWT resource server with `audiences=orders-api` and scope+roles converter |
| `g15b.rs.ResourceServerApp` | `rs-noaud` | 18175 | same, Spring default (no audience check) |
| `g15b.rsopaque.OpaqueRsApp` | `rs-opaque` | 18173 | opaque token + introspection |
| `g15b.client.ClientApp` | `client` | 18174 | `oauth2Login` client |
| `g15b.driver.Driver` | – | – | plays browser + client with `java.net.http`, prints every request/response |

The first scratch directory was deleted during a pause. The sources were recreated unchanged under the new SCRATCH and re-compiled successfully (2026-12-26); the run outputs below are the ones captured on 2026-12-15. Every app started was stopped (ports 18170–18175 confirmed free with `netstat`).

## 15.4: recorded results (Spring Security 7.2.0)
Rule-order puzzle (status per request; R1 anon GET /api/public/info, R2 anon GET /api/orders, R3 c-42 GET /api/orders, R4 c-42 GET /api/admin/users, R5 admin GET /api/admin/users, R6 c-42 GET /internal/health, R7 anon GET /internal/health):

| variant (rule order) | R1 | R2 | R3 | R4 | R5 | R6 | R7 |
|---|---|---|---|---|---|---|---|
| leak: public, /api/**, admin, denyAll | 200 | 401 | 200 | **200** | 200 | 403 | 401 |
| fixed: public, admin, /api/**, denyAll | 200 | 401 | 200 | 403 | 200 | 403 | 401 |
| broadfirst: /api/**, public, admin, denyAll | **401** | 401 | 200 | **200** | 200 | 403 | 401 |
| nocatchall: public, admin, /api/** | 200 | 401 | 200 | 403 | 200 | 403 | 401 |
| permitlast: public, admin, /api/**, permitAll | 200 | 401 | 200 | 403 | 200 | **200** | **200** |

Other runs:
- `hasRole("ROLE_ADMIN")` → startup failure: `IllegalArgumentException: ROLE_ADMIN should not start with ROLE_ since ROLE_ is automatically prepended when using hasAnyRole. Consider using hasAnyAuthority instead.`
- matcher after `anyRequest()` → startup failure: `IllegalStateException: Can't configure requestMatchers after anyRequest`.
- `hasAuthority("ADMIN")`: admin 403, c-42 403. `hasAuthority("ROLE_ADMIN")`: admin 200, c-42 403.
- `hasRole("USER")` on /api/user-area/**: admin 403, c-42 200; with a `RoleHierarchy` bean (`ROLE_ADMIN > ROLE_USER`) admin 200. The same bean also changed `@PreAuthorize("hasRole('USER')")` for admin from 403 to 200 (OBS: the bean alone was enough for both layers; the docs page does not state the wiring explicitly).
- Custom `AuthorizationManager` (`access(...)` on `/api/customers/{customerId}/**`): c-42 own 200, c-42 other 403, anonymous 401.
- `@PreAuthorize("#customerId == authentication.name")`: c-42 own 200, c-42 → c-43 403, admin → c-42 403.
- `@PostAuthorize` on delete: c-42 DELETE doc 2 → 403, then GET /api/docs listed only doc 1 (deleted anyway). `@PreAuthorize("@docs.isOwner(#id, authentication.name)")`: c-43 DELETE doc 1 → 403 and doc 1 still listed; c-42 DELETE doc 1 → 200.
- Self-invocation: c-42 → `adminOnly()` via proxy 403; via `summary()` (calls `this.adminOnly()`) 200 `summary + admin data`.
- Observation: with `denyAll()` catch-all, 401/403 bodies were empty; with `permitAll()` or `authenticated()` catch-all they were Boot's JSON error body (HYPO: the ERROR dispatch is authorized too, as the docs say).

## 15.5: recorded results (Spring Security 7.2.0 AS + RS + client)
- AS defaults printed for a confidential client with default settings: `requireProofKey=true requireConsent=false accessTTL=PT5M codeTTL=PT5M refreshTTL=PT1H defaultReuseRefresh=true idTokenAlg=RS256 format=self-contained`.
- Full code + PKCE flow captured (values used verbatim in the stepper): verifier 43 chars; challenge recomputed with Node.js crypto = same value; 302 to /login; login; 302 with 128-char code and matching state; token response with access_token, refresh_token (128 chars), id_token, `expires_in: 300`; access token claims `aud=orders-api`, `scope`, custom `roles`; ID token `aud=orders-web`, `azp`, `auth_time`, `nonce`, `sid`, 1800 s lifetime; RS 200 with authorities `FACTOR_BEARER, ROLE_USER, SCOPE_openid, SCOPE_orders.read, SCOPE_profile`.
- No token → `401 WWW-Authenticate: Bearer resource_metadata="http://127.0.0.1:18172/.well-known/oauth-protected-resource"`.
- Tampered signature → 401 `Signed JWT rejected: Invalid signature`. ID token → 401 `The aud claim is not valid`. billing-api token → 401 same (audiences set), 200 on the default RS (/api/me), 403 `insufficient_scope` on /api/orders. alg=none → 401 `Unsupported algorithm of none`. HS256 with public key → 401 `Another algorithm expected, or no matching key(s) found`.
- Expiry: 10 s token (exp 06:01:06Z) → 200 at exp+45 s, 401 `Jwt expired at 2026-12-15T06:01:06Z` at exp+62 s.
- Code replay → 400 invalid_grant; afterwards the refresh token from that code → invalid_grant, introspection of its access token → `{"active":false}`, but the JWT RS still returned 200.
- Stolen code: no verifier → invalid_grant; guessed verifier → invalid_grant; real verifier afterwards → 200 (failed attempts did not burn the code).
- Refresh with rotation (`reuseRefreshTokens(false)`): new refresh token; old one → invalid_grant.
- Missing code_challenge (confidential and public client) → redirect with `error=invalid_request&error_description=OAuth 2.0 Parameter: code_challenge`.
- `response_type=token` → HTTP 400 (whitelabel page; exact error code not visible). Discovery `response_types_supported: ["code"]`. `grant_type=password` → `unsupported_grant_type`.
- redirect_uri with extra path → 400 (no redirect). A client registered with a `localhost` redirect URI was accepted (not used in the lesson).
- Public client `spa`: consent page by default; token response had no refresh_token.
- Opaque token (128 chars): introspection `active:true` with claims; RS 200; after `/oauth2/revoke` introspection `{"active":false}` and RS 401 `Provided token isn't active`.
- oauth2Login: authorization request generated by Spring contained `code_challenge` (S256), `nonce`, `state`, default redirect URI; principal `DefaultOidcUser` with `OIDC_USER, SCOPE_openid, SCOPE_orders.read, SCOPE_profile`.
- Client-app quirk: a `@GetMapping("/")` returning a Map, and then a String with `produces="text/plain"`, both answered 406 "No acceptable representation"; writing to `HttpServletResponse` directly worked. Not investigated; not taught.

## Sources added (retrieved)
- RFC 9700, https://www.rfc-editor.org/rfc/rfc9700.html (2026-12-15)
- draft-ietf-oauth-v2-1 status, https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/ (2026-12-15): still an I-D, revision -18 dated 11 Dec 2026 (phase 2 had -17).
- RFC 6750, https://www.rfc-editor.org/rfc/rfc6750.html (2026-12-15)
- RFC 9728, https://www.rfc-editor.org/rfc/rfc9728.html (2026-12-15)
- RFC 7662, https://www.rfc-editor.org/rfc/rfc7662.html (2026-12-15)
- OpenID Connect Core 1.0, https://openid.net/specs/openid-connect-core-1_0.html (2026-12-15)
- Spring Security: Authorize HttpServletRequests, Method Security, Resource Server JWT, What's New 7.0 (re-fetched 2026-12-15)
- Spring Security: Authorization Architecture, https://docs.spring.io/spring-security/reference/servlet/authorization/architecture.html (2026-12-26)
- Reused from phase 2: RFC 7636, RFC 7519, OAuth2 Login core, SAS-moving-to-Security blog, OWASP Top 10:2025.

## Fetch failures
- Spring Security Authorization Architecture page: first attempt (2026-12-15) failed with a usage-limit error; fetched successfully on 2026-12-26.
- Method Security page and RFC 9700 / OIDC Core: partial reads (first 100 k characters); the needed statements were in the part read. The method-security page did not mention self-invocation (taught from the run, labelled).

## Uncertain / labelled items
- Self-invocation bypass of `@PreAuthorize`: shown by the run, not stated on the docs page (said so in the lesson).
- `FACTOR_BEARER` authority: observed in the run; the lesson only says Spring added it, without explaining the MFA factor model.
- DPoP/mTLS support in Spring: wrapped in `<span class="uncertain">` in 15.5's Go deeper.
- Empty-body vs JSON-body observation: taught as "most likely" (ERROR dispatch authorization).

## Widgets and spec deviations
- 15.4 W8 TableViz "rule-order puzzle": TableViz has no reorder buttons, so the puzzle is 8 frames (3 stepped requests + 5 rule orders), all statuses from real requests. Secondary W6 codecompare (`@PostAuthorize` delete + self-invocation → `@PreAuthorize`).
- 15.5 W1 Stepper: 8 flow frames plus 3 "toggle" frames (stolen code, wrong audience, clock skew) instead of interactive toggles; plus a one-frame TableViz of every token check.

## Open questions
- None blocking. Shared-file changes needed: none (no CSS/JS changes). The coordinator merges `glossary-g15b.json` (21 keys; no overlap with g15a's keys, so 15.4/15.5 do not mark g15a terms such as "authorization" with `<dfn>`).
