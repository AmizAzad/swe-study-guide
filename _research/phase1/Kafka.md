# Inventory: Apache_Kafka_29Dec25.pdf (4 pages)

Source text: `scratchpad\text\Apache_Kafka_29Dec25.txt` (190 lines, read in full). Images: `Apache_Kafka_p1_0.png`, `Apache_Kafka_p2_0.png` (both viewed).
Evidence tags: TRACE = read and reasoned; KNOW = from general knowledge (training data to mid-2026), **verify in Phase 2**. No web research was done. The Java snippet wasn't compiled (no Kafka client jar available offline); its compile error is clear from reading.

---

## 1. One-line description

A short primer on Apache Kafka core concepts (topics, partitions, offsets, brokers, replication/ISR, producers and acks, keys, consumers and consumer groups, offset commits, delivery semantics), followed by a longer section on ZooKeeper's role in pre-KRaft Kafka and a tiny Java producer example. It doesn't cover KRaft, which since Kafka 4.0 is the only metadata mode.

---

## 2. Topic index (every page accounted for)

| Pages | Topic | Subtopics |
|---|---|---|
| 1 | Intro and core concepts | What Kafka is; **Topics** (stream of data, table analogy, identified by name); **Partitions** (parallelism, per-partition ordering, offsets, immutability) + image "Anatomy of a Topic"; **Brokers** (integer IDs, bootstrap to any broker); **Replication factor** (ideally 3, tolerates N−1 failures); **Partition leader**; **ISR**; **Producers** (topic + one broker, automatic routing); **Acknowledgment**: acks=0, acks=1 |
| 2 | Core concepts (cont.) | acks=all; **Message keys** (same key → same partition, ordering); **Consumers** (pull, per-partition order, parallel across partitions); **Consumer groups** (exclusive partitions, consumers ≤ partitions) + image "Kafka Cluster / Consumer Group A / B"; **Consumer offsets** (`__consumer_offsets`); **Delivery semantics** (at-most-once, at-least-once, exactly-once); **What is ZooKeeper**; **Why Kafka needed ZooKeeper** (broker discovery, leader election, metadata consistency…) |
| 3 | ZooKeeper responsibilities (pre-KRaft) | (cont.) failure detection, distributed config; 1. Broker registration/discovery (ephemeral znodes); 2. Controller election (`/controller` ephemeral znode); 3. Topic/partition metadata storage (topics, partition counts, replica assignments, ISR); 4. Partition leader election; 5. Consumer-group coordination in the old consumer API (moved into brokers later); heading "ZooKeeper Internal Concepts Relevant to Kafka" |
| 4 | ZooKeeper internals + startup + client example | Znodes (persistent, ephemeral, sequential); Watches; ZooKeeper ensemble (3 or 5 nodes, majority quorum, split-brain); Kafka startup flow with ZooKeeper (6 steps); "Java Illustration: Kafka Client Does NOT Talk to ZooKeeper" producer code + 3-bullet explanation |

Split by content: about 50% core concepts (p1–2), about 50% ZooKeeper (p2–4). Most of the second half is historical as of Dec 2026.

---

## 3. Artifacts

### 3a. Images
| Page | What it shows | Adds info beyond the text? |
|---|---|---|
| 1 (`Apache_Kafka_p1_0.png`) | "Anatomy of a Topic": three partitions (0, 1, 2) drawn as append-only logs with cells numbered from offset 0. Partition 0 and 2 run to offset 12, partition 1 to 9; dashed cells are the next writes; "Writes" arrows point at each tail; an axis runs "Old → New". This is the standard figure from the official Kafka documentation (KNOW). | **Yes.** It makes concrete that each partition has its own independent offset sequence, partitions grow at different rates, and writes only append at the tail. The text only says "incremental id". Good basis for an animated log simulator. |
| 2 (`Apache_Kafka_p2_0.png`) | "Kafka Cluster" with Server 1 (P0, P3) and Server 2 (P1, P2); Consumer Group A (C1, C2) and Consumer Group B (C3, C4, C5, C6), arrows from partitions to consumers. In the standard Kafka-docs figure (KNOW): Group A's C1 gets P0+P3 and C2 gets P1+P2; Group B's four consumers get one partition each. The arrows are hard to trace in this low-res copy. | **Yes.** It shows (a) that **each consumer group independently receives every partition**, which gives pub/sub across groups and queueing within a group (the text never says this explicitly); (b) that one consumer can own several partitions; (c) partitions spread across brokers. Redraw it as an interactive group-assignment simulator. |

