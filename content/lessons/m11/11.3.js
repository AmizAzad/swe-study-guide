/* Lesson 11.3 — CAP, PACELC & consistency models.
   Facts: Gilbert & Lynch 2002 (the proof), Brewer 2000 keynote slides and Brewer 2012 "CAP Twelve Years Later",
   Abadi 2012 (PACELC), Kleppmann 2015 CAP critique and Cambridge lecture notes, Jepsen consistency-model pages,
   Cassandra 5.0 and MongoDB 9.0 docs, Google Cloud Spanner TrueTime page. Papers were read as extracted text
   (phase-2 research, 2026-12-02); MongoDB pages fetched 2026-12-10. No program output is taught here; the
   quorum arithmetic is checked in the lesson text. */
(function () {
  /* Builds one stepper frame: three replicas, A and B on one side, C on the other. */
  function capSvg(o) {
    var box = function (id, x, y, val, status, tone) {
      var stroke = tone === 'bad' ? 'var(--danger)' : tone === 'good' ? 'var(--success)' : 'currentColor';
      return '<g><rect x="' + x + '" y="' + y + '" width="170" height="64" rx="8" style="fill:var(--surface);stroke:' + stroke + ';stroke-width:' + (tone ? 3 : 1.5) + '"/>' +
        '<text x="' + (x + 12) + '" y="' + (y + 22) + '" font-size="14" font-weight="700" fill="currentColor">Replica ' + id + '</text>' +
        '<text x="' + (x + 12) + '" y="' + (y + 42) + '" font-size="14" fill="currentColor">city: ' + val + '</text>' +
        (status ? '<text x="' + (x + 12) + '" y="' + (y + 58) + '" font-size="11" fill="currentColor">' + status + '</text>' : '') + '</g>';
    };
    var link = function (x1, y1, x2, y2, cut) {
      return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="currentColor" stroke-width="2"' + (cut ? ' stroke-dasharray="6 6" opacity=".5"' : '') + '/>';
    };
    var s = o.status || {}, t = o.tone || {};
    return '<svg viewBox="0 0 600 250" role="img" style="width:100%;max-width:600px;height:auto"><title>' + o.title + '</title>' +
      link(145, 94, 145, 140, false) + link(210, 72, 400, 125, o.cut) + link(210, 172, 400, 140, o.cut) +
      (o.cut ? '<text x="300" y="120" font-size="13" text-anchor="middle" fill="currentColor">✂ link cut</text>' : '') +
      box('A', 60, 30, o.A, s.A, t.A) + box('B', 60, 140, o.B, s.B, t.B) + box('C', 400, 100, o.C, s.C, t.C) +
      '<text x="300" y="232" font-size="13" text-anchor="middle" fill="currentColor">' + (o.foot || '') + '</text></svg>';
  }

  LP.registerLesson({
    id: '11.3',
    title: 'CAP, PACELC & consistency models',
    objectives: [
      'State the CAP theorem precisely, using Gilbert and Lynch\'s definitions of consistency, availability and partitions.',
      'Explain why Brewer himself called "pick 2 of 3" misleading in 2012.',
      'Use PACELC to discuss the latency-versus-consistency trade-off that exists even when the network is healthy.',
      'Order the common consistency models from linearizable down to eventual, and say which ones can stay available during a partition.',
      'Keep CAP\'s C (one up-to-date copy) apart from ACID\'s C (constraints hold).'
    ],
    sections: [
      {
        id: 'why',
        title: 'The question every replicated system must answer',
        html: `
<p>Keep copies of the same data on several machines (lesson 11.1) and you gain durability and read capacity. You also inherit a question:
<em>if the machines can't talk to each other, what should a machine do when a client asks it to write?</em>
It can accept the write and risk disagreeing with the others, or refuse until it can coordinate. Both answers are reasonable; neither is free.</p>
<p>A <dfn data-g="network-partition">network partition</dfn> is exactly that situation: messages between some nodes are lost or delayed indefinitely, while each side keeps running and keeps receiving client requests.
It isn't rare in practice: a switch fails, a firewall rule changes, a long garbage-collection pause makes a node look dead (lesson 5.4), or a cross-region link degrades.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>CAP is a statement about what a system can promise <em>during</em> a partition. PACELC adds the everyday half: even when nothing is broken, stronger consistency costs latency, because replicas must talk before answering.</p></aside>`
      },
      {
        id: 'cap',
        title: 'CAP, stated the way it was proved',
        html: `
<p>Eric Brewer presented CAP as a conjecture in a July 2000 keynote. Seth Gilbert and Nancy Lynch proved a formal version in 2002. Their definitions are narrower than the everyday words, and the details matter:</p>
<ul>
<li><strong>Consistency</strong> means <em>atomic</em>, or <dfn data-g="linearizability">linearizable</dfn>, consistency. Every operation appears to take effect at one instant between its start and its end, so the whole system behaves like a single copy. A read that starts after a write finished must see that write (or a later one).</li>
<li><strong>Availability</strong> means every request received by a non-failing node must result in a response. "Sorry, try later" does not count as being available.</li>
<li><strong>Partition tolerance</strong> means the guarantees must hold even when the network loses arbitrary messages between nodes.</li>
</ul>
<p>The theorem: in an asynchronous network where messages can be lost, no system can guarantee both atomic consistency and availability in every execution.
The proof is short. Split the nodes into two groups that can't communicate. A write goes to one side and a read to the other. If the read must answer (availability), it can't know about the write, so it may return an old value (not consistent).</p>
<p>Notice what the theorem does <em>not</em> say. With no message loss, Gilbert and Lynch point out that consistency and availability together are clearly possible.</p>
<div class="callout"><span class="callout-title">Worked example: one customer address, three replicas</span>
<p>Three replicas hold <code>{"city": "New Delhi"}</code> (the address JSON from the notes, p. 6). The link between {A, B} and C breaks. Client 1, talking to A, sets the city to "Pune". Client 2, talking to C, sets it to "Mumbai" a moment later.</p>
<ul>
<li><strong>CP choice:</strong> A and B form a majority, so A accepts "Pune" once B has it. C can't reach a majority, so it <em>rejects</em> "Mumbai" with an error. The system stays consistent, but C is not available.</li>
<li><strong>AP choice:</strong> both sides accept their write. Reads on A and B return "Pune"; reads on C return "Mumbai". When the link heals, a <dfn data-g="last-write-wins">last-write-wins</dfn> rule keeps "Mumbai" (the later timestamp) and silently discards "Pune". Client 1 was told its write succeeded.</li>
</ul>
<p>Step through both outcomes below.</p></div>`,
        widget: {
          type: 'stepper',
          title: 'Partition lab: CP and AP on the same failure',
          steps: [
            { title: '1. Healthy cluster', html: capSvg({ title: 'Three connected replicas all holding New Delhi', A: 'New Delhi', B: 'New Delhi', C: 'New Delhi', foot: 'All links up: every replica agrees.' }),
              caption: 'Three replicas of the same address, all in sync. Writes are copied to every replica before (or after) the client is told "OK", depending on the system.' },
            { title: '2. The link to C is cut', html: capSvg({ title: 'Link between A, B and replica C is cut', A: 'New Delhi', B: 'New Delhi', C: 'New Delhi', cut: true, foot: 'Client 1 writes Pune at A; client 2 writes Mumbai at C.' }),
              caption: 'A network partition: A and B can still talk to each other, but neither can reach C. Every node is running and every node is receiving requests. Now two clients write different cities.' },
            { title: '3a. CP: the minority side refuses', html: capSvg({ title: 'CP mode: A and B accept Pune, C rejects Mumbai', A: 'Pune', B: 'Pune', C: 'New Delhi', cut: true, status: { A: 'write OK (majority)', B: 'write OK', C: 'ERROR: no majority' }, tone: { A: 'good', B: 'good', C: 'bad' }, foot: 'Consistent, but C is not available.' }),
              caption: 'A CP system only accepts a write that a majority of replicas acknowledge. A and B are two of three, so "Pune" commits. C is alone and returns an error to client 2. Every successful read still sees one history, but C has stopped being available.' },
            { title: '3b. AP: both sides accept', html: capSvg({ title: 'AP mode: A and B hold Pune, C holds Mumbai', A: 'Pune', B: 'Pune', C: 'Mumbai', cut: true, status: { A: 'write OK', B: 'write OK', C: 'write OK' }, tone: { C: 'bad' }, foot: 'Available, but replicas disagree.' }),
              caption: 'An AP system lets each side accept writes locally. Both clients get "OK". A reader on A sees "Pune" and a reader on C sees "Mumbai" at the same moment, which is not linearizable.' },
            { title: '4a. Heal (AP, last-write-wins)', html: capSvg({ title: 'After healing, all replicas hold Mumbai; Pune was lost', A: 'Mumbai', B: 'Mumbai', C: 'Mumbai', status: { A: 'Pune discarded', B: 'Pune discarded' }, tone: { A: 'bad', B: 'bad' }, foot: 'Converged, but an acknowledged write vanished.' }),
              caption: 'When the link returns, the replicas must reconcile. With last-write-wins, the newer timestamp ("Mumbai") overwrites "Pune" everywhere. The system is eventually consistent, but client 1\'s acknowledged write is gone. If clocks are skewed, the "later" write may not even be the real later one.' },
            { title: '4b. Heal (CP)', html: capSvg({ title: 'After healing, C catches up to Pune', A: 'Pune', B: 'Pune', C: 'Pune', status: { C: 'caught up' }, tone: { C: 'good' }, foot: 'Nothing to reconcile: only one write ever committed.' }),
              caption: 'In the CP version only "Pune" ever committed, so C just copies it. Client 2 got an error and can retry. Nothing acknowledged was lost.' },
            { title: '5. No partition: the latency bill', html: capSvg({ title: 'Healthy cluster where a consistent write waits for a remote replica', A: 'Pune', B: 'Pune', C: 'Pune', status: { A: 'waits for an ack', C: 'remote region' }, foot: 'Consistent write = local work + at least one round trip.' }),
              caption: 'With the network healthy, a strongly consistent write still has to wait for other replicas to acknowledge it. If C is in another region and a round trip takes, say, 80 ms (an illustrative figure), every such write pays it. A system that answers after the local write is faster and weaker. That is PACELC\'s "else" branch.' }
          ]
        }
      },
      {
        id: 'brewer-2012',
        title: 'Twelve years later: why "pick 2 of 3" misleads',
        html: `
<p>Brewer's 2000 slides did say "you can have at most two of these properties". In 2012 he wrote that the "2 of 3" formulation "was always misleading", for three reasons:</p>
<ol>
<li><strong>Partitions are not optional.</strong> In a distributed system you don't choose whether the network fails. You only choose what to do when it does. So the real choice is C or A <em>during a partition</em>.</li>
<li><strong>The choice is not global or permanent.</strong> A system can make different choices for different operations and data, and it makes them only while partitioned. The rest of the time it can offer both.</li>
<li><strong>The properties are not binary in practice.</strong> Availability ranges from 0 to 100%, consistency has many levels, and even "partition" is a judgement call. A node decides there is a partition when a reply takes longer than its timeout, so latency and partitions are the same problem seen from different angles.</li>
</ol>
<p>He also describes partition handling as a lifecycle: <em>detect</em> the partition, enter an explicit <em>partition mode</em> that limits some operations, then run <em>recovery</em> to merge the two sides and fix any invariants that broke.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: the 2000 "pick two" framing</span>
<p>The notes (Database p. 6, Q1) teach "you can only achieve two out of these three properties". That is Brewer's original 2000 phrasing, and he revised it himself in 2012.
"CA" only makes sense for a system that is not distributed or that assumes partitions never happen. Brewer reads it as "partitions are rare enough to ignore", for example a single-site database. For a database spread over a network, "CA" is not a meaningful label.</p></aside>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes from the notes (Database pp. 5–7)</span><ul>
<li><strong>"The limitation of CAP is that partitions are rare, so achieving C and A violates the theorem" (Q2).</strong> Wrong. CAP says nothing about periods without partitions; having both then is allowed by the proof. CAP's real limitations: it only covers one consistency model (linearizability) and one failure type, its availability has no time limit, and it ignores latency. PACELC and Kleppmann's critique (below) address these.</li>
<li><strong>"Consistency can't be instantaneous, so make propagation fast enough."</strong> That describes replication lag and eventual consistency, a different and weaker model. Linearizability is implementable; it costs availability during partitions and latency otherwise.</li>
<li><strong>"Available means a response even if the operation was unsuccessful."</strong> An error reply does not make a node available in the CAP sense; the response must be a real answer.</li>
<li><strong>"A NoSQL database is either CP or AP."</strong> Many let you choose per operation (Cassandra consistency levels, MongoDB read and write concerns), so the same cluster behaves differently for different calls.</li>
<li><strong>Treating CAP's C as ACID's C.</strong> See the next section.</li>
</ul></aside>`
      },
      {
        id: 'pacelc',
        title: 'PACELC: the trade-off you pay every day',
        html: `
<p>Daniel Abadi (2012) pointed out that partitions are rare, but replication is constant, and so is its cost. He proposed <dfn data-g="pacelc">PACELC</dfn>:
<strong>if</strong> there is a <strong>P</strong>artition, choose between <strong>A</strong>vailability and <strong>C</strong>onsistency; <strong>e</strong>lse (<strong>E</strong>), choose between <strong>L</strong>atency and <strong>C</strong>onsistency.
The "else" trade-off exists as soon as data is replicated: either a write waits for other replicas (consistent, slower), or it returns early (faster, replicas may briefly disagree).</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Class</th><th scope="col">Examples in Abadi's 2012 paper (default settings then)</th><th scope="col">What it means</th></tr></thead><tbody>
<tr><td>PA/EL</td><td>Dynamo, Cassandra, Riak</td><td>Stay available in a partition; return fast normally</td></tr>
<tr><td>PC/EC</td><td>VoltDB/H-Store, Megastore, BigTable/HBase</td><td>Refuse rather than diverge; pay latency for consistency</td></tr>
<tr><td>PA/EC</td><td>MongoDB (as of 2012)</td><td>Consistent normally, available in a partition</td></tr>
<tr><td>PC/EL</td><td>Yahoo PNUTS</td><td>Low latency normally, gives up availability in a partition</td></tr>
</tbody></table></div>
<p>Treat the table as a snapshot of 2012 defaults, not current product facts. Many systems now let each request pick: Cassandra's <code>ONE</code>, <code>QUORUM</code> or <code>ALL</code>, MongoDB's <code>w: "majority"</code> and read concern <code>"majority"</code>.
In MongoDB 9.0 docs, <code>w: "majority"</code> waits until a majority of data-bearing voting members have durably written the change, and it is the default in most deployments.</p>
<p><strong>Quorums are not linearizability.</strong> In Dynamo-style stores with N replicas, choosing R + W &gt; N means every read set overlaps every write set (N = 3, R = 2, W = 2 overlap in at least one replica; R = 1, W = 1 need not overlap at all).
Overlap makes stale reads less likely, but Abadi notes these systems still don't reach full Gilbert–Lynch consistency, and Kleppmann's lecture notes give a counter-example: with concurrent reads and a write still in flight, one reader can see the new value and a later reader the old one.</p>`
      },
      {
        id: 'models',
        title: 'Consistency models, from strongest to weakest',
        html: `
<p>"Consistent" is not one thing. Jepsen keeps a map of models; here are the ones backend engineers meet most, from strongest to weakest. A stronger model allows fewer surprising histories.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Model</th><th scope="col">Promise in plain words</th><th scope="col">Available during a partition?</th></tr></thead><tbody>
<tr><td>Strict serializable</td><td>Transactions behave as if run one at a time, in an order that matches real time (serializable + linearizable)</td><td>No</td></tr>
<tr><td>Linearizable</td><td>Single operations take effect at one instant between start and end; the system looks like one copy</td><td>No</td></tr>
<tr><td>Sequential</td><td>Everyone sees operations in one total order that respects each client's own order, but not necessarily real time</td><td>No</td></tr>
<tr><td>Causal</td><td>Operations that are causally related (a reply after the message it answers) are seen in that order everywhere; unrelated ones may differ</td><td>Yes, if each client sticks to the same replica ("sticky available")</td></tr>
<tr><td>Read-your-writes</td><td>A client always sees its own earlier writes</td><td>Sticky available</td></tr>
<tr><td>Monotonic reads / writes</td><td>A client never sees time go backwards; its writes apply in order</td><td>Yes (totally available)</td></tr>
<tr><td>Eventual</td><td>If writes stop, replicas eventually converge. Nothing about what you read meanwhile</td><td>Yes</td></tr>
</tbody></table></div>
<p>Serializable (lesson 10.6) sits beside this ladder rather than on it. It is about transactions over many objects and does not require real-time order; linearizable is about single objects and does. Strict serializable is both.</p>
<p><strong>Two Cs, two meanings.</strong> ACID's consistency means a transaction moves the database from one state that satisfies its constraints and invariants to another (lesson 10.5). CAP's consistency means all replicas act as one up-to-date copy.
Brewer calls CAP's C single-copy consistency and says it is narrower than ACID's. A single-node database can be perfectly ACID with no replicas at all, and a linearizable key-value store can still let you violate a business invariant.</p>
<details class="deeper"><summary>🔬 Go deeper: Kleppmann's critique, Spanner and BASE</summary><div>
<p><strong>A critique of CAP (Kleppmann, 2015).</strong> The definitions are ambiguous in practice. Availability in the proof has no deadline, so a response after an hour still counts. "P" is an assumption about the network, not a property you pick. Many real systems are neither CP nor AP under the formal definitions.
He suggests describing systems by how their operations' latency depends on network delay instead.</p>
<p><strong>Spanner.</strong> Google's Spanner offers <em>external consistency</em>, which Google describes as stricter than serializability: the commit order matches the order clients observed. It uses TrueTime, a clock API with bounded uncertainty, and waits out that uncertainty at commit. In CAP terms it chooses C during partitions and pays latency every day.</p>
<p><strong>BASE.</strong> Brewer's 2000 slides contrast ACID with BASE ("basically available, soft state, eventual consistency") as two ends of a spectrum. It is a design attitude, not a precise model.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Is PostgreSQL CP or AP?" A single PostgreSQL node isn't distributed, so CAP doesn't apply. With asynchronous replicas, reads from a replica can be stale, and a failover can lose acknowledged writes (lesson 11.1). That is a latency-over-consistency choice (EL) for those reads. Answer with the configuration, not a letter.</li>
<li>"Classify Cassandra at QUORUM." During a partition, a side that can't reach a quorum of replicas returns errors, so it gives up availability for those operations. Normally it pays the latency of the slowest replica in the quorum. Then say why it is still not linearizable: quorum overlap alone isn't enough.</li>
<li>Senior: "Design a shopping cart." Carts tolerate merging (union of items), so AP with a merge rule fits. Payments do not, so they need a single authority or consensus. Pick per operation, as Brewer suggests.</li></ul></aside>`
      }
    ],
    takeaways: [
      'CAP (Gilbert & Lynch): with message loss, no system guarantees both linearizable consistency and availability (a real answer from every non-failing node).',
      'The choice between C and A only arises during a partition; with no partition, both are possible. "Pick 2 of 3" is Brewer\'s 2000 framing, which he called misleading in 2012.',
      'PACELC: else, without a partition, you trade latency for consistency on every replicated write.',
      'Strongest to weakest: strict serializable, linearizable, sequential, causal, read-your-writes, monotonic, eventual. Only causal and weaker can stay (sticky) available in a partition.',
      'Quorum overlap (R + W &gt; N) reduces stale reads but is not linearizability by itself.',
      'CAP\'s C (one up-to-date copy) is not ACID\'s C (constraints hold).'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'In Gilbert and Lynch\'s proof, what does "consistency" mean?',
        choices: ['Linearizable (atomic) consistency: the system behaves like one copy', 'All integrity constraints hold after each transaction', 'Replicas converge if writes stop', 'Each client sees its own writes'], answer: 0,
        explain: '<p>CAP\'s C is atomic, also called linearizable, consistency. Constraint-preservation is ACID\'s C, convergence is eventual consistency, and seeing your own writes is read-your-writes.</p>' },
      { id: 'q2', type: 'tf', prompt: 'When there is no network partition, a system that is both consistent and available violates the CAP theorem.', answer: false,
        explain: '<p>False, and this is the notes\' Q2 answer. The impossibility only covers executions where messages are lost. Gilbert and Lynch note that without loss, both are clearly possible, and Brewer 2012 says the same.</p>' },
      { id: 'q3', type: 'scenario', stem: '<p>Replicas A and B are cut off from replica C. A user on C\'s side tries to update their address. The system returns "503: try again later" and keeps every replica consistent.</p>',
        prompt: 'How does CAP describe C\'s behaviour?',
        choices: ['It chose consistency over availability for that request', 'It is available, because it sent a response', 'It is partition-intolerant', 'It is a CA system'], answer: 0,
        explain: '<p>An error is not a useful response, so C is not available in the CAP sense; it preserved consistency instead. Every distributed system must tolerate partitions, and "CA" is not meaningful for one.</p>' },
      { id: 'q4', type: 'fill', prompt: 'Complete the acronym: if Partition, choose A or C; Else, choose ______ or Consistency.',
        answer: 'Latency', accept: ['latency', 'L'],
        explain: '<p>PACELC: in normal operation the trade-off is between latency (answer without waiting for other replicas) and consistency (wait for them).</p>' },
      { id: 'q5', type: 'mcq', prompt: 'Which model is the strongest one that can still be available (sticky available) during a partition, according to Jepsen?',
        choices: ['Causal', 'Sequential', 'Linearizable', 'Strict serializable'], answer: 0,
        explain: '<p>Linearizable, sequential and the serializable family cannot be totally available. Causal consistency can be sticky available: a client that keeps talking to the same replica keeps getting answers.</p>' },
      { id: 'q6', type: 'scenario', stem: '<p>An AP store uses last-write-wins. During a partition, a shopper adds a laptop to their cart on one side and, a second later, a mouse on the other side. After the partition heals the cart shows only the mouse.</p>',
        prompt: 'What happened, and what would have kept both items?',
        choices: ['LWW kept the later cart value and discarded the other acknowledged write; merge carts (e.g. a set union) instead', 'The partition corrupted the data; add checksums', 'The store is CP and rejected the laptop; switch to AP', 'Clocks were perfectly synchronized, so this cannot happen'], answer: 0,
        explain: '<p>Both sides accepted a write, and reconciliation picked one whole value by timestamp. Data types with a merge rule, such as a union of cart items, keep both. LWW also depends on clocks, which can be skewed.</p>' },
      { id: 'q7', type: 'tf', prompt: 'With N = 3 replicas, writing to W = 2 and reading from R = 2 replicas makes every read linearizable.', answer: false,
        explain: '<p>False. R + W &gt; N guarantees that read and write sets overlap, but concurrent reads during a write in progress can still return new then old values. Abadi and Kleppmann both note that quorums alone don\'t give linearizability.</p>' },
      { id: 'q8', type: 'mcq', prompt: 'Which statement about CAP\'s C and ACID\'s C is accurate?',
        choices: ['CAP\'s C is about replicas acting as one up-to-date copy; ACID\'s C is about constraints and invariants holding', 'They are the same property described twice', 'ACID\'s C is stronger and implies CAP\'s C', 'CAP\'s C only applies to SQL databases'], answer: 0,
        explain: '<p>Brewer 2012 calls CAP\'s C single-copy consistency and says it is narrower than ACID\'s. A single-node ACID database has no replicas to agree; a linearizable store can still break business rules.</p>' },
      { id: 'q9', type: 'mcq', prompt: 'In Abadi\'s 2012 classification, default Cassandra, Dynamo and Riak are:',
        choices: ['PA/EL', 'PC/EC', 'PA/EC', 'PC/EL'], answer: 0,
        explain: '<p>They favour availability during partitions and low latency otherwise. Abadi also notes they are tunable, and these were the defaults of the time.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'CAP theorem, precisely?', back: 'In an asynchronous network that can lose messages, no system can guarantee both linearizable reads/writes and a (non-error) response from every non-failing node.' },
      { id: 'f2', front: 'Brewer 2000 vs 2012?', back: '2000: "at most two of three". 2012: "2 of 3 was always misleading". You choose C or A only during a partition, possibly per operation.' },
      { id: 'f3', front: 'PACELC?', back: 'If Partition: Availability vs Consistency. Else: Latency vs Consistency (Abadi 2012).' },
      { id: 'f4', front: 'Linearizable?', back: 'Each operation appears to happen at one instant between its call and return; the system acts like one copy in real-time order.' },
      { id: 'f5', front: 'Sequential vs linearizable?', back: 'Both have one total order; sequential does not need that order to respect real time.' },
      { id: 'f6', front: 'Causal consistency?', back: 'Causally related operations are seen in the same order by everyone; concurrent ones may differ. Sticky available.' },
      { id: 'f7', front: 'Eventual consistency?', back: 'If writes stop, replicas converge. No promise about what a read returns meanwhile.' },
      { id: 'f8', front: 'Quorum rule and its limit?', back: 'R + W &gt; N makes read and write sets overlap. It is still not linearizable on its own.' },
      { id: 'f9', front: 'CAP C vs ACID C?', back: 'CAP: replicas act as one up-to-date copy. ACID: constraints and invariants hold after each transaction.' },
      { id: 'f10', front: 'What does last-write-wins lose?', back: 'Concurrent acknowledged writes: only the one with the later timestamp survives, and clock skew can pick the "wrong" one.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Classify five systems.</strong> For each, say what happens to a write on the minority side of a partition and what a normal write waits for: (1) a single PostgreSQL node; (2) PostgreSQL primary with asynchronous replicas, reads sent to replicas; (3) Cassandra, RF = 3, writes and reads at QUORUM; (4) Cassandra at ONE; (5) MongoDB with <code>w: "majority"</code> and read concern <code>"majority"</code>.</p>',
        hint: '<p>Ask two questions: who must acknowledge a write, and what can a node that is cut off still do?</p>',
        solution: '<ol><li>Not distributed, so CAP doesn\'t apply. If clients can\'t reach it, it is simply down.</li>'
          + '<li>Writes go to the primary only. A replica cut off from it keeps serving stale reads. Normal writes don\'t wait for replicas, so replica reads trade consistency for latency (EL), and a failover can lose recent writes (lesson 11.1).</li>'
          + '<li>A side without 2 of 3 replicas returns errors (it gives up A for those operations). Normal operations wait for the second-fastest replica (EC-like), but the result is still not linearizable.</li>'
          + '<li>Any single replica answers: available during partitions and fast normally (PA/EL), with stale reads possible.</li>'
          + '<li>Writes wait for a majority to write durably. A minority side can\'t confirm majority writes, so it gives up availability for them (PC). Normal writes pay replication latency (EC). These answers are reasoning from the documented settings, not measurements.</li></ol>' },
      { id: 'e2',
        prompt: '<p><strong>Rewrite the notes\' answer.</strong> Write a three-sentence answer to "What is the limitation of the CAP theorem?" that would satisfy a senior interviewer.</p>',
        solution: '<p>CAP only speaks about one consistency model (linearizability) and one kind of failure (lost messages); it says nothing about the many weaker models systems actually offer. Its availability has no time limit and it ignores latency, which matters even without partitions; PACELC adds that trade-off.'
          + ' And its binary framing hides that real systems choose per operation and only during partitions, as Brewer himself wrote in 2012.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Database_29Dec25.pdf', pages: '5–7', note: 'CAP section; "pick two", Q2 limitation answer, availability and consistency definitions corrected' },
      { kind: 'web', title: 'Gilbert & Lynch, Brewer\'s Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services (SIGACT News 2002)', publisher: 'Author copy, NUS', url: 'https://www.comp.nus.edu.sg/~gilbert/pubs/BrewersConjecture-SigAct.pdf', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Brewer, Towards Robust Distributed Systems (PODC keynote, 19 July 2000)', publisher: 'UC Berkeley', url: 'https://people.eecs.berkeley.edu/~brewer/cs262b-2004/PODC-keynote.pdf', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Brewer, CAP Twelve Years Later: How the "Rules" Have Changed (2012)', publisher: 'InfoQ (republished from IEEE Computer)', url: 'https://www.infoq.com/articles/cap-twelve-years-later-how-the-rules-have-changed/', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Abadi, Consistency Tradeoffs in Modern Distributed Database System Design (IEEE Computer, 2012)', publisher: 'Author copy, UMD', url: 'https://cs.umd.edu/~abadi/papers/abadi-pacelc.pdf', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Kleppmann, A Critique of the CAP Theorem (2015)', publisher: 'arXiv', url: 'https://arxiv.org/abs/1509.05393', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Kleppmann, Distributed Systems lecture notes (quorums, linearizability)', publisher: 'University of Cambridge', url: 'https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Consistency Models', publisher: 'Jepsen', url: 'https://jepsen.io/consistency/models', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Linearizability', publisher: 'Jepsen', url: 'https://jepsen.io/consistency/models/linearizable', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Causal Consistency', publisher: 'Jepsen', url: 'https://jepsen.io/consistency/models/causal', retrieved: '2026-12-02' },
      { kind: 'web', title: 'Apache Cassandra 5.0: Dynamo (consistency levels)', publisher: 'Apache Software Foundation', url: 'https://cassandra.apache.org/doc/5.0/cassandra/architecture/dynamo.html', retrieved: '2026-12-10' },
      { kind: 'web', title: 'MongoDB Manual 9.0: Write Concern', publisher: 'MongoDB', url: 'https://www.mongodb.com/docs/manual/reference/write-concern/', retrieved: '2026-12-10' },
      { kind: 'web', title: 'MongoDB Manual 9.0: Read Concern "majority"', publisher: 'MongoDB', url: 'https://www.mongodb.com/docs/manual/reference/read-concern-majority/', retrieved: '2026-12-10' },
      { kind: 'web', title: 'Spanner: TrueTime and external consistency', publisher: 'Google Cloud', url: 'https://docs.cloud.google.com/spanner/docs/true-time-external-consistency', retrieved: '2026-12-02' },
      { kind: 'note', title: 'Verification', note: 'This lesson teaches no program output. The partition-lab frames illustrate the documented CP and AP behaviours; the 80 ms round trip is an illustrative figure, not a measurement. Quorum arithmetic (R + W > N) checked by hand. System classifications in exercise 1 are reasoning from documented settings, not runs.' }
    ]
  });
})();
