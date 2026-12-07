# Inventory — Design_Patterns_29Dec25.pdf (50 pages)

Phase 1, read-only. Sources: the extracted text file (2,480 lines, all read) and all 7 embedded images (all viewed). Claims marked "verify in Phase 2" come from my own knowledge and have not been checked against outside sources.
Tags: FACT = read directly from the PDF; OBS = observed in the extraction or images; HYPO = my judgement; REC = recommendation.

---

## 1. One-line description

Java-focused interview notes covering 16 of the 23 GoF design patterns (creational, structural, behavioural, each with a runnable-style Java example), the SOLID principles with violation/fix code pairs, and a non-GoF section on microservices architecture (monolith vs microservices, SOA, decomposition, Strangler, database-per-service, Saga, CQRS).

---

## 2. Topic index (every page accounted for)

| Pages | Topic | Subtopics |
|---|---|---|
| 1 | Intro: pattern categories | Definitions of Creational / Structural / Behavioural, with the list of patterns in each |
| 1–6 | **Singleton** (Creational) | Eager init (p1); lazy init, not thread-safe (p1–2); `synchronized` block (p2); double-checked locking (DCL) without volatile (p2); why DCL breaks because of reordering, and the `volatile` fix (p2–3); Bill Pugh holder idiom (p3); enum singleton (p3); breaking it with reflection, with demo and "output" (p3–4); general Java serialization: uses, risks, write/read code (p4–5); serializable singleton breaks on deserialization (p5–6); `readResolve()` fix, how it works and its "rules" (p6) |
| 6–7 | **Factory** (Creational) | Definition (really a "simple factory"); Computer/PC/Server example; static factory method; 3 advantages |
| 7–10 | **Abstract Factory** (Creational) | "Factory of factories"; industry/factory analogy; when to use (3 bullets); Vehicle booking example (Car: Micro/Mini/Mega, Bike: Sports/Normal), `AbstractFactoryVehicle`, `CarFactory`, `BikeFactory`, `VehicleFactoryProvider`. The text refers to a structure figure that is not in the PDF |
| 10–11 | **Builder** (Creational) | 3 problems with factories when there are many attributes; telescoping/setter alternatives; 4 steps to build a Bloch-style static nested builder; Computer/ComputerBuilder example |
| 11–13 | **Prototype** (Creational) | Intent; costly object creation (DB load); object must copy itself; deep copy example with `Employee implements Cloneable` |
| 13 | Shallow vs deep copy | Definitions; Player "shallow copy" example; deep copy points back to the Prototype example |
| 13 | Section header: Structural design patterns | — |
| 13–15 | **Adapter** (Structural) | Intent; also called Wrapper; problems without it / how it solves them; PaymentProcessor ← RazorpayAdapter → RazorpayGateway example, with output |
| 15–18 | **Bridge** (Structural) | Intent; Bridge vs Strategy (intent); problems: class explosion (N×M vs N+M), tight coupling, hard to extend; abstraction vs implementation; Shape/Color example, with output |
| 18–21 | **Decorator** (Structural) | Intent; Car example in prose; pizza analogy; subclass explosion; Coffee + Milk/Sugar example, with output; when to use (5 points); real-world use: `java.io` streams |
| 21–22 | **Proxy** (Structural) | GoF intent; protection proxy example `ExecuteCommandProxy` (admin check, blocks `rm`), with output |
| 22–24 | **Composite** (Structural) | Intent; file-system problem; leaf/composite/component; File/Directory example, with output; 4 advantages |
| 24 | Separator line ("#####") and section header: Behavioural design patterns | — |
| 24–27 | **Strategy** (Behavioural) | Intent; also called Policy; `Collections.sort(Comparator)`; vs Bridge; vs State; problems / solutions; Google Maps analogy; PaymentStrategy (CreditCard/UPI/Wallet) + PaymentContext example, with output |
| 27–29 | **State** (Behavioural) | Intent ("appears to change its class"); Fan OFF→LOW→HIGH analogy; when to use (4 points, Document Draft/Reviewed/Approved); FanState example, with output |
| 29–31 | **Chain of Responsibility** (Behavioural) | Intent; try/catch analogy; Info→Debug→Error logger chain example, with output |
| 32–34 | **Observer** (Behavioural) | GoF intent; Subject/Observer; `java.util.Observable`; JMS, MVC; "also called publish-subscribe"; JDK/servlet listener examples; YouTube-channel example, with output |
| 34–35 | **Iterator** (Behavioural) | GoF intent; Java Collections; custom `Iterator`/`Aggregate`/`Library`/`BookIterator` example (no output shown) |
| 35–37 | **Command** (Behavioural) | Intent; when to use (decoupling, undo/redo, queues/logging, dynamic configuration); components (Command, ConcreteCommand, Invoker, Receiver); Light/RemoteControl example (output in comments) |
| 37–42 | **SOLID principles** (not GoF) | SRP (p37–38), OCP (p38–39), LSP with the formal Liskov–Wing statement (p39–40), ISP (p40–41), DIP (p41–42); each has a "Violation" and an "Applied" code pair; Conclusion bullet summary (p42) |
| 42–44 | **Monolith vs Microservices** (not GoF: architecture) | Monolith definition and pros/cons (p42–43); Microservices definition and pros/cons (p43–44); comparison table (p44); 3 architecture figures |
| 45 | **SOA** vs Microservices; **microservice pattern taxonomy** | SOA definition; "Microservice is a form of SOA"; taxonomy figure of 27 patterns |
| 45–47 | **Decomposition patterns** | (a) By business capability (p45–46); (b) by transaction (p46); (c) by subdomain / DDD bounded contexts (p47) — each with scenarios, advantages and challenges |
| 47–48 | **Strangler pattern** | Origin of the name; Transform / Co-exist / Eliminate; features; advantages; drawbacks; which components to strangle first |
| 48–49 | **Database patterns** | (a) Database-per-service and its 3 variants (private tables / schema / server per service); (b) shared database (the anti-pattern debate); why joins and ACID are hard → CQRS and Saga |
| 49 | **Saga pattern** | Concept (local transactions, events, compensating transactions); choreography vs orchestration; benefits; challenges; 2 figures |
| 49–50 | **CQRS** | Definition; event-based sync between read and write DBs; when useful (3 points); separate read/write models and DBs; 1 figure. The document ends here |

### GoF coverage

The intro on p1 lists 22 patterns (Interpreter, the 23rd GoF pattern, is not listed at all).

| Category | Covered (pages) | Listed on p1 but missing | Not listed at all |
|---|---|---|---|
| Creational (5) | Singleton 1–6, Factory (Method) 6–7 *(shown as a simple factory)*, Abstract Factory 7–10, Builder 10–11, Prototype 11–13 | — | — |
| Structural (7) | Adapter 13–15, Bridge 15–18, Decorator 18–21, Proxy 21–22, Composite 22–24 | **Façade, Flyweight** | — |
| Behavioural (11) | Strategy 24–27, State 27–29, Chain of Responsibility 29–31, Observer 32–34, Iterator 34–35, Command 35–37 | **Mediator, Memento, Template Method, Visitor** | **Interpreter** |

