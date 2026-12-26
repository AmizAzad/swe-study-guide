/* Glossary: key -> { term, def, lessons[] }. Lessons mark a term with <dfn data-g="key">…</dfn>.
   Definitions are short and plain; each lesson's sources back the details.
   Maintained with tests/merge-glossary.js (merges _research/phase4/glossary-*.json). */
window.LP = window.LP || {};
LP.glossary = {
  "force-with-lease": {
    "term": "--force-with-lease",
    "def": "A safer force-push: it overwrites the remote branch only if the branch still points where your last fetch said, so it will not silently discard someone else's new commits.",
    "lessons": [
      "9.2"
    ]
  },
  "version-attribute": {
    "term": "@Version attribute",
    "def": "The entity field JPA uses for optimistic locking. Hibernate adds it to the WHERE clause of every UPDATE and increments it.",
    "lessons": [
      "12.8"
    ]
  },
  "a-star": {
    "term": "A* search",
    "def": "A shortest-path search that orders vertices by cost so far plus a heuristic estimate of the remaining cost. It stays optimal when the heuristic never overestimates.",
    "lessons": [
      "4.15"
    ]
  },
  "abstract-factory": {
    "term": "Abstract Factory",
    "def": "A GoF pattern: an interface for creating a family of related objects, with one implementation per family, so the products always match.",
    "lessons": [
      "7.2"
    ]
  },
  "abstract-syntax-tree": {
    "term": "abstract syntax tree (AST)",
    "def": "A tree that represents the structure of an expression or program: operators as inner nodes, values and variables as leaves.",
    "lessons": [
      "7.5"
    ]
  },
  "access-order": {
    "term": "access order",
    "def": "A LinkedHashMap mode (third constructor argument true) in which every access moves the entry to the end, so iteration runs from least to most recently used.",
    "lessons": [
      "3.4"
    ]
  },
  "access-pattern": {
    "term": "access pattern",
    "def": "The set of reads and writes a system performs: which keys, filters and orderings, how often, and with what latency target. NoSQL schemas are designed around it.",
    "lessons": [
      "11.5"
    ]
  },
  "access-token": {
    "term": "Access token",
    "def": "A credential, sent as 'Authorization: Bearer …', that a resource server checks to decide what the caller may do. It is meant for an API (its audience), not for the client to read.",
    "lessons": [
      "15.5"
    ]
  },
  "access-denied-handler": {
    "term": "AccessDeniedHandler",
    "def": "The strategy that answers an authenticated caller who is not allowed, by default with HTTP 403.",
    "lessons": [
      "15.2"
    ]
  },
  "action-queue": {
    "term": "ActionQueue",
    "def": "Hibernate's per-session queue of pending inserts, updates, collection changes and deletes. At flush it runs them grouped by kind (inserts before deletes), not in call order.",
    "lessons": [
      "12.3"
    ]
  },
  "adapter-pattern": {
    "term": "Adapter",
    "def": "A structural pattern that converts the interface of an existing class into the interface a client expects, without changing what it does.",
    "lessons": [
      "7.3"
    ]
  },
  "adjacency-list": {
    "term": "Adjacency list",
    "def": "A graph representation that stores, for each vertex, the list of its neighbours. It uses V + E space and is the usual choice for sparse graphs.",
    "lessons": [
      "4.13"
    ]
  },
  "advice": {
    "term": "advice (AOP)",
    "def": "Code an aspect runs at a join point: @Before, @AfterReturning, @AfterThrowing, @After (like finally) or @Around (wraps the call).",
    "lessons": [
      "13.4"
    ]
  },
  "aead": {
    "term": "AEAD (authenticated encryption)",
    "def": "Encryption that also produces an authentication tag, such as AES-GCM, so tampering with the ciphertext or its associated data is detected on decryption.",
    "lessons": [
      "15.1"
    ]
  },
  "alg-confusion": {
    "term": "Algorithm confusion (JWT)",
    "def": "An attack that changes a JWT's alg header, for example to none or to HS256 keyed with the public key, hoping the verifier accepts it. Defence: allow only the expected algorithm.",
    "lessons": [
      "15.5"
    ]
  },
  "aliasing": {
    "term": "aliasing",
    "def": "Two variables referring to the same object. Assigning one reference to another (dup = og) creates an alias, not a copy.",
    "lessons": [
      "7.2"
    ]
  },
  "allow-list": {
    "term": "allow-list",
    "def": "A fixed set of permitted values chosen by the developer. User input is mapped onto it, so only known strings (such as column names) ever reach the SQL.",
    "lessons": [
      "10.10"
    ]
  },
  "alternate-key": {
    "term": "Alternate key",
    "def": "A candidate key that was not chosen as the primary key. Declare it UNIQUE NOT NULL so the database enforces it.",
    "lessons": [
      "10.1"
    ]
  },
  "amortised": {
    "term": "amortised cost",
    "def": "The average cost per operation over a long sequence. An ArrayList append is amortised O(1) even though an occasional append copies the whole array.",
    "lessons": [
      "3.1",
      "3.2"
    ]
  },
  "amortized-cost": {
    "term": "Amortized cost",
    "def": "The worst-case total cost of any sequence of operations divided by the number of operations. A single operation may still be expensive; no randomness is involved.",
    "lessons": [
      "4.1",
      "4.4"
    ]
  },
  "anomaly": {
    "term": "anomaly (isolation)",
    "def": "A wrong result caused by two transactions interleaving, such as a dirty read, lost update or write skew. Weaker isolation levels allow more of them.",
    "lessons": [
      "10.6"
    ]
  },
  "update-anomaly": {
    "term": "Anomaly (update, insert, delete)",
    "def": "A problem caused by storing a fact more than once: copies that disagree after a partial update, facts lost with an unrelated delete, or facts that cannot be inserted on their own.",
    "lessons": [
      "10.4"
    ]
  },
  "anti-corruption-layer": {
    "term": "Anti-corruption layer (ACL)",
    "def": "A translation layer between a new system and a legacy one, so the new model does not take on the legacy system's concepts, names and quirks.",
    "lessons": [
      "16.2"
    ]
  },
  "anti-join": {
    "term": "Anti-join",
    "def": "A query that keeps the rows of one table that have no matching row in another, written with NOT EXISTS or LEFT JOIN … WHERE right.key IS NULL.",
    "lessons": [
      "10.2"
    ]
  },
  "aot-cache": {
    "term": "AOT cache",
    "def": "A file recorded during a training run (Project Leyden, JDK 24+) holding pre-loaded, pre-linked classes and method profiles, so later runs start and warm up faster.",
    "lessons": [
      "1.1"
    ]
  },
  "api-gateway": {
    "term": "API gateway",
    "def": "A single entry point in front of a set of services. It routes requests, can fan one request out to several services, and handles edge concerns such as authentication and rate limiting.",
    "lessons": [
      "16.4"
    ]
  },
  "api-versioning": {
    "term": "API versioning (Spring 7)",
    "def": "Built-in support in Spring Framework 7 for routing requests by an API version taken from a header, query parameter, path segment or media-type parameter, with baseline mappings such as \"2.0+\" and Deprecation/Sunset headers.",
    "lessons": [
      "14.3"
    ]
  },
  "application-module": {
    "term": "Application module (Spring Modulith)",
    "def": "In Spring Modulith, a direct sub-package of the main application package. Its base package is its API; its sub-packages are internal and other modules may not use them.",
    "lessons": [
      "16.1"
    ]
  },
  "application-context": {
    "term": "ApplicationContext",
    "def": "Spring's full container interface. It extends BeanFactory and automatically registers the post-processors behind annotations and AOP, plus events, messages and lifecycle management.",
    "lessons": [
      "13.1"
    ]
  },
  "argument-matcher": {
    "term": "Argument matcher",
    "def": "A Mockito placeholder such as any(), eq() or intThat() that matches arguments by a rule instead of by equality. If one argument uses a matcher, all must.",
    "lessons": [
      "8.3"
    ]
  },
  "argument-captor": {
    "term": "ArgumentCaptor",
    "def": "A Mockito helper that captures the arguments passed to a mocked method during verification so the test can assert on them.",
    "lessons": [
      "8.3"
    ]
  },
  "arrange-act-assert": {
    "term": "Arrange-Act-Assert",
    "def": "The usual three-part shape of a test: set up the data, call the code, check the result. Given-When-Then says the same thing.",
    "lessons": [
      "8.1"
    ]
  },
  "aspect": {
    "term": "aspect",
    "def": "A class that bundles advice and pointcuts for one cross-cutting concern; in Spring an @Aspect bean.",
    "lessons": [
      "13.4"
    ]
  },
  "aop": {
    "term": "aspect-oriented programming (AOP)",
    "def": "Writing a cross-cutting concern (logging, timing, transactions) once and declaring where it applies, instead of repeating it in every method.",
    "lessons": [
      "13.4"
    ]
  },
  "atomicity": {
    "term": "Atomicity",
    "def": "The ACID property that all of one transaction's changes take effect or none do, even if the system crashes part-way.",
    "lessons": [
      "10.5"
    ]
  },
  "attribute-converter": {
    "term": "AttributeConverter",
    "def": "A JPA class that converts one attribute between its Java type and a basic database type, for example an enum to a stable one-letter code.",
    "lessons": [
      "12.2"
    ]
  },
  "audience-claim": {
    "term": "Audience (aud) claim",
    "def": "The JWT claim naming who a token is for. A resource server must reject tokens whose aud does not include it; Spring checks it only when configured.",
    "lessons": [
      "15.5"
    ]
  },
  "authentication": {
    "term": "Authentication",
    "def": "Proving who a caller is, for example with a password, a one-time code, a signed token or a client certificate. A failure is reported as HTTP 401.",
    "lessons": [
      "15.1",
      "15.3"
    ]
  },
  "authentication-entry-point": {
    "term": "AuthenticationEntryPoint",
    "def": "The strategy that asks an unauthenticated caller to authenticate: a 401 with WWW-Authenticate for Basic or Bearer, or a redirect to a login page for form login.",
    "lessons": [
      "15.2"
    ]
  },
  "authentication-manager": {
    "term": "AuthenticationManager / ProviderManager",
    "def": "The interface that turns an authentication request into an authenticated result. ProviderManager, the usual implementation, asks each AuthenticationProvider in turn and can fall back to a parent manager.",
    "lessons": [
      "15.3"
    ]
  },
  "authorization": {
    "term": "Authorization",
    "def": "Deciding whether an already identified caller may perform a given action on a given resource. A refusal for a known caller is HTTP 403.",
    "lessons": [
      "15.1"
    ]
  },
  "authorization-code-grant": {
    "term": "Authorization code grant",
    "def": "The OAuth flow in which the browser brings back a short-lived, single-use code that the client exchanges at the token endpoint for tokens, so tokens never travel through the browser URL.",
    "lessons": [
      "15.5"
    ]
  },
  "authorization-server": {
    "term": "Authorization server",
    "def": "The OAuth role that authenticates the user, asks for consent if needed, and issues access, refresh and ID tokens to clients.",
    "lessons": [
      "15.5"
    ]
  },
  "authorization-manager": {
    "term": "AuthorizationManager",
    "def": "Spring Security's interface for an access decision: authorize(authentication supplier, secured object) returns grant, deny or abstain. URL rules and method annotations are built on it.",
    "lessons": [
      "15.4"
    ]
  },
  "autoboxing": {
    "term": "Autoboxing",
    "def": "The compiler's automatic conversion of a primitive to its wrapper object (int to Integer via Integer.valueOf), and back again (unboxing, via intValue()).",
    "lessons": [
      "1.2"
    ]
  },
  "autocommit": {
    "term": "Autocommit",
    "def": "A client mode in which every statement is its own transaction and commits as soon as it finishes. JDBC connections and MySQL sessions start in it.",
    "lessons": [
      "10.5"
    ]
  },
  "autowiring": {
    "term": "autowiring",
    "def": "Spring choosing the bean to inject by type, narrowed by @Qualifier, @Primary, @Fallback and finally the parameter or field name.",
    "lessons": [
      "13.1"
    ]
  },
  "auxiliary-space": {
    "term": "Auxiliary space",
    "def": "Extra memory an algorithm uses beyond its input, including buffers and the stack frames of active recursive calls.",
    "lessons": [
      "4.1",
      "4.7"
    ]
  },
  "b-plus-tree": {
    "term": "B+tree",
    "def": "A balanced tree of fixed-size pages: inner pages hold separator keys, and linked leaf pages hold every key in order with a pointer to its row. The default index structure in PostgreSQL and InnoDB.",
    "lessons": [
      "10.8"
    ]
  },
  "back-pressure": {
    "term": "Back-pressure",
    "def": "Slowing down the producer of work when the consumer cannot keep up, instead of buffering without limit or dropping work.",
    "lessons": [
      "6.7",
      "6.6"
    ]
  },
  "bff": {
    "term": "Backend for frontend (BFF)",
    "def": "A server-side edge service built for one user experience, such as the mobile app, and usually owned by that UI's team. It shapes and aggregates data for that client only.",
    "lessons": [
      "16.4"
    ]
  },
  "backtracking": {
    "term": "Backtracking",
    "def": "Exploring candidate solutions one decision at a time (choose, explore, un-choose) and abandoning a partial solution as soon as it cannot succeed.",
    "lessons": [
      "4.18"
    ]
  },
  "barging": {
    "term": "barging",
    "def": "A newly arriving thread acquiring a lock ahead of threads already queued for it. Non-fair locks allow it; an untimed tryLock() does it even on a fair lock.",
    "lessons": [
      "6.4"
    ]
  },
  "batch-fetching": {
    "term": "batch fetching",
    "def": "Hibernate loads the lazy associations of several already-loaded entities in one SELECT, b at a time (@BatchSize or hibernate.default_batch_fetch_size).",
    "lessons": [
      "12.5"
    ]
  },
  "spring-bean": {
    "term": "bean (Spring)",
    "def": "An object whose creation, wiring and lifecycle are managed by the Spring container, described by a bean definition (class, scope, dependencies).",
    "lessons": [
      "13.1"
    ]
  },
  "bean-lifecycle": {
    "term": "bean lifecycle",
    "def": "The steps the container runs for a bean: construct, inject, Aware callbacks, initialization callbacks and post-processing (where proxies appear), use, then destruction callbacks.",
    "lessons": [
      "13.3"
    ]
  },
  "bean-scope": {
    "term": "bean scope",
    "def": "The rule for how many instances of a bean the container creates and how long they live: singleton, prototype, request, session, application or websocket.",
    "lessons": [
      "13.3"
    ]
  },
  "bean-post-processor": {
    "term": "BeanPostProcessor",
    "def": "A container extension called before and after each bean's initialization. It may return a different object, which is how @Autowired, @PostConstruct and AOP proxies are implemented.",
    "lessons": [
      "13.3"
    ]
  },
  "behaviour-verification": {
    "term": "Behaviour verification",
    "def": "Checking a test's outcome by verifying the calls the code made to its collaborators, for example with Mockito's verify().",
    "lessons": [
      "8.1"
    ]
  },
  "bellman-ford": {
    "term": "Bellman-Ford algorithm",
    "def": "A single-source shortest-path algorithm that relaxes every edge V − 1 times. It handles negative edge weights in O(V·E) and detects reachable negative cycles.",
    "lessons": [
      "4.15"
    ]
  },
  "big-o": {
    "term": "Big-O notation",
    "def": "A description of how an operation's cost grows with input size n, ignoring constant factors: O(1) constant, O(log n), O(n) linear.",
    "lessons": [
      "3.1",
      "4.1"
    ]
  },
  "big-omega": {
    "term": "Big-Omega (Ω)",
    "def": "A lower bound on growth: the cost grows at least as fast as the given function, up to a constant factor.",
    "lessons": [
      "4.1"
    ]
  },
  "big-theta": {
    "term": "Big-Theta (Θ)",
    "def": "A tight bound: both O and Ω hold, so the growth is exactly the given function up to constant factors.",
    "lessons": [
      "4.1"
    ]
  },
  "binary-heap": {
    "term": "Binary heap",
    "def": "A complete binary tree stored in an array, where every parent is ordered before its children. It gives O(log n) insert and remove-min and O(1) peek.",
    "lessons": [
      "4.10"
    ]
  },
  "bst": {
    "term": "Binary search tree (BST)",
    "def": "A binary tree where every key in a node's left subtree is smaller and every key in its right subtree is larger, so inorder traversal is sorted.",
    "lessons": [
      "4.7"
    ]
  },
  "bind-parameter": {
    "term": "bind parameter (placeholder)",
    "def": "A ? in a PreparedStatement's SQL that is filled in with a typed setter. The value is sent as data, separately from the SQL text or escaped by the driver, so it cannot change the query's structure.",
    "lessons": [
      "10.10"
    ]
  },
  "bipartite-graph": {
    "term": "Bipartite graph",
    "def": "A graph whose vertices split into two groups with every edge going between the groups. It is bipartite exactly when it has no odd-length cycle.",
    "lessons": [
      "4.13"
    ]
  },
  "blocking-queue": {
    "term": "BlockingQueue",
    "def": "A thread-safe queue whose put() waits while it is full and take() waits while it is empty; offer() and poll() return at once instead.",
    "lessons": [
      "6.6",
      "6.7"
    ]
  },
  "maven-bom": {
    "term": "BOM (bill of materials)",
    "def": "A Maven pom that only lists managed versions. Importing it lets you declare related artifacts without repeating their version numbers.",
    "lessons": [
      "8.2",
      "9.1"
    ]
  },
  "bounded-type": {
    "term": "bounded type parameter",
    "def": "A type parameter restricted with extends, e.g. <T extends Number & Serializable>, so the code can call the bound's methods on T.",
    "lessons": [
      "2.1"
    ]
  },
  "bcnf": {
    "term": "Boyce–Codd normal form (BCNF)",
    "def": "A table is in BCNF when the left side of every non-trivial functional dependency is a superkey.",
    "lessons": [
      "10.4"
    ]
  },
  "bfs": {
    "term": "Breadth-first search (BFS)",
    "def": "A graph traversal that uses a FIFO queue to visit vertices in rings of increasing distance. It finds fewest-edge paths in O(V + E).",
    "lessons": [
      "4.13"
    ]
  },
  "bridge-pattern": {
    "term": "Bridge",
    "def": "A structural pattern that splits one class hierarchy into an abstraction and an implementation connected by a field, so both can vary independently (N + M classes instead of N × M).",
    "lessons": [
      "7.3"
    ]
  },
  "bridge-method": {
    "term": "bridge method",
    "def": "A synthetic method generated by javac so that overriding still works after erasure, e.g. compareTo(Object) delegating to compareTo(Money).",
    "lessons": [
      "2.1"
    ]
  },
  "brin-index": {
    "term": "BRIN index",
    "def": "PostgreSQL's block range index: stores only a summary (such as min and max) per range of table blocks. Tiny, and useful when the table's physical order follows the column.",
    "lessons": [
      "10.8"
    ]
  },
  "brittle-test": {
    "term": "Brittle test",
    "def": "A test that fails after a code change that introduced no bug, typically because it checks implementation details.",
    "lessons": [
      "8.1"
    ]
  },
  "broken-access-control": {
    "term": "Broken access control",
    "def": "A flaw that lets a user act outside their intended permissions, such as reading another user's data or reaching an admin function. OWASP ranks it A01 in the Top 10:2025.",
    "lessons": [
      "15.4"
    ]
  },
  "bucket": {
    "term": "Bucket (bin)",
    "def": "One slot of a hash table's internal array. Every key whose hash maps to that slot is stored there, as a short linked chain or, in a crowded HashMap bin, a small tree.",
    "lessons": [
      "3.3"
    ]
  },
  "build-lifecycle": {
    "term": "Build lifecycle (Maven)",
    "def": "An ordered list of phases such as compile, test and package. Asking Maven for one phase runs every phase before it.",
    "lessons": [
      "9.1"
    ]
  },
  "builder-pattern": {
    "term": "Builder",
    "def": "A pattern that constructs a complex object step by step. Bloch's builder replaces long constructor parameter lists; the GoF Builder separates the construction process from the representation built.",
    "lessons": [
      "7.2"
    ]
  },
  "bulk-dml": {
    "term": "Bulk update/delete",
    "def": "An HQL/JPQL update or delete executed as one SQL statement. It returns a row count and bypasses the persistence context, so loaded entities go stale.",
    "lessons": [
      "12.6"
    ]
  },
  "business-capability": {
    "term": "Business capability",
    "def": "Something a business does to create value, such as order management or invoicing. Used as a lens for drawing service boundaries that stay stable over time.",
    "lessons": [
      "16.2"
    ]
  },
  "byte-buffer": {
    "term": "ByteBuffer",
    "def": "A fixed-capacity block of bytes with a position (next index to use) and a limit (first index not to use). NIO channels read into and write from buffers.",
    "lessons": [
      "2.7"
    ]
  },
  "bytecode": {
    "term": "Bytecode",
    "def": "The platform-neutral instruction set that javac writes into .class files. The JVM interprets it or compiles it to machine code.",
    "lessons": [
      "1.1"
    ]
  },
  "cache-key": {
    "term": "cache key (Spring)",
    "def": "The value Spring's cache abstraction stores an entry under. By default: no arguments gives SimpleKey.EMPTY, one argument is the key itself, several arguments are wrapped in a SimpleKey. A SpEL key attribute overrides it.",
    "lessons": [
      "14.6"
    ]
  },
  "cache-stampede": {
    "term": "cache stampede",
    "def": "Many concurrent requests miss the same cold or just-expired key at once and all hit the database together. Request coalescing (Spring's sync = true), locks or early refresh prevent it.",
    "lessons": [
      "14.6"
    ]
  },
  "cache-aside": {
    "term": "cache-aside",
    "def": "The application reads the cache first and, on a miss, loads from the database and stores the result. On a write it updates the database, then invalidates the cached entry. Spring's @Cacheable/@CacheEvict implement this pattern.",
    "lessons": [
      "14.6"
    ]
  },
  "candidate-key": {
    "term": "Candidate key",
    "def": "A minimal superkey: remove any column and it no longer identifies rows uniquely.",
    "lessons": [
      "10.1",
      "10.4"
    ]
  },
  "canonical-constructor": {
    "term": "Canonical constructor",
    "def": "The record constructor whose parameters match the record header. Every way of creating a record, including deserialization, goes through it.",
    "lessons": [
      "1.6"
    ]
  },
  "capacity": {
    "term": "capacity",
    "def": "The number of slots in a collection's backing array, as opposed to its size (the number of elements stored). Growing the capacity means allocating a bigger array and copying.",
    "lessons": [
      "3.2"
    ]
  },
  "capture-conversion": {
    "term": "capture conversion",
    "def": "The compiler replaces each wildcard with a fresh unknown type (shown as CAP#1 in errors) so it can type-check the expression.",
    "lessons": [
      "2.1"
    ]
  },
  "card-table": {
    "term": "card table",
    "def": "A remembered set that divides the heap into small cards (512 bytes in G1) and marks the cards where references changed, so a minor GC need not scan the whole old generation.",
    "lessons": [
      "5.4"
    ]
  },
  "carrier-thread": {
    "term": "Carrier thread",
    "def": "The platform (OS) thread a virtual thread is mounted on while it runs.",
    "lessons": [
      "6.9"
    ]
  },
  "cascade": {
    "term": "Cascade",
    "def": "Propagating an entity operation (persist, merge, remove, refresh, detach) from an entity to the entities it references through an association.",
    "lessons": [
      "12.4"
    ]
  },
  "cglib-proxy": {
    "term": "CGLIB proxy",
    "def": "A proxy generated at run time as a subclass of the bean's class; it forwards calls to the real target. It cannot override final methods or extend final classes.",
    "lessons": [
      "13.4"
    ]
  },
  "cgroup": {
    "term": "cgroup (control group)",
    "def": "A Linux kernel feature that limits and accounts the CPU, memory and other resources of a group of processes. Container limits are cgroup limits.",
    "lessons": [
      "9.3",
      "9.4"
    ]
  },
  "chain-of-responsibility": {
    "term": "Chain of Responsibility",
    "def": "A behavioural pattern that passes a request along a chain of handlers. In one variant the first handler that accepts it stops the chain; in the pipeline variant every handler gets a look.",
    "lessons": [
      "7.4"
    ]
  },
  "change-data-capture": {
    "term": "Change data capture (CDC)",
    "def": "Reading a database's committed changes, usually from its transaction log, and streaming them elsewhere, for example to keep a new service's database in sync during a migration.",
    "lessons": [
      "16.2"
    ]
  },
  "characterization-test": {
    "term": "characterization test",
    "def": "A test that records what existing code actually does today, right or wrong, so that you can change the code and notice any change in behaviour.",
    "lessons": [
      "7.7"
    ]
  },
  "charset": {
    "term": "charset",
    "def": "The rule for converting between characters and bytes, such as UTF-8 or ISO-8859-1. Decoding with the wrong one silently corrupts text.",
    "lessons": [
      "2.7"
    ]
  },
  "check-then-act": {
    "term": "Check-then-act",
    "def": "A race where a thread checks a condition and then acts on it, while another thread changes the state in between (for example containsKey followed by put).",
    "lessons": [
      "6.6"
    ]
  },
  "checked-exception": {
    "term": "Checked exception",
    "def": "Throwable and its subclasses except RuntimeException, Error and their subclasses. The compiler requires code to catch it or declare it with throws.",
    "lessons": [
      "1.8"
    ]
  },
  "circular-dependency": {
    "term": "circular dependency",
    "def": "Beans that need each other, directly or through a chain. Constructor cycles can never be resolved; Spring Boot rejects all cycles by default.",
    "lessons": [
      "13.3"
    ]
  },
  "class-initialization": {
    "term": "Class initialization",
    "def": "Running a class’s static field initializers and static blocks, once, just before its first instance creation, static method call or non-constant static field access. The superclass is initialized first.",
    "lessons": [
      "1.7"
    ]
  },
  "classicist-mockist": {
    "term": "Classicist vs mockist",
    "def": "Two TDD styles. Classicists (Detroit) use real objects where practical and check state; mockists (London) mock collaborators and check interactions.",
    "lessons": [
      "8.5"
    ]
  },
  "client-credentials-grant": {
    "term": "Client credentials grant",
    "def": "The OAuth flow for service-to-service calls: the client authenticates as itself at the token endpoint and receives an access token, with no user involved.",
    "lessons": [
      "15.5"
    ]
  },
  "closed-projection": {
    "term": "closed projection",
    "def": "A projection interface whose getters all match entity properties, so Spring Data can select just those columns. Open projections (with @Value expressions) load the whole entity.",
    "lessons": [
      "12.9"
    ]
  },
  "buildpacks": {
    "term": "Cloud Native Buildpacks",
    "def": "A tool chain that turns application source or a jar into an OCI image without a Dockerfile, choosing and maintaining the runtime base for you.",
    "lessons": [
      "9.3"
    ]
  },
  "clustered-index": {
    "term": "clustered index",
    "def": "An index whose leaf pages hold the table rows themselves, in key order. In InnoDB the PRIMARY KEY index is the clustered index.",
    "lessons": [
      "10.8"
    ]
  },
  "clustering-key": {
    "term": "clustering columns (clustering key)",
    "def": "In Cassandra-style tables, the primary-key columns after the partition key. They sort rows inside a partition.",
    "lessons": [
      "11.5"
    ]
  },
  "code-cache": {
    "term": "code cache",
    "def": "Native memory holding JIT-compiled machine code. Since JDK 9 it is split into non-method, profiled and non-profiled segments.",
    "lessons": [
      "5.1"
    ]
  },
  "code-smell": {
    "term": "code smell",
    "def": "A quick-to-spot surface sign in code that usually points to a deeper design problem, such as a long function or duplicated code. A smell is a hint to look closer, not proof of a problem.",
    "lessons": [
      "7.7"
    ]
  },
  "cohesion": {
    "term": "cohesion",
    "def": "How strongly the contents of one module belong together. High cohesion means the parts change for the same reasons.",
    "lessons": [
      "7.1"
    ]
  },
  "collector": {
    "term": "collector",
    "def": "A recipe that tells Stream.collect how to build a result, e.g. toList(), groupingBy(...), partitioningBy(...), toMap(...).",
    "lessons": [
      "2.3"
    ]
  },
  "collision": {
    "term": "Collision",
    "def": "Two different keys that end up in the same bucket. It is normal and handled by chaining; it only hurts when many keys pile into one bucket.",
    "lessons": [
      "3.3"
    ]
  },
  "command-pattern": {
    "term": "Command pattern",
    "def": "A behavioural pattern that packages a request as an object, so it can be queued, logged, retried or undone. Runnable and Callable are commands.",
    "lessons": [
      "7.4"
    ]
  },
  "common-pool": {
    "term": "Common pool",
    "def": "The JVM-wide ForkJoinPool.commonPool(), used by parallel streams and by CompletableFuture async methods that are given no executor.",
    "lessons": [
      "6.8"
    ]
  },
  "cte": {
    "term": "Common table expression (CTE)",
    "def": "A named subquery introduced with WITH before the main query. WITH RECURSIVE lets it refer to itself to walk hierarchies.",
    "lessons": [
      "10.2"
    ]
  },
  "compact-constructor": {
    "term": "Compact constructor",
    "def": "A record constructor written without a parameter list. It validates or normalises the implicit parameters; the fields are assigned automatically at the end.",
    "lessons": [
      "1.6"
    ]
  },
  "compact-strings": {
    "term": "Compact strings",
    "def": "Since JDK 9, a String stores its characters in a byte array with one byte per character when all fit in Latin-1, and two bytes (UTF-16) otherwise.",
    "lessons": [
      "1.5"
    ]
  },
  "comparator": {
    "term": "Comparator",
    "def": "An object (often a lambda) that defines an ordering outside the class, via compare(a, b). Build them with Comparator.comparing and thenComparing.",
    "lessons": [
      "1.4"
    ]
  },
  "cas": {
    "term": "compare-and-set (CAS)",
    "def": "An atomic operation that writes a new value only if the variable still holds the expected value, and reports whether it succeeded. The basis of lock-free atomics.",
    "lessons": [
      "6.4"
    ]
  },
  "comparison-sort": {
    "term": "Comparison sort",
    "def": "A sorting algorithm that learns about order only by comparing pairs of elements. Any such sort needs about n lg n compares in the worst case.",
    "lessons": [
      "4.5"
    ]
  },
  "complement": {
    "term": "Complement (in pair-sum problems)",
    "def": "The value that would complete a pair: for target t and element x, the complement is t − x.",
    "lessons": [
      "4.2"
    ]
  },
  "completable-future": {
    "term": "CompletableFuture",
    "def": "A Future you can complete yourself and chain: each then… method adds a stage that runs when the previous stage completes.",
    "lessons": [
      "6.8"
    ]
  },
  "component-scan": {
    "term": "component scanning",
    "def": "Searching a package and its sub-packages for classes annotated with @Component (or @Service, @Repository, @Controller, @Configuration) and registering them as beans.",
    "lessons": [
      "13.2"
    ]
  },
  "composite-pattern": {
    "term": "Composite",
    "def": "A structural pattern that builds part-whole trees in which single objects and groups share one interface, so clients treat them the same way.",
    "lessons": [
      "7.3"
    ]
  },
  "composite-index": {
    "term": "composite index",
    "def": "An index on several columns, sorted by the first column, then the second within it, and so on.",
    "lessons": [
      "10.8"
    ]
  },
  "composite-key": {
    "term": "Composite key",
    "def": "A key made of more than one column, such as (order_id, product_id).",
    "lessons": [
      "10.1"
    ]
  },
  "composition": {
    "term": "Composition",
    "def": "Building a class by holding other objects as fields and delegating to them (HAS-A), instead of inheriting from them (IS-A).",
    "lessons": [
      "1.3"
    ]
  },
  "condition-variable": {
    "term": "Condition",
    "def": "A wait-set obtained from a Lock with newCondition(). Threads await() on it and are woken with signal()/signalAll(); one lock can have several.",
    "lessons": [
      "6.4"
    ]
  },
  "conditional-bean": {
    "term": "conditional bean registration",
    "def": "Registering a bean only if a Condition matches, via @Conditional or Spring Boot's @ConditionalOnClass, @ConditionalOnProperty, @ConditionalOnMissingBean and similar.",
    "lessons": [
      "13.2"
    ]
  },
  "configmap": {
    "term": "ConfigMap",
    "def": "A Kubernetes object holding non-secret configuration (up to 1 MiB) that pods consume as environment variables or mounted files.",
    "lessons": [
      "9.4"
    ]
  },
  "connect-timeout": {
    "term": "connect timeout",
    "def": "The longest a client waits to establish a connection (TCP, plus TLS if used) before giving up. It does not limit how long the server may take to answer.",
    "lessons": [
      "14.4"
    ]
  },
  "connected-component": {
    "term": "Connected component",
    "def": "A largest set of vertices in an undirected graph that can all reach each other. Counting them needs one traversal per unvisited vertex.",
    "lessons": [
      "4.13"
    ]
  },
  "connection-pool": {
    "term": "connection pool",
    "def": "A set of open database connections that are lent to callers and returned on close(), avoiding the cost of opening a connection per request and capping how many run at once.",
    "lessons": [
      "10.10"
    ]
  },
  "acid-consistency": {
    "term": "Consistency (ACID)",
    "def": "The ACID property that a transaction takes the data from one valid state to another; the database enforces declared constraints and the application the rest.",
    "lessons": [
      "10.5"
    ]
  },
  "consistent-hashing": {
    "term": "consistent hashing",
    "def": "Placing nodes and keys on a hash ring so a key belongs to the next node clockwise. Adding or removing a node moves only about 1/N of the keys.",
    "lessons": [
      "11.2"
    ]
  },
  "consistent-read": {
    "term": "consistent read (InnoDB)",
    "def": "A plain SELECT in InnoDB that reads a snapshot rebuilt from undo logs, without taking locks. At REPEATABLE READ the snapshot comes from the transaction's first read.",
    "lessons": [
      "10.6"
    ]
  },
  "consistent-with-equals": {
    "term": "Consistent with equals",
    "def": "An ordering where compare(a, b) == 0 exactly when a.equals(b). Sorted sets and maps need it, or they treat unequal objects as duplicates.",
    "lessons": [
      "1.4"
    ]
  },
  "container-image": {
    "term": "Container image",
    "def": "A packaged, read-only filesystem plus start-up settings (command, user, environment) from which containers are started.",
    "lessons": [
      "9.3"
    ]
  },
  "contention": {
    "term": "contention",
    "def": "Several threads trying to use the same lock or variable at the same time, so some must wait or retry.",
    "lessons": [
      "6.4"
    ]
  },
  "conways-law": {
    "term": "Conway's law",
    "def": "Melvin Conway's 1968 observation that an organisation designs systems whose structure copies its own communication structure. Teams and service boundaries therefore tend to line up.",
    "lessons": [
      "16.1",
      "16.2"
    ]
  },
  "cooperative-cancellation": {
    "term": "cooperative cancellation",
    "def": "Stopping a task by asking it (an interrupt or a flag) and letting the task check and exit cleanly, instead of killing the thread.",
    "lessons": [
      "6.1"
    ]
  },
  "maven-coordinates": {
    "term": "Coordinates (GAV)",
    "def": "The groupId:artifactId:version triple that names a library in a Maven repository, for example org.junit:junit-bom:6.1.3.",
    "lessons": [
      "9.1"
    ]
  },
  "copy-on-write": {
    "term": "Copy-on-write",
    "def": "A strategy where every change copies the whole underlying array, so readers and iterators work on a stable snapshot without locks.",
    "lessons": [
      "6.6"
    ]
  },
  "copying-collection": {
    "term": "copying collection",
    "def": "Reclaiming space by copying live objects into an empty area and then treating the whole source area as free. Cost grows with live objects only.",
    "lessons": [
      "5.4"
    ]
  },
  "core-lesson": {
    "term": "Core lesson",
    "def": "A lesson every mid-level backend engineer should know. Tagged \"Core\" in the sidebar and lesson header.",
    "lessons": [
      "0.1"
    ]
  },
  "cors-preflight": {
    "term": "CORS preflight",
    "def": "An OPTIONS request a browser sends before a cross-origin call with non-simple methods or headers, asking the server which origins, methods and headers it allows.",
    "lessons": [
      "15.2"
    ]
  },
  "count-down-latch": {
    "term": "CountDownLatch",
    "def": "A one-shot gate: threads wait in await() until countDown() has been called a set number of times. The count can never be reset.",
    "lessons": [
      "6.5"
    ]
  },
  "counting-sort": {
    "term": "Counting sort (key-indexed counting)",
    "def": "Sorts items whose keys are small integers by counting each key and computing positions from the counts. Θ(n + R) time, stable, no comparisons.",
    "lessons": [
      "4.5"
    ]
  },
  "coupling": {
    "term": "coupling",
    "def": "How much one module depends on another: if changing one forces a change in the other, they are coupled. It cannot be removed, only kept low and pointed in a sensible direction.",
    "lessons": [
      "7.1"
    ]
  },
  "covering-index": {
    "term": "covering index",
    "def": "An index that contains every column a query needs, so the database can answer from the index without reading the table rows.",
    "lessons": [
      "10.8"
    ]
  },
  "criteria-api": {
    "term": "Criteria API",
    "def": "The JPA API for building queries as Java objects (CriteriaBuilder, Root, Predicate). Useful for dynamic filters; type-safe when paths use the static metamodel.",
    "lessons": [
      "12.6"
    ]
  },
  "cryptographic-hash": {
    "term": "Cryptographic hash",
    "def": "A keyless one-way function such as SHA-256 that maps any input to a fixed-size fingerprint. Anyone can recompute it, so on its own it does not prove who produced the data.",
    "lessons": [
      "15.1"
    ]
  },
  "csrf": {
    "term": "CSRF (cross-site request forgery)",
    "def": "An attack where another site makes the victim's browser send a state-changing request with the victim's cookies. Spring's CsrfFilter blocks it by requiring a secret token the other site cannot read.",
    "lessons": [
      "15.2"
    ]
  },
  "cursor-pagination": {
    "term": "cursor (keyset) pagination",
    "def": "Paging by an opaque cursor that encodes where the last page ended, so the next query continues with an indexed range condition. Each page costs the same and inserts do not shift pages, but you cannot jump to page N.",
    "lessons": [
      "14.3"
    ]
  },
  "cyclic-barrier": {
    "term": "CyclicBarrier",
    "def": "A reusable meeting point for a fixed number of threads: each waits in await() until all have arrived, then an optional barrier action runs and the barrier resets.",
    "lessons": [
      "6.5"
    ]
  },
  "d-ary-heap": {
    "term": "d-ary heap",
    "def": "A heap where each node has d children instead of 2. The tree is shallower, so inserts are cheaper, but each sink step must compare d children.",
    "lessons": [
      "4.10"
    ]
  },
  "daemon-thread": {
    "term": "daemon thread",
    "def": "A thread that does not keep the JVM alive: the JVM exits when only daemon threads remain. Virtual threads are always daemon threads.",
    "lessons": [
      "6.1"
    ]
  },
  "dag": {
    "term": "DAG (directed acyclic graph)",
    "def": "A directed graph with no directed cycle. Build graphs, course prerequisites and task schedules are usually DAGs.",
    "lessons": [
      "4.14",
      "4.15"
    ]
  },
  "deadlock": {
    "term": "deadlock",
    "def": "Two or more threads each waiting for a lock another of them holds, in a cycle, so none can ever proceed.",
    "lessons": [
      "6.3"
    ]
  },
  "decorator-pattern": {
    "term": "Decorator",
    "def": "A structural pattern that adds behaviour to an object at run time by wrapping it in another object with the same interface; wrappers can be stacked.",
    "lessons": [
      "7.3"
    ]
  },
  "deep-copy": {
    "term": "deep copy",
    "def": "A new object whose mutable referenced objects are copied as well, so changing the copy never affects the original.",
    "lessons": [
      "7.2"
    ]
  },
  "default-method": {
    "term": "Default method",
    "def": "An interface method with a body (Java 8+). Implementing classes inherit it unless they or a superclass provide their own version.",
    "lessons": [
      "1.3"
    ]
  },
  "defensive-copy": {
    "term": "Defensive copy",
    "def": "A copy of a mutable argument (or field) made so that the caller and the object no longer share it. Taken in the constructor and, if needed, in getters.",
    "lessons": [
      "1.6"
    ]
  },
  "delegating-filter-proxy": {
    "term": "DelegatingFilterProxy",
    "def": "A servlet filter registered with the container that hands each request to a Spring bean filter (FilterChainProxy), looked up lazily because the container starts before the Spring context.",
    "lessons": [
      "15.2"
    ]
  },
  "delegating-password-encoder": {
    "term": "DelegatingPasswordEncoder",
    "def": "Spring Security's PasswordEncoder that stores hashes as {id}hash, encodes new passwords with a default algorithm and verifies any registered id, which allows algorithm migration.",
    "lessons": [
      "15.1",
      "15.3"
    ]
  },
  "denormalization": {
    "term": "Denormalization",
    "def": "Deliberately storing a fact again, such as a joined or aggregated copy, to speed up reads, at the cost of keeping the copies consistent.",
    "lessons": [
      "10.4"
    ]
  },
  "deoptimization": {
    "term": "Deoptimisation",
    "def": "Throwing away compiled code whose speculative assumption turned out false (an 'uncommon trap'), continuing in the interpreter, and recompiling later.",
    "lessons": [
      "1.1"
    ]
  },
  "dependency-injection": {
    "term": "dependency injection",
    "def": "A technique in which an object receives its collaborators (through a constructor, setter or interface) instead of creating or looking them up itself.",
    "lessons": [
      "7.1"
    ]
  },
  "dip": {
    "term": "Dependency Inversion Principle",
    "def": "High-level policy and low-level details both depend on abstractions, and the abstraction is owned by the policy, so source dependencies point towards the policy.",
    "lessons": [
      "7.1"
    ]
  },
  "dependency-mediation": {
    "term": "Dependency mediation",
    "def": "How a build tool picks one version when several versions of a library are requested. Maven chooses the nearest definition; Gradle chooses the highest version.",
    "lessons": [
      "9.1"
    ]
  },
  "dependency-preservation": {
    "term": "Dependency preservation",
    "def": "A property of a decomposition: every functional dependency can still be enforced within a single resulting table.",
    "lessons": [
      "10.4"
    ]
  },
  "dependency-scope": {
    "term": "Dependency scope",
    "def": "Maven's setting for where a dependency is visible: compile, provided, runtime, test, system or import. Gradle expresses the same idea with configurations such as implementation and testImplementation.",
    "lessons": [
      "9.1"
    ]
  },
  "k8s-deployment": {
    "term": "Deployment (Kubernetes)",
    "def": "An object that declares a pod template and replica count; it manages one ReplicaSet per template version and rolls pods from the old version to the new.",
    "lessons": [
      "9.4"
    ]
  },
  "dfs": {
    "term": "Depth-first search (DFS)",
    "def": "A graph traversal that follows one path as deep as possible, then backtracks, using recursion or an explicit stack. It runs in O(V + E).",
    "lessons": [
      "4.13",
      "4.14"
    ]
  },
  "deque": {
    "term": "Deque",
    "def": "A double-ended queue: elements can be added and removed at both the front and the back. In Java, the Deque interface; ArrayDeque is the usual implementation.",
    "lessons": [
      "4.4"
    ]
  },
  "derived-query": {
    "term": "derived query",
    "def": "A repository method whose query Spring Data builds from its name, such as findByLastnameAndStatus.",
    "lessons": [
      "12.9"
    ]
  },
  "design-pattern": {
    "term": "design pattern",
    "def": "A named, reusable solution to a problem that keeps recurring in object-oriented design, described by its intent, participants and trade-offs.",
    "lessons": [
      "7.2",
      "7.3"
    ]
  },
  "detached-entity": {
    "term": "Detached entity",
    "def": "An entity that has an id and probably a row, but is no longer tracked because its persistence context closed or cleared. Changes to it are not saved unless you merge it.",
    "lessons": [
      "12.3"
    ]
  },
  "tree-diameter": {
    "term": "Diameter (of a tree)",
    "def": "The number of edges on the longest path between any two nodes; the path need not pass through the root.",
    "lessons": [
      "4.7"
    ]
  },
  "digital-signature": {
    "term": "Digital signature",
    "def": "A value made with a private key and checked with the matching public key, such as Ed25519 or RS256. Anyone can verify it, but only the key holder can create it.",
    "lessons": [
      "15.1"
    ]
  },
  "direct-buffer": {
    "term": "direct buffer",
    "def": "A ByteBuffer whose memory may live outside the garbage-collected heap, so native I/O can use it without an extra copy. Costlier to allocate than a heap buffer.",
    "lessons": [
      "2.7"
    ]
  },
  "direct-memory": {
    "term": "direct memory",
    "def": "Native memory used by direct NIO ByteBuffers, outside the Java heap, limited by -XX:MaxDirectMemorySize.",
    "lessons": [
      "5.1"
    ]
  },
  "dirty-checking": {
    "term": "Dirty checking",
    "def": "At flush, Hibernate compares each managed entity with the snapshot taken when it was loaded and issues an UPDATE for those that changed, so no explicit save call is needed.",
    "lessons": [
      "12.3",
      "12.1"
    ]
  },
  "dirty-read": {
    "term": "dirty read",
    "def": "Reading a value another transaction has written but not yet committed. If that transaction rolls back, the reader used data that never existed.",
    "lessons": [
      "10.6"
    ]
  },
  "discriminator-column": {
    "term": "Discriminator column",
    "def": "A column that records which subclass a row belongs to, used by SINGLE_TABLE inheritance (and optionally others).",
    "lessons": [
      "12.2"
    ]
  },
  "distributed-monolith": {
    "term": "Distributed monolith",
    "def": "A system split into services that still have to be changed, tested or deployed together, for example because they share a database or call each other in long synchronous chains. It pays the costs of distribution without the benefits.",
    "lessons": [
      "16.1"
    ]
  },
  "double-dispatch": {
    "term": "double dispatch",
    "def": "Choosing the code to run from the run-time types of two objects. Java dispatches only on the receiver, so Visitor does it in two calls: element.accept(visitor), then visitor.visitX(this).",
    "lessons": [
      "7.5"
    ]
  },
  "double-checked-locking": {
    "term": "double-checked locking",
    "def": "A lazy-initialisation idiom that checks a field without a lock, then again inside one. In Java it is only correct when the field is volatile (Java 5+).",
    "lessons": [
      "7.2"
    ]
  },
  "dry": {
    "term": "DRY (Don't Repeat Yourself)",
    "def": "Every piece of knowledge in a system should have one authoritative, unambiguous representation. It is about duplicated knowledge, not code that merely looks alike.",
    "lessons": [
      "7.1"
    ]
  },
  "dst-gap": {
    "term": "DST gap",
    "def": "Local times that never occur because clocks jump forward. java.time moves a local time in a gap forward by the gap’s length.",
    "lessons": [
      "1.10"
    ]
  },
  "dst-overlap": {
    "term": "DST overlap",
    "def": "Local times that occur twice because clocks go back. java.time keeps the previous (or earlier) offset; withLaterOffsetAtOverlap() picks the other.",
    "lessons": [
      "1.10"
    ]
  },
  "dto-projection": {
    "term": "DTO projection",
    "def": "A query that selects only the needed columns straight into a plain object or record, so no entities are loaded or managed.",
    "lessons": [
      "12.5",
      "12.9"
    ]
  },
  "dummy-node": {
    "term": "Dummy (sentinel) node",
    "def": "An extra node placed before the real head of a linked list so that inserting or deleting at the head needs no special case.",
    "lessons": [
      "4.3"
    ]
  },
  "dummy-object": {
    "term": "Dummy (test double)",
    "def": "An object passed only to fill a parameter; the tested code path never uses it.",
    "lessons": [
      "8.1"
    ]
  },
  "durability": {
    "term": "Durability",
    "def": "The ACID property that a committed change survives crashes, usually because its log records are flushed to durable storage before COMMIT returns.",
    "lessons": [
      "10.5"
    ]
  },
  "dynamic-dispatch": {
    "term": "Dynamic dispatch",
    "def": "Choosing which overriding method to run at run time, from the actual class of the object, not the declared type of the variable.",
    "lessons": [
      "1.3"
    ]
  },
  "dynamic-programming": {
    "term": "Dynamic programming (DP)",
    "def": "Solving a problem by breaking it into overlapping subproblems, solving each one once, and storing the answers to build bigger answers.",
    "lessons": [
      "4.17"
    ]
  },
  "dynamic-proxy": {
    "term": "dynamic proxy",
    "def": "A class generated at run time by java.lang.reflect.Proxy that implements given interfaces and sends every call to an InvocationHandler.",
    "lessons": [
      "7.3"
    ]
  },
  "eden": {
    "term": "eden",
    "def": "The part of the young generation where new objects are allocated, usually by bumping a pointer.",
    "lessons": [
      "5.1",
      "5.4"
    ]
  },
  "effectively-final": {
    "term": "effectively final",
    "def": "A local variable that is never reassigned after initialisation, even without the final keyword. Only such variables can be captured by lambdas.",
    "lessons": [
      "2.2"
    ]
  },
  "embeddable": {
    "term": "Embeddable (value object)",
    "def": "A class with no identity of its own whose fields are stored as columns of the owning entity's table, such as an Address. Marked @Embeddable; JPA 3.2 allows records.",
    "lessons": [
      "12.2"
    ]
  },
  "enclosing-instance": {
    "term": "Enclosing instance",
    "def": "The outer object an inner-class object belongs to. javac stores it in a synthetic this$0 field when the inner class uses it, which keeps the outer object reachable.",
    "lessons": [
      "1.7"
    ]
  },
  "encounter-order": {
    "term": "encounter order",
    "def": "The order in which a collection presents its elements when iterated, e.g. index order for a List or insertion order for a LinkedHashSet. HashSet has none.",
    "lessons": [
      "3.1"
    ]
  },
  "entity-graph": {
    "term": "entity graph",
    "def": "A named list of attributes to load with an entity for one query, applied without rewriting the query (for example with Spring Data's @EntityGraph).",
    "lessons": [
      "12.5"
    ]
  },
  "entity-proxy": {
    "term": "Entity proxy",
    "def": "A generated subclass standing in for an entity that has not been loaded yet (from getReference or a lazy association). The first getter call runs the SELECT.",
    "lessons": [
      "12.3"
    ]
  },
  "equals-contract": {
    "term": "equals contract",
    "def": "The rules equals must follow: reflexive, symmetric, transitive, consistent, and x.equals(null) is false. Equal objects must also have equal hash codes.",
    "lessons": [
      "1.4"
    ]
  },
  "etag": {
    "term": "ETag",
    "def": "A version label the server sends with a representation. Clients send it back in If-None-Match (to get 304 Not Modified) or If-Match (to update only if nothing changed, otherwise 412).",
    "lessons": [
      "14.3"
    ]
  },
  "eventual-consistency": {
    "term": "Eventual consistency",
    "def": "A guarantee that, once updates stop, all copies of the data converge to the same value. In between, readers may see stale data, so the design must tolerate that window.",
    "lessons": [
      "16.1",
      "16.4"
    ]
  },
  "exception-chaining": {
    "term": "Exception chaining",
    "def": "Passing the original exception as the cause of a new one (new X(msg, cause)), so the full chain is kept for diagnosis and available via getCause().",
    "lessons": [
      "1.8"
    ]
  },
  "exception-translation": {
    "term": "Exception translation",
    "def": "Catching a lower layer’s exception at a boundary and throwing one that makes sense to the layer above, so storage or protocol details do not leak into its API.",
    "lessons": [
      "1.8"
    ]
  },
  "exception-translation-filter": {
    "term": "ExceptionTranslationFilter",
    "def": "The Spring Security filter that turns authentication and access-denied exceptions from later filters into responses: the AuthenticationEntryPoint for unauthenticated callers, the AccessDeniedHandler for authenticated ones.",
    "lessons": [
      "15.2"
    ]
  },
  "exchanger": {
    "term": "Exchanger",
    "def": "A meeting point where exactly two threads swap one object each.",
    "lessons": [
      "6.5"
    ]
  },
  "exhaustive-switch": {
    "term": "Exhaustive switch",
    "def": "A switch whose labels cover every possible value of the selector, checked by the compiler. Over a sealed type this needs no default, so a new subtype becomes a compile error.",
    "lessons": [
      "1.9"
    ]
  },
  "exponential-backoff": {
    "term": "exponential backoff with jitter",
    "def": "Waiting longer before each retry (for example 100 ms, then 200 ms, then 400 ms, up to a cap) and adding randomness so many clients do not retry in lock-step.",
    "lessons": [
      "14.4"
    ]
  },
  "expression-index": {
    "term": "expression index",
    "def": "An index on the result of an expression, such as lower(email). It helps only queries that use exactly that expression.",
    "lessons": [
      "10.8"
    ]
  },
  "facade-pattern": {
    "term": "Facade",
    "def": "A structural pattern that gives a simple, unified entry point to a complex subsystem, without stopping clients from using the subsystem directly.",
    "lessons": [
      "7.3"
    ]
  },
  "factory-method": {
    "term": "Factory Method",
    "def": "A GoF pattern: a class declares a creation method and lets subclasses override it to decide which concrete class to create, e.g. Collection.iterator().",
    "lessons": [
      "7.2"
    ]
  },
  "fail-fast": {
    "term": "fail-fast iterator",
    "def": "An iterator that throws ConcurrentModificationException, on a best-effort basis, if its collection is structurally modified other than through the iterator. Used by java.util collections.",
    "lessons": [
      "3.5"
    ]
  },
  "fair-lock": {
    "term": "fair lock",
    "def": "A lock that grants access roughly in arrival order (the longest waiter first). It prevents starvation but usually lowers throughput.",
    "lessons": [
      "6.4"
    ]
  },
  "fake-object": {
    "term": "Fake",
    "def": "A working but simplified implementation that is fine for tests but not for production, such as an in-memory repository.",
    "lessons": [
      "8.1",
      "8.3"
    ]
  },
  "fencing-token": {
    "term": "fencing token",
    "def": "A number that increases each time a lock is granted. The storage being protected rejects writes carrying an older token, so a lock holder that paused past its lease cannot do damage.",
    "lessons": [
      "11.6"
    ]
  },
  "fetch-type": {
    "term": "fetch type (EAGER / LAZY)",
    "def": "Whether JPA loads an association together with its owner (EAGER) or on first access (LAZY). To-one associations default to EAGER, collections to LAZY.",
    "lessons": [
      "12.5"
    ]
  },
  "filter-chain-proxy": {
    "term": "FilterChainProxy",
    "def": "The Spring bean behind Spring Security's servlet integration. It picks the first SecurityFilterChain whose matcher fits the request, runs it, and clears the SecurityContext afterwards.",
    "lessons": [
      "15.2"
    ]
  },
  "flaky-test": {
    "term": "Flaky test",
    "def": "A test that sometimes passes and sometimes fails with no change to the code, usually because of time, threads, the network or shared state.",
    "lessons": [
      "8.1",
      "8.5"
    ]
  },
  "floyd-warshall": {
    "term": "Floyd-Warshall algorithm",
    "def": "An all-pairs shortest-path algorithm that tries each vertex k as an intermediate stop for every pair. It takes V³ time and V² space.",
    "lessons": [
      "4.15"
    ]
  },
  "floyd-cycle": {
    "term": "Floyd’s cycle detection (tortoise and hare)",
    "def": "Two pointers move through a sequence at speeds 1 and 2; they meet if and only if there is a cycle. Uses O(1) memory.",
    "lessons": [
      "4.3"
    ]
  },
  "flush": {
    "term": "Flush",
    "def": "Sending the persistence context's queued inserts, updates and deletes to the database as SQL. It happens before commit, before some queries, or when flush() is called; it does not commit.",
    "lessons": [
      "12.3"
    ]
  },
  "flush-mode": {
    "term": "Flush mode",
    "def": "When a persistence context flushes automatically: AUTO (default: before commit and before overlapping queries), COMMIT, or Hibernate's MANUAL and ALWAYS.",
    "lessons": [
      "12.3"
    ]
  },
  "flyweight-pattern": {
    "term": "Flyweight",
    "def": "A structural pattern that shares objects holding intrinsic (shared, immutable) state, while callers pass in the extrinsic, per-use state.",
    "lessons": [
      "7.3"
    ]
  },
  "foreign-key": {
    "term": "Foreign key",
    "def": "Columns in a child table whose values must match the primary key or a UNIQUE key of a parent row, or be NULL.",
    "lessons": [
      "10.1"
    ]
  },
  "full-gc": {
    "term": "full GC (major collection)",
    "def": "A collection of the whole heap, including the old generation. Usually much longer than a minor GC.",
    "lessons": [
      "5.4"
    ]
  },
  "configuration-mode": {
    "term": "full vs lite configuration mode",
    "def": "Full mode (@Configuration) subclasses the configuration class so calls between @Bean methods return the container's singleton; lite mode (proxyBeanMethods = false or @Component) treats them as plain method calls.",
    "lessons": [
      "13.2"
    ]
  },
  "functional-dependency": {
    "term": "Functional dependency",
    "def": "A rule X → Y meaning that rows that agree on columns X must agree on columns Y, for example zip → city.",
    "lessons": [
      "10.4"
    ]
  },
  "functional-interface": {
    "term": "functional interface",
    "def": "An interface with exactly one abstract method, such as Function, Predicate or Comparator. Lambdas and method references are instances of one.",
    "lessons": [
      "2.2"
    ]
  },
  "garbage-collection": {
    "term": "garbage collection (GC)",
    "def": "The JVM's automatic reclaiming of memory held by objects that the program can no longer reach. Objects are never freed explicitly.",
    "lessons": [
      "5.4"
    ]
  },
  "gc-root": {
    "term": "GC root",
    "def": "A reference into the heap from outside it, such as a local variable in a stack frame or a static field. Tracing for live objects starts from the roots.",
    "lessons": [
      "5.4"
    ]
  },
  "gin-index": {
    "term": "GIN index",
    "def": "PostgreSQL's generalized inverted index: maps each item (array element, jsonb key, word) to the rows containing it. Used for containment and full-text search.",
    "lessons": [
      "10.8"
    ]
  },
  "git-bisect": {
    "term": "git bisect",
    "def": "A binary search through history for the first commit where a test starts failing; it needs about log2 N test runs for N commits.",
    "lessons": [
      "9.2"
    ]
  },
  "gitflow": {
    "term": "GitFlow",
    "def": "A branching model with permanent master and develop branches plus feature, release and hotfix branches; suited to software that ships several versions.",
    "lessons": [
      "9.2"
    ]
  },
  "gradle-task": {
    "term": "Gradle task",
    "def": "A unit of build work (compileJava, test, jar). Tasks form a graph, and Gradle runs only the requested task and the tasks it depends on.",
    "lessons": [
      "9.1"
    ]
  },
  "granted-authority": {
    "term": "Granted authority",
    "def": "A permission string attached to an authenticated user in Spring Security, such as ROLE_ADMIN or SCOPE_orders.read. A role is an authority with the ROLE_ prefix.",
    "lessons": [
      "15.4",
      "15.5"
    ]
  },
  "graph": {
    "term": "Graph",
    "def": "A set of vertices (nodes) joined by edges. Edges may be directed or undirected, and may carry weights such as cost or distance.",
    "lessons": [
      "4.13",
      "4.14",
      "4.15"
    ]
  },
  "greedy-algorithm": {
    "term": "Greedy algorithm",
    "def": "An algorithm that builds a solution step by step, always taking the choice that looks best right now and never undoing it. It is only correct when that local choice can be proved safe.",
    "lessons": [
      "4.18"
    ]
  },
  "hash-spreading": {
    "term": "Hash spreading",
    "def": "HashMap's step h ^ (h >>> 16), which mixes the high 16 bits of a hash code into the low bits before masking, so keys that differ only in high bits do not all land in one bucket.",
    "lessons": [
      "3.3"
    ]
  },
  "hash-code": {
    "term": "hashCode()",
    "def": "An int that every Java object can report. Equal objects must return equal hash codes; hash tables use it to choose a bucket.",
    "lessons": [
      "1.4",
      "3.3"
    ]
  },
  "java-heap": {
    "term": "Heap (JVM)",
    "def": "The memory area, shared by all threads, where objects and arrays are allocated. The garbage collector reclaims objects that are no longer reachable.",
    "lessons": [
      "1.2"
    ]
  },
  "heap-order": {
    "term": "Heap order",
    "def": "The rule that every parent in a heap is less than or equal to its children (min-heap) or greater than or equal to them (max-heap). Only the root is guaranteed to be the extreme value.",
    "lessons": [
      "4.10"
    ]
  },
  "heap-pollution": {
    "term": "heap pollution",
    "def": "A variable of a parameterized type refers to an object that is not of that type, usually through raw types or generic varargs. It fails later with a ClassCastException far from the cause.",
    "lessons": [
      "2.1"
    ]
  },
  "heapify": {
    "term": "Heapify",
    "def": "Building a heap from an unordered array by sinking every parent, from the last parent back to the root. It takes O(n) time, at most 2n compares.",
    "lessons": [
      "4.10"
    ]
  },
  "tree-height": {
    "term": "Height (of a tree)",
    "def": "The number of edges on the longest root-to-leaf path; a single node has height 0. Some sources, including the notes, count nodes instead (one more).",
    "lessons": [
      "4.7"
    ]
  },
  "hermetic-test": {
    "term": "Hermetic test",
    "def": "A test that contains everything it needs to set up, run and tear down, and assumes nothing about its environment or the order tests run in.",
    "lessons": [
      "8.1"
    ]
  },
  "hmac": {
    "term": "HMAC",
    "def": "A message authentication code built from a hash and a shared secret key (RFC 2104). It proves integrity and origin, but only to parties that hold the same key.",
    "lessons": [
      "15.1"
    ]
  },
  "holder-idiom": {
    "term": "holder idiom",
    "def": "Lazy, thread-safe initialisation through a private static nested class whose static final field is set when the nested class is first used; the JVM's class initialisation makes it safe.",
    "lessons": [
      "7.2"
    ]
  },
  "hook-method": {
    "term": "hook method",
    "def": "In Template Method, a step with a harmless default (often empty) that subclasses may override but do not have to.",
    "lessons": [
      "7.4"
    ]
  },
  "hotspot": {
    "term": "hotspot",
    "def": "One partition, shard or node receiving far more traffic than the others, for example because keys are monotonic or one key is very popular.",
    "lessons": [
      "11.2"
    ]
  },
  "http-service-client": {
    "term": "HTTP service client (@HttpExchange)",
    "def": "A Java interface whose methods are annotated with @GetExchange, @PostExchange and so on; Spring generates the implementation on top of RestClient or WebClient. Boot 4 registers them through @ImportHttpServices groups.",
    "lessons": [
      "14.4"
    ]
  },
  "id-token": {
    "term": "ID token",
    "def": "An OIDC JWT about the user's sign-in (sub, auth_time, nonce) whose audience is the client. The client validates it; it must not be sent to APIs as an access token.",
    "lessons": [
      "15.5"
    ]
  },
  "idempotency-key": {
    "term": "idempotency key",
    "def": "A unique value the client sends with every attempt of one intended operation (usually in an Idempotency-Key header). The server stores it with the result, so a retry replays the stored response instead of doing the work twice.",
    "lessons": [
      "14.3",
      "14.4"
    ]
  },
  "idempotent-method": {
    "term": "idempotent method",
    "def": "An HTTP method whose effect on the server is the same whether it is sent once or many times: the safe methods plus PUT and DELETE. POST and PATCH are not idempotent, so they are not safe to retry blindly.",
    "lessons": [
      "14.3",
      "14.4"
    ]
  },
  "identity-column": {
    "term": "Identity column",
    "def": "A column declared GENERATED ALWAYS or BY DEFAULT AS IDENTITY, whose values come from an implicit sequence. It is not unique by itself; pair it with a primary key.",
    "lessons": [
      "10.1"
    ]
  },
  "identity-hash": {
    "term": "Identity hash code",
    "def": "The value Object.hashCode returns when a class does not override it. In HotSpot it is a random-looking number stored in the object header, not the memory address.",
    "lessons": [
      "1.4"
    ]
  },
  "idor": {
    "term": "IDOR (insecure direct object reference)",
    "def": "An access-control bug where the server trusts an id from the request (for example /orders/43) without checking that the caller may access that object.",
    "lessons": [
      "15.4"
    ]
  },
  "image-layer": {
    "term": "Image layer",
    "def": "One read-only filesystem change in an image, created by one Dockerfile instruction. Layers are cached, stored and downloaded separately.",
    "lessons": [
      "9.3"
    ]
  },
  "immutable-object": {
    "term": "Immutable object",
    "def": "An object whose state cannot change after construction. It can be shared freely between threads and is safe to use as a map key.",
    "lessons": [
      "1.5"
    ]
  },
  "implicit-commit": {
    "term": "Implicit commit",
    "def": "MySQL behaviour where certain statements, notably DDL, commit the current transaction before running, so pending changes can no longer be rolled back.",
    "lessons": [
      "10.5"
    ]
  },
  "independent-deployability": {
    "term": "Independent deployability",
    "def": "The ability to release one service to production without releasing, or coordinating with, any other service. It is the defining benefit of microservices.",
    "lessons": [
      "16.1"
    ]
  },
  "index-only-scan": {
    "term": "index-only scan",
    "def": "A PostgreSQL plan that reads only the index. It still checks the table for pages the visibility map does not mark all-visible (reported as Heap Fetches).",
    "lessons": [
      "10.8"
    ]
  },
  "inline-mock-maker": {
    "term": "Inline mock maker",
    "def": "Mockito's default way of building mocks since 5.0: it rewrites the bytecode of the real class through a Java agent, so final classes and static methods can be mocked.",
    "lessons": [
      "8.3"
    ]
  },
  "inner-class": {
    "term": "Inner class",
    "def": "A nested class that is not explicitly or implicitly static (JLS 8.1.3): a member inner class, a local class or an anonymous class. Static nested classes are not inner classes.",
    "lessons": [
      "1.7"
    ]
  },
  "inner-join": {
    "term": "Inner join",
    "def": "A join that returns one row for every pair of rows, one from each table, that satisfies the join condition. Rows without a partner are dropped.",
    "lessons": [
      "10.2"
    ]
  },
  "inorder-successor": {
    "term": "Inorder successor",
    "def": "The node that comes next in inorder traversal; for a node with a right subtree, the smallest key in that subtree.",
    "lessons": [
      "4.7"
    ]
  },
  "instance-initializer": {
    "term": "Instance initializer",
    "def": "A { … } block in a class body (or a field initializer) that runs for every new object, after super(…) returns and before the rest of the constructor body.",
    "lessons": [
      "1.7"
    ]
  },
  "integer-cache": {
    "term": "Integer cache",
    "def": "Pre-built Integer objects for −128 to 127 that Integer.valueOf (and so autoboxing) reuses. Boxing values outside the range usually creates new objects.",
    "lessons": [
      "1.2"
    ]
  },
  "isp": {
    "term": "Interface Segregation Principle",
    "def": "Keep interfaces small so that clients do not depend on methods they do not use.",
    "lessons": [
      "7.1"
    ]
  },
  "intermediate-operation": {
    "term": "intermediate operation",
    "def": "A lazy stream operation such as filter, map or sorted that returns a new stream instead of a result.",
    "lessons": [
      "2.3"
    ]
  },
  "interning": {
    "term": "Interning",
    "def": "Replacing a string with the single shared copy from the string pool, via String.intern() or automatically for literals.",
    "lessons": [
      "1.5"
    ]
  },
  "interpreter-pattern": {
    "term": "Interpreter pattern",
    "def": "A behavioural pattern that represents sentences of a small language as a tree of expression objects, each with an interpret(context) method.",
    "lessons": [
      "7.5"
    ]
  },
  "interrupt-status": {
    "term": "interrupt status (flag)",
    "def": "A per-thread boolean set by interrupt(). Blocking methods such as sleep, wait and join react by throwing InterruptedException and clearing it; other code must check it.",
    "lessons": [
      "6.1"
    ]
  },
  "invariance": {
    "term": "invariance (generics)",
    "def": "List<Integer> is not a subtype of List<Number>, even though Integer is a subtype of Number. Arrays, by contrast, are covariant.",
    "lessons": [
      "2.1"
    ]
  },
  "inversion-of-control": {
    "term": "inversion of control",
    "def": "The property of a framework that it calls your code, rather than your code calling it. It is what distinguishes a framework from a library.",
    "lessons": [
      "7.1"
    ]
  },
  "ioc": {
    "term": "inversion of control (IoC)",
    "def": "A design in which a framework, not your code, creates objects and connects them. Your classes declare what they need and the container supplies it.",
    "lessons": [
      "13.1"
    ]
  },
  "inverted-index": {
    "term": "inverted index",
    "def": "A search structure mapping each term to the list of documents (and positions) that contain it, used by Lucene, Elasticsearch and OpenSearch.",
    "lessons": [
      "11.5"
    ]
  },
  "isolation": {
    "term": "Isolation",
    "def": "The ACID property governing what concurrent transactions may see of each other; isolation levels set how strict it is, and only SERIALIZABLE is equivalent to running them one by one.",
    "lessons": [
      "10.5"
    ]
  },
  "isolation-level": {
    "term": "isolation level",
    "def": "A setting (READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ, SERIALIZABLE) that decides which anomalies a database allows between transactions running at the same time. Engines implement the same names differently.",
    "lessons": [
      "10.6"
    ]
  },
  "iterator-pattern": {
    "term": "Iterator pattern",
    "def": "A behavioural pattern that gives sequential access to the elements of a collection without exposing how they are stored. In Java: Iterable and Iterator.",
    "lessons": [
      "7.5"
    ]
  },
  "jakarta-persistence": {
    "term": "Jakarta Persistence (JPA)",
    "def": "The standard Java API for ORM (jakarta.persistence.*): annotations, EntityManager, JPQL and Criteria. Hibernate is one implementation; version 3.2 is current.",
    "lessons": [
      "12.1"
    ]
  },
  "jvm-heap": {
    "term": "Java heap",
    "def": "The memory area shared by all threads where every object and array is allocated and garbage collected. Its maximum is set by -Xmx or by RAM percentage.",
    "lessons": [
      "5.1"
    ]
  },
  "jdbc-batching": {
    "term": "JDBC batching",
    "def": "Sending many executions of the same statement in one round trip (addBatch/executeBatch). Hibernate does it at flush when hibernate.jdbc.batch_size is set.",
    "lessons": [
      "12.2"
    ]
  },
  "jdk": {
    "term": "JDK (Java Development Kit)",
    "def": "The full Java toolkit: the javac compiler, tools such as javap and jlink, the class library and a JVM.",
    "lessons": [
      "1.1"
    ]
  },
  "jit-compiler": {
    "term": "JIT compiler",
    "def": "A just-in-time compiler: it turns frequently run bytecode into native machine code while the program runs. HotSpot has two, C1 (fast to compile) and C2 (highly optimising).",
    "lessons": [
      "1.1"
    ]
  },
  "jlink": {
    "term": "jlink",
    "def": "A JDK tool that assembles only the modules an application needs into a custom runtime image. It replaced the separate JRE download.",
    "lessons": [
      "1.1"
    ]
  },
  "join-fetch": {
    "term": "JOIN FETCH (fetch join)",
    "def": "A JPQL join that also loads the joined association into the returned entities, in the same SQL statement.",
    "lessons": [
      "12.5"
    ]
  },
  "join-point": {
    "term": "join point",
    "def": "A point in a running program where advice can apply. In Spring AOP it is always the execution of a method on a bean, reached through its proxy.",
    "lessons": [
      "13.4"
    ]
  },
  "jpa-auditing": {
    "term": "JPA auditing",
    "def": "Spring Data filling @CreatedDate, @LastModifiedDate, @CreatedBy and @LastModifiedBy fields automatically through an entity listener.",
    "lessons": [
      "12.9"
    ]
  },
  "jpql": {
    "term": "JPQL / HQL",
    "def": "Query languages over entities and their attributes rather than tables and columns. JPQL is the JPA standard; HQL is Hibernate's superset of it.",
    "lessons": [
      "12.6"
    ]
  },
  "junit-extension": {
    "term": "JUnit extension",
    "def": "A class registered with @ExtendWith that hooks into the test lifecycle (callbacks, parameter resolution, exception handling). It replaces JUnit 4 runners and rules.",
    "lessons": [
      "8.2"
    ]
  },
  "junit-platform": {
    "term": "JUnit Platform",
    "def": "The part of JUnit that discovers and launches tests for build tools and IDEs. Test engines such as Jupiter plug into it.",
    "lessons": [
      "8.2"
    ]
  },
  "jvm": {
    "term": "JVM (Java Virtual Machine)",
    "def": "The program that loads, verifies and runs bytecode, interpreting it at first and JIT-compiling hot code. The OpenJDK JVM is called HotSpot.",
    "lessons": [
      "1.1"
    ]
  },
  "container-awareness": {
    "term": "JVM container awareness",
    "def": "The JVM reading cgroup memory and CPU limits (UseContainerSupport, on by default on Linux) and sizing the heap, GC and thread pools from them instead of from the host.",
    "lessons": [
      "9.3"
    ]
  },
  "jvm-stack": {
    "term": "JVM stack (thread stack)",
    "def": "Per-thread memory holding one frame per active method call, with its local variables and partial results. Its size is set by -Xss.",
    "lessons": [
      "5.1"
    ]
  },
  "jwks": {
    "term": "JWKS (JSON Web Key Set)",
    "def": "A JSON document of public keys, identified by kid, that an issuer publishes so resource servers can verify token signatures and pick up rotated keys.",
    "lessons": [
      "15.5"
    ]
  },
  "jwt": {
    "term": "JWT (JSON Web Token)",
    "def": "RFC 7519: a compact token of base64url header, claims and signature (or encryption). Signed JWTs can be validated locally with the issuer's public key.",
    "lessons": [
      "15.5"
    ]
  },
  "kiss": {
    "term": "KISS",
    "def": "\"Keep it simple, stupid\": treat simplicity as a design goal and avoid complexity that the problem does not need.",
    "lessons": [
      "7.1"
    ]
  },
  "lambda": {
    "term": "lambda expression",
    "def": "A short anonymous function such as (a, b) -> a + b. It must be assigned to a functional interface, which gives it its type.",
    "lessons": [
      "2.2"
    ]
  },
  "lapsed-listener": {
    "term": "lapsed listener",
    "def": "An observer that is no longer needed but was never unregistered, so the subject keeps it reachable and keeps notifying it: a common memory leak.",
    "lessons": [
      "7.5"
    ]
  },
  "last-write-wins": {
    "term": "last-write-wins (LWW)",
    "def": "A conflict rule that keeps the value with the latest timestamp and silently discards concurrent writes. It depends on clocks, which can be skewed.",
    "lessons": [
      "11.3"
    ]
  },
  "law-of-demeter": {
    "term": "Law of Demeter",
    "def": "A method should only call methods on its immediate friends: its own object, its parameters, objects it creates and its own fields, not objects reached through them.",
    "lessons": [
      "7.1"
    ]
  },
  "layered-jar": {
    "term": "Layered jar",
    "def": "A Spring Boot jar whose layers.idx file splits contents into dependencies, loader, snapshot dependencies and application, so each can become its own image layer.",
    "lessons": [
      "9.3"
    ]
  },
  "lazy-initialization-exception": {
    "term": "LazyInitializationException",
    "def": "Hibernate's error when code touches a lazy association after the persistence context that loaded the entity has closed.",
    "lessons": [
      "12.5"
    ]
  },
  "leftmost-prefix": {
    "term": "leftmost-prefix rule",
    "def": "A composite index on (a, b, c) can narrow searches on a, on a and b, or on all three, but not on b or c alone (unless the engine can skip-scan).",
    "lessons": [
      "10.8"
    ]
  },
  "legacy-callout": {
    "term": "Legacy callout",
    "def": "A box that names an older API or behaviour (often from the original notes), says what replaced it, and in which version.",
    "lessons": [
      "0.1"
    ]
  },
  "linearizability": {
    "term": "linearizability",
    "def": "A consistency model in which every operation appears to take effect at a single instant between its start and end, so a replicated system behaves like one up-to-date copy. CAP's C.",
    "lessons": [
      "11.3"
    ]
  },
  "lsp": {
    "term": "Liskov Substitution Principle",
    "def": "Any implementation of a type must work wherever that type is expected, without surprising the code that uses it.",
    "lessons": [
      "7.1"
    ]
  },
  "littles-law": {
    "term": "Little's Law",
    "def": "In a stable system, the average number of requests in flight equals throughput × average time each request spends in the system.",
    "lessons": [
      "6.9"
    ]
  },
  "livelock": {
    "term": "livelock",
    "def": "Threads keep reacting to each other (for example backing off and retrying in step) so they stay busy but make no progress.",
    "lessons": [
      "6.3"
    ]
  },
  "liveness-probe": {
    "term": "Liveness probe",
    "def": "A periodic check whose failure makes the kubelet restart the container. It should detect only failures a restart can fix, never external outages.",
    "lessons": [
      "9.4"
    ]
  },
  "load-factor": {
    "term": "Load factor",
    "def": "How full a hash table may get before it grows: entries ÷ buckets. HashMap's default is 0.75, so 16 buckets hold up to 12 entries.",
    "lessons": [
      "3.3"
    ]
  },
  "lock-ordering": {
    "term": "lock ordering",
    "def": "Making every thread acquire a set of locks in one global order (for example by account id), which makes a wait-for cycle, and so a deadlock, impossible.",
    "lessons": [
      "6.3"
    ]
  },
  "lock-timeout": {
    "term": "lock timeout",
    "def": "How long a statement waits for a row lock before failing. 0 means fail immediately (NOWAIT); JPA's -2 means skip locked rows.",
    "lessons": [
      "12.8"
    ]
  },
  "loop-invariant": {
    "term": "Loop invariant",
    "def": "A statement that is true before and after every iteration of a loop; choosing it first makes boundary updates in searches easy to get right.",
    "lessons": [
      "4.6"
    ]
  },
  "lossless-decomposition": {
    "term": "Lossless decomposition",
    "def": "A split of a table into smaller tables whose join gives back exactly the original rows, with none missing and none invented.",
    "lessons": [
      "10.4"
    ]
  },
  "lost-update": {
    "term": "lost update",
    "def": "Two transactions read a value, each computes a new one and writes it; the second write silently erases the first.",
    "lessons": [
      "10.6"
    ]
  },
  "lower-bound": {
    "term": "Lower bound / upper bound (search)",
    "def": "lower_bound(key) is the first index whose value is at least key; upper_bound(key) is the first index whose value is greater than key.",
    "lessons": [
      "4.6"
    ]
  },
  "lru-cache": {
    "term": "LRU cache",
    "def": "A bounded cache that evicts the Least Recently Used entry when full. In Java: an access-ordered LinkedHashMap whose removeEldestEntry returns size() > max.",
    "lessons": [
      "3.4"
    ]
  },
  "radix-sort": {
    "term": "LSD radix sort",
    "def": "Sorts fixed-length keys by running a stable counting sort on each digit, least significant first.",
    "lessons": [
      "4.5"
    ]
  },
  "lts-release": {
    "term": "LTS release",
    "def": "A long-term-support Java release that vendors keep patching for years: 8, 11, 17, 21 and 25, with 29 planned for September 2027.",
    "lessons": [
      "1.1"
    ]
  },
  "managed-entity": {
    "term": "Managed entity",
    "def": "An entity instance tracked by a persistence context. Its changes are detected by dirty checking and written at flush.",
    "lessons": [
      "12.3"
    ]
  },
  "mapped-by": {
    "term": "mappedBy",
    "def": "The attribute that marks the inverse side of a bidirectional association and names the owning field. Changes made only on the inverse side are not written.",
    "lessons": [
      "12.4"
    ]
  },
  "mark-compact": {
    "term": "mark-compact",
    "def": "Marking live objects, then sliding them together and updating references, so free space becomes one contiguous block.",
    "lessons": [
      "5.4"
    ]
  },
  "mark-sweep": {
    "term": "mark-sweep",
    "def": "Marking live objects, then putting every unmarked block on a free list. Leaves holes (fragmentation).",
    "lessons": [
      "5.4"
    ]
  },
  "mediator-pattern": {
    "term": "Mediator pattern",
    "def": "A behavioural pattern in which a set of objects (colleagues) talk only to a mediator, which holds the rules for how they interact, instead of referring to each other directly.",
    "lessons": [
      "7.5"
    ]
  },
  "memento-pattern": {
    "term": "Memento pattern",
    "def": "A behavioural pattern that captures an object's internal state as an opaque snapshot so it can be restored later, without exposing that state to the object that stores the snapshot.",
    "lessons": [
      "7.5"
    ]
  },
  "memoization": {
    "term": "Memoization",
    "def": "Top-down dynamic programming: keep the recursive function, but cache each result so a repeated call returns the stored answer.",
    "lessons": [
      "4.17"
    ]
  },
  "memory-mapped-file": {
    "term": "memory-mapped file",
    "def": "A file region mapped by the OS into the process's address space, read and written like memory (FileChannel.map returns a MappedByteBuffer).",
    "lessons": [
      "2.7"
    ]
  },
  "merge-commit": {
    "term": "Merge commit",
    "def": "A commit with two (or more) parents that joins separate lines of history without rewriting either.",
    "lessons": [
      "9.2"
    ]
  },
  "metaspace": {
    "term": "Metaspace",
    "def": "Native (non-heap) memory where HotSpot stores class metadata. It replaced PermGen in JDK 8 and is capped only if -XX:MaxMetaspaceSize is set.",
    "lessons": [
      "5.1"
    ]
  },
  "method-hiding": {
    "term": "Method hiding",
    "def": "A static method in a subclass with the same signature as a static method in its superclass. It hides, not overrides: the call is chosen from the declared type.",
    "lessons": [
      "1.3"
    ]
  },
  "method-reference": {
    "term": "method reference",
    "def": "Shorthand for a lambda that calls one existing method: static (Integer::parseInt), bound (System.out::println), unbound (String::length) or constructor (ArrayList::new).",
    "lessons": [
      "2.2"
    ]
  },
  "method-security": {
    "term": "Method security",
    "def": "Authorization checks on Spring bean methods (@PreAuthorize, @PostAuthorize and others), enforced by an AOP proxy around the bean.",
    "lessons": [
      "15.4"
    ]
  },
  "microservice-architecture": {
    "term": "Microservice architecture",
    "def": "An architecture of two or more independently deployable, loosely coupled services. Each owns one or more subdomains, has its own data, and is owned by one team.",
    "lessons": [
      "16.1",
      "16.2",
      "16.4"
    ]
  },
  "minor-gc": {
    "term": "minor GC (young collection)",
    "def": "A collection of the young generation only. Live objects are copied to a survivor space or promoted; everything else in eden is reclaimed without being touched.",
    "lessons": [
      "5.4"
    ]
  },
  "mock-object": {
    "term": "Mock",
    "def": "A test double that is told which calls to expect and fails the test if they do not happen as expected (behaviour verification).",
    "lessons": [
      "8.1"
    ]
  },
  "mod-count": {
    "term": "modCount",
    "def": "A counter inside java.util collections that increases on every structural change. Fail-fast iterators compare it with the value they saw at creation.",
    "lessons": [
      "3.5"
    ]
  },
  "modular-monolith": {
    "term": "Modular monolith",
    "def": "A monolith whose code is split into modules with enforced boundaries, usually one per business area. You keep one deployment and local transactions but gain much of the maintainability of separate services.",
    "lessons": [
      "16.1",
      "16.2"
    ]
  },
  "monitor": {
    "term": "monitor (intrinsic lock)",
    "def": "The lock built into every Java object, acquired by synchronized and used by wait/notify. Only one thread can own it at a time.",
    "lessons": [
      "6.3"
    ]
  },
  "monolith": {
    "term": "Monolith (monolithic architecture)",
    "def": "An application built and deployed as one unit that contains all its subdomains and usually one database. All calls are local, and it can still run as many identical copies behind a load balancer.",
    "lessons": [
      "16.1"
    ]
  },
  "monotone-property": {
    "term": "Monotone (window) property",
    "def": "A rule about a range that, once broken by growing the range, stays broken until the range shrinks. Sliding windows rely on it.",
    "lessons": [
      "4.2"
    ]
  },
  "monotone-predicate": {
    "term": "Monotone predicate",
    "def": "A yes/no test over ordered values that is false up to some point and true from then on, so binary search can find the switch point.",
    "lessons": [
      "4.6"
    ]
  },
  "monotonic-stack": {
    "term": "Monotonic stack",
    "def": "A stack kept in increasing or decreasing order; each new element pops those it beats. Each element is pushed and popped once, giving O(n) for next-greater-style problems.",
    "lessons": [
      "4.4"
    ]
  },
  "mfa": {
    "term": "Multi-factor authentication (MFA)",
    "def": "Requiring two or more independent factors, such as a password plus a one-time token or a passkey. Spring Security 7 records each factor as a FACTOR_* authority.",
    "lessons": [
      "15.3"
    ]
  },
  "multi-stage-build": {
    "term": "Multi-stage build",
    "def": "A Dockerfile with several FROM stages where only selected files are copied into the final stage, so build tools never reach the runtime image.",
    "lessons": [
      "9.3"
    ]
  },
  "multivalued-dependency": {
    "term": "Multivalued dependency",
    "def": "A rule saying a value determines a set of values independently of other columns, such as a student's courses and hobbies. Fourth normal form removes it.",
    "lessons": [
      "10.4"
    ]
  },
  "mvcc": {
    "term": "MVCC (multiversion concurrency control)",
    "def": "Keeping several versions of a row so that readers see a consistent snapshot without blocking writers. PostgreSQL keeps old versions in the table and removes them with VACUUM; InnoDB keeps them in undo logs.",
    "lessons": [
      "10.6"
    ]
  },
  "n-plus-one": {
    "term": "N+1 select problem",
    "def": "One query loads N rows, then one more query per row loads an association: 1 + N round trips, each fast, together slow.",
    "lessons": [
      "12.5"
    ]
  },
  "native-memory-tracking": {
    "term": "Native Memory Tracking (NMT)",
    "def": "A HotSpot feature (-XX:NativeMemoryTracking=summary) that reports the JVM's own memory use by category, read with jcmd VM.native_memory.",
    "lessons": [
      "5.1"
    ]
  },
  "natural-key": {
    "term": "Natural key",
    "def": "A key taken from the business data, such as an e-mail address or ISBN. Meaningful, but it can change.",
    "lessons": [
      "10.1"
    ]
  },
  "natural-ordering": {
    "term": "Natural ordering",
    "def": "The default order a class defines by implementing Comparable and its compareTo method, used by sorting and by TreeSet/TreeMap when no comparator is given.",
    "lessons": [
      "1.4"
    ]
  },
  "navigable-map": {
    "term": "NavigableMap",
    "def": "A sorted map with nearest-key methods (floorKey, ceilingKey, lowerKey, higherKey) and range views (headMap, tailMap, subMap, descendingMap). TreeMap implements it.",
    "lessons": [
      "3.4"
    ]
  },
  "nested-class": {
    "term": "Nested class",
    "def": "Any class declared inside another class or interface: a static nested class, a member inner class, a local class or an anonymous class.",
    "lessons": [
      "1.7"
    ]
  },
  "network-partition": {
    "term": "network partition",
    "def": "A failure in which some nodes cannot exchange messages with others while every node keeps running and receiving requests.",
    "lessons": [
      "11.3"
    ]
  },
  "transient-entity": {
    "term": "New (transient) entity",
    "def": "An entity object created with new that no persistence context knows about and that has no database row yet.",
    "lessons": [
      "12.3"
    ]
  },
  "next-key-lock": {
    "term": "next-key lock",
    "def": "An InnoDB lock on an index record plus the gap before it. Locking reads and writes over a range take them at REPEATABLE READ, which stops other sessions inserting into that range.",
    "lessons": [
      "10.6"
    ]
  },
  "non-repeatable-read": {
    "term": "non-repeatable read",
    "def": "Reading the same row twice in one transaction and getting different values, because another transaction committed a change in between.",
    "lessons": [
      "10.6"
    ]
  },
  "east-west-traffic": {
    "term": "North-south vs east-west traffic",
    "def": "North-south traffic enters or leaves the system (client to gateway); east-west traffic flows between services inside it. Gateways mostly handle the first, meshes the second.",
    "lessons": [
      "16.4"
    ]
  },
  "oauth2": {
    "term": "OAuth 2.0",
    "def": "An IETF framework (RFC 6749) that lets a client obtain limited access to a protected resource on a user's behalf, using access tokens issued by an authorization server instead of the user's password.",
    "lessons": [
      "15.5"
    ]
  },
  "impedance-mismatch": {
    "term": "Object-relational impedance mismatch",
    "def": "The friction between object models (references, inheritance, identity by ==) and relational models (foreign keys, joins, identity by primary key) that an ORM has to bridge.",
    "lessons": [
      "12.1"
    ]
  },
  "orm": {
    "term": "Object-relational mapping (ORM)",
    "def": "A library that maps classes to tables and objects to rows, writing the SQL to load and save them. Hibernate is an ORM.",
    "lessons": [
      "12.1"
    ]
  },
  "observer-pattern": {
    "term": "Observer pattern",
    "def": "A behavioural pattern where a subject keeps a list of observers and calls each of them directly when its state changes.",
    "lessons": [
      "7.5"
    ]
  },
  "old-generation": {
    "term": "old generation (tenured)",
    "def": "The heap area for long-lived objects promoted from the young generation. It is collected less often, by major or full GCs.",
    "lessons": [
      "5.1",
      "5.4"
    ]
  },
  "one-time-token": {
    "term": "One-time token (OTT) login",
    "def": "Login with a short-lived single-use token delivered out of band, usually as an e-mailed magic link. Spring Security has it since 6.4; tokens expire after 5 minutes by default.",
    "lessons": [
      "15.3"
    ]
  },
  "oom-kill": {
    "term": "OOM kill",
    "def": "The kernel terminating a process with SIGKILL because its cgroup exceeded the memory limit. The container exits with code 137 and Java gets no chance to throw an error.",
    "lessons": [
      "9.3"
    ]
  },
  "ocp": {
    "term": "Open-Closed Principle",
    "def": "A module should be open for extension but closed for modification: new behaviour is added as new code, such as a new implementation, rather than by editing existing code.",
    "lessons": [
      "7.1"
    ]
  },
  "open-session-in-view": {
    "term": "open-in-view (OSIV)",
    "def": "Keeping a persistence context open for a whole web request so lazy loading works in controllers and views. On by default in Spring Boot; widely considered an anti-pattern.",
    "lessons": [
      "12.5"
    ]
  },
  "openapi": {
    "term": "OpenAPI",
    "def": "The standard machine-readable description of an HTTP API: paths, operations, parameters, schemas, status codes and security. Tools generate documentation, clients, mocks and tests from it.",
    "lessons": [
      "14.3"
    ]
  },
  "oidc": {
    "term": "OpenID Connect (OIDC)",
    "def": "An identity layer on top of OAuth 2.0. Requesting the openid scope adds an ID token that tells the client who signed in.",
    "lessons": [
      "15.5"
    ]
  },
  "opportunistic-refactoring": {
    "term": "opportunistic refactoring",
    "def": "Cleaning up code whenever you work in it and notice a problem, rather than in separate scheduled phases; often summed up as leaving the code better than you found it.",
    "lessons": [
      "7.7"
    ]
  },
  "optimistic-locking": {
    "term": "optimistic locking",
    "def": "Detecting conflicting updates instead of preventing them: each UPDATE checks that a version column is unchanged, and fails if another transaction changed the row first.",
    "lessons": [
      "12.8"
    ]
  },
  "optimistic-read": {
    "term": "optimistic read",
    "def": "A StampedLock mode where a reader takes no lock, reads, and then calls validate(stamp) to check that no write happened in between; if one did, it retries with a real lock.",
    "lessons": [
      "6.4"
    ]
  },
  "orphan-removal": {
    "term": "Orphan removal",
    "def": "orphanRemoval = true on a one-to-one or one-to-many: a child removed from its parent's collection (or reference) is deleted at flush.",
    "lessons": [
      "12.4"
    ]
  },
  "outer-join": {
    "term": "Outer join (LEFT, RIGHT, FULL)",
    "def": "An inner join plus the unmatched rows of the left, right or both tables, with the other table's columns filled with NULL.",
    "lessons": [
      "10.2"
    ]
  },
  "overloading": {
    "term": "Overloading",
    "def": "Several methods with the same name but different parameter lists. The compiler picks one at compile time from the static types of the arguments.",
    "lessons": [
      "1.3"
    ]
  },
  "overriding": {
    "term": "Overriding",
    "def": "A subclass instance method with the same signature as an inherited one. The JVM picks the version from the object's run-time class.",
    "lessons": [
      "1.3"
    ]
  },
  "owasp-top-10": {
    "term": "OWASP Top 10",
    "def": "OWASP's ranked list of the most important web-application security risk categories. The 2025 edition starts with A01 Broken Access Control.",
    "lessons": [
      "15.1"
    ]
  },
  "owning-side": {
    "term": "Owning side",
    "def": "The side of a bidirectional association whose state Hibernate reads to write the foreign key or join table. In one-to-many/many-to-one it must be the many side.",
    "lessons": [
      "12.4"
    ]
  },
  "pacelc": {
    "term": "PACELC",
    "def": "Abadi's extension of CAP: if there is a Partition, trade Availability against Consistency; Else, trade Latency against Consistency.",
    "lessons": [
      "11.3"
    ]
  },
  "page-vs-slice": {
    "term": "Page vs Slice",
    "def": "Page runs an extra count query to know the total; Slice fetches one row more than the page size to know only whether a next page exists.",
    "lessons": [
      "12.9"
    ]
  },
  "parallel-change": {
    "term": "parallel change (expand and contract)",
    "def": "A way to make a backward-incompatible interface change safely in three phases: add the new form beside the old one, migrate every user, then remove the old form.",
    "lessons": [
      "7.7"
    ]
  },
  "parameterized-test": {
    "term": "Parameterized test",
    "def": "One test method run several times with different arguments supplied by a source such as @CsvSource or @MethodSource.",
    "lessons": [
      "8.2"
    ]
  },
  "partial-dependency": {
    "term": "Partial dependency",
    "def": "A non-prime column that depends on only part of a composite candidate key. Second normal form forbids it.",
    "lessons": [
      "10.4"
    ]
  },
  "partial-mock": {
    "term": "Partial mock (Mockito spy)",
    "def": "A real object wrapped by Mockito's spy(): real methods run unless you stub them, usually with doReturn().",
    "lessons": [
      "8.3"
    ]
  },
  "partition-key": {
    "term": "partition key (shard key)",
    "def": "The column or columns whose value decides which partition or shard a row belongs to.",
    "lessons": [
      "11.2"
    ]
  },
  "partition-pruning": {
    "term": "partition pruning",
    "def": "The planner skipping partitions that cannot contain matching rows, at plan time or at execution time. Check it with EXPLAIN.",
    "lessons": [
      "11.2"
    ]
  },
  "table-partitioning": {
    "term": "partitioning (table)",
    "def": "Splitting one logical table into smaller physical pieces on the same database server. Queries still name the one table; the database decides which pieces to read.",
    "lessons": [
      "11.2"
    ]
  },
  "pass-by-value": {
    "term": "Pass-by-value",
    "def": "Calling a method copies each argument's value into a new parameter variable. In Java that value is either a primitive or a reference, so a method can change an object but not the caller's variable.",
    "lessons": [
      "1.2"
    ]
  },
  "password-hash": {
    "term": "Password hash (adaptive)",
    "def": "A salted, deliberately slow one-way function for storing passwords, such as Argon2id, scrypt, bcrypt or PBKDF2. Its work factor can be raised as hardware gets faster.",
    "lessons": [
      "15.1",
      "15.3"
    ]
  },
  "pecs": {
    "term": "PECS",
    "def": "Producer Extends, Consumer Super: read from ? extends T parameters, write into ? super T parameters, and use no wildcard when you do both.",
    "lessons": [
      "2.1"
    ]
  },
  "persistence-context": {
    "term": "Persistence context",
    "def": "The set of managed entity instances a Session or EntityManager tracks: at most one instance per id, with snapshots for dirty checking. Changes are written to the database at flush.",
    "lessons": [
      "12.3",
      "12.1"
    ]
  },
  "pessimistic-locking": {
    "term": "pessimistic locking",
    "def": "Preventing conflicting updates by locking rows when reading them (SELECT … FOR UPDATE style), so other writers wait until the lock holder ends its transaction.",
    "lessons": [
      "12.8"
    ]
  },
  "phantom-read": {
    "term": "phantom",
    "def": "Running the same query twice in one transaction and getting a different set of rows, because another transaction inserted or deleted a matching row.",
    "lessons": [
      "10.6"
    ]
  },
  "phaser": {
    "term": "Phaser",
    "def": "A reusable barrier whose number of parties can change: threads register and deregister while it runs, and it counts phases.",
    "lessons": [
      "6.5"
    ]
  },
  "physical-transaction": {
    "term": "physical vs logical transaction",
    "def": "A physical transaction is the real database transaction on one connection. Each @Transactional method call is a logical scope that may share one physical transaction.",
    "lessons": [
      "12.10"
    ]
  },
  "pinning": {
    "term": "Pinning",
    "def": "When a blocked virtual thread cannot unmount and so keeps its carrier thread busy. Since JDK 24, synchronized no longer pins.",
    "lessons": [
      "6.9"
    ]
  },
  "pivot": {
    "term": "Pivot (quicksort)",
    "def": "The element a partition step compares everything against; it ends in its final sorted position, with smaller elements on one side.",
    "lessons": [
      "4.5"
    ]
  },
  "pkce": {
    "term": "PKCE (Proof Key for Code Exchange)",
    "def": "RFC 7636: the client sends a hash of a random secret (code_challenge) with the authorization request and the secret itself (code_verifier) with the code, so a stolen code is useless.",
    "lessons": [
      "15.5"
    ]
  },
  "maven-plugin-goal": {
    "term": "Plugin goal",
    "def": "A single task provided by a Maven plugin, such as surefire:test. Goals bound to lifecycle phases do the actual work of a build.",
    "lessons": [
      "9.1"
    ]
  },
  "pod": {
    "term": "Pod",
    "def": "The smallest unit Kubernetes runs: one or more containers scheduled together on one node, sharing a network address and storage. Pods are replaced, not repaired.",
    "lessons": [
      "9.4"
    ]
  },
  "pointcut": {
    "term": "pointcut",
    "def": "An expression that selects join points, such as execution(* com.shop..*Service.*(..)) or @annotation(Timed).",
    "lessons": [
      "13.4"
    ]
  },
  "poison-pill": {
    "term": "Poison pill",
    "def": "A special item a producer puts in a queue to tell a consumer to stop, sent once per consumer after the real work.",
    "lessons": [
      "6.6"
    ]
  },
  "pooled-optimizer": {
    "term": "Pooled optimizer",
    "def": "Hibernate's default way to use a sequence with allocation size n: the sequence increments by n and Hibernate hands out the ids in between from memory.",
    "lessons": [
      "12.2"
    ]
  },
  "prefix-sum": {
    "term": "Prefix sum",
    "def": "P[i], the sum of the first i elements (P[0] = 0). Any range sum is a difference of two prefix sums.",
    "lessons": [
      "4.2"
    ]
  },
  "prestop-hook": {
    "term": "preStop hook",
    "def": "A container lifecycle hook that runs before SIGTERM when a pod is terminated; a short sleep here lets load balancers stop routing before the app begins shutting down.",
    "lessons": [
      "9.4"
    ]
  },
  "preview-feature": {
    "term": "Preview feature",
    "def": "A fully specified but not yet permanent language, JVM or API feature. It needs --enable-preview to compile and run, and may change before it becomes final.",
    "lessons": [
      "1.1"
    ]
  },
  "primary-key": {
    "term": "Primary key",
    "def": "The candidate key chosen to identify rows. In SQL it is UNIQUE plus NOT NULL, and a table has at most one.",
    "lessons": [
      "10.1"
    ]
  },
  "prime-attribute": {
    "term": "Prime attribute",
    "def": "A column that belongs to at least one candidate key.",
    "lessons": [
      "10.4"
    ]
  },
  "primitive-type": {
    "term": "Primitive type",
    "def": "One of Java's eight built-in value types: byte, short, int, long, char, float, double and boolean. A primitive variable holds the value itself.",
    "lessons": [
      "1.2"
    ]
  },
  "priority-queue": {
    "term": "Priority queue",
    "def": "A collection where you can insert items in any order and always remove the smallest (or most urgent) one next. Java's java.util.PriorityQueue is a binary min-heap.",
    "lessons": [
      "4.10",
      "4.15"
    ]
  },
  "problem-details": {
    "term": "problem details (RFC 9457)",
    "def": "A standard JSON error body, media type application/problem+json, with the members type, title, status, detail and instance plus optional extensions. Spring represents it as ProblemDetail.",
    "lessons": [
      "14.3"
    ]
  },
  "producer-consumer": {
    "term": "Producer–consumer",
    "def": "A design where some threads create work items and others process them, with a bounded buffer between them so neither side can run away from the other.",
    "lessons": [
      "6.6"
    ]
  },
  "spring-profile": {
    "term": "profile (Spring)",
    "def": "A named switch such as dev or prod. Beans marked @Profile are registered only when the profile expression matches the active profiles.",
    "lessons": [
      "13.2"
    ]
  },
  "promotion": {
    "term": "promotion",
    "def": "Moving a surviving young object into the old generation, because it reached the tenuring threshold or the survivor space was full.",
    "lessons": [
      "5.4"
    ]
  },
  "property-placeholder": {
    "term": "property placeholder",
    "def": "A ${key:default} reference that Spring replaces with the value of a configuration property, or the default after the colon.",
    "lessons": [
      "13.2"
    ]
  },
  "prototype-pattern": {
    "term": "Prototype",
    "def": "A creational pattern that makes new objects by copying an existing, configured instance.",
    "lessons": [
      "7.2"
    ]
  },
  "prototype-scope": {
    "term": "prototype scope",
    "def": "A scope in which the container creates a new instance every time the bean is requested. It runs init callbacks but never destroy callbacks.",
    "lessons": [
      "13.3"
    ]
  },
  "proxy-pattern": {
    "term": "Proxy",
    "def": "A structural pattern in which a stand-in with the same interface controls access to a real object: lazily creating it, checking permissions, calling it remotely or adding cross-cutting behaviour.",
    "lessons": [
      "7.3"
    ]
  },
  "pseudo-polynomial": {
    "term": "Pseudo-polynomial time",
    "def": "Running time that is polynomial in the numeric value of an input (such as a knapsack capacity W) but exponential in the number of bits needed to write it.",
    "lessons": [
      "4.17"
    ]
  },
  "publish-subscribe": {
    "term": "publish-subscribe (pub/sub)",
    "def": "Messaging in which publishers send events to an intermediary such as a broker or topic, which delivers copies to subscribers. Publishers do not know who the subscribers are.",
    "lessons": [
      "7.5"
    ]
  },
  "pull-request": {
    "term": "Pull request",
    "def": "A request to merge a branch into another, shown with its diff so teammates can review it and CI can check it before the merge. Google's guides call the same thing a CL (changelist).",
    "lessons": [
      "9.2"
    ]
  },
  "reachability": {
    "term": "reachable object",
    "def": "An object that some live thread could still access by following references from a GC root. Unreachable objects, including unreachable cycles, are garbage.",
    "lessons": [
      "5.4"
    ]
  },
  "read-skew": {
    "term": "read skew",
    "def": "Reading related rows at different moments, so the combination seen never existed, such as a total taken halfway through a transfer.",
    "lessons": [
      "10.6"
    ]
  },
  "read-timeout": {
    "term": "read timeout",
    "def": "The longest a client waits for the response once the request is sent. With the JDK HttpClient factory Spring applies it as a per-request timeout; without one, a slow server can hold the calling thread indefinitely.",
    "lessons": [
      "14.4"
    ]
  },
  "read-write-lock": {
    "term": "read-write lock",
    "def": "A lock pair that lets many readers hold the read lock together, or one writer hold the write lock alone.",
    "lessons": [
      "6.4"
    ]
  },
  "readiness-probe": {
    "term": "Readiness probe",
    "def": "A periodic check of whether a pod should receive traffic. On failure the pod is removed from Service endpoints but keeps running.",
    "lessons": [
      "9.4"
    ]
  },
  "read-resolve": {
    "term": "readResolve",
    "def": "A method with any access modifier that the serialization runtime calls after reading an object, letting the class return a replacement such as the existing singleton.",
    "lessons": [
      "7.2"
    ]
  },
  "rebase": {
    "term": "Rebase",
    "def": "Replaying a branch's commits on top of another base. The changes are the same but every replayed commit is new, with a new SHA, giving a linear history.",
    "lessons": [
      "9.2"
    ]
  },
  "record-class": {
    "term": "Record",
    "def": "A final class (Java 16+) declared by its components, for which the compiler generates private final fields, accessors, a canonical constructor and value-based equals, hashCode and toString.",
    "lessons": [
      "1.6",
      "1.9"
    ]
  },
  "record-pattern": {
    "term": "Record pattern",
    "def": "A pattern such as Rect(Point p1, var p2) that matches a record and binds its components, nested to any depth (final in Java 21).",
    "lessons": [
      "1.9"
    ]
  },
  "recurrence": {
    "term": "Recurrence",
    "def": "An equation that gives an algorithm's cost on input size n in terms of its cost on smaller inputs, such as T(n) = 2T(n/2) + n.",
    "lessons": [
      "4.1"
    ]
  },
  "recursion-tree": {
    "term": "Recursion tree",
    "def": "A drawing with one node per recursive call, labelled with the work that call does itself. Summing the labels level by level solves the recurrence.",
    "lessons": [
      "4.1"
    ]
  },
  "red-green-refactor": {
    "term": "Red-green-refactor",
    "def": "The TDD cycle: write a failing test (red), write just enough code to pass (green), then clean up the design with all tests passing (refactor).",
    "lessons": [
      "8.5"
    ]
  },
  "reentrancy": {
    "term": "reentrant lock",
    "def": "A lock that the thread already holding it can acquire again without blocking itself; it is released when every acquisition has been released.",
    "lessons": [
      "6.3",
      "6.4"
    ]
  },
  "refactoring": {
    "term": "refactoring",
    "def": "A change to the internal structure of code that makes it easier to understand and cheaper to modify without changing its observable behaviour; usually done as a series of small, tested steps.",
    "lessons": [
      "7.7"
    ]
  },
  "reference": {
    "term": "Reference",
    "def": "A value that points to an object on the heap (or is null). Variables of class, interface and array types hold references, never the objects themselves.",
    "lessons": [
      "1.2"
    ]
  },
  "referential-action": {
    "term": "Referential action",
    "def": "What happens to child rows when a referenced parent row is deleted or its key changes: NO ACTION, RESTRICT, CASCADE, SET NULL or SET DEFAULT.",
    "lessons": [
      "10.1"
    ]
  },
  "referential-integrity": {
    "term": "Referential integrity",
    "def": "The rule a foreign key enforces: every non-NULL reference points at a row that exists.",
    "lessons": [
      "10.1"
    ]
  },
  "refresh-token-rotation": {
    "term": "Refresh token rotation",
    "def": "Issuing a new refresh token every time one is used and invalidating the old one, so a stolen refresh token stops working after one use by either party.",
    "lessons": [
      "15.5"
    ]
  },
  "rejection-policy": {
    "term": "Rejection policy",
    "def": "The RejectedExecutionHandler a ThreadPoolExecutor calls when it cannot accept a task: because it is saturated or shut down.",
    "lessons": [
      "6.7"
    ]
  },
  "relation": {
    "term": "Relation",
    "def": "The relational model's name for a table: a set of rows (tuples) that all have the same named columns (attributes).",
    "lessons": [
      "10.1"
    ]
  },
  "relaxation": {
    "term": "Relaxation (edge)",
    "def": "Checking whether the best known distance to v plus the weight of edge v→w beats the best known distance to w, and if so updating it. Every shortest-path algorithm is an order of relaxations.",
    "lessons": [
      "4.15"
    ]
  },
  "remember-me": {
    "term": "Remember-me authentication",
    "def": "A long-lived cookie that logs a user back in after the session has ended, either as a signed hash of username, expiry and password or as a token stored in a database.",
    "lessons": [
      "15.3"
    ]
  },
  "removed-entity": {
    "term": "Removed entity",
    "def": "A managed entity passed to remove(). It stays in the persistence context with a DELETE queued until flush; persist() makes it managed again.",
    "lessons": [
      "12.3"
    ]
  },
  "reproducible-build": {
    "term": "Reproducible build",
    "def": "A build that produces bit-for-bit identical artifacts from the same source, environment and instructions, so anyone can check that a published binary matches its source.",
    "lessons": [
      "9.1"
    ]
  },
  "resize": {
    "term": "Resize (rehash)",
    "def": "Doubling a HashMap's bucket array and moving entries into it. It happens when size exceeds capacity × load factor and costs time proportional to the number of entries.",
    "lessons": [
      "3.3"
    ]
  },
  "resource-limit": {
    "term": "Resource limit",
    "def": "The most CPU or memory a container may use, enforced by the kernel: CPU by throttling, memory by OOM kills.",
    "lessons": [
      "9.4"
    ]
  },
  "resource-request": {
    "term": "Resource request",
    "def": "The CPU and memory a container asks for. The scheduler places pods using requests, and the kubelet reserves at least that amount.",
    "lessons": [
      "9.4"
    ]
  },
  "resource-server": {
    "term": "Resource server",
    "def": "The OAuth role that hosts the protected API and accepts or rejects access tokens presented as Bearer credentials.",
    "lessons": [
      "15.5"
    ]
  },
  "ring-buffer": {
    "term": "ring buffer (circular array)",
    "def": "An array used as a queue whose head and tail indexes wrap around the end, so adding and removing at both ends needs no shifting. ArrayDeque is one.",
    "lessons": [
      "3.2",
      "4.4"
    ]
  },
  "role-hierarchy": {
    "term": "Role hierarchy",
    "def": "A Spring Security rule set in which one role includes others (ROLE_ADMIN > ROLE_USER), so a higher role passes checks for the lower ones.",
    "lessons": [
      "15.4"
    ]
  },
  "rollback-rule": {
    "term": "rollback rule",
    "def": "Which exceptions roll a Spring transaction back. By default unchecked exceptions and errors do and checked exceptions do not; rollbackFor and noRollbackFor change it.",
    "lessons": [
      "12.10"
    ]
  },
  "rollback-only": {
    "term": "rollback-only",
    "def": "A mark on a transaction that it can no longer commit. A participating method that fails sets it; the commit at the outer boundary then rolls back.",
    "lessons": [
      "12.10"
    ]
  },
  "rolling-update": {
    "term": "Rolling update",
    "def": "Replacing pods gradually, bounded by maxSurge (extra pods allowed, 25% rounded up by default) and maxUnavailable (pods allowed down, 25% rounded down).",
    "lessons": [
      "9.4"
    ]
  },
  "safe-method": {
    "term": "safe method",
    "def": "An HTTP method that asks the server for no change of state: GET, HEAD, OPTIONS and TRACE (RFC 9110). Caches, prefetchers and crawlers rely on this.",
    "lessons": [
      "14.3"
    ]
  },
  "safepoint": {
    "term": "safepoint",
    "def": "A point in execution where a thread can stop with all its heap references known to the JVM. Threads must reach one before a stop-the-world pause.",
    "lessons": [
      "5.4"
    ]
  },
  "salt": {
    "term": "Salt",
    "def": "A random value stored with each password hash so equal passwords hash differently and precomputed tables do not work.",
    "lessons": [
      "15.1"
    ]
  },
  "savepoint": {
    "term": "Savepoint",
    "def": "A named point inside a transaction that you can roll back to without abandoning the whole transaction.",
    "lessons": [
      "10.5"
    ]
  },
  "bigdecimal-scale": {
    "term": "Scale (BigDecimal)",
    "def": "The number of digits after the decimal point. 100.00 has unscaled value 10000 and scale 2; BigDecimal.equals compares scale as well as value.",
    "lessons": [
      "1.10"
    ]
  },
  "scoped-proxy": {
    "term": "scoped proxy",
    "def": "A proxy injected in place of a shorter-lived bean (request, session, prototype); each method call is routed to the instance for the current scope.",
    "lessons": [
      "13.3"
    ]
  },
  "scoped-value": {
    "term": "Scoped value",
    "def": "An immutable value bound for the duration of a call (ScopedValue.where(...).run(...)) and readable by code it calls; final in JDK 25.",
    "lessons": [
      "6.9"
    ]
  },
  "sealed-class": {
    "term": "Sealed class or interface",
    "def": "A type whose permits clause lists every allowed direct subtype (Java 17+). Each subtype must be final, sealed or non-sealed.",
    "lessons": [
      "1.9"
    ]
  },
  "seam": {
    "term": "Seam",
    "def": "Michael Feathers's term for a place where you can change a program's behaviour without editing the code at that place, for example a constructor parameter.",
    "lessons": [
      "8.5"
    ]
  },
  "secondary-index": {
    "term": "secondary index",
    "def": "Any index other than the clustered one. In InnoDB its entries hold the indexed columns plus the primary key, which is used to fetch the row.",
    "lessons": [
      "10.8"
    ]
  },
  "k8s-secret": {
    "term": "Secret (Kubernetes)",
    "def": "An object for credentials. Values are base64-encoded and, by default, stored unencrypted in etcd, so encryption at rest and RBAC are needed.",
    "lessons": [
      "9.4"
    ]
  },
  "security-context": {
    "term": "SecurityContext / SecurityContextHolder",
    "def": "The holder of the current Authentication. SecurityContextHolder stores it in a ThreadLocal by default, so it is visible anywhere on the request thread but not on other threads.",
    "lessons": [
      "15.2",
      "15.3"
    ]
  },
  "security-filter-chain": {
    "term": "SecurityFilterChain",
    "def": "An ordered list of security filters plus the request matcher that decides which requests it handles. An app can define several, ordered with @Order.",
    "lessons": [
      "15.2"
    ]
  },
  "selectivity": {
    "term": "selectivity",
    "def": "The fraction of rows a condition keeps. Indexes pay off for selective conditions; for conditions that keep most rows a sequential scan is cheaper.",
    "lessons": [
      "10.8"
    ]
  },
  "self-invocation": {
    "term": "self-invocation",
    "def": "A call from one method of an object to another method on this. It never passes through a proxy wrapped around the object, so the proxy's behaviour (e.g. a transaction) is skipped.",
    "lessons": [
      "7.3",
      "12.10"
    ]
  },
  "semaphore": {
    "term": "Semaphore",
    "def": "A counter of permits. acquire() takes one (waiting if none are left) and release() gives one back. Any thread may release; there is no owner.",
    "lessons": [
      "6.5",
      "6.9"
    ]
  },
  "senior-lesson": {
    "term": "Senior lesson",
    "def": "A deeper lesson on internals, trade-offs or design, aimed at senior engineers. Safe to skip on a first pass.",
    "lessons": [
      "0.1"
    ]
  },
  "sequence-generator": {
    "term": "Sequence id generation",
    "def": "Taking ids from a database sequence before the INSERT. With an allocation size of 50, one nextval call reserves a block of ids, and inserts can be batched.",
    "lessons": [
      "12.2"
    ]
  },
  "sequenced-collection": {
    "term": "SequencedCollection",
    "def": "Java 21 interface (JEP 431) for collections with a defined encounter order, adding getFirst, getLast, addFirst, addLast, removeFirst, removeLast and reversed().",
    "lessons": [
      "3.1"
    ]
  },
  "ssi": {
    "term": "Serializable Snapshot Isolation (SSI)",
    "def": "PostgreSQL's SERIALIZABLE: snapshot isolation plus non-blocking tracking of read/write dependencies, which aborts one transaction (SQLSTATE 40001) when a non-serializable pattern could form.",
    "lessons": [
      "10.6"
    ]
  },
  "k8s-service": {
    "term": "Service (Kubernetes)",
    "def": "A stable name and virtual address for the ready pods matching a label selector. ClusterIP (in-cluster) is the default type.",
    "lessons": [
      "9.4"
    ]
  },
  "service-discovery": {
    "term": "Service discovery",
    "def": "How a caller finds the current network addresses of a service's instances. Client-side discovery asks a registry and picks an instance itself; server-side discovery sends requests to a router or load balancer that picks one.",
    "lessons": [
      "16.4"
    ]
  },
  "service-mesh": {
    "term": "Service mesh",
    "def": "Infrastructure that handles service-to-service traffic (mTLS, retries, timeouts, routing, telemetry) outside application code, with proxies placed next to or near each workload.",
    "lessons": [
      "16.4"
    ]
  },
  "service-registry": {
    "term": "Service registry",
    "def": "A database of service instances and their addresses, kept up to date as instances start, stop and fail health checks. Eureka and Consul are examples.",
    "lessons": [
      "16.4"
    ]
  },
  "session-fixation": {
    "term": "Session fixation",
    "def": "An attack where the attacker plants a known session id in the victim's browser and waits for the victim to log in with it. Changing the session id at login defeats it.",
    "lessons": [
      "15.3"
    ]
  },
  "shallow-copy": {
    "term": "shallow copy",
    "def": "A new object whose fields are copied as they are, so any objects it refers to (lists, arrays) are shared with the original. Object.clone() makes shallow copies.",
    "lessons": [
      "7.2"
    ]
  },
  "shallow-immutability": {
    "term": "Shallow immutability",
    "def": "Final fields that always point at the same objects, while those objects may still change. Records are shallowly immutable unless their components are immutable too.",
    "lessons": [
      "1.6"
    ]
  },
  "sharding": {
    "term": "sharding",
    "def": "Splitting a dataset across separate database servers (shards), each holding a subset of the rows. Requests must be routed to the shard that owns the data.",
    "lessons": [
      "11.2"
    ]
  },
  "short-circuiting": {
    "term": "short-circuiting operation",
    "def": "A stream operation that can finish without reading the whole source, such as findFirst, anyMatch or limit.",
    "lessons": [
      "2.3"
    ]
  },
  "shortest-path": {
    "term": "Shortest path",
    "def": "A path between two vertices whose edge weights add up to the smallest possible total. With no weights, it is the path with the fewest edges.",
    "lessons": [
      "4.15"
    ]
  },
  "sidecar": {
    "term": "Sidecar",
    "def": "A helper process or container deployed next to each application instance and sharing its lifecycle, for example a mesh proxy or a log shipper.",
    "lessons": [
      "16.4"
    ]
  },
  "simple-factory": {
    "term": "simple factory",
    "def": "One method or class with a conditional that chooses which concrete class to create. Useful, but it is not the GoF Factory Method pattern.",
    "lessons": [
      "7.2"
    ]
  },
  "srp": {
    "term": "Single Responsibility Principle",
    "def": "A module should have one, and only one, reason to change, where a reason is an actor (a person or group) who requests changes.",
    "lessons": [
      "7.1"
    ]
  },
  "singleton": {
    "term": "Singleton",
    "def": "A creational pattern that ensures a class has exactly one instance and gives a global access point to it.",
    "lessons": [
      "7.2"
    ]
  },
  "skip-locked": {
    "term": "SKIP LOCKED",
    "def": "A locking read that silently leaves out rows other transactions have locked; the standard way to let many workers take jobs from one queue table.",
    "lessons": [
      "12.8"
    ]
  },
  "sliding-window": {
    "term": "Sliding window",
    "def": "A contiguous range [left…right] that moves along an array or string, growing on the right and shrinking on the left, so each index is processed a constant number of times.",
    "lessons": [
      "4.2",
      "4.4"
    ]
  },
  "mvcc-snapshot": {
    "term": "snapshot (MVCC)",
    "def": "A record of which transactions had committed at a given moment. A query using the snapshot sees exactly the row versions those transactions produced.",
    "lessons": [
      "10.6"
    ]
  },
  "snapshot-isolation": {
    "term": "snapshot isolation (SI)",
    "def": "Each transaction reads from a snapshot of committed data taken when it starts, and a write to a row changed since then is rejected (first updater or committer wins). It prevents lost updates but allows write skew. PostgreSQL REPEATABLE READ is SI.",
    "lessons": [
      "10.6"
    ]
  },
  "snapshot-iterator": {
    "term": "snapshot iterator",
    "def": "An iterator over the array a CopyOnWrite collection had when the iterator was created. It never sees later changes, never throws CME and does not support remove.",
    "lessons": [
      "3.5"
    ]
  },
  "solid": {
    "term": "SOLID",
    "def": "Five design principles collected by Robert C. Martin: Single Responsibility, Open-Closed, Liskov Substitution, Interface Segregation and Dependency Inversion.",
    "lessons": [
      "7.1"
    ]
  },
  "spaced-repetition": {
    "term": "Spaced repetition",
    "def": "Reviewing a flashcard again after growing gaps of time. This guide uses five Leitner boxes with gaps of 0, 1, 3, 7 and 14 days.",
    "lessons": [
      "0.1"
    ]
  },
  "jpa-specification": {
    "term": "specification (Spring Data JPA)",
    "def": "A reusable, combinable query condition built with the Criteria API, passed to a JpaSpecificationExecutor at runtime.",
    "lessons": [
      "12.9"
    ]
  },
  "spel": {
    "term": "SpEL (Spring Expression Language)",
    "def": "An expression language, written #{...}, for querying and manipulating objects at run time: arithmetic, method calls, collection literals and bean references.",
    "lessons": [
      "13.2"
    ]
  },
  "spring-data-repository": {
    "term": "Spring Data repository",
    "def": "An interface such as JpaRepository whose implementation Spring Data generates at runtime, including query methods derived from method names.",
    "lessons": [
      "12.9"
    ]
  },
  "spurious-wakeup": {
    "term": "spurious wakeup",
    "def": "A return from wait() or await() without a matching notify or signal. The Java docs allow it, which is one reason to re-check the condition in a loop.",
    "lessons": [
      "6.3"
    ]
  },
  "sql-injection": {
    "term": "SQL injection",
    "def": "An attack where input pasted into SQL text changes the query's structure, for example x' OR '1'='1 turning a lookup into 'return every row'. Prevented by bind parameters and allow-lists.",
    "lessons": [
      "10.10"
    ]
  },
  "squash-merge": {
    "term": "Squash merge",
    "def": "Bringing a whole branch in as a single new commit with one parent; the branch's individual commits do not become part of the target's history.",
    "lessons": [
      "9.2"
    ]
  },
  "stable-sort": {
    "term": "Stable sort",
    "def": "A sort that keeps elements with equal keys in their original relative order, which makes sorting by several keys work.",
    "lessons": [
      "4.5"
    ]
  },
  "stack-frame": {
    "term": "Stack frame",
    "def": "The private workspace created for each method call on a thread's stack. It holds that call's local variables and parameters and disappears when the method returns.",
    "lessons": [
      "1.2",
      "5.1"
    ]
  },
  "startup-probe": {
    "term": "Startup probe",
    "def": "A check that the application has finished starting. Liveness and readiness probes wait until it succeeds; if it never does, the container is restarted.",
    "lessons": [
      "9.4"
    ]
  },
  "starvation": {
    "term": "starvation",
    "def": "A thread that is able to run repeatedly fails to get a shared resource, because other threads keep taking it.",
    "lessons": [
      "6.3"
    ]
  },
  "state-pattern": {
    "term": "State pattern",
    "def": "A behavioural pattern in which an object delegates to a state object and changes behaviour when that state changes. The states themselves usually decide which state comes next.",
    "lessons": [
      "7.4"
    ]
  },
  "state-verification": {
    "term": "State verification",
    "def": "Checking a test's outcome by asserting on results and state after the call, rather than on which calls were made.",
    "lessons": [
      "8.1"
    ]
  },
  "stateful-operation": {
    "term": "stateful operation",
    "def": "An intermediate stream operation that needs to remember earlier elements, such as sorted or distinct. sorted must see every element before emitting any.",
    "lessons": [
      "2.3"
    ]
  },
  "static-metamodel": {
    "term": "Static metamodel",
    "def": "Classes such as Product_ generated at compile time by an annotation processor, with one typed field per entity attribute, so Criteria paths are checked by the compiler.",
    "lessons": [
      "12.6"
    ]
  },
  "stop-the-world": {
    "term": "stop-the-world pause",
    "def": "A period in which all application threads are paused so the garbage collector can work safely.",
    "lessons": [
      "5.4"
    ]
  },
  "strangler-fig": {
    "term": "Strangler Fig",
    "def": "A migration pattern: put a routing façade in front of a legacy system and move functionality piece by piece to new code, until the legacy part can be switched off.",
    "lessons": [
      "16.2"
    ]
  },
  "strategy-pattern": {
    "term": "Strategy pattern",
    "def": "A behavioural pattern that wraps each algorithm in its own object behind one interface, so the client can pick or swap the algorithm at run time. Comparator is the JDK's everyday example.",
    "lessons": [
      "7.4"
    ]
  },
  "stream-pipeline": {
    "term": "stream pipeline",
    "def": "A source, zero or more intermediate operations and one terminal operation. Nothing is processed until the terminal operation runs.",
    "lessons": [
      "2.3"
    ]
  },
  "strict-stubs": {
    "term": "Strict stubs",
    "def": "Mockito's STRICT_STUBS strictness, the default with MockitoExtension: unused stubs fail the test, and calls from the tested code with mismatched arguments fail fast.",
    "lessons": [
      "8.3"
    ]
  },
  "string-dedup": {
    "term": "String deduplication",
    "def": "An opt-in GC feature (-XX:+UseStringDeduplication) that makes equal String objects share one character array, while they stay separate objects.",
    "lessons": [
      "1.5"
    ]
  },
  "string-pool": {
    "term": "String pool",
    "def": "The JVM's table of interned strings. String literals and constant expressions are taken from it, so equal literals share one object. It has lived in the main heap since JDK 7.",
    "lessons": [
      "1.5"
    ]
  },
  "structured-concurrency": {
    "term": "Structured concurrency",
    "def": "Treating related tasks running in other threads as one unit of work with a single owner, so they start, fail and get cancelled together.",
    "lessons": [
      "6.9"
    ]
  },
  "test-stub": {
    "term": "Stub",
    "def": "A test double that returns canned answers, feeding the code under test the indirect inputs a test needs.",
    "lessons": [
      "8.1"
    ]
  },
  "subdomain": {
    "term": "Subdomain (DDD)",
    "def": "A part of the business problem space in domain-driven design, classed as core (your differentiator), supporting or generic. Another lens for finding service boundaries.",
    "lessons": [
      "16.2"
    ]
  },
  "superkey": {
    "term": "Superkey",
    "def": "A set of columns whose values determine the whole row, so no two legal rows agree on all of them.",
    "lessons": [
      "10.1",
      "10.4"
    ]
  },
  "suppressed-exception": {
    "term": "Suppressed exception",
    "def": "An exception (typically from close()) attached to the primary exception with addSuppressed instead of replacing it. Read it with getSuppressed().",
    "lessons": [
      "1.8"
    ]
  },
  "surrogate-key": {
    "term": "Surrogate key",
    "def": "A meaningless key generated by the system, such as an identity number or UUID. It never changes, so keep a UNIQUE constraint on the natural key as well.",
    "lessons": [
      "10.1"
    ]
  },
  "survivor-space": {
    "term": "survivor space",
    "def": "One of two young-generation areas (S0, S1) that receive objects surviving a minor GC. One is always empty; they swap roles after each minor GC.",
    "lessons": [
      "5.4"
    ]
  },
  "synchronous-queue": {
    "term": "SynchronousQueue",
    "def": "A BlockingQueue with zero capacity: each put waits for a matching take, so it hands items over directly instead of storing them.",
    "lessons": [
      "6.6",
      "6.7"
    ]
  },
  "system-under-test": {
    "term": "System under test (SUT)",
    "def": "The class or component a test is aimed at. Everything else the test touches is either real or a test double.",
    "lessons": [
      "8.1"
    ]
  },
  "tabulation": {
    "term": "Tabulation",
    "def": "Bottom-up dynamic programming: fill a table of subproblem answers with loops, in an order where every entry's dependencies are already filled.",
    "lessons": [
      "4.17"
    ]
  },
  "tag-expression": {
    "term": "Tag expression",
    "def": "A boolean filter over JUnit tags using !, & and |, such as fast & !slow, passed to Surefire's groups or excludedGroups.",
    "lessons": [
      "8.2"
    ]
  },
  "template-method": {
    "term": "Template Method",
    "def": "A behavioural pattern where a base-class method fixes the order of an algorithm's steps and subclasses supply some of the steps. The skeleton method is usually final.",
    "lessons": [
      "7.4"
    ]
  },
  "tenuring-threshold": {
    "term": "tenuring threshold",
    "def": "The age (number of minor GCs survived) at which an object is promoted to the old generation. HotSpot's maximum and default upper bound is 15.",
    "lessons": [
      "5.4"
    ]
  },
  "terminal-operation": {
    "term": "terminal operation",
    "def": "The stream operation that produces a result or side effect (toList, collect, count, findFirst, forEach) and starts the processing. Afterwards the stream is consumed.",
    "lessons": [
      "2.3"
    ]
  },
  "test-double": {
    "term": "Test double",
    "def": "Any object that stands in for a real dependency during a test (Meszaros): a dummy, stub, spy, mock or fake.",
    "lessons": [
      "8.1",
      "8.3"
    ]
  },
  "test-instance-lifecycle": {
    "term": "Test instance lifecycle",
    "def": "Whether JUnit creates a new test-class instance for every test method (PER_METHOD, the default) or one for the whole class (PER_CLASS).",
    "lessons": [
      "8.2"
    ]
  },
  "test-list": {
    "term": "Test list",
    "def": "The first step of TDD in Beck's description: a written list of the behaviours and cases the change should handle, worked through one test at a time.",
    "lessons": [
      "8.5"
    ]
  },
  "test-pyramid": {
    "term": "Test pyramid",
    "def": "Mike Cohn's picture of a healthy suite: many small, fast tests at the bottom and fewer, slower, broader tests towards the top.",
    "lessons": [
      "8.1"
    ]
  },
  "test-spy": {
    "term": "Test spy (Meszaros)",
    "def": "A stub that also records the calls it receives so the test can check them afterwards. Not the same as Mockito's spy().",
    "lessons": [
      "8.1"
    ]
  },
  "tdd": {
    "term": "Test-driven development (TDD)",
    "def": "Kent Beck's workflow: keep a list of test cases, turn one into a failing test, make it pass, refactor, and repeat until the list is empty.",
    "lessons": [
      "8.5"
    ]
  },
  "testing-trophy": {
    "term": "Testing trophy",
    "def": "Kent C. Dodds's alternative shape: static checks, some unit tests, a thick band of integration tests and a few end-to-end tests.",
    "lessons": [
      "8.1"
    ]
  },
  "text-block": {
    "term": "Text block",
    "def": "A multi-line string literal written between triple quotes (Java 15+). The compiler removes the incidental indentation.",
    "lessons": [
      "1.5"
    ]
  },
  "thread-pool": {
    "term": "Thread pool",
    "def": "A set of reusable worker threads that take tasks from a queue, which limits how many tasks run at once and avoids creating a thread per task.",
    "lessons": [
      "6.7"
    ]
  },
  "thread-state": {
    "term": "Thread.State",
    "def": "The six JVM-level thread states: NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING and TERMINATED. They do not mirror operating-system states.",
    "lessons": [
      "6.1"
    ]
  },
  "tiered-compilation": {
    "term": "Tiered compilation",
    "def": "HotSpot's policy of moving a method through execution levels 0–4: interpreter, three C1 variants, then C2, using profiling data gathered on the way.",
    "lessons": [
      "1.1"
    ]
  },
  "timsort": {
    "term": "TimSort",
    "def": "A stable, adaptive merge sort that finds existing sorted runs and merges them; Java uses it for object arrays and List.sort.",
    "lessons": [
      "4.5"
    ]
  },
  "tlab": {
    "term": "TLAB (thread-local allocation buffer)",
    "def": "A chunk of eden reserved for one thread, so it can allocate objects by bumping a pointer without synchronizing with other threads.",
    "lessons": [
      "5.1",
      "5.4"
    ]
  },
  "token-introspection": {
    "term": "Token introspection",
    "def": "RFC 7662: the resource server posts an opaque token to the authorization server, which answers whether it is active and with what claims. Revocation takes effect immediately unless results are cached.",
    "lessons": [
      "15.5"
    ]
  },
  "topological-order": {
    "term": "Topological order",
    "def": "An ordering of a directed graph's vertices in which every edge points from an earlier vertex to a later one. It exists exactly when the graph has no directed cycle.",
    "lessons": [
      "4.14"
    ]
  },
  "transaction": {
    "term": "Transaction",
    "def": "A group of statements the database treats as one unit: COMMIT makes all of its changes permanent and visible, ROLLBACK undoes all of them.",
    "lessons": [
      "10.5"
    ]
  },
  "transaction-propagation": {
    "term": "transaction propagation",
    "def": "The rule a @Transactional method uses when it is called while a transaction may already exist: join it, start a new one, suspend it, or refuse.",
    "lessons": [
      "12.10"
    ]
  },
  "transactional-ddl": {
    "term": "Transactional DDL",
    "def": "Schema statements such as CREATE, DROP and TRUNCATE that take part in a transaction and can be rolled back, as in PostgreSQL.",
    "lessons": [
      "10.5"
    ]
  },
  "transaction-template": {
    "term": "TransactionTemplate",
    "def": "Spring's class for programmatic transactions: you pass a callback, and it begins, commits or rolls back around it.",
    "lessons": [
      "12.10"
    ]
  },
  "transitional-architecture": {
    "term": "Transitional architecture",
    "def": "Temporary code and infrastructure, such as a routing façade or a sync job, that lets old and new systems run side by side during a migration and is removed afterwards.",
    "lessons": [
      "16.2"
    ]
  },
  "transitive-dependency": {
    "term": "Transitive dependency",
    "def": "A library you did not declare yourself but that arrives because one of your dependencies needs it.",
    "lessons": [
      "9.1"
    ]
  },
  "treeify": {
    "term": "Treeify",
    "def": "Since JDK 8, HashMap turns a crowded bucket (a 9th node arriving in a bucket of 8, with at least 64 buckets) into a red-black tree so lookups there take O(log n) rather than O(n) when keys are Comparable.",
    "lessons": [
      "3.3"
    ]
  },
  "trunk-based-development": {
    "term": "Trunk-based development",
    "def": "A branching model where everyone integrates into one shared branch (the trunk, usually main) at least daily, using only short-lived branches if any.",
    "lessons": [
      "9.2"
    ]
  },
  "try-with-resources": {
    "term": "try-with-resources",
    "def": "A try statement that declares AutoCloseable resources in its header and closes them automatically, in reverse order, when the block ends.",
    "lessons": [
      "1.8"
    ]
  },
  "ttl": {
    "term": "TTL (time to live)",
    "def": "How long a cache entry stays valid after it is written. It bounds how stale a cached value can get when nothing else invalidates it.",
    "lessons": [
      "14.6"
    ]
  },
  "type-erasure": {
    "term": "type erasure",
    "def": "How Java implements generics: type arguments are checked at compile time, then removed (replaced by their bounds) with casts inserted, so they are not available at run time.",
    "lessons": [
      "2.1"
    ]
  },
  "type-parameter": {
    "term": "type parameter",
    "def": "A placeholder type such as T in class Box<T> or <T> T first(List<T>). Code using the class supplies a type argument, e.g. Box<String>.",
    "lessons": [
      "2.1"
    ]
  },
  "type-pattern": {
    "term": "Type pattern",
    "def": "A pattern such as String s that tests whether a value has a type and, if it does, binds it to a new variable, used with instanceof (Java 16+) and switch (Java 21+).",
    "lessons": [
      "1.9"
    ]
  },
  "unchecked-exception": {
    "term": "Unchecked exception",
    "def": "A RuntimeException or Error (or a subclass). No catch or throws clause is required, but it propagates exactly like a checked one.",
    "lessons": [
      "1.8"
    ]
  },
  "unexpected-rollback-exception": {
    "term": "UnexpectedRollbackException",
    "def": "Thrown by Spring when the code asked to commit but the transaction had been marked rollback-only, so it was rolled back instead.",
    "lessons": [
      "12.10"
    ]
  },
  "union-find": {
    "term": "Union-find (disjoint-set union)",
    "def": "A structure for disjoint sets with union (merge two sets) and find (return a set's representative). With union by rank and path compression each operation is almost constant time.",
    "lessons": [
      "4.14"
    ]
  },
  "unmodifiable-view": {
    "term": "unmodifiable view",
    "def": "A read-only wrapper such as Collections.unmodifiableList(list): you cannot modify through it, but it reflects later changes to the underlying collection.",
    "lessons": [
      "3.5"
    ]
  },
  "user-details-service": {
    "term": "UserDetailsService",
    "def": "The Spring Security interface that loads a user (username, password hash, authorities, account flags) by username, used by DaoAuthenticationProvider for password login.",
    "lessons": [
      "15.3"
    ]
  },
  "uuidv7": {
    "term": "UUIDv7",
    "def": "A UUID version defined in RFC 9562 whose leading bits are a timestamp, so new values sort together and keep B-tree inserts local.",
    "lessons": [
      "10.1"
    ]
  },
  "virtual-node": {
    "term": "virtual node (vnode, token)",
    "def": "One of many ring positions owned by a single physical node. Many virtual nodes per server even out load and spread a join or leave across all servers.",
    "lessons": [
      "11.2"
    ]
  },
  "virtual-thread": {
    "term": "Virtual thread",
    "def": "A lightweight java.lang.Thread managed by the JDK (final in Java 21). It runs on a small set of OS carrier threads and gives up its carrier while it blocks.",
    "lessons": [
      "6.9"
    ]
  },
  "visibility-map": {
    "term": "visibility map",
    "def": "PostgreSQL's per-table bitmap marking heap pages whose rows are all visible to every transaction. VACUUM sets the bits; any change clears them.",
    "lessons": [
      "10.8"
    ]
  },
  "visitor-pattern": {
    "term": "Visitor pattern",
    "def": "A behavioural pattern that moves an operation over an object structure into a separate visitor class, so new operations can be added without changing the element classes.",
    "lessons": [
      "7.5"
    ]
  },
  "generational-hypothesis": {
    "term": "weak generational hypothesis",
    "def": "The observation that most objects survive only a short time. Generational collectors exploit it by collecting young objects often and cheaply.",
    "lessons": [
      "5.4"
    ]
  },
  "weak-reference": {
    "term": "weak reference",
    "def": "A reference that does not keep its object alive: once only weak references remain, the garbage collector may clear them. WeakHashMap holds its keys this way.",
    "lessons": [
      "3.4"
    ]
  },
  "weak-topic": {
    "term": "Weak topic",
    "def": "A lesson whose latest quiz score is below 70%, or where you missed the same question twice. Marked ⚑ and favoured in mixed review.",
    "lessons": [
      "0.1"
    ]
  },
  "weakly-consistent": {
    "term": "weakly consistent iterator",
    "def": "An iterator of a java.util.concurrent collection: it never throws ConcurrentModificationException, sees each element present at its creation once, and may or may not see later changes.",
    "lessons": [
      "3.5"
    ]
  },
  "weaving": {
    "term": "weaving",
    "def": "Linking aspects to the code they advise. Spring AOP weaves at run time with proxies; AspectJ can weave bytecode at compile time or class-load time.",
    "lessons": [
      "13.4"
    ]
  },
  "wildcard": {
    "term": "wildcard (?)",
    "def": "An unknown type argument in a generic type, optionally bounded: List<?>, List<? extends Number>, List<? super Integer>.",
    "lessons": [
      "2.1"
    ]
  },
  "work-stealing": {
    "term": "Work stealing",
    "def": "A scheduling scheme where each worker has its own task deque and an idle worker takes tasks from the other end of a busy worker's deque.",
    "lessons": [
      "6.8"
    ]
  },
  "write-barrier": {
    "term": "write barrier",
    "def": "A few extra instructions the JVM runs on every reference store, for example to record old-to-young references for the next minor GC.",
    "lessons": [
      "5.4"
    ]
  },
  "write-skew": {
    "term": "write skew",
    "def": "Two transactions read the same facts and each updates a different row; together they break a rule that each one kept on its own. Snapshot isolation allows it.",
    "lessons": [
      "10.6"
    ]
  },
  "wal": {
    "term": "Write-ahead log (WAL)",
    "def": "A sequential log of changes that is flushed before the changed data pages are written, so committed work can be replayed (redone) after a crash.",
    "lessons": [
      "10.5"
    ]
  },
  "yagni": {
    "term": "YAGNI",
    "def": "\"You Aren't Gonna Need It\": don't build a capability now because you presume it will be needed later. It never applies to refactoring or tests.",
    "lessons": [
      "7.1"
    ]
  },
  "zone-offset": {
    "term": "Zone offset vs zone ID",
    "def": "An offset such as +01:00 is a fixed difference from UTC. A zone ID such as Europe/London is a set of rules saying which offset applies at each moment, including daylight saving.",
    "lessons": [
      "1.10"
    ]
  }
};
