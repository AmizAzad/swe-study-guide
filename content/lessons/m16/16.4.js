/* Lesson 16.4 — Communication between services: sync vs async, API gateway & BFF, service discovery, service mesh.
   Facts: microservices.io (API Gateway / BFF, client-side and server-side discovery), Sam Newman (BFF), Kubernetes docs
   (Service, DNS for Services and Pods), Istio docs (ambient overview; ambient GA in 1.24), Azure Architecture Center (Sidecar),
   Spring Cloud Commons 5.1.1 (LoadBalancer), Spring Cloud 2020.0 release notes (Netflix removals), RFC 9110 (202 Accepted),
   Amazon Builders' Library (retries; queue backlogs). Phase-2 notes: patterns-microservices.md §C8, spring-security-cloud-
   observability.md §A8/§C8, system-design-networking.md §B (Java p67–68).
   Numbers: retry amplification and caller-vs-completion latency were run on Temurin 25.0.5.1 (2026-12-26);
   chain availabilities were computed with Node. Latencies are illustrative. */
LP.registerLesson({
  id: '16.4',
  title: 'Communication: sync vs async, gateway & BFF, discovery, mesh',
  objectives: [
    'Choose synchronous or asynchronous communication for each interaction, and explain what each one costs.',
    'Compute the availability of a synchronous call chain and the load that stacked retries put on the last service.',
    'Split the edge between an API gateway and backends for frontends (BFFs), and say who owns each.',
    'Compare client-side and server-side service discovery, including what Kubernetes gives you for free.',
    'Explain what a service mesh does, sidecar versus ambient mode, and why each concern (retries, mTLS, auth) belongs to one layer only.'
  ],
  sections: [
    {
      id: 'styles',
      title: 'Two ways to talk: request/response or messages',
      html: `
<p>Once an application is split into services (lesson 16.1), every function call that crossed a module boundary becomes a network call. There are two basic styles:</p>
<ul>
<li><strong>Synchronous request/response</strong>: the caller sends a request (HTTP/REST or gRPC) and waits for the answer. Simple to write and to reason about, but the caller is coupled to the callee <em>in time</em>: if the callee is slow or down, so is the caller.</li>
<li><strong>Asynchronous messaging</strong>: the caller hands a message to a broker and carries on. A <em>queue</em> delivers each message to one consumer (a command: "charge this order"). A <em>topic</em> (publish/subscribe) delivers it to every subscriber (an event: "order placed"). Lesson 17.1 covers the delivery details.</li>
</ul>
<p>Think of a phone call versus a letter. On the phone you get an answer at once, but only if the other person picks up now. A letter waits in the mailbox until they are ready, but you do not know when, or whether, they will act on it.</p>
<div class="callout"><span class="callout-title">Worked example: a synchronous checkout chain</span>
<p>The checkout service calls pricing, then inventory, then payments, one after another, and needs all three answers. Each of the <strong>four</strong> services (checkout included) is available 99.9% of the time, and we assume they fail independently.</p>
<ul>
<li>The request succeeds only if all four are up: 0.999 × 0.999 × 0.999 × 0.999 = 0.999<sup>4</sup> ≈ <strong>99.6%</strong>. Counting only the three downstream services gives 0.999<sup>3</sup> ≈ 99.7%; the caller is part of the chain too.</li>
<li>Over a 30-day month, 99.9% allows about 43 minutes of failure; 99.6% allows about 173 minutes, four times as much.</li>
<li>Latency adds up too. With illustrative <em>mean</em> latencies of 20, 30 and 40 ms downstream, the caller waits about 90 ms plus its own work. Means add along a sequential chain; percentiles do not (the p99 of a sum is not the sum of the p99s), so measure the chain's tail directly.</li>
</ul>
<p>Every service added to a synchronous chain multiplies in its own failure rate. This is the "runtime coupling" that microservices.io lists as a force against splitting.</p></div>
<p>Asynchronous messaging breaks the time coupling. Checkout writes an <code>OrderPlaced</code> message and answers the client at once with <strong>202 Accepted</strong>. RFC 9110 defines 202 as "accepted for processing, but the processing has not been completed", and calls it intentionally noncommittal. The response should point to a status resource the client can poll, or the client is notified later (webhook, WebSocket, push).</p>
<pre><code class="language-java">// Verified on JDK 25 (SyncVsAsync.java): sleeps stand in for the three downstream calls (20 + 30 + 40 ms).
long t0 = System.nanoTime();
downstream();                       // sync: the caller waits for the whole chain
// → sync caller waits 91 ms

queue.put(System.nanoTime());       // async: "publish OrderPlaced", a worker thread runs downstream()
// → async caller waits 0 ms, order finished after 92 ms</code></pre>
<p>The run shows the catch. The caller's wait dropped from about 91 ms to under 1 ms, but the order still took about 92 ms to finish. Async lowers the <em>caller's</em> latency; it does not make the work complete sooner. In exchange you accept <dfn data-g="eventual-consistency">eventual consistency</dfn> (the order is "pending" for a while), duplicate deliveries that consumers must tolerate (16.3, 17.1), and a broker to run.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes (from the notes, Java pp. 67–68)</span>
<ul>
<li><strong>"In a point-to-point queue, the message is removed once it is retrieved."</strong> Classic queues delete a message only after the consumer <em>acknowledges</em> it. If the consumer dies before acking, the message is delivered again, which is where duplicates come from. Log-based brokers such as Kafka do not delete on consumption at all: they keep messages for a retention period and each consumer group tracks its own offset (17.2).</li>
<li><strong>"Performance: the producer responds instantly"</strong>, presented as a pure win. The producer's latency drops, but end-to-end completion does not. You pay with eventual consistency and idempotent consumers. And "the message waits safely in the queue until the consumer recovers" only holds with durable queues and enough retention: the Amazon Builders' Library warns that backlogs can grow faster than you can drain them.</li>
</ul></aside>`
    },
    {
      id: 'edge',
      title: 'The edge: API gateway and backends for frontends',
      html: `
<p>Microservice APIs are fine-grained. One product page may need data from five services, and browsers, mobile apps and partners each want something different. Letting every client call every service directly exposes your internal split to the world. The usual answer is an <dfn data-g="api-gateway">API gateway</dfn>: one entry point in front of the services. microservices.io lists what it does:</p>
<ul>
<li><strong>Routing</strong>: proxy a simple request to the one service that owns it.</li>
<li><strong>Fan-out</strong> (API composition): call several services for one client request and combine the results, saving the client round trips, which matters most on mobile networks.</li>
<li><strong>Client-specific APIs and protocol translation</strong>: a web-friendly public API outside, whatever the services speak inside.</li>
<li><strong>Edge security</strong>: check that the caller is authenticated before a request goes further (often rate limiting too; see 19.8).</li>
</ul>
<p>The cost is one more component to build and run, and one more network hop. microservices.io calls the hop insignificant for most applications.</p>
<p>Gateways handle <dfn data-g="east-west-traffic">north-south traffic</dfn>: requests entering the system from outside. Traffic between services inside the system is east-west, and that is where the service mesh (below) comes in.</p>
<h4>When one gateway is not enough: BFF</h4>
<p>A single general-purpose gateway serving web, iOS, Android and partners collects conflicting requirements, needs its own team, and becomes a queue every UI change must wait in. Sam Newman's answer, named by Phil Calçado from SoundCloud, is the <dfn data-g="bff">backend for frontend (BFF)</dfn>: one edge service per user experience, owned by the team that builds that UI, so the UI and its API change and ship together.</p>
<ul>
<li>"One experience, one BFF" is the rule of thumb. SoundCloud shared one BFF between its iOS and Android listener apps, because it was one experience and one team. Let team structure (Conway's law, 16.1) decide.</li>
<li>A BFF fans out <strong>in parallel</strong> and <strong>degrades gracefully</strong>: if inventory is down, the product page renders without stock levels rather than failing.</li>
<li>Some duplication between BFFs is acceptable. Newman suggests extracting shared logic only when the same thing appears a third time, and pushing it into a downstream domain service rather than a shared library.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: one product page, two clients</span>
<p>The product page needs catalog, price, stock, reviews and recommendations (five services). The web app shows everything with full review text. The mobile app shows a compact card: title, price, a stock flag and the average rating.</p>
<ul><li><strong>Shared edge gateway</strong>: TLS termination, token validation, rate limits, routing <code>/web/**</code> and <code>/mobile/**</code>.</li>
<li><strong>Web BFF</strong> (web team): calls all five in parallel, returns the full page model.</li>
<li><strong>Mobile BFF</strong> (mobile team): calls four (no recommendations), returns a much smaller payload, and omits stock if inventory times out.</li></ul>
<p>Neither client knows that five services exist, and neither UI team waits for the other.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes at the edge</span>
<ul>
<li><strong>Business logic in the gateway.</strong> The gateway routes, composes and enforces edge policy. Pricing rules in gateway filters turn it into a hidden monolith that every team must change.</li>
<li><strong>One gateway team as a bottleneck</strong> for every client's needs, which is exactly the problem BFFs solve.</li>
<li><strong>Assuming the notes cover it.</strong> In the notes, the API gateway appears only inside architecture figures (Design Patterns pp. 43 and 45) with no explanation, as do service discovery and the circuit breaker.</li>
</ul></aside>`
    },
    {
      id: 'discovery',
      title: 'Service discovery: finding an instance to call',
      html: `
<p>Service instances come and go: autoscaling adds them, deployments replace them, crashes remove them, and each gets a new address. <dfn data-g="service-discovery">Service discovery</dfn> is how a caller finds a live one. Both forms rely on a <dfn data-g="service-registry">service registry</dfn> that tracks the instances; they differ in who reads it.</p>
<div class="table-scroll"><table><thead><tr><th scope="col"></th><th scope="col">Client-side discovery</th><th scope="col">Server-side discovery</th></tr></thead>
<tbody>
<tr><th scope="row">How</th><td>The caller asks the registry for instances, picks one (load balancing in the client), and calls it directly.</td><td>The caller sends the request to a router or load balancer at a fixed address; the router picks an instance.</td></tr>
<tr><th scope="row">Spring / platform example</th><td>Eureka (or Consul) + Spring Cloud LoadBalancer behind a <code>@LoadBalanced</code> client</td><td>Kubernetes Service; AWS Elastic Load Balancer</td></tr>
<tr><th scope="row">Pros</th><td>Fewer moving parts and network hops</td><td>Simple clients in any language; often built into the platform</td></tr>
<tr><th scope="row">Cons</th><td>Client coupled to the registry; a discovery library per language</td><td>An extra hop; a router to run and replicate unless the platform provides it; it must speak your protocols</td></tr>
</tbody></table></div>
<p><strong>Kubernetes does server-side discovery for you.</strong> A Service selects pods by label and gives them one stable name. Cluster DNS answers <code>inventory.shop.svc.cluster.local</code> with the Service's cluster IP, and Kubernetes keeps the Service's EndpointSlices up to date as pods change. A <em>headless</em> Service (<code>clusterIP: None</code>) instead returns the IPs of all selected pods, so clients can pick one themselves.</p>
<pre><code class="language-yaml"># Illustrative: callers just use http://inventory (same namespace)
apiVersion: v1
kind: Service
metadata:
  name: inventory
spec:
  selector:
    app: inventory        # every pod with this label is a backend
  ports:
    - port: 80
      targetPort: 8080</code></pre>
<p>On Kubernetes this is often all a Spring service needs. Spring Cloud Kubernetes adds a <code>DiscoveryClient</code> when you want instance metadata; whether you need it is a judgement call, not a rule. Outside Kubernetes, Spring Cloud LoadBalancer (round-robin by default, instance lists cached for 35 seconds by default) plus Eureka or Consul is the client-side option. Lesson 16.6 shows the code.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: the Netflix stack (Spring Cloud before 2020.0)</span>
<p>Older Spring Cloud code used <strong>Ribbon</strong> for client-side load balancing and <strong>Zuul 1</strong> as the gateway. Both went into maintenance mode with Spring Cloud Greenwich (announced December 2018) and were <strong>removed in Spring Cloud 2020.0 "Ilford"</strong> (December 2020). Their replacements are <strong>Spring Cloud LoadBalancer</strong> and <strong>Spring Cloud Gateway</strong>. <strong>Eureka was not removed</strong>: it still ships in Spring Cloud Netflix 5.1.0. Tutorials showing <code>@EnableZuulProxy</code> or Ribbon rules predate 2021.</p></aside>`
    },
    {
      id: 'mesh',
      title: 'Service mesh: sidecars, ambient mode, and one owner per concern',
      html: `
<p>Every service-to-service call needs the same plumbing: timeouts, retries, mutual TLS (mTLS: both sides prove who they are with certificates), load balancing and telemetry. You can put that in every application (a library such as Resilience4j, lesson 16.5), or in the infrastructure. A <dfn data-g="service-mesh">service mesh</dfn> does it in the infrastructure, with proxies that intercept each workload's east-west traffic.</p>
<ul>
<li><strong>Sidecar mode</strong>: a proxy runs as a <dfn data-g="sidecar">sidecar</dfn> container in every pod, sharing its lifecycle. The app talks plain HTTP to localhost; the proxy adds mTLS, retries and metrics. It works for any language, which is why polyglot fleets like it. The cost is one proxy per instance: Azure's Sidecar pattern advises against sidecars for small apps, chatty communication, or when the platform or a sidecar-less mesh already provides the feature.</li>
<li><strong>Ambient mode</strong> (Istio, generally available since 1.24 in November 2024): no proxy in the pod. A per-node Layer 4 proxy, <em>ztunnel</em>, handles mTLS, L4 authorization and telemetry. Optional per-namespace Envoy <em>waypoint</em> proxies add L7 features (HTTP routing, retries) only where you need them. Istio says sidecars remain "first-class citizens", and both modes can run in one mesh. The GA announcement reports overhead savings that "can exceed 90%" in some cases.</li>
</ul>
<p>The trap with layers is that each one is tempted to do everything. A client library retries, the gateway retries, the mesh retries, and during an outage they multiply.</p>
<div class="callout"><span class="callout-title">Worked example: retries at every layer</span>
<p>A mobile client, the gateway and the mesh each make <strong>3 tries</strong> (1 attempt + 2 retries) on failure. Payments is down. Every client try goes through the gateway's three, and each of those through the mesh's three.</p>
<pre><code class="language-java">// RetryLayers.java, run on JDK 25: payments always fails; count how many calls reach it.
static String withTries(int tries, Supplier&lt;String&gt; call) {
    RuntimeException last = null;
    for (int i = 0; i &lt; tries; i++) {
        try { return call.get(); } catch (RuntimeException e) { last = e; }
    }
    throw last;
}
// wrap payments in one withTries(...) per layer, then call once:
// 1 layer,  3 tries        -&gt;   3
// 3 layers x 3 tries       -&gt;  27
// 3 layers x 4 tries (1+3) -&gt;  64
// 5 layers x 3 tries       -&gt; 243</code></pre>
<p>One user action becomes <strong>27</strong> calls on a service that is already failing. Read configuration carefully: "3 retries" usually means 4 tries, which gives 4<sup>3</sup> = <strong>64</strong>. The Amazon Builders' Library uses the same arithmetic for a five-layer stack (3<sup>5</sup> = 243) and recommends retrying at a single layer.</p></div>
<p>The fix is a rule, not a tool: <strong>give each concern one owner.</strong> A typical split on Kubernetes with a mesh:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Concern</th><th scope="col">Owner</th><th scope="col">Why</th></tr></thead>
<tbody>
<tr><td>TLS from the internet, token validation, rate limits</td><td>Gateway</td><td>One place at the edge for north-south traffic</td></tr>
<tr><td>mTLS between services, service identity</td><td>Mesh</td><td>Uniform in every language, no app code</td></tr>
<tr><td>Retries and timeouts east-west</td><td>Mesh <em>or</em> app library, never both</td><td>Avoid multiplication; retry only idempotent calls (16.5)</td></tr>
<tr><td>Per-client aggregation and shaping</td><td>BFF</td><td>Owned by the UI team</td></tr>
<tr><td>Business authorization ("may this user refund this order?")</td><td>The owning service</td><td>Needs domain data; the mesh only knows which workload is calling</td></tr>
</tbody></table></div>
<p>Use the calculator to see how chain length and stacked retries grow.</p>`,
      widget: {
        type: 'calc',
        title: 'Chain availability and retry amplification',
        intro: '<p>Availability assumes every service in the chain is required and failures are independent. Retry counts assume the bottom service keeps failing, so every try at every layer runs.</p>',
        inputs: [
          { id: 'n', label: 'Services in the synchronous chain (caller included)', value: 4, min: 1, max: 20, step: 1 },
          { id: 'a', label: 'Availability of each service', value: 99.9, min: 90, max: 99.999, step: 0.001, unit: '%' },
          { id: 'layers', label: 'Layers that retry (client, gateway, mesh, app…)', value: 3, min: 1, max: 6, step: 1 },
          { id: 'tries', label: 'Tries per layer (1 attempt + retries)', value: 3, min: 1, max: 10, step: 1 }
        ],
        compute: function (v) {
          var each = v.a / 100;
          var chain = Math.pow(each, v.n);
          var minutes = (1 - chain) * 30 * 24 * 60;
          var calls = Math.pow(v.tries, v.layers);
          return {
            rows: [
              { label: 'Chain availability', value: Math.round(chain * 100000) / 1000, unit: '%', emph: true },
              { label: 'Allowed failure per 30 days', value: Math.round(minutes * 10) / 10, unit: 'min' },
              { label: 'Calls reaching the failing service per user action', value: calls, emph: true },
              { label: 'Same, if only one layer retries', value: v.tries }
            ],
            explain: '<p>Availability = a<sup>n</sup>; amplification = tries<sup>layers</sup>. Remove a synchronous hop (or make it asynchronous) to raise the first number; keep retries in one layer to shrink the second.</p>',
            warn: calls >= 27 ? 'Stacked retries: an outage turns each user action into ' + calls + ' calls on a service that is already failing.' : ''
          };
        }
      }
    },
    {
      id: 'choose',
      title: 'Choosing: a decision tree',
      html: `
<p>Work through one interaction at a time: "checkout needs a price" and "checkout tells shipping an order exists" deserve different answers in the same system. Each result says which layer owns retries, mTLS, authentication and aggregation.</p>`,
      widget: {
        type: 'decision',
        title: 'Sync or async? Gateway, BFF or mesh?',
        intro: '<p>Answer for one interaction between a caller and a service.</p>',
        start: 'q1',
        nodes: {
          q1: { q: 'Does the caller need the answer before it can continue?',
                help: '<p>Examples of yes: showing a price, authorizing a card while the user waits. Examples of no: sending an email, updating a search index, starting fulfilment.</p>',
                options: [ { label: 'Yes, it needs the result now', next: 'q3' }, { label: 'No, it only needs to know the work will happen', next: 'q2' } ] },
          q2: { q: 'How many services should react to it?',
                options: [ { label: 'Several, or more may subscribe later', result: 'pubsub' }, { label: 'Exactly one worker should handle each request', result: 'queue' } ] },
          q3: { q: 'Who is calling?',
                options: [ { label: 'An external client (browser, mobile app, partner)', next: 'q4' }, { label: 'Another service inside the system', next: 'q5' } ] },
          q4: { q: 'Do different clients need differently shaped data, built by different teams?',
                help: '<p>For example, the web page shows full reviews and recommendations while the mobile card shows four fields.</p>',
                options: [ { label: 'Yes, web and mobile differ', result: 'bff' }, { label: 'No, one API shape fits all clients', result: 'gateway' } ] },
          q5: { q: 'Do the services run on Kubernetes?',
                options: [ { label: 'Yes', next: 'q6' }, { label: 'No (VMs or bare metal)', result: 'registry' } ] },
          q6: { q: 'Polyglot fleet, or a requirement for mTLS and uniform traffic policy everywhere?',
                options: [ { label: 'Yes', result: 'mesh' }, { label: 'No: a few JVM services, no mTLS mandate yet', result: 'k8sdns' } ] }
        },
        results: {
          pubsub: { title: 'Publish an event (pub/sub)',
            html: '<p>Publish <code>OrderPlaced</code> to a topic; each interested service subscribes. The publisher does not know its consumers, so new ones need no change to it. Return 202 to the user if a user is waiting.</p><ul><li><strong>Retries</strong>: broker redelivery to each consumer, then a dead-letter queue (17.1). Consumers must be idempotent.</li><li><strong>mTLS / auth</strong>: TLS and credentials between each client and the broker; topic-level ACLs.</li><li><strong>Aggregation</strong>: none at publish time; build read views from events if needed (16.3).</li></ul><p>Publish reliably with a transactional outbox, not a send inside <code>@Transactional</code> (16.3).</p>' },
          queue: { title: 'Send a command through a queue',
            html: '<p>Put a "charge order 42" message on a queue that one worker group consumes. Workers can be scaled out and the caller survives the worker being down for a while.</p><ul><li><strong>Retries</strong>: redelivery when the worker does not acknowledge, then a dead-letter queue. Make the handler idempotent.</li><li><strong>mTLS / auth</strong>: broker TLS and per-queue permissions.</li><li><strong>Aggregation</strong>: none; the caller gets 202 and a status resource to poll, or a notification later.</li></ul><p>Watch backlog age: a queue only buys time if consumers can catch up.</p>' },
          bff: { title: 'Edge gateway + one BFF per experience',
            html: '<p>Keep one thin gateway for edge concerns and put a BFF behind it for each user experience, owned by that UI team.</p><ul><li><strong>Auth</strong>: token validation at the gateway; business authorization in the owning services.</li><li><strong>Aggregation</strong>: in each BFF, with parallel fan-out and graceful degradation.</li><li><strong>Retries</strong>: in one place for east-west calls (BFF client library or mesh), only for idempotent requests.</li><li><strong>mTLS</strong>: mesh or per-service TLS behind the edge.</li></ul><p>Not needed for a single web UI with little aggregation.</p>' },
          gateway: { title: 'One API gateway',
            html: '<p>A single entry point that routes and, where useful, composes. Spring Cloud Gateway is the Spring option (16.6).</p><ul><li><strong>Auth</strong>: authentication and rate limits at the gateway.</li><li><strong>Aggregation</strong>: simple fan-out in the gateway; keep business rules out.</li><li><strong>Retries</strong>: at the gateway for idempotent reads only, and then nowhere else on that path.</li><li><strong>mTLS</strong>: gateway to services through the mesh or service TLS.</li></ul><p>Revisit with BFFs when client needs start to diverge or the gateway team becomes a queue.</p>' },
          registry: { title: 'Registry + client-side load balancing',
            html: '<p>Without a platform router, run a registry (Eureka or Consul) and let callers pick instances with Spring Cloud LoadBalancer (round-robin by default).</p><ul><li><strong>Retries / timeouts</strong>: in the calling application (Resilience4j or Spring retry support, 16.5).</li><li><strong>mTLS</strong>: configured in each application, since there is no mesh.</li><li><strong>Auth</strong>: tokens propagated and checked by each service.</li><li><strong>Aggregation</strong>: in a gateway or BFF if clients are external.</li></ul><p>Every language in the fleet needs its own discovery client: the main cost of this option.</p>' },
          mesh: { title: 'Service mesh (sidecar or ambient)',
            html: '<p>Let the mesh own transport concerns for east-west traffic, in every language, without code changes. Consider ambient mode first if per-pod proxy overhead matters; add waypoint proxies only where you need L7 features.</p><ul><li><strong>mTLS</strong>: the mesh, everywhere.</li><li><strong>Retries / timeouts</strong>: the mesh, and therefore <em>not</em> the application libraries.</li><li><strong>Auth</strong>: workload identity and coarse policy in the mesh; business authorization stays in services.</li><li><strong>Discovery</strong>: Kubernetes Service DNS.</li></ul><p>A mesh is a platform to operate; small teams with few services often do not need one yet.</p>' },
          k8sdns: { title: 'Kubernetes Service DNS + in-app resilience',
            html: '<p>Call <code>http://inventory</code> and let the Kubernetes Service load-balance across pods: server-side discovery with nothing extra to run.</p><ul><li><strong>Retries / timeouts</strong>: in the calling application (16.5), one layer only.</li><li><strong>mTLS</strong>: per-service TLS if required; add a mesh when mTLS everywhere becomes a requirement.</li><li><strong>Auth</strong>: tokens checked by each service.</li><li><strong>Aggregation</strong>: gateway or BFF at the edge.</li></ul><p>The simplest setup that works for a handful of Spring services.</p>' }
        }
      }
    },
    {
      id: 'wrap',
      title: 'Going further and interview angles',
      html: `
<details class="deeper"><summary>🔬 Go deeper: ambient internals, native sidecars, gRPC east-west</summary><div>
<p><strong>Ambient data plane.</strong> ztunnel is written in Rust, does not parse HTTP, and carries traffic between nodes over HBONE, a tunnel based on HTTP CONNECT. Waypoints are ordinary Envoy proxies running outside the application pods, deployed per namespace only where L7 policy is needed. Istio's docs say waypoints are heavier than the ztunnel layer alone, so the L4 baseline is cheap and L7 is paid for where used.</p>
<p><strong>Kubernetes native sidecars.</strong> Kubernetes now has native sidecar containers, which are guaranteed to start before the main container and to stop after it (as Azure's Sidecar pattern page notes). That fixes the old races where a mesh proxy was not ready at app start-up, or exited first at shutdown while the app still needed it.</p>
<p><strong>gRPC for east-west.</strong> A common split is JSON over HTTP at the edge and gRPC (HTTP/2, Protobuf contracts, streaming) between services. A gateway translates between them, which is one of the gateway duties listed above. Lesson 20.2 compares the transports.</p>
<p><strong>Not every hop needs a choice of tool.</strong> "Smart endpoints and dumb pipes" (Lewis and Fowler, see 16.1): keep business logic in services, and keep brokers, gateways and meshes to transport and policy.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul>
<li><strong>"Gateway vs BFF vs service mesh: who does what?"</strong> Gateway: north-south entry, routing, edge auth. BFF: shaping and aggregation for one client, owned by its UI team. Mesh: east-west transport (mTLS, retries, telemetry). Then say which layer owns retries, and why only one.</li>
<li><strong>"Client-side or server-side discovery on Kubernetes?"</strong> Server-side through Service DNS comes free; a client-side registry adds value mainly outside Kubernetes or when you need instance metadata.</li>
<li><strong>"When would you make this call asynchronous?"</strong> When the caller does not need the result to continue. State the price: eventual consistency, idempotent consumers, a status endpoint, a broker to run.</li>
<li>Senior: <strong>"Our checkout calls five services in a row and keeps failing. What do you change?"</strong> Compute 0.999<sup>6</sup> ≈ 99.4% (checkout plus five); remove hops (move non-essential steps to events), cache or precompute reads, add timeouts and a single retry layer with budgets, and degrade gracefully.</li>
</ul></aside>`
    }
  ],
  takeaways: [
    'Synchronous calls couple caller and callee in time: a chain of n required services each at availability a is about a<sup>n</sup> available (four at 99.9% ≈ 99.6%).',
    'Asynchronous messaging lowers the caller\'s latency, not the end-to-end completion time; it costs eventual consistency, duplicate handling and a broker.',
    'An API gateway is the north-south entry point (routing, fan-out, edge auth); a BFF shapes data for one user experience and belongs to that UI\'s team.',
    'Client-side discovery asks a registry and balances in the client; server-side discovery goes through a router. Kubernetes Services give server-side discovery for free.',
    'A service mesh moves mTLS, retries and telemetry out of the app, with per-pod sidecars or (Istio ambient, GA in 1.24) per-node ztunnels plus optional waypoints.',
    'Give each concern one owner: 3 tries at each of 3 layers send 27 calls to a failing service.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Checkout calls pricing, then inventory, then payments, and needs all three. Each of the four services (checkout included) is 99.9% available, failing independently. About how available is a checkout request?',
      choices: ['99.9%', '99.7%', '99.6%', '96.0%'], answer: 2,
      explain: '<p>All four must be up: 0.999<sup>4</sup> ≈ 0.996, so about 99.6%. 99.7% is 0.999<sup>3</sup>, which forgets that the caller is part of the chain.</p>' },
    { id: 'q2', type: 'tf', prompt: 'In a point-to-point queue, a message is deleted as soon as a consumer retrieves it.', answer: false,
      explain: '<p>False. A classic queue deletes the message after the consumer <em>acknowledges</em> it; if the consumer dies first, the message is redelivered (hence duplicates). Kafka does not delete on consumption at all: messages stay for the retention period and consumers track offsets.</p>' },
    { id: 'q3', type: 'fill', prompt: 'The client, the gateway and the mesh each make 3 tries (1 attempt + 2 retries) when a call fails. Payments is down. How many calls reach payments for one user action?',
      answer: '27', accept: ['twenty-seven', 'twenty seven'],
      explain: '<p>3 × 3 × 3 = 27, confirmed by running nested retry loops on JDK 25. With "3 retries" per layer (4 tries) it would be 4<sup>3</sup> = 64.</p>' },
    { id: 'q4', type: 'scenario', stem: '<p>The web app and the mobile app both show a product page built from five services. Web wants full review text and recommendations; mobile wants a compact card with four fields. The two UIs are built by different teams, and today every change waits for the platform team that owns the single gateway.</p>',
      prompt: 'What structure fits best?',
      choices: ['A thin edge gateway plus one BFF per experience, each owned by its UI team', 'Let both apps call the five services directly', 'Add more endpoints and flags to the single shared gateway', 'Move the five services into a service mesh'], answer: 0,
      explain: '<p>BFFs give each experience its own aggregation and payload, released with its UI by its own team, which removes the gateway-team queue. Direct calls expose the internal split and cost mobile round trips; a mesh handles east-west transport, not client shaping.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'Which of these is <em>server-side</em> service discovery?',
      choices: ['Calling <code>http://inventory</code>, a Kubernetes Service that forwards to one of the selected pods', 'Asking Eureka for instances and picking one with Spring Cloud LoadBalancer', 'Hard-coding a list of instance IPs in configuration', 'A headless Service whose DNS returns every pod IP for the client to choose from'], answer: 0,
      explain: '<p>With a normal Service the caller uses one stable name and the platform picks the instance. Eureka + LoadBalancer is client-side; a headless Service hands the choice back to the client; a hard-coded list is no discovery at all.</p>' },
    { id: 'q6', type: 'tf', prompt: 'Making the checkout-to-fulfilment step asynchronous makes orders finish sooner end-to-end.', answer: false,
      explain: '<p>False. The caller returns sooner (our run: about 91 ms down to under 1 ms), but the work still takes as long (about 92 ms). Async trades caller latency for eventual consistency.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'In Istio ambient mode, what provides mTLS for a pod that has no sidecar?',
      choices: ['ztunnel, a per-node Layer 4 proxy', 'A waypoint proxy injected into every pod', 'The application, through a TLS library', 'The API gateway'], answer: 0,
      explain: '<p>ztunnel runs once per node and handles mTLS, L4 authorization and telemetry. Waypoints are optional Envoy proxies outside the pods, added for L7 features.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'A Spring Cloud application written in 2019 uses Ribbon and Zuul 1. What replaces them on a current release train?',
      choices: ['Spring Cloud LoadBalancer and Spring Cloud Gateway', 'Eureka and Hystrix', 'Ribbon 3 and Zuul 3', 'Nothing; both are still shipped'], answer: 0,
      explain: '<p>Ribbon and Zuul 1 were removed in Spring Cloud 2020.0 "Ilford" (December 2020). Spring Cloud LoadBalancer and Spring Cloud Gateway replace them. Eureka is a registry, not a replacement, and it is still shipped; Hystrix was removed too.</p>' },
    { id: 'q9', type: 'scenario', stem: '<p>During a payments outage, its request rate jumps to many times normal traffic and it cannot recover even after the root cause is fixed. The mobile SDK, the gateway and the mesh all have retries enabled.</p>',
      prompt: 'What is the most effective structural fix?',
      choices: ['Keep retries in one layer only (with backoff and a budget) and turn them off elsewhere', 'Raise the retry count in the mesh so calls eventually succeed', 'Add a fourth retry layer inside payments', 'Make payments synchronous end to end'], answer: 0,
      explain: '<p>Stacked retries multiply: tries<sup>layers</sup>. One owner for retries, with backoff and a retry budget (16.5), removes the amplification. More retries make the storm worse.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Sync vs async: what does each couple?', back: 'Sync couples caller and callee in time (callee down = caller fails). Async decouples them through a broker, at the price of eventual consistency and duplicate handling.' },
    { id: 'f2', front: 'Availability of a chain of n required services, each a?', back: 'About a<sup>n</sup> (independent failures). Four at 99.9% ≈ 99.6%.' },
    { id: 'f3', front: 'What does HTTP 202 Accepted promise?', back: 'Only that the request was accepted for processing, not that it will succeed (RFC 9110: intentionally noncommittal). Point the client to a status resource.' },
    { id: 'f4', front: 'API gateway duties?', back: 'Single entry point: routing, fan-out/composition, client-specific APIs, protocol translation, edge authentication. Cost: a component to run and an extra hop.' },
    { id: 'f5', front: 'BFF in one line?', back: 'One backend per user experience, owned by that UI\'s team, shaping and aggregating data for that client only ("one experience, one BFF").' },
    { id: 'f6', front: 'Client-side vs server-side discovery?', back: 'Client-side: query a registry, pick an instance in the client (Eureka + Spring Cloud LoadBalancer). Server-side: call a router/load balancer that picks (Kubernetes Service, AWS ELB).' },
    { id: 'f7', front: 'Kubernetes Service vs headless Service DNS?', back: 'Normal: the name resolves to one cluster IP that load-balances to pods. Headless (clusterIP: None): the name resolves to all selected pod IPs.' },
    { id: 'f8', front: 'Sidecar vs ambient mesh?', back: 'Sidecar: a proxy in every pod. Ambient (Istio, GA 1.24): per-node ztunnel for L4/mTLS plus optional waypoint proxies for L7; no proxy in the pod.' },
    { id: 'f9', front: 'Retry amplification formula?', back: 'tries<sup>layers</sup>: 3 tries at 3 layers = 27; "3 retries" (4 tries) at 3 layers = 64; 3 tries at 5 layers = 243.' },
    { id: 'f10', front: 'Netflix OSS replacements in Spring Cloud?', back: 'Ribbon → Spring Cloud LoadBalancer; Zuul 1 → Spring Cloud Gateway; Hystrix → Spring Cloud CircuitBreaker (Resilience4j). Removed in 2020.0; Eureka still shipped.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Assign the concerns.</strong> A shop runs on Kubernetes with Istio. Traffic: browser and mobile apps → gateway → web BFF / mobile BFF → orders, payments, inventory (Java and Go). Assign each concern to exactly one layer: TLS from the internet, token validation, mTLS between services, retries for <code>GET /inventory</code>, retries for <code>POST /payments</code>, aggregation for the mobile card, "may this user refund this order?".</p>',
      hint: '<p>North-south vs east-west; who has the domain data; which calls are safe to repeat.</p>',
      solution: '<ul><li>Internet TLS and token validation: <strong>gateway</strong>.</li><li>mTLS between services: <strong>mesh</strong> (works for Java and Go alike).</li><li>Retries for <code>GET /inventory</code>: <strong>mesh</strong> (and therefore not the BFF\'s HTTP client too).</li><li>Retries for <code>POST /payments</code>: <strong>none automatically</strong>, unless the API takes an idempotency key (16.5, 19.6); then one layer only.</li><li>Mobile card aggregation: <strong>mobile BFF</strong>.</li><li>Refund authorization: <strong>payments/orders service</strong>, which has the order data; the mesh only knows which workload is calling.</li></ul>' },
    { id: 'e2',
      prompt: '<p><strong>Compute the chain.</strong> Checkout (99.95%) calls pricing (99.9%), inventory (99.9%) and payments (99.9%) synchronously and needs all of them. (a) What is the availability of a checkout request? (b) Inventory reservation is moved to an event, so checkout no longer waits for it. What is it now? (c) Roughly how many minutes per 30 days of failure does (b) save compared with (a)?</p>',
      hint: '<p>Multiply the availabilities of the services the request must wait for. A 30-day month has 43,200 minutes.</p>',
      solution: '<p>(a) 0.9995 × 0.999<sup>3</sup> ≈ 0.99650 → <strong>99.65%</strong>. (b) 0.9995 × 0.999<sup>2</sup> ≈ 0.99750 → <strong>99.75%</strong>. (c) (0.99750 − 0.99650) × 43,200 ≈ <strong>43 minutes</strong> per month, roughly one service\'s whole 99.9% budget. (Computed with Node.) The event path now needs its own reliability: an outbox and an idempotent consumer (16.3).</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Design_Patterns_29Dec25.pdf', pages: '43, 45', note: 'API gateway, service discovery and circuit breaker appear only in figures; explained here' },
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '67–68', note: 'queue/pub-sub claims; corrected' },
    { kind: 'web', title: 'Pattern: API Gateway / Backends for Frontends', publisher: 'microservices.io (C. Richardson)', url: 'https://microservices.io/patterns/apigateway.html', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Backends For Frontends', publisher: 'Sam Newman', url: 'https://samnewman.io/patterns/architectural/bff/', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Pattern: Client-side service discovery', publisher: 'microservices.io', url: 'https://microservices.io/patterns/client-side-discovery.html', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Pattern: Server-side service discovery', publisher: 'microservices.io', url: 'https://microservices.io/patterns/server-side-discovery.html', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Service (Kubernetes concepts)', publisher: 'Kubernetes', url: 'https://kubernetes.io/docs/concepts/services-networking/service/', retrieved: '2026-12-26' },
    { kind: 'web', title: 'DNS for Services and Pods', publisher: 'Kubernetes', url: 'https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Ambient mode overview (Istio 1.32 docs)', publisher: 'Istio', url: 'https://istio.io/latest/docs/ambient/overview/', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Istio\'s ambient mode reaches General Availability in v1.24 (2024-11-07)', publisher: 'Istio blog', url: 'https://istio.io/latest/blog/2024/ambient-reaches-ga/', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Sidecar pattern', publisher: 'Microsoft Azure Architecture Center', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/sidecar', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Spring Cloud LoadBalancer (Spring Cloud Commons 5.1.1)', publisher: 'Spring', url: 'https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/loadbalancer.html', retrieved: '2026-12-26' },
    { kind: 'web', title: 'RFC 9110 HTTP Semantics, §15.3.3 202 Accepted', publisher: 'IETF', url: 'https://www.rfc-editor.org/rfc/rfc9110.html', retrieved: '2026-12-26' },
    { kind: 'web', title: 'Spring Cloud 2020.0 Release Notes (Netflix module removals)', publisher: 'Spring Cloud (GitHub wiki)', url: 'https://github.com/spring-cloud/spring-cloud-release/wiki/Spring-Cloud-2020.0-Release-Notes', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Cloud Netflix reference 5.1.0 (Eureka)', publisher: 'Spring', url: 'https://docs.spring.io/spring-cloud-netflix/reference/', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Timeouts, retries, and backoff with jitter (M. Brooker)', publisher: 'Amazon Builders\' Library', url: 'https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Avoiding insurmountable queue backlogs', publisher: 'Amazon Builders\' Library', url: 'https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Pattern: Microservice Architecture (dark energy and dark matter forces)', publisher: 'microservices.io', url: 'https://microservices.io/patterns/microservices.html', retrieved: '2026-12-26' },
    { kind: 'note', title: 'Verified by running', note: 'RetryLayers.java (3, 27, 64, 243 calls) and SyncVsAsync.java (sync caller ~91 ms; async caller 0 ms, completion ~92–98 ms) were run on Eclipse Temurin 25.0.5.1 on 2026-12-26. Chain availabilities (0.999^3 = 99.700%, 0.999^4 = 99.601%, 43.2 vs 172.5 min per 30 days) and exercise e2 were computed with Node 22. Latency values are illustrative; the YAML is an illustrative shape from the Kubernetes docs, not applied to a cluster.' }
  ]
});
