// Checks js/widgets/sim-hashring.js (lesson 11.2) against an independent computation.
// Ground truth: RingRef.java / RingRef2.java using Guava 33.3.0 Hashing.murmur3_32_fixed() (seed 0, UTF-8) on
// Temurin 25.0.5.1, 2026-12-10 (scratchpad verify/g11/hashring; outputs copied into notes-g11.md).
// Ring rule in both: tokens "node-X#i", owner = first token with position >= hash(key), wrapping; mod-N = nodes[hash % N].
// Usage: NODE_PATH=<dir with playwright-core> node tests/e2e/sim-hashring.test.js
const { chromium } = require('playwright-core');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const URL = 'file:///' + path.join(ROOT, 'index.html').split(path.sep).join('/') + '?dev=1#/lesson/11.2';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const R = []; const check = (n, ok, d) => R.push({ n, ok: !!ok, d: d || '' });
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Values printed by the Java reference programs.
const VECTORS = { '': 0, 'hello': 613153351, 'key-0': 3812096191, 'node-A#0': 1648255179, 'user:42': 3349586805, 'The quick brown fox jumps over the lazy dog': 776992547 };
const JAVA = {
  join1: { ring: 1539, mod: 7935, counts: { 'node-A': 1639, 'node-B': 394, 'node-C': 3358, 'node-D': 3070, 'node-E': 1539 } },
  join10: { ring: 1603, counts: { 'node-A': 2330, 'node-B': 1852, 'node-C': 1751, 'node-D': 2464, 'node-E': 1603 } },
  join100: { ring: 1933, mod: 7935, counts: { 'node-A': 2423, 'node-B': 1772, 'node-C': 1938, 'node-D': 1934, 'node-E': 1933 } },
  leave100: { ring: 1772, mod: 7988, counts: { 'node-A': 2700, 'node-C': 2683, 'node-D': 2325, 'node-E': 2292 } },
  leave1: { ring: 394 },
  modCounts5: { 'node-A': 1986, 'node-B': 1981, 'node-C': 2048, 'node-D': 2024, 'node-E': 1961 },
  sweep: [7501, 6666, 6676], spread500: 1.09, spread1: 1.68,
  notes: { ring: 3150, mod: 6657 },
  hot: { owner: 'node-E', shareE: 43.5, addRing: 1629, addMod: 8352 },
  lookup: { owner: 'node-D', prefs: ['node-D', 'node-B', 'node-C'], prefsV1: ['node-D', 'node-C', 'node-A'] }
};

async function st(p) { return p.evaluate(() => document.querySelector('.hr').parentNode.hrState()); }
async function load(p, key) { await p.selectOption('.hr select[id$="-preset"]', key); await p.click('.hr [data-hr="load"]'); }
async function step(p) { await p.click('.hr [data-hr="step"]'); }
async function runAll(p) { await p.click('.hr [data-hr="runall"]'); }

