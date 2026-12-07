# Phase 2: Java language, modern Java and JVM internals

Cluster: core language, strings, exceptions, serialization, OOP, generics, lambdas/streams/Optional, JVM memory/GC/JIT/class loaders/flags, Java 17+ features. Concurrency (threads, JMM, executors, virtual threads, CHM) belongs to another agent, so it is out of scope here except for the `Thread` API removals the brief asked about.

Input: `phase1/Java.md` (issue IDs F*, O*) and `phase1/INVENTORY.md`.
Retrieval: sources fetched before the usage-limit stop are dated 2026-12-02. Sources fetched after the restart are dated 2026-12-03 (marked in F).
Tags: FACT = stated by a cited source. OBS = I observed it myself (local JDK run or page content). ASSUME / HYPO = inference. REC = recommendation for the page.

**Local verification (OBS).** The machine has only Oracle JDK 17.0.18 (`java -version`: 17.0.18+8-LTS-264). I compiled and ran small tests in the scratchpad (not in the project):
- `List<? extends Number>.add(1)`, `List<?>.add(1)` and `List<?>.add("two")` give 3 compile errors. `List<?>.add(null)` and `List<? super Integer>.add(1)` compile.
- `"halo" == new String("halo")` is false. `"halo" == "ha"+"lo"` is true (constant folding). With `final String h="ha"`, `h+"lo"` is also true. With a non-final `v="ha"`, `v+"lo"` is false, and its `.intern()` is true.
- `Integer 127 == 127` is true and `128 == 128` is false (the default box cache).
- `null instanceof Object` is false.
- `strictfp` on JDK 17 compiles with the lint warning "[strictfp] as of release 17, all floating-point expressions are evaluated strictly and 'strictfp' is not required".
- A pattern `switch` with a `when` guard fails on 17: "patterns in switch statements are a preview feature".
- A text block with an indented closing `"""` strips the incidental indentation at compile time (the first line prints as `[{]`).
- JVM flags on 17: `-XX:PermSize`, `-XX:MaxPermSize`, `-XX:+UseConcMarkSweepGC`, `-XX:+PrintGCDateStamps`, `-XX:+PrintHeapAtGC`, `-XX:+PrintTenuringDistribution`, `-XX:+UseParNewGC` and `-XX:+ZGenerational` all give **"Unrecognized VM option" and the JVM does not start**. `-XX:+PrintGCDetails` and `-Xloggc:` give only a deprecation warning and are remapped to `-Xlog`. `-XX:+UseShenandoahGC` gives "Option -XX:+UseShenandoahGC not supported", because Oracle's builds leave Shenandoah out.

---

## A. Time-sensitive facts

| Fact | Current value (as of 2026-12-03) | Source # | Retrieved |
|---|---|---|---|
| Latest GA feature release | **JDK 27**, GA 15 Sep 2026 (non-LTS) | [1] | 2026-12-02 |
| Previous feature release | JDK 26, GA 17 Mar 2026 (non-LTS) | [2] | 2026-12-02 |
| Current LTS | **Java 25** (GA 16 Sep 2025). Earlier LTS: 21 (GA 19 Sep 2023), 17 (GA 14 Sep 2021), 11, 8 | [4][7][6][5] | 2026-12-02 |
| Next release | JDK 28: Rampdown Phase One 2026-12-03, RC 2027-02-04, **GA planned 2027-03-09** | [3] | 2026-12-02 |
| Next LTS | Oracle plans **Java 29, Sep 2027**. The LTS cadence is every two years. Oracle says the designation is "subject to change" | [4] | 2026-12-02 |
| Oracle Premier support end | 17: Sep 2026 (Extended to Sep 2029). 21: Sep 2028 (Ext. Sep 2031). 25: Sep 2030 (Ext. Sep 2033). 26 ended Sep 2026. 27 ends Mar 2027 | [4] | 2026-12-02 |
| Oracle JDK licensing | JDK 25 is free for all users under the No-Fee Terms (NFTC). Updates released after Sep 2028 are planned to move to the OTN licence. Oracle JDK 21 updates from 20 Oct 2026 are OTN-licensed (no longer free for production) | [4] | 2026-12-02 |
| JDK 26 JEPs | 500 Prepare to Make Final Mean Final; 504 Remove Applet API; 516 AOT Object Caching with Any GC; 517 HTTP/3 for HttpClient; 522 G1 throughput; 524 PEM (2nd preview); 525 Structured Concurrency (6th preview); 526 Lazy Constants (2nd preview); 529 Vector API (11th incubator); 530 Primitive types in patterns (4th preview) | [2] | 2026-12-02 |
| JDK 27 JEPs | **523 G1 default in all environments**; 527 PQ hybrid key exchange TLS 1.3; 531 Lazy Constants (3rd preview); 532 Primitive patterns (5th preview); 533 Structured Concurrency (7th preview); **534 Compact Object Headers by Default**; 536 JFR in-process redaction; 537 Vector API (12th incubator); 538 PEM (3rd preview) | [1] | 2026-12-02 |
| JDK 28 JEPs targeted so far | 401 Value Objects (Preview); 535 Shenandoah generational mode by default; 539 Strict field initialization in JVM (Preview); 540 Simple JSON API (Incubator); 541 Deprecate macOS/x64 port; 542 PEM (final); 543 Structured Concurrency (final); 544 AOT Code Compilation; 545/546 ZGC startup/adaptive heap sizing; 547 Lazy Constants (4th preview). **Not final until GA** | [3] | 2026-12-02 |
| Default GC | G1 on "server-class" machines (≥2 CPUs and ≥1792 MB) and Serial otherwise, up to JDK 26. **From JDK 27: G1 always** | [80][34] | 2026-12-02 |
| ZGC modes | Generational since JDK 21, the default since 23. The non-generational mode was **removed in JDK 24**, and `-XX:+ZGenerational` is gone | [48][49][50] | 2026-12-02 |
| Shenandoah modes | Generational mode is experimental in 24 and a product feature in **25**. It is planned as the **default in 28**, with non-generational deprecated | [53][54][55] | 2026-12-02 |
| Shenandoah availability | Not built into Oracle JDK or Oracle's OpenJDK builds. Present in most other vendors' builds (Red Hat, Temurin, Corretto, etc.) | [112], OBS | 2026-12-03 |
| CMS | Deprecated JDK 9 (JEP 291), **removed JDK 14** (JEP 363) | [35][36] | 2026-12-02 |
| PermGen | Removed in JDK 8 (JEP 122), replaced by Metaspace in native memory | [32] | 2026-12-02 |
| Compact object headers | Experimental 24 (JEP 450), product (opt-in) 25 (JEP 519), **default in 27** (JEP 534). Headers shrink from 96 to 64 bits | [68][69][103] | 2026-12-02 |
| Graal JIT | Removed from OpenJDK in 17 (JEP 410). The experimental Graal JIT shipped in Oracle JDK was removed in Oracle JDK 25 (Oracle says 24 was the last to include it). JVMCI remains | [61][103][113] | 2026-12-02 |
| Project Leyden (AOT cache) | 24: AOT class loading & linking (JEP 483). 25: command-line ergonomics (`-XX:AOTCacheOutput`) and method profiling (514/515). 26: works with any GC (516). 28: AOT code compilation targeted (544) | [63]-[67] | 2026-12-02 |
| Finalization | Deprecated for removal in 18 (JEP 421). Still **enabled by default**; `--finalization=disabled` turns it off. JDK 26 removed finalization from `javax.imageio.stream` | [27][104] | 2026-12-02 |
| Security Manager | Deprecated for removal 17 (JEP 411). **Permanently disabled in 24** (JEP 486) | [28][29] | 2026-12-02 |
| `Thread.stop()` | Deprecated 1.2. For removal 18. Throws UOE in 20. **Removed in 26** | [101][104][106] | 2026-12-02 |
| `Thread.suspend/resume` | Throw UOE in 20, **removed in 23** | [101][102] | 2026-12-02 |
| `Thread.getId()` | Deprecated since 19. Use `threadId()` | [84] | 2026-12-03 |
| Wrapper constructors (`new Integer(…)`, `new Double(…)`) | Deprecated since 9. Marked for removal 16–24 (JEP 390). **From JDK 25 plain-deprecated, no longer for removal** (JDK-8354335) | [30][85][105] | 2026-12-03 |
| Final-field mutation via reflection | Warns at run time from JDK 26 (JEP 500). `--enable-final-field-mutation` allows it | [31] | 2026-12-02 |
| `sun.misc.Unsafe` memory access | Deprecated for removal 23 (JEP 471), warns on first use 24 (JEP 498) | [75][76] | 2026-12-02 |
| Separate JRE download | Oracle stopped offering a JRE in JDK 11 (use `jlink`). Some vendors still ship JRE builds | [97] | 2026-12-03 |

