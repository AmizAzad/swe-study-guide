# Phase 2: System design fundamentals (M16) and networking appendix (M17)

Retrieved 2026-12-02. Inputs: `phase1/Java.md` (p67–68, p73–76 findings F87–F92, O21, O22), `phase1/INVENTORY.md`, and the source PDF text of Java p67–68 and p73–76, extracted read-only with pypdf into the scratchpad. Nothing in `Study_29Dec2025\` was modified.

Tags: FACT = checked against a cited source in this session. DERIVED = arithmetic or reasoning from cited facts. ASSUME / HYPO = not verified. Citations `[n]` refer to section F.

Scope boundaries, so modules don't overlap:
- Isolation levels, indexes, CAP details, sharding mechanics → **M9 Databases** agent. Link from here.
- Kafka internals and delivery semantics → **Kafka** agent.
- Microservice patterns (Saga detail, CQRS, outbox, circuit breaker library usage) → **microservices / Spring Cloud** agents.
- This file covers the cross-cutting layer: method, estimation, scaling, caching, reliability, distributed-systems primitives, case studies, and the networking appendix.

---

## A. Time-sensitive facts

| Fact | Current value | Source # | Retrieved |
|---|---|---|---|
| Current TLS 1.3 specification | **RFC 9846** (July 2026, Proposed Standard). It obsoletes RFC 8446 and also lists RFC 5246 (TLS 1.2), 5077, 6961, 7627 and 8422 | [4] | 2026-12-02 |
| RFC 8446 (TLS 1.3, Aug 2018) | Obsoleted by RFC 9846. Still the most widely cited TLS 1.3 reference | [3][4] | 2026-12-02 |
| SSL 2.0 | Prohibited (RFC 6176, 2011, cited by RFC 7568) | [1] | 2026-12-02 |
| SSL 3.0 | "SSLv3 MUST NOT be used" (RFC 7568, June 2015) | [1] | 2026-12-02 |
| TLS 1.0 / 1.1 / DTLS 1.0 | MUST NOT be used. Moved to Historic. Minimum is (D)TLS 1.2 (RFC 8996, March 2021, BCP 195) | [2] | 2026-12-02 |
| HTTP semantics | RFC 9110 (June 2022, STD 97). Obsoletes RFC 7231 and related documents | [5] | 2026-12-02 |
| HTTP/1.1 messaging | RFC 9112 (June 2022) | [13] | 2026-12-02 |
| HTTP/2 | RFC 9113 (June 2022). Obsoletes RFC 7540. Deprecates the RFC 7540 priority scheme and the `h2c` Upgrade | [11] | 2026-12-02 |
| HTTP/3 | RFC 9114 (June 2022) | [6] | 2026-12-02 |
| QUIC | RFC 9000 (May 2021) | [7] | 2026-12-02 |
| TCP | RFC 9293 (Aug 2022, STD 7). Obsoletes RFC 793 | [8] | 2026-12-02 |
| UUID | RFC 9562 (May 2024). Obsoletes RFC 4122. Defines v6, v7 and v8 | [12] | 2026-12-02 |
| HTTP/3 adoption (W3Techs) | 41.3% of websites ("December 2026" page) | [76] | 2026-12-02 |
| HTTP/2 adoption (W3Techs) | 35.1% of websites (same month). See E3 on methodology | [77] | 2026-12-02 |
| Java `HttpClient` default version | HTTP/2 (API since Java 11) | [71] | 2026-12-02 |
| HTTP/3 in Java `HttpClient` | JEP 517, delivered in **JDK 26**. Opt-in through `HttpClient.Version.HTTP_3`. Default stays HTTP/2. Falls back to HTTP/2, then HTTP/1.1 | [72] (+ search, see G) | 2026-12-02 |
| `Idempotency-Key` HTTP header | Still an Internet-Draft (draft-ietf-httpapi-idempotency-key-header-09, 21 Nov 2026). Not an RFC | [65] | 2026-12-02 |
| `RateLimit` / `RateLimit-Policy` headers | Still an Internet-Draft (draft-ietf-httpapi-ratelimit-headers-12, 20 Nov 2026). Not an RFC | [66] | 2026-12-02 |
| Redis eviction policies | Adds `allkeys-lrm` / `volatile-lrm` (Redis 8.6) and `BLESS` key protection (Redis 8.12) on top of LRU/LFU/random/TTL | [64] | 2026-12-02 |
| AWS Well-Architected Reliability Pillar whitepaper | Marked "for historical reference only". Guidance moved into the main Framework document | [39] | 2026-12-02 |
| AWS Builders' Library URLs | aws.amazon.com/builders-library/* now 301-redirects to builder.aws.com/content/* | [34]–[38] | 2026-12-02 |
| "Latency numbers every programmer should know" | Dean, LADIS **2009** slide [27]. Norvig's table is on a page last maintained around **2014** [28]. Both predate SSD/NVMe-era storage. Treat them as orders of magnitude only | [27][28] | 2026-12-02 |

---

## B. PDF claim verification table (Java PDF p67–68, p73–76)

| PDF file:page | PDF says (short) | Sources say | Verdict | Trusted source & why |
|---|---|---|---|---|
| Java:73 | Network protocols are a set of rules for how devices communicate | Standard definition | correct | General. No dispute |
| Java:73 | HTTP is "the protocol of the internet" between a server and a browser | HTTP is an application-layer protocol used by any client (APIs, gRPC over HTTP/2, service to service), not only browsers. The internet runs many protocols | partly | RFC 9110 [5], gRPC HTTP/2 spec [68] |
| Java:74 | TCP: reliable, connection-oriented, sequential, "ensure data reaches the destination **on time** without duplication" | TCP provides a "reliable, in-order, byte-stream service". It gives **no timing guarantee**: retransmission timeouts are computed dynamically. It works in bytes, not "packets" | partly (the timing claim is wrong) | RFC 9293 [8], the current TCP standard |
| Java:74 | IP routes packets. "TCP aligns them in the right order" | IP is connectionless with "no end-to-end delivery guarantees". TCP resequences | correct | RFC 1122 [17], RFC 9293 [8] |
| Java:74 | UDP: connectionless, no ack, no ordering, "hence faster than TCP/IP", used for streaming and by WebRTC | Delivery and duplicate protection are not guaranteed [9]. "TCP/IP" is the name of the whole suite, and UDP is part of it [17]. UDP has less overhead and no handshake or retransmission stalls, but is not inherently "faster". UDP now also carries QUIC/HTTP/3 [7] | partly | RFC 768 [9], RFC 1122 [17], RFC 9000 [7] |
| Java:74, 76 | WebRTC "Uses UDP connection" (P2P) | WebRTC prefers UDP, but endpoints MUST support ICE-TCP candidates and TURN over TCP/TLS. Data channels are SCTP over DTLS. WebRTC needs an application-defined signalling channel and STUN/TURN servers, so it is not purely peer-to-peer | partly | RFC 8835 [22] (normative WebRTC transport spec), MDN [26] |
| Java:74 | FTP uses two TCP connections, data and control | Correct: control carries commands and replies (including USER/PASS). Files travel "only via the data connection" | correct | RFC 959 [19] |
| Java:74 | FTP control connection carries passwords "to ensure data retrieval in case of data loss" | No. FTP has "no provision for detecting bits lost" and leaves error control to TCP. Restart markers handle host or process failures. The control connection does not guarantee delivery | wrong | RFC 959 [19] |
| Java:74 | SFTP = "Secure File Transfer Protocol" using public-key encryption | SFTP is the **SSH File Transfer Protocol**, a subsystem that runs over an SSH secure channel. It is not FTP with security added (that is FTPS). It never became an RFC: draft-ietf-secsh-filexfer-13 has expired | partly (name and lineage wrong) | IETF draft [25] |
| Java:74 | HTTPS = secure HTTP via encryption | HTTPS is HTTP over TLS. It provides confidentiality, integrity and server authentication, not encryption alone. RFC 2818 is now obsoleted by RFC 9110 | correct but incomplete | RFC 9110 [5] (obsoletes 2818) |
| Java:74 | **"Secure Socket Layer (SSL)"** presented as a current security protocol | SSL 2.0 is prohibited and SSL 3.0 "MUST NOT be used" [1]. TLS 1.0/1.1 also MUST NOT be used, with TLS 1.2 as the minimum [2]. Current: TLS 1.3 (RFC 9846, 2026) [4]. "SSL" survives only as a colloquial name (e.g. "SSL certificate") | **outdated** (high severity) | RFC 7568 [1], RFC 8996 [2], RFC 9846 [4]: IETF normative documents |
| Java:74 | SNMP monitors network devices | Correct at this level. Not checked against SNMP RFCs (out of scope for a Java guide) | correct (not deeply verified) | RFC 1122 lists SNMP as a support protocol [17] |
| Java:74 | ICMP diagnoses connectivity, sends error messages and congestion information | ICMP gives "feedback about problems", not reliability. RFC 1122 lists error reporting, congestion reporting and redirects | correct | RFC 792 [18], RFC 1122 [17] |
| Java:74 | "Open Systems **Interface** (OSI)" | **Open Systems Interconnection**, Basic Reference Model (ITU-T X.200) | wrong | ITU-T X.200 [24] |
| Java:74–75 | OSI 7 layers with per-layer duties (e.g. L2 "create and terminate a connection", L6 "file-level security… encrypt") | The layer names are right. Several duty descriptions are loose (L2 framing is usually connectionless on Ethernet. In practice TLS sits between L4 and L7, not in a "presentation layer"). RFC 1122 says strict layering "is an imperfect model" and the Internet application layer merges OSI L6 and L7 | partly | RFC 1122 [17] for Internet layering. X.200 [24] for names only. Per-layer OSI text **not** checked against X.200 body (E7) |
| Java:75 | Internet model = 4 layers: Application, Transport, Internet, Link | Matches RFC 1122 §1.1.3 | correct | RFC 1122 [17] |
| Java:75 | Link layer "independent of underlying network architecture and hardware" | Wrong direction: the link layer is the one that interfaces with the directly connected network (media access). The *Internet* layer is what makes the upper layers independent of it | wrong | RFC 1122 [17] |
| Java:75 | Transport: "major protocol TCP… ensures data delivered… in-order" | Ordering is a TCP property. UDP (and QUIC per-stream) also live here | partly | RFC 1122 [17], RFC 9000 [7] |
| Java:76 | "HTTP: Always maintains 1 connection for data transfer in the form of packets" | HTTP/1.1 connections are persistent by default, and clients may open several (RFC 9112 §9.3–9.4). HTTP/1.x suffers application-layer HOL blocking, so clients open multiple connections (RFC 9113). HTTP/2 multiplexes many streams on one TCP connection. HTTP/3 runs over QUIC/UDP. HTTP exchanges messages, not packets | wrong / outdated | RFC 9112 [13], RFC 9113 [11], RFC 9114 [6] |
| Java:76 | FTP data connection may drop. Control connection always maintained | Broadly right: the data connection "does not have to exist at all times". In stream mode it closes per file | correct | RFC 959 [19] |
| Java:76 | SMTP sends, IMAP reads | IMAP accesses and manipulates mail on the server and "does not specify a means of posting mail". Submission uses a protocol such as RFC 6409 (SMTP-based) | correct | RFC 9051 [21] |
| Java:76 | POP3 "downloads the mail and deletes it from server" | Deletion happens only for messages the client marks with DELE and only on a clean QUIT (UPDATE state). Leaving mail on the server is allowed | partly | RFC 1939 [20] |
| Java:76 | WebSocket: two-way, "even the server can initiate a request to client" | The **client** opens the connection with an HTTP Upgrade (101 Switching Protocols). Afterwards each side "can… send data at will". Servers push *messages*, not HTTP requests | partly | RFC 6455 [10] |
| Java:73–76 (O22) | No HTTP/2, HTTP/3/QUIC, TLS handshake, DNS or gRPC | Gap confirmed. Covered in C-N below | gap | [3][4][6][7][11][16][67][68] |
| Java:67 | Point-to-point queue: once retrieved, "the message is typically removed" | True for classic queues after **acknowledgement**, not retrieval. Log-based brokers (Kafka) retain messages and track consumer offsets. Redelivery after a consumer dies past the visibility timeout causes duplicates | partly | AWS BL queue backlogs [38]. Kafka detail → Kafka agent |
| Java:68 | Pub/sub use case "Event Sourcing/Notifications" | Conflates two patterns: event notification is inter-system messaging, while event sourcing makes the event store "the principal source of truth" for a system's own state | wrong (conflation, F92) | Fowler 2017 [78] |
| Java:68 | Benefit "Resilience: message remains safely in the queue until the consumer recovers" | Only with durable queues and enough retention. Backlogs can become "insurmountable". Recovery needs spare capacity (≈2× for an hour after a 1-hour outage). Needs DLQs and age-of-oldest-message alarms | partly | AWS BL [38] |
| Java:68 | Benefit "Performance: producer responds instantly" | Caller latency drops, but end-to-end completion does not. It adds eventual consistency and requires idempotent consumers (duplicates on redelivery) | partly | AWS BL [35][38], Azure saga [43] |
| Java:68 | Benefit "Scalability: add more consumers" | Correct for competing consumers. For partitioned logs it is bounded by the partition count (→ Kafka agent) | correct (with caveat) | [38]. Kafka caveat is ASSUME here and deferred to the Kafka agent |

**Verdict counts (29 rows):** correct 9 (2 with caveats: "not deeply verified" and "with caveat"), correct-but-incomplete 1, partly 12, wrong 4, wrong/outdated 1, outdated 1, gap 1 (a missing topic, not a claim).

---

## C. Content per subtopic

### C1. System design interview method

**Key facts**
- Start from users and requirements, then pick indicators. The SRE book advises starting from what users care about, not what is easy to measure [29]. Use the same rule for non-functional requirements (NFRs).
- Express NFRs as percentiles, not averages: averages hide the tail. Amazon's Dynamo SLAs were set at the **99.9th percentile**, for example "300 ms for 99.9% of requests at 500 rps peak" [48].
- Dean's "back of the envelope" slide: serially reading 30 thumbnails costs 30 seeks × 10 ms + 30 × 256 KB / 30 MB/s ≈ **560 ms**. Parallel reads ≈ **18 ms** ("really more like 30–60 ms" once variance is counted) [27]. He adds that you can't estimate well without knowing how your building blocks are implemented [27].
- A structure that follows from the sources (DERIVED): (1) functional requirements, (2) NFRs as SLOs (latency pXX, availability, durability, consistency), (3) estimates (QPS, storage, bandwidth, memory), (4) API (contract, idempotency, pagination; see C3), (5) data model and access patterns, (6) high-level design, (7) deep dives on the 1–2 hardest parts, (8) bottlenecks, failure modes and evolution.

**Latency reference table** (Dean, LADIS 2009 [27]; Norvig values in brackets where they differ [28])

| Operation | Time |
|---|---|
| L1 cache reference | 0.5 ns |
| Branch mispredict | 5 ns |
| L2 cache reference | 7 ns |
| Mutex lock/unlock | 25 ns |
| Main memory reference | 100 ns |
| Compress 1 KB (Zippy, i.e. Snappy) | 3,000 ns = 3 µs |
| Send 2 KB over 1 Gbps | 20,000 ns = 20 µs |
| Read 1 MB sequentially from memory | 250,000 ns = 250 µs |
| Round trip within the same datacenter | 500,000 ns = 0.5 ms |
| Disk seek | 10 ms [Norvig: 8 ms] |
| Read 1 MB sequentially from disk | 20 ms |
| Packet CA → Netherlands → CA | 150 ms [Norvig: "US to Europe and back" 150 ms] |

Age: the slide is from 2009 and Norvig's page dates from 2001–2014. Spinning-disk numbers are obsolete for SSD/NVMe. Memory and network ratios still hold to an order of magnitude. Teach ratios, not absolutes (see E4).

**Trade-offs**
- Fixing requirements too early prevents exploration, and too late leads to an unfocused design. Interviewers reward explicitly stated assumptions.
- Estimation precision: one significant figure is enough. The goal is to choose between designs (Dean's 560 ms vs 18 ms), not to forecast.

**Worked example: back-of-envelope (DERIVED)**
- 100 M writes/day ÷ 86,400 s ≈ **1,160 writes/s** on average. Peak at about 2–3× ≈ 3,000/s.
- At a 10:1 read ratio that is about 11,600 reads/s average, ~30k/s peak.
- 5 years × 365 × 100 M ≈ 1.8 × 10¹¹ rows. At ~500 B each ≈ **91 TB** before replication. With RF = 3, about 275 TB.
- Availability: 99.9% allows 43.2 min/month of downtime, and 99.99% allows ~52.6 min/year (the SRE book's figure) [30].
- Little's law (L = λ × W, standard queueing result, not sourced here): 2,000 rps × 200 ms = 400 requests in flight. That sizes thread pools and connection pools, and shows why virtual threads help I/O-bound services (link to M5).

**Common mistakes**
- Designing before asking about the read/write ratio, data size and consistency needs.
- Quoting average latency. Ignoring the tail and fan-out (a request touching 100 backends is likely to hit someone's p99).
- Using the 2009 disk-seek numbers as if they were current hardware.

**Senior interview angles**
- Turn every "it should be fast/available" into an SLI/SLO with a percentile and a window [29].
- Say what you would measure before optimising.
- Spend time on one or two deep dives that carry the risk, not an even skim of everything.

**Interactive visual:** *Back-of-envelope calculator.* Inputs: DAU, actions per user, read:write ratio, object size, retention years, replication factor, peak factor. Outputs: average/peak QPS, storage, bandwidth, cache size for the hot 20%. A toggle switches between 2009 disk and "modern SSD (unverified)" latency presets, labelled as such. A second widget, the *latency ladder*, puts the table on a log scale with a "scale to human time" mode (1 ns = 1 s).

---

### C2. Scalability: vertical vs horizontal, stateless services, load balancing

**Key facts**
- Load balancers route only to healthy targets and stop when a target fails health checks [40].
- **L7 vs L4 (AWS example):** an Application LB (L7) evaluates listener rules and then picks a target, round robin by default. A Network LB (L4) picks a target by **flow hash** (protocol, source/destination IP and port, TCP sequence number) and pins each TCP connection to one target for its lifetime [40]. ALB multiplexes many client requests onto backend connections and adds `X-Forwarded-For/Proto/Port` [40].
- DNS in front of LBs: ELB DNS records use a 60 s TTL so node IPs can be remapped [40].
- **Algorithms (nginx):** weighted round-robin (default), `least_conn`, `ip_hash`, `hash $key consistent` (ketama), `random two [least_conn]` (power of two choices), `least_time`. Passive health checks: `max_fails`/`fail_timeout`, defaulting to 1 failure and 10 s [62].
- **SRE view:** simple round robin can leave a **2× CPU spread** between backends because query costs and machines differ. Least-loaded RR can "sinkhole" traffic to a backend that fails fast, unless recent errors count as load. Weighted RR using backend-reported utilisation narrowed the spread [33]. "Lame duck" state lets a task drain cleanly. Deterministic subsetting limits connection fan-out [33].
- Statelessness: Azure warns against relying on client–server affinity for session state in a web farm [42]. AWS lists stateless services among reliability practices [39].
- Measure capacity in resources (CPU), not QPS, because query cost changes over time [32].

**Trade-offs**
- L4: cheaper, protocol-agnostic, keeps long connections (gRPC, WebSocket) pinned. That can unbalance load when connections are long-lived. L7: content routing, TLS termination, retries and observability, at the cost of more CPU and a parse step.
- Sticky sessions (`ip_hash`) are simple but break even distribution and failover. Prefer external session state.
- Vertical scaling is simplest and avoids distribution, but has a ceiling and a single failure domain. Horizontal scaling needs stateless tiers and partitioned data (→ M9 sharding).

**Worked example (DERIVED):** 30k peak rps, a service instance handles 1,500 rps at 60% CPU target → 20 instances, plus N+2 for zone loss, about 23. With 3 zones and cross-zone balancing off, an uneven 2/8 target split gives 25% vs 6.25% per target (AWS's own example [40]).

**Common mistakes:** health checks that only test the process and not its dependencies (or, the other way round, deep checks that cascade-fail the whole fleet). Long-lived gRPC connections behind an L4 LB with no client-side balancing. Ignoring connection-count limits.

**Senior angles:** why round robin is not enough at scale [33]. Power-of-two-choices. LB-side vs client-side balancing (gRPC). Draining or lame-duck during deploys.

**Interactive visual:** *LB algorithm race.* N backends with heterogeneous speeds, plus a request stream with mixed costs. Toggle RR / least-conn / P2C / weighted and watch per-backend CPU and p99 bars. A "kill backend" button shows health-check detection delay and the sinkhole effect.

---

### C3. Caching

**Key facts**
- **Cache-aside:** read the cache. On a miss, read the store and populate the cache. On a write, **update the store, then invalidate the cache** (in that order). Deleting first opens a window that re-caches stale data [42]. Cache-aside does not guarantee consistency, and readers may see stale data between write and next read [42].
- **Read-through / write-through / write-behind:** some caches provide these natively [42]. Write-through updates cache and DB on every write, so reads are never stale, but writes pay two trips, new nodes start empty, and unread data churns the cache. Lazy loading pays a 3-trip miss penalty but survives node loss. Adding a TTL mitigates both [41].
- Facebook memcache: a "demand-filled look-aside cache". Writes **delete** keys rather than update them, "because deletes are idempotent" [45].
- **Thundering herd and stale sets: leases.** Memcache returns a lease token on a miss, at most "once every 10 seconds per key". Other requesters wait and retry. Peak DB query rate for herd-prone keys fell from **17K/s to 1.3K/s** [45]. Leases also prevent stale sets after reordered concurrent updates [45].
- **Gutter pool:** about 1% of memcached servers take over for failed ones with short-lived entries. This reduced client-visible failures by 99% [45].
- **Request coalescing** (one pending fetch per key), **soft vs hard TTL** (refresh at soft, serve stale until hard if downstream fails), **negative caching** with its own TTL, and the danger of a service becoming "addicted" to its cache, so that a cache flush overloads dependencies [36].
- **Probabilistic early expiration ("XFetch"):** Vattani, Chierichetti & Lowenstein, PVLDB 8(8) 2015 [46]. Regenerate before expiry with a probability that rises as expiry approaches. Paper indexed, not read in full (see G).
- **Eviction:** Redis approximates LRU by sampling (`maxmemory-samples`, default 5). LFU uses Morris-style log counters with decay. `allkeys-lru` is the suggested default for Pareto-like access [64].
- **HTTP/CDN caching:** `stale-while-revalidate` serves stale content while revalidating in the background. `stale-if-error` serves stale content on 500/502/503/504 [23]. A 301 and a 308 are "heuristically cacheable" [5], which matters for URL shorteners (C11).

**Trade-offs:** freshness vs load. Local (in-process, e.g. Caffeine) vs external (Redis): local is faster but each node holds different data, and downstream load scales with fleet size. External is shared but adds a fleet to operate [36]. Write-through vs write-behind: durability risk if the cache dies before flushing (ASSUME, general knowledge). The AWS sources describe only lazy loading and write-through, and Azure only names write-behind.

**Worked example (DERIVED):** cache 1 ms, DB 20 ms, hit ratio 90% → mean ≈ 0.9 × 1 + 0.1 × 21 = **3 ms**, and DB load is cut 10×. At 99% hit ratio, ~1.2 ms with 100× less DB load. A cold cache after a flush means 10–100× DB load: the cache has become a hard dependency [36].

**Common mistakes:** deleting the cache before writing the DB [42]. Caching nulls forever, or never caching negatives [36]. Same TTL on every key, so keys expire together (add jitter: [34] applies jitter to timers generally). No herd protection on hot keys. Treating the cache as the source of truth.

**Senior angles:** walk through the stale-set race and how leases fix it [45]. Explain why delete beats update [45]. Cache warm-up and gradual traffic ramp [31]. Measure hit ratio with `keyspace_hits / (hits + misses)` [64].

**Interactive visual:** *Cache hit/miss flow with race replay.* Animate read-miss → DB → set, and write → DB → delete. Step through two interleaved clients to show the stale-set race, then turn on "leases" and replay. A herd slider (concurrent misses on one key) compares no protection, coalescing, leases and XFetch, plotting DB QPS.

---

### C4. Consistent hashing and partitioning (system-design view; shard mechanics → M9)

**Key facts**
- Karger et al. (STOC 1997) introduced consistent hashing for web caches. Caches ("buckets") and items map to the unit interval, and an item goes to the **closest** bucket. Each bucket is replicated at about κ·log C random points for balance. The "smoothness" property: adding or removing a cache moves only the minimum fraction of objects needed to stay balanced [47].
- Dynamo uses a ring plus **virtual nodes** (tokens). When a node fails, its load spreads evenly. When a node joins, it takes roughly equal load from all others. The virtual-node count is set by capacity, to handle heterogeneous hardware [48].
- Dynamo quorum: N replicas, R/W read/write quorums. R + W > N "yields a quorum-like system". The common config is **(3,2,2)**. Latency is set by the slowest of the R or W replicas [48].
- Production use: nginx `hash $key consistent` (ketama) [62]. Discord routes requests by channel ID with consistent hashing so request coalescing works [74].

**Trade-offs:** mod-N hashing is simple but remaps almost everything on resize. A ring with vnodes needs metadata and gossip. Hot keys still land on one node: consistent hashing balances *keys*, not *load*.

**Worked example (DERIVED):** 4 → 5 nodes. Under mod-N, a key stays only if k mod 4 = k mod 5, which is 4 of every 20 keys, so **80% move**. With consistent hashing, about 1/5 = **20%** move. With 3 nodes and 1 point each, arc sizes vary widely. With ~100–200 vnodes per node, the spread narrows (ASSUME on exact counts. Show it empirically in the widget).

**Common mistakes:** forgetting replicas must land on *distinct physical* nodes (Dynamo's preference list skips duplicates, ASSUME from paper structure). Assuming the ring fixes hot partitions (Discord still had them [73][74]).

**Senior angles:** vnodes vs fixed partition counts (Kafka, Cassandra tokens; link M9 / Kafka). Rendezvous or jump hashing as alternatives (not sourced in this session; mention only as "further reading"). Quorums are **not** linearizable on their own (see C7) [53].

**Interactive visual:** *Consistent-hashing ring.* Add or remove nodes, adjust the vnode slider, and drop 10k keys. Show the percentage moved vs a mod-N baseline and a per-node load histogram. An R/W/N panel shows which replicas answer.

---

### C5. Replication, queues for decoupling, backpressure

**Key facts**
- Read replicas scale reads and give redundancy. A single primary writer is a single point of failure for writes. Writes can be buffered in a queue while the primary is unavailable [39]. (Replication lag, failover and isolation → M9.)
- Queues: sustained arrivals above processing rate make latency climb. Recovery needs spare capacity, e.g. roughly **2× capacity for an hour after a 1-hour outage** [38]. Track **age of oldest message**, not just depth. Shuffle-shard per-tenant queues. Use DLQs with alarms. Heartbeat or extend visibility for long work, or you get duplicate processing [38].
- Keep server queues small relative to the thread pool so you reject early, and consider dropping stale (LIFO/CoDel-style) work [31].
- **Backpressure:** Reactive Streams standardises "asynchronous stream processing with non-blocking back pressure". Subscribers signal demand through `request(n)`, and publishers may never exceed it [69]. Java has it as `java.util.concurrent.Flow` since **Java 9**. `SubmissionPublisher` is the JDK implementation, and `defaultBufferSize()` is 256 [70].
- Azure: put a durable queue in front of a throttled service and drain it at a controlled rate. Retries are coordinated with rate limits through `429` + `Retry-After` [44].

**Trade-offs:** a queue converts overload into latency, which helps for bursts and hurts for sustained overload. Bounded queues and rejection give fast failure. Unbounded queues give memory blow-ups and stale work (ties to M5 `ThreadPoolExecutor` queue choice).

**Worked example (DERIVED):** consumer 1,000 msg/s, producer 1,200 msg/s for 10 min → backlog 120k messages. Draining at 1,000 msg/s means 2 extra minutes **only if** the producer drops to 0. At 900 msg/s inbound it takes 20 minutes. This shows why queues "hide" problems [38].

**Common mistakes:** unbounded `LinkedBlockingQueue` executors in request paths. Alarming on depth instead of age. No DLQ. Consumers that aren't idempotent.

**Senior angles:** where to apply backpressure (TCP flow control → HTTP/2 stream windows [11] → app-level `request(n)` [69]). Load shedding vs queueing [31][58].

**Interactive visual:** *Producer–consumer backlog simulator* (pairs with M5's thread-pool simulator V11). Sliders for arrival rate, service rate, queue bound and policy (block / reject / drop-oldest / LIFO). Charts for queue depth, age of oldest and p99 latency.

---

### C6. Reliability: redundancy, SLOs, timeouts, retries, idempotency, rate limiting, degradation

**Key facts: SLOs and error budgets**
- SLI = a quantitative measure of service level. SLO = "a target value or range of values for a service level that is measured by an SLI". SLA = a contract with consequences [29].
- Don't target 100%. Keep an internal SLO tighter than the published one. Have few SLOs. Start loose and tighten [29].
- Error budget = 1 − SLO, e.g. 99.999% leaves 0.001%. While budget remains, releases continue. When it runs out, releases halt and effort goes to reliability [30]. Aggregate (request-based) availability: 2.5 M requests/day at 99.99% allows 250 errors [30].

**Key facts: timeouts, retries, backoff, jitter**
- Set timeouts on every remote call. Pick a downstream latency percentile matching an acceptable false-timeout rate (e.g. p99.9 for 0.1%) [34].
- Retries are "selfish". They multiply across layers: **3 retries × 5 layers ≈ 243×** load at the bottom. Retry at a single point. Cap retries locally with a **token bucket** (the AWS SDK did this from 2016) [34].
- Use capped exponential backoff **with jitter**, and also jitter periodic work. For scheduled jobs, use a consistent per-host offset so problems are reproducible [34].
- SRE: per-request limit of **3 attempts**, per-client retry budget so retries stay under **10%** of requests. Client-side adaptive throttling rejects locally once `requests ≥ K × accepts` (K = 2 preferred) [32].
- Propagate deadlines (remaining time) and cancellation downstream [31]. gRPC has deadlines (`DEADLINE_EXCEEDED`, `grpc-timeout` header) [67][68].
- Jitter formulas (from secondary sources, original AWS post not readable, see G): *Full jitter* `sleep = random(0, min(cap, base·2^attempt))`. *Decorrelated* `sleep = min(cap, random(base, prev·3))`. Full jitter does less work but takes slightly longer [79].

**Key facts: idempotency**
- HTTP: GET, HEAD, OPTIONS and TRACE are **safe**. PUT, DELETE and the safe methods are **idempotent**. A client "SHOULD NOT automatically retry a request with a non-idempotent method" [5]. POST and PATCH are not idempotent.
- AWS: a caller-supplied client token (e.g. EC2 `ClientToken`). Record the token and the mutation **atomically**. On a repeat with the same token, return a *semantically equivalent* response, not "already exists". Same token with different parameters is a validation error. Keep tokens for a bounded time [35].
- Stripe: `Idempotency-Key` header on POST. Saves the status code and body once execution begins, including 500s. Keys can be pruned after ≥24 h. Errors if parameters differ. Recommends V4 UUIDs [59].
- IETF draft: key MUST be unique per payload. Duplicate in flight → **409**. Same key with a different payload → **422** [65].

**Key facts: rate limiting**
- 429 Too Many Requests (RFC 6585): MAY include `Retry-After`. MUST NOT be cached. Servers aren't required to use it [15]. The standard `RateLimit` headers are still a draft [66].
- **Token bucket:** Stripe's request-rate limiter in Redis. Tokens drip in, each request takes one, allowing bursts [58].
- **Leaky bucket:** nginx `limit_req` ("leaky bucket"). `burst` queues excess requests, `nodelay` forwards them immediately. Default reject status is **503** (configurable to 429) [63].
- **Fixed vs sliding window:** fixed windows admit spikes at window boundaries. Cloudflare's sliding-window approximation is `prev_count × overlap + current_count` (e.g. 42 × 0.75 + 18 = 49.5). Over 400 M requests, 0.003% were mis-decided, using two numbers per counter [60].
- Rate limiting (per user) vs **load shedding** (system state). Stripe runs four layers: request rate, concurrency, fleet-usage shedder and worker-utilisation shedder. It fails open on limiter errors and dark-launches limiters [58].

**Key facts: graceful degradation and redundancy**
- Turn hard dependencies into soft ones: serve stale, partial or default data, use circuit breakers, buffer writes in a queue [39]. Degrade quality under load (a cheaper ranking, a cache subset) and test degraded modes regularly [31].
- But: avoid untested *fallback* paths. Amazon prefers making the primary more available, pushing data proactively, or running both paths continuously ("failover" rather than fallback) [37]. See D2.
- Redundancy: DNS requires every zone on at least two servers [16]. Raft/Paxos majorities (C7). Multi-AZ LBs: ALB requires ≥2 AZs [40].

**Trade-offs:** retries raise success under rare failures but amplify overload [34]. Token bucket allows bursts, while leaky bucket smooths output. A sliding window is accurate and cheap but approximate [60]. Fail-open limiters protect availability but not the backend [58].

**Worked example (DERIVED):** token bucket with capacity 10 and refill 5/s. A burst of 20 at t = 0 admits 10 and rejects 10 (429 + `Retry-After: 2`). Then a steady 5/s is admitted. Error budget: 99.9% monthly at 50 M requests/month leaves 50k failed requests. One bad deploy failing 2% of traffic for 1 hour (~70k requests at ~19 rps average) burns **more than the whole month's budget**.

**Common mistakes:** retrying POST without an idempotency key. Retrying at every layer. Backoff without jitter. Timeouts longer than the caller's own deadline. Rate limiting per instance when the limit is global. Returning 500 instead of 429/503 + `Retry-After`. Fallback code nobody tests.

**Senior angles:** derive a timeout from a downstream percentile [34]. Design a retry budget [32]. Defend 409 vs 422 vs replaying the stored response for idempotency [35][59][65]. Distributed rate limiting: Redis plus local token caches, accepting slight overshoot.

**Interactive visuals:**
1. *Token-bucket / leaky-bucket / window simulator.* Choose an algorithm, set capacity and refill, and fire request patterns (burst, steady, boundary-straddling). Show the accept/reject timeline and why a fixed window lets 2× through at the boundary.
2. *Retry storm visualiser.* Layers × retries per layer, with a jitter on/off toggle. Plot the bottom-layer load (243× example) and the synchronised spikes without jitter.
3. *Error-budget burn-down.* Pick an SLO and traffic, inject incidents, and watch the budget drain and the release gate flip.

---

### C7. Distributed systems primitives

**Consistency models (summary only; transaction isolation → M9)**
- Jepsen: strict serializable, serializable, linearizable and sequential **cannot be totally available** in an asynchronous network. Causal, PRAM and read-your-writes are at most **sticky available**. Weaker ones (monotonic reads/writes, writes-follow-reads) can be totally available [56].
- Linearizability makes a replicated system look like a single copy in real-time order. Eventual consistency only promises convergence [53]. **Quorum reads/writes alone are not linearizable** (Kleppmann's notes give a counter-example) [53].

**Consensus: Raft and Paxos**
- Raft is designed to be understandable and equivalent to Paxos in fault tolerance and performance. It makes progress with any **majority**. A 5-server cluster tolerates 2 failures and stops (not wrong answers) beyond that [50].
- Leader election: randomised election timeouts "from a fixed interval (e.g., 150–300ms)" make split votes rare [49]. A voter grants only to candidates whose log is "at least as up-to-date". An entry is committed once replicated on a majority [49]. Timing requirement: **broadcastTime ≪ electionTimeout ≪ MTBF**. Broadcast takes 0.5–20 ms, so election timeouts land around 10–500 ms [49].
- Paxos: roles are proposers, acceptors and learners. Phase 1 is prepare(n) / promise not to accept lower numbers. Phase 2 is accept(n, v), where v is the value of the highest-numbered proposal reported by a majority [51]. Lamport's abstract says that in plain English it "is very simple" [51]. Progress needs a distinguished proposer (leader) (ASSUME: from the paper's §2.4 heading, text not extracted in full).
- Majority quorums: ⌈(n+1)/2⌉. Three nodes tolerate 1 failure and five tolerate 2. Four nodes still tolerate only 1 [53].
- 2PC: the coordinator is a single point of failure. Participants that voted yes block until it recovers. A fault-tolerant variant runs the votes through consensus (Paxos Commit, Gray & Lamport 2006) [53].

**Clocks**
- Physical clocks drift. NTP can **step** a clock backwards or forwards [53]. Java tie-in: `System.currentTimeMillis()` is a time-of-day clock that can jump, while `System.nanoTime()` is **monotonic**. Use `nanoTime()` for elapsed time [53].
- Lamport clocks: if a → b then L(a) < L(b), but not the converse, so they can't detect concurrency. Used as a tiebreaker they give last-writer-wins [53]. Lamport's 1978 paper's main point was that this total order can implement any distributed state machine [52].
- Vector clocks: compare component-wise. If neither vector dominates, the events are concurrent [53]. Dynamo uses vector clocks for versioning [48].

**Leader election and distributed locks (both views in D1)**
- Kleppmann: for *correctness* locks, a lease can expire during a GC or other process pause, so two clients both act. The fix is **fencing tokens**, monotonic numbers checked by the storage. Redlock can't generate them and relies on timing assumptions (bounded delay, pauses, clock drift). Use a single Redis for efficiency locks, and ZooKeeper/consensus plus fencing for correctness [54].
- antirez: the pause problem affects every auto-release lock. A store that can check monotonic tokens is already linearizable. Random tokens with check-and-set work. Redlock needs only roughly equal clock *rates* and checks elapsed time after acquiring [55].

**Unique IDs**
- UUIDv4: 122 random bits. **UUIDv7**: 48-bit Unix-ms timestamp plus random/counter bits. RFC 9562 says implementations "SHOULD utilize UUIDv7 instead of UUIDv1 and UUIDv6". Non-time-ordered UUIDs have poor index locality, with up to an "order of magnitude" difference. UUIDs MUST NOT be used as security capabilities. Prefer v4 with a CSPRNG for security uses [12].
- Snowflake (Twitter 2010): 64 bits made of a 41-bit ms timestamp (custom epoch, ~69 years), a 10-bit machine ID (1,024 machines) and a 12-bit sequence (4,096/ms/machine). IDs are k-sorted within ~1 s and need no coordination. It refuses to generate IDs if the clock goes backwards [57]. Discord uses Snowflakes as message clustering keys [73].

**2PC vs saga** (pattern detail → microservices agent)
- Saga: a sequence of local transactions with **compensating** transactions. Pivot = point of no return. Steps after the pivot must be retryable and idempotent. Choreography vs orchestration. **No isolation**, so lost updates, dirty reads and fuzzy reads can happen. Countermeasures: semantic lock, commutative updates, pessimistic view, reread, version file [43]. This directly contradicts the PDF's "Saga ACID" note (DP p49, flagged in Phase 1).

**Trade-offs:** consensus gives safety without timing assumptions but costs a majority round-trip per write and minority unavailability. Leases and locks are cheap but timing-dependent. v7 vs Snowflake: v7 is standard, 128-bit and needs no machine-ID allocation. Snowflake is 64-bit and fits a `long`, but needs worker-ID management.

**Worked examples (DERIVED):** Snowflake throughput = 4,096 IDs/ms → ~4.1 M IDs/s per worker. 2⁴¹ ms ≈ 69.7 years. UUIDv7's 48-bit ms field lasts until ~year 10889. Raft with 150–300 ms timeouts means leaderless time after a crash is roughly 150–300 ms plus one election round (Raft Figure 16 shows the distribution) [49].

**Common mistakes:** measuring durations with `currentTimeMillis()`. Using Redis `SETNX` with TTL as a correctness lock with no fencing. Even-sized clusters. Assuming quorum = linearizable. Calling sagas ACID. UUIDv4 primary keys on B-tree clustered indexes at high insert rates [12].

**Senior angles:** "Design a lock service": discuss fencing [54]. "Why 5 nodes, not 4?" [53]. Choosing an ID scheme for a sharded DB: sortability, size, coordination [12][57]. Explaining FLP informally: consensus needs partial synchrony, so Raft uses timeouts for liveness only (ASSUME: FLP not fetched).

**Interactive visuals:**
1. *Raft step-through:* 5 nodes, randomised timers, kill the leader, partition the network, watch terms, votes and commit index.
2. *Lamport vs vector clock playground:* draw messages between 3 processes and see L() and V() values. The widget flags concurrent pairs that Lamport can't detect.
3. *Lock + GC-pause timeline:* client 1 pauses, its lease expires, client 2 writes, client 1 resumes. Toggle fencing tokens to see storage reject the stale write.
4. *ID anatomy:* bit-field explorer for UUIDv4, UUIDv7 and Snowflake, plus a B-tree insert-locality animation (random vs time-ordered).

---

### C8. Networking appendix: TCP vs UDP, handshakes, connection reuse

**Key facts**
- TCP: "reliable, in-order, byte-stream service". 3-way handshake SYN → SYN-ACK → ACK. The active closer waits in TIME-WAIT for 2×MSL (MSL = 2 min, so 4 min). No latency guarantee [8].
- UDP: minimal, with ports and a checksum. "delivery and duplicate protection are not guaranteed" [9].
- IP is a best-effort datagram service. ICMP reports problems "not to make IP reliable" [17][18].
- Connection reuse: HTTP/1.1 is persistent by default. Pipelining exists, but responses must come back in order. Clients should be "conservative when opening multiple connections" [13]. Java `HttpClient` pools connections per instance, and creating a client per request defeats reuse [71].

**Trade-offs:** TCP's ordering causes head-of-line blocking. UDP pushes reliability into the app, or into QUIC.

**Worked example (DERIVED, RTT = 150 ms from [27]):** time until the first request byte reaches the server. TCP handshake 1 RTT + TLS 1.2 full handshake 2 RTT [14] = **450 ms**. TCP + TLS 1.3 (1-RTT [3]) = **300 ms**. QUIC combines transport and TLS handshakes [7], typically 1 RTT = **150 ms** (DERIVED). With 0-RTT resumption, data goes in the first flight [3][7]. Connection reuse removes all of it on later requests.

**Common mistakes:** a new `HttpClient` or connection per call. Ignoring TIME-WAIT port exhaustion on high-churn clients (ASSUME: practical consequence of [8]). Assuming TCP means "on time".

**Interactive visual:** *Connection timeline:* side-by-side swimlanes for HTTP/1.1+TLS1.2, HTTP/2+TLS1.3 and HTTP/3/QUIC (+0-RTT), with a slider for RTT and packet loss.

### C9. HTTP/1.1 vs HTTP/2 vs HTTP/3 and HTTP semantics

**Key facts**
- HTTP/2: binary framing, multiplexed streams on one connection, HPACK header compression, per-stream and per-connection flow control, optional server push. RFC 9113 deprecates RFC 7540's priority scheme (see RFC 9218) and deprecates `h2c` Upgrade. It notes "TCP head-of-line blocking is not addressed by this protocol" [11].
- HTTP/1.1 pipelining "still suffers from application-layer head-of-line blocking", which is why clients open multiple connections [11].
- HTTP/3 over QUIC: in HTTP/2 over TCP, a lost packet stalls all streams. QUIC gives "reliability at the stream level and congestion control across the entire connection". QPACK replaces HPACK. Discovery is through `Alt-Svc: h3=":port"`, with fallback to TCP if QUIC is blocked [6].
- QUIC: streams, flow control, low-latency setup, integrated TLS (RFC 9001), runs over UDP, **connection IDs allow migration** across network paths (client-only in v1) [7].
- Java: `HttpClient` defaults to HTTP/2 [71]. JDK 26 adds opt-in `HTTP_3`. The first request races TCP and QUIC, then `Alt-Svc` is learned, with fallback to HTTP/2 → 1.1. `HTTP_3_URI_ONLY` disables fallback [72].
- Semantics (RFC 9110): safe = GET, HEAD, OPTIONS, TRACE. Idempotent = those plus PUT, DELETE [5]. Status classes 1xx–5xx [5]. 301/302 let user agents change POST to GET, while 307/308 must preserve the method [5]. 301 and 308 are heuristically cacheable [5]. 503 may carry `Retry-After` [5]. 429 comes from RFC 6585 [15].

**Trade-offs:** HTTP/2 makes domain sharding and sprites counter-productive (ASSUME, common practice). HTTP/3 helps on lossy or mobile networks and with migration, but UDP may be blocked or rate-limited by middleboxes, hence fallback [6]. QUIC is in user space, which means more CPU (ASSUME, not sourced here).

**Common mistakes:** "HTTP/2 fixes head-of-line blocking" (only at the HTTP layer [11]). Using 302 for a permanent API move, or 301 when the method must be kept (use 308) [5]. Treating PATCH as idempotent.

**Senior angles:** where HOL blocking lives at each version [6][11]. Why gRPC needs HTTP/2 trailers [68]. LB implications of long-lived multiplexed connections (C2).

**Interactive visual:** *HOL blocking demo:* 6 resources over (a) 1 HTTP/1.1 connection, (b) 6 HTTP/1.1 connections, (c) HTTP/2, (d) HTTP/3. Drop one packet and see which streams stall.

### C10. TLS 1.3, SSL/TLS deprecation, DNS, REST vs gRPC vs WebSocket

**TLS 1.3 key facts** [3] (now RFC 9846 [4])
- Only AEAD ciphers. Static RSA and static DH removed, so all key exchange is forward-secret. Everything after ServerHello is encrypted (EncryptedExtensions). HKDF key schedule. Version negotiation through `supported_versions`. PSK resumption replaces session IDs and tickets. Compression, custom DHE groups and ChangeCipherSpec (except as a compatibility shim) are removed.
- Flow: ClientHello (+key_share, signature_algorithms, [psk]) → ServerHello (+key_share) → {EncryptedExtensions, [CertificateRequest], Certificate, CertificateVerify, Finished} → client {[Certificate, CertificateVerify], Finished} → application data. That is **1-RTT**.
- 0-RTT early data is not forward secret, and there are "no guarantees of non-replay between connections". Only send idempotent requests as early data (DERIVED from [3] + [5]).
- TLS 1.2 full handshake = 4 flights (2 RTT). Abbreviated resumption ≈ 1.5 RTT [14].
- Deprecation timeline: SSL 2.0 prohibited 2011, SSL 3.0 prohibited 2015 [1], TLS 1.0/1.1 prohibited 2021 [2]. TLS 1.3 re-issued as RFC 9846 in 2026 [4].

**DNS key facts** [16]: a hierarchical tree (labels ≤63 octets, names ≤255). Resource records (A, CNAME, MX, NS, SOA…) carry a TTL that bounds resolver caching (0 = no cache). Iterative resolution is mandatory and recursive is optional. Zones delegate through NS records, and every zone must be on at least two servers. Design tie-in: LB DNS TTL of 60 s [40]. Failover by DNS is bounded by TTLs and client caching (ASSUME: client caching behaviour not sourced).

**REST vs gRPC vs WebSocket**
- gRPC: protobuf IDL. Unary, server-streaming, client-streaming and bidirectional RPCs. Deadlines, cancellation and metadata [67]. Carried over **HTTP/2**, using length-prefixed messages and `grpc-status` in **trailers** [68].
- WebSocket: client-initiated HTTP Upgrade → 101, then full-duplex messages from either side [10]. ALB supports the upgrade, but its listener rules and WAF stop applying after it [40].
- REST over HTTP: uniform semantics (safe/idempotent methods, cacheable status codes) that intermediaries understand [5].
- Trade-offs (DERIVED from the above): REST suits public APIs and cacheability. gRPC suits internal low-latency, typed, streaming calls, but needs HTTP/2 end to end and is harder in browsers (ASSUME). WebSocket suits server push and chat, but means stateful connections, sticky LB and custom reconnect logic.

**Common mistakes:** saying "SSL" for current protocols and enabling TLS < 1.2 [1][2]. Accepting 0-RTT for POST [3]. Using WebSocket where SSE or long-polling would do (ASSUME). gRPC behind an L4 LB with one long connection (C2).

**Senior angles:** step through the TLS 1.3 handshake and say what is encrypted when. Explain forward secrecy. Explain 0-RTT replay risk. Explain mTLS (CertificateRequest) for service-to-service [3].

**Interactive visuals:** *TLS 1.3 handshake step-through* (each message with what it carries and which keys protect it, plus a "show TLS 1.2" toggle that adds a round trip). *DNS resolution walk* (stub → recursive → root → TLD → authoritative, with TTL cache hits). *Protocol chooser* (requirements checklist → REST / gRPC / WebSocket / SSE with reasons). Also keep Phase 1's V28 OSI/TCP-IP mapper, corrected: 4-layer Internet model per RFC 1122 and the right OSI name.

---

### C11. Case studies (worked examples, key decisions only)

**URL shortener (DERIVED design; HTTP facts sourced)**
- Requirements: create a short code and redirect. Reads dominate.
- Estimate: 100 M new URLs/day → 1,160 writes/s, 10:1 reads ≈ 11.6k/s average (C1). Code space: base62, 7 chars → 62⁷ ≈ **3.5 × 10¹²** codes.
- ID: counter or Snowflake → base62 (sortable, no collision check) [57], vs random (unguessable, needs a collision check). RFC 9562 warns IDs are not secrets [12].
- Redirect: **301/308** is heuristically cacheable, so browsers and CDNs absorb repeat clicks but you lose per-click analytics. **302/307** reaches you each time [5]. Use 308/307 if the method must be kept [5].
- Cache hot codes with cache-aside [42]. Rate-limit creation [58].

**Rate limiter (sourced)**
- Choose the algorithm: token bucket [58], leaky bucket [63], sliding window [60]. Respond with 429 + `Retry-After` [15]. The `RateLimit` headers are still a draft [66].
- Distributed state in Redis. Fail open. Dark-launch. Keep kill switches [58]. Separate per-user limits from global load shedding [58][32].

**News feed / timeline (partly secondary)**
- The decision is fan-out on write (precompute timelines in Redis) vs fan-out on read, with a hybrid for celebrities. Twitter's QCon 2012 talk "Timelines at Scale" describes inserting tweets into per-user Redis timelines via fan-out using the social graph [75]. Specific thresholds (e.g. "~10K followers") are **unverified** (E5).
- DERIVED estimate: 5,000 tweets/s × average fan-out ~70 ≈ 350k timeline writes/s. A 10 M-follower post means 10 M writes, which is why the hybrid exists.

**Chat (sourced, Discord)**
- 2017: moved from MongoDB (index outgrew RAM at about 100 M messages) to Cassandra. Primary key `((channel_id, bucket), message_id)`. The bucket is ~10 days so partitions stay under ~100 MB. `message_id` is a Snowflake, so messages sort by time. Read/write ratio about 50/50 [73].
- 2023: moved to ScyllaDB. Rust data services do **request coalescing** and **consistent-hash routing by channel_id**. 177 Cassandra nodes became 72 ScyllaDB nodes. p99 historical read went from 40–125 ms to 15 ms, and p99 insert from 5–70 ms to 5 ms. Hot partitions remain a core problem [74].
- Delivery: WebSocket for push [10]. Idempotent client message IDs for retries [35] (DERIVED application).

**Interactive visual:** *Fan-out simulator* (follower distribution with a heavy tail. Toggle push / pull / hybrid threshold. Plot write amplification vs read latency). *Shortener redirect lab* (301 vs 302 with a simulated browser cache showing analytics counts).

---

## D. Conflicts between sources

| # | Topic | View A | View B | Which I trust and why |
|---|---|---|---|---|
| D1 | Redlock / distributed locks | Kleppmann: Redlock is unsafe for correctness. It depends on timing and has no fencing tokens. Use consensus (ZooKeeper) plus fencing [54] | antirez: pauses hurt every lease-based lock. A monotonic-token store is already linearizable, and random tokens with CAS suffice. The timing assumptions are reasonable, and elapsed time is checked after acquisition [55] | **Kleppmann for correctness locks.** Safety that depends on bounded pauses and clocks contradicts the consensus literature's model, where Raft and Paxos don't depend on timing for safety [49][53]. Both agree that pauses are a universal problem. Teach both, and frame it as efficiency locks vs correctness locks |
| D2 | Fallback / graceful degradation | AWS Well-Architected and SRE: degrade gracefully, serve stale or partial data, make hard dependencies soft [39][31] | AWS Builders' Library: avoid fallback. It is rarely exercised and can worsen outages (2001 cache → DB example). Prefer failover that is exercised continuously [37] | **Both, reconciled.** Degraded modes are fine if they are designed in, simple and tested continuously [31][37]. Rarely-run alternate code paths are the risk. Note that [39] itself links to [37] |
| D3 | Cache write path | Azure, Facebook: update the DB, then **delete/invalidate** the cache [42][45] | AWS ElastiCache: **write-through**, i.e. set the cache on write, for fresh reads [41] | Context-dependent. Delete is idempotent and race-safer under concurrent writers [45]. Write-through suits read-after-write needs [41][42]. Both leave races without leases or versioning (DERIVED) |
| D4 | Round robin as default | AWS ALB and nginx default to round robin [40][62] | SRE: simple RR gives up to a 2× CPU spread. Prefer weighted RR [33] | Both are accurate. RR is a reasonable default at small scale. At Google scale, weighted/load-aware wins. Teach as a scale-dependent choice |
| D5 | Retry policy | AWS: retry at a single layer, local token bucket [34] | SRE: 3 attempts per request + a 10% per-client retry budget [32] | Compatible: both cap amplification. Present both as instances of a retry budget |
| D6 | Latency table values | Dean 2009: disk seek 10 ms, CA↔NL 150 ms [27] | Norvig (page ≤2014): seek 8 ms, US↔EU 150 ms, plus an extra "execute instruction 1 ns" row [28] | Dean's slide is the original "numbers everyone should know". Both are dated. Teach orders of magnitude |
| D7 | Consistent hashing formulation | Karger 1997: item → the **closest** bucket point on the unit interval, with ~κ·log C copies per bucket [47] | Dynamo and common teaching: the first node **clockwise** on a ring, with virtual nodes [48] | Equivalent in spirit. Use the ring/vnode formulation in teaching (it matches nginx ketama and Dynamo) and credit Karger for the idea |
| D8 | Rate-limit status code | RFC 6585: 429 for per-user rate limiting [15] | nginx `limit_req` defaults to 503 [63]. Stripe uses 429 or 503 depending on limiter vs shedder [58] | RFC 6585 for per-client limits (429). 503 for system overload shedding [5][58]. Configure nginx `limit_req_status 429` |
| D9 | Idempotency duplicate handling | AWS: return a semantically equivalent response. Parameter mismatch → validation error [35] | IETF draft: in-flight duplicate → 409. Mismatch → 422 [65]. Stripe: replay the saved response, including 500s. Doesn't save if a concurrent conflict occurs [59] | Consistent in intent. The draft isn't an RFC yet, so present the status codes as "emerging convention" |
| D10 | Saga "ACID" (PDF DP p49) | PDF: implies ACID | Azure: sagas lack isolation, with anomalies listed [43] | Azure [43]. Sagas give atomicity through compensation at best, not isolation |

---

## E. Uncertain items (clearly marked)

- **E1. Jitter formulas.** The AWS Architecture Blog post "Exponential Backoff and Jitter" did not render (G). The full/decorrelated formulas come from secondary search results [79]. The Builders' Library [34] confirms jitter as practice but not the formulas. **Verify before publishing exact formulas.**
- **E2. RFC 9846 details.** Taken from the rfc-editor info page (July 2026, obsoletes 8446 and others). The body of RFC 9846 was not read. Assume TLS 1.3 wire behaviour is unchanged from RFC 8446 (ASSUME: a "bis" revision normally clarifies rather than redesigns).
- **E3. W3Techs HTTP/2 (35.1%) < HTTP/3 (41.3%).** Likely because W3Techs counts the highest version supported, but the methodology was not checked. Don't present these as "HTTP/2 usage is falling".
- **E4. Modern latency numbers** (NVMe random read, cross-AZ RTT, etc.) were not sourced in this session. The page should show the 2009 table with an age label, or source modern figures separately.
- **E5. Twitter timeline fan-out specifics** (hybrid threshold, exact Redis scale figures). Search-level only, from secondary write-ups (High Scalability, VMware) [75]. The InfoQ transcript was not read.
- **E6. Vattani et al. (XFetch)**: bibliographic facts only [46]. The algorithm description comes from search summaries.
- **E7. OSI per-layer duty descriptions in the PDF**: only the model's name was checked against X.200 [24]. Layer duties were judged against RFC 1122's Internet model [17], not the X.200 body.
- **E8. Paxos progress / distinguished proposer** and **FLP**: section headings and general knowledge, not quoted text.
- **E9. AWS Builders' Library author names.** Pages display "Marc" [34] and "David" [38]. Full names (Marc Brooker, David Yanacek) are ASSUME.
- **E10. JEP 517 status.** openjdk.org returned 403. "Completed / JDK 26" comes from search snippets plus the inside.java article [72] (written during the EA period, Oct 2025).
- **E11. Java built-in UUIDv7.** Not checked. As far as I know, `UUID.randomUUID()` is v4 only and there is no standard v7 factory through JDK 25 (ASSUME). Verify before claiming either way.
- **E12. SNMP claim (Java p74)** not checked against SNMP RFCs.
- **E13. Practical claims marked ASSUME in section C** (TIME-WAIT port exhaustion, QUIC CPU cost, domain sharding being counter-productive on HTTP/2, gRPC-in-browser difficulty, DNS client caching beyond TTL, vnode counts).

---

## F. Sources

All retrieved 2026-12-02.

1. RFC 7568 — Deprecating Secure Sockets Layer Version 3.0 — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc7568.html — primary
2. RFC 8996 — Deprecating TLS 1.0 and TLS 1.1 — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc8996.html — primary
3. RFC 8446 — The TLS Protocol Version 1.3 — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc8446.html — primary
4. RFC 9846 (info page) — The TLS Protocol Version 1.3 — RFC Editor — https://www.rfc-editor.org/info/rfc9846 — primary
5. RFC 9110 — HTTP Semantics — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc9110.html — primary
6. RFC 9114 — HTTP/3 — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc9114.html — primary
7. RFC 9000 — QUIC: A UDP-Based Multiplexed and Secure Transport — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc9000.html — primary
8. RFC 9293 — Transmission Control Protocol — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc9293.html — primary
9. RFC 768 — User Datagram Protocol — RFC Editor — https://www.rfc-editor.org/rfc/rfc768.html — primary
10. RFC 6455 — The WebSocket Protocol — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc6455.html — primary
11. RFC 9113 — HTTP/2 — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc9113.html — primary
12. RFC 9562 — Universally Unique IDentifiers (UUIDs) — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc9562.html — primary
13. RFC 9112 — HTTP/1.1 — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc9112.html — primary
14. RFC 5246 — The TLS Protocol Version 1.2 — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc5246.html — primary
15. RFC 6585 — Additional HTTP Status Codes — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc6585.html — primary
16. RFC 1034 — Domain Names: Concepts and Facilities — RFC Editor — https://www.rfc-editor.org/rfc/rfc1034.html — primary
17. RFC 1122 — Requirements for Internet Hosts: Communication Layers — RFC Editor — https://www.rfc-editor.org/rfc/rfc1122.html — primary
18. RFC 792 — Internet Control Message Protocol — RFC Editor — https://www.rfc-editor.org/rfc/rfc792.html — primary
19. RFC 959 — File Transfer Protocol — RFC Editor — https://www.rfc-editor.org/rfc/rfc959.html — primary
20. RFC 1939 — Post Office Protocol Version 3 — RFC Editor — https://www.rfc-editor.org/rfc/rfc1939.html — primary
21. RFC 9051 — IMAP Version 4rev2 — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc9051.html — primary
22. RFC 8835 — Transports for WebRTC — IETF / RFC Editor — https://www.rfc-editor.org/rfc/rfc8835.html — primary
23. RFC 5861 — HTTP Cache-Control Extensions for Stale Content — RFC Editor — https://www.rfc-editor.org/rfc/rfc5861.html — primary (Informational)
24. ITU-T X.200 (07/94) — OSI Basic Reference Model — ITU — https://www.itu.int/rec/T-REC-X.200-199407-I/en — primary
25. draft-ietf-secsh-filexfer-13 — SSH File Transfer Protocol — IETF Datatracker — https://datatracker.ietf.org/doc/html/draft-ietf-secsh-filexfer-13 — primary (expired draft)
26. WebRTC protocols — MDN — https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Protocols — official/secondary
27. J. Dean, Designs, Lessons and Advice from Building Large Distributed Systems (LADIS 2009 keynote) — Cornell / LADIS — https://research.cs.cornell.edu/ladis2009/talks/dean-keynote-ladis2009.pdf — primary (slides)
28. P. Norvig, Teach Yourself Programming in Ten Years — norvig.com — https://norvig.com/21-days.html — secondary (author's essay)
29. Service Level Objectives (SRE book) — Google — https://sre.google/sre-book/service-level-objectives/ — book
30. Embracing Risk (SRE book) — Google — https://sre.google/sre-book/embracing-risk/ — book
31. Addressing Cascading Failures (SRE book) — Google — https://sre.google/sre-book/addressing-cascading-failures/ — book
32. Handling Overload (SRE book) — Google — https://sre.google/sre-book/handling-overload/ — book
33. Load Balancing in the Datacenter (SRE book) — Google — https://sre.google/sre-book/load-balancing-datacenter/ — book
34. Timeouts, retries, and backoff with jitter — Amazon Builders' Library — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — official
35. Making retries safe with idempotent APIs (M. Featonby) — Amazon Builders' Library — https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/ — official
36. Caching challenges and strategies (J. Chhabra) — Amazon Builders' Library — https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies — official
37. Avoiding fallback in distributed systems (J. Gabrielson) — Amazon Builders' Library — https://builder.aws.com/content/3EuS9Sakq7L3VLQIF3qzfMfke1Y/avoiding-fallback-in-distributed-systems — official
38. Avoiding insurmountable queue backlogs — Amazon Builders' Library — https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs — official
39. REL05-BP01 Implement graceful degradation — AWS Well-Architected Reliability Pillar — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_mitigate_interaction_failure_graceful_degradation.html — official
40. How Elastic Load Balancing works — AWS docs — https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/how-elastic-load-balancing-works.html — official
41. Caching strategies (lazy loading, write-through, TTL) — AWS ElastiCache docs — https://docs.aws.amazon.com/whitepapers/latest/database-caching-strategies-using-redis/caching-patterns.html (served "Caching strategies for Memcached") — official
42. Cache-Aside pattern — Azure Architecture Center — https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside — official
43. Saga design pattern — Azure Architecture Center — https://learn.microsoft.com/en-us/azure/architecture/patterns/saga — official
44. Rate Limiting pattern — Azure Architecture Center — https://learn.microsoft.com/en-us/azure/architecture/patterns/rate-limiting-pattern — official
45. R. Nishtala et al., Scaling Memcache at Facebook (NSDI 2013) — USENIX — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — paper
46. A. Vattani, F. Chierichetti, K. Lowenstein, Optimal Probabilistic Cache Stampede Prevention, PVLDB 8(8) 2015 — dblp record — https://dblp1.uni-trier.de/rec/journals/pvldb/VattaniCL15.html — paper (bibliographic only)
47. D. Karger et al., Consistent Hashing and Random Trees (STOC 1997) — course mirror, Brown University — https://cs.brown.edu/courses/csci2950-u/f09/papers/chash97stoc.pdf — paper
48. G. DeCandia et al., Dynamo: Amazon's Highly Available Key-value Store (SOSP 2007) — All Things Distributed — https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf — paper
49. D. Ongaro, J. Ousterhout, In Search of an Understandable Consensus Algorithm (Extended Version) — raft.github.io — https://raft.github.io/raft.pdf — paper
50. The Raft Consensus Algorithm (site) — raft.github.io — https://raft.github.io/ — primary
51. L. Lamport, Paxos Made Simple (2001) — Lamport's site — https://lamport.azurewebsites.net/pubs/paxos-simple.pdf — paper
52. L. Lamport, publications page (commentary on "Time, Clocks…", 1978) — https://lamport.azurewebsites.net/pubs/pubs.html — primary
53. M. Kleppmann, Distributed Systems lecture notes (Cambridge, 2021/22) — University of Cambridge — https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf — book/lecture notes
54. M. Kleppmann, How to do distributed locking (2016) — martin.kleppmann.com — https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html — secondary (expert blog)
55. S. Sanfilippo (antirez), Is Redlock safe? (2016) — antirez.com — http://antirez.com/news/101 — secondary (author of Redis/Redlock)
56. Consistency models — Jepsen — https://jepsen.io/consistency/models — secondary (authoritative reference)
57. Twitter Snowflake README (snowflake-2010 branch) — GitHub twitter-archive — https://github.com/twitter-archive/snowflake/tree/snowflake-2010 — primary
58. P. Tarjan, Scaling your API with rate limiters (2017) — Stripe blog — https://stripe.com/blog/rate-limiters — official (engineering blog)
59. Idempotent requests — Stripe API docs — https://docs.stripe.com/api/idempotent_requests — official
60. How we built rate limiting capable of scaling to millions of domains (2017) — Cloudflare blog — https://blog.cloudflare.com/counting-things-a-lot-of-different-things/ — official (engineering blog)
61. M. Brooker, Jitter: Making Things Better With Randomness — brooker.co.za — https://brooker.co.za/blog/2015/03/21/backoff.html — secondary (expert blog)
62. ngx_http_upstream_module — nginx docs — https://nginx.org/en/docs/http/ngx_http_upstream_module.html — official
63. ngx_http_limit_req_module — nginx docs — https://nginx.org/en/docs/http/ngx_http_limit_req_module.html — official
64. Key eviction — Redis docs — https://redis.io/docs/latest/develop/reference/eviction/ — official
65. draft-ietf-httpapi-idempotency-key-header-09 — IETF Datatracker — https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/ — primary (draft)
66. draft-ietf-httpapi-ratelimit-headers-12 — IETF Datatracker — https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/ — primary (draft)
67. gRPC core concepts — grpc.io — https://grpc.io/docs/what-is-grpc/core-concepts/ — official
68. gRPC over HTTP2 (PROTOCOL-HTTP2.md) — GitHub grpc/grpc — https://github.com/grpc/grpc/blob/master/doc/PROTOCOL-HTTP2.md — primary
69. Reactive Streams for the JVM README — GitHub reactive-streams — https://github.com/reactive-streams/reactive-streams-jvm/blob/master/README.md — primary (spec)
70. java.util.concurrent.Flow (Java SE 25 API) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/Flow.html — official
71. java.net.http.HttpClient (Java SE 25 API) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.net.http/java/net/http/HttpClient.html — official
72. J. Pai, HTTP/3 Support in JDK 26 (2025-10-22) — inside.java (Oracle) — https://inside.java/2025/10/22/http3-support/ — official
73. S. Vishnevskiy, How Discord Stores Billions of Messages (2017) — Discord blog — https://discord.com/blog/how-discord-stores-billions-of-messages — official (engineering blog)
74. B. Ingram, How Discord Stores Trillions of Messages (2023) — Discord blog — https://discord.com/blog/how-discord-stores-trillions-of-messages — official (engineering blog)
75. R. Krikorian, Timelines at Scale (QCon SF 2012) — InfoQ (search result only) — https://www.infoq.com/presentations/Twitter-Timeline-Scalability — secondary (not read)
76. Usage statistics of HTTP/3 — W3Techs — https://w3techs.com/technologies/details/ce-http3 — secondary (statistics)
77. Usage statistics of HTTP/2 — W3Techs — https://w3techs.com/technologies/details/ce-http2 — secondary (statistics)
78. M. Fowler, What do you mean by "Event-Driven"? (2017) — martinfowler.com — https://martinfowler.com/articles/201701-event-driven.html — secondary (expert)
79. Web search results summarising AWS "Exponential Backoff and Jitter" formulas (gist, library docs) — various — query logged in G — secondary (unverified)

---

## G. Fetch failures

| URL | Error | Recovery |
|---|---|---|
| https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/ | Page returned only navigation (9,395 chars). Article body not rendered. A retry with offset found nothing more | Used Builders' Library [34] and Brooker's blog [61]. Formulas from secondary search [79]. **Unverified (E1)** |
| https://aws.amazon.com/builders-library/{timeouts…, caching…, avoiding-fallback…, avoiding-insurmountable…}/ | 301 redirect to builder.aws.com | Followed redirects successfully [34][36][37][38] |
| https://research.cs.cornell.edu/ladis2009/talks/dean-keynote-ladis2009.pdf | WebFetch could not decode the compressed PDF | Recovered: binary saved by the tool, text extracted locally with pypdf (slides 24–27) [27] |
| https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf | Same (compressed PDF) | Recovered locally with pypdf [45] |
| https://cs.brown.edu/courses/csci2950-u/f09/papers/chash97stoc.pdf | Same | Recovered locally [47] |
| https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf | Same. WebFetch's model answered from general knowledge (discarded) | Recovered locally. All Dynamo facts taken from extracted text [48] |
| https://raft.github.io/raft.pdf | Same | Recovered locally [49] |
| https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf | Same. The fetch model's general-knowledge answer was discarded | Recovered locally [53] |
| https://lamport.azurewebsites.net/pubs/paxos-simple.pdf | Same | Recovered locally (partial extraction) [51] |
| https://www.cs.cornell.edu/andru/cs711/2002fa/reading/sagas.pdf | Scanned PDF (CCITT images, no text layer) | **Not recovered.** Garcia-Molina & Salem 1987 not verified. Saga facts from Azure [43] and Kleppmann notes [53] |
| https://blog.x.com/engineering/en_us/a/2010/announcing-snowflake | HTTP 403 Forbidden | Used the Snowflake README on GitHub [57] |
| https://openjdk.org/jeps/517 | HTTP 403 Forbidden | Used search snippets plus inside.java [72] (E10) |
| https://jepsen.io/consistency | Top page has no model list | Used https://jepsen.io/consistency/models [56] |
| https://www.rfc-editor.org/rfc/rfc9110.html | Too long for one fetch (565k chars) | Read at offsets 200000, 330000, 380000 and 420000 [5] |
| https://grpc.io/docs/what-is-grpc/core-concepts/ | Page does not mention HTTP/2 | Used PROTOCOL-HTTP2.md [68] |
| https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Protocols | Does not cover UDP vs TCP transport | Used RFC 8835 [22] |
| https://www.infoq.com/presentations/Twitter-Timeline-Scalability | Not fetched (search result only; per search, the page text is navigation only) | Facts marked secondary/unverified (E5) |
| Vattani et al. PVLDB 2015 full text | Not fetched (search/dblp only) | Bibliographic only (E6) |

Local extraction note: the downloaded PDFs were copied into separate new folders under the session scratchpad and parsed with `python -E -P` from a separate working folder. No code from downloads was executed.
