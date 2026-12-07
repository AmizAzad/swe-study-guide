/* ==========================================================================
   sim-threadpool.js — W3 simulator: java.util.concurrent.ThreadPoolExecutor.
   Models ThreadPoolExecutor.execute() as written in the JDK 25 source:
     1. fewer than corePoolSize workers → start a new worker with the task (even if others are idle)
     2. else, if RUNNING and workQueue.offer(task) succeeds → queued
          (if the pool has 0 workers after queuing, start one with no first task)
     3. else try to start a worker up to maximumPoolSize; if that fails → reject(task)
   Queues: ArrayBlockingQueue(n) (FIFO, idle workers take in arrival order),
           LinkedBlockingQueue() (unbounded), SynchronousQueue (capacity 0: offer succeeds only
           when an idle worker is already waiting; non-fair mode hands to the most recent waiter).
   Rejection: Abort (RejectedExecutionException), CallerRuns (submitting thread runs it, unless shut down),
           Discard (silently dropped), DiscardOldest (poll the queue head, then execute() again;
           with a SynchronousQueue that recursion never ends → StackOverflowError, checked on JDK 25).
   Time is simulated in whole seconds ("ticks"). Workers above corePoolSize (or all of them with
   allowCoreThreadTimeOut) exit after keepAlive idle seconds. shutdown() lets queued tasks run;
   shutdownNow() returns the queued tasks and interrupts running ones.
   Outcomes checked against real ThreadPoolExecutor runs on Temurin 25.0.5.1 (2026-12-07);
   see tests/e2e/sim-threadpool.test.js.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var esc = LP.ui.esc;
  var MAXV = 2147483647;

  function cfg(core, max, q, cap, keep, policy, dur, extra) {
    var c = { core: core, max: max, q: q, cap: cap, keep: keep, policy: policy, dur: dur, coreTimeout: false, interruptible: true };
    if (extra) Object.keys(extra).forEach(function (k) { c[k] = extra[k]; });
    return c;
  }
  function times(n, op) { var a = []; for (var i = 0; i < n; i++) a.push(op); return a; }

  var PRESETS = {
    bounded: { label: 'core 2, max 4, ArrayBlockingQueue(2), Abort: submit 8 long tasks', cfg: cfg(2, 4, 'abq', 2, 3, 'abort', 5),
      ops: times(8, ['submit']).concat(times(10, ['tick'])) },
    unbounded: { label: 'Same, but an unbounded LinkedBlockingQueue: max is never used', cfg: cfg(2, 4, 'lbq', MAXV, 3, 'abort', 5),
      ops: times(8, ['submit']) },
    handoff: { label: 'core 2, max 4, SynchronousQueue: no queue at all, so threads 3 and 4 start at once', cfg: cfg(2, 4, 'sq', 0, 3, 'abort', 5),
      ops: times(6, ['submit']) },
    cached: { label: 'newCachedThreadPool() shape: core 0, max MAX_VALUE, SynchronousQueue, keepAlive 60 s', cfg: cfg(0, MAXV, 'sq', 0, 60, 'abort', 10),
      ops: [['submit', 2], ['submit', 10], ['submit', 10], ['tick'], ['tick'], ['submit', 10]].concat([['ticks', 70]]) },
    callerRuns: { label: 'CallerRuns: the 7th task runs on the submitting thread (back-pressure)', cfg: cfg(2, 4, 'abq', 2, 3, 'caller', 5),
      ops: times(8, ['submit']) },
    discard: { label: 'Discard: tasks 7 and 8 vanish without an error', cfg: cfg(2, 4, 'abq', 2, 3, 'discard', 5),
      ops: times(8, ['submit']) },
    discardOldest: { label: 'DiscardOldest: tasks 3 and 4 are thrown away to make room', cfg: cfg(2, 4, 'abq', 2, 3, 'discardOldest', 5),
      ops: times(8, ['submit']) },
    coreZero: { label: 'core 0 with a bounded queue: one worker, then the queue fills first', cfg: cfg(0, 4, 'abq', 2, 3, 'abort', 5),
      ops: times(8, ['submit']) },
    shutdown: { label: 'shutdown(): queued tasks still run, new ones are rejected', cfg: cfg(2, 4, 'abq', 2, 3, 'abort', 5),
      ops: times(6, ['submit']).concat([['shutdown'], ['submit']]).concat(times(10, ['tick'])) },
    shutdownNow: { label: 'shutdownNow(): queued tasks are returned, running ones interrupted', cfg: cfg(2, 4, 'abq', 2, 3, 'abort', 5),
      ops: times(6, ['submit']).concat([['shutdownNow']]) },
    interview: { label: 'Interview: core 10, max 100, ArrayBlockingQueue(300), 411 tasks arrive at once', cfg: cfg(10, 100, 'abq', 300, 60, 'abort', 30),
      ops: [['submitN', 411]] }
  };

  function mount(slot) {
    var S, C;                                         // state, config
    var queue = [], qi = 0, presetKey = null;
    var uid = 'tp' + Math.floor(Math.random() * 1e6);

    function reset(c) {
      C = c;
      S = { state: 'RUNNING', t: 0, workers: [], wseq: 0, queue: [], nextTask: 1, completed: 0, largest: 0,
        rejected: [], discarded: [], callerRan: [], returned: [], interrupted: [], caller: null, error: null, log: [] };
    }
    function log(m) { S.log.unshift('[t=' + S.t + 's] ' + m); if (S.log.length > 40) S.log.pop(); }
    function qname() { return C.q === 'abq' ? 'ArrayBlockingQueue(' + C.cap + ')' : C.q === 'lbq' ? 'LinkedBlockingQueue (capacity ' + (C.cap >= MAXV ? 'Integer.MAX_VALUE' : C.cap) + ')' : 'SynchronousQueue'; }
    function fmtMax(n) { return n >= MAXV ? 'MAX_VALUE' : String(n); }

    /* ---------------- model ---------------- */
    function idleWorkers() { return S.workers.filter(function (w) { return !w.task; }); }
    function addWorker(task) {
      var w = { id: ++S.wseq, name: 'worker-' + (S.wseq), task: null, left: 0, idleSince: S.t, ran: [] };
      S.workers.push(w);
      if (S.workers.length > S.largest) S.largest = S.workers.length;
      if (task) start(w, task);
      return w;
    }
    function start(w, task) { w.task = task; w.left = task.dur; w.ran.push(task.name); }
    function offer(task) {
      if (C.q === 'sq') {
        var idle = idleWorkers();
        if (!idle.length) return false;
        idle.sort(function (a, b) { return b.idleSince - a.idleSince || b.id - a.id; });   // non-fair SynchronousQueue: most recent waiter
        start(idle[0], task);
        log('SynchronousQueue.offer(' + task.name + ') succeeded only because ' + idle[0].name + ' was idle and waiting: direct hand-off.');
        return true;
      }
      if (S.queue.length >= C.cap) return false;
      S.queue.push(task);
      return true;
    }
    function feedIdle() {                                  // idle workers blocked in take()/poll() grab queued tasks, longest-waiting first
      var idle = idleWorkers().sort(function (a, b) { return a.idleSince - b.idleSince || a.id - b.id; });
      while (idle.length && S.queue.length) { var w = idle.shift(), t = S.queue.shift(); start(w, t); log(w.name + ' was idle, so it takes ' + t.name + ' from the queue at once.'); }
    }
    function execute(task, depth) {
      depth = depth || 0;
      if (S.state === 'RUNNING' && S.workers.length < C.core) {
        var w = addWorker(task);
        log('execute(' + task.name + '): ' + (S.workers.length - 1) + ' worker(s) < corePoolSize ' + C.core + ', so a new thread ' + w.name + ' starts and runs it' + (idleWorkers().length ? ' (even though another worker is idle).' : '.'));
        return;
      }
      if (S.state === 'RUNNING' && offer(task)) {
        if (C.q !== 'sq') {
          log('execute(' + task.name + '): at or above core, so the task goes into the queue (' + S.queue.length + (C.q === 'abq' ? '/' + C.cap : '') + ').');
          if (S.workers.length === 0) { var z = addWorker(null); log('The pool had 0 workers after queuing, so ' + z.name + ' starts with no first task and takes from the queue.'); }
          feedIdle();
        }
        return;
      }
      if (S.state === 'RUNNING' && S.workers.length < C.max) {
        var w2 = addWorker(task);
        log('execute(' + task.name + '): ' + (C.q === 'sq' ? 'no idle worker is waiting, so the SynchronousQueue refuses it' : 'the queue is full') + '; ' + (S.workers.length - 1) + ' < maximumPoolSize ' + fmtMax(C.max) + ', so a new thread ' + w2.name + ' runs it.');
        return;
      }
      reject(task, depth);
    }
    function reject(task, depth) {
      var why = S.state !== 'RUNNING' ? 'the pool is shut down' : 'the queue is full and the pool is at maximumPoolSize ' + fmtMax(C.max);
      if (C.policy === 'abort') { S.rejected.push(task.name); log('execute(' + task.name + ') → RejectedExecutionException (' + why + '; AbortPolicy).'); return; }
      if (C.policy === 'discard') { S.discarded.push(task.name); log(task.name + ' silently discarded (' + why + '; DiscardPolicy). The caller gets no error.'); return; }
      if (C.policy === 'caller') {
        if (S.state !== 'RUNNING') { S.discarded.push(task.name); log(task.name + ' silently discarded: CallerRunsPolicy does nothing once the pool is shut down.'); return; }
        S.callerRan.push(task.name); S.caller = { name: task.name, left: task.dur };
        log(why.charAt(0).toUpperCase() + why.slice(1) + ', so CallerRunsPolicy runs ' + task.name + ' on the submitting thread (main). execute() does not return for ' + task.dur + ' s: the caller cannot submit anything else meanwhile.');
        for (var i = 0; i < task.dur; i++) tick(true);
        log('main finished ' + task.name + '; execute() returns and the caller may submit again.');
        S.caller = null;
        return;
      }
      if (C.policy === 'discardOldest') {
        if (S.state !== 'RUNNING') { S.discarded.push(task.name); log(task.name + ' silently discarded: DiscardOldestPolicy does nothing once the pool is shut down.'); return; }
        var old = S.queue.shift();
        if (!old) { S.error = 'StackOverflowError'; S.discarded.push(task.name); log('DiscardOldestPolicy polls an empty ' + (C.q === 'sq' ? 'SynchronousQueue' : 'queue') + ' (nothing to drop) and calls execute(' + task.name + ') again, which is rejected again… The recursion never ends: StackOverflowError is thrown to the caller.'); return; }
        S.discarded.push(old.name);
        log('DiscardOldestPolicy drops the queue head ' + old.name + ' (it will never run) and retries execute(' + task.name + ').');
        execute(task, depth + 1);
      }
    }
    function tick(fromCaller) {
      S.t++;
      var before = S.log.length ? S.log[0] : null;
      if (S.caller) S.caller.left--;
      var done = [];
      S.workers.forEach(function (w) { if (w.task) { w.left--; if (w.left <= 0) done.push(w); } });
      done.forEach(function (w) {
        S.completed++; var fin = w.task.name; w.task = null; w.idleSince = S.t;
        if (S.queue.length) { var t = S.queue.shift(); start(w, t); log(w.name + ' finished ' + fin + ' and takes ' + t.name + ' from the queue head.'); }
        else if (S.state !== 'RUNNING') { removeWorker(w); log(w.name + ' finished ' + fin + '; the pool is shut down and the queue is empty, so the thread exits.'); }
        else log(w.name + ' finished ' + fin + ' and waits for work' + (C.q === 'sq' ? ' (blocked in SynchronousQueue.poll)' : '') + '.');
      });
      if (S.state === 'RUNNING') {
        var idle = idleWorkers().sort(function (a, b) { return a.idleSince - b.idleSince || a.id - b.id; });
        idle.forEach(function (w) {
          if (S.t - w.idleSince >= C.keep && (S.workers.length > C.core || C.coreTimeout) && C.keep > 0) {
            removeWorker(w);
            log(w.name + ' was idle for keepAlive = ' + C.keep + ' s and ' + (C.coreTimeout ? 'allowCoreThreadTimeOut is on' : 'the pool is above corePoolSize') + ', so it exits. Pool size ' + S.workers.length + '.');
          }
        });
      }
      checkTerminated();
      if (!fromCaller && (S.log.length ? S.log[0] : null) === before) log('One second passes; every busy worker is still running.');
    }
    function removeWorker(w) { S.workers = S.workers.filter(function (x) { return x !== w; }); }
    function checkTerminated() {
      if ((S.state === 'SHUTDOWN' && !S.queue.length && !S.workers.length) || (S.state === 'STOP' && !S.workers.length)) {
        S.state = 'TERMINATED'; log('No workers left and nothing queued: the pool is TERMINATED (awaitTermination would now return true).');
      }
    }
    function submit(dur) {
      var task = { name: 'T' + (S.nextTask++), dur: dur || C.dur };
      execute(task, 0);
    }
    function shutdown() {
      if (S.state !== 'RUNNING') { log('shutdown(): already shut down; no effect.'); return; }
      S.state = 'SHUTDOWN';
      var idle = idleWorkers();
      log('shutdown(): no new tasks accepted. ' + S.queue.length + ' queued task(s) will still run. Running tasks are not interrupted.' + (idle.length && !S.queue.length ? ' ' + idle.length + ' idle worker(s) exit.' : ''));
      if (!S.queue.length) idle.forEach(removeWorker);
      checkTerminated();
    }
    function shutdownNow() {
      if (S.state === 'TERMINATED' || S.state === 'STOP') { log('shutdownNow(): already stopped.'); return; }
      S.state = 'STOP';
      S.returned = S.queue.map(function (t) { return t.name; }); S.queue = [];
      log('shutdownNow(): returns the ' + S.returned.length + ' task(s) that never started [' + S.returned.join(', ') + '] and interrupts every worker.');
      S.workers.slice().forEach(function (w) {
        if (!w.task) { removeWorker(w); return; }
        if (C.interruptible) { S.interrupted.push(w.task.name); S.completed++; log(w.task.name + ' was blocked in an interruptible call, so it gets InterruptedException and ends; ' + w.name + ' exits.'); removeWorker(w); }
        else log(w.task.name + ' ignores interrupts (CPU-bound loop), so it keeps running on ' + w.name + ' until it finishes. shutdownNow() does not wait.');
      });
      checkTerminated();
    }

    function apply(op) {
      if (S.error) { log('The caller already got ' + S.error + '. Press Reset to start over.'); return; }
      if (op[0] === 'submit') submit(op[1]);
      else if (op[0] === 'submitN') { for (var i = 0; i < op[1]; i++) submit(); summarizeBulk(op[1]); }
      else if (op[0] === 'tick') tick();
      else if (op[0] === 'ticks') { for (var k = 0; k < op[1]; k++) tick(); }
      else if (op[0] === 'shutdown') shutdown();
      else if (op[0] === 'shutdownNow') shutdownNow();
    }
    function summarizeBulk(n) {
      var first = S.rejected[0] || S.discarded[0] || S.callerRan[0];
      log('Summary for ' + n + ' submissions: ' + S.workers.length + ' threads busy, ' + S.queue.length + ' queued, ' + (S.rejected.length + S.discarded.length + S.callerRan.length) + ' rejected' + (first ? ' (first: ' + first + ')' : '') + '.');
    }

    /* ---------------- view ---------------- */
    function chip(t, extra) { return '<span class="hm-chip"' + (extra ? ' title="' + esc(extra) + '"' : '') + '>' + esc(t) + '</span>'; }
    function listChips(arr, limit) {
      if (!arr.length) return '<span class="hm-more">none</span>';
      return arr.slice(0, limit).map(function (x) { return chip(x); }).join('') + (arr.length > limit ? '<span class="hm-more">+' + (arr.length - limit) + ' more</span>' : '');
    }
    function workersHtml() {
      if (!S.workers.length) return '<p class="empty">No worker threads. ThreadPoolExecutor starts threads lazily, on demand.</p>';
      var shown = S.workers.slice(0, 16);
      return '<ol class="hm-grid tp-grid" aria-label="Worker threads">' + shown.map(function (w) {
        var core = S.workers.indexOf(w) < C.core;
        var label = w.name + ': ' + (w.task ? 'running ' + w.task.name + ', ' + w.left + ' s left' : 'idle for ' + (S.t - w.idleSince) + ' s');
        return '<li class="hm-cell' + (w.task ? ' hot' : ' empty') + '" aria-label="' + esc(label) + '">' +
          '<span class="hm-idx">' + esc(w.name) + '</span>' +
          (w.task ? '<span class="hm-keys">' + chip(w.task.name) + '</span><span>' + w.left + ' s left</span>' : '<span>idle ' + (S.t - w.idleSince) + ' s</span>') + '</li>';
      }).join('') + (S.workers.length > 16 ? '<li class="hm-cell empty"><span class="hm-more">+' + (S.workers.length - 16) + ' more busy threads</span></li>' : '') + '</ol>';
    }
    function queueHtml() {
      if (C.q === 'sq') return '<p class="hm-more">SynchronousQueue has no capacity, not even one slot. A task is handed straight to an idle worker or refused.</p>';
      var cells = S.queue.slice(0, 12).map(function (t, i) { return '<li class="hm-cell" aria-label="Queue position ' + (i + 1) + ': ' + esc(t.name) + '"><span class="hm-idx">' + (i === 0 ? 'head' : i + 1) + '</span>' + chip(t.name) + '</li>'; });
      if (C.q === 'abq' && C.cap <= 12) for (var k = S.queue.length; k < C.cap; k++) cells.push('<li class="hm-cell empty unused" aria-label="Queue slot ' + (k + 1) + ' free"><span class="hm-idx">' + (k + 1) + '</span><span class="hm-more">free</span></li>');
      if (S.queue.length > 12) cells.push('<li class="hm-cell"><span class="hm-more">+' + (S.queue.length - 12) + ' more</span></li>');
      if (!cells.length) return '<p class="empty">Empty. Capacity ' + (C.cap >= MAXV ? 'Integer.MAX_VALUE' : C.cap) + '.</p>';
      return '<ol class="hm-grid" aria-label="Work queue, head first">' + cells.join('') + '</ol>';
    }
    function statusHtml() {
      return '<span>state <strong>' + S.state + '</strong></span><span>t = ' + S.t + ' s</span><span>pool size ' + S.workers.length + '</span>' +
        '<span>active ' + S.workers.filter(function (w) { return w.task; }).length + '</span><span>queued ' + S.queue.length + '</span>' +
        '<span>largest ' + S.largest + '</span><span>completed ' + S.completed + '</span>' + (S.error ? '<span class="hm-crash">' + S.error + '</span>' : '');
    }
    function outcomesHtml() {
      return '<dl class="hm-pipe">' +
        '<dt>caller (main)</dt><dd>' + (S.caller ? 'running ' + esc(S.caller.name) : S.callerRan.length ? 'ran ' + listChips(S.callerRan, 8) : 'submitting') + '</dd>' +
        '<dt>rejected (exception)</dt><dd>' + listChips(S.rejected, 8) + '</dd>' +
        '<dt>discarded silently</dt><dd>' + listChips(S.discarded, 8) + '</dd>' +
        '<dt>returned by shutdownNow()</dt><dd>' + listChips(S.returned, 8) + '</dd>' +
        '<dt>interrupted</dt><dd>' + listChips(S.interrupted, 8) + '</dd></dl>';
    }
    function cfgText() {
      return 'new ThreadPoolExecutor(' + C.core + ', ' + (C.max >= MAXV ? 'Integer.MAX_VALUE' : C.max) + ', ' + C.keep + ', SECONDS, new ' +
        (C.q === 'abq' ? 'ArrayBlockingQueue&lt;&gt;(' + C.cap + ')' : C.q === 'lbq' ? 'LinkedBlockingQueue&lt;&gt;(' + (C.cap >= MAXV ? '' : C.cap) + ')' : 'SynchronousQueue&lt;&gt;()') +
        ', new ' + { abort: 'AbortPolicy', caller: 'CallerRunsPolicy', discard: 'DiscardPolicy', discardOldest: 'DiscardOldestPolicy' }[C.policy] + '())' +
        (C.coreTimeout ? ';  allowCoreThreadTimeOut(true)' : '');
    }
    function stepsHtml() {
      if (!queue.length) return '';
      var done = qi >= queue.length, nx = queue[qi];
      var opText = nx ? (nx[0] === 'submitN' ? 'submit ' + nx[1] + ' tasks' : nx[0] === 'ticks' ? 'advance ' + nx[1] + ' s' : nx[0] === 'tick' ? 'advance 1 s' : nx[0] === 'submit' ? 'submit T' + S.nextTask : nx[0] + '()') : '';
      return '<div class="hm-queue"><span>' + esc(PRESETS[presetKey].label) + ': ' + (done ? 'finished.' : 'step ' + (qi + 1) + ' of ' + queue.length + ', next: ' + esc(opText)) + '</span>' +
        (done ? '' : '<button type="button" class="btn" data-tp="step">Step ▸</button><button type="button" class="btn" data-tp="runall">Run all ▸▸</button>') + '</div>';
    }
    function render() {
      slot.querySelector('.tp-cfgline').innerHTML = '<code>' + cfgText() + '</code>';
      slot.querySelector('.hm-queue-host').innerHTML = stepsHtml();
      slot.querySelector('.hm-status').innerHTML = statusHtml();
      slot.querySelector('.tp-workers').innerHTML = workersHtml();
      slot.querySelector('.tp-queue').innerHTML = queueHtml();
      slot.querySelector('.tp-queue-title').textContent = 'Work queue: ' + qname().replace(/&lt;|&gt;/g, '');
      slot.querySelector('.tp-out').innerHTML = outcomesHtml();
      slot.querySelector('.hm-log').innerHTML = S.log.map(function (m, i) { return '<li' + (i === 0 ? ' class="latest"' : '') + '>' + esc(m) + '</li>'; }).join('');
      var stopped = S.state !== 'RUNNING';
      ['shutdown', 'shutdownNow'].forEach(function (a) { var b = slot.querySelector('[data-tp="' + a + '"]'); b.disabled = a === 'shutdown' ? stopped : (S.state === 'STOP' || S.state === 'TERMINATED'); });
      writeForm();
    }
    function f(name) { return slot.querySelector('[name="' + uid + '-' + name + '"]'); }
    function writeForm() {
      f('core').value = C.core; f('max').value = C.max >= MAXV ? 'MAX' : C.max; f('q').value = C.q; f('cap').value = C.q === 'abq' ? C.cap : C.q === 'lbq' ? (C.cap >= MAXV ? 'MAX' : C.cap) : 0;
      f('cap').disabled = C.q === 'sq'; f('keep').value = C.keep; f('policy').value = C.policy; f('dur').value = C.dur;
      f('coreTimeout').checked = C.coreTimeout; f('interruptible').checked = C.interruptible;
    }
    function readForm() {
      function num(name, allowMax) { var v = String(f(name).value).trim(); if (allowMax && /^max$/i.test(v)) return MAXV; if (!/^\d{1,10}$/.test(v)) return NaN; return Math.min(+v, MAXV); }
      var c = { core: num('core'), max: num('max', true), q: f('q').value, cap: f('q').value === 'sq' ? 0 : num('cap', true), keep: num('keep'), policy: f('policy').value, dur: num('dur'),
        coreTimeout: f('coreTimeout').checked, interruptible: f('interruptible').checked };
      if ([c.core, c.max, c.cap, c.keep, c.dur].some(isNaN)) return 'Enter whole numbers (or MAX for maximum pool size and LinkedBlockingQueue capacity).';
      if (c.max <= 0 || c.max < c.core) return 'IllegalArgumentException: the constructor needs maximumPoolSize > 0 and maximumPoolSize ≥ corePoolSize.';
      if (c.q === 'abq' && (c.cap < 1 || c.cap >= MAXV)) return 'IllegalArgumentException: ArrayBlockingQueue needs a capacity between 1 and a fixed size (it allocates an array).';
      if (c.q === 'lbq' && c.cap < 1) return 'IllegalArgumentException: LinkedBlockingQueue capacity must be at least 1.';
      if (c.coreTimeout && c.keep === 0) return 'IllegalArgumentException: allowCoreThreadTimeOut(true) needs a keep-alive time above zero.';
      if (c.dur < 1 || c.dur > 99) return 'Task duration must be between 1 and 99 simulated seconds.';
      if (c.core > 200 || (c.max < MAXV && c.max > 500)) return 'Keep the simulated pool small: corePoolSize ≤ 200 and maximumPoolSize ≤ 500 (or MAX).';
      return c;
    }

    slot.innerHTML =
      '<figure class="widget hm tp" aria-labelledby="' + uid + '-cap">' +
      '<figcaption id="' + uid + '-cap" class="widget-title">ThreadPoolExecutor simulator</figcaption>' +
      '<div class="widget-controls">' +
      '<div class="hm-row"><label for="' + uid + '-preset">Scenario</label><select id="' + uid + '-preset"><option value="">Choose a scenario…</option>' +
      Object.keys(PRESETS).map(function (k) { return '<option value="' + k + '">' + esc(PRESETS[k].label) + '</option>'; }).join('') +
      '</select><button type="button" class="btn" data-tp="load">Load</button></div>' +
      '<details class="tp-config"><summary style="min-height:44px;display:flex;align-items:center;cursor:pointer">⚙ Configure the pool yourself ▾</summary>' +
      '<form class="hm-row tp-form" style="margin-top:8px">' +
      '<label>corePoolSize <input name="' + uid + '-core" inputmode="numeric" autocomplete="off" style="width:5em"></label>' +
      '<label>maximumPoolSize <input name="' + uid + '-max" autocomplete="off" style="width:7em"></label>' +
      '<label>Queue <select name="' + uid + '-q"><option value="abq">ArrayBlockingQueue(n)</option><option value="lbq">LinkedBlockingQueue</option><option value="sq">SynchronousQueue</option></select></label>' +
      '<label>capacity <input name="' + uid + '-cap" autocomplete="off" style="width:7em"></label>' +
      '<label>keepAlive (s) <input name="' + uid + '-keep" inputmode="numeric" autocomplete="off" style="width:5em"></label>' +
      '<label>Rejection <select name="' + uid + '-policy"><option value="abort">AbortPolicy</option><option value="caller">CallerRunsPolicy</option><option value="discard">DiscardPolicy</option><option value="discardOldest">DiscardOldestPolicy</option></select></label>' +
      '<label>task length (s) <input name="' + uid + '-dur" inputmode="numeric" autocomplete="off" style="width:5em"></label>' +
      '<label class="hm-check"><input type="checkbox" name="' + uid + '-coreTimeout"> allowCoreThreadTimeOut</label>' +
      '<label class="hm-check"><input type="checkbox" name="' + uid + '-interruptible"> tasks respond to interrupt</label>' +
      '<button type="submit" class="btn primary">Apply (new pool)</button></form></details>' +
      '<p class="tp-cfgline" style="margin:0;font-size:.85em;overflow-wrap:anywhere"></p>' +
      '<div class="hm-row"><button type="button" class="btn primary" data-tp="submit">Submit task</button>' +
      '<button type="button" class="btn" data-tp="tick">Advance 1 s</button>' +
      '<button type="button" class="btn" data-tp="shutdown">shutdown()</button><button type="button" class="btn" data-tp="shutdownNow">shutdownNow()</button>' +
      '<button type="button" class="btn" data-tp="reset">Reset</button></div>' +
      '<p class="hm-error" role="alert"></p></div>' +
      '<div class="hm-queue-host"></div>' +
      '<div class="hm-status" aria-live="polite"></div>' +
      '<div class="hm-panels"><section class="hm-panel"><h4>Worker threads</h4><div class="tp-workers"></div></section>' +
      '<section class="hm-panel"><h4 class="tp-queue-title">Work queue</h4><div class="tp-queue"></div></section></div>' +
      '<section class="hm-panel"><h4>Outcomes</h4><div class="tp-out"></div></section>' +
      '<section class="hm-panel"><h4>What just happened (newest first)</h4><ol class="hm-log" aria-live="polite" aria-relevant="additions"></ol></section>' +
      '</figure>';

    function err(m) { slot.querySelector('.hm-error').textContent = m || ''; }
    function focusLog() { var lg = slot.querySelector('.hm-log'); lg.setAttribute('tabindex', '-1'); lg.focus({ preventScroll: true }); }

    slot.querySelector('.tp-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var c = readForm();
      if (typeof c === 'string') { err(c); return; }
      err(''); queue = []; reset(c); log('New pool: ' + cfgText().replace(/&lt;|&gt;/g, '') + '. No threads yet: they start on demand.'); render();
    });
    slot.querySelector('[name="' + uid + '-q"]').addEventListener('change', function (e) {
      var cap = f('cap');
      cap.disabled = e.target.value === 'sq';
      if (e.target.value === 'sq') cap.value = 0; else if (e.target.value === 'lbq') cap.value = 'MAX'; else if (!/^\d+$/.test(cap.value) || cap.value === '0') cap.value = 2;
    });
    slot.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tp]');
      if (!b || b.disabled) return;
      var a = b.getAttribute('data-tp');
      err('');
      if (a === 'submit') { queue = []; apply(['submit']); render(); }
      if (a === 'tick') { queue = []; apply(['tick']); render(); }
      if (a === 'shutdown') { queue = []; apply(['shutdown']); render(); }
      if (a === 'shutdownNow') { queue = []; apply(['shutdownNow']); render(); }
      if (a === 'reset') { queue = []; reset(C); log('Pool reset with the same configuration.'); render(); }
      if (a === 'load') {
        var key = slot.querySelector('#' + uid + '-preset').value;
        if (!key) { err('Choose a scenario first.'); return; }
        var p = PRESETS[key]; presetKey = key;
        reset(JSON.parse(JSON.stringify(p.cfg))); queue = p.ops.slice(); qi = 0;
        log('Loaded: ' + cfgText().replace(/&lt;|&gt;/g, '') + '. Use Step for one action at a time, or Run all.');
        render();
        var st = slot.querySelector('[data-tp="step"]'); if (st) st.focus();
      }
      if (a === 'step' && qi < queue.length) {
        apply(queue[qi]); qi++; render();
        var nx = slot.querySelector('[data-tp="step"]'); if (nx) nx.focus(); else focusLog();
      }
      if (a === 'runall') { while (qi < queue.length) { apply(queue[qi]); qi++; } render(); focusLog(); }
    });

    reset(JSON.parse(JSON.stringify(PRESETS.bounded.cfg)));
    log('Pool created. Pick a scenario, or press Submit task to send work.');
    render();

    /* test hook (used by the automated browser checks only) */
    slot.tpState = function () { return { S: S, C: C }; };
  }

  LP.widgets = LP.widgets || {};
  LP.widgets['sim-threadpool'] = { mount: mount };
})();
