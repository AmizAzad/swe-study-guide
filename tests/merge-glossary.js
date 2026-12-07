#!/usr/bin/env node
/* Merge pending glossary files (_research/phase4/glossary-*.json) into content/glossary.js.
   Existing entries win; for duplicate keys the first definition is kept and lesson lists are unioned.
   Usage: node tests/merge-glossary.js            (dry run: prints what would change)
          node tests/merge-glossary.js --write    (rewrites content/glossary.js) */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const GL = path.join(ROOT, 'content/glossary.js');
const c = {}; c.window = c; vm.createContext(c); vm.runInContext(fs.readFileSync(GL, 'utf8'), c);
const out = JSON.parse(JSON.stringify(c.LP.glossary));
const dir = path.join(ROOT, '_research/phase4');
let added = 0, merged = [];
for (const f of fs.readdirSync(dir).filter(f => /^glossary-.*\.json$/.test(f)).sort()) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  for (const [k, v] of Object.entries(j)) {
    if (!v || !v.def) { console.warn('skip (no def):', f, k); continue; }
    if (out[k]) {
      const before = (out[k].lessons || []).length;
      out[k].lessons = [...new Set([...(out[k].lessons || []), ...(v.lessons || [])])];
      if (out[k].lessons.length !== before || out[k].def !== v.def) merged.push(`${k} (${f})`);
    } else { out[k] = { term: v.term || k, def: v.def, lessons: v.lessons || [] }; added++; }
  }
}
const keys = Object.keys(out).sort((a, b) => (out[a].term || a).localeCompare(out[b].term || b));
const sorted = {}; keys.forEach(k => { sorted[k] = out[k]; });
console.log(`entries: ${keys.length} (added ${added}); duplicates merged: ${merged.length}` + (merged.length ? '\n  ' + merged.join('\n  ') : ''));
if (process.argv.includes('--write')) {
  fs.writeFileSync(GL, '/* Glossary: key -> { term, def, lessons[] }. Lessons mark a term with <dfn data-g="key">…</dfn>.\n' +
    '   Definitions are short and plain; each lesson\'s sources back the details.\n' +
    '   Maintained with tests/merge-glossary.js (merges _research/phase4/glossary-*.json). */\n' +
    'window.LP = window.LP || {};\nLP.glossary = ' + JSON.stringify(sorted, null, 2) + ';\n');
  console.log('written', path.relative(ROOT, GL));
}