### 3b. Tables
None.

### 3c. Formulas and numeric rules
- p1: "With a replication factor of N, producers and consumers can tolerate up to N-1 brokers being down." (oversimplified; see issues)
- p1: replication factor "ideally 3".
- p2: consumers ≤ partitions ("You will not have more consumers than partitions…").
- p4: ZooKeeper ensemble "typically 3 or 5 nodes", "Majority quorum required" (implicit formula: tolerates ⌊(n−1)/2⌋ failures; worth making explicit).

### 3d. Code blocks
1 code block (p4): `KafkaProducerExample`, about 12 lines (Properties, bootstrap servers, String serializers, `KafkaProducer`, `send(new ProducerRecord<>("orders","order-1","created"))`, `close()`). It **does not compile** (see K1).

### 3e. Lists / procedures
- p2–3 "Why Kafka needed ZooKeeper" (5 bullets); p3 "Responsibilities" (5 numbered items); p4 znode types (3), watches (3), ensemble (3), **startup flow (6 ordered steps)**, explanation (3).

---

## 4. Quality issues

### 4a. Outdated as of Dec 2026 (the biggest problem)
| ID | Page | Quote | Problem | Conf |
|---|---|---|---|---|
| O1 | 2–4 | "What is ZooKeeper in the Kafka Ecosystem" … "Kafka Startup Flow with ZooKeeper" … "If ZooKeeper is unavailable, Kafka brokers cannot start" | Half the PDF describes an architecture that **no longer exists in current Kafka.** KRaft (KIP-500, Raft-based controller quorum storing metadata in the internal `__cluster_metadata` log) was declared production-ready in 3.3 (2022). ZooKeeper mode was deprecated in 3.5. **Kafka 4.0 (released 2025) removed ZooKeeper support entirely**; 3.9 was the last release line supporting ZooKeeper and the migration bridge. The PDF says "historically" and "Pre-KRaft" but never explains KRaft: controller quorum, `process.roles=broker,controller`, combined vs dedicated controllers, metadata log and snapshots, KIP-853 dynamic controller quorum, migration path. The page must be reframed as history, and a KRaft section added. | H (KNOW, verify versions and dates in Phase 2) |
| O2 | 2 | "Consumer Groups … Each consumer within a group reads from exclusive partitions" (no mention of rebalancing) | Rebalancing isn't covered at all, except the ZooKeeper-era note on p3. Missing: the group coordinator broker, join/sync, eager vs incremental **cooperative-sticky** rebalancing (KIP-429), **static membership** (`group.instance.id`, KIP-345), and the **next-generation consumer rebalance protocol KIP-848** (`group.protocol=consumer`, server-side assignment, no global sync barrier), GA in Kafka 4.0 (KNOW). | H (KNOW, verify in Phase 2) |
| O3 | 2 | "You will not have more consumers than partitions otherwise some will always inactive." | Still true for classic consumer groups. Kafka 4.x adds **share groups / "Queues for Kafka" (KIP-932)**, where several consumers can cooperatively consume the same partition with per-record acknowledgement, so the consumers ≤ partitions rule doesn't apply there. Early access in 4.0; check its GA status as of Dec 2026. | M (KNOW, verify in Phase 2) |
| O4 | 2 | "Exactly once: … the complete transaction rollback needs to happen. (Very difficult to achieve)" | Outdated and vague. Since Kafka 0.11 (2017), exactly-once has been built in for Kafka-to-Kafka flows: the **idempotent producer** (`enable.idempotence`, PID + sequence numbers) plus **transactions** (`transactional.id`, `sendOffsetsToTransaction`, consumers with `isolation.level=read_committed`). Kafka Streams uses `processing.guarantee=exactly_once_v2`. For external sinks you still need idempotent writes, outbox, or dedup keys. The PDF should say that instead of "very difficult". | H (KNOW) |
| O5 | 1–2 | acks section (no defaults mentioned) | Since Kafka 3.0 the producer defaults to **`acks=all` and `enable.idempotence=true`** (KNOW). The PDF presents acks=1 as a common "high-performance" choice without saying it's no longer the default. | H (KNOW, verify in Phase 2) |
| O6 | 1 | "only that leader can serve and receive the data for a partition. Other brokers will only synchronize the data with the leader." | Since Kafka 2.4 (KIP-392), consumers can **fetch from the closest follower replica** (`replica.selector.class`, `client.rack`). Writes still go only to the leader. | M (KNOW) |
| O7 | 2 | "Messages are usually assigned to partitions randomly" | Not random. With a key: murmur2(key) mod numPartitions. Without a key: the old round-robin was replaced by the **sticky partitioner** (KIP-480, 2.4) and then uniform-sticky / adaptive (KIP-794, 3.3), which fill a batch per partition before switching. Also missing: adding partitions changes key→partition mapping and breaks per-key ordering for existing keys. | H (KNOW) |
| O8 | — (absent) | — | Not mentioned but now mainstream: **tiered storage** (KIP-405, GA in 3.9; verify), retention and log compaction, Kafka Connect / Streams, Schema Registry (a Confluent component, not Apache Kafka). Decide in Phase 2 how much to add. | M (KNOW) |

