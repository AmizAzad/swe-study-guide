/* Lesson 16.2 — Decomposition & migration: business capability or subdomain, Strangler Fig.
   Facts: microservices.io decomposition patterns (Richardson), Fowler "Strangler Fig" (updated 2024-08-22) and
   "MonolithFirst", Azure Architecture Center Strangler Fig and Anti-corruption Layer patterns, Spring Cloud Gateway 5.1.1
   reference (Weight predicate), Spring Cloud 2020.0 release notes (Netflix OSS removals), Debezium 3.8 architecture docs.
   The scoring and weight arithmetic was checked with a small Node script (SCRATCH/verify/g16a/16.2, 2026-12-26).
   Scores and the four-week timeline are illustrative, not measurements. */
(function () {
  'use strict';
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  /* One frame of the Strangler timeline.
     o.facade: bool; o.w: % of /api/payments/** sent to the new service; o.svc: 'none'|'built';
     o.pay: opacity of the monolith's Payments module (0 = removed); o.sync: 'none'|'cdc'|'stopped';
     o.sor: 'legacy'|'new' (system of record for payment data); o.dropped: legacy payment tables removed. */
  var n = 0;
  function frame(o, title) {
    var id = 'sf' + (++n);
    var s = '<svg viewBox="0 0 640 330" style="width:100%;max-width:640px;height:auto" role="img" aria-labelledby="' + id + 't">' +
      '<title id="' + id + 't">' + esc(title) + '</title>' +
      '<defs><marker id="' + id + 'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>';
    // Routing panel
    s += '<rect x="6" y="6" width="300" height="150" rx="8" fill="none" stroke="currentColor" stroke-width="' + (o.facade ? 2 : 1) + '" stroke-dasharray="' + (o.facade ? 'none' : '5 4') + '"/>' +
      '<text x="16" y="28" font-size="15" font-weight="700" fill="currentColor">' + (o.facade ? 'Façade routes' : 'No façade: clients call the monolith') + '</text>';
    var routes = [['/api/orders/**', 0], ['/api/payments/**', o.w], ['/api/inventory/**', 0]];
    routes.forEach(function (r, i) {
      var y = 52 + i * 34, nw = Math.round(170 * r[1] / 100);
      s += '<text x="16" y="' + (y + 4) + '" font-size="13" fill="currentColor">' + r[0] + '</text>' +
        '<rect x="16" y="' + (y + 10) + '" width="170" height="12" rx="3" fill="var(--code-bg)" stroke="currentColor" stroke-width=".6"/>' +
        (nw ? '<rect x="' + (16 + 170 - nw) + '" y="' + (y + 10) + '" width="' + nw + '" height="12" rx="3" fill="var(--accent)"/>' : '') +
        '<text x="194" y="' + (y + 21) + '" font-size="13" fill="currentColor">' + (r[1] ? 'new ' + r[1] + '%' : 'legacy 100%') + '</text>';
    });
    // Monolith with modules
    s += '<rect x="330" y="6" width="304" height="100" rx="8" fill="none" stroke="currentColor"/>' +
      '<text x="342" y="26" font-size="15" font-weight="700" fill="currentColor">Order monolith</text>';
    [['Orders', 1], ['Payments', o.pay], ['Inventory', 1], ['Shipping', 1]].forEach(function (m, i) {
      var x = 342 + i * 72;
      if (m[1] === 0) {
        s += '<rect x="' + x + '" y="40" width="66" height="52" rx="5" fill="none" stroke="currentColor" stroke-dasharray="3 3" stroke-opacity=".5"/>' +
          '<text x="' + (x + 33) + '" y="70" text-anchor="middle" font-size="12" fill="currentColor" fill-opacity=".6">removed</text>';
      } else {
        s += '<g opacity="' + m[1] + '"><rect x="' + x + '" y="40" width="66" height="52" rx="5" fill="var(--surface)" stroke="currentColor"/>' +
          '<text x="' + (x + 33) + '" y="70" text-anchor="middle" font-size="12" fill="currentColor">' + m[0] + '</text></g>';
      }
    });
    // New service
    if (o.svc === 'built') {
      s += '<rect x="330" y="116" width="304" height="40" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>' +
        '<text x="482" y="141" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">payments service (new)</text>';
    } else {
      s += '<rect x="330" y="116" width="304" height="40" rx="8" fill="none" stroke="currentColor" stroke-dasharray="5 4" stroke-opacity=".5"/>' +
        '<text x="482" y="141" text-anchor="middle" font-size="13" fill="currentColor" fill-opacity=".7">payments service: not built yet</text>';
    }
    // Data lane
    s += '<text x="6" y="186" font-size="15" font-weight="700" fill="currentColor">Data</text>' +
      '<rect x="6" y="196" width="250" height="96" rx="8" fill="none" stroke="currentColor" stroke-width="' + (o.sor === 'legacy' ? 2.5 : 1) + '"/>' +
      '<text x="18" y="218" font-size="14" font-weight="700" fill="currentColor">Legacy database</text>' +
      '<text x="18" y="240" font-size="13" fill="currentColor">orders, inventory, shipping tables</text>' +
      (o.dropped
        ? '<text x="18" y="262" font-size="13" fill="currentColor" text-decoration="line-through" fill-opacity=".6">payments tables (dropped)</text>'
        : '<text x="18" y="262" font-size="13" fill="currentColor">payments tables' + (o.sync === 'stopped' ? ' (frozen)' : '') + '</text>') +
      (o.sor === 'legacy' ? '<text x="18" y="284" font-size="12" font-weight="700" fill="var(--success)">system of record for payments</text>' : '');
    if (o.svc === 'built') {
      s += '<rect x="384" y="196" width="250" height="96" rx="8" fill="none" stroke="currentColor" stroke-width="' + (o.sor === 'new' ? 2.5 : 1) + '"/>' +
        '<text x="396" y="218" font-size="14" font-weight="700" fill="currentColor">New payments database</text>' +
        '<text x="396" y="240" font-size="13" fill="currentColor">' + (o.sor === 'new' ? 'payments tables (live)' : 'copy kept in sync') + '</text>' +
        (o.sor === 'new' ? '<text x="396" y="284" font-size="12" font-weight="700" fill="var(--success)">system of record for payments</text>' : '');
    }
    if (o.sync === 'cdc') {
      s += '<g color="var(--accent)"><line x1="260" y1="244" x2="378" y2="244" stroke="currentColor" stroke-width="2.5" marker-end="url(#' + id + 'a)"/>' +
        '<text x="319" y="234" text-anchor="middle" font-size="12" fill="currentColor">ETL, then CDC</text></g>';
    } else if (o.sync === 'stopped') {
      s += '<line x1="260" y1="244" x2="378" y2="244" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 4" stroke-opacity=".6"/>' +
        '<text x="319" y="234" text-anchor="middle" font-size="12" fill="currentColor" fill-opacity=".7">sync stopped</text>';
    }
    s += '<text x="6" y="318" font-size="13" fill="currentColor">' + esc(o.note) + '</text>';
    return s + '</svg>';
  }

  var STEPS = [
    { title: 'Before: one monolith, one database',
      o: { facade: false, w: 0, svc: 'none', pay: 1, sync: 'none', sor: 'legacy', note: 'Clients call the monolith directly. Nothing can be redirected yet.' },
      caption: 'The starting point. Clients call the monolith directly, so there is no place to send some requests elsewhere. Rollback cost: nothing has changed.' },
    { title: 'Week 0: put the façade in front',
      o: { facade: true, w: 0, svc: 'none', pay: 1, sync: 'none', sor: 'legacy', note: 'Every route still goes to the monolith, but now through the façade.' },
      caption: 'Add a routing façade (for example Spring Cloud Gateway, lesson 16.6) and point every route at the monolith. Users notice nothing. Rollback: point clients back at the monolith; one routing change.' },
    { title: 'Week 0: build the payments service, load and sync its data',
      o: { facade: true, w: 0, svc: 'built', pay: 1, sync: 'cdc', sor: 'legacy', note: 'New service is live but gets 0% of traffic. Legacy tables are still the truth.' },
      caption: 'Deploy the new payments service with 0% of traffic. An ETL job copies the historical payment rows into its database, then change data capture streams every new commit. Rollback: switch the new service off; no user ever touched it.' },
    { title: 'Week 1: 10% of /api/payments/** goes to the new service',
      o: { facade: true, w: 10, svc: 'built', pay: 1, sync: 'cdc', sor: 'legacy', note: 'Canary: 10% new. Legacy payment tables remain the system of record.' },
      caption: 'Shift a small share of payment requests. The new service still writes the legacy payment tables (a temporary shared database), and CDC keeps its own copy current. Rollback: set its route weight back; seconds, and no data has to move.' },
    { title: 'Week 2: 50%',
      o: { facade: true, w: 50, svc: 'built', pay: 0.75, sync: 'cdc', sor: 'legacy', note: 'Half the payment traffic runs on new code.' },
      caption: 'Half the traffic now runs on the new code. Rolling back is still a routing change, but any bad rows the new code wrote while it was live must be found and repaired, so that cost grows with traffic share and time.' },
    { title: 'Week 3: 100%; the monolith\'s payments code goes idle',
      o: { facade: true, w: 100, svc: 'built', pay: 0.35, sync: 'cdc', sor: 'legacy', note: 'All payment requests hit the new service. Compare both copies of the data.' },
      caption: 'All payment requests go to the new service; the monolith\'s payments module receives none. Run consistency checks between the legacy tables and the new database. Rollback: still a routing change, because the legacy tables are complete.' },
    { title: 'Week 4: cut over the data',
      o: { facade: true, w: 100, svc: 'built', pay: 0.35, sync: 'stopped', sor: 'new', note: 'The new database is now the system of record. Legacy tables are frozen.' },
      caption: 'After validation, the new database becomes the system of record and the service stops writing the legacy tables. Rollback: still possible while the legacy tables and sync exist, but every change made since the cut-over must be copied back first.' },
    { title: 'Later: drop the legacy tables and code',
      o: { facade: true, w: 100, svc: 'built', pay: 0, sync: 'none', sor: 'new', dropped: true, note: 'Legacy payment tables and code removed. Repeat for the next capability.' },
      caption: 'Only after a validation period, remove the payment tables, procedures and code from the monolith. Rollback now means restoring those objects and replaying data changes: slow and risky, so treat this as a deliberate final step. Then repeat for the next capability.' }
  ];

  LP.registerLesson({
    id: '16.2',
    title: 'Decomposition & migration: business capability, subdomain, Strangler Fig',
    objectives: [
      'Find service boundaries with two lenses, business capability and subdomain, and explain why "decompose by transaction" is not a standard pattern.',
      'Score candidate modules and justify which one to extract first.',
      'Plan a Strangler Fig migration: a routing façade, seams, an anti-corruption layer and a gradual traffic shift.',
      'Strangle the data with ETL plus change data capture, and say what rollback costs at each phase.',
      'Recognise when the Strangler Fig does not fit, and the risks it brings when it does.'
    ],
    sections: [
      {
        id: 'boundaries',
        title: 'Where to cut: business capabilities and subdomains',
        html: `
<p>Lesson 16.1 asked <em>whether</em> to split a system. This lesson asks <em>where</em> to split it, and how to get from a running monolith to services without stopping the business.
Bad boundaries are expensive: two services that must always change together are worse than one module, because every change now needs two deployments and a network call between them.</p>
<p>The microservices.io pattern catalogue offers two ways to find good boundaries:</p>
<ul>
<li><strong>Decompose by <dfn data-g="business-capability">business capability</dfn></strong>. A capability is something the business does to create value. For an online shop: product catalogue management, inventory management, order management, delivery management. Each capability becomes a service.</li>
<li><strong>Decompose by <dfn data-g="subdomain">subdomain</dfn></strong>, a term from domain-driven design (DDD). The business problem space splits into subdomains, classed as <em>core</em> (what makes you different, so build it yourself and put your best people on it), <em>supporting</em> (needed but not special; build or outsource) and <em>generic</em> (the same for everyone, such as email delivery; ideally buy it off the shelf).</li>
</ul>
<p>Look at the shop examples: the two lists are the same. The catalogue presents the two patterns as alternatives, and they promise the same benefits: stable boundaries (businesses change what they do slowly), cohesive and <dfn data-g="coupling">loosely coupled</dfn> services, and autonomous teams. They also share the same hard part: you need a real understanding of the business, and you find the boundaries iteratively, starting from the organisation chart and a high-level domain model.
Treat them as two lenses on one goal. Capabilities come from business architecture and are a good way to talk with managers; subdomains come from DDD and help you decide where to invest.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Cut along lines where the <em>business</em> changes independently, not along technical layers. A boundary is good when most changes stay inside one service. By <dfn data-g="conways-law">Conway's law</dfn> (lesson 16.1), boundaries also tend to follow team lines, so drawing services and drawing teams is one decision, not two.</p></aside>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (from the notes, Design Patterns p.46): "decompose by transaction" as a third standard pattern</span>
<p>The notes list three decomposition methods: by business capability, by transaction and by subdomain. The microservices.io catalogue, the usual reference, has only the first and the last. "By transaction" appears in some third-party articles.
Its idea (keep the steps of one business transaction in one service to avoid distributed transactions) is a useful <em>check</em> on a boundary, not a separate way to find one. If a boundary forces a common operation to span several services, that is a sign the boundary is wrong, and lesson 16.3 shows what it costs (sagas instead of ACID).</p></aside>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: splitting by technical layer</span>
<p>A "UI service", a "business-logic service" and a "database service" is not a microservice architecture. Every feature touches all three, so every change needs three teams and three deployments. That is the <em>opposite</em> of what capability or subdomain boundaries buy you.</p></aside>`
      },
      {
        id: 'first',
        title: 'Choosing the first service to extract',
        html: `
<p>You rarely split a whole monolith at once. You extract one piece, learn, then extract the next. Fowler's "Monolith First" article suggests peeling services off at the <em>edges</em> of a monolith. A simple way to compare candidates is to score each module on four questions:</p>
<ul>
<li><strong>Coupling</strong>: how few calls, shared tables and joins does it have with the rest? (Fewer = easier to cut.)</li>
<li><strong>Change rate</strong>: does it change often? Then independent deployment pays off quickly.</li>
<li><strong>Scaling need</strong>: does it need a very different number of instances from the rest (lesson 16.1)?</li>
<li><strong>Isolation need</strong>: compliance, security or availability rules that would be easier to meet in a separate unit.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: an order monolith (scores are illustrative)</span>
<p>An online shop runs one Spring Boot monolith with Orders, Payments, Catalog and Notifications modules. The team scores each from 1 (bad first candidate) to 5 (good):</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Module</th><th scope="col">Low coupling</th><th scope="col">Change rate</th><th scope="col">Scaling need</th><th scope="col">Isolation need</th><th scope="col">Total</th></tr></thead>
<tbody><tr><td><strong>Payments</strong></td><td>4</td><td>4</td><td>3</td><td>5</td><td><strong>16</strong></td></tr>
<tr><td>Catalog</td><td>3</td><td>3</td><td>5</td><td>1</td><td>12</td></tr>
<tr><td>Orders</td><td>1</td><td>4</td><td>3</td><td>2</td><td>10</td></tr>
<tr><td>Notifications</td><td>5</td><td>2</td><td>2</td><td>1</td><td>10</td></tr></tbody></table></div>
<ul>
<li><strong>Payments wins.</strong> It talks to the rest through a narrow interface (authorise, capture, refund), the payment-provider integration changes often, and card handling falls under extra rules (PCI DSS). <span class="uncertain">Isolating card handling in one service can shrink the part of the system those rules apply to</span>, which is the "isolation" score.</li>
<li><strong>Orders loses</strong> despite changing often: it sits in the middle of everything, so cutting it first would turn many local calls into remote ones at once.</li>
<li><strong>Notifications</strong> is the easiest cut (an edge with almost no coupling) but brings little value. Some teams extract an edge like this <em>first</em>, purely to build the pipeline, gateway and monitoring with low risk. That is a valid choice; say so explicitly when you make it.</li>
</ul>
<p>The numbers are a structured opinion, not a measurement. Their value is that the team argues about the same four questions.</p></div>`
      },
      {
        id: 'strangler',
        title: 'The Strangler Fig: replace a system while it runs',
        html: `
<p>The alternative to extracting piece by piece is the big-bang rewrite: build the new system next to the old one and switch over one weekend. Fowler's article lists why that usually fails: it takes years, users need new features in the meantime, nobody can fully specify what the old system does, and much of what it does is no longer wanted anyway.</p>
<p>The <dfn data-g="strangler-fig">Strangler Fig</dfn> is the gradual alternative. Fowler named it after the strangler figs he saw in Queensland in 2001: the vine grows around a host tree and eventually replaces it. You build new code around the edges of the legacy system and move behaviour over in small steps, delivering value all along.</p>
<p>The mechanism that makes this possible is a <strong>façade</strong> (a proxy, see the <dfn data-g="facade-pattern">Façade pattern</dfn>, lesson 7.3). It intercepts every request and sends each one either to the legacy system or to the new code. Clients keep calling the same address and never learn that a migration is happening. The Azure Architecture Center describes four phases:</p>
<ol>
<li>Put the façade between clients and the legacy system. At first it sends almost everything to the legacy system.</li>
<li>Implement more functionality in the new system and shift more routes (or more of each route's traffic) to it, one step at a time.</li>
<li>When nothing depends on the legacy system any more, decommission it. The façade now sends everything to the new system.</li>
<li>Remove the façade and let clients call the new system directly, or keep it as an adapter for old clients.</li>
</ol>
<p>Fowler adds three ideas that make the steps possible:</p>
<ul>
<li><strong><dfn data-g="seam">Seams</dfn></strong>: legacy code seldom has clean boundaries, so you find or create places where one part can be replaced without touching the rest (a URL prefix, an interface, a message type).</li>
<li><strong><dfn data-g="transitional-architecture">Transitional architecture</dfn></strong>: code you write only to let old and new run side by side (the façade's routing rules, a sync job) and delete afterwards. It looks wasteful, but it buys lower risk and earlier value.</li>
<li><strong>Change the organisation too</strong>: the teams and processes must change along with the code, or the old structure grows back (Conway again).</li>
</ul>
<p>New and old code will need to call each other while both run: the new payments service may need customer data that still lives in the monolith. Put an <dfn data-g="anti-corruption-layer">anti-corruption layer</dfn> (ACL) between them: a translator that speaks the new model on one side and the legacy API or schema on the other. Without it, the new service gradually adopts the legacy system's names, codes and quirks, and you have copied the old design into a new box.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (from the notes, Design Patterns pp.47–48): a Strangler with no façade</span>
<p>The notes tell the fig story and give three phases, "Transform, Co-exist, Eliminate", but never say <em>how</em> requests reach the new code. Without an interception point there is no gradual shift and no fast rollback; you are back to a big-bang switch.
The three-word mnemonic is handy, but neither Fowler nor Azure uses it and its origin is <span class="uncertain">unconfirmed</span>. Use Azure's four façade phases for the mechanics and Fowler's article for the strategy.</p></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: names and tools that changed</span>
<p>Fowler's original article was called "Strangler Application". He retitled it "Strangler Fig Application" because readers fixed on the violent word and lost the botanical image.
Older Spring tutorials use Netflix <strong>Zuul 1</strong> as the strangler façade. Zuul 1 went into maintenance mode with Spring Cloud Greenwich (December 2018) and was <strong>removed in Spring Cloud 2020.0</strong>. Use Spring Cloud Gateway instead (lesson 16.6).</p></aside>`
      },
      {
        id: 'timeline',
        title: 'Worked example: strangling payments, week by week',
        html: `
<div class="callout"><span class="callout-title">Worked example: moving /api/payments/** in four weeks (timeline is illustrative)</span>
<p>The shop from the scoring example extracts Payments. Spring Cloud Gateway is the façade. Its <code>Weight</code> predicate splits traffic between routes in the same group, in proportion to their weights. The snippet below follows the Spring Cloud Gateway 5.1.1 reference (not executed here):</p>
<pre><code class="language-yaml">spring:
  cloud:
    gateway:
      server:
        webflux:
          routes:
          - id: payments-legacy
            uri: http://order-monolith:8080
            predicates:
            - Path=/api/payments/**
            - Weight=payments, 9
          - id: payments-new
            uri: http://payments-service:8080
            predicates:
            - Path=/api/payments/**
            - Weight=payments, 1</code></pre>
<p>Weights 9 and 1 send about 10% of payment requests to the new service (1 / (9 + 1)); 1 and 1 send about 50%. The docs describe the split as approximate.
Moving the dial, or rolling it back, is a change to the façade's routes only: neither the monolith nor the new service is redeployed.</p>
<p>The data moves separately and later. While traffic shifts, the legacy payment tables stay the <em>system of record</em>: the new service writes to them, and its own database is a copy, loaded once and then kept current. Step through the plan below and read each caption's rollback cost.</p></div>`,
        widget: {
          type: 'stepper',
          title: 'Strangler timeline: routes, modules and data',
          intro: '<p>Top left: what the façade does with each route. Top right: the monolith\'s modules (Payments fades as it loses traffic) and the new service. Bottom: where payment data lives and which copy is the system of record.</p>',
          steps: STEPS.map(function (st) { return { title: st.title, html: frame(st.o, st.title + '. ' + st.o.note), caption: st.caption }; })
        }
      },
      {
        id: 'data',
        title: 'Strangling the data, and what rollback costs',
        html: `
<p>Routing is the easy half. The hard half is data, because the legacy database usually serves every domain and other modules read the payment tables too. Azure's guidance for moving one domain's tables out of a shared legacy database has three steps:</p>
<ol>
<li><strong>New service, old database.</strong> The new service handles its domain's requests but still reads and writes the legacy tables. Sharing a database is acceptable <em>during</em> a migration; it is not an acceptable end state (lesson 16.3).</li>
<li><strong>Copy and sync.</strong> Create the new domain database. An ETL (extract, transform, load) job copies the existing rows; <dfn data-g="change-data-capture">change data capture</dfn> (CDC) then streams every committed change from the legacy database. Validate that both copies agree before going further.</li>
<li><strong>Cut over, then drop.</strong> Make the new database the system of record. Only after a validation period, remove the domain's tables, stored procedures and sync jobs from the legacy database.</li>
</ol>
<p>CDC tools usually read the database's own change log instead of polling tables. Debezium, for example, is a set of connectors that read logs such as the MySQL binlog or PostgreSQL's logical replication stream and publish each change as an event, typically through Kafka Connect (module 17).</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Phase</th><th scope="col">How to roll back</th><th scope="col">Cost</th></tr></thead>
<tbody><tr><td>Façade added, 0% to new</td><td>Point the route (or clients) back</td><td>Seconds</td></tr>
<tr><td>Traffic shifting (10–100%), legacy tables are the record</td><td>Lower the new route's weight</td><td>Seconds, plus repairing rows the new code wrote badly</td></tr>
<tr><td>Cut over; legacy tables and sync still exist</td><td>Copy changes made since cut-over back, then switch</td><td>Hours; needs a tested reverse path</td></tr>
<tr><td>Legacy tables and objects dropped</td><td>Restore the objects and replay data changes</td><td>High effort and risk</td></tr></tbody></table></div>
<p>Azure states the last row plainly: rollback is possible until the legacy objects are removed, and much harder after. So removing them is a deliberate, final step for each domain, taken only when the new system has been validated.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Keep each step reversible for as long as possible, and make the one irreversible step (dropping legacy data) small, late and deliberate.</p></aside>
<p><strong>Risks to plan for</strong> (Azure):</p>
<ul>
<li><strong>Shared data stores</strong>: both systems must be able to use them at the same time during the migration.</li>
<li><strong>The façade</strong> must keep up with the migration and must not become a single point of failure or a performance bottleneck. Run it as a replicated, monitored service.</li>
<li><strong>Cross-system calls</strong> in both directions: use an anti-corruption layer, keep it to translation (no business rules), and decide whether it is permanent or will be retired.</li>
</ul>
<p><strong>When the Strangler Fig does not fit</strong>: requests to the legacy system cannot be intercepted; you can neither change the legacy code nor any other integration point such as its database; the system is small enough to replace in one go; or you must decommission the old system quickly.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (from the notes, Design Patterns p.47): "failures in one subdomain service will not affect the rest"</span>
<p>Subdomain boundaries limit how far a <em>code change</em> spreads; they do not stop failures from spreading. If checkout calls payments synchronously and payments hangs, checkout's threads wait and checkout fails too. Isolation has to be built with timeouts, circuit breakers, bulkheads and asynchronous messaging (lessons 16.4 and 16.5).</p></aside>`
      },
      {
        id: 'wrap-up',
        title: 'Mistakes, deeper topics and interview angles',
        html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes, collected</span><ul>
<li><strong>No façade</strong>: no interception point means no gradual shift and no quick rollback.</li>
<li><strong>"Decompose by transaction"</strong> presented as a canonical pattern. Use it as a check on boundaries instead.</li>
<li><strong>Splitting by technical layer</strong> (UI, logic, data services) instead of by capability or subdomain.</li>
<li><strong>Moving the data first</strong>, or dropping legacy tables as soon as traffic reaches 100%. Keep the legacy copy until the new one has been validated.</li>
<li><strong>Calling legacy code without an ACL</strong>, so the new service inherits the old model.</li>
<li><strong>Assuming subdomain services fail in isolation</strong> without timeouts and circuit breakers.</li>
<li><strong>Leaving transitional architecture in place forever</strong>: a façade, sync job or shared table that nobody removes becomes permanent coupling.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: ACL design, CDC and the organisation</summary><div>
<p><strong>Anti-corruption layer design.</strong> Azure lists the costs: an ACL adds latency and another component to run, scale, monitor and release. It can live inside the new service or run as its own service, and it can be synchronous or event-driven. Because it sits between systems of different trust, validate input there and log with correlation IDs so translation failures can be traced. Keep it to translation; business rules in an ACL become a hidden second domain model.</p>
<p><strong>Change data capture.</strong> Log-based CDC (Debezium and similar) sees every committed change in commit order without changing the legacy code, which is why Azure mentions it for database-centric systems whose logic lives in stored procedures. It streams <em>table rows</em>, though, not business events, so the consumer must translate legacy columns into the new model: in effect an ACL for data.</p>
<p><strong>Organisation.</strong> Fowler's four activities (understand the outcomes you want, break the problem into parts, deliver the parts, change the organisation so it can keep going) put the organisation on the same level as the code. If one central team still owns every deployment, extracted services will be released together, and you have a distributed monolith (lesson 16.1).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"What would you extract first, and why?" Score coupling, change rate, scaling need and isolation need; name the trade-off between the most valuable candidate and the safest edge.</li>
<li>"How do you keep data consistent while both systems run?" One system of record at a time; ETL plus CDC to the new store; consistency checks before cut-over; drop legacy objects last.</li>
<li>"How do you roll back at 50%?" Lower the new route's weight in the façade, then repair what the new code wrote. Explain why this stays cheap until the legacy tables are dropped.</li>
<li>Senior: "When is a rewrite better than a Strangler Fig?" When the system is small, cannot be intercepted, or must be switched off quickly.</li></ul></aside>`
      }
    ],
    takeaways: [
      'Find boundaries with two lenses on the same goal: business capabilities and DDD subdomains (core, supporting, generic). "Decompose by transaction" is not a canonical pattern.',
      'Never split by technical layer. A good boundary keeps most changes inside one service and usually matches a team.',
      'Pick the first extraction by scoring coupling, change rate, scaling need and isolation need; an easy edge service is a valid low-risk alternative.',
      'The Strangler Fig\'s core is a façade that routes each request to legacy or new code, so traffic can shift gradually and roll back in seconds.',
      'Move data with ETL plus CDC, keep one system of record at a time, validate, cut over, and only then drop the legacy tables: that last step is the one that makes rollback expensive.',
      'Use an anti-corruption layer for calls between new and legacy code, and remove transitional architecture when the migration ends.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'What is the core mechanism that makes a Strangler Fig migration gradual and reversible?',
        choices: ['A façade (proxy) that routes each request to either the legacy system or the new code', 'A shared database that both systems write to forever', 'A weekend cut-over with a tested backup', 'Splitting the monolith into UI, logic and data services'], answer: 0,
        explain: '<p>The façade intercepts requests, so you can send a growing share of a route to the new code and move it back with a routing change. A shared database is tolerated only during the migration, and a weekend switch is the big-bang rewrite the pattern avoids.</p>' },
      { id: 'q2', type: 'tf', prompt: '"Decompose by transaction" is one of the decomposition patterns in the microservices.io catalogue, next to business capability and subdomain.', answer: false,
        explain: '<p>False. The catalogue has decompose by business capability and decompose by subdomain. "By transaction" comes from third-party articles; use it as a check (does a common operation span services?) rather than a way to find boundaries.</p>' },
      { id: 'q3', type: 'fill', prompt: 'The new payments service must call customer code that still lives in the monolith, and you do not want legacy names and codes leaking into the new model. What do you put between them? (three words)',
        answer: 'anti-corruption layer', accept: ['anti corruption layer', 'acl', 'an anti-corruption layer', 'anticorruption layer'],
        explain: '<p>An anti-corruption layer translates between the new model and the legacy API or schema, so each side keeps its own semantics. Keep it to translation, without business rules.</p>' },
      { id: 'q4', type: 'mcq', prompt: 'In the data-strangling plan, after which step does rolling back become expensive and risky?',
        choices: ['After the legacy domain tables and sync jobs are removed', 'After the façade is introduced', 'After 10% of traffic moves to the new service', 'After the ETL initial load finishes'], answer: 0,
        explain: '<p>Until the legacy objects are removed you can still switch back, at most copying recent changes first. After they are dropped you must restore them and replay data changes, so Azure calls removal a deliberate final step.</p>' },
      { id: 'q5', type: 'scenario', stem: '<p>Payments traffic is split 50/50 between the monolith and the new payments service through Spring Cloud Gateway weights. The legacy payment tables are still the system of record, and CDC copies them to the new database. You discover that the new service has been writing wrong currency codes for two hours.</p>',
        prompt: 'What is the right rollback path?',
        choices: ['Set the new route\'s weight so all payment traffic goes to the monolith, then find and repair the rows the new service wrote, fix the bug and ramp up again', 'Restore the whole legacy database from last night\'s backup', 'Move to 100% on the new service and patch it quickly', 'Stop the CDC stream and leave the routing unchanged'], answer: 0,
        explain: '<p>Routing is the fast lever: a weight change sends traffic back to the old code in seconds without redeploying anything. Because the legacy tables are still the record, no data migration is needed, but the bad rows written in those two hours must be repaired. A full restore would destroy two hours of good writes from both systems; stopping CDC leaves the bug running.</p>' },
      { id: 'q6', type: 'mcq', prompt: 'In DDD terms, which kind of subdomain should you ideally buy or use off the shelf rather than build?',
        choices: ['Generic', 'Core', 'Supporting', 'Bounded'], answer: 0,
        explain: '<p>Generic subdomains (email delivery, for example) are the same for every business, so off-the-shelf software fits. Core subdomains are your differentiator and deserve your best engineers; supporting ones can be built or outsourced.</p>' },
      { id: 'q7', type: 'tf', prompt: 'If services follow subdomain boundaries, a failure in one service cannot affect the rest of the system.', answer: false,
        explain: '<p>False (the notes, p.47, claim this). Boundaries limit how far code changes spread, not failures. A synchronous caller of a hanging service waits and fails too, unless you add timeouts, circuit breakers, bulkheads or asynchronous messaging (16.4, 16.5).</p>' },
      { id: 'q8', type: 'mcq', prompt: 'In which situation is the Strangler Fig a poor fit?',
        choices: ['Requests to the legacy system cannot be intercepted, and neither its code nor its database can be changed', 'The legacy system is large and risky to replace', 'The old system can keep running for many months', 'The team wants to deliver value during the migration'], answer: 0,
        explain: '<p>Without an interception point or any integration point you can change, there is no way to redirect work to the new code. The other three describe exactly the situations the pattern is for.</p>' },
      { id: 'q9', type: 'fill', prompt: 'Two Spring Cloud Gateway routes for <code>/api/payments/**</code> share the weight group <code>payments</code>: the legacy route has weight 9 and the new route weight 1. Roughly what percentage of payment requests reaches the new service?',
        answer: '10', accept: ['10%', 'ten', '~10', 'about 10'],
        explain: '<p>Weights are relative within a group: 1 / (9 + 1) = 10%. The gateway reference describes the split as approximate.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'Business capability?', back: 'Something a business does to create value (catalogue, inventory, order, delivery management). One lens for service boundaries; stable because businesses change what they do slowly.' },
      { id: 'f2', front: 'Core, supporting and generic subdomains?', back: 'Core: your differentiator, build it with your best people. Supporting: needed but not special, build or outsource. Generic: the same everywhere, buy it.' },
      { id: 'f3', front: 'Is "decompose by transaction" a canonical pattern?', back: 'No. microservices.io lists only business capability and subdomain. Use "does a common transaction span services?" as a boundary check.' },
      { id: 'f4', front: 'The Strangler Fig in one sentence?', back: 'Put a routing façade in front of the legacy system and move functionality to new code piece by piece until the legacy part can be switched off.' },
      { id: 'f5', front: 'Azure\'s four Strangler Fig phases?', back: '1. Add the façade, mostly legacy. 2. Shift requests to the new system step by step. 3. Decommission the legacy system. 4. Remove the façade (or keep it as an adapter).' },
      { id: 'f6', front: 'Seam?', back: 'A place where one part of a system can be replaced without editing the rest: a URL prefix, an interface, a message type. Legacy systems often need seams created before extraction.' },
      { id: 'f7', front: 'Anti-corruption layer?', back: 'A translator between a new model and a legacy (or external) one, so the new design does not inherit legacy semantics. Translation only, no business rules.' },
      { id: 'f8', front: 'Data strangling steps?', back: 'New service on the old DB → new DB loaded by ETL and synced by CDC → validate → cut over (new DB is the record) → drop the legacy objects last.' },
      { id: 'f9', front: 'When does rollback become expensive?', back: 'When the legacy tables, procedures and sync are removed. Before that: a routing change (plus repairing bad writes), or copying recent changes back after cut-over.' },
      { id: 'f10', front: 'When not to use the Strangler Fig?', back: 'Requests cannot be intercepted and nothing in the legacy system can be changed; the system is small; or it must be decommissioned quickly.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Score four candidates.</strong> A travel-booking monolith has four modules: <em>Search</em> (read-heavy, 20× the traffic of everything else, reads the hotel tables), <em>Booking</em> (calls Search, Pricing and Payments; joins most tables), <em>Pricing</em> (rules change weekly; called by Search and Booking through one method) and <em>Loyalty</em> (nightly batch, few dependencies). Score each from 1 to 5 on low coupling, change rate, scaling need and isolation need, pick a first extraction, and say what would make you choose differently.</p>',
        hint: '<p>Look for the module with a narrow interface and a strong reason to deploy or scale independently. Ask which module is in the middle of everything.</p>',
        solution: '<p>One reasonable scoring (yours may differ; the argument matters more than the digits):</p><ul><li>Search: coupling 3, change 3, scaling 5, isolation 2 → 13.</li><li>Booking: coupling 1, change 3, scaling 2, isolation 3 → 9.</li><li>Pricing: coupling 4, change 5, scaling 2, isolation 1 → 12.</li><li>Loyalty: coupling 5, change 1, scaling 1, isolation 1 → 8.</li></ul><p><strong>Search</strong> is the strongest candidate because its scaling profile is so different (lesson 16.1), but it reads hotel tables, so plan a read copy fed by CDC. <strong>Pricing</strong> is a close second with a narrow interface and weekly changes. <strong>Booking</strong> should go last: it is the hub. Choose Loyalty first only if the goal is to build the platform (pipeline, gateway, monitoring) at the lowest risk.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Write the cut-over checklist.</strong> Traffic for <code>/api/payments/**</code> has been at 100% on the new service for a week; the legacy payment tables are still the system of record and CDC keeps the new database in sync. List the steps, in order, to make the new database the system of record and later remove the legacy objects. Mark the single step after which rollback becomes expensive.</p>',
        solution: '<ol><li>Run consistency checks: row counts, sums of amounts per day, and a sample of records compared field by field between the legacy tables and the new database.</li><li>Find every other reader of the legacy payment tables (reports, other modules, stored procedures) and move it to the new service\'s API or to an event feed, behind an ACL where needed.</li><li>Prepare and test the reverse path: how changes made after cut-over would be copied back if you had to return.</li><li>Cut over: stop writing the legacy tables, stop CDC, make the new database the record. Watch error rates and reconciliation reports.</li><li>Keep the legacy tables frozen for an agreed validation period.</li><li><strong>Drop the legacy payment tables, procedures and sync jobs, and delete the monolith\'s payments code.</strong> This is the step after which rollback means restoring objects and replaying changes.</li><li>Remove the transitional routing rules; keep or remove the façade depending on what is left to migrate.</li></ol>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Design_Patterns_29Dec25.pdf', pages: '45–48', note: 'decomposition patterns and Strangler; corrected' },
      { kind: 'web', title: 'Pattern: Decompose by business capability', publisher: 'microservices.io (C. Richardson)', url: 'https://microservices.io/patterns/decomposition/decompose-by-business-capability.html', retrieved: '2026-12-26' },
      { kind: 'web', title: 'Pattern: Decompose by subdomain', publisher: 'microservices.io (C. Richardson)', url: 'https://microservices.io/patterns/decomposition/decompose-by-subdomain.html', retrieved: '2026-12-26' },
      { kind: 'web', title: 'Strangler Fig (updated 2024-08-22)', publisher: 'Martin Fowler', url: 'https://martinfowler.com/bliki/StranglerFigApplication.html', retrieved: '2026-12-26' },
      { kind: 'web', title: 'MonolithFirst (2015)', publisher: 'Martin Fowler', url: 'https://martinfowler.com/bliki/MonolithFirst.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Strangler Fig pattern', publisher: 'Microsoft Azure Architecture Center', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig', retrieved: '2026-12-26' },
      { kind: 'web', title: 'Anti-corruption Layer pattern', publisher: 'Microsoft Azure Architecture Center', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/anti-corruption-layer', retrieved: '2026-12-26' },
      { kind: 'web', title: 'Spring Cloud Gateway 5.1.1 reference: Weight route predicate factory', publisher: 'Spring', url: 'https://docs.spring.io/spring-cloud-gateway/reference/spring-cloud-gateway-server-webflux/request-predicates-factories.html', retrieved: '2026-12-26' },
      { kind: 'web', title: 'Spring Cloud 2020.0 Release Notes (Netflix OSS removals)', publisher: 'Spring Cloud (GitHub wiki)', url: 'https://github.com/spring-cloud/spring-cloud-release/wiki/Spring-Cloud-2020.0-Release-Notes', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Spring Cloud Greenwich.RC1 available now (Netflix maintenance mode)', publisher: 'Spring blog', url: 'https://spring.io/blog/2018/12/12/spring-cloud-greenwich-rc1-available-now', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Debezium architecture (3.8)', publisher: 'Debezium', url: 'https://debezium.io/documentation/reference/stable/architecture.html', retrieved: '2026-12-26' },
      { kind: 'note', title: 'Verified by running', note: 'No Java behaviour is claimed in this lesson. The scoring totals (16, 12, 10, 10; exercise 13, 9, 12, 8) and the gateway weight shares (1:9 → 10%, 1:1 → 50%) were checked with a Node script on 2026-12-26. The gateway YAML follows the 5.1.1 reference and was not executed here; scores and the four-week timeline are illustrative.' }
    ]
  });
})();
