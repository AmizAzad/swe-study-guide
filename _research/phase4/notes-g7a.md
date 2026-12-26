# Phase 4 notes — group g7a (lessons 7.1–7.3)

Date: 2026-12-08. JDK for every run: Temurin 25.0.5.1 (`$USERPROFILE/.jdks/jdk-25.0.5.1+2`).
Programs and their outputs live in `SCRATCH/verify/7.1`, `SCRATCH/verify/7.2`, `SCRATCH/verify/7.3` (SCRATCH = the session scratchpad named in AUTHORING.md). Downloaded PDFs/pages are in `SCRATCH/dl_g7a/`; helper scripts in `SCRATCH/scripts_g7a/`.
Facts otherwise come from `_research/phase2/patterns-microservices.md` (sources retrieved 2026-12-02) and the Phase 1 error list in `_research/phase1/Design_Patterns.md`.

## Files written
- `content/lessons/m07/7.1.js`, `7.2.js`, `7.3.js`
- `_research/phase4/glossary-g7a.json` (36 new terms; existing keys reused: `class-initialization`)
- No bespoke simulator. Widgets: 7.1 stepper (DIP arrow flipper) + codecompare (SOLID spotter); 7.2 stepper (DCL race), tableviz (attack × defence), codecompare (notes' singleton listings), decision (which creational approach), stepper (alias/shallow/deep heap); 7.3 calc (Bridge counter), stepper (self-invocation), codecompare (notes' protection proxy), decision (which structural pattern).

## New sources (researched now, retrieved 2026-12-08)
1. M. Fowler, "Yagni" (2015-05-26) — https://martinfowler.com/bliki/Yagni.html — origin (Beck/Hendrickson, C3), four costs, does not apply to refactoring/self-testing code. (7.1)
2. B. Venners, "Orthogonality and the DRY Principle", Artima, 2003-03-10 — https://www.artima.com/articles/orthogonality-and-the-dry-principle — Thomas: DRY is about knowledge; "most people take DRY to mean you shouldn't duplicate code… not its intention". (7.1)
3. M. Fowler, "Reducing Coupling", IEEE Software 18(4), Jul/Aug 2001 — https://martinfowler.com/ieeeSoftware/coupling.pdf — coupling definition (change one → change other), duplication implies coupling, coupling cannot be banned, avoid cycles. PDF text extracted locally (see fetch failures). (7.1)
4. IEEE Computer Society, "Larry L. Constantine" pioneer page — https://history.computer.org/pioneers/constantine.html — coupling/cohesion developed mid-1960s, published 1968, Stevens/Myers/Constantine IBM Systems Journal 1974. (7.1)
5. K. Lieberherr, "Law of Demeter: general formulation" (Northeastern) — https://www2.ccs.neu.edu/research/demeter/demeter-method/LawOfDemeter/general-formulation.html — formulation, "Only talk to your immediate friends", Ian Holland, fall 1987. (7.1)
6. Wikipedia, "KISS principle" — https://en.wikipedia.org/wiki/KISS_principle — "reportedly coined by Kelly Johnson"; Navy 1960. Secondary; the attribution is shown in an `uncertain` span. (7.1)
7. R. C. Martin, "The Single Responsibility Principle" (2014) and "Solid Relevance" (2020), Clean Coder Blog — re-fetched for exact wording (actors; cohesion/coupling sentence; 2020 one-liners; tangled microservices). (7.1)
8. R. C. Martin, "The Principles of OOD" — http://butunclebob.com/ArticleS.UncleBob.PrinciplesOfOod — fetched with curl over plain HTTP (HTTPS refused): REP/CCP/CRP/ADP/SDP/SAP one-liners. Listed as a `note` source because the validator requires https URLs. (7.1 Go deeper)
9. Collection (Java SE 25 API) — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Collection.html — optional operations throw UnsupportedOperationException. (7.1)
10. Proxy (Java SE 25 API) — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/reflect/Proxy.html — final proxy classes, interfaces only, Object methods dispatched, UndeclaredThrowableException, invokeDefault. (7.3)
11. InvocationHandler (Java SE 25 API) — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/reflect/InvocationHandler.html — invokeDefault since 16. (7.3)
12. Spring Framework reference, "Proxying Mechanisms" — https://docs.spring.io/spring-framework/reference/core/aop/proxying.html — re-fetched: JDK vs CGLIB rule, final/private not advised, self-invocation and the ranked fixes, @Proxyable (7.0). (7.3)

