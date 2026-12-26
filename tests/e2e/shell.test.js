// E2E checks for the learning-page shell. Usage: node shell.test.js <path-to-index.html> <outDir>
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const INDEX = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'index.html'));
const OUT = process.argv[3] || path.join(__dirname, 'shots');
const URL = 'file:///' + INDEX.replace(/\\/g, '/');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
fs.mkdirSync(OUT, { recursive: true });

const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail: detail || '' }); }

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });

  for (const [w, h] of [[360, 740], [768, 1024], [1280, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));

    // Home
    await page.goto(URL + '#/');
    await page.waitForSelector('#home-title');
    await page.screenshot({ path: path.join(OUT, `home-${w}.png`), fullPage: false });
    const overflowHome = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    check(`[${w}] home: no horizontal scroll`, !overflowHome);

    // Lesson 0.1
    await page.goto(URL + '#/lesson/0.1');
    await page.waitForSelector('#lesson-title');
    await page.screenshot({ path: path.join(OUT, `lesson-${w}.png`), fullPage: false });
    const overflowLesson = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    check(`[${w}] lesson: no horizontal scroll`, !overflowLesson);

    // Touch targets: visible interactive elements in header, sidebar links, lesson buttons
    const small = await page.evaluate(() => {
      const sel = '.topbar button, .topbar a, .topbar input, .lesson-tools button, .pager a, [role="tab"], .toc a, .copy-btn';
      return [...document.querySelectorAll(sel)].filter(el => el.offsetParent !== null).map(el => {
        const r = el.getBoundingClientRect();
        return { t: (el.getAttribute('aria-label') || el.textContent || el.id).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) };
      }).filter(x => x.h < 44 || x.w < 44);
    });
    check(`[${w}] touch targets >= 44px`, small.length === 0, JSON.stringify(small));

    // Drawer / sidebar behaviour
    if (w < 1200) {
      await page.click('#menuBtn');
      await page.waitForTimeout(250);
      const open = await page.evaluate(() => document.getElementById('sidebar').classList.contains('open') && document.getElementById('menuBtn').getAttribute('aria-expanded') === 'true');
      check(`[${w}] drawer opens, aria-expanded=true`, open);
      const focusInside = await page.evaluate(() => document.getElementById('sidebar').contains(document.activeElement));
      check(`[${w}] focus moves into drawer`, focusInside);
      for (let i = 0; i < 300; i++) await page.keyboard.press('Tab');
      const trapped = await page.evaluate(() => document.getElementById('sidebar').contains(document.activeElement));
      check(`[${w}] focus trapped in drawer`, trapped);
      await page.screenshot({ path: path.join(OUT, `drawer-${w}.png`) });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      const closed = await page.evaluate(() => !document.getElementById('sidebar').classList.contains('open') && document.activeElement && document.activeElement.id === 'menuBtn');
      check(`[${w}] Esc closes drawer and restores focus`, closed);
    } else {
      const visible = await page.isVisible('#sidebar');
      check(`[${w}] sidebar visible on desktop`, visible);
      await page.click('#menuBtn');
      const hidden = !(await page.isVisible('#sidebar'));
      check(`[${w}] sidebar collapses via menu button`, hidden);
      await page.click('#menuBtn');
      const tocVisible = await page.isVisible('.lesson-toc-side');
      check(`[${w}] side TOC visible on desktop`, tocVisible);
    }

    // Search
    if (w < 768) { await page.click('#searchToggle'); }
    await page.fill('#searchInput', 'hashmap');
    await page.waitForSelector('#searchResults .sr-item', { timeout: 3000 }).catch(() => {});
    const firstHit = await page.textContent('#searchResults .sr-item .sr-title').catch(() => '');
    check(`[${w}] search 'hashmap' finds 3.3`, /3\.3/.test(firstHit), firstHit);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    check(`[${w}] search Enter navigates`, (await page.evaluate(() => location.hash)) === '#/lesson/3.3');
    const plannedId = await page.evaluate(() => LP.catalog.lessons.find(l => !l.built).id);   // first unwritten lesson
    await page.goto(URL + '#/lesson/' + plannedId); await page.waitForSelector('#lesson-title');
    const planned = await page.textContent('.planned-box').catch(() => '');
    check(`[${w}] planned lesson shows planned state`, /planned/.test(planned));

    // Full-text search over built lesson body
    if (w < 768 && !(await page.isVisible('#searchInput'))) await page.click('#searchToggle');
    await page.fill('#searchInput', 'bookmark');
    await page.waitForTimeout(600);
    const ft = await page.textContent('#searchResults').catch(() => '');
    check(`[${w}] full-text search finds lesson body text`, /0\.1/.test(ft), ft.slice(0, 120));
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');

    errors.length ? check(`[${w}] no console errors/warnings`, false, errors.join(' | ')) : check(`[${w}] no console errors/warnings`, true);
    await ctx.close();
  }

  // Persistence, theme, completion, notes, glossary (desktop)
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL + '#/lesson/0.1');
  await page.waitForSelector('#doneBtn');
  await page.click('#doneBtn');
  await page.fill('#noteBox', 'my test note');
  await page.waitForTimeout(800);
  await page.click('#bmBtn');
  await page.click('#displayBtn');
  await page.check('#displayPanel input[value="dark"]');
  await page.check('#displayPanel input[value="l"]');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForSelector('#doneBtn');
  const st = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme, font: document.documentElement.dataset.font,
    done: document.getElementById('doneBtn').getAttribute('aria-pressed'),
    note: document.getElementById('noteBox').value,
    bm: document.getElementById('bmBtn').getAttribute('aria-pressed'),
    pct: document.getElementById('overallPct').textContent,
    fs: getComputedStyle(document.body).fontSize, bg: getComputedStyle(document.body).backgroundColor
  }));
  check('reload: theme dark persisted', st.theme === 'dark', st.bg);
  check('reload: font L persisted (19px)', st.font === 'l' && st.fs === '19px', st.fs);
  check('reload: completion persisted', st.done === 'true');
  check('reload: note persisted', st.note === 'my test note');
  check('reload: bookmark persisted', st.bm === 'true');
  await page.screenshot({ path: path.join(OUT, 'lesson-dark-1280.png') });

  // Continue button on Home resumes last lesson
  await page.goto(URL + '#/');
  const cont = await page.textContent('.hero .btn.primary');
  check('home: continue button points to last lesson', /0\.1/.test(cont), cont);
  const bmList = await page.textContent('#bm-h + ul').catch(() => '');
  check('home: bookmark listed', /0\.1/.test(bmList));

  // Glossary tooltip via keyboard
  await page.goto(URL + '#/lesson/0.1');
  await page.waitForSelector('dfn[data-g]');
  await page.focus('dfn[data-g="weak-topic"]');
  const tipShown = await page.evaluate(() => !document.getElementById('glossTip').hidden && /70%/.test(document.getElementById('glossTip').textContent));
  check('glossary tip shows on focus', tipShown);
  await page.keyboard.press('Escape');
  check('glossary tip closes on Esc', await page.evaluate(() => document.getElementById('glossTip').hidden));

  // Exercises tab renders solution details
  const ex = await page.$$eval('#panel-ex details', d => d.length);
  check('exercises tab renders hint/solution', ex >= 2, String(ex));

  // Settings export button exists and reset works
  await page.goto(URL + '#/settings');
  page.once('dialog', d => d.accept());
  await page.click('#resetBtn');
  await page.waitForTimeout(400);
  const afterReset = await page.evaluate(() => document.getElementById('overallPct').textContent);
  check('settings: reset clears progress', afterReset === '0%', afterReset);

  // Storage unavailable: page still works
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx2.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
  });
  const p2 = await ctx2.newPage();
  const e2 = [];
  p2.on('pageerror', e => e2.push(e.message));
  await p2.goto(URL + '#/lesson/0.1');
  await p2.waitForSelector('#lesson-title');
  const toast = await p2.textContent('#toast');
  check('no storage: lesson still renders', true);
  check('no storage: learner warned', /not be saved/.test(toast), toast);
  check('no storage: no uncaught errors', e2.length === 0, e2.join('|'));

  // Unknown route + bad lesson id
  await p2.goto(URL + '#/nope');
  check('unknown route shows not-found page', /Page not found/.test(await p2.textContent('main')));
  await p2.goto(URL + '#/lesson/99.99');
  check('unknown lesson shows message', /Lesson not found/.test(await p2.textContent('main')));

  check('desktop run: no uncaught errors', errs.length === 0, errs.join('|'));
  await browser.close();

  const failed = results.filter(r => !r.ok);
  results.forEach(r => console.log((r.ok ? 'PASS ' : 'FAIL ') + r.name + (r.detail && !r.ok ? '  -> ' + r.detail : '')));
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error('TEST RUN ERROR', e); process.exit(2); });
