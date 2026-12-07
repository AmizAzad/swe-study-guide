/* ==========================================================================
   pages.js — non-lesson pages: Home dashboard, Bookmarks & notes, Glossary,
   Settings, and placeholders for pages built in later stages.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var ui = LP.ui, C = ui.C, esc = ui.esc, $ = ui.$;
  var store = LP.store;

  function lessonLink(id) {
    var l = C.lesson(id);
    return l ? '<a href="#/lesson/' + esc(id) + '">' + esc(id) + ' ' + esc(l.t) + '</a>' : esc(id);
  }

  /* ---------------- Home ---------------- */
  function home(main) {
    var o = ui.overallPct();
    var st = store.state;
    var last = st.last && C.lesson(st.last.id) ? C.lesson(st.last.id) : null;
    var all = C.countable();
    var remainingMin = all.filter(function (l) { return !store.isDone(l.id); }).reduce(function (s, l) { return s + (l.min || 0); }, 0);
    var built = all.filter(function (l) { return l.built; }).length;

    var cont = last
      ? '<a class="btn primary" href="#/lesson/' + esc(last.id) + '?resume">Continue: ' + esc(last.id) + ' ' + esc(last.t) + '</a>'
      : '<a class="btn primary" href="#/lesson/0.1">Start here: how to use this guide</a>';

    var weak = all.filter(function (l) { return store.isWeak(l.id); });
    var bms = Object.keys(st.bookmarks).sort(function (a, b) { return st.bookmarks[b] < st.bookmarks[a] ? -1 : 1; });

    var html = '<div class="page-wide">' +
      '<section class="hero" aria-labelledby="home-title">' +
      '<div class="ring" style="--p:' + o.pct + '" role="img" aria-label="' + o.pct + ' percent of lessons completed"><span>' + o.pct + '%</span></div>' +
      '<div><h1 id="home-title">Java backend engineering, end to end</h1>' +
      '<p>' + o.done + ' of ' + o.total + ' lessons completed · about ' + Math.round(remainingMin / 60) + ' h of study left · ' + built + ' lessons written so far</p>' +
      '<div class="btn-row">' + cont + '<a class="btn" href="#/review">Review hub</a></div></div></section>';

    html += '<div class="cards">' +
      '<section class="card" aria-labelledby="weak-h"><h2 id="weak-h" style="font-size:1.05em;margin:0 0 .5em">⚑ Weak topics</h2>' +
      (weak.length ? '<ul class="list-plain">' + weak.map(function (l) {
        var s = store.lastScore(l.id);
        return '<li>' + lessonLink(l.id) + (s !== null ? ' · last quiz ' + Math.round(s * 100) + '%' : '') + '</li>';
      }).join('') + '</ul>' : '<p class="empty">None yet. Lessons appear here when a quiz score is below 70% or you miss the same question twice.</p>') + '</section>' +
      '<section class="card" aria-labelledby="bm-h"><h2 id="bm-h" style="font-size:1.05em;margin:0 0 .5em">★ Bookmarks</h2>' +
      (bms.length ? '<ul class="list-plain">' + bms.slice(0, 6).map(function (id) { return '<li>' + lessonLink(id) + '</li>'; }).join('') + '</ul>' +
        (bms.length > 6 ? '<p><a href="#/bookmarks">All ' + bms.length + ' bookmarks</a></p>' : '')
        : '<p class="empty">No bookmarks yet. Use ☆ Bookmark at the end of any lesson.</p>') + '</section></div>';

    html += '<h2>Modules</h2>';
    LP.catalog.parts.forEach(function (p) {
      if (p.id === '0') return;
      html += '<h3>Part ' + esc(p.id) + ' · ' + esc(p.title) + '</h3><div class="cards">';
      p.modules.forEach(function (mid) {
        var m = C.module(mid), ls = C.lessonsOf(mid);
        var d = ls.filter(function (l) { return store.isDone(l.id); }).length;
        var mins = ls.reduce(function (s, l) { return s + (l.min || 0); }, 0);
        var core = ls.filter(function (l) { return l.tier === 'C'; }).length;
        var pct = Math.round(d * 100 / ls.length);
        html += '<a class="card" href="#/lesson/' + esc(ls[0].id) + '"><h3>' + (mid === 99 ? '' : 'M' + mid + ' · ') + esc(m.title) + '</h3>' +
          '<p>' + ls.length + ' lessons (' + core + ' Core) · ≈ ' + (Math.round(mins / 6) / 10) + ' h</p>' +
          '<div class="bar" role="img" aria-label="' + d + ' of ' + ls.length + ' completed"><span style="width:' + pct + '%"></span></div></a>';
      });
      html += '</div>';
    });
    main.innerHTML = html + '</div>';
  }

  /* ---------------- Bookmarks & notes ---------------- */
  function bookmarks(main) {
    var st = store.state;
    var bms = Object.keys(st.bookmarks);
    var notes = Object.keys(st.notes);
    var html = '<div class="page"><h1>Bookmarks &amp; notes</h1><h2>Bookmarks</h2>' +
      (bms.length ? '<ul class="list-plain">' + bms.map(function (id) { return '<li>' + lessonLink(id) + '</li>'; }).join('') + '</ul>' : '<p class="empty">No bookmarks yet.</p>') +
      '<h2>Notes</h2>';
    if (!notes.length) html += '<p class="empty">No notes yet. Each lesson has a notes box near the end.</p>';
    notes.forEach(function (id) {
      html += '<section class="card" style="margin-bottom:12px"><h3>' + lessonLink(id) + '</h3><p style="white-space:pre-wrap;color:var(--text)">' + esc(st.notes[id]) + '</p></section>';
    });
    main.innerHTML = html + '</div>';
  }

  /* ---------------- Glossary ---------------- */
  function glossary(main, anchor) {
    var g = LP.glossary || {};
    var keys = Object.keys(g).sort(function (a, b) { return (g[a].term || a).localeCompare(g[b].term || b); });
    var html = '<div class="page"><h1>Glossary</h1><p>Terms with a dotted underline in lessons link here. Tap or hover a term to see its definition in place.</p>';
    if (!keys.length) html += '<p class="empty">The glossary fills up as lessons are written.</p>';
    html += '<dl>';
    keys.forEach(function (k) {
      var e = g[k];
      html += '<dt id="g-' + esc(encodeURIComponent(k)) + '" tabindex="-1"><strong>' + esc(e.term || k) + '</strong></dt><dd style="margin:0 0 1em">' + esc(e.def) +
        (e.lessons && e.lessons.length ? '<br><small>See: ' + e.lessons.map(lessonLink).join(', ') + '</small>' : '') + '</dd>';
    });
    main.innerHTML = html + '</dl></div>';
    if (anchor) { var el = document.getElementById(anchor); if (el) { el.scrollIntoView(); el.focus({ preventScroll: true }); } }
  }

  /* ---------------- Settings ---------------- */
  function settings(main) {
    var s = store.state.settings;
    function radios(name, opts) {
      return opts.map(function (o) {
        return '<label style="margin-right:16px;display:inline-flex;gap:6px;align-items:center;min-height:44px"><input type="radio" name="set-' + name + '" value="' + o[0] + '"' + (s[name] === o[0] ? ' checked' : '') + '> ' + o[1] + '</label>';
      }).join('');
    }
    main.innerHTML = '<div class="page"><h1>Settings</h1>' +
      (store.persistent ? '' : '<p class="notice">Browser storage is unavailable here (private mode or blocked site data). Progress is kept only until you close the page. Use Export to keep a copy.</p>') +
      '<fieldset class="form-row" style="border:0;padding:0"><legend><strong>Theme</strong></legend>' + radios('theme', [['light', 'Light'], ['dark', 'Dark'], ['system', 'Match system']]) + '</fieldset>' +
      '<fieldset class="form-row" style="border:0;padding:0"><legend><strong>Text size</strong></legend>' + radios('font', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large'], ['xl', 'Extra large']]) + '</fieldset>' +
      '<h2>Your data</h2><p>Progress, quiz results, flashcard schedule, notes and bookmarks are stored only in this browser. Nothing is sent anywhere.</p>' +
      '<div class="btn-row"><button type="button" class="btn" id="exportBtn">Export progress (.json)</button>' +
      '<label class="btn" for="importFile">Import progress…</label><input type="file" id="importFile" accept="application/json,.json" class="sr-only">' +
      '<button type="button" class="btn danger" id="resetBtn">Reset all progress</button></div>' +
      '<p id="dataStatus" role="status" aria-live="polite"></p></div>';

    main.firstElementChild.addEventListener('change', function (e) {   // page element is replaced on navigation, so no listener build-up
      var m = e.target.name && e.target.name.match(/^set-(theme|font)$/);
      if (m) { store.setSetting(m[1], e.target.value); ui.applyDisplay(); }
    });
    $('#exportBtn').addEventListener('click', function () {
      try {
        var blob = new Blob([store.exportJSON()], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'swe-study-guide-progress-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        $('#dataStatus').textContent = 'Export downloaded.';
      } catch (err) { $('#dataStatus').textContent = 'Export failed: ' + err.message; }
    });
    $('#importFile').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      if (!window.confirm('Importing replaces your current progress, notes and bookmarks in this browser. Continue?')) { e.target.value = ''; return; }
      var r = new FileReader();
      r.onload = function () {
        try {
          store.importJSON(String(r.result));
          ui.applyDisplay(); ui.renderSidebar(null); ui.renderOverall();
          $('#dataStatus').textContent = 'Progress imported.';
        } catch (err) { $('#dataStatus').textContent = 'Import failed: ' + err.message; }
        e.target.value = '';
      };
      r.onerror = function () { $('#dataStatus').textContent = 'Import failed: the file could not be read.'; };
      r.readAsText(f);
    });
    $('#resetBtn').addEventListener('click', function () {
      if (!window.confirm('Delete all progress, quiz results, flashcard schedule, notes and bookmarks in this browser? This cannot be undone. (Display settings are kept.)')) return;
      store.reset();
      ui.renderSidebar(null); ui.renderOverall();
      $('#dataStatus').textContent = 'All progress was reset.';
    });
  }

  /* ---------------- placeholders for later stages ---------------- */
  var later = {
    review: ['Review hub', 'Spaced-repetition flashcards across all lessons, a mixed review quiz weighted toward weak topics, and a timed mode. Built with the template lesson stage (quiz and flashcard engines).'],
    cheatsheets: ['Cheat sheets', 'One printable summary per module, plus a master sheet. Built after the lessons they summarise.'],
    legacy: ['Legacy → current map', 'Old APIs and behaviour from the notes mapped to current replacements (Hibernate 5→7, Spring 5→7, JUnit 4→6, Kafka ZooKeeper→KRaft, removed JVM flags). Built in the reference-pages stage.'],
    next: ['What to study next', 'Curated links to official documentation, books and courses. Built in the reference-pages stage.'],
    sources: ['Sources', 'Every PDF and web source with links and retrieval dates. Each lesson already lists its own sources at the end; the global list is built in the reference-pages stage.']
  };
  function placeholder(main, key) {
    var p = later[key];
    main.innerHTML = '<div class="page"><h1>' + esc(p[0]) + '</h1><div class="planned-box"><p><strong>Coming in a later build stage.</strong></p><p>' + esc(p[1]) + '</p></div></div>';
  }

  LP.pages = { home: home, bookmarks: bookmarks, glossary: glossary, settings: settings, placeholder: placeholder, laterKeys: Object.keys(later) };
})();
