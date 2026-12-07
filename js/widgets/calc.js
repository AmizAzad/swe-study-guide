/* ==========================================================================
   calc.js — W5 calculator.
   spec: { type:'calc', title, intro?,
           inputs:[ { id, label, value, min?, max?, step?, unit?, help? } |
                    { id, label, type:'select', value, options:[[value,label],…] } ],
           compute: function (v) → { rows:[ {label, value, unit?, emph?} ], explain?: 'html', warn?: 'text' } }
   compute() receives numbers for number inputs and strings for selects; it runs on every input change.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP, esc = LP.ui.esc;
  var n = 0;
  function fmt(v) { return typeof v === 'number' ? (Number.isInteger(v) ? v.toLocaleString('en-US') : v.toLocaleString('en-US', { maximumFractionDigits: 3 })) : esc(v); }
  function mount(slot, spec) {
    var id = 'calc' + (++n);
    slot.innerHTML = '<figure class="widget calc" aria-labelledby="' + id + '-t">' +
      '<figcaption class="widget-title" id="' + id + '-t">🧮 ' + esc(spec.title || 'Calculator') + '</figcaption>' +
      (spec.intro ? '<div class="widget-intro">' + spec.intro + '</div>' : '') +
      '<form class="calc-form" novalidate>' + spec.inputs.map(function (inp) {
        var fid = id + '-' + inp.id;
        var field = inp.type === 'select'
          ? '<select id="' + fid + '" name="' + esc(inp.id) + '">' + inp.options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(inp.value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'
          : '<input id="' + fid + '" name="' + esc(inp.id) + '" type="number" inputmode="decimal" value="' + esc(inp.value) + '"' +
            (inp.min !== undefined ? ' min="' + inp.min + '"' : '') + (inp.max !== undefined ? ' max="' + inp.max + '"' : '') + (inp.step !== undefined ? ' step="' + inp.step + '"' : ' step="any"') +
            (inp.help ? ' aria-describedby="' + fid + '-h"' : '') + '>';
        return '<div class="calc-field"><label for="' + fid + '">' + esc(inp.label) + (inp.unit ? ' <span class="calc-unit">(' + esc(inp.unit) + ')</span>' : '') + '</label>' + field +
          (inp.help ? '<span class="calc-help" id="' + fid + '-h">' + esc(inp.help) + '</span>' : '') + '</div>';
      }).join('') + '</form><div class="calc-out" aria-live="polite"></div></figure>';
    var fig = slot.firstChild;
    function run() {
      var vals = {}, bad = [];
      spec.inputs.forEach(function (inp) {
        var el = fig.querySelector('#' + id + '-' + inp.id);
        if (inp.type === 'select') { vals[inp.id] = el.value; return; }
        var v = parseFloat(el.value);
        var ok = !isNaN(v) && (inp.min === undefined || v >= inp.min) && (inp.max === undefined || v <= inp.max);
        el.setAttribute('aria-invalid', String(!ok));
        if (!ok) bad.push(inp.label + (inp.min !== undefined || inp.max !== undefined ? ' must be between ' + (inp.min !== undefined ? inp.min : '−∞') + ' and ' + (inp.max !== undefined ? inp.max : '∞') : ' must be a number'));
        vals[inp.id] = v;
      });
      var out = fig.querySelector('.calc-out');
      if (bad.length) { out.innerHTML = '<p class="quiz-warn">' + bad.map(esc).join('<br>') + '</p>'; return; }
      var r;
      try { r = spec.compute(vals); } catch (e) { out.innerHTML = '<p class="notice">Could not compute: ' + esc(e.message) + '</p>'; return; }
      out.innerHTML = '<dl class="calc-results">' + r.rows.map(function (row) {
        return '<div' + (row.emph ? ' class="emph"' : '') + '><dt>' + esc(row.label) + '</dt><dd>' + fmt(row.value) + (row.unit ? ' ' + esc(row.unit) : '') + '</dd></div>';
      }).join('') + '</dl>' + (r.warn ? '<p class="quiz-warn">' + esc(r.warn) + '</p>' : '') + (r.explain ? '<div class="calc-explain">' + r.explain + '</div>' : '');
    }
    fig.querySelector('form').addEventListener('input', run);
    fig.querySelector('form').addEventListener('change', run);
    fig.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); run(); });
    run();
  }
  LP.widgets = LP.widgets || {};
  LP.widgets.calc = { mount: mount };
})();
