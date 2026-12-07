# Phase 3 — Master outline (skeleton)

Scope decision (user, 3 Dec 2026): the topic list is NOT limited to the PDFs. It covers what a mid-level or senior Java backend engineer should know in 2026.

**Tier tags**
- **C**: Core. Every learner.
- **S**: Senior. Internals, trade-offs and design depth.
- **E**: Elective.

**Source tags**
- **PDF**: covered (often wrongly) in the notes. Pages are in `phase1/*.md`.
- **R:cluster**: researched in Phase 2 (`phase2/<cluster>.md`).
- **NEW**: not in the PDFs or the Phase 2 research. Needs research under the Phase 2 rules before the lesson is written in Phase 4: primary sources, URL and retrieval date, conflicts recorded.

Per-lesson detail (objectives, key ideas, worked example, interactive element, practice set) is in `lessons-part*.md`.

Every lesson's practice set follows the same standard:
- 6–10 quiz items mixing MCQ, true/false, fill-in and scenario questions
- 6–12 flashcards
- 1–3 self-check exercises

Notes add anything beyond that standard.

---

## Part I — Java foundations

### M1 Java language core (prereq: basic programming)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 1.1 | How Java runs: JDK/JVM, bytecode, JIT in one picture; release cadence & LTS (21, 25; 29 next) | C | PDF Java p4; R:java-lang-jvm |
| 1.2 | Values & memory: primitives vs references, stack vs heap, pass-by-value, autoboxing & the Integer cache | C | PDF Java p3–4, p59; R:java-lang-jvm |
| 1.3 | OOP in Java: encapsulation, inheritance, polymorphism, overloading vs overriding, abstract classes vs interfaces (default/static/private methods), composition over inheritance | C | PDF Java p3, 10–11, 55–64; Code p33 |
| 1.4 | Object contracts: equals/hashCode/toString, Comparable vs Comparator; the mutable-key trap | C | PDF Java p60; Code p29–35; R:collections |
| 1.5 | Strings: immutability, string pool & interning, StringBuilder, compact strings, text blocks | C | PDF Java p4–8; Code p6 |
| 1.6 | Immutability & records: final fields, immutable classes, defensive copies, records | C | PDF Java p5–6, p70 |
| 1.7 | Nested & inner classes, enums, static members, initialization order | C | PDF Java p8–10; Code p30–31 |
| 1.8 | Exceptions: hierarchy, checked vs unchecked, try-with-resources, finally semantics, designing exceptions | C | PDF Java p1–3, 56; Code p35; NEW (exception design) |
| 1.9 | Modern Java syntax 17→27: var, switch expressions, pattern matching, sealed types, record patterns, unnamed variables, flexible constructors, compact source files | C | PDF Java p68–73; R:java-lang-jvm |
| 1.10 | Dates, times & numbers: java.time, time zones/DST, BigDecimal for money, floating-point & overflow pitfalls | C | NEW |
| 1.11 | Serialization: how it works, why it is dangerous, filters, safer alternatives (JSON, records) | S | PDF Java p20–22; R:java-lang-jvm |

### M2 Generics, functional Java & the platform (prereq: M1)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 2.1 | Generics: erasure, bounded types, wildcards & PECS (fix: `add` on `List<?>`) | C | PDF Java p49–51; R:java-lang-jvm |
| 2.2 | Lambdas, functional interfaces (`Function<T,R>`), method references, effectively final | C | PDF Java p42–44 |
| 2.3 | Streams: pipelines, laziness, collectors, groupingBy/partitioningBy; corrected Employee query gallery | C | PDF Java p44–48; Code p11–19 |
| 2.4 | Advanced streams & Optional: parallel-stream pitfalls, gatherers, Optional do's and don'ts | S | PDF Java p46–48; R:java-lang-jvm |
| 2.5 | Reflection, annotations, annotation processing & dynamic proxies (how Spring and Hibernate work) | S | NEW (+ R:spring-core AOP) |
| 2.6 | Modules (JPMS) vs the classpath | S | NEW |
| 2.7 | I/O & NIO.2: streams vs readers, Files/Path, buffers & channels, memory-mapped files | C | NEW |

