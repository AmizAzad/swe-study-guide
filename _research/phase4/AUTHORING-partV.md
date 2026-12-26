# Part V/VI addendum (distributed systems, Kafka, observability, system design, networking, career)

Read `AUTHORING.md`, then `AUTHORING-partIII.md` and `AUTHORING-partIV.md` (service, container, Maven and version rules all still apply). Today is **2026-12-26** (retrieval date for anything you fetch now).

## Paths and privacy
- SCRATCH = the scratchpad path in your task brief. Maven cache: `-Dmaven.repo.local=SCRATCH/m2` (shared by all groups). Playwright is installed in `tests/e2e/node_modules`; run e2e tests without NODE_PATH.
- The repository is **public on GitHub**. Never write absolute local paths, usernames or the scratchpad path into lessons, notes, tests or recorded-run files. Write `SCRATCH/...` or `PROJECT/...`.
- Many agents run at once. Touch only your own lesson files, your own sim and test files, and your glossary and notes files. Never edit `content/catalog.js`, `content/glossary.js`, shared `js/*.js`, `css/*` or another group's files; report needed shared changes instead. Don't run git commands.

## Never touch the user's services
PostgreSQL on 5432, the `iris-redis-local` container (6379), and port 8080. Stop everything you start (`podman ps`, plus any java processes you launched) before you finish.

## Ports and container prefixes
| group | lessons | prefix | ports |
|---|---|---|---|
| g16a | 16.1, 16.2, 16.4 | `sg-g16a-` | apps 18200–18209 |
| g16b | 16.3, 16.5 | `sg-g16b-` | postgres 55451; apps 18210–18219 |
| g17a | 17.1–17.3 | `sg-g17a-` | Kafka brokers 19092–19094, controllers 19192–19194; apps 18220–18229 |
| g17b | 17.4, 17.5 | `sg-g17b-` | Kafka broker 29092, controller 29192; apps 18230–18239 |
| g18  | 18.1, 18.2 | `sg-g18-`  | apps 18240–18249 |
| g19a | 19.1, 19.2, 19.4 | `sg-g19a-` | redis 63793; apps 18250–18259 |
| g19b | 19.3, 19.7 | `sg-g19b-` | redis 63794, postgres 55452; apps 18260–18269 |
| g20  | 20.1–20.3 | `sg-g20-`  | apps 18270–18279 |
| g21  | 21.1, 21.4 | none | none |

Container images present: `postgres:17-alpine`, `mysql:8.4`, `redis:7.2-alpine`. Don't pull new images.

## Kafka (g17a, g17b)
There is no Kafka image, so run Kafka from the official Apache binary release on JDK 25, in KRaft mode:
- Use the version that phase 2 records as current (`_research/phase2/kafka-messaging.md`), or the nearest one on downloads.apache.org / archive.apache.org, and say which.
- Download it into its own empty folder `SCRATCH/dl/kafka/` and verify the `.sha512` from apache.org before extracting.
- Run the Java classes directly, or use `bin/windows/*.bat`. Set `KAFKA_HEAP_OPTS=-Xmx384m` for each broker.
- Use only your ports, with `log.dirs` under `SCRATCH/verify/<group>/`.
- Kill every broker before you finish.
- If Kafka can't run on Windows after real effort (~30 min), teach from the docs, label it "not executed here", and explain in your notes.

## Versions
Phase 2 baseline: Spring Boot 4.2 / Framework 7.1 / Cloud 2026.0, Resilience4j per phase 2 notes, Micrometer / OpenTelemetry per `spring-security-cloud-observability.md`, Kafka 4.4 per `kafka-messaging.md`, TLS 1.3 = RFC 9846, HTTP/3 = RFC 9114. Say which version produced every output; anything not run is labelled "not executed here".

## Senior/Elective groups (added 2026-12-26)
| group | lessons | prefix | ports |
|---|---|---|---|
| s5  | 7.6, 7.8, 7.9 | none | apps 18300–18309 |
| s6  | 8.4, 9.5, 21.2, 21.3 | `sg-s6-` | postgres 55460; apps 18310–18319 |
| s7  | 10.3, 10.7, 10.9, 10.11 | `sg-s7-` | postgres 55461, mysql 33071 |
| s8  | 11.1, 11.4, 12.7, 12.11 | `sg-s8-` | postgres 55462 + 55463 (replica), redis 63795; apps 18320–18329 |
| s9  | 13.5, 14.5, 14.7, 15.6 | `sg-s9-` | apps 18330–18339 |
| s10 | 16.6, 18.3, 18.4 | `sg-s10-` | apps 18340–18349 |
| s11 | 17.6, 17.7 | `sg-s11-` | Kafka broker 39092, controller 39192; apps 18350–18359 |
| s12 | 19.5, 19.6 | `sg-s12-` | redis 63796, postgres 55464; apps 18360–18369 |
| s13 | 19.8–19.11 | none | apps 18370–18379 |
| s14 | E.1 | none | apps 18380–18389 |
Podman has 2 GiB RAM shared by everyone: start containers only while you need them, use small memory settings, and stop them as soon as you're done. If a container fails to start for lack of memory, wait a few minutes and retry rather than stopping anyone else's.
