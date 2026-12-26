/* Lesson 7.1 — Design principles: SOLID, DRY/KISS/YAGNI, coupling & cohesion, Law of Demeter.
   Facts: R. C. Martin's Clean Coder posts (SRP 2014, OCP 2014, "Solid Relevance" 2020) and his 1996 DIP paper;
   M. Fowler on DI/IoC (2004), Yagni (2015) and "Reducing Coupling" (IEEE Software 2001); D. Thomas on DRY (Artima, 2003);
   K. Lieberherr's Law of Demeter pages (Northeastern); L. Constantine's IEEE CS pioneer page; Collection javadoc (SE 25).
   Every program output quoted below was produced on Temurin 25.0.5.1 (2026-12-08). */
(function () {
  // Dependency-arrow diagram for the DIP stepper. Solid arrow = "uses" (source dependency), dashed = "implements".
  function dip(o) {
    var s = '<svg viewBox="0 0 640 280" style="width:100%;max-width:640px" role="img"><title>' + o.alt + '</title>' +
      '<defs><marker id="l71arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker>' +
      '<marker id="l71tri" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--surface)" stroke="currentColor"/></marker></defs>';
    o.pkgs.forEach(function (p) {
      s += '<rect x="' + p[0] + '" y="20" width="290" height="190" rx="8" style="fill:none;stroke:currentColor;stroke-dasharray:6 4"/>' +
        '<text x="' + (p[0] + 12) + '" y="40" font-size="13" font-weight="700">package ' + p[1] + '</text>';
    });
    o.boxes.forEach(function (b) {
      s += '<rect x="' + b[0] + '" y="' + b[1] + '" width="250" height="40" rx="6" style="fill:var(--surface);stroke:currentColor;stroke-width:' + (b[3] ? 2 : 1) + '"/>' +
        '<text x="' + (b[0] + 125) + '" y="' + (b[1] + 25) + '" text-anchor="middle" font-size="13"' + (b[3] ? ' font-style="italic"' : '') + '>' + b[2] + '</text>';
    });
    o.arrows.forEach(function (a) {
      s += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + a[2] + '" y2="' + a[3] + '" stroke="currentColor" stroke-width="1.8"' +
        (a[4] ? ' stroke-dasharray="6 4" marker-end="url(#l71tri)"' : ' marker-end="url(#l71arr)"') + '/>';
      if (a[5]) s += '<text x="' + a[6] + '" y="' + a[7] + '" font-size="12" text-anchor="middle">' + a[5] + '</text>';
    });
    if (o.root) {
      s += '<rect x="170" y="222" width="300" height="34" rx="6" style="fill:var(--code-bg);stroke:currentColor"/>' +
        '<text x="320" y="244" text-anchor="middle" font-size="12">composition root (main / Spring container)</text>' +
        '<line x1="250" y1="222" x2="155" y2="102" stroke="currentColor" stroke-dasharray="2 3" marker-end="url(#l71arr)"/>' +
        '<line x1="400" y1="222" x2="485" y2="192" stroke="currentColor" stroke-dasharray="2 3" marker-end="url(#l71arr)"/>';
    }
    s += '<text x="320" y="' + (o.root ? 274 : 240) + '" text-anchor="middle" font-size="13" font-weight="700">' + o.foot + '</text>';
    return s + '</svg>';
  }

  LP.registerLesson({
    id: '7.1',
    title: 'Design principles',
    objectives: [
      'State each SOLID principle the way Robert C. Martin defines it, and spot the popular misquotes.',
      'Find a Single Responsibility violation by naming the <em>actors</em> who ask for changes.',
      'Show Dependency Inversion as a change in the direction of source-code arrows, and tell it apart from dependency injection and inversion of control.',
      'Use coupling, cohesion, DRY, KISS and YAGNI to judge whether an abstraction pays for itself.',
      'Recognise Law of Demeter "train wrecks" and fix them by moving behaviour.'
    ],
    sections: [
      {
        id: 'why',
        title: 'Principles are about change',
        html: `
<p>A kitchen where every cook shares one knife block works until the pastry chef needs a new knife and the grill cook's station has to be rebuilt to fit it. Good kitchens group what changes together and keep stations apart.
Software design principles are the same idea: rules of thumb for arranging code so that a change in one place does not ripple everywhere.</p>
<p>Two words sit under almost every principle in this lesson. They come from Larry Constantine's structured-design work (first published in 1968, and set out fully with Stevens and Myers in <em>IBM Systems Journal</em> in 1974):</p>
<ul>
<li><dfn data-g="coupling">Coupling</dfn>: how much one module depends on another. Martin Fowler's working test: if changing one module forces a change in another, they are coupled.</li>
<li><dfn data-g="cohesion">Cohesion</dfn>: how strongly the things <em>inside</em> one module belong together.</li>
</ul>
<p>The aim is low coupling between modules and high cohesion within them. Fowler adds a point that is easy to miss: you cannot ban coupling. Modules must talk, and a program with no coupling between modules is one giant module with all the coupling hidden inside.
What matters is the <em>shape</em> of the dependencies: which way they point, and whether they form cycles.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p><dfn data-g="solid">SOLID</dfn> is five principles collected by Robert C. Martin: Single Responsibility, Open-Closed, Liskov Substitution, Interface Segregation and Dependency Inversion.
Read each one as advice about <strong>who will ask for changes</strong> and <strong>which way dependencies point</strong>, not as rules about how many methods a class may have.</p></aside>`
      },
      {
        id: 'srp',
        title: 'S: one reason to change, one actor',
        html: `
<p>Martin states the <dfn data-g="srp">Single Responsibility Principle</dfn> as: each module should have one, and only one, <em>reason to change</em>. Then he explains what a reason is: <strong>a person or group who requests changes</strong>, an <em>actor</em>.
His 2020 restatement is the easiest to apply: gather together the things that change for the same reasons, and separate the things that change for different reasons. He calls this just another way to define cohesion and coupling.</p>
<p>His example is an <code>Employee</code> class with three methods, each serving a different executive:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Method</th><th scope="col">Who asks for changes</th></tr></thead><tbody>
<tr><td><code>calculatePay()</code></td><td>the CFO's organisation (pay rules)</td></tr>
<tr><td><code>reportHours()</code></td><td>the COO's organisation (reports for auditors)</td></tr>
<tr><td><code>save()</code></td><td>the CTO's organisation (the database)</td></tr>
</tbody></table></div>
<p>Put all three in one class, and a change requested by finance can break the operations report, because both quietly share code. That is the failure SRP is meant to prevent.</p>
<div class="callout"><span class="callout-title">Worked example: splitting a payment service by actor</span>
<p>A <code>PaymentService</code> does three jobs: scores orders for fraud, charges the card, and builds the monthly revenue CSV. The fraud rules change when the <strong>risk team</strong> says so; the CSV changes when <strong>finance</strong> asks; charging changes when the <strong>payments team</strong> switches provider. Three actors, so three modules:</p>
<pre><code class="language-java">final class FraudScreen     { int score(Order o) { … } }               // risk team
final class PaymentService  { String charge(Order o) { … } }           // payments team
final class RevenueReport   { String monthlyCsv(YearMonth m) { … } }   // finance</code></pre>
<p>Notice what we did <em>not</em> do: we did not split every method into its own class. <code>PaymentService</code> may still have five methods, as long as one actor owns them.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (from the notes, DP p.37): "a class should do only one thing"</span>
<p>The notes define SRP as "a class should do only one thing" and "have only one job". Martin keeps these apart: "do one thing" is advice for <em>functions</em>; SRP is about reasons to change.
Taken literally, "one thing per class" produces dozens of one-method classes that all change together for the same request, which is <em>lower</em> cohesion, not higher.
The notes' own pair (a <code>UserService</code> that registers users and sends email) is a fine split only if different people own those two behaviours, for example the identity team and marketing. Ask "who would request this change?", not "how many things does it do?"</p></aside>`
      },
      {
        id: 'ocp-lsp',
        title: 'O and L: extend without editing, and subtypes that keep promises',
        html: `
<p>The <dfn data-g="ocp">Open-Closed Principle</dfn> comes from Bertrand Meyer (1988): a module should be open for extension but closed for modification. Martin's reading: you should be able to <em>extend the behaviour</em> of a system without modifying that system, typically by plugging in new implementations behind an interface.</p>
<p>The notes' example (DP pp.38–39) is a good one. A <code>DiscountCalculator</code> with an <code>if</code>/<code>else</code> on <code>"FESTIVAL"</code> and <code>"LOYALTY"</code> must be edited for every new discount; a <code>DiscountStrategy</code> interface lets you add one as a new class.
On JDK 25, both versions give 100.0 and 150.0 for an amount of 1000, so the refactor kept the behaviour. (Strategy itself is covered in 7.4.)</p>
<p>OCP has a cost: every extension point is a guess about what will vary. Put one where change has already happened or is clearly coming, not everywhere (more on that under YAGNI below).</p>
<p>The <dfn data-g="lsp">Liskov Substitution Principle</dfn> is about <strong>subtyping</strong>. Liskov and Wing's formal version: if a property can be proved about objects of type T, it should hold for objects of any subtype S. Martin's 2020 plain version: a program that uses an interface must not be confused by an implementation of that interface.</p>
<div class="callout"><span class="callout-title">Worked example: the gift card that cannot refund</span>
<pre><code class="language-java">interface PaymentGateway { String charge(String orderId, long amountMinor);
                           String refund(String chargeId, long amountMinor); }

final class GiftCardGateway implements PaymentGateway {
    public String charge(String o, long a) { return "giftcard:" + o; }
    public String refund(String c, long a) {
        throw new UnsupportedOperationException("gift cards cannot be refunded");
    }
}

static List&lt;String&gt; refundAll(List&lt;PaymentGateway&gt; gws) { … g.refund("c1", 500) … }</code></pre>
<p><code>refundAll</code> was written against <code>PaymentGateway</code>, which promises a refund. With a Stripe gateway and a gift-card gateway in the list, the JDK 25 run ends in <code>UnsupportedOperationException: gift cards cannot be refunded</code>.
The usual "fix" is <code>if (g instanceof GiftCardGateway) continue;</code>, and that type check is the symptom Martin warns about: callers start testing for concrete types because a subtype broke the contract. The real fix is in the next section: don't promise refunds the type can't make.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (from the notes, DP p.39): "LSP extends the Open/Closed principle"</span>
<p>There is a historical link (Martin's 1996 papers treat LSP as what makes OCP work, because new subtypes can only be plugged in if they behave), but LSP is not an extension of OCP. It is a rule about behavioural subtyping: preconditions not stronger, postconditions not weaker, invariants kept.
The notes' <code>Bird</code>/<code>Ostrich</code> example is a correct LSP violation; the explanation is what needs fixing.</p></aside>
<p><strong>LSP in the JDK.</strong> <code>List.add</code> is documented as an <em>optional operation</em>: the <code>Collection</code> javadoc lets an implementation throw <code>UnsupportedOperationException</code> instead. On JDK 25, <code>new ArrayList&lt;&gt;(List.of(1, 2)).add(3)</code> works, while <code>List.of(1, 2).add(3)</code> and <code>Collections.unmodifiableList(…).add(3)</code> both throw.
The JDK chose a smaller number of interfaces over strict substitutability, and documents the exception so callers are not surprised. It is a deliberate trade-off, and a classic interview example.</p>`
      },
      {
        id: 'isp-dip',
        title: 'I and D: small interfaces, and arrows that point at policy',
        html: `
<p>The <dfn data-g="isp">Interface Segregation Principle</dfn>: keep interfaces small, so that clients do not depend on methods they do not use. In Java the cost of a fat interface is mostly conceptual and in testing (every fake must implement everything), and, as the gift card showed, it tempts implementers to throw from methods they cannot honour.
Splitting <code>PaymentGateway</code> into <code>Chargeable</code> and <code>Refundable</code> fixes both problems: the gift-card gateway implements only <code>Chargeable</code>, and the refund job takes a <code>List&lt;Refundable&gt;</code>, so the compiler stops a gift card from ever reaching it. (In the JDK 25 run, of the two gateways, exactly one was <code>Refundable</code>.)</p>
<p>The <dfn data-g="dip">Dependency Inversion Principle</dfn>, from Martin's 1996 paper, has two parts:</p>
<ol>
<li>High-level modules should not depend on low-level modules. Both should depend on abstractions.</li>
<li>Abstractions should not depend on details. Details should depend on abstractions.</li>
</ol>
<p>"Inversion" refers to the direction of the source-code arrows. In a naive design the business policy (<code>OrderService</code>) imports the storage detail (<code>MySqlOrderRepository</code>). After inversion, the detail imports an interface that the <strong>policy owns</strong>. Step through it:</p>`,
        widget: {
          type: 'stepper',
          title: 'The dependency-arrow flipper',
          intro: '<p>Solid arrows mean "uses" (a source-code dependency). Dashed arrows with an open head mean "implements". Watch the package-level arrow at the bottom.</p>',
          steps: [
            { title: 'Before: policy depends on detail',
              html: dip({ alt: 'OrderService in package orders uses MySqlOrderRepository in package mysql. Package orders depends on package mysql.',
                pkgs: [[10, 'orders'], [340, 'mysql']], boxes: [[30, 70, 'OrderService'], [360, 120, 'MySqlOrderRepository']],
                arrows: [[280, 90, 358, 135, 0, 'uses', 320, 100]], foot: 'orders → mysql   (policy depends on detail)' }),
              caption: '<p><code>OrderService</code> does <code>new MySqlOrderRepository()</code>. To compile, test or reuse the order rules you need the MySQL code. Switching to another store means editing the business class.</p>' },
            { title: 'An interface, in the wrong package',
              html: dip({ alt: 'OrderService uses an OrderRepository interface that lives in package mysql; MySqlOrderRepository implements it. Package orders still depends on package mysql.',
                pkgs: [[10, 'orders'], [340, 'mysql']], boxes: [[30, 70, 'OrderService'], [360, 60, 'OrderRepository', 1], [360, 150, 'MySqlOrderRepository']],
                arrows: [[280, 90, 358, 82, 0, 'uses', 320, 76], [485, 150, 485, 102, 1, 'implements', 548, 132]], foot: 'orders → mysql   (still!)' }),
              caption: '<p>This is the notes\' "DIP applied" (DP pp.41–42): an interface plus constructor injection. It is better for testing, but the interface sits next to its implementation, so the <em>package</em> arrow still points from policy to detail. Injection alone does not invert anything.</p>' },
            { title: 'Move the interface to the policy',
              html: dip({ alt: 'OrderRepository now lives in package orders next to OrderService. JpaOrderRepository in package persistence implements it. Package persistence depends on package orders.',
                pkgs: [[10, 'orders'], [340, 'persistence']], boxes: [[30, 60, 'OrderService'], [30, 150, 'OrderRepository', 1], [360, 150, 'JpaOrderRepository']],
                arrows: [[155, 100, 155, 148, 0, 'uses', 185, 130], [360, 170, 282, 170, 1, 'implements', 320, 154]], foot: 'persistence → orders   (inverted)' }),
              caption: '<p>The domain package declares the interface in its own terms ("find orders for a customer", not "run this SQL"). The persistence package imports it and implements it. The arrow across the boundary now points <strong>at the policy</strong>: that is the inversion.</p>' },
            { title: 'Who plugs it in? DI and IoC',
              html: dip({ alt: 'Same as before, plus a composition root at the bottom that creates JpaOrderRepository and passes it to OrderService.',
                pkgs: [[10, 'orders'], [340, 'persistence']], boxes: [[30, 60, 'OrderService'], [30, 150, 'OrderRepository', 1], [360, 150, 'JpaOrderRepository']],
                arrows: [[155, 100, 155, 148, 0, 'uses', 185, 130], [360, 170, 282, 170, 1, 'implements', 320, 154]], root: true, foot: 'DIP = arrow direction · DI = how the object arrives' }),
              caption: '<p>Something still has to call <code>new OrderService(new JpaOrderRepository(…))</code>. That is <strong>dependency injection</strong>, a technique; when a framework such as Spring does it and then calls your code, that is <strong>inversion of control</strong> (lesson 13.1). DIP is the design decision about direction; DI and IoC are ways to deliver it.</p>' }
          ]
        }
      },
      {
        id: 'dip-di-ioc',
        title: 'DIP, DI and IoC are three different things',
        html: `
<div class="table-scroll"><table><thead><tr><th scope="col">Term</th><th scope="col">What it is</th><th scope="col">Source</th></tr></thead><tbody>
<tr><td><strong>DIP</strong></td><td>A design <em>principle</em> about the direction of source-code dependencies: details depend on abstractions owned by the policy.</td><td>Martin, 1996</td></tr>
<tr><td><dfn data-g="dependency-injection">Dependency injection</dfn></td><td>A <em>technique</em>: an object receives its collaborators (constructor, setter or interface injection) instead of creating or looking them up. Fowler coined the name in 2004 because "IoC" was too vague. The alternative is a Service Locator.</td><td>Fowler, 2004</td></tr>
<tr><td><dfn data-g="inversion-of-control">Inversion of control</dfn></td><td>A <em>property of frameworks</em>: the framework calls your code ("don't call us, we'll call you"). It is what distinguishes a framework from a library.</td><td>Fowler, bliki</td></tr>
</tbody></table></div>
<p>You can have any one without the others. A hand-written <code>main</code> that wires objects is DI without a framework. A Spring app can use DI everywhere and still violate DIP, if every repository interface lives in the infrastructure package.</p>
<p><strong>Where to apply DIP.</strong> Every interface adds a hop a reader must follow. A reasonable rule (our judgement, consistent with Martin's "depend in the direction of abstraction" at boundaries): invert at <em>volatile boundaries</em>, such as the database, message brokers, external APIs, the clock and the file system. Don't add an interface in front of every class "just in case": that is YAGNI territory.</p>`
      },
      {
        id: 'spotter',
        title: 'Spot the violations',
        html: `
<p>The class below is an excerpt from a payment module. Before revealing the answers, name the principle each marked area breaks, and say who would ask for each change.</p>`,
        widget: {
          type: 'codecompare',
          title: 'SOLID violation spotter: PaymentService',
          intro: '<p>Look for: more than one actor, a switch that grows with every new case, a concrete dependency created inside, a fat interface, and an implementation that refuses part of its contract.</p>',
          lang: 'java',
          buggy:
'public class PaymentService {\n' +
'    private final MySqlPaymentStore store = new MySqlPaymentStore();\n' +
'\n' +
'    public String charge(Order order, String method) {\n' +
'        if (riskScore(order) > 80) throw new FraudSuspectedException(order.id());\n' +
'        long fee = switch (method) {\n' +
'            case "CARD" -> order.totalMinor() * 2 / 100;\n' +
'            case "UPI"  -> 0;\n' +
'            default     -> throw new IllegalArgumentException(method);\n' +
'        };\n' +
'        return store.save(order.id(), order.totalMinor() + fee);\n' +
'    }\n' +
'\n' +
'    int riskScore(Order order) { /* rules owned by the risk team */ }\n' +
'\n' +
'    String monthlyRevenueCsv(YearMonth month) { /* format owned by finance */ }\n' +
'}\n' +
'\n' +
'interface PaymentGateway {\n' +
'    String charge(String orderId, long amountMinor);\n' +
'    String refund(String chargeId, long amountMinor);\n' +
'}\n' +
'\n' +
'class GiftCardGateway implements PaymentGateway {\n' +
'    public String charge(String o, long a) { return "giftcard:" + o; }\n' +
'    public String refund(String c, long a) { throw new UnsupportedOperationException(); }\n' +
'}\n',
          bugs: [
            { lines: [14, 16], text: '<strong>SRP.</strong> Fraud scoring changes when the risk team asks; the revenue CSV changes when finance asks; charging changes when the payments team asks. Three actors share one class, so a change for one can break another. Move them to <code>FraudScreen</code> and <code>RevenueReport</code>.' },
            { lines: [6, 7, 8, 9, 10], text: '<strong>OCP.</strong> Every new payment method means editing this switch inside the charging logic. Give each method a <code>FeePolicy</code> implementation (looked up from a map, or carried by the method type) so adding one is a new class, not an edit.' },
            { lines: [2], text: '<strong>DIP.</strong> The business policy creates a concrete MySQL class. Declare a <code>PaymentStore</code> interface in the payments (domain) package, implement it in the persistence package, and receive it through the constructor.' },
            { lines: [19, 20, 21, 22], text: '<strong>ISP.</strong> Not every gateway can refund, but the one interface forces every implementer to offer <code>refund</code>. Split it into <code>Chargeable</code> and <code>Refundable</code>.' },
            { lines: [26], text: '<strong>LSP.</strong> Code written against <code>PaymentGateway</code> is entitled to call <code>refund</code>; this implementation breaks that promise at run time. With the ISP split, <code>GiftCardGateway</code> implements only <code>Chargeable</code> and the problem disappears at compile time.' }
          ],
          fixed:
'// package payments (domain): owns its ports\n' +
'public interface PaymentStore { String save(String orderId, long amountMinor); }\n' +
'public interface FeePolicy { long feeFor(Order order); }\n' +
'public interface Chargeable { String charge(String orderId, long amountMinor); }\n' +
'public interface Refundable { String refund(String chargeId, long amountMinor); }\n' +
'\n' +
'public final class PaymentService {                 // one actor: the payments team\n' +
'    private final FraudScreen fraud;\n' +
'    private final PaymentStore store;\n' +
'    private final Map<String, FeePolicy> fees;\n' +
'\n' +
'    public PaymentService(FraudScreen fraud, PaymentStore store, Map<String, FeePolicy> fees) {\n' +
'        this.fraud = fraud; this.store = store; this.fees = Map.copyOf(fees);\n' +
'    }\n' +
'    public String charge(Order order, String method) {\n' +
'        if (fraud.score(order) > 80) throw new FraudSuspectedException(order.id());\n' +
'        FeePolicy policy = fees.get(method);\n' +
'        if (policy == null) throw new IllegalArgumentException(method);\n' +
'        return store.save(order.id(), order.totalMinor() + policy.feeFor(order));\n' +
'    }\n' +
'}\n' +
'\n' +
'final class GiftCardGateway implements Chargeable {      // makes no refund promise\n' +
'    public String charge(String o, long a) { return "giftcard:" + o; }\n' +
'}\n' +
'// package persistence: JdbcPaymentStore implements payments.PaymentStore\n' +
'// package reporting:   RevenueReport (finance);  package risk: FraudScreen (risk team)\n',
          fixedNote: '<p>The ISP/LSP part of this fix (a list of two <code>Chargeable</code> gateways, only one of which is <code>Refundable</code>) and the throwing <code>refundAll</code> were run on JDK 25. The rest is a structural excerpt.</p>'
        }
      },
      {
        id: 'dry-kiss-yagni',
        title: 'DRY, KISS and YAGNI',
        html: `
<p><dfn data-g="dry">DRY</dfn> (Don't Repeat Yourself) is from Andy Hunt and Dave Thomas's <em>The Pragmatic Programmer</em>. In a 2003 interview, Thomas says every piece of system <strong>knowledge</strong> should have one authoritative, unambiguous representation, and adds that most people misread DRY as "don't duplicate code", which is not its intention.
Knowledge includes database schemas, build scripts, test plans and documentation, not just Java.</p>
<p>That distinction matters in practice. Two blocks of code can look identical but encode different rules that will change for different reasons (the "fraud threshold" and the "manual review threshold" both happen to be 80 today). Merging them couples two actors, which is the SRP failure again. Fowler makes the link explicit: duplication always implies coupling, because changing one copy means changing the other.
So de-duplicate <em>knowledge</em>; leave coincidental look-alikes alone.</p>
<p><dfn data-g="kiss">KISS</dfn> ("keep it simple, stupid") says simplicity should be a design goal and unnecessary complexity avoided. <span class="uncertain">The phrase is usually credited to Kelly Johnson, lead engineer of Lockheed's Skunk Works, with the story that a jet had to be repairable in the field by an average mechanic with a handful of tools; even Wikipedia says only that he "reportedly" coined it.</span></p>
<p><dfn data-g="yagni">YAGNI</dfn> ("You Aren't Gonna Need It") comes from Extreme Programming: Kent Beck's reply to Chet Hendrickson on the C3 project. Fowler's 2015 essay says not to build a capability now because you <em>presume</em> you will need it later, and lists four costs of doing so:</p>
<ul>
<li><strong>cost of build</strong>: the analysis, code and tests for a feature that may never be used;</li>
<li><strong>cost of delay</strong>: the value you didn't ship because you were building that instead;</li>
<li><strong>cost of carry</strong>: the extra complexity slows down every other change;</li>
<li><strong>cost of repair</strong>: when you do need it, you usually need it differently.</li>
</ul>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: using YAGNI to skip refactoring and tests</span>
<p>Fowler is explicit that YAGNI does <em>not</em> apply to work that makes code easier to change, such as refactoring, self-testing code and continuous delivery. YAGNI only works <strong>because</strong> the code stays malleable: you defer the feature, not the code health.</p></aside>
<div class="callout"><span class="callout-title">Worked example: an interface for one implementation?</span>
<p>The team has one payment provider and no plan for another. Should <code>PaymentService</code> talk to a <code>Chargeable</code> interface?</p>
<ul><li><strong>YAGNI says</strong>: a second provider is speculative, so don't build a plugin system for it.</li>
<li><strong>DIP says</strong>: the provider is an external API, a volatile boundary. An interface here also gives you a fake for tests today.</li></ul>
<p>Both are satisfied by one small interface owned by the domain and one adapter class. What YAGNI rules out is the speculative part: a provider registry, a configuration DSL, retry policies per provider, before anyone needs them.</p></div>`
      },
      {
        id: 'demeter',
        title: 'The Law of Demeter: talk to your friends',
        html: `
<p>The <dfn data-g="law-of-demeter">Law of Demeter</dfn> was formulated by Ian Holland at Northeastern University in 1987 and published by Karl Lieberherr and colleagues in 1988–89. Its general form: each unit should have only limited knowledge about other units, only those "closely" related to it. Its motto: <em>only talk to your immediate friends</em>.
For a method, the friends are its own object, its parameters, objects it creates, and the object's own fields.</p>
<div class="callout"><span class="callout-title">Worked example: the train wreck</span>
<pre><code class="language-java">String city = order.getCustomer().getAddress().city();   // reaches through 2 strangers

// Move the question to the object that has the answer:
class Customer { String shippingCity() { return address.city(); } }
class Order    { String shippingCity() { return customer.shippingCity(); } }
String city = order.shippingCity();</code></pre>
<p>Both lines print <code>Pune</code> on JDK 25. The difference is coupling: the first version breaks if <code>Customer</code> stops holding an <code>Address</code> (say, it gets a list of addresses); the second keeps that knowledge inside <code>Customer</code>.</p></div>
<p>The law is about <em>structural</em> knowledge, not counting dots. <code>stream.filter(…).map(…).toList()</code> and a builder chain talk to the same kind of object at every step, so they are not violations (our judgement; the "one dot" shorthand is a simplification). Records and DTOs whose whole purpose is to expose data are also fair to navigate.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes, collected</span><ul>
<li><strong>"SRP = a class should do one thing"</strong> (notes p.37). It is one reason to change, defined by actors.</li>
<li><strong>"LSP extends OCP"</strong> (notes p.39). LSP is behavioural subtyping; it is what makes OCP-style plugins safe.</li>
<li><strong>"We use Spring injection, so we follow DIP."</strong> Not if the interfaces live in the infrastructure package (notes pp.41–42 leave this out).</li>
<li><strong>DRY applied to look-alike code</strong> that encodes different rules, which couples unrelated actors.</li>
<li><strong>An interface for every class</strong> "for flexibility": an abstraction with a cost of carry and no second implementation in sight.</li>
<li><strong>Fixing Demeter by adding wrapper getters</strong> (<code>order.getCustomerAddressCity()</code>) without moving any behaviour: the coupling is unchanged.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: the same ideas at package and service level</summary><div>
<p><strong>Package principles.</strong> Martin applies the same reasoning to packages and components. On his "Principles of OOD" page, three are about cohesion: <em>REP</em> (the granule of reuse is the granule of release), <em>CCP</em> (classes that change together are packaged together, which is SRP for packages) and <em>CRP</em> (classes that are used together are packaged together, ISP for packages).
Three are about coupling: <em>ADP</em> (no cycles in the package dependency graph), <em>SDP</em> (depend in the direction of stability) and <em>SAP</em> (abstractness increases with stability). Fowler's "Reducing Coupling" makes the same no-cycles point: a cycle means a change can travel all the way round and come back to where it started.</p>
<p><strong>SRP for services.</strong> Martin's 2020 post warns that splitting into microservices does not by itself fix responsibility problems: you can build a tangled set of services by mixing code that changes for different reasons. Service boundaries drawn around actors and business capabilities are SRP at a larger scale (lesson 7.8 and module 16).</p>
<p><strong>The cost of every principle.</strong> Each one trades something: OCP and DIP add indirection, ISP adds more types, DRY can add coupling. Use them where change actually happens, and measure "is this easier to change?" rather than "is this more abstract?".</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Is DI the same as DIP?" No: DIP is about which way the source dependency points and who owns the abstraction; DI is one technique for supplying the implementation; IoC is a framework property.</li>
<li>"Where should the repository interface live?" With the domain or application layer that uses it, not with the JPA implementation.</li>
<li>"Show me an LSP violation in the JDK." <code>List.of(…).add(…)</code> throws <code>UnsupportedOperationException</code>; the javadoc marks <code>add</code> as an optional operation, a documented trade-off.</li>
<li>Senior: "When would you <em>not</em> add an interface?" When there is one implementation, it is not at a volatile boundary, and tests don't need a fake. Mention YAGNI's cost of carry.</li></ul></aside>`
      }
    ],
    takeaways: [
      'SRP: one reason to change, where reasons are <strong>actors</strong>. Gather what changes for the same reasons; separate what changes for different reasons.',
      'OCP: add behaviour by adding code (a new implementation), not by editing a growing switch. Put extension points where change really happens.',
      'LSP: an implementation must not surprise code written against its interface. <code>instanceof</code> checks in callers are the warning sign.',
      'ISP + DIP: small interfaces owned by the policy; details implement them. DI delivers the implementation; IoC is the framework calling you.',
      'Coupling cannot be eliminated, only shaped: point dependencies at stable policy and avoid cycles. DRY is about knowledge, not identical-looking code.',
      'YAGNI defers speculative features, never refactoring or tests. The Law of Demeter: talk to your immediate friends, and move behaviour to the data.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'How does Robert C. Martin define the Single Responsibility Principle?',
        choices: ['A class should do only one thing', 'A module should have one reason to change, where reasons are the people (actors) who request changes', 'A class should have at most one public method', 'Each method should have a single return statement'], answer: 1,
        explain: '<p>Martin: "each software module should have one and only one reason to change", and the reasons are people. "Do one thing" is his advice for functions, which the notes (DP p.37) confuse with SRP.</p>' },
      { id: 'q2', type: 'scenario', stem: '<p><code>Employee</code> has <code>calculatePay()</code> (used by finance) and <code>reportHours()</code> (used by operations). Both call a private <code>regularHours()</code> helper. Finance asks for a change to how overtime counts; a developer edits <code>regularHours()</code>, and next month the operations report is wrong.</p>',
        prompt: 'Which principle was violated, and what is the fix?',
        choices: ['SRP: two actors share one module; give each actor its own class, with its own helper if their rules differ', 'LSP: <code>Employee</code> should be split into subclasses', 'ISP: <code>Employee</code> needs two interfaces, implemented by the same class', 'OCP: add a strategy interface for hours'], answer: 0,
        explain: '<p>This is Martin\'s own SRP scenario. The two methods serve different actors, so a change for one breaks the other. Two interfaces on the same class (ISP) would keep the shared helper and the same failure.</p>' },
      { id: 'q3', type: 'tf', prompt: 'If a Spring service receives its repository by constructor injection, the code satisfies the Dependency Inversion Principle.', answer: false,
        explain: '<p>False. DI is how the object arrives. DIP is about the direction of the source dependency and who owns the abstraction: if the repository interface lives in the infrastructure package, the policy still depends on the detail.</p>' },
      { id: 'q4', type: 'mcq', prompt: 'With DIP applied, which package should declare the <code>OrderRepository</code> interface?',
        choices: ['The <code>orders</code> (domain/application) package that uses it', 'The <code>persistence</code> package next to <code>JpaOrderRepository</code>', 'A shared <code>common</code> package used by every module', 'No package: use the JPA class directly'], answer: 0,
        explain: '<p>The high-level policy owns the abstraction, so the persistence package depends on the domain package, not the other way round. That reversal of the arrow is the "inversion".</p>' },
      { id: 'q5', type: 'fill', prompt: 'On JDK 25, <code>List.of(1, 2).add(3)</code> throws which exception? (class name only)',
        answer: 'UnsupportedOperationException', accept: ['java.lang.UnsupportedOperationException'],
        explain: '<p><code>add</code> is an optional operation in the <code>Collection</code> contract, and unmodifiable lists throw <code>UnsupportedOperationException</code>. It is the JDK\'s documented compromise on substitutability.</p>' },
      { id: 'q6', type: 'mcq', prompt: 'According to Dave Thomas, what does DRY ask you not to duplicate?',
        choices: ['Any two lines of code that look the same', 'Knowledge: each piece should have one authoritative representation', 'Method names across classes', 'Unit tests that check the same method'], answer: 1,
        explain: '<p>Thomas says most people take DRY to mean "don\'t duplicate code", and that this is not its intention. It is about knowledge, which also lives in schemas, build files and docs.</p>' },
      { id: 'q7', type: 'mcq', prompt: 'Which of these does YAGNI, as Fowler describes it, <strong>not</strong> argue against?',
        choices: ['Refactoring so the code is easier to change', 'A configurable plugin system for a second provider nobody has asked for', 'Adding a caching layer because traffic "might" grow next year', 'Building an export format no customer has requested'], answer: 0,
        explain: '<p>Fowler: YAGNI does not apply to effort that makes software easier to modify. It needs malleable code; it defers presumptive features.</p>' },
      { id: 'q8', type: 'mcq', prompt: 'Which line breaks the Law of Demeter inside <code>InvoiceService.print(Order order)</code>?',
        choices: ['<code>order.getCustomer().getAddress().city()</code>', '<code>order.total()</code>', '<code>this.formatter.format(order)</code>', '<code>items.stream().map(Item::price).toList()</code>'], answer: 0,
        explain: '<p>The first reaches through the customer to the customer\'s address: two strangers. Calling the parameter, your own field, or a stream pipeline on your own collection all stay among "friends".</p>' },
      { id: 'q9', type: 'tf', prompt: 'Good design eliminates coupling between modules entirely.', answer: false,
        explain: '<p>False. Modules must communicate; Fowler notes that banning coupling just puts everything in one big module. The goal is controlled coupling: the right direction, no cycles, and narrow interfaces.</p>' },
      { id: 'q10', type: 'mcq', prompt: '"The framework calls your code, not the other way round." Which term is this?',
        choices: ['Inversion of control', 'Dependency inversion', 'Dependency injection', 'Interface segregation'], answer: 0,
        explain: '<p>Inversion of control is the "Hollywood principle" that separates a framework from a library. DI is one technique a framework uses; DIP is a design principle about dependency direction.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'SRP in Martin\'s words?', back: 'A module should have one, and only one, reason to change. Reasons = actors who request changes. "Gather together the things that change for the same reasons."' },
      { id: 'f2', front: 'OCP?', back: 'Open for extension, closed for modification (Meyer 1988). Martin: extend behaviour without modifying the system, usually by plugging in new implementations.' },
      { id: 'f3', front: 'LSP?', back: 'Behavioural subtyping: a program using an interface must not be confused by any implementation. Symptom of violation: <code>instanceof</code> checks in callers.' },
      { id: 'f4', front: 'ISP?', back: 'Keep interfaces small so clients don\'t depend on methods they don\'t use. E.g. split <code>Chargeable</code> from <code>Refundable</code>.' },
      { id: 'f5', front: 'DIP (two parts)?', back: 'High-level modules don\'t depend on low-level ones; both depend on abstractions. Abstractions don\'t depend on details. The policy owns the interface.' },
      { id: 'f6', front: 'DIP vs DI vs IoC?', back: 'DIP: principle about dependency direction. DI: technique for supplying collaborators. IoC: the framework calls your code.' },
      { id: 'f7', front: 'DRY, per Dave Thomas?', back: 'Every piece of knowledge has one authoritative, unambiguous representation. It is about knowledge, not identical-looking code.' },
      { id: 'f8', front: 'YAGNI\'s four costs (Fowler)?', back: 'Cost of build, cost of delay, cost of carry, cost of repair. It never excuses skipping refactoring or tests.' },
      { id: 'f9', front: 'Coupling vs cohesion?', back: 'Coupling: dependence between modules (change one, must change the other). Cohesion: how well a module\'s contents belong together. Aim: low coupling, high cohesion.' },
      { id: 'f10', front: 'Law of Demeter?', back: 'Only talk to your immediate friends: your object, parameters, objects you create, your fields. Fix train wrecks by moving behaviour, not by adding pass-through getters.' },
      { id: 'f11', front: 'KISS?', back: 'Keep it simple: simplicity is a design goal; avoid unnecessary complexity. Usually credited to Kelly Johnson of Lockheed Skunk Works (attribution not firmly documented).' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Refactor Employee by actor.</strong> <code>Employee</code> has <code>calculatePay()</code> (CFO), <code>reportHours()</code> (COO) and <code>save()</code> (CTO), and the first two share <code>regularHours()</code>. Sketch the classes after an SRP refactor. Where does the shared helper go, and how does a caller still get "one place" to work with an employee?</p>',
        hint: '<p>Separate the data from the behaviours. Then ask whether finance and operations really share the definition of "regular hours".</p>',
        solution: '<p>Keep <code>EmployeeData</code> (a plain record of the fields). Create <code>PayCalculator</code> (finance), <code>HourReporter</code> (operations) and <code>EmployeeRepository</code> (database), each taking <code>EmployeeData</code>. Give each actor its own hours rule (<code>PayCalculator.regularHours</code>, <code>HourReporter.regularHours</code>), even if they are identical today, because they change for different reasons. If callers want one entry point, add a thin <code>EmployeeFacade</code> that delegates (Facade, lesson 7.3).</p>' },
      { id: 'e2',
        prompt: '<p><strong>Invert the repository dependency.</strong> Today <code>com.shop.orders.OrderService</code> does <code>new com.shop.mysql.MySqlOrderRepository()</code>. List the moves that make the <code>mysql</code> code depend on <code>orders</code> instead, and write the test you can now write without a database.</p>',
        solution: '<ol><li>Declare <code>interface OrderRepository { Optional&lt;Order&gt; byId(OrderId id); void save(Order o); }</code> in <code>com.shop.orders</code>, in domain terms.</li> <li>Make <code>MySqlOrderRepository</code> (or a JPA version) implement it, in <code>com.shop.persistence</code>.</li> <li>Give <code>OrderService</code> a constructor parameter <code>OrderRepository repo</code>; remove the <code>new</code>.</li> <li>Wire them in the composition root (<code>main</code> or Spring configuration).</li> <li>Test: <code>var repo = new InMemoryOrderRepository(); var svc = new OrderService(repo); svc.place(...); assertEquals(1, repo.count());</code>. An architecture test (ArchUnit, lesson 8.4) can enforce that <code>orders</code> never imports <code>persistence</code>.</li></ol>' },
      { id: 'e3',
        prompt: '<p><strong>Judge the abstraction.</strong> A teammate proposes an interface plus a factory for <code>TaxCalculator</code>, "in case we expand abroad". There is one country today, tax rules come from a law that changes yearly, and tests currently hit a real tax table. Argue for or against using DIP, YAGNI and KISS.</p>',
        solution: '<p>Split the proposal. The <em>interface</em> is cheap and justified now: tax rules are a volatile, externally driven boundary, and tests need a fake (DIP). The <em>factory</em> keyed by country is speculative: no second country exists, so it carries cost of build and cost of carry for a need that may arrive differently (YAGNI, KISS). Add the factory when the second country is real; with an interface already in place that change is small.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Design_Patterns_29Dec25.pdf', pages: '37–42', note: 'SOLID definitions and violation/applied pairs; SRP and LSP wording corrected' },
      { kind: 'web', title: 'The Single Responsibility Principle', publisher: 'R. C. Martin, Clean Coder Blog', url: 'https://blog.cleancoder.com/uncle-bob/2014/05/08/SingleReponsibilityPrinciple.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'The Open Closed Principle', publisher: 'R. C. Martin, Clean Coder Blog', url: 'https://blog.cleancoder.com/uncle-bob/2014/05/12/TheOpenClosedPrinciple.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Solid Relevance (2020)', publisher: 'R. C. Martin, Clean Coder Blog', url: 'https://blog.cleancoder.com/uncle-bob/2020/10/18/Solid-Relevance.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'The Dependency Inversion Principle (C++ Report, 1996)', publisher: 'R. C. Martin (copy hosted by UT Austin)', url: 'https://cs.utexas.edu/~downing/papers/DIP-1996.pdf', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Inversion of Control Containers and the Dependency Injection pattern', publisher: 'M. Fowler', url: 'https://martinfowler.com/articles/injection.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'InversionOfControl', publisher: 'M. Fowler (bliki)', url: 'https://martinfowler.com/bliki/InversionOfControl.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Yagni (2015)', publisher: 'M. Fowler (bliki)', url: 'https://martinfowler.com/bliki/Yagni.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Reducing Coupling (IEEE Software, July/Aug 2001)', publisher: 'M. Fowler', url: 'https://martinfowler.com/ieeeSoftware/coupling.pdf', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Orthogonality and the DRY Principle: a conversation with Andy Hunt and Dave Thomas, Part II (2003)', publisher: 'B. Venners, Artima', url: 'https://www.artima.com/articles/orthogonality-and-the-dry-principle', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Larry L. Constantine (Computer Pioneers): coupling and cohesion, Structured Design 1974', publisher: 'IEEE Computer Society', url: 'https://history.computer.org/pioneers/constantine.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Law of Demeter: general formulation', publisher: 'K. Lieberherr, Northeastern University', url: 'https://www2.ccs.neu.edu/research/demeter/demeter-method/LawOfDemeter/general-formulation.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'KISS principle', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/KISS_principle', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Collection (Java SE 25 API): optional operations', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Collection.html', retrieved: '2026-12-08' },
      { kind: 'note', title: 'R. C. Martin, "The Principles of OOD" (package principles REP/CCP/CRP/ADP/SDP/SAP)', note: 'http://butunclebob.com/ArticleS.UncleBob.PrinciplesOfOod — served over plain HTTP only (HTTPS refused); retrieved 2026-12-08.' },
      { kind: 'note', title: 'Verified by running', note: 'The OCP discount values, the ISP split, the LSP refundAll failure, the List.of/unmodifiableList add behaviour and the Law of Demeter example were run on Temurin 25.0.5.1 on 2026-12-08.' }
    ]
  });
})();
