# Notes — group g16a (lessons 16.1, 16.2, 16.4)

Written 2026-12-26. Lesson files: PROJECT/content/lessons/m16/16.1.js, 16.2.js, 16.4.js. Glossary: PROJECT/_research/phase4/glossary-g16a.json (21 keys). Verification programs: SCRATCH/verify/g16a/.
Containers started: none. Apps or ports started: none (the Spring Modulith runs are unit tests with no web server). No processes left running.

## 16.1 Monolith vs modular monolith vs microservices

Widgets: W5 calc "Scaling calculator" (replaces the spec's bespoke W3 scaling sim, as the brief asked), W7 decision "Monolith, modular monolith or microservices?".

### Sources added (retrieved 2026-12-26)
- microservices.io, Monolithic Architecture (scales horizontally; cannot scale/secure subdomains independently; modular-monolith advice): https://microservices.io/patterns/monolithic.html
- microservices.io, Microservice Architecture (definition; dark energy / dark matter forces): https://microservices.io/patterns/microservices.html
- Fowler, MicroservicePremium (2015-05-13): https://martinfowler.com/bliki/MicroservicePremium.html
- Conway's Law (Datamation, April 1968): https://www.melconway.com/Home/Conways_Law.html
- Spring Modulith 2.2.0 reference, Fundamentals / Verification / Events: https://docs.spring.io/spring-modulith/reference/fundamentals.html , https://docs.spring.io/spring-modulith/reference/verification.html , https://docs.spring.io/spring-modulith/reference/events.html
- Maven Central metadata for spring-modulith-bom (latest 2.2.0, lastUpdated 2026-11-19): https://repo1.maven.org/maven2/org/springframework/modulith/spring-modulith-bom/maven-metadata.xml
- Phase-2 sources reused (retrieved 2026-12-02): Fowler MonolithFirst, Microservice Trade-Offs, Lewis & Fowler Microservices (2014), Dean LADIS 2009 latency table.

### Verification runs
- SCRATCH/verify/g16a (Spring Boot 4.2.0 parent, spring-modulith-bom 2.2.0, ArchUnit 1.5.1 resolved, Temurin 25.0.5.1): modules order / payment / inventory (inventory.internal.StockTable). `ApplicationModules.verify()` passed: "Tests run: 1, Failures: 0, Errors: 0". Module listing printed (e.g. "# Inventory … + ….InventoryService, o ….internal.StockTable").
- SCRATCH/verify/g16a/16.1-violation: OrderService injects inventory.internal.StockTable; PaymentService injects OrderService while order.Checkout injects PaymentService. javac compiled it; verify() threw org.springframework.modulith.core.Violations with: "Cycle detected: Slice inventory -> Slice order -> Slice inventory" (inventory depends on order via the OrderPlaced event type), "Cycle detected: Slice order -> Slice payment -> Slice order", and "Module 'order' depends on non-exposed type shop.inventory.internal.StockTable within module 'inventory'!" (4 occurrences). Log: mvn-violation.log.
- Node: 0.999^4 = 0.996006 (99.60%); downtime per 30 days 43.2 min (99.9%) vs 172.5 min (4 in series).

### Not executed here
- `@ApplicationModuleListener`, the Event Publication Registry and `@Externalized` are taught from the 2.2.0 docs (our run used a synchronous `@EventListener`).

### Uncertain / illustrative
- All memory and throughput numbers in the worked example and calculator (1,000 req/s per instance, 2 GB vs 0.5 GB, min 2 instances) are illustrative assumptions, labelled as such (spec marked them DERIVED).
- "Inverse Conway manoeuvre" described as a practitioner term without a fetched primary source.
- Spring Boot 4.2.0 GA status: phase 2 E1 left it unconfirmed; it resolved from Maven Central and ran.

### Fetch failures
- None for 16.1.

## 16.2 Decomposition & migration (business capability, subdomain, Strangler Fig)

File: PROJECT/content/lessons/m16/16.2.js. Widget: W1 stepper "Strangler timeline" (8 frames, SVG built by a helper in the lesson file; viewBox 640x330, width 100%).

### Sources added (fetched this session, retrieved 2026-12-26)
- microservices.io, Decompose by business capability: https://microservices.io/patterns/decomposition/decompose-by-business-capability.html
- microservices.io, Decompose by subdomain: https://microservices.io/patterns/decomposition/decompose-by-subdomain.html
- Fowler, Strangler Fig (updated 2024-08-22): https://martinfowler.com/bliki/StranglerFigApplication.html
- Azure Architecture Center, Strangler Fig (page updated 2026-11-24; DB strangling: ETL + CDC, validate, cut over, rollback until legacy objects removed): https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig
- Azure Architecture Center, Anti-corruption Layer (updated 2026-11-24): https://learn.microsoft.com/en-us/azure/architecture/patterns/anti-corruption-layer
- Spring Cloud Gateway 5.1.1 reference, Weight route predicate (property prefix spring.cloud.gateway.server.webflux.routes; split "~80/20" for 8:2): https://docs.spring.io/spring-cloud-gateway/reference/spring-cloud-gateway-server-webflux/request-predicates-factories.html
- Debezium 3.8 architecture (connectors read DB change logs; Kafka Connect / Debezium Server / embedded engine): https://debezium.io/documentation/reference/stable/architecture.html
- Phase-2 sources reused (retrieved 2026-12-02): Fowler MonolithFirst; Spring Cloud 2020.0 release notes; Spring Cloud Greenwich.RC1 blog (Zuul 1 maintenance mode Dec 2018, removed 2020.0).

### Verification runs
- SCRATCH/verify/g16a/16.2/check.js (Node 22): scoring totals Payments 16, Catalog 12, Orders 10, Notifications 10; exercise Search 13, Booking 9, Pricing 12, Loyalty 8; weight shares 1:9 -> 10%, 1:1 -> 50%. Output in check.out.
- No Java behaviour claimed; gateway YAML adapted from the 5.1.1 docs, labelled "not executed here".
- validate-lessons (with glossary-g16a.json): 1/1 valid. e2e lessons.test.js 16.2: 9/9 passed.

### Uncertain / illustrative
- Scores and the four-week timeline are illustrative (labelled in the lesson).
- "Isolating card handling can shrink PCI DSS scope" wrapped in span.uncertain (no PCI SSC source fetched).
- Origin of "Transform / Co-exist / Eliminate" marked uncertain (phase 2 E11).
- Rollback cost after cut-over ("copy changes back first") is my reading of Azure's "rollback possible at the start of phase 3 while tables and sync exist".
- Date of Fowler's original "Strangler Application" post not stated (not confirmed in the fetch).

### Fetch failures
- None. (Kubernetes Service page truncation is a 16.4 matter, not used here.)

### Glossary
- No new keys. Used: business-capability, subdomain, strangler-fig, anti-corruption-layer, change-data-capture, transitional-architecture, conways-law (glossary-g16a.json) and existing coupling, seam, facade-pattern.
- Note: existing `seam` def is Feathers' code-level seam; the lesson uses it in Fowler's broader migration sense, which is compatible.

## 16.4 Communication: sync vs async, gateway & BFF, discovery, mesh

File: `content/lessons/m16/16.4.js`. Widgets: W5 calc "Chain availability and retry amplification" (section `mesh`), W7 decision "Sync or async? Gateway, BFF or mesh?" (section `choose`).

### Sources added (fetched this session, retrieved 2026-12-26)
- microservices.io API Gateway / BFF — https://microservices.io/patterns/apigateway.html
- Sam Newman, Backends For Frontends — https://samnewman.io/patterns/architectural/bff/
- microservices.io Client-side discovery — https://microservices.io/patterns/client-side-discovery.html
- microservices.io Server-side discovery — https://microservices.io/patterns/server-side-discovery.html
- microservices.io Microservice Architecture (dark energy/matter, runtime coupling) — https://microservices.io/patterns/microservices.html
- Kubernetes Service concept — https://kubernetes.io/docs/concepts/services-networking/service/ (first 100k chars read; DNS/headless taken from the DNS page below)
- Kubernetes DNS for Services and Pods — https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
- Istio ambient overview (site shows 1.32.2 current) — https://istio.io/latest/docs/ambient/overview/
- Istio blog, ambient GA in 1.24 (2024-11-07; sidecars "first-class"; savings "can exceed 90%") — https://istio.io/latest/blog/2024/ambient-reaches-ga/
- Azure Sidecar pattern (updated 2026-11-24; native K8s sidecars start before / stop after main container; not for small apps, chatty IPC, independent scaling, sidecar-less mesh) — https://learn.microsoft.com/en-us/azure/architecture/patterns/sidecar
- Spring Cloud Commons 5.1.1 LoadBalancer (RoundRobin default, cache TTL 35 s) — https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/loadbalancer.html
- RFC 9110 §15.3.3 202 Accepted (read from rfc9110.txt) — https://www.rfc-editor.org/rfc/rfc9110.html

Phase-2 sources reused (retrieved 2026-12-02): Spring Cloud 2020.0 release notes; Spring Cloud Netflix 5.1.0 reference; Amazon Builders' Library "Timeouts, retries, and backoff with jitter" and "Avoiding insurmountable queue backlogs".

### Verification runs (Temurin 25.0.5.1, 2026-12-26; programs in SCRATCH/verify/g16a/16.4/)
- `RetryLayers.java`: payments always fails, nested try loops per layer. Output: 1 layer × 3 tries → 3; 3 × 3 → 27; 3 layers × 4 tries → 64; 5 × 3 → 243.
- `SyncVsAsync.java`: sleeps 20+30+40 ms as downstream calls. Output (3 rounds): sync caller 91–92 ms; async caller 0 ms; completion 92–98 ms.
- Node 22: 0.999^3 = 99.700%, 0.999^4 = 99.601%, 0.999^6 = 99.401%; downtime per 30 days 43.2 min (99.9%) vs 172.5 min (four in chain). Exercise e2: 0.9995×0.999^3 = 99.650%, 0.9995×0.999^2 = 99.750%, difference 43.1 min/30 days.
- No Spring app was started; no containers; no ports used.

### Decisions / corrections vs spec
- Spec said "≈ 99.7%" for checkout→pricing→inventory→payments; that is 3 services. The lesson counts all 4 (caller included) → 99.6%, and explains the 99.7% figure.
- Spec's "p50 latencies add up" changed to mean latencies (illustrative); lesson states percentiles do not add.
- Retries: "3 tries" (=1+2 retries) → 27; "3 retries" (4 tries) → 64, both run.

### Uncertain / judgement items
- "Spring Cloud Kubernetes DiscoveryClient is optional; plain Service DNS is often enough" is phrased as a judgement (phase 2 marks it HYPO).
- gRPC at east-west / JSON at edge described as "a common split" (no source; pointer to 20.2).
- Decision-tree results are recommendations (REC) built from the cited pattern pages, not quotations.
- Kubernetes version that made native sidecars stable is not stated (not verified).

### Fetch failures
- https://www.rfc-editor.org/rfc/rfc9110.html#name-202-accepted — WebFetch returned only the first 100k characters (section not reached). Recovered with `curl` of https://www.rfc-editor.org/rfc/rfc9110.txt and read §15.3.3 directly.
- Kubernetes Service page: truncated at 100k of 144k characters (not re-fetched; the DNS page covered DNS/headless facts).

### New glossary keys
None (used only keys in glossary-g16a.json and existing glossary.js).

## Open questions
- Possible glossary overlap with g16b (16.3/16.5) on keys such as `eventual-consistency`; merge-glossary keeps the first definition and unions lessons, so no conflict, but the wording may need one pass.
- 16.1 spec asked for a bespoke W3 scaling sim; replaced by the W5 calc per the brief. The phase-1 V19 "myth/nuance toggles" are covered by the myths table instead.
