/* ==========================================================================
   flashcards.js — flip cards with Leitner spaced repetition.
   Boxes 1..5 with review gaps of 0, 1, 3, 7, 14 days.
     Knew it      -> up one box (max 5), due after that box's gap
     Didn't know  -> box 1, due now
     Mark known   -> box 5, due in 14 days
   Order: due cards first, then lowest box, shuffled within each group.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var ui = LP.ui, esc = ui.esc;
  var store = LP.store;
  var GAP_DAYS = [0, 1, 3, 7, 14];
  var DAY = 86400000;

  function stateOf(key) { return store.getCard(key) || { box: 1, due: null }; }
  function isDue(st, now) { return !st.due || Date.parse(st.due) <= now; }

  function srOrder(cards) {
    var now = Date.now();
    var withMeta = cards.map(function (c) { var st = stateOf(c.key); return { c: c, st: st, due: isDue(st, now), r: Math.random() }; });
    withMeta.sort(function (a, b) {
      if (a.due !== b.due) return a.due ? -1 : 1;
      if (a.st.box !== b.st.box) return a.st.box - b.st.box;
      return a.r - b.r;
    });
    return withMeta.map(function (x) { return x.c; });
  }

  function schedule(key, box) {
    var due = new Date(Date.now() + GAP_DAYS[box - 1] * DAY).toISOString();
    store.setCard(key, box, due);
  }

  function dueLabel(st) {
    if (!st.due || Date.parse(st.due) <= Date.now()) return 'due now';
    var d = Math.ceil((Date.parse(st.due) - Date.now()) / DAY);
    return 'next review in ' + d + ' day' + (d === 1 ? '' : 's');
  }

  function deck(container, cards, opts) {
    opts = opts || {};
    var order = srOrder(cards), i = 0, flipped = false, knew = 0, missed = 0;

    function render() {
      if (!order.length) { container.innerHTML = '<p class="empty">No cards here.</p>'; return; }
      if (i >= order.length) return done();
      var c = order[i], st = stateOf(c.key);
      container.innerHTML =
        '<div class="fc-wrap">' +
        '<div class="fc-head"><span>Card ' + (i + 1) + ' of ' + order.length + (c.lessonTitle ? ' · ' + esc(c.lessonTitle) : '') + '</span>' +
        '<span class="fc-box">Box ' + st.box + ' · ' + dueLabel(st) + '</span></div>' +
        '<div class="fc-card' + (flipped ? ' flipped' : '') + '" tabindex="0" role="group" aria-roledescription="flashcard" aria-label="Flashcard ' + (i + 1) + ', ' + (flipped ? 'answer side' : 'question side') + '. Press Space to flip.">' +
        '<div class="fc-face fc-front"' + (flipped ? ' hidden' : '') + '><span class="fc-side">Question</span>' + c.front + '</div>' +
        '<div class="fc-face fc-back"' + (flipped ? '' : ' hidden') + '><span class="fc-side">Answer</span>' + c.back + '</div></div>' +
        '<p class="sr-only" aria-live="polite">' + (flipped ? 'Answer shown.' : '') + '</p>' +
        '<div class="btn-row fc-actions">' +
        '<button type="button" class="btn ' + (flipped ? '' : 'primary') + '" data-a="flip" aria-pressed="' + flipped + '">' + (flipped ? 'Show question' : 'Show answer') + '</button>' +
        (flipped ? '<button type="button" class="btn" data-a="miss">✗ Didn\'t know</button><button type="button" class="btn primary" data-a="knew">✓ Knew it</button>' : '') +
        '</div><div class="btn-row fc-secondary">' +
        '<button type="button" class="btn" data-a="prev"' + (i === 0 ? ' disabled' : '') + '>‹ Previous</button>' +
        '<button type="button" class="btn" data-a="skip">Skip ›</button>' +
        '<button type="button" class="btn" data-a="known">Mark as known</button>' +
        '<button type="button" class="btn" data-a="shuffle">Shuffle</button></div></div>';
      ui.enhanceCode(container);
    }

    function done() {
      container.innerHTML = '<div class="fc-wrap"><p><strong>Deck finished.</strong> ' + knew + ' known, ' + missed + ' to review again.</p>' +
        '<p class="empty">Cards you knew come back after 1–14 days depending on their box. Missed cards stay due now.</p>' +
        '<div class="btn-row"><button type="button" class="btn primary" data-a="again">Study again</button></div></div>';
    }

    function act(a) {
      var c = order[i];
      if (a === 'flip') { flipped = !flipped; render(); focusCard(); return; }
      if (a === 'knew') { var st = stateOf(c.key); schedule(c.key, Math.min(5, st.box + 1)); knew++; next(); return; }
      if (a === 'miss') { schedule(c.key, 1); missed++; next(); return; }
      if (a === 'known') { schedule(c.key, 5); knew++; ui.toast('Marked as known: back in 14 days.'); next(); return; }
      if (a === 'skip') { next(); return; }
      if (a === 'prev') { if (i > 0) { i--; flipped = false; render(); focusCard(); } return; }
      if (a === 'shuffle') {
        var rest = order.slice(i);
        for (var k = rest.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var t = rest[k]; rest[k] = rest[j]; rest[j] = t; }
        order = order.slice(0, i).concat(rest); flipped = false; render(); focusCard(); ui.toast('Remaining cards shuffled.'); return;
      }
      if (a === 'again') { order = srOrder(cards); i = 0; knew = 0; missed = 0; flipped = false; render(); focusCard(); }
    }
    function next() { i++; flipped = false; render(); focusCard(); }
    function focusCard() { var el = container.querySelector('.fc-card') || container.querySelector('button'); if (el) el.focus({ preventScroll: true }); }

    container.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]');
      if (b && container.contains(b)) { act(b.getAttribute('data-a')); return; }
      if (e.target.closest('.fc-card') && !e.target.closest('a')) act('flip');
    });
    container.addEventListener('keydown', function (e) {
      if (!e.target.classList || !e.target.classList.contains('fc-card')) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); act('flip'); }
      else if (flipped && e.key === '1') act('miss');
      else if (flipped && e.key === '2') act('knew');
    });
    render();
  }

  LP.cards = {
    deck: deck,
    srOrder: srOrder,
    isDueKey: function (key) { return isDue(stateOf(key), Date.now()); },
    mount: function (panel, L) {
      var cards = L.flashcards.map(function (f) { return { key: L.id + ':' + f.id, front: f.front, back: f.back }; });
      panel.innerHTML = '<p class="empty" style="margin-top:0">Tip: focus the card and press Space to flip; 1 = didn\'t know, 2 = knew it.</p><div class="fc-host"></div>';
      deck(panel.querySelector('.fc-host'), cards);
    }
  };
})();