---

## B. PDF claim verification

Verdict counts are at the end of the table. Rows marked † were flagged "verify in Phase 2" in Java.md.

| PDF file:page | PDF says (short) | Sources say | Verdict | Trusted source & why |
|---|---|---|---|---|
| Java p1 (O1)† | `finalize()` is a cleanup hook | Deprecated since 9 and **deprecated for removal since 18**. Use try-with-resources and `Cleaner`. Finalization is still on by default and can be disabled with `--finalization=disabled` | outdated | JEP 421 [27] (normative OpenJDK decision) |
| Java p1 (F1) | `finally` "handles" uncaught errors | `finally` runs, then the exception keeps propagating. It does not handle it (JLS 14.20.2) | wrong | JLS [91] |
| Java p1 (F2) | `System.gc()` makes the VM "diligently recycle all discarded objects" | The javadoc says "best effort" with explicit **no guarantee** about amount or timing | partly | `System.gc` javadoc [86] |
| Java p2 (F3) | "VirtualMemoryError" | No such class. It is `VirtualMachineError` (the parent of OOME and SOE) | wrong | API javadoc / JLS 11 [90] |
| Java p2 (F4) | Runtime exceptions must be caught | Unchecked = `RuntimeException`, `Error` and their subclasses. No catch or `throws` is required | wrong | JLS 11.1.1 [90] |
| Java p3 (F5/F6) | Unchecked exceptions are not propagated; only checked use `throws` to propagate | Every exception propagates the same way at run time. `throws` is a compile-time requirement for checked exceptions only | wrong | JLS 11 [90] |
| Java p4 (O2)† | `javac → bytecode → JRE [interpreter + JIT]` | No Oracle JRE since 11 (`jlink` instead). HotSpot uses tiered compilation, levels 0–4 (interpreter, three C1 levels, C2). Graal JIT is gone from OpenJDK/Oracle JDK. AOT cache (Leyden) since 24 | outdated | JDK 11 release notes [97]; HotSpot source [108]; JEP 410 [61]; JEP 483 [63] |
| Java p4 (F10) | The JVM interns literals by calling `String.intern()` | JLS: literals are interned "as if by execution of the method String.intern". The effect is the same, but the mechanism is constant-pool resolution, not a call | partly | JLS 3.10.5 [88] |
| Java p4–7 | String immutability reasons: security, thread-safety, class loading, pool, hash caching | Consistent with the `String` javadoc ("Strings are constant") and *Effective Java* Item 17. Note that `final` alone doesn't make the class immutable; the private final fields do | correct | String javadoc [82]; EJ [115] |
| Java p6 (F13) | char[], `new String`, literal "are all the same" | Same content, different identity. `"halo" == new String("halo")` is false (OBS) | wrong | Local run (OBS) + JLS 3.10.5 [88] |
| Java p8 (F15) | String uses the pool; StringBuffer uses the heap | Interned strings have lived in the main heap since JDK 7. All String objects are heap objects | outdated | JDK 7 release notes [95] |
| Java p9–10 (F17/F18) | A static nested class "is not a member" and is one of 4 inner-class kinds | A static nested class is a static member. JLS: an inner class is a nested class that is not explicitly or implicitly static | wrong | JLS 8.1.3 [89] |
| Java p10 (O3)† | `main` must be `public static void main(String[])` | Since Java 25 (JEP 512) an instance `void main()` is allowed, and compact source files may omit the class declaration. The launcher picks `static main(String[])` first, then other forms | outdated | JEP 512 [23] |
| Java p14 (O4)† | `suspend/resume/stop/destroy` listed as normal API | `destroy()` and `stop(Throwable)` removed in 11 (search summary). `suspend/resume` throw UOE in 20 and were removed in 23. `stop()` throws UOE in 20 and was **removed in 26** | outdated | Oracle release notes 20/23/26 [101][102][104]; JDK-8368226 [106] |
| Java p14 (O5)† | `getId()` | Deprecated since 19, because the method is not final and can be overridden. Use `threadId()` | outdated | Thread javadoc [84] |
| Java p20–22 (O23)† | Serialization with no security caveats | Oracle: "Deserialization of untrusted data is inherently dangerous and should be avoided." Use filters (JEP 290, 9 + backports; JEP 415 factory, 17). Records deserialize through their canonical constructor | outdated | Secure Coding Guidelines [94]; JEPs 290/415/395 [73][74][11] |
| Java p20–21 | Missing `serialVersionUID` → `InvalidClassException` after a class change | Correct. Without an explicit UID, a computed one changes with most class edits | correct | Serialization spec (not fetched, see E); consistent with EJ Item 87 [115] |
| Java p22 (O6)† | CMS "deprecated and removed in recent versions" | Deprecated 9, removed 14 | correct (add versions) | JEPs 291/363 [35][36] |
| Java p23 (F32) | G1 uses regions "instead of" young/old generations | Oracle: G1 "is a generational, incremental, parallel, mostly concurrent…" collector. Eden, survivor, old and humongous are region roles | wrong | GC Tuning Guide G1 chapter [116] |
| Java p23 (O7)† | ZGC pauses "below a few milliseconds" | The original goal was ≤10 ms (JDK 11). The sub-millisecond target came with concurrent stack processing in 16. Generational since 21; the non-generational mode was removed in 24 | outdated | JEPs 333/376/439/490 [42][47][48][50] |
| Java p23 (O8)† | Shenandoah "uses Brooks pointers" | JDK 13 switched to load-reference barriers and dropped the extra forwarding word (the forwarding pointer now lives in the mark word). Generational mode is a product feature in 25 | outdated | Red Hat (Shenandoah project lead) [110][111]; JEP 521 [54] |
| Java p23–25 | Heap (Eden/S0/S1/Old), Metaspace, Code Cache, direct memory | Correct overall. Metaspace (native) replaced PermGen in 8. The code cache is segmented since 9 (JEP 197) | correct | JEP 122 [32]; JEP 197 [62] |
| Java p44 (F62) | `Function<R, T>` | `Function<T,R>`: T is the input, R is the result | wrong | Function javadoc [117] |
| Java p43 (F61) | Supplier "R get()" | `Supplier<T>` has `T get()` | wrong | Supplier javadoc [118] |
| Java p48 (F68) | Method references have 3 kinds | 4 kinds: static, bound instance, unbound instance of an arbitrary object, constructor | wrong | Java Tutorial method references [119] |
| Java p49 (F70) | "Java 8 Generics" | Generics arrived in Java 5 (2004) | wrong | General knowledge; JLS 3rd ed. (not fetched, see E) |
| Java p51 (F71)† | `List<? extends Number>.add(1)` OK; `List<?>.add(1)` and `.add("two")` OK; unbounded = read and write | **All three are compile errors.** You can add only `null` to `List<?>`/`<? extends>`. Use `? super T` to write (PECS) | wrong | Local `javac` (OBS); Oracle wildcard guidelines [93]; EJ Item 31 [115] |
| Java p51–52 (O11)† | `-XX:PermSize`, `-XX:MaxPermSize` | PermGen removed in 8. On JDK 17 these flags are **unrecognized and the JVM won't start** (OBS) | outdated | JEP 122 [32]; local run (OBS) |
| Java p52 (O12)† | `-XX:+UseConcMarkSweepGC` | CMS removed in 14. Unrecognized on 17 (OBS) | outdated | JEP 363 [36]; OBS |
| Java p52 (O13)† | `PrintGCDetails`, `PrintGCDateStamps`, `PrintHeapAtGC`, `PrintTenuringDistribution` | Unified logging since 9. `PrintGCDetails` → `-Xlog:gc*` (deprecated, still accepted). The other three are **unrecognized** (fatal at startup); use `-Xlog:gc+heap=trace` and `-Xlog:gc+age*=debug`; decorators replace the date stamps | outdated | `java` man page mapping table [78]; JEPs 158/271 [58][59]; OBS |
| Java p51–52 (O14)† | Flag list | Missing modern flags: `-XX:MaxRAMPercentage` (default 25%), `-Xlog:gc*`, `-XX:+UseZGC`, `-XX:+UseCompactObjectHeaders`, `-XX:AOTCache/AOTCacheOutput`, `-XX:TieredStopAtLevel`, `-XX:+UseStringDeduplication` | outdated | `java` man page [78] |
| Java p53 (F73)† | Platform loader loads `lib/ext`; the extension loader is "deprecated" since 9 | The extension mechanism (`java.ext.dirs`, `lib/ext`) was **removed** in 9, along with `rt.jar`. The platform loader loads platform modules | wrong | JEP 220 [70]; ClassLoader javadoc [83] |
| Java p53–55 | Bootstrap → Platform → App (system) → custom, parent-first delegation | Correct. Bootstrap is "typically represented as null". The app loader is also called the system class loader | correct | ClassLoader javadoc [83] |
| Java p59 (O15/F74)† | `new Double(5.5)` | Deprecated since 9. JEP 390 made it **for removal** in 16, and JDK 25 **reverted that to plain deprecation** (JDK-8354335). Use `Double.valueOf` or autoboxing. Phase 1 said "for removal", which is now outdated | outdated | Double javadoc 24 vs 25 (OBS on both pages) [85]; JDK-8354335 [105] |
| Java p60 (F75)† | Default `hashCode` is based on the memory address | HotSpot default `-XX:hashCode=5` is a thread-local xor-shift PRNG. The value is stored in the object header on first call. The address wording was dropped from the javadoc, which now only says "as far as is reasonably practical… distinct integers" | wrong (for HotSpot) | HotSpot `globals.hpp` [107]; Object javadoc [81]; Shipilev [109] |
| Java p60 | equals/hashCode contract | Correct but incomplete. Add the 5 equals properties (reflexive, symmetric, transitive, consistent, `x.equals(null)==false`) | correct (incomplete) | Object javadoc [81] |
| Java p69 (O20)† | Pattern matching for switch (preview) shown as Java 17 code | Preview in 17–20 (needs `--enable-preview`; OBS). **Final in 21** with `when` guards, `case null`, exhaustiveness over sealed types | partly | JEP 441 [14]; OBS |
| Java p68–73 (O19)† | Java 17 is the newest version covered | Two LTS releases are missing (21, 25) plus 26 and 27 | outdated | [6][7][1][2] |
| Java p68–69 | Sealed classes; subclasses must be `final`, `sealed` or `non-sealed` | Correct. Permitted subclasses must be in the same module, or the same package if unnamed. Final in 17 | correct | JEP 409 [12] |
| Java p70–71 | Records + compact constructor | Correct (final in 16). Add: fields are private final, the class is implicitly final, immutability is shallow, and deserialization uses the canonical constructor | correct | JEP 395 [11] |
| Java p71 (F83) | Text blocks keep indentation; use `.stripIndent()` | The compiler **removes incidental white space** automatically. `stripIndent()` is for runtime strings | wrong | JEP 378 [15]; OBS |
| Java p71–72 (F84) | "Java 17 ensures instanceof returns false for null" | `instanceof` has always been false for null (JLS 15.20.2). Pattern `instanceof` was final in 16 | wrong | JLS 15.20.2 [120]; JEP 394 [16] |
| Java p72 (F85)† | ZGC timeline: 13 class unloading, 15 concurrent stack processing, 16 macOS/Windows, 17 16 TB (from 4 TB), <1 ms (earlier 2–10 ms) | 11 experimental, Linux/x64, goal ≤10 ms. **12** concurrent class unloading. **13** max heap 4→16 TB and uncommit. **14** macOS/Windows (experimental). **15** production. **16** concurrent thread-stack processing / sub-ms target. **21** generational. **23** generational by default. **24** non-generational removed | wrong (4 of 5 attributions) | JEPs 333/351/364/365/377/376/439/474/490; JDK 12/13 release notes [98][99][114] |
| Java p72 | ZGC max heap 16 TB | 16 TB is correct (since 13). Oracle still documents "a few hundred megabytes to 16TB" | correct (version wrong) | GC guide [79]; JEP 377 [46] |
| Java p73 (F86)† | Shenandoah max heap 2 TB | No source states any such limit. JEP 189 claims pause times are independent of heap size ("200 MB or 200 GB"). The practical limit is platform memory | wrong (unsupported) | JEP 189 [51]; OpenJDK search found no cap (see E) |
| Java p73 (img) | Shenandoah platform support "Linux, Windows, macOS" | Shenandoah is not in Oracle JDK builds at all (OBS: "not supported" on Oracle 17). Use a vendor build | partly | [112]; OBS |
| Java p73 | Always-strict floating point (Java 17) | Correct. `strictfp` is now redundant and javac warns about it | correct | JEP 306 [24]; OBS |
| Java p4 | JIT does adaptive / profile-guided optimisation | Correct but thin. C1 profiles (level 3), C2 compiles with the profile (level 4). Leyden can reuse profiles from a training run (JEP 515) | correct (thin) | HotSpot source [108]; JEP 515 [65] |
| Java p8 (F16) | Legacy classes are "not part of the core API, not tested" | They predate Collections (1.2), were retrofitted, and remain in `java.util` | wrong | (Collections agent owns the detail; verdict from Java.md, not re-researched) |

