# Phase 2 research: Apache Kafka and asynchronous messaging

Inputs: `phase1/Kafka.md` (Apache_Kafka_29Dec25.pdf, 4 pages) and `phase1/Java.md` §p67–68 (async microservice communication). The PDF text was re-read from the Phase 1 text extraction.
Audience: mid-level and senior Java backend engineers. Teach current behaviour (Kafka 4.x) and label everything older as **legacy**.
Retrieval dates: everything was fetched on **2026-12-02**, except [61], fetched on **2026-12-03** after a usage-limit stop.
Evidence tags: FACT = backed by a cited source; OBS = what I saw in source code or docs I downloaded; ASSUME / HYPO = not verified online (always flagged); REC = recommendation for the page.

---

## A. Time-sensitive facts

| Fact | Current value (as of 2026-12-02) | Source # | Retrieved |
|---|---|---|---|
| Latest Apache Kafka release | **4.4.0**, released 22 Oct 2026 | 1, 4 | 2026-12-02 |
| Supported Kafka release lines | 4.4.0, 4.3.2 (23 Oct 2026), 4.2.2 (29 Sep 2026). Everything else is archived. | 1 | 2026-12-02 |
| Kafka 4.0.0 release date | 18 Mar 2025. The first major release that runs entirely without ZooKeeper. | 1, 3 | 2026-12-02 |
| Kafka 4.1.0 / 4.2.0 / 4.3.0 dates | 2 Sep 2025 (announced 4 Sep) / 17 Feb 2026 / 22 May 2026 | 1, 2 | 2026-12-02 |
| ZooKeeper mode | **Removed in 4.0.** Only KRaft is supported, and ZK clusters must migrate before upgrading to 4.x. | 3, 9 | 2026-12-02 |
| Last release with ZooKeeper / migration bridge | **3.9** (3.9.0 on 6 Nov 2024; the last patch is 3.9.2, 21 Feb 2026). 3.9 is the bridge to 4.0. | 1, 8, 12 | 2026-12-02 |
| KRaft timeline (KIP-500 family) | 2.8 (19 Apr 2021): early access → 3.3 (Oct 2022): production-ready for new clusters (KIP-833) → 3.5 (15 Jun 2023): ZK deprecated, migration early access → 3.6 (10 Oct 2023): ZK→KRaft migration production-ready → 3.9: dynamic controller quorum (KIP-853) and last ZK release → 4.0: ZK removed → 4.1: static-to-dynamic quorum upgrade | 1, 8, 10, 11, 12, 22 | 2026-12-02 |
| Controller quorum sizing | Typically 3 or 5 controllers. Tolerating N failures needs 2N+1. Combined broker+controller mode is not recommended for critical deployments. | 8 | 2026-12-02 |
| `broker.id` | Deprecated in 4.4 (KIP-1232). KRaft uses `node.id`. | 4 | 2026-12-02 |
| Java requirement (4.x) | Clients and Streams need Java 11+. Brokers, Connect and tools need Java 17+ (since 4.0). 4.2 added Java 25 support. | 5, 9 | 2026-12-02 |
| Producer defaults | `acks=all`, `enable.idempotence=true` (since 3.0, KIP-679); `linger.ms=5` (was 0 before 4.0); `batch.size=16384`; `delivery.timeout.ms=120000`; `retries=Integer.MAX_VALUE`; `max.in.flight.requests.per.connection=5`; `compression.type=none` | 15, 23, 9 | 2026-12-02 |
| Default partitioner | Keyed: `murmur2(key) mod numPartitions`. Keyless: built-in uniform-sticky, adaptive partitioner (KIP-794, 3.3). Optional `partitioner.rack.aware` (default false). | 15, 19, 22, 56, 57 | 2026-12-02 |
| Consumer defaults | `group.protocol=classic` (opt in to `consumer`); `enable.auto.commit=true`; `auto.commit.interval.ms=5000`; `auto.offset.reset=latest` (also `earliest`, `none`, `by_duration:<ISO-8601>`); `isolation.level=read_uncommitted`; `max.poll.records=500`; `max.poll.interval.ms=300000`; `session.timeout.ms=45000` (classic only); `partition.assignment.strategy=[RangeAssignor, CooperativeStickyAssignor]` (classic only) | 16 | 2026-12-02 |
| KIP-848 consumer rebalance protocol | GA in 4.0. On by default on the server; clients opt in with `group.protocol=consumer`. Planned (KIP-1274): the 5.0 client defaults to it, and 6.0 clients support only it. 4.3 logs a warning that `classic` will be deprecated. | 3, 6, 17 | 2026-12-02 |
| KIP-932 Queues for Kafka (share groups) | 4.0 early access → 4.1 preview → **4.2 production-ready**. 4.4 adds share-group DLQs (KIP-1191). | 3, 5, 9, 4 | 2026-12-02 |
| Streams rebalance protocol (KIP-1071) | 4.1 early access → 4.2 GA with a limited feature set | 5, 7 | 2026-12-02 |
| Topic defaults | `cleanup.policy=delete`, `retention.ms=7 days`, `retention.bytes=-1`, `segment.bytes=1 GiB`, `min.insync.replicas=1` (**not 2**), `unclean.leader.election.enable=false` | 32 | 2026-12-02 |
| `replica.lag.time.max.ms` | 30000 (30 s) | 58 | 2026-12-02 |
| Eligible Leader Replicas (KIP-966) | Part 1 in 4.0; on by default for **new** clusters from 4.1. Changes `min.insync.replicas` semantics. | 9, 33, 58 | 2026-12-02 |
| Transactions server-side defense (KIP-890) | Phase 2 complete in 4.0; active once the 4.0 upgrade is finalized | 3, 9 | 2026-12-02 |
| Tiered storage (KIP-405) | Early access in 3.6; production-ready in 3.9 | 11, 12 | 2026-12-02 |
| Kafka Streams `processing.guarantee` | `at_least_once` (default) or `exactly_once_v2` (brokers 2.5+). `exactly_once` and `exactly_once_beta` are deprecated. | 24, 23 | 2026-12-02 |
| Spring for Apache Kafka | **4.2.0** (19 Nov 2026, kafka-clients 4.4.0, Spring Framework 7.1). Maintenance lines 4.1.3 and 4.0.9. 4.1.x pairs with kafka-clients 4.2.x and Boot 4.1.x. | 34, 36, 40 | 2026-12-02 |
| Spring Kafka share consumers | Early access in 4.0; "promoted to full production support" in 4.1 (on Kafka 4.2) | 39, 41 | 2026-12-02 |
| Spring Kafka default DLT name | `<originalTopic>-dlt` since 3.3. It was `<originalTopic>.DLT` up to 3.2 (legacy). | 37, 38 | 2026-12-02 |
| RabbitMQ | Latest 4.4.1 (16 Nov 2026). The 4.4 and 4.3 lines have community support. Classic queue mirroring was removed in 4.0. Quorum-queue delivery limit defaults to 20 (since 4.0). | 43, 45 | 2026-12-02 |
| Debezium (outbox SMT) | 3.7 is the latest stable doc line (3.7.1.Final) | 48 | 2026-12-02 |

---

## B. PDF claim verification

Files: **K** = Apache_Kafka_29Dec25.pdf, **J** = Java_29Dec25.pdf.