**Total: 16 of 23 covered; 7 missing** (Façade, Flyweight, Mediator, Memento, Template Method, Visitor, Interpreter).

### Non-GoF content
- SOLID principles (p37–42).
- Architecture: monolith, microservices, SOA (p42–45).
- Microservice patterns explained in the text: Decompose by business capability, Decompose by transaction, Decompose by subdomain, Strangler, Database per service, Shared database, Saga, CQRS (p45–50).
- Microservice patterns that appear only in the p45 figure and have no text: Bulkhead, Sidecar, API Gateway, Aggregator, Proxy (microservice), Gateway Routing, Chained Microservice, Branch, Client-Side UI Composition, Event Sourcing, Log Aggregation, Performance Metrics, Distributed Tracing, Health Check, External Configuration, Service Discovery, Circuit Breaker, Blue-Green Deployment (**18 patterns with no text**).
- Not present anywhere (REC: consider for a 2026 interview guide): Transactional Outbox, Idempotent Consumer, API Composition, Retry/Backoff, Rate Limiter, Anti-Corruption Layer, Backends-for-Frontends, Two-Phase Commit (2PC is mentioned only by name on p46), the Null Object and Dependency Injection patterns (DI is in the Spring notes).

---

## 3. Artifacts

### 3a. Tables

| # | Page | Content | Notes |
|---|---|---|---|
| T1 | 44 | **Monolithic vs Microservices** (columns: Parameter, Monolithic, Microservices). 9 rows: Development Speed, Testing, Fault Isolation, Resource Utilization, Communication, Dependency Management, Deployment, Monitoring, Complexity | OBS: the extraction scrambled the column layout (cells wrap across lines, e.g. "Dependency / Management Tight coupling…"). It must be rebuilt by hand. The cleaned rows are below. |

T1 rebuilt:

| Parameter | Monolithic | Microservices |
|---|---|---|
| Development Speed | Slower due to the size and complexity. | Faster development of individual modules. |
| Testing | Comprehensive testing is more challenging. | Easier testing of smaller, independent modules. |
| Fault Isolation | A failure in one module can affect the entire system. | Failures are isolated, affecting only specific services. |
| Resource Utilization | Typically utilizes resources less efficiently. | Can allocate resources more optimally for each service. |
| Communication | Internal communication is simpler. | Requires well-defined communication protocols. |
| Dependency Management | Tight coupling can lead to version conflicts. | Easier management of dependencies with containerization. |
| Deployment | Requires the entire application to be deployed at once. | Allows for continuous integration and deployment. |
| Monitoring | Monitoring a single application is simpler. | Requires monitoring of multiple services. |
| Complexity | Easier to understand due to single code base. | More complex due to the distributed nature. |

There are no other real tables. These are structured lists that a page could turn into tables: the Command components (p35–36), the readResolve rules (p6), the three database-per-service variants (p48), choreography vs orchestration (p49), and the SOLID conclusion (p42).

### 3b. Figures / images (7 embedded; 1 referenced figure is missing)

| # | File | Page | What it shows | Adds info beyond the text? |
|---|---|---|---|---|
| I1 | Design_Patterns_p42_0.png | 42 | "Monolithic Architecture": a vertical stack of User Interface → Business Logic → Data Interface ↔ Database (two-way arrows) | Little. It gives a visual of the layers; the text does not name the layers. |
| I2 | Design_Patterns_p43_0.png | 43 | Microservices: Client → **API Gateway** → 4 Services (two of them chained Service→Service) inside a dashed "Microservices" box; "DevOps" people icons pointing at services; a "Management / Orchestration" box below | **Yes.** API Gateway, service-to-service calls and management/orchestration appear only here. |
| I3 | Design_Patterns_p44_0.png | 44 | Side by side: monolith (UI + Business Logic + Data Access Layer in one box, **one DB**) vs microservice architecture (UI fanning out to 6 microservices, **4 separate DBs** shown) | **Partly.** It shows each service having its own DB before the text introduces database-per-service. |
| I4 | Design_Patterns_p45_0.png | 45 | Taxonomy tree "Design Patterns for Microservices" with 5 columns. **Decomposition**: business capability, subdomain, transactions, Strangler, Bulkhead, Sidecar. **Integration** *(sic "Intergration")*: API Gateway, Aggregator, Proxy, Gateway Routing, Chained Microservice, Branch, Client-Side UI Composition. **Database**: DB per Service, Shared DB per Service, CQRS, Event Sourcing, Saga. **Observability**: Log Aggregation, Performance Metrics, Distributed Tracing, Health Check. **Cross-Cutting Concern**: External Configuration, Service Discovery, Circuit Breaker, Blue-Green Deployment | **Yes, a lot.** It names 27 patterns; the text explains only 8. Typo "Intergration" is inside the image. |
| I5 | Design_Patterns_p49_0.jpg | 49 | "SAGA Pattern": swimlanes Order / Payment / Inventory / Shipping / Notification. Success path: Create Order →1 Validate Payment →2 Update Inventory →3 Shipment →4 Notify →5 Complete Order. Failure at Update Inventory → Rollback Inventory →2' Cancel Payment →1' Cancel Order (red "Rollback" arrow; blue "Success Case" arrow) | **Yes.** It is the only worked Saga example with compensating steps. It implies choreography. |
| I6 | Design_Patterns_p49_1.png (also .jp2) | 49 | "Orchestration way of Saga pattern": same 5 lanes; a central **Orchestration** bar with two-way arrows to Create Order, Validate Payment, Update Inventory, Shipment, Notify and Complete Order; caption "Single point-of-failure" | **Yes.** It shows the orchestrator topology. The caption repeats the text's SPOF claim (see issue Q40). |
| I7 | Design_Patterns_p50_0.png | 50 | CQRS: UI → Command Service (Command Model) → Writes Storage; UI ↔ Query Service (Query Model) ↔ Reads Storage; "Sync" arrow from Writes to Reads | **Partly.** The text says "as seen in figure", so the figure is needed to understand the sync. |
| — (missing) | none | 8 | The text says "Refer the structure shown for a high-level view of Abstract Factory" and "unlike the structure shown below" | **Missing figure** (OBS: no image was extracted from p8). It was probably never pasted in, or was lost when the PDF was made. |

### 3c. Formulas / quantitative statements

| Page | Formula | Comment |
|---|---|---|
| 16 | Without Bridge: **N × M** subclasses; with Bridge: **N + M** classes | Good candidate for an interactive counter. |
| 39 | LSP (Liskov & Wing): "Let Φ(x) be a property provable about objects x of type T. Then Φ(y) should be true for objects y of type S, where S is a subtype of T." | The Φ symbol extracted correctly. |
| 2 | `rs = new Resource()` = 3 steps: allocate (default fields) → run constructor → assign reference | This is the basis of the DCL reordering explanation. |
| 20 | Decorator cost: 50.0 → +10 (Milk) = 60.0 → +5 (Sugar) = 65.0 | Worked numbers. |
| 38–39 | Discounts: FESTIVAL = amount × 0.10; LOYALTY = amount × 0.15 | OCP example. |

