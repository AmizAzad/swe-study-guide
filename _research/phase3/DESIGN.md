# Phase 3 — Design: visual style, wireframe, architecture

## 1. Visual style
- **Look.** Calm, reading-first and distraction-free. There are no decorative images, autoplay or animation-for-show. Content column is about 72ch.
- **Type.** Uses the system font stack: `system-ui, -apple-system, Segoe UI, Roboto, sans-serif`. Monospace is `ui-monospace, Cascadia Code, Consolas, monospace`. There are no webfonts, which keeps the page offline-safe and fast. Base size is 17px with a 1.65 line height. A font-size setting offers S, M, L and XL (15, 17, 19 and 21px).
- **Colour.** CSS custom properties on `:root` define neutral greys and one accent (indigo). Status colours are success green, warning amber and danger red. A dark theme redefines every token under `[data-theme="dark"]` and also follows `prefers-color-scheme` when the setting is "System". Every text/background pair must reach WCAG AA (4.5:1 for body text, 3:1 for large text and UI); this gets checked in Phase 5.
- **Callout boxes.** Each box has an icon, a text label and a left border, so colour is never the only signal. The types are:

  | Box | Purpose |
  |---|---|
  | 🎯 Objectives | What the lesson teaches |
  | 💡 Key idea | The core point |
  | ⚠️ Common mistakes | Many are taken from errors in the notes |
  | 🔬 Go deeper | Collapsible `<details>` for advanced detail |
  | 🕰️ Legacy | An old API or behaviour, and what replaced it |
  | 🎤 Interview angle | How the topic comes up in interviews |
  | ✅ Key takeaways | End-of-lesson summary |

- **Motion.** Transitions last 150ms or less. Widgets step manually by default and autoplay only on request. `prefers-reduced-motion` turns transitions and autoplay off.
- **Code.** Code blocks have a copy button, a language label and optional highlighted lines. "Buggy vs fixed" uses a side-by-side diff on desktop and stacked blocks on mobile.

## 2. Wireframe

**Mobile (320–767px)**
```
┌───────────────────────────────┐
│ ☰  SWE Study Guide   🔍  ⚙︎   │ sticky header (44px+ targets)
├═══════════════════════════════┤ overall progress bar (thin, top)
│ M6 › 6.7 Executors (Core·25m) │ breadcrumb + tier + time
│ ▸ On this page (TOC)          │ collapsible TOC
│ 🎯 Objectives …               │
│ section text …                │
│ [ interactive widget ]        │ full-width, scrollable inside if needed
│ ⚠️ Common mistakes …          │
│ ▸ 🔬 Go deeper                │
│ ✅ Takeaways                  │
│ Practice: [Quiz][Cards][Ex.]  │ tabs
│ 📝 My notes  ☆ Bookmark       │
│ Sources (PDF p.. / web links) │
│ [Mark complete ✓]             │
│ ‹ Prev          Next ›        │
└───────────────────────────────┘
☰ opens a drawer with the module tree (✓ done, ● current, ⚑ weak); focus is trapped; Esc closes it.
```

**Tablet (768–1199px):** the same column layout with wider margins. The sidebar stays a drawer.

**Desktop (≥1200px)**
```
┌──────────────────────────────────────────────────────────────────────┐
│ ☰ SWE Study Guide   [ 🔍 Search lessons…        ]  42% ▓▓▓░  ☀︎/☾  A± │
├══════════════════════════════════════════════════════════════════════┤
│ Sidebar (collapsible)  │  Lesson content (72ch)        │ On this page │
│ ▾ I Java foundations   │  breadcrumb · tier · time     │ • Intro      │
│   ✓ 1.1 How Java runs  │  🎯 Objectives                │ • Pools      │
│   ● 1.2 Values & mem   │  …                            │ • Rejection  │
│   ⚑ 1.3 OOP            │  [widget]                     │ • Practice   │
│ ▸ II Engineering       │  …                            │ (sticky,     │
│ ▸ III Data …           │  Practice · Notes · Sources   │  scroll-spy) │
│ ─────────              │  ‹ Prev            Next ›     │              │
│ Review · Cheat sheets  │                               │              │
│ Glossary · Legacy map  │                               │              │
└──────────────────────────────────────────────────────────────────────┘
```

