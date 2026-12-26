# Part IV addendum (Spring, Boot, Security): verification environment

Read `AUTHORING.md` first, then `AUTHORING-partIII.md` (its "never touch the user's services", container and Maven rules still apply). Today is **2026-12-15** (use it as the retrieval date for anything you fetch now).

## Never touch the user's own services
- PostgreSQL on **localhost:5432** and the Podman container **`iris-redis-local`** (port 6379) belong to the user. Don't connect to, stop, exec into or change them. Don't edit `~/.m2/settings.xml` or any global config.
- Never bind a port the user's services use (5432, 6379) and never use port 8080 for an app you start; use the ports below.

## Containers and ports (images already present; don't pull new images)
Images: `docker.io/library/postgres:17-alpine`, `docker.io/library/mysql:8.4`, `docker.io/library/redis:7.2-alpine`. Podman has 2 GiB RAM: run one container at a time if you can. `--rm`, and stop everything you started before you finish; list them in your notes.

| group | lessons | container prefix | ports (containers / apps) |
|---|---|---|---|
| g13  | 13.1–13.4 | `sg-g13-`  | apps 18130–18139 |
| g14a | 14.1, 14.2, 14.8 | `sg-g14a-` | postgres 55441; apps 18140–18149 |
| g14b | 14.3, 14.4, 14.6 | `sg-g14b-` | redis 63792, postgres 55442; apps 18150–18159 |
| g15a | 15.1–15.3 | `sg-g15a-` | postgres 55443; apps 18160–18169 |
| g15b | 15.4, 15.5 | `sg-g15b-` | apps 18170–18179 |

Any Spring Boot app you start: `server.port` from your block (or `0` in tests), and kill it before you finish.

## Versions
- Current releases (phase 2, `_research/phase2/spring-core-boot-testing.md` and `spring-security-cloud-observability.md`): Spring Boot **4.2**, Framework **7.1**, Security **7.2**, Testcontainers **2.x**, JUnit **6.1**, Mockito **5.25**.
- Use Spring Boot **4.2.0** (g12b already resolved it into `SCRATCH/m2`, project at `SCRATCH/verify/g12b`; copy its `settings.xml`/`pom.xml` pattern). If an artifact you need isn't on Maven Central, use the nearest release and say so.
- Say which version produced each output. Anything not run (e.g. a feature newer than what resolves, or an external IdP) is taught from docs and labelled "not executed here".

## Testcontainers (14.8 only)
Try Testcontainers against Podman: `DOCKER_HOST` set to the Podman machine's API (find it with `podman machine inspect` / `podman system connection list`), `TESTCONTAINERS_RYUK_DISABLED=true`, and only the images above (no new pulls). If it can't connect within ~20 minutes of effort, stop trying, teach it from the docs, label it "not executed here", and explain why in your notes.

## OAuth2 / OIDC (15.5)
No external identity provider and no Keycloak image. Run an authorization server in-process (Spring Security 7.x's authorization-server support, or Spring Authorization Server if it is still separate: check phase 2 notes) plus a resource server, on your ports. Capture real request/response pairs (authorization request with PKCE, token response, decoded JWT, a 401 with `WWW-Authenticate`), and redact nothing that is secret, because you generate throwaway keys.
