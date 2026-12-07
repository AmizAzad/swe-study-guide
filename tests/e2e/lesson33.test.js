// E2E checks for template lesson 3.3, quiz, flashcards, review hub, widgets.
const { chromium } = require('playwright-core');
const path = require('path'); const fs = require('fs');
const INDEX = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'index.html'));
const OUT = process.argv[3] || path.join(__dirname, 'shots');
const URL = 'file:///' + INDEX.replace(/\\/g, '/');
fs.mkdirSync(OUT, { recursive: true });
const results = []; const check = (n, ok, d) => results.push({ n, ok: !!ok, d: d || '' });

async function simState(page) { return page.evaluate(() => { const s = document.querySelector('.widget-slot .hm').parentNode.hmState(); return { cap: s.cap, size: s.size, thr: s.thr, crashed: s.crashed, n: s.n, table: s.table && s.table.map(b => ({ keys: b.nodes.map(x => x.k), tree: b.tree })), buckets: s.buckets && s.buckets.map(b => b.map(x => x.k)) }; }); }
async function loadPreset(page, key) { await page.selectOption('.hm select[id$="-preset"]', key); await page.click('.hm [data-hm="load"]'); }

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  for (const [w, h] of [[360, 740], [768, 1024], [1280, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage(); const errs = [];
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(URL + '#/lesson/3.3');
    await page.waitForSelector('.hm .hm-grid, .hm .hm-buckets');
    await page.waitForSelector('.cc');
    check(`[${w}] 3.3 renders with simulator + code compare`, true);
    check(`[${w}] code highlighted`, await page.$$eval('.hl-kw', n => n.length) > 5);
    check(`[${w}] no horizontal scroll`, !(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)));
    const small = await page.evaluate(() => [...document.querySelectorAll('.hm button, .hm input, .hm select, .cc button, [role="tab"]')].filter(e => e.offsetParent).map(e => { const t = (e.type === 'radio' || e.type === 'checkbox') ? e.closest('label') : e; const r = t.getBoundingClientRect(); return { t: (e.textContent || e.name || e.id).trim().slice(0, 20), h: Math.round(r.height), w: Math.round(r.width) }; }).filter(x => x.h < 44 || x.w < 44));
    check(`[${w}] widget touch targets >= 44px`, small.length === 0, JSON.stringify(small));
    await page.locator('.hm').scrollIntoViewIfNeeded();
    await loadPreset(page, 'attack');
    await page.screenshot({ path: path.join(OUT, `sim-${w}.png`), fullPage: false });
    check(`[${w}] no console errors`, errs.length === 0, errs.join(' | '));
    await ctx.close();
  }

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(URL + '#/lesson/3.3');
  await page.waitForSelector('.hm');

  // --- Simulator vs verified JDK 25 behaviour ---
  await loadPreset(page, 'attack');
  const caps = [];
  for (let i = 1; i <= 16; i++) { await page.click('.hm [data-hm="step"]'); const s = await simState(page); const treeBins = s.table.filter(b => b.tree).length; caps.push(s.cap + (treeBins ? 'T' : '')); }
  check('sim attack: capacities match JDK (8x16, #9 32, #10 64, #11+ tree)', caps.join(',') === '16,16,16,16,16,16,16,16,32,64,64T,64T,64T,64T,64T,64T', caps.join(','));
  await loadPreset(page, 'seq'); await page.click('.hm [data-hm="runall"]');
  let s = await simState(page); check('sim seq: 13 entries -> capacity 32, threshold 24', s.cap === 32 && s.size === 13 && s.thr === 24, JSON.stringify([s.cap, s.size, s.thr]));
  await loadPreset(page, 'split'); await page.click('.hm [data-hm="runall"]');
  s = await simState(page); check('sim split: 17 -> bucket 17, 33 stays in 1', s.table[17].keys.includes('17') && s.table[1].keys.includes('33'), JSON.stringify([s.table[1], s.table[17]]));
  await loadPreset(page, 'spread'); await page.click('.hm [data-hm="runall"]');
  s = await simState(page); check('sim spread: buckets 1,2,3', s.table[1].keys[0] === '65536' && s.table[2].keys[0] === '131072' && s.table[3].keys[0] === '196608');
  await page.uncheck('.hm input[id$="-spread"]');
  for (const k of ['65536', '131072', '196608']) { await page.fill('.hm input[id$="-key"]', k); await page.click('.hm [data-op="put"]'); }
  s = await simState(page); check('sim no-spread: all three in bucket 0', s.table[0].keys.length === 3, JSON.stringify(s.table[0]));
  await page.check('.hm input[id$="-spread"]');
  await loadPreset(page, 'pdfRehash'); await page.click('.hm [data-hm="runall"]');
  s = await simState(page); const crashTxt = await page.textContent('.hm .hm-crashbox');
  check('sim notes map: 9th put -> StackOverflowError', /StackOverflowError/.test(crashTxt) && s.n === 9, crashTxt.slice(0, 80));
  await loadPreset(page, 'pdfIdentity'); await page.click('.hm [data-hm="runall"]');
  s = await simState(page); const lastLog = await page.textContent('.hm .hm-log li.latest');
  check('sim notes map: put(1000) twice -> 2 entries, get -> null', s.n === 2 && /null!/.test(lastLog), lastLog.slice(0, 80));
  // input validation
  await page.click('.hm input[value="jdk"]');
  await page.fill('.hm input[id$="-key"]', 'abc'); await page.click('.hm [data-op="put"]');
  check('sim rejects non-integer key with message', /whole number/.test(await page.textContent('.hm .hm-error')));

  // --- Code compare ---
  await page.click('.cc [data-cc="reveal"]');
  check('codecompare: 4 explanations, 5 marked lines', (await page.$$eval('.cc-bugs li', n => n.length)) === 4 && (await page.$$eval('.cc-marked', n => n.length)) === 5);
  await page.click('.cc [data-cc="fix"]');
  check('codecompare: fixed code shown', await page.isVisible('.cc [id$="-fix"] pre'));

  // --- Quiz: answer all correctly ---
  await page.click('#tab-quiz');
  await page.click('#panel-quiz [data-start="0"]');
  const L = await page.evaluate(() => LP.lessons.cached('3.3').quiz);
  for (let i = 0; i < L.length; i++) {
    const prompt = await page.$eval('#panel-quiz .quiz-prompt', e => e.innerHTML);
    const q = L.find(x => x.prompt === prompt);
    if (!q) { check('quiz: prompt matched', false, prompt.slice(0, 60)); break; }
    if (q.type === 'fill') await page.fill('#panel-quiz .quiz-input', q.answer);
    else {
      const want = q.type === 'tf' ? (q.answer ? 'True' : 'False') : q.choices[q.answer];
      const labels = await page.$$('#panel-quiz .quiz-choice');
      for (const lab of labels) { const html = await lab.$eval('span', e => e.innerHTML); if (html === want) { await lab.click(); break; } }
    }
    await page.click('#panel-quiz button[type="submit"]');
    const fb = await page.textContent('#panel-quiz .quiz-result');
    if (!/Correct/.test(fb) || /Not quite/.test(fb)) { check('quiz: q ' + q.id + ' accepted correct answer', false, fb); }
    await page.click('#panel-quiz .quiz-next');
  }
  const sum = await page.textContent('#panel-quiz .quiz-summary h3');
  check('quiz: all correct -> 10/10', /10 \/ 10/.test(sum), sum);
  check('quiz: offers mark complete at >=70%', await page.isVisible('#panel-quiz .quiz-complete'));
  // --- Quiz: answer all wrong -> weak topic ---
  await page.click('#panel-quiz .quiz-retry'); await page.click('#panel-quiz [data-start="0"]');
  for (let i = 0; i < L.length; i++) {
    const prompt = await page.$eval('#panel-quiz .quiz-prompt', e => e.innerHTML);
    const q = L.find(x => x.prompt === prompt);
    if (q.type === 'fill') await page.fill('#panel-quiz .quiz-input', 'nope');
    else {
      const want = q.type === 'tf' ? (q.answer ? 'True' : 'False') : q.choices[q.answer];
      const labels = await page.$$('#panel-quiz .quiz-choice');
      for (const lab of labels) { const html = await lab.$eval('span', e => e.innerHTML); if (html !== want) { await lab.click(); break; } }
    }
    await page.click('#panel-quiz button[type="submit"]');
    await page.click('#panel-quiz .quiz-next');
  }
  check('quiz: all wrong -> 0/10', /0 \/ 10/.test(await page.textContent('#panel-quiz .quiz-summary h3')));
  check('weak topic flagged in sidebar', /⚑/.test(await page.textContent('#sidebar a[href="#/lesson/3.3"]')));

  // --- Flashcards ---
  await page.click('#tab-cards');
  await page.focus('#panel-cards .fc-card');
  await page.keyboard.press('Space');
  check('flashcard flips with Space', await page.isVisible('#panel-cards .fc-back'));
  await page.click('#panel-cards [data-a="knew"]');
  const cardState = await page.evaluate(() => { const c = LP.store.state.cards; const k = Object.keys(c)[0]; return c[k]; });
  const days = Math.round((Date.parse(cardState.due) - Date.now()) / 86400000);
  check('knew it -> box 2, due in 1 day', cardState.box === 2 && days === 1, JSON.stringify(cardState));
  await page.click('#panel-cards [data-a="known"]');
  const boxes = await page.evaluate(() => Object.values(LP.store.state.cards).map(c => c.box).sort());
  check('mark as known -> box 5', boxes.includes(5), JSON.stringify(boxes));
  // tabs keyboard
  await page.focus('#tab-cards'); await page.keyboard.press('ArrowRight');
  check('tabs: ArrowRight moves to exercises', await page.isVisible('#panel-ex'));

  // --- Review hub ---
  await page.goto(URL + '#/review');
  await page.waitForSelector('#rvQuiz');
  const dueTxt = await page.textContent('#rv-cards + p');
  const dueM = dueTxt.match(/(\d+) of (\d+) cards are due now/);
  check('review: due count reflects scheduled cards', dueM && +dueM[1] < +dueM[2], dueTxt);   // cards rated in 3.3 are no longer due
  check('review: 3.3 listed as weak', /3\.3/.test(await page.textContent('#rv-weak + *')));
  await page.click('#rvTimed');
  await page.waitForSelector('#rvQuizHost .quiz-timer');
  check('review: timed mixed quiz starts with timer', /⏱ \d+:\d\d/.test(await page.textContent('#rvQuizHost .quiz-timer')));
  await page.click('#rvDue');
  check('review: due deck renders', await page.isVisible('#rvDeck .fc-card'));

  // --- Print emulation ---
  await page.goto(URL + '#/lesson/3.3'); await page.waitForSelector('.hm');
  await page.emulateMedia({ media: 'print' });
  check('print: sidebar hidden', !(await page.isVisible('#sidebar')));
  check('print: go-deeper content visible', await page.isVisible('details.deeper > div'));
  await page.emulateMedia({ media: 'screen' });

  // dark screenshot of widget
  await page.evaluate(() => { LP.store.setSetting('theme', 'dark'); LP.ui.applyDisplay(); });
  await page.locator('.cc').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(OUT, 'cc-dark-1280.png') });
  await page.locator('.hm').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(OUT, 'sim-dark-1280.png') });

  check('desktop run: no errors', errs.length === 0, errs.join(' | '));
  await browser.close();
  results.forEach(r => console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n + (r.ok ? '' : '  -> ' + r.d)));
  const f = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - f}/${results.length} passed`);
  process.exit(f ? 1 : 0);
})().catch(e => { console.error('TEST RUN ERROR', e); process.exit(2); });