### 3d. Code blocks

There are **78 discrete code listings**, which make up **about 30 complete example programs**. Grouped by example:

| # | Pages | Listing(s) | Demonstrates | Output shown? |
|---|---|---|---|---|
| C1 | 1 | `Resource` eager singleton | Eager init; heavy fields in comments | — |
| C2 | 1–2 | `Resource` lazy | Not thread-safe lazy init (comment "thread1 and thread2") | — |
| C3 | 2 | `getResource()` with `synchronized (this)` | Synchronized lazy init (**does not compile**, see Q1) | — |
| C4 | 2 | DCL without volatile | Broken DCL | — |
| C5 | 2–3 | DCL with `private static volatile Resource rs` | Correct DCL (but still `synchronized(this)`) | — |
| C6 | 3 | `Holder` static nested class | Bill Pugh / initialization-on-demand holder | — |
| C7 | 3 | `class enum Resource { INSTANCE; … }` | Enum singleton (**syntax error**) | — |
| C8 | 4 | `ReflectionSingletonDemo` | Breaking a singleton with `getDeclaredConstructors()` + `setAccessible(true)` | Yes (made-up hash codes) |
| C9 | 5 | Write `MyObject` to `my_object.ser` | Basic serialization | — |
| C10 | 5 | Read from `my_object.ser` | Basic deserialization | — |
| C11 | 5 | `SerializedSingleton` (holder + `serialVersionUID`) | Serializable singleton | — |
| C12 | 5–6 | `SingletonSerializedTest` | Deserialization creates a second instance (prints 2 hash codes) | Described only |
| C13 | 6 | `protected Object readResolve()` | The fix | — |
| C14 | 6–7 | `Computer01`, `PC`, `Server`, `ComputerFactory.getComputer`, `FactoryDesignPattern` | Simple/static factory | No |
| C15 | 8–10 | `IVehicle`, `Car`, `Bike`, `MicroCar`/`MiniCar`/`MegaCar`, `SportsBike`/`NormalBike`, `AbstractFactoryVehicle`, `CarFactory`, `BikeFactory`, `VehicleFactoryProvider`, `AbstractFactoryDesignPattern` | Abstract factory (two-level factory selected by strings, covariant returns, downcast in client) | No |
| C16 | 10–11 | `BuilderDesignPattern`, `Computer` + `static class ComputerBuilder` | Bloch-style fluent builder | No |
| C17 | 12–13 | `Employee implements Cloneable` (`loadData`, overridden `clone`), `PrototypeDesignPattern` | Prototype with a hand-written deep copy of a List | **No** (the prints have no output) |
| C18 | 13 | `Player`, `ShallowCopy` | Labelled "shallow copy" but is reference aliasing (Q16) | No |
| C19 | 14–15 | `PaymentProcessor`, `OldPaymentProcessor`, `RazorpayGateway`, `RazorpayAdapter`, `AdapterDemo` | Object adapter (int → double, pay → makePayment) | Yes |
| C20 | 16–18 | `Color`, `RedColor`, `BlueColor`, `Shape`, `Circle`, `Rectangle`, `BridgeDemo` | Bridge | Yes |
| C21 | 19–20 | `Coffee`, `BasicCoffee`, `CoffeeDecorator`, `MilkDecorator`, `SugarDecorator`, `DecoratorDemo` | Decorator stacking | Yes |
| C22 | 21–22 | `ExecuteCommand`, `ExecuteCommandImpl`, `ExecuteCommandProxy`, `ProxyDesignPattern` | Protection proxy | Yes |
| C23 | 23–24 | `FileSystemComponent`, `File`, `Directory`, `CompositePatternDemo` | Composite tree | Yes (flat, no indentation) |
| C24 | 25–27 | `PaymentStrategy`, `CreditCardPayment`, `UpiPayment`, `WalletPayment`, `PaymentContext`, `StrategyDemo` | Strategy swapped at runtime with a setter | Yes |
| C25 | 28 | `if (status == DRAFT) … else if …` | Anti-example for State | — |
| C26 | 28–29 | `FanState`, `OffState`, `LowState`, `HighState`, `Fan`, `Main` | State machine with 3 states | Yes |
| C27 | 30–31 | `Logger` (abstract, INFO/DEBUG/ERROR), `InfoLogger`, `DebugLogger`, `ErrorLogger`, `LoggerChain`, `Main` | Chain of Responsibility (always forwards, Q30) | Yes |
| C28 | 32–34 | `ISubject`, `IObserver`, `SubjectImpl`, `ObserverImpl`, `ObserverDesignPattern` | Observer: register/unregister/notify | Yes |
| C29 | 34–35 | `Iterator`, `Aggregate`, `Book`, `Library`, `BookIterator`, `IteratorDesignPattern` | Custom iterator (raw `Object`) | **No** |
| C30 | 36–37 | `Command`, `Light`, `LightOnCommand`, `LightOffCommand`, `RemoteControl`, `CommandPatternDemo` | Command with invoker/receiver (no undo) | In comments |
| C31 | 37–38 | `UserService` (register + email) → `UserService` + `EmailService` | SRP violation → fix | — |
| C32 | 38–39 | `DiscountCalculator` with if/else → `DiscountStrategy`, `FestivalDiscount`, `LoyaltyDiscount` | OCP violation → fix via Strategy | — |
| C33 | 39–40 | `Bird.fly()` / `Ostrich` throws → `Bird` + `Flyable`, `Sparrow`, `Ostrich` | LSP violation → fix | — |
| C34 | 40–41 | `Worker{work,eat}` / `Robot` → `Workable`, `Eatable`, `Human`, `Robot` | ISP violation → fix | — |
| C35 | 41–42 | `UserService` uses `new MySQLDatabase()` → `Database` interface + constructor injection | DIP violation → fix | — |

The microservices section (p42–50) has no code.

---

## 4. Quality issues

Confidence: H = high, M = medium, L = low. "P2" = verify in Phase 2.

### 4a. Factual / technical errors

