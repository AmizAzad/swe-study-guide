// E2E checks for the generational GC simulator (lesson 5.4).
// Usage: NODE_PATH=<dir with playwright-core> node tests/e2e/sim-gc.test.js
// The model's rules are checked against behaviour verified on Temurin 25.0.5.1 (2026-12-07):
//   - Serial, -XX:MaxTenuringThreshold=3, -Xlog:gc+age=trace: an object reachable before GC(0) shows ages 1, 2, 3
//     at GC(0..2) and is promoted at GC(3) (Tenured grew) -> with threshold T it is promoted by minor GC #T+1;
//   - an unreachable D<->E cycle is reclaimed while rooted A, B, C survive (WeakReference test);
//   - Serial/Parallel full GCs are mark-compact (gc+phases log).
const { chromium } = require('playwright-core');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const URL = 'file:///' + path.join(ROOT, 'index.html').split(path.sep).join('/') + '?dev=1#/lesson/5.4';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const R = []; const check = (n, ok, d) => R.push({ n, ok: !!ok, d: d || '' });

async function st(p) {
  return p.evaluate(() => {
    const s = document.querySelector('.gc').parentNode.gcState();
    const where = {};
    Object.keys(s.objs).forEach(id => { const o = s.objs[id]; where[id] = o.gen + ':' + o.age; });
    return { where, eden: s.eden.slice(), from: s.from.slice(), old: s.old.slice(), minors: s.minors, fulls: s.fulls, oom: s.oom, T: s.T };
  });
}
async function load(p, key) { await p.selectOption('.gc select[id$="-preset"]', key); await p.click('.gc [data-gc="load"]'); }
async function step(p) { await p.click('.gc [data-gc="step"]'); }
async function runAll(p) { await p.click('.gc [data-gc="runall"]'); }
async function apply(p, op) { await p.evaluate(o => document.querySelector('.gc').parentNode.gcApply(o), op); }