**Other pages**
- **Home:** "Continue where you left off" button, overall progress ring, per-module bars, weak-topic list, due flashcards count, bookmarks.
- **Review hub:**
  - spaced-repetition flashcards, due-first
  - mixed quiz, weighted toward weak lessons
  - timed mode
- **Cheat sheets:** one printable sheet per module.
- **Glossary:** A–Z.
- **Legacy → current map**
- **What to study next**
- **Sources**
- **Settings:** theme, font size, export/import progress as a JSON file, reset.

## 3. Technical architecture (no build step; opens from `index.html` on file://)
```
learning-page/
  index.html            app shell + <noscript> message
  css/  base.css (tokens, layout) · components.css · widgets.css · print.css
  js/   app.js (hash router, render) · store.js (localStorage wrapper, try/catch, in-memory fallback)
        nav.js · search.js · quiz.js · flashcards.js · glossary.js · notes.js · progress.js
        widgets/ stepper.js · statemachine.js · sim-*.js · algoviz.js · calc.js · codecompare.js · decision.js · tableviz.js
  content/ catalog.js (module/lesson metadata: ids, titles, tiers, minutes, keywords, prereqs; always loaded)
           lessons/mNN/<id>.js (each calls LP.registerLesson({...}); lazy-loaded)
           glossary.js · legacy-map.js · cheatsheets/*.js · next-steps.js
  assets/  svg/ · vendor/highlight/ (local copy, BSD-3)
  SOURCES.md · README.md · _research/ (phase notes, not loaded by the page)
```
- **Why lessons are scripts, not JSON.** Browsers block `fetch()` on `file://`, but `<script src>` injection works. Lessons load lazily when opened. Full-text search loads every lesson script the first time someone searches and shows a progress indicator. It then builds an in-memory index. Title and keyword search uses `catalog.js` and works instantly.
- **Routing.** Hash routes (`#/lesson/6.7`, `#/review`, …) work offline, and the back button behaves.
- **Libraries.**
  - **Bundled:** highlight.js, copied into `assets/vendor` (core plus java, sql, xml, yaml, json, bash and properties, about 60KB). Syntax colouring clearly helps readability, and a local copy keeps the page offline.
  - **Not used:** Mermaid (about 1MB) and sql.js (WASM, about 1MB). Diagrams are hand-written SVG, and SQL result tables are precomputed in TableViz.
- **Storage** (`localStorage` key `swe-guide:v1`; one JSON blob, versioned):
  - progress: completed lesson ids, last visited lesson and scroll position
  - quiz attempts per lesson (score, date, wrong item ids)
  - flashcard Leitner box and due date per card
  - notes per lesson; bookmarks
  - settings
  - If storage throws or is unavailable, the page keeps state in memory and shows a small "progress won't be saved" notice. Export and import of progress as a JSON file are available.
- **Spaced repetition** uses a 5-box Leitner system with intervals of 0, 1, 3, 7 and 14 days. "Knew it" moves a card up one box and "Didn't" sends it back to box 1. "Mark as known" moves it to box 5. Cards are ordered due-first, then lowest box, then shuffled.
- **Weak topics.** A lesson is weak if its latest quiz score is under 70%, or it has two or more misses on the same item. Weak lessons are flagged ⚑ in the sidebar and on Home, and the mixed quiz weights them twice as heavily.
- **Lesson completion** is manual, via "Mark complete". Once a quiz is passed (70% or more), the lesson suggests marking itself complete.
- **Top progress bar.** The thin bar shows reading progress for the current page. The header shows overall course %.