### 4b. Factual errors / oversimplifications
| ID | Page | Quote | Problem | Conf |
|---|---|---|---|---|
| F1 | 2 | "Acks=all: Leader + ISRs acknowledgments (No data loss, …)" | "No data loss" holds only with **`min.insync.replicas` ≥ 2** (typically RF=3, min ISR=2) and **`unclean.leader.election.enable=false`**. acks=all waits for the *current* ISR; if the ISR shrinks to just the leader, acks=all behaves like acks=1. Neither `min.insync.replicas` nor unclean leader election is mentioned. | H (KNOW) |
| F2 | 1 | "With a replication factor of N, producers and consumers can tolerate up to N-1 brokers being down." | Reads can tolerate N−1 down. Writes with acks=all and `min.insync.replicas=M` fail with `NotEnoughReplicas` once fewer than M replicas are in sync, so they tolerate only **N−M** failures. | H (KNOW) |
| F3 | 1 | "Each partition of a topic has one leader and multiple ISR depending upon replication factor." | The ISR **includes** the leader, and can shrink to just the leader. p3 itself says "Zero or more followers", which is inconsistent. ISR membership is governed by `replica.lag.time.max.ms`; not explained. | M |
| F4 | 3 vs 3 | §2 "The controller is responsible for: Partition leader election" vs §4 "ZooKeeper: Tracks which broker is leader … Helps reassign leaders" | Internally inconsistent. In ZooKeeper mode the **controller broker** elects partition leaders and writes the result to ZooKeeper; ZooKeeper itself doesn't elect partition leaders. | M (KNOW) |
| F5 | 4 vs 3 | "Kafka clients never interact with ZooKeeper directly" vs §5 "In older Kafka versions: ZooKeeper managed consumer groups" | Contradiction. The old Scala consumer (pre-0.9) and old admin tooling (`kafka-topics.sh --zookeeper`, removed in 3.0) **did** talk to ZooKeeper. Should read "modern clients (Java consumer since 0.9) never…". | M (KNOW) |
| F6 | 1 | "Producers only have to specify the topic name and one broker" / p2 consumers "connect to one broker" | Works, but best practice is several `bootstrap.servers` entries for availability during startup. Clients fetch metadata and then connect to each partition leader directly. "Kafka will automatically take care of routing … and load balancing" is vague. | L |
| F7 | 1 | "Once the data is written to a partition, it can't be changed (immutable)." | True for individual records, but data is **deleted by retention** (`retention.ms` / `retention.bytes`) or **compaction** (`cleanup.policy=compact`), and that isn't mentioned. Offsets are never reused. | M |
| F8 | 1 | "Apache Kafka is a fast, scalable, and fault-tolerant publish-subscribe messaging system." | Commonly described today as a distributed **event-streaming platform** / partitioned commit log. The difference from queues (retention, replay, consumer-owned offsets) is the key interview point and is missing. | L |
| F9 | 2 | "At most once: Offsets are committed as soon as the message is received." | Acceptable. Missing: **auto-commit** (`enable.auto.commit=true`, `auto.commit.interval.ms`) is the default and gives at-least-once-ish behaviour with possible loss or duplication depending on timing. `auto.offset.reset` (earliest/latest) isn't mentioned either. | M |
| F10 | 4 | "Sequential znodes: Ordered coordination when needed" | Vague. Kafka used sequential znodes for notification queues (e.g. ISR-change and config-change notifications). Low value now that ZooKeeper is gone. | L |
| F11 | 4 | "If ZooKeeper is unavailable, Kafka brokers cannot start" | True in ZooKeeper mode. Worth adding: running brokers continued serving reads and writes but couldn't make metadata changes (leader election, topic creation). | L |

