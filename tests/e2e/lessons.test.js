// Generic lesson checks. Usage: node lessons.test.js <id> [<id> …]   (no ids = every built lesson)
// For each lesson, at 360px and 1280px: renders, no console errors, no horizontal scroll,
// every widget mounts (no failure notice), touch targets >= 44px; then plays the whole quiz
// answering from the lesson's own answer key and expects 100% (catches broken answer keys).
const { chromium } = require('playwright-core');
const path = require('path'), fs = require('fs'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const URL = 'file:///' + path.join(ROOT, 'index.html').split(path.sep).join('/');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ctx0 = {}; ctx0.window = ctx0; vm.createContext(ctx0); vm.runInContext(fs.readFileSync(path.join(ROOT, 'content/catalog.js'), 'utf8'), ctx0);
let ids = process.argv.slice(2); if (!ids.length) ids = ctx0.LP.catalog.lessons.filter(l => l.built).map(l => l.id);
const R = []; const check = (n, ok, d) => R.push({ n, ok: !!ok, d: d || '' });

async function playQuiz(p, id) {
  const L = await p.evaluate(i => LP.lessons.cached(i).quiz, id);
  if (!L || !L.length) return;
  await p.click('#tab-quiz'); await p.click('#panel-quiz [data-start="0"]');
  for (let i = 0; i < L.length; i++) {
    const prompt = await p.$eval('#panel-quiz .quiz-prompt', e => e.innerHTML);
    const q = L.find(x => x.prompt === prompt);
    if (!q) { check(`${id} quiz prompt matches data`, false, prompt.slice(0, 60)); return; }
    if (q.type === 'fill') await p.fill('#panel-quiz .quiz-input', q.answer);
    else {
      const want = q.type === 'tf' ? (q.answer ? 'True' : 'False') : q.choices[q.answer];
      let hit = false;
      for (const lab of await p.$$('#panel-quiz .quiz-choice')) { if ((await lab.$eval('span', e => e.innerHTML)) === want) { await lab.click(); hit = true; break; } }
      if (!hit) { check(`${id} quiz ${q.id} choice found`, false, want.slice(0, 60)); return; }
    }
    await p.click('#panel-quiz button[type="submit"]');
    const fb = await p.textContent('#panel-quiz .quiz-result');
    if (!/Correct\./.test(fb)) check(`${id} quiz ${q.id} answer key accepted`, false, fb.slice(0, 80));
    await p.click('#panel-quiz .quiz-next');
  }
  const h = await p.textContent('#panel-quiz .quiz-summary h3');
  check(`${id} quiz 100% with answer key (${L.length} items)`, new RegExp(`${L.length} / ${L.length}`).test(h), h);
}

(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  for (const w of [360, 1280]) {
    const c = await b.newContext({ viewport: { width: w, height: 800 } });
    const p = await c.newPage(); let errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
    for (const id of ids) {
      errs = [];
      await p.goto(URL + '?dev=1#/lesson/' + id);
      try { await p.waitForSelector('.lesson-body', { timeout: 8000 }); } catch (e) { check(`[${w}] ${id} renders`, false, await p.textContent('main')); continue; }
      await p.waitForTimeout(400);
      const failedW = await p.$$eval('.widget-slot .notice, .widget-slot .empty[role="status"]', n => n.map(x => x.textContent));
      check(`[${w}] ${id} widgets mounted`, failedW.length === 0, failedW.join(' | '));
      check(`[${w}] ${id} no horizontal scroll`, !(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)));
      const small = await p.evaluate(() => [...document.querySelectorAll('main button, main input, main select, main a.btn')].filter(e => e.offsetParent).map(e => { const t = (e.type === 'radio' || e.type === 'checkbox') ? (e.closest('label') || e) : e; const r = t.getBoundingClientRect(); return { t: (e.textContent || e.name || e.id).trim().slice(0, 20), h: Math.round(r.height), w: Math.round(r.width) }; }).filter(x => x.h < 44 || x.w < 44));
      check(`[${w}] ${id} touch targets >= 44px`, small.length === 0, JSON.stringify(small).slice(0, 300));
      if (w === 1280) await playQuiz(p, id);
      check(`[${w}] ${id} no console errors`, errs.length === 0, errs.join(' | '));
    }
    await c.close();
  }
  await b.close();
  R.forEach(r => { if (!r.ok || process.env.VERBOSE) console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n + (r.ok ? '' : '  -> ' + r.d)); });
  const f = R.filter(r => !r.ok).length; console.log(`\n${R.length - f}/${R.length} passed (${ids.length} lessons)`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
