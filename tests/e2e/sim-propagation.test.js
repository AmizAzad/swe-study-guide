// Checks js/widgets/sim-propagation.js (lesson 12.10) against real Spring Boot 4.2.0 runs.
// Ground truth: tests/e2e/sim-propagation.runs.txt, recorded 2026-12-10 by MatrixRunner (scratchpad
// verify/g12b) on spring-tx/orm 7.1.0 + Hibernate 7.4.15 + PostgreSQL 17.11: every combination of
// outer/inner propagation, inner/outer exceptions, catching, self-invocation and nestedTransactionAllowed,
// with the default pool and with a pool of one connection (2 x 2,520 runs).
// Usage: NODE_PATH=<dir with playwright-core> node tests/e2e/sim-propagation.test.js
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const URL = 'file:///' + path.join(ROOT, 'index.html').split(path.sep).join('/') + '?dev=1#/lesson/12.10';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const R = []; const check = (n, ok, d) => R.push({ n, ok: !!ok, d: d || '' });

function loadRuns() {
  const pool10 = new Map(), pool1diff = new Map();
  for (const raw of fs.readFileSync(path.join(__dirname, 'sim-propagation.runs.txt'), 'utf8').split(/\r?\n/)) {
    if (!raw.trim() || raw.startsWith('#')) continue;
    const p1 = raw.startsWith('P1 ');
    const line = p1 ? raw.slice(3) : raw;
    const [key, rest] = line.split(' => ');
    const [rows, ex, events] = rest.split(' | ').map(s => s.trim());
    (p1 ? pool1diff : pool10).set(key, { rows, ex, events: events || '' });
  }
  const cases = [];
  for (const [key, v] of pool10) {
    const [n, outer, inner, it, cat, ot, self] = key.split('|');
    const cfg = { outer, inner, innerThrow: it, outerCatch: cat === 'catch', outerThrow: ot, self: self === 'self', nestedAllowed: n === 'N1' };
    cases.push({ key, cfg: Object.assign({ pool: 10 }, cfg), want: v });
    cases.push({ key: 'P1 ' + key, cfg: Object.assign({ pool: 1 }, cfg), want: pool1diff.get(key) || v });
  }
  return cases;
}

