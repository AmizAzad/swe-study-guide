// Checks js/widgets/sim-blockingqueue.js (lesson 6.6) against step-by-step runs of the real classes.
// Ground truth: BQSteps.java drove producer/consumer threads one call at a time against ArrayBlockingQueue,
// LinkedBlockingQueue and SynchronousQueue on Temurin 25.0.5.1, 2026-12-07, printing the state after each step
// (scratchpad verify/6.6/bqsteps-out.txt; summarised in _research/phase4/notes-g6.md).
// Usage: NODE_PATH=<dir with playwright-core> node tests/e2e/sim-blockingqueue.test.js
const { chromium } = require('playwright-core');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const URL = 'file:///' + path.join(ROOT, 'index.html').split(path.sep).join('/') + '?dev=1#/lesson/6.6';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const R = []; const check = (n, ok, d) => R.push({ n, ok: !!ok, d: d || '' });

// Expected snapshots from the JDK 25 run: [queue contents, actor summaries]. Actor summary: B = blocked, S = stopped, otherwise last result.
const EXPECT = {
  abq: [
    ['[1]', { P1: 'put(1) returned' }],
    ['[1,2]', { P1: 'put(2) returned' }],
    ['[1,2]', { P1: 'offer(3) = false' }],
    ['[1,2]', { P1: 'B put' }],
    ['[2,3]', { P1: 'put(3) returned', C1: 'take() = 1' }],
    ['[3]', { C1: 'poll() = 2' }],
    ['[]', { C1: 'poll() = 3' }],
    ['[]', { C1: 'poll() = null' }],
    ['[]', { C1: 'B take' }],
    ['[]', { P2: 'put(101) returned', C1: 'take() = 101' }]
  ],
  sq: [
    ['[]', { P1: 'offer(1) = false' }],
    ['[]', { C1: 'poll() = null' }],
    ['[]', { C1: 'B take' }],
    ['[]', { P1: 'offer(1) = true', C1: 'take() = 1' }],
    ['[]', { P1: 'B put' }],
    ['[]', { P1: 'B put', P2: 'B put' }],
    ['[]', { P1: 'B put', P2: 'put(101) returned', C2: 'take() = 101' }],
    ['[]', { P1: 'put(2) returned', C1: 'take() = 2' }]
  ],
  sqfair: [
    ['[]', { P1: 'B put' }],
    ['[]', { P1: 'B put', P2: 'B put' }],
    ['[]', { P1: 'put(1) returned', P2: 'B put', C1: 'take() = 1' }],
    ['[]', { P2: 'put(101) returned', C2: 'take() = 101' }]
  ],
  pill: [
    ['[1]', {}], ['[1,2]', {}], ['[1,2,3]', {}],
    ['[1,2,3]', { P1: 'B put' }],
    ['[2,3,POISON]', { P1: 'put(POISON) returned', C1: 'take() = 1' }],
    ['[3,POISON]', { C2: 'take() = 2' }],
    ['[3,POISON,POISON]', { P1: 'put(POISON) returned' }],
    ['[POISON,POISON]', { C1: 'take() = 3' }],
    ['[POISON]', { C2: 'S' }],
    ['[]', { C1: 'S', C2: 'S' }]
  ],
  waiters: [
    ['[]', { C1: 'B take' }],
    ['[]', { C1: 'B take', C2: 'B take' }],
    ['[]', { C1: 'take() = 1', C2: 'B take' }],
    ['[]', { C1: 'take() = 1', C2: 'take() = 101' }]
  ],
  producers: [
    ['[1]', {}],
    ['[1]', { P1: 'B put' }],
    ['[1]', { P1: 'B put', P2: 'B put' }],
    ['[2]', { P1: 'put(2) returned', P2: 'B put', C1: 'take() = 1' }],
    ['[101]', { P2: 'put(101) returned', C1: 'take() = 2' }],
    ['[]', { C1: 'take() = 101' }]
  ],
  lbq: [
    ['[1]', {}], ['[1,2]', {}], ['[1,2,3]', {}],
    ['[1,2,3,4]', { P1: 'offer(4) = true' }],
    ['[1,2,3,4,101]', { P2: 'put(101) returned' }],
    ['[2,3,4,101]', { C1: 'take() = 1' }]
  ]
};

