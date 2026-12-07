# Phase 4 — Lesson authoring brief (read fully before writing)

You are writing lessons for an offline, interactive study guide for **mid-level and senior Java backend engineers**. The user approved the outline (`../phase3/OUTLINE.md`) and the template lesson **3.3** (`content/lessons/m03/3.3.js`). Every lesson must match 3.3's structure, depth and quality bar. Read 3.3 in full first.

Paths are relative to the project root (PROJECT, the folder holding `index.html`) unless absolute. The project moved on 2026-12-07; `learning-page/` no longer exists.
- PROJECT = `C:\Users\amiz.azad\Downloads\Amiz Azad\Personal projects\swe-study-guide\swe-study-guide`
- SCRATCH = `C:\Users\AMIZ~1.AZA\AppData\Local\Temp\claude\08f649cf503a79af\061def44-0bf6-43e2-925a-36de61108fbc\scratchpad`
- JDK 25 = `$USERPROFILE/.jdks/jdk-25.0.5.1+2/bin/` (`java`, `javac`). The default `java` on PATH is 17; don't use it for verification.

## 1. Inputs for each lesson
1. **Spec**: `../phase3/lessons-partN.md`. It gives the objectives, key ideas, worked example, widget, common mistakes, legacy notes, "go deeper", interview angle, practice set and sources. Treat it as a starting point and improve on it.
2. **Facts**: `../phase2/<cluster>.md`. Sections A–F hold verified facts, verdicts on the PDF claims, and numbered sources with URLs and retrieval dates.
3. **The notes' errors and PDF pages**: `../phase1/<File>.md`. The extracted PDF text is in `SCRATCH/text/*.txt`. Never touch `PROJECT/docs/Study_29Dec2025/`.
4. **Decisions**: `../phase3/OUTLINE.md`, the "Design decisions" section. For example: tree height is counted in edges; testing Spring Boot is lesson 14.8; Employee examples use our own dataset; the thread-pool sizing formula needs a source or an "unverified" badge.

## 2. Hard rules
- **Don't invent facts.** Every factual claim must come from a phase-2 source, a source you research now, or code you ran. If something can't be confirmed, wrap it in `<span class="uncertain">…</span>` or leave it out.
- **NEW-tagged topics** (marked NEW in OUTLINE.md, or "(to research)" in the spec): research them now from primary or authoritative sources. That means official docs, specs, RFCs, JEPs, papers, or the original author's site. Run a separate search per subtopic. Paraphrase everything; quotes stay under 25 words. Record each source's URL and retrieval date (today: **2026-12-07**). Log every fetch failure in your notes file; never skip one silently.
- **Run code before teaching it.** Compile and run every Java snippet whose output, behaviour, or exception you state, on **JDK 25**. Put the programs in `SCRATCH/verify/<lessonId>/`. Every number in a worked example, quiz answer or exercise solution must come from a run or a cited source. Add a source entry `{ kind:'note', title:'Verified by running', note:'… on Temurin 25.0.5.1, 2026-12-07' }`.
- **Generate algorithm traces by running code.** AlgoViz frames must come from running the algorithm (JS or Java) and dumping its states, never from hand-written frames.
- **Teach current versions.** Teach Java 25 LTS with JDK 27 as the latest release. Old APIs from the notes go in a `callout legacy` box with the version that removed or replaced them.
- **Privacy and safety.** Never reproduce the author's local file path (Java PDF p48) or personal data. Replace offensive sample data (e.g. the names in DP p12).
- **Write like a good teacher.** Use plain language, an analogy where it helps, real examples, and short paragraphs. Never use a term before explaining it. Link back to earlier lessons ("see lesson 1.4") rather than re-teaching them, and to later ones as "covered in 6.6".
- **Shared files are off limits.** Don't edit `content/catalog.js`, `content/glossary.js`, `js/*.js`, `css/*`, `index.html`, or other agents' lessons. The only exception is a `js/widgets/sim-*.js` file you are explicitly assigned.