### M3 Collections internals (prereq: M1, 2.1)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 3.1 | Collections framework map, Big-O cheat table, SequencedCollection | C | PDF DS p1–3; R:collections |
| 3.2 | Lists & deques: ArrayList vs LinkedList vs ArrayDeque, growth & capacity (fix the swapped growth factors) | C | PDF DS p1–5, 9–13; R:collections |
| 3.3 | HashMap & HashSet internals: hashing, buckets, resize, treeify (8/6/64) | C | PDF DS p13–18; Code p32–35; R:collections |
| 3.4 | Ordered & special maps: LinkedHashMap (LRU cache), TreeMap, EnumMap, WeakHashMap, IdentityHashMap | C | R:collections |
| 3.5 | Iteration semantics: fail-fast vs weakly consistent vs snapshot; unmodifiable vs immutable collections | C | PDF Java p5, 55–64; R:collections |

### M4 Data structures & algorithms (prereq: M3; user-requested full tree & graph coverage)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 4.1 | Complexity analysis: Big-O/Θ/Ω, amortized cost, space, recursion trees | C | R:collections; NEW (amortized) |
| 4.2 | Array & string patterns: two pointers, sliding window, prefix sums, hashing (Two/Three Sum fixed) | C | PDF Code p1–7, 19, 23–27 |
| 4.3 | Linked lists: reverse, Floyd cycle detection & removal, middle, Nth from end, palindrome | C | PDF DS p5–9 |
| 4.4 | Stacks & queues: monotonic stack, deque tricks, implementing a queue with stacks | C | PDF DS p12–13; NEW |
| 4.5 | Sorting: comparison sorts, stability, lower bound, counting/radix, Java's `Arrays.sort` | C | PDF Code p19–22; R:collections |
| 4.6 | Binary search & variants: bounds, overflow-safe mid, search on the answer | C | PDF Code p22–23 |
| 4.7 | Trees I: binary trees, traversals (recursive & iterative), height/diameter, BST operations | C | PDF DS p18–25 |
| 4.8 | Trees II: self-balancing BSTs: AVL rotations, red-black rules (TreeMap), splay & treap (brief) | S | R:collections |
| 4.9 | Trees III: B-trees & B+ trees (why databases use them), LSM trees | S | R:collections, R:databases |
| 4.10 | Heaps: binary & d-ary heaps, heapify, top-K, running median | C | R:collections |
| 4.11 | Tries, radix trees & suffix structures (autocomplete) | S | R:collections |
| 4.12 | Range-query trees: segment tree (lazy propagation), Fenwick tree, interval tree | S | R:collections |
| 4.13 | Graphs I: representations, BFS, DFS, connected components, bipartite check | C | R:collections |
| 4.14 | Graphs II: topological sort (Kahn/DFS), cycle detection, union-find | C | R:collections |
| 4.15 | Graphs III: shortest paths: Dijkstra, Bellman-Ford, Floyd-Warshall, A* | C | R:collections |
| 4.16 | Graphs IV: MST (Kruskal, Prim), SCC (Tarjan, Kosaraju), bridges & articulation points | S | R:collections |
| 4.17 | Dynamic programming: memoization vs tabulation; Fibonacci, knapsack, LIS, edit distance, egg drop | C | PDF Code p1, 31; NEW |
| 4.18 | Greedy, backtracking & bit manipulation | C | NEW |
| 4.19 | Coding-interview playbook: problem-solving framework, plus a gallery of the PDF programs with bugs found & fixed | C | PDF Code (all) |

