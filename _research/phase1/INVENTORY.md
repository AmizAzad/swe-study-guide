# Phase 1 — PDF inventory and concept map

Source folder: `Study_29Dec2025\` (read-only, not modified). Extracted 2 Dec 2026 using pypdf 6.19 for text and embedded images.
Per-file detail (topic index, artifacts, issues, overlaps, prerequisites, visual ideas) is in the sibling `*.md` reports.

## Inventory

| File | Pages | Images | Description |
|---|---|---|---|
| Java_29Dec25.pdf | 76 | 60 | Core Java interview notes: language basics, a large concurrency section, JVM/GC, Java 8 streams, generics, classloaders, virtual threads, Java 17, plus off-topic messaging and network protocols |
| Design_Patterns_29Dec25.pdf | 50 | 7 | 16 of the 23 GoF patterns with Java code, SOLID with violation/fix pairs, and microservice patterns (decomposition, Strangler, DB-per-service, Saga, CQRS) |
| Code_29Dec25.pdf | 35 | 1 | About 60 coding-interview programs: strings and arrays, streams, producer-consumer, even/odd threads, sorting and searching, equals/hashCode puzzles, one SQL query |
| Spring_29Dec25.pdf | 26 | 2 | Spring core: IoC/DI (mostly XML), bean lifecycle and scopes, autowiring, SpEL, stereotype/MVC/REST annotations, AOP |
| Data_Structures_29Dec25.pdf | 25 | 0 | Java collections: capacities, custom ArrayList/Vector/Stack/HashSet/HashMap, linked-list algorithms, binary tree, BST |
| Hibernate_29Dec25.pdf | 25 | 5 | Hibernate 6.4 native API: entity lifecycle, annotations, get/load, associations and cascading, HQL, caching, Criteria |
| Database_29Dec25.pdf | 22 | 16 | DBMS: keys, joins, CAP, ACID, DELETE/DROP/TRUNCATE, partitioning, sharding, normalization 1NF–4NF |
| JUnit_Mockito_29Dec25.pdf | 8 | 0 | JUnit 4/5 annotations, tags, Mockito stubbing/verify/matchers, mocks vs spies, captors, static mocking |
| Apache_Kafka_29Dec25.pdf | 4 | 2 | Kafka core concepts (topics, partitions, brokers, replication, acks, consumer groups, delivery semantics) and the role ZooKeeper had |
| **Total** | **271** | **93** | |

Extraction: every page has a text layer, so no OCR was needed. 93 images were extracted and every one was viewed. 9 were JPEG2000 and were converted to PNG first.

## Concept map (modules → sources → prerequisites)

| # | Module | Main sources | Prerequisites |
|---|---|---|---|
| M1 | Core Java language & OOP | Java p1–11, 19–22, 55–64; Code p29–35 | basic programming |
| M2 | Generics & functional Java (lambdas, streams, Optional) | Java p42–51; Code p11–19 | M1 |
| M3 | Collections & data structures | Data_Structures p1–25; Java p8, 55–64; Code (HashMap/HashSet problems) | M1, M2 (generics), equals/hashCode |
| M4 | JVM internals (memory, GC, JIT, classloaders, flags) | Java p4, 22–25, 51–55 | M1 |
| M5 | Concurrency (threads, JMM, locks, executors, CompletableFuture, virtual threads) | Java p11–19, 25–49, 64–67; Code p7–14 | M1, M3, M4 (memory model) |
| M6 | Modern Java (17 → current LTS) | Java p64–73 | M1, M2, M5 |
| M7 | Algorithms & coding problems | Code p1–35; Data_Structures p5–25 | M2, M3 |
| M8 | Design principles & GoF patterns (SOLID) | Design_Patterns p1–42 | M1 |
| M9 | Databases & SQL (keys, joins, ACID, CAP, normalization, partitioning, sharding) | Database p1–22; Code p33 | none |
| M10 | ORM: Hibernate / JPA | Hibernate p1–25 | M1, M9, M8 (Proxy) |
| M11 | Spring (IoC/DI, beans, MVC/REST, AOP) | Spring p1–26 | M1, M8 (DI/DIP, Proxy, Singleton) |
| M12 | Testing (JUnit, Mockito) | JUnit_Mockito p1–8 | M1, M11 (DI) |
| M13 | Distributed systems (microservices, messaging, Kafka) | Design_Patterns p42–50; Apache_Kafka p1–4; Java p67–68; Database p5–7, 13–18 | M9, M11 |
| — | Network protocols (off-topic) | Java p73–76 | — |

Dependency order: M1 → M2 → M3 → M4 → M5 → M6 → M7; then M8 → M9 → M10 → M11 → M12 → M13.

## Checkpoint 1 decisions (user, 2 Dec 2026)
- **Audience:** mid-level and senior software engineers. Goal: interviews and real-world mastery, with emphasis on internals, trade-offs and system design.
- **Versions:** teach current releases (verified in Phase 2) and flag the APIs in the notes as legacy.
- **Scope:** core gaps plus major new areas.
- **Data structures:** must cover all tree and graph types.
- **Network protocols:** a short appendix lesson.

Concept map after these decisions:
- **M3b Trees & Graphs** (new). Trees: binary, BST, AVL, red-black, B/B+ tree, heap, trie, segment tree, Fenwick, N-ary. Graphs: representations, BFS/DFS, topological sort, union-find, shortest paths, MST, SCC. Prerequisites: M3, recursion.
- **M9** gains isolation levels, anomalies, indexes, query plans and GROUP BY.
- **M10** gains Spring Data JPA, `@Transactional`, N+1, fetching and optimistic locking.
- **M11** gains Boot auto-config, RestClient and Spring testing.
- **M14 Spring Security** (new). Prerequisites: M11.
- **M15 Spring Cloud, Actuator & observability** (new). Prerequisites: M11, M13.
- **M16 System design** (new): scalability, caching, load balancing, consistency, consensus, rate limiting. Prerequisites: M9, M13.
- **M17 Networking appendix** (HTTP, TCP, TLS). No prerequisites.

## Cross-cutting findings
- No line of text is duplicated across files. Within files there are minor repeats (Java p18/p35 deadlock, Spring p4/p8, Hibernate p18/19).
- Contradictions between files: shallow/deep copy (Design_Patterns p13 vs Java p56–58). Inside single files: Strategy vs State (DP p24 vs p26), Saga "ACID" (DP p49), monolith prose vs its own table (DP p42–44), Hibernate owning side and the removed state, Kafka controller vs ZooKeeper election.
- Outdated material: Hibernate `save`/`update` and legacy Criteria (removed); Kafka ZooKeeper (removed in 4.0); Java stops at 17 and still teaches `finalize`, CMS and PermSize; Spring lists removed modules and the `globalSession` scope; JUnit has no JUnit 6 and shows the old `mockito-inline` setup.
- Code bugs: many, several confirmed by running them on JDK 17.0.18 (see Code.md and the `verify_code` notes). The page will correct them and reuse them as "Common mistakes".
- Images: many are screenshots of video lectures or third-party/copyrighted diagrams (Moffatt join chart, Spring 3 module diagram). Plan: redraw as SVG; don't embed.
- Privacy: Java p48 shows the author's local Windows path. The page must not reproduce it.
- Content to replace: the Prototype sample data (DP p12) uses Nazi leaders' names.
