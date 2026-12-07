/* ==========================================================================
   sim-blockingqueue.js — W3 simulator: producers and consumers on a BlockingQueue.
   Two producers (P1 makes 1, 2, 3…; P2 makes 101, 102…) and two consumers step one call at a time.
     put / take   block when the queue is full / empty (thread state WAITING)
     offer / poll return false / null instead of blocking
   ArrayBlockingQueue(n) and LinkedBlockingQueue(n or unbounded): FIFO items; blocked putters and
     takers are released in the order they started waiting.
   SynchronousQueue: capacity 0, size() always 0. put waits for a take and vice versa; offer/poll
     succeed only if a partner is already waiting. Default (non-fair) mode matches the MOST RECENT
     waiter (a stack); SynchronousQueue(true) matches the oldest (FIFO).
   Every scenario was replayed step by step against the real classes on Temurin 25.0.5.1
   (2026-12-07); see tests/e2e/sim-blockingqueue.test.js.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var esc = LP.ui.esc;
  var MAXV = 2147483647, POISON = 'POISON';

  var PRESETS = {
    abq: { label: 'ArrayBlockingQueue(2): put, offer, take and poll', kind: 'abq', cap: 2,
      ops: ['P1 put', 'P1 put', 'P1 offer', 'P1 put', 'C1 take', 'C1 poll', 'C1 poll', 'C1 poll', 'C1 take', 'P2 put'] },
    sq: { label: 'SynchronousQueue: a hand-off with no storage', kind: 'sq', cap: 0, fair: false,
      ops: ['P1 offer', 'C1 poll', 'C1 take', 'P1 offer', 'P1 put', 'P2 put', 'C2 take', 'C1 take'] },
    sqfair: { label: 'SynchronousQueue(true): fair mode hands over in arrival order', kind: 'sq', cap: 0, fair: true,
      ops: ['P1 put', 'P2 put', 'C1 take', 'C2 take'] },
    pill: { label: 'Poison pills: one per consumer shuts both down cleanly', kind: 'abq', cap: 3,
      ops: ['P1 put', 'P1 put', 'P1 put', 'P1 pill', 'C1 take', 'C2 take', 'P1 pill', 'C1 take', 'C2 take', 'C1 take'] },
    waiters: { label: 'Two consumers wait on an empty queue: first come, first served', kind: 'abq', cap: 2,
      ops: ['C1 take', 'C2 take', 'P1 put', 'P2 put'] },
    producers: { label: 'Two producers wait on a full ArrayBlockingQueue(1)', kind: 'abq', cap: 1,
      ops: ['P1 put', 'P1 put', 'P2 put', 'C1 take', 'C1 take', 'C1 take'] },
    lbq: { label: 'LinkedBlockingQueue(): "unbounded" means capacity Integer.MAX_VALUE', kind: 'lbq', cap: MAXV,
      ops: ['P1 put', 'P1 put', 'P1 put', 'P1 offer', 'P2 put', 'C1 take'] }
  };

  function mount(slot) {
    var S, queue = [], qi = 0, presetKey = null;
    var uid = 'bq' + Math.floor(Math.random() * 1e6);

    function reset(kind, cap, fair) {
      S = { kind: kind, cap: kind === 'sq' ? 0 : cap, fair: !!fair, items: [], waitPut: [], waitTake: [], log: [],
        actors: { P1: { role: 'P', next: 1 }, P2: { role: 'P', next: 101 }, C1: { role: 'C' }, C2: { role: 'C' } } };
      Object.keys(S.actors).forEach(function (k) { var a = S.actors[k]; a.id = k; a.state = 'RUNNABLE'; a.op = null; a.last = '—'; });
    }
    function log(m) { S.log.unshift(m); if (S.log.length > 30) S.log.pop(); }
    function show(x) { return x === POISON ? 'POISON' : String(x); }
    function qn() { return S.kind === 'abq' ? 'ArrayBlockingQueue(' + S.cap + ')' : S.kind === 'lbq' ? 'LinkedBlockingQueue(' + (S.cap >= MAXV ? '' : S.cap) + ')' : 'SynchronousQueue(' + (S.fair ? 'true' : '') + ')'; }

    /* ---------------- model ---------------- */
    function receive(c, x, how) {                                // consumer c obtains item x
      c.state = x === POISON ? 'TERMINATED' : 'RUNNABLE'; c.op = null;
      c.last = (how || 'take') + '() = ' + show(x);
      if (x === POISON) log(c.id + ' received the poison pill and leaves its loop (thread ends).');
    }
    function finishPut(p, x) { p.state = 'RUNNABLE'; p.op = null; p.last = 'put(' + show(x) + ') returned'; }
    function pickWaiter(list) { return S.kind === 'sq' && !S.fair ? list.pop() : list.shift(); }

    function produce(p, mode) {                                  // mode: put | offer | pill
      var x = mode === 'pill' ? POISON : p.next;
      var call = (mode === 'offer' ? 'offer' : 'put') + '(' + show(x) + ')';
      if (S.waitTake.length) {                                   // a consumer is already waiting
        var c = S.actors[pickWaiter(S.waitTake)];
        if (mode !== 'pill') p.next++;
        receive(c, x, 'take');
        p.last = mode === 'offer' ? 'offer(' + show(x) + ') = true' : 'put(' + show(x) + ') returned';
        log(p.id + '.' + call + ': ' + c.id + ' was waiting in take(), so it gets ' + show(x) + ' at once' + (S.kind === 'sq' ? ' (direct hand-off; size stays 0)' : '') + '.' +
          (S.kind === 'sq' && S.waitTake.length ? ' Non-fair mode picks the most recent waiter.' : ''));
        return;
      }
      if (S.kind !== 'sq' && S.items.length < S.cap) {
        S.items.push(x); if (mode !== 'pill') p.next++;
        p.last = mode === 'offer' ? 'offer(' + show(x) + ') = true' : 'put(' + show(x) + ') returned';
        log(p.id + '.' + call + ': stored at the tail. size ' + S.items.length + (S.cap >= MAXV ? '' : ' of ' + S.cap) + '.');
        return;
      }
      if (mode === 'offer') {
        p.last = 'offer(' + show(x) + ') = false';
        log(p.id + '.' + call + ' returns false: ' + (S.kind === 'sq' ? 'no consumer is waiting, and a SynchronousQueue cannot hold anything.' : 'the queue is full. offer never blocks; the producer keeps item ' + show(x) + ' and decides what to do.'));
        return;
      }
      if (mode !== 'pill') p.next++;
      p.state = 'WAITING'; p.op = { call: 'put', item: x };
      S.waitPut.push(p.id);
      log(p.id + '.' + call + ' blocks: ' + (S.kind === 'sq' ? 'nobody is taking. In a SynchronousQueue every put waits for a matching take.' : 'the queue is full. Thread state WAITING until a consumer makes room.'));
    }
    function consume(c, mode) {                                  // mode: take | poll
      if (S.kind === 'sq') {
        if (S.waitPut.length) {
          var p = S.actors[pickWaiter(S.waitPut)], x = p.op.item;
          finishPut(p, x); receive(c, x, mode);
          log(c.id + '.' + mode + '() meets ' + p.id + ', who was blocked in put(' + show(x) + '): hand-off of ' + show(x) + '.' + (S.waitPut.length ? ' ' + (S.fair ? 'Fair mode matched the oldest waiter.' : 'Non-fair mode matched the most recent waiter.') : ''));
          return;
        }
      } else if (S.items.length) {
        var y = S.items.shift();
        receive(c, y, mode);
        var msg = c.id + '.' + mode + '() = ' + show(y) + ' from the head.';
        if (S.waitPut.length) {                                  // room appeared: the longest-waiting producer completes its put
          var p2 = S.actors[S.waitPut.shift()], z = p2.op.item;
          S.items.push(z); finishPut(p2, z);
          msg += ' That freed a slot, so ' + p2.id + '’s blocked put(' + show(z) + ') completes.';
        }
        log(msg);
        return;
      }
      if (mode === 'poll') { c.last = 'poll() = null'; log(c.id + '.poll() returns null: ' + (S.kind === 'sq' ? 'no producer is waiting to hand anything over.' : 'the queue is empty. poll never blocks.')); return; }
      c.state = 'WAITING'; c.op = { call: 'take' };
      S.waitTake.push(c.id);
      log(c.id + '.take() blocks: ' + (S.kind === 'sq' ? 'no producer is waiting.' : 'the queue is empty.') + ' Thread state WAITING.');
    }
    function apply(step) {
      var parts = step.split(' '), a = S.actors[parts[0]], op = parts[1];
      if (a.state === 'WAITING') return a.id + ' is blocked in ' + a.op.call + '(); a blocked thread cannot start another call.';
      if (a.state === 'TERMINATED') return a.id + ' has stopped (it took the poison pill).';
      if (a.role === 'P') produce(a, op); else consume(a, op);
      return '';
    }

    /* ---------------- view ---------------- */
    function chip(t) { return '<span class="hm-chip">' + esc(t) + '</span>'; }
    function itemsHtml() {
      if (S.kind === 'sq') return '<p class="hm-more">No slots: capacity 0, size() is always 0. Items pass straight from a producer to a consumer.</p>';
      var cells = S.items.slice(0, 10).map(function (x, i) { return '<li class="hm-cell" aria-label="Position ' + (i + 1) + ': ' + esc(show(x)) + '"><span class="hm-idx">' + (i === 0 ? 'head' : i + 1) + '</span>' + chip(show(x)) + '</li>'; });
      if (S.cap <= 10) for (var k = S.items.length; k < S.cap; k++) cells.push('<li class="hm-cell empty unused" aria-label="Slot ' + (k + 1) + ' free"><span class="hm-idx">' + (k + 1) + '</span><span class="hm-more">free</span></li>');
      if (S.items.length > 10) cells.push('<li class="hm-cell"><span class="hm-more">+' + (S.items.length - 10) + '</span></li>');
      if (!cells.length) return '<p class="empty">Empty.</p>';
      return '<ol class="hm-grid" aria-label="Queue contents, head first">' + cells.join('') + '</ol>';
    }
    function actorHtml(a) {
      var btns = a.role === 'P'
        ? '<button type="button" class="btn" data-bq="' + a.id + ' put">put</button><button type="button" class="btn" data-bq="' + a.id + ' offer">offer</button>' + (a.id === 'P1' ? '<button type="button" class="btn" data-bq="P1 pill">put(POISON)</button>' : '')
        : '<button type="button" class="btn" data-bq="' + a.id + ' take">take</button><button type="button" class="btn" data-bq="' + a.id + ' poll">poll</button>';
      var st = a.state === 'WAITING' ? 'WAITING in ' + a.op.call + '(' + (a.op.item !== undefined ? esc(show(a.op.item)) : '') + ')' : a.state;
      return '<section class="hm-panel bq-actor" aria-label="' + a.id + '"><h4>' + a.id + (a.role === 'P' ? ' producer' : ' consumer') + '</h4>' +
        '<p style="margin:0 0 6px"><strong' + (a.state === 'WAITING' ? ' class="hm-crash"' : '') + '>' + st + '</strong><br><span class="hm-more">last: ' + esc(a.last) + '</span>' +
        (a.role === 'P' ? '<br><span class="hm-more">next item: ' + a.next + '</span>' : '') + '</p>' +
        '<div class="hm-row">' + btns.replace(/<button /g, '<button ' + (a.state !== 'RUNNABLE' ? 'disabled style="opacity:.45;cursor:not-allowed" ' : '')) + '</div></section>';
    }
    function stepsHtml() {
      if (!queue.length) return '';
      var done = qi >= queue.length;
      return '<div class="hm-queue"><span>' + esc(PRESETS[presetKey].label) + ': ' + (done ? 'finished.' : 'step ' + (qi + 1) + ' of ' + queue.length + ', next: ' + esc(queue[qi].replace(' ', '.').replace('pill', 'put(POISON)')) + '()') + '</span>' +
        (done ? '' : '<button type="button" class="btn" data-bqx="step">Step ▸</button><button type="button" class="btn" data-bqx="runall">Run all ▸▸</button>') + '</div>';
    }
    function render() {
      slot.querySelector('.hm-queue-host').innerHTML = stepsHtml();
      slot.querySelector('.hm-status').innerHTML = '<span><code>' + esc(qn()) + '</code></span><span>size() ' + S.items.length + '</span><span>remainingCapacity() ' + (S.kind === 'sq' ? 0 : S.cap - S.items.length) + '</span>' +
        '<span>blocked producers ' + S.waitPut.length + '</span><span>blocked consumers ' + S.waitTake.length + '</span>';
      slot.querySelector('.bq-items').innerHTML = itemsHtml();
      slot.querySelector('.bq-actors').innerHTML = ['P1', 'P2', 'C1', 'C2'].map(function (k) { return actorHtml(S.actors[k]); }).join('');
      slot.querySelector('.hm-log').innerHTML = S.log.map(function (m, i) { return '<li' + (i === 0 ? ' class="latest"' : '') + '>' + esc(m) + '</li>'; }).join('');
      slot.querySelector('[name="' + uid + '-kind"]').value = S.kind;
      var cap = slot.querySelector('[name="' + uid + '-cap"]');
      cap.value = S.kind === 'sq' ? 0 : S.cap >= MAXV ? 'MAX' : S.cap; cap.disabled = S.kind === 'sq';
      slot.querySelector('[name="' + uid + '-fair"]').checked = S.fair;
      slot.querySelector('[name="' + uid + '-fair"]').disabled = S.kind !== 'sq';
    }

    slot.innerHTML =
      '<figure class="widget hm bq" aria-labelledby="' + uid + '-cap">' +
      '<figcaption id="' + uid + '-cap" class="widget-title">BlockingQueue producer–consumer simulator</figcaption>' +
      '<div class="widget-controls">' +
      '<div class="hm-row"><label for="' + uid + '-preset">Scenario</label><select id="' + uid + '-preset"><option value="">Choose a scenario…</option>' +
      Object.keys(PRESETS).map(function (k) { return '<option value="' + k + '">' + esc(PRESETS[k].label) + '</option>'; }).join('') +
      '</select><button type="button" class="btn" data-bqx="load">Load</button></div>' +
      '<form class="hm-row bq-form"><label>Queue <select name="' + uid + '-kind"><option value="abq">ArrayBlockingQueue</option><option value="lbq">LinkedBlockingQueue</option><option value="sq">SynchronousQueue</option></select></label>' +
      '<label>capacity <input name="' + uid + '-cap" autocomplete="off" style="width:6em"></label>' +
      '<label class="hm-check"><input type="checkbox" name="' + uid + '-fair"> fair</label>' +
      '<button type="submit" class="btn primary">New queue</button></form>' +
      '<p class="hm-error" role="alert"></p></div>' +
      '<div class="hm-queue-host"></div>' +
      '<div class="hm-status" aria-live="polite"></div>' +
      '<section class="hm-panel"><h4>Queue contents</h4><div class="bq-items"></div></section>' +
      '<div class="bq-actors" style="display:grid;gap:0 12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))"></div>' +
      '<section class="hm-panel"><h4>What just happened (newest first)</h4><ol class="hm-log" aria-live="polite" aria-relevant="additions"></ol></section>' +
      '</figure>';

    function err(m) { slot.querySelector('.hm-error').textContent = m || ''; }
    function focusLog() { var lg = slot.querySelector('.hm-log'); lg.setAttribute('tabindex', '-1'); lg.focus({ preventScroll: true }); }

    slot.querySelector('[name="' + uid + '-kind"]').addEventListener('change', function (e) {
      var cap = slot.querySelector('[name="' + uid + '-cap"]'), v = e.target.value;
      cap.disabled = v === 'sq'; cap.value = v === 'sq' ? 0 : v === 'lbq' ? 'MAX' : 2;
      slot.querySelector('[name="' + uid + '-fair"]').disabled = v !== 'sq';
    });
    slot.querySelector('.bq-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var kind = slot.querySelector('[name="' + uid + '-kind"]').value, raw = String(slot.querySelector('[name="' + uid + '-cap"]').value).trim();
      var cap = kind === 'sq' ? 0 : /^max$/i.test(raw) && kind === 'lbq' ? MAXV : /^\d{1,4}$/.test(raw) ? +raw : NaN;
      if (kind !== 'sq' && !(cap >= 1)) { err(kind === 'abq' ? 'ArrayBlockingQueue needs a capacity from 1 to 9999.' : 'Enter a capacity from 1 to 9999, or MAX.'); return; }
      err(''); queue = []; reset(kind, cap, slot.querySelector('[name="' + uid + '-fair"]').checked);
      log('New ' + qn() + '. Use the buttons under each thread.'); render();
    });
    slot.addEventListener('click', function (e) {
      var b = e.target.closest('[data-bq],[data-bqx]');
      if (!b || b.disabled) return;
      err('');
      var step = b.getAttribute('data-bq');
      if (step) { queue = []; var m = apply(step); if (m) err(m); render(); var again = slot.querySelector('[data-bq="' + step + '"]'); if (again && !again.disabled) again.focus(); else focusLog(); return; }
      var a = b.getAttribute('data-bqx');
      if (a === 'load') {
        var key = slot.querySelector('#' + uid + '-preset').value;
        if (!key) { err('Choose a scenario first.'); return; }
        var p = PRESETS[key]; presetKey = key; reset(p.kind, p.cap, p.fair); queue = p.ops.slice(); qi = 0;
        log('Loaded ' + qn() + '. Step through the calls, or Run all.'); render();
        var st = slot.querySelector('[data-bqx="step"]'); if (st) st.focus();
      }
      if (a === 'step' && qi < queue.length) {
        apply(queue[qi]); qi++; render();
        var nx = slot.querySelector('[data-bqx="step"]'); if (nx) nx.focus(); else focusLog();
      }
      if (a === 'runall') { while (qi < queue.length) { apply(queue[qi]); qi++; } render(); focusLog(); }
    });

    reset('abq', 2, false);
    log('A new ArrayBlockingQueue(2). Press a button under a thread, or load a scenario.');
    render();

    /* test hook (used by the automated browser checks only) */
    slot.bqState = function () { return S; };
  }

  LP.widgets = LP.widgets || {};
  LP.widgets['sim-blockingqueue'] = { mount: mount };
})();