### M5 JVM internals & performance (prereq: M1)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 5.1 | JVM architecture & runtime memory areas (heap, stacks, metaspace, code cache) | C | PDF Java p22–25; R:java-lang-jvm |
| 5.2 | Class loading: loaders, delegation, linking, initialization | S | PDF Java p53–55 |
| 5.3 | JIT & startup: tiered C1/C2, inlining, escape analysis, deoptimization; CDS/AOT cache (Leyden), GraalVM native image | S | PDF Java p4; R:java-lang-jvm; NEW (Leyden) |
| 5.4 | Garbage collection fundamentals: reachability, generations, mark/sweep/compact, pauses | C | PDF Java p1–2, 22–25 |
| 5.5 | The collectors: Serial, Parallel, G1, ZGC, Shenandoah: trade-offs & how to choose; flags (legacy map) | S | PDF Java p51–52; R:java-lang-jvm |
| 5.6 | Object layout & references: headers (compact headers), strong/soft/weak/phantom, Cleaner vs finalize | S | PDF Java p1–2; R:java-lang-jvm |
| 5.7 | Diagnosing production JVMs: GC logs, thread & heap dumps, JFR/JMC, memory-leak hunting | S | NEW |
| 5.8 | Performance methodology & JMH benchmarking | S | NEW |

### M6 Concurrency (prereq: M1, M3, 5.1)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 6.1 | Threads: creation, lifecycle & states, interrupts, daemon threads | C | PDF Java p11–19; R:concurrency |
| 6.2 | Java Memory Model: visibility, reordering, happens-before, volatile, final, safe publication | S | PDF Java p25–27; R:concurrency |
| 6.3 | Intrinsic locks & coordination: synchronized, wait/notify, deadlock/livelock/starvation | C | PDF Java p16–19, 35; R:concurrency |
| 6.4 | Explicit locks & atomics: ReentrantLock, ReadWriteLock, StampedLock, Condition, CAS, LongAdder | C | PDF Java p25, 36–40 |
| 6.5 | Synchronizers: CountDownLatch, CyclicBarrier, Phaser, Semaphore, Exchanger | C | PDF Java p38–40 |
| 6.6 | Concurrent collections & producer-consumer: ConcurrentHashMap, CopyOnWrite, BlockingQueue family | C | PDF Java p26–32; Code p7–11 |
| 6.7 | Executors & thread pools: ThreadPoolExecutor rules, sizing, rejection, shutdown | C | PDF Java p28–33; R:concurrency |
| 6.8 | Fork/Join, parallelism & CompletableFuture composition | C | PDF Java p33–35, 40–41; Code p13–14 |
| 6.9 | Virtual threads, structured concurrency & scoped values | C | PDF Java p64–67; R:concurrency |
| 6.10 | Reactive programming: Reactive Streams, Project Reactor, backpressure; when not to use it | S | NEW |
| 6.11 | Debugging & testing concurrent code; classic puzzles corrected (even/odd, ping-pong, bounded buffer) | S | PDF Code p7–14; NEW (testing tools) |

## Part II — Engineering practice

### M7 Design principles, patterns & architecture (prereq: M1)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 7.1 | Design principles: SOLID (Martin's definitions), DRY/KISS/YAGNI, coupling & cohesion, Law of Demeter | C | PDF DP p37–42; R:patterns |
| 7.2 | Creational patterns: Singleton (every variant & how to break it), Factory Method, Abstract Factory, Builder, Prototype | C | PDF DP p1–13 |
| 7.3 | Structural patterns: Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy | C | PDF DP p13–24; R:patterns |
| 7.4 | Behavioral patterns I: Strategy, State, Template Method, Command, Chain of Responsibility | C | PDF DP p24–31, 35–37 |
| 7.5 | Behavioral patterns II: Observer, Iterator, Mediator, Memento, Visitor, Interpreter | C | PDF DP p32–35; R:patterns |
| 7.6 | Patterns in the JDK & Spring; anti-patterns & overengineering | S | R:patterns; NEW (anti-patterns) |
| 7.7 | Clean code & refactoring: code smells and the refactoring moves that fix them | C | NEW |
| 7.8 | Domain-Driven Design: ubiquitous language, bounded contexts, entities/value objects, aggregates, domain events | S | NEW |
| 7.9 | Architecture styles: layered, hexagonal (ports & adapters), clean architecture, modular monolith | S | NEW |

