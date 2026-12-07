/* ==========================================================================
   sim-hashmap.js — W3 simulator: java.util.HashMap internals.
   Models the JDK rules (HashMap.java, JDK 8 → 25, unchanged constants):
     hash = h ^ (h >>> 16); index = hash & (capacity - 1)
     table allocated lazily on first put (16 buckets, threshold 12)
     after insert: if (++size > threshold) resize()  → capacity doubles,
       each bin splits by (hash & oldCap): lo stays at j, hi moves to j + oldCap
     treeify when a bin already holding 8 nodes receives a 9th AND capacity >= 64;
       below 64 the table is resized instead; split halves with <= 6 nodes untreeify
   "Notes' custom map" mode reproduces HashMapCustom from Data_Structures_29Dec25.pdf
   p15–17 (Math.abs(h) % N, == key lookup, rehash that never updates N or resets n).
   Behaviour checked against real runs on Temurin 25.0.5.1 (2026-12-07).
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var esc = LP.ui.esc;
  var TREEIFY = 8, UNTREEIFY = 6, MIN_TREEIFY_CAP = 64, LOAD = 0.75;

  /* ---- Java int arithmetic helpers ---- */
  function strHash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0; return h; }
  function spreadOf(h) { return (h ^ (h >>> 16)) | 0; }
  function bin32(x) { var s = (x >>> 0).toString(2); while (s.length < 32) s = '0' + s; return s.replace(/(.{4})(?=.)/g, '$1 '); }
  function javaAbs(x) { return x === -2147483648 ? x : Math.abs(x); }

  function collisionKeys() {
    var keys = [''];
    for (var r = 0; r < 4; r++) { var nx = []; keys.forEach(function (p) { nx.push(p + 'Aa'); nx.push(p + 'BB'); }); keys = nx; }
    return keys;                                   // 16 strings with one shared hashCode ("Aa" and "BB" both hash to 2112)
  }

  var PRESETS = {
    seq: { label: '13 Integer keys 100…1300: watch the resize at entry 13', mode: 'jdk', type: 'int', spread: true,
      ops: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300].map(function (k) { return ['put', String(k)]; }) },
    spread: { label: 'Why spreading: 65536, 131072, 196608 (toggle spreading off to compare)', mode: 'jdk', type: 'int', spread: true,
      ops: [['put', '65536'], ['put', '131072'], ['put', '196608']] },
    split: { label: 'Resize split: 17 and 33 share bucket 1, then fill to 13 entries', mode: 'jdk', type: 'int', spread: true,
      ops: [['put', '17'], ['put', '33']].concat([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (k) { return ['put', String(k)]; })) },
    attack: { label: 'Collision attack: 16 String keys built from "Aa"/"BB" (same hashCode)', mode: 'jdk', type: 'str', spread: true,
      ops: collisionKeys().map(function (k) { return ['put', k]; }) },
    pdfRehash: { label: 'Notes\' map: put 1…9 (the 9th put triggers the rehash bug)', mode: 'pdf', type: 'int', spread: false,
      ops: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (k) { return ['put', String(k)]; }) },
    pdfIdentity: { label: 'Notes\' map: put(1000) twice, then get(1000)', mode: 'pdf', type: 'int', spread: false,
      ops: [['put', '1000'], ['put', '1000'], ['get', '1000']] }
  };

  function mount(slot) {
    var S;                                            // simulator state
    var queue = [], qi = 0, presetKey = null;
    var uid = 'hm' + Math.floor(Math.random() * 1e6);

    function reset(mode, type, spread) {
      S = { mode: mode || (S && S.mode) || 'jdk', type: type || (S && S.type) || 'int', spread: spread === undefined ? (S ? S.spread : true) : spread,
        table: null, cap: 0, thr: 0, size: 0,                 // JDK
        N: 4, buckets: null, n: 0, crashed: null,             // notes' map
        last: null, hot: -1, log: [] };
      if (S.mode === 'pdf') { S.buckets = [[], [], [], []]; S.type = 'int'; }
    }

    function log(msg) { S.log.unshift(msg); if (S.log.length > 14) S.log.pop(); }

    function hashCodeOf(k) { return S.type === 'str' ? strHash(k) : (parseInt(k, 10) | 0); }
    function validKey(raw) {
      if (S.type === 'str') return raw.length > 0 && raw.length <= 24;
      return /^-?\d{1,10}$/.test(raw) && +raw >= -2147483648 && +raw <= 2147483647;
    }

    /* ---------------- JDK model ---------------- */
    function resize() {
      if (!S.table) {
        S.cap = 16; S.thr = 12; S.table = []; for (var i = 0; i < 16; i++) S.table.push({ nodes: [], tree: false });
        log('First put allocates the table lazily: 16 buckets, threshold 12 (16 × 0.75).');
        return;
      }
      var old = S.table, oldCap = S.cap, cap = oldCap * 2, moves = [], untreed = [];
      var t = []; for (var j = 0; j < cap; j++) t.push({ nodes: [], tree: false });
      old.forEach(function (b, j) {
        if (!b.nodes.length) return;
        var lo = [], hi = [];
        b.nodes.forEach(function (nd) { ((nd.h & oldCap) === 0 ? lo : hi).push(nd); if ((nd.h & oldCap) !== 0) moves.push(nd.k + ' → ' + (j + oldCap)); });
        t[j].nodes = lo; t[j + oldCap].nodes = hi;
        if (b.tree) {
          [[t[j], lo], [t[j + oldCap], hi]].forEach(function (pair) {
            if (!pair[1].length) return;
            if (pair[1].length <= UNTREEIFY) { pair[0].tree = false; untreed.push(pair[0] === t[j] ? j : j + oldCap); } else pair[0].tree = true;
          });
        }
      });
      S.table = t; S.cap = cap; S.thr = Math.floor(cap * LOAD);
      log('Resize ' + oldCap + ' → ' + cap + ' buckets (threshold ' + S.thr + '). Each bin splits on (hash & ' + oldCap + '): ' +
        (moves.length ? moves.slice(0, 4).join(', ') + (moves.length > 4 ? ' and ' + (moves.length - 4) + ' more' : '') + ' move up; the rest stay put.' : 'no entry moves.') +
        (untreed.length ? ' Tree bin(s) ' + untreed.join(', ') + ' shrank to ≤ 6 nodes and became plain lists again.' : ''));
    }

    function jdkPut(k) {
      if (!S.table) resize();
      var hc = hashCodeOf(k), h = S.spread ? spreadOf(hc) : hc, i = h & (S.cap - 1), b = S.table[i];
      S.last = { op: 'put', k: k, hc: hc, h: h, i: i, cap: S.cap }; S.hot = i;
      for (var x = 0; x < b.nodes.length; x++) {
        if (b.nodes[x].k === k) { log('put(' + show(k) + '): bucket ' + i + ' already has an equal key (equals() is true), so the value is replaced and size stays ' + S.size + '.'); return; }
      }
      var before = b.nodes.length;
      b.nodes.push({ k: k, h: h });
      var note = 'put(' + show(k) + '): hashCode ' + hc + (S.spread ? ', spread ' + h : ' (spreading off)') + ', index ' + h + ' & ' + (S.cap - 1) + ' = ' + i +
        (before ? '. Bucket already had ' + before + ' node' + (before > 1 ? 's' : '') + ', so this is a collision: appended to the ' + (b.tree ? 'tree' : 'chain') + '.' : '.');
      log(note);
      if (!b.tree && before >= TREEIFY) {
        if (S.cap < MIN_TREEIFY_CAP) {
          log('Bucket ' + i + ' now holds ' + (before + 1) + ' nodes (≥ 9) but the table has only ' + S.cap + ' buckets (< 64), so HashMap resizes instead of building a tree.');
          resize();
          S.hot = h & (S.cap - 1); S.last.i = S.hot; S.last.cap = S.cap;
        } else {
          b.tree = true;
          log('Bucket ' + i + ' now holds ' + (before + 1) + ' nodes and the table has ≥ 64 buckets, so the bin becomes a red-black tree (TreeNode).');
        }
      }
      S.size++;
      if (S.size > S.thr) { log('size ' + S.size + ' > threshold ' + S.thr + ', so the table resizes.'); resize(); S.hot = h & (S.cap - 1); S.last.i = S.hot; S.last.cap = S.cap; }
    }

    function jdkGet(k) {
      if (!S.table) { log('get(' + show(k) + '): table not allocated yet → null.'); S.last = null; return; }
      var hc = hashCodeOf(k), h = S.spread ? spreadOf(hc) : hc, i = h & (S.cap - 1), b = S.table[i];
      S.last = { op: 'get', k: k, hc: hc, h: h, i: i, cap: S.cap }; S.hot = i;
      var found = b.nodes.some(function (nd) { return nd.k === k; });
      log('get(' + show(k) + '): bucket ' + i + ' has ' + b.nodes.length + ' node(s); ' + (b.tree ? 'searched the tree' : 'compared hash, then equals(), along the chain') + ' → ' + (found ? 'found.' : 'null (not present).'));
    }

    /* ---------------- notes' custom map model ---------------- */
    function pdfIndex(k) { return javaAbs(hashCodeOf(k)) % S.N; }
    function sameObject(a, b) { var v = +a; return a === b && v >= -128 && v <= 127; }   // == on autoboxed Integers
    function pdfPut(k) {
      if (S.crashed) { log('The map already crashed. Press Clear to start over.'); return; }
      var i = pdfIndex(k);
      S.last = { op: 'put', k: k, hc: hashCodeOf(k), i: i, pdf: true }; S.hot = i;
      if (i < 0) { S.crashed = 'ArrayIndexOutOfBoundsException: Math.abs(' + k + ') is still negative, index ' + i; log(S.crashed); return; }
      var b = S.buckets[i];
      var existing = b.findIndex(function (nd) { return sameObject(nd.k, k); });
      if (existing >= 0) { log('put(' + k + '): == finds the same cached Integer object in bucket ' + i + ', so the value is replaced.'); return; }
      var dup = b.some(function (nd) { return nd.k === k; });
      b.push({ k: k }); S.n++;
      log('put(' + k + '): Math.abs(' + k + ') % ' + S.N + ' = ' + i + '. ' +
        (dup ? 'An equal key is already here, but == compares object identity and ' + k + ' is outside the Integer cache (−128…127), so a DUPLICATE entry is added. n = ' + S.n + '.' : 'n = ' + S.n + '.'));
      var lambda = S.n / S.N;
      if (lambda > 2.0) {
        S.crashed = 'StackOverflowError: λ = ' + S.n + '/' + S.N + ' > 2.0 calls rehashing(), which re-puts every entry using the OLD N (never doubled) while n keeps growing (never reset), so λ never drops and rehashing() recurses until the stack overflows.';
        S.buckets = S.buckets.concat(S.buckets.map(function () { return []; }));
        log(S.crashed);
      }
    }
    function pdfGet(k) {
      var i = pdfIndex(k), b = S.buckets[i] || [];
      S.last = { op: 'get', k: k, hc: hashCodeOf(k), i: i, pdf: true }; S.hot = i;
      var hit = b.some(function (nd) { return sameObject(nd.k, k); });
      var equalPresent = b.some(function (nd) { return nd.k === k; });
      log('get(' + k + '): bucket ' + i + ' → ' + (hit ? 'found.' : equalPresent ? 'null! An equal key IS stored, but == compares identity and the boxed ' + k + ' is a different object (outside −128…127). equals() would have found it.' : 'null (not present).'));
    }

    function show(k) { return S.type === 'str' ? '"' + k + '"' : k; }

    function apply(op, k) {
      if (S.mode === 'jdk') { if (op === 'put') jdkPut(k); else jdkGet(k); }
      else { if (op === 'put') pdfPut(k); else pdfGet(k); }
    }

    /* ---------------- view ---------------- */
    function pipelineHtml() {
      var L = S.last;
      if (!L) return '<p class="empty">Put or get a key to see how it travels from hashCode() to a bucket.</p>';
      if (L.pdf) {
        return '<dl class="hm-pipe"><dt>key</dt><dd><code>' + esc(L.k) + '</code></dd><dt>hashCode()</dt><dd><code>' + L.hc + '</code></dd>' +
          '<dt>Math.abs(h) % N</dt><dd><code>' + javaAbs(L.hc) + ' % ' + S.N + ' = ' + L.i + '</code></dd></dl>';
      }
      var mask = L.cap - 1;
      return '<dl class="hm-pipe">' +
        '<dt>key</dt><dd><code>' + esc(show(L.k)) + '</code></dd>' +
        '<dt>hashCode()</dt><dd><code>' + L.hc + '</code><code class="hm-bits">' + bin32(L.hc) + '</code></dd>' +
        (S.spread ? '<dt>h &gt;&gt;&gt; 16</dt><dd><code class="hm-bits">' + bin32(L.hc >>> 16) + '</code></dd>' +
          '<dt>spread = h ^ (h &gt;&gt;&gt; 16)</dt><dd><code>' + L.h + '</code><code class="hm-bits">' + bin32(L.h) + '</code></dd>' : '<dt>spreading</dt><dd>off (index uses raw hashCode)</dd>') +
        '<dt>&amp; (capacity − 1)</dt><dd><code>' + L.h + ' &amp; ' + mask + ' = ' + (L.h & mask) + '</code><code class="hm-bits">' + bin32(mask) + '</code></dd>' +
        '<dt>bucket</dt><dd><strong>' + L.i + '</strong>' + (L.i !== (L.h & mask) ? '' : '') + '</dd></dl>';
    }

    function bucketsHtml() {
      var bins = S.mode === 'jdk' ? (S.table || []) : S.buckets.map(function (b) { return { nodes: b, tree: false }; });
      if (!bins.length) return '<p class="empty">No table yet: HashMap allocates its array on the first put.</p>';
      var used = S.mode === 'pdf' && S.crashed ? S.N : bins.length;
      return '<ol class="hm-grid" aria-label="Buckets">' + bins.map(function (b, i) {
        var keys = b.nodes.map(function (nd) { return show(nd.k); });
        var label = 'Bucket ' + i + ': ' + (keys.length ? keys.length + ' entr' + (keys.length === 1 ? 'y' : 'ies') + (b.tree ? ', tree bin' : '') + ', ' + keys.join(', ') : 'empty');
        return '<li class="hm-cell' + (i === S.hot ? ' hot' : '') + (b.tree ? ' tree' : '') + (keys.length ? '' : ' empty') + (i >= used ? ' unused' : '') + '" aria-label="' + esc(label) + '">' +
          '<span class="hm-idx">' + i + '</span>' + (b.tree ? '<span class="hm-tree" title="Red-black tree bin">tree</span>' : '') +
          (keys.length ? '<span class="hm-keys">' + keys.slice(0, 4).map(function (x) { return '<span class="hm-chip">' + esc(x) + '</span>'; }).join('') +
            (keys.length > 4 ? '<span class="hm-more">+' + (keys.length - 4) + '</span>' : '') + '</span>' : '') + '</li>';
      }).join('') + '</ol>';
    }

    function statusHtml() {
      if (S.mode === 'pdf') {
        return '<span>N = ' + S.N + ' buckets</span><span>n = ' + S.n + ' nodes</span><span>λ = ' + (S.n / S.N).toFixed(2) + ' (rehash when &gt; 2.0)</span>' +
          (S.crashed ? '<span class="hm-crash">crashed</span>' : '');
      }
      return '<span>capacity ' + (S.cap || '— (lazy)') + '</span><span>size ' + S.size + '</span><span>threshold ' + (S.thr || '—') + '</span>' +
        '<span class="hm-meter" role="img" aria-label="size ' + S.size + ' of threshold ' + (S.thr || 0) + '"><span style="width:' + (S.thr ? Math.min(100, S.size * 100 / S.thr) : 0) + '%"></span></span>';
    }

    function queueHtml() {
      if (!queue.length) return '';
      var done = qi >= queue.length;
      return '<div class="hm-queue"><span>' + esc(PRESETS[presetKey].label) + ': ' + (done ? 'finished.' : 'step ' + (qi + 1) + ' of ' + queue.length + ', next: ' + queue[qi][0] + '(' + esc(S.type === 'str' ? '"' + queue[qi][1] + '"' : queue[qi][1]) + ')') + '</span>' +
        (done ? '' : '<button type="button" class="btn" data-hm="step">Step ▸</button><button type="button" class="btn" data-hm="runall">Run all ▸▸</button>') + '</div>';
    }

    function render() {
      slot.querySelector('.hm-status').innerHTML = statusHtml();
      slot.querySelector('.hm-queue-host').innerHTML = queueHtml();
      slot.querySelector('.hm-pipeline').innerHTML = pipelineHtml();
      slot.querySelector('.hm-buckets').innerHTML = bucketsHtml();
      slot.querySelector('.hm-log').innerHTML = S.log.map(function (m, i) { return '<li' + (i === 0 ? ' class="latest"' : '') + '>' + esc(m) + '</li>'; }).join('');
      slot.querySelector('.hm-crashbox').innerHTML = S.crashed ? '<p class="notice" role="alert"><strong>' + esc(S.crashed.split(':')[0]) + '.</strong> ' + esc(S.crashed.slice(S.crashed.indexOf(':') + 1)) + '</p>' : '';
      var pdf = S.mode === 'pdf';
      slot.querySelector('[name="' + uid + '-type"]').disabled = pdf;
      slot.querySelector('#' + uid + '-spread').disabled = pdf;
      slot.querySelector('#' + uid + '-mode-' + S.mode).checked = true;
      slot.querySelector('[name="' + uid + '-type"]').value = S.type;
      slot.querySelector('#' + uid + '-spread').checked = S.spread;
      slot.querySelector('#' + uid + '-key').placeholder = S.type === 'str' ? 'e.g. Aa' : 'e.g. 17';
    }

    slot.innerHTML =
      '<figure class="widget hm" aria-labelledby="' + uid + '-cap">' +
      '<figcaption id="' + uid + '-cap" class="widget-title">HashMap simulator</figcaption>' +
      '<div class="widget-controls">' +
      '<fieldset class="hm-mode"><legend>Implementation</legend>' +
      '<label><input type="radio" name="' + uid + '-mode" id="' + uid + '-mode-jdk" value="jdk"> JDK HashMap</label>' +
      '<label><input type="radio" name="' + uid + '-mode" id="' + uid + '-mode-pdf" value="pdf"> Notes\' custom map (buggy)</label></fieldset>' +
      '<div class="hm-row"><label>Key type <select name="' + uid + '-type"><option value="int">Integer</option><option value="str">String</option></select></label>' +
      '<label class="hm-check"><input type="checkbox" id="' + uid + '-spread"> Hash spreading (h ^ h&gt;&gt;&gt;16)</label></div>' +
      '<form class="hm-row hm-form"><label for="' + uid + '-key">Key</label><input id="' + uid + '-key" autocomplete="off" spellcheck="false" maxlength="24">' +
      '<button type="submit" class="btn primary" data-op="put">put</button><button type="button" class="btn" data-hm="get">get</button>' +
      '<button type="button" class="btn" data-hm="clear">Clear</button></form>' +
      '<div class="hm-row"><label for="' + uid + '-preset">Scenario</label><select id="' + uid + '-preset"><option value="">Choose a scenario…</option>' +
      Object.keys(PRESETS).map(function (k) { return '<option value="' + k + '">' + esc(PRESETS[k].label) + '</option>'; }).join('') +
      '</select><button type="button" class="btn" data-hm="load">Load</button></div>' +
      '<p class="hm-error" role="alert"></p></div>' +
      '<div class="hm-queue-host"></div>' +
      '<div class="hm-status" aria-live="polite"></div>' +
      '<div class="hm-crashbox"></div>' +
      '<div class="hm-panels"><section class="hm-panel"><h4>Key → bucket</h4><div class="hm-pipeline"></div></section>' +
      '<section class="hm-panel"><h4>Buckets</h4><div class="hm-buckets"></div></section></div>' +
      '<section class="hm-panel"><h4>What just happened</h4><ol class="hm-log" aria-live="polite" aria-relevant="additions"></ol></section>' +
      '</figure>';

    function err(msg) { slot.querySelector('.hm-error').textContent = msg || ''; }

    function doOp(op) {
      var input = slot.querySelector('#' + uid + '-key');
      var k = input.value.trim();
      if (!validKey(k)) { err(S.type === 'str' ? 'Enter a String key of 1–24 characters.' : 'Enter a whole number between −2147483648 and 2147483647.'); input.focus(); return; }
      err(''); queue = []; apply(op, k); render(); input.select();
    }

    slot.querySelector('.hm-form').addEventListener('submit', function (e) { e.preventDefault(); doOp('put'); });
    slot.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === uid + '-mode') { reset(t.value, t.value === 'pdf' ? 'int' : S.type, S.spread); queue = []; log(t.value === 'pdf' ? 'Switched to the notes\' custom map: 4 buckets, Math.abs(h) % N, == key comparison, rehash when n/N > 2.0.' : 'Switched to the JDK HashMap model.'); render(); }
      if (t.name === uid + '-type') { reset(S.mode, t.value, S.spread); queue = []; log('Key type changed: map cleared.'); render(); }
      if (t.id === uid + '-spread') { reset(S.mode, S.type, t.checked); queue = []; log('Spreading ' + (t.checked ? 'on' : 'off') + ': map cleared so every entry uses the same rule.'); render(); }
    });
    slot.addEventListener('click', function (e) {
      var b = e.target.closest('[data-hm]');
      if (!b) return;
      var a = b.getAttribute('data-hm');
      if (a === 'get') doOp('get');
      if (a === 'clear') { reset(S.mode, S.type, S.spread); queue = []; log('Map cleared.'); render(); }
      if (a === 'load') {
        var key = slot.querySelector('#' + uid + '-preset').value;
        if (!key) { err('Choose a scenario first.'); return; }
        err('');
        var p = PRESETS[key];
        presetKey = key; reset(p.mode, p.type, p.spread); queue = p.ops.slice(); qi = 0;
        log('Loaded scenario. Use Step to apply one operation at a time, or Run all.');
        render();
        var st = slot.querySelector('[data-hm="step"]'); if (st) st.focus();
      }
      if (a === 'step' && qi < queue.length) {
        apply(queue[qi][0], queue[qi][1]); qi++; render();
        var nx = slot.querySelector('[data-hm="step"]');
        if (nx) nx.focus();
        else { var lg = slot.querySelector('.hm-log'); lg.setAttribute('tabindex', '-1'); lg.focus({ preventScroll: true }); }   // keep focus when the last step removes the button
      }
      if (a === 'runall') {
        while (qi < queue.length) { apply(queue[qi][0], queue[qi][1]); qi++; }
        render();
        var log1 = slot.querySelector('.hm-log'); log1.setAttribute('tabindex', '-1'); log1.focus({ preventScroll: true });
      }
    });

    reset('jdk', 'int', true);
    render();

    /* test hook (used by the automated browser checks only) */
    slot.hmState = function () { return S; };
  }

  LP.widgets = LP.widgets || {};
  LP.widgets['sim-hashmap'] = { mount: mount };
})();