## 3. Lesson file format
Path: `content/lessons/mNN/<id>.js`, where NN is the two-digit module number (e.g. `m01/1.4.js`). Copy the shape of 3.3.
```js
LP.registerLesson({
  id, title, objectives:[…3–6],
  sections:[ { id:'kebab-id', title, html:`…`, widget?:{…} | widgets?:[{…},{…}] } ],  // ≥ 3 sections
  takeaways:[…≥3], quiz:[…8–10], flashcards:[…8–12], exercises:[…2–3], sources:[…]
});
```
- Write HTML in template literals. Escape `<`, `>` and `&` inside code (e.g. `List&lt;String&gt;`). Code blocks are `<pre><code class="language-java|sql|xml|yaml|json|bash|properties">`.
- Section ids `takeaways`, `practice` and `notes` are reserved.
- **Required elements** (the validator enforces them):
  - at least one `<div class="callout"><span class="callout-title">Worked example: …</span>`
  - at least one widget
  - `<aside class="callout mistake">`
  - `<details class="deeper"><summary>🔬 Go deeper: …</summary><div>…</div></details>`
  - `<aside class="callout interview">`
  - `<aside class="callout legacy">` wherever something changed between versions
- **Quiz items:**
  - Mix `mcq` (with `choices` and an `answer` index), `tf` (boolean `answer`), `fill` (string `answer` plus `accept` variants) and `scenario` (`stem`, then the same fields as mcq).
  - Include at least 1 scenario, 1 tf and 1 fill.
  - Choices are shuffled, so never use "all/none of the above" or "both A and B".
  - Fill answers must be short and unambiguous (a number, keyword or method name).
  - Every item has an `explain` that teaches.
- **Sources:**
  - `{kind:'pdf', file:'Java_29Dec25.pdf', pages:'28–33', note:'corrected'}`
  - `{kind:'web', title, publisher, url:'https://…', retrieved:'YYYY-MM-DD'}` (at least 2)
  - plus the "Verified by running" note.

## 4. Widgets (each lesson needs at least one; spec format is in each engine file's header comment)
| type | file | use for |
|---|---|---|
| `stepper` | js/widgets/stepper.js | processes and flows (frames of inline SVG/HTML plus captions). SVG: use `currentColor`, include `<title>`, keep it ≤ 640 px wide |
| `statemachine` | js/widgets/statemachine.js | lifecycles: legal and illegal transitions with explanations |
| `algoviz` | js/widgets/algoviz.js | array, linked-list, tree or graph algorithms, with frames from real runs |
| `calc` | js/widgets/calc.js | numeric reasoning (sizing, capacity, complexity growth); `compute` is a function in the spec |
| `decision` | js/widgets/decision.js | "which should I choose?" |
| `tableviz` | js/widgets/tableviz.js | tabular before/after views, comparison tables with highlights |
| `codecompare` | js/widgets/codecompare.js | "spot the bug": buggy PDF code vs the fix (see 3.3) |
| `sim` + `name` | js/widgets/sim-<name>.js | **only the assigned bespoke simulators** (follow `sim-hashmap.js`: a faithful model, controls, scenarios with Step/Run all, an aria-live log, a `slot.<name>State()` test hook, 44 px targets, keyboard support, no overflow at 360 px) |

Spot-the-bug comparisons are a great fit wherever the notes have buggy code.

## 5. Glossary
Mark key terms with `<dfn data-g="key">term</dfn>`. Existing keys are in `content/glossary.js`; reuse them. Put **new** terms in your own JSON file, `_research/phase4/glossary-<group>.json`, shaped `{ "key": { "term": "...", "def": "one or two plain sentences", "lessons": ["1.4"] } }`. Don't edit glossary.js.

## 6. Validate before you finish (both must pass)
```bash
cd "$PROJECT"
node tests/validate-lessons.js --glossary _research/phase4/glossary-<group>.json <ids…>
NODE_PATH="$SCRATCH/e2e/node_modules" node tests/e2e/lessons.test.js <ids…>
```
The e2e test opens each lesson (using `?dev=1`) at 360 px and 1280 px. It checks for console errors, horizontal scroll, widget mounting and 44 px targets, then **plays the quiz from your answer key and expects 100%**. Fix every failure. For a bespoke sim, also write `tests/e2e/sim-<name>.test.js`, which checks its model against verified results, as `lesson33.test.js` does for HashMap.

## 7. Notes and report
Write `_research/phase4/notes-<group>.md` with:
- per lesson: sources added (URL plus retrieval date), verification programs run and their key outputs, uncertain items
- every fetch failure
- open questions

Your final reply (≤ 200 words) covers: lessons written, validator and e2e results, new sources count, fetch failures, uncertain items, and the glossary file path.