### M8 Testing & quality (prereq: M1, 13.1)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 8.1 | Testing strategy: test pyramid/trophy, test-double taxonomy, what to test | C | NEW |
| 8.2 | JUnit 6: lifecycle, assertions, parameterized & nested tests, tags with Surefire, extensions | C | PDF JUnit p1–3; R:spring-core-testing |
| 8.3 | Mockito 5: stubbing, verification, matchers, spies, captors, static mocks, strict stubs | C | PDF JUnit p3–8; R:spring-core-testing |
| 8.4 | Beyond unit tests: contract testing, mutation testing (PIT), ArchUnit, property-based testing | S | NEW |
| 8.5 | TDD & designing for testability | C | NEW |

(Testing Spring Boot apps moved to **14.8**, because it needs M13/M14.)

### M9 Build, delivery & runtime platform (prereq: M1) — NEW module
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 9.1 | Maven & Gradle: lifecycle, dependency management, scopes, BOMs, version conflicts | C | NEW |
| 9.2 | Git workflows & code review practice | C | NEW |
| 9.3 | Containers for Java: Docker images & layers, JVM container awareness, jlink, small runtime images | C | NEW |
| 9.4 | Kubernetes essentials for backend engineers: pods, deployments, services, config, probes, resources | C | NEW (+ R:spring-security-cloud probes) |
| 9.5 | CI/CD & release strategies: pipelines, blue/green, canary, feature flags, rollback | S | NEW |

## Part III — Data

### M10 Relational databases & SQL (prereq: none; 4.9 helps)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 10.1 | Relational model & keys (super, candidate, primary, alternate, foreign, surrogate) | C | PDF DB p1–3; R:databases |
| 10.2 | SQL essentials: joins (visualized), GROUP BY/HAVING, subqueries, CTEs | C | PDF DB p4–5; Code p33; R:databases |
| 10.3 | Advanced SQL: window functions, upserts, keyset vs offset pagination | S | R:databases; NEW (keyset) |
| 10.4 | Normalization: 1NF→BCNF→4NF/5NF, and when to denormalize | C | PDF DB p18–22 |
| 10.5 | Transactions & ACID done precisely; DELETE vs TRUNCATE vs DROP | C | PDF DB p7–9 |
| 10.6 | Isolation levels & anomalies, MVCC (PostgreSQL vs MySQL InnoDB) | C | R:databases |
| 10.7 | Locking: shared/exclusive, row/gap locks, SELECT … FOR UPDATE / SKIP LOCKED, deadlocks, optimistic vs pessimistic | S | PDF Java p52; R:databases |
| 10.8 | Indexes: B+tree, clustered vs secondary, composite/leftmost prefix, covering, hash/GIN/BRIN, when indexes hurt | C | R:databases |
| 10.9 | Query plans & tuning: EXPLAIN, join algorithms, statistics | S | R:databases |
| 10.10 | JDBC, connection pooling (HikariCP) & SQL injection | C | PDF DB p9–13; NEW (pooling) |
| 10.11 | Schema migrations & zero-downtime changes: Flyway/Liquibase, expand-and-contract | S | NEW |

### M11 Distributed data & NoSQL (prereq: M10)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 11.1 | Replication: leader-follower, multi-leader, leaderless; sync vs async; replication lag | S | R:databases |
| 11.2 | Partitioning & sharding: range/hash/list, shard keys, hotspots, consistent hashing, resharding | C | PDF DB p9–18; R:databases, R:system-design |
| 11.3 | CAP, PACELC & consistency models (linearizable → eventual) | C | PDF DB p5–7; R:databases |
| 11.4 | Storage engines: B-tree vs LSM-tree, write/read/space amplification | S | R:databases |
| 11.5 | NoSQL families: key-value, document, wide-column, search, graph, time-series; how to choose | C | NEW |
| 11.6 | Redis in depth: data types, persistence, eviction, cluster; cache, lock & rate-limit use cases | C | NEW |