## 4. Lesson data schema (authoring contract)
```js
LP.registerLesson({
  id: "6.7", module: 6, title: "Executors & thread pools", tier: "C", minutes: 25,
  prereqs: ["6.1","6.6"],
  objectives: ["…"],
  sections: [{ id: "pools", title: "…", html: "…", widget: {type:"sim", name:"threadpool", config:{…}} }],
  callouts: inline in html via <aside class="callout mistake|legacy|interview|keyidea">,
  goDeeper: inline <details class="deeper">,
  takeaways: ["…"],
  quiz: [{ id:"q1", type:"mcq|tf|fill|scenario", prompt:"…", choices:[…], answer:…, accept:["…"], explain:"…", src:"R:concurrency#12" }],
  flashcards: [{ id:"f1", front:"…", back:"…" }],
  exercises: [{ id:"e1", prompt:"…", hint:"…", solution:"…" }],
  glossary: ["happens-before", …],        // terms marked with <dfn data-g="…">
  sources: [{ kind:"pdf", file:"Java_29Dec25.pdf", pages:"28–33", note:"corrected" },
            { kind:"web", title:"…", url:"…", retrieved:"2026-12-02" }]
});
```
Every factual claim maps to an entry in `sources`. Anything uncertain is marked inline with `<span class="uncertain">`.

## 5. Interactive widget catalogue (shared engines, so 163 lessons stay buildable)
| Code | Engine | What it does | Example uses |
|---|---|---|---|
| W1 | **Stepper** | Steps through SVG frames with captions; prev/next/play; keyboard ←/→ | DispatcherServlet flow, bean lifecycle, TLS 1.3 handshake, OAuth2 PKCE, saga with compensation, Raft election, class loading |
| W2 | **StateMachine** | Clickable states and transitions; shows legal operations, rejects illegal ones with an explanation | Thread states, JPA entity lifecycle (with legacy toggle), circuit breaker, transaction states, TCP states |
| W3 | **Simulators** | Custom models with a control panel, SVG view and event log | HashMap buckets/resize/treeify, ArrayList growth, LRU cache, thread pool queueing/rejection, GC generations, isolation-anomaly lab, @Transactional propagation, N+1 query counter, Kafka partitions & consumer-group rebalance, acks × min.insync failover, token bucket, consistent-hash ring, cache-aside & stampede |
| W4 | **AlgoViz** | Array, tree or graph renderer driven by step traces | Sorting, binary search, linked-list ops, BST/AVL/red-black rotations, heaps, trie, segment tree, BFS/DFS, Dijkstra, topological sort, union-find, MST |
| W5 | **Calculator** | Form plus formula with a worked explanation | Back-of-envelope estimation, error budget, B+tree height/fan-out, Kafka partition count, pool sizing (with caveats) |
| W6 | **CodeCompare** | "Spot the bug": shows buggy code, reveals the fix and explanation | Every buggy PDF program, broken double-checked locking, `==` vs `equals`, self-invocation |
| W7 | **DecisionTree** | Answer questions and get a recommendation with its trade-offs | Which collection, which GC, which pattern, SQL vs NoSQL, Kafka vs RabbitMQ, MVC vs WebFlux |
| W8 | **TableViz** | Precomputed tables with row highlighting and step-through | Joins incl. NULLs, GROUP BY, window functions, normalization steps, index scans |

## 6. Build plan for Phase 4 (proposed)
1. **Shell first, for CHECKPOINT 4a.** Covers layout, navigation, router, theme, font size, store, search (catalog level), Home and Settings, the print stylesheet, and a placeholder lesson.
2. **Template lesson, for CHECKPOINT 4b.** One complete lesson, 3.3 HashMap internals, chosen because it exercises the Simulator, CodeCompare, quiz, flashcards, glossary and sources. Wait for approval.
3. **Remaining lessons by part.** NEW-tagged lessons get just-in-time research first, under the Phase 2 rules. Each part is reviewed before moving on.
4. **Reference pages last:** cheat sheets, glossary, legacy map, what's next, sources.
