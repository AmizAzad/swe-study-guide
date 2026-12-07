# Phase 4 notes — group g1a (lessons 1.1–1.5)

Written 2026-12-07. JDK used for every run: Temurin 25.0.5.1 (`$USERPROFILE/.jdks/jdk-25.0.5.1+2`), plus Temurin 17.0.17 and 21.0.12.1 for version comparisons. Programs: `SCRATCH/verify/1.1` … `SCRATCH/verify/1.5`. Downloaded pages (curl, converted to text for grep): `SCRATCH/web/g1a/`.

Validator: `node tests/validate-lessons.js --glossary _research/phase4/glossary-g1a.json 1.1 1.2 1.3 1.4 1.5` → 5/5 valid, no warnings.
E2E: `lessons.test.js 1.1 1.2 1.3 1.4 1.5` → 45/45 passed (360 px and 1280 px, quiz 100% from the answer key). Re-run after the coordinator's `?dev=1` fix in js/lesson.js.

## New sources fetched this session (all retrieved 2026-12-07, all HTTP 200 via curl)
| URL | Used in |
|---|---|
| https://docs.oracle.com/javase/specs/jls/se25/html/jls-3.html | 1.5 |
| https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html (WebFetch) | 1.2 |
| https://docs.oracle.com/javase/specs/jls/se25/html/jls-5.html | 1.2 |
| https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html | 1.2, 1.3 |
| https://docs.oracle.com/javase/specs/jls/se25/html/jls-9.html | 1.3 |
| https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html | 1.3 |
| https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-2.html (WebFetch) | 1.2 |
| https://docs.oracle.com/javase/tutorial/java/javaOO/arguments.html | 1.2 |
| https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Comparable.html | 1.4 |
| https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Comparator.html | 1.4 |
| https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html | 1.4 |
| https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/StringTokenizer.html | 1.5 |
| https://docs.oracle.com/en/java/javase/25/docs/specs/man/jlink.html | 1.1 |
| https://www.oracle.com/java/technologies/java-se-support-roadmap.html (updated 20 Oct 2026; full table 8–29) | 1.1 |
| https://www.oracle.com/java/technologies/javase/jdk7-relnotes.html | 1.5 |
| https://www.oracle.com/java/technologies/javase/18-relnote-issues.html | 1.5 |
| https://openjdk.org/projects/jdk8/ (GA 18 Mar 2014), https://openjdk.org/projects/jdk/11/ (GA 25 Sep 2018) | 1.1 |
| https://openjdk.org/jeps/12, /192, /197, /254, /280, /358, /378, /390, /401, /483, /512, /514 | 1.1, 1.2, 1.5 |
| raw.githubusercontent.com/openjdk/jdk/jdk-25-ga/…/compilationPolicy.hpp, globals.hpp, Integer.java, String.java, AbstractStringBuilder.java | 1.1, 1.2, 1.4, 1.5 |

Count: 35 distinct new URLs (counting each JEP and source file separately). Phase-2 sources reused keep their original dates.

## Per lesson

### 1.1 How Java runs
- Runs: `java Hello.java` with `void main() { IO.println("Hi"); }` → `Hi`. `javap -c` of `sumTo` (21 bytes, shown in the stepper). `-XX:+PrintCompilation` on `Hot` (sumTo 3 → 4%/4, level-3 "made not entrant: not used") and on `Deopt` (total: 3 → 4 → "made not entrant: uncommon trap" → recompiled at 4; same sequence on two runs, different ids/timestamps). Pattern switch with `when`: JDK 17 no flags → "patterns in switch statements are a preview feature…"; 17 with `--enable-preview --release 17` → ": or -> expected"; 17-preview `&&` guard compiles, refuses to run without `--enable-preview` ("Preview features are not enabled"); JDK 25 compiles `when` with no flags and rejects `&&`. `-XX:AOTCacheOutput=hot.aot` → "AOTCache creation is complete: hot.aot 9175040 bytes"; `-XX:AOTCache` + `-Xlog:aot` → "Opened AOT cache". `jlink --add-modules java.base` → 50 MB vs 292 MB JDK. Flag defaults: TieredCompilation true, TieredStopAtLevel 4.
- Facts from source: level 1 is "C1 with full optimization (no profiling)", level 2 ≈30% faster than level 3 (source comment).
- Uncertain / judgement: "highlights" column for 21 includes virtual threads (from phase-2 concurrency research, A9). Vendor JRE packages still exist (phase-2 D8, ASSUME) — stated softly.
- Layout fix: the 5-column release table in a tableviz overflowed at 360 px (see open questions); split into a static highlights table + a 3-column tableviz.

### 1.2 Values & memory
- Runs: reset → `(0, 5)`; bump → 41; swap(Integer) → `a=1 b=2`; swap(Point) no effect; Integer 127 == true, 128 == false, equals true, Objects.equals true; −128 true, −129 false; Long 127 true/128 false; `int 128 == Integer 128` true; with `-XX:AutoBoxCacheMax=1000`, 128 and 1000 == true. NPE messages: `Cannot invoke "java.lang.Integer.intValue()" because the return value of "java.util.Map.get(Object)" is null`; local names only with `-g` (`"<local23>"` vs `"boxedNull"`). javap: `Integer.valueOf`, `intValue`, `Double.doubleValue`. javac 21: `[removal] Double(double) … marked for removal`; javac 25: `[deprecation] … has been deprecated`. `synchronized` on Integer: javac 25 `[identity] attempt to synchronize on an instance of a value-based class`; `-XX:DiagnoseSyncOnValueBasedClasses=2` logs it.
- Note: `AutoBoxCacheMax` shows default 128 in PrintFlagsFinal (C2 flag) while IntegerCache.high defaults to 127 (source); lesson only says the option controls the size.

