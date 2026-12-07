# Lesson details — M1–M3

Scope: Part I modules M1 (Java language core), M2 (Generics, functional Java & the platform) and M3 (Collections internals). 23 lessons.

**Conventions used below**
- Citations: `[R:jvm §C2]` = `phase2/java-lang-jvm.md` section C2; `[R:jvm §B Java p51]` = that file's verdict table row for the PDF page; `[R:coll §C5]` / `[R:coll B18]` = `phase2/collections-trees-graphs.md` section / verdict row; `[PDF Java p51 F71]` = `Java_29Dec25.pdf` page 51, Phase 1 issue F71 (`phase1/Java.md`); `DS` = Data_Structures PDF (`phase1/Data_Structures.md`, issues Q-F*); `Code` = Code PDF (`phase1/Code.md`, issues B*/F*).
- "(to research)" = not covered by Phase 2; research under Phase 2 rules before writing. "(verify)" = I believe it is right but it is not in the Phase 2 evidence; check the named source or run it before publishing.
- Widgets refer to DESIGN.md §5 (W1 Stepper, W2 StateMachine, W3 Simulators, W4 AlgoViz, W5 Calculator, W6 CodeCompare, W7 DecisionTree, W8 TableViz). The first widget listed is the lesson's primary interactive.
- Practice sets follow the OUTLINE standard (6–10 quiz items, 6–12 flashcards, 1–3 exercises); only the focus is listed here.

---

## M1 Java language core

### 1.1 How Java runs: JDK/JVM, bytecode, JIT; release cadence & LTS · C · ~20 min
- **Prereqs:** none
- **Objectives:** explain the path from `.java` to machine code; name the five HotSpot tiers and what triggers deoptimisation; distinguish JDK, JVM and (legacy) JRE; choose between an LTS and a non-LTS release for a given team; predict whether preview code compiles without flags.
- **Key ideas:**
  - `javac` produces bytecode; the JVM loads, verifies and interprets it, then JIT-compiles hot methods [PDF Java p4; R:jvm §C5].
  - Tiered compilation has 5 levels: 0 interpreter, 1–3 C1 (none/counters/full profiling), 4 C2 using the profile. C2 speculates (inlining, escape analysis) and can deoptimise back to level 0 [R:jvm §C5].
  - No Oracle JRE since 11; build a trimmed runtime with `jlink` [R:jvm §B Java p4, §D8].
  - Graal JIT removed from OpenJDK in 17 and from Oracle JDK in 25. JVMCI remains [R:jvm §A].
  - Project Leyden AOT cache: class loading/linking (24), profiles (25), any GC (26), AOT code targeted for 28 [R:jvm §A, §C5].
  - Feature release every 6 months (Mar/Sep). LTS: 8, 11, 17, 21, 25; Oracle plans 29 for Sep 2027. JDK 27 is the latest GA (15 Sep 2026); JDK 28 GA planned 9 Mar 2027 [R:jvm §A, §C1].
  - Feature lifecycle: incubator → preview (`--enable-preview`) → final. Previews change between rounds (guard `&&` in 17 → `when` in 21) [R:jvm §C1].
- **Worked example:** a `sumTo(int n)` loop called 100 000 times. Walk: calls 1–N interpreted (level 0) → C1 with full profiling (level 3) → C2 compiled with the profile (level 4) → a call with a never-seen argument type hits an uncommon trap → back to level 0 → recompiled. Second half: the same `Hello` written as a Java 25 compact source file `void main() { IO.println("Hi"); }` run with `java Hello.java` [R:jvm §C2 (JEP 512)].
- **Interactive:** **W1 Stepper "From source to machine code"**. Frames: source → `javac` → `.class` bytes (a `javap -c` excerpt) → class loader → verifier → interpreter → C1 (level 3, profile counters ticking) → C2 (level 4) → deopt button frame (uncommon trap → level 0). Captions name the tier at each step. Secondary: **W8 release table** (versions 8–29, LTS rows highlighted, Oracle support dates; click a row to see its key JEPs). The learner sees that "Java is interpreted" and "Java is compiled" are both half-truths.
- **Common mistakes:**
  - "`javac → bytecode → JRE [interpreter + JIT]`" as the whole story. No JRE since 11, no tiering, no AOT cache [PDF Java p4 O2; R:jvm §B].
  - Treating preview code as production Java 17 (pattern `switch` needs `--enable-preview` on 17) [PDF Java p69 O20].
  - Assuming all vendor JDKs are identical (Shenandoah is missing from Oracle builds) [R:jvm §A].
- **Legacy callout:** JRE downloads, the experimental Graal JIT flag and `jaotc` (removed 17, JEP 410) → `jlink` images, AOT cache (`-XX:AOTCacheOutput`/`-XX:AOTCache`).
- **Go deeper:** segmented code cache (JEP 197); Leyden training runs; why licensing differs by vendor (Oracle JDK 21 updates moved to OTN on 20 Oct 2026) [R:jvm §A].
- **Interview angle:** "Is Java compiled or interpreted?" Senior follow-up: "Why does a Java service get faster after a few minutes, and how would you shorten warm-up?"
- **Practice set:** quiz (7): tier numbers, deopt trigger, JRE status, LTS list, next LTS, preview flag, compact source file; scenario: "Your team is on 21 and wants ZGC improvements from 26: what are the support trade-offs?" Exercise: *Tier spotter*: predict the tier sequence for a hot method, with a deopt. Flashcards: tiers, LTS versions, feature lifecycle, jlink.
- **Sources:** PDF Java p4, p68–73; R:jvm §A, §B (Java p4), §C1, §C5. NEW research: no (optional: JEP 330 source launcher, verify).

### 1.2 Values & memory: primitives vs references, stack vs heap, pass-by-value, autoboxing & the Integer cache · C · ~25 min
- **Prereqs:** 1.1
- **Objectives:** predict the output of methods that reassign vs mutate a parameter; explain why Java is always pass-by-value; predict `==` results for boxed values; identify the NPE caused by unboxing `null`.
- **Key ideas:**
  - 8 primitives hold values; every other variable holds a reference (Java has references, not user pointers) [PDF Java p3–4 F7].
  - Locals and parameters live in the thread's stack frame; objects live on the heap (the JIT may scalar-replace non-escaping objects, see 5.3) [R:jvm §C5].
  - Arguments are copied: a reference copy lets you mutate the object but not rebind the caller's variable.
  - Autoboxing uses `valueOf`. Boxing a constant in −128..127 is guaranteed to yield the same object; for other values there is no guarantee either way [R:coll A20; R:jvm §C11]. OBS on JDK 17: `127 == 127` true, `128 == 128` false [R:jvm local runs].
  - Wrapper constructors (`new Double(5.5)`) are deprecated since 9; "for removal" 16–24; plain-deprecated again from 25 (JDK-8354335) [R:jvm §A, §D4].
  - Unboxing `null` throws NPE; helpful NPE messages (14) name the null expression [R:jvm §C9].
- **Worked example:** `void reset(Point p) { p.x = 0; p = new Point(9, 9); }` called with `pt = (5, 5)` → `pt` prints `(0, 5)`. Then: `Integer a = 127, b = 127; Integer c = 128, d = 128;` → `a == b` true, `c == d` false (default cache), `c.equals(d)` true. Then `Map<String,Integer> m = Map.of(); int n = m.get("x");` → NPE.
- **Interactive:** **W1 Stepper "Stack & heap diagram"**: stack frames on the left (`main`, `reset`), heap objects on the right, arrows for references. Steps follow the `reset` example line by line; the frame for `reset` shows its own copy of the arrow being redirected while `main`'s arrow stays put. Secondary **W6** card: "`Integer` == pitfalls" (buggy `if (a == b)` vs fixed `a.equals(b)` / `Objects.equals`).
- **Common mistakes:**
  - "Java passes objects by reference." It passes references by value.
  - `double d = new Double(5.5)` presented as normal, and the comment "compiler calls `d.doubleValue()`" (`d` is the primitive) [PDF Java p59 F74; R:jvm §B Java p59].
  - Comparing `Integer`s with `==`; the custom HashMap in DS p16 works only because keys are small [PDF DS p16 Q-F11; R:coll B23].
- **Legacy callout:** `new Integer(…)`/`new Double(…)` → `Integer.valueOf`/autoboxing. Note Valhalla value objects (JEP 401, preview targeted for 28) as the long-term fix for boxing cost [R:jvm §C8].
- **Go deeper:** enlarging the Integer cache (option name to verify, [R:coll E12]); escape analysis; why `synchronized` on a wrapper is flagged (JEP 390) [R:jvm §C11].
- **Interview angle:** "Is Java pass-by-value or pass-by-reference? Prove it with a swap method." "Why can `Integer` comparison pass tests and fail in production?"
- **Practice set:** quiz (8): reassign vs mutate, swap method, cache range, guarantee wording, unboxing NPE, wrapper constructor status, `equals` on boxed types; scenario: "An order-ID check passes in tests (IDs < 100) and fails in prod." Exercises: *Swap that doesn't*: explain why `swap(Integer a, Integer b)` fails; *Predict the boxes*. Flashcards: pass-by-value, Integer cache, unboxing NPE, `valueOf`.
- **Sources:** PDF Java p3–4, p59; DS p16; R:jvm §A, §B, §C8, §C11; R:coll A20, B23. NEW research: no.

### 1.3 OOP in Java · C · ~30 min
*Encapsulation, inheritance, polymorphism, overloading vs overriding, abstract classes vs interfaces (default/static/private methods), composition over inheritance.*
- **Prereqs:** 1.2
- **Objectives:** predict which method runs for overloaded vs overridden calls; explain static method hiding; resolve a default-method diamond; choose between an abstract class, an interface and composition for a given design.
- **Key ideas:**
  - Overriding is chosen at run time from the object's class; overloading is chosen at compile time from the static argument types.
  - Overload resolution phases: exact/widening first, then boxing, then varargs. Code p33: `test(int)` in Parent beats `test(Integer)` in Child for `test(5)` → "Inside Parent" [PDF Code p33].
  - Overloading also works across a hierarchy, not only "within a single class" [PDF Java p11 F20].
  - Static methods are hidden, not overridden [PDF Java p11].
  - Interfaces: default and static methods (8), private methods (9, missing in PDF) [PDF Java p62]. Diamond: a class method wins; between two interfaces you must override and may call `A.super.m()` [PDF Java p55–56].
  - Calling a missing subclass method through a supertype reference is a compile-time error from `javac`, not a JVM error [PDF Java p19 F30]. Pattern `instanceof` (16) replaces cast-after-check [PDF Java p19–20 F31].
  - Composition (HAS-A) over inheritance (IS-A) when the subtype is not truly substitutable (Effective Java item number to verify) [PDF Java p59–62].
