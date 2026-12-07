/* ==========================================================================
   quiz.js — quiz engine.
   Item types: mcq | scenario (mcq with a scenario stem) | tf | fill.
   Item shape: { id, type, prompt, stem?, choices?, answer, accept?, explain }
     mcq/scenario: answer = index into choices
     tf:           answer = true | false
     fill:         answer = canonical string; accept = extra accepted strings
   One question at a time, instant feedback with explanation, final summary,
   optional timed mode; results recorded per lesson for weak-topic tracking.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var ui = LP.ui, esc = ui.esc, $$ = ui.$$;
  var store = LP.store;
  var uid = 0;

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function norm(s) { return String(s).toLowerCase().replace(/[\s ]+/g, ' ').replace(/^[\s"'`]+|[\s"'`.;]+$/g, ''); }
  function fmt(sec) { var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }

  /* Prepare a run: shuffle choices (keep answer mapping) and tag with lesson. */
  function prepare(items) {
    return items.map(function (q) {
      var p = { src: q, lesson: q.lesson, id: q.id, type: q.type, prompt: q.prompt, stem: q.stem, explain: q.explain };
      if (q.type === 'mcq' || q.type === 'scenario') {
        var order = shuffle(q.choices.map(function (_, i) { return i; }));
        p.choices = order.map(function (i) { return q.choices[i]; });
        p.answer = order.indexOf(q.answer);
      } else if (q.type === 'tf') {
        p.choices = ['True', 'False'];
        p.answer = q.answer ? 0 : 1;
      } else {
        p.accept = [q.answer].concat(q.accept || []).map(norm);
        p.answerText = q.answer;
      }
      return p;
    });
  }

  function correctText(p) {
    return p.type === 'fill' ? esc(p.answerText) : p.choices[p.answer];
  }

  function run(container, items, opts) {
    opts = opts || {};
    var n = ++uid;
    var qs = prepare(items);
    var idx = 0, results = [], timer = null, remaining = 0, warned = false, finished = false;

    function intro() {
      var mins = Math.ceil(qs.length * (opts.secondsPerItem || 60) / 60);
      container.innerHTML = '<div class="quiz"><p>' + qs.length + ' question' + (qs.length === 1 ? '' : 's') + (opts.intro ? ' · ' + esc(opts.intro) : '') + '.</p>' +
        '<div class="btn-row"><button type="button" class="btn primary" data-start="0">Start quiz</button>' +
        '<button type="button" class="btn" data-start="1">Timed mode (' + mins + ' min)</button></div></div>';
      $$('[data-start]', container).forEach(function (b) {
        b.addEventListener('click', function () { start(b.getAttribute('data-start') === '1'); });
      });
      if (opts.autostart) start(!!opts.timed);
    }

    function start(timed) {
      qs = prepare(items); idx = 0; results = []; finished = false; warned = false;
      if (timer) clearInterval(timer);
      timer = null;
      if (timed) {
        remaining = qs.length * (opts.secondsPerItem || 60);
        timer = setInterval(function () {
          remaining--;
          var t = container.querySelector('.quiz-timer');
          if (t) t.textContent = '⏱ ' + fmt(Math.max(0, remaining));
          if (remaining === 60 && !warned) { warned = true; announce('One minute left.'); }
          if (remaining <= 0) { clearInterval(timer); timer = null; announce('Time is up.'); finish(true); }
        }, 1000);
      }
      show();
    }

    function announce(msg) { var a = container.querySelector('.quiz-announce'); if (a) a.textContent = msg; }

    function show() {
      var p = qs[idx];
      var name = 'q' + n + '-' + idx;
      var score = results.filter(function (r) { return r.ok; }).length;
      var h = '<div class="quiz"><div class="quiz-head"><span>Question ' + (idx + 1) + ' of ' + qs.length + ' · Score ' + score + '</span>' +
        (timer ? '<span class="quiz-timer" aria-hidden="true">⏱ ' + fmt(remaining) + '</span>' : '') + '</div>' +
        '<p class="sr-only quiz-announce" aria-live="assertive"></p>' +
        '<form class="quiz-form" novalidate>';
      if (p.stem) h += '<div class="quiz-stem">' + p.stem + '</div>';
      if (p.type === 'fill') {
        h += '<label class="quiz-prompt" for="' + name + '">' + p.prompt + '</label>' +
          '<input class="quiz-input" type="text" id="' + name + '" autocomplete="off" spellcheck="false">';
      } else {
        h += '<fieldset class="quiz-choices"><legend class="quiz-prompt">' + p.prompt + '</legend>' +
          p.choices.map(function (c, i) {
            return '<label class="quiz-choice"><input type="radio" name="' + name + '" value="' + i + '"><span>' + c + '</span></label>';
          }).join('') + '</fieldset>';
      }
      h += '<div class="btn-row"><button type="submit" class="btn primary">Check answer</button></div></form>' +
        '<div class="quiz-feedback" aria-live="polite"></div></div>';
      container.innerHTML = h;
      ui.enhanceCode(container);
      var form = container.querySelector('form');
      form.addEventListener('submit', function (e) { e.preventDefault(); check(form, p, name); });
      var first = container.querySelector('input');      // only reached after Start/Next, never on page load
      if (first) first.focus({ preventScroll: true });
    }

    function check(form, p, name) {
      var fb = container.querySelector('.quiz-feedback');
      var given, ok;
      if (p.type === 'fill') {
        var v = form.querySelector('input').value;
        if (!v.trim()) { fb.innerHTML = '<p class="quiz-warn">Type an answer first.</p>'; return; }
        given = v; ok = p.accept.indexOf(norm(v)) >= 0;
      } else {
        var sel = form.querySelector('input[name="' + name + '"]:checked');
        if (!sel) { fb.innerHTML = '<p class="quiz-warn">Choose an answer first.</p>'; return; }
        given = +sel.value; ok = given === p.answer;
        $$('.quiz-choice', form).forEach(function (lab, i) {
          if (i === p.answer) lab.classList.add('is-correct');
          else if (i === given) lab.classList.add('is-wrong');
        });
      }
      $$('input, button[type="submit"]', form).forEach(function (el) { el.disabled = true; });
      results.push({ p: p, ok: ok, given: given });
      fb.innerHTML = '<div class="quiz-result ' + (ok ? 'ok' : 'bad') + '"><strong>' + (ok ? '✓ Correct.' : '✗ Not quite.') + '</strong>' +
        (ok ? '' : ' Correct answer: ' + correctText(p) + '.') + '</div>' +
        (p.explain ? '<div class="quiz-explain">' + p.explain + '</div>' : '') +
        '<div class="btn-row"><button type="button" class="btn primary quiz-next">' + (idx < qs.length - 1 ? 'Next question' : 'See results') + '</button></div>';
      ui.enhanceCode(fb);
      var next = fb.querySelector('.quiz-next');
      next.addEventListener('click', function () { if (idx < qs.length - 1) { idx++; show(); } else finish(false); });
      next.focus({ preventScroll: true });
    }

    function finish(timedOut) {
      if (finished) return;
      finished = true;
      if (timer) { clearInterval(timer); timer = null; }
      for (var i = results.length; i < qs.length; i++) results.push({ p: qs[i], ok: false, given: null, skipped: true });
      var score = results.filter(function (r) { return r.ok; }).length;
      var pct = Math.round(score * 100 / results.length);

      // Record per lesson (mixed quizzes span lessons).
      var byLesson = {};
      results.forEach(function (r) {
        var b = byLesson[r.p.lesson] || (byLesson[r.p.lesson] = { s: 0, t: 0, wrong: [], asked: [] });
        b.t++; b.asked.push(r.p.id); if (r.ok) b.s++; else b.wrong.push(r.p.id);
      });
      Object.keys(byLesson).forEach(function (l) { if (l && l !== 'undefined') store.recordQuiz(l, byLesson[l].s, byLesson[l].t, byLesson[l].wrong, byLesson[l].asked); });

      var msg = pct >= 90 ? 'Excellent.' : pct >= 70 ? 'Good: you passed the 70% mark.' : 'Below 70%: this topic is now flagged for review.';
      var h = '<div class="quiz quiz-summary"><h3 tabindex="-1">Your score: ' + score + ' / ' + results.length + ' (' + pct + '%)</h3>' +
        (timedOut ? '<p class="quiz-warn">Time ran out: unanswered questions count as wrong.</p>' : '') +
        '<p>' + msg + '</p><ol class="quiz-review">' +
        results.map(function (r) {
          return '<li class="' + (r.ok ? 'ok' : 'bad') + '"><span class="sr-only">' + (r.ok ? 'Correct' : r.skipped ? 'Not answered' : 'Wrong') + ': </span>' +
            '<span aria-hidden="true">' + (r.ok ? '✓' : '✗') + '</span> ' + r.p.prompt +
            (r.ok ? '' : '<details><summary>Answer and explanation</summary><div><p><strong>Correct answer:</strong> ' + correctText(r.p) + '</p>' + (r.p.explain || '') + '</div></details>') +
            '</li>';
        }).join('') + '</ol><div class="btn-row"><button type="button" class="btn primary quiz-retry">Try again (new order)</button>' +
        (opts.lessonId && pct >= 70 && !store.isDone(opts.lessonId) ? '<button type="button" class="btn quiz-complete">Mark lesson complete</button>' : '') + '</div></div>';
      container.innerHTML = h;
      ui.enhanceCode(container);
      container.querySelector('h3').focus({ preventScroll: false });
      container.querySelector('.quiz-retry').addEventListener('click', function () { intro(); });
      var mc = container.querySelector('.quiz-complete');
      if (mc) mc.addEventListener('click', function () {
        store.setDone(opts.lessonId, true);
        ui.renderSidebar(opts.lessonId); ui.renderOverall();
        var db = document.getElementById('doneBtn');
        if (db) { db.setAttribute('aria-pressed', 'true'); db.textContent = '✓ Completed (undo)'; db.classList.remove('primary'); }
        mc.remove(); ui.toast('Lesson marked complete.');
      });
      ui.renderSidebar(opts.lessonId || null); ui.renderOverall();
      if (opts.onFinish) opts.onFinish(score, results.length);
    }

    intro();
    return { stop: function () { if (timer) clearInterval(timer); } };
  }

  LP.quiz = {
    run: run,
    mount: function (panel, L, meta) {
      var items = L.quiz.map(function (q) { var c = Object.assign({}, q); c.lesson = L.id; return c; });
      run(panel, items, { lessonId: L.id });
    }
  };
})();
