// Checks js/widgets/sim-isolation.js (lesson 10.6) against outcomes recorded on real servers.
// Ground truth: scratchpad verify/10.6/IsoLab.java, run with two concurrent JDBC sessions (autocommit off)
// on Temurin 25.0.5.1, 2026-12-10, against PostgreSQL 17.11 (pgJDBC 42.7.8) and MySQL 8.4.13 InnoDB
// (Connector/J 9.5.0). Transcripts: verify/10.6/transcript-pg17.txt, transcript-mysql84.txt (see notes-g10b.md).
// Each RECORDED row: [engine, level, scenario, final table, errors "T<s>@<step>:<SQLSTATE>", statements that waited for a lock].
// Usage: NODE_PATH=<dir with playwright-core> node tests/e2e/sim-isolation.test.js
const { chromium } = require('playwright-core');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const URL = 'file:///' + path.join(ROOT, 'index.html').split(path.sep).join('/') + '?dev=1#/lesson/10.6';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const R = []; const check = (n, ok, d) => R.push({ n, ok: !!ok, d: d || '' });

const RECORDED = [
  ["pg","RU","dirtyRead","1 | ana | 100","",""],
  ["pg","RU","nonRepeatable","1 | ana | 200","",""],
  ["pg","RU","phantom","1 | ana | 101; 2 | ben | 81; 3 | cy | 301","",""],
  ["pg","RU","lostUpdate","1 | ana | 50","","T2@4"],
  ["pg","RU","lostUpdateAtomic","1 | ana | 20","","T2@4"],
  ["pg","RU","lostUpdateForUpdate","1 | ana | 20","","T2@2"],
  ["pg","RU","readSkew","1 | ana | 20; 2 | ben | 80","",""],
  ["pg","RU","writeSkew","alice | f; bob | f","",""],
  ["pg","RU","writeSkewForUpdate","alice | f; bob | t","","T2@2"],
  ["pg","RC","dirtyRead","1 | ana | 100","",""],
  ["pg","RC","nonRepeatable","1 | ana | 200","",""],
  ["pg","RC","phantom","1 | ana | 101; 2 | ben | 81; 3 | cy | 301","",""],
  ["pg","RC","lostUpdate","1 | ana | 50","","T2@4"],
  ["pg","RC","lostUpdateAtomic","1 | ana | 20","","T2@4"],
  ["pg","RC","lostUpdateForUpdate","1 | ana | 20","","T2@2"],
  ["pg","RC","readSkew","1 | ana | 20; 2 | ben | 80","",""],
  ["pg","RC","writeSkew","alice | f; bob | f","",""],
  ["pg","RC","writeSkewForUpdate","alice | f; bob | t","","T2@2"],
  ["pg","RR","dirtyRead","1 | ana | 100","",""],
  ["pg","RR","nonRepeatable","1 | ana | 200","",""],
  ["pg","RR","phantom","1 | ana | 101; 2 | ben | 81; 3 | cy | 300","",""],
  ["pg","RR","lostUpdate","1 | ana | 70","T2@4:40001","T2@4"],
  ["pg","RR","lostUpdateAtomic","1 | ana | 70","T2@4:40001","T2@4"],
  ["pg","RR","lostUpdateForUpdate","1 | ana | 70","T2@2:40001","T2@2"],
  ["pg","RR","readSkew","1 | ana | 20; 2 | ben | 80","",""],
  ["pg","RR","writeSkew","alice | f; bob | f","",""],
  ["pg","RR","writeSkewForUpdate","alice | f; bob | t","T2@2:40001","T2@2"],
  ["pg","SER","dirtyRead","1 | ana | 100","",""],
  ["pg","SER","nonRepeatable","1 | ana | 200","",""],
  ["pg","SER","phantom","1 | ana | 101; 2 | ben | 81; 3 | cy | 300","",""],
  ["pg","SER","lostUpdate","1 | ana | 70","T2@4:40001","T2@4"],
  ["pg","SER","lostUpdateAtomic","1 | ana | 70","T2@4:40001","T2@4"],
  ["pg","SER","lostUpdateForUpdate","1 | ana | 70","T2@2:40001","T2@2"],
  ["pg","SER","readSkew","1 | ana | 20; 2 | ben | 80","",""],
  ["pg","SER","writeSkew","alice | f; bob | t","T2@6:40001",""],
  ["pg","SER","writeSkewForUpdate","alice | f; bob | t","T2@2:40001","T2@2"],
  ["my","RU","dirtyRead","1 | ana | 100","",""],
  ["my","RU","nonRepeatable","1 | ana | 200","",""],
  ["my","RU","phantom","1 | ana | 101; 2 | ben | 81; 3 | cy | 301","",""],
  ["my","RU","lostUpdate","1 | ana | 50","","T2@4"],
  ["my","RU","lostUpdateAtomic","1 | ana | 20","","T2@4"],
  ["my","RU","lostUpdateForUpdate","1 | ana | 20","","T2@2"],
  ["my","RU","readSkew","1 | ana | 20; 2 | ben | 80","",""],
  ["my","RU","writeSkew","alice | 0; bob | 0","",""],
  ["my","RU","writeSkewForUpdate","alice | 0; bob | 1","","T2@2"],
  ["my","RC","dirtyRead","1 | ana | 100","",""],
  ["my","RC","nonRepeatable","1 | ana | 200","",""],
  ["my","RC","phantom","1 | ana | 101; 2 | ben | 81; 3 | cy | 301","",""],
  ["my","RC","lostUpdate","1 | ana | 50","","T2@4"],
  ["my","RC","lostUpdateAtomic","1 | ana | 20","","T2@4"],
  ["my","RC","lostUpdateForUpdate","1 | ana | 20","","T2@2"],
  ["my","RC","readSkew","1 | ana | 20; 2 | ben | 80","",""],
  ["my","RC","writeSkew","alice | 0; bob | 0","",""],
  ["my","RC","writeSkewForUpdate","alice | 0; bob | 1","","T2@2"],
  ["my","RR","dirtyRead","1 | ana | 100","",""],
  ["my","RR","nonRepeatable","1 | ana | 200","",""],
  ["my","RR","phantom","1 | ana | 101; 2 | ben | 81; 3 | cy | 301","",""],
  ["my","RR","lostUpdate","1 | ana | 50","","T2@4"],
  ["my","RR","lostUpdateAtomic","1 | ana | 20","","T2@4"],
  ["my","RR","lostUpdateForUpdate","1 | ana | 20","","T2@2"],
  ["my","RR","readSkew","1 | ana | 20; 2 | ben | 80","",""],
  ["my","RR","writeSkew","alice | 0; bob | 0","",""],
  ["my","RR","writeSkewForUpdate","alice | 0; bob | 1","","T2@2"],
  ["my","SER","dirtyRead","1 | ana | 100","","T2@2"],
  ["my","SER","nonRepeatable","1 | ana | 200","","T1@2"],
  ["my","SER","phantom","1 | ana | 101; 2 | ben | 81; 3 | cy | 300","","T1@2"],
  ["my","SER","lostUpdate","1 | ana | 70","T2@4:40001","T1@3"],
  ["my","SER","lostUpdateAtomic","1 | ana | 70","T2@4:40001","T1@3"],
  ["my","SER","lostUpdateForUpdate","1 | ana | 20","","T2@2"],
  ["my","SER","readSkew","1 | ana | 20; 2 | ben | 80","","T1@2"],
  ["my","SER","writeSkew","alice | 0; bob | 1","T2@4:40001","T1@3"],
  ["my","SER","writeSkewForUpdate","alice | 0; bob | 1","","T2@2"]
];