**Verdict counts (49 rows, one verdict each): correct 11 (3 of them are "incomplete", "thin" or have the wrong version) · wrong 19 · outdated 15 · partly 4.**

Out of scope here (handed to the concurrency agent): F36 (TransactionContextHolder), F41 (ScheduledThreadPool keep-alive), F77 (HashMap infinite loop on Java 8+), F82 (10k platform threads), O9 (ScopedValue), O16 (virtual-thread pinning), O17 (structured concurrency status; note: JDK 28 targets it as **final**, JEP 543 [3]), O18 (Spring Boot virtual threads).

---

## C. Gap content per subtopic

### C1. Release model and versions
- **Key facts.** A feature release ships every six months, in March and September. LTS releases are 8, 11, 17, 21 and 25, and Oracle plans 29 for Sep 2027 [4]. JDK 27 is the newest GA release (15 Sep 2026) and JDK 28 is in rampdown (GA planned 9 Mar 2027) [1][3]. Features move through incubator, then preview (`--enable-preview`), then final. Previews can change between rounds; for example, guarded patterns used `&&` in the 17 preview and `when` in the final version [14].
- **Trade-offs.** LTS gives stability and long vendor support. Non-LTS gives earlier access to GC and startup gains, but each release is superseded after six months [4]. Licensing differs by vendor: Oracle JDK 21 updates went to OTN licensing on 20 Oct 2026 [4].
- **Worked example idea.** An interactive timeline from 5 to 28 (feeds V27): click a version to see its final JEPs, with previews shown as dashed lines.
- **Common mistakes.** Treating preview code as production Java 17. Assuming all vendors' JDKs are identical (Shenandoah is missing from Oracle builds [112]).
- **Senior angles.** "How would you upgrade a fleet from 17 to 25?" Cover jdeps/jdeprscan, removed flags that break startup (see C4), strong encapsulation (`--add-opens`), Security Manager removal, the finalization audit, and the JEP 500 warnings in 26+ [31][29][72].

