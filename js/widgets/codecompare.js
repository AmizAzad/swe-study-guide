/* ==========================================================================
   codecompare.js — W6 "Spot the bug".
   spec: { type:'codecompare', title, intro, lang, buggy, fixed,
           bugs: [{ lines:[n,…], text }], fixedNote }
   Shows numbered buggy code; "Reveal the bugs" marks lines and lists the
   explanations; "Show the fix" shows corrected code.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var esc = LP.ui.esc;
  var n = 0;

  function codeLines(src, lang, marks) {
    return src.replace(/\n$/, '').split('\n').map(function (line, i) {
      var c = document.createElement('code');
      c.className = 'language-' + lang;
      c.textContent = line || ' ';
      if (LP.highlight) LP.highlight(c);
      var num = i + 1, m = marks[num];
      return '<span class="cc-line' + (m ? ' cc-marked' : '') + '"' + (m ? ' data-bug="' + m + '"' : '') + '><span class="cc-num" aria-hidden="true">' + num + '</span>' + c.innerHTML + '</span>';
    }).join('');   // line spans are display:block, so no newline characters between them
  }

  function mount(slot, spec) {
    var id = 'cc' + (++n);
    var lang = spec.lang || 'java';
    var marks = {};
    (spec.bugs || []).forEach(function (b, i) { (b.lines || []).forEach(function (l) { marks[l] = i + 1; }); });

    slot.innerHTML = '<figure class="widget cc" aria-labelledby="' + id + '-t">' +
      '<figcaption class="widget-title" id="' + id + '-t">🔍 Spot the bug: ' + esc(spec.title || '') + '</figcaption>' +
      (spec.intro ? '<div class="cc-intro">' + spec.intro + '</div>' : '') +
      '<div class="codeblock"><span class="code-lang">' + esc(lang) + ' · from the notes</span><pre tabindex="0" class="cc-pre"><code>' + codeLines(spec.buggy, lang, {}) + '</code></pre></div>' +
      '<div class="btn-row"><button type="button" class="btn primary" aria-expanded="false" aria-controls="' + id + '-bugs" data-cc="reveal">Reveal the bugs (' + (spec.bugs || []).length + ')</button>' +
      (spec.fixed ? '<button type="button" class="btn" aria-expanded="false" aria-controls="' + id + '-fix" data-cc="fix">Show the fix</button>' : '') + '</div>' +
      '<div id="' + id + '-bugs" hidden><ol class="cc-bugs">' + (spec.bugs || []).map(function (b) { return '<li>' + (b.lines && b.lines.length ? '<span class="cc-at">Line ' + b.lines.join(', ') + ':</span> ' : '') + b.text + '</li>'; }).join('') + '</ol></div>' +
      (spec.fixed ? '<div id="' + id + '-fix" hidden><div class="codeblock"><span class="code-lang">' + esc(lang) + ' · corrected</span><pre tabindex="0"><code>' + codeLines(spec.fixed, lang, {}) + '</code></pre></div>' + (spec.fixedNote ? '<div class="cc-note">' + spec.fixedNote + '</div>' : '') + '</div>' : '') +
      '</figure>';

    slot.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cc]');
      if (!b) return;
      var open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open));
      if (b.getAttribute('data-cc') === 'reveal') {
        slot.querySelector('#' + id + '-bugs').hidden = !open;
        slot.querySelector('.cc-pre code').innerHTML = codeLines(spec.buggy, lang, open ? marks : {});
        b.textContent = open ? 'Hide the bugs' : 'Reveal the bugs (' + (spec.bugs || []).length + ')';
      } else {
        slot.querySelector('#' + id + '-fix').hidden = !open;
        b.textContent = open ? 'Hide the fix' : 'Show the fix';
      }
    });
  }

  LP.widgets = LP.widgets || {};
  LP.widgets.codecompare = { mount: mount };
})();