async function snap(p) {
  return p.evaluate(() => {
    const s = document.querySelector('.bq').parentNode.bqState();
    const a = {}; Object.values(s.actors).forEach(x => { a[x.id] = x.state === 'WAITING' ? 'B ' + x.op.call : x.state === 'TERMINATED' ? 'S' : x.last; });
    return { q: '[' + s.items.join(',') + ']', a, size: s.kind === 'sq' ? 0 : s.items.length, cap: s.cap };
  });
}

(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForSelector('.bq .hm-status');

  for (const [key, steps] of Object.entries(EXPECT)) {
    await p.selectOption('.bq select[id$="-preset"]', key); await p.click('.bq [data-bqx="load"]');
    const bad = [];
    for (let i = 0; i < steps.length; i++) {
      await p.click('.bq [data-bqx="step"]');
      const s = await snap(p); const [q, actors] = steps[i];
      if (s.q !== q) bad.push(`step ${i + 1}: queue ${s.q} != ${q}`);
      for (const [id, want] of Object.entries(actors)) if (s.a[id] !== want) bad.push(`step ${i + 1}: ${id} "${s.a[id]}" != "${want}"`);
    }
    check(`${key}: every step matches the JDK 25 run (${steps.length} steps)`, bad.length === 0, bad.slice(0, 3).join('; '));
  }

  // SynchronousQueue reports size 0 and LBQ() capacity Integer.MAX_VALUE
  await p.selectOption('.bq select[id$="-preset"]', 'lbq'); await p.click('.bq [data-bqx="load"]');
  check('lbq: capacity is Integer.MAX_VALUE', (await snap(p)).cap === 2147483647);
  check('status shows remainingCapacity 2147483647', /remainingCapacity\(\) 2147483647/.test(await p.textContent('.bq .hm-status')));

  // Manual buttons: a blocked thread cannot start another call
  await p.selectOption('.bq select[name$="-kind"]', 'abq'); await p.fill('.bq input[name$="-cap"]', '1'); await p.click('.bq .bq-form button[type="submit"]');
  await p.click('.bq [data-bq="P1 put"]'); await p.click('.bq [data-bq="P1 put"]');
  check('manual: P1 blocked on full ABQ(1), its buttons disabled', await p.$eval('.bq [data-bq="P1 put"]', e => e.disabled));
  await p.click('.bq [data-bq="C1 poll"]');
  let s = await snap(p);
  check('manual: poll frees P1, queue [2]', s.q === '[2]' && s.a.P1 === 'put(2) returned' && s.a.C1 === 'poll() = 1', JSON.stringify(s));

  // validation
  await p.selectOption('.bq select[name$="-kind"]', 'abq'); await p.fill('.bq input[name$="-cap"]', '0'); await p.click('.bq .bq-form button[type="submit"]');
  check('validation: ABQ capacity 0 rejected with a message', /capacity/.test(await p.textContent('.bq .hm-error')));

  await p.setViewportSize({ width: 360, height: 800 });
  await p.selectOption('.bq select[id$="-preset"]', 'pill'); await p.click('.bq [data-bqx="load"]'); await p.click('.bq [data-bqx="runall"]');
  check('360px: no horizontal scroll', !(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)));
  const small = await p.evaluate(() => [...document.querySelectorAll('.bq button, .bq input, .bq select')].filter(e => e.offsetParent).map(e => { const t = (e.type === 'checkbox') ? e.closest('label') : e; const r = t.getBoundingClientRect(); return { t: (e.textContent || e.name || '').trim().slice(0, 20), h: Math.round(r.height), w: Math.round(r.width) }; }).filter(x => x.h < 44 || x.w < 44));
  check('360px: widget targets >= 44px', small.length === 0, JSON.stringify(small));
  check('no console errors', errs.length === 0, errs.join(' | '));

  await b.close();
  R.forEach(r => console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n + (r.ok ? '' : '  -> ' + r.d)));
  const f = R.filter(r => !r.ok).length; console.log(`\n${R.length - f}/${R.length} passed`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