- **Worked example:** `Animal a = new Dog();` with `Animal.describe()` (static) and `Animal.speak()` (instance), both redefined in `Dog`. `a.speak()` → "Woof", `a.describe()` → Animal's version. Then the Code p33 overloading puzzle.
- **Interactive:** **W6 CodeCompare in "predict the output" mode**: 5 dispatch puzzles (override, static hiding, overload int/Integer/varargs, field hiding, call through `super`); the learner picks an answer before reveal. Secondary **W7 DecisionTree "default-method resolver"**: choose class/interface combinations → result (class wins / more specific interface wins / compile error, must override).
- **Common mistakes:**
  - Downcasting "to add a subclass to a superclass collection" (that's upcasting; no cast needed) [PDF Java p19–20 F31].
  - IS-A vs HAS-A table claiming "Binding: static vs dynamic" (inheritance is what enables dynamic dispatch) [PDF Java p61 F76].
  - Inconsistent aggregation examples (Library–Student vs Library–Book) [PDF Java p61 F78].
- **Legacy callout:** pre-Java 8 "interfaces have only abstract methods" → default/static (8), private (9), sealed interfaces (17, see 1.9).
- **Go deeper:** the fragile base-class problem; Liskov substitution (links 7.1); why Java isn't "100% OO" (primitives, statics) [PDF Java p3].
- **Interview angle:** "Overloading vs overriding: which is resolved when?" "Abstract class or interface with default methods: how do you choose now?"
- **Practice set:** quiz (9): dispatch predictions ×4, static hiding, private interface methods, diamond rule, cast compile vs runtime error, composition choice; scenario: "A `Stack extends Vector` exposes `insertElementAt`: what design principle does this break?" Exercises: *Resolve the diamond*; *Refactor inheritance to composition* (InstrumentedSet-style counter). Flashcards: overload phases, hiding, diamond rule, IS-A/HAS-A.
- **Sources:** PDF Java p3, p10–11, p19–20, p55–62; Code p33. R: none directly (Phase 1 findings). NEW research: no (verify Effective Java item numbers).

### 1.4 Object contracts: equals/hashCode/toString, Comparable vs Comparator; the mutable-key trap · C · ~25 min
- **Prereqs:** 1.3
- **Objectives:** implement `equals`/`hashCode` that satisfy all contract properties; explain what happens to a HashSet when a key's state changes; write overflow-safe comparators; choose a comparator consistent with equals for TreeMap/TreeSet.
- **Key ideas:**
  - `equals` must be reflexive, symmetric, transitive, consistent, and `x.equals(null) == false` (missing in PDF) [R:jvm §B Java p60, §C11].
  - Equal objects must have equal hash codes; unequal objects may collide [R:jvm §C11].
  - HotSpot's identity hash is a thread-local xor-shift random value stored in the header, not the memory address [R:jvm §B Java p60 F75].
  - Mutating a key's equals/hashCode state after insertion leaves the set's behaviour unspecified. Phase 1 RUN: after `st1.id = 2`, `remove(st1)` removed a *different* student [PDF Code p32–33 F4; R:coll C36].
  - Comparators: `Comparator.comparing(...).thenComparing(...)` or `Integer.compare`; subtraction overflows [PDF Java p44, p58 F64; R:jvm §C8].
  - A TreeSet/TreeMap uses `compareTo`, not `equals`: comparing only salary silently drops "duplicates" [R:coll §C6].
  - Records generate correct `equals/hashCode/toString` [R:jvm §C2].
- **Worked example:** `Set<Student> s` holds Rahul(1), Amit(2), Neha(3) with id-based equals/hashCode. Set `rahul.id = 2`. Then `s.size()` → 3, `s.contains(new Student("x", 1))` → false, `s.remove(rahul)` → removes Amit (the entry found in bucket for id 2) [Code p32–33 RUN]. Fix: immutable key (record).
- **Interactive:** **W3 HashMap simulator, "mutable key" preset** (shared engine with 3.3): 16 buckets, insert three objects, click "mutate id" on one, then run `contains`/`remove` and watch the lookup go to the wrong bucket. Toggle "hashCode overridden: on/off" to see duplicates appear. Secondary **W6**: subtraction comparator vs `Comparator.comparingInt`, with inputs `Integer.MIN_VALUE` and 1.
- **Common mistakes:**
  - `equals(Student other)`: an overload, not an override [R:jvm §C11].
  - Mixing `getClass()` and `instanceof` across a hierarchy (Code PDF uses both without explaining) [PDF Code p32 B31; R:jvm §C11].
  - `(o1, o2) -> o1.getAge() - o2.getAge()`, and `(int)(s1 - s2)` on doubles [PDF Java p44, p58 F64].
  - "Default hashCode is the memory address" [PDF Java p60 F75].
- **Legacy callout:** hand-written equals/hashCode for data carriers → records (16).
- **Go deeper:** why identity hash isn't an address (moving GCs, low entropy) [R:jvm §C11]; equality for JPA entities (link 12.x); `compareTo` consistent with equals and BigDecimal (link 1.10).
- **Interview angle:** "What breaks if you override equals but not hashCode?" "Why must HashMap keys be immutable?"
- **Practice set:** quiz (8): 5 equals properties, hashCode rule, identity hash, mutable key outcome, comparator overflow, TreeSet dedup by compareTo, record equals; scenario: "A cache keyed by a mutable `Order` object loses entries." Exercises: *Write equals/hashCode for `Coordinate`* [Code p33–35]; *Fix the salary comparator*. Flashcards: contract properties, identity hash, Comparable vs Comparator.
- **Sources:** PDF Java p44, p58–60; Code p29–35; R:jvm §B (p60), §C11; R:coll §C5, §C6, C36. NEW research: no.

### 1.5 Strings: immutability, pool & interning, StringBuilder, compact strings, text blocks · C · ~25 min
- **Prereqs:** 1.2, 1.4
- **Objectives:** predict `==` results for literals, constant expressions and runtime concatenation; explain why String is immutable and final; choose `StringBuilder` for loops; explain compact strings and string deduplication.
- **Key ideas:**
  - `String` is immutable; reasons: security, thread safety, hash caching, class loading by name [PDF Java p4–7; R:jvm §B Java p4–7].
  - Literals and constant expressions are interned "as if by" `String.intern` (resolved from the constant pool, not by calling it) [R:jvm §B Java p4 F10].
  - The pool has lived in the main heap since JDK 7; every String is a heap object [R:jvm §B Java p8 F15].
  - OBS (JDK 17): `"halo" == new String("halo")` false; `"halo" == "ha" + "lo"` true; `final String h = "ha"; h + "lo"` → true; non-final `v + "lo"` false, `.intern()` true [R:jvm local runs; Code p6].
  - Compact strings (9): `byte[]` + coder (Latin-1 or UTF-16) [R:jvm §C7].
  - Dedup (`-XX:+UseStringDeduplication`) shares backing arrays but keeps identities; G1 since 8u20, Serial and ZGC since 18 [R:jvm §C7, §D3].
  - Concatenation in a loop is O(n²); use `StringBuilder` (unsynchronised) over `StringBuffer` [PDF Code p3 B9].
  - Text blocks (15): the compiler strips incidental indentation; position of the closing `"""` counts [R:jvm §C2].
- **Worked example:** Code p6 quiz `a = "halo"`, `b = new String("halo")`, `c = "ha" + "lo"`, `d = "ha"`, `e = d + "lo"` → `a==b` false, `a==c` true, `a==e` false, `a==e.intern()` true; then make `d` final → `a==e` becomes true.
- **Interactive:** **W1 Stepper "Pool & heap"**: one heap box with a "string pool" region inside it (fixing the pool-vs-heap myth); each statement adds an object or an arrow; `==` results appear as each line runs. Secondary **W6 predict-the-output cards** using the five OBS cases.
- **Common mistakes:**
  - "char[], `new String`, literal are all the same" [PDF Java p6 F13].
  - "String uses the pool; StringBuffer uses the heap" [PDF Java p8 F15].
  - "Text blocks preserve indentation; call `.stripIndent()`" [PDF Java p71 F83].
  - Teaching "`new String("x")` creates exactly 2 objects" as fixed (depends on whether the literal is already pooled) [R:jvm §C7].
- **Legacy callout:** PermGen string pool (≤ 6) → heap pool (7+); `StringBuffer` → `StringBuilder`; `StringTokenizer` → `split`/regex.
- **Go deeper:** `invokedynamic` string concatenation (JEP 280, to research); `intern()` cost vs dedup; spotting duplicate strings in heap dumps (link 5.7). PDF p7 says StringBuffer default capacity 16 and growth `old × 2 + 2` (verify against `AbstractStringBuilder` source before teaching).
- **Interview angle:** "Why is String immutable and final?" "How many objects does `new String("a")` create?" (good answer: "it depends", with reasons).
- **Practice set:** quiz (9): five `==` predictions, pool location, compact strings, dedup vs intern, loop concatenation cost; scenario: "Heap dump shows 2 M copies of the same country code." Exercises: *Predict the pool*; *Rewrite a concatenating loop*. Flashcards: immutability reasons, interning, compact strings, text-block indentation.
- **Sources:** PDF Java p4–8, p71; Code p3, p6; R:jvm §B, §C2, §C7, §D3. NEW research: no (JEP 280 optional).

### 1.6 Immutability & records · C · ~20 min
- **Prereqs:** 1.4, 1.5
- **Objectives:** build an immutable class with defensive copies; explain why records are only shallowly immutable; implement a compact constructor that validates and copies; choose a record vs a class (and know when a record is wrong, e.g. JPA entity).
- **Key ideas:**
  - Rules: class `final` (or private constructor), all fields `private final`, no setters, defensive copies in and out [PDF Java p5–6; F11].
  - Immutable objects are thread-safe because nobody can modify them (PDF p4 says the opposite) [PDF Java p4 F8].
  - Records (final 16): private final field per component, canonical constructor, accessors, state-based `equals/hashCode/toString`; implicitly final; cannot extend a class [R:jvm §B Java p70–71, §C2].
  - Immutability is shallow: a `List` component stays mutable unless copied with `List.copyOf` in the compact constructor [R:jvm §C2].
  - `List.copyOf` is already unmodifiable; wrapping it in `Collections.unmodifiableList` is redundant [PDF Java p5 F11].
  - Records deserialize through the canonical constructor, so validation always runs [R:jvm §C10].
  - Mutating `final` fields via reflection warns from 26 (JEP 500) [R:jvm §A].
- **Worked example:** `record Team(String name, List<String> members)`; caller keeps the list, adds "Eve" → the record "changes". Fix: `Team { Objects.requireNonNull(name); members = List.copyOf(members); }` → caller's later `add` no longer affects it; `team.members().add("x")` throws UOE.
- **Interactive:** **W6 CodeCompare "Leaky immutable"**: three buggy versions (PDF `Person`/`Address` with `java.util.Date`; a record with a raw list; a getter returning the internal array) each with "reveal fix + explanation".
- **Common mistakes:**
  - "Make all *mutable* fields final" (all fields should be final) [PDF Java p5 F11].
  - `Address` with only a copy constructor, so no first instance can exist; legacy `Date` [PDF Java p6 F12].
  - Thinking records are deeply immutable [R:jvm §C2].
- **Legacy callout:** Lombok `@Value`/hand-written value classes → records; `java.util.Date` → `LocalDate` (see 1.10).
- **Go deeper:** shallow vs deep copy and why `clone()` is discouraged (copy constructors/factories) [PDF Java p56–58]; records vs JPA entities (HYPO, confirm in M12) [R:jvm §C2]; value objects (JEP 401).
- **Interview angle:** "How do you make a class immutable if it holds a `List` and a `Date`?" "Records vs Lombok: what changes?"
- **Practice set:** quiz (7): immutability rules, shallow immutability, compact constructor, `List.copyOf` semantics, record restrictions, thread safety, deserialization path; scenario: "A shared config record is mutated by a caller." Exercises: *Money record* (validate non-negative, scale check); *Fix the Person/Address example*. Flashcards: rules, record members, shallow vs deep.
- **Sources:** PDF Java p4–6, p56–58, p70–71; R:jvm §A, §B, §C2, §C10. NEW research: no.

### 1.7 Nested & inner classes, enums, static members, initialization order · C · ~25 min
- **Prereqs:** 1.3
- **Objectives:** classify the four kinds of nested class correctly; predict class and instance initialization order across a hierarchy; explain the memory-leak risk of inner classes; use enums with fields, behaviour and EnumMap.
- **Key ideas:**
  - A static nested class is a static *member*; per JLS an inner class is a nested class that is not explicitly or implicitly static (member inner, local, anonymous) [R:jvm §B Java p9–10 F17/F18].
  - Inner instances hold a hidden reference to the outer instance; a lambda/inner class capturing `this` can keep objects alive (the Cleaner leak) [R:jvm §C3].
  - Class initialization runs once, on first active use: static fields and static blocks in textual order.
  - Instance creation: `super(...)` chain first, then instance initializers and field initializers in textual order, then the constructor body. Code p30–31 shows static block → main → instance block → constructor → method [PDF Code p30–31].
  - Java 25 flexible constructor bodies allow statements before `super(...)` that don't touch `this` [R:jvm §C2].
  - Enums: type-safe constants with fields, constructors and per-constant methods; `EnumMap` is array-based, all ops constant [R:coll §C7]. Nested enums, records and interfaces are implicitly static (verify JLS 8.9 / JEP 395).
- **Worked example:** `Parent` and `Child`, each with a static block, an instance block and a constructor printing a tag; `main` calls `new Child()` twice. Output: `P-static, C-static, P-init, P-ctor, C-init, C-ctor, P-init, P-ctor, C-init, C-ctor` (statics once only).
- **Interactive:** **W1 Stepper "Init-order tracer"**: code on the left, a highlighted current line, an output console, and a "class initialized?" badge per class. A variant frame shows a Parent constructor calling an overridable method that reads a Child field before it is assigned (prints `0`/`null`).
- **Common mistakes:**
  - "A static class … is not a member" and counting static nested among inner classes [PDF Java p9–10 F17/F18].
  - "Outer static members can be accessed only by the static class" (inner classes can too) [PDF Java p10 F19].
  - Enum `Rank { ONE, … }` instead of ACE (Code p28–29 B30); calling overridable methods from constructors.
- **Legacy callout:** "Running without `main` worked until Java 6" (static-block trick; unverified [R:jvm §E]) → Java 25 instance `main` and compact source files [R:jvm §B Java p10 O3].
- **Go deeper:** class initialization deadlocks between two classes' static initializers (link 6.3); enum singleton (link 7.2); constant-specific bodies vs a switch.
- **Interview angle:** "Static nested vs inner class: when does it matter for memory?" "What does this print?" (init-order puzzle).
- **Practice set:** quiz (8): nested-class classification ×2, init order ×2, implicit outer reference, flexible constructor body rule, EnumMap complexity, static method hiding; scenario: "An Android-style listener anonymous class leaks an activity/request." Exercises: *Trace the init order*; *Model card Suit/Rank with an enum and EnumMap*. Flashcards: four nested kinds, init order, enum features.
- **Sources:** PDF Java p8–10; Code p28–31; R:jvm §B (p9–10, p10), §C2, §C3; R:coll §C7. NEW research: no (verify JLS 8.9 implicit-static rules).

### 1.8 Exceptions: hierarchy, checked vs unchecked, try-with-resources, finally semantics, designing exceptions · C · ~30 min
- **Prereqs:** 1.3
- **Objectives:** classify any throwable as checked or unchecked; predict the result of `return`/`throw` inside `finally`; trace try-with-resources close order and suppressed exceptions; design an exception hierarchy and translation strategy for a service layer.
- **Key ideas:**
  - Checked = `Throwable` and subclasses except `RuntimeException`, `Error` and their subclasses (JLS 11.1.1) [R:jvm §C9].
  - All exceptions propagate the same way at run time; `throws` is a compile-time contract for checked ones only [R:jvm §B Java p3 F5/F6].
  - `finally` runs, then the exception keeps propagating; it does not "handle" it [R:jvm §B Java p1 F1].
  - `return` in `finally` overrides earlier returns *and swallows exceptions*; `javac -Xlint:finally` flags it [PDF Code p35 B33].
  - try-with-resources closes in reverse order and attaches close-time failures as suppressed [R:jvm §C3].
  - Chain causes (`new RuntimeException("…", ex)`); wrap checked exceptions in lambdas (`UncheckedIOException`) [PDF Java p48 F69; R:jvm §C9].
  - Overrides may not throw broader checked exceptions [R:jvm §C9].
  - Exception design (to research): translation at layer boundaries, when to define custom types, cost of stack traces, restoring the interrupt flag.
- **Worked example:** `try (var a = new Res("A"); var b = new Res("B")) { throw new IllegalStateException("body"); }` where `B.close()` throws `IOException("closeB")`. Result: close B, then close A; the caught exception is `IllegalStateException: body` with `getSuppressed()` = `[IOException: closeB]`.
- **Interactive:** **W1 Stepper "Control-flow tracer"**: three scenarios (try/catch/finally with return in each block; finally with `return` hiding an exception; the TWR example). Each step highlights the executing line and shows an "in-flight exception" badge and the pending return value. Secondary **W6 "Does this compile?" cards**: override throwing a broader checked exception, catch order (subclass after superclass), unreachable catch.
- **Common mistakes:**
  - "VirtualMemoryError" (it is `VirtualMachineError`) [PDF Java p2 F3].
  - "Runtime exceptions must be caught" [PDF Java p2 F4].
  - "Unchecked exceptions are not propagated; use `throws`" [PDF Java p3 F5/F6].
  - `throw new RuntimeException()` losing the cause [PDF Java p48 F69].
- **Legacy callout:** manual `finally { close() }` and `finalize()` → try-with-resources and `Cleaner` (finalization deprecated for removal since 18) [R:jvm §C3].
- **Go deeper:** stack-trace cost and `fillInStackTrace` overrides (to research); exception translation in Spring (`DataAccessException`, link 13.x); error contracts in REST (link 14.x); `InterruptedException` handling (link 6.1).
- **Interview angle:** "Checked vs unchecked: which would you use for a payment gateway timeout, and why?" "What happens when both the try block and `close()` throw?"
- **Practice set:** quiz (9): classify 4 throwables, finally-return result, suppressed exceptions, override rule, catch ordering, propagation; scenario: "A repository throws `SQLException` through three layers; redesign it." Exercises: *Trace the TWR*; *Design an exception hierarchy for an order service*. Flashcards: hierarchy, JLS rule, TWR semantics, finally pitfalls.
- **Sources:** PDF Java p1–3, p48, p56; Code p35; R:jvm §B, §C3, §C9. NEW research: **yes (exception design)**: JLS ch. 11; Oracle Java Tutorial "Unchecked Exceptions — The Controversy"; *Effective Java* ch. 10 (exceptions); `Throwable` javadoc (suppression, `fillInStackTrace`); Spring Framework reference on exception translation.

### 1.9 Modern Java syntax 17→27 · C · ~35 min
*var, switch expressions, pattern matching, sealed types, record patterns, unnamed variables, flexible constructors, compact source files.*
- **Prereqs:** 1.6, 1.7
- **Objectives:** rewrite an `instanceof`/visitor chain as a sealed hierarchy with an exhaustive pattern `switch`; predict when a pattern `switch` throws NPE; use record deconstruction with `_`; identify which features are final vs preview in 25 and 27.
- **Key ideas:**
  - Timeline: `var` 10, switch expressions 14, text blocks 15, pattern `instanceof` and records 16, sealed 17, pattern `switch` and record patterns 21, unnamed `_` 22, gatherers 24, module imports / compact source files & instance main / flexible constructor bodies 25 [R:jvm §C2].
  - Still preview in 27: primitive patterns (5th), lazy constants; structured concurrency targeted final for 28 [R:jvm §A, §C2].
  - Pattern `switch`: `when` guards, `case null`, dominance checks, exhaustiveness over sealed types without `default` [R:jvm §C2].
  - Sealed: permitted subclasses must be `final`, `sealed` or `non-sealed`, in the same module (or package if unnamed) [R:jvm §B Java p68–69].
  - Sealed + records + switch = algebraic data types with compiler-checked exhaustiveness [R:jvm §C2].
  - `instanceof` was always false for `null` [R:jvm §B Java p71–72 F84].
- **Worked example:** `sealed interface Shape permits Circle, Square, Rect` + records; `double area(Shape s) { return switch (s) { case Circle c -> …; case Square sq -> …; case Rect(Point(var x1, var y1), Point p2) -> …; }; }` Add `record Triangle(...) implements Shape` and list it in `permits` → `area` no longer compiles until handled. Then call `area(null)` → NPE unless `case null` is present.
- **Interactive:** **W6 CodeCompare "Modernise this"**: Java 8 code (instanceof chain with casts; anonymous class; verbose switch with fall-through) side by side with the Java 25 version, with a "what the compiler now checks" note per change. Secondary **W8 version timeline table**: rows = features, columns = first preview / final version; filter "final in 21 / 25 / still preview in 27".
- **Common mistakes:**
  - Showing pattern `switch` as plain Java 17 code [PDF Java p69 O20].
  - "Java 17 ensures instanceof returns false for null" [PDF Java p71–72 F84].
  - Adding `default` to a sealed `switch` and losing exhaustiveness checking [R:jvm §C2].
- **Legacy callout:** preview guard syntax `case X x && cond` (17) → `case X x when cond` (21); `public static void main(String[])` boilerplate → instance `main` (25).
- **Go deeper:** data-oriented programming vs the Visitor pattern (link 7.5); flexible constructor bodies for fail-fast validation before an expensive `super(...)`; what "preview" means for production [R:jvm §C2].
- **Interview angle:** "How do sealed types and pattern matching change how you model a domain?" "Would you ship preview features?"
- **Practice set:** quiz (10): version-feature matching ×3, sealed rules, exhaustiveness, `case null`, `when` guard, `_` usage, preview flag, instanceof null; scenario: "Payment types: Card, Wallet, BankTransfer; a new type is added next sprint." Exercises: *Sealed payments*; *Deconstruct nested records*. Flashcards: feature → version, switch rules, sealed modifiers.
- **Sources:** PDF Java p68–73; R:jvm §A, §B (p68–72), §C1, §C2. NEW research: no.

### 1.10 Dates, times & numbers · C · ~30 min
*java.time, time zones/DST, BigDecimal for money, floating-point & overflow pitfalls.*
- **Prereqs:** 1.2, 1.6
- **Objectives:** choose among `Instant`, `LocalDateTime`, `ZonedDateTime` and `OffsetDateTime` for a requirement; predict date arithmetic across a DST change; compute money correctly with `BigDecimal`; detect and prevent integer overflow.
- **Key ideas (to research unless cited):**
  - `java.time` (8) types are immutable and thread-safe; `DateTimeFormatter` replaces the `ThreadLocal<SimpleDateFormat>` pattern [PDF Java p26 O9].
  - Store instants (UTC) and convert to zones at the edges; `Period` (calendar) vs `Duration` (exact time).
  - DST gaps and overlaps: `plusDays(1)` keeps local time; `plusHours(24)` keeps elapsed time.
  - `BigDecimal`: build from `String`/`valueOf`, not `new BigDecimal(0.1)`; `equals` compares scale (2.0 ≠ 2.00), `compareTo` doesn't; always give a `RoundingMode`.
  - `double` is binary floating point: `0.1 + 0.2 != 0.3`.
  - `int` overflow wraps silently: iterative factorial in `int` gives 13! = 1932053504 [PDF Code p28 B6]; `Math.abs(Integer.MIN_VALUE)` stays negative; `Math.absExact` (15) throws [R:coll A19, B22]. Use `Math.*Exact` or `BigInteger`.
  - Integer literal trap: `07` is octal, `08` doesn't compile [PDF DS p17; R:coll B24].
- **Worked example:** `ZonedDateTime t = 2026-03-28T12:00 Europe/London`. `t.plusDays(1)` → `2026-03-29T12:00+01:00` (23 h elapsed); `t.plusHours(24)` → `2026-03-29T13:00+01:00` (clocks went forward on Sunday 29 Mar 2026). Money: `0.1 + 0.2` → `0.30000000000000004`; `new BigDecimal("0.1").add(new BigDecimal("0.2"))` → `0.3`. (Run both before publishing.)
- **Interactive:** **W5 Calculator, two tabs**. *Time*: pick a zone, a start date-time and an operation (`plusDays`, `plusHours`, `Duration.between`); output shows the result, the offset and the elapsed hours, highlighting DST gaps. *Numbers*: enter amounts and an operation; shows `double` result vs `BigDecimal` result, scale, and an overflow checker for `int`/`long` (e.g. n! with first overflowing n).
- **Common mistakes:**
  - `java.util.Date` in examples [PDF Java p6 F12]; `ThreadLocal<SimpleDateFormat>` [PDF Java p26 O9].
  - Factorial/Fibonacci overflow unnoticed [PDF Code p1, p6, p28 B6/B16/B17].
  - `Math.abs(hashCode()) % n` giving a negative index [PDF DS p15 Q-F13].
- **Legacy callout:** `Date`/`Calendar`/`SimpleDateFormat` → `java.time`; `new BigDecimal(double)` → `BigDecimal.valueOf`/String.
- **Go deeper:** tz database updates in the JDK; storing timestamps in databases (`timestamptz`, link M10); `Math.fma`, `StrictMath`; `strictfp` redundant since 17 [R:jvm §B Java p73].
- **Interview angle:** "Why shouldn't money be a `double`?" "A daily job scheduled at 02:30 local time: what happens on DST days?"
- **Practice set:** quiz (8): type choice, Period vs Duration, DST arithmetic, BigDecimal equals vs compareTo, rounding, float sum, overflow, octal literal; scenario: "Invoices total 99.99999 after summing doubles." Exercises: *Split a bill* (BigDecimal, HALF_EVEN, remainder cent); *Safe factorial* (`multiplyExact` / BigInteger). Flashcards: java.time types, DST rules, BigDecimal rules, overflow helpers.
- **Sources:** PDF Java p6, p26; Code p1, p6, p28; DS p15, p17; R:coll A19, B22, B24; R:jvm §B (p73). NEW research: **yes**: `java.time` package javadoc (Java SE 25); JSR 310 / Oracle Date-Time tutorial; `ZonedDateTime`/`ZoneRules` javadoc (gap/overlap rules); `BigDecimal` javadoc (scale, `equals`); JLS §4.2.2–4.2.4 (integer and floating-point semantics).

### 1.11 Serialization: how it works, why it is dangerous, filters, safer alternatives · S · ~25 min
- **Prereqs:** 1.6, 1.8
- **Objectives:** predict the outcome of deserializing after a class change, with and without an explicit `serialVersionUID`; explain how gadget-chain attacks work; configure a deserialization filter; recommend an alternative format for a service API.
- **Key ideas:**
  - `Serializable` + `ObjectOutputStream`/`ObjectInputStream`; `transient` fields come back as default values (initializers do not run) [PDF Java p20–22; R:jvm §C10].
  - Without an explicit UID, a computed one changes with most class edits → `InvalidClassException` (PDF correct) [R:jvm §B Java p20–21].
  - Oracle: deserializing untrusted data is "inherently dangerous and should be avoided" [R:jvm §B Java p20–22 O23].
  - Gadget chains run code inside `readObject` of classes already on the class path [R:jvm §C10].
  - Filters: JEP 290 (`ObjectInputFilter`, `jdk.serialFilter`, limits on depth/refs/array length/bytes), JEP 415 (17) JVM-wide filter factory [R:jvm §C10].
  - Records deserialize through the canonical constructor, so validation runs [R:jvm §C10].
  - Singletons need `readResolve` or an enum [R:jvm §C10].
- **Worked example:** v1 `Employee(id, name)` with no UID, serialized to bytes. v2 adds `email`: deserialization → `InvalidClassException` (UID mismatch). Repeat with `private static final long serialVersionUID = 1L` on both → succeeds, `email == null`. Then a filter `jdk.serialFilter=com.example.*;java.base/*;!*` (illustrative syntax: verify against JEP 290 rules [R:jvm §E]).
- **Interactive:** **W3 "Serialization compatibility lab"**: choose v1/v2 class edits (add field, remove field, change field type, mark transient, toggle explicit UID) and a filter on/off; press "deserialize" to see the result and an explanation. Outcomes are precomputed; rows not confirmed by the Serialization Specification (§5.6) stay hidden until verified.
- **Common mistakes:**
  - No explicit UID on a persisted class.
  - Deserializing from the network or a message queue without a filter [R:jvm §C10].
  - Expecting `transient` field initializers to run on deserialization.
- **Legacy callout:** Java serialization for RPC/caching (RMI, session replication) → JSON/Protobuf/Avro with explicit schemas; enable filters on legacy endpoints.
- **Go deeper:** `writeReplace`/serialization proxy pattern; why the platform is moving to "integrity by default"; Kafka serdes are a different thing (link 17.x).
- **Interview angle (senior):** "Your service accepts serialized Java objects from a partner. Assess the risk and propose a migration." "How would you evolve a cached class without breaking old cache entries?"
- **Practice set:** quiz (7): UID behaviour, transient values, gadget chain concept, JEP 290 vs 415, record deserialization, readResolve, alternatives; scenario: "Redis cache of serialized objects breaks after deploy." Exercises: *Evolve a class safely*; *Write a filter allow-list*. Flashcards: serialization hooks, filters, record rule.
- **Sources:** PDF Java p20–22; R:jvm §B (p20–22), §C10, §E. NEW research: no (verify UID/compat rules against the Java Object Serialization Specification §4–5 and the filter pattern syntax against JEP 290).

---

## M2 Generics, functional Java & the platform

### 2.1 Generics: erasure, bounded types, wildcards & PECS · C · ~30 min
- **Prereqs:** 1.3, 1.4
- **Objectives:** predict whether an `add`/`get` on a wildcard-typed list compiles; apply PECS to design a method signature; explain what erasure removes and the limits it imposes; contrast covariant arrays with invariant generics.
- **Key ideas:**
  - Generics arrived in Java 5, not 8 [R:jvm §B Java p49 F70].
  - Implemented by erasure (JLS 4.6): type arguments are gone at run time; bridge methods keep overriding working [R:jvm §C8].
  - Consequences: no `new T()`, no `instanceof List<String>`, no primitive type arguments (boxing), generic varargs heap-pollution warnings (`@SafeVarargs`) [R:jvm §C8].
  - OBS (javac 17): `List<? extends Number>.add(1)`, `List<?>.add(1)` and `List<?>.add("two")` are all compile errors; `add(null)` compiles; `List<? super Integer>.add(1)` compiles [R:jvm local runs].
  - PECS: producer → `? extends T` (read), consumer → `? super T` (write); unbounded `?` when only `Object` methods are needed; no wildcard if both [R:jvm §C8].
  - Bounded type parameters and intersections: `<T extends Number & Serializable>` [PDF Java p49–50].
  - Arrays are covariant and reified (`ArrayStoreException` at run time); generics are invariant and erased (errors at compile time) [R:jvm §C8].
- **Worked example:** `Collections.copy(List<? super T> dest, List<? extends T> src)`. With `List<Number> dst` and `List<Integer> src`, `copy(dst, src)` compiles (T = Integer); `copy(src, dst)` doesn't. Then `Object[] arr = new String[1]; arr[0] = 1;` → `ArrayStoreException` at run time, while `List<Object> l = new ArrayList<String>();` fails at compile time.
- **Interactive:** **W8 TableViz "PECS matrix"**: rows = declared type (`List<Number>`, `List<? extends Number>`, `List<? super Integer>`, `List<?>`), columns = operations (`add(Integer)`, `add(Number)`, `add(null)`, `Number n = get(0)`, `Object o = get(0)`). Cells are hidden; the learner predicts compile / no-compile, then reveals the verdict and the real javac message (e.g. "cannot be converted to CAP#1").
- **Common mistakes:**
  - "`List<?>` lets you read and write"; `numbers.add(1) // OK` on `List<? extends Number>` [PDF Java p51 F71].
  - "Upper bound = open for extension, lower bound = closed" framing [PDF Java p51 F72]; replace with PECS.
  - "Java 8 Generics" [PDF Java p49 F70].
- **Legacy callout:** raw types (`List list`) from pre-5 code still compile with unchecked warnings; treat them as bugs. Valhalla value objects are the long-term answer to boxing in generics [R:jvm §C8].
- **Go deeper:** capture conversion and wildcard-capture helper methods; type tokens (`TypeReference` in Jackson) to recover erased types [R:jvm §C8]; recursive bounds `<T extends Comparable<? super T>>`.
- **Interview angle:** "Why can't you add an `Integer` to `List<? extends Number>`?" "Design the signature of a `max` method that works for any comparable type."
- **Practice set:** quiz (9): 5 compile-or-not cells, PECS choice, erasure consequence, arrays vs generics, version origin; scenario: "Design `publishAll(...)` for an event bus that accepts lists of any event subtype." Exercises: *Write `sum(Collection<? extends Number>)`*; *Fix the PDF wildcard examples*. Flashcards: PECS, erasure limits, wildcard rules.
- **Sources:** PDF Java p49–51; R:jvm §B (p49, p51), §C8, local OBS runs. NEW research: no.

### 2.2 Lambdas, functional interfaces, method references, effectively final · C · ~25 min
- **Prereqs:** 2.1
- **Objectives:** map a lambda shape to the right `java.util.function` interface; classify the four kinds of method reference; explain the effectively-final rule; handle checked exceptions inside lambdas without losing the cause.
- **Key ideas:**
  - A functional interface has exactly one abstract method; `@FunctionalInterface` asks the compiler to check it.
  - `Function<T,R>`: T input, R result; `Supplier<T>`: `T get()`; plus Consumer, Predicate, Bi* and primitive variants (`IntPredicate`) that avoid boxing [R:jvm §B Java p43–44 F61/F62].
  - Four method-reference kinds: static (`Integer::parseInt`), bound instance (`System.out::println`), unbound instance (`String::length`: the receiver becomes the first argument), constructor (`ArrayList::new`) [R:jvm §B Java p48 F68].
  - Lambdas capture effectively final locals only; inside a lambda `this` is the enclosing instance (unlike an anonymous class).
  - Lambda parameters can't shadow locals: `BiPredicate<Integer,Integer> b = (a, b) -> …` doesn't compile [PDF Java p44 F63].
  - Composition: `andThen`, `compose`, `Predicate.not`, `Comparator.comparing(...).thenComparing(...)`.
  - Checked exceptions don't fit standard functional interfaces; wrap with the cause (`UncheckedIOException`) [PDF Java p48 F69; R:jvm §C9].
- **Worked example:** `List<String> words = List.of("kiwi", "fig", "banana")`: `words.stream().map(String::length).toList()` → `[4, 3, 6]` (unbound); `Function<String,Integer> p = Integer::parseInt; p.apply("42")` → 42 (static); `Supplier<List<String>> s = ArrayList::new` (constructor); `words.forEach(System.out::println)` (bound). Then `Function<Integer,Integer> inc = x -> x + 1, dbl = x -> x * 2;` `inc.andThen(dbl).apply(3)` → 8, `inc.compose(dbl).apply(3)` → 7.
- **Interactive:** **W7 DecisionTree "Which functional interface?"**: questions (takes input? one or two? returns a value? boolean? primitive?) lead to the interface with its single method signature and a sample lambda; a final screen asks the learner to type a real lambda as `Function<T,R>` and shows why `Function<R,T>` fails.
- **Common mistakes:**
  - `Function<R, T>` and Supplier `R get()` [PDF Java p43–44 F61/F62].
  - "There are 3 kinds of method reference" [PDF Java p48 F68].
  - Subtraction comparators in lambdas [PDF Java p44 F64]; `.reversed` without `()` [PDF Java p45 F65].
- **Legacy callout:** anonymous inner classes for callbacks (pre-8) → lambdas; custom single-method interfaces → `java.util.function` types.
- **Go deeper:** how lambdas compile (`invokedynamic` + `LambdaMetafactory`, to research); capturing vs non-capturing lambdas and allocation.
- **Interview angle:** "What does 'effectively final' mean and why does Java require it?" "Difference between `String::length` and `str::length`?"
- **Practice set:** quiz (8): interface matching ×3, method-ref kind ×2, effectively final, andThen vs compose, checked-exception wrapping; scenario: "A stream that reads files must call `Files.readString` (throws IOException)." Exercises: *Classify the references*; *Build a validation pipeline with `Predicate.and`*. Flashcards: interface signatures, reference kinds, composition.
- **Sources:** PDF Java p42–48; R:jvm §B (p43, p44, p48), §C8, §C9. NEW research: no.

### 2.3 Streams: pipelines, laziness, collectors, groupingBy/partitioningBy; corrected Employee query gallery · C · ~35 min
- **Prereqs:** 2.2
- **Objectives:** predict the order in which stream stages run for each element; write `groupingBy`/`partitioningBy`/`toMap` collectors with downstream collectors; spot non-deterministic output from hash-based collectors; fix the stream bugs in the notes.
- **Key ideas:**
  - Source → lazy intermediate ops → terminal op; nothing runs until the terminal op; a stream is single-use.
  - Elements flow one at a time through the whole pipeline; short-circuiting ops (`findFirst`, `limit`, `anyMatch`) stop early; stateful ops (`sorted`, `distinct`) buffer.
  - `map` vs `flatMap` [PDF Java p45].
  - `groupingBy(classifier, downstream)` with `counting()`, `mapping()`, `averagingDouble()`; `partitioningBy` always yields both `true` and `false` keys; `toMap` needs a merge function for duplicate keys (verify javadoc: `IllegalStateException`).
  - Default `groupingBy` returns a `HashMap`, so printed order is unspecified; pass `LinkedHashMap::new`/`TreeMap::new` for order [PDF Code p11 B11; R:coll B48].
  - `findAny` is a Stream method, not an Optional one [PDF Java p46 F66]; `reduce(0, max)` breaks on negatives [PDF Java p46 F67].
  - `Stream.toList()` (16) returns an unmodifiable list [R:coll E11, javadoc not re-fetched].
- **Worked example:** `Stream.of("a", "bb", "ccc", "dd").peek(s -> log("filter " + s)).filter(s -> s.length() > 1).peek(s -> log("map " + s)).map(String::toUpperCase).findFirst()` logs `filter a, filter bb, map bb` and returns `Optional[BB]`; "ccc" and "dd" are never touched. Then second-highest of `{9, 9, 6}`: the PDF's `sorted(reverseOrder()).skip(1).findFirst()` → 9; with `.distinct()` → 6 [Code p12 B10].
- **Interactive:** **W1 Stepper "Pipeline flow"**: one lane per stage; tokens move one element at a time; a log panel and an "elements touched per stage" counter show laziness and short-circuiting; a second scenario inserts `sorted()` and shows the barrier. Secondary **W8 "Employee query gallery"**: pick one of the 15 queries [Code p14–17]; see the corrected code, the input table and the result table, with the rows that feed each group highlighted.
- **Common mistakes:**
  - Presenting HashMap-ordered output (`[a, e, i, v]`) as fixed; the actual run gives `[a, e, v, i]` [PDF Code p11 B11].
  - `Set<String> set = Set.of('a', …)` (chars vs Strings: compile error) [PDF Code p2 B7].
  - Second highest without `distinct()` [PDF Code p12 B10]; `.get()` on an empty Optional [PDF Code p12 B23].
- **Legacy callout:** `Collectors.toList()` → `Stream.toList()` where an unmodifiable result is fine; `containsKey`+`put` counting → `merge(k, 1, Integer::sum)` [Code.md §4d].
- **Go deeper:** `Collector.of` for custom collectors; `Collectors.teeing` (verify version); spliterator characteristics.
- **Interview angle:** "Group employees by department and get the highest-paid in each." "Why didn't my `peek` print anything?"
- **Practice set:** quiz (10): execution order, short-circuit, stateful ops, partitioningBy keys, toMap duplicates, groupingBy map type, flatMap, findAny location, reduce identity, toList mutability; scenario: "A report's department order changes after a JDK upgrade." Exercises: *Employee gallery: write 5 queries*; *Fix the second-highest bug*; *Character frequency in first-seen order*. Flashcards: laziness, collectors, ordering guarantees.
- **Sources:** PDF Java p44–48; Code p2, p11–19; R:coll B48, E11; R:jvm §B (p46). NEW research: no. **Open:** the Employee dataset is elided in the PDF (Code p14); we need to author one that reproduces the PDF outputs (17 employees, 11 male / 6 female, salary total 359401.0) [Code.md §4e].

### 2.4 Advanced streams & Optional: parallel-stream pitfalls, gatherers, Optional do's and don'ts · S · ~30 min
- **Prereqs:** 2.3 (6.8 helps)
- **Objectives:** predict when a parallel stream gives a wrong or slower result; state the rules for a correct `reduce` identity and combiner; use built-in gatherers for windowing; use Optional only as a return type and avoid `get()`.
- **Key ideas:**
  - Parallel streams run on the shared common `ForkJoinPool`, so blocking work inside them starves every other user of that pool (verify; link 6.8) [PDF Java p47; Java.md §4d].
  - `reduce(identity, op)` needs a true identity and an associative op; otherwise the result depends on how the source is split.
  - `forEach` on a parallel stream is unordered; `forEachOrdered` restores order at a cost.
  - Shared mutable state in lambdas (adding to an `ArrayList`) races; use collectors instead.
  - Small inputs and poorly splittable sources (`LinkedList`, `Stream.iterate`) rarely benefit; measure (link 5.8).
  - Gatherers (final in 24, `Stream.gather`): `windowFixed`, `windowSliding`, `fold`, `scan`, `mapConcurrent` [R:jvm §C2].
  - Optional is for "maybe no result" return values; not for fields, parameters or collections; `orElse` evaluates eagerly, `orElseGet` lazily; prefer `orElseThrow()` to `get()` (verify against the Optional javadoc API note).
- **Worked example:** `IntStream.rangeClosed(1, 8).boxed().reduce(10, Integer::sum)` → 46 sequentially; with `.parallel()` and a 4-way split → 36 + 4×10 = 76. The number of leaves depends on the spliterator and pool, so the result isn't even stable. Gatherers: `Stream.of(1,2,3,4,5).gather(Gatherers.windowSliding(3)).toList()` → `[[1,2,3],[2,3,4],[3,4,5]]`; `windowFixed(2)` → `[[1,2],[3,4],[5]]`.
- **Interactive:** **W1 Stepper "Parallel reduce"**: a split tree (8 elements → 4 leaves) where each leaf starts from the identity, then combine steps up the tree. Scenario A uses identity 0 (correct), scenario B identity 10 (wrong), scenario C shows `forEach` print order across worker lanes. Secondary **W6 "Optional misuse"** cards: `opt.get()`, an `Optional` field, `orElse(expensiveCall())`, `Optional.of(null)`, each with its fix.
- **Common mistakes:**
  - `reduce(0, (a,b) -> a > b ? a : b)` for max (wrong for all-negative input) [PDF Java p46 F67].
  - Parallel streams shown without caveats [PDF Java p47; Java.md §4d].
  - "Optional has `findAny()`" [PDF Java p46 F66].
- **Legacy callout:** custom `Collector` or index tricks for sliding windows → gatherers (24).
- **Go deeper:** writing a custom `Gatherer` (initializer, integrator, combiner, finisher); `mapConcurrent` and virtual threads (verify); spliterator characteristics (SIZED, ORDERED) and how they affect splitting.
- **Interview angle (senior):** "When would you *not* use `parallelStream()` in a web service?" "Your team uses Optional as method parameters. How do you argue against it?"
- **Practice set:** quiz (8): identity rule, associativity, common-pool risk, forEach order, splittability, gatherer outputs ×2, orElse vs orElseGet; scenario: "Latency spikes after a teammate parallelised a stream that calls a REST API." Exercises: *Moving average with windowSliding*; *Refactor Optional misuse*. Flashcards: parallel rules, gatherers, Optional don'ts.
- **Sources:** PDF Java p46–48; R:jvm §C2. NEW research: **partly**: `java.util.stream` package javadoc (Parallelism, Non-interference, Associativity sections); `Optional` javadoc API note; JEP 485 (gatherers); `ForkJoinPool.commonPool` javadoc; Brian Goetz on Optional (secondary, expert).

### 2.5 Reflection, annotations, annotation processing & dynamic proxies · S · ~35 min
*How Spring and Hibernate work.*
- **Prereqs:** 1.3, 1.7, 2.1
- **Objectives:** explain how a framework finds and invokes annotated methods; distinguish compile-time annotation processing from run-time reflection; implement a JDK dynamic proxy; explain why self-invocation bypasses a Spring proxy.
- **Key ideas (to research unless cited):**
  - `Class`, `Method`, `Field`, `Constructor`; `getDeclared*` vs `get*`; `setAccessible` and its limits under strong encapsulation (JEP 403: `--add-opens`) [R:jvm §C6].
  - Annotation retention `SOURCE`/`CLASS`/`RUNTIME` and `@Target`; only `RUNTIME` annotations are visible to reflection.
  - Annotation processors (JSR 269) generate code at compile time (Lombok, MapStruct, the Hibernate metamodel).
  - `java.lang.reflect.Proxy` proxies interfaces only; class-based proxies (CGLIB/ByteBuddy subclasses) proxy classes, which is why `final` classes and methods break Spring AOP and Hibernate lazy loading.
  - A call from inside the target (`this.foo()`) never passes through the proxy, so `@Transactional`/`@Async` are silently ignored (link 13.x).
  - Mutating `final` fields reflectively warns from 26 (JEP 500) [R:jvm §A].
  - `MethodHandle` (`java.lang.invoke`) as the modern alternative; core reflection was reimplemented on method handles (JEP 416, verify).
- **Worked example:** `interface Greeter { String greet(String n); }` and a 12-line `Proxy.newProxyInstance` handler that logs and times each call. `proxy.greet("Ana")` logs `greet took 0.1 ms` and returns `"Hi Ana"`. Then `proxy.getClass().getName()` shows a generated `$Proxy` class (verify exact name), not `GreeterImpl`.
- **Interactive:** **W1 Stepper "Through the proxy"**: caller → proxy → interceptor chain (transaction begin) → target method → commit → return; a second path shows `this.inner()` going straight to the target with the interceptor greyed out. Secondary **W6 "Self-invocation bug"**: a service whose `@Transactional` method is called internally, with two fixes (a separate bean, or restructuring).
- **Common mistakes:** marking a proxied class or method `final`; expecting reflection to read `CLASS`-retention annotations; ignoring `--add-opens` warnings until an upgrade breaks start-up.
- **Legacy callout:** `--illegal-access=permit` (obsolete since 17) → explicit `--add-opens` [R:jvm §C6]; `sun.misc.Unsafe` memory access deprecated for removal (23) and warns on first use (24) [R:jvm §A].
- **Go deeper:** bytecode generation (ByteBuddy; the JDK Class-File API, JEP number to research); reflection configuration for AOT/native image (link 5.3).
- **Interview angle (senior):** "Why does `@Transactional` not work on a private method or a self-call?" "JDK proxy vs CGLIB proxy: when does Spring use which?"
- **Practice set:** quiz (8): retention, processor vs reflection, proxy limits ×2, self-invocation, final methods, add-opens, JEP 500; scenario: "After upgrading to 25, a library logs reflective-access warnings." Exercises: *Timing proxy*; *Mini DI container that wires `@Inject` fields*. Flashcards: retention, proxy types, self-invocation.
- **Sources:** R:jvm §A, §C6; R:spring-core (AOP proxies). NEW research: **yes**: `java.lang.reflect` and `Proxy` javadoc (SE 25); JLS §9.6 (annotation interfaces); `javax.annotation.processing.Processor` javadoc (JSR 269); JEP 416 (core reflection with method handles); Spring Framework reference, "Proxying Mechanisms" (AOP chapter).

### 2.6 Modules (JPMS) vs the classpath · S · ~25 min
- **Prereqs:** 1.1, 2.5
- **Objectives:** write a `module-info.java` with `requires`, `exports`, `opens` and `provides/uses`; predict whether code in one module can compile against, run with, or reflect into a package of another; explain unnamed and automatic modules; decide whether to modularise an application.
- **Key ideas (to research unless cited):**
  - A module declares its dependencies (`requires`, `requires transitive`) and what it exposes (`exports` for compile- and run-time access, `opens` for deep reflection).
  - Strong encapsulation: non-exported packages are inaccessible even if their types are `public`; JDK internals are strongly encapsulated since 17 [R:jvm §C6].
  - Everything on the class path lands in the unnamed module; plain JARs on the module path become automatic modules.
  - Split packages (one package in two modules) are not allowed.
  - `rt.jar`, `lib/ext` and the extension loader were removed in 9 (JEP 220) [R:jvm §B Java p53 F73].
  - `jdeps` finds dependencies; `jlink` builds a custom runtime image (link 9.3).
  - Java 25 module import declarations (`import module java.base;`) [R:jvm §C2].
- **Worked example:** module `com.shop.core` exports `com.shop.core.api`, keeps `com.shop.core.internal` private, and declares `opens com.shop.core.model to com.fasterxml.jackson.databind`. From `com.shop.web`: importing `com.shop.core.api.Order` compiles; importing `com.shop.core.internal.PriceCalc` is a compile error (package not visible); Jackson can reflect on `model` but not on `internal`.
- **Interactive:** **W8 TableViz "Accessibility matrix"**: toggles for `requires`, `exports`, `opens` (qualified or not), and module path vs class path. Rows are access attempts (compile-time import, run-time call, `setAccessible(true)`), each showing allowed/denied with the precomputed javac or run-time error text.
- **Common mistakes:** confusing `exports` with `opens`; teaching the extension class loader for modern Java [PDF Java p53 F73]; assuming you must modularise to use Java 9+.
- **Legacy callout:** class-path "JAR hell" and `lib/ext` → the module path, or the class path plus `jlink` when only runtime size matters.
- **Go deeper:** `ModuleLayer` for plugin systems; services with `ServiceLoader`; why most Spring Boot apps stay on the class path.
- **Interview angle (senior):** "Your library breaks under JPMS with 'module does not open package'. Who changes what?" "Would you modularise a Spring Boot microservice?"
- **Practice set:** quiz (7): exports vs opens, unnamed module, automatic modules, split packages, requires transitive, jdeps/jlink roles, module imports; scenario: "Upgrading from 8: tooling that reads `rt.jar` and `lib/ext` stops working." Exercises: *Write module-info for a 3-module app*; *Read a jdeps report*. Flashcards: directives, module kinds, encapsulation rules.
- **Sources:** PDF Java p53–55; R:jvm §B (p53), §C2, §C6. NEW research: **yes**: JEP 261 (Module System); JEP 200 (Modular JDK); JLS §7.7 (module declarations); "The State of the Module System" (Mark Reinhold, OpenJDK); `jdeps` and `jlink` man pages (SE 25).

### 2.7 I/O & NIO.2: streams vs readers, Files/Path, buffers & channels, memory-mapped files · C · ~30 min
- **Prereqs:** 1.8
- **Objectives:** choose between byte and character streams and always specify a charset; use `Files`/`Path` for common file tasks with correct resource handling; trace a `ByteBuffer`'s position, limit and capacity through put/flip/get/compact; explain when memory-mapped files and direct buffers help.
- **Key ideas (to research unless cited):**
  - `InputStream`/`OutputStream` move bytes; `Reader`/`Writer` move chars through a charset; wrap either in a buffer.
  - UTF-8 is the default charset since 18 (JEP 400, verify), but explicit charsets remain good practice.
  - `Path`/`Files` (NIO.2, Java 7): `readString`, `writeString`, `newBufferedReader`, `lines`, `walk`. `Files.lines`/`walk` hold open handles and must be closed with try-with-resources.
  - `ByteBuffer` has capacity, limit and position; `flip()` switches from writing to reading; `compact()` keeps unread bytes.
  - Channels (`FileChannel`) and memory-mapped files (`FileChannel.map`); direct buffers live outside the heap (link 5.1, direct memory) [PDF Java p23–25].
- **Worked example:** `ByteBuffer b = ByteBuffer.allocate(8); b.put((byte)'a').put((byte)'b').put((byte)'c');` → pos 3, lim 8. `b.flip()` → pos 0, lim 3. `b.get(); b.get();` → pos 2. `b.compact()` copies `'c'` to index 0 → pos 1, lim 8, ready to write.
- **Interactive:** **W1 Stepper "ByteBuffer cursors"**: 8 cells with arrows for position, limit and capacity; steps for put ×3, flip, get ×2, compact and clear. Captions explain each cursor move and the classic "forgot to flip, read nothing" bug.
- **Common mistakes:** reading text with `FileReader` and no charset; not closing `Files.lines`; hard-coded absolute user paths (the PDF's example contains a personal Windows path; replace it with a generic one) [PDF Java p48; Java.md §4f].
- **Legacy callout:** `java.io.File` + manual streams → `Path`/`Files`; `Paths.get` → `Path.of` (11, verify).
- **Go deeper:** `WatchService`; zero-copy `transferTo`; asynchronous channels; blocking file I/O on virtual threads (link 6.9, verify pinning rules).
- **Interview angle:** "How would you process a 20 GB log file in Java without running out of memory?"
- **Practice set:** quiz (8): bytes vs chars, default charset, flip semantics, compact, closing `Files.lines`, direct buffers, memory-mapped use case, `Files.walk`; scenario: "A batch job leaks file handles and fails after a few hours." Exercises: *Count words in a large file with `Files.lines`*; *Trace the ByteBuffer*. Flashcards: stream families, buffer cursors, NIO.2 helpers.
- **Sources:** PDF Java p23–25, p48. NEW research: **yes**: `java.nio.file.Files` and `Path` javadoc (SE 25); `java.nio.ByteBuffer`/`Buffer` javadoc; `FileChannel` javadoc (`map`, `transferTo`); JEP 400 (UTF-8 by default); Oracle Java Tutorial "Basic I/O" (NIO.2 sections).

---

## M3 Collections internals

### 3.1 Collections framework map, Big-O cheat table, SequencedCollection · C · ~20 min
- **Prereqs:** 2.1
- **Objectives:** place each common implementation in the interface hierarchy, including the Java 21 sequenced interfaces; quote expected vs worst-case costs correctly; choose a collection from requirements (order, duplicates, keys, nulls, thread safety).
- **Key ideas:**
  - `Iterable → Collection → List | Set | Queue/Deque`; `Map` is a separate hierarchy; TreeSet/TreeMap implement `NavigableSet`/`NavigableMap` [R:coll B32].
  - Since 21 (JEP 431), `SequencedCollection`/`SequencedSet`/`SequencedMap` sit above List, Deque, LinkedHashSet, SortedSet, LinkedHashMap and SortedMap, adding `getFirst/getLast/addFirst/addLast/removeFirst/removeLast/reversed()`. `reversed()` returns a view [R:coll §C8; R:jvm §C2].
  - Big-O (expected unless noted): ArrayList `get` O(1), append amortised O(1); LinkedList `get(i)` O(n); HashMap O(1) expected, iteration ∝ capacity + size; TreeMap guaranteed O(log n); PriorityQueue offer/poll O(log n), `contains` O(n) [R:coll §C1].
  - Nulls: ArrayDeque, PriorityQueue and ConcurrentHashMap forbid them; TreeMap with natural ordering rejects a null key [R:coll §C1].
  - Legacy classes (Vector, Stack, Hashtable, Dictionary, Properties, Enumeration) predate 1.2, were retrofitted, and are still part of `java.util` [R:jvm §B Java p8 F16].
- **Worked example:** before 21, getting the last element needed `list.get(list.size()-1)`, `deque.getLast()`, `sortedSet.last()`, or a full iteration for LinkedHashSet. Now `getLast()` works on all four. On a LinkedHashMap: `put("a",1); put("b",2); putFirst("b",3)` → order `b=3, a=1` [R:coll §C8].
- **Interactive:** **W8 TableViz "Big-O & properties"**: a sortable, filterable table (class, backing, lookup, add, middle insert, contains, order, nulls, thread-safe); hovering a cell shows best/average/worst case and the source. Secondary **W7 DecisionTree "Which collection?"**: key-value? sorted? insertion order? duplicates? concurrent? → recommendation with trade-offs.
- **Common mistakes:** quoting HashMap O(1) without "expected"; assuming PriorityQueue iterates in priority order; choosing LinkedList "for inserts" when finding the position is O(n) [R:coll §C1]; "legacy classes are not part of the core API" [PDF Java p8 F16].
- **Legacy callout:** hierarchy diagrams with only SortedSet/SortedMap [PDF DS p1–3 Q-O1] → sequenced interfaces (21).
- **Go deeper:** per-element memory (node objects vs array slots); cache-locality claims (HYPO: measure, don't assert) [R:coll §C1, E10].
- **Interview angle:** "Which collection would you use for X, and why?", asked as a rapid series of requirements.
- **Practice set:** quiz (8): hierarchy placement ×2, sequenced methods, reversed view, Big-O ×2, nulls, legacy status; scenario: "Store recently viewed products, newest first, no duplicates." Exercise: *Pick the collection* (5 requirement cards). Flashcards: Big-O rows, sequenced methods, null rules.
- **Sources:** PDF DS p1–3; Java p8; R:coll §C1, §C8, B32; R:jvm §B (p8), §C2. NEW research: no.

### 3.2 Lists & deques: ArrayList vs LinkedList vs ArrayDeque, growth & capacity · C · ~25 min
- **Prereqs:** 3.1
- **Objectives:** compute ArrayList and Vector capacity sequences and copy counts; explain amortised O(1) append; trace ArrayDeque's circular buffer; choose ArrayDeque over Stack and LinkedList; avoid the `remove(int)` vs `remove(Object)` trap.
- **Key ideas:**
  - ArrayList: the no-arg constructor holds a shared empty array; the first add allocates 10; growth is `old + (old >> 1)` ≈ 1.5x; soft cap `Integer.MAX_VALUE − 8` [R:coll A3, A4, §C2].
  - Vector: allocates 10 eagerly; doubles unless `capacityIncrement > 0`; each method is synchronized, but compound actions are still unsafe [R:coll A5, §C2].
  - 1.5x leaves at most ~33% slack (vs 50% for 2x) at the cost of more frequent copies; both give amortised O(1) appends [R:coll §C2].
  - LinkedList is doubly linked; `get(i)` walks from the closer end [R:coll §C1].
  - ArrayDeque: circular array, no nulls, no power-of-two rule since 9. The no-arg constructor allocates 17 slots to hold 16; it grows by old+2 below 64, else by 50% [R:coll A6, §C3].
  - `Stack` extends Vector, and its javadoc says to use a `Deque` instead [R:coll A22].
- **Worked example:** add 50 items to `new ArrayList<>()`: capacity 0 → 10 → 15 → 22 → 33 → 49 → 73. Copies happen at adds 11, 16, 23, 34 and 50 and move 10 + 15 + 22 + 33 + 49 = 129 elements (≈ 2.6 per add). Vector: 10 → 20 → 40 → 80. ArrayDeque: in a 17-slot array with head at 15, `addLast` ×4 fills slots 15, 16, 0, 1. For `List<Integer> l = [1,2,3]`, `l.remove(1)` → `[1,3]`, but `l.remove(Integer.valueOf(1))` → `[2,3]`.
- **Interactive:** **W3 "ArrayList growth" simulator**: add/remove buttons, size vs capacity bars, a copy counter and the running average cost. Mode toggle **ArrayList 1.5x / Vector 2x / PDF bug**; the bug mode discards `Arrays.copyOf`'s result and throws AIOOBE on the 11th add. A second panel shows the ArrayDeque ring with head and tail wrapping, and a grow step that unrolls the ring into a larger array.
- **Common mistakes:**
  - Growth factors swapped (custom ArrayList 2x, VectorDemo 1.5x), contradicting the PDF's own p1 [PDF DS p4, p10 Q-F3; R:coll B13/B14].
  - `Arrays.copyOf(array, newCapacity);` with the result discarded [PDF DS p4, p10 Q-F1/Q-F2; R:coll B15].
  - Not nulling the freed slot after a remove (memory loitering) [PDF DS p10–11 Q-F20]; looping to `array.length` instead of `size` [Q-F21].
  - "ArrayDeque capacity is always a power of two" [PDF DS p2 Q-F5; R:coll B6].
- **Legacy callout:** Vector/Stack → ArrayList (plus `Collections.synchronizedList`/`CopyOnWriteArrayList` when shared) and `Deque<E> stack = new ArrayDeque<>()` [R:coll B33]. JDK 8's power-of-two ArrayDeque → modular indexing from JDK 9 [R:coll A7].
- **Go deeper:** pre-sizing and `trimToSize()`; `modCount` (link 3.5); why ArrayDeque usually beats LinkedList (no per-node allocation; HYPO: measure).
- **Interview angle:** "How does ArrayList grow, and why is append amortised O(1)?" "When, if ever, is LinkedList the right choice?"
- **Practice set:** quiz (9): default capacity, lazy allocation, growth sequence, Vector growth, amortised cost, ArrayDeque nulls and capacity, Stack advice, the remove overload; scenario: "A loader appends 1 M rows and GC logs show large array copies." Exercises: *Fix CustomArrayList* (DS p3–5); *Compute copies for n = 100*. Flashcards: growth rules, Big-O per list type, deque methods.
- **Sources:** PDF DS p1–5, p9–13; R:coll A3–A7, A22, B1–B6, B13–B15, B33, §C1–C3. NEW research: no.

### 3.3 HashMap & HashSet internals: hashing, buckets, resize, treeify (8/6/64) · C · ~40 min
- **Prereqs:** 1.4, 3.1
- **Objectives:** compute a key's bucket index from its hashCode; predict when a resize happens and where entries move; state the exact treeify and untreeify conditions; size a map for n entries; explain why a HashSet is a HashMap.
- **Key ideas:**
  - `hash = h ^ (h >>> 16)` (null → 0); index `(n − 1) & hash`; capacity is always a power of two [R:coll A10, §C5].
  - The table is allocated lazily on the first `put` (16 buckets, threshold 12). When `++size > threshold` it doubles, and each bin splits by `(hash & oldCap)` into lo (stays at j) and hi (moves to j + oldCap), preserving order [R:coll A11, §C5].
  - A bin treeifies when it already holds 8 nodes, receives another, **and** the table has at least 64 buckets; below 64 the table resizes instead. A tree bin untreeifies at ≤ 6 nodes during a resize split [R:coll A9, D7].
  - Tree bins give O(log n) mainly when the colliding keys are Comparable; otherwise tie-breaking can degrade lookups [R:coll D14, E4].
  - With random hashes, bin sizes follow Poisson(≈0.5), so P(size 8) ≈ 0.00000006 [R:coll §C5].
  - `HashMap.newHashMap(n)` (19) sizes the table for `ceil(n / 0.75)` [R:coll A12].
  - A HashSet is a HashMap with a dummy `PRESENT` value; neither guarantees iteration order [R:coll B7, B48].
- **Worked example:** (1) Integer keys 65536, 131072 and 196608 all hit bucket 0 of 16 without spreading; with spreading they land in buckets 1, 2 and 3. (2) The 13th insert resizes 16 → 32: hash 17 (`17 & 16 ≠ 0`) moves to bucket 17, hash 33 (`33 & 16 = 0`) stays in bucket 1. (3) `"Aa"` and `"BB"` both hash to 2112, and concatenating blocks gives 8, then 16, colliding keys; the table resizes 16 → 32 → 64 before the bin treeifies. (4) `new HashMap<>(64)` resizes at entry 49, while `HashMap.newHashMap(64)` → capacity 128 and no resize [R:coll §C5].
- **Interactive:** **W3 "HashMap" simulator** (the template lesson in DESIGN §6). Key input or presets (ints, strings, an `Aa/BB` collision generator); the `hashCode → spread → mask → bucket` pipeline shown in binary; a bucket array with chains and a tree badge; a threshold line; a resize animation with the lo/hi split; an event log (e.g. "resize instead of treeify: table < 64"). Toggles: spreading on/off and a "PDF custom map" mode (`Math.abs(h) % N`, K = 2.0, `==` lookups). Secondary **W6** cards cover the PDF custom-map bugs.
- **Common mistakes:**
  - "Hashing techniques are SHA1, SHA256" [PDF DS p15 Q-F7; R:coll B17].
  - "HashMap is basically an array of LinkedList" [PDF DS p15 Q-F8; R:coll B18]; "a bucket with more than 8 entries becomes a tree" (missing the 64 rule) [R:coll D7].
  - `Math.abs(key.hashCode()) % N` (negative index for `MIN_VALUE`, NPE on null) [PDF DS p15 Q-F13; R:coll B22]; `==` key lookup [Q-F11]; `rehashing()` never updates N or resets n [PDF DS p16 Q-F12].
  - Relying on iteration order: removing duplicates via a HashSet turns `{20,3,3,17,1}` into `[17, 1, 3, 20, 0]` [PDF Code p24–25 B14; R:coll B49].
- **Legacy callout:** Java 7 HashMap (no tree bins, alternative String hashing from 7u6, the resize loop under races) → JDK 8+ (JEP 180) [R:coll A13]. Under-sized `new HashMap<>(n)` → `HashMap.newHashMap(n)` [R:coll A12].
- **Go deeper:** why a power-of-two table plus spreading instead of a prime modulus; hash-flooding attacks; ConcurrentHashMap bins (CAS plus per-bin `synchronized`) and why it forbids null [R:coll A21, §C5] (link 6.6).
- **Interview angle:** "Walk me through `put()` step by step." "Why 0.75, 8, 6 and 64?" Senior: "How could an attacker degrade your HashMap, and what limits the damage?"
- **Practice set:** quiz (10): spread formula, index calculation, first resize point, lo/hi split, treeify conditions, untreeify, Comparable keys, newHashMap sizing, HashSet backing, iteration order; scenario: "A map of 1 M user IDs shows long start-up pauses from repeated resizes." Exercises: *Compute buckets by hand* (5 keys); *Fix the PDF HashMapCustom*; *Generate colliding strings*. Flashcards: constants, formulas, resize rules.
- **Sources:** PDF DS p2, p13–18; Code p24–25, p29–35; R:coll A9–A13, A21, B7, B10, B16–B23, B35, B48–B49, §C5, D7, D14, E4. NEW research: no.

### 3.4 Ordered & special maps: LinkedHashMap (LRU), TreeMap, EnumMap, WeakHashMap, IdentityHashMap · C · ~25 min
- **Prereqs:** 3.3
- **Objectives:** implement an LRU cache with LinkedHashMap; answer range queries with NavigableMap; choose EnumMap, IdentityHashMap or WeakHashMap for their niches and explain their contract quirks; explain why WeakHashMap is rarely a good cache.
- **Key ideas:**
  - LinkedHashMap keeps a doubly linked list through its entries (`head` is eldest, `tail` youngest). With `accessOrder=true`, an accessed entry moves to the tail. Accesses are put, putIfAbsent, get, getOrDefault, compute*, merge and replace (only when it replaces); `removeEldestEntry` runs after inserts [R:coll §C5].
  - TreeMap is a red-black tree with guaranteed O(log n) operations. Natural ordering rejects null keys, the ordering must be consistent with equals, and `putFirst/putLast` throw UOE [R:coll §C6].
  - EnumMap is an array indexed by ordinal: declaration order, no null keys, and iterators that never throw CME [R:coll §C7].
  - IdentityHashMap compares keys with `==` and deliberately breaks the Map contract. It uses linear probing on `System.identityHashCode`; use it for object-graph copies and visited sets [R:coll §C7].
  - WeakHashMap holds keys weakly but values strongly, so a value that refers to its key blocks collection; `size()` can shrink over time [R:coll §C7].
- **Worked example:** an LRU cache with capacity 3: `new LinkedHashMap<>(16, 0.75f, true)` with `removeEldestEntry` returning `size() > 3`. put A, B, C → `[A, B, C]`; get A → `[B, C, A]`; put D evicts B → `[C, A, D]`. A TreeMap with keys {10, 20, 30, 40}: `floorKey(25)` = 20, `ceilingKey(25)` = 30, `headMap(30)` = {10, 20}, `tailMap(30)` = {30, 40} (the inclusive defaults still need checking against the javadoc [R:coll §C6]).
- **Interactive:** **W3 "LRU cache" simulator** (listed in DESIGN): a linked list of entries with head/tail markers and a capacity slider; put/get/putFirst buttons; an access moves the node; an overflow highlights the evicted eldest entry. A "WeakHashMap" tab lets the learner drop a key's strong reference and press "Run GC": the entry vanishes, or stays if the value references the key.
- **Common mistakes:**
  - A TreeSet comparator that compares only salary silently drops "duplicates" [R:coll §C6].
  - Expecting `get` to reorder a default (insertion-order) LinkedHashMap; expecting `putFirst` to count as an access [R:coll §C5].
  - Using WeakHashMap with String-literal keys as a cache (interned strings are never collected) [R:coll §C7].
  - "Swap HashMap for LinkedHashMap and you get LinkedHashMap" (you get a LinkedHashSet) [PDF DS p15; R:coll B34].
- **Legacy callout:** `Hashtable` → HashMap/ConcurrentHashMap; hand-rolled LRU lists → LinkedHashMap or a caching library (link 19.x).
- **Go deeper:** ConcurrentSkipListMap as the concurrent sorted map [R:coll §C6]; bounded caches with Caffeine-style eviction policies (to research for M19); `subMap` for time-window queries.
- **Interview angle:** "Implement an LRU cache in 10 lines." Senior: "Make it thread-safe and explain the trade-off between `Collections.synchronizedMap` and a dedicated cache."
- **Practice set:** quiz (8): accessOrder effects, removeEldestEntry timing, navigable queries ×2, TreeMap null key, EnumMap order, IdentityHashMap equality, the WeakHashMap value trap; scenario: "A rate limiter keeps last-seen timestamps per client in a TreeMap. Find clients idle for more than 5 minutes." Exercises: *LRU cache*; *Time-window counts with `subMap`*. Flashcards: map types and their quirks.
- **Sources:** PDF DS p2–3, p15; R:coll B11, B12, B34, §C5–C7. NEW research: no.

### 3.5 Iteration semantics: fail-fast vs weakly consistent vs snapshot; unmodifiable vs immutable collections · C · ~20 min
- **Prereqs:** 3.2, 3.3
- **Objectives:** predict when a `ConcurrentModificationException` is thrown and fix it with `Iterator.remove` or `removeIf`; distinguish the three official iterator guarantees; distinguish unmodifiable views from unmodifiable copies; predict what `List.of` and `Set.of` reject.
- **Key ideas:**
  - `java.util` iterators are fail-fast on a best-effort basis (modCount vs expectedModCount); a CME should only be used to detect bugs [R:coll §C9].
  - `java.util.concurrent` iterators are weakly consistent: they never throw CME, see each element present at construction exactly once, and may reflect later changes [R:coll §C9].
  - CopyOnWriteArrayList iterators are snapshots: no CME and no `remove` [R:coll §C9].
  - "Fail-safe" is blog slang, not a javadoc term [R:coll D1], and iterator behaviour is not thread safety [PDF Java p64 F80].
  - `Collections.unmodifiableList` is a read-through view; `List.copyOf` is an unmodifiable copy [R:coll §C8; E11].
  - `List.of`/`Set.of`/`Map.of` reject nulls (NPE) and throw UOE on mutators; `Set.of` rejects duplicates (IAE) and has an unspecified order [R:coll A15].
- **Worked example:** `List<String> l = new ArrayList<>(List.of("a", "", "b", "c")); for (String s : l) if (s.isEmpty()) l.remove(s);` The removal at index 1 bumps modCount, so the next `next()` throws CME. Fix: `l.removeIf(String::isEmpty)` → `[a, b, c]`. Views vs copies: with `base = [a]`, `view = unmodifiableList(base)` and `copy = List.copyOf(base)`, after `base.add("b")` the view has size 2 and the copy size 1.
- **Interactive:** **W1 Stepper "modCount watch"**: list cells with an iterator cursor and two counters (`modCount`, `expectedModCount`). It steps through the loop above to the CME, then through the `Iterator.remove()` version (the counters stay in sync), then a CopyOnWriteArrayList version (the iterator stays bound to the old array). Secondary **W6** cards: `List.of(...).add`, `Set.of("a","a")`, `List.of(null)`, `Arrays.asList(...).add` (fixed-size; verify).
- **Common mistakes:**
  - A fail-fast vs fail-safe table that labels iterators "thread-safe / not thread-safe" [PDF Java p64 F80].
  - `Collections.unmodifiableList(List.copyOf(x))`, which is redundant [PDF Java p5 F11].
  - Assuming a CME guarantees that concurrent modification is detected (it is best-effort, and races may not throw) [R:coll §C9].
- **Legacy callout:** Vector's `Enumeration` (not fail-fast) → `Iterator` [R:coll §C2]; `Collections.unmodifiable*` wrappers used as defensive copies → `List.copyOf` (10).
- **Go deeper:** the quirk where removing the second-to-last element throws no CME (HYPO: verify by running) [R:coll §C9]; value-based collections and identity [R:coll A15].
- **Interview angle:** "Fail-fast vs fail-safe?" (a good answer uses the javadoc terms). "Is an unmodifiable list immutable?"
- **Practice set:** quiz (8): CME trigger, removeIf, weakly consistent guarantees, snapshot iterators, view vs copy, `List.of` nulls, `Set.of` duplicates, best-effort CME; scenario: "A scheduled job iterates a shared ArrayList while requests add to it." Exercises: *Fix three CME loops*; *Return a safe read-only list from a getter*. Flashcards: iterator guarantees, unmodifiable vs immutable, factory restrictions.
- **Sources:** PDF Java p5, p62–64; R:coll A15, D1, E11, §C2, §C8, §C9. NEW research: no.

---

## Summary

**Widget use (primary · secondary)**

| Widget | Lessons |
|---|---|
| W1 Stepper | 1.1, 1.2, 1.5, 1.7, 1.8, 2.3, 2.4, 2.5, 2.7, 3.5 |
| W3 Simulators | 1.4 (HashMap, mutable-key preset), 1.11 (serialization lab), 3.2 (ArrayList growth + ArrayDeque ring), 3.3 (HashMap), 3.4 (LRU + WeakHashMap) |
| W5 Calculator | 1.10 |
| W6 CodeCompare | 1.3, 1.6, 1.9 · secondary in 1.2, 1.4, 1.5, 1.8, 2.4, 2.5, 3.3, 3.5 |
| W7 DecisionTree | 2.2 · secondary in 1.3, 3.1 |
| W8 TableViz | 2.1, 2.6, 3.1 · secondary in 1.1, 1.9, 2.3 |

M1–M3 need neither W2 nor W4.

**Time:** M1 290 min, M2 210 min, M3 130 min, 630 min in total (about 10.5 h).

**NEW research before Phase 4 writing:** 1.8 (the exception-design part), 1.10 (all of it), 2.4 (the parallel-stream and Optional rules), 2.5, 2.6 and 2.7. Each lesson lists its primary sources.

**Open questions**
1. The PDF leaves out the Employee dataset for 2.3. Do we author a 17-row dataset that reproduces the PDF's outputs, or write new queries against a fresh dataset?
2. The 1.11 serialization lab will only show outcomes confirmed by the Serialization Specification. Should we fetch the spec in Phase 4, or narrow the lab to the UID and transient cases?
3. Several small items are marked "(verify)" because they fall outside the Phase 2 evidence. They need a run on a local JDK 25 before publishing (the machine has only JDK 17): DST arithmetic, the CME quirk, `Arrays.asList` behaviour, the proxy class name and the StringBuffer growth formula. The *Effective Java* item numbers also need checking against the book.
