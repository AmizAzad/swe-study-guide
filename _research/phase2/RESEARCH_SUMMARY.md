# Phase 2 — Research summary

Research ran 2–3 Dec 2026 across 10 cluster files in this folder. Each file has: (A) time-sensitive facts, (B) PDF claim verdicts, (C) gap content, (D) conflicts, (E) uncertain items, (F) sources, (G) fetch failures.
`SOURCES_INDEX.md` gathers every cluster's F and G sections in one place. It contains about 770 unique URLs, mostly primary sources: docs.spring.io, openjdk.org, docs.oracle.com, dev.mysql.com, kafka.apache.org, rfc-editor.org, postgresql.org, docs.hibernate.org, algs4, microservices.io, martinfowler.com and jepsen.io.

## 1. PDF claim verification (482 claims checked)

| Cluster | Checked | Correct | Partly | Wrong | Outdated | Other |
|---|---|---|---|---|---|---|
| Java language & JVM | 49 | 11 | 4 | 19 | 15 | – |
| Java concurrency | 73 | 20 | 11 | 34 | 8 | – |
| Collections, trees, graphs | 49 | 24 | 10 | 11 | 4 | – |
| Patterns & microservices | 64 | 14 | 28 | 19 | 3 | – |
| Databases & SQL | 58 | 9 | 30 | 15 | 3 | 1 unchecked |
| JPA / Hibernate / transactions | 59 | 6 | 21 | 20 | 11 | 1 moot |
| Spring core / Boot / testing | 56 | 19 | 15 | 10 | 12 | – |
| Kafka & messaging | 45 | 20 | 13 | 3 | 9 | – |
| System design & networking (Java p73–76) | 29 | 10 | 12 | 5 | 1 | 1 gap |
| Spring Security / Cloud / observability | (new content; the PDFs have almost nothing to check) | | | | | |
| **Total** | **482** | **133 (28%)** | **144** | **136** | **66** | **3** |

What this means: the page cannot simply restate the notes. Every lesson will be rebuilt from cited sources, and the PDFs will serve as the topic outline and a source of "common mistakes".

## 2. Current versions (verified; agents' retrieval dates 2026-12-02/03)

| Technology | Current (Dec 2026) | Notes |
|---|---|---|
| Java | JDK 27 (GA 15 Sep 2026); **JDK 25 = current LTS** | JDK 28 GA planned for 9 Mar 2027; Oracle plans Java 29 (Sep 2027) as the next LTS |
| Spring Boot / Framework | **Boot 4.2.0 / Framework 7.1.0** (19 Nov 2026) | Java 17–27; Jakarta EE 11; Undertow dropped; RestTemplate deprecated; `@MockBean` removed (use `@MockitoBean`) |
| Spring Security | 7.2.0 | Authorization Server merged into Security in 7.0; `.and()`, `authorizeRequests` and the password grant removed |
| Spring Cloud | 2026.0.0 "Paddington" (20 Nov 2026) | Hystrix/Ribbon/Zuul removed Dec 2020; OpenFeign feature-complete; Eureka still maintained |
| Hibernate ORM | 7.4.x (Boot 4.2 manages 7.4.15) | `save`/`update`/`saveOrUpdate`/`delete`/`load` removed in 7.0; legacy Criteria removed in 6.0; 8.0 in CR |
| Jakarta Persistence | 3.2 | 4.0 targeted for late 2026 |
| JUnit / Mockito | JUnit 6.1.3 (6.0 GA 30 Sep 2025) / Mockito 5.25.0 | Inline mock maker is the default; the `mockito-inline` artifact is obsolete |
| Kafka | **4.4.0** (22 Oct 2026) | ZooKeeper removed in 4.0 (Mar 2025); KIP-848 consumer protocol GA (opt-in); share groups production-ready since 4.2 |
| PostgreSQL | **19** (19 Nov 2026) | Default isolation Read Committed; Serializable uses SSI |
| MySQL | LTS 8.4 and 9.7; Innovation **26.10** (calendar versions since 26.7) | Default isolation Repeatable Read; still no FULL OUTER JOIN |
| TLS | TLS 1.3 = **RFC 9846** (Jul 2026, obsoletes RFC 8446) | SSL 2/3 prohibited; TLS 1.0/1.1 must not be used |
| OWASP Top 10 | 2025 edition | |

**Independent spot-checks (main session, 2026-12-03):** RFC 9846, PostgreSQL 19, Kafka 4.4.0 and MySQL 26.10 calendar versioning were each confirmed on the vendor or standards site. The agents had already confirmed Boot 4.2.0 and Framework 7.1.0 on Maven Central.

