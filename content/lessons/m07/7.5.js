/* Lesson 7.5 — Behavioral patterns II: Observer, Iterator, Mediator, Memento, Visitor, Interpreter.
   Facts: _research/phase2/patterns-microservices.md (§A, §B Q23–Q26, §C4, D7); Java SE 25 javadoc (Observable,
   Iterator, FileVisitor, Flow, PropertyChangeSupport); Spring Framework reference (ApplicationContext events; SpEL
   evaluation and security); Azure Architecture Center Publisher-Subscriber; JLS SE 25 §14.11. Every output,
   exception, warning and compiler error below was produced on Temurin 25.0.5.1 on 2026-12-08 (SCRATCH/verify/7.5);
   SpEL ran on spring-expression 7.1.0. Observer, Memento and Visitor frames come from those runs. */
(function () {
  /* ---- Observer frames (ObserverDemo.java) ---- */
  function obsSvg(head, subject, obs, out) {
    var s = '<svg viewBox="0 0 640 220" width="100%" style="max-width:640px" role="img"><title>' + head + '. ' + out + '</title>';
    s += '<text x="20" y="22" font-size="13" fill="currentColor">' + head + '</text>';
    s += '<rect x="20" y="80" width="170" height="54" rx="8" fill="none" stroke="currentColor" stroke-width="2"></rect>' +
         '<text x="105" y="104" text-anchor="middle" font-size="14" font-weight="bold" fill="currentColor">' + subject + '</text>' +
         '<text x="105" y="123" text-anchor="middle" font-size="11" fill="currentColor">subject (holds the list)</text>';
    if (!obs.length) s += '<text x="430" y="112" font-size="12" fill="currentColor" opacity="0.7">no observers registered</text>';
    obs.forEach(function (o, i) {
      var y = 40 + i * 52, cy = y + 18, k = o.k;
      var mark = { n: 'notified', s: 'skipped silently', r: 'unregistered', i: '', x: 'notified, then CME' }[k];
      if (k === 'n' || k === 'x') s += '<line x1="190" y1="107" x2="422" y2="' + cy + '" stroke="currentColor"></line><polygon points="414,' + (cy - 5) + ' 424,' + cy + ' 414,' + (cy + 5) + '" fill="currentColor"></polygon>';
      s += '<rect x="430" y="' + y + '" width="190" height="36" rx="6" fill="currentColor" fill-opacity="' + (k === 'n' || k === 'x' ? '0.18' : '0') + '" stroke="currentColor"' + (k === 's' || k === 'r' ? ' stroke-dasharray="4 4" opacity="0.6"' : '') + '></rect>' +
           '<text x="442" y="' + (y + 16) + '" font-size="13" font-weight="bold" fill="currentColor">' + o.name + '</text>' +
           '<text x="442" y="' + (y + 30) + '" font-size="11" fill="currentColor">' + mark + '</text>';
    });
    return s + '<text x="20" y="205" font-size="12" fill="currentColor">' + out + '</text></svg>';
  }
  function pubsubSvg() {
    var s = '<svg viewBox="0 0 640 220" width="100%" style="max-width:640px" role="img"><title>Publish-subscribe: the publisher sends to a broker topic; the broker delivers copies to subscribers and keeps messages for an offline subscriber.</title>';
    s += '<text x="20" y="22" font-size="13" fill="currentColor">Pub/sub: an intermediary sits between sender and receivers</text>';
    s += '<rect x="20" y="85" width="140" height="50" rx="8" fill="none" stroke="currentColor" stroke-width="2"></rect><text x="90" y="115" text-anchor="middle" font-size="13" font-weight="bold" fill="currentColor">Publisher</text>';
    s += '<line x1="160" y1="110" x2="222" y2="110" stroke="currentColor"></line><polygon points="214,105 224,110 214,115" fill="currentColor"></polygon>';
    s += '<rect x="226" y="70" width="170" height="80" rx="8" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="2"></rect><text x="311" y="102" text-anchor="middle" font-size="13" font-weight="bold" fill="currentColor">Broker</text><text x="311" y="122" text-anchor="middle" font-size="12" fill="currentColor">topic: videos</text>';
    [['Subscriber A', 'delivered', 0], ['Subscriber B', 'delivered', 0], ['Subscriber C (offline)', 'retained by broker', 1]].forEach(function (o, i) {
      var y = 40 + i * 56, cy = y + 18;
      s += '<line x1="396" y1="110" x2="452" y2="' + cy + '" stroke="currentColor"' + (o[2] ? ' stroke-dasharray="4 4"' : '') + '></line>';
      s += '<rect x="456" y="' + y + '" width="170" height="36" rx="6" fill="none" stroke="currentColor"' + (o[2] ? ' stroke-dasharray="4 4"' : '') + '></rect><text x="466" y="' + (y + 16) + '" font-size="12" font-weight="bold" fill="currentColor">' + o[0] + '</text><text x="466" y="' + (y + 30) + '" font-size="11" fill="currentColor">' + o[1] + '</text>';
    });
    return s + '<text x="20" y="205" font-size="12" fill="currentColor">The publisher does not know who the subscribers are.</text></svg>';
  }

  /* ---- Memento frames (MementoDemo.java) ---- */
  function memSvg(head, cart, snaps, shared) {
    var s = '<svg viewBox="0 0 640 210" width="100%" style="max-width:640px" role="img"><title>' + head + '. Cart: ' + cart + '. History: ' + (snaps.map(function (x) { return x[0] + ' ' + x[1]; }).join('; ') || 'empty') + '</title>';
    s += '<text x="20" y="22" font-size="13" fill="currentColor">' + head + '</text>';
    s += '<text x="20" y="56" font-size="13" font-weight="bold" fill="currentColor">Cart (originator)</text>';
    s += '<rect x="20" y="66" width="270" height="44" rx="6" fill="none" stroke="currentColor" stroke-width="2"></rect><text x="30" y="93" font-size="12" fill="currentColor">' + cart + '</text>';
    s += '<text x="340" y="56" font-size="13" font-weight="bold" fill="currentColor">History (caretaker)</text>';
    if (!snaps.length) s += '<text x="340" y="90" font-size="12" fill="currentColor" opacity="0.7">empty</text>';
    snaps.forEach(function (x, i) {
      s += '<rect x="340" y="' + (66 + i * 52) + '" width="280" height="44" rx="6" fill="currentColor" fill-opacity="0.12" stroke="currentColor"></rect>' +
           '<text x="350" y="' + (84 + i * 52) + '" font-size="12" font-weight="bold" fill="currentColor">' + x[0] + '</text>' +
           '<text x="350" y="' + (100 + i * 52) + '" font-size="12" fill="currentColor">' + x[1] + '</text>';
    });
    if (shared) s += '<line x1="290" y1="88" x2="338" y2="88" stroke="currentColor" stroke-width="2" stroke-dasharray="5 3"></line><text x="20" y="140" font-size="12" fill="currentColor">Dashed line: the snapshot and the cart share ONE list object.</text>';
    return s + '</svg>';
  }

  /* ---- Visitor frames (VisitorDemo.java trace) ---- */
  var NODES = { order: [250, 30, 'order: Bundle'], inner: [110, 100, 'inner: Bundle'], fee: [390, 100, 'fee: ShippingFee 10'], book: [30, 170, 'book: LineItem 100'], pen: [190, 170, 'pen: LineItem 50'] };
  var EDGES = [['order', 'inner'], ['order', 'fee'], ['inner', 'book'], ['inner', 'pen']];
  function visSvg(cur, done, call, running) {
    var s = '<svg viewBox="0 0 640 260" width="100%" style="max-width:640px" role="img"><title>' + call + '. ' + running + '</title>';
    EDGES.forEach(function (e) { var a = NODES[e[0]], b = NODES[e[1]]; s += '<line x1="' + (a[0] + 75) + '" y1="' + (a[1] + 34) + '" x2="' + (b[0] + 75) + '" y2="' + b[1] + '" stroke="currentColor" opacity="0.6"></line>'; });
    Object.keys(NODES).forEach(function (k) {
      var n = NODES[k], on = k === cur;
      s += '<rect x="' + n[0] + '" y="' + n[1] + '" width="150" height="34" rx="6" fill="currentColor" fill-opacity="' + (on ? '0.25' : '0') + '" stroke="currentColor" stroke-width="' + (on ? 3 : 1) + '"></rect>' +
           '<text x="' + (n[0] + 75) + '" y="' + (n[1] + 15) + '" text-anchor="middle" font-size="11" font-weight="bold" fill="currentColor">' + n[2] + '</text>' +
           '<text x="' + (n[0] + 75) + '" y="' + (n[1] + 29) + '" text-anchor="middle" font-size="11" fill="currentColor">' + (done[k] !== undefined ? 'tax ' + done[k] : '') + '</text>';
    });
    return s + '<text x="20" y="228" font-size="12" fill="currentColor">' + call + '</text><text x="20" y="248" font-size="12" fill="currentColor">' + running + '</text></svg>';
  }

  LP.registerLesson({
    id: '7.5',
    title: 'Behavioral patterns II: Observer, Iterator, Mediator, Memento, Visitor, Interpreter',
    objectives: [
      'Implement Observer with today\'s Java tools, and explain how it differs from publish-subscribe.',
      'Write an Iterator that honours the <code>java.util.Iterator</code> contract, so for-each works and the end is signalled correctly.',
      'Choose between Mediator, Façade and Observer for a given coordination problem.',
      'Build undo with Memento, using immutable snapshots and a bounded history.',
      'Trace Visitor\'s double dispatch, and replace it with a sealed hierarchy and an exhaustive <code>switch</code> when that fits better.',
      'Recognise Interpreter in an expression tree and in SpEL, and know why untrusted expressions are dangerous.'
    ],
    sections: [
      {
        id: 'observer',
        title: 'Observer: tell everyone who asked',
        html: `
<p>You subscribe to a video channel; when a new video goes up, you get a notification. The channel does not poll you, and you do not poll the channel.
<dfn data-g="observer-pattern">Observer</dfn> works the same way: a <em>subject</em> keeps a list of <em>observers</em>, offers <code>register</code> and <code>unregister</code>, and calls every registered observer when its state changes.
The notes quote the GoF intent correctly: a one-to-many dependency, so that when one object changes state, its dependents are notified automatically.</p>
<p>The notes' example (a channel subject with three viewers) works. Run with the viewer names replaced, it shows one detail worth noticing: the first message is posted <em>before</em> anyone registers, so nobody receives it. Observer delivers only to whoever is registered at that moment; it stores nothing.</p>
<pre><code class="language-java">class Channel {
    private final List&lt;IObserver&gt; observers = new ArrayList&lt;&gt;();
    void register(IObserver o)   { if (!observers.contains(o)) observers.add(o); }
    void unregister(IObserver o) { observers.remove(o); }
    void post(String msg)        { for (IObserver o : observers) o.notified(name, msg); }
}</code></pre>
<p><strong>Observer is not publish-subscribe.</strong> The notes say Observer "is also called publish-subscribe". In Observer the subject holds direct references to its observers and calls them itself, usually on the same thread.
In <dfn data-g="publish-subscribe">publish-subscribe</dfn>, an intermediary (a broker or event bus) sits in the middle: the publisher sends to a topic without knowing who the subscribers are, and the broker delivers copies. Microsoft's pattern guide adds that the broker can keep messages for a subscriber that is offline. Kafka is broker-based pub/sub (lesson 17.1).</p>`,
        widget: {
          type: 'stepper',
          title: 'Observer fan-out, its traps, and pub/sub (ObserverDemo on JDK 25)',
          steps: [
            { title: 'Post before anyone registers', html: obsSvg('post("Video 1")', 'Tech Talks', [], 'Output: nothing. Observer stores no messages.'), caption: '<p>The list is empty, so the loop runs zero times.</p>' },
            { title: 'Three observers register', html: obsSvg('register Asha, Ben, Chen (Ben twice)', 'Tech Talks', [{ name: 'Asha', k: 'i' }, { name: 'Ben', k: 'i' }, { name: 'Chen', k: 'i' }], 'The second register(Ben) is ignored by the contains() check.'), caption: '<p>The subject holds direct references to each observer, in registration order.</p>' },
            { title: 'Post: fan-out in list order', html: obsSvg('post("Video 2")', 'Tech Talks', [{ name: 'Asha', k: 'n' }, { name: 'Ben', k: 'n' }, { name: 'Chen', k: 'n' }], 'Output: Asha, Ben, Chen each receive Video 2.'), caption: '<p>The subject calls <code>notified()</code> on each observer, one after another, on the posting thread. A slow observer delays everyone after it.</p>' },
            { title: 'Unregister, then post', html: obsSvg('unregister(Chen); post("Video 3")', 'Tech Talks', [{ name: 'Asha', k: 'n' }, { name: 'Ben', k: 'n' }, { name: 'Chen', k: 'r' }], 'Output: Asha and Ben receive Video 3.'), caption: '<p>Unregistering is how an observer stops receiving events. Forgetting to do it is the <em>lapsed listener</em> leak described below.</p>' },
            { title: 'Trap 1: the middle observer unregisters itself', html: obsSvg('ArrayList; B calls unregister(this) inside notified()', 'Channel', [{ name: 'A', k: 'n' }, { name: 'B', k: 'n' }, { name: 'C', k: 's' }], 'JDK 25: notified = [A, B], no exception. C never heard about it.'), caption: '<p>Removing B shifts C into B\'s slot, and the for-each loop\'s cursor already points past it. With exactly this shape the loop just ends: no exception, one lost notification.</p>' },
            { title: 'Trap 2: the last observer unregisters itself', html: obsSvg('ArrayList; C calls unregister(this) inside notified()', 'Channel', [{ name: 'A', k: 'n' }, { name: 'B', k: 'n' }, { name: 'C', k: 'x' }], 'JDK 25: notified = [A, B, C], then ConcurrentModificationException.'), caption: '<p>Now the loop asks for another element, the iterator sees the list changed, and it fails fast (lesson 3.2).</p>' },
            { title: 'Fix: iterate over a snapshot', html: obsSvg('CopyOnWriteArrayList; B or C unregisters during notify', 'Channel', [{ name: 'A', k: 'n' }, { name: 'B', k: 'n' }, { name: 'C', k: 'n' }], 'JDK 25: notified = [A, B, C], no exception, in both cases.'), caption: '<p>A <code>CopyOnWriteArrayList</code> iterator walks the array as it was when the loop started, so changes during notification affect only the <em>next</em> post (lesson 6.6). Copying the list before the loop does the same.</p>' },
            { title: 'Pub/sub adds a broker', html: pubsubSvg(), caption: '<p>With pub/sub, the publisher only knows the topic. Delivery, retention and retries are the broker\'s job, and subscribers usually run in other processes. That decoupling is the difference the notes miss.</p>' }
          ]
        }
      },
      {
        id: 'observer-java',
        title: 'Observer in today\'s Java',
        html: `
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: <code>java.util.Observable</code> and <code>Observer</code></span>
<p>The notes say these are "not widely used". They are <strong>deprecated since Java 9</strong> (not for removal). The Java SE 25 javadoc explains why: the event model is quite limited, the notification order is unspecified, and state changes do not map one-to-one onto notifications. It points to <code>java.beans</code>, the <code>java.util.concurrent</code> structures, and the <code>Flow</code> API instead.
Compiling a class that extends <code>Observable</code> on JDK 25 with <code>-Xlint:deprecation</code> prints <code>warning: [deprecation] Observable in java.util has been deprecated</code>.</p>
<p>The notes' listener examples also use old names. <code>javax.servlet.http.HttpSessionBindingListener</code> and <code>HttpSessionAttributeListener</code> are now <code>jakarta.servlet.http.*</code> (Jakarta EE 9 and later; Spring Boot 3+). <code>java.util.EventListener</code> is an empty marker interface in <code>java.util</code>, not a Swing class.</p></aside>
<p>What to use instead:</p>
<ul>
<li><strong><code>PropertyChangeSupport</code></strong> (<code>java.beans</code>, in the <code>java.desktop</code> module) for in-process change events on a bean. It does not fire when the old and new values are equal: on JDK 25, setting the same title twice produced one event, not two.</li>
<li><strong><code>Flow</code></strong> (Java 9+) when the receiver must control the pace. A subscriber asks for items with <code>request(n)</code>, which gives you <dfn data-g="back-pressure">back-pressure</dfn>. <code>SubmissionPublisher</code> is the JDK's implementation (lesson 6.10).</li>
<li><strong>Spring application events</strong>: publish with <code>ApplicationEventPublisher.publishEvent(...)</code> and receive with <code>@EventListener</code>. Spring's reference calls this "essentially" the standard Observer pattern, and notes that listeners receive events <em>synchronously</em> by default: <code>publishEvent</code> blocks until every listener has finished (lesson 13.5).</li>
<li><strong>A broker</strong> (Kafka, a message queue) when the receivers are other services: that is pub/sub, not Observer.</li>
</ul>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: the lapsed listener</span>
<p>A subject holds strong references to its observers. An object that registers itself and is then "thrown away" without unregistering stays reachable through the subject, and keeps receiving events. This <dfn data-g="lapsed-listener">lapsed listener</dfn> is a classic memory leak. Give observers a clear lifecycle: unregister in a <code>close()</code> method, or tie registration to a scope that ends (in Spring, the container manages listener beans for you).</p></aside>`
      },
      {
        id: 'iterator',
        title: 'Iterator: walk a collection without seeing inside',
        html: `
<p><dfn data-g="iterator-pattern">Iterator</dfn> gives sequential access to a collection's elements without exposing how they are stored. In Java the pattern is built in: implement <code>Iterable&lt;T&gt;</code>, return a <code>java.util.Iterator&lt;T&gt;</code>, and the for-each loop works.
The contract, from the Java SE 25 javadoc:</p>
<ul>
<li><code>hasNext()</code> returns true if there are more elements.</li>
<li><code>next()</code> returns the next element and throws <code>NoSuchElementException</code> if there are none. It never signals the end with <code>null</code>.</li>
<li><code>remove()</code> is optional. Its default implementation throws <code>UnsupportedOperationException</code>.</li>
</ul>
<p>Collection iterators are also <dfn data-g="fail-fast">fail-fast</dfn>: removing from an <code>ArrayList</code> inside a for-each loop threw <code>ConcurrentModificationException</code> on JDK 25. Use <code>removeIf</code>, or <code>Iterator.remove()</code>.</p>`,
        widget: {
          type: 'codecompare',
          title: 'The notes\' book iterator (Design Patterns pp. 34–35)',
          intro: '<p>The notes build their own <code>Iterator</code> and <code>Aggregate</code> interfaces. Look at the types, at what <code>next()</code> returns at the end, and at whether a for-each loop can use <code>Library</code>.</p>',
          lang: 'java',
          buggy:
'interface Iterator {\n' +
'    boolean hasNext();\n' +
'    Object next();\n' +
'}\n' +
'interface Aggregate {\n' +
'    Iterator createIterator();\n' +
'}\n' +
'class Library implements Aggregate {\n' +
'    List<Book> booksList;\n' +
'    public Library(List<Book> booksList) {\n' +
'        this.booksList = booksList;\n' +
'    }\n' +
'    @Override\n' +
'    public Iterator createIterator() {\n' +
'        return new BookIterator(booksList);\n' +
'    }\n' +
'}\n' +
'class BookIterator implements Iterator {\n' +
'    private List<Book> booksList;\n' +
'    private int index = 0;\n' +
'    public BookIterator(List<Book> booksList) {\n' +
'        this.booksList = booksList;\n' +
'    }\n' +
'    @Override\n' +
'    public boolean hasNext() {\n' +
'        return index < booksList.size();\n' +
'    }\n' +
'    @Override\n' +
'    public Object next() {\n' +
'        if (this.hasNext()) return booksList.get(index++);\n' +
'        return null;\n' +
'    }\n' +
'}\n' +
'// client: Book book = (Book) itr.next();\n',
          bugs: [
            { lines: [29, 30, 31], text: '<strong><code>null</code> at the end breaks the contract.</strong> <code>java.util.Iterator.next()</code> must throw <code>NoSuchElementException</code>. On JDK 25 the extra <code>next()</code> returned <code>null</code>, and the caller\'s <code>book.getName()</code> then failed with a <code>NullPointerException</code> far from the real mistake.' },
            { lines: [1, 2, 3, 34], text: '<strong>A home-made <code>Iterator</code> with raw <code>Object</code>.</strong> It hides <code>java.util.Iterator</code> (same simple name) and forces a cast at every call. This is pre-Java-5 style; use <code>Iterator&lt;Book&gt;</code>.' },
            { lines: [5, 6, 8], text: '<strong>No <code>Iterable</code>.</strong> Because <code>Library</code> is an <code>Aggregate</code>, not an <code>Iterable&lt;Book&gt;</code>, a for-each loop over it does not compile, and it does not work with streams or any library code that expects an <code>Iterable</code>.' },
            { lines: [11], text: '<strong>The caller\'s list is stored as is.</strong> Later changes to that list show through the library. A defensive copy (<code>List.copyOf</code>) makes the aggregate own its data.' }
          ],
          fixed:
'final class Shelf implements Iterable<Book> {\n' +
'    private final List<Book> books;\n' +
'    Shelf(List<Book> books) { this.books = List.copyOf(books); }\n' +
'\n' +
'    @Override public Iterator<Book> iterator() {\n' +
'        return new Iterator<>() {\n' +
'            private int index = 0;\n' +
'            @Override public boolean hasNext() { return index < books.size(); }\n' +
'            @Override public Book next() {\n' +
'                if (!hasNext()) throw new NoSuchElementException("no more books");\n' +
'                return books.get(index++);\n' +
'            }\n' +
'            // remove() is inherited: it throws UnsupportedOperationException\n' +
'        };\n' +
'    }\n' +
'}\n' +
'// for (Book b : shelf) System.out.println(b.name());\n',
          fixedNote: '<p>Checked on JDK 25: the for-each loop prints all three books; a fourth <code>next()</code> throws <code>NoSuchElementException: no more books</code>; <code>remove()</code> throws <code>UnsupportedOperationException: remove</code> (the interface default). In real code, <code>return books.iterator();</code> is shorter and just as correct.</p>'
        }
      },
      {
        id: 'mediator',
        title: 'Mediator: one place for the interaction rules',
        html: `
<p>Picture a checkout page. Entering the coupon <code>FREESHIP</code> should zero the shipping fee; choosing express shipping should disable that coupon; every change should update the summary. If each widget calls the others directly, every widget knows every other widget, and the rules are scattered across all of them.
A <dfn data-g="mediator-pattern">Mediator</dfn> fixes this: the widgets (the <em>colleagues</em>) only tell the mediator "I changed", and the mediator holds the rules and updates the others.</p>
<pre><code class="language-java">interface CheckoutMediator { void changed(Object source); }

class Checkout implements CheckoutMediator {
    final CouponBox coupon = new CouponBox(this);
    final ShippingSelector shipping = new ShippingSelector(this);
    final Summary summary = new Summary();
    final int itemsCents = 5000;

    public void changed(Object source) {          // all the interaction rules live here
        if (source == shipping) coupon.enabled = !shipping.option.equals("EXPRESS");
        boolean free = coupon.enabled &amp;&amp; coupon.code.equals("FREESHIP");
        summary.show(itemsCents, free ? 0 : shipping.feeCents,
                     coupon.enabled ? "" : " (coupon disabled for express)");
    }
}</code></pre>
<div class="callout"><span class="callout-title">Worked example: four clicks on the checkout</span>
<p>On JDK 25: choose STANDARD → <code>items 5000 + shipping 499 = 5499</code>. Enter FREESHIP → <code>items 5000 + shipping 0 = 5000</code>. Choose EXPRESS → <code>items 5000 + shipping 1299 = 6299 (coupon disabled for express)</code>. Back to STANDARD → the coupon is enabled again and the total returns to 5000.
<code>CouponBox</code> and <code>ShippingSelector</code> never reference each other.</p></div>
<div class="table-scroll"><table><thead><tr><th scope="col">Pattern</th><th scope="col">Direction</th><th scope="col">What it encapsulates</th></tr></thead><tbody>
<tr><td>Mediator</td><td>Two-way: colleagues call the mediator, and the mediator calls them</td><td>The <em>rules</em> of how a group of objects interact</td></tr>
<tr><td>Façade (lesson 7.3)</td><td>One-way: clients call the façade; the subsystem does not know it exists</td><td>A simpler entry point to a subsystem</td></tr>
<tr><td>Observer</td><td>One-to-many notification; the subject does not know what observers do</td><td>Distribution of change events, not the logic that reacts to them</td></tr>
</tbody></table></div>
<p><strong>The risk.</strong> Mediator turns many-to-many coupling into one-to-many, but every new rule lands in the mediator. Left unchecked it becomes a god object. Split it by workflow (one mediator per dialog or process) when it grows.
Some catalogues list <code>java.util.concurrent.Executor</code> or <code>Timer</code> as JDK Mediators; that is a loose fit, because they do not coordinate a set of colleagues with each other.</p>`
      },
      {
        id: 'memento',
        title: 'Memento: save a snapshot, restore it later',
        html: `
<p><dfn data-g="memento-pattern">Memento</dfn> captures an object's internal state so it can be restored later, without breaking encapsulation. It has three roles:</p>
<ul>
<li>the <strong>Originator</strong> (a cart) creates a snapshot of itself and can restore from one;</li>
<li>the <strong>Memento</strong> is that snapshot, and should be immutable;</li>
<li>the <strong>Caretaker</strong> (an undo history) stores mementos and hands them back, but never looks inside.</li>
</ul>
<p>In Java a private nested record works well: only the cart can read its fields, while the history sees an opaque <code>Object</code>.</p>
<pre><code class="language-java">class Cart {
    private List&lt;LineItem&gt; items = new ArrayList&lt;&gt;();
    private String coupon = "";

    private record Snapshot(List&lt;LineItem&gt; items, String coupon) {}
    Object save()    { return new Snapshot(List.copyOf(items), coupon); }   // immutable copy
    void restore(Object m) {
        Snapshot s = (Snapshot) m;
        items = new ArrayList&lt;&gt;(s.items()); coupon = s.coupon();
    }
}</code></pre>
<p>The copy is the important part. A snapshot that stores <code>items</code> itself shares the live list with the cart. Step through both versions below.</p>`,
        widget: {
          type: 'stepper',
          title: 'Undo with a memento: deep vs shallow (MementoDemo on JDK 25)',
          steps: [
            { title: 'Start', html: memSvg('Cart with one line', '[pen x2] coupon=""', [], false), caption: '<p>The cart holds one line item and no coupon.</p>' },
            { title: 'save()', html: memSvg('save(): List.copyOf(items)', '[pen x2] coupon=""', [['S1 (own copy)', '[pen x2] coupon=""']], false), caption: '<p>The snapshot holds its own immutable copy of the list.</p>' },
            { title: 'Edit the cart', html: memSvg('add ink x1, set coupon SAVE10', '[pen x2, ink x1] coupon="SAVE10"', [['S1 (own copy)', '[pen x2] coupon=""']], false), caption: '<p>The cart changes; S1 does not.</p>' },
            { title: 'undo: restore S1', html: memSvg('restore(S1)', '[pen x2] coupon=""', [], false), caption: '<p>JDK 25 output after undo: <code>[LineItem[sku=pen, qty=2]] coupon=\'\'</code>. Correct.</p>' },
            { title: 'Shallow: save the live list', html: memSvg('saveShallow(): new Snapshot(items, coupon)', '[pen x2] coupon=""', [['S1 (shares the list)', '[pen x2] coupon=""']], true), caption: '<p>This snapshot stores a reference to the <em>same</em> <code>ArrayList</code> the cart keeps using.</p>' },
            { title: 'Shallow: edit the cart', html: memSvg('add ink x1, set coupon SAVE10', '[pen x2, ink x1] coupon="SAVE10"', [['S1 (shares the list)', '[pen x2, ink x1] coupon=""']], true), caption: '<p>Adding to the cart\'s list also changes the list inside S1. The coupon is safe only because the cart <em>replaced</em> its String field instead of changing an object.</p>' },
            { title: 'Shallow: undo is half-wrong', html: memSvg('restore(S1)', '[pen x2, ink x1] coupon=""', [], true), caption: '<p>JDK 25 output after undo: <code>[LineItem[sku=pen, qty=2], LineItem[sku=ink, qty=1]] coupon=\'\'</code>. The coupon was undone, the ink was not.</p>' },
            { title: 'Bounded history', html: memSvg('60 edits with a history limit of 50', 'after 50 undos: 10 items left', [['newest snapshots kept', '50 of 60'], ['oldest 10', 'dropped by removeLast()']], false), caption: '<p>An unbounded undo stack grows forever. With a cap of 50 the history stayed at 50 entries; undoing 50 times left the cart with 10 items, because the 10 oldest snapshots were gone.</p>' }
          ]
        }
      },
      {
        id: 'memento-notes',
        title: 'Memento in practice',
        html: `
<div class="callout"><span class="callout-title">Worked example: why the shallow memento failed</span>
<p>Both runs did the same edits: save, add <code>ink x1</code>, set coupon <code>SAVE10</code>, undo. The deep version restored <code>[pen x2]</code> and an empty coupon. The shallow version restored an empty coupon but kept the ink, because its snapshot and the cart pointed at one <code>ArrayList</code>.
<code>LineItem</code> is a record with final fields, so copying the list is enough here. If the elements were mutable too, you would need to copy them as well (see shallow and deep copies in lesson 7.2).</p></div>
<p><strong>Memory.</strong> Each memento is a full copy, so long histories of large objects get expensive. Cap the history (an <code>ArrayDeque</code> with a limit, as above), snapshot less often, or store <em>changes</em> instead of whole states: that is Command with undo (lesson 7.4). Immutable data structures help too, because consecutive snapshots can share unchanged parts.</p>`
      },
      {
        id: 'visitor',
        title: 'Visitor: add operations without touching the classes',
        html: `
<p>An order is a tree: bundles contain line items and other bundles, plus a shipping fee. You need tax today, a total tomorrow, and an invoice renderer next month. Putting each of those as a method on every element class spreads each feature over many files.
<dfn data-g="visitor-pattern">Visitor</dfn> puts each operation in one class instead. Each element has one method, <code>accept(visitor)</code>, which calls the visitor method for its own type:</p>
<pre><code class="language-java">interface Part { &lt;R&gt; R accept(Visitor&lt;R&gt; v); }
interface Visitor&lt;R&gt; { R visitLineItem(LineItem i); R visitBundle(Bundle b); R visitShipping(ShippingFee f); }

record LineItem(String name, int price) implements Part {
    public &lt;R&gt; R accept(Visitor&lt;R&gt; v) { return v.visitLineItem(this); }
}
// Bundle and ShippingFee are the same shape

class TaxVisitor implements Visitor&lt;Integer&gt; {
    public Integer visitLineItem(LineItem i)  { return i.price() * 10 / 100; }    // 10% on items
    public Integer visitShipping(ShippingFee f) { return 0; }                     // no tax on shipping
    public Integer visitBundle(Bundle b) {
        int sum = 0;
        for (Part p : b.parts()) sum += p.accept(this);
        return sum;
    }
}</code></pre>
<p><strong>Why two calls?</strong> Java picks an overload from the <em>declared</em> type at compile time and dispatches only on the receiver at run time (lesson 1.3). <code>visitor.visit(part)</code> with a variable of type <code>Part</code> cannot choose by the part's real type. So the element calls back: <code>part.accept(v)</code> dispatches on the part, and inside it <code>v.visitLineItem(this)</code> dispatches on the visitor.
Choosing code by two run-time types like this is <dfn data-g="double-dispatch">double dispatch</dfn>.</p>
<div class="callout"><span class="callout-title">Worked example: tax on a nested order</span>
<p>Order = Bundle(Bundle(book 100, pen 50), ShippingFee 10). <code>TaxVisitor</code> gives book 10 + pen 5 = 15 for the inner bundle, 0 for shipping, so the total tax is <strong>15</strong>. A second visitor, <code>TotalVisitor</code>, returned <strong>160</strong> without any change to the element classes. Step through the trace JDK 25 printed:</p></div>`,
        widget: {
          type: 'stepper',
          title: 'Double dispatch, step by step (VisitorDemo on JDK 25)',
          steps: [
            { title: 'order.accept(tax)', html: visSvg('order', {}, 'order.accept(v) → v.visitBundle(this)', 'running tax: 0'), caption: '<p>The client only calls <code>accept</code> on the root. The root is a <code>Bundle</code>, so its <code>accept</code> calls <code>visitBundle</code>.</p>' },
            { title: 'inner bundle', html: visSvg('inner', {}, 'inner.accept(v) → v.visitBundle(this)', 'running tax: 0'), caption: '<p><code>visitBundle</code> loops over its parts and calls <code>accept</code> on each one. The first part is another bundle.</p>' },
            { title: 'book', html: visSvg('book', { book: 10 }, 'book.accept(v) → v.visitLineItem(this)', 'running tax: 10'), caption: '<p>The book is a <code>LineItem</code>, so its <code>accept</code> chooses <code>visitLineItem</code>: 100 × 10 / 100 = 10.</p>' },
            { title: 'pen, and the inner total', html: visSvg('pen', { book: 10, pen: 5, inner: 15 }, 'pen.accept(v) → v.visitLineItem(this)', 'running tax: 15 (inner bundle tax = 15)'), caption: '<p>50 × 10 / 100 = 5. The inner <code>visitBundle</code> returns 15 to the outer one.</p>' },
            { title: 'shipping fee', html: visSvg('fee', { book: 10, pen: 5, inner: 15, fee: 0, order: 15 }, 'fee.accept(v) → v.visitShipping(this)', 'total tax = 15'), caption: '<p>Shipping is not taxed. The root bundle adds 15 + 0 and returns <strong>15</strong>, exactly what JDK 25 printed.</p>' },
            { title: 'The same operation as a sealed switch', html: '<pre><code class="language-java">sealed interface OrderPart permits Item, Pack, Fee {}\nrecord Item(String name, int price) implements OrderPart {}\nrecord Pack(List&lt;OrderPart&gt; parts) implements OrderPart {}\nrecord Fee(int price) implements OrderPart {}\n\nstatic int tax(OrderPart p) {\n    return switch (p) {\n        case Item i -&gt; i.price() * 10 / 100;\n        case Pack b -&gt; b.parts().stream().mapToInt(Visit::tax).sum();\n        case Fee f  -&gt; 0;\n    };\n}\n// tax(order) = 15</code></pre>', caption: '<p>Pattern matching picks the branch from the run-time type, so no <code>accept</code> methods are needed. JDK 25 printed the same 15.</p>' }
          ]
        }
      },
      {
        id: 'visitor-vs-sealed',
        title: 'Visitor or sealed switch?',
        html: `
<p>Visitor makes one kind of change easy and the other hard. Adding an <em>operation</em> is one new visitor class. Adding an <em>element type</em> means a new method on the <code>Visitor</code> interface and on every visitor.
Since Java 21, a <dfn data-g="sealed-class">sealed</dfn> hierarchy plus a pattern-matching <code>switch</code> gives you the same "operations outside the classes" design with far less code, and the compiler checks the cases.</p>
<p>Add <code>record GiftWrap(int price)</code> to the permitted types and leave the <code>tax</code> switch alone: JDK 25 rejects it with <code>error: the switch expression does not cover all possible input values</code>. Every operation that forgot the new type is found at compile time, as long as you avoid <code>default</code> branches.
(If a class file compiled against the old hierarchy meets the new type at run time, an enhanced switch throws <code>MatchException</code> instead (JLS SE 25, chapter 14). Recompile.)</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Situation</th><th scope="col">Better fit</th></tr></thead><tbody>
<tr><td>You own the element types; Java 21+</td><td>Sealed types + exhaustive <code>switch</code></td></tr>
<tr><td>The element types are in a library others extend, or you are on an older Java</td><td>Visitor</td></tr>
<tr><td>The traversal itself is complex (skip subtrees, pre/post hooks)</td><td>Visitor-style callbacks, like <code>FileVisitor</code></td></tr>
</tbody></table></div>
<p><strong>The JDK's own Visitor.</strong> <code>Files.walkFileTree(start, visitor)</code> walks a directory tree and calls a <code>FileVisitor</code>'s <code>preVisitDirectory</code>, <code>visitFile</code>, <code>visitFileFailed</code> and <code>postVisitDirectory</code>. Each returns a <code>FileVisitResult</code> such as <code>CONTINUE</code> or <code>SKIP_SUBTREE</code>.
On JDK 25, a visitor that returned <code>SKIP_SUBTREE</code> for a <code>target</code> folder counted 2 files and 17 bytes, ignoring the 100-byte file inside <code>target</code>.</p>`
      },
      {
        id: 'interpreter',
        title: 'Interpreter: a tiny language as a tree of objects',
        html: `
<p><dfn data-g="interpreter-pattern">Interpreter</dfn> represents sentences of a small language as an <dfn data-g="abstract-syntax-tree">abstract syntax tree</dfn> (AST) of expression objects, each with an <code>interpret(context)</code> method. Leaves (numbers, strings, variables) return values; inner nodes (comparisons, AND) combine their children's results.
It is essentially Composite (lesson 7.3) with an evaluation method. A promotion rule such as <code>cartTotal &gt; 100 AND tier == 'GOLD'</code> becomes:</p>
<pre><code class="language-java">sealed interface Expr permits Num, Str, Var, Gt, Eq, And { Object interpret(Map&lt;String, Object&gt; ctx); }
record Num(int v) implements Expr     { public Object interpret(Map&lt;String, Object&gt; c) { return v; } }
record Str(String v) implements Expr  { public Object interpret(Map&lt;String, Object&gt; c) { return v; } }
record Var(String name) implements Expr { public Object interpret(Map&lt;String, Object&gt; c) {
    if (!c.containsKey(name)) throw new IllegalArgumentException("unknown variable " + name);
    return c.get(name); } }
record Gt(Expr l, Expr r) implements Expr  { public Object interpret(Map&lt;String, Object&gt; c) {
    return (Integer) l.interpret(c) &gt; (Integer) r.interpret(c); } }
record Eq(Expr l, Expr r) implements Expr  { public Object interpret(Map&lt;String, Object&gt; c) {
    return Objects.equals(l.interpret(c), r.interpret(c)); } }
record And(Expr l, Expr r) implements Expr { public Object interpret(Map&lt;String, Object&gt; c) {
    return (Boolean) l.interpret(c) &amp;&amp; (Boolean) r.interpret(c); } }

Expr rule = new And(new Gt(new Var("cartTotal"), new Num(100)),
                    new Eq(new Var("tier"), new Str("GOLD")));</code></pre>
<div class="callout"><span class="callout-title">Worked example: evaluating the rule</span>
<p>On JDK 25: <code>{cartTotal=120, tier=GOLD}</code> → true; <code>{80, GOLD}</code> → false; <code>{120, SILVER}</code> → false. With <code>{cartTotal=80}</code> and no tier the answer is false, because <code>And</code> short-circuits and never evaluates the right side.
With <code>{cartTotal=120}</code> and no tier, it throws <code>IllegalArgumentException: unknown variable tier</code>.</p></div>
<p><strong>In Spring: SpEL.</strong> The Spring Expression Language parses a string into an AST once and evaluates it against a context many times. With spring-expression 7.1.0, <code>parser.parseExpression("#cartTotal &gt; 100 and #tier == 'GOLD'")</code> produced an AST whose root node class is <code>OpAnd</code> (printed as <code>((#cartTotal &gt; 100) and (#tier == 'GOLD'))</code>), and gave the same three answers.
Spring's docs say expressions are usually interpreted, and offer a compiler for hot paths.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: evaluating expressions from users</span>
<p>SpEL can call constructors and methods through reflection. Spring's reference says evaluating an expression from an untrusted source is inherently dangerous and should generally be avoided, <em>whichever</em> <code>EvaluationContext</code> you use; <code>StandardEvaluationContext</code> must never be used for one, and compiled mode skips the interpreter's safety guards.
<code>SimpleEvaluationContext</code> restricts the language (on 7.1.0, <code>T(java.lang.Runtime).getRuntime()</code> failed with <code>EL1005E: Type cannot be found</code>), but it is a reduction of risk, not a sandbox. For user-defined rules, build your own small AST like the one above, which can only do what its node types allow.</p></aside>
<p><strong>When to use Interpreter.</strong> Small, stable grammars: business rules, feature-flag conditions, filters. For a real language use a parser generator, and for hot paths compile instead of interpreting.</p>`
      },
      {
        id: 'mistakes',
        title: 'Common mistakes, collected',
        html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"<code>Observable</code> is not widely used"</strong> (notes p. 32). It is deprecated since Java 9; use <code>PropertyChangeSupport</code>, <code>Flow</code> or Spring events.</li>
<li><strong>"Observer is also called publish-subscribe"</strong> (notes p. 32). Pub/sub adds a broker; the publisher does not know its subscribers.</li>
<li><strong><code>javax.servlet</code> listener names</strong> (notes p. 32). Current code uses <code>jakarta.servlet</code>.</li>
<li><strong><code>next()</code> returning <code>null</code> at the end</strong> (notes p. 35). Throw <code>NoSuchElementException</code>.</li>
<li><strong>Unregistering from inside a notification</strong> while iterating an <code>ArrayList</code>: lost notifications or <code>ConcurrentModificationException</code>.</li>
<li><strong>Shallow mementos</strong> that share mutable state with the originator, and <strong>unbounded undo histories</strong>.</li>
<li><strong>A mediator that knows everything</strong>: split it by workflow before it becomes a god object.</li>
<li><strong>Evaluating user-supplied SpEL.</strong></li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: threads, ordering and the Flow API</summary><div>
<p><strong>Who runs the observer?</strong> In the classic pattern, the subject's thread does, one observer at a time. A slow or failing observer delays or breaks the others, so decide whether one observer's exception should stop the rest (catch and log per observer if not). Spring's default event multicaster is synchronous for the same reason; asynchronous listeners are an opt-in (lesson 13.5).</p>
<p><strong>Ordering.</strong> The deprecated <code>Observable</code> explicitly left notification order unspecified. If order matters, document it and use an ordered structure; in Spring, listeners can be ordered with <code>@Order</code>.</p>
<p><strong>Flow and back-pressure.</strong> In the JDK 25 run, the subscriber called <code>request(1)</code> in <code>onSubscribe</code> and again after each <code>onNext</code>, so it received <code>event-1</code>, <code>event-2</code>, then <code>onComplete</code> when the publisher closed. A subscriber that never requests receives nothing; that is how a slow consumer protects itself (lesson 6.10).</p>
<p><strong>Iterator variants.</strong> <code>CopyOnWriteArrayList</code> iterators are snapshots and never throw <code>ConcurrentModificationException</code>; <code>ConcurrentHashMap</code> iterators are weakly consistent (lesson 6.6). The right choice depends on whether readers must see a consistent picture.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Observer vs pub/sub in a Kafka-based system?" Observer is in-process with direct references and synchronous calls; Kafka is a broker in between: it stores the messages, producers do not know the consumers, and each consumer reads at its own pace in its own process (lesson 17.2).</li>
<li>"Why was <code>Observable</code> deprecated?" The javadoc's reasons: a limited event model, unspecified notification order, and notifications that do not match state changes one-to-one; better options exist in <code>java.beans</code>, <code>java.util.concurrent</code> and <code>Flow</code>. It is also a class you must extend, which uses up your one superclass.</li>
<li>"Visitor vs sealed types: when does each win?" Sealed + switch when you own the types (compiler-checked, less code); Visitor when the hierarchy is open to others or traversal control matters.</li>
<li>"Mediator vs Façade?" Mediator coordinates colleagues both ways; Façade is a one-way simplified entry.</li>
<li>Senior: "Our undo stack reached 2 GB. What do you do?" Cap the history, store commands or diffs rather than full snapshots, share immutable structure, and measure before and after.</li></ul></aside>`
      }
    ],
    takeaways: [
      'Observer: the subject calls its registered observers directly and stores nothing. Pub/sub adds a broker, so publishers do not know subscribers.',
      '<code>java.util.Observable</code> is deprecated since Java 9; use <code>PropertyChangeSupport</code>, <code>Flow</code> (back-pressure) or Spring events. Servlet listeners live in <code>jakarta.servlet</code>.',
      'Unregistering during notification over an <code>ArrayList</code> loses notifications or throws CME; iterate over a snapshot (<code>CopyOnWriteArrayList</code>).',
      '<code>Iterator.next()</code> throws <code>NoSuchElementException</code> at the end; implement <code>Iterable</code> so for-each works.',
      'Mediator holds the interaction rules between colleagues; keep it from becoming a god object.',
      'Memento snapshots must not share mutable state with the originator, and the history needs a limit.',
      'Visitor = double dispatch (<code>accept</code> → <code>visitX(this)</code>): easy new operations, hard new types. Sealed types + exhaustive switch do the same with compiler checks.',
      'Interpreter = an AST with <code>interpret(context)</code>; SpEL is Spring\'s. Never evaluate untrusted SpEL.'
    ],
    quiz: [
      { id: 'q1', type: 'tf', prompt: '<code>java.util.Observable</code> is deprecated, and has been since Java 9.', answer: true,
        explain: '<p>True. It is <code>@Deprecated(since="9")</code> (not for removal). JDK 25 with <code>-Xlint:deprecation</code> warns "Observable in java.util has been deprecated". The javadoc points to <code>java.beans</code>, <code>java.util.concurrent</code> and <code>Flow</code>.</p>' },
      { id: 'q2', type: 'mcq', prompt: 'What is the essential difference between Observer and publish-subscribe?',
        choices: ['Pub/sub puts an intermediary (broker or topic) between senders and receivers, so the publisher does not know its subscribers', 'Observer is asynchronous and pub/sub is synchronous', 'Observer supports many receivers and pub/sub supports only one', 'They are two names for the same pattern'], answer: 0,
        explain: '<p>In Observer the subject holds the observers and calls them directly. In pub/sub the publisher sends to a broker, which delivers copies and can retain messages for offline subscribers.</p>' },
      { id: 'q3', type: 'scenario', stem: '<p>A subject keeps observers A, B and C in an <code>ArrayList</code> and notifies them with a for-each loop. Observer B unregisters itself inside its <code>notified()</code> callback.</p>',
        prompt: 'What happened on JDK 25?',
        choices: ['A and B were notified; C was silently skipped; no exception', 'All three were notified; then <code>ConcurrentModificationException</code>', 'All three were notified normally', 'Only A was notified'], answer: 0,
        explain: '<p>Removing B shifts C into B\'s slot, and the loop\'s cursor already points past the end of the shorter list, so the loop simply stops. (When the <em>last</em> observer unregisters, you get the CME instead.) Iterating a <code>CopyOnWriteArrayList</code> notified all three in both cases.</p>' },
      { id: 'q4', type: 'fill', prompt: 'Which exception must <code>Iterator.next()</code> throw when there are no more elements?',
        answer: 'NoSuchElementException', accept: ['java.util.NoSuchElementException'],
        explain: '<p>The <code>java.util.Iterator</code> contract. The notes\' <code>next()</code> returns <code>null</code>, which pushes the failure to a later <code>NullPointerException</code>.</p>' },
      { id: 'q5', type: 'mcq', prompt: 'Which statement about Mediator and Façade is right?',
        choices: ['Colleagues talk to a mediator and it talks back to them; a façade is a one-way simplified entry point to a subsystem', 'A façade coordinates objects that call it back; a mediator only simplifies an API', 'They are the same pattern with different names', 'A mediator must be a singleton'], answer: 0,
        explain: '<p>Mediator is bidirectional and holds interaction rules. The subsystem behind a façade does not know the façade exists.</p>' },
      { id: 'q6', type: 'scenario', stem: '<p>A diagram editor saves a full memento of the whole document before every edit. After a long session the undo history uses 2 GB.</p>',
        prompt: 'Which change addresses the cause?',
        choices: ['Cap the history and store smaller changes (commands with undo, or diffs) instead of full copies', 'Make the memento class <code>Serializable</code>', 'Move the history into a <code>static</code> field', 'Store the mementos in a <code>HashSet</code>'], answer: 0,
        explain: '<p>Memory grows with (history length × snapshot size). A limit bounds the length; commands or diffs shrink each entry. Sharing immutable structure between snapshots also helps.</p>' },
      { id: 'q7', type: 'mcq', prompt: 'A cart\'s memento stores the cart\'s own <code>ArrayList</code> (no copy) plus the coupon String. You save, add <code>ink</code>, set a coupon, then restore. What do you get?',
        choices: ['The coupon is undone but the ink is still in the cart', 'Both changes are undone', 'Neither change is undone', '<code>ConcurrentModificationException</code>'], answer: 0,
        explain: '<p>The snapshot and the cart share one list, so the added ink is in the "snapshot" too. The coupon was replaced (Strings are immutable), so the old value survives. JDK 25 printed <code>[pen x2, ink x1] coupon=\'\'</code> after undo. Use <code>List.copyOf</code>.</p>' },
      { id: 'q8', type: 'fill', prompt: '<code>TaxVisitor</code> (10% on line items, 0 on shipping) visits Bundle(Bundle(book 100, pen 50), ShippingFee 10). What total tax does it return?',
        answer: '15', accept: ['15.0', 'fifteen'],
        explain: '<p>10 for the book, 5 for the pen, 0 for shipping: 15. JDK 25 printed <code>total tax = 15</code>, and the sealed-switch version gave the same.</p>' },
      { id: 'q9', type: 'mcq', prompt: 'You add <code>GiftWrap</code> to a sealed interface\'s <code>permits</code> list. A <code>switch</code> expression over that interface has no <code>default</code> and no <code>GiftWrap</code> case. What happens?',
        choices: ['Compile error: the switch expression does not cover all possible input values', 'It compiles; <code>GiftWrap</code> silently returns 0', 'It compiles; the first case is used', 'It compiles with a warning only'], answer: 0,
        explain: '<p>Without <code>default</code>, the switch must be exhaustive over the sealed hierarchy, so javac 25 reports the missing case. That is the safety a Visitor interface gives you, with far less code.</p>' },
      { id: 'q10', type: 'tf', prompt: 'It is safe to evaluate SpEL expressions typed by end users as long as you use <code>SimpleEvaluationContext</code>.', answer: false,
        explain: '<p>False. Spring\'s reference says evaluating an expression from an untrusted source is inherently dangerous and should generally be avoided regardless of the context; <code>SimpleEvaluationContext</code> only reduces what an expression can reach.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'Observer: roles and intent?', back: 'Subject (keeps the list, register/unregister/notify) and observers (a callback). One-to-many: when the subject changes, all registered observers are told.' },
      { id: 'f2', front: 'Observer vs publish-subscribe?', back: 'Observer: direct references, usually synchronous, in-process. Pub/sub: a broker in between; publisher does not know subscribers; messages can be retained.' },
      { id: 'f3', front: 'What replaces java.util.Observable?', back: '<code>PropertyChangeSupport</code> (java.beans), <code>Flow</code>/<code>SubmissionPublisher</code> (back-pressure), Spring <code>ApplicationEventPublisher</code> + <code>@EventListener</code>.' },
      { id: 'f4', front: 'Lapsed listener?', back: 'An observer that was never unregistered, so the subject keeps it alive and notifies it: a memory leak.' },
      { id: 'f5', front: 'Iterator contract?', back: '<code>hasNext()</code>; <code>next()</code> throws <code>NoSuchElementException</code> at the end; <code>remove()</code> is optional (default throws <code>UnsupportedOperationException</code>). Implement <code>Iterable</code> for for-each.' },
      { id: 'f6', front: 'Mediator vs Façade vs Observer?', back: 'Mediator: two-way, owns the interaction rules. Façade: one-way simplified entry. Observer: distributes change notifications.' },
      { id: 'f7', front: 'Memento: three roles?', back: 'Originator (creates and restores snapshots), Memento (immutable snapshot), Caretaker (stores them, never looks inside).' },
      { id: 'f8', front: 'Two classic Memento bugs?', back: 'Shallow snapshots that share mutable state with the originator, and unbounded history.' },
      { id: 'f9', front: 'Double dispatch in Visitor?', back: '<code>element.accept(v)</code> dispatches on the element type, then <code>v.visitX(this)</code> dispatches on the visitor type.' },
      { id: 'f10', front: 'Visitor trade-off?', back: 'New operation: one new visitor. New element type: change every visitor. Sealed types + exhaustive switch give compiler-checked cases with less code.' },
      { id: 'f11', front: 'JDK example of Visitor?', back: '<code>Files.walkFileTree</code> with a <code>FileVisitor</code>: preVisitDirectory, visitFile, visitFileFailed, postVisitDirectory, controlled by <code>FileVisitResult</code>.' },
      { id: 'f12', front: 'Interpreter, and its Spring example?', back: 'A grammar as an AST of expression objects with <code>interpret(ctx)</code>. SpEL parses a string into an AST and evaluates it; never evaluate untrusted expressions.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Cart editor with Memento undo.</strong> Write a <code>Cart</code> with <code>add(sku, qty)</code> and <code>setCoupon(code)</code>, a private nested <code>Snapshot</code> record, <code>save()</code> and <code>restore()</code>, and a <code>History</code> caretaker capped at 50 entries. Test: save, add ink, set coupon SAVE10, undo. Then do 60 edits with a save before each and undo until the history is empty. How many items are left?</p>',
        hint: '<p>Copy the list in <code>save()</code> with <code>List.copyOf</code>, and copy it again into a new <code>ArrayList</code> in <code>restore()</code> so later edits do not touch the snapshot. For the cap, an <code>ArrayDeque</code> with <code>push</code> and <code>removeLast</code>.</p>',
        solution: '<p>See the code in the Memento section. JDK 25 results: after the first undo the cart is <code>[pen x2]</code> with an empty coupon. After 60 saved edits the history holds 50 snapshots; undoing all 50 leaves <strong>10 items</strong>, because the 10 oldest snapshots were dropped. That is the trade-off of a bounded history: memory is capped, but you cannot undo past the limit.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Tax engine: Visitor → sealed switch.</strong> Convert <code>TaxVisitor</code> to a sealed <code>OrderPart</code> hierarchy with a <code>switch</code>. Then add <code>GiftWrap(int price)</code>, taxed at 10% like an item. What does the compiler say before you add the case? For Pack(Pack(book 100, pen 50), Fee 10, GiftWrap 20), what are the tax and the total?</p>',
        solution: '<p>Before adding the case: <code>error: the switch expression does not cover all possible input values</code> (JDK 25). Add <code>case GiftWrap g -&gt; g.price() * 10 / 100;</code> to <code>tax</code>, and <code>case GiftWrap g -&gt; g.price();</code> to the total switch. JDK 25 then printed <strong>tax = 17</strong> (10 + 5 + 0 + 2) and <strong>total = 180</strong>. With the classic Visitor you would have added <code>visitGiftWrap</code> to the interface and to every visitor.</p>' },
      { id: 'e3',
        prompt: '<p><strong>Make the notes\' subject safe.</strong> The notes\' <code>SubjectImpl</code> keeps observers in an <code>ArrayList</code> and loops over it with for-each. List two things that go wrong when an observer unregisters during <code>notifyObservers()</code>, and give two fixes. Then name the current replacement for <code>java.util.Observable</code> you would pick for an in-process bean, and for a Spring application.</p>',
        solution: '<p>On JDK 25: if the middle of three observers unregisters, the last one is silently skipped; if the last one unregisters, the loop throws <code>ConcurrentModificationException</code>. Fixes: store observers in a <code>CopyOnWriteArrayList</code> (snapshot iteration), or loop over a copy (<code>List.copyOf(observers)</code>). Both notified all three observers. Replacements: <code>PropertyChangeSupport</code> for a bean; <code>ApplicationEventPublisher.publishEvent</code> with <code>@EventListener</code> methods in Spring (synchronous by default).</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Design_Patterns_29Dec25.pdf', pages: '32–35', note: 'Observer and Iterator; corrected (Q23–Q26); sample names replaced' },
      { kind: 'web', title: 'Observable (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Observable.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Iterator (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Iterator.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'PropertyChangeSupport (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.desktop/java/beans/PropertyChangeSupport.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Flow (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/Flow.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'FileVisitor (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/file/FileVisitor.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Additional Capabilities of the ApplicationContext: standard and custom events', publisher: 'Spring Framework reference', url: 'https://docs.spring.io/spring-framework/reference/core/beans/context-introduction.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'SpEL Evaluation: evaluation contexts, security considerations, compilation', publisher: 'Spring Framework reference', url: 'https://docs.spring.io/spring-framework/reference/core/expressions/evaluation.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Publisher-Subscriber pattern', publisher: 'Microsoft Azure Architecture Center', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/publisher-subscriber', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Java Language Specification SE 25, chapter 14 (§14.11 switch, MatchException)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-14.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Mediator / Memento / Visitor pattern pages', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Visitor_pattern', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Migrate to Jakarta EE 9 (javax → jakarta)', publisher: 'OpenRewrite docs', url: 'https://docs.openrewrite.org/recipes/java/migrate/jakarta/javaxmigrationtojakarta', retrieved: '2026-12-02' },
      { kind: 'note', title: 'Verified by running', note: 'Observer runs (including the unregister-during-notify cases), the Observable deprecation warnings, PropertyChangeSupport, Flow, the iterator contract, the mediator, both mementos and the bounded history, the Visitor trace and sealed switch, the GiftWrap compile error, walkFileTree, the Interpreter AST and SpEL (spring-expression 7.1.0) were all run on Eclipse Temurin 25.0.5.1 on 2026-12-08.' }
    ]
  });
})();
