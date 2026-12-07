# Phase 2 research: SOLID, GoF design patterns, microservice architecture patterns

Input: `phase1/Design_Patterns.md` (Design_Patterns_29Dec25.pdf, 50 pages). Retrieval date for every source: **2026-12-02**.
Audience: mid-level and senior Java backend engineers. Teach current versions; anything superseded is marked **legacy**.

Tags: FACT = confirmed in a cited source; OBS = observed by my own experiment (javac/java 17.0.18, run 2026-12-02, source [74]); ASSUME = not verified; HYPO = my judgement; REC = recommendation for the page.
Citation `[72*]` = GoF book (Gamma et al. 1994). The book itself was **not fetched**. Wording is paraphrased from my knowledge of it and, where marked, corroborated by [66]–[71]. Treat `[72*]`-only claims as "standard, but not re-verified this phase".

---

## A. Time-sensitive facts

| Fact | Current value (as of 2026-12-02) | Source # | Retrieved |
|---|---|---|---|
| Latest Java GA release | JDK 27, GA 15 Sep 2026. Non-LTS; Oracle support until JDK 28 (expected Mar 2027). G1 is now the default GC everywhere. | [29] | 2026-12-02 |
| Latest Java LTS | JDK 25 (Sep 2025). ASSUME: from my knowledge; the SE 25 API docs I used exist [8], but no page I fetched states "LTS". | [8] | 2026-12-02 |
| `java.util.Observable` / `Observer` | `@Deprecated(since="9")`, **not** `forRemoval`. The javadoc points to `java.beans` (PropertyChangeSupport), `java.util.concurrent` structures and `Flow`. → **legacy** | [8], [74] | 2026-12-02 |
| `java.util.concurrent.Flow` (reactive streams) | Since Java 9. Publisher / Subscriber / Subscription / Processor, with back-pressure through `request(n)`. | [17] | 2026-12-02 |
| Pattern matching for `switch` + sealed exhaustiveness | Final in Java 21 (JEP 441; the Java 21 guide links it). This is the modern alternative to many Visitor and State uses. | [18] | 2026-12-02 |
| Deserialization filters | JEP 290 (JDK 9, JVM-wide filter); JEP 415 (JDK 17, context-specific filter factory). Filtering is **off by default**. | [19], [20] | 2026-12-02 |
| Servlet API namespace | `jakarta.servlet.*` (Jakarta Servlet 6.1). `javax.servlet.*` is **legacy** (before Jakarta EE 9); Spring 6+/Boot 3+ require `jakarta`. | [21], [78] | 2026-12-02 |
| Spring Framework current stable | 7.1.0 per the reference docs version picker (7.0.11 also listed). | [24] | 2026-12-02 |
| Spring core resilience | Since Spring Framework 7.0: `@Retryable` (maxRetries, delay, jitter, multiplier, maxDelay), `@ConcurrencyLimit`, `@EnableResilientMethods`, `RetryTemplate`/`RetryPolicy`. No circuit breaker in core. | [24] | 2026-12-02 |
| Spring Retry project | Reported to be in maintenance mode, superseded by core retry (search-result summary of a spring.io blog post, 2025-09-09). | [24b] | 2026-12-02 |
| Spring Boot | 4.0 GA Nov 2025; 4.1.0 GA 10 Jun 2026; 4.1.1 on 20 Aug 2026; 4.2.0-M1 Aug, M2 Sep, RC1 ~Oct 2026. **4.2.0 GA not confirmed** (see E). | [27] | 2026-12-02 |
| Spring Cloud release train | 2025.1 "Oakwood" (GA Nov 2025, based on Boot 4 / Framework 7); latest service release found 2025.1.3 (20 Aug 2026). Spring Cloud Circuit Breaker is on 5.0.x. | [28] | 2026-12-02 |
| Spring Modulith | 2.2.0 (reference docs). Its Event Publication Registry gives outbox-like guarantees; 2.1 added delegation to Namastack Outbox and JobRunr. | [26] | 2026-12-02 |
| `JdbcClient` | Since Spring 6.1: a fluent facade over JdbcTemplate and NamedParameterJdbcTemplate. | [23] | 2026-12-02 |
| Spring AOP `@Proxyable` | Since 7.0: choose INTERFACES or TARGET_CLASS proxying per bean. | [22] | 2026-12-02 |
| Netflix Hystrix | Maintenance mode; final release 1.5.18. README recommends resilience4j. → **legacy** | [30] | 2026-12-02 |
| Resilience4j latest | 2.4.0 (15 Mar 2026) per mvnrepository search results. Not confirmed on GitHub (see E). | [31] | 2026-12-02 |
| Istio sidecar-less "ambient" mode | GA since Istio 1.24 (Nov 2024). Sidecar mode remains supported. Latest line found: 1.31.x (date unconfirmed). | [32], [33] | 2026-12-02 |
| Kubernetes native sidecar containers | Start before and stop after the main container (cited by Azure Sidecar page, updated 2026-02-17). | [60] | 2026-12-02 |
| Azure Architecture Center pages used | Saga (ms.date 2025-02-25), Strangler Fig (2026-05-29), Circuit Breaker (2025-02-05), Bulkhead (2026-03-19), Retry (2024-07-18), Sidecar (2026-02-17), Pub/Sub (2026-03-04) | [55]–[61] | 2026-12-02 |

---

## B. PDF claim verification table

Verdicts: **correct**, **wrong**, **outdated**, **partly**. Q-numbers refer to the Phase 1 report. Rows 46 onwards are PDF claims that Phase 1 did not flag but that I checked.

