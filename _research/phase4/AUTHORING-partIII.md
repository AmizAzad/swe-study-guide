# Part III addendum (databases, NoSQL, JPA): verification environment

Read `AUTHORING.md` first; everything in it still applies. Today is **2026-12-10** (use this as the retrieval date for anything you fetch now).

## Never touch the user's own services
- A PostgreSQL 17 server on **localhost:5432** belongs to the user. Don't connect to it, and don't create, change or drop anything in it.
- The Podman container **`iris-redis-local`** (and any other container you didn't create) belongs to the user. Don't stop, restart, exec into or modify it.
- Don't edit the user's `~/.m2/settings.xml` or any global config.

## Use disposable containers (images already present; don't pull new images)
Podman is running (`podman`, WSL machine, 2 GiB RAM, so run only what you need, one at a time if possible). Available images:
`docker.io/library/postgres:17-alpine`, `docker.io/library/mysql:8.4`, `docker.io/library/redis:7.2-alpine`.

Your group has its own container name prefix and port block, so groups never collide:

| group | prefix | ports |
|---|---|---|
| g10a | `sg-g10a-` | 55431 |
| g10b | `sg-g10b-` | 55432 (postgres), 33061 (mysql) |
| g11  | `sg-g11-`  | 63791 (redis), 55433 (postgres) |
| g12a | `sg-g12a-` | 55434 |
| g12b | `sg-g12b-` | 55435 |

Example: `podman run -d --rm --name sg-g10a-pg -e POSTGRES_PASSWORD=study -p 55431:5432 docker.io/library/postgres:17-alpine`, then `psql "postgresql://postgres:study@localhost:55431/postgres"` (psql 17 is on PATH). **Stop every container you started before you finish** (`podman stop <name>`; `--rm` removes it), and list them in your notes.

## Version honesty
- Current releases (phase 2): PostgreSQL **19**, MySQL **8.4 / 9.7 LTS** plus 26.x innovation, Hibernate **7.4**, Jakarta Persistence **3.2**, Spring Boot **4.2** / Framework **7.1**, Redis per phase-2 notes.
- You can execute only PostgreSQL 17, MySQL 8.4 and Redis 7.2. Say which version produced each output. Features newer than these (e.g. PG 18 skip scan, `uuidv7()`, PG 19 `REPACK`) are taught from the docs and labelled "not executed here".

## Java / Maven projects
- JDK 25: `JAVA_HOME=$USERPROFILE/.jdks/jdk-25.0.5.1+2`. Maven 3.9.6 is on PATH.
- If the user's Maven settings route to a private mirror that fails (HTTP 401), use your own settings file pointing at Maven Central, plus a scratch local repo: `mvn -s SCRATCH/verify/<group>/settings.xml -Dmaven.repo.local=SCRATCH/m2`. Never modify the user's settings.
- For Hibernate/JPA and Spring runs, use the versions in `_research/phase2/jpa-hibernate-transactions.md` (Hibernate 7.4.x, Spring Boot 4.2.0) when Maven Central has them; otherwise the nearest available, and say so. Turn on SQL logging so you can show and count the real statements (N+1 counts, flush timing).
