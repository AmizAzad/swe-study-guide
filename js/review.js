/* ==========================================================================
   review.js — Review hub: due flashcards across all written lessons,
   a mixed quiz weighted toward weak topics (optionally timed), weak list.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var ui = LP.ui, C = ui.C, esc = ui.esc, $ = ui.$;
  var store = LP.store;

  function loadAll() {
    var built = LP.catalog.lessons.filter(function (l) { return l.built; });
    return Promise.all(built.map(function (l) {
      return LP.lessons.load(l.id).then(function (L) { return L; }, function () { return null; });
    })).then(function (arr) { return arr.filter(Boolean); });
  }

  /* Weighted sample without replacement: weak lessons x2, previously missed items +1. */
  function sample(items, n) {
    var pool = items.map(function (q) {
      var w = 1;
      if (store.isWeak(q.lesson)) w += 1;
      var qs = store.state.quiz[q.lesson];
      if (qs && qs.misses && qs.misses[q.id]) w += 1;
      return { q: q, k: Math.pow(Math.random(), 1 / w) };     // Efraimidis–Spirakis weighted sampling key
    });
    pool.sort(function (a, b) { return b.k - a.k; });
    return pool.slice(0, n).map(function (x) { return x.q; });
  }

  function render(main) {
    main.innerHTML = '<div class="page"><h1>Review hub</h1><p role="status">Loading your cards and questions…</p></div>';
    loadAll().then(function (lessons) {
      if (location.hash.indexOf('#/review') !== 0) return;
      var cards = [], items = [];
      lessons.forEach(function (L) {
        var meta = C.lesson(L.id);
        (L.flashcards || []).forEach(function (f) { cards.push({ key: L.id + ':' + f.id, front: f.front, back: f.back, lessonTitle: L.id + ' ' + (meta ? meta.t : '') }); });
        (L.quiz || []).forEach(function (q) { var c = Object.assign({}, q); c.lesson = L.id; items.push(c); });
      });
      var due = cards.filter(function (c) { return LP.cards.isDueKey(c.key); });
      var weak = C.countable().filter(function (l) { return store.isWeak(l.id); });
      var doneIds = Object.keys(store.state.completed);

      main.innerHTML = '<div class="page"><h1>Review hub</h1>' +
        '<p>Mix of everything you have studied, from ' + lessons.length + ' written lesson' + (lessons.length === 1 ? '' : 's') + '.</p>' +
        '<section aria-labelledby="rv-cards"><h2 id="rv-cards">Flashcards</h2>' +
        '<p>' + due.length + ' of ' + cards.length + ' cards are due now.</p>' +
        '<div class="btn-row"><button type="button" class="btn primary" id="rvDue"' + (due.length ? '' : ' disabled') + '>Study due cards (' + due.length + ')</button>' +
        '<button type="button" class="btn" id="rvAll"' + (cards.length ? '' : ' disabled') + '>Study all cards</button></div><div id="rvDeck"></div></section>' +
        '<section aria-labelledby="rv-quiz"><h2 id="rv-quiz">Mixed review quiz</h2>' +
        '<p>Questions are drawn from every written lesson. Weak topics and questions you missed before come up more often.</p>' +
        '<fieldset style="border:0;padding:0;margin:0 0 .5em"><legend><strong>Questions</strong></legend>' +
        [10, 20].map(function (n, i) { return '<label style="display:inline-flex;gap:6px;align-items:center;min-height:44px;margin-right:16px"><input type="radio" name="rvN" value="' + n + '"' + (i === 0 ? ' checked' : '') + '> ' + n + '</label>'; }).join('') +
        '</fieldset><fieldset style="border:0;padding:0;margin:0 0 .5em"><legend><strong>From</strong></legend>' +
        '<label style="display:inline-flex;gap:6px;align-items:center;min-height:44px;margin-right:16px"><input type="radio" name="rvScope" value="all" checked> All written lessons</label>' +
        '<label style="display:inline-flex;gap:6px;align-items:center;min-height:44px"><input type="radio" name="rvScope" value="done"' + (doneIds.length ? '' : ' disabled') + '> Completed lessons only (' + doneIds.length + ')</label></fieldset>' +
        '<div class="btn-row"><button type="button" class="btn primary" id="rvQuiz"' + (items.length ? '' : ' disabled') + '>Start mixed quiz</button>' +
        '<button type="button" class="btn" id="rvTimed"' + (items.length ? '' : ' disabled') + '>Start timed (45 s per question)</button></div><div id="rvQuizHost"></div></section>' +
        '<section aria-labelledby="rv-weak"><h2 id="rv-weak">⚑ Weak topics</h2>' +
        (weak.length ? '<ul class="list-plain">' + weak.map(function (l) {
          var s = store.lastScore(l.id);
          return '<li><a href="#/lesson/' + esc(l.id) + '">' + esc(l.id) + ' ' + esc(l.t) + '</a>' + (s !== null ? ' · last quiz ' + Math.round(s * 100) + '%' : '') + '</li>';
        }).join('') + '</ul>' : '<p class="empty">No weak topics. Lessons appear here after a quiz score below 70% or repeated misses on a question.</p>') +
        '</section></div>';

      function startDeck(list) {
        var host = $('#rvDeck'); host.innerHTML = '<div class="fc-host"></div>';
        LP.cards.deck(host.firstChild, list);
        host.scrollIntoView({ block: 'start' });
        var card = host.querySelector('.fc-card'); if (card) card.focus({ preventScroll: true });
      }
      $('#rvDue').addEventListener('click', function () { startDeck(due); });
      $('#rvAll').addEventListener('click', function () { startDeck(cards); });

      function startQuiz(timed) {
        var n = +main.querySelector('input[name="rvN"]:checked').value;
        var scope = main.querySelector('input[name="rvScope"]:checked').value;
        var pool = scope === 'done' ? items.filter(function (q) { return store.isDone(q.lesson); }) : items;
        if (!pool.length) { ui.toast('No questions in that selection yet.'); return; }
        var host = $('#rvQuizHost'); host.innerHTML = '<div></div>';
        LP.quiz.run(host.firstChild, sample(pool, Math.min(n, pool.length)), { autostart: true, timed: timed, secondsPerItem: 45 });
        host.scrollIntoView({ block: 'start' });
      }
      $('#rvQuiz').addEventListener('click', function () { startQuiz(false); });
      $('#rvTimed').addEventListener('click', function () { startQuiz(true); });
    });
  }

  LP.review = { render: render };
})();