(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  for (const w of [360, 1280]) {
    const c = await b.newContext({ viewport: { width: w, height: 800 } });
    const p = await c.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
    await p.goto(URL);
    await p.waitForSelector('.gc .gc-cells', { timeout: 8000 });
    await load(p, 'cycle'); await runAll(p);
    check(`[${w}] no horizontal scroll`, !(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)));
    const small = await p.evaluate(() => [...document.querySelectorAll('.gc button, .gc input, .gc select, .gc summary')].filter(e => e.offsetParent).map(e => { const t = (e.type === 'checkbox') ? e.closest('label') : e; const r = t.getBoundingClientRect(); return { t: (e.textContent || e.id).trim().slice(0, 20), h: Math.round(r.height), w: Math.round(r.width) }; }).filter(x => x.h < 44 || x.w < 44));
    check(`[${w}] touch targets >= 44px`, small.length === 0, JSON.stringify(small));
    check(`[${w}] no console errors`, errs.length === 0, errs.join(' | '));
    await c.close();
  }

  const c = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForSelector('.gc .gc-cells');

  // 1. Aging: threshold 3 -> ages 1,2,3 then promoted by the 4th minor GC (matches the JDK 25 age table)
  await load(p, 'aging');
  const trail = [];
  for (let i = 0; i < 9; i++) { await step(p); const s = await st(p); if (s.minors > trail.length) trail.push(s.where.A); }
  check('aging: A is surv:1, surv:2, surv:3, then old after minor #4', trail.join(',') === 'surv:1,surv:2,surv:3,old:3', trail.join(','));
  let s = await st(p);
  check('aging: temporary objects reclaimed, only A left', Object.keys(s.where).join(',') === 'A', JSON.stringify(s.where));

  // 2. Reachability: D<->E cycle reclaimed, A B C survive with age 1
  await load(p, 'cycle');
  for (let i = 0; i < 7; i++) await step(p);           // everything up to (not including) the minor GC
  await p.check('.gc input[id$="-live"]');
  const deadCells = await p.$$eval('.gc .gc-cell.dead .gc-name', n => n.map(x => x.textContent).sort().join(','));
  check('reachability highlight marks D and E as garbage before the GC', deadCells === 'D,E', deadCells);
  await p.uncheck('.gc input[id$="-live"]');
  await step(p); s = await st(p);
  check('cycle: D and E reclaimed, A B C in survivor at age 1', !s.where.D && !s.where.E && s.where.A === 'surv:1' && s.where.B === 'surv:1' && s.where.C === 'surv:1', JSON.stringify(s.where));

  // 3. Allocation failure: the 7th object triggers a minor GC first
  await load(p, 'failure'); await runAll(p); s = await st(p);
  check('allocation failure: 1 minor GC, A and D survive, G alone in eden', s.minors === 1 && s.where.A === 'surv:1' && s.where.D === 'surv:1' && s.eden.join(',') === 'G' && Object.keys(s.where).length === 3, JSON.stringify(s));
  const logTxt = await p.textContent('.gc .gc-log');
  check('allocation failure: log names the cause', /Allocation Failure/.test(logTxt));

  // 4. Survivor overflow -> early promotion
  await load(p, 'overflow'); await runAll(p); s = await st(p);
  check('overflow: A B C in survivor, D E promoted early', s.from.join(',') === 'A,B,C' && s.where.D === 'old:0' && s.where.E === 'old:0' && s.old.slice(0, 2).join(',') === 'D,E', JSON.stringify(s));

  // 5. Full GC: mark, sweep, compact vs sweep only
  await load(p, 'major'); await runAll(p); s = await st(p);
  check('full GC with compaction: old = D, B, then free', s.old.join(',') === 'D,B,,,,,,' && s.fulls === 1, s.old.join(','));
  await load(p, 'sweepOnly'); await runAll(p); s = await st(p);
  check('full GC without compaction: holes at cells 1 and 3', s.old.join(',') === 'D,,B,,,,,', s.old.join(','));

  // 6. Leak -> full GC -> OutOfMemoryError
  await load(p, 'leak'); await runAll(p); s = await st(p);
  const status = await p.textContent('.gc .gc-status');
  check('leak: ends in OutOfMemoryError after a full GC that frees nothing', s.oom === 'OutOfMemoryError: Java heap space' && s.fulls >= 1 && /OutOfMemoryError/.test(status), JSON.stringify({ oom: s.oom, fulls: s.fulls }));

  // 7. Exercise e1 replay: threshold 2, dead old O keeps young D alive until a full GC
  await p.click('.gc [data-gc="clear"]');
  await p.fill('.gc input[id$="-t"]', '2'); await p.dispatchEvent('.gc input[id$="-t"]', 'change');
  await apply(p, ['alloc', 'local']);                   // A0 -> becomes O after promotion
  for (let i = 0; i < 3; i++) await apply(p, ['minor']); // ages 1, 2, then promoted
  s = await st(p); const O = Object.keys(s.where).find(k => s.where[k].startsWith('old'));
  await apply(p, ['alloc', O]);                          // D: O.field = new D()
  await apply(p, ['unref', 'local', O]);                 // O now unreachable, still in old gen
  await apply(p, ['alloc', 'local']);                    // A
  await apply(p, ['alloc', 'static']);                   // C
  await apply(p, ['alloc', null]);                       // E
  s = await st(p); const ids = s.eden.slice();           // [D, A, C, E]
  const [D, A, C, E] = ids;
  const seq = [];
  for (let i = 0; i < 3; i++) { await apply(p, ['minor']); s = await st(p); seq.push([A, C, D].map(k => s.where[k]).join('/') + (s.where[E] ? '+E' : '')); }
  check('exercise e1: ages 1, 2, then promoted; E reclaimed; D kept by dead old O', seq.join(' ; ') === 'surv:1/surv:1/surv:1 ; surv:2/surv:2/surv:2 ; old:2/old:2/old:2', seq.join(' ; '));
  check('exercise e1: dead O still in old gen after minor GCs', !!s.where[O]);
  await apply(p, ['major']); s = await st(p);
  check('exercise e1: full GC frees O and D, keeps A and C', !s.where[O] && !s.where[D] && !!s.where[A] && !!s.where[C], JSON.stringify(s.where));

  // 8. Input validation and reachability rules
  await p.fill('.gc input[id$="-t"]', '20'); await p.dispatchEvent('.gc input[id$="-t"]', 'change');
  check('threshold 20 rejected with a message', /1 to 15/.test(await p.textContent('.gc .gc-error')));
  s = await st(p);
  check('threshold unchanged after invalid input', s.T === 2);
  await apply(p, ['alloc', 'local']); s = await st(p);
  const deadId = 'ZZ';
  await apply(p, ['ref', deadId, A]);
  check('cannot add a reference from an unknown/unreachable object', /not possible/.test(await p.textContent('.gc .gc-log li.latest')));

  check('desktop run: no errors', errs.length === 0, errs.join(' | '));
  await b.close();
  R.forEach(r => console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n + (r.ok ? '' : '  -> ' + r.d)));
  const f = R.filter(r => !r.ok).length; console.log(`\n${R.length - f}/${R.length} passed`); process.exit(f ? 1 : 0);
})().catch(e => { console.error('TEST RUN ERROR', e); process.exit(2); });
