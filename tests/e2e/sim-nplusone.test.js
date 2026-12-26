// Checks js/widgets/sim-nplusone.js (lesson 12.5) against statement counts Hibernate really issued.
// Ground truth: Spring Boot 4.2.0 + Hibernate 7.4.15 + PostgreSQL 17.11, statements counted with a
// Hibernate StatementInspector, 2026-12-10 (scratchpad verify/g12b FetchRunner; outputs in notes-g12b.md).
// Each case: [strategy, departments N, employees per department E, batch size b, statements observed].
// Usage: NODE_PATH=<dir with playwright-core> node tests/e2e/sim-nplusone.test.js
const { chromium } = require('playwright-core');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const URL = 'file:///' + path.join(ROOT, 'index.html').split(path.sep).join('/') + '?dev=1#/lesson/12.5';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const R = []; const check = (n, ok, d) => R.push({ n, ok: !!ok, d: d || '' });
const OBSERVED = [["lazy",3,5,0,4],["lazyToOne",3,5,0,4],["eagerToOne",3,5,0,4],["eagerCollection",3,5,0,4],["joinFetch",3,5,0,1],["graph",3,5,0,1],["batch",3,5,2,3],["batch",3,5,5,2],["batch",3,5,10,2],["batch",3,5,16,2],["batch",3,5,25,2],["batch",3,5,32,2],["batch",3,5,50,2],["batch",3,5,100,2],["subselect",3,5,0,2],["dto",3,5,0,1],["lazy",10,5,0,11],["lazyToOne",10,5,0,11],["eagerToOne",10,5,0,11],["eagerCollection",10,5,0,11],["joinFetch",10,5,0,1],["graph",10,5,0,1],["batch",10,5,2,6],["batch",10,5,5,3],["batch",10,5,10,2],["batch",10,5,16,2],["batch",10,5,25,2],["batch",10,5,32,2],["batch",10,5,50,2],["batch",10,5,100,2],["subselect",10,5,0,2],["dto",10,5,0,1],["lazy",100,5,0,101],["lazyToOne",100,5,0,101],["eagerToOne",100,5,0,101],["eagerCollection",100,5,0,101],["joinFetch",100,5,0,1],["graph",100,5,0,1],["batch",100,5,2,51],["batch",100,5,5,21],["batch",100,5,10,11],["batch",100,5,16,8],["batch",100,5,25,5],["batch",100,5,32,5],["batch",100,5,50,3],["batch",100,5,100,2],["subselect",100,5,0,2],["dto",100,5,0,1],["lazy",1,0,0,2],["lazyToOne",1,0,0,1],["eagerToOne",1,0,0,1],["eagerCollection",1,0,0,2],["joinFetch",1,0,0,1],["graph",1,0,0,1],["batch",1,0,2,2],["batch",1,0,5,2],["batch",1,0,10,2],["batch",1,0,16,2],["batch",1,0,25,2],["batch",1,0,32,2],["batch",1,0,50,2],["batch",1,0,100,2],["subselect",1,0,0,2],["dto",1,0,0,1],["lazy",10,0,0,11],["lazyToOne",10,0,0,1],["eagerToOne",10,0,0,1],["eagerCollection",10,0,0,11],["joinFetch",10,0,0,1],["graph",10,0,0,1],["batch",10,0,2,6],["batch",10,0,5,3],["batch",10,0,10,2],["batch",10,0,16,2],["batch",10,0,25,2],["batch",10,0,32,2],["batch",10,0,50,2],["batch",10,0,100,2],["subselect",10,0,0,2],["dto",10,0,0,1],["lazy",37,0,0,38],["lazyToOne",37,0,0,1],["eagerToOne",37,0,0,1],["eagerCollection",37,0,0,38],["joinFetch",37,0,0,1],["graph",37,0,0,1],["batch",37,0,2,20],["batch",37,0,5,9],["batch",37,0,10,5],["batch",37,0,16,4],["batch",37,0,25,3],["batch",37,0,32,3],["batch",37,0,50,2],["batch",37,0,100,2],["subselect",37,0,0,2],["dto",37,0,0,1],["lazy",1,1,0,2],["lazyToOne",1,1,0,2],["eagerToOne",1,1,0,2],["eagerCollection",1,1,0,2],["joinFetch",1,1,0,1],["graph",1,1,0,1],["batch",1,1,2,2],["batch",1,1,5,2],["batch",1,1,10,2],["batch",1,1,16,2],["batch",1,1,25,2],["batch",1,1,32,2],["batch",1,1,50,2],["batch",1,1,100,2],["subselect",1,1,0,2],["dto",1,1,0,1],["lazy",10,1,0,11],["lazyToOne",10,1,0,11],["eagerToOne",10,1,0,11],["eagerCollection",10,1,0,11],["joinFetch",10,1,0,1],["graph",10,1,0,1],["batch",10,1,2,6],["batch",10,1,5,3],["batch",10,1,10,2],["batch",10,1,16,2],["batch",10,1,25,2],["batch",10,1,32,2],["batch",10,1,50,2],["batch",10,1,100,2],["subselect",10,1,0,2],["dto",10,1,0,1],["lazy",37,1,0,38],["lazyToOne",37,1,0,38],["eagerToOne",37,1,0,38],["eagerCollection",37,1,0,38],["joinFetch",37,1,0,1],["graph",37,1,0,1],["batch",37,1,2,20],["batch",37,1,5,9],["batch",37,1,10,5],["batch",37,1,16,4],["batch",37,1,25,3],["batch",37,1,32,3],["batch",37,1,50,2],["batch",37,1,100,2],["subselect",37,1,0,2],["dto",37,1,0,1],["lazy",1,20,0,2],["lazyToOne",1,20,0,2],["eagerToOne",1,20,0,2],["eagerCollection",1,20,0,2],["joinFetch",1,20,0,1],["graph",1,20,0,1],["batch",1,20,2,2],["batch",1,20,5,2],["batch",1,20,10,2],["batch",1,20,16,2],["batch",1,20,25,2],["batch",1,20,32,2],["batch",1,20,50,2],["batch",1,20,100,2],["subselect",1,20,0,2],["dto",1,20,0,1],["lazy",10,20,0,11],["lazyToOne",10,20,0,11],["eagerToOne",10,20,0,11],["eagerCollection",10,20,0,11],["joinFetch",10,20,0,1],["graph",10,20,0,1],["batch",10,20,2,6],["batch",10,20,5,3],["batch",10,20,10,2],["batch",10,20,16,2],["batch",10,20,25,2],["batch",10,20,32,2],["batch",10,20,50,2],["batch",10,20,100,2],["subselect",10,20,0,2],["dto",10,20,0,1],["lazy",37,20,0,38],["lazyToOne",37,20,0,38],["eagerToOne",37,20,0,38],["eagerCollection",37,20,0,38],["joinFetch",37,20,0,1],["graph",37,20,0,1],["batch",37,20,2,20],["batch",37,20,5,9],["batch",37,20,10,5],["batch",37,20,16,4],["batch",37,20,25,3],["batch",37,20,32,3],["batch",37,20,50,2],["batch",37,20,100,2],["subselect",37,20,0,2],["dto",37,20,0,1],["lazy",1,5,0,2],["lazyToOne",1,5,0,2],["eagerToOne",1,5,0,2],["eagerCollection",1,5,0,2],["joinFetch",1,5,0,1],["graph",1,5,0,1],["batch",1,5,2,2],["batch",1,5,5,2],["batch",1,5,10,2],["batch",1,5,16,2],["batch",1,5,25,2],["batch",1,5,32,2],["batch",1,5,50,2],["batch",1,5,100,2],["subselect",1,5,0,2],["dto",1,5,0,1],["lazy",37,5,0,38],["lazyToOne",37,5,0,38],["eagerToOne",37,5,0,38],["eagerCollection",37,5,0,38],["joinFetch",37,5,0,1],["graph",37,5,0,1],["batch",37,5,2,20],["batch",37,5,5,9],["batch",37,5,10,5],["batch",37,5,16,4],["batch",37,5,25,3],["batch",37,5,32,3],["batch",37,5,50,2],["batch",37,5,100,2],["subselect",37,5,0,2],["dto",37,5,0,1],["lazy",250,5,0,251],["lazyToOne",250,5,0,251],["eagerToOne",250,5,0,251],["eagerCollection",250,5,0,251],["joinFetch",250,5,0,1],["graph",250,5,0,1],["batch",250,5,2,126],["batch",250,5,5,51],["batch",250,5,10,26],["batch",250,5,16,17],["batch",250,5,25,11],["batch",250,5,32,9],["batch",250,5,50,6],["batch",250,5,100,4],["subselect",250,5,0,2],["dto",250,5,0,1]];

