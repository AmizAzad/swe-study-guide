# Learnings
One line per non-obvious lesson. Read at intake of L2+ tasks.
- 2026-12-07 learning-page: Chrome blocks fetch() and ES-module scripts on file:// — load lesson/widget content via classic <script> injection, never JSON fetch or import.
- 2026-12-07 learning-page: closed <details> stay hidden in print even with display:block !important — need details::details-content + beforeprint/afterprint opening.
- 2026-12-07 learning-page: re-run research claims before teaching them — "Math.abs(MIN_VALUE) % N gives a negative index" is only true when N doesn't divide 2^31 (N=4 → 0).
- 2026-12-07 learning-page: grid/flex children with long <select> options blow out mobile width — use grid-template-columns: minmax(0,1fr) and width:100% on selects.
- 2026-12-07 learning-page: never write JS regex/escapes via node -e inside bash double quotes — \b became a literal backspace byte (0x08) in lesson.js; edit JS with the Edit tool and grep for control bytes after scripted edits.
- 2026-12-07 learning-page: model-checking the progress flow (/statechart) found 2 real bugs tests missed (complete on unwritten lesson; weak flag never cleared) — model user-facing state rules early.
- 2026-12-10 learning-page: don't trust an e2e run taken while authoring agents are editing shared files (catalog/glossary) — shell test failed 3/52 mid-edit, passed 52/52 after; run the gate suite only once all agents report.
- 2026-12-10 learning-page: recorded-run sims (isolation 72 runs, propagation 5,040 runs) beat hand-written models — the recordings settled an open research question (InnoDB RR lost update) and caught NESTED being unsupported under JpaTransactionManager.
