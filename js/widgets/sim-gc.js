/* ==========================================================================
   sim-gc.js — W3 simulator: generational garbage collection (teaching model).
   Lesson 5.4. A deliberately small model of a HotSpot-style generational heap
   (closest to the Serial collector), checked against real runs on Temurin 25.0.5.1
   (-XX:+UseSerialGC -Xlog:gc,gc+age=trace, 2026-12-07):
     - new objects are bump-allocated into eden; a full eden triggers a minor GC
       ("Allocation Failure");
     - a minor GC traces only the young generation, starting from the roots plus every
       old→young reference (what the card table / remembered set provides);
       live young objects are copied to the empty survivor space and their age goes up
       by one; an object whose age has reached the tenuring threshold is promoted to
       the old generation instead; if the survivor space is full, the rest are promoted
       early; eden and the old survivor space are then empty and the survivors swap roles.
       With threshold T an object survives T minor GCs in the young generation and is
       promoted by the (T+1)th (matches the age table HotSpot prints);
     - if the promotions would not fit in the old generation, a full GC runs first;
       if they still do not fit, the allocation fails with OutOfMemoryError;
     - a full (major) GC marks from the roots over the whole heap, sweeps every
       unmarked object and, when compaction is on, slides the live old objects together.
   Simplifications (also listed in the widget): equal-size objects counted in cells,
   a fixed tenuring threshold (HotSpot adapts it), no TLABs, no regions (G1), no
   concurrent phases, full GC leaves live young objects in place, pause "work units"
   instead of milliseconds.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var esc = LP.ui.esc;
  var EDEN = 6, SURV = 3, OLD = 8;

  var CSS =
    '.gc .gc-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
    '.gc .gc-row select{flex:1 1 160px;min-width:0;max-width:100%}' +
    '.gc input[type="number"]{min-height:44px;width:5em;padding:6px 8px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text)}' +
    '.gc .gc-error{color:var(--danger);margin:0;font-weight:600}.gc .gc-error:empty{display:none}' +
    '.gc .gc-status{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:.9em;margin:6px 0 10px;font-variant-numeric:tabular-nums}' +
    '.gc .gc-oom{color:var(--danger);font-weight:700}' +
    '.gc .gc-queue{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 10px;border:1px dashed var(--accent);border-radius:8px;margin-bottom:8px;font-size:.9em}' +
    '.gc .gc-queue span{flex:1 1 240px}' +
    '.gc .gc-panel{background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:10px;margin-top:10px;min-width:0}' +
    '.gc .gc-space{margin:0 0 10px}.gc .gc-space:last-child{margin-bottom:0}' +
    '.gc .gc-space-h{font-size:.85em;font-weight:700;margin:0 0 4px}.gc .gc-space-h span{font-weight:400;color:var(--muted)}' +
    '.gc .gc-cells{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:6px}' +
    '.gc .gc-cell{border:1px solid var(--border);border-radius:6px;padding:4px 6px;min-height:54px;font-size:.8em;display:flex;flex-direction:column;gap:1px;min-width:0;background:var(--surface)}' +
    '.gc .gc-cell.free{border-style:dashed;opacity:.6;background:transparent}' +
    '.gc .gc-cell.live{background:var(--success-soft)}.gc .gc-cell.dead{background:var(--danger-soft)}' +
    '.gc .gc-cell.hot{box-shadow:0 0 0 2px var(--accent);border-color:var(--accent)}' +
    '.gc .gc-name{font-weight:700;font-family:var(--font-mono)}.gc .gc-meta{color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.gc .gc-tag{font-size:.85em;font-weight:700;text-transform:uppercase;letter-spacing:.03em}' +
    '.gc .gc-roots{display:grid;gap:4px;font-size:.9em;margin:0}.gc .gc-roots dt{font-weight:600}.gc .gc-roots dd{margin:0 0 4px;font-family:var(--font-mono)}' +
    '.gc .gc-edges{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}' +
    '.gc .gc-edges li{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--border);border-radius:8px;padding:0 0 0 8px;font-family:var(--font-mono);font-size:.85em}' +
    '.gc .gc-edges li.dead{opacity:.7;padding-right:8px}' +
    '.gc .gc-pauses{list-style:none;margin:0;padding:0;display:grid;gap:4px;font-size:.85em}' +
    '.gc .gc-pauses li{display:grid;grid-template-columns:minmax(0,9em) minmax(0,1fr);gap:8px;align-items:center}' +
    '.gc .gc-bar{display:block;height:12px;border-radius:4px;background:var(--accent);min-width:4px}.gc .gc-bar.full{background:var(--danger)}' +
    '.gc .gc-log{margin:0;padding-left:1.3em;font-size:.88em;max-height:280px;overflow:auto}' +
    '.gc .gc-log li{margin-bottom:4px;color:var(--muted)}.gc .gc-log li.latest{color:var(--text);font-weight:600}' +
    '.gc details.gc-omit{margin-top:10px;font-size:.9em}.gc details.gc-omit>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600}' +
    '@media (min-width:900px){.gc .gc-two{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:12px}}';

  function injectCss() {
    if (document.getElementById('sim-gc-style')) return;
    var st = document.createElement('style'); st.id = 'sim-gc-style'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function nameFor(n) { return String.fromCharCode(65 + (n % 26)) + (n >= 26 ? Math.floor(n / 26) : ''); }

  var PRESETS = {
    cycle: { label: 'Reachability: local→A→B, static→C, and a D↔E cycle nobody points to', T: 3, compact: true,
      ops: [['alloc', 'local'], ['alloc', 'A'], ['alloc', 'static'], ['alloc', 'local'], ['alloc', 'D'], ['ref', 'E', 'D'], ['unref', 'local', 'D'], ['minor']] },
    aging: { label: 'Aging: A survives minor GCs 1–3 (age 1, 2, 3) and is promoted by the 4th (threshold 3)', T: 3, compact: true,
      ops: [['alloc', 'local'], ['alloc', null], ['minor'], ['alloc', null], ['minor'], ['alloc', null], ['minor'], ['alloc', null], ['minor']] },
    failure: { label: 'Allocation failure: the 7th new object finds eden full, so a minor GC runs first', T: 3, compact: true,
      ops: [['alloc', 'local'], ['alloc', null], ['alloc', null], ['alloc', 'local'], ['alloc', null], ['alloc', null], ['alloc', null]] },
    overflow: { label: 'Survivor overflow: 5 live young objects, only 3 survivor cells → 2 promoted early', T: 3, compact: true,
      ops: [['alloc', 'local'], ['alloc', 'local'], ['alloc', 'local'], ['alloc', 'local'], ['alloc', 'local'], ['minor']] },
    major: { label: 'Full GC: mark, sweep, compact the old generation (threshold 1)', T: 1, compact: true,
      ops: [['alloc', 'local'], ['alloc', 'local'], ['alloc', 'local'], ['alloc', 'local'], ['minor'], ['minor'], ['unref', 'local', 'A'], ['unref', 'local', 'C'], ['major']] },
    sweepOnly: { label: 'Same full GC with compaction off (mark-sweep): holes stay in the old generation', T: 1, compact: false,
      ops: [['alloc', 'local'], ['alloc', 'local'], ['alloc', 'local'], ['alloc', 'local'], ['minor'], ['minor'], ['unref', 'local', 'A'], ['unref', 'local', 'C'], ['major']] },
    leak: { label: 'Leak: every new object is kept in a static list until the heap runs out (threshold 1)', T: 1, compact: true,
      ops: [['alloc', 'static'], ['alloc', 'static'], ['alloc', 'static'], ['alloc', 'static'], ['alloc', 'static'], ['alloc', 'static'], ['alloc', 'static'],
        ['alloc', 'static'], ['alloc', 'static'], ['alloc', 'static'], ['alloc', 'static'], ['alloc', 'static'], ['alloc', 'static']] }
  };

  function mount(slot) {
    injectCss();
    var S, queue = [], qi = 0, presetKey = null;
    var uid = 'gc' + Math.floor(Math.random() * 1e6);

    function reset(T, compact) {
      S = { objs: {}, eden: [], from: [], fromName: 'S0', old: [], roots: { local: [], static: [] },
        T: T || 3, compact: compact !== false, n: 0, minors: 0, fulls: 0, pauses: [], log: [], oom: null, hot: {} };
      for (var i = 0; i < OLD; i++) S.old.push(null);
    }
    function log(m) { S.log.unshift(m); if (S.log.length > 20) S.log.pop(); }
    function toName() { return S.fromName === 'S0' ? 'S1' : 'S0'; }
    function oldFree() { return S.old.filter(function (x) { return x === null; }).length; }
    function isRoot(k) { return k === 'local' || k === 'static'; }
    function rootLabel(k) { return k === 'local' ? 'local variable' : 'static field'; }
    function where(o) { return o.gen === 'eden' ? 'eden' : o.gen === 'surv' ? 'survivor ' + S.fromName : 'old gen'; }

    /* Everything reachable from the roots by following references (a full trace). */
    function reachable() {
      var seen = {}, stack = S.roots.local.concat(S.roots.static);
      while (stack.length) {
        var id = stack.pop();
        if (seen[id] || !S.objs[id]) continue;
        seen[id] = true;
        S.objs[id].refs.forEach(function (r) { if (!seen[r]) stack.push(r); });
      }
      return seen;
    }

    function addRef(from, to) {
      if (isRoot(from)) { if (S.roots[from].indexOf(to) < 0) S.roots[from].push(to); }
      else if (S.objs[from].refs.indexOf(to) < 0) S.objs[from].refs.push(to);
    }
    function removeRef(from, to) {
      var arr = isRoot(from) ? S.roots[from] : S.objs[from].refs;
      var i = arr.indexOf(to); if (i >= 0) arr.splice(i, 1);
      return i >= 0;
    }
    function destroy(id) {
      delete S.objs[id];
      S.eden = S.eden.filter(function (x) { return x !== id; });
      S.from = S.from.filter(function (x) { return x !== id; });
      for (var i = 0; i < OLD; i++) if (S.old[i] === id) S.old[i] = null;
    }
    function placeOld(id) {
      for (var i = 0; i < OLD; i++) if (S.old[i] === null) { S.old[i] = id; S.objs[id].gen = 'old'; return i; }
      return -1;
    }

    /* ---------- minor GC ---------- */
    function youngLive() {
      var young = {}; S.eden.concat(S.from).forEach(function (id) { young[id] = true; });
      var starts = S.roots.local.concat(S.roots.static).filter(function (id) { return young[id]; });
      var fromOld = [];
      S.old.forEach(function (oid) {
        if (oid === null) return;
        S.objs[oid].refs.forEach(function (r) { if (young[r]) { starts.push(r); fromOld.push(oid + '→' + r); } });
      });
      var seen = {}, stack = starts.slice();
      while (stack.length) {
        var id = stack.pop();
        if (seen[id]) continue;
        seen[id] = true;
        S.objs[id].refs.forEach(function (r) { if (young[r] && !seen[r]) stack.push(r); });
      }
      return { seen: seen, fromOld: fromOld };
    }
    function plan(seen) {
      var order = S.from.concat(S.eden).filter(function (id) { return seen[id]; });   // older survivors first, then eden in allocation order
      var to = [], promote = [], early = [];
      order.forEach(function (id) {
        var o = S.objs[id];
        if (o.age >= S.T) promote.push(id);
        else if (to.length < SURV) to.push(id);
        else { promote.push(id); early.push(id); }
      });
      return { order: order, to: to, promote: promote, early: early };
    }

    function minorGC(cause) {
      var yl = youngLive(), p = plan(yl.seen);
      if (p.promote.length > oldFree()) {
        log('Minor GC needs to promote ' + p.promote.length + ' object(s) but the old generation has only ' + oldFree() + ' free cell(s), so a full GC runs first.');
        fullGC('promotion would not fit');
        yl = youngLive(); p = plan(yl.seen);
        if (p.promote.length > oldFree()) {
          S.oom = 'OutOfMemoryError: Java heap space';
          log('Even after the full GC the old generation cannot take ' + p.promote.length + ' promoted object(s) (' + oldFree() + ' free). Every remaining object is reachable, so nothing more can be freed: OutOfMemoryError: Java heap space.');
          return false;
        }
      }
      S.minors++;
      var dead = S.eden.concat(S.from).filter(function (id) { return !yl.seen[id]; });
      var copied = p.to.map(function (id) { var o = S.objs[id]; o.age++; o.gen = 'surv'; return id + ' (age ' + o.age + ')'; });
      var promoted = p.promote.map(function (id) { var o = S.objs[id]; var at = placeOld(id); return id + (p.early.indexOf(id) >= 0 ? ' (early: survivor full)' : ' (age reached ' + S.T + ')') + ' → old cell ' + at; });
      dead.forEach(destroy);
      S.eden = []; S.from = p.to; S.fromName = toName();
      S.hot = {}; p.order.forEach(function (id) { S.hot[id] = true; });
      var work = 1 + p.to.length + p.promote.length;
      S.pauses.push({ kind: 'minor', work: work, label: 'Minor #' + S.minors });
      log('Minor GC #' + S.minors + ' (' + cause + '), stop-the-world, young generation only. ' +
        (yl.fromOld.length ? 'Old→young references act as extra roots: ' + yl.fromOld.join(', ') + '. ' : '') +
        'Live young: ' + (p.order.length ? p.order.join(', ') : 'none') + '. ' +
        (copied.length ? 'Copied to survivor ' + S.fromName + ': ' + copied.join(', ') + '. ' : '') +
        (promoted.length ? 'Promoted: ' + promoted.join(', ') + '. ' : '') +
        'Reclaimed without touching them: ' + (dead.length ? dead.join(', ') : 'nothing') + '. Eden and the other survivor space are now empty.');
      return true;
    }

    /* ---------- full GC: mark, sweep, compact ---------- */
    function fullGC(cause) {
      S.fulls++;
      var live = reachable();
      var all = Object.keys(S.objs);
      var marked = all.filter(function (id) { return live[id]; });
      var swept = all.filter(function (id) { return !live[id]; });
      swept.forEach(destroy);
      var moved = [];
      if (S.compact) {
        var keep = S.old.filter(function (x) { return x !== null; });
        var before = S.old.slice();
        S.old = keep.concat(new Array(OLD - keep.length).fill(null));
        S.old.forEach(function (id, i) { if (id !== null && before[i] !== id) moved.push(id + ' → cell ' + i); });
      }
      var holes = []; var lastLive = -1;
      S.old.forEach(function (id, i) { if (id !== null) lastLive = i; });
      S.old.forEach(function (id, i) { if (id === null && i < lastLive) holes.push(i); });
      S.hot = {}; marked.forEach(function (id) { S.hot[id] = true; });
      S.pauses.push({ kind: 'full', work: 2 + marked.length + swept.length + moved.length, label: 'Full #' + S.fulls });
      log('Full GC #' + S.fulls + ' (' + cause + '), stop-the-world, whole heap. Mark: traced from the roots, ' + marked.length + ' live object(s)' + (marked.length ? ' (' + marked.join(', ') + ')' : '') + '. ' +
        'Sweep: freed ' + (swept.length ? swept.join(', ') : 'nothing') + '. ' +
        (S.compact ? 'Compact: ' + (moved.length ? 'slid ' + moved.join(', ') + ' so the free space is one block at the end.' : 'nothing needed to move.') :
          'No compaction (mark-sweep): ' + (holes.length ? 'holes left at old cell(s) ' + holes.join(', ') + '; new promotions fill holes first-fit from a free list.' : 'no holes this time.')));
    }

    /* ---------- operations ---------- */
    function alloc(from) {
      if (from && !isRoot(from) && !reachable()[from]) { log('Your code cannot store into ' + from + ': it is not reachable, so no variable leads to it.'); return; }
      if (S.eden.length >= EDEN) {
        log('Eden is full (' + EDEN + '/' + EDEN + '), so the allocation fails and triggers a minor GC.');
        if (!minorGC('Allocation Failure')) { log('new Object() fails: the program gets OutOfMemoryError: Java heap space.'); return; }
        if (from && !isRoot(from) && !S.objs[from]) from = null;
      }
      var id = nameFor(S.n++);
      S.objs[id] = { id: id, gen: 'eden', age: 0, refs: [] };
      S.eden.push(id);
      if (from) addRef(from, id);
      S.hot = {}; S.hot[id] = true;
      log('new Object() → ' + id + ' bump-allocated into eden cell ' + (S.eden.length - 1) + ', age 0. ' +
        (from ? 'Referenced from ' + (isRoot(from) ? 'a ' + rootLabel(from) : 'a field of ' + from) + '.' : 'Nothing keeps a reference to it, so it is garbage at once.'));
    }
    function ref(from, to) {
      var live = reachable();
      if ((!isRoot(from) && !live[from]) || !live[to]) { log('Only reachable objects can be read or written by your code, so ' + from + ' → ' + to + ' is not possible.'); return; }
      if (!isRoot(from) && from === to) { log('A self-reference keeps nothing alive; skipped.'); return; }
      addRef(from, to); S.hot = {}; S.hot[to] = true;
      log((isRoot(from) ? 'The ' + rootLabel(from) : 'A field of ' + from) + ' now references ' + to + '.' + (!isRoot(from) && S.objs[from].gen === 'old' && S.objs[to].gen !== 'old' ? ' That is an old→young reference: the write barrier records it in the card table so the next minor GC can find it.' : ''));
    }
    function unref(from, to) {
      if (!isRoot(from) && !reachable()[from]) { log(from + ' is unreachable; your code cannot change its fields.'); return; }
      if (!removeRef(from, to)) { log('There is no reference ' + from + ' → ' + to + '.'); return; }
      var live = reachable();
      S.hot = {};
      log((isRoot(from) ? 'The ' + rootLabel(from) : 'The field in ' + from) + ' no longer references ' + to + '. ' +
        (live[to] ? to + ' is still reachable another way.' : to + ' is now unreachable. Nothing happens yet: it is reclaimed only when a GC covers its generation.'));
    }
    function apply(op) {
      S.oom = null;
      if (op[0] === 'alloc') alloc(op[1]);
      else if (op[0] === 'ref') ref(op[1], op[2]);
      else if (op[0] === 'unref') unref(op[1], op[2]);
      else if (op[0] === 'minor') minorGC('requested');
      else if (op[0] === 'major') fullGC('requested');
    }

    /* ---------- view ---------- */
    function cellHtml(id, label) {
      if (!id) return '<li class="gc-cell free" aria-label="' + esc(label) + ': free"><span class="gc-meta">free</span></li>';
      var o = S.objs[id], show = S.showLive, live = show ? reachable()[id] : null;
      var refs = o.refs.length ? '→ ' + o.refs.join(', ') : 'no fields set';
      var txt = label + ': ' + id + ', age ' + o.age + ', ' + refs + (show ? (live ? ', reachable' : ', unreachable') : '');
      return '<li class="gc-cell' + (show ? (live ? ' live' : ' dead') : '') + (S.hot[id] ? ' hot' : '') + '" aria-label="' + esc(txt) + '">' +
        '<span class="gc-name">' + esc(id) + '</span><span class="gc-meta">age ' + o.age + '</span><span class="gc-meta">' + esc(refs) + '</span>' +
        (show ? '<span class="gc-tag">' + (live ? 'live' : 'garbage') + '</span>' : '') + '</li>';
    }
    function spaceHtml(title, sub, ids, cap) {
      var cells = []; for (var i = 0; i < cap; i++) cells.push(cellHtml(ids[i] || null, title + ' cell ' + i));
      return '<div class="gc-space"><p class="gc-space-h">' + esc(title) + ' <span>' + esc(sub) + '</span></p><ol class="gc-cells" aria-label="' + esc(title) + '">' + cells.join('') + '</ol></div>';
    }
    function heapHtml() {
      var s0 = S.fromName === 'S0' ? S.from : [], s1 = S.fromName === 'S1' ? S.from : [];
      return spaceHtml('Eden', S.eden.length + '/' + EDEN + ' used · new objects go here', S.eden, EDEN) +
        spaceHtml('Survivor S0', S.fromName === 'S0' ? '"from": holds survivors' : '"to": empty, receives the next copy', s0, SURV) +
        spaceHtml('Survivor S1', S.fromName === 'S1' ? '"from": holds survivors' : '"to": empty, receives the next copy', s1, SURV) +
        spaceHtml('Old generation', (OLD - oldFree()) + '/' + OLD + ' used · collected only by a full GC', S.old, OLD);
    }
    function rootsHtml() {
      return '<dl class="gc-roots"><dt>Local variables (a thread\'s stack)</dt><dd>' + (S.roots.local.length ? esc(S.roots.local.join(', ')) : '—') + '</dd>' +
        '<dt>Static fields</dt><dd>' + (S.roots.static.length ? esc(S.roots.static.join(', ')) : '—') + '</dd></dl>';
    }
    function edgesHtml() {
      var live = reachable(), items = [];
      ['local', 'static'].forEach(function (r) { S.roots[r].forEach(function (t) { items.push([r, t, true]); }); });
      Object.keys(S.objs).forEach(function (id) { S.objs[id].refs.forEach(function (t) { items.push([id, t, !!live[id]]); }); });
      if (!items.length) return '<p class="empty">No references yet.</p>';
      return '<ul class="gc-edges">' + items.map(function (e) {
        var lbl = e[0] + ' → ' + e[1];
        return e[2] ? '<li>' + esc(lbl) + '<button type="button" class="btn" data-gc="unref" data-from="' + esc(e[0]) + '" data-to="' + esc(e[1]) + '" aria-label="Remove reference ' + esc(lbl) + '">✕</button></li>'
          : '<li class="dead" title="Inside garbage: code cannot reach it">' + esc(lbl) + ' (in garbage)</li>';
      }).join('') + '</ul>';
    }
    function pausesHtml() {
      if (!S.pauses.length) return '<p class="empty">No collections yet.</p>';
      var max = Math.max.apply(null, S.pauses.map(function (p) { return p.work; }).concat([10]));
      return '<ol class="gc-pauses">' + S.pauses.slice(-8).map(function (p) {
        return '<li><span>' + esc(p.label) + ': ' + p.work + '</span><span class="gc-bar' + (p.kind === 'full' ? ' full' : '') + '" style="width:' + Math.round(p.work * 100 / max) + '%" role="img" aria-label="' + esc(p.label + ' pause, ' + p.work + ' work units') + '"></span></li>';
      }).join('') + '</ol>';
    }
    function optionsHtml(withRoots, withNone) {
      var live = reachable(), opts = [];
      if (withNone) opts.push('<option value="">nothing (garbage at once)</option>');
      if (withRoots) { opts.push('<option value="local">a local variable</option>'); opts.push('<option value="static">a static field</option>'); }
      Object.keys(S.objs).filter(function (id) { return live[id]; }).forEach(function (id) { opts.push('<option value="' + esc(id) + '">' + (withRoots ? 'a field of ' : '') + esc(id) + '</option>'); });
      return opts.join('');
    }
    function fillSelect(sel, html) { var v = sel.value; sel.innerHTML = html; if ([].some.call(sel.options, function (o) { return o.value === v; })) sel.value = v; }
    function queueHtml() {
      if (!queue.length) return '';
      var done = qi >= queue.length, nx = queue[qi];
      var desc = done ? 'finished.' : 'step ' + (qi + 1) + ' of ' + queue.length + ', next: ' + describe(nx);
      return '<div class="gc-queue"><span>' + esc(PRESETS[presetKey].label) + ': ' + esc(desc) + '</span>' +
        (done ? '' : '<button type="button" class="btn" data-gc="step">Step ▸</button><button type="button" class="btn" data-gc="runall">Run all ▸▸</button>') + '</div>';
    }
    function describe(op) {
      if (op[0] === 'alloc') return 'new Object()' + (op[1] ? ' stored in ' + (isRoot(op[1]) ? 'a ' + rootLabel(op[1]) : op[1]) : ' (not stored)');
      if (op[0] === 'ref') return op[1] + ' → ' + op[2];
      if (op[0] === 'unref') return 'remove ' + op[1] + ' → ' + op[2];
      return op[0] === 'minor' ? 'minor GC' : 'full GC';
    }
    function render() {
      var q = function (s) { return slot.querySelector(s); };
      q('.gc-queue-host').innerHTML = queueHtml();
      q('.gc-status').innerHTML = '<span>Eden ' + S.eden.length + '/' + EDEN + '</span><span>Survivor ' + S.from.length + '/' + SURV + '</span><span>Old ' + (OLD - oldFree()) + '/' + OLD + '</span>' +
        '<span>Tenuring threshold ' + S.T + '</span><span>Minor GCs ' + S.minors + ' · full GCs ' + S.fulls + '</span>' + (S.oom ? '<span class="gc-oom">' + esc(S.oom) + '</span>' : '');
      q('.gc-heap').innerHTML = heapHtml();
      q('.gc-rootbox').innerHTML = rootsHtml();
      q('.gc-edgebox').innerHTML = edgesHtml();
      q('.gc-pausebox').innerHTML = pausesHtml();
      q('.gc-log').innerHTML = S.log.map(function (m, i) { return '<li' + (i === 0 ? ' class="latest"' : '') + '>' + esc(m) + '</li>'; }).join('');
      fillSelect(q('#' + uid + '-allocfrom'), optionsHtml(true, true));
      fillSelect(q('#' + uid + '-reffrom'), optionsHtml(true, false));
      fillSelect(q('#' + uid + '-refto'), optionsHtml(false, false));
      q('#' + uid + '-t').value = S.T;
      q('#' + uid + '-compact').checked = S.compact;
      q('#' + uid + '-live').checked = !!S.showLive;
    }

    slot.innerHTML =
      '<figure class="widget gc" aria-labelledby="' + uid + '-cap">' +
      '<figcaption id="' + uid + '-cap" class="widget-title">Generational GC simulator (simplified teaching model)</figcaption>' +
      '<div class="widget-intro"><p>A tiny heap: eden (6 cells), two survivor spaces (3 each) and an old generation (8). Every object takes one cell. ' +
      'Create objects, connect them, cut references, then run collections and watch what is copied, aged, promoted, swept and compacted.</p></div>' +
      '<div class="widget-controls">' +
      '<form class="gc-row gc-alloc"><label for="' + uid + '-allocfrom">Store new object in</label><select id="' + uid + '-allocfrom"></select>' +
      '<button type="submit" class="btn primary">new Object()</button></form>' +
      '<form class="gc-row gc-ref"><label for="' + uid + '-reffrom">Reference from</label><select id="' + uid + '-reffrom"></select>' +
      '<label for="' + uid + '-refto">to</label><select id="' + uid + '-refto"></select><button type="submit" class="btn">Add reference</button></form>' +
      '<div class="gc-row"><button type="button" class="btn" data-gc="minor">Minor GC</button><button type="button" class="btn" data-gc="major">Full GC</button>' +
      '<button type="button" class="btn" data-gc="clear">Clear</button></div>' +
      '<div class="gc-row"><label for="' + uid + '-t">Tenuring threshold</label><input type="number" id="' + uid + '-t" min="1" max="15" step="1">' +
      '<label><input type="checkbox" id="' + uid + '-compact"> Compact after sweep</label>' +
      '<label><input type="checkbox" id="' + uid + '-live"> Highlight reachable objects</label></div>' +
      '<div class="gc-row"><label for="' + uid + '-preset">Scenario</label><select id="' + uid + '-preset"><option value="">Choose a scenario…</option>' +
      Object.keys(PRESETS).map(function (k) { return '<option value="' + k + '">' + esc(PRESETS[k].label) + '</option>'; }).join('') +
      '</select><button type="button" class="btn" data-gc="load">Load</button></div>' +
      '<p class="gc-error" role="alert"></p></div>' +
      '<div class="gc-queue-host"></div>' +
      '<div class="gc-status" aria-live="polite"></div>' +
      '<div class="gc-two"><section class="gc-panel"><h4>Heap</h4><div class="gc-heap"></div></section>' +
      '<div><section class="gc-panel"><h4>GC roots</h4><div class="gc-rootbox"></div></section>' +
      '<section class="gc-panel"><h4>References</h4><div class="gc-edgebox"></div></section>' +
      '<section class="gc-panel"><h4>Pauses (work units in this model, not milliseconds)</h4><div class="gc-pausebox"></div></section></div></div>' +
      '<section class="gc-panel"><h4>What just happened</h4><ol class="gc-log" aria-live="polite" aria-relevant="additions"></ol></section>' +
      '<details class="gc-omit"><summary>What this simplified model leaves out</summary><ul>' +
      '<li>Real objects differ in size; here every object is one cell, so fragmentation never blocks an allocation (it does in a real heap).</li>' +
      '<li>HotSpot recomputes the tenuring threshold at every young GC (up to <code>-XX:MaxTenuringThreshold</code>, default 15) to keep survivor spaces about half full; here it is fixed.</li>' +
      '<li>Threads allocate from private chunks of eden (TLABs); very large objects may skip eden.</li>' +
      '<li>G1, the default collector, uses many equal-size regions instead of fixed spaces and collects old regions in "mixed" collections; ZGC and Shenandoah do most marking and moving concurrently (lesson 5.5).</li>' +
      '<li>The card table is scanned per card, not per reference, and the cost is in milliseconds that depend on live data, threads and hardware.</li>' +
      '<li>A real full GC with Serial or Parallel compacts the young generation too; here live young objects stay put.</li>' +
      '<li>Soft, weak and phantom references, finalization and class unloading are ignored (lesson 5.6).</li></ul></details>' +
      '</figure>';

    function err(m) { slot.querySelector('.gc-error').textContent = m || ''; }
    function after() { render(); }

    slot.querySelector('.gc-alloc').addEventListener('submit', function (e) {
      e.preventDefault(); err(''); queue = [];
      apply(['alloc', slot.querySelector('#' + uid + '-allocfrom').value || null]); after();
    });
    slot.querySelector('.gc-ref').addEventListener('submit', function (e) {
      e.preventDefault(); queue = [];
      var f = slot.querySelector('#' + uid + '-reffrom').value, t = slot.querySelector('#' + uid + '-refto').value;
      if (!f || !t) { err('Create a reachable object first: you need something to point at.'); return; }
      err(''); apply(['ref', f, t]); after();
    });
    slot.addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === uid + '-t') {
        var v = parseInt(t.value, 10);
        if (!(v >= 1 && v <= 15)) { err('The tenuring threshold must be a whole number from 1 to 15 (an object\'s age has 4 bits in HotSpot).'); t.value = S.T; return; }
        err(''); S.T = v; log('Tenuring threshold set to ' + v + ': an object is promoted by the minor GC that finds its age already at ' + v + '.'); render();
      }
      if (t.id === uid + '-compact') { S.compact = t.checked; log(t.checked ? 'Full GCs will compact the old generation (mark-sweep-compact).' : 'Full GCs will only mark and sweep (no compaction): freed cells become holes.'); render(); }
      if (t.id === uid + '-live') { S.showLive = t.checked; render(); }
    });
    slot.addEventListener('click', function (e) {
      var b = e.target.closest('[data-gc]'); if (!b) return;
      var a = b.getAttribute('data-gc');
      if (a === 'minor' || a === 'major') { err(''); queue = []; apply([a]); after(); }
      if (a === 'unref') { err(''); queue = []; apply(['unref', b.getAttribute('data-from'), b.getAttribute('data-to')]); after(); }
      if (a === 'clear') { err(''); queue = []; var sl = S.showLive; reset(S.T, S.compact); S.showLive = sl; log('Heap cleared.'); render(); }
      if (a === 'load') {
        var key = slot.querySelector('#' + uid + '-preset').value;
        if (!key) { err('Choose a scenario first.'); return; }
        err(''); var p = PRESETS[key], sl2 = S.showLive;
        presetKey = key; reset(p.T, p.compact); S.showLive = sl2; queue = p.ops.slice(); qi = 0;
        log('Scenario loaded (tenuring threshold ' + p.T + ', compaction ' + (p.compact ? 'on' : 'off') + '). Use Step to apply one action at a time, or Run all.');
        render();
        var st = slot.querySelector('[data-gc="step"]'); if (st) st.focus();
      }
      if (a === 'step' && qi < queue.length) {
        apply(queue[qi]); qi++; render();
        var nx = slot.querySelector('[data-gc="step"]');
        if (nx) nx.focus(); else { var lg = slot.querySelector('.gc-log'); lg.setAttribute('tabindex', '-1'); lg.focus({ preventScroll: true }); }
      }
      if (a === 'runall') {
        while (qi < queue.length) { apply(queue[qi]); qi++; }
        render();
        var l2 = slot.querySelector('.gc-log'); l2.setAttribute('tabindex', '-1'); l2.focus({ preventScroll: true });
      }
    });

    reset(3, true);
    log('Empty heap. Try a scenario, or create an object stored in a local variable.');
    render();

    /* test hook (used by the automated browser checks only) */
    slot.gcState = function () { return S; };
    slot.gcApply = function (op) { apply(op); render(); };
  }

  LP.widgets = LP.widgets || {};
  LP.widgets['sim-gc'] = { mount: mount };
})();
