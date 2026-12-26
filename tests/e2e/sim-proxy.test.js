// Checks js/widgets/sim-proxy.js (lesson 13.4) against real Spring Boot 4.2.0 runs.
// Ground truth: tests/e2e/sim-proxy.runs.txt, recorded 2026-12-15 by g13.aop.AopApp (SCRATCH/verify/g13) on
// spring-aop 7.1.0 + AspectJ weaver 1.9.27, Temurin 25.0.5.1: every combination of proxy type (CGLIB/JDK),
// injection (interface/class), aspect order, normal/final method, internal call (none/this/self) and return/throw (96 runs).
// Usage: node tests/e2e/sim-proxy.test.js   (playwright-core from tests/e2e/node_modules; CHROME overrides the browser path)
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const URL = 'file:///' + path.join(ROOT, 'index.html').split(path.sep).join('/') + '?dev=1#/lesson/13.4';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const R = []; const check = (n, ok, d) => R.push({ n, ok: !!ok, d: d || '' });

function loadRuns() {
  const cases = [];
  for (const raw of fs.readFileSync(path.join(__dirname, 'sim-proxy.runs.txt'), 'utf8').split(/\r?\n/)) {
    if (!raw.trim() || raw.startsWith('#')) continue;
    const i = raw.indexOf(' => ');
    const key = raw.slice(0, i), rest = raw.slice(i + 4);
    const j = rest.indexOf(' | ');
    const [proxy, inject, order, method, call, fail] = key.split('|');
    cases.push({ key, raw: rest, outcome: rest.slice(0, j), events: rest.slice(j + 3).trim(),
      cfg: { proxy, inject, order, method, call, fail: fail === 'throws' } });
  }
  return cases;
}