### M12 Persistence with JPA, Hibernate & Spring Data (prereq: M10, 2.5, 7.3 Proxy)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 12.1 | ORM concepts: impedance mismatch; JPA vs Hibernate vs Spring Data; legacy API map (Hibernate 5→7) | C | PDF Hib p1–7; R:jpa |
| 12.2 | Entity mapping: identifiers & generation strategies, embeddables, inheritance mapping, enums & converters | C | PDF Hib p7–11; R:jpa |
| 12.3 | Persistence context & entity lifecycle: states, flush, dirty checking | C | PDF Hib p4–7, 15; R:jpa |
| 12.4 | Associations: owning side & mappedBy, cascade vs orphanRemoval, collection pitfalls | C | PDF Hib p11–15; R:jpa |
| 12.5 | Fetching & N+1: lazy vs eager, JOIN FETCH, entity graphs, batch size, DTO projections | C | R:jpa |
| 12.6 | Querying: JPQL/HQL, Criteria, native SQL, pagination pitfalls | C | PDF Hib p15–19, 22–23 |
| 12.7 | Caching: persistence context, second-level & query cache | S | PDF Hib p19–22; R:jpa |
| 12.8 | Concurrency control: @Version optimistic locking, pessimistic lock modes | C | R:jpa |
| 12.9 | Spring Data JPA: repositories, derived queries, @Query, projections, specifications, auditing | C | R:jpa |
| 12.10 | Spring transactions: @Transactional internals, propagation, isolation, rollback rules, self-invocation | C | R:jpa |
| 12.11 | ORM performance: batching, StatelessSession, open-in-view, serialization cycles | S | PDF Hib p23–25; R:jpa |

## Part IV — Spring

### M13 Spring core (prereq: M1, 2.5, 7.1, 7.3)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 13.1 | IoC & dependency injection: container, BeanFactory vs ApplicationContext, injection styles | C | PDF Spring p1–8; R:spring-core |
| 13.2 | Configuration: @Configuration/@Bean, component scan, profiles, @Conditional, properties, @ConfigurationProperties, SpEL | C | PDF Spring p11–18 |
| 13.3 | Bean scopes & lifecycle; BeanPostProcessor; circular dependencies | C | PDF Spring p9–11, 15–16 |
| 13.4 | AOP: JDK vs CGLIB proxies, advice types, pointcuts, ordering, the self-invocation trap | C | PDF Spring p21–26; R:spring-core |
| 13.5 | Events, @Async, scheduling & Spring's built-in resilience (@Retryable, @ConcurrencyLimit) | S | R:patterns, R:spring-core |

### M14 Spring Boot & web APIs (prereq: M13)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 14.1 | Spring Boot: starters, auto-configuration internals, externalized config precedence | C | PDF Spring p18–19; R:spring-core |
| 14.2 | Spring MVC request lifecycle: DispatcherServlet, handler mapping, binding, validation, exception handling | C | PDF Spring p19–21; R:spring-core |
| 14.3 | REST API design: resources, HTTP semantics, status codes, versioning, pagination, idempotency keys, ProblemDetail, OpenAPI | C | R:system-design, R:spring-core; NEW (OpenAPI) |
| 14.4 | HTTP clients: RestClient, HTTP interface clients, WebClient; timeouts & retries | C | R:spring-core, R:spring-security-cloud |
| 14.5 | Choosing a concurrency model: MVC + virtual threads vs WebFlux | S | R:spring-core, R:concurrency |
| 14.6 | Caching with Spring: @Cacheable, cache providers, Redis | C | NEW |
| 14.7 | Beyond REST: gRPC & GraphQL with Spring (brief, with trade-offs) | E | NEW |
| 14.8 | Testing Spring Boot apps: test slices, @MockitoBean, Testcontainers (moved from 8.4) | C | R:spring-core-testing |