## 3. What the web added beyond the PDFs
- **Java:** features from 18 to 27 (records/sealed/pattern matching recap, SequencedCollection, stream gatherers, scoped values, compact object headers, G1-everywhere default); JVM flag removals verified on JDK 17; PECS; finalization deprecation and Cleaner.
- **Concurrency:** JMM happens-before, correct Thread.State semantics, executor queuing and rejection rules, virtual-thread pinning (fixed for `synchronized` in JDK 24), structured concurrency status (preview; final targeted at JDK 28).
- **Data structures:** HashMap constants verified in JDK source; complete trees (BST, AVL, red-black, B/B+, heaps, trie, segment, Fenwick, interval, LSM) and graphs (BFS/DFS, topological sort, union-find, Dijkstra, Bellman-Ford, Floyd-Warshall, A*, MST, SCC).
- **Patterns:** the 7 missing GoF patterns, SRP per Martin, saga countermeasures, outbox, idempotent consumer, API gateway/BFF, bulkhead, retry with jitter, plus Spring 7.1's built-in resilience (`@Retryable`, `@ConcurrencyLimit`).
- **Databases:** isolation levels and anomalies (Berenson 1995), MVCC, locking, B+tree indexes, composite/covering indexes, EXPLAIN, GROUP BY rules, BCNF, CAP done properly plus PACELC, replication and consistency models.
- **JPA:** lifecycle per spec, owning side, fetch defaults, N+1 fixes, `@Version`, ID generation vs batching, open-in-view, `@Transactional` propagation, rollback rules and the self-invocation pitfall.
- **Spring:** auto-configuration internals, DispatcherServlet flow, ProblemDetail (RFC 9457), AOP proxy rules, test slices, Testcontainers.
- **New modules:** Spring Security architecture and OAuth2/JWT, Spring Cloud and Resilience4j, Actuator, Micrometer and OpenTelemetry, a system-design method, caching, load balancing, rate limiting, consistent hashing, Raft, clocks, UUIDv7, and a networking appendix (TCP, HTTP/1.1/2/3, QUIC, TLS 1.3).

## 4. Conflicts (both views recorded; trusted view in bold)
| # | Topic | View A | View B | Trusted & why |
|---|---|---|---|---|
| 1 | Spring Boot 4.2 status | Patterns agent: GA unconfirmed | Two agents: GA 19 Nov 2026 per Maven Central | **B**: release artefacts are primary evidence |
| 2 | CAP "pick 2 of 3" | Brewer 2000 keynote | Brewer 2012 and the Gilbert & Lynch proof | **B**: the author's own correction plus the formal proof |
| 3 | `volatile` | JSR-133 FAQ: "flushes caches" | JLS ch.17: happens-before | **JLS**: normative; the FAQ is an informal model |
| 4 | Kafka keyless records | Design doc: random partition | Client source code: sticky per batch | **Source code** (4.4) |
| 5 | Distributed locks (Redlock) | antirez: safe enough | Kleppmann: unsafe without fencing tokens | **Kleppmann** for correctness-critical locks; teach both |
| 6 | Circuit breaker vs retry budgets | Fowler/Nygard/Azure: use breakers | AWS (Brooker): prefer retry budgets and token buckets | Context-dependent; teach both |
| 7 | RestTemplate deprecation | Framework docs: 7.0 | Boot 4.2 notes and jars: `@Deprecated` in 7.1 | **Both**: signalled in 7.0 docs, formally deprecated in 7.1 |
| 8 | Removing a detached entity | Hibernate `Session.remove` accepts it | JPA spec rejects it | **Spec**; note Hibernate's leniency |
| 9 | Hibernate 7.4 User Guide | Still describes `load`/`update` | Migration guide and jars: removed | **Migration guide and jars** |
| 10 | Spring OXM / JiBX | Docs still mention JiBX | Jars have none since 6.0 | **Jars** |
| 11 | AOP proxy default | Plain Spring: JDK proxy when interfaces exist | Boot: CGLIB | Both, in context; Framework 7 adds `@Proxyable` |
| 12 | "Fail-safe" iterators | Blog terminology | Javadoc: "weakly consistent" / "snapshot" | **Javadoc** |
| 13 | Shallow vs deep copy | Design_Patterns p13 (aliasing called a copy) | Java p56–58 table | **Java PDF**, backed by the JLS/`Object.clone` docs |
| 14 | String deduplication GCs | JDK 25 man page: G1 only | JDK 18 release notes: Serial, Parallel, ZGC too | **Release notes**; the man page is stale |
| 15 | Saga orchestrator as a single point of failure | Azure: yes | Durable workflow engines recover it | Both; depends on implementation |
| 16 | Cache write strategy | Update the cache on write | Invalidate on write (cache-aside) | **Invalidate** by default; explain the race condition |
| 17 | Tree diameter | PDF counts nodes | Most references count edges | State the convention explicitly |

## 5. Fetch failures (each logged in its file's section G)
Most failures were recovered: openjdk.org and oracle.com returned 403 to WebFetch but loaded with curl, and PDFs WebFetch couldn't decode were extracted locally with pdftotext. Some were **not recovered**, and the claims depending on them are marked uncertain:
- AWS "Exponential Backoff and Jitter" article body would not render. The jitter formulas rest on secondary sources only.
- Garcia-Molina & Salem 1987 "Sagas" is a scanned PDF with no text layer.
- Kleppmann's DDIA chapter (O'Reilly) returned 403; primary papers were used instead.
- Books not fetched: GoF, Effective Java, Java Concurrency in Practice. Wording from these is from memory; no item numbers or formulas will be cited.
- spring.io support pages had no data, so support dates come from endoflife.date (secondary).
- Oracle's Java roadmap page returned 403. "25 = LTS, 29 = next LTS" is corroborated by several other sources.

## 6. Open uncertain items (to resolve during build/verify)
- Lost-update behaviour under MySQL Repeatable Read, and the exact PostgreSQL error for the Code p33 query. PostgreSQL 17 is installed locally, so the second can be demonstrated.
- The Resilience4j Spring Boot 4 artifact name; release versions of KIP-345, KIP-480 and KIP-106; the JDK version in which ArrayDeque's default capacity changed.
- Structured concurrency: final release targeted for JDK 28, which is not yet GA.