| # | PDF file:page | PDF says (short) | Sources say | Verdict | Trusted source & why |
|---|---|---|---|---|---|
| Q1 | Design_Patterns:2–3 | `static getResource(){ synchronized(this){…} }` | javac 17 error: "non-static variable this cannot be referenced from a static context". Use `synchronized (Resource.class)`. | **wrong** | [74] own compile: direct evidence |
| Q2 | :2 | The 3 steps of `new` "can occur in any order" | The real hazard is that **another thread** can see the reference written before the object's field writes are visible, so it sees default field values. | **partly** | [11] DCL Declaration (Pugh, Bloch, Lea et al.), the canonical analysis |
| Q3 | :2 | `volatile` "tells the JVM not to reorder" | Fix works only under the JDK 5+ memory model; volatile write/read ordering prevents the problem; broken on JDK 4 and earlier. | **partly** | [11] |
| Q4 | :3 | `class enum Resource { INSTANCE; }` | javac: "'enum' is a keyword…". Must be `enum Resource`. | **wrong** | [74] |
| Q5 | :3 | Enum gives safe and lazy init; reflection/serialization protection not mentioned | JLS §8.9 forbids reflective instantiation of enums, makes `clone` final, and makes deserialization never create duplicates. Experiment: `IllegalArgumentException: Cannot reflectively create enum objects`; the deserialized enum is the same instance. Laziness happens only at class initialization. | **partly** | [10] JLS (normative) + [74] |
| Q6 | :4 | `hashCode … 9876543210` | `hashCode()` returns `int`; the maximum is 2,147,483,647. Impossible output. | **wrong** | [14] Integer API (int range) |
| Q7 | :4 | `ReflectionSingleton.instanceOne…` | Undefined class and unhandled checked exceptions (from Phase 1 reading; I did not compile the PDF code). | **wrong** | Phase 1 reading (OBS) |
| Q8 | :4 | "only break the singleton when necessary" | The useful lesson is defence: a constructor guard that throws on a second instance, or an enum. Experiment: reflection creates a 2nd instance of a private-constructor singleton. | **partly** | [74], [10] |
| Q9 | :4–5 | Serialization risks = versioning, interception | Modern guidance: filter deserialization (JEP 290/415, `jdk.serialFilter`, `ObjectInputFilter`). Untrusted deserialization is a known attack class. | **outdated** | [19] Oracle filters guide, [20] JEPs |
| Q10 | :5 | Distributed systems "need" a Serializable singleton | No source supports this. Inter-service payloads use JSON/Protobuf; a singleton's identity cannot cross JVMs anyway. | **wrong** | HYPO + [19] |
| Q11 | :6 | readResolve must be `protected Object readResolve()` | Spec: `ANY-ACCESS-MODIFIER Object readResolve() throws ObjectStreamException`. Experiment: a **private** readResolve preserved identity. | **wrong** | [9] Serialization spec §3.7 + [74] |
| Q12 | :6 | readResolve "invoked by the JVM itself" | It is called by `ObjectInputStream` when it is about to return the object. Enums skip readResolve and are resolved via `Enum.valueOf`. | **partly** | [9] |
| Q13 | :6 | Factory = return a subclass based on input | That is a **simple factory**. GoF Factory Method: subclasses override a creation method to decide the class. A static creation method cannot be Factory Method because statics cannot be overridden. | **wrong** (mislabelled) | [66] (secondary), [71], [72*] |
| Q14 | :7–10 | Abstract Factory = "factory of factories" | Intent: create **families of related objects** without naming concrete classes, often built from factory methods. The PDF example makes one product hierarchy per factory and downcasts. | **partly** | [67], [72*] |
| Q15 | :10 | Builder "introduced to solve problems of Factory" | GoF Builder: separate construction from representation so one process builds different representations (Director). The PDF shows Bloch's fluent builder (telescoping constructors). | **partly** | [71] (GoF intent text), [73] (book, not fetched) |
| Q16 | :13 | `Player dup = og; // Shallow copy` | That is aliasing. Experiment: alias == original; `super.clone()` gives a **new** object that **shares** the nested list (shallow). The `Object.clone` javadoc says shallow, not deep. | **wrong** | [13] + [74] |
| Q17 | :12 | Prototype "uses java cloning" | Cloning is one option. Convention: obtain the copy from `super.clone()`, and the class must implement `Cloneable`. Copy constructors/factories are the common alternative (Bloch; not fetched). | **partly** | [13], [73] |
| Q18 | :18 | Inheritance **or composition** is compile-time, so behaviour cannot be added at runtime | Decorator's intent is to attach responsibilities **dynamically**, by wrapping objects (composition) at runtime. Only inheritance is fixed at compile time. | **wrong** | [72*]; `java.io` wrapping (HYPO-free: standard) |
| Q19 | :24–25 | Strategy is passed as an argument; the context stores no field | The GoF Context keeps a Strategy reference, and so does the PDF's own `PaymentContext`. Real difference: states know each other and trigger transitions; strategies almost never know each other. | **wrong** | [68], [71], [72*] |
| Q20 | :28 | State "follows OCP" when adding states | Adding a state usually edits the transitions in existing states. | **partly** | [68] (states know each other) |
| Q21 | :29–31 | Definition: the first capable handler handles it and the others do nothing. Code: always forwards. | GoF CoR passes the request along until an object handles it. The Jakarta `Filter` may **not** call `chain.doFilter` and so block the request. The PDF's code is the "everyone gets a look" variant. | **partly** (definition right, code mismatched) | [21] official API, [72*] |
| Q22 | :29 | try/catch is the CoR analogy | Loose: catch selection is type matching by the JVM. Better: `jakarta.servlet.FilterChain`, Spring Security filter chain. | **partly** | [21] |
| Q23 | :32 | `Observable`/`Observer` "not widely used" | Deprecated since Java 9 (javac 17 warns). | **outdated** → **legacy** | [8] + [74] |
| Q24 | :32 | Observer "also called publish-subscribe" | Pub/sub uses an intermediary broker; senders do not know their consumers. Classic Observer: the subject holds observer references directly. | **partly** | [61] Azure Pub/Sub |
| Q25 | :32 | `javax.servlet.http.*Listener` | Now `jakarta.servlet.*` (Jakarta EE 9+; Spring Boot 3+). | **outdated** | [21], [78] |
| Q26 | :35 | `next()` returns `null` at the end | Contract: throw `NoSuchElementException`; `remove()` default throws `UnsupportedOperationException`. | **wrong** | [12] |
| Q27 | :37 | SRP = "a class should do only one thing" | Martin: a module should have one reason to change. Reasons to change = **people/actors**. "Gather together the things that change for the same reasons." | **wrong** | [1], [3] (author's own words) |
| Q28 | :39 | LSP "extends OCP" | Martin (1996) treats LSP as enabling OCP and DIP as a generalisation of OCP + LSP; his 2020 restatement frames LSP as subtyping (an implementation must not confuse users of the interface). The framing has a basis but is imprecise. | **partly** | [4], [3] |
| Q29 | :42 | "many businesses still need to start using monolithic architecture" (garbled) | The probable intent ("start with a monolith") is supported: most successful microservice systems started as monoliths. | **partly** | [51] Fowler MonolithFirst |
| Q30 | :43 | Monolith is hard to scale: only vertical scaling | microservices.io: run multiple monolith instances behind a load balancer. The real limit: subdomains cannot be scaled or segregated independently. | **wrong** | [43] |
| Q31 | :43 | Horizontal scaling is cheaper and expands "endlessly" | Distribution brings latency, failure, eventual consistency and operational cost; retries can amplify load (3^5 = 243×). | **wrong** | [53], [62] |
| Q32 | :43 | Monolith con: single point of failure | Replicas are possible [43]; the true risk is that a fault in one module takes down the whole process (no isolation between subdomains). | **partly** | [43] |
| Q33 | :42–44 | Prose: monolith faster to build/test. Table: monolith slower, harder to test. | Sources side with the prose for early-stage and small systems (simpler, local ACID calls) and with the table for large codebases (slow pipeline, coordination). | **partly** (internal contradiction) | [43], [51] |
| Q34 | :44 | Microservices "allow CI/CD" (implies monoliths don't) | A monolith has a deployment pipeline (it can be slow). Independent deployment is the microservice benefit. | **partly** | [43], [53] |
| Q35 | :45 | SOA = "tiny business units"; SOA is a design pattern; microservices implement SOA | Lewis & Fowler: microservices reject ESB-centric "smart pipes" and centralised governance. Some call them "service orientation done right", but SOA "means too many different things". SOA services are typically coarse-grained (HYPO, common usage). | **wrong** | [52] |
| Q36 | :45 (fig) | Bulkhead and Sidecar are "Decomposition" patterns | Azure: Bulkhead = failure isolation / resiliency (also "cell-based architecture"); Sidecar = deployment of peripheral tasks beside the app. | **wrong** | [58], [60] |
| Q37 | :48–49 | Shared DB benefits: isolation, scalability, reduced coupling | microservices.io: benefits = familiar ACID, one DB to run. Drawbacks = development-time coupling, runtime coupling (locks), one DB may not fit all needs. | **wrong** | [41] |
| Q38 | :49 | "Maintains ACIDITY and ATOMICITY. Each DB should have a replica" | Atomicity is part of ACID. Replicas are a general HA concern, not part of this pattern. | **partly** | HYPO |
| Q39 | :49 | Saga achieves ACID across services | A saga is a sequence of local transactions plus compensations. **No isolation**; anomalies are possible (lost updates, dirty reads, fuzzy reads), so countermeasures are needed. Eventual consistency. | **wrong** | [34], [55] |
| Q40 | :49 | Orchestration "introduces a single point of failure" | Azure lists "introduces a point of failure". Durable orchestrators (e.g. Temporal) persist an event history and recreate state after a crash. Qualify the claim. | **partly** | [55], [64] |
| Q41 | :49 | Each local transaction publishes an event that triggers the next step | True for choreography. In orchestration the orchestrator sends **commands** and receives replies. | **partly** | [34] |
| Q42 | :50 | CQRS "uses separate read and write databases" | Fowler: separate **models**; a shared DB is allowed. microservices.io (microservice context): a view DB updated from events, eventually consistent. | **partly** | [48] (defines CQRS), [37] |
| Q43 | :49 | Cross-service join "is overcome using CQRS" | Two standard answers: API Composition (in-memory join, which can be inefficient) and CQRS views. | **partly** | [40], [47] |
| Q44 | :21–22 | Protection proxy with hard-coded creds and an `rm` deny-list | Valid Proxy structure, but it teaches insecure practice (hard-coded secrets, bypassable deny-list). | **partly** | HYPO (security judgement) |
| Q45 | :47 | Subdomain decomposition: failures "will not affect the rest" | Design for failure: synchronous chains multiply downtime; circuit breakers and bulkheads exist because cascades happen. | **wrong** | [52], [57], [58] |
| 46 | :2–3 | DCL **with** `volatile` is correct | Correct on JDK 5+. | **correct** | [11] |
| 47 | :3 | Bill Pugh holder: lazy and thread-safe | A static field in a separate holder class is initialised on first use, and all initialisation writes are visible. | **correct** | [11] |
| 48 | :6 | `readResolve` fixes the serialization duplicate | Correct; experiment confirms identity is preserved. (The access-modifier rule is wrong, Q11.) | **correct** | [9], [74] |
| 49 | :21 | Decorator in `java.io` streams | Standard example (`new BufferedInputStream(new FileInputStream(..))`). | **correct** | [72*], [69] |
| 50 | :24 | Strategy = `Collections.sort(list, Comparator)` | A Comparator is an interchangeable algorithm object (the course notes give the Strategy intent: family of algorithms, interchangeable). | **correct** | [71] |
| 51 | :16 | Bridge: N×M subclasses → N+M classes | Standard combinatorial argument. | **correct** | [72*] |
| 52 | :39 | LSP formal Liskov–Wing Φ statement | Matches the standard 1994 formulation (paper not fetched). | **correct** | [77] (not fetched; see E) |
| 53 | :41–42 | DIP shown by constructor-injecting a `Database` interface | Martin's DIP: (A) high-level modules should not depend on low-level modules; both depend on abstractions. (B) Abstractions should not depend on details. Injection is a *technique* that provides the implementation. Also, the abstraction belongs to the high-level policy layer. | **partly** | [4] original paper, [5], [6] |
| 54 | :38 | OCP: open for extension, closed for modification | Meyer 1988; Martin: extend behaviour without modifying the system (plugin architectures). | **correct** | [2] |
| 55 | :45 | "Microservice is a form of SOA" | Debated: similar ideals, but explicitly distanced from ESB/central governance. | **partly** | [52] |
| 56 | :46 | "Decompose by transaction" is a standard pattern | Not in the microservices.io catalogue (only business capability and subdomain). It appears in third-party taxonomy articles. | **partly** (non-canonical) | [38], [39] |
| 57 | :48 | DB-per-service variants: private tables / schema / server per service | Exactly microservices.io's three options; schema-per-service is popular; enforce with DB user grants. | **correct** | [40] |
| 58 | :49 | Shared DB is an anti-pattern | microservices.io lists it as a pattern with heavy drawbacks; Azure Strangler Fig uses the shared legacy DB **transitionally**. "Usually avoid" is more accurate than "anti-pattern". | **partly** | [41], [56] |
| 59 | :49 | Choreography = events, no coordinator; orchestration = central coordinator | Matches. | **correct** | [34], [55] |
| 60 | :50 | CQRS: command model/storage, query model/storage, "sync" | Matches the microservices-context description (with the Q42 caveat). | **correct** | [37] |
| 61 | :47–48 | Strangler: name origin; Transform → Co-exist → Eliminate | Origin (strangler fig, Queensland, Fowler) matches. Azure describes 4 phases around a **façade/proxy**; Fowler lists 4 activities. The T/C/E wording is not in either. | **partly** | [50], [56] |
| 62 | :42–43 | Monolith: simpler to develop, test and deploy early | Local calls, ACID, easier troubleshooting. | **correct** | [43], [51] |
| 63 | :34 | Iterator intent: sequential access without exposing the representation | Matches the GoF intent text in the course notes. | **correct** | [71] |
| 64 | :35–36 | Command roles: Command, ConcreteCommand, Invoker, Receiver | Matches; intent: encapsulate a request as an object (parameterize, queue, log, undo). | **correct** | [71] |

**Verdict counts (64 rows):** wrong 19 · outdated 3 · partly 28 · correct 14.
Q46 and Q47 (sample data with offensive or personal names) are content issues, not technical claims, so they have no verdict. REC: replace the names.

---

## C. Gap content per subtopic

### C1. SOLID, done right

**Key facts**
- **SRP**: Martin's wording is that a module should have one, and only one, reason to change. The "reasons" are the people (actors) who request changes. His example: an `Employee` with `calculatePay` (CFO), `reportHours` (COO) and `save` (CTO) mixes three actors [1]. 2020 restatement: gather together things that change for the same reasons, and separate things that change for different reasons [3]. "Do one thing" is advice for *functions*, not SRP (HYPO; Martin's SRP posts never define SRP that way [1]).
- **OCP**: from Bertrand Meyer (1988). Martin restates it as "extend the behavior of a system without having to modify that system", achieved through plugin architectures and dependency inversion at boundaries [2].
- **LSP**: Martin 2020: a program that uses an interface must not be confused by an implementation of that interface. It is about **subtyping**, not just inheritance; violations breed `if`/`switch` type checks [3]. The formal Liskov–Wing property statement (1994) is in the PDF [77].
- **ISP**: keep interfaces small so that clients do not depend on things they don't use. In compiled languages, a change to an unused method can still force a client to recompile and redeploy [3].
- **DIP** (C++ Report 1996): (A) high-level modules should not depend on low-level modules; both should depend on abstractions. (B) Abstractions should not depend on details; details should depend on abstractions [4]. "Inversion" because structured design typically made high-level policy depend on low-level detail. In the Copy example, `Copy` depends on abstract `Reader`/`Writer`, and the keyboard reader and printer writer depend on the same abstractions [4]. The higher layer *owns* the abstraction [5].
- **DIP vs DI vs IoC**
  - **IoC**: a framework calls your code ("Hollywood principle"); it is what distinguishes a framework from a library. Template Method is a simple form of IoC [7].
  - **DI**: Fowler coined the name in 2004 because "IoC" was too generic. Forms: constructor, setter and interface injection. The alternative is Service Locator. Key principle: separate configuration from use [6].
  - **DIP**: a design *principle* about the direction of source-code dependencies. DI, Service Locator or plugins are techniques that supply the implementation at run time [5].

**Structure**: draw a dependency arrow diagram. Before: `OrderService → MySqlOrderRepository`. After: `OrderService → OrderRepository (interface, owned by the domain package) ← JpaOrderRepository`.
**Trade-offs**: every abstraction costs indirection. Apply DIP at volatile or architectural boundaries (DB, messaging, external APIs), not to every class (HYPO, consistent with [3]: "depend in the direction of abstraction" across boundaries).
**Worked example idea**: a payment module. SRP: split `PaymentService` by actor (risk team vs finance reporting). OCP and DIP: a `PaymentGateway` port with Stripe and Razorpay adapters as plugins. ISP: split `Refundable` from `Chargeable`. LSP: a `GiftCardGateway` that throws on `refund()` breaks callers.
**Common mistakes**: "SRP = one method per class"; claiming that using Spring DI means DIP holds even when the interface lives in the infrastructure package; Rectangle/Square-style subtypes that strengthen preconditions.
**Senior interview angles**: "Is DI the same as DIP?" (no; explain the three terms). "Where should the repository interface live?" (with the domain/policy). "Show an LSP violation in the JDK" (e.g. unmodifiable `List` views throw `UnsupportedOperationException` from `add`; discuss optional operations). "Does SRP apply to microservices?" (Martin: yes, a service can still mix reasons to change [3]).
**Interactive visual**: SOLID violation spotter (Phase 1 V17) plus a **dependency-arrow flipper**: drag the interface between packages and watch the arrows invert. Highlight the "who owns the abstraction" rule.

### C2. Creational patterns (corrections and missing depth)

**Factory family, disambiguated** [66], [67], [71], [72*]
- *Static creation method* (e.g. `List.of`, `Integer.valueOf`): an alternative constructor that may return cached objects. It cannot be overridden, so it is **not** Factory Method [66].
- *Simple factory*: one class with a conditional that picks a product. Often a stepping stone; making it abstract does not turn it into Abstract Factory [66].
- *Factory Method (GoF)*: define an interface for creating an object, but let subclasses decide which class to instantiate [71]. JDK: `Collection.iterator()`; each collection subclass is a factory for its own iterator, connecting the parallel Collection and Iterator hierarchies [71].
- *Abstract Factory (GoF)*: produce **families** of related objects without naming concrete classes; it guarantees that the products are compatible (e.g. Modern vs Victorian chair + sofa + table) [67]. It is often implemented with factory methods [67]. Java: `javax.xml.parsers.DocumentBuilderFactory` (ASSUME, standard example, not fetched). Spring `BeanFactory` is better described as an IoC container than as GoF Abstract Factory (HYPO).
- **Worked example**: a cloud-provider family. `CloudFactory` creates `Storage` + `Queue` + `KeyVault`; `AwsFactory` and `AzureFactory` guarantee you never pair an S3 client with an Azure queue.
- **Mistake**: the PDF's downcast `(Car) factory.getVehicle("mega")`. The client must not need concrete types.

**Builder** [71], [73]
- GoF intent: separate construction of a complex object from its representation, so the same construction process can create different representations (Director + Builder) [71]. Example from the course notes: SAX-style parsing, which turns XML into calls on a pluggable builder [71].
- Bloch's builder (Effective Java) solves telescoping constructors and enforces immutability (book not fetched [73]).
- Modern Java: records (Java 16+) for simple immutable carriers; Lombok `@Builder` (ASSUME, outside this cluster). REC: show `final` fields plus validation in `build()`.

**Prototype / copying** [13], [74]
- `Object.clone()` performs a **shallow** copy. Convention: get the copy from `super.clone()`; the class must implement `Cloneable`, otherwise `CloneNotSupportedException` is thrown [13].
- OBS [74]: `alias = og` gives the same object. `og.clone()` gives a new object that shares its nested `List` (shallow). A deep copy must replace mutable fields.
- REC: teach three cases (alias / shallow / deep) with a heap diagram (Phase 1 V5). Mention copy constructors as an alternative (Bloch [73], not fetched).

**Singleton** [9], [10], [11], [74]
- Thread safety ladder: eager static field → `synchronized` method → DCL **with volatile** (JDK 5+ only) → holder idiom → enum [11].
- Why DCL without volatile fails: another thread can see a non-null reference before the constructor's writes become visible, so it sees default field values [11].
- Attacks and defences (OBS [74], JDK 17.0.18):
  - Reflection on a private constructor creates a second instance. The enum constructor throws `IllegalArgumentException: Cannot reflectively create enum objects` (the JLS forbids reflective enum instantiation [10]).
  - Serialization without `readResolve` gives a 2nd instance. `readResolve` with **any** access modifier, private included, preserves identity [9]. Enums are resolved via `Enum.valueOf` and readResolve is skipped [9].
  - Cloning: `Enum.clone` is final, so enum constants can never be cloned [10].
- Modern practice: let the DI container manage a single instance (Spring singleton scope = one per container, not per JVM; see the Spring cluster). Global singletons hide dependencies and hurt testing (HYPO).
- **Interview angles**: "Why must the DCL field be volatile, and since when does that work?"; "Which singleton survives reflection, serialization and cloning?" (enum); "Is a Spring singleton a GoF singleton?" (no: scoped to a container; multiple contexts give multiple instances).
- **Visual**: the race simulator V3 and the attack × defence matrix V4, with results seeded from [74].

### C3. Structural patterns

| Pattern | Intent (paraphrased) | Java/JDK/Spring example | Use when / avoid when |
|---|---|---|---|
| Adapter | Convert an interface into the one clients expect; the course notes contrast it with Proxy, which keeps the interface and adds behaviour, while Adapter changes the interface and keeps the behaviour [71] | `InputStreamReader` (bytes→chars), `Arrays.asList` (ASSUME: standard examples) | Use: integrating a legacy or third-party API. Avoid: when you own both sides (just change the interface). |
| Bridge | Decouple abstraction from implementation so both vary independently [72*] | JDBC `DriverManager`/`Driver` (ASSUME) | Use: two orthogonal dimensions (N×M explosion). Avoid: a single dimension. |
| Composite | Compose objects into trees for part-whole hierarchies; treat leaves and composites uniformly [71] | Swing `Container`/`Component` [71] | Use: recursive structures (menus, org charts). Avoid: when leaf and composite need very different APIs. |
| Decorator | Attach responsibilities to an object **dynamically** by wrapping it [72*] | `java.io` streams; `Collections.synchronizedList` (ASSUME) | Use: combinations of optional features. Avoid: when wrapper order matters and is error-prone, or identity checks are needed. |
| **Façade** (missing in PDF) | Provide a single simplified interface to a set of objects or a subsystem [71] | Spring docs call `JdbcClient` "a flexible but simplified facade for JDBC" [23]; `FacesContext`/`ExternalContext` (now `jakarta.faces`) [69]; SLF4J's name is literally "Simple Logging Facade" (ASSUME) | Use: hide a complex subsystem, give a layered entry point. Avoid: letting the façade become a god class; it should not forbid direct access to the subsystem. |
| **Flyweight** (missing) | Use sharing to support large numbers of fine-grained objects efficiently [72*]: keep **intrinsic** (shared, immutable) state inside and pass **extrinsic** (context) state in [75] | `Integer.valueOf` always caches −128..127 and may cache more [14]; the same idea in other `valueOf` methods [69] | Use: millions of similar objects (glyphs, map tiles, chess pieces). Avoid: when state is mostly extrinsic or mutable. Interview trap: `Integer a=127,b=127; a==b` is true; with 128 it depends on the cache, so use `equals`. |
| Proxy | Provide a surrogate or placeholder to control access to another object: remote, virtual (lazy), protection, smart reference [71] | `java.lang.reflect.Proxy`; Spring AOP uses JDK dynamic proxies (interfaces) or CGLIB subclasses; **self-invocation bypasses the proxy**; final/private methods cannot be advised [22]; Hibernate lazy proxies (other cluster) | Use: cross-cutting concerns, lazy loading, remote stubs. Avoid: when hidden latency or proxy-bypass bugs would surprise callers. |

- **Façade worked example**: `CheckoutFacade.placeOrder(cart)` coordinates `InventoryService`, `PricingService`, `PaymentGateway` and `ShipmentService`. Contrast with Mediator (C4): the façade is one-directional, so the subsystems don't know it exists (HYPO, standard distinction).
- **Flyweight worked example**: an e-commerce catalogue page rendering 100k `PriceTag` glyphs. Font and shape are shared; position and amount are extrinsic.
- **Proxy vs Decorator vs Adapter** (interview classic): same interface + controls access → Proxy; same interface + adds behaviour, stackable → Decorator; different interface → Adapter [71].
- **Interactive visual**: a "wrapper lab". Pick a target, then wrap it in Proxy, Decorator or Adapter and watch which interface is exposed, who creates the real object, and whether stacking is allowed. Add a Spring self-invocation demo: `this.method()` skips the `@Transactional` proxy [22].

### C4. Behavioural patterns

**Strategy vs State** [68], [71]
- Strategy: define a family of algorithms, encapsulate each one, and make them interchangeable. The client usually chooses [71].
- State: the object changes behaviour when its internal state changes; concrete states may know each other and **trigger transitions**. Strategies almost never know each other [68].
- Both hold a reference in the Context (the PDF's claim to the contrary is wrong, Q19).
- Modern Java: strategies are often lambdas (`Comparator`). State machines can be an enum with per-constant behaviour, or a sealed interface plus an exhaustive `switch` (Java 21) [18].

**Chain of Responsibility** [21], [72*]
- Intent: avoid coupling a sender to a receiver by giving several objects a chance; pass the request along the chain until one handles it [72*].
- Two variants to teach: **stop-on-handle** (GoF) and **pipeline / everyone sees it**. The servlet `Filter` shows both: a filter may call `chain.doFilter` or not call it, which blocks processing [21].
- Java examples: `jakarta.servlet.FilterChain`, the Spring Security filter chain, logging handler hierarchies.

**Observer** [8], [17], [61]
- `Observable`/`Observer` deprecated since 9; the javadoc calls the event model "quite limited" and says the notification order is unspecified [8]. → **legacy**.
- Current options: `java.beans.PropertyChangeSupport`, `Flow` (reactive streams with back-pressure through `request(n)`) [17], Spring `ApplicationEvent`/`@EventListener` (ASSUME, Spring cluster).
- Observer vs pub/sub: pub/sub adds an intermediary broker, so the sender does not know its consumers. The broker retains messages for offline subscribers and offers at-most-once, at-least-once or exactly-once trade-offs [61].
- Pitfalls: lapsed-listener memory leaks, `ConcurrentModificationException` when an observer unregisters during notify, slow observers blocking the subject (HYPO, standard).

**Iterator** [12]: `next()` must throw `NoSuchElementException`; `remove()` is optional (the default throws `UnsupportedOperationException`); `forEachRemaining` since 1.8. Implement `Iterable<T>` so for-each works.

**Command** [71]: encapsulate a request as an object, to parameterise clients, queue or log requests, and support undo. Java: `Runnable`/`Callable` submitted to an `ExecutorService`. REC: add an `undo()` and a history stack (V16). Terminology clash: a CQRS "command" is a write request, not necessarily a GoF Command object.

**Template Method** (missing in PDF) [7], [15], [23], [69]
- Intent: define the skeleton of an algorithm in a base-class method and let subclasses redefine certain steps without changing the structure [72*]. It is the simplest form of IoC: the superclass controls the flow [7].
- JDK: `AbstractList`. An unmodifiable list only needs `get(int)` and `size()`; a modifiable one also needs `set`; a variable-size one also needs `add`/`remove` [15]. Others: the non-abstract methods of `InputStream`/`Reader`; `HttpServlet.doXXX` defaults return 405 [69].
- Spring `JdbcTemplate`: handles resource creation and release, statement execution and exception translation; your code supplies SQL plus **callbacks** (`RowMapper`, `PreparedStatementCreator`) [23]. Nuance: this is a *callback-based* template (composition), not subclassing. See conflict D5. Newer API: `JdbcClient` (6.1) [23].
- Hooks vs abstract steps; make the template method `final` (HYPO, standard).
- Worked example: `AbstractPaymentProcessor.process()` = validate → authorize (abstract) → capture (abstract) → publish receipt (hook).
- Mistake: deep inheritance trees. Prefer Strategy/callbacks when steps vary at run time; the course notes say Strategy is more flexible than Template Method because it allows run-time configuration [71].

**Mediator** (missing) [71], [75]
- Intent: define an object that encapsulates how a set of objects interact, so they do not refer to each other directly [75], [71].
- Roles: Mediator, ConcreteMediator, Colleagues [75].
- Examples: a UI dialog coordinating widgets; a chat room; an air-traffic tower. refactoring.guru lists `Executor`, `Timer` and `Method.invoke` as JDK examples [69]; I consider those weak (see D7).
- Trade-off: it reduces many-to-many coupling to one-to-many, but the mediator can grow into a god object (HYPO, standard).
- Mediator vs Façade: Mediator is bidirectional (colleagues know the mediator); Façade is one-way. Mediator vs Observer: Observer distributes notifications, while Mediator encapsulates the interaction logic.
- Worked example: `OrderWorkflowMediator` coordinating `Cart`, `CouponBox` and `ShippingSelector` widgets in a checkout UI.

**Memento** (missing) [69], [75]
- Intent: without violating encapsulation, capture and externalise an object's internal state so it can be restored later [72*].
- Roles: Originator (creates and restores), Memento (an immutable snapshot), Caretaker (stores it, never inspects it) [75]. Narrow vs wide interface: only the Originator can read the memento's contents [72*]. In Java, a private nested class or record achieves this (the Wikipedia Java example uses a private getter in a nested class [75]).
- Uses: undo/redo, transactions/rollback, checkpoints. Java serialization can act as a memento [69] (caveat: serialization security, Q9).
- Pairs with Command for undo.
- Worked example: a shopping-cart editor with undo; `CartMemento` is a record of an immutable `List<LineItem>` copy.
- Mistake: storing mutable references (a shallow snapshot) or unbounded history (memory).

**Visitor** (missing) [16], [18], [69], [75]
- Intent: represent an operation on the elements of an object structure, so you can define a new operation without changing the element classes [75].
- Mechanism: **double dispatch**: `element.accept(visitor)` calls `visitor.visitX(this)` [75].
- Trade-off: easy to add operations; hard to add element types, because every visitor must change [75].
- JDK: `java.nio.file.FileVisitor` with `Files.walkFileTree` (preVisitDirectory / visitFile / visitFileFailed / postVisitDirectory, controlled by `FileVisitResult`) [16]; `javax.lang.model` `ElementVisitor`/`TypeVisitor` [69].
- Modern alternative: a sealed hierarchy plus pattern-matching `switch`. The compiler checks exhaustiveness. Changing the hierarchy after compilation can cause `MatchException`, so recompile [18].
- Worked example: a tax/discount engine over an order AST (`LineItem`, `Bundle`, `ShippingFee`), with `TaxVisitor` and `InvoiceRenderVisitor`. Then show the Java 21 `switch` version side by side.

**Interpreter** (missing; also absent from refactoring.guru's catalogue [70])
- Intent: given a language, define a representation for its grammar and an interpreter that uses that representation to interpret sentences [72*]. Structure: AbstractExpression with Terminal and Nonterminal expressions, a Context, and a client that builds the AST. It is essentially Composite plus an `interpret(context)` operation (HYPO, standard).
- Java/Spring: Spring Expression Language. `ExpressionParser` parses a string; the parsed `Expression` is evaluated against an `EvaluationContext`; the docs mention the AST nodes of a parsed expression. SpEL can switch to a compiled mode (OFF/IMMEDIATE/MIXED), and the docs warn against compiling untrusted expressions [25]. `java.util.regex.Pattern` compiles a regex into an internal node structure (ASSUME, not fetched).
- Use: small, stable grammars (business rules, feature-flag predicates). Avoid: complex grammars (use a parser generator) and hot paths (interpretation is slow; compile instead).
- Worked example: a promotion-rule DSL `cartTotal > 100 AND customer.tier == 'GOLD'` as an expression tree.

**All-23 summary table for the page** (REC). Columns: category, intent (one line), key participants, JDK/Spring example, use when, avoid when. Sources: [69], [71], [72*] and the rows above. Creational: Singleton, Factory Method, Abstract Factory, Builder, Prototype. Structural: Adapter, Bridge, Composite, Decorator, Façade, Flyweight, Proxy. Behavioural: CoR, Command, Interpreter, Iterator, Mediator, Memento, Observer, State, Strategy, Template Method, Visitor.

**Senior interview angles (patterns)**: Proxy vs Decorator vs Adapter; Strategy vs State vs Bridge; Template Method vs Strategy (inheritance vs composition); Visitor vs sealed types; Observer vs pub/sub; why Spring `@Transactional` fails on self-invocation; Flyweight and the `Integer` cache `==` trap; why `Observable` was deprecated.
**Interactive visuals**: the pattern picker (V1) extended to all 23; a Visitor double-dispatch stepper (trace `accept` → `visit` with highlighted dynamic types); a Memento undo timeline (snapshots as cards, Caretaker shelf); an Interpreter AST evaluator (type a rule, see the tree, step through `interpret()`).

### C5. Monolith vs microservices, modular monolith, SOA

**Key facts**
- Microservice architecture: two or more independently deployable, loosely coupled services, each owning one or more subdomains and owned by a team. "Dark energy" forces push towards splitting; "dark matter" forces (simple interactions, ACID preference, low coupling) push towards fewer services [42].
- Monolith: one deployable unit with one database. Local calls, ACID transactions and easy troubleshooting. It **can** scale horizontally (multiple instances behind a load balancer) but cannot segregate subdomains by scalability or security needs [43]. microservices.io recommends a **modular monolith** (vertical slices, physical design rules) to fix maintainability [43].
- Fowler, Monolith First (2015): most successful microservice systems began as monoliths; boundaries are hard to get right up front; options are to peel services off the edges, accept a sacrificial architecture, or start with a few coarse services [51].
- Trade-offs (Fowler 2015): benefits are strong module boundaries, independent deployment and technology diversity. Costs are distribution ("remote calls are slow and are always at risk of failure"), eventual consistency and operational complexity [53].
- Lewis & Fowler (2014), 9 characteristics: services as components; organised around business capabilities (Conway's law); products not projects; smart endpoints and dumb pipes (vs ESB); decentralised governance; decentralised data; infrastructure automation; design for failure; evolutionary design [52].
- SOA vs microservices: microservices reject ESB-centric integration and central governance; "SOA" is too overloaded to be precise [52].
- Spring tooling for a modular monolith: Spring Modulith 2.2. Modules exchange events through `@ApplicationModuleListener` (async + new transaction + after commit), and the Event Publication Registry persists publications in the business transaction [26].

**Worked example**: an e-commerce company. Phase 1 is a modular monolith (orders, payments, inventory, shipping as Modulith modules). Phase 2 extracts `payments` (a PCI scope and scaling outlier) as the first microservice, behind a strangler façade.
**Common mistakes**: a "distributed monolith" (services that must deploy in lockstep, or a shared DB); splitting by technical layer; microservices for a 5-person team.
**Interview angles**: "When would you NOT use microservices?"; "How do you scale a monolith?"; "What does the modular-monolith option buy you?"; "What is Conway's law and the inverse Conway manoeuvre?"
**Visual**: the scaling sim V19, corrected: the monolith scales by cloning the whole box; microservices scale only the hot service. Add a "costs" overlay: network hops, partial failures, consistency lag.

### C6. Decomposition and the Strangler Fig

- Decompose by **business capability** (something a business does to generate value, e.g. order management) [38] or by **subdomain** (DDD core, supporting and generic) [39]. Both claim stability, team autonomy and cohesion; the hard part is identifying them, usually iteratively from org structure and the domain model [38], [39]. "Decompose by transaction" is not in this catalogue [38].
- **Strangler Fig** (Fowler, updated 2024): named after strangler figs seen in Queensland; renamed from "Strangler Application" to soften the connotation. Build new behaviour around the legacy system and move it over gradually. Introduce **seams**; accept a temporary transitional architecture; change the organisation too (Conway) [50].
- Azure's mechanics: a **façade (proxy)** intercepts requests and routes each one to legacy or new. Phases: route mostly to legacy → shift incrementally → decommission legacy → optionally remove the façade [56]. Risks: shared data stores, the façade as a bottleneck or SPOF, cross-system calls (use an **Anti-Corruption Layer**) [56]. Not suitable if requests can't be intercepted, the system is small, or you need a fast cut-over [56].
- Database strangling: extract domain tables with ETL plus CDC sync, validate, cut over, and only then remove the legacy objects. Rollback is cheap until the legacy tables are removed [56].
- Worked example: an order monolith. The Spring Cloud Gateway route `/api/payments/**` moves to the new payments service; CDC syncs `payments` tables during co-existence.
- Interview angles: "What is your first extraction candidate?" (low coupling, high change rate or scaling need); "How do you keep data consistent during co-existence?"; "When would a rewrite be better?"
- Visual: Strangler timeline V21, with a routing-table panel and a DB-sync lane.

### C7. Data patterns: DB-per-service, shared DB, Saga, Outbox, Idempotent consumer, CQRS, Event Sourcing, API Composition

**Database per service** [40]: data is private and reachable only through the owning service's API. Options: private tables, schema per service (popular), server per service (high throughput). Enforce with DB user grants. Drawbacks: cross-service transactions (→ Saga), cross-service queries (→ API Composition or CQRS), operational sprawl.
**Shared database** [41]: familiar ACID and one DB to run; but development-time coupling (schema changes), runtime coupling (locks) and a single storage technology.

**Saga** [34], [55], [76]
- A sequence of local transactions; on a business-rule failure, compensating transactions undo the completed steps [34]. Origin: Garcia-Molina & Salem 1987 (paper fetch failed [76]; see G).
- Choreography: participants exchange **events**. Orchestration: an orchestrator sends **commands** and receives replies [34].
- Step types: **compensable** (can be undone), **pivot** (point of no return), **retryable** (after the pivot; idempotent; must eventually succeed) [55].
- **No isolation**: lost updates, dirty reads and fuzzy reads are possible [55]. Countermeasures: semantic lock (e.g. an order status `APPROVAL_PENDING`), commutative updates, pessimistic view (reorder steps so updates sit in retryable steps), reread values, version file, and choosing by business risk ("by value") [55].
- Reliability prerequisites: atomically update the DB **and** publish (Transactional Outbox or Event Sourcing) [34]; idempotent participants [55]; monitoring. Compensations can themselves fail [55].
- Choreography trade-offs: simple flows and no central component, but hard to follow, risk of cyclic dependencies, hard integration testing. Orchestration: suits complex flows and avoids cycles, but adds coordination logic and a component to keep available [55].
- Worked example (fixes PDF figure I5): CreateOrder (compensable: reject order) → AuthorizePayment (compensable: void authorization) → ReserveInventory (**pivot**) → ScheduleShipment (retryable) → Notify (retryable). Failure at ReserveInventory → void auth → reject order. Use the semantic lock `PENDING` so that other sagas don't ship or cancel mid-flight.
- Interview angles: "Why not 2PC?" (availability, broker/NoSQL support); "Which ACID letter do sagas lose?" (Isolation; atomicity is only semantic); "Where is the pivot?"; "What if a compensation fails?" (retry, it must be idempotent; then manual intervention or a dead-letter queue); "How does the client learn the outcome?" (wait, poll, or push via webhook/WebSocket [34]).
- Visual: Saga simulator V22, with a pivot marker, a semantic-lock badge, and a "concurrent saga" button that shows a dirty read when countermeasures are off.

**Transactional Outbox** [35], [26]: write the business row **and** an outbox row in the same local transaction; a relay publishes afterwards (polling publisher or transaction-log tailing/CDC). The message is sent only if the transaction commits, and order is preserved, but duplicates are possible, so consumers must be idempotent (at-least-once) [35]. Spring: Modulith's Event Publication Registry plus externalisation (`@Externalized` to Kafka/AMQP) behaves like an outbox, but the docs say it lacks some features of real outbox implementations and offer Namastack/JobRunr delegation [26].
**Idempotent Consumer** [46]: record processed message IDs (e.g. a `PROCESSED_MESSAGES` table keyed by `(subscriberId, messageId)`) in the **same** DB transaction as the business update; a duplicate insert fails, so the handler rolls back and ignores the message.
**CQRS** [48], [37]: separate models for updates and reads. A separate store is optional [48]. In microservices it is usually a view DB fed by domain events, which is eventually consistent [37]. Fowler: "adds risky complexity"; use it on specific bounded contexts only [48].
**Event Sourcing** [36], [49]: persist the sequence of state-changing events; rebuild state by replay; snapshots for speed; appending an event is atomic, so publishing is reliable. You get an audit log and temporal queries, but the event store is hard to query, which forces CQRS [36]. Replays must not re-trigger external side effects, so gateways are disabled during replay [49].
**API Composition** [47]: a composer calls the owners and joins in memory; simple, but large in-memory joins are inefficient.
- Worked example: an order history page. Option A: the API gateway composes `orders` + `payments` + `shipments`. Option B: an `OrderHistoryView` (document DB) fed by events; show the staleness window.
- Common mistakes: publishing to Kafka inside `@Transactional` (dual write); using an outbox without idempotent consumers; using CQRS where CRUD is enough; treating event sourcing as a messaging technique only.
- Interview angles: "Explain the dual-write problem and two solutions"; "How do you give read-your-own-writes with CQRS?" (route to the write model or version tokens, HYPO); "Event sourcing schema evolution?" (upcasting, HYPO).
- Visual: CQRS lag demo V23, plus an **outbox crash lab**: kill the relay after publish but before marking sent, and watch the duplicate arrive and the idempotent consumer drop it.

### C8. Integration and edge: API Gateway, BFF, Service Discovery, Sidecar / Service mesh

- **API Gateway** [44]: a single entry point. It routes a request or fans it out, gives each client a tailored API, reduces round trips, and translates protocols. Costs: another component and an extra hop. Spring Cloud Gateway is used in Richardson's example app [44].
- **BFF** [44], [63]: one backend per user experience, owned by the UI team (Phil Calçado / SoundCloud; Sam Newman). Fan out in parallel and degrade gracefully. Tolerate some duplication. A general-purpose gateway tends to bloat and to become a bottleneck team [63].
- **Service Discovery** [45]: client-side means the client queries a registry (Eureka; Ribbon is **legacy**, ASSUME, replaced by Spring Cloud LoadBalancer) and calls the instance directly: fewer hops, but the client is coupled to the registry and needs a library per language. Server-side discovery goes through a router or load balancer; Kubernetes Services/DNS are the common modern form (ASSUME, not fetched).
- **Sidecar** [60]: a helper process or container deployed alongside each app instance, sharing its lifecycle (logging, config, proxying, mTLS). Avoid it for chatty IPC, small apps, components that need independent scaling, or when the platform or a **sidecar-less mesh** already provides the feature [60]. Istio ambient mode (ztunnel + optional waypoint proxies) has been GA since 1.24 [32].
- Interview angles: "Gateway vs BFF vs service mesh: who does what?" (north-south edge vs per-client aggregation vs east-west traffic policy); "Client-side vs server-side discovery?"; "Why might a mesh move away from sidecars?" (resource overhead per pod).
- Visual: a request-path tracer. Client → gateway/BFF → mesh (sidecar or ambient) → service, toggling where retries, mTLS and circuit breaking happen.

### C9. Stability patterns: Circuit Breaker, Bulkhead, Retry with backoff and jitter, Timeouts

- Nygard's *Release It!* (2nd ed., 2018) stability patterns: Timeouts, Circuit Breaker, Bulkheads, Steady State, Fail Fast, Let It Crash, Handshaking, Test Harnesses, Decoupling Middleware, Shed Load, Create Back Pressure, Governor. Antipatterns include Integration Points, Cascading Failures, Blocked Threads, Slow Responses and Unbounded Result Sets [65].
- **Circuit Breaker** [54], [57]: Closed (count failures in a time window) → Open (fail fast, start a timer) → Half-Open (allow limited trial calls; success closes, failure re-opens). Log state changes, allow manual override, return fallbacks (cached or default data) [54], [57]. Combine with Retry, but retry must stop when the breaker reports a non-transient fault [57]. Not for local resources, not a substitute for business exception handling, and often unnecessary in message-driven flows with DLQs [57]. Java: Resilience4j (Hystrix is **legacy** [30]); Spring Cloud Circuit Breaker abstraction [28]; meshes can do it outside the app [57].
- **Bulkhead** [58]: partition resources (connection or thread pools per dependency, instances per consumer, queues per workload) so one failure doesn't exhaust everything. Implement with processes, thread pools or semaphores (resilience4j). Cost: less efficient resource use [58]. Spring 7 `@ConcurrencyLimit` is a semaphore-style limit, which is especially useful with virtual threads that have no pool cap [24].
- **Retry** [59], [62]: only for **transient** faults. Use exponential backoff with a cap **and jitter** to break synchronised retry storms. Retry at **one** layer: 5 layers × 3 retries = 3^5 = 243× load [62]. Prefer a retry budget or token bucket. Brooker argues that circuit breakers add hard-to-test modal behaviour [62] (see D2). Retries require **idempotency**, because a timed-out call may have succeeded [59], [62]. Log early failures as info and only the final failure as an error [59]. Spring 7: `@Retryable(maxRetries=4, delay=100, jitter=10, multiplier=2, maxDelay=1000)`; total attempts = 1 + maxRetries; retry advice wraps **outside** `@Transactional`, so each attempt gets a new transaction [24].
- **Timeouts** [62], [65]: every remote call needs connect **and** request timeouts. Choose them from the downstream latency percentile that matches an acceptable false-timeout rate (e.g. p99.9 for 0.1%), padded for long network paths [62].
- Worked example: `checkout → payment-gateway`. Timeout 800 ms (p99.9); 2 retries with full-jitter backoff only on 503/connection-reset; idempotency key on the charge; a circuit breaker opening at 50% failures over 20 calls; a bulkhead of 20 concurrent calls; fallback "payment pending" plus an async retry via the outbox.
- Common mistakes: retrying non-idempotent POSTs; retrying at every layer; timeouts longer than the caller's own timeout; one shared pool for all dependencies; a circuit breaker without a fallback.
- Interview angles: "Order of decorators: Retry(CircuitBreaker(Timeout(call))) or the reverse?" (discuss; HYPO: retries outside the breaker, timeout innermost); "Why jitter?"; "How do you pick a timeout?"; "How do virtual threads change bulkheads?"
- Visual: a **retry-storm simulator**. N clients, a server with capacity C, and toggles for backoff, jitter, retry layers and breaker. Plot load and success rate over time.

---

## D. Conflicts between sources or with the PDF

| # | Topic | View 1 | View 2 | What I trust and why |
|---|---|---|---|---|
| D1 | Orchestrator = SPOF? | PDF and Azure: orchestration "introduces a point of failure" [55] | Durable workflow engines persist an event history and recreate state after a crash [64] | Both. The orchestrator is a **critical dependency**, not necessarily a SPOF: stateless or durable plus replicated orchestrators mitigate it. Teach "availability-critical component" rather than "SPOF". |
| D2 | Circuit breakers | Fowler, Nygard, Azure: use breakers to stop cascades [54], [57], [65] | Brooker (AWS): breakers add hard-to-test modal behaviour; prefer token-bucket retry limits [62]; Azure itself lists cases where breakers are unnecessary [57] | Context-dependent. Teach both; for an interview, say you would combine retry budgets with breakers on critical synchronous dependencies. |
| D3 | CQRS needs separate DBs? | PDF: yes. microservices.io: view DB fed by events [37] | Fowler: separate models; a shared DB is allowed [48] | Fowler for the **definition** (from Greg Young's lineage); microservices.io for the **microservice variant**. |
| D4 | Shared DB is an anti-pattern? | PDF (p49): anti-pattern | microservices.io lists it as a pattern with drawbacks [41]; Azure strangler uses a shared DB transitionally [56] | "Avoid as an end state; acceptable transitionally." |
| D5 | JdbcTemplate = Template Method? | Common teaching (and Phase 1): JdbcTemplate is Template Method | Spring docs: JdbcTemplate runs the workflow and calls **callbacks** you pass in [23]; GoF Template Method uses subclass overrides [72*] | It is a **template-with-callbacks** (IoC, Strategy-like). Teach `AbstractList`/`HttpServlet` as pure Template Method and JdbcTemplate as the composition variant. |
| D6 | Effective Java enum wording | Some secondary sources quote "often the best way" | Others quote "the best way" | Book not fetched [73]. Paraphrase: "Bloch recommends a single-element enum as the preferred singleton". Exact wording unverified (E). |
| D7 | Mediator in the JDK | refactoring.guru: `Executor`, `Timer`, `Method.invoke` [69] | Mediator's intent is to encapsulate interaction **between colleagues** [75]; an executor doesn't coordinate colleagues | I distrust [69] here (secondary, a loose fit). Use UI dialog / chat-room / workflow-coordinator examples. |
| D8 | Façade examples | refactoring.guru: `javax.faces.FacesContext` [69] | `javax.faces` is now `jakarta.faces` (namespace move [78]); Spring docs call `JdbcClient` a facade [23] | Use `JdbcClient` (official wording) and label the JSF example as legacy-namespace. |
| D9 | Strangler phases | PDF: Transform → Co-exist → Eliminate | Fowler: 4 activities [50]; Azure: 4 phases around a façade [56] | Azure for the mechanics, Fowler for the strategy; T/C/E is a valid mnemonic but uncited (E). |
| D10 | Bulkhead scope | Nygard: resource-pool partitions inside a process (thread pools) [65] | Azure: also equates Bulkhead with "cell-based architecture" [58] | Teach the in-process pool bulkhead first, then cells as the infrastructure-scale version. |
| D11 | Microservices vs SOA | PDF: microservices implement SOA | Lewis & Fowler: some see them as "SOA done right", but they reject ESB/governance [52] | [52] (authors of the canonical definition). |
| D12 | Event Sourcing source currency | Fowler's article is a mid-2000s draft he will not update [49] | microservices.io is maintained [36] | Use microservices.io for current framing; Fowler for the core concepts (replay, snapshots, external gateways). |
| D13 | Decompose by capability vs subdomain | microservices.io presents them as near-identical alternatives [38], [39] | The PDF presents three distinct methods (plus "by transaction") | Teach capability and subdomain as two lenses on the same goal; "by transaction" as non-canonical. |
| D14 | Spring Boot AOP default | Spring docs: core prefers interface (JDK) proxies; Boot "may" enable class-based proxies by config [22] | Common knowledge: Boot defaults `spring.aop.proxy-target-class=true` | Not verified this phase (E). Teach "Boot commonly uses CGLIB by default; check `spring.aop.proxy-target-class`". |

---

## E. Uncertain items (clearly marked)

1. **UNCERTAIN: Spring Boot 4.2.0 GA.** Milestones (Aug/Sep 2026) and RC1 (~Oct 2026) were found; no GA announcement was found as of 2026-12-02 [27]. A secondary site claims 4.2.0-M1 deprecated `RestTemplate` (not verified on spring.io).
2. **UNCERTAIN: Spring Framework 7.1 vs Boot line pairing.** The docs show 7.1.0 as current stable [24]; which Boot version ships it was not verified.
3. **UNCERTAIN: Spring Retry maintenance mode.** Known only from a search-result summary of a spring.io blog [24b]; the page itself was not opened.
4. **UNCERTAIN: Resilience4j 2.4.0 as the latest version.** Seen in mvnrepository results only [31].
5. **UNCERTAIN: Istio's latest release (1.31.x) and its date** [33]; the ambient GA in 1.24 is confirmed by the istio.io blog title in search [32] (page not opened).
6. **UNCERTAIN: JDK 25 is the current LTS.** From knowledge; not stated in a fetched page.
7. **UNCERTAIN: exact GoF intent wording** for Abstract Factory, Bridge, Decorator, Flyweight, Memento, Interpreter, Template Method, Visitor, Singleton, Observer, CoR. Book not fetched [72*]; paraphrases are standard. Factory Method, Builder, Proxy, Command, Composite, Strategy, Iterator, Mediator and Façade-like intents are corroborated by [71] (course notes).
8. **UNCERTAIN: Effective Java specifics** (enum wording; `transient` instance fields plus readResolve; copy constructors over `clone`). The book and the Dr Dobbs excerpt were not reachable [73].
9. **UNCERTAIN: Saga 1987 paper wording.** The PDF is a scanned image [76]; the concepts are confirmed by [34] and [55].
10. **UNCERTAIN: AWS jitter formulas.** The blog fetch returned only navigation. From knowledge (unverified): Full Jitter `sleep = random(0, min(cap, base·2^attempt))`; Equal Jitter `temp/2 + random(0, temp/2)`; Decorrelated `sleep = min(cap, random(base, prev·3))`. My recollection (unverified) is that Full and Decorrelated performed best and Equal worst. Do not publish these as cited until re-fetched.
11. **UNCERTAIN: origin of "Transform / Co-exist / Eliminate"** (believed to be an IBM developerWorks article; not verified).
12. **UNCERTAIN: origin of the PDF's 27-pattern taxonomy figure** (probably a DZone/Medium "Design Patterns for Microservices" article; not confirmed [search only]).
13. **UNCERTAIN: Spring Boot `spring.aop.proxy-target-class` default** (D14).
14. **ASSUME (not fetched):** JDK examples `InputStreamReader`/`Arrays.asList` (Adapter), `DocumentBuilderFactory` (Abstract Factory), `java.util.regex.Pattern` (Interpreter), SLF4J (Façade), Kubernetes Services (server-side discovery), Ribbon → Spring Cloud LoadBalancer.
15. **UNCERTAIN: JEP 290/415 details** come from search snippets; openjdk.org returned 403 [20].

---

## F. Sources

All retrieved 2026-12-02.

1. The Single Responsibility Principle — R. C. Martin, Clean Coder Blog — https://blog.cleancoder.com/uncle-bob/2014/05/08/SingleReponsibilityPrinciple.html — primary
2. The Open Closed Principle — R. C. Martin, Clean Coder Blog — https://blog.cleancoder.com/uncle-bob/2014/05/12/TheOpenClosedPrinciple.html — primary
3. Solid Relevance — R. C. Martin, Clean Coder Blog (2020) — https://blog.cleancoder.com/uncle-bob/2020/10/18/Solid-Relevance.html — primary
4. The Dependency Inversion Principle (C++ Report, 1996) — R. C. Martin (copy hosted by UT Austin; text extracted locally) — https://cs.utexas.edu/~downing/papers/DIP-1996.pdf — paper
5. Dependency inversion principle — Wikipedia — https://en.wikipedia.org/wiki/Dependency_inversion_principle — secondary
6. Inversion of Control Containers and the Dependency Injection pattern (2004) — M. Fowler — https://martinfowler.com/articles/injection.html — primary
7. InversionOfControl — M. Fowler — https://martinfowler.com/bliki/InversionOfControl.html — primary
8. java.util.Observable (Java SE 25 API) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Observable.html — official
9. Java Object Serialization Specification, ch. 3 (SE 25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/specs/serialization/input.html — official
10. Java Language Specification SE 25, §8.9 Enum Classes — Oracle — https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html — official
11. The "Double-Checked Locking is Broken" Declaration — Bacon, Bloch, Lea, Pugh et al. — https://www.cs.umd.edu/~pugh/java/memoryModel/DoubleCheckedLocking.html — primary
12. java.util.Iterator (SE 25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Iterator.html — official
13. java.lang.Object#clone (SE 25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html — official
14. java.lang.Integer (SE 25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Integer.html — official
15. java.util.AbstractList (SE 25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/AbstractList.html — official
16. java.nio.file.FileVisitor (SE 25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/file/FileVisitor.html — official
17. java.util.concurrent.Flow (SE 25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/Flow.html — official
18. Pattern Matching for switch (Java 21 language guide) — Oracle — https://docs.oracle.com/en/java/javase/21/language/pattern-matching-switch.html — official
19. Java Serialization Filters (Java 21 core libraries) — Oracle — https://docs.oracle.com/en/java/javase/21/core/java-serialization-filters.html — official
20. JEP 290 / JEP 415 — OpenJDK — https://openjdk.org/jeps/290 , https://openjdk.org/jeps/415 — official (search snippets only; fetch 403)
21. jakarta.servlet.Filter (Jakarta Servlet 6.1) — Eclipse Foundation — https://jakarta.ee/specifications/servlet/6.1/apidocs/jakarta.servlet/jakarta/servlet/Filter.html — official
22. Proxying Mechanisms (Spring AOP) — Spring Framework reference — https://docs.spring.io/spring-framework/reference/core/aop/proxying.html — official
23. Using the JDBC Core Classes (JdbcTemplate, JdbcClient) — Spring Framework reference — https://docs.spring.io/spring-framework/reference/data-access/jdbc/core.html — official
24. Resilience Features — Spring Framework reference (7.1.0) — https://docs.spring.io/spring-framework/reference/core/resilience.html — official
24b. Core Spring Resilience Features: @ConcurrencyLimit, @Retryable, and RetryTemplate (2025-09-09) — spring.io blog — https://spring.io/blog/2025/09/09/core-spring-resilience-features/ — official (search snippet only)
25. Evaluation (SpEL) — Spring Framework reference — https://docs.spring.io/spring-framework/reference/core/expressions/evaluation.html — official
26. Spring Modulith reference 2.2.0 (index; Working with Application Events) — Spring — https://docs.spring.io/spring-modulith/reference/ , https://docs.spring.io/spring-modulith/reference/events.html — official
27. Spring Boot 4.1.0 / 4.1.1 / 4.2.0-M1 / M2 announcements — spring.io blog — https://spring.io/blog/2026/06/10/spring-boot-4/ , https://spring.io/blog/2026/08/20/spring-boot-4-1-1-available-now/ , https://spring.io/blog/2026/08/20/spring-boot-4-2-0-M1-available-now/ , https://spring.io/blog/2026/09/25/spring-boot-4-2-0-M2-available-now/ ; InfoQ roundup https://infoq.com/news/2026/10/spring-news-roundup-oct19-2026 — official/secondary (search results)
28. Spring Cloud 2025.1.0 (Oakwood) and 2025.1.3 — spring.io blog — https://spring.io/blog/2025/11/25/spring-cloud-2025-1-0-aka-oakwood-has-been-released/ , https://spring.io/blog/2026/08/20/spring-cloud-2025-1-3-has-been-released/ — official (search results)
29. Oracle Releases Java 27 (2026-09-15) / JDK 27 Release Notes — Oracle — https://www.oracle.com/news/announcement/oracle-releases-java-27-2026-09-15/ , https://www.oracle.com/java/technologies/javase/27-relnote-issues.html — official (search results)
30. Netflix/Hystrix README — Netflix (GitHub) — https://github.com/Netflix/Hystrix — primary
31. Resilience4j artifacts — mvnrepository — https://mvnrepository.com/artifact/io.github.resilience4j/resilience4j-rxjava3/2.4.0/changes — secondary (search results)
32. Istio's Ambient Mode Reaches General Availability in v1.24 — istio.io blog — https://istio.io/blog/2024/ambient-reaches-ga/ — official (search result)
33. Announcing Istio 1.31.0 — istio.io — https://istio.io/news/releases/1.31.x/announcing-1.31/ — official (search result)
34. Pattern: Saga — C. Richardson, microservices.io — https://microservices.io/patterns/data/saga.html — primary
35. Pattern: Transactional outbox — microservices.io — https://microservices.io/patterns/data/transactional-outbox.html — primary
36. Pattern: Event sourcing — microservices.io — https://microservices.io/patterns/data/event-sourcing.html — primary
37. Pattern: CQRS — microservices.io — https://microservices.io/patterns/data/cqrs.html — primary
38. Pattern: Decompose by business capability — microservices.io — https://microservices.io/patterns/decomposition/decompose-by-business-capability.html — primary
39. Pattern: Decompose by subdomain — microservices.io — https://microservices.io/patterns/decomposition/decompose-by-subdomain.html — primary
40. Pattern: Database per service — microservices.io — https://microservices.io/patterns/data/database-per-service.html — primary
41. Pattern: Shared database — microservices.io — https://microservices.io/patterns/data/shared-database.html — primary
42. Pattern: Microservice Architecture — microservices.io — https://microservices.io/patterns/microservices.html — primary
43. Pattern: Monolithic Architecture — microservices.io — https://microservices.io/patterns/monolithic.html — primary
44. Pattern: API Gateway / Backends for Frontends — microservices.io — https://microservices.io/patterns/apigateway.html — primary
45. Pattern: Client-side service discovery — microservices.io — https://microservices.io/patterns/client-side-discovery.html — primary
46. Pattern: Idempotent Consumer — microservices.io — https://microservices.io/patterns/communication-style/idempotent-consumer.html — primary
47. Pattern: API Composition — microservices.io — https://microservices.io/patterns/data/api-composition.html — primary
48. CQRS — M. Fowler — https://martinfowler.com/bliki/CQRS.html — primary
49. Event Sourcing — M. Fowler — https://martinfowler.com/eaaDev/EventSourcing.html — primary
50. Strangler Fig (updated 2024-08-22) — M. Fowler — https://martinfowler.com/bliki/StranglerFigApplication.html — primary
51. MonolithFirst (2015-06-03) — M. Fowler — https://martinfowler.com/bliki/MonolithFirst.html — primary
52. Microservices (2014) — J. Lewis & M. Fowler — https://martinfowler.com/articles/microservices.html — primary
53. Microservice Trade-Offs (2015-07-01) — M. Fowler — https://martinfowler.com/articles/microservice-trade-offs.html — primary
54. CircuitBreaker (2014-03-06) — M. Fowler — https://martinfowler.com/bliki/CircuitBreaker.html — primary
55. Saga design pattern — Microsoft Azure Architecture Center — https://learn.microsoft.com/en-us/azure/architecture/patterns/saga — official
56. Strangler Fig pattern — Microsoft Azure Architecture Center — https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig — official
57. Circuit Breaker pattern — Microsoft Azure Architecture Center — https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker — official
58. Bulkhead pattern — Microsoft Azure Architecture Center — https://learn.microsoft.com/en-us/azure/architecture/patterns/bulkhead — official
59. Retry pattern — Microsoft Azure Architecture Center — https://learn.microsoft.com/en-us/azure/architecture/patterns/retry — official
60. Sidecar pattern — Microsoft Azure Architecture Center — https://learn.microsoft.com/en-us/azure/architecture/patterns/sidecar — official
61. Publisher-Subscriber pattern — Microsoft Azure Architecture Center — https://learn.microsoft.com/en-us/azure/architecture/patterns/publisher-subscriber — official
62. Timeouts, retries, and backoff with jitter — M. Brooker, Amazon Builders' Library (now AWS Builder Center) — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — official
63. Pattern: Backends For Frontends — S. Newman — https://samnewman.io/patterns/architectural/bff/ — primary
64. Temporal Workflows — Temporal docs — https://docs.temporal.io/workflows — official (vendor)
65. Release It! Second Edition (2018) — M. Nygard, Pragmatic Bookshelf (catalogue page) — https://pragprog.com/titles/mnee2/release-it-second-edition/ — book
66. Factory Comparison — refactoring.guru — https://refactoring.guru/design-patterns/factory-comparison — secondary
67. Abstract Factory — refactoring.guru — https://refactoring.guru/design-patterns/abstract-factory — secondary
68. State — refactoring.guru — https://refactoring.guru/design-patterns/state — secondary
69. Java examples: Facade, Flyweight, Mediator, Memento, Template Method, Visitor — refactoring.guru — https://refactoring.guru/design-patterns/{facade,flyweight,mediator,memento,template-method,visitor}/java/example — secondary
70. Design Patterns in Java (catalogue) — refactoring.guru — https://refactoring.guru/design-patterns/java — secondary
71. Design Patterns (course notes, ENGI 9874) — D. Peters, Memorial University (text extracted locally) — https://www.engr.mun.ca/~dpeters/9874/Notes/patterns.pdf — secondary (academic)
72. Design Patterns: Elements of Reusable Object-Oriented Software (1994) — Gamma, Helm, Johnson, Vlissides, Addison-Wesley — no URL (not fetched) — book
73. Effective Java (3rd ed.) — J. Bloch, Addison-Wesley — no URL (not fetched; excerpt unreachable) — book
74. Local verification: javac/java 17.0.18 experiments (compile errors Q1/Q4; reflection, serialization and enum tests; alias vs shallow clone; Observable deprecation warning) — own run, 2026-12-02 — primary (OBS)
75. Flyweight / Memento / Mediator / Visitor pattern pages — Wikipedia — https://en.wikipedia.org/wiki/{Flyweight_pattern,Memento_pattern,Mediator_pattern,Visitor_pattern} — secondary
76. Sagas (SIGMOD 1987) — H. Garcia-Molina & K. Salem (Cornell course copy) — https://www.cs.cornell.edu/andru/cs711/2002fa/reading/sagas.pdf — paper (fetch unusable)
77. A Behavioral Notion of Subtyping (1994) — B. Liskov & J. Wing — not fetched — paper
78. Migrate to Jakarta EE 9 (javax → jakarta) — OpenRewrite docs — https://docs.openrewrite.org/recipes/java/migrate/jakarta/javaxmigrationtojakarta — secondary (search result)

---

## G. Fetch failures

| # | URL | Error | Recovery |
|---|---|---|---|
| 1 | https://web.archive.org/web/2015/http://www.objectmentor.com/resources/articles/lsp.pdf | "Claude Code is unable to fetch from web.archive.org" | Used Martin 2020 restatement [3] and the 1996 DIP paper's reference to LSP [4] |
| 2 | https://web.archive.org/web/2015/http://www.objectmentor.com/resources/articles/isp.pdf | Same | Used [3] |
| 3 | https://cs.utexas.edu/~downing/papers/DIP-1996.pdf | WebFetch could not parse the compressed PDF | Recovered: saved binary, extracted the text locally with a Python zlib script, and found the statement verbatim |
| 4 | https://courses.cs.duke.edu/compsci307d/current/readings/dip.pdf | Same parse failure | Not needed (duplicate of #3) |
| 5 | https://openjdk.org/jeps/415 | HTTP 403 Forbidden | Search snippets + Oracle filters guide [19] |
| 6 | https://openjdk.org/jeps/441 | HTTP 403 Forbidden | Oracle Java 21 language guide [18] |
| 7 | https://www.cs.cornell.edu/andru/cs711/2002fa/reading/sagas.pdf | Scanned-image PDF, no extractable text | Concepts from [34], [55] |
| 8 | https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/ (×2, plus offset 30000) | Only site navigation returned; article body missing; offset beyond page length | Brooker Builders' Library article [62]; formulas left in E10 |
| 9 | https://www.brooker.co.za/blog/2015/03/21/backoff.html | Fetched OK but no formulas (not a failure; insufficient) | — |
| 10 | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ | 301 redirect to builder.aws.com | Followed the redirect successfully [62] |
| 11 | https://drdobbs.com/jvm/creating-and-destroying-java-objects-par/208403883?pgno=3 | getaddrinfo ENOTFOUND drdobbs.com | JLS [10] + own experiments [74]; book items left in E8 |
| 12 | https://wiki.sei.cmu.edu/confluence/x/_zZGBQ (CERT singleton rule) | read ECONNRESET | [10], [11], [74] |
| 13 | https://jakarta.ee/specifications/servlet/6.1/apidocs/jakarta.servlet/jakarta/servlet/filter (×2; second call sent by mistake with an empty prompt) | HTTP 404 | Corrected URL `.../Filter.html` succeeded [21] |
| 14 | https://www.engr.mun.ca/~dpeters/9874/Notes/patterns.pdf | WebFetch could not parse the PDF | Recovered by local text extraction (spaces lost, wording readable) [71] |
| 15 | https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html (first call) | Page truncated at 100k chars before §8.9 | Re-fetched with offset 200000; succeeded [10] |
| 16 | Wikipedia Flyweight/Memento pages | Fetched, but they lack the GoF intent text (insufficient, not an error) | GoF intents marked [72*] and in E7 |