### M15 Security (prereq: M14)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 15.1 | Security fundamentals: authn vs authz, OWASP Top 10 2025, hashing vs encryption vs signing, password storage | C | R:spring-security-cloud; NEW (crypto basics) |
| 15.2 | Spring Security architecture: filter chain, SecurityContext, request walk-through | C | R:spring-security-cloud |
| 15.3 | Authentication: UserDetailsService, PasswordEncoder, sessions vs stateless, MFA | C | R:spring-security-cloud |
| 15.4 | Authorization: request rules & method security | C | R:spring-security-cloud |
| 15.5 | OAuth2 & OIDC: roles, authorization code + PKCE, JWT validation, resource servers | C | R:spring-security-cloud |
| 15.6 | Web/API security: CSRF, CORS, security headers, secrets management, common API vulnerabilities | S | R:spring-security-cloud; NEW (secrets) |

## Part V — Distributed systems

### M16 Microservices architecture (prereq: M11, M14)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 16.1 | Monolith vs modular monolith vs microservices: real trade-offs | C | PDF DP p42–45; R:patterns |
| 16.2 | Decomposition & migration: by business capability or subdomain, Strangler Fig | C | PDF DP p45–48 |
| 16.3 | Data in microservices: database-per-service, sagas, transactional outbox, CQRS, event sourcing | C | PDF DP p48–50; R:patterns |
| 16.4 | Communication: sync vs async, API gateway & BFF, service discovery, service mesh | C | R:patterns, R:spring-security-cloud |
| 16.5 | Resilience: timeouts, retries + jitter, circuit breaker, bulkhead, rate limiter, fallbacks | C | R:patterns, R:spring-security-cloud |
| 16.6 | Spring Cloud in 2026: config, gateway, discovery, load balancer, OpenFeign → HTTP interfaces | S | R:spring-security-cloud |

### M17 Messaging & Kafka (prereq: 16.4)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 17.1 | Messaging fundamentals: queues vs pub/sub, delivery semantics, ordering, idempotent consumers, DLQs | C | PDF Java p67–68; R:kafka |
| 17.2 | Kafka architecture: topics, partitions, offsets, segments, retention, compaction, KRaft (ZooKeeper legacy) | C | PDF Kafka p1–4; R:kafka |
| 17.3 | Replication & durability: ISR, high watermark, acks × min.insync.replicas, unclean election | C | PDF Kafka p1–2; R:kafka |
| 17.4 | Producers: partitioning, batching, compression, idempotence, transactions & exactly-once | C | R:kafka |
| 17.5 | Consumers: groups, assignment & rebalancing (classic vs KIP-848), offsets, share groups | C | R:kafka |
| 17.6 | Kafka ecosystem & Spring: Streams, Connect, Schema Registry, Spring for Apache Kafka (error handling, DLT) | S | R:kafka |
| 17.7 | Choosing a broker: Kafka vs RabbitMQ vs others | S | R:kafka |

### M18 Observability & operations (prereq: M14)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 18.1 | The three signals: structured logs, metrics, traces; correlation IDs | C | R:spring-security-cloud |
| 18.2 | Spring Boot Actuator: endpoints, health groups, Kubernetes probes, securing endpoints | C | R:spring-security-cloud |
| 18.3 | Micrometer & OpenTelemetry: meters, tags & cardinality, tracing, OTLP | S | R:spring-security-cloud |
| 18.4 | SRE practice: SLI/SLO/SLA, error budgets, alerting, incident response & postmortems | S | R:system-design; NEW (incident response) |

### M19 System design (prereq: M11, M16, M17)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 19.1 | The system-design interview method & back-of-the-envelope estimation | C | R:system-design |
| 19.2 | Scaling building blocks: stateless services, load balancers (L4/L7), CDNs, autoscaling | C | R:system-design |
| 19.3 | Caching strategies: cache-aside, read/write-through, write-behind, invalidation, stampedes | C | R:system-design |
| 19.4 | Rate limiting: token bucket, leaky bucket, fixed/sliding windows; distributed limiters | C | R:system-design |
| 19.5 | Distributed systems core: clocks (Lamport/vector), consensus (Raft), leader election, distributed locks & fencing | S | R:system-design |
| 19.6 | IDs, idempotency & "exactly-once": UUIDv7, Snowflake IDs, idempotency keys, 2PC vs saga | S | R:system-design |
| 19.7 | Case study: URL shortener | C | R:system-design |
| 19.8 | Case study: distributed rate limiter / API gateway | S | R:system-design |
| 19.9 | Case study: news feed / timeline (fan-out on write vs read) | S | R:system-design |
| 19.10 | Case study: chat & notification system (WebSocket, presence, delivery) | S | R:system-design; NEW |
| 19.11 | Case study: payment system (idempotency, double-entry ledger, reconciliation) | S | NEW |