New-source count: 12 (9 new URLs + 3 re-fetches for exact wording). All other web sources cited are Phase 2 sources (retrieved 2026-12-02).

## Per lesson: verification programs and key outputs

### 7.1 (`verify/7.1/Solid.java`, `solid-out.txt`)
- Notes' OCP pair on 1000: FESTIVAL 100.0, LOYALTY 150.0.
- ISP split: Stripe and gift-card gateways both charge; exactly 1 of 2 is Refundable.
- LSP break: `refundAll` with GiftCardAll → `UnsupportedOperationException: gift cards cannot be refunded`.
- JDK optional operations: ArrayList.add ok; `ImmutableCollections$List12.add` and `Collections$UnmodifiableRandomAccessList.add` → UnsupportedOperationException.
- Law of Demeter: train wreck and delegated versions both print `Pune`.

### 7.2 (`verify/7.2`)
- `Singletons.java` (`singletons-out.txt`): race with 8 threads, 50 ms ctor: unsynchronised lazy = 8 instances in each of 3 runs; synchronized(Class) = 1; DCL + volatile = 1. Holder: calling a static method initialised the outer class only; INSTANCE built on `get()`. Enum: calling a static method constructed INSTANCE. Reflection: private ctor → new instance; guard → InvocationTargetException caused by IllegalStateException; enum → `IllegalArgumentException: Cannot reflectively create enum objects`. Serialization: no readResolve false; private readResolve true; protected true; enum true. Cloning: inherited Cloneable clone → new instance; overriding clone to throw → CloneNotSupportedException; enum clone() → CloneNotSupportedException; `Enum.clone` final = true. Integer.MAX_VALUE 2147483647.
- `ce1`–`ce3` (`compile-errors.txt`): javac 25 messages for `synchronized (this)` in a static method, `class enum Resource`, and the notes' reflection demo (`unreported exception InstantiationException`).
- `Creational.java` (`creational-out.txt`): alias (OG/Dup both Fernando, same object); shallow clone (new object, list shared, original `[Asha, Ben, Chen]`); deep copy (original `[Asha, Ben]`); notes-style clone + Manager subclass → ClassCastException; iterator classes `ArrayList$Itr`, `LinkedList$ListItr`, `HashMap$KeyIterator`, `TreeMap$KeyIterator`, `ArrayDeque$DeqIterator`; `List.of` → `List12` / `ListN`; Notifier factory method outputs; Abstract Factory outputs (S3/SQS, Blob Storage/Service Bus); builder output and validation message; record Money and `negative amount`.
- `af/AbstractFactoryDesignPattern.java` (`af-out.txt`): notes' code prints the two MegaCar lines; Bike factory + `(Car)` cast → `ClassCastException: class NormalBike cannot be cast to class Car`.
- `fixed/Fixed.java` (`fixed-out.txt`): enum get → eu-west-1; guarded holder rejects reflection even as the first use; serialization keeps identity.
- Not reproduced: the DCL-without-volatile reordering itself (rare, hardware-dependent). The lesson says so and cites the DCL Declaration / JSR-133 FAQ.

### 7.3 (`verify/7.3`)
- `Structural.java` (`structural-out.txt`): notes' adapter `Razorpay processed payment: 2000.0`; InputStreamReader 6 UTF-8 bytes → 5 chars; Arrays.asList set writes through, add → UOE; Bridge counts (2×2 4/4, 3×4 12/7, 5×6 30/11, 10×10 100/20); Composite sizes root 2624900, docs 124000, pics 2500000; Decorator 50/60/65, Discount10 order 54.0 vs 55.0, wrapped==base false, instanceof false; Integer cache 127 true, 128 false, equals true, −128 true, −129 false; flyweight 100,000 tags → 8 style objects; dynamic proxy class `$Proxy0` (package-private interface), isProxyClass true, final true, instanceof target false, placeTwice logged only [placeTwice], default method via invokeDefault, toString through handler, declared IOException passes through, undeclared checked → UndeclaredThrowableException, class → `IllegalArgumentException: Structural$RealOrderService is not an interface`; notes' protection proxy (non-admin) let through `/bin/rm -rf`, `ls; rm -rf`, `sudo rm -rf`, `find . -delete`.
- Same program with `-XX:AutoBoxCacheMax=1000`: `128 == 128: true`.
- `ProxyName.java`: proxy for public `Supplier` → `jdk.proxy1.$Proxy0`, module `jdk.proxy1`.
- `FacadeAndSafeProxy.java` (`facade-out.txt`): receipt `O-1001, totalMinor=2999`; `out of stock: MUG-2`; fixed proxy allows ops-bot `ls -l`, refuses guest for ls//bin/rm/rm/sudo and ops-bot for /bin/rm.
- `Timed.java` (`timed-out.txt`): exercise e3 solution compiles and runs (logs timings, default method forwarded, IOException rethrown unchanged).