### C2. Modern language features (17 → 27)
- **Key facts.**
  - Switch expressions, final 14 [17]. `var`, 10 [25]. Helpful NPEs, 14 [26].
  - Text blocks, 15 [15]. Pattern `instanceof`, 16 [16]. Records, 16 [11]. Sealed classes, 17 [12].
  - Pattern matching for `switch` and record patterns, final 21 [14][13]. Sequenced collections, 21 [18].
  - Unnamed variables and patterns `_`, 22 [20]. Markdown doc comments, 23.
  - Stream gatherers, 24 [19].
  - Module import declarations, compact source files and instance main methods, flexible constructor bodies: all 25 [22][23][21].
  - Still in preview: primitive types in patterns (5th preview in 27), lazy constants, structured concurrency (final targeted for 28), value objects (preview targeted for 28) [1][3][77].
- **Internals.**
  - Records get a private final field per component, a canonical constructor, accessors, and `equals/hashCode/toString` derived from the state. A record cannot extend another class [11].
  - Pattern switch adds `case null` (without it, a null selector still throws NPE), `when` guards, dominance checks, and exhaustiveness over sealed hierarchies with no `default` [14].
  - Text blocks: the compiler normalises line endings to LF, strips incidental indentation (the closing `"""` position counts), then processes escapes [15].
  - Sequenced collections add `SequencedCollection`/`SequencedSet`/`SequencedMap` with `getFirst/getLast/addFirst/addLast/removeFirst/removeLast/reversed()`. `reversed()` is a view [18].
  - Gatherers add custom intermediate ops (`Stream.gather`). The built-ins are `windowFixed`, `windowSliding`, `fold`, `scan` and `mapConcurrent` [19].
  - Flexible constructor bodies split a constructor into a prologue (before `super(...)`/`this(...)`, which may validate arguments and assign fields but can't reference `this`) and an epilogue [21].
  - Compact source files implicitly import the `java.base` module's packages and can use `java.lang.IO` for console I/O [23].
- **Trade-offs.** Records vs Lombok/JavaBeans: records are immutable, transparent carriers. They suit DTOs and value types. They are not JPA entities, which need mutability and a no-arg constructor (HYPO: the Hibernate agent should confirm). Sealed + records + switch gives algebraic data types with compiler-checked exhaustiveness, at the cost of closing the hierarchy.
- **Worked example idea.** `sealed interface Shape permits Circle, Square, Rect` plus records, and an `area(Shape)` switch with no `default`. Add a new record and watch the compile error. Then show deconstruction `case Rect(Point(var x1, var y1), Point p2)` with `_` for unused parts.
- **Common mistakes.** Using `stripIndent()` on text blocks (F83). Thinking records are deeply immutable: a `List` component is still mutable unless copied (`List.copyOf` in the compact constructor). Forgetting that `switch` without `case null` throws NPE. Writing `default` in a sealed switch and losing exhaustiveness checking.
- **Senior angles.** Data-oriented programming vs the visitor pattern. Why `reversed()` returns a view. Why flexible constructor bodies matter for fail-fast validation before an expensive `super` call. What preview means for production. Value objects (JEP 401) and identity: `==`, `synchronized` on wrappers, and why JDK 25 relaxed the "for removal" marking on wrapper constructors [105].

### C3. Resource management, finalization and removed APIs
- **Key facts.**
  - Finalizers have unpredictable latency, can resurrect objects, run on an unspecified thread, and are always enabled once declared. They are deprecated for removal (18) and can be turned off with `--finalization=disabled` [27].
  - Replacements: try-with-resources for scoped resources, and `Cleaner` for long-lived ones without a `close()`. Cleaners are still GC-scheduled, so they don't give timely release [27][87].
  - try-with-resources closes resources in reverse order and records close-time exceptions as **suppressed** on the primary exception (JLS 14.20.3) [91].
  - The Security Manager can no longer be enabled (24) [29].
  - `Thread.stop` was removed in 26; old bytecode calling it gets `NoSuchMethodError` [104].
  - Mutating `final` fields via reflection warns from 26 [31].
- **Internals.** A `Cleaner` runs its action after the object becomes **phantom reachable**. The cleaning action must not capture the object, or it never becomes unreachable [87].
- **Trade-offs.** `Cleaner` is a safety net, not a primary close path. Explicit `close()` plus try-with-resources is deterministic.
- **Worked example idea.** A resource class with a nested static `State implements Runnable` registered with a `Cleaner`. Compare a `this`-capturing lambda, which leaks, with the static nested state, which works.
- **Common mistakes.** Calling `System.gc()` to "free" resources: it is best effort with no guarantee [86]. Putting cleanup in `finalize`. Losing the primary exception in a hand-written finally.
- **Senior angles.** Why the platform is removing finalization and the Security Manager ("integrity by default"). How to find finalizers in a dependency tree before upgrading (JFR has a finalization event; the JEP describes the tooling [27]).

### C4. Garbage collection and memory
- **Key facts.**
  - HotSpot collectors: Serial, Parallel (throughput), G1 (default), ZGC (low latency), plus Shenandoah in non-Oracle builds and Epsilon (no-op) [79][112].
  - G1 has been the default since 9 on server-class machines [33][96], and in **all environments from 27** [34].
  - CMS is gone (14) [36]. The ParNew/Serial-old combos were removed in 9 [37]. ParallelScavenge+SerialOld was deprecated in 14 [38].
  - G1: parallel full GC since 10 [39], region pinning for JNI critical regions since 22 [40], throughput work in 26 [41].
  - ZGC: generational only since 24 [50]. Pauses are typically sub-millisecond and independent of heap size, for heaps up to 16 TB [48][79].
  - Shenandoah: concurrent evacuation; generational mode is a product feature in 25 and planned as the default in 28 [54][55].
  - Metaspace (native memory) replaced PermGen in 8. Interned strings and class statics moved to the heap [32][95].
  - Default heap: initial 1/64 and max 1/4 of physical memory. In containers, size with `-XX:MaxRAMPercentage` [80][78].
- **Internals.**
  - G1 is generational and region-based. Eden, survivor and old are non-contiguous regions. Objects of half a region or more go into humongous regions. Mixed collections reclaim old regions with the most garbage first [116].
  - ZGC uses colored 64-bit pointers plus load barriers. Generational ZGC adds store barriers to track old-to-young pointers [48].
  - Shenandoah uses SATB marking and a load-reference barrier. Its forwarding pointer moved into the mark word in 13 [53][111].
  - Logging: the unified `-Xlog` framework (tags, levels, decorators) replaced the `Print*` flags in 9 [58][59][78].
- **Trade-offs (selection guide from Oracle).** Data ≤ ~100 MB or a single CPU → Serial. Peak throughput with pauses ≥1 s acceptable → Parallel. Balanced latency and throughput → G1. Strict latency → ZGC. ZGC "at the cost of some throughput" [79]. Generational modes trade barrier cost for fewer full-heap cycles [48].
- **Worked example idea.** Feeds V4/V5. The same allocation workload under Serial, Parallel, G1 and ZGC, showing pause bars plus a throughput bar. A "flag migrator": paste old flags and get `-Xlog` equivalents or "remove this, the JVM won't start".
- **Common mistakes.** Keeping `PermSize`/CMS/`PrintGCDateStamps` in scripts, which is fatal on 17+ (OBS). Assuming `-XX:+UseShenandoahGC` works on Oracle JDK. Saying G1 isn't generational. Setting `-Xmx` equal to the container limit, which leaves no room for metaspace, threads, the code cache or direct buffers.
- **Senior angles.** Diagnosing allocation stalls on ZGC (`SoftMaxHeapSize`, headroom) [99]. Why the pause time of concurrent collectors is independent of heap size but CPU cost is not. Compact object headers (default 27): 4 bytes saved per object on average, better locality, and they interact with identity hash and locking [69][78]. How to read a `-Xlog:gc*` line.

### C5. JIT, startup and the code cache
- **Key facts.** The HotSpot tiered policy has 5 levels: 0 interpreter, 1 C1 without profiling, 2 C1 with counters, 3 C1 with full profiling, 4 C2 using the profile [108]. Tiered compilation is the default (C1+C2) [80]. The code cache is segmented (non-method, profiled and non-profiled) since 9 [62]. Graal JIT: experimental in OpenJDK 10–16 [60], removed in 17 [61], and removed from Oracle JDK in 25 [103]. JVMCI remains, so external Graal builds can plug in [61].
- **Project Leyden.** Train once and record an AOT cache: loaded and linked classes (24), then method profiles (25), usable with any GC (26), and native code (28, targeted). Command: `-XX:AOTCacheOutput=app.aot` during training, then `-XX:AOTCache=app.aot` [63]-[67][78].
- **Trade-offs.** C2's speculative optimisations (inlining, escape analysis) need warm-up and can **deoptimise** when assumptions break. AOT caches cut startup and warm-up but must match the JDK build and the class path. GraalVM native-image is a different, closed-world model (HYPO: not researched here).
- **Worked example idea.** Feeds V-JIT. A method's counter rises through levels 0→3→4 with a "deopt" button (an uncommon trap sends it back to level 0).
- **Common mistakes.** Saying "Java is interpreted". Microbenchmarking without warm-up (use JMH).
- **Senior angles.** Startup in containers and serverless: AOT cache vs CRaC vs native-image. `-XX:TieredStopAtLevel=1` for fast-starting short-lived tools [78].

### C6. Class loading and modules
- **Key facts.** Bootstrap loader (native, shown as `null`) → platform loader (Java SE and JDK platform modules) → system/application loader (class path, module path) [83]. Delegation is parent-first by default. Class identity = name + defining loader. The extension mechanism, `lib/ext`, `java.ext.dirs`, endorsed dirs and `rt.jar` were removed in 9 [70]. JDK internals have been strongly encapsulated since 17. `--illegal-access` is obsolete; use `--add-opens`/`--add-exports` [72][78].
- **Internals.** Loading → linking (verify, prepare, resolve) → initialization. Loaders should be **parallel capable** when delegation isn't strictly hierarchical [83].
- **Trade-offs.** Child-first loaders (servlet containers, plugin systems) give isolation but risk `ClassCastException` between the "same" class loaded by different loaders, and Metaspace leaks when a loader is pinned.
- **Worked example idea.** Feeds V21. `getClassLoader()` for `String` (null), `java.sql.Driver` (platform) and an app class (app).
- **Common mistakes.** Teaching the "Extension ClassLoader" for modern Java. Assuming the same FQCN means the same class.
- **Senior angles.** Redeploy Metaspace leaks (ThreadLocals or static caches holding a loader). Why JPMS strong encapsulation breaks reflection-heavy libraries, and how JEP 500 extends that to `final` fields [31].

### C7. Strings
- **Key facts.** `String` is immutable [82]. Literals and constant expressions are interned "as if by" `String.intern` [88]. The pool has lived in the heap since 7 [95]. Compact strings (9): a `byte[]` plus a coder, Latin-1 (1 byte per char) or UTF-16, chosen by content. Disable with `-XX:-CompactStrings` [56][78]. String deduplication (`-XX:+UseStringDeduplication`): G1 from 8u20 [57]; Serial and ZGC gained support in 18 [100].
- **Internals.** Dedup replaces the backing array of equal strings and keeps their identities distinct. `intern()` merges identities [57][82]. `hashCode` is cached in a field, which is one reason immutability matters for HashMap keys.
- **Trade-offs.** `intern()` saves memory for highly repetitive values but costs a lookup in a native hashtable. Dedup is automatic but uses GC CPU.
- **Worked example idea.** Feeds V2. Use the OBS results at the top as a quiz: `"ha"+"lo"` (folded) vs `v+"lo"` (runtime), and `final` locals.
- **Common mistakes.** "Pool vs heap" (F15). Using `==` for content. Believing `new String("x")` creates exactly 2 objects in every case (the literal may already be pooled; HYPO, don't teach as a fixed number).
- **Senior angles.** Memory profiling of duplicate strings in heap dumps. Why `String` is final (security of the immutability guarantee, and class loading by name). How compact strings affect `charAt` and why `StringBuilder` growth matters.
- **Note.** The java man page still says string dedup needs G1 [78], but the JDK 18 release notes add Serial and ZGC [100]. See D.

### C8. Generics and functional interfaces
- **Key facts.** Generics arrived in Java 5 and are implemented by **erasure**: type arguments are not available at run time, and bridge methods preserve polymorphism (JLS 4.6) [92]. Wildcards: "in" (producer) parameters use `? extends`, "out" (consumer) parameters use `? super`. Use unbounded `?` when only `Object` methods are needed. Use no wildcard when a parameter is both in and out [93]. This is PECS (*Effective Java* Item 31) [115]. `Function<T,R>` (T input, R result) [117]; `Supplier<T>` has `T get()` [118].
- **Internals.** `List<?>` and `List<? extends N>` accept only `null` on `add`, because the compiler can't prove the element type (capture conversion, OBS error "cannot be converted to CAP#1").
- **Trade-offs.** Erasure gives binary compatibility with pre-5 code. In exchange there is no `new T()`, no `instanceof List<String>`, no primitive type arguments (boxing cost), and heap-pollution warnings with generic varargs (`@SafeVarargs`). Valhalla value objects (preview in 28) are the long-term answer to the boxing cost [77].
- **Worked example idea.** Feeds V20. The `Collections.copy(List<? super T> dest, List<? extends T> src)` signature as a PECS exercise. Then compile-or-not cards using the OBS results.
- **Common mistakes.** F71 (adding to `List<?>`). Swapping Function's type parameters. Subtraction comparators (overflow; use `Integer.compare`/`Comparator.comparing`).
- **Senior angles.** Why arrays are covariant and reified (`ArrayStoreException`) while generics are invariant and erased. Designing APIs with bounded wildcards. Type tokens / `TypeReference` in Jackson to recover erased types.

### C9. Exceptions
- **Key facts.** Checked = `Throwable` and all its subclasses except `RuntimeException`, `Error` and their subclasses (JLS 11.1.1) [90]. Every exception propagates the same way at run time; `throws` is a compile-time contract [90]. try-with-resources adds suppressed exceptions [91]. Helpful NPE messages name the null expression (14) [26].
- **Trade-offs.** Checked exceptions document recoverable failures but don't compose with lambdas and streams; wrapping with a cause (`UncheckedIOException`) is the usual compromise. Use exceptions for exceptional paths only, because stack-trace capture costs time.
- **Worked example idea.** Feeds V1. Exception-hierarchy explorer plus "does this compile?" cards, including an override that throws a broader checked exception (compile error).
- **Common mistakes.** F1/F4/F5/F6. Swallowing the cause (`new RuntimeException()` without `ex`). Catching `Throwable`/`Error`. A `return` in `finally` that hides exceptions.
- **Senior angles.** Exception translation at layer boundaries (repository → service). Error contracts in REST APIs. Why `InterruptedException` must restore the interrupt flag (link to the concurrency module).

### C10. Serialization
- **Key facts.** Oracle's Secure Coding Guidelines say that deserializing untrusted data is "inherently dangerous and should be avoided" [94]. Filters: JEP 290 (9, backported) adds `ObjectInputFilter`, the `jdk.serialFilter` property, and limits on class allow/deny lists, depth, references, array length and stream size [73]. JEP 415 (17) adds a JVM-wide filter factory for context-specific filters [74]. For records, serialization is governed by the components and deserialization goes through the canonical constructor, so validation always runs [11].
- **Internals.** The `serialVersionUID` check, `readObject`/`writeObject`/`readResolve` hooks, and `transient` fields. Gadget chains run code during `readObject` of classes on the class path.
- **Trade-offs.** Java serialization is convenient but fragile across versions and insecure. JSON, Protobuf or Avro give explicit schemas and cross-language support (*Effective Java* Items 85–90 [115]).
- **Worked example idea.** Feeds V26. A version-compatibility lab plus a "filter builder" that produces a `jdk.serialFilter` pattern such as `com.example.*;java.base/*;!*` (HYPO syntax example; check against the JEP 290 pattern rules [73]).
- **Common mistakes.** No explicit UID. Deserializing from the network. Assuming `transient` fields get initializers run on deserialization (they get default values).
- **Senior angles.** Singleton + serialization → `readResolve` or an enum singleton (link to Design Patterns). Kafka and Spring "serialization" are different things (serdes / JSON); see the Kafka module.

### C11. Object contracts: equals/hashCode, identity, immutability, boxing
- **Key facts.** The equals contract (reflexive, symmetric, transitive, consistent, non-null) and the hashCode contract: equal objects must have equal hash codes, and unequal objects need not differ [81]. HotSpot's identity hash is a thread-local xor-shift PRNG (`hashCode=5`) stored in the header, not an address [107][109]. Wrapper constructors are deprecated (plain since 25). `valueOf`/autoboxing reuse cached values; the default cache covers −128..127 (OBS: 127 is `==`, 128 is not) [85].
- **Trade-offs.** Records give a correct equals/hashCode for free. For JPA entities the equality strategy is a known debate (Hibernate agent).
- **Worked example idea.** Feeds V22. A mutable key put into a HashMap, then mutated: the lookup fails.
- **Common mistakes.** Overriding `equals(MyType)` (an overload, not an override). Mixing `getClass()` and `instanceof` across a hierarchy, which breaks symmetry. Comparing `Integer` with `==`. NPE when unboxing null.
- **Senior angles.** Why identity hash isn't an address (moving GCs; low entropy of bump-pointer addresses [109]). Why synchronizing on wrappers or value-based classes is flagged [30].

---

## D. Conflicts

1. **Graal JIT removal version.** Oracle's blog (via search summary) says Oracle JDK 24 was the last release with the experimental Graal JIT. The JDK 25 release notes list "Removal of Experimental Feature – Graal JIT" [103]. Azul and the search summary also mention the JDK 24 notes. **Trust:** the JDK 25 release notes (primary, fetched): it is absent from 25 and present up to 24. These are consistent. The blog itself failed to fetch (403).
2. **CMS flag behaviour.** JEP 363 (written for JDK 14) says `-XX:+UseConcMarkSweepGC` produces a warning ("Ignoring option…"). On JDK 17 it is a fatal "Unrecognized VM option" (OBS). **Both are true for their versions**: obsolete flags are accepted with a warning for a few releases, then expire. Teach "fatal on 17+". The same applies to PermSize; Phase 1 O11 said "ignored with a warning", which is wrong for 17+.
3. **String deduplication scope.** The JDK 25 `java` man page still says dedup requires G1 [78]. JEP 192 was G1-only [57]. The JDK 18 release notes add Serial and ZGC support [100]. **Trust:** the release notes (a later, specific change record). The man page text looks stale. I did not verify Parallel/Shenandoah support (see E).
4. **Wrapper constructors.** JEP 390 [30] and Phase 1 say "deprecated for removal". The JDK 25 javadoc shows `@Deprecated(since="9")` without `forRemoval`, while 24 has `forRemoval=true` (OBS on both pages) [85]. JDK-8354335 reverted it in 25 [105]. **Trust:** the current javadoc. JEP pages describe the state at delivery, not later reversals.
5. **Object.hashCode wording.** Older javadoc (quoted by Shipilev) said it is "typically implemented by converting the internal address…". The JDK 25 javadoc has only the "distinct integers… as far as reasonably practical" wording [81][109]. **Trust:** current javadoc plus HotSpot source [107].
6. **Default GC.** Oracle's GC ergonomics guide (25) says G1 on server-class machines and Serial otherwise [80]. JEP 523 makes G1 universal in 27 [34]. **Trust:** both, by version. The page must say "G1 everywhere from 27".
7. **Shenandoah "available on Linux, Windows, macOS" (PDF image) vs not in Oracle builds.** Both can hold: the OpenJDK source supports these platforms, but Oracle's binaries leave it out [112], OBS.
8. **JRE.** Oracle stopped shipping a JRE in 11 [97]. Other vendors (for example Temurin) still publish JRE packages (ASSUME from general knowledge, not fetched). Teach "Oracle has no JRE; jlink custom runtimes are the recommended path".

---

## E. Uncertain items

- **UNCERTAIN.** Sources 115 (*Effective Java*, 3rd ed.) and the Java 5 date for generics come from prior knowledge, not online retrieval this session. Item numbers (17, 31, 85–90) are as I recall them. Check them against the book before quoting.
- **UNCERTAIN.** The `Thread.destroy()` and `Thread.stop(Throwable)` removal in JDK 11 comes only from a search-result summary, not a fetched release note.
- **UNCERTAIN.** No source found any Shenandoah heap cap. "No 2 TB limit" is an absence of evidence. JEP 189 only claims pause independence for 200 MB–200 GB.
- **UNCERTAIN.** String dedup for Parallel and Shenandoah: not checked (only Serial and ZGC in the 18 notes; Shenandoah had its own implementation earlier, HYPO).
- **UNCERTAIN.** The Java Object Serialization Specification (UID computation rules) was not fetched. Row "p20–21" relies on general knowledge plus JEPs.
- **UNCERTAIN.** "Running a class without `main` worked until Java 6": not researched (Java.md p10).
- **UNCERTAIN.** JDK 28 content is "targeted so far" at RDP1 (3 Dec 2026) and can still change [3].
- **UNCERTAIN.** The `jdk.serialFilter` example pattern in C10 is illustrative. Validate the syntax against JEP 290 before publishing.
- **Counting note for B.** There are 49 rows. A row that groups two Phase 1 issues (F5/F6, F17/F18, O15/F74) counts as one verdict. The Legacy-classes row (p8, F16) was not re-researched; it repeats Java.md's verdict for completeness.

---

## F. Sources

All retrieved 2026-12-02 unless marked **(2026-12-03)**.

1. JDK 27 project page — OpenJDK — https://openjdk.org/projects/jdk/27/ — primary
2. JDK 26 project page — OpenJDK — https://openjdk.org/projects/jdk/26/ — primary
3. JDK 28 project page — OpenJDK — https://openjdk.org/projects/jdk/28/ — primary
4. Oracle Java SE Support Roadmap (updated 20 Oct 2026) — Oracle — https://www.oracle.com/java/technologies/java-se-support-roadmap.html — official
5. JDK 17 project page — OpenJDK — https://openjdk.org/projects/jdk/17/ — primary
6. JDK 21 project page — OpenJDK — https://openjdk.org/projects/jdk/21/ — primary
7. JDK 25 project page — OpenJDK — https://openjdk.org/projects/jdk/25/ — primary
8. JDK 24 project page — OpenJDK — https://openjdk.org/projects/jdk/24/ — primary
9. JDK 22 project page — OpenJDK — https://openjdk.org/projects/jdk/22/ — primary
10. JDK 23 project page — OpenJDK — https://openjdk.org/projects/jdk/23/ — primary
11. JEP 395: Records — OpenJDK — https://openjdk.org/jeps/395 — primary
12. JEP 409: Sealed Classes — OpenJDK — https://openjdk.org/jeps/409 — primary
13. JEP 440: Record Patterns — OpenJDK — https://openjdk.org/jeps/440 — primary
14. JEP 441: Pattern Matching for switch — OpenJDK — https://openjdk.org/jeps/441 — primary
15. JEP 378: Text Blocks — OpenJDK — https://openjdk.org/jeps/378 — primary
16. JEP 394: Pattern Matching for instanceof — OpenJDK — https://openjdk.org/jeps/394 — primary
17. JEP 361: Switch Expressions — OpenJDK — https://openjdk.org/jeps/361 — primary
18. JEP 431: Sequenced Collections — OpenJDK — https://openjdk.org/jeps/431 — primary
19. JEP 485: Stream Gatherers — OpenJDK — https://openjdk.org/jeps/485 — primary
20. JEP 456: Unnamed Variables & Patterns — OpenJDK — https://openjdk.org/jeps/456 — primary
21. JEP 513: Flexible Constructor Bodies — OpenJDK — https://openjdk.org/jeps/513 — primary
22. JEP 511: Module Import Declarations — OpenJDK — https://openjdk.org/jeps/511 — primary
23. JEP 512: Compact Source Files and Instance Main Methods — OpenJDK — https://openjdk.org/jeps/512 — primary
24. JEP 306: Restore Always-Strict Floating-Point Semantics — OpenJDK — https://openjdk.org/jeps/306 — primary
25. JEP 286: Local-Variable Type Inference — OpenJDK — https://openjdk.org/jeps/286 — primary
26. JEP 358: Helpful NullPointerExceptions — OpenJDK — https://openjdk.org/jeps/358 — primary
27. JEP 421: Deprecate Finalization for Removal — OpenJDK — https://openjdk.org/jeps/421 — primary
28. JEP 411: Deprecate the Security Manager for Removal — OpenJDK — https://openjdk.org/jeps/411 — primary
29. JEP 486: Permanently Disable the Security Manager — OpenJDK — https://openjdk.org/jeps/486 — primary
30. JEP 390: Warnings for Value-Based Classes — OpenJDK — https://openjdk.org/jeps/390 — primary
31. JEP 500: Prepare to Make Final Mean Final — OpenJDK — https://openjdk.org/jeps/500 — primary
32. JEP 122: Remove the Permanent Generation — OpenJDK — https://openjdk.org/jeps/122 — primary
33. JEP 248: Make G1 the Default Garbage Collector — OpenJDK — https://openjdk.org/jeps/248 — primary
34. JEP 523: Make G1 the Default GC in All Environments — OpenJDK — https://openjdk.org/jeps/523 — primary
35. JEP 291: Deprecate the CMS GC — OpenJDK — https://openjdk.org/jeps/291 — primary
36. JEP 363: Remove the CMS GC — OpenJDK — https://openjdk.org/jeps/363 — primary
37. JEP 214: Remove GC Combinations Deprecated in JDK 8 — OpenJDK — https://openjdk.org/jeps/214 — primary
38. JEP 366: Deprecate ParallelScavenge + SerialOld — OpenJDK — https://openjdk.org/jeps/366 — primary
39. JEP 307: Parallel Full GC for G1 — OpenJDK — https://openjdk.org/jeps/307 — primary
40. JEP 423: Region Pinning for G1 — OpenJDK — https://openjdk.org/jeps/423 — primary
41. JEP 522: G1 GC: Improve Throughput by Reducing Synchronization — OpenJDK — https://openjdk.org/jeps/522 — primary
42. JEP 333: ZGC (Experimental) — OpenJDK — https://openjdk.org/jeps/333 — primary
43. JEP 351: ZGC: Uncommit Unused Memory — OpenJDK — https://openjdk.org/jeps/351 — primary
44. JEP 364: ZGC on macOS — OpenJDK — https://openjdk.org/jeps/364 — primary
45. JEP 365: ZGC on Windows — OpenJDK — https://openjdk.org/jeps/365 — primary
46. JEP 377: ZGC (Production) — OpenJDK — https://openjdk.org/jeps/377 — primary
47. JEP 376: ZGC: Concurrent Thread-Stack Processing — OpenJDK — https://openjdk.org/jeps/376 — primary
48. JEP 439: Generational ZGC — OpenJDK — https://openjdk.org/jeps/439 — primary
49. JEP 474: ZGC: Generational Mode by Default — OpenJDK — https://openjdk.org/jeps/474 — primary
50. JEP 490: ZGC: Remove the Non-Generational Mode — OpenJDK — https://openjdk.org/jeps/490 — primary
51. JEP 189: Shenandoah (Experimental) — OpenJDK — https://openjdk.org/jeps/189 — primary
52. JEP 379: Shenandoah (Production) — OpenJDK — https://openjdk.org/jeps/379 — primary
53. JEP 404: Generational Shenandoah (Experimental) — OpenJDK — https://openjdk.org/jeps/404 — primary
54. JEP 521: Generational Shenandoah — OpenJDK — https://openjdk.org/jeps/521 — primary
55. JEP 535: Shenandoah GC: Generational Mode by Default — OpenJDK — https://openjdk.org/jeps/535 — primary
56. JEP 254: Compact Strings — OpenJDK — https://openjdk.org/jeps/254 — primary
57. JEP 192: String Deduplication in G1 — OpenJDK — https://openjdk.org/jeps/192 — primary
58. JEP 158: Unified JVM Logging — OpenJDK — https://openjdk.org/jeps/158 — primary
59. JEP 271: Unified GC Logging — OpenJDK — https://openjdk.org/jeps/271 — primary
60. JEP 317: Experimental Java-Based JIT Compiler — OpenJDK — https://openjdk.org/jeps/317 — primary
61. JEP 410: Remove the Experimental AOT and JIT Compiler — OpenJDK — https://openjdk.org/jeps/410 — primary
62. JEP 197: Segmented Code Cache — OpenJDK — https://openjdk.org/jeps/197 — primary
63. JEP 483: Ahead-of-Time Class Loading & Linking — OpenJDK — https://openjdk.org/jeps/483 — primary
64. JEP 514: Ahead-of-Time Command-Line Ergonomics — OpenJDK — https://openjdk.org/jeps/514 — primary
65. JEP 515: Ahead-of-Time Method Profiling — OpenJDK — https://openjdk.org/jeps/515 — primary
66. JEP 516: AOT Object Caching with Any GC — OpenJDK — https://openjdk.org/jeps/516 — primary
67. JEP 544: Ahead-of-Time Code Compilation — OpenJDK — https://openjdk.org/jeps/544 — primary
68. JEP 519: Compact Object Headers — OpenJDK — https://openjdk.org/jeps/519 — primary
69. JEP 534: Compact Object Headers by Default — OpenJDK — https://openjdk.org/jeps/534 — primary
70. JEP 220: Modular Run-Time Images — OpenJDK — https://openjdk.org/jeps/220 — primary
71. JEP 261: Module System — OpenJDK — https://openjdk.org/jeps/261 — primary
72. JEP 403: Strongly Encapsulate JDK Internals — OpenJDK — https://openjdk.org/jeps/403 — primary
73. JEP 290: Filter Incoming Serialization Data — OpenJDK — https://openjdk.org/jeps/290 — primary
74. JEP 415: Context-Specific Deserialization Filters — OpenJDK — https://openjdk.org/jeps/415 — primary
75. JEP 471: Deprecate Memory-Access Methods in sun.misc.Unsafe — OpenJDK — https://openjdk.org/jeps/471 — primary
76. JEP 498: Warn upon Use of Memory-Access Methods in sun.misc.Unsafe — OpenJDK — https://openjdk.org/jeps/498 — primary
77. JEP 401: Value Objects (Preview) — OpenJDK — https://openjdk.org/jeps/401 — primary
78. The java Command (JDK 25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html — official
79. GC Tuning Guide 25: Available Collectors — Oracle — https://docs.oracle.com/en/java/javase/25/gctuning/available-collectors.html — official
80. GC Tuning Guide 25: Ergonomics — Oracle — https://docs.oracle.com/en/java/javase/25/gctuning/ergonomics.html — official
81. java.lang.Object javadoc (25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html — official
82. java.lang.String javadoc (25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/String.html — official
83. java.lang.ClassLoader javadoc (25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ClassLoader.html — official
84. java.lang.Thread javadoc (25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.html — official **(2026-12-03)**
85. java.lang.Double javadoc (25, compared with 17/21/24) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Double.html (and …/javase/24/… etc.) — official **(2026-12-03)**
86. java.lang.System javadoc (25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/System.html — official **(2026-12-03)**
87. java.lang.ref.Cleaner javadoc (25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ref/Cleaner.html — official **(2026-12-03)**
88. JLS SE 25 Ch. 3 (§3.10.5 String literals) — Oracle — https://docs.oracle.com/javase/specs/jls/se25/html/jls-3.html — primary
89. JLS SE 25 Ch. 8 (§8.1.3 inner classes) — Oracle — https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html — primary
90. JLS SE 25 Ch. 11 (Exceptions) — Oracle — https://docs.oracle.com/javase/specs/jls/se25/html/jls-11.html — primary **(2026-12-03)**
91. JLS SE 25 Ch. 14 (§14.20 try, try-with-resources) — Oracle — https://docs.oracle.com/javase/specs/jls/se25/html/jls-14.html — primary **(2026-12-03)**
92. JLS SE 25 Ch. 4 (§4.6 Type erasure) — Oracle — https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html — primary **(2026-12-03)**
93. The Java Tutorials: Guidelines for Wildcard Use (legacy tutorial, still accurate) — Oracle — https://docs.oracle.com/javase/tutorial/java/generics/wildcardGuidelines.html — official
94. Secure Coding Guidelines for Java SE — Oracle — https://www.oracle.com/java/technologies/javase/seccodeguide.html — official **(2026-12-03)**
95. JDK 7 Release Notes (interned strings moved to the heap) — Oracle — https://www.oracle.com/java/technologies/javase/jdk7-relnotes.html — official
96. JDK 9 Release Notes — Oracle — https://www.oracle.com/java/technologies/javase/9-relnotes.html — official **(2026-12-03)**
97. JDK 11 Release Notes — Oracle — https://www.oracle.com/java/technologies/javase/11-relnote-issues.html — official **(2026-12-03)**
98. JDK 12 Release Notes — Oracle — https://www.oracle.com/java/technologies/javase/12-relnote-issues.html — official
99. JDK 13 Release Notes — Oracle — https://www.oracle.com/java/technologies/javase/13-relnote-issues.html — official
100. JDK 18 Release Notes — Oracle — https://www.oracle.com/java/technologies/javase/18-relnote-issues.html — official
101. JDK 20 Release Notes — Oracle — https://www.oracle.com/java/technologies/javase/20-relnote-issues.html — official
102. JDK 23 Release Notes — Oracle — https://www.oracle.com/java/technologies/javase/23-relnote-issues.html — official
103. JDK 25 Release Notes (all) — Oracle — https://www.oracle.com/java/technologies/javase/25all-relnotes.html — official
104. JDK 26 Release Notes — Oracle — https://www.oracle.com/java/technologies/javase/26-relnote-issues.html — official
105. JDK-8354335: No longer deprecate wrapper class constructors for removal (seen via search results + CSR JDK-8354338) — OpenJDK bug tracker — https://bugs.openjdk.org/browse/JDK-8354335 — primary (search summary only) **(2026-12-03)**
106. JDK-8368226 Remove Thread.stop / release note JDK-8368370 (seen via search results) — OpenJDK bug tracker — https://bugs.openjdk.org/browse/JDK-8368226 — primary (search summary only)
107. HotSpot `globals.hpp` (master) — OpenJDK GitHub — https://raw.githubusercontent.com/openjdk/jdk/master/src/hotspot/share/runtime/globals.hpp — primary
108. HotSpot `compilationPolicy.hpp` (master) — OpenJDK GitHub — https://raw.githubusercontent.com/openjdk/jdk/master/src/hotspot/share/compiler/compilationPolicy.hpp — primary **(2026-12-03)**
109. JVM Anatomy Quark #26: Identity Hash Code — Aleksey Shipilëv (OpenJDK engineer) — https://shipilev.net/jvm/anatomy-quarks/26-identity-hash-code/ — secondary (expert)
110. Shenandoah GC in JDK 13, Part 1: Load reference barriers — Red Hat Developers — https://developers.redhat.com/blog/2019/06/27/shenandoah-gc-in-jdk-13-part-1-load-reference-barriers — secondary (project lead; search summary only) **(2026-12-03)**
111. Shenandoah GC in JDK 13, Part 2: Eliminating the forward pointer word — Red Hat Developers — https://developers.redhat.com/blog/2019/06/28/shenandoah-gc-in-jdk-13-part-2-eliminating-the-forward-pointer-word — secondary (project lead) **(2026-12-03)**
112. Not all OpenJDK 12 builds include Shenandoah: Here's why — Red Hat Developers (+ shenandoah-dev mailing list, via search) — https://developers.redhat.com/blog/2019/04/19/not-all-openjdk-12-builds-include-shenandoah-heres-why — secondary (search summary) **(2026-12-03)**
113. Detaching GraalVM from the Java Ecosystem Train — Oracle Java blog — https://blogs.oracle.com/java/post/detaching-graalvm-from-the-java-ecosystem-train — official (fetch failed; search summary only)
114. JDK-8221786 ZGC: Increase max heap size to 16TB (via search) — OpenJDK bug tracker — https://bugs.openjdk.org/browse/JDK-8221786 — primary (search summary only)
115. *Effective Java*, 3rd ed. — Joshua Bloch — Addison-Wesley, 2018 — book (not retrieved online; from prior knowledge)
116. GC Tuning Guide 25: Garbage-First (G1) Garbage Collector — Oracle — https://docs.oracle.com/en/java/javase/25/gctuning/garbage-first-g1-garbage-collector1.html — official **(2026-12-03)**
117. java.util.function.Function javadoc (25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/function/Function.html — official **(2026-12-03)**
118. java.util.function.Supplier javadoc (25) — Oracle — https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/function/Supplier.html — official **(2026-12-03)**
119. The Java Tutorials: Method References — Oracle — https://docs.oracle.com/javase/tutorial/java/javaOO/methodreferences.html — official **(2026-12-03)**
120. JLS SE 25 Ch. 15 (§15.20.2 instanceof) — Oracle — https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html — primary **(2026-12-03)**

---

## G. Fetch failures

| URL | Error | Workaround |
|---|---|---|
| https://openjdk.org/projects/jdk/27/ (and /26/) via WebFetch | HTTP 403 | Fetched with curl (200) [1][2] |
| https://www.oracle.com/java/technologies/java-se-support-roadmap.html via WebFetch | HTTP 403 | Fetched with curl (200) [4] |
| https://blogs.oracle.com/java/post/detaching-graalvm-from-the-java-ecosystem-train (curl) | HTTP 403 | Used the JDK 25 release notes [103] and a search summary |
| https://wiki.openjdk.org/display/zgc/Main (curl and WebFetch) | HTTP 403 | Used JEPs + JDK 12/13 release notes [98][99][114] |
| https://wiki.openjdk.org/display/shenandoah/Main (curl) | HTTP 403 | Used JEPs and Red Hat posts [110]-[112] |
| https://docs.oracle.com/en/java/javase/25/core/serialization-filtering1.html (curl, twice) | 200 but only a JavaScript shell (566 bytes of text) | Used JEP 290/415 [73][74] and the Secure Coding Guidelines [94] |
| Helper script output (non-network) | Python `re` error from the `\|` separator; cp1252 `UnicodeEncodeError` on "➜" | Fixed the script (separator `;;`, UTF-8 stdout) and re-ran. No data lost |