### 4c. Bug in code
| ID | Page | Quote | Problem | Conf |
|---|---|---|---|---|
| K1 | 4 | `Properties props = new Properties(); prop.put(…); … new KafkaProducer<>(prop);` | **Compile error**: declared `props`, used `prop` (4 times). Also no imports; the producer isn't in try-with-resources; `send()` is asynchronous with no callback or `get()`, so errors are silently lost (`close()` does flush). Use `StringSerializer.class.getName()` (or `.class`) instead of a string literal, which also avoids the line-wrapped `"…StringSerialize\nr"` glitch. Best-practice extras worth showing: `acks=all`, idempotence (the default since 3.0), a keyed record with a callback. | H (TRACE) |

### 4d. Text-extraction glitches and typos
| Page | Quote | Issue |
|---|---|---|
| 1 | "i.e.; a partition is a part of the topic" | Stray semicolon. |
| 1 | three blank lines after the Partitions bullets | Where the p1 image sits. |
| 2 | "Consumer Groups: Consumer groups are formed by \none or multiple consumers" | The line break comes from wrapping around the p2 image. |
| 2 | "otherwise some will always inactive" | Missing "be". |
| 2 | "there are three possibilities to provide with data received an acknowledgment" | Garbled sentence; rewrite. |
| 2 | "Apache Kafka historically relied on ZooKeeper to manage allowed state" | Probably meant "cluster state" / "shared state"; unclear. |
| 1–2 | "Acks=0", "Acks=1", "Acks=all" | The real config key is lower-case `acks`. |
| 4 | `"org.apache.kafka.common.serialization.StringSerialize\nr"` | Wrapped string literal; won't compile as pasted. |
| 4 | Code lines `prop.put(...)` unindented | Indentation lost. |