(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForSelector('.np .hm-status');

  // 1. The model reproduces every observed run.
  const bad = await p.evaluate(cases => {
    const model = window.LP.widgets['sim-nplusone'].model;
    return cases.filter(([m, n, e, bs, st]) => model(m, n, e, bs).statements !== st).map(c => c.join('/'));
  }, OBSERVED);
  check('model matches all ' + OBSERVED.length + ' observed statement counts', bad.length === 0, bad.slice(0, 5).join(', '));

  // 2. The UI shows the same numbers.
  const st = () => p.evaluate(() => document.querySelector('.np').parentNode.npState());
  const count = () => p.textContent('.np .np-count').then(Number);
  async function setNum(suffix, v) { await p.fill('.np input[id$="-' + suffix + '"]', String(v)); await p.press('.np input[id$="-' + suffix + '"]', 'Tab'); }
  await p.selectOption('.np select[id$="-mode"]', 'lazy');
  await setNum('n', 100);
  check('lazy loop, N=100 -> 101 statements', (await count()) === 101, String(await count()));
  await p.click('.np [data-np-n="3"]');
  check('lazy loop, N=3 (dev data) -> 4 statements', (await count()) === 4);
  await p.click('.np [data-np-n="500"]');
  check('lazy loop, N=500 -> 501 statements', (await count()) === 501);
  await setNum('n', 100);
  await p.selectOption('.np select[id$="-mode"]', 'eagerToOne');
  check('EAGER @ManyToOne query, N=100 -> 101 statements', (await count()) === 101);
  await p.selectOption('.np select[id$="-mode"]', 'batch');
  await p.selectOption('.np select[id$="-b"]', '16');
  check('batch size 16, N=100 -> 8 statements', (await count()) === 8);
  await p.selectOption('.np select[id$="-b"]', '32');
  check('batch size 32, N=100 -> 5 statements', (await count()) === 5);
  await p.selectOption('.np select[id$="-mode"]', 'joinFetch');
  let s = await st();
  check('JOIN FETCH -> 1 statement, 500 rows', s.result.statements === 1 && s.result.rows === 500, JSON.stringify(s.result.rows));
  await p.selectOption('.np select[id$="-mode"]', 'dto');
  s = await st();
  check('DTO -> 1 statement, 100 rows', s.result.statements === 1 && s.result.rows === 100);
  await p.selectOption('.np select[id$="-mode"]', 'joinFetch');
  await setNum('e', 0);
  s = await st();
  check('JOIN FETCH with empty departments -> 0 departments returned', s.result.departments === 0);
  await p.selectOption('.np select[id$="-mode"]', 'graph');
  s = await st();
  check('@EntityGraph (left join) keeps empty departments', s.result.departments === 100 && s.result.statements === 1);
  check('comparison table lists all 9 strategies', (await p.$$('.np .np-table tbody tr')).length === 9);
  const sqlText = await p.textContent('.np .np-sql');
  check('SQL panel shows the left join actually logged', /left join employee/.test(sqlText));
  await setNum('n', 0);
  check('N=0 is rejected with a message', /Departments must be/.test(await p.textContent('.np .hm-error')));
  await setNum('n', 10);

  // 3. Small screen.
  await p.setViewportSize({ width: 360, height: 800 });
  await p.selectOption('.np select[id$="-mode"]', 'lazy');
  check('360px: no horizontal scroll', !(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)));
  const small = await p.evaluate(() => [...document.querySelectorAll('.np button, .np input, .np select')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.id).trim().slice(0, 20), h: Math.round(r.height), w: Math.round(r.width) }; }).filter(x => x.h < 44 || x.w < 44));
  check('360px: widget targets >= 44px', small.length === 0, JSON.stringify(small));
  check('no console errors', errs.length === 0, errs.join(' | '));

  await b.close();
  R.forEach(r => console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n + (r.ok ? '' : '  -> ' + r.d)));
  const f = R.filter(r => !r.ok).length; console.log(`\n${R.length - f}/${R.length} passed`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