| PDF file:page | PDF says (short) | Sources say | Verdict | Trusted source & why |
|---|---|---|---|---|
| K:1 | Kafka is a "publish-subscribe messaging system" | The official intro calls it an "event streaming platform": publish/subscribe plus durable storage and processing. Events aren't deleted after consumption. | partly | [59] official docs |
| K:1 | Topic is "like a table in a database" | A topic is an append-only log. "Table" fits a compacted topic or a KTable (stream–table duality). | partly | [51], [14] official |
| K:1 | "Any number of partitions… more partitions more parallelism" | Parallelism within a group is capped by partition count. Adding partitions changes key→partition mapping, and Kafka doesn't redistribute existing data. Partitions also cost broker resources. | partly | [54], [28] official |
| K:1 | Ordering guaranteed per partition, not across partitions | Confirmed | correct | [59] |
| K:1 | Each message gets an incremental id (offset) | Confirmed. Note: transaction markers take up offsets, so consumers can see gaps. | correct | [14], [25] |
| K:1 | Data is immutable once written | Records aren't modified, but they are deleted by retention (`retention.ms` / `retention.bytes`) or compaction (keeps the latest value per key; tombstones). Offsets never change. | partly | [32], [14] |
| K:1 | Each broker has an integer ID | In KRaft every node has a `node.id`. `broker.id` is deprecated in 4.4. | outdated | [4] |
| K:1 | Connecting to any broker connects you to the whole cluster | True (bootstrap → metadata → direct connections to leaders). REC: list several bootstrap servers. | correct | [14] |
| K:1 | Replication factor "ideally 3" | RF=3 is the common production setting | correct | [59] |
| K:1 | With RF N, "producers and consumers can tolerate up to N-1 brokers being down" | Committed data survives f failures with f+1 replicas, so reads tolerate N−1. Writes with acks=all fail with NotEnoughReplicas once ISR < `min.insync.replicas`, so they tolerate only **N−M** failures. | partly | [14], [58] |
| K:1 | "only that leader can serve and receive the data" | Writes go to the leader only. Since 2.4 (KIP-392), consumers can fetch from the closest follower (`replica.selector.class`, `client.rack`), up to the high watermark. | outdated | [21], [1] |
| K:1 | "one leader and multiple ISR" | The ISR **includes** the leader and can shrink to the leader alone. Membership is governed by `replica.lag.time.max.ms` (30 s). | partly | [52], [58] |
| K:1 | Producers need only the topic and one broker; Kafka handles routing and load balancing | The client fetches metadata and sends to partition leaders. The partitioner, not the broker, does the "load balancing". | partly | [14], [15] |
| K:1 | acks=0: no wait, possible loss | Confirmed | correct | [15] |
| K:1 | acks=1: leader ack, "limited data loss, still high-performance" (presented as a common choice) | Accurate as a description, but the default has been `acks=all` + idempotence since 3.0, and idempotence requires acks=all | outdated | [23], [15] |
| K:2 | acks=all = "No data loss" | Only with `min.insync.replicas` ≥ 2 (the topic default is **1**) and unclean election disabled. With min ISR=1 and the ISR shrunk to the leader, acks=all is effectively acks=1. KIP-966 (ELR) addresses the "last replica standing" loss case. | wrong (as stated) | [14], [32], [58], [33] |
| K:2 | "Messages are usually assigned to partitions randomly" | Keyed records: `murmur2(key) mod n`. Keyless: a sticky partition per batch (≈ `batch.size` bytes), picked uniformly at random, or weighted by broker queue size when adaptive partitioning is on. Not per-record random. | wrong | [56], [19], [20], [15] |
| K:2 | A key sends related messages to the same partition and keeps order | True while the partition count is unchanged. Ordering under retries is safe with idempotence (the default). | correct | [54], [15] |
| K:2 | Consumer provides topic + one broker; Kafka pulls from the right brokers | Consumers pull (long-poll) from leaders, or from followers if configured | correct | [14] |
| K:2 | Ordered within a partition, parallel across partitions | Confirmed | correct | [59] |
| K:2 | Each consumer in a group reads exclusive partitions | True for consumer groups. Share groups (KIP-932) are the exception. | correct | [18] |
| K:2 | "You will not have more consumers than partitions otherwise some will always inactive" | Still true for consumer groups. With share groups (production-ready since 4.2), consumers can outnumber partitions. | outdated (as a universal rule) | [5], [9], [18] |
| K:2 | Offsets stored in `__consumer_offsets` | Confirmed (offsets topic, default 50 partitions, RF 3) | correct | [58] |
| K:2 | At-most-once = commit as soon as received | Confirmed | correct | [14] |
| K:2 | At-least-once = commit after processing; most used | Confirmed; Kafka's default guarantee is at-least-once | correct | [14], [28] |
| K:2 | Exactly-once "Very difficult to achieve" | Built in since 0.11 for Kafka→Kafka (idempotent producer + transactions + `read_committed`; Streams `exactly_once_v2`). External sinks need idempotent writes, offset+result stored atomically, or an outbox. | outdated | [14], [25], [27], [24] |
| K:2 | Kafka "historically relied on ZooKeeper" | Correct as history. ZK was removed in 4.0. | correct | [3] |
| K:3 | ZooKeeper manages controller election via the `/controller` ephemeral znode | Legacy ZK-mode behaviour. In KRaft the active controller is elected inside the Raft controller quorum, and metadata lives in `__cluster_metadata`. The `/controller` detail wasn't re-verified online (ASSUME, from general knowledge). | outdated | [8], [3] |
| K:3 | The controller is responsible for partition leader election and broker failures | True in both modes (in KRaft, the active controller) | correct | [8], [14] |
| K:3 | §4 "ZooKeeper: tracks which broker is leader… helps reassign leaders" | Inconsistent with §2. The controller elects leaders; ZK only stored the state (ZK mode). | partly | [14]; ZK internals ASSUME |
| K:3 | ZK stores topic names, partition counts, replica assignments, ISR | Legacy. Now stored in the KRaft metadata log `__cluster_metadata` with snapshots. | outdated | [8] |
| K:3 | Old consumer API used ZK for groups; moved to brokers later | Correct as history | correct | general knowledge (ASSUME); consistent with [28] |
| K:4 | ZK ensemble 3 or 5 nodes, majority quorum, avoids split-brain | Correct. KRaft controller quorums follow the same 2N+1 rule (3 or 5 controllers). | correct | [8] |
| K:4 | Six-step startup flow with ZooKeeper | Legacy. A KRaft node is formatted (`kafka-storage`), controllers form a quorum, and brokers register with the active controller. | outdated | [8], [3] |
| K:4 | "If ZooKeeper is unavailable, Kafka brokers cannot start" | True only in ZK mode, which no longer exists in 4.x | outdated | [3], [9] |
| K:4 | "Kafka clients never interact with ZooKeeper directly" | True for modern clients. The old Scala consumer and `--zookeeper` tool options did; `--zookeeper` was removed from tools by 4.0. | partly | [3] (search summary of 4.0 upgrade docs), [9] |
| K:4 | Java producer example | Doesn't compile (`props` declared, `prop` used). No callback; not try-with-resources. | wrong | Phase 1 TRACE; corrected code in C2 |
| J:67 | Point-to-point: message "typically removed from the queue" once retrieved | True for classic and quorum queues (after ack). Not true for Kafka, where consumption is non-destructive and offsets are per group, or for RabbitMQ Streams. | partly | [44], [45], [59] |
| J:67 | RabbitMQ is a general-purpose broker supporting many protocols | Consistent with RabbitMQ docs (AMQP 0.9.1 and 1.0 referenced in [46]). The full protocol list wasn't re-verified. | correct | [46] |
| J:68 | Kafka is a distributed streaming platform for high-throughput, fault-tolerant event streaming | Confirmed | correct | [59] |
| J:68 | RabbitMQ supports pub/sub through exchanges (fanout, direct, topic) | Standard AMQP 0.9.1 model. The exchange-type page wasn't fetched (ASSUME, low risk). | correct | general knowledge; [46] refers to exchanges/routing |
| J:68 | "Event Sourcing/Notifications" as a pub/sub use case | Conflates event sourcing (state stored as an event log) with event notification. Kafka retention or compaction can back event sourcing; pub/sub alone doesn't. | partly | [14], [59] |
| J:68 | Resilience: message "remains safely" until the consumer recovers | Only within retention (Kafka defaults to 7 days, then deleted) or while the queue is durable and replicated with no TTL or length-limit drop (RabbitMQ) | partly | [32], [45], [46] |
| J:68 | Scalability: "add more consumers… to handle increased load" | Kafka consumer-group scaling is capped at the partition count (share groups remove that cap). RabbitMQ competing consumers scale freely but per-queue ordering weakens. | partly | [18], [28], [45] |
| J:68 | Decoupling: the sender needn't know the receiver's location or whether it's running | Correct | correct | [59] |

