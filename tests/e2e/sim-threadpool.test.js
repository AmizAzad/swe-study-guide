// Checks js/widgets/sim-threadpool.js (lesson 6.7) against results of real ThreadPoolExecutor runs.
// Ground truth: latch-controlled tasks driven through java.util.concurrent.ThreadPoolExecutor on
// Temurin 25.0.5.1, 2026-12-07 (scratchpad verify/6.7/Pool.java, Ex1.java; outputs in notes-g6.md).
// Usage: NODE_PATH=<dir with playwright-core> node tests/e2e/sim-threadpool.test.js
const { chromium } = require('playwright-core');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const URL = 'file:///' + path.join(ROOT, 'index.html').split(path.sep).join('/') + '?dev=1#/lesson/6.7';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const R = []; const check = (n, ok, d) => R.push({ n, ok: !!ok, d: d || '' });
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function st(p) {
  return p.evaluate(() => {
    const s = document.querySelector('.tp').parentNode.tpState().S;
    return { state: s.state, pool: s.workers.length, queue: s.queue.map(t => t.name), rejected: s.rejected, discarded: s.discarded, callerRan: s.callerRan,
      returned: s.returned, interrupted: s.interrupted, error: s.error, largest: s.largest,
      running: s.workers.filter(w => w.task).map(w => w.task.name).sort(), ran: Object.fromEntries(s.workers.map(w => [w.name, w.ran])) };
  });
}
async function load(p, key) { await p.selectOption('.tp select[id$="-preset"]', key); await p.click('.tp [data-tp="load"]'); }
async function steps(p, n) { for (let i = 0; i < n; i++) await p.click('.tp [data-tp="step"]'); }
async function runAll(p) { await p.click('.tp [data-tp="runall"]'); }
async function configure(p, c) {
  if (!(await p.$eval('.tp details.tp-config', d => d.open))) await p.click('.tp details.tp-config summary');
  await p.selectOption('.tp select[name$="-q"]', c.q);
  for (const k of ['core', 'max', 'cap', 'keep', 'dur']) if (c[k] !== undefined && !(k === 'cap' && c.q === 'sq')) await p.fill(`.tp input[name$="-${k}"]`, String(c[k]));
  await p.selectOption('.tp select[name$="-policy"]', c.policy);
  await p.setChecked('.tp input[name$="-coreTimeout"]', !!c.coreTimeout);
  await p.setChecked('.tp input[name$="-interruptible"]', c.interruptible !== false);
  await p.click('.tp .tp-form button[type="submit"]');
}