| ID | Page | Quote | Problem | Conf. |
|---|---|---|---|---|
| Q1 | 2, 3 | `public static Resource getResource() { synchronized (this) {` | `this` cannot be used in a static method, so this **does not compile**. It should be `synchronized (Resource.class)`. Affects 3 listings (C3, C4, C5). | H |
| Q2 | 2 | "As per Java memory model semantics, these 3 operations can occur in any order." | Overstated. Allocation always comes first. The real danger is that the reference can be **published** before the constructor's writes are visible to another thread. The fields also hold *default* values (0/false/null), not only null. | M |
| Q3 | 2 | "make the rs variable as volatile. This will tell the JVM not to reorder the statements." | Simplified. `volatile` creates a happens-before edge between the write and later reads (JSR-133, Java 5+). The note does not say that volatile DCL is only correct from Java 5. A good teaching point for the simulator. P2. | M |
| Q4 | 3 | `class enum Resource { INSTANCE; Resource() { … } }` | Syntax error: it should be `enum Resource`. | H |
| Q5 | 3 | "This can also be done using Enums. Even here, safe initialization and lazy loading is done by JVM." | Laziness only holds if nothing else touches the enum class first. More importantly, the note **leaves out the main reason to use an enum**: it is protected against reflection (`newInstance` throws `IllegalArgumentException: Cannot reflectively create enum objects`) and against serialization, which is Effective Java's recommended approach. The reflection and serialization sections that follow never say this. P2. | H (omission) |
| Q6 | 4 | `HashCode of instanceTwo: 9876543210` | `hashCode()` returns an `int` (maximum 2,147,483,647), so this output is impossible. It is made up. | H |
| Q7 | 4 | `ReflectionSingleton.instanceOne.hashCode()` | The class `ReflectionSingleton` is never defined (the rest of the section uses `Resource`). `main` does not declare or catch the checked exceptions from `newInstance()`, so it does not compile. | H |
| Q8 | 4 | "it is important to only break the singleton pattern when you are sure that it is necessary" | Odd advice. The useful point, how to **defend** against it (constructor guard throwing when the instance exists, or use an enum), is missing. | M |
| Q9 | 4–5 | Serialization "risks": versioning, "intercepted and modified by an attacker" | Leaves out the main risk: **deserializing untrusted data is a remote-code-execution class of vulnerability** (OWASP). Modern advice is to avoid native Java serialization or use serialization filters (JEP 290; JEP 415 context-specific filters in Java 17). This is outdated for Dec 2026. P2. | H |
| Q10 | 5 | "In distributed systems, most of the times we need to make use of Serializable interface, which needs to be implemented in Singleton class so that it can be stored in the state of a file system." | The reasoning is unclear and misleading. Serializing a singleton is unusual; distributed systems normally use JSON/Protobuf, not Java serialization. | M |
| Q11 | 6 | "Method signature must be: protected Object readResolve()" | Wrong. The spec allows **any access modifier**: `ANY-ACCESS-MODIFIER Object readResolve() throws ObjectStreamException`. `private` is common for final singleton classes. P2. | H |
| Q12 | 6 | "readResolve() is invoked internally by the JVM itself" | It is called by the serialization runtime (`ObjectInputStream`), not the JVM itself. The note also misses that the singleton's instance fields should be `transient` (or use an enum), otherwise a crafted stream can still leak the second instance (Effective Java item on readResolve). P2. | M |
| Q13 | 6 | "The factory design pattern is used when we have a superclass with multiple sub-classes and based on input, we need to return one of the sub-classes." | This describes the **Simple Factory idiom**, not GoF **Factory Method**. Factory Method means "define an interface for creating an object, but let subclasses decide which class to instantiate" (creator subclasses override a factory method). Interviewers often probe this difference. | H |
| Q14 | 7–10 | "abstract factory design pattern allows us to create a factory of factories"; example `CarFactory`/`BikeFactory` each returning one product chosen by a string | GoF intent is "an interface for creating **families of related or dependent objects**". Here each concrete factory makes one product hierarchy, so it is really two simple factories behind a provider. A typical example is a UI theme family (Button + Checkbox) or Car + Engine + Tyre. The client also has to downcast (`(Car) megaCarFactory.getVehicle(...)`), which defeats the abstraction. | H |
| Q15 | 10 | "Builder pattern was introduced to solve some of the problems with Factory and Abstract Factory design patterns when the Object contains a lot of attributes." | Historically inaccurate. GoF Builder's intent is "separate the construction of a complex object from its representation so the same construction process can create different representations" (with a Director). What the note shows is **Bloch's Builder** (Effective Java), a fix for telescoping constructors. Both are worth teaching, labelled correctly. P2. | M |
| Q16 | 13 | `Player dup = og; // Shallow copy` | **Wrong.** This is reference assignment (aliasing): no new object is created. A shallow copy creates a *new* object whose fields reference the *same* nested objects (e.g. the default `super.clone()`). This contradicts the definition the note itself gives just above ("A shallow copy creates a new object…"). | H |
| Q17 | 12 | "Prototype design pattern uses java cloning to copy the object." | Not required. Copy constructors or copy factories are the usual advice (Effective Java advises against `Cloneable`). The example's `clone()` never calls `super.clone()` and declares an unnecessary `throws CloneNotSupportedException`, which goes against `Object.clone` conventions. P2. | M |
| Q18 | 18 | "In java, we use inheritance or composition to extend the behaviour of any object. But this is done at compile time… we cannot add or remove any new functionality at runtime." | Contradicts itself. Decorator *is* composition: wrapping happens at runtime. Only inheritance is fixed at compile time. | M |
| Q19 | 24–25 | "in strategy pattern strategy is passed as argument to the method and context object doesn't have any variable to store it" | Contradicted by the note's own example (p26: `PaymentContext` stores `private PaymentStrategy strategy` and has `setStrategy`) and by GoF, where the Context keeps a reference to a Strategy. The real State vs Strategy difference: states know about each other and trigger transitions; strategies are chosen from outside and are independent. | H |
| Q20 | 28 | "You want to add new states without modifying existing code — State Pattern follows Open–Closed Principle." | Partly true. Adding a state usually means editing the transitions in existing states (e.g. HighState → new state). | L |
| Q21 | 29 vs 30 | Definition: "until one of them handles it … the first handler capable of processing it handles it → others do nothing" vs code: `if (this.level == level) write(...); if (next != null) next.log(...)` | The code **always forwards**, even after handling, so it implements the "every handler gets a look" (pipeline) variant, not the stopping variant it defines. The output looks the same only because levels are matched by exact equality. Also, real loggers use thresholds (level ≥ min). | H |
| Q22 | 29 | try/catch analogy: "If the catch block cannot process it, it forwards the request to next object" | Loose analogy. Catch-clause selection is type matching done by the JVM, not handler objects forwarding the request. Better JDK/Jakarta examples: `jakarta.servlet.FilterChain`, the Spring Security filter chain. | L |
| Q23 | 32 | "Java provides inbuilt platform … java.util.Observable class and java.util.Observer interface. However, it's not widely used because…" | **Outdated.** Both have been `@Deprecated` since **Java 9** (not thread-safe, not serializable, notification order unspecified). The page should say "deprecated, use `java.beans.PropertyChangeListener`, `java.util.concurrent.Flow` (Java 9), or listeners/events (Spring `ApplicationEvent`)". P2. | H |
| Q24 | 32 | "Observer design pattern is also called as publish-subscribe pattern" | Imprecise. In Observer the subject knows its observers directly. Pub/Sub adds a broker/topic so publishers and subscribers do not know each other (e.g. Kafka). This is a common interview question. | M |
| Q25 | 32 | `javax.servlet.http.HttpSessionBindingListener`, `Javax.servlet.http.HttpSessionAttributeListener` | Outdated package names: since Jakarta EE 9 (and Spring Boot 3 / Spring 6) these are `jakarta.servlet.http.*`. "Javax" is wrongly capitalised. `java.util.EventListener` is a marker interface in `java.util`, not something "in Swing". | M |
| Q26 | 35 | `public Object next() { if (this.hasNext()) return booksList.get(index++); return null; }` | Breaks the `java.util.Iterator` contract, which says to throw `NoSuchElementException`. The custom `Iterator` interface hides `java.util.Iterator`; it uses raw `Object` plus a cast (pre-Java 5 style). REC: use `Iterator<T>` + `Iterable<T>` so for-each works. | M |
| Q27 | 37 | SRP: "a class should do only one thing" | Robert C. Martin separates these: "do one thing" is for functions; SRP is "one reason to change" (one actor). The note mixes the two. P2. | M |
| Q28 | 39 | LSP: "Simply put, it extends the Open/Closed principle" | Questionable framing (LSP is about behavioural subtyping). | L |
| Q29 | 42 | "Monoliths are usually seen as an older … although many businesses still need to start using monolithic architecture." | Garbled sentence that makes no sense (probably meant "still benefit from starting with a monolith"). | M |
| Q30 | 43 | "Difficult to scale: … new processing resources must be provided all at once, a technique known as vertical scaling" | Monoliths *can* scale horizontally (multiple identical instances behind a load balancer). The real limit is that you cannot scale **components** independently. | H |
| Q31 | 43 | "Horizontal scaling costs less than vertical scaling and allows an application to expand endlessly." | Overclaim: there are limits from coordination and data, and the extra cost of distributed systems. | M |
| Q32 | 43 | Monolith con: "Single point of failure" | Partly true. Monoliths can run replicas; the real point is that a fault or memory leak in one module takes down the whole process. | M |
| Q33 | 42–44 | p42: "Monolithic programs are typically faster to create and deploy"; p43: "Easier to test: Monoliths are sometimes simpler to test"; vs table p44: Development Speed "Slower due to the size and complexity" (monolith), Testing "Easier testing of smaller, independent modules" (microservices) | **Internal contradiction** between the prose and the table. | H |
| Q34 | 44 | Table: Deployment – microservices "Allows for continuous integration and deployment" | Implies monoliths cannot do CI/CD, which is false. "Easier management of dependencies with containerization" is also dubious. | M |
| Q35 | 45 | "SOA will divide up large software packages into several tiny, interconnected business units… SOA is a design pattern, while Microservice is a methodology for implementing SOA" | SOA services are typically **coarse-grained** (often joined by an ESB), not tiny. SOA is an architectural style, not a "design pattern". The note is missing the key differences (ESB/smart pipes vs dumb pipes, shared vs private data, governance). P2. | M |
| Q36 | 45 (img) | Taxonomy puts **Bulkhead** and **Sidecar** under "Decomposition Patterns" | Bulkhead is a resilience pattern; Sidecar is a deployment/infrastructure pattern. The figure's grouping is questionable (it is from a third-party source). | M |
| Q37 | 48–49 | Shared database "Benefits: Better isolation and scalability; Reduced complexity and coupling; Improved performance; Easier maintenance" | **Copied word for word** from database-per-service (p48) and **wrong** for a shared DB, which *increases* coupling and *reduces* isolation. The next paragraph even calls a shared DB an anti-pattern. | H |
| Q38 | 49 | "The database maintains ACIDITY and ATOMICITY. Each database should have a replica" | Redundant (Atomicity is the A in ACID) and shouty capitals. "Each database should have a replica" is a general HA point, not part of this pattern. | M |
| Q39 | 49 | Saga "ensure atomicity…"; "This pattern is thus used to achieve transaction property (ACID) in DB per service pattern." | **Incorrect.** Sagas give **eventual consistency**. They lack **Isolation** (intermediate states are visible) and give only semantic atomicity through compensation; they are often summarised as "ACD". The note misses the countermeasures (semantic locks, commutative updates, pivot/retriable transactions) and the **Transactional Outbox** / idempotency needed to publish events reliably. P2. | H |
| Q40 | 49 (text + img) | Orchestration: "Simpler to manage but introduces a single point of failure" | Commonly repeated but simplified. The orchestrator is usually stateless or persists its state and can be replicated (workflow engines such as Temporal or Camunda). The SPOF claim should be qualified. P2. | M |
| Q41 | 49 | "Each transaction updates data and publishes an event that triggers the next step" | True for choreography. In orchestration the orchestrator sends *commands* and receives replies. The concept section mixes the two styles. | L |
| Q42 | 50 | "The CQRS pattern uses separate read and write databases." | CQRS separates the **models**. Separate datastores are optional (Greg Young / Fowler). Not mentioned: eventual consistency of the read side / read-your-own-writes, and the usual pairing with **Event Sourcing** (which is in the figure but never explained). P2. | M |
| Q43 | 49 | "Query join … is overcome using CQRS pattern" | Only one option; **API Composition** is the other standard answer (microservices.io). | L |
| Q44 | 21–22 | Proxy: `if (user.equals("John") && pwd.equals("hello")) isAdmin = true;` and `cmd.trim().startsWith("rm")` | Toy example, but it teaches anti-patterns: hard-coded credentials, a deny-list check that is trivially bypassed (`/bin/rm`, `sudo rm`, `;rm`). The page should say so. | M |
| Q45 | 47 | Subdomain advantages: "Resilience: Faults or failures in one microservice will not affect the rest of the system" | Overclaim (cascading failures are exactly why Circuit Breaker and Bulkhead exist; both are named in the figure but not explained). | M |

