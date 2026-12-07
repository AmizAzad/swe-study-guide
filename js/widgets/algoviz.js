/* ==========================================================================
   algoviz.js — W4 algorithm visualiser driven by precomputed step frames.
   Generate frames by running the real algorithm (see tests/tools), never by hand.

   spec: { type:'algoviz', title, intro?, kind:'array'|'list'|'tree'|'graph', legend?:{mark:'meaning'}, frames:[…] }

   Every frame: { caption, vars?: { name: value } }
   kind 'array': { array:[…], marks?:{ index: mark }, ptr?:{ name: index }, ranges?:[{from,to,label}] }
   kind 'list' : { nodes:[{ id, val, next }], ptr?:{ name: id }, marks?:{ id: mark } }      // next = id | null
   kind 'tree' : { root: id|null, nodes:{ id:{ v, l?, r?, note? } }, marks?:{ id: mark } } // binary tree
   kind 'graph': spec.nodes:[{id,label?,x,y}], spec.edges:[{a,b,w?}], spec.directed?,
                 frame: { nodeMarks?:{id:mark}, edgeMarks?:{'a-b':mark}, labels?:{id:'d=3'} }

   Marks: active | cmp | swap | done | pivot | visited | path | dim. Each mark is drawn with
   a colour AND a short text tag, so it never relies on colour alone.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP, esc = LP.ui.esc;
  var TAG = { active: 'cur', cmp: 'cmp', swap: 'swap', done: 'done', pivot: 'pivot', visited: 'seen', path: 'path', dim: '' };
  var n = 0;

  function arrayHtml(f) {
    var marks = f.marks || {}, ptr = f.ptr || {};
    var byIdx = {}; Object.keys(ptr).forEach(function (k) { (byIdx[ptr[k]] = byIdx[ptr[k]] || []).push(k); });
    return '<ol class="av-array" aria-label="Array contents">' + f.array.map(function (v, i) {
      var m = marks[i];
      return '<li class="av-cell' + (m ? ' m-' + m : '') + '" aria-label="index ' + i + ', value ' + esc(v) + (m ? ', ' + m : '') + (byIdx[i] ? ', pointer ' + byIdx[i].join(' ') : '') + '">' +
        '<span class="av-val">' + esc(v) + '</span><span class="av-idx">' + i + '</span>' + (m && TAG[m] ? '<span class="av-tag">' + TAG[m] + '</span>' : '') +
        (byIdx[i] ? '<span class="av-ptr">' + byIdx[i].map(esc).join(' ') + '</span>' : '') + '</li>';
    }).join('') + '</ol>' +
      (f.ranges ? '<p class="av-ranges">' + f.ranges.map(function (r) { return esc(r.label) + ': [' + r.from + '…' + r.to + ']'; }).join(' · ') + '</p>' : '');
  }

  function listHtml(f) {
    var marks = f.marks || {}, ptr = f.ptr || {};
    var at = {}; Object.keys(ptr).forEach(function (k) { (at[ptr[k]] = at[ptr[k]] || []).push(k); });
    return '<ol class="av-list" aria-label="Linked list">' + f.nodes.map(function (nd, i) {
      var m = marks[nd.id], following = f.nodes[i + 1];
      var arrow = nd.next === null || nd.next === undefined ? '<span class="av-next">→ null</span>'
        : (following && following.id === nd.next ? '<span class="av-next" aria-hidden="true">→</span>' : '<span class="av-next av-back">→ ' + esc(labelOf(f, nd.next)) + '</span>');
      return '<li class="av-node' + (m ? ' m-' + m : '') + '"><span class="av-box"><span class="av-val">' + esc(nd.val) + '</span>' + (m && TAG[m] ? '<span class="av-tag">' + TAG[m] + '</span>' : '') +
        (at[nd.id] ? '<span class="av-ptr">' + at[nd.id].map(esc).join(' ') + '</span>' : '') + '</span>' + arrow + '</li>';
    }).join('') + '</ol>';
  }
  function labelOf(f, id) { var x = f.nodes.filter(function (nd) { return nd.id === id; })[0]; return x ? x.val : id; }

  function treeSvg(f, uid) {
    if (f.root === null || f.root === undefined) return '<p class="empty">(empty tree)</p>';
    var nodes = f.nodes, marks = f.marks || {}, pos = {}, order = 0, depthMax = 0;
    (function walk(id, d) {
      if (id === null || id === undefined || !nodes[id]) return;
      walk(nodes[id].l, d + 1); pos[id] = { x: order++, d: d }; depthMax = Math.max(depthMax, d); walk(nodes[id].r, d + 1);
    })(f.root, 0);
    var cols = Math.max(order, 1), gx = 56, gy = 64, w = cols * gx + 20, h = (depthMax + 1) * gy + 30;
    function cx(id) { return 10 + gx / 2 + pos[id].x * gx; }
    function cy(id) { return 30 + pos[id].d * gy; }
    var lines = '', circles = '';
    Object.keys(pos).forEach(function (id) {
      ['l', 'r'].forEach(function (s) { var c = nodes[id][s]; if (c !== null && c !== undefined && pos[c]) lines += '<line class="av-edge" x1="' + cx(id) + '" y1="' + cy(id) + '" x2="' + cx(c) + '" y2="' + cy(c) + '"/>'; });
      var m = marks[id];
      circles += '<g class="av-tn' + (m ? ' m-' + m : '') + '"><circle cx="' + cx(id) + '" cy="' + cy(id) + '" r="19"/><text x="' + cx(id) + '" y="' + (cy(id) + 5) + '" text-anchor="middle">' + esc(nodes[id].v) + '</text>' +
        (m && TAG[m] ? '<text class="av-tt" x="' + cx(id) + '" y="' + (cy(id) - 24) + '" text-anchor="middle">' + TAG[m] + '</text>' : '') +
        (nodes[id].note ? '<text class="av-tt" x="' + cx(id) + '" y="' + (cy(id) + 34) + '" text-anchor="middle">' + esc(nodes[id].note) + '</text>' : '') + '</g>';
    });
    var desc = Object.keys(pos).sort(function (a, b) { return pos[a].x - pos[b].x; }).map(function (id) { return nodes[id].v; }).join(', ');
    return '<svg class="av-svg" viewBox="0 0 ' + w + ' ' + h + '" style="' + sizeStyle(w) + '" role="img" aria-label="Tree with ' + order + ' nodes; in-order: ' + esc(desc) + '">' + lines + circles + '</svg>';
  }

  function graphSvg(spec, f, uid) {
    var nm = f.nodeMarks || {}, em = f.edgeMarks || {}, lab = f.labels || {};
    var P = {}; spec.nodes.forEach(function (nd) { P[nd.id] = nd; });
    var maxX = 0, maxY = 0; spec.nodes.forEach(function (nd) { maxX = Math.max(maxX, nd.x); maxY = Math.max(maxY, nd.y); });
    var w = maxX + 60, h = maxY + 60;
    var edges = spec.edges.map(function (e) {
      var a = P[e.a], b = P[e.b], m = em[e.a + '-' + e.b] || (!spec.directed && em[e.b + '-' + e.a]);
      var dx = b.x - a.x, dy = b.y - a.y, l = Math.sqrt(dx * dx + dy * dy) || 1, r = 22;
      var x1 = a.x + dx / l * r, y1 = a.y + dy / l * r, x2 = b.x - dx / l * (r + (spec.directed ? 4 : 0)), y2 = b.y - dy / l * (r + (spec.directed ? 4 : 0));
      return '<line class="av-edge' + (m ? ' m-' + m : '') + '" x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"' + (spec.directed ? ' marker-end="url(#' + uid + '-ah)"' : '') + '/>' +
        (e.w !== undefined ? '<text class="av-w" x="' + ((a.x + b.x) / 2 - dy / l * 10).toFixed(1) + '" y="' + ((a.y + b.y) / 2 + dx / l * 10 + 4).toFixed(1) + '" text-anchor="middle">' + esc(e.w) + '</text>' : '');
    }).join('');
    var nodes = spec.nodes.map(function (nd) {
      var m = nm[nd.id];
      return '<g class="av-tn' + (m ? ' m-' + m : '') + '"><circle cx="' + nd.x + '" cy="' + nd.y + '" r="20"/><text x="' + nd.x + '" y="' + (nd.y + 5) + '" text-anchor="middle">' + esc(nd.label || nd.id) + '</text>' +
        (lab[nd.id] !== undefined ? '<text class="av-tt" x="' + nd.x + '" y="' + (nd.y + 36) + '" text-anchor="middle">' + esc(lab[nd.id]) + '</text>' : '') +
        (m && TAG[m] ? '<text class="av-tt" x="' + nd.x + '" y="' + (nd.y - 25) + '" text-anchor="middle">' + TAG[m] + '</text>' : '') + '</g>';
    }).join('');
    var desc = spec.nodes.map(function (nd) { return (nd.label || nd.id) + (nm[nd.id] ? ' ' + nm[nd.id] : '') + (lab[nd.id] !== undefined ? ' ' + lab[nd.id] : ''); }).join('; ');
    return '<svg class="av-svg" viewBox="0 0 ' + w + ' ' + h + '" style="' + sizeStyle(w) + '" role="img" aria-label="Graph: ' + esc(desc) + '">' +
      '<defs><marker id="' + uid + '-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="sm-arrowhead"/></marker></defs>' + edges + nodes + '</svg>';
  }

  /* Keep SVG text legible on phones: never scale a diagram below min(natural width, 480px);
     the stage scrolls horizontally instead (.av-stage has overflow-x: auto). */
  function sizeStyle(w) { return 'max-width:' + w + 'px;min-width:' + Math.min(w, 480) + 'px'; }

  function varsHtml(v) {
    if (!v) return '';
    return '<dl class="av-vars">' + Object.keys(v).map(function (k) { return '<div><dt>' + esc(k) + '</dt><dd>' + esc(typeof v[k] === 'object' ? JSON.stringify(v[k]) : v[k]) + '</dd></div>'; }).join('') + '</dl>';
  }

  function mount(slot, spec) {
    var id = 'av' + (++n);
    var legend = spec.legend || {};
    slot.innerHTML = '<figure class="widget algoviz" aria-labelledby="' + id + '-t">' +
      '<figcaption class="widget-title" id="' + id + '-t">' + esc(spec.title || 'Step through the algorithm') + '</figcaption>' +
      (spec.intro ? '<div class="widget-intro">' + spec.intro + '</div>' : '') +
      (Object.keys(legend).length ? '<ul class="av-legend">' + Object.keys(legend).map(function (m) { return '<li><span class="av-key m-' + m + '">' + (TAG[m] || m) + '</span> ' + esc(legend[m]) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="av-stage" tabindex="0" role="region" aria-label="Diagram, scrolls sideways on small screens"></div><div class="av-varsbox"></div><div class="stepper-caption" aria-live="polite"></div></figure>';
    var fig = slot.firstChild;
    LP.ui.player(fig, {
      count: spec.frames.length, label: spec.title,
      show: function (i) {
        var f = spec.frames[i], html;
        if (spec.kind === 'array') html = arrayHtml(f);
        else if (spec.kind === 'list') html = listHtml(f);
        else if (spec.kind === 'tree') html = treeSvg(f, id);
        else html = graphSvg(spec, f, id);
        fig.querySelector('.av-stage').innerHTML = html;
        fig.querySelector('.av-varsbox').innerHTML = varsHtml(f.vars);
        fig.querySelector('.stepper-caption').innerHTML = f.caption || '';
      }
    });
  }
  LP.widgets = LP.widgets || {};
  LP.widgets.algoviz = { mount: mount };
})();