async function st(p) { return p.evaluate(() => document.querySelector('.iso').parentNode.isoState()); }
// Bulk selection goes through the same DOM change events a user triggers, dispatched in-page for speed;
// the stepping, matrix and keyboard checks below use real Playwright clicks.
async function pick(p, eng, lv, sc) {
  await p.evaluate(([eng, lv, sc]) => {
    const root = document.querySelector('.iso');
    const fire = el => el.dispatchEvent(new Event('change', { bubbles: true }));
    const r = root.querySelector('input[value="' + eng + '"]'); if (!r.checked) { r.checked = true; fire(r); }
    const l = root.querySelector('select[id$="-lv"]'); l.value = lv; fire(l);
    const s = root.querySelector('select[id$="-sc"]'); s.value = sc; fire(s);
  }, [eng, lv, sc]);
}
async function runAll(p) { await p.evaluate(() => document.querySelector('.iso [data-iso="runall"]').click()); }
async function step(p, n) { for (let i = 0; i < n; i++) await p.click('.iso [data-iso="step"]'); }

(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForSelector('.iso .iso-steps');

  // each engine selects its own default level
  await p.click('.iso input[value="my"]'); let s = await st(p);
  check('switching to MySQL selects its default REPEATABLE READ', s.eng === 'my' && s.lv === 'RR', s.lv);
  await p.click('.iso input[value="pg"]'); s = await st(p);
  check('switching to PostgreSQL selects its default READ COMMITTED', s.eng === 'pg' && s.lv === 'RC', s.lv);

  // every recorded run: final table, errors (step and SQLSTATE), lock waits
  check('72 recorded runs (9 scenarios x 4 levels x 2 engines)', RECORDED.length === 72, RECORDED.length);
  for (const [eng, lv, sc, fin, errStr, waitStr] of RECORDED) {
    await pick(p, eng, lv, sc); await runAll(p);
    s = await st(p);
    const gotErr = [];
    s.steps.forEach((x, i) => { if (x.status === 'error') gotErr.push('@' + (i + 1) + ':' + x.result.slice(6, 11)); });
    const wantErr = errStr ? errStr.split(',').map(e => e.replace(/^T\d/, '')) : [];
    const ok = s.finished && s.final === fin && JSON.stringify(gotErr) === JSON.stringify(wantErr) && s.waits.join(',') === waitStr;
    check(eng + ' ' + lv + ' ' + sc + ': final "' + fin + '"' + (errStr ? ', ' + errStr : '') + (waitStr ? ', waits ' + waitStr : ''), ok,
      JSON.stringify({ final: s.final, errs: gotErr, waits: s.waits }));
  }

  // the must-run demos, by verdict
  const verdict = async (eng, lv, sc) => { await pick(p, eng, lv, sc); await runAll(p); return (await st(p)).verdict; };
  let v = await verdict('my', 'RR', 'lostUpdate');
  check('MySQL 8.4 REPEATABLE READ: lost update occurs (balance 50)', v.tag === 'occurs' && /50/.test(v.text), v.text);
  v = await verdict('pg', 'RR', 'lostUpdate');
  check('PostgreSQL 17 REPEATABLE READ: lost update prevented by 40001', /prevented/.test(v.tag) && /40001/.test(v.text), v.text);
  v = await verdict('pg', 'RR', 'writeSkew');
  check('PostgreSQL 17 REPEATABLE READ: write skew occurs (nobody on call)', v.tag === 'occurs', v.text);
  v = await verdict('pg', 'SER', 'writeSkew');
  check('PostgreSQL 17 SERIALIZABLE: write skew prevented, 40001 read/write dependencies', /prevented/.test(v.tag) && /read\/write dependencies/.test(v.text), v.text);
  v = await verdict('my', 'SER', 'writeSkew');
  check('MySQL 8.4 SERIALIZABLE: write skew prevented by a deadlock', /prevented/.test(v.tag) && /Deadlock/.test(v.text), v.text);
  v = await verdict('my', 'RU', 'dirtyRead');
  check('MySQL READ UNCOMMITTED: dirty read of 200', v.tag === 'occurs' && /200/.test(v.text), v.text);
  v = await verdict('pg', 'RU', 'dirtyRead');
  check('PostgreSQL READ UNCOMMITTED: no dirty read', v.tag === 'prevented', v.text);
  v = await verdict('my', 'SER', 'nonRepeatable');
  check('MySQL SERIALIZABLE non-repeatable read: prevented because T1 waits', v.tag === 'prevented (waits)', v.tag);
  v = await verdict('my', 'SER', 'phantom');
  check('MySQL SERIALIZABLE phantom: prevented because the INSERT waits', v.tag === 'prevented (waits)', v.tag);
  v = await verdict('my', 'RR', 'phantom');
  check('MySQL REPEATABLE READ phantom: reads stable but UPDATE changes 3 rows', v.tag === 'occurs (writes)' && /changed 3 rows/.test(v.text), v.text);

  // stepping: InnoDB RR lost update, T2 waits at step 4 and resumes when T1 commits at step 5
  await pick(p, 'my', 'RR', 'lostUpdate'); await step(p, 4);
  s = await st(p);
  check('step 4: T2 UPDATE is waiting for the lock', s.steps[3].status === 'waiting' && s.waits.join() === 'T2@4', JSON.stringify(s.steps[3]));
  await step(p, 1); s = await st(p);
  check('step 5: T1 COMMIT releases T2, whose UPDATE returns UPDATE 1', s.steps[4].result === 'COMMIT' && s.steps[3].status === 'done' && s.steps[3].resumedAt === 5 && s.steps[3].result === 'UPDATE 1', JSON.stringify(s.steps[3]));
  const verdictBox = await p.$('.iso .iso-verdict');
  check('no verdict before the run ends', !verdictBox);
  // MySQL SERIALIZABLE read skew: T1 blocked, its later statement queued
  await pick(p, 'my', 'SER', 'readSkew'); await step(p, 3);
  s = await st(p);
  check('MySQL SER read skew: T1 waits at step 2, step 3 is queued behind it', s.steps[1].status === 'waiting' && s.steps[2].status === 'queued', JSON.stringify(s.steps.slice(1, 3)));

  // matrix: 36 cells for the engine, one current; a cell loads its run
  const cells = await p.$$eval('.iso .iso-mbtn', n => n.length);
  const cur = await p.$$eval('.iso .iso-mbtn[aria-current="true"]', n => n.map(x => x.dataset.cell));
  check('matrix has 9 x 4 cells and marks the current run', cells === 36 && cur.join() === 'readSkew,SER', cells + ' ' + cur);
  await p.click('.iso [data-cell="writeSkew,RR"]'); s = await st(p);
  check('clicking a matrix cell loads that run from step 1', s.sc === 'writeSkew' && s.lv === 'RR' && s.qi === 0, JSON.stringify([s.sc, s.lv, s.qi]));

  // keyboard: Step button keeps focus while stepping
  await p.focus('.iso [data-iso="step"]'); await p.keyboard.press('Enter');
  check('Enter on Step advances one statement', (await st(p)).qi === 1);

  // 360px: no horizontal scroll with a finished run
  await p.setViewportSize({ width: 360, height: 800 });
  await pick(p, 'my', 'RR', 'phantom'); await runAll(p);
  check('no horizontal scroll at 360px', !(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)));
  check('no console errors', errs.length === 0, errs.join(' | '));

  await b.close();
  R.forEach(r => { if (!r.ok || process.env.VERBOSE) console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n + (r.ok ? '' : '  -> ' + r.d)); });
  const f = R.filter(r => !r.ok).length; console.log('\n' + (R.length - f) + '/' + R.length + ' passed'); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