(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForSelector('.tp .hm-status');

  // A: core 2, max 4, ABQ(2), Abort, 8 tasks
  await load(p, 'bounded'); await steps(p, 8);
  let s = await st(p);
  check('A: 4 threads run T1,T2,T5,T6', s.pool === 4 && eq(s.running, ['T1', 'T2', 'T5', 'T6']), JSON.stringify(s.running));
  check('A: queue [T3,T4]', eq(s.queue, ['T3', 'T4']), JSON.stringify(s.queue));
  check('A: T7,T8 RejectedExecutionException', eq(s.rejected, ['T7', 'T8']), JSON.stringify(s.rejected));
  await runAll(p); s = await st(p);
  check('A: worker-1 ran T1 then T3; worker-2 ran T2 then T4', eq(s.ran['worker-1'], ['T1', 'T3']) && eq(s.ran['worker-2'], ['T2', 'T4']), JSON.stringify(s.ran));
  check('A: idle extra threads time out, pool back to core 2', s.pool === 2 && s.largest === 4, s.pool + '/' + s.largest);

  // B: unbounded LBQ
  await load(p, 'unbounded'); await runAll(p); s = await st(p);
  check('B: LBQ -> 2 threads, 6 queued, max unused', s.pool === 2 && s.queue.length === 6 && !s.rejected.length, JSON.stringify(s));

  // C: SynchronousQueue core 2 max 4
  await load(p, 'handoff'); await runAll(p); s = await st(p);
  check('C: SQ -> threads run T1..T4, T5,T6 rejected', eq(s.running, ['T1', 'T2', 'T3', 'T4']) && eq(s.rejected, ['T5', 'T6']), JSON.stringify(s));

  // D: cached shape reuses the idle worker
  await load(p, 'cached'); await steps(p, 6); s = await st(p);
  check('D: cached -> T4 reuses worker-1, pool stays 3', s.pool === 3 && eq(s.ran['worker-1'], ['T1', 'T4']), JSON.stringify(s.ran));

  // E: CallerRuns
  await load(p, 'callerRuns'); await steps(p, 7); s = await st(p);
  check('E: CallerRuns -> T7 ran on the caller (main)', eq(s.callerRan, ['T7']) && !s.rejected.length, JSON.stringify(s));

  // F: Discard
  await load(p, 'discard'); await runAll(p); s = await st(p);
  check('F: Discard -> T7,T8 dropped silently, queue [T3,T4]', eq(s.discarded, ['T7', 'T8']) && eq(s.queue, ['T3', 'T4']) && !s.rejected.length, JSON.stringify(s));

  // G: DiscardOldest
  await load(p, 'discardOldest'); await steps(p, 7); s = await st(p);
  check('G: DiscardOldest after T7 -> queue [T4,T7]', eq(s.queue, ['T4', 'T7']), JSON.stringify(s.queue));
  await steps(p, 1); s = await st(p);
  check('G: after T8 -> queue [T7,T8], T3,T4 discarded', eq(s.queue, ['T7', 'T8']) && eq(s.discarded, ['T3', 'T4']), JSON.stringify(s));

  // H: core 0, bounded queue
  await load(p, 'coreZero'); await steps(p, 1); s = await st(p);
  check('H: core 0 -> first task queued and one worker started to run it', s.pool === 1 && eq(s.running, ['T1']) && !s.queue.length, JSON.stringify(s));
  await runAll(p); s = await st(p);
  check('H: threads run T1,T4,T5,T6; queue [T2,T3]; T7,T8 rejected', eq(s.running, ['T1', 'T4', 'T5', 'T6']) && eq(s.queue, ['T2', 'T3']) && eq(s.rejected, ['T7', 'T8']), JSON.stringify(s));

  // I: shutdown
  await load(p, 'shutdown'); await steps(p, 8); s = await st(p);
  check('I: after shutdown(), new task T7 rejected; queue still [T3,T4]', s.state === 'SHUTDOWN' && eq(s.rejected, ['T7']) && eq(s.queue, ['T3', 'T4']), JSON.stringify(s));
  await runAll(p); s = await st(p);
  check('I: queued tasks still ran, pool TERMINATED', s.state === 'TERMINATED' && s.pool === 0, JSON.stringify(s));

  // I2: CallerRuns after shutdown discards silently
  await load(p, 'callerRuns'); await steps(p, 1); await p.click('.tp [data-tp="shutdown"]'); await p.click('.tp [data-tp="submit"]'); s = await st(p);
  check('I2: CallerRuns after shutdown -> T2 discarded, not run by caller', eq(s.discarded, ['T2']) && !s.callerRan.length, JSON.stringify(s));

  // J: shutdownNow
  await load(p, 'shutdownNow'); await runAll(p); s = await st(p);
  check('J: shutdownNow returns [T3,T4], interrupts T1,T2,T5,T6, terminates', eq(s.returned, ['T3', 'T4']) && eq(s.interrupted.slice().sort(), ['T1', 'T2', 'T5', 'T6']) && s.state === 'TERMINATED', JSON.stringify(s));
  await configure(p, { core: 2, max: 4, q: 'abq', cap: 2, keep: 3, policy: 'abort', dur: 5, interruptible: false });
  for (let i = 0; i < 6; i++) await p.click('.tp [data-tp="submit"]');
  await p.click('.tp [data-tp="shutdownNow"]'); s = await st(p);
  check('J2: tasks ignoring interrupts keep running; not terminated', s.state === 'STOP' && s.pool === 4 && eq(s.returned, ['T3', 'T4']), JSON.stringify(s));

  // K: allowCoreThreadTimeOut
  await configure(p, { core: 2, max: 4, q: 'lbq', cap: 'MAX', keep: 3, policy: 'abort', dur: 2, coreTimeout: true });
  await p.click('.tp [data-tp="submit"]'); await p.click('.tp [data-tp="submit"]');
  for (let i = 0; i < 2; i++) await p.click('.tp [data-tp="tick"]');
  s = await st(p); const afterDone = s.pool;
  for (let i = 0; i < 3; i++) await p.click('.tp [data-tp="tick"]');
  s = await st(p);
  check('K: allowCoreThreadTimeOut -> 2 idle threads, then 0 after keepAlive', afterDone === 2 && s.pool === 0, afterDone + ' -> ' + s.pool);

  // L: DiscardOldest + SynchronousQueue saturated -> StackOverflowError
  await configure(p, { core: 1, max: 1, q: 'sq', keep: 3, policy: 'discardOldest', dur: 5 });
  await p.click('.tp [data-tp="submit"]'); await p.click('.tp [data-tp="submit"]'); s = await st(p);
  check('L: DiscardOldest + SynchronousQueue -> StackOverflowError', s.error === 'StackOverflowError', JSON.stringify(s));

  // N: interview question
  await load(p, 'interview'); await runAll(p); s = await st(p);
  check('N: core10/max100/ABQ(300), 411 tasks -> 100 threads, 300 queued, first rejected T401, 11 rejected', s.pool === 100 && s.queue.length === 300 && s.rejected[0] === 'T401' && s.rejected.length === 11, [s.pool, s.queue.length, s.rejected[0], s.rejected.length].join(','));

  // Validation mirrors the constructor's IllegalArgumentException
  await configure(p, { core: 5, max: 2, q: 'abq', cap: 2, keep: 3, policy: 'abort', dur: 5 });
  check('validation: max < core -> IllegalArgumentException message', /IllegalArgumentException/.test(await p.textContent('.tp .hm-error')));

  // Small screen: no overflow, 44px targets inside the widget
  await p.setViewportSize({ width: 360, height: 800 });
  await load(p, 'interview'); await runAll(p);
  check('360px: no horizontal scroll with 100 threads shown', !(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)));
  const small = await p.evaluate(() => [...document.querySelectorAll('.tp button, .tp input, .tp select, .tp summary')].filter(e => e.offsetParent).map(e => { const t = (e.type === 'radio' || e.type === 'checkbox') ? e.closest('label') : e; const r = t.getBoundingClientRect(); return { t: (e.textContent || e.name || '').trim().slice(0, 20), h: Math.round(r.height), w: Math.round(r.width) }; }).filter(x => x.h < 44 || x.w < 44));
  check('360px: widget targets >= 44px', small.length === 0, JSON.stringify(small));
  check('no console errors', errs.length === 0, errs.join(' | '));

  await b.close();
  R.forEach(r => console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n + (r.ok ? '' : '  -> ' + r.d)));
  const f = R.filter(r => !r.ok).length; console.log(`\n${R.length - f}/${R.length} passed`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