(async () => {
  const cases = loadRuns();
  const b = await chromium.launch({ executablePath: CHROME });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForSelector('.sp .sp-qtext');

  // 1. Model vs every recorded run (outcome and event sequence), and the embedded copy vs the runs file.
  const res = await p.evaluate(cs => {
    const W = window.LP.widgets['sim-proxy'];
    const bad = [], embedBad = [];
    cs.forEach(c => {
      const r = W.model(c.cfg);
      if (r.outcome !== c.outcome || r.events.join(' ') !== c.events) bad.push(c.key);
      if (W.runs[c.key] !== c.raw) embedBad.push(c.key);
    });
    return { bad, embedBad, embedded: Object.keys(W.runs).length };
  }, cases);
  check('model matches all ' + cases.length + ' recorded runs (outcome + events)', cases.length === 96 && res.bad.length === 0, res.bad.length + ' mismatches: ' + res.bad.slice(0, 5).join(', '));
  check('embedded recordings equal the runs file', res.embedded === 96 && res.embedBad.length === 0, res.embedBad.slice(0, 5).join(', '));

  // 2. UI scenarios.
  const st = () => p.evaluate(() => { const s = document.querySelector('.sp').parentNode.proxyState(); return { outcome: s.R.outcome, events: s.R.events, shown: s.shown, total: s.R.steps.length, playing: s.playing, key: s.R.key }; });
  async function load(key) { await p.selectOption('.sp select[id$="-preset"]', key); await p.click('.sp [data-sp="load"]'); }
  const out = () => p.textContent('.sp .sp-out');
  const ver = () => p.textContent('.sp .sp-ver');

  let s = await st();
  check('mounts with the first preset (basic) loaded and not yet run', s.key === 'cglib|interface|loggingFirst|plain|none|returns' && s.shown === 0, JSON.stringify(s));
  await p.click('.sp [data-sp="runall"]'); s = await st();
  check('basic: returns ok, Logging is the outer aspect', s.outcome === 'returned ok' && s.events[0] === 'Logging.around>place' && s.events[s.events.length - 1] === 'Logging.around<place' && /returned ok/.test(await out()), JSON.stringify(s.events.slice(0, 2)));
  check('recorded-run panel confirms the match', /matches this real run/.test(await ver()) && /Spring Boot 4\.2\.0/.test(await ver()));

  await load('self');
  let auditNoAdvice = false;
  for (let i = 0; i < 60; i++) {
    const btn = await p.$('.sp [data-sp="step"]:not([hidden])'); if (!btn) break;
    await btn.click();
    const hotTarget = await p.$eval('.sp .sp-box[data-at="target"]', e => e.classList.contains('sp-hot'));
    if (hotTarget && /this\.audit\(\)/.test(await p.textContent('.sp .sp-now'))) auditNoAdvice = true;
  }
  s = await st();
  check('self-invocation: stepping highlights the target box at this.audit()', auditNoAdvice);
  check('self-invocation: audit() body runs with no advice around it', s.events.includes('body:audit@target') && !s.events.some(e => /audit$/.test(e) && /around|before|after/.test(e)), s.events.join(' '));
  await load('selfFix'); await p.click('.sp [data-sp="runall"]'); s = await st();
  check('self proxy fix: audit() gets the full advice chain', s.events.includes('Logging.around>audit') && s.events.includes('Metrics.after:audit'));
  await load('throws'); await p.click('.sp [data-sp="runall"]'); s = await st();
  check('target throws: afterThrowing + after run, caller gets IllegalStateException', s.outcome === 'threw IllegalStateException: out of stock' && s.events.includes('Logging.afterThrowing:place') && !s.events.some(e => e.includes('afterReturning')));
  await load('order'); await p.click('.sp [data-sp="runall"]'); s = await st();
  check('@Order swapped: Metrics becomes the outer aspect', s.events[0] === 'Metrics.around>place');
  await load('final');
  let proxyHotAtBody = false;
  for (let i = 0; i < 20; i++) {
    const btn = await p.$('.sp [data-sp="step"]:not([hidden])'); if (!btn) break;
    await btn.click();
    if (/final, so the CGLIB subclass/.test(await p.textContent('.sp .sp-now'))) proxyHotAtBody = await p.$eval('.sp .sp-box[data-at="proxy"]', e => e.classList.contains('sp-hot'));
  }
  s = await st();
  check('final + CGLIB: body runs on the proxy, no advice, NullPointerException', proxyHotAtBody && s.outcome === 'threw NullPointerException' && s.events.join(' ') === 'body:place@proxy');
  await load('finalJdk'); await p.click('.sp [data-sp="runall"]'); s = await st();
  check('final + JDK proxy: advised as normal', s.outcome === 'returned ok' && s.events[0] === 'Logging.around>place');
  await load('jdkClass'); await p.click('.sp [data-sp="runall"]'); s = await st();
  check('JDK proxy + inject by class: startup failure shown', /BeanNotOfRequiredTypeException/.test(s.outcome) && /failed to start/.test(await out()) && s.events.length === 0);

  // 3. Replay and Play.
  await p.click('.sp [data-sp="replay"]'); s = await st();
  check('replay resets to step 0', s.shown === 0);
  await load('basic'); await p.click('.sp [data-sp="play"]'); await p.waitForTimeout(1600); s = await st();
  const focusOk = await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-sp') === 'play');
  check('play advances automatically and keeps focus on its button', s.shown >= 2 && s.playing && focusOk, JSON.stringify({ shown: s.shown, playing: s.playing, focusOk }));
  await p.click('.sp [data-sp="play"]'); const paused = await st(); await p.waitForTimeout(900); s = await st();
  check('pause stops the animation', !s.playing && s.shown === paused.shown);

  // 4. Custom form.
  if (!(await p.$eval('.sp details.sp-config', d => d.open))) await p.click('.sp details.sp-config summary');
  await p.selectOption('.sp select[name="proxy"]', 'jdk');
  await p.selectOption('.sp select[name="inject"]', 'interface');
  await p.selectOption('.sp select[name="method"]', 'final');
  await p.selectOption('.sp select[name="call"]', 'this');
  await p.setChecked('.sp input[name="fail"]', true);
  await p.click('.sp .sp-form button[type="submit"]');
  await p.click('.sp [data-sp="runall"]'); s = await st();
  const code = await p.textContent('.sp .sp-code');
  check('form: JDK + final + this + throws matches its recording', s.key === 'jdk|interface|loggingFirst|final|this|throws' && s.outcome === 'threw IllegalStateException: out of stock' && /matches this real run/.test(await ver()), JSON.stringify(s.key));
  check('code preview reflects the form', /proxy-target-class=false/.test(code) && /public final String place/.test(code) && /this\.audit\(\)/.test(code));

  // 5. Reuse through the spec: a second instance with two controls and a custom preset.
  const reuse = await p.evaluate(() => {
    const div = document.createElement('div'); document.querySelector('.sp').parentNode.after(div);
    window.LP.widgets['sim-proxy'].mount(div, { title: 'Reuse check', controls: ['proxy', 'fail'], presets: [{ label: 'Custom: JDK proxy, target throws', cfg: { proxy: 'jdk', fail: true } }] });
    const st2 = div.proxyState();
    const r = { controls: div.querySelectorAll('.sp-form select, .sp-form input').length, key: st2.R.key, title: div.querySelector('.widget-title').textContent };
    div.remove(); return r;
  });
  check('spec config: custom title, controls subset and preset', reuse.controls === 2 && reuse.key === 'jdk|interface|loggingFirst|plain|none|throws' && reuse.title === 'Reuse check', JSON.stringify(reuse));

  // 6. Small screen.
  await p.setViewportSize({ width: 360, height: 800 });
  await load('selfFix'); await p.click('.sp [data-sp="runall"]');
  check('360px: no horizontal scroll', !(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)));
  const small = await p.evaluate(() => [...document.querySelectorAll('.sp button, .sp input, .sp select, .sp summary')].filter(e => e.offsetParent).map(e => { const t = (e.type === 'checkbox') ? e.closest('label') : e; const r = t.getBoundingClientRect(); return { t: (e.textContent || e.name || '').trim().slice(0, 20), h: Math.round(r.height), w: Math.round(r.width) }; }).filter(x => x.h < 44 || x.w < 44));
  check('360px: widget targets >= 44px', small.length === 0, JSON.stringify(small));
  check('no console errors', errs.length === 0, errs.join(' | '));

  await b.close();
  R.forEach(r => console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n + (r.ok ? '' : '  -> ' + r.d)));
  const f = R.filter(r => !r.ok).length; console.log(`\n${R.length - f}/${R.length} passed`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
