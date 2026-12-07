/* ==========================================================================
   stepper.js — W1 step-through diagram.
   spec: { type:'stepper', title, intro?, steps:[ { title, html, caption } ] }
     html    : the picture for this step (inline SVG or HTML); keep it ≤ ~640px wide
     caption : plain-language explanation; announced to screen readers
   Inline SVG should use currentColor / CSS variables so it works in both themes,
   and include <title> for a text alternative.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP, esc = LP.ui.esc;
  var n = 0;
  function mount(slot, spec) {
    var id = 'st' + (++n);
    slot.innerHTML = '<figure class="widget stepper" aria-labelledby="' + id + '-t" tabindex="-1">' +
      '<figcaption class="widget-title" id="' + id + '-t">' + esc(spec.title || 'Step through') + '</figcaption>' +
      (spec.intro ? '<div class="widget-intro">' + spec.intro + '</div>' : '') +
      '<div class="stepper-stage"><h4 class="stepper-step-title"></h4><div class="stepper-pic"></div></div>' +
      '<div class="stepper-caption" aria-live="polite"></div></figure>';
    var fig = slot.firstChild;
    LP.ui.player(fig, {
      count: spec.steps.length, label: spec.title,
      show: function (i) {
        var s = spec.steps[i];
        fig.querySelector('.stepper-step-title').textContent = s.title || '';
        fig.querySelector('.stepper-pic').innerHTML = s.html || '';
        fig.querySelector('.stepper-caption').innerHTML = s.caption || '';
        LP.ui.enhanceCode(fig.querySelector('.stepper-pic'));
      }
    });
  }
  LP.widgets = LP.widgets || {};
  LP.widgets.stepper = { mount: mount };
})();
