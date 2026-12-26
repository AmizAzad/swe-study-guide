/* Lesson 16.1 — Monolith vs modular monolith vs microservices: real trade-offs.
   Facts: microservices.io (Monolithic Architecture, Microservice Architecture), Fowler (MonolithFirst,
   Microservice Trade-Offs, MicroservicePremium), Lewis & Fowler "Microservices" (2014), Conway (1968),
   Spring Modulith 2.2.0 reference (fundamentals, verification, events), Dean LADIS 2009 latency table.
   The Spring Modulith verification runs used Spring Boot 4.2.0 + Spring Modulith 2.2.0 (ArchUnit 1.5.1)
   on Temurin 25.0.5.1 on 2026-12-26. Scaling numbers in the calculator are illustrative and say so. */
LP.registerLesson({
  id: '16.1',
  title: 'Monolith vs modular monolith vs microservices: real trade-offs',
  objectives: [
    'Define a microservice architecture precisely: independently deployable services that own subdomains and are owned by teams.',
    'Correct the common myths about monoliths: they scale horizontally, they can do CI/CD, and replicas remove the single point of failure.',
    'Weigh the forces that push towards splitting ("dark energy") against those that resist it ("dark matter").',
    'Explain why a modular monolith is often the better first step, and enforce its boundaries with a Spring Modulith verification test.',
    'Use Conway\'s law to explain why team structure and service boundaries end up matching.'
  ],
  sections: [
    {
      id: 'styles',
      title: 'Three ways to package one application',
      html: `
<p>Think of a restaurant. A <em>monolith</em> is one kitchen where every cook shares the same counters. A <em>modular monolith</em> is the same kitchen with marked stations (grill, pastry, salads) and a rule that nobody takes knives from another station. <em>Microservices</em> are separate food trucks, each with its own staff, stock and opening hours, that pass orders to each other by phone.
Each layout can feed a lot of people. They differ in what happens when one station is overloaded, when one cook makes a mistake, and how much talking it takes to get one meal out.</p>
<ul>
<li>A <dfn data-g="monolith">monolith</dfn> is one deployable unit that contains all the subdomains, usually with one database. Every call between parts is a local method call, and a business operation can usually be one ACID transaction (lesson 10.5).</li>
<li>A <dfn data-g="modular-monolith">modular monolith</dfn> is still one deployable unit, but its code is cut into modules along business lines (orders, inventory, payments), and the boundaries are <em>checked</em>, not just hoped for.</li>
<li>A <dfn data-g="microservice-architecture">microservice architecture</dfn>, in Chris Richardson's definition, is two or more <strong>independently deployable</strong>, loosely coupled services. Each service owns one or more subdomains, and each is owned by the team that owns those subdomains.</li>
</ul>
<p>Notice what that definition does <em>not</em> say: nothing about size ("micro"), containers or Kubernetes. The defining property is <dfn data-g="independent-deployability">independent deployability</dfn>: you can release the payments service on Tuesday without touching, retesting or coordinating with anyone else's service.
Fowler lists the benefits as strong module boundaries, independent deployment and freedom to choose technology per service. The cost side is distribution: in his words, remote calls "are slow and are always at risk of failure", data becomes eventually consistent, and operations get much harder.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>The choice is not "old vs modern". It is <strong>where you put the boundaries</strong> (modules or network) and <strong>what you pay to keep them</strong>. A modular monolith enforces boundaries with a build-time check; microservices enforce them with a network, which also gives you independent deployment and scaling, at the price of latency, partial failure and eventual consistency.</p></aside>
<p><strong>Conway's law.</strong> In 1968 Melvin Conway observed that an organisation that designs a system will produce a design whose structure is a copy of the organisation's communication structure. That is <dfn data-g="conways-law">Conway's law</dfn>.
Lewis and Fowler's description of microservices builds on it: services are organised around business capabilities, and each team owns its services end to end. If three teams share one codebase, expect three loosely joined areas in it; if one team owns twelve services, expect them to drift back into one tightly coupled system.</p>`
    },
    {
      id: 'myths',
      title: 'Four myths about monoliths (from the notes)',
      html: `
<p>The notes (Design Patterns pp. 42–45) compare the styles, but several statements are wrong or contradict each other. Here is each claim and what the sources say.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">The notes say</th><th scope="col">What is true</th></tr></thead>
<tbody>
<tr><td>A monolith is hard to scale because resources "must be provided all at once", which is vertical scaling (p. 43).</td><td>A monolith scales <strong>horizontally</strong> too: run several identical copies behind a load balancer. What it cannot do is scale, secure or make highly available <em>one subdomain</em> on its own (microservices.io).</td></tr>
<tr><td>Horizontal scaling costs less and lets an application "expand endlessly" (p. 43).</td><td>Every copy still shares the database, and splitting adds latency, partial failure and eventual consistency. Retries across several layers can multiply load (lesson 16.5).</td></tr>
<tr><td>A monolith is a single point of failure (p. 43).</td><td>Replicas remove the single machine as a point of failure. The real weakness is that a bug or memory leak in one module crashes the <em>whole process</em>, with every subdomain in it.</td></tr>
<tr><td>Prose: monoliths are faster to build and easier to test. Table: monoliths are slower to develop and harder to test (pp. 42–44).</td><td>Both, at different sizes. Small and young systems are faster to build and test as a monolith (local calls, one transaction). Large codebases with many teams suffer slow pipelines and coordination (microservices.io, Fowler).</td></tr>
<tr><td>Microservices "allow for continuous integration and deployment" (p. 44 table).</td><td>A monolith has a deployment pipeline too, and many teams deploy monoliths continuously. The microservice benefit is <em>independent</em> deployment, not deployment at all.</td></tr>
</tbody></table></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: "microservices fix scaling"</span>
<p>Scaling a monolith is usually easy: add instances. The question is cost. If one module needs 80% of the capacity, a monolith must copy <em>all</em> modules to get more of that one. That is a real but narrow benefit, and it is often smaller than the network, operations and consistency costs you take on. Work out the numbers below before you decide.</p></aside>`
    },
    {
      id: 'scaling',
      title: 'Scaling: clone the box, or scale the hot part',
      html: `
<p>Imagine a shop where the catalogue (browsing and search) carries most of the peak traffic, while orders, payments and shipping are light. A monolith grows by adding copies of the whole application. A microservice system grows by adding copies of the catalogue service only.</p>
<div class="callout"><span class="callout-title">Worked example: one hot module at a 6,000 requests/s peak (illustrative numbers)</span>
<p>Assume (these are not measurements) that one instance handles 1,000 requests per second, a monolith instance needs 2 GB of memory and a service instance needs 0.5 GB, and every deployable runs at least 2 instances for availability. The catalogue carries 80% of the peak.</p>
<ul>
<li><strong>Monolith:</strong> 6,000 / 1,000 = 6 copies × 2 GB = <strong>12 GB</strong>.</li>
<li><strong>Split:</strong> catalogue 4,800 requests/s → 5 instances × 0.5 GB = 2.5 GB. The other 3 services share 1,200 requests/s, so each needs 1 instance but runs the minimum 2: 6 × 0.5 GB = 3 GB. Total <strong>5.5 GB</strong>.</li>
<li><strong>The bill for that saving:</strong> a checkout that must reach 4 services, each 99.9% available, succeeds only when all 4 are up: 0.999<sup>4</sup> ≈ <strong>99.60%</strong>. That is about 172.5 minutes of failed checkouts in 30 days instead of 43.2. Each remote call also adds at least a datacenter round trip, which Dean's 2009 latency table puts at about 0.5 ms, before any serialisation or queueing.</li>
</ul>
<p>The memory saving rests entirely on the 0.5 GB assumption. Raise "Memory per service instance" to 1 GB below and the split needs 11 GB, almost the same as the monolith. A JVM service has a fixed baseline cost, so small services are rarely four times smaller than the whole application.</p></div>`,
      widget: {
        type: 'calc',
        title: 'Scaling calculator: monolith copies vs a split with one hot service',
        intro: '<p>Every default is <strong>illustrative</strong>, chosen to match the worked example; plug in your own measurements. Availability assumes independent failures and that a request needs every service it touches.</p>',
        inputs: [
          { id: 'peak', label: 'Peak load', value: 6000, min: 100, max: 1000000, step: 100, unit: 'req/s' },
          { id: 'hot', label: 'Share of load on the hot module', value: 80, min: 0, max: 100, step: 5, unit: '%' },
          { id: 'perInst', label: 'Throughput per instance', value: 1000, min: 10, max: 100000, step: 10, unit: 'req/s' },
          { id: 'monoMem', label: 'Memory per monolith instance', value: 2, min: 0.25, max: 64, step: 0.25, unit: 'GB' },
          { id: 'svcMem', label: 'Memory per service instance', value: 0.5, min: 0.25, max: 64, step: 0.25, unit: 'GB' },
          { id: 'others', label: 'Other services (besides the hot one)', value: 3, min: 1, max: 50, step: 1 },
          { id: 'minInst', label: 'Minimum instances per deployable', value: 2, min: 1, max: 10, step: 1 },
          { id: 'avail', label: 'Availability of each deployable', value: 99.9, min: 90, max: 99.999, step: 0.001, unit: '%' },
          { id: 'touch', label: 'Services one request must reach', value: 4, min: 1, max: 20, step: 1 },
          { id: 'rtt', label: 'Round trip per remote call', value: 0.5, min: 0.05, max: 200, step: 0.05, unit: 'ms', help: 'Dean (2009): about 0.5 ms within one datacenter.' }
        ],
        compute: function (v) {
          var ceil = Math.ceil, max = Math.max;
          var monoN = max(v.minInst, ceil(v.peak / v.perInst));
          var monoGB = monoN * v.monoMem;
          var hotN = max(v.minInst, ceil(v.peak * v.hot / 100 / v.perInst));
          var otherRps = v.peak * (1 - v.hot / 100) / v.others;
          var otherN = max(v.minInst, ceil(otherRps / v.perInst));
          var svcN = hotN + otherN * v.others;
          var svcGB = svcN * v.svcMem;
          var a = v.avail / 100;
          var chain = Math.pow(a, v.touch);
          var minutes = 30 * 24 * 60;
          var calls = max(0, v.touch - 1);
          var r1 = function (x) { return Math.round(x * 100) / 100; };
          var out = {
            rows: [
              { label: 'Monolith instances', value: monoN },
              { label: 'Monolith memory', value: r1(monoGB), unit: 'GB', emph: true },
              { label: 'Hot service instances', value: hotN },
              { label: 'Instances per other service', value: otherN },
              { label: 'All service instances', value: svcN },
              { label: 'Split memory', value: r1(svcGB), unit: 'GB', emph: true },
              { label: 'Monolith request availability (one process)', value: (a * 100).toFixed(3), unit: '%' },
              { label: 'Split request availability (' + v.touch + ' services in series)', value: (chain * 100).toFixed(3), unit: '%', emph: true },
              { label: 'Failed minutes per 30 days: monolith vs split', value: ((1 - a) * minutes).toFixed(1) + ' vs ' + ((1 - chain) * minutes).toFixed(1) },
              { label: 'Extra network time per request (at least)', value: r1(calls * v.rtt), unit: 'ms' },
              { label: 'Deployables to build, monitor and upgrade', value: '1 vs ' + (1 + v.others) }
            ],
            explain: '<p>Monolith: max(min, ⌈peak ÷ throughput⌉) copies of everything. Split: the hot service gets ⌈peak × share ÷ throughput⌉, each other service gets ⌈its share ÷ throughput⌉, never below the minimum. Availability multiplies along the chain: ' + v.avail + '%<sup>' + v.touch + '</sup>. The calculator ignores what is hardest to put a number on: eventual consistency, partial failures, tracing and on-call for ' + (1 + v.others) + ' deployables.</p>'
          };
          if (svcGB >= monoGB) out.warn = 'With these inputs the split uses as much memory as the monolith or more: the scaling argument for splitting is gone.';
          return out;
        }
      }
    },
    {
      id: 'forces',
      title: 'The forces: dark energy vs dark matter',
      html: `
<p>Richardson describes two sets of forces. <strong>Dark energy</strong> pushes a system apart into services; <strong>dark matter</strong> holds it together. Decomposition is a matter of balancing them for each pair of subdomains, not a yes/no decision for the whole system.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Dark energy: reasons to split</th><th scope="col">Dark matter: reasons to keep together</th></tr></thead>
<tbody>
<tr><td>Simple components: small services are easier to understand</td><td>Simple interactions: local calls are easier to follow and debug than distributed ones</td></tr>
<tr><td>Team autonomy: develop, test and deploy without waiting for others</td><td>Efficient interactions: chatty or bulky calls are too slow over a network</td></tr>
<tr><td>Fast deployment pipeline for each small component</td><td>Prefer ACID over BASE: one transaction is far easier than a saga (lesson 16.3)</td></tr>
<tr><td>Multiple technology stacks, upgraded independently</td><td>Minimise runtime coupling: every synchronous call is another way to fail</td></tr>
<tr><td>Segregate by characteristics: scale, availability or security (for example PCI scope)</td><td>Minimise design-time coupling: avoid changes that must ship in lockstep</td></tr>
</tbody></table></div>
<p><strong>Monolith first.</strong> Fowler observed in 2015 that almost all successful microservice stories he heard started as a monolith that grew too big and was broken up, and that systems built as microservices from scratch often ran into serious trouble. Boundaries are hard to guess before you know the domain, and moving a boundary between services is much more expensive than moving one between modules.
In "Microservice Premium" he puts it as a cost: microservices slow a team down until the system is complex enough (many teams, very different scaling needs, sheer size) that a monolith becomes harder to manage.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: the distributed monolith</span>
<p>A <dfn data-g="distributed-monolith">distributed monolith</dfn> is a set of services that cannot change alone. Typical causes: several services read and write the same tables, a release needs five services deployed in a fixed order, or each request walks a long chain of synchronous calls. You pay every cost of distribution and get none of the independence. Splitting by technical layer (a "UI service", a "business service", a "database service") produces one almost every time, because every feature change crosses all layers.</p></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: SOA and the enterprise service bus</span>
<p>The notes call SOA "tiny business units" and a "design pattern", with microservices as a way to implement it (p. 45). Lewis and Fowler (2014) describe it differently. Much 2000s SOA put routing, transformation and business rules into a central enterprise service bus (ESB), a "smart pipe", under central governance.
Microservices invert that: <em>smart endpoints and dumb pipes</em>, with decentralised governance and data. Some people call microservices "SOA done right", but the authors note that "SOA" means too many different things to compare precisely. SOA services were typically coarse-grained, not tiny.</p></aside>`
    },
    {
      id: 'modulith',
      title: 'The modular monolith, enforced with Spring Modulith',
      html: `
<p>Most monoliths do not fail because they are one deployable. They fail because, over years, every package starts calling every other package, so no change is local. A modular monolith keeps the single deployable and local transactions but makes boundaries checkable. microservices.io recommends exactly this: organise subdomains as vertical slices and add physical design rules.</p>
<p><a href="https://spring.io/projects/spring-modulith">Spring Modulith</a> (2.2.0 is the current release on Maven Central as of 2026-12-26) brings this to Spring Boot. By default every direct sub-package of the <code>@SpringBootApplication</code> package is an <dfn data-g="application-module">application module</dfn>.
A module's base package is its API; its sub-packages, such as <code>inventory.internal</code>, are internal. Java cannot stop another package from using a <code>public</code> class in <code>internal</code>, so Spring Modulith checks the rule in a test.</p>
<pre><code class="language-java">shop/ShopApplication.java            // @SpringBootApplication
shop/order/OrderService.java         // module "order": publishes OrderPlaced
shop/order/OrderPlaced.java          //   record OrderPlaced(long orderId, String sku, int qty)
shop/inventory/InventoryService.java // module "inventory": API
shop/inventory/internal/StockTable.java  // internal to inventory
shop/payment/PaymentService.java     // module "payment"

class ModularityTests {
    ApplicationModules modules = ApplicationModules.of(ShopApplication.class);

    @Test
    void verifiesModularStructure() {
        modules.verify();   // throws if a rule is broken
    }
}</code></pre>
<p><code>verify()</code> checks three rules: no cycles between modules, other modules may use only a module's API packages, and (optionally) only the dependencies a module declares with <code>@ApplicationModule(allowedDependencies = …)</code>.</p>
<div class="callout"><span class="callout-title">Worked example: a boundary violation the compiler accepts</span>
<p>A developer makes <code>OrderService</code> check stock directly through <code>inventory.internal.StockTable</code>, and someone else gives <code>PaymentService</code> a reference to <code>OrderService</code> while <code>order</code> already calls <code>PaymentService</code>. Both changes compile. The verification test fails (Spring Boot 4.2.0, Spring Modulith 2.2.0, JDK 25; output shortened):</p>
<pre><code class="language-bash">org.springframework.modulith.core.Violations:
- Cycle detected: Slice inventory -&gt;
                Slice order -&gt;
                Slice inventory
  1. Dependencies of Slice inventory
    - Method &lt;shop.inventory.InventoryService.on(shop.order.OrderPlaced)&gt; has parameter of type &lt;shop.order.OrderPlaced&gt; ...
  2. Dependencies of Slice order
    - Field &lt;shop.order.OrderService.stock&gt; has type &lt;shop.inventory.internal.StockTable&gt; ...
- Cycle detected: Slice order -&gt;
                Slice payment -&gt;
                Slice order
- Module 'order' depends on non-exposed type shop.inventory.internal.StockTable within module 'inventory'!</code></pre>
<p>Three findings. The internal-type rule is the obvious one. The first cycle is subtler: <code>inventory</code> already depends on <code>order</code>, because it listens for the <code>OrderPlaced</code> event type, so the new call from <code>order</code> into <code>inventory</code> closes a loop.
In the original version, <code>order</code> only <em>publishes</em> <code>OrderPlaced</code> and never names <code>inventory</code>; the dependency points one way and the same test passes ("Tests run: 1, Failures: 0, Errors: 0"). Events are how modules stay decoupled.</p></div>
<p>For events between modules, Spring Modulith offers <code>@ApplicationModuleListener</code>. According to its reference documentation, it is shorthand for <code>@Async</code> + <code>@Transactional(propagation = REQUIRES_NEW)</code> + <code>@TransactionalEventListener</code>, so the listener runs after the publisher commits, in its own transaction.
Its <em>Event Publication Registry</em> writes a log entry for each listener inside the publishing transaction and marks it completed when the listener succeeds, so a crash does not silently lose the event. Our run used a plain synchronous <code>@EventListener</code>; the listener annotation and the registry are taught from the docs and were not executed here.</p>
<details class="deeper"><summary>🔬 Go deeper: from module to service, and sacrificial architecture</summary><div>
<p><strong>Externalising events.</strong> An event type annotated with <code>@Externalized</code> is also sent to Kafka, AMQP, JMS or Spring Messaging after commit. That is the bridge from "module" to "service": once other systems consume <code>OrderPlaced</code> from a broker, extracting the module into its own deployable changes less. The Modulith docs warn that the built-in externalisation "lacks critical features" of a full transactional outbox, and since 2.1 can delegate to Namastack Outbox or JobRunr (outboxes are covered in 16.3).</p>
<p><strong>Inverse Conway manoeuvre.</strong> Because systems copy communication structures, some organisations shape <em>teams</em> first, one per intended boundary, and let the architecture follow. It only works if the boundaries are right, which is another argument for finding them inside a modular monolith first.</p>
<p><strong>Sacrificial architecture.</strong> Fowler's Monolith First lists accepting a deliberately disposable first version as one strategy: build the monolith to learn the domain fast, and plan to replace parts of it once the boundaries and load are known (Strangler Fig, lesson 16.2).</p>
</div></details>`
    },
    {
      id: 'decide',
      title: 'Should this team split?',
      html: `
<p>Use the questions below as a conversation starter, not a rulebook. They follow the forces above and Fowler's advice: the premium is worth paying only when the complexity is already there.</p>`,
      widget: {
        type: 'decision',
        title: 'Monolith, modular monolith or microservices?',
        intro: '<p>Answer for the system as it is today, not as you hope it will be.</p>',
        start: 'teams',
        nodes: {
          teams: { q: 'How many teams change this codebase every week?', options: [ { label: 'One team', next: 'outlier' }, { label: 'Several teams', next: 'contention' } ] },
          outlier: { q: 'Does one part have very different scaling, security or availability needs (for example a PCI-scoped payment flow)?', options: [ { label: 'Yes', result: 'extractOne' }, { label: 'No', result: 'modmono' } ] },
          contention: { q: 'Do the teams block each other: shared release train, merge queues, a pipeline that takes hours, failures in one area stopping everyone\'s release?', options: [ { label: 'Yes, often', next: 'ops' }, { label: 'Rarely', result: 'modmonoEnforce' } ] },
          ops: { q: 'Can you already run many services in production: automated deployment, centralised logs, metrics and tracing, on-call per team?', options: [ { label: 'Yes', next: 'bounds' }, { label: 'Not yet', result: 'opsFirst' } ] },
          bounds: { q: 'Are the module boundaries known and stable, with few changes that cross them?', options: [ { label: 'Yes', result: 'split' }, { label: 'No, they still move', result: 'findBounds' } ] }
        },
        results: {
          modmono: { title: 'Modular monolith', html: '<p>One team gains little from independent deployment and pays the full premium. Cut the code into business modules, add a Spring Modulith <code>verify()</code> test, and use events between modules. You keep ACID transactions and one thing to operate.</p>' },
          extractOne: { title: 'Modular monolith, maybe one extracted service', html: '<p>Keep the rest together. If the outlier really needs separate scaling or a separate security scope, extract that one module, behind a façade, once its boundary has proved stable (lesson 16.2). Budget for the network call, its failure modes (16.5) and eventual consistency.</p>' },
          modmonoEnforce: { title: 'Modular monolith with enforced ownership', html: '<p>The teams are not blocking each other, so the main risk is erosion. Give each team modules it owns, enforce boundaries in the build, and watch for the first signs of contention before paying for distribution.</p>' },
          opsFirst: { title: 'Fix the platform first', html: '<p>Splitting without automated deployment, observability and on-call turns a slow monolith into a fragile distributed one. Invest in the pipeline and observability (module 18), and keep modularising in the meantime.</p>' },
          findBounds: { title: 'Modular monolith first, to find the boundaries', html: '<p>Moving a boundary between modules is a refactoring; moving one between services is a migration with data copying and versioned APIs. Let the boundaries settle inside one deployable, then extract.</p>' },
          split: { title: 'Extract services incrementally', html: '<p>Several teams, real contention, an operations platform and stable boundaries: independent deployment now pays. Extract one service at a time with the Strangler Fig (16.2), give each its own data (16.3), and avoid long synchronous chains (16.4).</p>' }
        }
      }
    },
    {
      id: 'wrapup',
      title: 'Interview angle and mistakes, collected',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"Monoliths only scale vertically."</strong> They scale horizontally; they cannot scale one subdomain alone (notes p. 43).</li>
<li><strong>"Horizontal scaling expands endlessly."</strong> The shared database, coordination and retries set limits (p. 43).</li>
<li><strong>Believing both halves of the notes' contradiction.</strong> Monoliths are faster to build when small and slower when large (pp. 42–44).</li>
<li><strong>"Microservices allow CI/CD."</strong> Monoliths have pipelines too; the benefit is <em>independent</em> deployment (p. 44).</li>
<li><strong>"SOA = tiny units; a design pattern."</strong> SOA is an architectural style, often coarse-grained and ESB-centred (p. 45).</li>
<li><strong>Building a distributed monolith</strong>: shared tables, lockstep releases, layer-shaped services.</li>
<li><strong>Treating module boundaries as a convention.</strong> Without a check such as <code>ApplicationModules.verify()</code>, the boundaries erode.</li>
</ul></aside>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul>
<li>"When would you <em>not</em> use microservices?" A small team, an unclear domain, no operations platform, or a workload that needs ACID across most of its data. Give Fowler's Monolith First and name the costs: remote calls, partial failure, eventual consistency, operations.</li>
<li>"How do you scale a monolith?" More instances behind a load balancer, stateless sessions, caching, read replicas; the limit is scaling one subdomain alone and the shared database.</li>
<li>"What does a modular monolith buy you?" Boundaries you can verify, local transactions, one deployable, and an easy later extraction because the seams already exist.</li>
<li>Senior: "Your 6-person startup wants 12 services. What do you say?" Explain Conway's law (12 services and 1 team), the premium, and propose modules with a verification test plus a plan to extract when a real force appears.</li>
</ul></aside>`
    }
  ],
  takeaways: [
    'A microservice architecture is defined by independently deployable services that own subdomains and are owned by teams, not by service size.',
    'Monoliths scale horizontally; the real limit is that one subdomain cannot be scaled, secured or isolated on its own.',
    'Splitting buys independent deployment and targeted scaling, and costs remote calls, partial failure, eventual consistency and operations work: 4 services at 99.9% in series give about 99.6%.',
    'Monolith first: boundaries are cheap to move between modules and expensive to move between services.',
    'A modular monolith makes boundaries checkable: Spring Modulith\'s <code>verify()</code> rejects cycles and use of another module\'s internal packages, which javac allows.',
    'Conway\'s law: team structure and system structure converge, so plan them together.'
  ],
  quiz: [
    { id: 'q1', type: 'tf', prompt: 'A monolith can only be scaled vertically, by giving one server more CPU and memory.', answer: false,
      explain: '<p>False. You can run many identical copies of a monolith behind a load balancer. What you cannot do is scale only the hot subdomain: every copy carries every module.</p>' },
    { id: 'q2', type: 'mcq', prompt: 'Which property defines a microservice architecture most precisely?',
      choices: ['Each service can be deployed without coordinating with other services', 'Each service has fewer than 1,000 lines of code', 'Each service runs in its own container', 'Each service is written in a different language'], answer: 0,
      explain: '<p>Independent deployability is the core of the definition, together with owning subdomains and team ownership. Size, containers and language diversity are neither required nor sufficient.</p>' },
    { id: 'q3', type: 'fill', prompt: 'A checkout must reach 4 services in series, each 99.9% available, and failures are independent. What is the checkout\'s availability, in percent to one decimal place?',
      answer: '99.6', accept: ['99.6%', '99,6', '0.996'],
      explain: '<p>0.999<sup>4</sup> = 0.996006, about 99.6%. Over 30 days that is about 172.5 failed minutes instead of 43.2 for one 99.9% process.</p>' },
    { id: 'q4', type: 'scenario', stem: '<p>A 6-person startup with one product and no on-call rotation plans to launch with 12 microservices "so we can scale later".</p>',
      prompt: 'What is the best advice?',
      choices: ['Start with a modular monolith with enforced module boundaries, and extract a service when a concrete force appears', 'Go ahead: microservices are required for continuous deployment', 'Build 12 services but share one database to keep transactions simple', 'Build one monolith with no internal structure; modules can be added later'], answer: 0,
      explain: '<p>One small team gains little from independent deployment and would pay the full premium (12 pipelines, partial failures, sagas). A shared database creates a distributed monolith. An unstructured monolith makes later extraction hard. A modular monolith keeps options open.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'Which of these is a "dark matter" force, one that argues for keeping two subdomains in the same service?',
      choices: ['The operation needs an ACID transaction across both', 'The two subdomains need different technology stacks', 'One subdomain needs PCI-level security isolation', 'Two teams keep blocking each other\'s releases'], answer: 0,
      explain: '<p>Preferring ACID over BASE is a dark-matter force: across services you need a saga. The other three are dark-energy forces that push towards splitting.</p>' },
    { id: 'q6', type: 'mcq', prompt: '<code>shop.order.OrderService</code> injects <code>shop.inventory.internal.StockTable</code>, a public class. What happens with Spring Modulith 2.2?',
      choices: ['It compiles, and <code>ApplicationModules.verify()</code> fails with "depends on non-exposed type"', 'javac rejects it because <code>internal</code> packages are private', 'Spring refuses to start the application context', 'Nothing: public classes are always part of a module\'s API'], answer: 0,
      explain: '<p>Java has no notion of module-internal packages here, so the code compiles and the app runs. The verification test rejects it. In our run it reported "Module \'order\' depends on non-exposed type shop.inventory.internal.StockTable within module \'inventory\'!".</p>' },
    { id: 'q7', type: 'tf', prompt: 'Only microservice architectures can practise continuous integration and continuous deployment.', answer: false,
      explain: '<p>False, despite the notes\' table. A monolith has a pipeline and can deploy many times a day. The microservice benefit is that each service deploys <em>independently</em>.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'Lewis and Fowler contrast microservices with ESB-centred SOA using which phrase?',
      choices: ['Smart endpoints and dumb pipes', 'Thin clients and fat servers', 'Shared database, private code', 'Centralised governance, decentralised code'], answer: 0,
      explain: '<p>Classic SOA often put routing and business rules in the bus (smart pipes) with central governance. Microservices keep logic in the services and use simple transport, with decentralised governance and data.</p>' },
    { id: 'q9', type: 'scenario', stem: '<p>A team split its monolith into 8 services. Every release now needs 5 of them deployed together in a fixed order, and they all read and write the same <code>orders</code> table.</p>',
      prompt: 'What has the team built, and what is the most useful first step?',
      choices: ['A distributed monolith; give the orders data one owning service and make the others use its API or events', 'A healthy microservice system; add more services to spread the load', 'A modular monolith; add a Spring Modulith test', 'An ESB; replace it with a service mesh'], answer: 0,
      explain: '<p>Lockstep releases and shared tables are the signature of a distributed monolith: distribution costs without independence. Fixing data ownership (lesson 16.3) is what makes independent deployment possible.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'In the passing version of the shop, <code>inventory</code> listens for <code>OrderPlaced</code>, which lives in <code>order</code>. Why is there no cycle?',
      choices: ['<code>order</code> only publishes the event and never refers to <code>inventory</code>, so the dependency points one way', 'Event types are ignored by the verification', 'Listeners in other modules are not dependencies', 'Records cannot create dependencies'], answer: 0,
      explain: '<p>Using the event type is a real dependency (inventory → order). The cycle in our failing run appeared only when <code>order</code> also called into <code>inventory</code>. Publishing events lets the upstream module stay unaware of its consumers.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Microservice architecture (Richardson)?', back: 'Two or more independently deployable, loosely coupled services; each owns one or more subdomains and is owned by the team that owns them.' },
    { id: 'f2', front: 'Monolith: how does it scale, and what is the real limit?', back: 'Horizontally, with identical copies behind a load balancer. It cannot scale, secure or make highly available one subdomain on its own.' },
    { id: 'f3', front: 'Fowler\'s three microservice benefits?', back: 'Strong module boundaries, independent deployment, technology diversity.' },
    { id: 'f4', front: 'Fowler\'s three microservice costs?', back: 'Distribution (slow remote calls that can fail), eventual consistency, operational complexity.' },
    { id: 'f5', front: 'Dark energy vs dark matter forces?', back: 'Dark energy pushes towards splitting (simple components, team autonomy, fast pipelines, multiple stacks, segregate by characteristics). Dark matter resists it (simple and efficient interactions, prefer ACID, minimise runtime and design-time coupling).' },
    { id: 'f6', front: 'Conway\'s law?', back: 'An organisation produces designs whose structure copies its communication structure (Conway, 1968).' },
    { id: 'f7', front: 'Monolith First (Fowler, 2015)?', back: 'Most successful microservice systems started as monoliths that were split later; boundaries are hard to get right up front.' },
    { id: 'f8', front: 'Distributed monolith?', back: 'Services that must change or deploy together (shared tables, lockstep releases, long synchronous chains): distribution costs without independence.' },
    { id: 'f9', front: 'Spring Modulith application module?', back: 'A direct sub-package of the @SpringBootApplication package. The base package is the API; sub-packages are internal.' },
    { id: 'f10', front: 'What does <code>ApplicationModules.verify()</code> check?', back: 'No cycles between modules; access only through API packages; and, if declared, only allowedDependencies.' },
    { id: 'f11', front: '<code>@ApplicationModuleListener</code> =', back: '<code>@Async</code> + <code>@Transactional(REQUIRES_NEW)</code> + <code>@TransactionalEventListener</code>: runs after the publisher commits, in its own transaction.' },
    { id: 'f12', front: 'Lewis &amp; Fowler\'s nine characteristics?', back: 'Componentisation via services; organised around business capabilities; products not projects; smart endpoints and dumb pipes; decentralised governance; decentralised data; infrastructure automation; design for failure; evolutionary design.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Rebuild the notes\' comparison table.</strong> The table on p. 44 has nine rows (development speed, testing, fault isolation, resource use, communication, dependency management, deployment, monitoring, complexity). Rewrite each row so it is true, adding "depends on size" where it does.</p>',
      hint: '<p>Look for rows that confuse "deployment" with "independent deployment", and rows that are true only for large systems.</p>',
      solution: '<ul><li><strong>Development speed:</strong> monolith faster while small; slows with size and team count. Microservices: each team fast, cross-service features slower.</li><li><strong>Testing:</strong> monolith end-to-end tests are local and simple; microservices need contract tests and a strategy for distributed tests (14.8).</li><li><strong>Fault isolation:</strong> monolith: one bad module can crash the process. Microservices: isolation is possible but needs timeouts, circuit breakers and bulkheads (16.5); synchronous chains still cascade.</li><li><strong>Resource use:</strong> microservices can scale only the hot part, but each has a fixed baseline cost.</li><li><strong>Communication:</strong> local calls vs remote calls that can be slow or fail.</li><li><strong>Dependency management:</strong> one dependency set vs many to keep patched; containers do not remove that work.</li><li><strong>Deployment:</strong> both can deploy continuously; microservices deploy <em>independently</em>.</li><li><strong>Monitoring:</strong> one process vs distributed tracing and correlation IDs (module 18).</li><li><strong>Complexity:</strong> monolith complexity is in the code; microservice complexity moves into the network and operations.</li></ul>' },
    { id: 'e2',
      prompt: '<p><strong>Module map for a shop.</strong> Draw a Spring Modulith package layout for catalog, orders, payments, inventory and shipping. Mark which packages are internal, which events each module publishes, and which module depends on which. Check that there are no cycles.</p>',
      hint: '<p>Let the upstream module publish an event (OrderPlaced, PaymentAuthorized) and let downstream modules listen, so dependencies point one way.</p>',
      solution: '<p>One possible map: <code>shop.catalog</code> (API: <code>ProductQuery</code>), <code>shop.orders</code> (publishes <code>OrderPlaced</code>; uses <code>catalog</code> API for prices), <code>shop.payments</code> (listens for <code>OrderPlaced</code>, publishes <code>PaymentAuthorized</code>), <code>shop.inventory</code> (listens for <code>PaymentAuthorized</code>, publishes <code>StockReserved</code>), <code>shop.shipping</code> (listens for <code>StockReserved</code>). Each keeps repositories and entities in <code>.internal</code>. Dependencies: orders → catalog; payments → orders; inventory → payments; shipping → inventory: a chain, no cycle. If orders also needs payment status, have it listen for an event published by payments: making orders call payments directly would create a cycle, which <code>verify()</code> reports.</p>' },
    { id: 'e3',
      prompt: '<p><strong>Break the scaling argument.</strong> In the calculator, keep the defaults and find the memory per service instance at which the split stops saving memory. Then set the hot share to 25%. What happens, and why?</p>',
      solution: '<p>With 11 service instances, the split uses 11 × m GB against the monolith\'s 12 GB, so at m = 1.25 GB (13.75 GB) it already uses more; at 1 GB it saves only 1 GB. With a 25% hot share the catalogue needs 2 instances (1,500 requests/s) and each other service 2 instances, so 8 instances: the load is spread evenly, so there is no hot part to scale on its own and little to gain. Targeted scaling only pays when load is skewed and services are much smaller than the whole application.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Design_Patterns_29Dec25.pdf', pages: '42–45', note: 'monolith vs microservices, comparison table, SOA; corrected' },
    { kind: 'web', title: 'Pattern: Monolithic Architecture', publisher: 'microservices.io (C. Richardson)', url: 'https://microservices.io/patterns/monolithic.html', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Pattern: Microservice Architecture (dark energy and dark matter forces)', publisher: 'microservices.io (C. Richardson)', url: 'https://microservices.io/patterns/microservices.html', retrieved: '2026-12-26' },
    { kind: 'web', title: 'MonolithFirst (2015)', publisher: 'Martin Fowler', url: 'https://martinfowler.com/bliki/MonolithFirst.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Microservice Trade-Offs (2015)', publisher: 'Martin Fowler', url: 'https://martinfowler.com/articles/microservice-trade-offs.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'MicroservicePremium (2015)', publisher: 'Martin Fowler', url: 'https://martinfowler.com/bliki/MicroservicePremium.html', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Microservices (2014)', publisher: 'J. Lewis and M. Fowler', url: 'https://martinfowler.com/articles/microservices.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Conway\'s Law', publisher: 'Melvin Conway', url: 'https://www.melconway.com/Home/Conways_Law.html', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Spring Modulith reference 2.2.0: Fundamentals', publisher: 'Spring', url: 'https://docs.spring.io/spring-modulith/reference/fundamentals.html', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Spring Modulith reference 2.2.0: Verifying Application Module Structure', publisher: 'Spring', url: 'https://docs.spring.io/spring-modulith/reference/verification.html', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Spring Modulith reference 2.2.0: Working with Application Events', publisher: 'Spring', url: 'https://docs.spring.io/spring-modulith/reference/events.html', retrieved: '2026-12-26' },
    { kind: 'web', title: 'spring-modulith-bom versions (Maven Central metadata)', publisher: 'Maven Central', url: 'https://repo1.maven.org/maven2/org/springframework/modulith/spring-modulith-bom/maven-metadata.xml', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Designs, Lessons and Advice from Building Large Distributed Systems (LADIS 2009), latency table', publisher: 'J. Dean, Google', url: 'https://research.cs.cornell.edu/ladis2009/talks/dean-keynote-ladis2009.pdf', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'The Spring Modulith module listing, the passing verify() test and the failing run (two cycles plus the non-exposed type) were run with Spring Boot 4.2.0, Spring Modulith 2.2.0 and ArchUnit 1.5.1 on Temurin 25.0.5.1, 2026-12-26. Availability and downtime figures were computed with Node.js. Memory and throughput figures are illustrative assumptions, not measurements.' }
  ]
});
