#!/usr/bin/env node
/* Lesson validator (dev-only). Usage:
     node tests/validate-lessons.js                 → every lesson marked built in the catalog
     node tests/validate-lessons.js 1.1 1.2 …       → just these ids (built flag not required)
     node tests/validate-lessons.js --glossary extra.json 1.1   → also accept terms from a pending glossary file
   Exit code 1 if any error. Warnings do not fail. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const PDFS = ['Apache_Kafka_29Dec25.pdf', 'Code_29Dec25.pdf', 'Data_Structures_29Dec25.pdf', 'Database_29Dec25.pdf', 'Design_Patterns_29Dec25.pdf', 'Hibernate_29Dec25.pdf', 'JUnit_Mockito_29Dec25.pdf', 'Java_29Dec25.pdf', 'Spring_29Dec25.pdf'];
const ENGINES = ['stepper', 'statemachine', 'algoviz', 'calc', 'decision', 'tableviz', 'codecompare'];
const VOID = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'wbr', 'col', 'area', 'source', 'path', 'circle', 'rect', 'line', 'polygon', 'polyline', 'ellipse', 'stop', 'use']);

function load(file, ctx) { vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file }); }
function ctxNew() { const c = { console }; c.window = c; vm.createContext(c); return c; }

const args = process.argv.slice(2);
let extraGloss = {};
const gi = args.indexOf('--glossary');
if (gi >= 0) { extraGloss = JSON.parse(fs.readFileSync(args[gi + 1], 'utf8')); args.splice(gi, 2); }

const base = ctxNew();
load(path.join(ROOT, 'content/catalog.js'), base);
load(path.join(ROOT, 'content/glossary.js'), base);
const cat = base.LP.catalog, gloss = Object.assign({}, base.LP.glossary, extraGloss);
const byId = Object.fromEntries(cat.lessons.map(l => [l.id, l]));
const ids = args.length ? args : cat.lessons.filter(l => l.built).map(l => l.id);
const pad = n => (n < 10 ? '0' : '') + n;

function checkHtml(where, html, errs) {
  if (/<script\b/i.test(html)) errs.push(where + ': contains <script>');
  if (/\son[a-z]+\s*=/i.test(html)) errs.push(where + ': contains inline on* handler');
  if (/javascript:/i.test(html)) errs.push(where + ': contains javascript: URL');
  if (/\b(TODO|TBD|lorem ipsum|FIXME)\b/i.test(html)) errs.push(where + ': contains placeholder text');
  const stack = [];
  const re = /<\/?([a-zA-Z][\w-]*)([^>]*)>/g; let m;
  const src = html.replace(/<!--[\s\S]*?-->/g, '');
  while ((m = re.exec(src))) {
    const tag = m[1].toLowerCase(), closing = m[0][1] === '/', selfClose = /\/\s*$/.test(m[2]);
    if (VOID.has(tag) || selfClose) continue;
    if (!closing) stack.push(tag);
    else {
      const top = stack.pop();
      if (top !== tag) { errs.push(where + `: tag mismatch, expected </${top}> but found </${tag}>`); return; }
    }
  }
  if (stack.length) errs.push(where + ': unclosed tags: ' + stack.join(', '));
  const terms = [...html.matchAll(/<dfn data-g="([^"]+)"/g)].map(x => x[1]);
  terms.forEach(t => { if (!gloss[t]) errs.push(where + `: glossary term "${t}" not defined`); });
}

let failed = 0;
for (const id of ids) {
  const meta = byId[id]; const errs = [], warns = [];
  if (!meta) { console.log(`✗ ${id}: not in catalog`); failed++; continue; }
  const file = path.join(ROOT, 'content/lessons', 'm' + pad(meta.m), id + '.js');
  if (!fs.existsSync(file)) { console.log(`✗ ${id}: missing file ${path.relative(ROOT, file)}`); failed++; continue; }
  const c = ctxNew(); let L = null;
  c.LP = { registerLesson: x => { L = x; } };
  try { load(file, c); } catch (e) { console.log(`✗ ${id}: script error: ${e.message}`); failed++; continue; }
  if (!L) { console.log(`✗ ${id}: did not call LP.registerLesson`); failed++; continue; }
  if (L.id !== id) errs.push(`id "${L.id}" does not match file name`);
  if (!L.title) errs.push('missing title');
  const ob = L.objectives || []; if (ob.length < 3 || ob.length > 6) errs.push(`objectives: ${ob.length} (want 3–6)`);
  const secs = L.sections || []; if (secs.length < 3) errs.push(`sections: ${secs.length} (want ≥ 3)`);
  const sids = new Set();
  secs.forEach((s, i) => {
    if (!s.id || !/^[a-z][\w-]*$/.test(s.id)) errs.push(`section ${i}: bad id "${s.id}"`);
    if (sids.has(s.id)) errs.push(`section id "${s.id}" duplicated`); sids.add(s.id);
    if (['takeaways', 'practice', 'notes'].includes(s.id)) errs.push(`section id "${s.id}" is reserved`);
    if (!s.title) errs.push(`section ${s.id}: no title`);
    checkHtml(`section ${s.id}`, s.html || '', errs);
    const ws = s.widgets || (s.widget ? [s.widget] : []);
    ws.forEach(w => {
      const key = w.type === 'sim' ? 'sim-' + w.name : w.type;
      if (!fs.existsSync(path.join(ROOT, 'js/widgets', key + '.js'))) errs.push(`section ${s.id}: widget file js/widgets/${key}.js not found`);
      if (w.type === 'stepper' && !(w.steps && w.steps.length >= 2)) errs.push(`section ${s.id}: stepper needs ≥ 2 steps`);
      if (['algoviz', 'tableviz'].includes(w.type) && !(w.frames && w.frames.length)) errs.push(`section ${s.id}: ${w.type} has no frames`);
      if (w.type === 'calc' && typeof w.compute !== 'function') errs.push(`section ${s.id}: calc needs compute()`);
      if (w.type === 'decision' && !(w.nodes && w.nodes[w.start])) errs.push(`section ${s.id}: decision start node missing`);
      if (w.type === 'decision') Object.values(w.nodes).forEach(nd => nd.options.forEach(o => { if (o.next && !w.nodes[o.next]) errs.push(`decision: unknown node ${o.next}`); if (o.result && !w.results[o.result]) errs.push(`decision: unknown result ${o.result}`); }));
      if (w.type === 'statemachine') { const st = new Set(w.states.map(s2 => s2.id)); if (!st.has(w.initial)) errs.push('statemachine: bad initial'); w.transitions.forEach(t => { if (!st.has(t.from) || !st.has(t.to)) errs.push(`statemachine: transition ${t.from}->${t.to} unknown state`); }); }
      (w.steps || []).forEach((st, k) => checkHtml(`section ${s.id} step ${k}`, (st.html || '') + (st.caption || ''), errs));
    });
  });
  const allHtml = secs.map(s => s.html).join(' ');
  if (!/class="callout mistake"/.test(allHtml)) errs.push('no "Common mistakes" callout (aside.callout.mistake)');
  if (!secs.some(s => s.widget || s.widgets)) errs.push('no interactive widget');
  if (!/<details class="deeper"/.test(allHtml)) warns.push('no "Go deeper" section');
  if (!/class="callout interview"/.test(allHtml)) warns.push('no interview-angle callout');
  if (!/Worked example/i.test(allHtml)) warns.push('no "Worked example" box');
  const tk = L.takeaways || []; if (tk.length < 3) errs.push(`takeaways: ${tk.length} (want ≥ 3)`);
  tk.forEach((t, i) => checkHtml('takeaway ' + i, t, errs));
  const q = L.quiz || []; if (q.length < 6 || q.length > 12) errs.push(`quiz: ${q.length} items (want 6–12)`);
  const qids = new Set(); let scen = 0;
  q.forEach(it => {
    const w = 'quiz ' + it.id;
    if (!it.id || qids.has(it.id)) errs.push(w + ': missing/duplicate id'); qids.add(it.id);
    if (!['mcq', 'scenario', 'tf', 'fill'].includes(it.type)) errs.push(w + ': bad type ' + it.type);
    if (it.type === 'scenario') { scen++; if (!it.stem) errs.push(w + ': scenario needs stem'); }
    if (it.type === 'mcq' || it.type === 'scenario') {
      if (!Array.isArray(it.choices) || it.choices.length < 3) errs.push(w + ': needs ≥ 3 choices');
      else { if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer >= it.choices.length) errs.push(w + ': answer index out of range'); if (new Set(it.choices).size !== it.choices.length) errs.push(w + ': duplicate choices'); if (it.choices.some(ch => /all of the above|none of the above/i.test(ch))) errs.push(w + ': avoid "all/none of the above" (choices are shuffled)'); }
    }
    if (it.type === 'tf' && typeof it.answer !== 'boolean') errs.push(w + ': tf answer must be boolean');
    if (it.type === 'fill' && (typeof it.answer !== 'string' || !it.answer.trim())) errs.push(w + ': fill answer must be a non-empty string');
    if (!it.explain) errs.push(w + ': missing explanation');
    checkHtml(w, (it.prompt || '') + (it.stem || '') + (it.explain || '') + (it.choices || []).join(' '), errs);
  });
  if (!scen) errs.push('quiz: no scenario item');
  const fc = L.flashcards || []; if (fc.length < 6 || fc.length > 14) errs.push(`flashcards: ${fc.length} (want 6–14)`);
  const fids = new Set(); fc.forEach(f => { if (!f.id || fids.has(f.id)) errs.push('flashcard missing/duplicate id ' + f.id); fids.add(f.id); if (!f.front || !f.back) errs.push('flashcard ' + f.id + ' empty side'); checkHtml('card ' + f.id, f.front + f.back, errs); });
  const ex = L.exercises || []; if (ex.length < 1 || ex.length > 3) errs.push(`exercises: ${ex.length} (want 1–3)`);
  ex.forEach(e => { if (!e.prompt || !e.solution) errs.push('exercise ' + e.id + ' needs prompt and solution'); checkHtml('exercise ' + e.id, e.prompt + (e.hint || '') + e.solution, errs); });
  const src = L.sources || []; const web = src.filter(s => s.kind === 'web');
  if (web.length < 2 && id !== '0.1') errs.push(`sources: ${web.length} web sources (want ≥ 2)`);
  src.forEach(s => {
    if (s.kind === 'web') { if (!/^https:\/\//.test(s.url || '')) errs.push('source not https: ' + s.url); if (!/^\d{4}-\d{2}-\d{2}$/.test(s.retrieved || '')) errs.push('source missing retrieved date: ' + s.title); }
    if (s.kind === 'pdf' && !PDFS.includes(s.file)) errs.push('unknown PDF: ' + s.file);
  });
  if (!src.some(s => s.kind === 'note' && /verified|run|executed|checked/i.test((s.title || '') + (s.note || ''))) && /<code class="language-java"/.test(allHtml)) warns.push('Java code but no "verified by running" note in sources');
  if (meta.m === 0) { for (let i = errs.length - 1; i >= 0; i--) if (/^(no interactive widget|quiz|flashcards)/.test(errs[i])) errs.splice(i, 1); }  // intro lesson: no practice required
  if (errs.length) { failed++; console.log(`✗ ${id} ${L.title}\n   - ` + errs.join('\n   - ')); }
  else console.log(`✓ ${id} ${L.title}` + (warns.length ? `  (warnings: ${warns.join('; ')})` : ''));
}
console.log(`\n${ids.length - failed}/${ids.length} lessons valid`);
process.exit(failed ? 1 : 0);
