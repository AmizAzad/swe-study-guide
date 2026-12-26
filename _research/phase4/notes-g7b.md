# Phase 4 notes — group g7b (lessons 7.4, 7.5, 7.7)

Date: 2026-12-08 (retrieval date for every source fetched in this phase). JDK for every run: Temurin 25.0.5.1 (`$USERPROFILE/.jdks/jdk-25.0.5.1+2`).
Programs live in `SCRATCH/verify/<lessonId>/` with their outputs in `*.out` next to them. Fetched pages (HTML + stripped text) are in `SCRATCH/web7b/`.
Facts not re-fetched come from `_research/phase2/patterns-microservices.md` (retrieved 2026-12-02) and are cited with that date.

## Files written
- `content/lessons/m07/7.4.js`, `7.5.js`, `7.7.js`
- `_research/phase4/glossary-g7b.json` (21 new terms)
- No bespoke simulator. Widgets: 7.4 statemachine + 2 steppers + codecompare; 7.5 3 steppers + codecompare; 7.7 codecompare + stepper.

## New sources (fetched 2026-12-08)
7.7 (NEW topic):
1. Fowler & Beck, "Bad Smells in Code" (Refactoring 2nd ed. ch. 3), InformIT excerpt, 24 pages (`&seqNum=1..24`) — https://www.informit.com/articles/article.aspx?p=2952392 — smell list (24) and smell → refactoring pairs; quotes kept < 25 words.
2. Catalog of Refactorings — https://refactoring.com/catalog/ — 2nd-edition names and aliases.
3. refactoring.com pages: extractFunction, moveFunction, replacePrimitiveWithObject, replaceConditionalWithPolymorphism, introduceParameterObject, splitPhase, extractClass, splitVariable, changeFunctionDeclaration (all `https://refactoring.com/catalog/<name>.html`).
4. Fowler, Definition Of Refactoring — https://martinfowler.com/bliki/DefinitionOfRefactoring.html
5. Fowler, Code Smell — https://martinfowler.com/bliki/CodeSmell.html
6. Fowler, Changes for the 2nd Edition of Refactoring (2018-09-05) — https://martinfowler.com/articles/refactoring-2nd-changes.html — first→second edition name table (legacy callout).
7. Fowler, Opportunistic Refactoring — https://martinfowler.com/bliki/OpportunisticRefactoring.html
8. D. Sato, Parallel Change — https://martinfowler.com/bliki/ParallelChange.html
9. M. Feathers, Characterization Testing (2016-08-08) — https://michaelfeathers.silvrback.com/characterization-testing
10. Google eng-practices, What to look for in a code review — https://google.github.io/eng-practices/review/reviewer/looking-for.html — naming, comments explain why, don't mix style and functional changes.
11. IntelliJ IDEA 2026.3 help: Code refactoring — https://www.jetbrains.com/help/idea/refactoring-source-code.html ; Extract method — https://www.jetbrains.com/help/idea/extract-method.html (shortcuts, preview, record extraction since Java 16).
12. Ellnestam & Brolund, What is the Mikado Method? (Methods & Tools) — https://www.methodsandtools.com/archive/mikado.php ; Manning livebook ch. 3 — https://livebook.manning.com/book/the-mikado-method/chapter-3 (guideline list only).
13. JLS SE 25 §3.10.7 Escape Sequences — https://docs.oracle.com/javase/specs/jls/se25/html/jls-3.html (`\s` = space).
7.4 / 7.5 (re-fetched to confirm wording):
14. Jakarta Servlet 6.1 Filter, FilterChain, HttpServlet javadoc (jakarta.ee).
15. Java SE 25 javadoc: Observable, Iterator, AbstractList, FileVisitor, Flow, PropertyChangeSupport, Runnable.
16. Spring Framework reference: JDBC core classes (callbacks); ApplicationContext events ("essentially ... the standard Observer design pattern", synchronous by default, `@Order`); SpEL evaluation (security considerations, compilation).
17. Azure Architecture Center, Publisher-Subscriber.
18. JLS SE 25 ch. 14 (§14.11.1.1 exhaustive switch blocks; MatchException); Oracle Java 25 language guide, Pattern Matching with switch.
19. Fowler, InversionOfControl — template method given as an IoC example (wording in 7.4 corrected to match: "an example of", not "the simplest form of").

New sources this phase: 19 entries above (about 40 URLs counting each refactoring page, smell page and javadoc separately).

