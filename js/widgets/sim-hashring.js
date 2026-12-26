/* ==========================================================================
   sim-hashring.js — W3 simulator: consistent hashing ring vs hash-mod-N.
   Generic: reused by 11.2 (sharding) and the system-design lessons.

   Model (deterministic, no randomness):
     hash(s)   = MurmurHash3_x86_32(UTF-8 bytes of s, seed 0) as an unsigned 32-bit int.
                 Reference implementation: Austin Appleby, SMHasher MurmurHash3.cpp
                 (public domain). Same function as Guava Hashing.murmur3_32_fixed().
     tokens    = for each node n and i in 0..v-1: position hash(n + '#' + i)
                 (v = virtual nodes per node; ring sorted by position, ties by token name)
     keys      = 'key-0' … 'key-(K-1)', position hash(key)
     ring owner(key)  = node of the first token clockwise, i.e. the first token with
                        position >= hash(key), wrapping to the first token (Dynamo, Karger et al.)
     mod-N owner(key) = nodes[hash(key) mod N], nodes in their current list order
     preference list  = walk clockwise from the key, collecting the first R distinct
                        physical nodes (Dynamo-style replica placement)
     hot key          = 'key-0' receives a share h of all requests; the rest are uniform
   After every membership or vnode change the sim counts keys whose owner changed under
   the ring and under mod-N. Numbers checked against an independent Java computation
   (Guava murmur3_32_fixed on Temurin 25.0.5.1, 2026-12-10): tests/e2e/sim-hashring.test.js.

   Spec options (all optional):
     { type:'sim', name:'hashring', title, nodes: 4 | ['node-A', …], vnodes: 1, keys: 10000,
       replicas: 3, scenarios: ['join1', …] (subset/order of PRESETS) }
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var esc = LP.ui.esc;
  var LETTERS = 'ABCDEFGHIJKL';
  var VNODE_OPTS = [1, 3, 10, 50, 100, 200, 500];
  var KEY_OPTS = [1000, 10000, 100000];
  var HUES = [230, 25, 145, 330, 55, 190, 280, 0, 100, 255, 165, 305];

  /* ---------------- hash: MurmurHash3_x86_32 ---------------- */
  var enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  function utf8(s) {
    var ascii = true;
    for (var i = 0; i < s.length; i++) if (s.charCodeAt(i) > 127) { ascii = false; break; }
    if (ascii || !enc) { var a = new Array(s.length); for (var j = 0; j < s.length; j++) a[j] = s.charCodeAt(j) & 255; return a; }
    return enc.encode(s);
  }
  function murmur3_32(str, seed) {
    var d = utf8(str), len = d.length, nb = len >> 2, h = (seed || 0) | 0, k, i;
    var c1 = 0xcc9e2d51, c2 = 0x1b873593;
    for (i = 0; i < nb; i++) {
      var p = i << 2;
      k = d[p] | (d[p + 1] << 8) | (d[p + 2] << 16) | (d[p + 3] << 24);
      k = Math.imul(k, c1); k = (k << 15) | (k >>> 17); k = Math.imul(k, c2);
      h ^= k; h = (h << 13) | (h >>> 19); h = (Math.imul(h, 5) + 0xe6546b64) | 0;
    }
    var t = nb << 2; k = 0;
    switch (len & 3) {
      case 3: k ^= d[t + 2] << 16;            // falls through
      case 2: k ^= d[t + 1] << 8;             // falls through
      case 1: k ^= d[t]; k = Math.imul(k, c1); k = (k << 15) | (k >>> 17); k = Math.imul(k, c2); h ^= k;
    }
    h ^= len;
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return h >>> 0;
  }

  /* ---------------- pure model (exported for tests and reuse) ---------------- */
  function buildRing(nodes, v) {
    var r = [];
    nodes.forEach(function (n) { for (var i = 0; i < v; i++) { var tk = n + '#' + i; r.push({ pos: murmur3_32(tk), token: tk, node: n }); } });
    r.sort(function (a, b) { return a.pos - b.pos || (a.token < b.token ? -1 : a.token > b.token ? 1 : 0); });
    return r;
  }
  function firstAtOrAfter(ring, p) {           // index of first token with pos >= p (ring.length if none)
    var lo = 0, hi = ring.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (ring[mid].pos < p) lo = mid + 1; else hi = mid; }
    return lo;
  }
  function ringOwner(ring, p) { var i = firstAtOrAfter(ring, p); return ring[i === ring.length ? 0 : i].node; }
  function modOwner(nodes, p) { return nodes[p % nodes.length]; }
  function preference(ring, p, r) {
    var out = [], start = firstAtOrAfter(ring, p);
    for (var j = 0; j < ring.length && out.length < r; j++) { var n = ring[(start + j) % ring.length].node; if (out.indexOf(n) < 0) out.push(n); }
    return out;
  }
  function keyPositions(K) { var a = new Array(K); for (var i = 0; i < K; i++) a[i] = murmur3_32('key-' + i); return a; }
  function assign(nodes, v, pos) {
    var ring = buildRing(nodes, v), ro = new Array(pos.length), mo = new Array(pos.length);
    for (var i = 0; i < pos.length; i++) { ro[i] = ringOwner(ring, pos[i]); mo[i] = modOwner(nodes, pos[i]); }
    return { ring: ring, ringOwners: ro, modOwners: mo };
  }
  function countBy(owners, nodes) { var c = {}; nodes.forEach(function (n) { c[n] = 0; }); owners.forEach(function (o) { c[o]++; }); return c; }
  function diffCount(a, b) { var c = 0; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) c++; return c; }
  var model = { murmur3_32: murmur3_32, buildRing: buildRing, ringOwner: ringOwner, modOwner: modOwner, preference: preference,
    keyPositions: keyPositions, assign: assign, countBy: countBy, diffCount: diffCount };

  function nodeNames(n) { var a = []; for (var i = 0; i < n; i++) a.push('node-' + LETTERS[i]); return a; }

  var PRESETS = {
    join1: { label: '4 nodes, 1 token each: node-E joins', cfg: { nodes: 4, vnodes: 1, keys: 10000, hot: 0 }, ops: [['add']] },
    join100: { label: '4 nodes, 100 virtual nodes each: node-E joins', cfg: { nodes: 4, vnodes: 100, keys: 10000, hot: 0 }, ops: [['add']] },
    leave: { label: '5 nodes, 100 virtual nodes: node-B leaves', cfg: { nodes: 5, vnodes: 100, keys: 10000, hot: 0 }, ops: [['remove', 'node-B']] },
    sweep: { label: '5 nodes: raise virtual nodes 1 → 10 → 100 → 500 and watch the spread', cfg: { nodes: 5, vnodes: 1, keys: 10000, hot: 0 }, ops: [['vnodes', 10], ['vnodes', 100], ['vnodes', 500]] },
    notes: { label: 'Notes\' router grows from 2 to 3 nodes (mod-N vs ring)', cfg: { nodes: 2, vnodes: 100, keys: 10000, hot: 0 }, ops: [['add']] },
    hot: { label: 'Hot key: 30% of requests hit one key, then add a node', cfg: { nodes: 5, vnodes: 100, keys: 10000, hot: 0 }, ops: [['hot', 0.3], ['add']] },
    lookup: { label: 'Where does user:42 live? Owner and replicas', cfg: { nodes: 5, vnodes: 100, keys: 10000, hot: 0 }, ops: [['lookup', 'user:42']] }
  };

  function mount(slot, spec) {
    spec = spec || {};
    var uid = 'hr' + Math.floor(Math.random() * 1e6);
    var RF = spec.replicas || 3;
    var presetKeys = (spec.scenarios || Object.keys(PRESETS)).filter(function (k) { return PRESETS[k]; });
    var S, queue = [], qi = 0, presetKey = null, posCache = { K: 0, pos: [] };

    function positions(K) { if (posCache.K !== K) posCache = { K: K, pos: keyPositions(K) }; return posCache.pos; }
    function hueOf(n) { var i = LETTERS.indexOf(n.charAt(n.length - 1)); return HUES[i < 0 ? 0 : i]; }
    function letter(n) { return n.replace(/^node-/, ''); }

    function reset(cfg) {
      var nodes = Array.isArray(cfg.nodes) ? cfg.nodes.slice() : nodeNames(cfg.nodes || 4);
      S = { nodes: nodes, vnodes: cfg.vnodes || 1, keys: cfg.keys || 10000, hot: cfg.hot || 0, last: null, lookup: null, log: [] };
      recompute();
    }
    function recompute() { var a = assign(S.nodes, S.vnodes, positions(S.keys)); S.ring = a.ring; S.ringOwners = a.ringOwners; S.modOwners = a.modOwners; }
    function log(m) { S.log.unshift(m); if (S.log.length > 30) S.log.pop(); }
    function pct(n, d) { return (100 * n / d).toFixed(1) + '%'; }
    function fmt(n) { return n.toLocaleString('en-US'); }

    function change(desc, mutate, idealFn) {
      var beforeR = S.ringOwners, beforeM = S.modOwners, nBefore = S.nodes.length;
      mutate(); recompute();
      var rm = diffCount(beforeR, S.ringOwners), mm = diffCount(beforeM, S.modOwners);
      var ideal = idealFn ? idealFn(nBefore) : null;
      S.last = { desc: desc, ringMoved: rm, modMoved: mm, ideal: ideal, keys: S.keys };
      log(desc + ': ring moved ' + fmt(rm) + ' of ' + fmt(S.keys) + ' keys (' + pct(rm, S.keys) + '); hash mod N moved ' + fmt(mm) + ' (' + pct(mm, S.keys) + ')' +
        (ideal !== null ? '; the least any balanced scheme can move is about ' + fmt(ideal) + ' (' + pct(ideal, S.keys) + ').' : '.'));
      if (S.lookup) S.lookup = lookupInfo(S.lookup.key);
    }

    function addNode() {
      var next = null;
      for (var i = 0; i < LETTERS.length; i++) { var n = 'node-' + LETTERS[i]; if (S.nodes.indexOf(n) < 0) { next = n; break; } }
      if (!next) { err('This simulator stops at ' + LETTERS.length + ' nodes.'); return; }
      change(next + ' joins (' + S.nodes.length + ' → ' + (S.nodes.length + 1) + ' nodes)', function () { S.nodes.push(next); },
        function () { return Math.round(S.keys / S.nodes.length); });
    }
    function removeNode(n) {
      if (S.nodes.indexOf(n) < 0) { err(n + ' is not in the cluster.'); return; }
      if (S.nodes.length <= 1) { err('Keep at least one node.'); return; }
      var held = S.ringOwners.filter(function (o) { return o === n; }).length;
      change(n + ' leaves (' + S.nodes.length + ' → ' + (S.nodes.length - 1) + ' nodes)', function () { S.nodes.splice(S.nodes.indexOf(n), 1); },
        function (nb) { return Math.round(S.keys / nb); });
      if (S.last) S.last.held = held;
    }
    function setVnodes(v) {
      if (v === S.vnodes) return;
      var spread0 = spread();
      change('Virtual nodes per node ' + S.vnodes + ' → ' + v, function () { S.vnodes = v; }, null);
      log('Load spread (busiest node ÷ average) went from ' + spread0.toFixed(2) + ' to ' + spread().toFixed(2) + '. Changing the token layout is itself a reshuffle: mod-N moved nothing because N did not change.');
    }
    function setHot(h) { S.hot = h; log(h ? 'key-0 now receives ' + Math.round(h * 100) + '% of all requests. It lives on ' + S.ringOwners[0] + ', so that node carries the hot share no matter how many virtual nodes there are.' : 'Hot key off: requests are spread evenly over keys.'); }
    function setKeys(K) { S.keys = K; recompute(); S.last = null; log('Now placing ' + fmt(K) + ' keys (key-0 … key-' + (K - 1) + ').'); }

    function lookupInfo(key) {
      var p = murmur3_32(key), i = firstAtOrAfter(S.ring, p), tok = S.ring[i === S.ring.length ? 0 : i];
      return { key: key, pos: p, token: tok.token, tokenPos: tok.pos, wrapped: i === S.ring.length, owner: tok.node,
        prefs: preference(S.ring, p, Math.min(RF, S.nodes.length)), mod: modOwner(S.nodes, p), modIdx: p % S.nodes.length };
    }
    function doLookup(key) {
      S.lookup = lookupInfo(key);
      var L = S.lookup;
      log('lookup("' + key + '"): hash ' + L.pos + '. First token clockwise is ' + L.token + (L.wrapped ? ' (wrapped past the top of the ring)' : '') + ', so the owner is ' + L.owner +
        '; replicas go to the next distinct nodes: ' + L.prefs.join(', ') + '. Hash mod N would pick ' + L.mod + ' (' + L.pos + ' mod ' + S.nodes.length + ' = ' + L.modIdx + ').');
    }

    function apply(op) {
      if (op[0] === 'add') addNode();
      else if (op[0] === 'remove') removeNode(op[1]);
      else if (op[0] === 'vnodes') setVnodes(op[1]);
      else if (op[0] === 'hot') setHot(op[1]);
      else if (op[0] === 'keys') setKeys(op[1]);
      else if (op[0] === 'lookup') doLookup(op[1]);
    }

    /* ---------------- derived numbers ---------------- */
    function counts() { return countBy(S.ringOwners, S.nodes); }
    function spread() { var c = counts(), mx = 0; S.nodes.forEach(function (n) { if (c[n] > mx) mx = c[n]; }); return mx / (S.keys / S.nodes.length); }
    function requestShare(c) {
      var r = {}; S.nodes.forEach(function (n) { r[n] = (1 - S.hot) * ((c[n] - (S.ringOwners[0] === n ? 1 : 0)) / Math.max(1, S.keys - 1)) + (S.ringOwners[0] === n ? S.hot : 0); });
      return r;
    }

    /* ---------------- view ---------------- */
    function ringSvg() {
      var R = 120, cx = 160, cy = 160, TAU = Math.PI * 2, M = 4294967296;
      function pt(pos, rad) { var a = pos / M * TAU - Math.PI / 2; return [(cx + rad * Math.cos(a)).toFixed(1), (cy + rad * Math.sin(a)).toFixed(1)]; }
      // ownership arcs: the arc (prev token, this token] belongs to this token's node; merge runs of the same node
      var arcs = [], ring = S.ring, n = ring.length;
      for (var i = 0; i < n; i++) {
        var prev = i === 0 ? ring[n - 1].pos - M : ring[i - 1].pos, cur = ring[i].pos, node = ring[i].node;
        if (arcs.length && arcs[arcs.length - 1].node === node) arcs[arcs.length - 1].to = cur; else arcs.push({ from: prev, to: cur, node: node });
      }
      var paths = arcs.map(function (a) {
        var from = a.from, to = a.to, out = '';
        if (to - from >= M) { to = from + M - 1; }
        var segs = [], s = from;                                   // split arcs longer than half a turn
        while (to - s > M / 2) { segs.push([s, s + M / 2]); s += M / 2; }
        segs.push([s, to]);
        segs.forEach(function (sg) {
          var p0 = pt(sg[0], R), p1 = pt(sg[1], R), large = (sg[1] - sg[0]) > M / 2 ? 1 : 0;
          out += '<path d="M' + p0[0] + ' ' + p0[1] + ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + p1[0] + ' ' + p1[1] + '" fill="none" stroke="hsl(' + hueOf(a.node) + ' 65% 50%)" stroke-width="16"/>';
        });
        return out;
      }).join('');
      var ticks = '';
      if (n <= 60) ring.forEach(function (t) {
        var a = pt(t.pos, R - 12), b = pt(t.pos, R + 12), l = pt(t.pos, R + 24);
        ticks += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="currentColor" stroke-width="1.5"/>';
        if (n <= 12) ticks += '<text x="' + l[0] + '" y="' + l[1] + '" font-size="12" text-anchor="middle" dominant-baseline="middle" fill="currentColor">' + esc(letter(t.node)) + '</text>';
      });
      var pos = positions(S.keys), dots = '', show = Math.min(120, S.keys);
      for (var k = 0; k < show; k++) { var d = pt(pos[k], R - 26 - (k % 3) * 6); dots += '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="2.4" fill="hsl(' + hueOf(S.ringOwners[k]) + ' 65% 50%)"/>'; }
      var hot = '';
      if (S.hot) { var hp = pt(pos[0], R - 26); hot = '<circle cx="' + hp[0] + '" cy="' + hp[1] + '" r="7" fill="none" stroke="currentColor" stroke-width="2"/>'; }
      var look = '';
      if (S.lookup) { var a1 = pt(S.lookup.pos, R - 30), b1 = pt(S.lookup.pos, R + 8); look = '<line x1="' + a1[0] + '" y1="' + a1[1] + '" x2="' + b1[0] + '" y2="' + b1[1] + '" stroke="currentColor" stroke-width="3" stroke-dasharray="4 2"/>'; }
      var label = 'Hash ring with ' + S.nodes.length + ' nodes and ' + n + ' tokens. Coloured arcs show which node owns each stretch of the ring; dots are the first ' + show + ' keys.';
      return '<svg viewBox="0 0 320 320" role="img" aria-label="' + esc(label) + '" style="width:100%;max-width:320px;height:auto;display:block;margin:0 auto">' +
        '<title>' + esc(label) + '</title>' + paths + ticks + dots + hot + look +
        '<text x="160" y="22" font-size="11" text-anchor="middle" fill="currentColor">0 / 2³²</text>' +
        '<text x="160" y="164" font-size="12" text-anchor="middle" fill="currentColor">' + n + ' token' + (n === 1 ? '' : 's') + '</text></svg>';
    }

    function loadHtml() {
      var c = counts(), mc = countBy(S.modOwners, S.nodes), rq = requestShare(c), avg = S.keys / S.nodes.length, mx = 0;
      S.nodes.forEach(function (n) { mx = Math.max(mx, c[n], mc[n]); });
      return '<p style="margin:0 0 6px;font-size:.88em">Ideal share: ' + fmt(Math.round(avg)) + ' keys per node. Busiest node ÷ average: <strong>' + spread().toFixed(2) + '</strong> on the ring.</p>' +
        '<ul style="list-style:none;margin:0;padding:0;display:grid;gap:6px" aria-label="Keys per node">' + S.nodes.map(function (n) {
          var w = mx ? (c[n] * 100 / mx) : 0, w2 = mx ? (mc[n] * 100 / mx) : 0;
          return '<li style="display:grid;grid-template-columns:2.2em minmax(0,1fr);gap:2px 8px;align-items:center;font-size:.85em">' +
            '<strong style="grid-row:span 2;font-family:var(--font-mono)">' + esc(letter(n)) + '</strong>' +
            '<span style="display:flex;gap:6px;align-items:center;min-width:0"><span style="flex:0 0 auto;height:10px;border-radius:4px;width:' + (w * 0.6).toFixed(1) + '%;background:hsl(' + hueOf(n) + ' 65% 50%)"></span>' +
            '<span style="white-space:nowrap">ring ' + fmt(c[n]) + (S.hot ? ' · ' + (rq[n] * 100).toFixed(1) + '% of requests' : '') + '</span></span>' +
            '<span style="display:flex;gap:6px;align-items:center;min-width:0;color:var(--muted)"><span style="flex:0 0 auto;height:6px;border-radius:4px;width:' + (w2 * 0.6).toFixed(1) + '%;background:var(--border)"></span>' +
            '<span style="white-space:nowrap">mod-N ' + fmt(mc[n]) + '</span></span></li>';
        }).join('') + '</ul>';
    }

    function lastHtml() {
      var L = S.last;
      if (!L) return '<p class="empty">Add or remove a node, or change the virtual nodes, to see how many keys move.</p>';
      return '<p style="margin:0 0 6px;font-weight:600">' + esc(L.desc) + '</p><dl class="hm-pipe">' +
        '<dt>Ring moved</dt><dd><strong>' + fmt(L.ringMoved) + '</strong> keys (' + pct(L.ringMoved, L.keys) + ')</dd>' +
        '<dt>Hash mod N moved</dt><dd><strong>' + fmt(L.modMoved) + '</strong> keys (' + pct(L.modMoved, L.keys) + ')</dd>' +
        (L.ideal !== null ? '<dt>Least possible</dt><dd>≈ ' + fmt(L.ideal) + ' keys (' + pct(L.ideal, L.keys) + ')</dd>' : '') + '</dl>';
    }

    function lookupHtml() {
      var L = S.lookup;
      if (!L) return '<p class="empty">Type a key (for example <code>user:42</code>) and press Look up.</p>';
      return '<dl class="hm-pipe"><dt>key</dt><dd><code>' + esc(L.key) + '</code></dd>' +
        '<dt>murmur3_32</dt><dd><code>' + L.pos + '</code></dd>' +
        '<dt>first token clockwise</dt><dd><code>' + esc(L.token) + '</code> at ' + L.tokenPos + (L.wrapped ? ' (wrapped)' : '') + '</dd>' +
        '<dt>owner</dt><dd><strong>' + esc(L.owner) + '</strong></dd>' +
        '<dt>replicas (first ' + L.prefs.length + ' distinct)</dt><dd>' + L.prefs.map(esc).join(' → ') + '</dd>' +
        '<dt>hash mod ' + S.nodes.length + '</dt><dd>' + L.modIdx + ' → ' + esc(L.mod) + '</dd></dl>';
    }

    function queueHtml() {
      if (!queue.length) return '';
      var done = qi >= queue.length, nx = queue[qi];
      var what = done ? 'finished.' : 'step ' + (qi + 1) + ' of ' + queue.length + ', next: ' +
        ({ add: 'add a node', remove: 'remove ' + (nx && nx[1]), vnodes: 'virtual nodes → ' + (nx && nx[1]), hot: 'hot key ' + (nx && Math.round(nx[1] * 100)) + '%', keys: 'keys → ' + (nx && nx[1]), lookup: 'look up ' + (nx && nx[1]) })[nx ? nx[0] : 'add'];
      return '<div class="hm-queue"><span>' + esc(PRESETS[presetKey].label) + ': ' + esc(what) + '</span>' +
        (done ? '' : '<button type="button" class="btn" data-hr="step">Step ▸</button><button type="button" class="btn" data-hr="runall">Run all ▸▸</button>') + '</div>';
    }

    function render() {
      slot.querySelector('.hm-status').innerHTML = '<span>' + S.nodes.length + ' node' + (S.nodes.length === 1 ? '' : 's') + ': ' + S.nodes.map(letter).join(' ') + '</span><span>' + S.vnodes + ' virtual node' + (S.vnodes === 1 ? '' : 's') + ' each</span><span>' + fmt(S.keys) + ' keys</span>' + (S.hot ? '<span>hot key ' + Math.round(S.hot * 100) + '%</span>' : '');
      slot.querySelector('.hm-queue-host').innerHTML = queueHtml();
      slot.querySelector('.hr-ring').innerHTML = ringSvg();
      slot.querySelector('.hr-load').innerHTML = loadHtml();
      slot.querySelector('.hr-last').innerHTML = lastHtml();
      slot.querySelector('.hr-lookup').innerHTML = lookupHtml();
      slot.querySelector('.hm-log').innerHTML = S.log.map(function (m, i) { return '<li' + (i === 0 ? ' class="latest"' : '') + '>' + esc(m) + '</li>'; }).join('');
      var rm = slot.querySelector('#' + uid + '-rm');
      rm.innerHTML = S.nodes.map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + '</option>'; }).join('');
      slot.querySelector('#' + uid + '-v').value = String(S.vnodes);
      slot.querySelector('#' + uid + '-k').value = String(S.keys);
      slot.querySelector('#' + uid + '-hot').value = String(S.hot);
    }

    function opt(v, label) { return '<option value="' + v + '">' + label + '</option>'; }
    slot.innerHTML =
      '<figure class="widget hm hr" aria-labelledby="' + uid + '-cap">' +
      '<figcaption id="' + uid + '-cap" class="widget-title">' + esc(spec.title || 'Consistent hashing ring vs hash mod N') + '</figcaption>' +
      '<div class="widget-controls">' +
      '<div class="hm-row"><button type="button" class="btn primary" data-hr="add">Add node</button>' +
      '<label for="' + uid + '-rm">Node</label><select id="' + uid + '-rm" style="flex:1 1 8em"></select><button type="button" class="btn" data-hr="remove">Remove</button></div>' +
      '<div class="hm-row"><label>Virtual nodes per node <select id="' + uid + '-v">' + VNODE_OPTS.map(function (v) { return opt(v, v); }).join('') + '</select></label>' +
      '<label>Keys <select id="' + uid + '-k">' + KEY_OPTS.map(function (v) { return opt(v, v.toLocaleString('en-US')); }).join('') + '</select></label>' +
      '<label>Hot key share <select id="' + uid + '-hot">' + opt(0, 'off') + opt(0.1, '10%') + opt(0.3, '30%') + opt(0.5, '50%') + '</select></label></div>' +
      '<form class="hm-row hm-form hr-form"><label for="' + uid + '-key">Key</label><input id="' + uid + '-key" autocomplete="off" spellcheck="false" maxlength="40" placeholder="e.g. user:42">' +
      '<button type="submit" class="btn">Look up</button></form>' +
      '<div class="hm-row"><label for="' + uid + '-preset">Scenario</label><select id="' + uid + '-preset"><option value="">Choose a scenario…</option>' +
      presetKeys.map(function (k) { return '<option value="' + k + '">' + esc(PRESETS[k].label) + '</option>'; }).join('') +
      '</select><button type="button" class="btn" data-hr="load">Load</button><button type="button" class="btn" data-hr="reset">Reset</button></div>' +
      '<p class="hm-error" role="alert"></p></div>' +
      '<div class="hm-queue-host"></div>' +
      '<div class="hm-status" aria-live="polite"></div>' +
      '<div class="hm-panels"><section class="hm-panel"><h4>Ring</h4><div class="hr-ring"></div></section>' +
      '<section class="hm-panel"><h4>Keys per node</h4><div class="hr-load"></div></section></div>' +
      '<div class="hm-panels"><section class="hm-panel"><h4>Last change</h4><div class="hr-last" aria-live="polite"></div></section>' +
      '<section class="hm-panel"><h4>Key lookup</h4><div class="hr-lookup"></div></section></div>' +
      '<section class="hm-panel"><h4>What just happened (newest first)</h4><ol class="hm-log" aria-live="polite" aria-relevant="additions"></ol></section>' +
      '</figure>';

    function err(m) { slot.querySelector('.hm-error').textContent = m || ''; }
    function focusLog() { var lg = slot.querySelector('.hm-log'); lg.setAttribute('tabindex', '-1'); lg.focus({ preventScroll: true }); }
    function initial() { return { nodes: spec.nodes || 4, vnodes: spec.vnodes || 1, keys: spec.keys || 10000, hot: 0 }; }

    slot.querySelector('.hr-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var k = slot.querySelector('#' + uid + '-key').value.trim();
      if (!k || k.length > 40) { err('Enter a key of 1–40 characters.'); return; }
      err(''); queue = []; doLookup(k); render();
    });
    slot.addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === uid + '-v') { err(''); queue = []; setVnodes(+t.value); render(); }
      if (t.id === uid + '-k') { err(''); queue = []; setKeys(+t.value); render(); }
      if (t.id === uid + '-hot') { err(''); queue = []; setHot(+t.value); render(); }
    });
    slot.addEventListener('click', function (e) {
      var b = e.target.closest('[data-hr]');
      if (!b) return;
      var a = b.getAttribute('data-hr');
      err('');
      if (a === 'add') { queue = []; addNode(); render(); }
      if (a === 'remove') { queue = []; removeNode(slot.querySelector('#' + uid + '-rm').value); render(); }
      if (a === 'reset') { queue = []; reset(initial()); log('Reset to ' + S.nodes.length + ' nodes with ' + S.vnodes + ' virtual node(s) each.'); render(); }
      if (a === 'load') {
        var key = slot.querySelector('#' + uid + '-preset').value;
        if (!key) { err('Choose a scenario first.'); return; }
        presetKey = key; reset(PRESETS[key].cfg); queue = PRESETS[key].ops.slice(); qi = 0;
        log('Loaded: ' + S.nodes.length + ' nodes, ' + S.vnodes + ' virtual node(s) each, ' + fmt(S.keys) + ' keys. Use Step or Run all.');
        render();
        var st = slot.querySelector('[data-hr="step"]'); if (st) st.focus();
      }
      if (a === 'step' && qi < queue.length) {
        apply(queue[qi]); qi++; render();
        var nx = slot.querySelector('[data-hr="step"]'); if (nx) nx.focus(); else focusLog();
      }
      if (a === 'runall') { while (qi < queue.length) { apply(queue[qi]); qi++; } render(); focusLog(); }
    });

    reset(initial());
    log('Ring ready: ' + S.nodes.length + ' nodes, ' + S.vnodes + ' virtual node(s) each, ' + fmt(S.keys) + ' keys hashed with MurmurHash3 (32-bit). Add a node to compare how many keys move.');
    render();

    /* test hook (used by the automated browser checks only) */
    slot.hrState = function () {
      return { nodes: S.nodes.slice(), vnodes: S.vnodes, keys: S.keys, hot: S.hot, last: S.last, lookup: S.lookup,
        counts: counts(), modCounts: countBy(S.modOwners, S.nodes), spread: spread(), requests: requestShare(counts()), tokens: S.ring.length };
    };
  }

  LP.widgets = LP.widgets || {};
  LP.widgets['sim-hashring'] = { mount: mount, model: model, presets: PRESETS };
})();
