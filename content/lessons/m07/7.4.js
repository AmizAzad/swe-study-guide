/* Lesson 7.4 — Behavioral patterns I: Strategy, State, Template Method, Command, Chain of Responsibility.
   Facts: _research/phase2/patterns-microservices.md (§B Q19–Q22, rows 50 and 64, §C4, D5); Jakarta Servlet 6.1
   Filter / FilterChain / HttpServlet javadoc; Java SE 25 AbstractList and Runnable javadoc; Spring Framework
   reference "Using the JDBC Core Classes"; JLS SE 25 §14.11.1.1. Every output, exception and compiler message
   below was produced on Temurin 25.0.5.1 on 2026-12-08 (programs in SCRATCH/verify/7.4). The chain frames come
   from ChainDemo.java and the command frames from CommandDemo.java. */
(function () {
  /* ---- Chain of Responsibility frames (from ChainDemo.java output) ---- */
  var LABEL = { '': 'not reached', pass: 'not mine: passed on', wrote: 'wrote, passed on', stop: 'wrote, stopped' };
  function chainSvg(order, st, cur, head, out) {
    var x0 = 20, w = 170, gap = 45, y = 46, h = 58, s = '';
    order.forEach(function (n, i) {
      var x = x0 + i * (w + gap), k = st[i] || '';
      var wrote = (k === 'wrote' || k === 'stop');
      s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" fill="currentColor" fill-opacity="' + (wrote ? '0.18' : '0') + '" stroke="currentColor" stroke-width="' + (i === cur ? 3 : 1) + '"' + (k === '' ? ' stroke-dasharray="4 4" opacity="0.55"' : '') + '></rect>';
      s += '<text x="' + (x + w / 2) + '" y="' + (y + 24) + '" text-anchor="middle" font-size="14" font-weight="bold" fill="currentColor">' + n + ' handler</text>';
      s += '<text x="' + (x + w / 2) + '" y="' + (y + 45) + '" text-anchor="middle" font-size="12" fill="currentColor">' + LABEL[k] + '</text>';
      if (i < order.length - 1) {
        var ax = x + w, ay = y + h / 2;
        s += '<line x1="' + ax + '" y1="' + ay + '" x2="' + (ax + gap - 8) + '" y2="' + ay + '" stroke="currentColor"></line>' +
             '<polygon points="' + (ax + gap - 8) + ',' + (ay - 5) + ' ' + (ax + gap - 1) + ',' + ay + ' ' + (ax + gap - 8) + ',' + (ay + 5) + '" fill="currentColor"></polygon>';
      }
    });
    return '<svg viewBox="0 0 640 170" width="100%" style="max-width:640px" role="img"><title>' + head + '. Output: ' + out + '</title>' +
      '<text x="20" y="26" font-size="13" fill="currentColor">' + head + '</text>' + s +
      '<text x="20" y="140" font-size="13" fill="currentColor">Output: ' + out + '</text></svg>';
  }
  var IDE = ['INFO', 'DEBUG', 'ERROR'], EDI = ['ERROR', 'DEBUG', 'INFO'];

  /* ---- Command undo/redo frames (from CommandDemo.java output) ---- */
  function cmdSvg(action, level, undo, redo) {
    var s = '<svg viewBox="0 0 640 190" width="100%" style="max-width:640px" role="img"><title>After ' + action + ': light level ' + level + ', undo stack ' + (undo.join(', ') || 'empty') + ', redo stack ' + (redo.join(', ') || 'empty') + '</title>';
    s += '<text x="20" y="24" font-size="13" fill="currentColor">Action: ' + action + '</text>';
    s += '<text x="20" y="56" font-size="13" font-weight="bold" fill="currentColor">Light (receiver)</text>';
    s += '<rect x="20" y="68" width="180" height="22" fill="none" stroke="currentColor"></rect>';
    s += '<rect x="20" y="68" width="' + (level * 1.8) + '" height="22" fill="currentColor" fill-opacity="0.45"></rect>';
    s += '<text x="20" y="112" font-size="13" fill="currentColor">level = ' + level + '</text>';
    function stack(x, name, items) {
      var t = '<text x="' + x + '" y="56" font-size="13" font-weight="bold" fill="currentColor">' + name + ' stack (top first)</text>';
      if (!items.length) t += '<text x="' + x + '" y="84" font-size="12" fill="currentColor" opacity="0.7">empty</text>';
      items.forEach(function (c, i) {
        t += '<rect x="' + x + '" y="' + (66 + i * 30) + '" width="150" height="24" rx="4" fill="none" stroke="currentColor"></rect>' +
             '<text x="' + (x + 10) + '" y="' + (83 + i * 30) + '" font-size="12" fill="currentColor">' + c + '</text>';
      });
      return t;
    }
    return s + stack(250, 'Undo', undo) + stack(450, 'Redo', redo) + '</svg>';
  }

  LP.registerLesson({
    id: '7.4',
    title: 'Behavioral patterns I: Strategy, State, Template Method, Command, Chain of Responsibility',
    objectives: [
      'Tell Strategy and State apart by who triggers the change, and fix the notes\' wrong claim about the Context.',
      'Implement a state machine as an enum or a sealed type, and reject illegal transitions with a clear exception.',
      'Write a Template Method with a <code>final</code> skeleton, abstract steps and hooks, and say when callbacks are the better choice.',
      'Add undo and redo to Command by storing what each command needs to reverse itself.',
      'Implement both Chain of Responsibility variants (stop when handled, and pass to everyone) and predict their output.'
    ],
    sections: [
      {
        id: 'why',
        title: 'Behavioural patterns: moving a decision into an object',
        html: `
<p>Creational patterns (lesson 7.2) are about making objects, and structural patterns (7.3) are about wiring them together. <em>Behavioural</em> patterns are about who decides what happens, and who does the work.
Each one in this lesson takes a decision that would otherwise sit in a long <code>if/else</code> or <code>switch</code> and turns it into an object you can pass around, swap or chain.</p>
<p>Think of a restaurant. The waiter does not cook. They write the order on a ticket (a <strong>Command</strong>), hand it to the kitchen, and the kitchen follows a fixed recipe whose sauce step varies by dish (a <strong>Template Method</strong>).
The chef picks a cooking method per order (a <strong>Strategy</strong>), and a ticket that the grill station cannot handle moves along to the next station (a <strong>Chain of Responsibility</strong>).
The order itself moves from "placed" to "cooking" to "served", and what you may do with it depends on where it is (<strong>State</strong>).</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Pattern</th><th scope="col">Intent in one line</th><th scope="col">In Java today</th></tr></thead><tbody>
<tr><td>Strategy</td><td>A family of interchangeable algorithms; the client picks one.</td><td><code>Comparator</code>, a lambda, a <code>Map</code> of policies</td></tr>
<tr><td>State</td><td>An object changes behaviour when its internal state changes; states decide the next state.</td><td>An <code>enum</code> with per-constant methods, or a sealed interface + <code>switch</code></td></tr>
<tr><td>Template Method</td><td>A base class fixes the steps of an algorithm; subclasses fill some of them in.</td><td><code>AbstractList</code>, <code>HttpServlet</code></td></tr>
<tr><td>Command</td><td>A request packaged as an object, so it can be queued, logged or undone.</td><td><code>Runnable</code>, <code>Callable</code></td></tr>
<tr><td>Chain of Responsibility</td><td>Several handlers get a chance at a request, in order.</td><td><code>jakarta.servlet.FilterChain</code>, Spring Security's filter chain</td></tr>
</tbody></table></div>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>These patterns trade a little indirection for the freedom to add a new case without editing a growing conditional. That trade only pays when new cases really arrive. With two cases that never change, a plain <code>if</code> is clearer (lesson 7.6 covers over-engineering).</p></aside>`
      },
      {
        id: 'strategy',
        title: 'Strategy: the client picks the algorithm',
        html: `
<p><dfn data-g="strategy-pattern">Strategy</dfn> defines a family of algorithms, wraps each one in its own object, and makes them interchangeable. A <em>Context</em> object holds a reference to the current strategy and delegates to it.
The notes' payment example is a good Strategy. Here it is with the sample data replaced:</p>
<pre><code class="language-java">interface PaymentStrategy { void pay(int amount); }
record UpiPayment(String upiId) implements PaymentStrategy {
    public void pay(int amount) { System.out.println("Paid " + amount + " using UPI ID: " + upiId); }
}
class PaymentContext {
    private PaymentStrategy strategy;                       // the Context keeps a reference
    PaymentContext(PaymentStrategy s) { this.strategy = s; }
    void setStrategy(PaymentStrategy s) { this.strategy = s; }  // swap at run time
    void makePayment(int amount) { strategy.pay(amount); }
}
// context.setStrategy(new UpiPayment("demo@upi")); context.makePayment(500);
// prints: Paid 500 using UPI ID: demo@upi</code></pre>
<p>Since Java 8 a one-method strategy interface is a <dfn data-g="functional-interface">functional interface</dfn>, so each strategy can be a <dfn data-g="lambda">lambda</dfn> (lesson 2.2). The JDK's everyday Strategy is <code>Comparator</code>:
<code>words.sort(Comparator.comparingInt(String::length))</code> swaps the sorting rule without touching the sort algorithm.</p>
<div class="callout"><span class="callout-title">Worked example: a fee policy chosen per country at run time</span>
<pre><code class="language-java">@FunctionalInterface interface FeePolicy { long feeCents(long amountCents); }

Map&lt;String, FeePolicy&gt; fees = Map.of(
    "IN", amount -&gt; 0,
    "US", amount -&gt; amount * 29 / 1000 + 30,     // 2.9% + 30 cents (made-up numbers)
    "DE", amount -&gt; amount * 15 / 1000 + 25);    // 1.5% + 25 cents

FeePolicy policy = fees.getOrDefault(country,
    amount -&gt; { throw new IllegalArgumentException("no fee policy for " + country); });</code></pre>
<p>For a payment of 10,000 cents, JDK 25 printed: IN → <strong>0</strong>, US → <strong>320</strong>, DE → <strong>175</strong>, and FR → <code>IllegalArgumentException: no fee policy for FR</code>.
Adding a country means adding one map entry. The checkout code that calls <code>policy.feeCents(amount)</code> never changes. In Spring you would usually inject every <code>FeePolicy</code> bean and build the map at start-up (lesson 7.6).</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (notes, Design Patterns pp. 24–25): "the Context stores no strategy"</span>
<p>The notes say that in Strategy "strategy is passed as argument to the method and context object doesn't have any variable to store it", unlike State. Their own <code>PaymentContext</code> two pages later has <code>private PaymentStrategy strategy</code> and a <code>setStrategy</code> method.
In the GoF structure the Context keeps a reference to its Strategy, exactly like a State context keeps its state. Passing the strategy as a method argument also works, but it is not the difference between the two patterns. The real difference is <em>who changes it</em>: see the next section.</p></aside>
<p><strong>Strategy vs Bridge.</strong> The notes rightly say the two look alike. Strategy swaps one <em>algorithm</em> behind a single interface. Bridge (lesson 7.3) splits a whole abstraction from its implementation so that both hierarchies can grow independently.</p>`
      },
      {
        id: 'state',
        title: 'State: the object changes behaviour as its state changes',
        html: `
<p><dfn data-g="state-pattern">State</dfn> lets an object change its behaviour when its internal state changes, so that it seems to change its class. The notes' fan is the classic shape: <code>OffState</code>, <code>LowState</code> and <code>HighState</code> each implement <code>pressButton(fan)</code>, and each one sets the fan's <em>next</em> state.
Running it on JDK 25 prints "Fan is OFF. Turning to LOW speed.", "Fan is on LOW. Turning to HIGH speed." and "Fan is on HIGH. Turning OFF."</p>
<div class="table-scroll"><table><thead><tr><th scope="col"></th><th scope="col">Strategy</th><th scope="col">State</th></tr></thead><tbody>
<tr><td>Context holds a reference?</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Who changes it?</td><td>The <strong>client</strong>, from outside</td><td>The <strong>states</strong> themselves, as part of handling a request</td></tr>
<tr><td>Do the implementations know each other?</td><td>Almost never</td><td>Usually: each state names its successors</td></tr>
<tr><td>Typical question it answers</td><td>"How should this be computed?"</td><td>"What is allowed now, and what comes next?"</td></tr>
</tbody></table></div>
<p>With only a few states, a class per state is heavier than it needs to be. Java gives you two lighter forms. An <code>enum</code> can carry a different method body per constant, and the default body can reject the action:</p>
<pre><code class="language-java">enum DocState {
    DRAFT     { DocState submit()  { return IN_REVIEW; } },
    IN_REVIEW { DocState approve() { return APPROVED; }  DocState reject() { return DRAFT; } },
    APPROVED  { DocState publish() { return PUBLISHED; } },
    PUBLISHED;

    DocState submit()  { throw illegal("submit"); }      // default: not allowed here
    DocState approve() { throw illegal("approve"); }
    DocState reject()  { throw illegal("reject"); }
    DocState publish() { throw illegal("publish"); }
    IllegalStateException illegal(String action) {
        return new IllegalStateException("Cannot " + action + " a document in " + this);
    }
}
class Document {
    private DocState state = DocState.DRAFT;
    void approve() { state = state.approve(); }          // the state decides what happens
    // submit(), reject(), publish() look the same
}</code></pre>
<div class="callout"><span class="callout-title">Worked example: a document workflow</span>
<p>On JDK 25, a new document that calls <code>approve()</code> throws <code>IllegalStateException: Cannot approve a document in DRAFT</code>.
After <code>submit()</code> it is IN_REVIEW, and <code>publish()</code> fails with "Cannot publish a document in IN_REVIEW". <code>reject()</code> sends it back to DRAFT. Then <code>submit()</code>, <code>approve()</code> and <code>publish()</code> reach PUBLISHED, where <code>submit()</code> fails with "Cannot submit a document in PUBLISHED".
Click through the machine below; the red buttons are the tempting wrong moves.</p></div>`,
        widget: {
          type: 'statemachine',
          title: 'Document workflow (enum State, JDK 25)',
          intro: '<p>Start in DRAFT. Each button is a method on <code>Document</code>; the enum constant for the current state decides whether it is allowed.</p>',
          initial: 'DRAFT', width: 640, height: 300,
          states: [
            { id: 'DRAFT', label: 'DRAFT', x: 100, y: 80, desc: 'being written; only submit() is allowed' },
            { id: 'IN_REVIEW', label: 'IN_REVIEW', x: 330, y: 80, desc: 'waiting for a reviewer; approve() or reject()' },
            { id: 'APPROVED', label: 'APPROVED', x: 550, y: 80, desc: 'approved; can be published' },
            { id: 'PUBLISHED', label: 'PUBLISHED', x: 550, y: 230, desc: 'final state; no further actions' }
          ],
          transitions: [
            { from: 'DRAFT', to: 'IN_REVIEW', label: 'submit()', note: 'DRAFT.submit() returns IN_REVIEW. The state object chose its successor; the Document just stored it.' },
            { from: 'IN_REVIEW', to: 'APPROVED', label: 'approve()', note: 'IN_REVIEW overrides approve() and returns APPROVED.' },
            { from: 'IN_REVIEW', to: 'DRAFT', label: 'reject()', note: 'Back to DRAFT for changes. A state machine can loop.' },
            { from: 'APPROVED', to: 'PUBLISHED', label: 'publish()', note: 'APPROVED.publish() returns PUBLISHED, the final state.' }
          ],
          illegal: [
            { from: 'DRAFT', label: 'approve()', note: 'IllegalStateException: Cannot approve a document in DRAFT (JDK 25). DRAFT does not override approve(), so the default body throws.' },
            { from: 'DRAFT', label: 'publish()', note: 'IllegalStateException: Cannot publish a document in DRAFT. Skipping review is exactly what the state machine prevents.' },
            { from: 'IN_REVIEW', label: 'publish()', note: 'IllegalStateException: Cannot publish a document in IN_REVIEW (JDK 25).' },
            { from: 'APPROVED', label: 'reject()', note: 'IllegalStateException: Cannot reject a document in APPROVED. Only IN_REVIEW overrides reject().' },
            { from: 'PUBLISHED', label: 'submit()', note: 'IllegalStateException: Cannot submit a document in PUBLISHED (JDK 25). Nothing is allowed in the final state.' }
          ]
        }
      },
      {
        id: 'state-sealed',
        title: 'State with sealed types, and the Open/Closed claim',
        html: `
<p>When a state needs its own data (who is reviewing, who approved), use records under a <dfn data-g="sealed-class">sealed</dfn> interface and a <code>switch</code> over them (lesson 1.9):</p>
<pre><code class="language-java">sealed interface Status permits Draft, InReview, Approved, Published {}
record Draft() implements Status {}
record InReview(String reviewer) implements Status {}
record Approved(String approver) implements Status {}
record Published(String channel) implements Status {}

static Status approve(Status s, String who) {
    return switch (s) {
        case InReview r -&gt; new Approved(who);
        case Draft _, Approved _, Published _ -&gt;
            throw new IllegalStateException("Cannot approve from " + s);
    };
}
// approve(new InReview("rhea"), "sam")  →  Approved[approver=sam]
// approve(new Draft(), "sam")           →  IllegalStateException: Cannot approve from Draft[]</code></pre>
<p>There is no <code>default</code> branch, so the switch is an <dfn data-g="exhaustive-switch">exhaustive switch</dfn>: the compiler checks that every permitted type is covered (JLS §14.11.1.1).
Add a fifth state, <code>Archived</code>, and every such switch stops compiling until you decide what it does there. JDK 25 reports <code>error: the switch expression does not cover all possible input values</code>.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (notes, Design Patterns p. 28): "State follows the Open/Closed Principle when you add states"</span>
<p>Only partly. A new state is a new class, but some <em>existing</em> state usually has to point to it. In the fan, adding MEDIUM means editing <code>LowState</code> so that it goes to MEDIUM instead of HIGH.
State keeps each state's rules in one place, which is valuable. It does not make the set of states closed to modification. With a sealed hierarchy, the compiler at least finds every place that needs the edit.</p></aside>`
      },
      {
        id: 'template',
        title: 'Template Method: a fixed skeleton with replaceable steps',
        html: `
<p><dfn data-g="template-method">Template Method</dfn> puts the skeleton of an algorithm in a base-class method and lets subclasses supply some of the steps. The base class keeps control of the order. Fowler uses template method as an example of inversion of control: the superclass defines the flow, and your code is called from it rather than the other way round (lesson 13.1).</p>
<pre><code class="language-java">abstract class PaymentProcessor {
    public final String process(Payment p) {      // the template method: final, so the order is fixed
        validate(p);
        String auth = authorize(p);
        capture(p, auth);
        afterCapture(p);                          // hook
        return p.id() + " done (" + auth + ")";
    }
    protected void validate(Payment p) {          // common step with a default
        if (p.amountCents() &lt;= 0) throw new IllegalArgumentException("amount must be positive: " + p.amountCents());
    }
    protected abstract String authorize(Payment p);           // required step
    protected abstract void capture(Payment p, String auth);  // required step
    protected void afterCapture(Payment p) { }                // hook: optional, empty by default
}</code></pre>
<p>A <dfn data-g="hook-method">hook</dfn> is a step with a harmless default (often empty) that subclasses <em>may</em> override. Abstract steps <em>must</em> be supplied.</p>
<div class="callout"><span class="callout-title">Worked example: card and UPI processors</span>
<p><code>CardProcessor</code> implements the two abstract steps and overrides the hook to email a receipt; <code>UpiProcessor</code> implements only the abstract steps. On JDK 25:</p>
<pre><code class="language-bash">  validate P1
  card: authorize 2500
  card: capture with AUTH-C1
  card: email receipt
P1 done (AUTH-C1)
  validate P2
  upi: collect request 900
  upi: settle with AUTH-U7
P2 done (AUTH-U7)
P3: amount must be positive: 0</code></pre>
<p>Because <code>process</code> is <code>final</code>, a subclass that tries to skip validation by overriding it does not compile:
<code>error: process() in Sneaky cannot override process() in Processor ... overridden method is final</code>.</p></div>
<p><strong>In the JDK.</strong> <code>AbstractList</code> is a textbook Template Method. Its javadoc says an unmodifiable list only needs <code>get(int)</code> and <code>size()</code>. A 4-line <code>Range</code> class that extends it printed <code>[3, 4, 5, 6]</code>, and answered <code>contains(5)</code> (true), <code>indexOf(6)</code> (3), <code>subList(1,3)</code> (<code>[4, 5]</code>) and a for-each loop without any more code.
Its <code>add(9)</code> threw <code>UnsupportedOperationException</code>, the inherited default. <code>HttpServlet</code> is another: its <code>service</code> method dispatches each request to <code>doGet</code>, <code>doPost</code> and so on, which you override.</p>
<p><strong>Template-with-callbacks.</strong> Spring's <code>JdbcTemplate</code> is often called a Template Method, but you never subclass it. It runs the JDBC workflow (open the connection, run the statement, translate exceptions, release resources) and calls <em>callback interfaces</em> you pass in, such as <code>RowMapper</code> or <code>PreparedStatementCreator</code>.
That is the same idea built with composition, much closer to Strategy. Prefer callbacks (or Strategy) when the steps vary at run time or when you would otherwise need a deep class hierarchy; inheritance ties each subclass to one fixed combination of steps (lesson 1.3 shows how subclassing can be fragile).</p>`
      },
      {
        id: 'command',
        title: 'Command: a request as an object, with undo',
        html: `
<p><dfn data-g="command-pattern">Command</dfn> packages a request as an object. The notes list the roles correctly: the <em>Command</em> interface (<code>execute()</code>), <em>concrete commands</em>, the <em>Invoker</em> that triggers them without knowing what they do (a remote control), and the <em>Receiver</em> that does the work (a light).
Because a request is now a value, you can queue it, log it, retry it, or undo it. The JDK's <code>Runnable</code> and <code>Callable</code> are commands; an <code>ExecutorService</code> is the invoker (lesson 6.7).</p>
<p><strong>Undo needs memory.</strong> To reverse itself, a command must remember what it changed. Here <code>execute()</code> captures the previous level before setting the new one:</p>
<pre><code class="language-java">interface Command { void execute(); void undo(); }

final class SetLevel implements Command {
    private final Light light; private final int target; private int previous;
    SetLevel(Light light, int target) { this.light = light; this.target = target; }
    public void execute() { previous = light.level(); light.setLevel(target); }
    public void undo()    { light.setLevel(previous); }
}

class Remote {                                    // invoker with history
    private final Deque&lt;Command&gt; undo = new ArrayDeque&lt;&gt;(), redo = new ArrayDeque&lt;&gt;();
    void press(Command c) { c.execute(); undo.push(c); redo.clear(); }   // a new action clears redo
    void undo() { if (undo.isEmpty()) return; Command c = undo.pop(); c.undo(); redo.push(c); }
    void redo() { if (redo.isEmpty()) return; Command c = redo.pop(); c.execute(); undo.push(c); }
}</code></pre>
<p>Step through the run below. Each frame is one line of the JDK 25 output.</p>`,
        widget: {
          type: 'stepper',
          title: 'Undo and redo stacks (CommandDemo on JDK 25)',
          steps: [
            { title: 'Start', html: cmdSvg('start', 0, [], []), caption: '<p>The light is off (level 0) and both stacks are empty.</p>' },
            { title: 'press On', html: cmdSvg('press On', 100, ['On'], []), caption: '<p><code>SetLevel(100)</code> remembers the previous level (0), sets 100, and is pushed on the undo stack.</p>' },
            { title: 'press Dim(40)', html: cmdSvg('press Dim(40)', 40, ['Dim(40)', 'On'], []), caption: '<p>This command remembers 100 as its previous level.</p>' },
            { title: 'press Off', html: cmdSvg('press Off', 0, ['Off', 'Dim(40)', 'On'], []), caption: '<p>Three commands in the history. The newest is on top.</p>' },
            { title: 'undo', html: cmdSvg('undo', 40, ['Dim(40)', 'On'], ['Off']), caption: '<p>Pop <code>Off</code>, call its <code>undo()</code> (back to 40), and push it on the redo stack.</p>' },
            { title: 'undo again', html: cmdSvg('undo', 100, ['On'], ['Dim(40)', 'Off']), caption: '<p><code>Dim(40).undo()</code> restores 100. The redo stack now holds two commands.</p>' },
            { title: 'redo', html: cmdSvg('redo', 40, ['Dim(40)', 'On'], ['Off']), caption: '<p>Pop <code>Dim(40)</code> from redo and execute it again: level 40.</p>' },
            { title: 'press Dim(70)', html: cmdSvg('press Dim(70)', 70, ['Dim(70)', 'Dim(40)', 'On'], []), caption: '<p>A <em>new</em> action clears the redo stack. <code>Off</code> is gone for good, because redoing it after a different change could put the light in a state nobody asked for.</p>' },
            { title: 'redo with nothing to redo', html: cmdSvg('redo (empty)', 70, ['Dim(70)', 'Dim(40)', 'On'], []), caption: '<p>Nothing happens. The <code>isEmpty()</code> guard turns an empty redo into a no-op instead of a <code>NoSuchElementException</code> from <code>pop()</code>.</p>' }
          ]
        }
      },
      {
        id: 'command-notes',
        title: 'Command: where it shows up, and a name clash',
        html: `
<p>Commands that store "the previous value" are fine for small changes. For bigger objects, a command can instead store a snapshot taken before it ran: that is the Memento pattern (lesson 7.5).
Commands also make <em>macros</em> easy (a command that runs a list of commands) and work queues (submit commands now, run them later on another thread).</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: confusing GoF Command with a CQRS "command"</span>
<p>In CQRS and messaging, a <em>command</em> is a message that asks the system to change state, such as <code>PlaceOrder</code>. It may never be an object with an <code>execute()</code> method. The words overlap; the ideas are related but not the same.</p></aside>`
      },
      {
        id: 'chain',
        title: 'Chain of Responsibility: two variants, one name',
        html: `
<p><dfn data-g="chain-of-responsibility">Chain of Responsibility</dfn> (CoR) avoids tying a sender to one receiver. The request goes along a chain of handlers, and each one decides whether to act and whether to pass it on. There are two common variants:</p>
<ul>
<li><strong>Stop when handled</strong> (the GoF form): the request moves along the chain until one handler deals with it; the rest never see it.</li>
<li><strong>Everyone gets a look</strong> (a pipeline): every handler sees the request, and several may act on it.</li>
</ul>
<p>The notes <em>define</em> the first variant ("the first handler capable of processing it handles it → others do nothing") but their logger code implements the second: it calls <code>next.log(...)</code> whether or not it wrote anything.
Their output still looks right, because each logger only writes on an <em>exact</em> level match, so exactly one handler fires either way. The stepper shows what changes when the handlers use a threshold (write if the message level is at least the handler's level), as real loggers do.</p>`,
        widget: {
          type: 'stepper',
          title: 'One message, four chains (ChainDemo on JDK 25)',
          steps: [
            { title: 'Notes\' code, DEBUG message: first hop', html: chainSvg(IDE, ['pass'], 0, 'Message DEBUG · exact match · always forward (the notes\' code)', '(nothing yet)'), caption: '<p>INFO\'s level is not DEBUG, so it writes nothing and forwards.</p>' },
            { title: 'Notes\' code: DEBUG writes', html: chainSvg(IDE, ['pass', 'wrote'], 1, 'Message DEBUG · exact match · always forward (the notes\' code)', 'DEBUG: This is a debug message'), caption: '<p>DEBUG matches and writes. The notes\' code then forwards <em>anyway</em>; there is no <code>return</code>.</p>' },
            { title: 'Notes\' code: ERROR is asked too', html: chainSvg(IDE, ['pass', 'wrote', 'pass'], 2, 'Message DEBUG · exact match · always forward (the notes\' code)', 'DEBUG: This is a debug message'), caption: '<p>All three handlers were visited, but only one wrote. So the code is the "everyone gets a look" variant, not the "stop when handled" variant the notes define.</p>' },
            { title: 'Exact match, stop when handled', html: chainSvg(IDE, ['pass', 'stop', ''], 1, 'Message DEBUG · exact match · stop when handled', 'DEBUG: This is a debug message'), caption: '<p>Adding a <code>return</code> after <code>write</code> gives the GoF variant. ERROR is never reached, yet the output is identical. That is why the mismatch in the notes is invisible.</p>' },
            { title: 'Threshold, always forward', html: chainSvg(IDE, ['wrote', 'wrote', 'pass'], 1, 'Message DEBUG · threshold (level &gt;= handler) · always forward', 'INFO: … and DEBUG: … (2 lines)'), caption: '<p>With thresholds, INFO (level 1) and DEBUG (level 2) both accept a DEBUG message, so <strong>two lines</strong> are written. Now the variant matters.</p>' },
            { title: 'Threshold, stop when handled, wrong order', html: chainSvg(IDE, ['stop', '', ''], 0, 'Message ERROR · threshold · stop when handled · order INFO &gt; DEBUG &gt; ERROR', 'INFO: This is an error message'), caption: '<p>A trap. INFO accepts everything at level 1 or above, so it swallows the ERROR message and stops. The ERROR handler never sees it. JDK 25 printed the error with an <code>INFO:</code> prefix.</p>' },
            { title: 'Threshold, stop when handled, most specific first', html: chainSvg(EDI, ['stop', '', ''], 0, 'Message ERROR · threshold · stop when handled · order ERROR &gt; DEBUG &gt; INFO', 'ERROR: This is an error message'), caption: '<p>With "stop when handled", put the most specific handler first and the catch-all last.</p>' },
            { title: 'Same chain, DEBUG message', html: chainSvg(EDI, ['pass', 'stop', ''], 1, 'Message DEBUG · threshold · stop when handled · order ERROR &gt; DEBUG &gt; INFO', 'DEBUG: This is a debug message'), caption: '<p>ERROR (level 3) rejects a DEBUG message and passes it on; DEBUG handles it and stops. Order is part of the design in this variant.</p>' }
          ]
        }
      },
      {
        id: 'chain-real',
        title: 'Chains in real Java: servlet filters',
        html: `
<p>The Jakarta Servlet <code>FilterChain</code> is the chain you will meet most. Each <code>Filter.doFilter(request, response, chain)</code> may call <code>chain.doFilter(request, response)</code> to pass the request on, or <em>not</em> call it, which blocks the request. The last filter's <code>chain.doFilter</code> invokes the servlet itself.
So one mechanism supports both variants: most filters pass everything on (a pipeline), and an authentication filter stops the chain when it rejects a request. Spring Security is built on this filter chain (lesson 15.2).</p>
<pre><code class="language-java">public class AuthFilter implements jakarta.servlet.Filter {
    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest http = (HttpServletRequest) req;
        if (http.getHeader("Authorization") == null) {
            ((HttpServletResponse) res).sendError(HttpServletResponse.SC_UNAUTHORIZED);
            return;                      // chain.doFilter NOT called: later filters and the servlet never run
        }
        chain.doFilter(req, res);        // pass the request on
    }
}</code></pre>
<p>(This compiles against <code>jakarta.servlet-api</code> 6.0 on JDK 25.)</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: <code>javax.servlet</code></span>
<p>Before Jakarta EE 9 these types lived in <code>javax.servlet</code>. They are now <code>jakarta.servlet</code> (Servlet 6.1 is current), and Spring Framework 6+ and Spring Boot 3+ require the <code>jakarta</code> names. Old tutorials that import <code>javax.servlet.Filter</code> will not compile against a current container.</p></aside>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (notes, Design Patterns p. 29): "try/catch is a chain of responsibility"</span>
<p>It is only a loose analogy. The JVM selects a <code>catch</code> clause by matching the exception's type; there are no handler objects that decide to forward a request. Use <code>FilterChain</code> or a logging pipeline as the example instead.</p></aside>`,
        widget: {
          type: 'codecompare',
          title: 'The notes\' logger chain (Design Patterns pp. 29–31)',
          intro: '<p>The notes define CoR as "the first handler capable of processing it handles it → others do nothing". Compare that with what <code>log()</code> does, and think about what happens when you need "this level and above".</p>',
          lang: 'java',
          buggy:
'public abstract class Logger {\n' +
'    public static final int INFO = 1;\n' +
'    public static final int DEBUG = 2;\n' +
'    public static final int ERROR = 3;\n' +
'    protected int level;\n' +
'    protected Logger next;\n' +
'\n' +
'    public void setNext(Logger next) {\n' +
'        this.next = next;\n' +
'    }\n' +
'\n' +
'    public void log(int level, String message) {\n' +
'        if (this.level == level) {\n' +
'            write(message);\n' +
'        }\n' +
'        if (next != null) {\n' +
'            next.log(level, message);\n' +
'        }\n' +
'    }\n' +
'    protected abstract void write(String message);\n' +
'}\n' +
'// chain: InfoLogger -> DebugLogger -> ErrorLogger\n',
          bugs: [
            { lines: [16, 17, 18], text: '<strong>Code does not match the definition.</strong> The request is forwarded even after <code>write</code>, so every handler sees every message. That is the pipeline variant. For "stop when handled", <code>return</code> after writing.' },
            { lines: [13], text: '<strong>Exact-match levels hide the problem.</strong> Because only one logger can match a level, both variants print the same three lines. With the threshold rule real loggers use (level ≥ minimum), the always-forward chain writes a DEBUG message twice (INFO and DEBUG), as JDK 25 showed.' },
            { lines: [2, 3, 4], text: '<strong>Magic <code>int</code> constants.</strong> Nothing stops <code>log(7, …)</code>. An <code>enum Level</code> makes invalid levels impossible and gives you <code>compareTo</code> for thresholds.' },
            { lines: [22], text: '<strong>Order matters once you stop early.</strong> With thresholds and "stop when handled", INFO first swallows everything (JDK 25 printed an ERROR message as <code>INFO:</code>). Put the most specific handler first and a catch-all last, and say what happens when nobody handles the request.' }
          ],
          fixed:
'enum Level { INFO, DEBUG, ERROR }\n' +
'\n' +
'abstract class LogHandler {\n' +
'    private LogHandler next;\n' +
'    LogHandler linkTo(LogHandler next) { this.next = next; return next; }\n' +
'\n' +
'    final void log(Level level, String message) {\n' +
'        if (canHandle(level)) {\n' +
'            write(message);\n' +
'            return;                       // stop: the request has been handled\n' +
'        }\n' +
'        if (next != null) next.log(level, message);\n' +
'        else System.out.println("UNHANDLED " + level + ": " + message);\n' +
'    }\n' +
'    protected abstract boolean canHandle(Level level);\n' +
'    protected abstract void write(String message);\n' +
'}\n' +
'final class ErrorHandler extends LogHandler {\n' +
'    protected boolean canHandle(Level l) { return l == Level.ERROR; }\n' +
'    protected void write(String m) { System.out.println("ERROR (pager + file): " + m); }\n' +
'}\n' +
'final class FileHandler extends LogHandler {\n' +
'    protected boolean canHandle(Level l) { return l.compareTo(Level.DEBUG) >= 0; }  // DEBUG and above\n' +
'    protected void write(String m) { System.out.println("FILE: " + m); }\n' +
'}\n' +
'final class ConsoleHandler extends LogHandler {\n' +
'    protected boolean canHandle(Level l) { return true; }   // catch-all, so it goes last\n' +
'    protected void write(String m) { System.out.println("CONSOLE: " + m); }\n' +
'}\n' +
'// LogHandler chain = new ErrorHandler();\n' +
'// chain.linkTo(new FileHandler()).linkTo(new ConsoleHandler());\n',
          fixedNote: '<p>Checked on JDK 25: INFO "user signed in" → <code>CONSOLE: user signed in</code>; DEBUG "cache miss" → <code>FILE: cache miss</code>; ERROR "payment failed" → <code>ERROR (pager + file): payment failed</code>. Exactly one handler acts per message. If you want the pipeline variant instead, keep the forwarding and say so in the definition.</p>'
        }
      },
      {
        id: 'mistakes',
        title: 'Common mistakes, collected',
        html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>"In Strategy the Context stores no strategy"</strong> (notes p. 25). It does; so does State. The difference is who changes it.</li>
<li><strong>"State follows OCP when adding states"</strong> (notes p. 28). Adding a state usually edits an existing state's transitions.</li>
<li><strong>A CoR definition that does not match the code</strong> (notes pp. 29–31). Decide on "stop when handled" or "everyone gets a look", and write the code and the docs to match.</li>
<li><strong>Stop-on-handle chains with a catch-all first.</strong> The catch-all swallows everything.</li>
<li><strong>A template method that is not <code>final</code></strong>, so a subclass can reorder or skip steps (such as validation).</li>
<li><strong>Undo without stored state</strong>: an <code>undo()</code> that guesses the old value ("turn the light off") is wrong whenever the old value was something else.</li>
<li><strong>Patterns for two fixed cases.</strong> A two-branch <code>if</code> that never grows does not need a Strategy hierarchy.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: choosing between the five</summary><div>
<p><strong>Template Method vs Strategy.</strong> Both vary one part of an algorithm. Template Method uses inheritance: the variation is fixed when you pick the subclass, and a class can only extend one base. Strategy uses composition: you can swap the step at run time, combine several independent strategies, and test each one alone.
That flexibility is why many modern APIs (<code>JdbcTemplate</code>, <code>Comparator</code>-based sorting) take callbacks instead of asking you to subclass.</p>
<p><strong>Hand-rolled enum vs a state-machine library.</strong> An enum with a few transitions is easy to read and test. Once you need persisted state, guards, timers, nested states or an audit trail, a dedicated engine or a workflow tool may pay for itself; that choice is outside this lesson.</p>
<p><strong>Command vs plain lambdas.</strong> A <code>Runnable</code> is enough when you only need "do this later". Create a real Command type when you need undo, a name for logging, serialization to a queue, or a retry policy attached to the request.</p>
<p><strong>CoR and exceptions.</strong> In a stop-on-handle chain, decide what happens when no handler accepts the request: a default handler at the end, an exception, or a logged "unhandled" line, as in the fixed logger above.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Strategy vs State?" Both keep a reference in the Context. The client picks a strategy; states choose their successors. Strategies are independent; states know each other.</li>
<li>"Strategy vs State vs Bridge?" Bridge separates two independent hierarchies (abstraction and implementation); Strategy swaps one algorithm.</li>
<li>"Template Method vs Strategy: inheritance vs composition, which is more flexible?" Strategy, because it can change at run time and combine freely; Template Method is simpler when the steps are fixed per type and you control the base class.</li>
<li>"Is <code>JdbcTemplate</code> a Template Method?" It is a template with callbacks: it owns the workflow and calls the <code>RowMapper</code> you pass in. No subclassing.</li>
<li>Senior: "Design undo for a document editor." Commands with stored state or mementos, an undo and a redo stack, redo cleared on a new action, a size limit on history.</li></ul></aside>`
      }
    ],
    takeaways: [
      'Strategy and State both keep a reference in the Context. The <strong>client</strong> chooses a strategy; <strong>states</strong> choose their successors.',
      'A small state machine fits an <code>enum</code> with per-constant methods (illegal actions throw); states that carry data fit sealed records and an exhaustive <code>switch</code>.',
      'Template Method: a <code>final</code> skeleton, abstract steps that must be supplied and hooks that may be. <code>JdbcTemplate</code> is the callback variant.',
      'Command turns a request into an object. Undo needs the command to store what it changed; a new action clears the redo stack.',
      'Chain of Responsibility has two variants: stop when handled (order matters, catch-all last) and everyone gets a look (several handlers may act). <code>FilterChain</code> supports both.',
      'The notes\' logger code always forwards; exact-match levels hide the difference, threshold levels reveal it.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'In the notes\' Strategy example, where does <code>PaymentContext</code> keep the current strategy?',
        choices: ['In a private field, set by the constructor and <code>setStrategy</code>', 'Nowhere: it is passed to <code>makePayment</code> as an argument', 'In a static field shared by all contexts', 'In the <code>PaymentStrategy</code> interface'], answer: 0,
        explain: '<p><code>PaymentContext</code> has <code>private PaymentStrategy strategy</code> plus <code>setStrategy</code>. The notes\' claim that the Context stores nothing is contradicted by their own code and by the GoF structure.</p>' },
      { id: 'q2', type: 'tf', prompt: 'In the State pattern, the concrete states usually decide which state comes next.', answer: true,
        explain: '<p>True. <code>OffState.pressButton</code> sets <code>LowState</code>, and <code>DRAFT.submit()</code> returns <code>IN_REVIEW</code>. That is the key difference from Strategy, where the client chooses.</p>' },
      { id: 'q3', type: 'fill', prompt: 'A new <code>Document</code> (state DRAFT) calls <code>approve()</code>. Which exception class does the enum version throw?',
        answer: 'IllegalStateException', accept: ['java.lang.IllegalStateException'],
        explain: '<p><code>DRAFT</code> does not override <code>approve()</code>, so the default body runs: <code>IllegalStateException: Cannot approve a document in DRAFT</code> (JDK 25). It is the standard exception for "the object is not in the right state for this call".</p>' },
      { id: 'q4', type: 'scenario', stem: '<p>Checkout fees depend on the buyer\'s country, which is known only at run time. Finance adds a new country almost every month, and each rule is a short formula.</p>',
        prompt: 'Which design fits best?',
        choices: ['A <code>Map&lt;String, FeePolicy&gt;</code> of strategies (lambdas or beans), looked up by country', 'A <code>switch</code> on the country inside <code>CheckoutService</code>', 'A subclass of <code>CheckoutService</code> per country (Template Method)', 'A State machine whose states are countries'], answer: 0,
        explain: '<p>Each country is an interchangeable algorithm chosen from outside: Strategy. Adding a country is one new entry, and the checkout code does not change. A switch grows forever; a subclass per country fixes the choice at construction; countries are not states the object moves between.</p>' },
      { id: 'q5', type: 'mcq', prompt: 'Which of these is a Template Method in the classic sense, where you subclass and fill in steps?',
        choices: ['<code>AbstractList</code>', '<code>JdbcTemplate</code>', '<code>Comparator</code>', '<code>Runnable</code>'], answer: 0,
        explain: '<p>You extend <code>AbstractList</code> and supply <code>get(int)</code> and <code>size()</code>; it supplies the rest. <code>JdbcTemplate</code> takes callbacks without subclassing, <code>Comparator</code> is a Strategy, and <code>Runnable</code> is a Command.</p>' },
      { id: 'q6', type: 'tf', prompt: 'You use <code>JdbcTemplate</code> by subclassing it and overriding its steps.', answer: false,
        explain: '<p>False. Spring\'s docs say you implement callback interfaces (<code>PreparedStatementCreator</code>, <code>RowCallbackHandler</code>, <code>RowMapper</code>); <code>JdbcTemplate</code> runs the workflow and calls them. It is a template with callbacks, built by composition.</p>' },
      { id: 'q7', type: 'mcq', prompt: 'The notes\' logger chain (exact-match levels, always forwards) receives a DEBUG message. What happens?',
        choices: ['1 line is printed and all 3 handlers are visited', '1 line is printed and only INFO and DEBUG are visited', '2 lines are printed', '3 lines are printed'], answer: 0,
        explain: '<p>Only DEBUG matches exactly, so one line is written, but the code forwards after every handler, so ERROR is visited too. A stop-on-handle chain would print the same line and visit only two handlers.</p>' },
      { id: 'q8', type: 'mcq', prompt: 'Handlers use a threshold (write if message level ≥ handler level) and stop when handled. The order is INFO → DEBUG → ERROR. What does an ERROR message produce?',
        choices: ['<code>INFO: …</code> only', '<code>ERROR: …</code> only', 'INFO, DEBUG and ERROR lines', 'Nothing'], answer: 0,
        explain: '<p>INFO accepts every level ≥ 1, writes, and stops. The ERROR handler never sees it (JDK 25 printed the error with an INFO prefix). Put the most specific handler first.</p>' },
      { id: 'q9', type: 'fill', prompt: 'Inside <code>Filter.doFilter(req, res, chain)</code>, which method do you call on <code>chain</code> to pass the request on?',
        answer: 'doFilter', accept: ['chain.doFilter', 'doFilter()', 'chain.doFilter(req, res)', 'chain.doFilter(request, response)'],
        explain: '<p><code>chain.doFilter(req, res)</code> invokes the next filter, or the servlet if this was the last filter. Not calling it blocks the request, which is how an authentication filter rejects a call.</p>' },
      { id: 'q10', type: 'scenario', stem: '<p>A <code>SetLevel(target)</code> command\'s <code>undo()</code> always sets the light to 0. A user turns the light on (100), dims it to 40, then presses Undo.</p>',
        prompt: 'What goes wrong, and what is the fix?',
        choices: ['The light goes to 0 instead of 100; store the previous level in <code>execute()</code> and restore it in <code>undo()</code>', 'Nothing; undoing to 0 is correct', 'The redo stack overflows; cap its size', 'Undo must call <code>execute()</code> again'], answer: 0,
        explain: '<p>Undo must return to the state before <em>this</em> command ran, which was 100. A command that changes state has to remember the old value (or a snapshot) when it executes.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'Strategy: intent and Java form?', back: 'A family of interchangeable algorithms chosen by the client. In Java: a functional interface plus lambdas, e.g. <code>Comparator</code>.' },
      { id: 'f2', front: 'State: intent and Java form?', back: 'An object changes behaviour as its internal state changes; states choose their successors. In Java: an enum with per-constant methods, or sealed records + exhaustive switch.' },
      { id: 'f3', front: 'Strategy vs State: the one real difference?', back: 'Who changes the reference. Client → Strategy. The states themselves → State. Both Contexts hold a reference.' },
      { id: 'f4', front: 'Template Method: the parts?', back: 'A <code>final</code> template method fixing the order, abstract steps subclasses must supply, and hooks with defaults they may override.' },
      { id: 'f5', front: 'JDK examples of Template Method?', back: '<code>AbstractList</code> (supply <code>get</code> and <code>size</code>), <code>HttpServlet</code> (<code>service</code> dispatches to <code>doGet</code>/<code>doPost</code>).' },
      { id: 'f6', front: 'Is JdbcTemplate a Template Method?', back: 'A template <em>with callbacks</em>: it runs the JDBC workflow and calls <code>RowMapper</code> etc. that you pass in. No subclassing.' },
      { id: 'f7', front: 'Command: the four roles?', back: 'Command (<code>execute</code>), concrete command, Invoker (triggers it, e.g. a remote), Receiver (does the work, e.g. a light).' },
      { id: 'f8', front: 'How does undo/redo work with commands?', back: 'Each command stores what it changed. Undo pops from the undo stack and pushes to redo; redo does the reverse; a new action clears redo.' },
      { id: 'f9', front: 'Chain of Responsibility: the two variants?', back: 'Stop when handled (GoF; order matters, catch-all last) and everyone gets a look (pipeline; several handlers may act).' },
      { id: 'f10', front: 'What blocks a request in a servlet filter chain?', back: 'Returning from <code>doFilter</code> without calling <code>chain.doFilter(req, res)</code>.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Payment processor template with hooks.</strong> Write an abstract <code>PaymentProcessor</code> whose <code>process</code> method always runs validate → authorize → capture → afterCapture. Make authorize and capture required, validate a default, and afterCapture an optional hook. Then write <code>CardProcessor</code> (emails a receipt) and <code>UpiProcessor</code> (no extra step). What stops a subclass from skipping validation?</p>',
        hint: '<p>Which modifier stops a method from being overridden? Which steps should be <code>abstract</code>, and which should be <code>protected</code> with a body?</p>',
        solution: '<p>See the <em>Template Method</em> section: <code>public final String process(Payment p)</code> calls <code>validate</code> (protected, with a body that rejects amounts ≤ 0), <code>authorize</code> and <code>capture</code> (protected abstract), and <code>afterCapture</code> (protected, empty body). <code>CardProcessor</code> overrides the hook; <code>UpiProcessor</code> does not.</p><p>Making <code>process</code> <code>final</code> stops a subclass from skipping validation: on JDK 25 the override fails with "overridden method is final". (A subclass can still override <code>validate</code>; if that must never happen, make it <code>private</code> or <code>final</code> too.) Run on JDK 25: P1 by card prints validate, authorize 2500, capture with AUTH-C1, email receipt; P3 with amount 0 fails with "amount must be positive: 0".</p>' },
      { id: 'e2',
        prompt: '<p><strong>Remote control with undo.</strong> Using the <code>SetLevel</code> command and <code>Remote</code> from the lesson, start with the light at 0 and run: press On (100), press Dim(30), undo, press Dim(60), undo, undo, redo. What is the light level at the end, and what is on each stack?</p>',
        hint: '<p>A new press clears the redo stack. Track both stacks after every step.</p>',
        solution: '<p>Run on JDK 25:</p><pre><code class="language-bash">On      -&gt; level=100 undo=[On] redo=[]\nDim(30) -&gt; level=30 undo=[Dim(30), On] redo=[]\nundo    -&gt; level=100 undo=[On] redo=[Dim(30)]\nDim(60) -&gt; level=60 undo=[Dim(60), On] redo=[]\nundo    -&gt; level=100 undo=[On] redo=[Dim(60)]\nundo    -&gt; level=0 undo=[] redo=[On, Dim(60)]\nredo    -&gt; level=100 undo=[On] redo=[Dim(60)]</code></pre><p>The final level is <strong>100</strong>, with <code>On</code> on the undo stack and <code>Dim(60)</code> on the redo stack. <code>Dim(30)</code> was lost when <code>Dim(60)</code> was pressed.</p>' },
      { id: 'e3',
        prompt: '<p><strong>Fix the notes\' logger.</strong> Rewrite the logger chain so that (a) it really stops when a handler accepts the message, (b) it uses an <code>enum</code> instead of <code>int</code> levels, and (c) a FILE handler takes DEBUG and above while a console handler catches everything else. In what order must the handlers be linked?</p>',
        solution: '<p>See the fix in the code comparison above. Order: ErrorHandler → FileHandler → ConsoleHandler, most specific first and the catch-all last. With the console handler first, it would accept every message and stop, so FILE and ERROR would never write (the same trap the stepper shows). JDK 25 output: <code>CONSOLE: user signed in</code>, <code>FILE: cache miss</code>, <code>ERROR (pager + file): payment failed</code>.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Design_Patterns_29Dec25.pdf', pages: '24–31, 35–37', note: 'Strategy, State, Chain of Responsibility, Command; corrected (Q19–Q22); sample data replaced' },
      { kind: 'web', title: 'Filter (Jakarta Servlet 6.1 API)', publisher: 'Eclipse Foundation', url: 'https://jakarta.ee/specifications/servlet/6.1/apidocs/jakarta.servlet/jakarta/servlet/Filter.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'FilterChain (Jakarta Servlet 6.1 API)', publisher: 'Eclipse Foundation', url: 'https://jakarta.ee/specifications/servlet/6.1/apidocs/jakarta.servlet/jakarta/servlet/FilterChain.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'HttpServlet (Jakarta Servlet 6.1 API)', publisher: 'Eclipse Foundation', url: 'https://jakarta.ee/specifications/servlet/6.1/apidocs/jakarta.servlet/jakarta/servlet/http/HttpServlet.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'AbstractList (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/AbstractList.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Runnable (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Runnable.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Using the JDBC Core Classes to Control Basic JDBC Processing and Error Handling', publisher: 'Spring Framework reference', url: 'https://docs.spring.io/spring-framework/reference/data-access/jdbc/core.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Java Language Specification SE 25, §14.11.1.1 Exhaustive Switch Blocks', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-14.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'Pattern Matching with switch (Java 25 language guide)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/language/pattern-matching-switch.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'InversionOfControl', publisher: 'Martin Fowler', url: 'https://martinfowler.com/bliki/InversionOfControl.html', retrieved: '2026-12-08' },
      { kind: 'web', title: 'State (pattern page: states know each other and trigger transitions)', publisher: 'refactoring.guru', url: 'https://refactoring.guru/design-patterns/state', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Design Patterns, course notes ENGI 9874 (GoF intents for Strategy, Command)', publisher: 'D. Peters, Memorial University', url: 'https://www.engr.mun.ca/~dpeters/9874/Notes/patterns.pdf', retrieved: '2026-12-02' },
      { kind: 'note', title: 'Verified by running', note: 'Every output, exception message and compiler error (strategy fees, document workflow, template processors, AbstractList Range, final override error, command stacks, all chain variants, fixed logger, AuthFilter compile against jakarta.servlet-api 6.0.0) was produced on Eclipse Temurin 25.0.5.1 on 2026-12-08.' }
    ]
  });
})();