### 4b. Text-extraction glitches (OBS)

| Page | Quote | Glitch |
|---|---|---|
| 32 | "one -to-many", "changes st ate", "inbuilt p latform", "Java Message Serv ice", "Observer design pattern  is one of the  behavioural" | Words split by stray spaces; double spaces (justified text). Fix by hand. |
| 18 | `Pizza / CheesePizza / CheesePizzaWithOlives …` (each line starts with a lost glyph) | Sub-bullet glyph (probably Wingdings "§") lost. The hierarchy is flat in the text. |
| 25 | " You choose a strategy:" | Leading glyph lost (probably an emoji or icon). |
| 44 | The comparison table | Columns wrapped and merged across lines; rebuilt in §3a. |
| 1–37 (code) | Varying indentation, e.g. `       // field2 = DB/IO object`, `     \n   public Employee(...)`, `       Player dup = og;` | Indentation lost or shifted in code listings. Code must be reformatted, not copied as-is. |
| 5–6, 10–11 | `SerializedSingleton`, `Computer` builder | All indentation stripped (flush-left code). |
| 6 | `SingletonSerializedTest` | No closing `}` for the class (only the `main` brace). The listing is truncated. |
| 24 | "###############…" | A separator line made of `#` characters, kept as text. |
| 33–34 | Observer output lines wrap ("…New video on Docker is \n now available") | The wrap is a layout artifact, not real output. |

### 4c. Typos / wording