**Verdict counts (45 claims):** correct 20 · partly 13 · outdated 9 · wrong 3.

---

## C. Gap content per subtopic

### C1. Cluster architecture: KRaft (replaces the ZooKeeper half of the PDF)

**Key facts**
- Kafka 4.0 runs only in KRaft mode. ZooKeeper mode was removed, and ZK clusters must migrate via 3.9 first [3][8][9].
- `process.roles` can be `broker`, `controller`, or both (combined). Combined mode is fine for development but "not recommended in critical deployment environments" [8].
- The controllers form a Raft metadata quorum, typically 3 or 5 nodes. Tolerating N failures needs 2N+1 [8].
- Metadata is a replicated log, `__cluster_metadata`, with `.checkpoint` snapshots. Controllers keep all metadata in memory and on disk. Inspect with `kafka-metadata-shell.sh` and `kafka-dump-log.sh` [8].
- Nodes find the quorum through `controller.quorum.bootstrap.servers`. Dynamic quorums (KIP-853, 3.9) let you add or remove controllers. A static quorum lists every voter in `controller.quorum.voters`. `kraft.version` 0 means static; 1+ means dynamic [8][12]. 4.4 adds controller unregistration (KIP-1312) [4].
- Migration history: KRaft early access in 2.8 → production-ready for new clusters in 3.3 → ZK deprecated in 3.5 → migration production-ready in 3.6 → 3.9 is the last bridge → ZK removed in 4.0 [1][10][11][12][22].

**Internals.** A broker no longer learns about metadata through ZK watches. It fetches metadata-log records from the active controller, like a follower replicating a partition. That is why metadata propagation and controller failover are faster (HYPO for exact numbers; not measured here).

**Trade-offs.** Combined vs dedicated controllers: fewer machines vs isolation. 3 vs 5 controllers: latency and cost vs tolerating 2 failures.

**Common mistakes.** Teaching `/controller` znodes as current. Running combined mode in production. Giving the controller quorum an even size.

**Interview angles (senior).** "Why did Kafka drop ZooKeeper?" Expected points: one system to operate, metadata as an event log, faster failover, more partitions per cluster. "How many controllers, and why odd?" "What happens to producers if the controller quorum loses majority?" Existing leaders keep serving reads and writes, but no metadata changes are possible: no leader elections, topic creation or ISR changes. HYPO: reasoned from Raft semantics, not from a cited source.

**Visual idea.** A ZooKeeper vs KRaft toggle diagram, plus a quorum calculator (n → ⌊(n−1)/2⌋ failures tolerated) and a version timeline (2.8 → 3.3 → 3.5 → 3.6 → 3.9 → 4.0 → 4.4).

### C2. Storage model: topics, partitions, offsets, segments, retention, compaction

**Key facts**
- A partition is an append-only log split into segment files. A segment rolls at `segment.bytes` (1 GiB) or `segment.ms` (7 days). Retention deletes whole segments, so the active segment is never deleted [32].
- `cleanup.policy=delete` (default), `compact`, or both. Compaction keeps at least the latest value per key, preserves offsets and order, and deletes keys via null-value tombstones, which are kept for `delete.retention.ms` (1 day) [14][32].
- A consumer that lags more than `delete.retention.ms` can miss tombstones [14].
- Tiered storage (`remote.storage.enable`, `local.retention.ms`) has been production-ready since 3.9 [12][32].
- Adding partitions remaps keys; existing data is not moved [54].

**Worked example.** `customer-42` → `murmur2(bytes) mod 6` = P3 always. Grow to 8 partitions and new events for customer-42 may land on P5 while old events sit on P3, which breaks per-key ordering across the boundary.

**Common mistakes.** Treating "immutable" as "kept forever". Using compaction for event-sourcing history (it loses intermediate values). Relying on key ordering after changing the partition count.

**Interview angles.** "Design a topic for user-profile snapshots" (compacted, keyed by userId). "Why can't you shrink partitions?" "How do you choose a partition count?" Throughput per partition, consumer parallelism, and future key growth. Over-partitioning costs metadata, files and recovery time.

**Visual idea.** An animated partition log (from the PDF p1 image): produce keyed and keyless records, segment rolls, a retention clock deleting old segments, and a compaction pass that collapses keys and shows tombstones.

### C3. Replication, ISR, high watermark, durability dials