### M20 Networking appendix (prereq: none)
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 20.1 | Network basics for backend engineers: OSI vs TCP/IP, TCP vs UDP, DNS | C | PDF Java p73–76; R:system-design |
| 20.2 | HTTP/1.1 → HTTP/2 → HTTP/3 (QUIC); WebSocket, SSE, gRPC transports | C | R:system-design |
| 20.3 | TLS 1.3 (RFC 9846): handshake, certificates & chains, mTLS | C | R:system-design |

## Part VI — Career

### M21 The senior engineer's toolkit (prereq: none) — NEW module
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| 21.1 | Code review that helps: what to look for, how to comment (Google engineering practices) | C | NEW |
| 21.2 | Design docs & ADRs: writing decisions down; trade-off tables | S | NEW |
| 21.3 | Technical debt, estimation & prioritization | S | NEW |
| 21.4 | Interview strategy: coding, system design & behavioral (STAR) rounds | C | NEW |

### Elective
| ID | Lesson | Tier | Sources |
|---|---|---|---|
| E.1 | LLM-powered features in Java backends: Spring AI, RAG basics, guardrails, cost & latency | E | NEW |

---

## Reference pages (not lessons)
- **Home dashboard:** continue, progress, weak topics, bookmarks.
- **Review hub:** cross-lesson flashcards with spaced repetition, mixed quiz, timed mode.
- **Cheat sheets:** one per module, plus a printable master sheet.
- **Glossary:** every term used in inline tooltips.
- **Legacy → current map:** Hibernate 5→7, Spring 5→7, JUnit 4→6, Kafka ZooKeeper→KRaft, removed JVM flags.
- **What to study next:** curated links.
- **Sources:** per lesson plus a global list.

## Design decisions made while detailing lessons (3 Dec 2026)
1. **Tree height and diameter (4.7):** measured in edges, the common convention. A toggle shows the node count the PDF uses.
2. **4.12 Fenwick tree:** no longer requires 4.18. The `i & -i` trick is explained inline.
3. **5.8 JMH:** sample numbers come from real runs on the local JDK 17, labelled "illustrative, one machine". The installed JDK may be newer by the time of the build.
4. **Thread-pool sizing formula (6.7):** research again when the lesson is built. If no source confirms it, show it with an "unverified" badge.
5. **Code review:** 9.2 covers Git mechanics and pull-request hygiene only; 21.1 owns code review.
6. **Reactive:** 6.10 covers Reactor and backpressure basics; 14.5 covers the MVC + virtual threads vs WebFlux choice.
7. **Spring Boot testing:** moved from 8.4 to 14.8. The old 8.5 and 8.6 are now 8.4 and 8.5.
8. **Must-run demos before publishing:**
   - InnoDB Repeatable Read lost update (10.6)
   - PostgreSQL EXPLAIN output (10.9)
   - Hibernate 7 `persist(detached)` and native-SQL auto-flush (12.3)
   - the Ehcache jakarta classifier (12.7)
   - Kubernetes rollout defaults (9.4)

9. **Employee stream gallery (2.3):** the PDF leaves out the dataset its examples use. We write our own sample dataset, label it as ours, and run it so every output shown is real. None of it is presented as the PDF's.
10. **Serialization lab (1.11):** fetch the Java Object Serialization Specification during the build research.
11. **JDK version checks:** only JDK 17 is installed. Behaviour specific to 21/25 is checked against the docs, and a JDK 25 install is pending the user's decision.

## Totals
21 modules + elective, 163 lessons (counted by script):
- C: 114
- S: 47
- E: 2

43 lessons are wholly or partly tagged NEW and need just-in-time research before they are written.
