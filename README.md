# SWE Study Guide

An offline, interactive study guide for mid-level and senior Java backend engineers. It covers Java, the JVM, concurrency, data structures, databases, Spring, distributed systems and system design. It began as nine PDF study notes (`docs/Study_29Dec2025/`) and was rebuilt from cited sources. Every Java behaviour in the lessons was checked by running it on JDK 25.

**Status (2026-12-10):** 77 of 163 lessons are written: the Core lessons of Part I (Java foundations), Part II (patterns, testing, build & delivery) and Part III (databases, NoSQL, JPA & transactions), plus template lesson 3.3. The rest of the outline appears in the sidebar as *planned*.

## Open it
Double-click `index.html`. No server, build or internet connection is needed. Progress, quiz results, flashcard schedule, notes and bookmarks are stored in your browser only. Use **Settings → Export** to keep a copy or move them to another browser.

## Layout
| Path | What |
|---|---|
| `index.html`, `css/`, `js/` | App shell, styles, quiz/flashcard engines, widgets (`js/widgets/`) |
| `content/catalog.js` | Every lesson: id, title, tier (Core/Senior/Elective), minutes, prerequisites, `built` flag |
| `content/lessons/mNN/<id>.js` | One file per lesson (template: `m03/3.3.js`) |
| `content/glossary.js` | Glossary terms used by `<dfn data-g="…">` tooltips |
| `_research/` | Inventory, research (sources, retrieval dates, verdicts), outline, authoring brief |
| `docs/` | Original PDFs (read-only) and the statechart model below |
| `tests/` | Lesson validator, glossary merge tool, browser tests |

## Add or change a lesson
1. Follow `_research/phase4/AUTHORING.md`, and copy the structure of `content/lessons/m03/3.3.js`.
2. Preview a lesson that isn't marked built yet with `index.html?dev=1#/lesson/<id>`.
3. Put new glossary terms in `_research/phase4/glossary-<name>.json`, then run `node tests/merge-glossary.js --write`.
4. Set `"built": true` for the lesson in `content/catalog.js`.
5. Check:
   ```bash
   node tests/validate-lessons.js <id>          # structure, quiz keys, sources, HTML, glossary
   cd tests/e2e && npm install && npm test      # Chrome at 360/1280 px; plays every quiz to 100%
   ```

## Lesson progress statechart
How one lesson moves through the states a learner sees. The diagram is generated from a TLA+ model, `docs/statechart/LessonProgress.tla`, which the TLC model checker explored exhaustively: 35 states, every rule held.

```mermaid
---
title: "One lesson, from the learner’s side"
---
stateDiagram-v2
  direction LR
  s0: Planned lesson (not written yet)
  s1: Open, quiz not taken
  s2: Completed ✓, quiz not taken
  s3: Open, quiz passed
  s4: Open, flagged ⚑ for review
  s5: Completed ✓, quiz passed
  s6: Completed ✓, flagged ⚑ for review
  [*] --> s0
  [*] --> s1
  s1 --> s2: you press Mark complete
  s1 --> s3: quiz#58; all correct
  s1 --> s4: quiz#58; you miss a question
  s2 --> s1: you press undo
  s2 --> s5: quiz#58; all correct
  s2 --> s6: quiz#58; you miss a question
  s3 --> s5: you press Mark complete
  s3 --> s4: quiz#58; you miss a question
  s4 --> s6: you press Mark complete
  s4 --> s3: quiz#58; all correct
  s5 --> s3: you press undo
  s5 --> s6: quiz#58; you miss a question
  s6 --> s4: you press undo
  s6 --> s5: quiz#58; all correct
```

**Rules the model checks**
- *CompleteOnlyIfWritten*: only a written lesson can be marked complete.
- *PerfectQuizClearsFlag*: after a quiz attempt with every answer correct, the lesson is never flagged ⚑.

**Bugs it found (fixed 2026-12-07; regression test `tests/e2e/progress-rules.test.js`)**
1. **CompleteOnlyIfWritten.** Path: *Planned lesson → you press Mark complete → planned lesson counted as completed* (overall progress showed 1%). Fix: the button appears only on written lessons (`js/lesson.js`).
2. **PerfectQuizClearsFlag.** Path: *quiz not taken → you miss a question → you miss the same question → all correct → still flagged ⚑*. Miss counts never reset. Fix: answering a question correctly clears its miss count (`js/store.js`, `js/quiz.js`).

**What the model leaves out**
- It models one lesson with a two-question quiz, so the 70% pass mark means "all correct". Real quizzes have 8–10 questions, where one miss can still pass while repeated misses on the same question still flag the lesson.
- Each modelled attempt asks every question. Mixed review quizzes ask a subset, and only the questions they ask update miss counts.
- Miss counts are capped at 3 to keep the search finite.
- Bookmarks, notes and flashcards are not modelled.

Regenerate the chart with:
```bash
cd docs/statechart && node ../../.loopstack/statechart.js LessonProgress.tla --view view.mjs --out out
```
This needs Java 11+ and TLA+ tools 1.7.4 (`~/.loopstack/tla2tools.jar`).

## Sources
Each lesson lists its own sources (PDF file and page, or web link with retrieval date). The full research record is in `_research/phase2/SOURCES_INDEX.md`.
