/* ==========================================================================
   ui.js — shared UI helpers: catalog lookups, escaping, toast, theme/font,
   navigation drawer, sidebar tree, progress bars, glossary tips, code blocks.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP = window.LP || {};
  var cat = LP.catalog;
  var store = LP.store;

  /* ---------------- catalog helpers ---------------- */
  var byId = {};
  cat.lessons.forEach(function (l, i) { l.index = i; byId[l.id] = l; });
  var modById = {};
  cat.modules.forEach(function (m) { modById[m.id] = m; });

  var C = {
    lesson: function (id) { return byId[id] || null; },
    module: function (id) { return modById[id] || null; },
    lessonsOf: function (mid) { return cat.lessons.filter(function (l) { return l.m === mid; }); },
    prev: function (id) { var l = byId[id]; return l && l.index > 0 ? cat.lessons[l.index - 1] : null; },
    next: function (id) { var l = byId[id]; return l && l.index < cat.lessons.length - 1 ? cat.lessons[l.index + 1] : null; },
    countable: function () { return cat.lessons.filter(function (l) { return l.m !== 0; }); },
    tierName: function (t) { return { C: 'Core', S: 'Senior', E: 'Elective' }[t] || t; }
  };

  /* ---------------- escaping & DOM ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------------- toast ---------------- */
  var toastTimer;
  function toast(msg, ms) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, ms || 2600);
  }

  /* ---------------- theme & font ---------------- */
  function applyDisplay() {
    var s = store.state.settings;
    document.documentElement.setAttribute('data-theme', s.theme);
    document.documentElement.setAttribute('data-font', s.font);
    $$('#displayPanel input[name="theme"]').forEach(function (r) { r.checked = r.value === s.theme; });
    $$('#displayPanel input[name="font"]').forEach(function (r) { r.checked = r.value === s.font; });
  }
  function initDisplayMenu() {
    var btn = $('#displayBtn'), panel = $('#displayPanel');
    function close(focusBtn) { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (focusBtn) btn.focus(); }
    btn.addEventListener('click', function () {
      var open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      if (open) { var r = panel.querySelector('input:checked') || panel.querySelector('input'); if (r) r.focus(); }
    });
    panel.addEventListener('change', function (e) {
      if (e.target.name === 'theme' || e.target.name === 'font') { store.setSetting(e.target.name, e.target.value); applyDisplay(); }
    });
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(true); });
    document.addEventListener('click', function (e) { if (!panel.hidden && !e.target.closest('.display-menu')) close(false); });
    applyDisplay();
  }

  /* ---------------- drawer / sidebar ---------------- */
  var desktop = window.matchMedia('(min-width: 1200px)');
  var lastFocus = null;
  function drawerOpen() { return $('#sidebar').classList.contains('open'); }
  function openDrawer() {
    var sb = $('#sidebar');
    lastFocus = document.activeElement;
    sb.classList.add('open');
    $('#scrim').hidden = false;
    $('#menuBtn').setAttribute('aria-expanded', 'true');
    $('#menuBtn').setAttribute('aria-label', 'Hide navigation');
    var cur = sb.querySelector('[aria-current="page"]') || sb.querySelector('a, summary');
    if (cur) { cur.focus(); }
  }
  function closeDrawer(restore) {
    var sb = $('#sidebar');
    sb.classList.remove('open');
    $('#scrim').hidden = true;
    $('#menuBtn').setAttribute('aria-expanded', 'false');
    $('#menuBtn').setAttribute('aria-label', 'Show navigation');
    if (restore && lastFocus) lastFocus.focus();
  }
  function syncMenuButton() {
    var btn = $('#menuBtn');
    if (desktop.matches) {
      closeDrawer(false);
      var collapsed = document.body.classList.contains('sidebar-collapsed');
      btn.setAttribute('aria-expanded', String(!collapsed));
      btn.setAttribute('aria-label', collapsed ? 'Show navigation' : 'Hide navigation');
    } else {
      btn.setAttribute('aria-expanded', String(drawerOpen()));
    }
  }
  function initDrawer() {
    $('#menuBtn').addEventListener('click', function () {
      if (desktop.matches) {
        document.body.classList.toggle('sidebar-collapsed');
        syncMenuButton();
      } else if (drawerOpen()) closeDrawer(true); else openDrawer();
    });
    $('#scrim').addEventListener('click', function () { closeDrawer(true); });
    document.addEventListener('keydown', function (e) {
      if (!drawerOpen() || desktop.matches) return;
      if (e.key === 'Escape') { closeDrawer(true); return; }
      if (e.key === 'Tab') {                                   // focus trap
        var f = $$('#sidebar a, #sidebar summary, #sidebar button').filter(function (n) { return n.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    $('#sidebar').addEventListener('click', function (e) {
      if (e.target.closest('a') && !desktop.matches) closeDrawer(false);
    });
    if (desktop.addEventListener) desktop.addEventListener('change', syncMenuButton);
    syncMenuButton();
  }

  function lessonState(l) {
    if (store.isDone(l.id)) return { icon: '✓', label: 'completed' };
    if (store.isWeak(l.id)) return { icon: '⚑', label: 'weak topic, review' };
    if (!l.built) return { icon: '', label: 'planned' };
    return { icon: '', label: '' };
  }

  function renderSidebar(currentId) {
    var openMod = currentId && C.lesson(currentId) ? C.lesson(currentId).m : null;
    var html = '';
    cat.parts.forEach(function (p) {
      if (p.id !== '0') html += '<p class="nav-section-title">Part ' + esc(p.id) + ' · ' + esc(p.title) + '</p>';
      p.modules.forEach(function (mid) {
        var m = C.module(mid);
        var ls = C.lessonsOf(mid);
        var done = ls.filter(function (l) { return store.isDone(l.id); }).length;
        var isOpen = mid === openMod || (mid === 0 && !openMod);
        html += '<details class="nav-module"' + (isOpen ? ' open' : '') + '><summary>' +
          (mid === 0 || mid === 99 ? '' : '<span class="nl-id">M' + mid + '</span>') + '<span>' + esc(m.title) + '</span>' +
          '<span class="mod-count" aria-label="' + done + ' of ' + ls.length + ' completed">' + done + '/' + ls.length + '</span></summary><ul class="nav-lessons">';
        ls.forEach(function (l) {
          var st = lessonState(l);
          html += '<li><a href="#/lesson/' + esc(l.id) + '" class="' + (l.built ? '' : 'planned') + '"' +
            (l.id === currentId ? ' aria-current="page"' : '') + '>' +
            '<span class="nl-id">' + esc(l.id) + '</span><span class="nl-title">' + esc(l.t) + '</span>' +
            '<span class="nl-state" aria-hidden="true">' + st.icon + '</span>' +
            (st.label ? '<span class="sr-only">(' + st.label + ')</span>' : '') + '</a></li>';
        });
        html += '</ul></details>';
      });
    });
    html += '<p class="nav-section-title">Review &amp; reference</p><ul class="nav-links">' +
      '<li><a href="#/">Home &amp; progress</a></li>' +
      '<li><a href="#/review">Review hub</a></li>' +
      '<li><a href="#/bookmarks">Bookmarks &amp; notes</a></li>' +
      '<li><a href="#/glossary">Glossary</a></li>' +
      '<li><a href="#/cheatsheets">Cheat sheets</a></li>' +
      '<li><a href="#/legacy">Legacy → current map</a></li>' +
      '<li><a href="#/next">What to study next</a></li>' +
      '<li><a href="#/sources">Sources</a></li>' +
      '<li><a href="#/settings">Settings</a></li></ul>';
    $('#sidebarInner').innerHTML = html;
  }

  /* ---------------- progress ---------------- */
  function overallPct() {
    var all = C.countable();
    var done = all.filter(function (l) { return store.isDone(l.id); }).length;
    return { done: done, total: all.length, pct: Math.round(done * 100 / all.length) };
  }
  function renderOverall() {
    var o = overallPct();
    $('#overallPct').textContent = o.pct + '%';
    $('#overallFill').style.width = o.pct + '%';
    $('#overall').setAttribute('aria-label', 'Overall progress: ' + o.done + ' of ' + o.total + ' lessons completed');
  }
  var ticking = false;
  function updateReadBar() {
    var h = document.documentElement;
    var max = h.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    $('#readBar').style.width = p + '%';
    ticking = false;
  }
  function initReadBar() {
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; window.requestAnimationFrame(updateReadBar); } }, { passive: true });
    window.addEventListener('resize', updateReadBar);
  }

  /* ---------------- glossary tooltips ---------------- */
  var tipTarget = null;
  function showTip(el) {
    var term = el.getAttribute('data-g');
    var g = (LP.glossary || {})[term];
    if (!g) return;
    var tip = $('#glossTip');
    tip.innerHTML = '<strong>' + esc(g.term || term) + '</strong>' + esc(g.def) +
      ' <a href="#/glossary#g-' + encodeURIComponent(term) + '">Glossary</a>';
    tip.hidden = false;
    var r = el.getBoundingClientRect();
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    var left = Math.min(Math.max(12, r.left + window.scrollX), window.scrollX + document.documentElement.clientWidth - tw - 12);
    var top = r.bottom + window.scrollY + 8;
    if (r.bottom + th + 16 > window.innerHeight) top = r.top + window.scrollY - th - 8;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
    el.setAttribute('aria-describedby', 'glossTip');
    tipTarget = el;
  }
  function hideTip() {
    if (tipTarget) tipTarget.removeAttribute('aria-describedby');
    tipTarget = null;
    $('#glossTip').hidden = true;
  }
  function enhanceGlossary(root) {
    $$('dfn[data-g]', root).forEach(function (d) {
      d.setAttribute('tabindex', '0');
      d.setAttribute('role', 'button');
      d.setAttribute('aria-label', d.textContent + ': show definition');
    });
  }
  function initGlossary() {
    var main = $('#main');
    main.addEventListener('mouseover', function (e) { var d = e.target.closest('dfn[data-g]'); if (d) showTip(d); });
    main.addEventListener('mouseout', function (e) {
      var d = e.target.closest('dfn[data-g]');
      if (d && !(e.relatedTarget && (e.relatedTarget.closest && e.relatedTarget.closest('#glossTip')))) hideTip();
    });
    main.addEventListener('focusin', function (e) { var d = e.target.closest('dfn[data-g]'); if (d) showTip(d); });
    main.addEventListener('focusout', function (e) { if (e.target.closest('dfn[data-g]')) setTimeout(function () { if (!$('#glossTip').contains(document.activeElement)) hideTip(); }, 0); });
    main.addEventListener('click', function (e) {          // tap support
      var d = e.target.closest('dfn[data-g]');
      if (d) { if (tipTarget === d) hideTip(); else showTip(d); }
    });
    main.addEventListener('keydown', function (e) {
      var d = e.target.closest('dfn[data-g]');
      if (d && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (tipTarget === d) hideTip(); else showTip(d); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && tipTarget) { var t = tipTarget; hideTip(); t.focus(); } });
    document.addEventListener('click', function (e) { if (tipTarget && !e.target.closest('dfn[data-g]') && !e.target.closest('#glossTip')) hideTip(); });
    window.addEventListener('hashchange', hideTip);
  }

  /* ---------------- code blocks ---------------- */
  function enhanceCode(root) {
    $$('pre > code', root).forEach(function (code) {
      var pre = code.parentNode;
      if (pre.parentNode.classList.contains('codeblock')) return;
      var wrap = document.createElement('div');
      wrap.className = 'codeblock';
      var m = (code.className || '').match(/language-([\w-]+)/);
      pre.parentNode.insertBefore(wrap, pre);
      if (m) { var lab = document.createElement('span'); lab.className = 'code-lang'; lab.textContent = m[1]; wrap.appendChild(lab); }
      wrap.appendChild(pre);
      pre.setAttribute('tabindex', '0');                 // scrollable region reachable by keyboard
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'copy-btn'; b.textContent = 'Copy';
      b.setAttribute('aria-label', 'Copy code');
      b.addEventListener('click', function () {
        var text = code.textContent;
        function done(ok) { b.textContent = ok ? 'Copied' : 'Copy failed'; setTimeout(function () { b.textContent = 'Copy'; }, 1500); }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
        else {
          try { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); done(ok); }
          catch (e) { done(false); }
        }
      });
      wrap.appendChild(b);
      if (LP.highlight && m) { try { LP.highlight(code); } catch (e) { /* plain text fallback */ } }
    });
    $$('table', root).forEach(function (t) {
      if (t.parentNode.classList.contains('table-wrap')) return;
      var w = document.createElement('div'); w.className = 'table-wrap'; w.setAttribute('tabindex', '0');
      t.parentNode.insertBefore(w, t); w.appendChild(t);
    });
  }

  /* ---------------- step player (used by stepper, algoviz, tableviz) ----------------
     player(root, { count, show(i), label })  → renders a control bar into root and
     calls show(i) for the current step. Arrow keys / Home / End work when focus is
     inside root. Play advances every 1.6 s and stops at the end; it is off by default. */
  function player(root, o) {
    var i = 0, timer = null, n = o.count;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var bar = document.createElement('div');
    bar.className = 'player btn-row';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', (o.label || 'Steps') + ' controls');
    bar.innerHTML =
      '<button type="button" class="btn" data-p="first" aria-label="First step">⏮</button>' +
      '<button type="button" class="btn" data-p="prev" aria-label="Previous step">◀ Back</button>' +
      '<span class="player-count" aria-live="off"></span>' +
      '<button type="button" class="btn primary" data-p="next" aria-label="Next step">Next ▶</button>' +
      '<button type="button" class="btn" data-p="play" aria-pressed="false">' + (reduce ? 'Auto-step' : '▶ Play') + '</button>' +
      '<button type="button" class="btn" data-p="last" aria-label="Last step">⏭</button>';
    root.appendChild(bar);
    function stop() { if (timer) { clearInterval(timer); timer = null; } var pb = bar.querySelector('[data-p="play"]'); pb.setAttribute('aria-pressed', 'false'); pb.textContent = reduce ? 'Auto-step' : '▶ Play'; }
    function go(k) {
      i = Math.max(0, Math.min(n - 1, k));
      bar.querySelector('.player-count').textContent = 'Step ' + (i + 1) + ' of ' + n;
      bar.querySelector('[data-p="first"]').disabled = i === 0;
      bar.querySelector('[data-p="prev"]').disabled = i === 0;
      bar.querySelector('[data-p="next"]').disabled = i === n - 1;
      bar.querySelector('[data-p="last"]').disabled = i === n - 1;
      o.show(i);
    }
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-p]'); if (!b) return;
      var a = b.getAttribute('data-p');
      if (a !== 'play') stop();
      if (a === 'first') go(0);
      if (a === 'prev') go(i - 1);
      if (a === 'next') go(i + 1);
      if (a === 'last') go(n - 1);
      if (a === 'play') {
        if (timer) { stop(); return; }
        if (i === n - 1) go(0);
        b.setAttribute('aria-pressed', 'true'); b.textContent = '⏸ Pause';
        timer = setInterval(function () { if (!root.isConnected || i >= n - 1) stop(); else go(i + 1); }, 1600);
      }
    });
    root.addEventListener('keydown', function (e) {
      if (/input|select|textarea/i.test(e.target.tagName)) return;
      var k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
      if (k !== undefined) { e.preventDefault(); stop(); go(k); }
    });
    go(0);
    return { go: go, stop: stop, get index() { return i; } };
  }

  LP.ui = {
    player: player,
    C: C, esc: esc, $: $, $$: $$, toast: toast,
    initDisplayMenu: initDisplayMenu, applyDisplay: applyDisplay,
    initDrawer: initDrawer, closeDrawer: closeDrawer,
    renderSidebar: renderSidebar, renderOverall: renderOverall, overallPct: overallPct,
    initReadBar: initReadBar, updateReadBar: updateReadBar,
    initGlossary: initGlossary, enhanceGlossary: enhanceGlossary, hideTip: hideTip,
    enhanceCode: enhanceCode
  };
})();