| Page | Quote | Fix |
|---|---|---|
| 6 | "//deserailize from file to object" | deserialize |
| 10 | "until unless all the attributes are set" | unless |
| 12 | "Himler" | Himmler (but see Q46: replace the data entirely) |
| 34 | "Iterator design pattern in one of the behavioural patterns" | is one of |
| 32 | "Javax.servlet" | javax (and now jakarta) |
| 42 | "'Open to extension, Close to modification' principle" | Open for extension, closed for modification |
| 45 img | "Intergration Patterns" | Integration |
| 2 | "this statement comprises of 3 parts" | comprises 3 parts |
| 10 | `// TODO Auto-generated method stub` | IDE leftover in the code |
| 6 | "Computer01" | Odd class name (probably avoids a clash with the Builder's `Computer`) |
| 8 | "10+ lacs", "3+ lacs" | Indian numbering ("lakh"). Fine for the author; may need a gloss. |
| several | "is also called as", "make the rs variable as volatile" | Minor grammar (Indian-English "called as"). |

### 4d. Content-sensitivity / privacy

| ID | Page | Quote | Problem | Conf. |
|---|---|---|---|---|
| Q46 | 12–13 | `empList.add("Eichmann"); … "Goering"; "Hitler"; "Himler"` … `empList2.add("Nazi")`; `empList3.remove("Hitler")` | Names of Nazi leaders used as sample "employee" data. This is inappropriate for a published learning page; **replace with neutral names**. | H |
| Q47 | 27, 33 | `new UpiPayment("amiz@upi")`, `new ObserverImpl("Amiz")` | The author's first name appears in sample data. Harmless, but replace with neutral names if the page might be shared. | L |

### 4e. Outdated as of Dec 2026 (in addition to Q9, Q23, Q25)

| Page | Item | Note |
|---|---|---|
| 1–6 | Singleton section | Does not mention that DI containers (Spring singleton scope) are the usual modern way to get a single instance, or that singletons make testing harder (hidden global state). |
| 10–11 | Builder | Does not mention **Java records** (Java 16+), Lombok `@Builder`, or immutability (the `Computer` fields are not `final`). |
| 5 | Serialization code | No try-with-resources (Java 7+). |
| 24–27 | Strategy | Does not mention that strategies are often lambdas/functional interfaces (Java 8+), e.g. `Comparator`. |
| 27–29 | State | Does not mention enum-based state machines, or sealed interfaces + pattern-matching `switch` (Java 21) as a modern alternative. |
| 32 | Observer | `java.util.Observable` is deprecated (Q23); the reactive `Flow` API is not mentioned. |
| 35–37 | Command | Does not mention `Runnable`/`Callable` as built-in command objects. |
| 21–22 | Proxy | Does not mention JDK dynamic proxies (`java.lang.reflect.Proxy`), CGLIB/ByteBuddy, or Spring AOP proxies. |

### 4f. Thin explanations / missing worked examples

| Page | Topic | Gap |
|---|---|---|
| 3–6 | Singleton breaking | Covers reflection and serialization, but **cloning** is only mentioned (p6) and never shown. There are no countermeasure listings (constructor guard, `clone()` throwing). Multiple class loaders are not mentioned. |
| 6–7 | Factory | No GoF Factory Method example (creator subclass). No output. |
| 12–13 | Prototype | No output shown, and no shallow-clone counter-example using `super.clone()`. |
| 13–15 | Adapter | No class vs object adapter distinction. No JDK examples (`Arrays.asList`, `InputStreamReader`). |
| 21–22 | Proxy | Only the protection proxy. Virtual, remote and caching proxies missing; **Proxy vs Decorator vs Adapter** comparison missing (a common interview question). |
| 35–37 | Command | Undo/redo is listed as the main use case, but the example has no `undo()`. The text mentions TV/stereo but the code uses Light. |
| 34–35 | Iterator | No output; no fail-fast/`ConcurrentModificationException` discussion (see the Data_Structures and Java notes). |
| 32–34 | Observer | Not thread-safe; `ConcurrentModificationException` if an observer unregisters during notify; push vs pull models; memory leaks from listeners that are never unregistered. |
| 45–47 | Decomposition | The scenario lists are single words ("Agile development.", "Scalability."). No concrete service-boundary example. |
| 47–48 | Strangler | The core mechanism, a **routing facade / proxy (API gateway) in front of the monolith**, is missing. The drawbacks list is 4 bare words. |
| 49 | Saga | No code or sequence detail beyond the figure. No outbox, idempotency, or timeouts. |
| 50 | CQRS | Ends abruptly. No Event Sourcing. No consistency or staleness discussion. |
| 45 | Taxonomy | 18 named patterns have no text (Circuit Breaker, API Gateway, Service Discovery, etc. are standard interview topics). |
| — | General | No "when *not* to use" for most patterns. No UML class diagrams for any GoF pattern. No pattern-comparison summary table. |

### 4g. Internal duplicates

| Pages | Duplicate |
|---|---|
| 4 & 5 | "Serialization is a powerful tool that can be used to make Java applications more flexible and reusable…" appears twice (filler). |
| 24 & 25 | The Strategy intent is restated twice ("allows an object to choose from multiple algorithms…" and "allows you to change the behaviour (algorithm) of an object at runtime…"). |
| 15 & 24 | The Bridge vs Strategy paragraph is copied almost word for word ("The difference between the two is the intent…"). This is fine for cross-referencing but should be merged into one comparison card. |
| 48 & 49 | The benefits list for database-per-service is copied into shared-DB (Q37). |
| 47 | "Improved scalability and predictability" and "Scalability" both appear in the same advantages list. |
| 37 | The SRP definition is repeated 3 times in one paragraph. |
| 38 | The OCP definition is repeated twice. |
| 2–3 | The DCL listing appears twice (without and with volatile). This is intentional for teaching, so the page should show it as a diff. |
| 1–3 | `Resource` with the same commented "heavy object" fields is repeated in 5 listings. |

---

## 5. Overlaps with other PDFs in the set

Found by keyword search of the other extracted texts. Page numbers refer to those PDFs.

| Topic here (page) | Other PDF (page) | Relation / risk |
|---|---|---|
| Singleton (1–6) | **Java** p9 ("Static classes can also be used to implement … Singleton … Factory"); **Java** p57–58 (Singleton vs Immutable class table) | Complementary. Check that the Java p9 claim (static class ⇒ Singleton) is consistent. |
| Singleton (1–6) vs DI-managed singletons | **Spring** p1, p15 (bean scopes: Singleton is the default, one per IoC container; Prototype scope) | **Possible confusion.** Spring "singleton" means one per container, not per JVM/classloader, and Spring "prototype" scope is not the GoF Prototype pattern. The page should link these with a "not the same thing" note. |
| volatile / DCL / JMM (2–3) | **Java** p25 (volatile, AtomicInteger), p27 (happens-before, JMM) | Strong overlap; this is the prerequisite. Java p25 says volatile reads come "from main memory, not from CPU registers", a simplification that interacts with Q3. Check that both explanations agree. |
| Serialization, `serialVersionUID`, `readObject` (4–6) | **Java** p20–21 (serialization rules, transient, serialVersionUID cases) | Duplicate topic. Merge, and make the security warning (Q9) consistent. |
| Prototype / cloning, shallow vs deep (11–13) | **Java** p5 (defensive deep copy for immutables), p56–58 (`Cloneable` rules, `super.clone()`, Shallow vs Deep table) | **Contradiction risk.** The Java notes' Shallow vs Deep table (p58: "copy and original share references to nested objects") is correct. This PDF's p13 example (`dup = og`) is wrong (Q16). The Java notes use `super.clone()`; this PDF does not (Q17). |
| Factory / Abstract Factory (6–10) | **Spring** p1, p6–7 (`BeanFactory`, `DefaultListableBeanFactory`); **Hibernate** (`SessionFactory`, ~69 "Factory" mentions); **Java** p66 (`ThreadFactory`, `Thread.ofVirtual().factory()`) | Good real-world examples to link from the Factory card. |
| Builder (10–11) | **Java** (`Thread.ofVirtual()` builder p66; StringBuilder); **Hibernate** (Criteria/`CriteriaBuilder`) | Real-world builder examples to cross-link. |
| Proxy (21–22) | **Spring** p23–25 (AOP is proxy-based: Caller → Proxy → Aspect → Target; self-invocation bypasses the proxy); **Hibernate** p7, p9 (`getReference`/`load` return a lazy proxy); **JUnit_Mockito** p5 (Mockito generates dynamic proxies) | Strong overlap: the best real-world Proxy examples in the set. Link them, and add virtual/remote/dynamic proxy types. |
| Iterator (34–35) | **Data_Structures** p13–14 (custom HashSet with inner `HashSetIterator implements Iterator<T>`, proper generics); **Java** (multiple Iterator mentions, ~31 hits; fail-fast) | The Data_Structures version is better (generic, implements `remove`) and could replace this example. |
| Command (35–37) vs CQRS "command" (50) | — (same PDF) | Terminology clash: the GoF Command object vs CQRS write-side "commands". Add a note. |
| Observer / pub-sub (32–34) | **Apache_Kafka** p1 ("publish-subscribe messaging system"); **Java** p67–68 (async microservice communication: queue vs Pub/Sub, Kafka/RabbitMQ/SNS, "Event Sourcing/Notifications") | **Contradiction risk** around "Observer = pub/sub" (Q24). Kafka is broker-mediated pub/sub. Use it to show the difference. |
| Strategy (24–27) | **Hibernate** (fetch/inheritance/ID-generation "strategies", ~11 hits); **Database** ("strategy" ~4 hits) | Naming overlap only (configurable algorithms); good "Strategy in the wild" links. |
| Template Method (missing here) | **Spring** (JdbcTemplate/RestTemplate-style "Template" mentions, 3 hits, mostly view templates on p20) | Spring's `*Template` classes are a standard Template Method / callback example; useful if Template Method is added. |
| DIP (41–42) | **Spring** p1, p3 (DI defined as "a design pattern"; IoC container) | Strong overlap. DIP (a principle) vs DI (a technique) vs IoC (a broader idea) is a classic interview distinction. Explain all three in one place. |
| UML / OOP relationships (implicit throughout) | **Java** p60 (Association, Aggregation, Composition with UML notation table) | Prerequisite; reuse it for the UML diagrams of patterns. |
| Microservices, monolith (42–45) | **Java** p23 (G1 GC for microservices), p65, p67 (virtual threads for API gateways/microservices); **Database** p6 ("CA type databases are generally the monolithic") | Light overlap. |
| Saga / 2PC / ACID (46, 48–49) | **Database** p5–6 (CAP theorem, CAP vs ACID); **Apache_Kafka** p2 (delivery semantics: exactly-once is "very difficult to achieve"; consumer groups/offsets) | Prerequisite and reinforcement. Use Kafka exactly-once/idempotency to fill the outbox/idempotency gap. Check that the ACID wording agrees with the Database notes (Q39). |
| Event Sourcing (figure only, p45) | **Java** p68 (mentions "Event Sourcing/Notifications") | Both mentions are shallow; neither PDF explains it. |
| Circuit Breaker, Service Discovery, API Gateway (figure only, p43/p45) | **Spring**: no hits for circuit breaker, gateway, Eureka or Resilience4j | **Gap across the whole set.** No PDF covers these. |

---

## 6. Prerequisites per major topic

| Topic | Prerequisites (and where they live in the set) |
|---|---|
| Pattern categories (p1) | OOP basics: classes, interfaces, abstract classes, inheritance, polymorphism, composition vs inheritance (Java PDF; UML relationships Java p60) |
| Singleton (1–6) | static members; private constructors; class-loading/initialization order (for Bill Pugh / enum); threads and `synchronized`; **Java Memory Model, `volatile`, happens-before** (Java p25, p27); reflection API; Java serialization (Java p20–21); `Cloneable` (Java p56–57); enums |
| Factory / Abstract Factory (6–10) | Interfaces and abstract classes; polymorphism; covariant return types; `switch` on strings; loose coupling ("program to an interface") |
| Builder (10–11) | Static nested classes; constructor overloading (telescoping problem); method chaining / fluent APIs; immutability (Java p5–6) |
| Prototype + shallow/deep copy (11–13) | References vs objects (aliasing); `Object.clone()` / `Cloneable`; `CloneNotSupportedException`; collections (ArrayList); mutable vs immutable (String) |
| Adapter (13–15) | Interfaces; composition (has-a); type conversion |
| Bridge (15–18) | Abstract classes; composition over inheritance; combinatorics (N×M vs N+M); ideally Strategy first (for the comparison) |
| Decorator (18–21) | Interfaces; composition; delegation; recursion (stacked wrappers); `java.io` streams |
| Proxy (21–22) | Interfaces; delegation; access control; optionally reflection / dynamic proxies; Spring AOP (Spring p23–25) |
| Composite (22–24) | Recursion; trees; `List`; polymorphism |
| Strategy (24–27) | Interfaces; polymorphism; `Comparator`/`Collections.sort`; lambdas (for the modern form); OCP |
| State (27–29) | Strategy; finite-state machines; circular class references (state ↔ context) |
| Chain of Responsibility (29–31) | Linked lists (next pointer); recursion; abstract classes; exceptions (for the analogy) |
| Observer (32–34) | Interfaces; collections; callbacks/listeners; optionally threads (thread safety); messaging/pub-sub (Kafka, Java p67–68) for the comparison |
| Iterator (34–35) | Collections Framework; `java.util.Iterator`/`Iterable`; generics; fail-fast iterators (Data_Structures p13–14, Java) |
| Command (35–37) | Interfaces; encapsulation; queues/stacks (for undo/redo); `Runnable` |
| SOLID (37–42) | All OOP basics; Strategy (used in the OCP fix); interfaces; constructor injection / DI (Spring p1–3); subtyping and contracts (LSP) |
| Monolith vs Microservices (42–45) | Layered architecture; HTTP/REST; deployment basics; vertical vs horizontal scaling; load balancing; containers |
| SOA (45) | Microservices basics; ESB / messaging concepts |
| Decomposition patterns (45–47) | Domain-Driven Design basics (domain, subdomain, bounded context); business capability modelling; transactions |
| Strangler (47–48) | Monolith vs microservices; routing/API gateway / reverse proxy; incremental migration; testing |
| Database-per-service / Shared DB (48–49) | Relational DBs, schemas, joins (Database PDF); coupling; ACID (Database p6) |
| Saga (49) | ACID and isolation levels; 2PC; CAP / eventual consistency (Database p5–6); messaging/events (Kafka); idempotency and delivery semantics (Kafka p2); compensation |
| CQRS (49–50) | Database-per-service; read/write workload differences; events/messaging; eventual consistency; GoF Command, to avoid the terminology clash |

Suggested learning order: OOP/UML → Creational (Factory → Abstract Factory → Builder → Prototype → Singleton last, because it needs JMM) → Structural (Adapter → Decorator → Proxy → Composite → Bridge) → Behavioural (Strategy → State → Command → Observer → Iterator → CoR) → SOLID (or SOLID first) → Monolith/Microservices → Decomposition → Strangler → DB patterns → Saga → CQRS.

---

## 7. Candidate interactive visuals / simulators

| # | Visual | Content it serves | Interaction | Priority |
|---|---|---|---|---|
| V1 | **Pattern picker decision tree** | All 16 GoF (+ the 7 missing as stubs) | Answer "Do you need to…?" questions (create objects? one instance? many optional params? incompatible interface? add behaviour at runtime? swap algorithms? notify many?) → recommended pattern + link to card | High |
| V2 | **UML class-diagram toggle per pattern** | Every GoF card | Render the class diagram (SVG) for the note's own example; toggle "role names" (Context/Strategy/ConcreteStrategy) vs "example names" (PaymentContext/UpiPayment); highlight the code listing class on hover | High |
| V3 | **Singleton race-condition simulator** | p1–3 | Two thread lanes stepping through `getResource()`; choose the variant (lazy / synchronized / DCL / DCL + volatile / holder / enum); step-by-step shows both threads passing the null check, and with DCL without volatile shows **reordering**: reference published before the constructor runs, so thread 2 sees default fields. Includes a "fix compile error: `Resource.class`" callout (Q1) | High |
| V4 | **"Break the Singleton" lab** | p3–6 | Pick an attack (reflection / serialization / clone) × a defence (none / readResolve / constructor guard / enum) → result matrix (same instance? exception?) | Medium |
| V5 | **Shallow vs deep vs alias visualiser** | p11–13 (fixes Q16) | Heap diagram: boxes and arrows for `og`, `dup`; buttons "assign reference", "shallow clone", "deep clone"; then mutate a nested list and watch which arrows share | High |
| V6 | **Builder playground** | p10–11 | Toggle optional fields → live fluent-chain code + the resulting object; contrast with a telescoping-constructor call showing argument-order mistakes | Low |
| V7 | **Bridge class-explosion counter** | p15–18 formula | Sliders for N shapes and M colours → shows N×M subclass grid vs N+M with bridge | Medium |
| V8 | **Decorator stacker** | p19–21 | Drag add-ons (Milk, Sugar, Whipped Cream) onto a coffee; nested wrapper boxes; running description and cost (50 → 60 → 65); reorder to show order sensitivity; real-world sidebar `new BufferedInputStream(new FileInputStream(...))` | High |
| V9 | **Proxy gatekeeper** | p21–22 | Enter user/password + command → watch the call stop at the proxy or pass to the real object; a "try to bypass" box (`/bin/rm`) to show why deny-lists fail (Q44) | Medium |
| V10 | **Composite tree explorer** | p22–24 | Expandable file tree; calling `showDetails()` on any node animates the recursive traversal; add/remove nodes | Medium |
| V11 | **Strategy switcher** | p24–27 | Pick payment method at runtime → same `makePayment()` call, different output; side panel shows the if/else version it replaces | Medium |
| V12 | **State machine (Fan / Document)** | p27–29 | State diagram OFF→LOW→HIGH→OFF; "press button" animates the transition and the current state class; optional Draft→Reviewed→Approved extension | High |
| V13 | **Chain of Responsibility request flow** | p29–31 | Send a request with a level; it hops Info → Debug → Error; toggle "stop when handled" vs "always forward" (shows the Q21 discrepancy); toggle "threshold (≥)" semantics like real loggers | High |
| V14 | **Observer notification step-through** | p32–34 | Subject (YouTube channel) + observer avatars; register/unregister, post a message → animated fan-out in list order; then "Pub/Sub mode" adds a broker/topic box between them (Q24; links to Kafka notes) | High |
| V15 | **Iterator cursor** | p34–35 | Array of books with a moving `index` cursor; `hasNext`/`next` buttons; at the end shows `NoSuchElementException` (correct contract) vs `null` (note's version) | Low |
| V16 | **Command remote with undo/redo** | p35–37 (fills a gap) | Buttons create command objects pushed onto a history stack; Undo/Redo pops them; shows Invoker/Command/Receiver highlighting | Medium |
| V17 | **SOLID violation spotter** | p37–42 | Show a code snippet → learner picks which principle is violated → reveal the "Applied" refactor as a diff (5 pairs already in the notes) | High |
| V18 | **Pattern comparison cards** | p15, p24–25, plus missing Proxy/Decorator/Adapter | Side-by-side flip cards: Strategy vs State vs Bridge; Proxy vs Decorator vs Adapter; Factory Method vs Simple Factory vs Abstract Factory; Observer vs Pub/Sub | High |
| V19 | **Monolith → Microservices scaling sim** | p42–44 (corrects Q30, Q33) | One load slider; the monolith scales by cloning the whole box (horizontal) or growing it (vertical); microservices scale only the hot service; plus the cleaned comparison table T1 with "myth/nuance" toggles | Medium |
| V20 | **Microservice pattern map** | p45 figure | Clickable rebuild of the 27-pattern taxonomy; covered patterns open their card; uncovered ones are greyed "not yet covered" (makes the gap visible) | Medium |
| V21 | **Strangler migration timeline** | p47–48 | Slider over time: a routing facade sends a growing share of routes to new services while monolith modules fade out (Transform → Co-exist → Eliminate) | Medium |
| V22 | **Saga simulator** | p49 + figures I5/I6 | Order → Payment → Inventory → Shipping → Notify; choose where to inject a failure → watch compensations run in reverse (2', 1'); toggle choreography (event bus) vs orchestration (central coordinator); show the visible intermediate states (the missing "I" in ACID, Q39) | High |
| V23 | **CQRS sync-lag demo** | p50 + figure I7 | Write via the command side → event → read model updates after a configurable delay; a query issued during the lag returns stale data (eventual consistency) | Medium |
| V24 | **Quiz / flashcards** | All | Intent-to-pattern matching; "which JDK class uses which pattern" (BufferedInputStream → Decorator, Comparator → Strategy, Iterator → Iterator, Proxy → Spring AOP) | Medium |

---

## Appendix: counts

- Pages: 50 (all accounted for in §2).
- Code listings: 78 discrete blocks in about 35 example groups (C1–C35); 0 code in p42–50.
- Embedded images: 7 (p42, p43, p44, p45, p49 ×2, p50); 1 referenced figure missing (p8).
- Tables: 1 (p44, scrambled in extraction, rebuilt above).
- Formulas: 2 formal (N×M vs N+M on p16; LSP Φ on p39) plus 3 worked numeric/sequence items.
- Quality issues logged: 47 numbered (Q1–Q47), plus extraction, typo, outdated, thin-content and duplicate tables.
