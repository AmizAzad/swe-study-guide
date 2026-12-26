/* Lesson 7.3 — Structural patterns: Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy (incl. JDK dynamic proxies).
   Facts: java.lang.reflect.Proxy and InvocationHandler javadoc (SE 25), Spring Framework reference (AOP proxying mechanisms;
   JDBC core classes, where JdbcClient is called a facade), Integer javadoc (SE 25), refactoring.guru Java examples,
   D. Peters' GoF course notes (MUN). Every output below was produced on Temurin 25.0.5.1 on 2026-12-08. */
(function () {
  // Caller → proxy → target diagram for the self-invocation stepper.
  function px(o) {
    var s = '<svg viewBox="0 0 640 230" style="width:100%;max-width:640px" role="img"><title>' + o.alt + '</title>' +
      '<defs><marker id="l73arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>';
    var t = o.titles || [['OrderController', ''], ['proxy', '(JDK or CGLIB)'], ['OrderService', '(target)']];
    [['caller', 10, t[0]], ['proxy', 245, t[1]], ['target', 480, t[2]]].forEach(function (b) {
      var hot = o.hot === b[0];
      s += '<rect x="' + b[1] + '" y="20" width="150" height="190" rx="8" style="fill:' + (hot ? 'var(--code-bg)' : 'none') + ';stroke:currentColor;stroke-width:' + (hot ? 2.5 : 1) + (b[0] === 'proxy' ? ';stroke-dasharray:6 4' : '') + '"/>' +
        '<text x="' + (b[1] + 75) + '" y="40" text-anchor="middle" font-size="13" font-weight="700">' + b[2][0] + '</text>' +
        '<text x="' + (b[1] + 75) + '" y="56" text-anchor="middle" font-size="12">' + b[2][1] + '</text>';
    });
    (o.notes || []).forEach(function (n) {
      s += '<text x="' + n[0] + '" y="' + n[1] + '" text-anchor="middle" font-size="12"' + (n[3] ? ' font-weight="700"' : '') + '>' + n[2] + '</text>';
    });
    (o.arrows || []).forEach(function (a) {
      s += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + a[2] + '" y2="' + a[1] + '" stroke="currentColor" stroke-width="1.8" marker-end="url(#l73arr)"/>' +
        '<text x="' + ((a[0] + a[2]) / 2) + '" y="' + (a[1] - 6) + '" text-anchor="middle" font-size="11">' + a[3] + '</text>';
    });
    if (o.loop) {
      s += '<path d="M600,' + o.loop + ' C 640,' + o.loop + ' 640,' + (o.loop + 40) + ' 600,' + (o.loop + 40) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#l73arr)"/>';
    }
    return s + '</svg>';
  }

  LP.registerLesson({
    id: '7.3',
    title: 'Structural patterns',
    objectives: [
      'Tell Adapter, Decorator and Proxy apart by the interface they expose and what they are for.',
      'Compute how many classes Bridge saves for N abstractions and M implementations.',
      'Build a Composite and a Facade, and keep the facade from becoming a god class.',
      'Apply Flyweight with intrinsic and extrinsic state, and explain the <code>Integer</code> cache trap.',
      'Write a JDK dynamic proxy, and explain why Spring\'s proxies miss self-invocation.'
    ],
    sections: [
      {
        id: 'why',
        title: 'Structural patterns are mostly wrappers',
        html: `
<p>Creational patterns (7.2) decide which object you get. <em>Structural</em> patterns decide how objects fit together. Most of them use the same trick: one object holds a reference to another and forwards calls to it. That is composition (lesson 1.3), and the patterns differ in <strong>what interface the wrapper shows</strong> and <strong>why it exists</strong>.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Pattern</th><th scope="col">Interface the client sees</th><th scope="col">Purpose</th></tr></thead><tbody>
<tr><td>Adapter</td><td>A <strong>different</strong> one (the one the client expects)</td><td>Make an incompatible class usable; behaviour unchanged</td></tr>
<tr><td>Decorator</td><td>The <strong>same</strong> one</td><td>Add behaviour; wrappers stack</td></tr>
<tr><td>Proxy</td><td>The <strong>same</strong> one</td><td>Control access: lazy, remote, protected, transactional</td></tr>
<tr><td>Facade</td><td>A <strong>new, simpler</strong> one over many objects</td><td>One entry point to a subsystem</td></tr>
<tr><td>Composite</td><td>The same one for a leaf and a group</td><td>Treat trees uniformly</td></tr>
<tr><td>Bridge</td><td>An abstraction holding an implementation</td><td>Let two dimensions vary independently</td></tr>
<tr><td>Flyweight</td><td>Shared small objects</td><td>Save memory by sharing immutable state</td></tr>
</tbody></table></div>
<p>The notes (DP pp.13–24) cover five of these seven. Facade and Flyweight are missing, and are filled in below.</p>`
      },
      {
        id: 'adapter',
        title: 'Adapter: change the interface, keep the behaviour',
        html: `
<p>An <dfn data-g="adapter-pattern">Adapter</dfn> converts the interface of an existing class into the interface a client expects. Think of a travel plug adapter: the socket and the hair-dryer are both fine, they just don't fit.</p>
<p>The notes' example (DP pp.14–15) is a good one. The application talks to <code>PaymentProcessor.pay(int)</code>; a third-party <code>RazorpayGateway</code> offers <code>makePayment(double)</code>. <code>RazorpayAdapter implements PaymentProcessor</code>, holds the gateway, and converts the call. On JDK 25, <code>adapter.pay(2000)</code> printed <code>Razorpay processed payment: 2000.0</code>, exactly as the notes say.</p>
<p><strong>Adapters in the JDK</strong> (each checked on JDK 25):</p>
<ul>
<li><code>InputStreamReader</code> adapts a byte stream to a character <code>Reader</code>: the UTF-8 bytes of <code>"héllo"</code> (6 bytes) came out as 5 characters.</li>
<li><code>Arrays.asList(array)</code> adapts an array to the <code>List</code> interface without copying: <code>set(0, "z")</code> changed the array itself, and <code>add</code> threw <code>UnsupportedOperationException</code> because an array cannot grow.</li>
</ul>
<p><strong>When not to use it:</strong> if you own both sides, change one of the interfaces instead. Adapters earn their keep at boundaries you cannot edit: third-party SDKs, legacy modules, generated code. They are also how the "ports" in hexagonal architecture get implemented (lesson 7.9).</p>`
      },
      {
        id: 'bridge',
        title: 'Bridge: two dimensions without N × M classes',
        html: `
<p>When a class hierarchy varies along two independent dimensions, inheritance multiplies them. The notes' example (DP pp.15–18): shapes (Circle, Rectangle) and colours (Red, Blue). One class per combination means <code>RedCircle</code>, <code>BlueCircle</code>, <code>RedRectangle</code>, <code>BlueRectangle</code>, and every new colour adds one class per shape.</p>
<p>The <dfn data-g="bridge-pattern">Bridge</dfn> splits the dimensions into two hierarchies and connects them with a field: <code>abstract class Shape { protected final Color color; … }</code>. The shape decides <em>what</em> to draw; the colour decides <em>how</em> it is coloured. On JDK 25 the notes' demo printed <code>Drawing Circle -&gt; Applying Red Color</code>.</p>
<div class="callout"><span class="callout-title">Worked example: 3 shapes × 4 colours</span>
<p>Combination classes: 3 × 4 = <strong>12</strong>. With Bridge: 3 + 4 = <strong>7</strong>. Add a fifth colour: one new class instead of three. At 10 × 10 the gap is 100 versus 20. Note that at 2 × 2 there is no saving at all (4 and 4): Bridge pays off as the dimensions grow, or when they change independently, for example colours shipped by another team.</p></div>
<p><strong>Bridge vs Strategy.</strong> The structure looks the same (an object holding an interface). The notes rightly say the difference is intent: Strategy swaps an algorithm, often at run time; Bridge is a structural decision to keep two hierarchies independent. <span class="uncertain">JDBC (the <code>DriverManager</code>/<code>Connection</code> API over vendor drivers) is often cited as a Bridge in Java; we did not verify that framing against a primary source.</span></p>`,
        widget: {
          type: 'calc',
          title: 'Bridge class counter',
          intro: '<p>How many classes do two dimensions need, with and without Bridge? (Base classes and interfaces are not counted.)</p>',
          inputs: [
            { id: 'n', label: 'Abstractions (e.g. shapes)', value: 3, min: 1, max: 100, step: 1 },
            { id: 'm', label: 'Implementations (e.g. colours)', value: 4, min: 1, max: 100, step: 1 }
          ],
          compute: function (v) {
            var n = Math.max(1, Math.round(v.n)), m = Math.max(1, Math.round(v.m));
            var combo = n * m, bridge = n + m;
            var rows = [
              { label: 'One subclass per combination (N × M)', value: combo, unit: 'classes' },
              { label: 'With Bridge (N + M)', value: bridge, unit: 'classes', emph: true },
              { label: 'Classes saved', value: combo - bridge, unit: 'classes' },
              { label: 'Adding one more implementation costs', value: n + ' vs 1', unit: 'new classes' }
            ];
            var out = { rows: rows, explain: '<p>' + n + ' × ' + m + ' = ' + combo + ' combination classes, versus ' + n + ' + ' + m + ' = ' + bridge + ' with a bridge.</p>' };
            if (combo - bridge <= 0) out.warn = 'No saving at this size: with one or two values per dimension, plain subclasses may be simpler.';
            return out;
          }
        }
      },
      {
        id: 'composite',
        title: 'Composite: a leaf and a tree, one interface',
        html: `
<p>A <dfn data-g="composite-pattern">Composite</dfn> lets a single object and a group of objects share one interface, so client code never asks "is this a file or a folder?". The notes use a file system (DP pp.22–24). We add a <code>size()</code> to show the real benefit: a recursive operation the client calls the same way on any node.</p>
<div class="callout"><span class="callout-title">Worked example: directory sizes</span>
<pre><code class="language-java">interface Node { String name(); long size(); void print(String indent); }
record FileNode(String name, long size) implements Node { … }
final class Dir implements Node {
    private final List&lt;Node&gt; children = new ArrayList&lt;&gt;();
    public long size() { long t = 0; for (Node n : children) t += n.size(); return t; }
    …
}</code></pre>
<p>With <code>docs/</code> holding resume.pdf (120,000 B) and notes.txt (4,000 B), <code>pics/</code> holding photo.png (2,500,000 B), and readme.md (900 B) at the top, JDK 25 printed <code>root/ (2624900 B)</code>, <code>docs/ (124000 B)</code> and <code>pics/ (2500000 B)</code>. The same <code>size()</code> call on a single file returned its own size.</p></div>
<p><strong>The design tension:</strong> where do <code>add</code> and <code>remove</code> go? On the shared interface (uniform, but a file must refuse them, an LSP smell from 7.1), or only on the composite (type-safe, but clients need to know which they hold). The notes put them on <code>Directory</code> only, which is the safer choice in Java. A <code>sealed interface Node permits FileNode, Dir</code> (lesson 1.9) makes that explicit.</p>`
      },
      {
        id: 'decorator',
        title: 'Decorator: same interface, added behaviour, stackable',
        html: `
<p>A <dfn data-g="decorator-pattern">Decorator</dfn> wraps an object in another object with the <em>same</em> interface and adds behaviour before or after forwarding. Because each wrapper is itself a valid component, you can stack them in any combination at run time.</p>
<div class="callout"><span class="callout-title">Worked example: the notes' coffee, plus an order test</span>
<p>The notes' code (DP pp.19–20) printed on JDK 25: <code>Basic Coffee -&gt; 50.0</code>, <code>Basic Coffee, Milk -&gt; 60.0</code>, <code>Basic Coffee, Milk, Sugar -&gt; 65.0</code>. The description shows the nesting order.</p>
<p>Now add a decorator that is <em>not</em> just "+ price": <code>Discount10</code> takes 10% off whatever it wraps.</p>
<ul><li><code>new Discount10(new Milk(new BasicCoffee()))</code> → (50 + 10) × 0.9 = <strong>54.0</strong></li>
<li><code>new Milk(new Discount10(new BasicCoffee()))</code> → 50 × 0.9 + 10 = <strong>55.0</strong></li></ul>
<p>Same parts, different order, different answer. Order matters whenever a decorator transforms rather than appends.</p></div>
<p><strong>In the JDK</strong>, <code>java.io</code> is built this way: <code>new BufferedInputStream(new FileInputStream(path))</code> adds buffering to any stream, and <code>new DataInputStream(…)</code> adds typed reads on top. <strong>The identity catch:</strong> a decorated object is a different object. In the run, <code>wrapped == base</code> was <code>false</code> and <code>wrapped instanceof BasicCoffee</code> was <code>false</code>, so code that checks identity or concrete types breaks when you add a decorator.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (from the notes, DP p.18): "composition is compile-time, so behaviour can't be added at run time"</span>
<p>The notes say inheritance <em>or composition</em> fixes behaviour at compile time, and that Decorator solves this. But Decorator <em>is</em> composition: the wrapping happens at run time, which is exactly why it works. Only inheritance is fixed when you compile.</p></aside>`
      },
      {
        id: 'facade',
        title: 'Facade: one simple door into a subsystem',
        html: `
<p>A <dfn data-g="facade-pattern">Facade</dfn> gives a single, simplified interface to a set of classes. Think of a hotel concierge: one request ("dinner for four at eight") and they deal with the restaurant, the taxi and the babysitter. The notes list Facade among the structural patterns (DP p.1) but never explain it.</p>
<div class="callout"><span class="callout-title">Worked example: a checkout facade</span>
<pre><code class="language-java">public final class CheckoutFacade {
    private final InventoryService inventory; private final PricingService pricing;
    private final PaymentGateway payments;    private final ShipmentService shipping;
    // constructor injection of all four …

    public Receipt placeOrder(Cart cart) {
        for (Line l : cart.lines())
            if (!inventory.reserve(l.sku(), l.qty())) throw new IllegalStateException("out of stock: " + l.sku());
        long total = pricing.total(cart);                       // adds 4.99 shipping under 50.00
        String orderId = nextOrderId();
        return new Receipt(orderId, total, payments.charge(cart.customerId(), total), shipping.book(orderId));
    }
}</code></pre>
<p>Two books at 12.50 gave <code>Receipt[orderId=O-1001, totalMinor=2999, paymentRef=pay-c-7-2999, shipmentRef=ship-O-1001]</code> on JDK 25 (2 × 1250 + 499 shipping). A cart with an out-of-stock mug failed with <code>out of stock: MUG-2</code>. The controller calls one method; it does not need to know the order of the four steps.</p></div>
<p><strong>Two rules keep a facade healthy.</strong> First, it <em>simplifies</em> but does not <em>forbid</em>: the subsystem classes stay usable for callers that need more control. Second, it coordinates and delegates, it does not absorb the logic. A facade that grows pricing rules and stock checks of its own has become a god class.
Spring's reference documentation describes <code>JdbcClient</code> (Spring 6.1+) as a flexible but simplified facade for JDBC queries: one fluent API over <code>JdbcTemplate</code> and <code>NamedParameterJdbcTemplate</code>.</p>
<p><strong>Facade vs Mediator</strong> (7.5): a facade is one-way, so the subsystem classes don't know it exists. A mediator sits <em>between</em> colleagues that talk to it and through it.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: javax.faces.FacesContext</span>
<p>Older pattern catalogues use JSF's <code>javax.faces.context.FacesContext</code> as the textbook Facade. Since Jakarta EE 9 the package is <code>jakarta.faces</code>, and Spring 6+ / Spring Boot 3+ require the <code>jakarta.*</code> namespaces.</p></aside>`
      },
      {
        id: 'flyweight',
        title: 'Flyweight: share what is the same, pass in what differs',
        html: `
<p>A <dfn data-g="flyweight-pattern">Flyweight</dfn> saves memory when you have huge numbers of similar objects. Split each object's state in two:</p>
<ul><li><strong>Intrinsic</strong> state is the same for many objects and never changes: it lives in a shared, immutable flyweight.</li>
<li><strong>Extrinsic</strong> state is per use (position, amount, context): the caller keeps it and passes it in.</li></ul>
<div class="callout"><span class="callout-title">Worked example: 100,000 price tags</span>
<pre><code class="language-java">record TagStyle(String font, int sizePt, String colour) { }        // intrinsic: shared
record PriceTag(TagStyle style, int x, int y, long amountMinor) { } // extrinsic: x, y, amount

static TagStyle of(String font, int size, String colour) {
    return CACHE.computeIfAbsent(new TagStyle(font, size, colour), k -&gt; k);
}</code></pre>
<p>Rendering 100,000 tags drawn from two fonts, two sizes and two colours created exactly <strong>8</strong> distinct <code>TagStyle</code> objects on JDK 25 (counted by identity), instead of 100,000. The tags themselves still exist; what is shared is the heavy, repeated part.</p></div>
<p><strong>The JDK's best-known flyweight is the Integer cache</strong> (lesson 1.2). The javadoc says <code>Integer.valueOf</code> always caches −128 to 127 and <em>may</em> cache others. Autoboxing uses <code>valueOf</code>, so:</p>
<pre><code class="language-java">Integer a = 127, b = 127;   a == b      // true  (same cached object)
Integer m = 128, n = 128;   m == n      // false on a default JDK 25 run
                            m.equals(n) // true: always compare values with equals</code></pre>
<p>The <code>128</code> result is <em>not</em> guaranteed: the same program run with <code>-XX:AutoBoxCacheMax=1000</code> printed <code>true</code>. Code that relies on <code>==</code> for boxed numbers changes behaviour with a JVM flag.</p>`
      },
      {
        id: 'proxy',
        title: 'Proxy: same interface, controlled access',
        html: `
<p>A <dfn data-g="proxy-pattern">Proxy</dfn> is a stand-in with the same interface as the real object, used to control access to it. The GoF intent quoted by the notes (DP p.21): provide a surrogate or placeholder for another object to control access to it. Common kinds:</p>
<ul>
<li><strong>Virtual proxy</strong>: create the expensive object only when first used. Hibernate's lazy-loading proxies (lesson 12.5).</li>
<li><strong>Protection proxy</strong>: check permissions before forwarding.</li>
<li><strong>Remote proxy</strong>: a local stub that forwards over the network.</li>
<li><strong>Smart reference</strong>: add bookkeeping such as logging, metrics or transactions. Spring AOP lives here.</li>
</ul>
<p><strong>Proxy vs Decorator.</strong> Structurally they are twins. The difference is intent and who is in charge: a decorator is chosen and stacked by the client to add features; a proxy is usually put in place <em>for</em> the client (by a framework or factory), which may never know it holds one.</p>
<h3>JDK dynamic proxies</h3>
<p>Writing a proxy class per interface is tedious. <code>java.lang.reflect.Proxy</code> generates one at run time: a <dfn data-g="dynamic-proxy">dynamic proxy</dfn> class implements the interfaces you list and sends every call to your <code>InvocationHandler</code>.</p>
<pre><code class="language-java">OrderService real = new RealOrderService();
InvocationHandler h = (proxy, method, args) -&gt; {
    log.add(method.getName());                                     // cross-cutting work
    if (method.isDefault()) return InvocationHandler.invokeDefault(proxy, method, args);
    try { return method.invoke(real, args); }
    catch (InvocationTargetException e) { throw e.getCause(); }  // rethrow the real exception
};
OrderService proxy = (OrderService) Proxy.newProxyInstance(
        OrderService.class.getClassLoader(), new Class&lt;?&gt;[] { OrderService.class }, h);</code></pre>
<div class="callout"><span class="callout-title">Worked example: what the generated proxy is, on JDK 25</span>
<ul>
<li>For a package-private interface the class was named <code>$Proxy0</code>; for the public <code>java.util.function.Supplier</code> it was <code>jdk.proxy1.$Proxy0</code>, in a dynamic module. <code>Proxy.isProxyClass</code> was <code>true</code> and the class was <code>final</code>.</li>
<li><code>proxy instanceof RealOrderService</code> was <code>false</code>: a JDK proxy implements the interface only. Code that casts to the concrete class fails.</li>
<li><code>toString()</code> also went through the handler, as the javadoc specifies for <code>hashCode</code>, <code>equals</code> and <code>toString</code>.</li>
<li>A default interface method was forwarded with <code>InvocationHandler.invokeDefault</code> (Java 16+).</li>
<li>A handler that threw a checked <code>IOException</code> from <code>Runnable.run()</code>, which declares none, surfaced as <code>UndeclaredThrowableException</code>. Unwrapping <code>InvocationTargetException</code> as above keeps declared exceptions intact: <code>risky()</code> threw the original <code>IOException: disk full</code>.</li>
<li>Passing a class instead of an interface threw <code>IllegalArgumentException: … RealOrderService is not an interface</code>. To proxy classes, frameworks generate a subclass instead (CGLIB in Spring).</li>
</ul></div>`
      },
      {
        id: 'self-invocation',
        title: 'Why this.method() skips the proxy',
        html: `
<p>Spring AOP, and therefore <code>@Transactional</code>, <code>@Async</code> and <code>@Cacheable</code>, works by handing other beans a proxy instead of your object. The Spring reference says a JDK dynamic proxy is used when the target implements at least one interface, and a CGLIB subclass otherwise (or when class-based proxying is forced). Spring Boot changes that default: its auto-configuration sets Spring AOP to use CGLIB proxies, and you switch back to JDK proxies with <code>spring.aop.proxy-target-class=false</code> (Spring Boot reference, AOP section). So in a Boot app even interface-implementing beans usually get a class-based proxy.</p>
<p>Either way, the proxy only sees calls that come <em>through</em> it, so <dfn data-g="self-invocation">self-invocation</dfn> (a method calling another method on <code>this</code>) is never intercepted. The same thing happened in our plain-JDK run: <code>proxy.placeTwice("SKU-2")</code>, which calls <code>place()</code> twice internally, logged only <code>[placeTwice]</code>.</p>`,
        widget: {
          type: 'stepper',
          title: 'Self-invocation bypasses the proxy',
          intro: '<p><code>OrderService.placeTwice()</code> calls <code>this.place()</code>, and <code>place()</code> is annotated <code>@Transactional</code>.</p>',
          steps: [
            { title: 'The caller holds the proxy', html: px({ alt: 'OrderController holds a reference to the proxy, not to OrderService.', hot: 'proxy',
                notes: [[85, 110, 'field orderService', 0], [85, 130, '= the proxy', 1], [320, 110, 'injected by Spring', 0], [555, 110, 'your class', 0]] }),
              caption: '<p>Spring injected the proxy into <code>OrderController</code>. The controller never sees the real <code>OrderService</code> object.</p>' },
            { title: 'External call: advice runs', html: px({ alt: 'The controller calls place on the proxy; the proxy begins a transaction and forwards to the target.', hot: 'proxy',
                arrows: [[162, 110, 243, 'place()'], [397, 110, 478, 'place()']], notes: [[320, 130, 'begin transaction', 1], [320, 150, '… commit / rollback', 0], [555, 130, 'runs place()', 0]] }),
              caption: '<p>A call to <code>orderService.place()</code> enters the proxy, which starts a transaction, forwards to the target, then commits or rolls back. This is the case <code>@Transactional</code> is designed for (lesson 12.10).</p>' },
            { title: 'Internal call: no advice', html: px({ alt: 'The controller calls placeTwice on the proxy; inside the target, placeTwice calls this.place directly, looping back into the target without passing the proxy.', hot: 'target',
                arrows: [[162, 110, 243, 'placeTwice()'], [397, 110, 478, 'placeTwice()']], loop: 135, notes: [[320, 130, 'placeTwice is not', 0], [320, 150, 'transactional: no tx', 0], [540, 150, 'this.place()', 1], [555, 196, '(no proxy, no tx)', 0]] }),
              caption: '<p>Inside the target, <code>this</code> is the real object, not the proxy. <code>this.place()</code> is a plain Java call, so no transaction starts. The Spring docs say self-invocation through an explicit or implicit <code>this</code> bypasses the advice.</p>' },
            { title: 'Fixes, best first', html: px({ alt: 'The fix: move place into a second bean, PlacementService, so the call goes through its proxy.', hot: 'proxy', titles: [['OrderService', '(placeTwice)'], ['proxy of', 'PlacementService'], ['PlacementService', '(target)']],
                arrows: [[162, 110, 243, 'place()'], [397, 110, 478, 'place()']], notes: [[85, 150, 'placeTwice() calls', 0], [85, 170, 'placement.place()', 1], [320, 130, 'begin transaction', 1], [555, 150, 'runs place()', 0], [555, 170, 'in a transaction', 1]] }),
              caption: '<p>The Spring docs rank the fixes: (1) refactor so the call crosses a bean boundary (best); (2) inject the bean into itself and call through that reference; (3) <code>AopContext.currentProxy()</code>, "highly discouraged" because it ties your code to Spring AOP. Also remember: <code>final</code> and <code>private</code> methods cannot be advised by a subclass proxy. AspectJ weaving avoids the problem because it changes the bytecode instead of wrapping the object.</p>' }
          ]
        }
      },
      {
        id: 'notes-proxy',
        title: 'Spot the bugs: the notes\' protection proxy',
        html: `
<p>The notes' Proxy example (DP pp.21–22) is structurally correct: same interface, controlled access. As security code, it teaches the wrong habits. We ran it with a non-admin user.</p>`,
        widget: {
          type: 'codecompare',
          title: 'ExecuteCommandProxy (notes, Design Patterns pp.21–22)',
          intro: '<p>Look at where the credentials come from, what the check allows by default, and what "starts with rm" really blocks.</p>',
          lang: 'java',
          buggy:
'class ExecuteCommandProxy implements ExecuteCommand {\n' +
'    private boolean isAdmin = false;\n' +
'    private ExecuteCommand executeCommand;\n' +
'\n' +
'    public ExecuteCommandProxy(String user, String pwd) {\n' +
'        executeCommand = new ExecuteCommandImpl();\n' +
'        if (user.equals("John") && pwd.equals("hello")) isAdmin = true;\n' +
'    }\n' +
'\n' +
'    @Override\n' +
'    public void execute(String cmd) throws Exception {\n' +
'        if (isAdmin) executeCommand.execute(cmd);\n' +
'        else if (cmd.trim().startsWith("rm"))\n' +
'            throw new Exception("You don\'t have the permission to execute the [" + cmd + "] command");\n' +
'        else executeCommand.execute(cmd);\n' +
'    }\n' +
'}\n',
          bugs: [
            { lines: [7], text: '<strong>Hard-coded credentials.</strong> A user name and a plain-text password in source code end up in version control and every build. Authentication belongs to the platform (an identity provider, the OS, Spring Security); the proxy should only ask an injected authorizer "may this user run this?".' },
            { lines: [13], text: '<strong>A deny-list that is trivial to bypass.</strong> For a non-admin user on JDK 25, <code>rm -rf Doc.txt</code> was blocked, but <code>/bin/rm -rf Doc.txt</code>, <code>ls; rm -rf Doc.txt</code>, <code>sudo rm -rf Doc.txt</code> and <code>find . -delete</code> all reached "Executing command". There are endless ways to delete a file.' },
            { lines: [12, 15], text: '<strong>Default allow.</strong> Anything not on the deny-list runs. Security checks should default to <em>deny</em> and allow a short list of known commands.' },
            { lines: [6], text: '<strong>The proxy builds its own target.</strong> Fine for a virtual proxy, but here it makes the proxy impossible to test with a fake and couples it to one implementation. Inject the real subject.' },
            { lines: [11, 14], text: '<strong>Throws a bare <code>Exception</code></strong>, which forces <code>throws Exception</code> onto the whole interface. Use a specific unchecked type such as <code>SecurityException</code>.' }
          ],
          fixed:
'interface CommandRunner { String run(String command, List<String> args); }\n' +
'interface Authorizer   { boolean mayRun(String user, String command); }\n' +
'\n' +
'final class ProtectedRunner implements CommandRunner {\n' +
'    private static final Set<String> ALLOWED = Set.of("ls", "df", "uptime");   // allow-list\n' +
'    private final CommandRunner target;   // injected real subject\n' +
'    private final Authorizer auth;        // injected: roles come from the platform\n' +
'    private final String user;\n' +
'\n' +
'    ProtectedRunner(CommandRunner target, Authorizer auth, String user) {\n' +
'        this.target = target; this.auth = auth; this.user = user;\n' +
'    }\n' +
'\n' +
'    @Override public String run(String command, List<String> args) {\n' +
'        if (!ALLOWED.contains(command) || !auth.mayRun(user, command))\n' +
'            throw new SecurityException(user + " may not run " + command);   // default deny\n' +
'        return target.run(command, args);   // real runner uses ProcessBuilder(command, args...), no shell\n' +
'    }\n' +
'}\n',
          fixedNote: '<p>Checked on JDK 25: the authorised user ran <code>ls -l</code>; a guest was refused <code>ls</code>, <code>/bin/rm</code>, <code>rm</code> and <code>sudo</code>; even the authorised user was refused <code>/bin/rm</code> because it is not on the allow-list. Passing the command and arguments separately (no shell) is what makes <code>; rm …</code> tricks impossible.</p>'
        }
      },
      {
        id: 'choose',
        title: 'Choosing, mistakes and interviews',
        html: `
<p>Use the tree below when a design calls for "a wrapper" and you need the right name and shape.</p>`,
        widget: {
          type: 'decision',
          title: 'Which structural pattern?',
          intro: '<p>Start from the problem, not from the pattern name.</p>',
          start: 'q1',
          nodes: {
            q1: { q: 'Does the client need a <em>different</em> interface from the one the existing object offers?', options: [{ label: 'Yes', result: 'adapter' }, { label: 'No', next: 'q2' }] },
            q2: { q: 'Do clients have to call several subsystem objects in the right order to get one job done?', options: [{ label: 'Yes', result: 'facade' }, { label: 'No', next: 'q3' }] },
            q3: { q: 'Will you wrap one object behind the <em>same</em> interface?', options: [{ label: 'Yes', next: 'q4' }, { label: 'No', next: 'q5' }] },
            q4: { q: 'Is the main goal to control access (create lazily, check permission, call remotely, run in a transaction), often without the client knowing?', options: [{ label: 'Yes', result: 'proxy' }, { label: 'No, to add optional features the client combines', result: 'decorator' }] },
            q5: { q: 'Is the data a tree where single items and groups should be handled the same way?', options: [{ label: 'Yes', result: 'composite' }, { label: 'No', next: 'q6' }] },
            q6: { q: 'Are two independent dimensions of variation multiplying your subclasses?', options: [{ label: 'Yes', result: 'bridge' }, { label: 'No', next: 'q7' }] },
            q7: { q: 'Do you have very many similar objects whose repeated state could be shared and made immutable?', options: [{ label: 'Yes', result: 'flyweight' }, { label: 'No', result: 'plain' }] }
          },
          results: {
            adapter: { title: 'Adapter', html: '<p>Implement the interface the client expects and translate calls to the existing object. JDK: <code>InputStreamReader</code>, <code>Arrays.asList</code>.</p>' },
            facade: { title: 'Facade', html: '<p>One class with task-level methods (<code>placeOrder</code>) that delegates to the subsystem. Keep logic in the subsystem; don\'t forbid direct access. Spring calls <code>JdbcClient</code> a facade.</p>' },
            proxy: { title: 'Proxy', html: '<p>Same interface, put in place for the client. Hand-written for one interface, <code>java.lang.reflect.Proxy</code> for many, or let Spring AOP do it. Watch for self-invocation and for code that casts to the concrete class.</p>' },
            decorator: { title: 'Decorator', html: '<p>Same interface, chosen and stacked by the client: logging, retry and metrics around a client, buffering around a stream. Mind the order of transforming decorators.</p>' },
            composite: { title: 'Composite', html: '<p>A shared interface for leaf and group; the group forwards to its children. Consider a sealed interface so the set of node types is explicit.</p>' },
            bridge: { title: 'Bridge', html: '<p>Split the dimensions into two hierarchies and hold one inside the other: N + M classes instead of N × M.</p>' },
            flyweight: { title: 'Flyweight', html: '<p>A factory that returns shared immutable objects for the intrinsic state; callers pass the extrinsic state. Measure first: it only pays off with very many objects.</p>' },
            plain: { title: 'Plain composition', html: '<p>No named pattern needed. Hold a reference and call it. Not every wrapper is a pattern, and naming one where none applies only confuses readers.</p>' }
          }
        }
      },
      {
        id: 'wrap-up',
        title: 'Mistakes, depth and interview angles',
        html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes, collected</span><ul>
<li>"Composition is compile-time" (notes p.18). Decorator <em>is</em> run-time composition; only inheritance is fixed at compile time.</li>
<li>A protection proxy with hard-coded credentials and a deny-list (notes pp.21–22): default-deny, allow-list, injected authorizer, no shell.</li>
<li>Comparing boxed numbers with <code>==</code>: true for 127, false for 128 by default, and either for 128 depending on a JVM flag.</li>
<li>Expecting <code>@Transactional</code> on a method called through <code>this</code>, or on a <code>private</code>/<code>final</code> method.</li>
<li>Casting a Spring bean to its concrete class: with a JDK proxy, the bean is not an instance of it.</li>
<li>A facade that accumulates business rules until it is the only class anyone edits.</li>
<li>Decorators whose order matters, assembled in different places in different orders.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: class adapters, proxy kinds, and where proxies hide</summary><div>
<p><strong>Object adapter vs class adapter.</strong> The notes' adapter holds the adaptee in a field (an <em>object</em> adapter). A <em>class</em> adapter extends the adaptee and implements the target interface. In Java, which has single inheritance, object adapters are the norm: they can adapt any subclass of the adaptee and don't expose its methods.</p>
<p><strong>Proxies you already use.</strong> Hibernate returns lazy proxies for associations, so <code>getClass()</code> on an entity can surprise you, and touching one after the session closes throws (lesson 12.5). Spring wraps <code>@Configuration</code> classes, <code>@Transactional</code> beans and scoped beans in proxies (lessons 13.3–13.4). Spring Framework 7.0 added <code>@Proxyable</code> to choose interface or class proxying per bean.</p>
<p><strong>Dynamic proxy costs.</strong> Every call goes through reflection-style dispatch in the handler, and stack traces gain extra frames. That is negligible next to I/O, but it is a reason not to proxy tight inner loops.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Proxy vs Decorator vs Adapter?" Adapter changes the interface; Decorator keeps it and adds stackable behaviour the client chooses; Proxy keeps it and controls access, usually installed for the client.</li>
<li>"Why does <code>@Transactional</code> not apply when a method calls another method on <code>this</code>?" Proxy-based AOP only intercepts calls that enter through the proxy; <code>this</code> is the raw target. Fix by moving the method to another bean.</li>
<li>"Name structural patterns in the JDK." <code>java.io</code> streams (Decorator), <code>InputStreamReader</code> and <code>Arrays.asList</code> (Adapter), <code>Integer.valueOf</code> cache (Flyweight), <code>java.lang.reflect.Proxy</code> (Proxy).</li>
<li>Senior: "Add logging, retry and metrics to a third-party HTTP client without modifying it." Wrap it behind your own interface (Adapter), then stack decorators, or use one dynamic proxy for cross-cutting logging. Discuss retry placement (inside or outside metrics) because order changes what you measure.</li></ul></aside>`
      }
    ],
    takeaways: [
      'Adapter changes the interface; Decorator and Proxy keep it. Decorator adds features the client stacks; Proxy controls access and is usually installed for the client.',
      'Bridge turns N × M combination subclasses into N + M classes (3 × 4: 12 vs 7).',
      'Composite gives leaf and group one interface; recursive operations like <code>size()</code> become one call.',
      'Facade simplifies a subsystem without forbidding direct access, and delegates rather than owning logic.',
      'Flyweight shares immutable intrinsic state. <code>Integer</code> caches −128…127 at least, so compare boxed numbers with <code>equals</code>.',
      'JDK dynamic proxies implement interfaces only and route every call (including <code>toString</code>) to an <code>InvocationHandler</code>. Calls through <code>this</code> never reach a proxy.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: '<code>new BufferedInputStream(new FileInputStream("data.bin"))</code> is an example of which pattern?',
        choices: ['Decorator', 'Adapter', 'Facade', 'Bridge'], answer: 0,
        explain: '<p>Both are <code>InputStream</code>s: the outer one keeps the interface and adds buffering, and you can stack more (e.g. <code>DataInputStream</code>). An adapter would change the interface, as <code>InputStreamReader</code> does (bytes to chars).</p>' },
      { id: 'q2', type: 'mcq', prompt: 'Which JDK class is an <strong>Adapter</strong>?',
        choices: ['<code>InputStreamReader</code>, which turns an <code>InputStream</code> into a <code>Reader</code>', '<code>BufferedReader</code>, which adds buffering to a <code>Reader</code>', '<code>Integer.valueOf</code>, which returns cached instances', '<code>java.lang.reflect.Proxy</code>'], answer: 0,
        explain: '<p><code>InputStreamReader</code> exposes a different interface (characters) over a byte stream. <code>BufferedReader</code> keeps the same interface (Decorator); <code>valueOf</code> is a flyweight cache; <code>Proxy</code> builds proxies.</p>' },
      { id: 'q3', type: 'fill', prompt: 'With Bridge, how many shape and colour classes do 3 shapes and 4 colours need? (number)',
        answer: '7', accept: ['seven'],
        explain: '<p>3 + 4 = 7, instead of 3 × 4 = 12 combination classes. Each new colour then costs one class, not one per shape.</p>' },
      { id: 'q4', type: 'tf', prompt: 'For <code>Integer m = 128, n = 128;</code> the expression <code>m == n</code> is guaranteed to be <code>false</code>.', answer: false,
        explain: '<p>False. It was <code>false</code> on a default JDK 25 run, but the javadoc only guarantees caching of −128…127 and allows more: with <code>-XX:AutoBoxCacheMax=1000</code> the same code printed <code>true</code>. Use <code>equals</code>.</p>' },
      { id: 'q5', type: 'scenario', stem: '<p>You must add logging, retries and metrics around a third-party <code>HttpClient</code> you cannot modify. Different services need different combinations of the three.</p>',
        prompt: 'Which design fits best?',
        choices: ['Put the client behind your own interface, then write one decorator per concern and stack them per service', 'Subclass the client once per combination', 'Write a facade with a boolean flag for each concern', 'Make the client a singleton and add the concerns to it'], answer: 0,
        explain: '<p>Decorators give each concern one class and let each service combine them; three concerns would need up to seven subclasses otherwise. Wrapping the third-party type behind your own interface first (an adapter) also lets you swap the library later.</p>' },
      { id: 'q6', type: 'scenario', stem: '<p><code>OrderService.placeAll()</code> loops and calls <code>this.place(order)</code>. Only <code>place()</code> is annotated <code>@Transactional</code>. A failure halfway leaves earlier orders committed and no transaction is visible in the logs.</p>',
        prompt: 'Why, and what is the preferred fix?',
        choices: ['The call goes through <code>this</code>, not the Spring proxy, so no transaction starts; move <code>place()</code> to another bean', '<code>@Transactional</code> only works on <code>private</code> methods', 'Transactions need <code>volatile</code> fields', 'The proxy is a CGLIB subclass, which never supports transactions'], answer: 0,
        explain: '<p>Proxy-based AOP only intercepts calls entering through the proxy; self-invocation bypasses it. The Spring docs prefer refactoring so the call crosses a bean boundary; self-injection or <code>AopContext.currentProxy()</code> are fallbacks. Private and final methods cannot be advised at all.</p>' },
      { id: 'q7', type: 'mcq', prompt: 'What happens if you pass a <strong>class</strong> (not an interface) to <code>Proxy.newProxyInstance</code>?',
        choices: ['<code>IllegalArgumentException</code>: it is not an interface', 'A subclass proxy is generated', 'The proxy is created but every call returns <code>null</code>', '<code>ClassCastException</code> when you call a method'], answer: 0,
        explain: '<p>JDK proxies implement interfaces only. On JDK 25 the message was <code>… RealOrderService is not an interface</code>. Class proxies need bytecode generation of a subclass, which is what CGLIB does for Spring.</p>' },
      { id: 'q8', type: 'mcq', prompt: 'Basic coffee costs 50, Milk adds 10, and <code>Discount10</code> takes 10% off whatever it wraps. What does <code>new Discount10(new Milk(new BasicCoffee())).cost()</code> return?',
        choices: ['54.0', '55.0', '60.0', '45.0'], answer: 0,
        explain: '<p>(50 + 10) × 0.9 = 54.0. Wrapped the other way, <code>new Milk(new Discount10(…))</code> gives 50 × 0.9 + 10 = 55.0. Both were run on JDK 25: order matters for transforming decorators.</p>' },
      { id: 'q9', type: 'tf', prompt: 'A Facade should stop clients from using the subsystem classes directly.', answer: false,
        explain: '<p>False. A facade offers a simpler entry point for common tasks; callers that need finer control can still use the subsystem. Hiding the subsystem entirely tends to turn the facade into a god class.</p>' },
      { id: 'q10', type: 'mcq', prompt: 'In the price-tag Flyweight, which state should be shared (intrinsic)?',
        choices: ['Font, size and colour of the tag', 'The tag\'s x and y position', 'The price amount', 'The product ID'], answer: 0,
        explain: '<p>Style is the same for thousands of tags and never changes, so it is shared: 100,000 tags used 8 style objects on JDK 25. Position, amount and product are per tag (extrinsic) and stay with each tag.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'Adapter: intent and Java example?', back: 'Convert an interface into the one the client expects; behaviour unchanged. <code>InputStreamReader</code>, <code>Arrays.asList</code>.' },
      { id: 'f2', front: 'Bridge?', back: 'Split two dimensions into two hierarchies joined by a field, so both vary independently: N + M classes instead of N × M.' },
      { id: 'f3', front: 'Composite?', back: 'Leaf and group share one interface; the group forwards to its children. Clients need no type checks (file system, menus, org charts).' },
      { id: 'f4', front: 'Decorator?', back: 'Same interface, wraps an object to add behaviour at run time; stackable, order can matter. <code>java.io</code> streams.' },
      { id: 'f5', front: 'Facade?', back: 'One simplified entry point to a subsystem; delegates, doesn\'t forbid direct access. Spring\'s <code>JdbcClient</code> is described as one.' },
      { id: 'f6', front: 'Flyweight?', back: 'Share immutable intrinsic state across many objects; callers pass extrinsic state. <code>Integer.valueOf</code> caches at least −128…127.' },
      { id: 'f7', front: 'Proxy kinds?', back: 'Virtual (lazy), protection (permissions), remote (stub), smart reference (logging, metrics, transactions). Same interface as the real object.' },
      { id: 'f8', front: 'Proxy vs Decorator vs Adapter?', back: 'Adapter: different interface. Decorator: same interface, client stacks features. Proxy: same interface, controls access, usually installed for the client.' },
      { id: 'f9', front: 'JDK dynamic proxy rules?', back: 'Interfaces only (a class → IllegalArgumentException); final class; every call incl. equals/hashCode/toString goes to <code>InvocationHandler.invoke</code>; undeclared checked exceptions → UndeclaredThrowableException.' },
      { id: 'f10', front: 'Why does @Transactional miss this.method()?', back: 'Spring AOP is proxy-based; a call through <code>this</code> reaches the target directly. Fix: move the method to another bean (best), self-inject, or AopContext (discouraged).' },
      { id: 'f11', front: 'Spring: JDK proxy or CGLIB?', back: 'JDK dynamic proxy if the target implements an interface; CGLIB subclass otherwise or when class proxying is forced. Final/private methods can\'t be advised.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Checkout Facade.</strong> Extend <code>CheckoutFacade.placeOrder</code> so that if payment fails, the stock reserved for the cart is released. Where should the "release" logic live, and what stops the facade from becoming a god class as features grow (coupons, gift wrapping, loyalty points)?</p>',
        hint: '<p>The facade coordinates; each subsystem keeps its own rules. Think about what each new feature adds to the facade versus to a subsystem.</p>',
        solution: '<p>Add <code>InventoryService.release(sku, qty)</code> and, in the facade, wrap the charge: <code>try { ref = payments.charge(…); } catch (PaymentDeclined e) { cart.lines().forEach(l -&gt; inventory.release(l.sku(), l.qty())); throw e; }</code>. The release rule belongs to inventory; the facade only decides the order of steps. For new features, add subsystem services (<code>CouponService</code>, <code>LoyaltyService</code>) and one delegating line each. If the sequence itself grows complex or must survive crashes, it is no longer a facade\'s job: that is an orchestrated workflow or saga (lesson 16.3).</p>' },
      { id: 'e2',
        prompt: '<p><strong>Fix the protection proxy.</strong> Without looking at the reveal above, list four problems in the notes\' <code>ExecuteCommandProxy</code> and write the corrected <code>run</code> method. Then name two inputs that got past the notes\' check on JDK 25.</p>',
        solution: '<ol><li>Hard-coded credentials → inject an <code>Authorizer</code> backed by the real identity system.</li><li>Deny-list on <code>startsWith("rm")</code> → allow-list of known commands.</li><li>Default allow for non-admins → default deny.</li><li>Command passed as one shell string → pass command and arguments separately (<code>ProcessBuilder</code>), so <code>;</code> cannot chain commands.</li><li>(Also) the proxy constructs its own target and throws bare <code>Exception</code> → inject the target, throw <code>SecurityException</code>.</li></ol><p>Corrected check: <code>if (!ALLOWED.contains(command) || !auth.mayRun(user, command)) throw new SecurityException(…); return target.run(command, args);</code>. Inputs that got through: <code>/bin/rm -rf Doc.txt</code>, <code>ls; rm -rf Doc.txt</code>, <code>sudo rm -rf Doc.txt</code>, <code>find . -delete</code>.</p>' },
      { id: 'e3',
        prompt: '<p><strong>A timing proxy.</strong> Write a generic method <code>static &lt;T&gt; T timed(Class&lt;T&gt; iface, T target)</code> that returns a JDK dynamic proxy which logs each method name and its duration in milliseconds, forwards default methods correctly, and rethrows the target\'s own exceptions (not <code>InvocationTargetException</code>).</p>',
        solution: '<pre><code class="language-java">@SuppressWarnings("unchecked")\nstatic &lt;T&gt; T timed(Class&lt;T&gt; iface, T target) {\n    InvocationHandler h = (proxy, m, args) -&gt; {\n        long t0 = System.nanoTime();\n        try {\n            if (m.isDefault()) return InvocationHandler.invokeDefault(proxy, m, args);\n            return m.invoke(target, args);\n        } catch (InvocationTargetException e) {\n            throw e.getCause();            // keep the declared exception type\n        } finally {\n            System.out.printf("%s took %d ms%n", m.getName(), (System.nanoTime() - t0) / 1_000_000);\n        }\n    };\n    return (T) Proxy.newProxyInstance(iface.getClassLoader(), new Class&lt;?&gt;[] { iface }, h);\n}</code></pre><p>Note what it cannot see: calls the target makes on <code>this</code>, exactly as in the self-invocation stepper. And <code>iface</code> must be an interface, or <code>newProxyInstance</code> throws <code>IllegalArgumentException</code>.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Design_Patterns_29Dec25.pdf', pages: '1, 13–24', note: 'Adapter, Bridge, Decorator, Proxy, Composite; Facade and Flyweight missing; decorator and proxy claims corrected' },
      { kind: 'web', title: 'Proxy (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/reflect/Proxy.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'InvocationHandler (Java SE 25 API): invoke, invokeDefault (since 16)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/reflect/InvocationHandler.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Proxying Mechanisms (Spring AOP)', publisher: 'Spring Framework reference', url: 'https://docs.spring.io/spring-framework/reference/core/aop/proxying.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Using the JDBC Core Classes (JdbcTemplate, JdbcClient)', publisher: 'Spring Framework reference', url: 'https://docs.spring.io/spring-framework/reference/data-access/jdbc/core.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Integer (Java SE 25 API): valueOf caching', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Integer.html', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Facade and Flyweight in Java (examples)', publisher: 'refactoring.guru', url: 'https://refactoring.guru/design-patterns/facade/java/example', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Flyweight pattern', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Flyweight_pattern', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Design Patterns (course notes, ENGI 9874): Adapter, Composite, Proxy, Facade intents', publisher: 'D. Peters, Memorial University of Newfoundland', url: 'https://www.engr.mun.ca/~dpeters/9874/Notes/patterns.pdf', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Migrate to Jakarta EE 9 (javax → jakarta)', publisher: 'OpenRewrite docs', url: 'https://docs.openrewrite.org/recipes/java/migrate/jakarta/javaxmigrationtojakarta', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Aspect-Oriented Programming (Boot defaults Spring AOP to CGLIB proxies)', publisher: 'Spring Boot reference', url: 'https://docs.spring.io/spring-boot/reference/features/aop.html', retrieved: '2026-12-08' },
      { kind: 'note', title: 'Verified by running', note: 'Adapter outputs, Arrays.asList and InputStreamReader behaviour, Bridge counts, Composite sizes, Decorator costs and identity, the Integer cache with and without -XX:AutoBoxCacheMax, the flyweight count, every dynamic-proxy fact listed, self-invocation, the facade receipt and both protection proxies were run on Temurin 25.0.5.1 on 2026-12-08.' }
    ]
  });
})();