## Corrections of the notes used in the lessons
DP Q1 (synchronized(this) in static), Q2/Q3 (DCL explanation), Q4 (`class enum`), Q5 (enum omission), Q6 (impossible hashCode), Q7 (undefined class / unhandled exceptions), Q8, Q9/Q10 (serialization), Q11/Q12 (readResolve), Q13 (simple factory vs Factory Method), Q14 (abstract factory + downcast), Q15 (Builder history), Q16 (alias called shallow copy), Q17 (clone without super.clone), Q18 (composition is compile-time), Q27 (SRP), Q28 (LSP extends OCP), row 53 (DIP ownership), Q44 (protection proxy). Q46: the offensive sample names in the Prototype example (DP p.12) are not reproduced; neutral names are used throughout, and the lesson says the data was replaced. Q47 (author's first name) does not occur in these lessons.

## Uncertain items (marked in the lessons)
- KISS origin (Kelly Johnson "reportedly"; Lockheed page 403) — `uncertain` span in 7.1.
- Effective Java's recommendation of copy constructors over Cloneable (book not fetched) — `uncertain` span in 7.2.
- JDBC as a Bridge example (not verified against a primary source) — `uncertain` span in 7.3.
- Spring Boot default `spring.aop.proxy-target-class=true` (Phase 2 D14) — `uncertain` span in 7.3.
- GoF intent wording for Bridge/Decorator/Flyweight/Abstract Factory is paraphrased (book not fetched; Phase 2 E7).
- Law of Demeter: "stream/builder chains are not violations" and "invert DIP at volatile boundaries" are labelled as our judgement in the text.
- The DCL reordering is shown as a permitted interleaving, not a reproduced run.

## Fetch failures
1. https://www.lockheedmartin.com/en-us/news/features/history/johnson.html — HTTP 403. Recovery: Wikipedia KISS page, attribution marked uncertain.
2. https://martinfowler.com/ieeeSoftware/coupling.pdf — WebFetch could not read the ASCII85/Flate PDF. Recovery: saved the binary, extracted text locally with `scripts_g7a/a85.py` (text in `dl_g7a/coupling.txt`).
3. https://www2.ccs.neu.edu/research/demeter/biblio/LoD-formulations.html — page had only a BibTeX entry (insufficient, not an error). Recovery: the general-formulation page (source 5).
4. https://en.wikipedia.org/wiki/Package_principles — fetched, but it does not list the principles (insufficient). Recovery: Martin's own page (source 8).
5. https://butunclebob.com/ArticleS.UncleBob.PrinciplesOfOod (WebFetch, HTTPS upgrade) — ECONNREFUSED, twice. Recovery: `curl` over plain HTTP returned 200.
6. https://indico.desy.de/…/oodpp.pdf (Martin, "Design Principles and Design Patterns", found by search) — curl got HTTP 400. Not needed after source 8.
7. pypdf not installed locally (tooling, not a fetch): used the zlib/ASCII85 extractor instead.

## Open questions
- The validator requires https for web sources; Martin's butunclebob.com page is HTTP-only, so it is listed as a `note`. Acceptable, or drop it?
- Lesson 1.11 (serialization) and 6.2 (JMM) are not built yet; 7.2 links to them by number.
- 7.3 used shared engines instead of the spec's W3 "wrapper lab" simulator, per the assignment (no bespoke sim). If a wrapper lab is built later, the decision tree and self-invocation stepper can stay as secondary widgets.
