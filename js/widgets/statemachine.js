/* ==========================================================================
   statemachine.js — W2 clickable state machine.
   spec: { type:'statemachine', title, intro?, initial:'NEW',
           width?:640, height?:300,                       // SVG viewBox
           states:[ { id, label, x, y, desc } ],           // x,y = centre in viewBox units
           transitions:[ { from, to, label, note } ],      // label = trigger, e.g. 'start()'
           illegal?:[ { from, label, note } ] }            // tempting but wrong actions, explained
   The learner sees the current state, the legal actions from it (buttons), and
   the illegal ones with the exception/explanation they produce.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP, esc = LP.ui.esc;
  var n = 0;
  var W = 132, H = 44;

  function svg(spec, cur, lastEdge, uid) {
    var vw = spec.width || 640, vh = spec.height || 300;
    var pos = {}; spec.states.forEach(function (s) { pos[s.id] = s; });
    var pairCount = {};
    var edges = spec.transitions.map(function (t, i) {
      var a = pos[t.from], b = pos[t.to];
      var key = [t.from, t.to].sort().join('|'); pairCount[key] = (pairCount[key] || 0) + 1;
      var bend = (pairCount[key] - 1) * 26 + (spec.transitions.some(function (u) { return u.from === t.to && u.to === t.from; }) ? 18 : 0);
      var hot = lastEdge === i;
      if (t.from === t.to) {
        var x = a.x, y = a.y - H / 2;
        return '<path class="sm-edge' + (hot ? ' hot' : '') + '" d="M' + (x - 14) + ',' + y + ' C' + (x - 34) + ',' + (y - 44) + ' ' + (x + 34) + ',' + (y - 44) + ' ' + (x + 14) + ',' + y + '" marker-end="url(#' + uid + '-arrow)"/>';
      }
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
      var cx = mx - dy / len * bend, cy = my + dx / len * bend;
      // shorten to box edges (approximate with ellipse radius)
      function clip(p, toward) { var vx = toward.x - p.x, vy = toward.y - p.y, l = Math.sqrt(vx * vx + vy * vy) || 1; var r = Math.min(Math.abs((W / 2) * l / (vx || 1e-9)), Math.abs((H / 2 + 4) * l / (vy || 1e-9))); return { x: p.x + vx / l * r, y: p.y + vy / l * r }; }
      var s = clip(a, { x: cx, y: cy }), e = clip(b, { x: cx, y: cy });
      return '<path class="sm-edge' + (hot ? ' hot' : '') + '" d="M' + s.x.toFixed(1) + ',' + s.y.toFixed(1) + ' Q' + cx.toFixed(1) + ',' + cy.toFixed(1) + ' ' + e.x.toFixed(1) + ',' + e.y.toFixed(1) + '" marker-end="url(#' + uid + '-arrow)"/>';
    }).join('');
    var nodes = spec.states.map(function (s) {
      return '<g class="sm-node' + (s.id === cur ? ' current' : '') + '"><rect x="' + (s.x - W / 2) + '" y="' + (s.y - H / 2) + '" width="' + W + '" height="' + H + '" rx="10"/>' +
        '<text x="' + s.x + '" y="' + (s.y + 5) + '" text-anchor="middle">' + esc(s.label) + '</text></g>';
    }).join('');
    return '<svg class="sm-svg" viewBox="0 0 ' + vw + ' ' + vh + '" role="img" aria-label="State diagram, current state ' + esc(cur) + '">' +
      '<defs><marker id="' + uid + '-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="sm-arrowhead"/></marker></defs>' +
      edges + nodes + '</svg>';
  }

  function mount(slot, spec) {
    var id = 'sm' + (++n), cur = spec.initial, last = null, hist = [];
    var byId = {}; spec.states.forEach(function (s) { byId[s.id] = s; });
    slot.innerHTML = '<figure class="widget sm" aria-labelledby="' + id + '-t">' +
      '<figcaption class="widget-title" id="' + id + '-t">' + esc(spec.title || 'State machine') + '</figcaption>' +
      (spec.intro ? '<div class="widget-intro">' + spec.intro + '</div>' : '') +
      '<div class="sm-pic"></div><div class="sm-panel"></div></figure>';
    var fig = slot.firstChild;
    function render(msg, bad) {
      fig.querySelector('.sm-pic').innerHTML = svg(spec, cur, last, id);
      var legal = spec.transitions.map(function (t, i) { return [t, i]; }).filter(function (p) { return p[0].from === cur; });
      var illegal = (spec.illegal || []).map(function (t, i) { return [t, i]; }).filter(function (p) { return p[0].from === cur; });
      fig.querySelector('.sm-panel').innerHTML =
        '<p class="sm-cur">Current state: <strong>' + esc(byId[cur].label) + '</strong>' + (byId[cur].desc ? ' · ' + byId[cur].desc : '') + '</p>' +
        (msg ? '<p class="sm-msg ' + (bad ? 'bad' : 'ok') + '" role="status">' + msg + '</p>' : '<p class="sm-msg" role="status"></p>') +
        (legal.length ? '<p class="sm-h">Do this next:</p><div class="btn-row">' + legal.map(function (p) { return '<button type="button" class="btn" data-t="' + p[1] + '">' + esc(p[0].label) + ' → ' + esc(byId[p[0].to].label) + '</button>'; }).join('') + '</div>' : '<p class="sm-h">Final state: no further transitions.</p>') +
        (illegal.length ? '<p class="sm-h">Tempting but wrong:</p><div class="btn-row">' + illegal.map(function (p) { return '<button type="button" class="btn danger" data-x="' + p[1] + '">' + esc(p[0].label) + '</button>'; }).join('') + '</div>' : '') +
        '<div class="btn-row"><button type="button" class="btn" data-reset="1">Reset to ' + esc(byId[spec.initial].label) + '</button></div>' +
        (hist.length ? '<p class="sm-hist">Path: ' + hist.map(esc).join(' → ') + '</p>' : '');
    }
    fig.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-t')) {
        var t = spec.transitions[+b.getAttribute('data-t')];
        if (!hist.length) hist.push(byId[cur].label);
        cur = t.to; last = +b.getAttribute('data-t'); hist.push(byId[cur].label);
        render('<strong>' + esc(t.label) + '</strong>: ' + (t.note || 'moved to ' + esc(byId[cur].label) + '.'), false);
        var first = fig.querySelector('.sm-panel button'); if (first) first.focus({ preventScroll: true });
      } else if (b.hasAttribute('data-x')) {
        var x = spec.illegal[+b.getAttribute('data-x')];
        render('✗ <strong>' + esc(x.label) + '</strong>: ' + x.note, true);
        var m = fig.querySelector('.sm-msg'); m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true });
      } else if (b.hasAttribute('data-reset')) { cur = spec.initial; last = null; hist = []; render(); }
    });
    render();
  }
  LP.widgets = LP.widgets || {};
  LP.widgets.statemachine = { mount: mount };
})();
