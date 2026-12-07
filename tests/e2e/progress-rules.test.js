// Regression test for the two rules in docs/statechart/LessonProgress.tla.
// Usage: node progress-rules.test.js
const { chromium } = require('playwright-core');
const path = require('path');
const URL = 'file:///' + path.join(__dirname, '..', '..', 'index.html').split(path.sep).join('/');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const R = []; const check = (n, ok, d) => R.push({ n, ok: !!ok, d: d || '' });

(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  const p = await (await b.newContext()).newPage();
  // CompleteOnlyIfWritten: a planned lesson offers no "Mark lesson complete".
  await p.goto(URL + '#/');
  const plannedId = await p.evaluate(() => LP.catalog.lessons.find(l => !l.built).id);
  await p.goto(URL + '#/lesson/' + plannedId); await p.waitForSelector('#lesson-title');
  check(`CompleteOnlyIfWritten: planned ${plannedId} has no complete button`, (await p.$('#doneBtn')) === null);
  // PerfectQuizClearsFlag: miss q1 twice (flagged), then a perfect attempt clears the flag.
  await p.goto(URL + '#/lesson/3.3'); await p.waitForSelector('.lesson-body');
  const r = await p.evaluate(() => {
    const all = LP.lessons.cached('3.3').quiz.map(q => q.id);
    LP.store.recordQuiz('3.3', all.length - 1, all.length, [all[0]], all);
    LP.store.recordQuiz('3.3', all.length - 1, all.length, [all[0]], all);
    const flagged = LP.store.isWeak('3.3');
    LP.store.recordQuiz('3.3', all.length, all.length, [], all);
    return { flagged, afterPerfect: LP.store.isWeak('3.3') };
  });
  check('PerfectQuizClearsFlag: same miss twice flags the lesson', r.flagged === true);
  check('PerfectQuizClearsFlag: a 100% attempt clears the flag', r.afterPerfect === false);
  await b.close();
  R.forEach(x => console.log((x.ok ? 'PASS ' : 'FAIL ') + x.n + (x.ok ? '' : '  -> ' + x.d)));
  const f = R.filter(x => !x.ok).length; console.log(`\n${R.length - f}/${R.length} passed`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