## Per lesson: verification programs and key outputs

### 7.4 (`verify/7.4`)
- `StrategyDemo.java`: notes' payment strategies (UPI id replaced by `demo@upi`); fee map on 10,000 cents IN 0, US 320, DE 175, FR → IllegalArgumentException "no fee policy for FR"; Comparator: natural [banana, fig, kiwi, pear], by length [fig, kiwi, pear, banana].
- `StateDemo.java` + `StateIllegal.java`: fan output as in the notes; enum OFF→LOW→HIGH→OFF→LOW; all 16 (state, action) pairs of the DocState enum, e.g. "Cannot approve a document in DRAFT", "Cannot publish a document in IN_REVIEW", "Cannot submit a document in PUBLISHED"; sealed version: `Approved[approver=sam]`, "Cannot approve from Draft[]".
- `TemplateDemo.java`: card/UPI processor logs; P3 "amount must be positive: 0"; AbstractList Range `[3, 4, 5, 6]`, contains(5) true, indexOf(6) 3, subList(1,3) [4, 5], sum 18, equals List.of true, add → UnsupportedOperationException.
- `OverrideFinal.java` (javac): "process() in Sneaky cannot override process() in Processor / overridden method is final".
- `CommandDemo.java`: the 9 stack states used for the stepper; `Ex2.java`: exercise e2 → final level 100, undo=[On], redo=[Dim(60)].
- `ChainDemo.java`: notes' logger output (3 lines) plus 24 variant rows (order × match × forward × level). Key: exact/always-forward DEBUG visits 3, writes 1; exact/stop visits 2, same output; threshold/always-forward DEBUG writes INFO+DEBUG; threshold/stop order I>D>E ERROR writes only INFO; order E>D>I writes ERROR.
- `FixedLogger.java`: CONSOLE: user signed in / FILE: cache miss / ERROR (pager + file): payment failed.
- `AuthFilter.java`: compiled against jakarta.servlet-api 6.0.0 (local Maven repo).

### 7.5 (`verify/7.5`)
- `ObserverDemo.java`: post before registration → nobody; duplicate register ignored; unregister middle during notify (ArrayList) → [A, B], no exception (C skipped); unregister last → [A, B, C] then CME; CopyOnWriteArrayList → [A, B, C] both cases; PropertyChangeSupport fires 2 events for 3 sets (equal value not fired); Flow/SubmissionPublisher → event-1, event-2, complete.
- `UsesObservable.java` (javac -Xlint:deprecation): 3 deprecation warnings ("Observable in java.util has been deprecated", "Observer in java.util has been deprecated").
- `IteratorDemo.java`: notes' iterator returns null after the end → NPE on use; fixed Shelf: NoSuchElementException "no more books"; remove() → UnsupportedOperationException "remove"; ArrayList iterator past end → NoSuchElementException; remove in for-each → CME; removeIf → [b, c].
- `MediatorDemo.java`: 5499 / 5000 / 6299 (coupon disabled for express) / 5000.
- `MementoDemo.java`: shallow undo keeps ink (coupon reverted); deep undo restores [pen x2]; history cap 50 after 60 edits; 50 undos leave 10 items.
- `VisitorDemo.java`: accept/visit trace; total tax 15; TotalVisitor 160; sealed switch 15. `GiftWrap.java` (javac): "the switch expression does not cover all possible input values". `Ex2Wrap.java`: tax 17, total 180.
- `WalkDemo.java`: SKIP_SUBTREE on target → files=2 bytes=17.
- `InterpreterDemo.java`: true / false / false / false (short-circuit) / "unknown variable tier".
- `SpelDemo.java` (spring-expression 7.1.0 + spring-core 7.1.0 + commons-logging 1.3.5 + jspecify 1.0.0): AST `((#cartTotal > 100) and (#tier == 'GOLD'))`, root `OpAnd`; same three answers; `T(java.lang.Runtime)` in SimpleEvaluationContext → SpelEvaluationException EL1005E "Type cannot be found".