(async () => {
  const cases = loadRuns();
  const b = await chromium.launch({ executablePath: CHROME });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForSelector('.pg .hm-status');

  // 1. Model vs every recorded run: committed rows, the caller's exception, and the event sequence.
  const bad = await p.evaluate(cs => {
    const model = window.LP.widgets['sim-propagation'].model;
    return cs.filter(c => {
      const r = model(c.cfg);
      return r.rows.join(',') !== c.want.rows || r.exception !== c.want.ex || r.events.join(' ') !== c.want.events;
    }).map(c => c.key);
  }, cases);
  check('model matches all ' + cases.length + ' recorded runs (rows, exception, events)', cases.length === 5040 && bad.length === 0, bad.length + ' mismatches: ' + bad.slice(0, 5).join(', '));

  // 2. UI scenarios.
  const st = () => p.evaluate(() => { const s = document.querySelector('.pg').parentNode.propState(); return { rows: s.R.rows, ex: s.R.exception, shown: s.shown, total: s.R.steps.length }; });
  async function load(key) { await p.selectOption('.pg select[id$="-preset"]', key); await p.click('.pg [data-pg="load"]'); }
  const out = () => p.textContent('.pg .pg-out');
  const db = () => p.textContent('.pg .pg-db');

  await load('unexpected'); await p.click('.pg [data-pg="runall"]');
  let s = await st();
  check('REQUIRED->REQUIRED caught runtime: UnexpectedRollbackException, no rows', s.ex === 'UnexpectedRollbackException' && s.rows.length === 0 && /UnexpectedRollbackException/.test(await out()), JSON.stringify(s));
  check('… and the database panel shows no committed rows', /No committed rows/.test(await db()));

  await load('requiresNew');
  let sawSuspended = false;
  for (let i = 0; i < 40; i++) {
    const btn = await p.$('.pg [data-pg="step"]'); if (!btn) break;
    await btn.click();
    if (/suspended/.test(await p.textContent('.pg .pg-txs'))) sawSuspended = true;
  }
  s = await st();
  check('REQUIRES_NEW: stepping shows T1 suspended while T2 runs', sawSuspended);
  check('REQUIRES_NEW caught: outer committed, inner rolled back, no exception', s.ex === '-' && s.rows.join(',') === 'outer', JSON.stringify(s));

  await load('audit'); await p.click('.pg [data-pg="runall"]'); s = await st();
  check('audit pattern: inner (REQUIRES_NEW) row survives the outer rollback', s.rows.join(',') === 'inner' && s.ex === 'RuntimeFailure', JSON.stringify(s));
  await load('checked'); await p.click('.pg [data-pg="runall"]'); s = await st();
  check('checked exception: both rows committed, caller gets CheckedFailure', s.rows.join(',') === 'inner,outer' && s.ex === 'CheckedFailure');
  await load('self'); await p.click('.pg [data-pg="runall"]'); s = await st();
  check('self-invocation: REQUIRES_NEW ignored, both rows committed together', s.rows.join(',') === 'inner,outer' && s.ex === '-');
  await load('nested'); await p.click('.pg [data-pg="runall"]'); s = await st();
  check('NESTED default: NestedTransactionNotSupportedException caught, outer only', s.rows.join(',') === 'outer' && s.ex === '-');
  await load('pool'); await p.click('.pg [data-pg="runall"]'); s = await st();
  check('pool of 1 + REQUIRES_NEW: CannotCreateTransactionException, nothing committed', s.ex === 'CannotCreateTransactionException' && s.rows.length === 0);

  // 3. Custom form.
  if (!(await p.$eval('.pg details.pg-config', d => d.open))) await p.click('.pg details.pg-config summary');
  await p.selectOption('.pg select[name="outer"]', 'NONE');
  await p.selectOption('.pg select[name="inner"]', 'MANDATORY');
  await p.selectOption('.pg select[name="innerThrow"]', 'none');
  await p.selectOption('.pg select[name="outerThrow"]', 'none');
  await p.setChecked('.pg input[name="outerCatch"]', false);
  await p.setChecked('.pg input[name="self"]', false);
  await p.click('.pg .pg-form button[type="submit"]');
  await p.click('.pg [data-pg="runall"]'); s = await st();
  check('form: no tx + MANDATORY -> IllegalTransactionStateException, outer row already committed', s.ex === 'IllegalTransactionStateException' && s.rows.join(',') === 'outer', JSON.stringify(s));
  check('code preview reflects the form', /propagation = MANDATORY/.test(await p.textContent('.pg .pg-code')));

  // 4. Small screen.
  await p.setViewportSize({ width: 360, height: 800 });
  await load('requiresNew'); await p.click('.pg [data-pg="runall"]');
  check('360px: no horizontal scroll', !(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)));
  const small = await p.evaluate(() => [...document.querySelectorAll('.pg button, .pg input, .pg select, .pg summary')].filter(e => e.offsetParent).map(e => { const t = (e.type === 'checkbox') ? e.closest('label') : e; const r = t.getBoundingClientRect(); return { t: (e.textContent || e.name || '').trim().slice(0, 20), h: Math.round(r.height), w: Math.round(r.width) }; }).filter(x => x.h < 44 || x.w < 44));
  check('360px: widget targets >= 44px', small.length === 0, JSON.stringify(small));
  check('no console errors', errs.length === 0, errs.join(' | '));

  await b.close();
  R.forEach(r => console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n + (r.ok ? '' : '  -> ' + r.d)));
  const f = R.filter(r => !r.ok).length; console.log(`\n${R.length - f}/${R.length} passed`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