### 1.3 OOP in Java
- Runs: a.speak() Woof; a.describe() Animal.describe (javac [static] warning); a.name "animal"; intro() "I say Woof"; super.speak() "..."; m(5) → m(long); n(5) → n(Integer); o(Object-typed) → o(Object); print(a) → print(Animal); Code p.33 → "Inside Parent", with Integer.valueOf(1) → "Inside child"; ClassCastException message; pattern instanceof; compile errors: "cannot find symbol", "inherits unrelated defaults for greet()", "overridden method is static", "attempting to assign weaker access privileges; was public". Diamond: override with InterfaceA.super → "Hi from A (chosen by Child)"; class wins → "Hello from Class"; more specific interface → "Woof"; private interface method works. CountingSet: inheritance 6 / composition 3. Stack.insertElementAt → `[sneaky, a, b]`.
- Uncertain: attribution of the counting-set example to *Effective Java* (marked `<span class="uncertain">`; book not retrieved, item numbers deliberately omitted).

### 1.4 Object contracts
- Runs: mutable key (names Rahul/Amit/Neha replace the notes' sample names): size 3; contains(new Student(x,1)) false; contains(rahul) true; remove(rahul) removes Amit; re-adding Amit gives two equal elements, size 3. Bucket contents and stored hashes read by reflection (`--add-opens java.base/java.util`) for the stepper. equals(Student) overload → HashSet size 2; equals without hashCode → size 2; instanceof symmetry break (true/false); Coordinate hash 1291 and map get works; record toString `StudentKey[name=Rahul, id=1]`; default toString `Class@hex`; subtraction comparator compare(MIN,1)=2147483647 and wrong sort; (int)(1000.5−1000.2)=0; TreeSet by (int) salary size 2; TreeSet by age size 1; BigDecimal equals false/compareTo 0/HashSet 2/TreeSet 1; identity hash equal before/after System.gc(); `comparingDouble(...).reversed().thenComparing(name)` → `[Al, Bo, Di, Cy]`.
- Facts: hashCode default 5, flag is EXPERIMENTAL in jdk-25-ga globals.hpp.
- The spec asked for a "mutable key" preset in the shared HashMap simulator; sim-hashmap.js has no such preset and is not assigned to this group, so the lesson uses a stepper built from the reflection dump and links to 3.3.

### 1.5 Strings
- Runs: "halo" cases (false/true/true/false/true; b.intern() true; final → true; new String(char[]) == false); Code p.6 "Hello" → true false true false true; immutability `java JAVA`; coder/bytes: hello 0/5, héllo 0/5, hello€ 1/12, 日本 1/4; with `-XX:-CompactStrings` all coder 1 (hello 10 bytes). StringBuilder 16 → 34 → 70 → 142 → 286; StringBuffer 16 → 34 → 70 → 142; `new StringBuilder("abc")` capacity 19. Notes' palindrome: `error: ';' expected`. Timings (illustrative, one laptop): += 33.9/96.4/453.1 ms vs builder 1.41/0.88/0.37 ms for n = 20k/40k/80k. javap: `invokedynamic … makeConcatWithConstants`. Text blocks: indentation, closing-delimiter effect (4 spaces kept), no trailing newline form, `\s`, stripIndent no-op on notes' example and on the "moved" block. `-XX:+UseStringDeduplication` accepted with G1 (dedup thread starts) and Serial. Exercise e1 → `true true false true`.
- Facts: JDK 18 release notes list Serial, **Parallel** and ZGC dedup support (phase-2 E listed Parallel as unchecked; now resolved).
- Uncertain (worded as "it depends", not as a number): object count of `new String("a")`.

## Fetch failures
- WebFetch of jls-15.html and jls-8.html returned only the first 100,000 characters (truncated, no §15.12.2 / §8.4.x bodies). Worked around by downloading the full pages with curl and grepping locally. No other failures.

## Open questions / for the coordinator
1. **Shared CSS bug (not fixed, out of my scope):** `.tv-stage` is a CSS grid; its child `.tv-table` keeps `min-width:auto`, so a wide tableviz table pushes the page wider than 360 px instead of scrolling inside `.table-wrap`. Suggested fix in css/widgets.css: `.tv-table { min-width: 0; }`. I avoided it by narrowing the table in 1.1.
2. Stepper step titles render in upper case (widget CSS), which makes code in titles misleading; I used plain-language titles. Consider `text-transform:none` for `.stepper-step-title` if code titles are wanted (the rule exists in widgets.css but something overrides it).
3. Spec 1.4 widget (HashMap simulator "mutable key" preset) would need a change to sim-hashmap.js; left to whoever owns that file.
