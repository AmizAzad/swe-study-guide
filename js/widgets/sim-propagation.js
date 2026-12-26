/* ==========================================================================
   sim-propagation.js — W3 simulator: Spring @Transactional propagation (lesson 12.10).
   The model follows spring-tx 7.1.0 AbstractPlatformTransactionManager and spring-orm 7.1.0
   JpaTransactionManager (Hibernate 7.4 behind it), as read from their sources:
     getTransaction(): existing tx → NEVER throws, NOT_SUPPORTED suspends, REQUIRES_NEW suspends
       and begins, NESTED needs nestedTransactionAllowed and then a savepoint (HibernateJpaDialect
       offers no SavepointManager → NestedTransactionNotSupportedException), REQUIRED/SUPPORTS/
       MANDATORY participate. No tx → MANDATORY throws, REQUIRED/REQUIRES_NEW/NESTED begin,
       SUPPORTS/NOT_SUPPORTED/NEVER run in an "empty" scope (synchronization only).
     A participant that fails with a rollback-worthy exception marks the tx rollback-only.
     JpaTransactionManager.shouldCommitOnGlobalRollbackOnly() is true: the originator logs
       "Initiating transaction commit", the commit rolls back, then UnexpectedRollbackException.
     Default rollback rule: RuntimeException/Error roll back; checked exceptions commit.
   Each method writes one row with a Spring Data repository saveAndFlush(), itself a REQUIRED
   transactional method, so outside a transaction each write commits on its own.
   Every outcome (rows, the exception the caller sees, the begin/suspend/resume/commit/rollback
   sequence) was compared with 2,520 real runs on Spring Boot 4.2.0 + PostgreSQL 17
   (2026-12-10); see tests/e2e/sim-propagation.test.js and sim-propagation.runs.txt.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var esc = LP.ui.esc;
  var PROPS = ['REQUIRED', 'REQUIRES_NEW', 'NESTED', 'SUPPORTS', 'MANDATORY', 'NOT_SUPPORTED', 'NEVER'];
  var EXC = {
    RuntimeFailure: { runtime: true, text: 'RuntimeFailure (a RuntimeException)' },
    CheckedFailure: { runtime: false, text: 'CheckedFailure (a checked Exception)' },
    IllegalTransactionStateException: { runtime: true },
    NestedTransactionNotSupportedException: { runtime: true },
    UnexpectedRollbackException: { runtime: true },
    CannotCreateTransactionException: { runtime: true }
  };

  /* ---------------- model ---------------- */
  function simulate(cfg) {
    var c = {
      outer: cfg.outer || 'REQUIRED', inner: cfg.inner || 'REQUIRED', innerThrow: cfg.innerThrow || 'none',
      outerCatch: !!cfg.outerCatch, outerThrow: cfg.outerThrow || 'none', self: !!cfg.self,
      nestedAllowed: !!cfg.nestedAllowed, pool: cfg.pool || 10
    };
    var st = { cur: null, sync: false, txs: [], db: [], seq: 0 };
    var events = [], steps = [];

    function snap() {
      return {
        txs: st.txs.map(function (t) { return { id: t.id, who: t.who, state: t.state, rollbackOnly: t.rollbackOnly, rows: t.rows.slice() }; }),
        db: st.db.slice().sort(), conn: inUse(), cur: st.cur ? st.cur.id : null
      };
    }
    function step(kind, text) { steps.push({ kind: kind, text: text, snap: snap() }); }
    function ev(code, text) { events.push(code); step(code.split(':')[0], text); }
    function fail(name, msg) { var e = new Error(msg || name); e.java = name; e.runtime = EXC[name].runtime; return e; }
    function inUse() { return st.txs.filter(function (t) { return t.state === 'active' || t.state === 'suspended'; }).length; }
    function label(who) { return who === 'repo' ? 'repository saveAndFlush()' : who + '()'; }

    function suspendRes(tx) {
      if (!st.sync) return null;
      var h = { tx: tx, sync: true };
      st.sync = false;
      if (tx) { tx.state = 'suspended'; st.cur = null; }
      return h;
    }
    function resume(h) {
      if (!h) return;
      if (h.tx) { st.cur = h.tx; h.tx.state = 'active'; }
      if (h.sync) st.sync = true;
    }
    function start(who, susp) {
      if (inUse() >= c.pool) {
        resume(susp);
        throw fail('CannotCreateTransactionException', 'Could not open JPA EntityManager for transaction: every pooled connection is taken (HikariCP times out)');
      }
      var t = { id: 'T' + (++st.seq), who: who, state: 'active', rollbackOnly: false, rows: [] };
      st.txs.push(t); st.cur = t;
      var newSync = !st.sync; st.sync = true;
      return { tx: t, newTx: true, newSync: newSync, susp: susp };
    }
    function getTransaction(prop, who) {
      if (st.cur) {
        if (prop === 'NEVER') throw fail('IllegalTransactionStateException', "Existing transaction found for transaction marked with propagation 'never'");
        if (prop === 'NOT_SUPPORTED') {
          ev('suspend', label(who) + ' is NOT_SUPPORTED: ' + st.cur.id + ' is suspended (it keeps its connection) and ' + who + '() runs without a transaction.');
          var h = suspendRes(st.cur); var ns = !st.sync; st.sync = true;
          return { tx: null, newTx: false, newSync: ns, susp: h };
        }
        if (prop === 'REQUIRES_NEW') {
          var old = st.cur.id;
          events.push('suspend');
          var h2 = suspendRes(st.cur);
          events.push('begin:' + who);
          var s2 = start(who, h2);
          step('begin', label(who) + ' is REQUIRES_NEW: ' + old + ' is suspended and a second physical transaction ' + s2.tx.id + ' begins on a second connection.');
          return s2;
        }
        if (prop === 'NESTED') {
          if (!c.nestedAllowed) throw fail('NestedTransactionNotSupportedException', "Transaction manager does not allow nested transactions by default - specify 'nestedTransactionAllowed' property with value 'true'");
          ev('savepoint:' + who, 'NESTED: Spring logs "Creating nested transaction" and asks the JPA dialect for a JDBC savepoint…');
          throw fail('NestedTransactionNotSupportedException', "JpaDialect does not support savepoints - check your JPA provider's capabilities");
        }
        ev('join', label(who) + ' is ' + prop + ': it participates in ' + st.cur.id + ' (no new transaction).');
        return { tx: st.cur, newTx: false, newSync: false, susp: null };
      }
      if (prop === 'MANDATORY') throw fail('IllegalTransactionStateException', "No existing transaction found for transaction marked with propagation 'mandatory'");
      if (prop === 'REQUIRED' || prop === 'REQUIRES_NEW' || prop === 'NESTED') {
        var h3 = suspendRes(null);
        events.push('begin:' + who);
        var s3 = start(who, h3);
        step('begin', 'No transaction is active, so ' + label(who) + ' (' + prop + ') begins physical transaction ' + s3.tx.id + ' and takes a connection.');
        return s3;
      }
      var ns2 = !st.sync; st.sync = true;
      step('empty', label(who) + ' is ' + prop + ' and no transaction exists: it runs in an "empty" scope (transaction synchronization only, no database transaction).');
      return { tx: null, newTx: false, newSync: ns2, susp: null };
    }
    function cleanup(s) {
      if (s.newSync) st.sync = false;
      if (s.newTx) st.cur = null;
      if (s.susp) { resume(s.susp); ev('resume', 'Resuming the suspended scope' + (s.susp.tx ? ' ' + s.susp.tx.id : '') + ' after the inner one completed.'); }
    }
    function commit(s, who) {
      var unexpected = false;
      if (s.newTx) {
        unexpected = s.tx.rollbackOnly;
        if (s.tx.rollbackOnly) {
          s.tx.state = 'rolledback';
          ev('commit', who + '() returns, so Spring initiates the commit of ' + s.tx.id + '. But ' + s.tx.id + ' is marked rollback-only: the commit becomes a rollback and its rows are discarded.');
        } else {
          s.tx.state = 'committed';
          st.db = st.db.concat(s.tx.rows);
          ev('commit', label(who) + ' completes, so ' + s.tx.id + ' commits' + (s.tx.rows.length ? ': ' + s.tx.rows.join(', ') + ' row(s) are now visible to everyone.' : '.'));
        }
      }
      cleanup(s);
      if (unexpected) throw fail('UnexpectedRollbackException', 'Transaction silently rolled back because it has been marked as rollback-only');
    }
    function rollback(s, who, ex) {
      if (s.newTx) {
        s.tx.state = 'rolledback';
        ev('rollback', ex + ' leaves ' + label(who) + ', which started ' + s.tx.id + ': rollback. Its rows are discarded' + (s.tx.rows.length ? ' (' + s.tx.rows.join(', ') + ')' : '') + '.');
      } else if (s.tx) {
        s.tx.rollbackOnly = true;
        ev('markRollbackOnly', ex + ' leaves ' + label(who) + ', which only participates in ' + s.tx.id + '. It cannot roll back on its own, so it marks ' + s.tx.id + ' rollback-only.');
      } else {
        ev('cannotRollback', ex + ' leaves ' + label(who) + ', but there is no transaction to roll back (empty scope). Anything already committed stays committed.');
      }
      cleanup(s);
    }
    function proxyCall(prop, who, body) {
      var s = getTransaction(prop, who);
      try { body(); }
      catch (e) {
        if (e.runtime) rollback(s, who, e.java); else {
          step('checked', who + '() throws the checked ' + e.java + '. Default rule: checked exceptions do not roll back, so Spring commits.');
          commit(s, who);
        }
        throw e;
      }
      commit(s, who);
    }
    function save(rowLabel) {
      proxyCall('REQUIRED', 'repo', function () {
        st.cur.rows.push(rowLabel);
        step('insert', 'INSERT ' + rowLabel + ' row, inside ' + st.cur.id + ' (not committed yet).');
      });
    }
    function throwKind(kind, who) {
      if (kind === 'runtime') { step('throw', who + '() throws RuntimeFailure (unchecked).'); throw fail('RuntimeFailure'); }
      if (kind === 'checked') { step('throw', who + '() throws CheckedFailure (checked).'); throw fail('CheckedFailure'); }
    }
    function innerBody() { save('inner'); throwKind(c.innerThrow, 'inner'); }
    function outerBody() {
      save('outer');
      try {
        if (c.self) {
          step('self', 'outer() calls this.inner' + c.inner + '(): a self-invocation. The call never passes through the proxy, so @Transactional(' + c.inner + ') on inner is ignored and inner runs as plain code' + (st.cur ? ' inside ' + st.cur.id : '') + '.');
          innerBody();
        } else {
          proxyCall(c.inner, 'inner', innerBody);
        }
      } catch (e) {
        if (!c.outerCatch) { step('propagate', e.java + ' propagates out of outer() (not caught).'); throw e; }
        step('catch', 'outer() catches ' + e.java + ' and carries on.');
      }
      throwKind(c.outerThrow, 'outer');
    }

    var caught = '-';
    step('start', 'The caller (a controller, no transaction) calls outer().');
    try {
      if (c.outer === 'NONE') { step('plain', 'outer() has no @Transactional, so it runs without a transaction.'); outerBody(); }
      else proxyCall(c.outer, 'outer', outerBody);
    } catch (e) {
      if (!e.java) throw e;
      caught = e.java;
      steps.push({ kind: 'exception', text: 'The caller receives ' + e.java + ': ' + e.message, snap: snap() });
    }
    if (caught === '-') steps.push({ kind: 'done', text: 'outer() returns normally.', snap: snap() });
    var rows = st.db.slice().sort();
    steps.push({ kind: 'final', text: 'Final committed rows: ' + (rows.length ? rows.join(', ') : 'none') + '.', snap: snap() });
    return { cfg: c, rows: rows, exception: caught, events: events, steps: steps };
  }

  /* ---------------- presets (outcomes checked against the recorded runs) ---------------- */
  function P(label, cfg) { return { label: label, cfg: cfg }; }
  var PRESETS = {
    unexpected: P('REQUIRED → REQUIRED, inner throws, outer catches it: UnexpectedRollbackException', { outer: 'REQUIRED', inner: 'REQUIRED', innerThrow: 'runtime', outerCatch: true }),
    requiresNew: P('REQUIRED → REQUIRES_NEW, inner throws, outer catches it', { outer: 'REQUIRED', inner: 'REQUIRES_NEW', innerThrow: 'runtime', outerCatch: true }),
    audit: P('Audit log: REQUIRED → REQUIRES_NEW, then outer fails', { outer: 'REQUIRED', inner: 'REQUIRES_NEW', outerThrow: 'runtime' }),
    checked: P('REQUIRED → REQUIRED, inner throws a checked exception', { outer: 'REQUIRED', inner: 'REQUIRED', innerThrow: 'checked' }),
    self: P('Self-invocation: this.innerREQUIRES_NEW() throws, outer catches it', { outer: 'REQUIRED', inner: 'REQUIRES_NEW', innerThrow: 'runtime', outerCatch: true, self: true }),
    noTx: P('No @Transactional on outer: each save commits on its own', { outer: 'NONE', inner: 'REQUIRED', innerThrow: 'runtime' }),
    mandatory: P('MANDATORY called without a transaction', { outer: 'NONE', inner: 'MANDATORY' }),
    notSupported: P('NOT_SUPPORTED inside a transaction, inner throws', { outer: 'REQUIRED', inner: 'NOT_SUPPORTED', innerThrow: 'runtime' }),
    nested: P('NESTED with JPA (default settings)', { outer: 'REQUIRED', inner: 'NESTED', innerThrow: 'runtime', outerCatch: true }),
    nestedAllowed: P('NESTED with JPA and nestedTransactionAllowed = true', { outer: 'REQUIRED', inner: 'NESTED', innerThrow: 'runtime', outerCatch: true, nestedAllowed: true }),
    pool: P('Pool of 1 connection: REQUIRES_NEW waits for a second connection', { outer: 'REQUIRED', inner: 'REQUIRES_NEW', pool: 1 })
  };

  function javaFor(c) {
    var o = c.outer === 'NONE' ? '' : '@Transactional(propagation = ' + c.outer + ')\n';
    var catchStart = c.outerCatch ? '    try {\n    ' : '';
    var call = c.self ? 'this.inner(); // self-invocation' : 'innerService.inner();';
    var catchEnd = c.outerCatch ? '\n    } catch (Exception e) { /* swallow */ }' : '';
    var oThrow = c.outerThrow === 'runtime' ? '\n    throw new RuntimeFailure();' : c.outerThrow === 'checked' ? '\n    throw new CheckedFailure();' : '';
    var iThrow = c.innerThrow === 'runtime' ? '\n    throw new RuntimeFailure();' : c.innerThrow === 'checked' ? '\n    throw new CheckedFailure();' : '';
    return o + 'public void outer() throws Exception {\n    repo.saveAndFlush(new Row("outer"));\n' + catchStart + '    ' + call + catchEnd + oThrow + '\n}\n\n' +
      '@Transactional(propagation = ' + c.inner + ')\npublic void inner() throws Exception {\n    repo.saveAndFlush(new Row("inner"));' + iThrow + '\n}' +
      (c.nestedAllowed ? '\n// JpaTransactionManager.setNestedTransactionAllowed(true)' : '') + (c.pool === 1 ? '\n// spring.datasource.hikari.maximum-pool-size=1' : '');
  }

  function mount(slot) {
    var uid = 'pg' + Math.floor(Math.random() * 1e6);
    var R = null, shown = 0, presetKey = null;

    function opts(list, sel) { return list.map(function (v) { return '<option value="' + v[0] + '"' + (v[0] === sel ? ' selected' : '') + '>' + esc(v[1]) + '</option>'; }).join(''); }
    var propOpts = PROPS.map(function (p) { return [p, p]; });
    var throwOpts = [['none', 'nothing'], ['runtime', 'RuntimeException'], ['checked', 'checked Exception']];

    slot.innerHTML =
      '<figure class="widget hm pg" aria-labelledby="' + uid + '-cap">' +
      '<figcaption id="' + uid + '-cap" class="widget-title">@Transactional propagation lab</figcaption>' +
      '<div class="widget-controls">' +
      '<div class="hm-row"><label for="' + uid + '-preset">Scenario</label><select id="' + uid + '-preset"><option value="">Choose a scenario…</option>' +
      Object.keys(PRESETS).map(function (k) { return '<option value="' + k + '">' + esc(PRESETS[k].label) + '</option>'; }).join('') +
      '</select><button type="button" class="btn" data-pg="load">Load</button></div>' +
      '<details class="pg-config"><summary style="min-height:44px;display:flex;align-items:center;cursor:pointer">⚙ Build your own combination ▾</summary>' +
      '<form class="pg-form" style="display:grid;gap:8px;margin-top:8px">' +
      '<div class="hm-row"><label>outer() <select name="outer">' + opts([['NONE', 'no @Transactional']].concat(propOpts), 'REQUIRED') + '</select></label></div>' +
      '<div class="hm-row"><label>inner() <select name="inner">' + opts(propOpts, 'REQUIRED') + '</select></label></div>' +
      '<div class="hm-row"><label>inner() throws <select name="innerThrow">' + opts(throwOpts, 'none') + '</select></label></div>' +
      '<div class="hm-row"><label>then outer() throws <select name="outerThrow">' + opts(throwOpts, 'none') + '</select></label></div>' +
      '<div class="hm-row"><label>Connection pool size <select name="pool"><option value="10">10 (Boot default)</option><option value="1">1</option></select></label></div>' +
      '<label class="hm-check" style="min-height:44px;display:flex;align-items:center;gap:6px"><input type="checkbox" name="outerCatch"> outer() catches exceptions from the inner call</label>' +
      '<label class="hm-check" style="min-height:44px;display:flex;align-items:center;gap:6px"><input type="checkbox" name="self"> call inner as <code>this.inner()</code> (self-invocation)</label>' +
      '<label class="hm-check" style="min-height:44px;display:flex;align-items:center;gap:6px"><input type="checkbox" name="nestedAllowed"> nestedTransactionAllowed = true</label>' +
      '<div class="hm-row"><button type="submit" class="btn primary">Run this combination</button></div></form></details>' +
      '<p class="hm-error" role="alert"></p></div>' +
      '<pre class="pg-code" style="font-size:.8em;max-height:260px;overflow:auto;margin:8px 0"><code class="language-java"></code></pre>' +
      '<div class="hm-queue-host"></div>' +
      '<div class="hm-status" aria-live="polite"></div>' +
      '<div class="hm-panels"><section class="hm-panel"><h4>Physical transactions</h4><div class="pg-txs"></div></section>' +
      '<section class="hm-panel"><h4>Database: committed rows</h4><div class="pg-db"></div><h4 style="margin-top:10px">Caller sees</h4><div class="pg-out"></div></section></div>' +
      '<section class="hm-panel"><h4>What just happened (newest first)</h4><ol class="hm-log" aria-live="polite" aria-relevant="additions"></ol></section>' +
      '</figure>';

    function f(name) { return slot.querySelector('.pg-form [name="' + name + '"]'); }
    function writeForm(c) {
      f('outer').value = c.outer; f('inner').value = c.inner; f('innerThrow').value = c.innerThrow; f('outerThrow').value = c.outerThrow;
      f('pool').value = String(c.pool); f('outerCatch').checked = c.outerCatch; f('self').checked = c.self; f('nestedAllowed').checked = c.nestedAllowed;
    }
    function readForm() {
      return { outer: f('outer').value, inner: f('inner').value, innerThrow: f('innerThrow').value, outerThrow: f('outerThrow').value,
        pool: +f('pool').value, outerCatch: f('outerCatch').checked, self: f('self').checked, nestedAllowed: f('nestedAllowed').checked };
    }
    function stateName(t) {
      return { active: 'active', suspended: 'suspended', committed: 'committed', rolledback: 'rolled back' }[t.state] + (t.rollbackOnly && t.state !== 'rolledback' ? ', rollback-only' : '');
    }
    function txHtml(sn) {
      if (!sn.txs.length) return '<p class="empty">No physical transaction yet.</p>';
      return '<ol class="hm-grid" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr))" aria-label="Physical transactions">' + sn.txs.map(function (t) {
        var lbl = t.id + ' started by ' + (t.who === 'repo' ? 'the repository' : t.who + '()') + ': ' + stateName(t) + '; rows ' + (t.rows.length ? t.rows.join(', ') : 'none');
        return '<li class="hm-cell' + (t.id === sn.cur ? ' hot' : '') + (t.state === 'rolledback' ? ' empty' : '') + '" aria-label="' + esc(lbl) + '">' +
          '<span class="hm-idx">' + t.id + ' · ' + esc(t.who === 'repo' ? 'repo' : t.who + '()') + '</span>' +
          '<strong' + (t.state === 'rolledback' || t.rollbackOnly ? ' class="hm-crash"' : '') + '>' + esc(stateName(t)) + '</strong>' +
          '<span class="hm-keys">' + (t.rows.length ? t.rows.map(function (r) { return '<span class="hm-chip">' + esc(r) + '</span>'; }).join('') : '<span class="hm-more">no rows</span>') + '</span></li>';
      }).join('') + '</ol>';
    }
    function render() {
      if (!R) return;
      var last = shown > 0 ? R.steps[shown - 1] : null, sn = last ? last.snap : { txs: [], db: [], conn: 0, cur: null };
      var done = shown >= R.steps.length;
      slot.querySelector('.pg-code code').textContent = javaFor(R.cfg);
      slot.querySelector('.hm-queue-host').innerHTML = '<div class="hm-queue"><span>' + (presetKey ? esc(PRESETS[presetKey].label) + ': ' : '') +
        (done ? 'finished.' : 'step ' + (shown + 1) + ' of ' + R.steps.length + '.') + '</span>' +
        (done ? '<button type="button" class="btn" data-pg="replay">Replay ↺</button>' : '<button type="button" class="btn" data-pg="step">Step ▸</button><button type="button" class="btn" data-pg="runall">Run all ▸▸</button>') + '</div>';
      slot.querySelector('.hm-status').innerHTML = '<span>connections in use <strong>' + sn.conn + '</strong> of ' + R.cfg.pool + '</span><span>current transaction <strong>' + (sn.cur || 'none') + '</strong></span>';
      slot.querySelector('.pg-txs').innerHTML = txHtml(sn);
      slot.querySelector('.pg-db').innerHTML = sn.db.length ? '<span class="hm-keys">' + sn.db.map(function (r) { return '<span class="hm-chip">' + esc(r) + '</span>'; }).join('') + '</span>' : '<p class="empty">No committed rows.</p>';
      slot.querySelector('.pg-out').innerHTML = done ? (R.exception === '-' ? '<p>outer() returns normally.</p>' : '<p class="hm-crash">' + esc(R.exception) + '</p>') : '<p class="hm-more">…still running</p>';
      slot.querySelector('.hm-log').innerHTML = R.steps.slice(0, shown).reverse().map(function (s, i) { return '<li' + (i === 0 ? ' class="latest"' : '') + '>' + esc(s.text) + '</li>'; }).join('');
    }
    function focusLog() { var lg = slot.querySelector('.hm-log'); lg.setAttribute('tabindex', '-1'); lg.focus({ preventScroll: true }); }
    function run(cfg, key) { presetKey = key || null; R = simulate(cfg); shown = 0; writeForm(R.cfg); render(); }
    function err(m) { slot.querySelector('.hm-error').textContent = m || ''; }

    slot.querySelector('.pg-form').addEventListener('submit', function (e) { e.preventDefault(); err(''); run(readForm(), null); var b = slot.querySelector('[data-pg="step"]'); if (b) b.focus(); });
    slot.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pg]');
      if (!b) return;
      var a = b.getAttribute('data-pg');
      if (a === 'load') {
        var key = slot.querySelector('#' + uid + '-preset').value;
        if (!key) { err('Choose a scenario first.'); return; }
        err(''); run(PRESETS[key].cfg, key);
        var st = slot.querySelector('[data-pg="step"]'); if (st) st.focus();
      }
      if (a === 'step' && R && shown < R.steps.length) { shown++; render(); var nx = slot.querySelector('[data-pg="step"]'); if (nx) nx.focus(); else focusLog(); }
      if (a === 'runall' && R) { shown = R.steps.length; render(); focusLog(); }
      if (a === 'replay' && R) { shown = 0; render(); var s1 = slot.querySelector('[data-pg="step"]'); if (s1) s1.focus(); }
    });

    run(PRESETS.unexpected.cfg, 'unexpected');
    slot.querySelector('#' + uid + '-preset').value = 'unexpected';

    /* test hook (used by the automated browser checks only) */
    slot.propState = function () { return { R: R, shown: shown }; };
  }

  LP.widgets = LP.widgets || {};
  LP.widgets['sim-propagation'] = { mount: mount, model: simulate };
})();