**Key facts**
- The leader and its caught-up followers form the ISR. The leader **is** in the ISR [52].
- A follower drops out if it hasn't fetched or caught up to the log end offset within `replica.lag.time.max.ms` (30 s). This time-based rule replaced the old message-count rule [58][60].
- A record is committed when every ISR member has it. The high watermark (HW) marks the committed prefix, and consumers only see records below the HW [14][52].
- With f+1 replicas, committed data survives f failures. Kafka's ISR model needs fewer copies than majority voting [14].
- `acks=all` waits for the **current** ISR. If ISR < `min.insync.replicas`, the producer gets `NotEnoughReplicas` / `NotEnoughReplicasAfterAppend`. The typical setup is RF=3, min ISR=2, acks=all. **Topic default min ISR is 1** [32][58].
- `unclean.leader.election.enable=false` by default. Enabling it trades durability for availability [32][14].
- Leader epochs let followers truncate divergent uncommitted data after failover [52].
- KIP-966 ELR (default on new clusters from 4.1): the HW doesn't advance while ISR < min ISR (even for acks=0/1 data), and replicas known to hold data up to the HW stay electable [33][9].
- Rack awareness: `broker.rack` spreads replicas over min(#racks, RF) racks [54]. Consumers can read from a follower in the same rack (KIP-392) [21].

**Trade-offs.** `min.insync.replicas=2` with RF=3 survives one broker loss for writes and keeps 2 copies of every acked write. Losing 2 brokers makes the partition read-only for acks=all producers, which favours consistency. Unclean election picks availability over consistency: a CAP dial, and a link to Database p5–7.

**Common mistakes.** Assuming acks=all alone means "no loss". Setting min ISR = RF, so any single broker restart blocks writes. Forgetting internal topics' RF in dev clusters.

**Interview angles.** "RF=3, min ISR=2, acks=all: two brokers die. What happens to producers and consumers?" Producers fail with NotEnoughReplicas after retries until `delivery.timeout.ms`. Consumers can still read up to the HW. "Why doesn't Kafka use majority quorum for data?" "What is the high watermark, and why can a consumer lag behind the log end offset even when fully caught up?"

**Visual idea.** An ISR failover simulator. Three brokers; sliders for `acks` (0/1/all), `min.insync.replicas` and unclean election. Buttons: "slow follower" (drops from the ISR after 30 s), "kill leader", "kill 2 brokers". Show the HW and LEO bars per replica, the record lost/kept outcome, and the producer error.

### C4. Producer internals

**Key facts**
- `send()` is asynchronous. It returns a `Future` once the record is buffered; callbacks for the same partition run in order on the I/O thread, so keep them fast. One producer instance can be shared across threads and is generally faster than many [27].
- Batching: records accumulate per partition up to `batch.size`, or until `linger.ms` (now 5 ms by default) elapses. `compression.type` applies per batch, so bigger batches compress better [15][9].
- Partitioner: keyed records use `toPositive(murmur2(key)) % numPartitions` [56]. Keyless records stick to one partition for about `batch.size` bytes, then switch. The choice is uniform-random, or weighted toward less-loaded brokers when adaptive (`partitioner.adaptive.partitioning.enable=true`) [19][56][15]. This replaced KIP-480's per-new-batch sticky partitioner, which skewed toward slow brokers [19][20], and the earlier per-record round robin (legacy) [20]. 4.4 also has `partitioner.rack.aware` [57].
- Idempotence (default on since 3.0): the broker dedups retries by producer ID + sequence number. It requires `acks=all`, retries > 0 and `max.in.flight` ≤ 5. With conflicting settings it's silently disabled, unless it was set explicitly, in which case you get a `ConfigException`. It applies only within one producer session [15][27][14].
- Ordering: with idempotence off and retries on, max.in.flight > 1 can reorder records. With idempotence on, up to 5 in flight keep order [15].
- Timeouts: `delivery.timeout.ms` (2 min) bounds total send time including retries, and is preferred over tuning `retries`. `max.block.ms` bounds `send()` blocking when metadata is missing or `buffer.memory` (32 MiB) is full [15].

**Code sketch (corrected PDF p4 example, modern style)**
```java
Properties p = new Properties();
p.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, "broker1:9092,broker2:9092");
p.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class);
p.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class);
// Defaults since Kafka 3.0, shown explicitly for teaching:
p.put(ProducerConfig.ACKS_CONFIG, "all");
p.put(ProducerConfig.ENABLE_IDEMPOTENCE_CONFIG, true);

try (KafkaProducer<String, String> producer = new KafkaProducer<>(p)) {
    producer.send(new ProducerRecord<>("orders", "order-1", "created"), (md, ex) -> {
        if (ex != null) log.error("send failed", ex);          // otherwise the error is lost
        else log.info("{}-{}@{}", md.topic(), md.partition(), md.offset());
    });
}   // close() flushes buffered records
```

**Common mistakes.** Fire-and-forget `send()` with no callback. Creating a producer per request. Calling `send().get()` in a hot loop, which kills batching. Hand-setting `retries=0` or `max.in.flight=10`, which disables idempotence. Using keyless records when per-entity ordering matters.

**Interview angles.** "How does Kafka avoid duplicates when a produce request times out and is retried?" (PID + sequence; scope is one session). "Why did the default `linger.ms` change to 5?" (throughput and batching at a small latency cost) [9]. "Hot partition from a skewed key: how do you mitigate?" (key salting, which costs ordering; or more partitions plus a different key).

**Visual idea.** A producer pipeline animation: RecordAccumulator per-partition batches filling against `batch.size` and `linger.ms` timers, a sender thread, and in-flight requests with a retry that idempotence dedups. Toggle idempotence off to show a duplicate and reordering.

### C5. Transactions and exactly-once (EOS v2)

**Key facts**
- Since 0.11: idempotent producer plus transactions. Atomic writes across partitions, with all or none visible [14].
- `transactional.id` implies idempotence and fences zombie instances. Transactions need ≥3 brokers by default (`transaction.state.log.replication.factor`, min ISR 2) [15][58].
- Flow: `initTransactions()` once → `beginTransaction()` → `send(...)` → `sendOffsetsToTransaction(offsets, consumer.groupMetadata())` → `commitTransaction()`. On `ProducerFencedException`, `OutOfOrderSequenceException` or `AuthorizationException`: close the producer. On other `KafkaException`s: `abortTransaction()` [27].
- Consumers use `isolation.level=read_committed` and read only up to the last stable offset. Aborted records are filtered, and commit/abort markers take offsets [16][25].
- EOS v2 (KIP-447): fencing goes through the consumer group metadata, so one producer per thread suffices instead of one per input partition. Needs brokers 2.5+ [26][24].
- Scope: Kafka→Kafka only. DB writes and HTTP calls can still be duplicated; Kafka transactions are not XA [25][14]. KIP-939 (taking part in external 2PC) is accepted but not confirmed shipped (see E).
- Overhead is roughly 3% at a 100 ms commit interval with 1 KB messages in Confluent's example. Committing per message is costly [25].
- 4.0 completed KIP-890 (server-side defense against hanging or zombie transactions) [3][9]. 4.4 adds transactional state stores for Streams (KIP-892, off by default) [4].

**Code sketch (consume-transform-produce)**
```java
producer.initTransactions();
while (running) {
    ConsumerRecords<String, String> recs = consumer.poll(Duration.ofMillis(500));
    if (recs.isEmpty()) continue;
    try {
        producer.beginTransaction();
        Map<TopicPartition, OffsetAndMetadata> offsets = new HashMap<>();
        for (ConsumerRecord<String, String> r : recs) {
            producer.send(new ProducerRecord<>("orders-enriched", r.key(), enrich(r.value())));
            offsets.put(new TopicPartition(r.topic(), r.partition()), new OffsetAndMetadata(r.offset() + 1));
        }
        producer.sendOffsetsToTransaction(offsets, consumer.groupMetadata());
        producer.commitTransaction();
    } catch (ProducerFencedException | OutOfOrderSequenceException | AuthorizationException fatal) {
        producer.close(); throw fatal;
    } catch (KafkaException e) {
        producer.abortTransaction();   // then rewind the consumer to the last committed offsets
    }
}
// consumer: enable.auto.commit=false, isolation.level=read_committed
```

**Common mistakes.** Thinking EOS covers the database write in the consumer. Forgetting `read_committed` downstream. Committing offsets with `commitSync` as well as through the transaction. Passing `offset` instead of `offset + 1`.

**Interview angles.** "Is exactly-once delivery possible?" Exactly-once *processing* within Kafka, yes; end-to-end needs idempotent sinks. "How are zombies fenced?" (epoch per `transactional.id`; group generation in EOS v2). "What is the LSO and why does a hanging transaction stall read_committed consumers?"

**Visual idea.** A delivery-semantics timeline with "crash here" buttons at poll / process / produce / commit, for at-most-once, at-least-once and transactional modes. Show duplicates and losses, and markers in the log.

### C6. Consumers, groups, rebalancing, KIP-848, share groups

**Key facts**
- The consumer is **not thread-safe**; only `wakeup()` may be called from another thread. Two models: one consumer per thread (simple, ordered, capped by partitions) or a poll thread handing off to workers (scalable, but ordering and commits get complex) [28].
- Position is the next offset to fetch. The committed offset is where a restart resumes. Always commit "the offset of the next message" [28].
- Liveness: if `poll()` isn't called within `max.poll.interval.ms` (5 min), the member is removed and a later commit fails with `CommitFailedException`. Tune `max.poll.records` or pause partitions [28][16].
- Auto-commit (default true, every 5 s) commits during `poll()`, which gives at-least-once if processing finishes before the next poll. Async hand-off breaks that [16][28] (the async caveat is HYPO/REC, reasoned from the commit-on-poll behaviour).
- Classic protocol: client-side assignors. Range, round-robin and sticky are *eager* (every member revokes all partitions). `CooperativeStickyAssignor` is incremental: only moved partitions are revoked. Cooperative arrived in 2.4 and was completed in 2.5 [30][1]. The default list is `[RangeAssignor, CooperativeStickyAssignor]` [16].
- Static membership (KIP-345, `group.instance.id`): a restart within the session timeout gets its cached assignment without a rebalance, and no LeaveGroup is sent. A duplicate ID gets `FENCED_INSTANCE_ID` [29]. Added in 2.3 per a secondary source [61].
- **KIP-848** (GA in 4.0; opt in with `group.protocol=consumer`): the broker group coordinator computes assignments with server-side assignors (`uniform` default, `range`), driven by heartbeats. There's no global sync barrier: each member revokes only what it must. `session.timeout.ms`, `heartbeat.interval.ms`, `partition.assignment.strategy` and `enforceRebalance` don't apply. Session and heartbeat settings move to broker configs (`group.consumer.*`). Online rolling migration from a classic group is supported if there's no custom assignor metadata. Server-side regex subscription uses RE2J. Rack-aware assignment isn't fully supported yet [17][31].
- **Share groups** (KIP-932, production-ready in 4.2): consumers cooperatively consume the same partitions and can outnumber them. Records are acquired under a time-limited lock (`group.share.record.lock.duration.ms`, 30 s) and acknowledged per record as ACCEPT, RELEASE or REJECT, plus RENEW since 4.2 (KIP-1222). The delivery-count limit (default 5, range 2–10) archives poison records, and 4.4 adds a DLQ (KIP-1191). At-least-once only; **no ordering guarantee across batches**; no follower fetching [18][58][5][4].

**Code sketch (manual commit, at-least-once, new protocol)**
```java
Properties c = new Properties();
c.put(ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, "broker1:9092,broker2:9092");
c.put(ConsumerConfig.GROUP_ID_CONFIG, "billing");
c.put(ConsumerConfig.GROUP_PROTOCOL_CONFIG, "consumer");        // KIP-848 (opt-in)
c.put(ConsumerConfig.ENABLE_AUTO_COMMIT_CONFIG, false);
c.put(ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, "earliest");
c.put(ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class);
c.put(ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class);

try (KafkaConsumer<String, String> consumer = new KafkaConsumer<>(c)) {
    consumer.subscribe(List.of("orders"));
    while (running) {                                  // another thread calls consumer.wakeup() to stop
        for (ConsumerRecord<String, String> r : consumer.poll(Duration.ofMillis(500))) {
            billing.applyIdempotently(r.key(), r.value()); // dedupe on business key / event id
        }
        consumer.commitSync();                         // after processing → at-least-once
    }
} catch (WakeupException e) { /* shutdown */ }
```

**Share-consumer sketch (queue semantics)**
```java
// group.id=image-workers, share.acknowledgement.mode=explicit
try (KafkaShareConsumer<String, String> sc = new KafkaShareConsumer<>(props)) {
    sc.subscribe(List.of("image-jobs"));
    while (running) {
        for (ConsumerRecord<String, String> r : sc.poll(Duration.ofMillis(500))) {
            try { resize(r.value()); sc.acknowledge(r, AcknowledgeType.ACCEPT); }
            catch (TransientException e) { sc.acknowledge(r, AcknowledgeType.RELEASE); } // redeliver
            catch (Exception e)          { sc.acknowledge(r, AcknowledgeType.REJECT); }  // poison
        }
        sc.commitSync();
    }
}
```
(The config key `share.acknowledgement.mode` comes from a search summary of the KIP-932 javadoc and docs. Confirm it against the 4.4 javadoc before publishing; see E.)

**Common mistakes.** Sharing one `KafkaConsumer` between threads. Slow processing inside the poll loop causing rebalance storms. Committing before processing, then wondering where messages went. Setting `auto.offset.reset=latest` on a new group and silently skipping the backlog. Assuming share groups preserve key order.

**Interview angles.** "Eager vs cooperative vs KIP-848: what actually stops during a rebalance?" "Rolling deploy of 50 consumers causes 50 rebalances: fix it" (static membership, cooperative or KIP-848). "When would you choose a share group over a consumer group?" (job queues, consumers > partitions, per-record retry; not when ordering matters). "How do you measure lag?" (log end offset − committed offset per partition; `kafka-consumer-groups.sh --describe`). "Why can lag be non-zero for a read_committed consumer that's caught up?" (LSO < LEO).

**Visual idea.** A consumer-group simulator (from the PDF p2 image). Partitions across brokers; add or remove consumers in groups A and B; assignor selector (range / round-robin / cooperative-sticky / KIP-848 uniform). Animate which partitions pause per protocol (all, moved only, or per-member). Show idle consumers when consumers > partitions, per-partition lag bars, a static-membership toggle on restart, and a "share group" mode with lock timers and ACCEPT/RELEASE/REJECT.

### C7. Kafka Streams, Connect, Schema Registry (brief)

- **Streams**: a client library, not a cluster. KStream vs KTable (stream–table duality). Fault-tolerant local state stores. Scales through tasks bound to input partitions. `at_least_once` by default, `exactly_once_v2` optional [51][24]. The new Streams rebalance protocol (KIP-1071) has been GA with a limited feature set since 4.2 [5]. Transactional state stores arrived in 4.4 [4].
- **Connect**: source and sink connectors run on workers (standalone or distributed), with converters and SMTs. Exactly-once source connectors since 3.3 (KIP-618), distributed mode only (`exactly.once.source.support`) [50]. 4.4 auto-creates internal topics by default (KIP-1209) [4].
- **Schema Registry** (Confluent component, not Apache Kafka): Avro, Protobuf and JSON Schema. The default compatibility is BACKWARD: upgrade consumers first. FORWARD: producers first. FULL: either order. `*_TRANSITIVE` checks all earlier versions [49]. This parallels Java `serialVersionUID` evolution (Java p20–22).
- **Interview angle.** "How do you evolve an event schema without breaking consumers?" Add optional fields with defaults, use BACKWARD_TRANSITIVE, never reuse field tags or numbers (Protobuf).

### C8. Spring for Apache Kafka (current 4.2.0)

**Key facts**
- `KafkaTemplate.send(...)` returns `CompletableFuture<SendResult<K,V>>` [42]. (The older `ListenableFuture` API is legacy; ASSUME it was removed in 3.0, not re-verified.)
- `@KafkaListener` containers default to `AckMode.BATCH`. Since 2.3 the framework sets `enable.auto.commit=false` unless you set it [42].
- Errors: `DefaultErrorHandler` defaults to `FixedBackOff(0, 9)` (10 attempts), then logs. Pair it with `DeadLetterPublishingRecoverer` to publish to `<topic>-dlt`, same partition, so the DLT needs ≥ as many partitions as the source. Diagnostic headers are added. Non-retryable by default: `DeserializationException`, `MessageConversionException`, `ConversionException`, `MethodArgumentResolutionException`, `NoSuchMethodException`, `ClassCastException`. Use `ErrorHandlingDeserializer` so poison bytes reach the DLT [37].
- Non-blocking retries (`@RetryableTopic`, retry topics plus DLT) are not supported for batch listeners [37]. 4.0 replaced Spring Retry with Spring Framework 7 core retry, so `@BackOff` replaces `@Backoff` [39].
- 4.2 adds `setMaxRecoveryFailures` (stops endless redelivery when the DLT publish itself fails) and requires kafka-clients 4.4.0 [40][36].
- Share consumers: `ShareKafkaListenerContainerFactory`. Concurrency adds group members across instances, with ack modes EXPLICIT, MANUAL and IMPLICIT. Production-supported since Spring Kafka 4.1 [41].
- The DLT suffix changed from `.DLT` (≤3.2) to `-dlt` (3.3+) [38].

**Code sketch**
```java
@Bean
DefaultErrorHandler kafkaErrorHandler(KafkaTemplate<Object, Object> template) {
    var handler = new DefaultErrorHandler(new DeadLetterPublishingRecoverer(template),
                                          new FixedBackOff(1_000L, 2L));   // 3 attempts, 1 s apart
    handler.addNotRetryableExceptions(IllegalArgumentException.class);
    return handler;
}

@KafkaListener(topics = "orders", groupId = "billing")
void onOrder(OrderCreated evt) { billing.chargeOnce(evt.orderId(), evt); }   // idempotent

kafkaTemplate.send("orders", order.id(), event)
             .whenComplete((res, ex) -> { if (ex != null) log.error("publish failed", ex); });
```
(ASSUME: Spring Boot wires a single `CommonErrorHandler` bean into the auto-configured container factory. Verify in the Spring Boot docs; this belongs to the Spring cluster.)

**Interview angles.** "Blocking vs non-blocking retries: what happens to partition ordering?" Blocking keeps order but stalls the partition. Retry topics keep the partition flowing but break ordering. "What lands in the DLT and how do you replay it?"

**Visual idea.** A retry/DLT flow: a record fails → backoff attempts → DLT, with headers shown. Toggle retry topics and watch ordering break for the same key.

### C9. Messaging concepts and Kafka vs RabbitMQ

**Key facts**
- Queue vs pub/sub in Kafka: **within** a group, partitions are split across members (queue-like). **Across** groups, each group gets every record (pub/sub). Consumption is non-destructive and replayable within retention [59][14].
- RabbitMQ: exchanges route to queues. Quorum queues (Raft, 3 replicas by default) are the recommended replicated type. Classic mirroring was removed in 4.0. Poison handling: delivery limit 20 by default (4.0+). DLX on reject/nack with requeue=false, TTL expiry, length overflow or delivery limit. At-least-once dead-lettering only on quorum queues with extra configuration [45][46].
- RabbitMQ Streams (3.9+; super streams and single active consumer since 3.11) are an append-only, replayable log. That is Kafka-like semantics inside RabbitMQ, complementing queues rather than replacing them [44].
- Delivery semantics everywhere are at-least-once in practice, so consumers must be **idempotent**: dedupe on event ID or business key, upsert, or check optimistic version (Java p52) [47][14].
- **Transactional outbox**: write the business row and the outbox row in one local DB transaction. A relay (polling, or log tailing such as Debezium CDC) publishes them, and duplicates are possible, so consumers must be idempotent [47]. Debezium's outbox router routes by `aggregatetype` to `outbox.event.<type>` and keys by `aggregateid`, which preserves per-aggregate order [48].
- Backpressure: Kafka consumers pull, so the broker never overwhelms them; lag grows instead (`max.poll.records`, `pause()`/`resume()`) [28]. RabbitMQ pushes with per-consumer prefetch (`basic.qos`) as the backpressure knob. Global QoS isn't supported on quorum queues [45].

**Kafka vs RabbitMQ (REC framing for the page; based on [14][18][44][45][46][59])**

| Dimension | Kafka | RabbitMQ |
|---|---|---|
| Core model | Partitioned, replicated log. Consumers track offsets. | Broker routes messages to queues via exchanges; ack removes the message (streams are the exception) |
| Replay | Yes, within retention or compaction | No for queues; yes for streams |
| Ordering | Per partition (per key) | Per queue; weakens with competing consumers and requeues |
| Scaling consumers | Consumer groups capped by partitions; share groups uncapped | Competing consumers, uncapped |
| Per-message retry / DLQ | Application/framework level (Spring DLT); native in share groups (4.4 DLQ) | Native (nack, DLX, delivery limit) |
| Routing | Topic and key only | Rich: direct, topic, fanout, headers exchanges |
| Throughput / retention | Built for very high throughput and long retention | Lower per-queue throughput; large backlogs are a poor fit for quorum queues (use streams) |
| Exactly-once | Kafka→Kafka transactions | None built in; idempotent consumers |

**Common mistakes.** Using Kafka as a work queue with per-message retries and ignoring head-of-line blocking (share groups now cover this case). Dual writes (DB commit then `send()`) without an outbox. Non-idempotent consumers under at-least-once delivery.

**Interview angles.** "Order service saves an order and must publish OrderCreated: how do you guarantee both?" (outbox + CDC + idempotent consumers). "Kafka or RabbitMQ for (a) an audit event stream with replay, (b) email jobs with per-message retry?" "How do you guarantee per-customer ordering with 10 consumers?" (key by customerId; one partition per key).

**Visual idea.** A side-by-side "same 10 messages, two brokers" animation: a Kafka log with two groups reading independently and replaying vs a RabbitMQ fanout/direct exchange with acks removing messages. Plus an outbox animation: DB transaction → outbox row → relay → topic, with a crash after publish showing the duplicate and the idempotent consumer dropping it.

---

## D. Conflicts

| # | Conflict | View 1 | View 2 | Trust & why |
|---|---|---|---|---|
| D1 | Partition choice for keyless records | PDF K:2: "randomly". Kafka design doc [14] also says the producer chooses "randomly or by hashing a key". | Source code [56] and KIP-794 [19]: sticky per ~`batch.size`, chosen randomly or weighted by broker load | Source code: it is the implementation. The design doc is a simplification. |
| D2 | acks=all durability | PDF: "No data loss" | Docs [14][58]: depends on `min.insync.replicas` (topic default 1) and unclean election; KIP-966 changes min-ISR semantics | Official docs plus KIP |
| D3 | When ZK mode was deprecated | KIP-833 text in one passage says 3.4 [13] | KIP timeline and 3.5.0 announcement: "ZooKeeper is now marked deprecated" in 3.5 [10] | The release announcement records what shipped |
| D4 | KIP-447 (EOS v2) version | KIP page: adopted in 2.6.0 [26] | Streams docs: `exactly_once_v2` needs brokers 2.5+ [24]; Confluent blog title references 2.5 | Both are partly right: broker-side support is 2.5, the client/Streams mode shipped as `exactly_once_beta` (2.6) and was renamed v2 in 3.0 [23]. The exact client release is UNCERTAIN. |
| D5 | Removal of `exactly_once` / `exactly_once_beta` | 3.0 blog [23]: v2 "will be the only" option in 4.0 | 4.4 Streams docs [24] still list both as "deprecated" config values | Teach only `exactly_once_v2`. Whether the old values are still accepted in 4.x is UNCERTAIN (E). |
| D6 | Share-group delivery limit config name | KIP-932 [18]: `group.share.delivery.attempt.limit` | 4.4 broker docs [58]: `group.share.delivery.count.limit` (default 5, range 2–10) | Broker docs for the shipped version. KIP text is design-time. |
| D7 | Share-group maturity | 4.0 javadoc: early access, not for production | 4.2 announcement and upgrade notes [5][9]: production-ready | Version-dependent. Current = production-ready. |
| D8 | Spring Kafka 4.0 client version | 4.0 what's new [39]: kafka-clients 4.0.0 | GA blog [35]: 4.1.1; compatibility matrix [34]: 4.1.2 | The matrix (latest patch guidance). Not important for teaching. |
| D9 | Spring Kafka DLT name | Older docs (≤3.2) and much online material: `<topic>.DLT` | 3.3+ docs [37][38]: `<topic>-dlt` | Current docs; label `.DLT` as legacy |
| D10 | KIP-106 (unclean election default → false) version | My Phase 1 knowledge: 0.11 | A Conduktor summary (search result): 1.0 | UNCERTAIN. Teach only the current default (false) [32]. |
| D11 | "Tolerates N−1 failures" | PDF K:1 | [14]: f+1 replicas tolerate f failures *for committed data*; [58]: writes need ISR ≥ min ISR | Both hold for different operations; the page should split reads/durability from write availability |
| D12 | Quorum-queue delivery-limit counting | Pre-4.3: `nack` requeues counted | 4.3+: counts `delivery-count`; plain `nack` requeues don't count [45] | Version-dependent; current = 4.3+ behaviour |

---

## E. Uncertain items (clearly marked)

1. **UNCERTAIN: KIP-939 (Kafka taking part in external 2PC).** Accepted, and postponed in the 4.0 and 4.1 release plans. I found no evidence it shipped by 4.4. Don't teach it as available.
2. **UNCERTAIN: KIP-345 static-membership release (2.3).** Only a secondary source [61]; the 2.3.0 release notes' JIRA list wasn't readable.
3. **UNCERTAIN: KIP-480 sticky partitioner release (2.4).** The KIP page shows no version. Commonly cited as 2.4 (ASSUME).
4. **UNCERTAIN: KIP-106 version** (0.11 vs 1.0). See D10.
5. **UNCERTAIN: whether `exactly_once` / `exactly_once_beta` are still accepted in 4.x.** See D5.
6. **UNCERTAIN: Java minimum for clients in 4.4.** 4.0 upgrade notes say Java 11 for clients; the 4.4 announcement doesn't restate it.
7. **UNCERTAIN: `default.replication.factor` broker default.** Not extracted (a grep timed out); believed to be 1 (ASSUME).
8. **UNCERTAIN: `share.acknowledgement.mode` exact key and values.** From a search summary, not a fetched javadoc page.
9. **UNCERTAIN: Spring Boot auto-wiring of a `CommonErrorHandler` bean, and `ListenableFuture` removal in Spring Kafka 3.0.** Both ASSUME; defer to the Spring cluster.
10. **UNCERTAIN: Spring Kafka 4.2 ↔ Spring Boot pairing.** The matrix has no 4.2 row; it likely pairs with Boot 4.2 (ASSUME).
11. **FUTURE PLAN, not fact:** KIP-1274 timeline (5.0 client defaults to the consumer protocol; 6.0 client drops classic). Present it as planned.
12. **KIP-848 rack-aware assignment:** "not fully supported yet (KAFKA-19387 in progress)" per the 4.4 docs [17]. It may change in 4.5.
13. **ZooKeeper internals in the PDF** (`/controller` znode, sequential znodes for notifications) weren't re-verified online. They are legacy and low priority.
14. **HYPO:** "with no controller majority, existing leaders keep serving but no metadata changes happen" is reasoned from Raft semantics, not cited.

---

## F. Sources

All retrieved **2026-12-02** except [61] (**2026-12-03**).

1. Apache Kafka Downloads (release list and dates) — Apache Software Foundation — https://kafka.apache.org/community/downloads/ — primary
2. Apache Kafka Blog index — ASF — https://kafka.apache.org/blog/ — primary
3. Apache Kafka 4.0.0 Release Announcement — ASF — https://kafka.apache.org/blog/2025/03/18/apache-kafka-4.0.0-release-announcement/ — primary
4. Apache Kafka 4.4.0 Release Announcement — ASF — https://kafka.apache.org/blog/2026/10/22/apache-kafka-4.4.0-release-announcement/ — primary
5. Apache Kafka 4.2.0 Release Announcement — ASF — https://kafka.apache.org/blog/2026/02/17/apache-kafka-4.2.0-release-announcement/ — primary
6. Apache Kafka 4.3.0 Release Announcement — ASF — https://kafka.apache.org/blog/2026/05/22/apache-kafka-4.3.0-release-announcement/ — primary
7. Apache Kafka 4.1.0 Release Announcement (via search result summary) — ASF — https://kafka.apache.org/blog/2025/09/04/apache-kafka-4.1.0-release-announcement/ — primary (seen via search)
8. KRaft operations (4.4 docs) — ASF — https://kafka.apache.org/44/operations/kraft/ — official
9. Upgrading (4.4 docs, covers 4.0–4.4 notes) — ASF — https://kafka.apache.org/44/getting-started/upgrade/ — official
10. Apache Kafka 3.5.0 Release Announcement — ASF — https://kafka.apache.org/blog/2023/06/15/apache-kafka-3.5.0-release-announcement/ — primary
11. Apache Kafka 3.6.0 Release Announcement — ASF — https://kafka.apache.org/blog/2023/10/10/apache-kafka-3.6.0-release-announcement/ — primary
12. Apache Kafka 3.9.0 Release Announcement — ASF — https://kafka.apache.org/blog/2024/11/06/apache-kafka-3.9.0-release-announcement/ — primary
13. KIP-833: Mark KRaft as Production Ready (via search) — ASF Confluence — https://cwiki.apache.org/confluence/display/KAFKA/KIP-833:+Mark+KRaft+as+Production+Ready — primary
14. Design (4.4 docs) — ASF — https://kafka.apache.org/44/design/design/ — official
15. Producer Configs (4.4) — ASF — https://kafka.apache.org/44/configuration/producer-configs/ — official
16. Consumer Configs (4.4) — ASF — https://kafka.apache.org/44/configuration/consumer-configs/ — official
17. Consumer Rebalance Protocol (4.4) — ASF — https://kafka.apache.org/44/operations/consumer-rebalance-protocol/ — official
18. KIP-932: Queues for Kafka — ASF Confluence — https://cwiki.apache.org/confluence/spaces/KAFKA/pages/255070434/KIP-932+Queues+for+Kafka — primary
19. KIP-794: Strictly Uniform Sticky Partitioner — ASF Confluence — https://cwiki.apache.org/confluence/display/KAFKA/KIP-794%3A+Strictly+Uniform+Sticky+Partitioner — primary
20. KIP-480: Sticky Partitioner — ASF Confluence — https://cwiki.apache.org/confluence/display/KAFKA/KIP-480%3A+Sticky+Partitioner — primary
21. KIP-392: Allow consumers to fetch from closest replica — ASF Confluence — https://cwiki.apache.org/confluence/display/KAFKA/KIP-392%3A+Allow+consumers+to+fetch+from+closest+replica — primary
22. What's New in Apache Kafka 3.3 — Confluent — https://www.confluent.io/blog/apache-kafka-3-3-0-new-features-and-updates/ — secondary (vendor, Kafka creators)
23. What's New in Apache Kafka 3.0.0 — ASF blog archive — https://blogsarchive.apache.org/kafka/entry/what-s-new-in-apache6 — primary
24. Configuring a Streams Application (4.4) — ASF — https://kafka.apache.org/44/streams/developer-guide/config-streams/ — official
25. Building Systems Using Transactions in Apache Kafka — Confluent Developer — https://developer.confluent.io/learn/kafka-transactions-and-guarantees/ — secondary (vendor)
26. KIP-447: Producer scalability for exactly once semantics — ASF Confluence — https://cwiki.apache.org/confluence/display/KAFKA/KIP-447%3A+Producer+scalability+for+exactly+once+semantics — primary
27. KafkaProducer Javadoc (clients, Confluent-hosted) — Confluent — https://docs.confluent.io/platform/current/clients/javadocs/javadoc/org/apache/kafka/clients/producer/KafkaProducer.html — official (Apache client API docs)
28. KafkaConsumer Javadoc (4.4) — ASF — https://kafka.apache.org/44/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html — official
29. KIP-345: Static membership — ASF Confluence — https://cwiki.apache.org/confluence/display/KAFKA/KIP-345%3A+Introduce+static+membership+protocol+to+reduce+consumer+rebalances — primary
30. Cooperative Rebalancing in the Kafka Consumer, Streams & ksqlDB (via search) — Confluent — https://www.confluent.io/blog/cooperative-rebalancing-in-kafka-streams-consumer-ksqldb/ — secondary (vendor)
31. KIP-848: A New Consumer Rebalance Protocol for Apache Kafka 4.0 (via search) — Confluent — https://www.confluent.io/blog/kip-848-consumer-rebalance-protocol/ — secondary (vendor)
32. Topic Configs (4.4) — ASF — https://kafka.apache.org/44/configuration/topic-configs/ — official
33. KIP-966: Eligible Leader Replicas — ASF Confluence — https://cwiki.apache.org/confluence/display/KAFKA/KIP-966%3A+Eligible+Leader+Replicas — primary
34. Spring for Apache Kafka project page (compatibility matrix) — Spring / Broadcom — https://spring.io/projects/spring-kafka — official
35. Spring for Apache Kafka 4.0.0 goes GA (via search) — Spring blog — https://spring.io/blog/2025/11/18/spring-kafka-4/ — official
36. Spring for Apache Kafka 4.2.0, 4.1.3, and 4.0.9 Available (via search) — Spring blog — https://spring.io/blog/2026/11/19/spring-kafka-4/ — official
37. Handling Exceptions (Spring Kafka 4.2 reference) — Spring — https://docs.spring.io/spring-kafka/reference/kafka/annotation-error-handling.html — official
38. Spring Kafka 3.3 What's New + 3.1/3.2/3.3 error-handling pages (DLT naming, downloaded and grepped) — Spring — https://docs.spring.io/spring-kafka/reference/3.3/whats-new.html ; https://docs.spring.io/spring-kafka/reference/3.2/kafka/annotation-error-handling.html ; https://docs.spring.io/spring-kafka/reference/3.3/kafka/annotation-error-handling.html — official
39. Spring Kafka 4.0 What's New (downloaded and grepped) — Spring — https://docs.spring.io/spring-kafka/reference/4.0/whats-new.html — official
40. Spring Kafka What's New (4.2.0) — Spring — https://docs.spring.io/spring-kafka/reference/whats-new.html — official
41. Kafka Queues (Share Consumer), Spring Kafka reference — Spring — https://docs.spring.io/spring-kafka/reference/kafka/kafka-queues.html — official
42. Sending Messages; Message Listener Containers (Spring Kafka reference) — Spring — https://docs.spring.io/spring-kafka/reference/kafka/sending-messages.html ; https://docs.spring.io/spring-kafka/reference/kafka/receiving-messages/message-listener-container.html — official
43. RabbitMQ Release Information — RabbitMQ / Broadcom — https://www.rabbitmq.com/release-information — official
44. RabbitMQ Streams — RabbitMQ — https://www.rabbitmq.com/docs/streams — official
45. RabbitMQ Quorum Queues — RabbitMQ — https://www.rabbitmq.com/docs/quorum-queues — official
46. RabbitMQ Dead Letter Exchanges — RabbitMQ — https://www.rabbitmq.com/docs/dlx — official
47. Pattern: Transactional outbox — microservices.io (Chris Richardson) — https://microservices.io/patterns/data/transactional-outbox.html — secondary (well-regarded pattern catalogue / book author)
48. Outbox Event Router — Debezium (Red Hat / Commonhaus) — https://debezium.io/documentation/reference/stable/transformations/outbox-event-router.html — official
49. Schema Evolution and Compatibility — Confluent — https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html — official (Confluent component)
50. Connector Development Guide (4.3) and User Guide (3.3) (via search) — ASF — https://kafka.apache.org/43/kafka-connect/connector-development-guide/ ; https://kafka.apache.org/33/kafka-connect/user-guide/ — official
51. Streams Core Concepts (4.4) — ASF — https://kafka.apache.org/44/streams/core-concepts/ — official
52. Kafka Architecture: Data Replication (course) — Confluent Developer — https://developer.confluent.io/courses/architecture/data-replication/ — secondary (vendor)
53. KIP-106: unclean.leader.election default change (via search) — ASF Confluence — https://cwiki.apache.org/confluence/display/KAFKA/KIP-106+-+Change+Default+unclean.leader.election.enabled+from+True+to+False — primary
54. Basic Kafka Operations (4.4) — ASF — https://kafka.apache.org/44/operations/basic-kafka-operations/ — official
55. KIP-939: Support Participation in 2PC (via search) — ASF Confluence — https://cwiki.apache.org/confluence/display/KAFKA/KIP-939:+Support+Participation+in+2PC — primary
56. BuiltInPartitioner.java (branch 4.4) — Apache Kafka GitHub — https://raw.githubusercontent.com/apache/kafka/4.4/clients/src/main/java/org/apache/kafka/clients/producer/internals/BuiltInPartitioner.java — primary (source code)
57. ProducerConfig.java (branch 4.4) — Apache Kafka GitHub — https://raw.githubusercontent.com/apache/kafka/4.4/clients/src/main/java/org/apache/kafka/clients/producer/ProducerConfig.java — primary (source code)
58. Broker Configs (4.4) — ASF — https://kafka.apache.org/44/configuration/broker-configs/ — official
59. Introduction (4.4) — ASF — https://kafka.apache.org/44/getting-started/introduction/ — official
60. Hands-free Kafka Replication — Confluent blog — https://www.confluent.io/blog/hands-free-kafka-replication-a-lesson-in-operational-simplicity/ — secondary (vendor, by Kafka committer)
61. KIP-345 entry, Kafka Options Explorer (via search) — Conduktor — https://kafka-options-explorer.conduktor.io/kip/345/ — secondary — **retrieved 2026-12-03**

---

## G. Fetch failures and limitations

| # | URL | Error / limitation | Mitigation |
|---|---|---|---|
| G1 | https://kafka.apache.org/44/connect/overview/ | HTTP 404 Not Found | Searched instead; used 4.3 connector guide and 3.3 user guide [50] |
| G2 | https://cwiki.apache.org/confluence/display/KAFKA/Kafka+Improvement+Proposals | Fetched, but 554,853 characters. The adopted-KIP/release table wasn't in the first 100k, and I didn't page further. | Used per-release announcements and the downloads page [1][3–6][10–12] |
| G3 | https://kafka.apache.org/community/downloads/ (offsets 55000 and 100000) | Page doesn't list KIPs per release; only feature phrases for 2.4, 2.5, 2.8 and 3.0 | KIP versions for 480/345/106 left as UNCERTAIN (E) |
| G4 | https://docs.spring.io/spring-kafka/docs/2.9.x/reference/html/ | WebFetch truncated before the dead-letter section | Downloaded with curl and grepped: 2.9.13 says `<originalTopic>.DLT` |
| G5 | https://docs.spring.io/spring-kafka/reference/3.0/kafka/annotation-error-handling.html | curl returned a 196-byte body (likely redirect or not found) | Used 3.1 and 3.2 pages (both `.DLT`) and 3.3 (`-dlt`) [38] |
| G6 | https://www.confluent.io/blog/simplified-robust-exactly-one-semantics-in-kafka-2-5/ | Fetched, but the content didn't cover KIP-447 (it covered 0.11 EOS) | Used the KIP-447 page [26] |
| G7 | https://kafka.apache.org/44/javadoc/.../KafkaConsumer.html | Truncated at 100k of 206k characters; static-membership section not read | Used KIP-345 [29] |
| G8 | https://cwiki.apache.org/confluence/spaces/KAFKA/pages/255070434/KIP-932+Queues+for+Kafka | Truncated at 100k of 226k characters | Core design captured; config names cross-checked against broker docs [58] |
| G9 | Local grep on downloaded broker-configs HTML | Regex exceeded the 120 s tool timeout and was moved to the background. `min.insync.replicas` text was extracted; `default.replication.factor` default was not. | Left UNCERTAIN (E7) |
| G10 | Session | Research paused by a usage-limit stop and resumed on 2026-12-03. No searches were repeated; one new search ([61]) was made after resuming. | Dates recorded per source |