### 4e. Thin explanations / missing worked examples
- No worked example of **key → partition hashing** and ordering (e.g. customer-42 always lands on P1).
- No explanation of the **high-water mark**, log-end offset, consumer lag, or `committed` vs `position`.
- **ISR mechanics** (how a replica falls out of the ISR, `replica.lag.time.max.ms`) and **leader failover** are asserted, not shown.
- No **consumer code** example (`poll` loop, `commitSync`/`commitAsync`), though delivery semantics depend entirely on where you commit.
- No **retention / compaction / segment** coverage.
- No **sizing guidance** (how many partitions; partitions cap consumer parallelism within a group).
- Delivery semantics lack a timeline diagram (process → commit vs commit → process with crash points).
- No comparison with JMS / RabbitMQ (relevant given Spring PDF p9's JMS mention).
- Exactly-once explanation is a single vague sentence (see O4).

### 4f. Internal duplicates
- "Kafka will automatically take care of …" phrasing repeated for producers (p1) and consumers (p2).
- Leader-election material appears in both ZooKeeper §2 (controller) and §4 (partition leaders), with the contradiction noted in F4.
- "Broker discovery / failure detection" appears in "Why Kafka needed ZooKeeper" (p2–3), §1 broker registration (p3), and Watches (p4).

---

## 5. Overlaps with other PDFs in the set

| Kafka topic | Kafka page | Other PDF | Page(s) | Note |
|---|---|---|---|---|
| Partition tolerance, replication, consistency trade-offs | 1 (replication/ISR, acks) | Database | 5–7 (CAP theorem; "Partition" = network partition) | **Terminology clash worth flagging on the site:** a Kafka "partition" (a shard of a topic) is not a CAP "partition" (a network split). acks/min.insync.replicas is a concrete C-vs-A dial. |
| Partitioning ≈ sharding | 1 | Database | 13 (sharding, "how data is distributed") | Key-hash partitioning is the same idea as hash sharding. |
| Publish–subscribe | 1–2 | Design_Patterns | 32–33 (Observer pattern) | In-process Observer vs distributed pub/sub. |
| Event-driven microservices, Saga choreography, CQRS | whole | Design_Patterns | 44–49 (microservices; p49 Saga: "each transaction … publishes an event", choreography "requires eventing infrastructure"; CQRS) | Kafka is the usual eventing backbone; cross-link. Also the outbox pattern for exactly-once to DBs (not in either PDF). |
| Messaging in Spring | 4 (Java producer) | Spring | 9 (JMS module) | The Spring PDF has no Spring for Apache Kafka (`KafkaTemplate`, `@KafkaListener`) coverage. A gap for a Java backend guide. |
| Serialization | 4 (StringSerializer) | Java | 20–22 (Java serialization, serialVersionUID) | Kafka uses its own serializers (String, JSON, Avro/Protobuf); a schema-evolution parallel to serialVersionUID. |
| Producer–consumer pattern (in-process) | 1–2 | Code | 7–11 (producer–consumer with wait/notify, Condition) | Conceptual analogue; Java PDF p26–27/30 BlockingQueue is the in-JVM queue. |
| Distributed transactions / idempotency | 2 (delivery semantics) | Database | 8–9 (ACID, transactions) | Exactly-once and idempotent consumers relate to ACID vs eventual consistency. |
| Optimistic locking / idempotent updates | 2 ("database update not duplicate insert") | Java | 52 (optimistic locking) | Supports the at-least-once + idempotent-consumer advice. |

---

## 6. Prerequisites per major topic

| Topic | Prerequisites |
|---|---|
| Topics, partitions, offsets | Append-only log concept, ordering guarantees, basic hashing (for key → partition), sharding idea (Database p13) |
| Brokers, replication, leader/ISR | Distributed-system basics: replication, leader/follower, failure detection, quorum, CAP (Database p5–7) |
| Producers and acks | Network round trips and latency vs durability trade-off, batching, idempotency |
| Consumers, groups, offsets | Pull vs push models, parallelism ≤ partitions, queue vs pub/sub semantics (Observer, Design_Patterns p32–33), committing progress |
| Delivery semantics | Failure modes (crash before or after commit), idempotent operations, transactions (Database p8–9) |
| ZooKeeper / KRaft | Consensus and quorum (majority, split-brain), leader election, Raft basics (for KRaft), ephemeral sessions and watches |
| Java client example | Java basics, `Properties`, try-with-resources, generics, async callbacks / Futures (Java p32–35) |
| Event-driven architecture usage | Microservices, Saga/CQRS (Design_Patterns p44–49) |

---

## 7. Candidate interactive visuals / simulators

1. **Partition-log and offset simulator** (from the p1 image): produce messages with or without a key. Show hash(key) mod P choosing the partition, sticky batching for keyless records, and offsets appending at the tail. Toggle "add a partition" to show existing keys remapping (an ordering hazard).
2. **Consumer-group simulator** (from the p2 image): N partitions across brokers. Add or remove consumers in Group A/B and watch the reassignment, with assignor choice (range / round-robin / cooperative-sticky / KIP-848 server-side). Idle consumers when consumers > partitions; a second group receiving every message; per-partition **lag** bars. Optional "share group" mode (KIP-932) where consumers exceed partitions.
3. **Replication / ISR failover animation**: RF=3 across 3 brokers with leader and followers; set `acks` (0/1/all) and `min.insync.replicas`. Produce, then kill the leader or slow a follower (it drops out of the ISR). Watch the controller elect a new leader. Toggle `unclean.leader.election.enable` to show data loss. Shows the high-water mark moving.
4. **acks trade-off widget**: latency vs durability meter for acks=0/1/all × min.insync.replicas, with "what survives a leader crash right now?"
5. **Delivery-semantics timeline**: consumer steps (poll → process → commit) with a "crash here" button at each point. Shows lost vs duplicated messages under at-most-once and at-least-once, then the transactional read-process-write path for exactly-once.
6. **ZooKeeper vs KRaft architecture toggle**: side-by-side diagrams (brokers + ZooKeeper ensemble + controller broker vs controller quorum + `__cluster_metadata` log). Step through the PDF's 6-step ZooKeeper startup flow against the KRaft startup flow. Add a timeline: 0.11 EOS, 2.4 follower fetch, 2.8 KRaft preview, 3.3 KRaft production-ready, 3.5 ZooKeeper deprecated, 4.0 ZooKeeper removed, KIP-848 GA (dates to verify in Phase 2).
7. **Quorum calculator**: ensemble/controller count (3/5/7) → failures tolerated = ⌊(n−1)/2⌋, with a split-brain demo.
8. **Fixed, runnable producer and consumer snippets** with annotated config (bootstrap servers, serializers, acks, idempotence, callback; consumer poll loop with manual commit) next to the corrected version of the p4 code.