### 7.7 (`verify/7.7`)
- `Words.java` (v0 notes' code, v1 Extract Function, v2 pipeline, v3 fix) + `WordsCharacterizationTest`/`WordsFixedTest`, run with JUnit 6.1.3 (jupiter + platform launcher, opentest4j 1.3.0, apiguardian 1.1.2, jspecify 1.0.0) via `RunTests.java`: v0/v1/v2 10/10; v3 7/10 (3 exception tests fail); fixed suite 6/6.
- `Extras.java` + `Tr.java`: v0("") message "Range [0, 1) out of bounds for length 0"; trim vs joining on "\u0001abc def" → "abc Def" vs "\u0001abc Def"; Turkish default locale upper-cases i → U+0130; reverseNumber prints "Reversed number of 0 is: 321"; reverse(120)=21, reverse(-45)=0, reverse(1534236469)=1056389759.
- `WordCase.java` (final version shown in the lesson): all expected outputs incl. tab → "Hello World"; tr locale → U+0049 with Locale.ROOT.
- `Smells.java`: every before/after pair equal (ACME 9450/1050, Bo 999/0, lineTotal 900, delivery 499/1024/0, January 3000, primitive add 800, Money 750 INR, "cannot add USD to INR").
- `Rename.java`: both reversals "dlroW olleH"; reverseChars breaks a surrogate pair, StringBuilder.reverse keeps it.
- `SealedDelivery.java` / `EnumDrone.java` (javac): "the switch expression does not cover all possible input values"; "<anonymous EnumDrone$Delivery$4> is not abstract and does not override abstract method label() in Delivery"; with label added: DRONE 1499 within 2 hours.
- Side observation (used in 7.7 "Go deeper"): a Java file written through a shell heredoc lost one backslash, turning `split("\\s+")` into `split("\s+")`; it compiled and split on spaces only (tab kept). Confirmed against JLS §3.10.7.

## Corrections of the notes applied
- DP p24–25 Q19 (Context stores no strategy) — mistake callout + quiz q1.
- DP p28 Q20 (State follows OCP) — mistake callout with sealed-switch nuance.
- DP p29–31 Q21 (CoR definition vs always-forward code) — stepper + codecompare + quiz q7/q8; Q22 try/catch analogy — mistake callout.
- DP p32 Q23 (Observable) — legacy callout; Q24 (Observer = pub/sub) — stepper frame + quiz q2; Q25 (javax listeners, "EventListener in Swing") — legacy callout.
- DP p35 Q26 (next() returns null) — codecompare + quiz q4.
- Code p1–2 B8, p3 B29, p6–7 B13 — 7.7 smell spotter and worked example; Code p7 `boolean f` used for naming.
- Privacy: the notes' UPI id and the observer name (author's own name) replaced; no personal data reproduced.

## Uncertain / not verified
- No `<span class="uncertain">` was needed: every stated fact is from a fetched source or a run.
- Spring Statemachine vs hand-rolled enum (spec "to research if included"): not researched; 7.4 only says a dedicated engine "may pay for itself" without naming products.
- Robert C. Martin's *Clean Code* and Feathers' *Working Effectively with Legacy Code* (books) were not fetched; 7.7 makes no claims from them (Feathers' claims come from his 2016 article).
- "Servlet 6.1 is current" and "Spring 6+/Boot 3+ require jakarta" come from phase-2 (retrieved 2026-12-02), not re-checked.
- Wikipedia (Visitor/Mediator/Memento) and OpenRewrite sources are phase-2 citations (2026-12-02).

## Fetch failures and insufficient pages
1. https://docs.oracle.com/en/java/javase/25/language/sealed-classes-and-interfaces.html — redirected to the JDK 26 documentation home page (no content). Recovery: JLS ch. 14 + compiler runs.
2. https://docs.oracle.com/en/java/javase/25/language/pattern-matching-switch.html — fetched, but exhaustiveness/MatchException text lives on sub-pages not fetched (insufficient, not an error). Recovery: JLS §14.11.1.1 and §14.11.3.
3. Thoughtworks sample chapter of *Refactoring* (mentioned by InfoQ) — not found by search. Recovery: the official InformIT excerpt of ch. 3.
4. https://livebook.manning.com/book/the-mikado-method/chapter-3 — only the chapter preview (guideline headings) is public. Recovery: Methods & Tools article by the authors.
5. First attempt to run SpelDemo/JUnit failed because of POSIX paths in a Windows classpath (tooling, not a fetch); fixed with `cygpath -w`.

## Open questions
- 7.6 (anti-patterns) will cover Speculative Generality in more depth; 7.7 only lists it in the smell table. The 7.6 author may want to link back to 7.7.
- 7.4 and 7.5 link to 7.1–7.3 (group g7a) by lesson number only; g7a glossary keys (e.g. `ocp`, `facade-pattern`) were not used as `<dfn>` because the validator accepts one pending glossary file at a time.
