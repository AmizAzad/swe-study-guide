/* ==========================================================================
   decision.js — W7 decision tree ("which should I use?").
   spec: { type:'decision', title, intro?, start:'q1',
           nodes:   { q1:{ q:'Question?', help?:'html', options:[ {label, next:'q2'} | {label, result:'r1'} ] } },
           results: { r1:{ title:'Use X', html:'why, trade-offs, when not to' } } }
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP, esc = LP.ui.esc;
  var n = 0;
  function mount(slot, spec) {
    var id = 'dt' + (++n);
    var path = [];                       // [{node, choice}]
    slot.innerHTML = '<figure class="widget decision" aria-labelledby="' + id + '-t">' +
      '<figcaption class="widget-title" id="' + id + '-t">🧭 ' + esc(spec.title || 'Decision guide') + '</figcaption>' +
      (spec.intro ? '<div class="widget-intro">' + spec.intro + '</div>' : '') +
      '<ol class="dt-path"></ol><div class="dt-body" aria-live="polite"></div></figure>';
    var fig = slot.firstChild;
    function render(nodeId, resultId) {
      fig.querySelector('.dt-path').innerHTML = path.map(function (p, i) {
        return '<li><button type="button" class="dt-back" data-i="' + i + '">' + esc(spec.nodes[p.node].q) + '</button> → <strong>' + esc(p.choice) + '</strong></li>';
      }).join('');
      var body = fig.querySelector('.dt-body');
      if (resultId) {
        var r = spec.results[resultId];
        body.innerHTML = '<div class="dt-result"><h4 tabindex="-1">' + esc(r.title) + '</h4>' + r.html + '</div>' +
          '<div class="btn-row"><button type="button" class="btn" data-restart="1">Start again</button></div>';
        body.querySelector('h4').focus({ preventScroll: true });
      } else {
        var q = spec.nodes[nodeId];
        body.innerHTML = '<fieldset class="dt-q"><legend>' + esc(q.q) + '</legend>' + (q.help ? '<div class="dt-help">' + q.help + '</div>' : '') +
          '<div class="btn-row">' + q.options.map(function (o, i) { return '<button type="button" class="btn" data-o="' + i + '">' + esc(o.label) + '</button>'; }).join('') + '</div></fieldset>';
        if (path.length) body.querySelector('button').focus({ preventScroll: true });
      }
      fig.setAttribute('data-node', resultId ? '' : nodeId);
    }
    fig.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-o')) {
        var nodeId = fig.getAttribute('data-node'), o = spec.nodes[nodeId].options[+b.getAttribute('data-o')];
        path.push({ node: nodeId, choice: o.label });
        if (o.result) render(null, o.result); else render(o.next);
      } else if (b.hasAttribute('data-restart')) { path = []; render(spec.start); }
      else if (b.classList.contains('dt-back')) { var i = +b.getAttribute('data-i'); var nd = path[i].node; path = path.slice(0, i); render(nd); }
    });
    render(spec.start);
  }
  LP.widgets = LP.widgets || {};
  LP.widgets.decision = { mount: mount };
})();
