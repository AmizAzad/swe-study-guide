/* ==========================================================================
   search.js — header search.
   Titles/modules search instantly from the catalog. Full lesson text is
   indexed the first time the search box is used: every built lesson script
   is loaded (works offline on file://) and its text extracted.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var ui = LP.ui, C = ui.C, esc = ui.esc, $ = ui.$;

  var bodyIndex = {};        // lessonId -> lower-case plain text
  var bodyRaw = {};          // lessonId -> plain text (for snippets)
  var indexState = 'none';   // none | loading | ready
  var active = -1;

  function plain(html) {
    var d = document.createElement('div');
    d.innerHTML = html || '';
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function lessonText(L) {
    var parts = [L.title].concat(L.objectives || []);
    (L.sections || []).forEach(function (s) { parts.push(s.title, plain(s.html)); });
    parts = parts.concat(L.takeaways || []);
    (L.flashcards || []).forEach(function (f) { parts.push(f.front, f.back); });
    return parts.join(' • ');
  }

  function buildIndex() {
    if (indexState !== 'none') return;
    indexState = 'loading';
    var built = LP.catalog.lessons.filter(function (l) { return l.built; });
    Promise.all(built.map(function (l) {
      return LP.lessons.load(l.id).then(function (L) {
        var t = lessonText(L);
        bodyRaw[l.id] = t;
        bodyIndex[l.id] = t.toLowerCase();
      }, function () { /* a failed lesson is reported when opened; search continues */ });
    })).then(function () { indexState = 'ready'; run(); });
  }

  function tokens(q) { return q.toLowerCase().split(/\s+/).filter(function (t) { return t.length > 1 || /\d/.test(t); }); }

  function snippet(id, toks) {
    var raw = bodyRaw[id], low = bodyIndex[id];
    if (!raw) return '';
    var pos = -1;
    toks.some(function (t) { pos = low.indexOf(t); return pos >= 0; });
    if (pos < 0) return '';
    var start = Math.max(0, pos - 60), end = Math.min(raw.length, pos + 110);
    var s = esc((start ? '…' : '') + raw.slice(start, end) + (end < raw.length ? '…' : ''));
    toks.forEach(function (t) {
      var re = new RegExp('(' + esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
      s = s.replace(re, '<mark>$1</mark>');
    });
    return s;
  }

  function search(q) {
    var toks = tokens(q);
    if (!toks.length) return [];
    var out = [];
    LP.catalog.lessons.forEach(function (l) {
      var m = C.module(l.m);
      var head = (l.id + ' ' + l.full + ' ' + (m ? m.title : '')).toLowerCase();
      var body = bodyIndex[l.id] || '';
      var score = 0, ok = true;
      toks.forEach(function (t) {
        var inTitle = l.t.toLowerCase().indexOf(t) >= 0;
        var inHead = head.indexOf(t) >= 0;
        var inBody = body.indexOf(t) >= 0;
        if (!inHead && !inBody) ok = false;
        score += (inTitle ? 10 : 0) + (inHead ? 5 : 0) + (inBody ? 1 : 0);
      });
      if (ok) out.push({ l: l, score: score + (l.built ? 1 : 0), snip: body ? snippet(l.id, toks) : '' });
    });
    return out.sort(function (a, b) { return b.score - a.score || a.l.index - b.l.index; }).slice(0, 12);
  }

  function setOpen(open) {
    var box = $('#searchResults'), input = $('#searchInput');
    box.hidden = !open;
    input.setAttribute('aria-expanded', String(open));
    if (!open) { active = -1; input.removeAttribute('aria-activedescendant'); }
  }

  function run() {
    var input = $('#searchInput'), box = $('#searchResults');
    var q = input.value.trim();
    if (q.length < 2) { setOpen(false); return; }
    var res = search(q);
    var html = res.map(function (r, i) {
      var m = C.module(r.l.m);
      return '<a class="sr-item" role="option" id="sr-' + i + '" aria-selected="false" href="#/lesson/' + esc(r.l.id) + '">' +
        '<span class="sr-title">' + esc(r.l.id) + ' ' + esc(r.l.t) + '</span>' +
        '<span class="sr-meta">' + esc(m ? m.title : '') + ' · ' + C.tierName(r.l.tier) + (r.l.built ? '' : ' · planned') + '</span>' +
        (r.snip ? '<span class="sr-snippet">' + r.snip + '</span>' : '') + '</a>';
    }).join('');
    if (!res.length) html = '<p class="sr-status">No lessons match “' + esc(q) + '”.</p>';
    if (indexState === 'loading') html += '<p class="sr-status" role="status">Indexing lesson text…</p>';
    box.innerHTML = html;
    active = -1;
    setOpen(true);
  }

  function move(d) {
    var items = Array.prototype.slice.call(document.querySelectorAll('#searchResults .sr-item'));
    if (!items.length) return;
    active = (active + d + items.length) % items.length;
    items.forEach(function (it, i) { it.setAttribute('aria-selected', String(i === active)); });
    $('#searchInput').setAttribute('aria-activedescendant', items[active].id);
    items[active].scrollIntoView({ block: 'nearest' });
  }

  LP.search = {
    init: function () {
      var input = $('#searchInput'), wrap = input.closest('.search'), toggle = $('#searchToggle');
      var t;
      input.addEventListener('focus', buildIndex);
      input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(run, 120); });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); if ($('#searchResults').hidden) run(); move(1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
        else if (e.key === 'Enter') {
          var sel = document.querySelector('#searchResults .sr-item[aria-selected="true"]') || document.querySelector('#searchResults .sr-item');
          if (sel) { e.preventDefault(); location.hash = sel.getAttribute('href'); close(); }
        } else if (e.key === 'Escape') { if (input.value) { input.value = ''; setOpen(false); } else close(true); }
      });
      document.addEventListener('click', function (e) {
        if (!e.target.closest('.search') && !e.target.closest('#searchToggle')) setOpen(false);
      });
      $('#searchResults').addEventListener('click', function (e) { if (e.target.closest('.sr-item')) close(); });
      toggle.addEventListener('click', function () {
        var open = !wrap.classList.contains('open');
        wrap.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', String(open));
        if (open) input.focus(); else setOpen(false);
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) {
          e.preventDefault();
          if (getComputedStyle(wrap).display === 'none') toggle.click(); else input.focus();
        }
      });
      function close(refocusToggle) {
        setOpen(false);
        if (wrap.classList.contains('open')) {
          wrap.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false');
          if (refocusToggle) toggle.focus();
        }
      }
    }
  };
})();