(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForSelector('.hr .hm-status');

  // 1. Hash function matches Guava murmur3_32_fixed
  const got = await p.evaluate(v => { const m = LP.widgets['sim-hashring'].model; const o = {}; Object.keys(v).forEach(k => { o[k] = m.murmur3_32(k); }); return o; }, VECTORS);
  check('murmur3_32 matches Guava for 6 test strings', eq(got, VECTORS), JSON.stringify(got));
  const nonAscii = await p.evaluate(() => LP.widgets['sim-hashring'].model.murmur3_32('Zürich'));
  check('murmur3_32 hashes UTF-8 bytes (non-ASCII key gives an unsigned 32-bit value)', Number.isInteger(nonAscii) && nonAscii >= 0 && nonAscii < 4294967296, String(nonAscii));

  // 2. Initial mount from the spec: 4 nodes, 1 vnode, 10,000 keys
  let s = await st(p);
  check('mounts with spec: 4 nodes, 1 vnode, 10000 keys, 4 tokens', eq(s.nodes, ['node-A', 'node-B', 'node-C', 'node-D']) && s.vnodes === 1 && s.keys === 10000 && s.tokens === 4, JSON.stringify(s));

  // 3. Join with one token per node: only node-B gives up keys
  await load(p, 'join1'); await step(p); s = await st(p);
  check('join1: ring moved 1539, mod-N moved 7935', s.last.ringMoved === JAVA.join1.ring && s.last.modMoved === JAVA.join1.mod, JSON.stringify(s.last));
  check('join1: per-node counts match Java (node-B left with 394)', eq(s.counts, JAVA.join1.counts), JSON.stringify(s.counts));
  check('join1: mod-N counts on 5 nodes match Java', eq(s.modCounts, JAVA.modCounts5), JSON.stringify(s.modCounts));
  check('join1: spread 1.68', s.spread.toFixed(2) === '1.68', String(s.spread));
  check('join1: ideal = 2000', s.last.ideal === 2000, String(s.last.ideal));

  // 4. Join with 100 vnodes
  await load(p, 'join100'); await runAll(p); s = await st(p);
  check('join100: ring moved 1933, mod-N 7935', s.last.ringMoved === JAVA.join100.ring && s.last.modMoved === JAVA.join100.mod, JSON.stringify(s.last));
  check('join100: counts match Java', eq(s.counts, JAVA.join100.counts), JSON.stringify(s.counts));
  check('join100: 500 tokens', s.tokens === 500, String(s.tokens));

  // 5. Leave with 100 vnodes
  await load(p, 'leave'); await step(p); s = await st(p);
  check('leave: node-B leaves, ring moved 1772, mod-N 7988', s.last.ringMoved === JAVA.leave100.ring && s.last.modMoved === JAVA.leave100.mod && !s.nodes.includes('node-B'), JSON.stringify(s.last));
  check('leave: counts match Java', eq(s.counts, JAVA.leave100.counts), JSON.stringify(s.counts));

  // 6. Vnode sweep
  await load(p, 'sweep'); s = await st(p);
  check('sweep: starts at spread 1.68 with 1 vnode', s.spread.toFixed(2) === JAVA.spread1.toFixed(2), String(s.spread));
  const moved = [];
  for (let i = 0; i < 3; i++) { await step(p); s = await st(p); moved.push(s.last.ringMoved); check(`sweep step ${i + 1}: mod-N moved 0`, s.last.modMoved === 0, String(s.last.modMoved)); }
  check('sweep: ring moved 7501, 6666, 6676', eq(moved, JAVA.sweep), JSON.stringify(moved));
  check('sweep: spread 1.09 at 500 vnodes', s.spread.toFixed(2) === JAVA.spread500.toFixed(2) && s.vnodes === 500, String(s.spread));

  // 7. Notes' router 2 -> 3
  await load(p, 'notes'); await runAll(p); s = await st(p);
  check('notes: 2 -> 3 nodes, ring 3150, mod-N 6657', s.last.ringMoved === JAVA.notes.ring && s.last.modMoved === JAVA.notes.mod, JSON.stringify(s.last));

  // 8. Hot key
  await load(p, 'hot'); await step(p); s = await st(p);
  check('hot: node-E serves 43.5% of requests', (s.requests['node-E'] * 100).toFixed(1) === JAVA.hot.shareE.toFixed(1), JSON.stringify(s.requests));
  await step(p); s = await st(p);
  check('hot: adding node-F moves 1629 (mod-N 8352)', s.last.ringMoved === JAVA.hot.addRing && s.last.modMoved === JAVA.hot.addMod, JSON.stringify(s.last));
  check('hot: hot key still on node-E after node-F joins', s.requests['node-E'] > 0.3 && s.requests['node-F'] < 0.2, JSON.stringify(s.requests));

  // 9. Lookup and preference list
  await load(p, 'lookup'); await step(p); s = await st(p);
  check('lookup user:42: owner node-D, replicas D, B, C', s.lookup.owner === JAVA.lookup.owner && eq(s.lookup.prefs, JAVA.lookup.prefs) && s.lookup.pos === VECTORS['user:42'], JSON.stringify(s.lookup));

  // 10. Manual controls: reset, vnodes select, add, remove, lookup form
  await p.click('.hr [data-hr="reset"]'); await p.click('.hr [data-hr="add"]'); s = await st(p);
  check('controls: reset + Add node gives the join1 result', s.last.ringMoved === JAVA.join1.ring && s.nodes.length === 5, JSON.stringify(s.last));
  await p.fill('.hr input[id$="-key"]', 'user:42'); await p.click('.hr .hr-form button[type="submit"]'); s = await st(p);
  check('controls: lookup form, v=1 replicas D, C, A', eq(s.lookup.prefs, JAVA.lookup.prefsV1), JSON.stringify(s.lookup));
  await p.selectOption('.hr select[id$="-rm"]', 'node-B'); await p.click('.hr [data-hr="remove"]'); s = await st(p);
  check('controls: removing node-B at v=1 moves 394', s.last.ringMoved === JAVA.leave1.ring, JSON.stringify(s.last));
  await p.click('.hr [data-hr="reset"]'); await p.selectOption('.hr select[id$="-v"]', '10'); await p.click('.hr [data-hr="add"]'); s = await st(p);
  check('controls: 10 vnodes, join moves 1603, counts match Java', s.last.ringMoved === JAVA.join10.ring && eq(s.counts, JAVA.join10.counts), JSON.stringify(s.counts));
  await p.selectOption('.hr select[id$="-k"]', '100000'); s = await st(p);
  check('controls: 100,000 keys placed', s.keys === 100000 && Object.values(s.counts).reduce((a, c) => a + c, 0) === 100000, JSON.stringify(s.counts));
  await p.fill('.hr input[id$="-key"]', ''); await p.click('.hr .hr-form button[type="submit"]');
  const errMsg = await p.textContent('.hr .hm-error');
  check('validation: empty key shows an error', /1–40/.test(errMsg), errMsg);

  // 11. Keyboard: Load focuses Step; after the last step focus lands on the log
  await load(p, 'join100');
  check('keyboard: focus on Step after Load', await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-hr') === 'step'));
  await p.keyboard.press('Enter');
  check('keyboard: focus on log after last step', await p.evaluate(() => document.activeElement && document.activeElement.classList.contains('hm-log')));

  // 12. Narrow screen: no horizontal overflow, SVG fits
  await p.setViewportSize({ width: 360, height: 800 }); await p.waitForTimeout(200);
  check('360px: no horizontal scroll', !(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)));
  check('360px: ring SVG fits its panel', await p.evaluate(() => { const svg = document.querySelector('.hr .hr-ring svg'); const pan = svg.closest('.hm-panel'); return svg.getBoundingClientRect().width <= pan.getBoundingClientRect().width + 1; }));

  check('no console errors', errs.length === 0, errs.join(' | '));
  await b.close();
  R.forEach(r => { if (!r.ok || process.env.VERBOSE) console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n + (r.ok ? '' : '  -> ' + r.d)); });
  const f = R.filter(r => !r.ok).length; console.log(`\n${R.length - f}/${R.length} passed`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
