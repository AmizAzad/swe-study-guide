// Engine checks on tests/widgets.html. Usage: node widgets.test.js [outDir]
const { chromium } = require('playwright-core');
const path = require('path'), fs = require('fs');
const URL = 'file:///' + path.join(__dirname, '..', 'widgets.html').split(path.sep).join('/');
const OUT = process.argv[2] || path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const R = []; const check = (n, ok, d) => R.push({ n, ok: !!ok, d: d || '' });

(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  for (const w of [360, 1280]) {
    const p = await (await b.newContext({ viewport: { width: w, height: 800 } })).newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(URL); await p.waitForSelector('.tableviz');
    check(`[${w}] all 9 widgets mounted`, (await p.$$('figure.widget')).length === 9);
    check(`[${w}] no horizontal scroll`, !(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)));
    const small = await p.evaluate(() => [...document.querySelectorAll('figure.widget button, figure.widget input, figure.widget select')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.id).trim().slice(0, 15), h: Math.round(r.height), w: Math.round(r.width) }; }).filter(x => x.h < 44 || x.w < 44));
    check(`[${w}] touch targets >= 44px`, small.length === 0, JSON.stringify(small));
    // stepper
    await p.click('#w-stepper [data-p="next"]');
    check(`[${w}] stepper advances`, /Second step/.test(await p.textContent('#w-stepper .stepper-caption')));
    await p.focus('#w-stepper figure'); await p.keyboard.press('End');
    check(`[${w}] stepper End key`, /Step 3 of 3/.test(await p.textContent('#w-stepper .player-count')));
    // state machine
    await p.click('#w-sm [data-t="0"]');
    check(`[${w}] statemachine legal transition`, /RUNNABLE/.test(await p.textContent('#w-sm .sm-cur')));
    await p.click('#w-sm [data-x="0"]');
    check(`[${w}] statemachine illegal explained`, /IllegalThreadStateException/.test(await p.textContent('#w-sm .sm-msg')));
    // algoviz
    await p.click('#w-av-array [data-p="last"]');
    check(`[${w}] algoviz array last frame`, /Sorted/.test(await p.textContent('#w-av-array .stepper-caption')) && (await p.$$('#w-av-array .av-cell.m-done')).length === 3);
    await p.click('#w-av-tree [data-p="next"]');
    check(`[${w}] algoviz tree renders 4 nodes`, (await p.$$('#w-av-tree .av-tn')).length === 4);
    check(`[${w}] algoviz graph renders`, (await p.$$('#w-av-graph .av-tn')).length === 3 && (await p.$$('#w-av-graph line.av-edge')).length === 3);
    check(`[${w}] algoviz list shows back-pointer`, /→ 2/.test(await p.textContent('#w-av-list .av-back')));
    // calc
    await p.fill('#w-calc input', '1000000');
    check(`[${w}] calc recomputes`, /2,097,152/.test(await p.textContent('#w-calc .calc-out')));
    await p.fill('#w-calc input', '-5');
    check(`[${w}] calc validates range`, /must be between/.test(await p.textContent('#w-calc .calc-out')));
    // decision
    await p.click('#w-dt [data-o="0"]'); await p.click('#w-dt [data-o="0"]');
    check(`[${w}] decision reaches result`, /TreeMap/.test(await p.textContent('#w-dt .dt-result')));
    await p.click('#w-dt .dt-back');
    check(`[${w}] decision back via path`, await p.isVisible('#w-dt [data-o="0"]'));
    // tableviz
    check(`[${w}] tableviz NULL rendering`, /NULL/.test(await p.textContent('#w-tv')));
    await p.screenshot({ path: path.join(OUT, `widgets-${w}.png`), fullPage: true });
    await p.evaluate(() => document.documentElement.dataset.theme = 'dark');
    await p.screenshot({ path: path.join(OUT, `widgets-dark-${w}.png`), fullPage: true });
    check(`[${w}] no errors`, errs.length === 0, errs.join(' | '));
  }
  await b.close();
  R.forEach(r => console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n + (r.ok ? '' : '  -> ' + r.d)));
  const f = R.filter(r => !r.ok).length; console.log(`\n${R.length - f}/${R.length} passed`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
