/* ==========================================================================
   lesson.js — lazy lesson loading (script injection works on file://) and
   the lesson page renderer: header, objectives, TOC + scroll-spy, sections,
   takeaways, practice tabs, notes, bookmark, completion, sources, pager.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var ui = LP.ui, C = ui.C, esc = ui.esc, $ = ui.$, $$ = ui.$$;
  var store = LP.store;

  /* ---------------- loading ---------------- */
  var cache = {}, pending = {};
  /* Dev flag: index.html?dev=1 lets authors preview lessons not yet marked built. */
  var DEV = /[?&]dev=1(?:&|$)/.test(location.search);
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function pathFor(l) { return 'content/lessons/m' + pad(l.m) + '/' + l.id + '.js'; }

  LP.registerLesson = function (L) {
    cache[L.id] = L;
    if (pending[L.id]) { pending[L.id].resolve(L); delete pending[L.id]; }
  };

  function load(id) {
    if (cache[id]) return Promise.resolve(cache[id]);
    var meta = C.lesson(id);
    if (!meta || (!meta.built && !DEV)) return Promise.reject(new Error('Lesson ' + id + ' is not built yet.'));
    if (pending[id]) return pending[id].promise;
    var p = {};
    p.promise = new Promise(function (res, rej) { p.resolve = res; p.reject = rej; });
    pending[id] = p;
    var s = document.createElement('script');
    s.src = pathFor(meta);
    s.async = true;
    s.onerror = function () {
      delete pending[id];
      s.remove();
      p.reject(new Error('Could not load ' + pathFor(meta) + '. Check that the file exists next to index.html.'));
    };
    s.onload = function () {
      if (pending[id]) {                       // script ran but did not register
        delete pending[id];
        p.reject(new Error(pathFor(meta) + ' loaded but did not call LP.registerLesson for id ' + id + '.'));
      }
    };
    document.head.appendChild(s);
    return p.promise;
  }

  LP.lessons = { load: load, cached: function (id) { return cache[id] || null; } };

  /* ---------------- rendering helpers ---------------- */
  function linkList(ids) {
    return ids.map(function (i) {
      var l = C.lesson(i);
      return l ? '<a href="#/lesson/' + esc(i) + '">' + esc(i) + ' ' + esc(l.t) + '</a>' : esc(i);
    }).join(', ');
  }

  function header(meta) {
    var mod = C.module(meta.m);
    var h = '<p class="breadcrumb"><a href="#/">Home</a> › ' +
      (meta.m === 0 ? '' : 'M' + meta.m + ' ') + esc(mod ? mod.title : '') + ' › ' + esc(meta.id) + '</p>' +
      '<h1 id="lesson-title">' + esc(meta.full || meta.t) + '</h1>' +
      '<div class="lesson-meta"><span class="badge tier-' + esc(meta.tier) + '">' + C.tierName(meta.tier) + '</span>' +
      '<span>≈ ' + esc(meta.min) + ' min</span>' +
      (store.isDone(meta.id) ? '<span class="badge done">✓ Completed</span>' : '') +
      (store.isWeak(meta.id) ? '<span class="badge tier-E">⚑ Review suggested</span>' : '') + '</div>';
    if ((meta.pre && meta.pre.length) || (meta.rel && meta.rel.length)) {
      h += '<p class="prereqs">' +
        (meta.pre && meta.pre.length ? 'Before this: ' + linkList(meta.pre) + '. ' : '') +
        (meta.rel && meta.rel.length ? 'Helpful background (covered later): ' + linkList(meta.rel) + '.' : '') + '</p>';
    }
    return h;
  }

  function pager(meta) {
    var p = C.prev(meta.id), n = C.next(meta.id);
    return '<nav class="pager" aria-label="Lesson navigation">' +
      (p ? '<a class="prev" href="#/lesson/' + esc(p.id) + '" rel="prev"><span class="dir">‹ Previous</span>' + esc(p.id) + ' ' + esc(p.t) + '</a>' : '<span></span>') +
      (n ? '<a class="next" href="#/lesson/' + esc(n.id) + '" rel="next"><span class="dir">Next ›</span>' + esc(n.id) + ' ' + esc(n.t) + '</a>' : '<span></span>') +
      '</nav>';
  }

  function tocHtml(L) {
    var items = (L.sections || []).map(function (s) { return { id: s.id, t: s.title }; });
    if (L.takeaways && L.takeaways.length) items.push({ id: 'takeaways', t: 'Key takeaways' });
    if (hasPractice(L)) items.push({ id: 'practice', t: 'Practice' });
    items.push({ id: 'notes', t: 'Notes & sources' });
    return '<ol>' + items.map(function (i) { return '<li><a href="#' + esc(i.id) + '" data-toc="' + esc(i.id) + '">' + esc(i.t) + '</a></li>'; }).join('') + '</ol>';
  }

  function hasPractice(L) { return (L.quiz && L.quiz.length) || (L.flashcards && L.flashcards.length) || (L.exercises && L.exercises.length); }

  function practiceHtml(L) {
    if (!hasPractice(L)) return '';
    var tabs = [];
    if (L.quiz && L.quiz.length) tabs.push({ k: 'quiz', t: 'Quiz (' + L.quiz.length + ')' });
    if (L.flashcards && L.flashcards.length) tabs.push({ k: 'cards', t: 'Flashcards (' + L.flashcards.length + ')' });
    if (L.exercises && L.exercises.length) tabs.push({ k: 'ex', t: 'Exercises (' + L.exercises.length + ')' });
    var h = '<section aria-labelledby="practice"><h2 id="practice">Practice</h2><div class="tabs"><div role="tablist" aria-label="Practice type">';
    tabs.forEach(function (t, i) {
      h += '<button role="tab" type="button" id="tab-' + t.k + '" aria-controls="panel-' + t.k + '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' + esc(t.t) + '</button>';
    });
    h += '</div>';
    tabs.forEach(function (t, i) {
      h += '<div role="tabpanel" id="panel-' + t.k + '" aria-labelledby="tab-' + t.k + '"' + (i === 0 ? '' : ' hidden') + ' tabindex="0"></div>';
    });
    return h + '</div></section>';
  }

  function exercisesHtml(L) {
    return (L.exercises || []).map(function (e, i) {
      return '<div class="callout"><span class="callout-title">Exercise ' + (i + 1) + '</span>' + e.prompt +
        (e.hint ? '<details class="deeper"><summary>Hint</summary><div>' + e.hint + '</div></details>' : '') +
        '<details class="deeper"><summary>Show solution</summary><div>' + e.solution + '</div></details></div>';
    }).join('');
  }

  function sourcesHtml(L) {
    if (!L.sources || !L.sources.length) return '<p class="empty">No sources listed.</p>';
    return '<ul class="sources">' + L.sources.map(function (s) {
      if (s.kind === 'pdf') return '<li><span class="src-kind">PDF</span> ' + esc(s.file) + (s.pages ? ', p. ' + esc(s.pages) : '') + (s.note ? ' (' + esc(s.note) + ')' : '') + '</li>';
      if (s.kind === 'web') return '<li><span class="src-kind">Web</span> <a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.title) + '</a>' + (s.publisher ? ', ' + esc(s.publisher) : '') + (s.retrieved ? ' (retrieved ' + esc(s.retrieved) + ')' : '') + '</li>';
      return '<li><span class="src-kind">' + esc(s.kind || 'Note') + '</span> ' + esc(s.title || '') + (s.note ? ': ' + esc(s.note) : '') + '</li>';
    }).join('') + '</ul>';
  }

  function toolsHtml(meta) {
    var done = store.isDone(meta.id), bm = store.isBookmarked(meta.id);
    return '<section class="lesson-tools" aria-labelledby="notes"><h2 id="notes">Notes &amp; sources</h2>' +
      '<div class="btn-row no-print">' +
      /* Only written lessons can be completed (statechart rule CompleteOnlyIfWritten). */
      (meta.built ? '<button type="button" class="btn ' + (done ? '' : 'primary') + '" id="doneBtn" aria-pressed="' + done + '">' + (done ? '✓ Completed (undo)' : 'Mark lesson complete') + '</button>' : '') +
      '<button type="button" class="btn" id="bmBtn" aria-pressed="' + bm + '">' + (bm ? '★ Bookmarked' : '☆ Bookmark') + '</button>' +
      '<button type="button" class="btn" id="printBtn">Print</button></div>' +
      '<div class="notes no-print"><label for="noteBox">My notes for this lesson</label>' +
      '<textarea id="noteBox" placeholder="Write your own summary, questions or links…"></textarea>' +
      '<p class="hint" id="noteStatus" aria-live="polite">' + (store.persistent ? 'Notes save automatically in this browser.' : 'Storage unavailable: notes will be lost when you close the page.') + '</p></div>' +
      '<h3>Sources</h3><div id="sourcesBox"></div></section>';
  }

  /* ---------------- planned (not yet built) lesson ---------------- */
  function renderPlanned(main, meta) {
    main.innerHTML = '<article class="lesson-grid"><div>' + header(meta) +
      '<div class="planned-box"><p><strong>This lesson is planned but not written yet.</strong> It is in the approved outline and will be added in a later build stage.</p>' +
      '<p>You can still bookmark it or keep notes here.</p></div>' +
      toolsHtml(meta) + pager(meta) + '</div></article>';
    $('#sourcesBox').innerHTML = '<p class="empty">Sources are added when the lesson is written.</p>';
    wireTools(meta);
  }

  /* ---------------- full lesson ---------------- */
  function renderLesson(main, meta, L, opts) {
    var body = '';
    if (L.objectives && L.objectives.length) {
      body += '<aside class="callout objectives" aria-label="Learning objectives"><span class="callout-title">🎯 By the end you can</span><ul>' +
        L.objectives.map(function (o) { return '<li>' + o + '</li>'; }).join('') + '</ul></aside>';
    }
    body += '<details class="lesson-toc-inline"><summary>On this page</summary><nav class="toc" aria-label="On this page">' + tocHtml(L) + '</nav></details>';
    (L.sections || []).forEach(function (s, si) {
      var ws = s.widgets || (s.widget ? [s.widget] : []);
      body += '<section aria-labelledby="' + esc(s.id) + '"><h2 id="' + esc(s.id) + '">' + esc(s.title) + '</h2>' + s.html +
        ws.map(function (w, wi) { return '<div class="widget-slot" data-widget-ref="' + si + ':' + wi + '"></div>'; }).join('') + '</section>';
    });
    if (L.takeaways && L.takeaways.length) {
      body += '<aside class="callout takeaways" aria-labelledby="takeaways"><span class="callout-title" id="takeaways">✅ Key takeaways</span><ul>' +
        L.takeaways.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></aside>';
    }
    body += practiceHtml(L);

    main.innerHTML = '<article class="lesson-grid" aria-labelledby="lesson-title"><div class="lesson-body">' + header(meta) + body + toolsHtml(meta) + pager(meta) + '</div>' +
      '<aside class="lesson-toc-side" aria-label="On this page"><p class="toc-title">On this page</p><nav class="toc">' + tocHtml(L) + '</nav></aside></article>';

    $('#sourcesBox').innerHTML = sourcesHtml(L);
    ui.enhanceCode(main);
    ui.enhanceGlossary(main);
    initTabs(main, L, meta);
    mountWidgets(main, L);
    wireTools(meta);
    initScrollSpy(main);
    if (opts && opts.restoreScroll) window.scrollTo(0, opts.restoreScroll);
  }

  function initTabs(main, L, meta) {
    var tabs = $$('[role="tab"]', main);
    if (!tabs.length) return;
    function fill(k) {
      var panel = $('#panel-' + k);
      if (panel.getAttribute('data-filled')) return;
      panel.setAttribute('data-filled', '1');
      if (k === 'ex') { panel.innerHTML = exercisesHtml(L); ui.enhanceCode(panel); ui.enhanceGlossary(panel); }
      else if (k === 'quiz') {
        if (LP.quiz) LP.quiz.mount(panel, L, meta); else panel.innerHTML = '<p class="empty">The quiz engine arrives with the template lesson build stage.</p>';
      } else if (k === 'cards') {
        if (LP.cards) LP.cards.mount(panel, L, meta); else panel.innerHTML = '<p class="empty">The flashcard engine arrives with the template lesson build stage.</p>';
      }
    }
    function select(tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        $('#' + t.getAttribute('aria-controls')).hidden = !on;
      });
      fill(tab.id.replace('tab-', ''));
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') j = 0;
        if (e.key === 'End') j = tabs.length - 1;
        if (j !== null) { e.preventDefault(); tabs[j].focus(); select(tabs[j]); }
      });
    });
    fill(tabs[0].id.replace('tab-', ''));
  }

  /* Widgets are lazy-loaded: spec {type:'sim', name:'hashmap'} -> js/widgets/sim-hashmap.js,
     spec {type:'codecompare'} -> js/widgets/codecompare.js; each registers LP.widgets[key]. */
  var scriptCache = {};
  function loadScript(src) {
    if (scriptCache[src]) return scriptCache[src];
    scriptCache[src] = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = function () { res(); };
      s.onerror = function () { delete scriptCache[src]; s.remove(); rej(new Error('Could not load ' + src)); };
      document.head.appendChild(s);
    });
    return scriptCache[src];
  }
  LP.loadScript = loadScript;

  /* Specs are live objects from the lesson file (so they may contain functions, e.g. calculators). */
  function mountWidgets(main, L) {
    LP.widgets = LP.widgets || {};
    $$('.widget-slot', main).forEach(function (slot) {
      var ref = (slot.getAttribute('data-widget-ref') || '').split(':');
      var sec = L.sections[+ref[0]];
      var spec = sec && (sec.widgets ? sec.widgets[+ref[1]] : sec.widget);
      if (!spec) return;
      var key = spec.type === 'sim' ? 'sim-' + spec.name : spec.type;
      slot.innerHTML = '<p class="empty" role="status">Loading interactive element…</p>';
      var ready = LP.widgets[key] ? Promise.resolve() : loadScript('js/widgets/' + key + '.js');
      ready.then(function () {
        var w = LP.widgets[key];
        if (!w || !w.mount) throw new Error('widget "' + key + '" did not register');
        slot.innerHTML = '';
        w.mount(slot, spec);
      }).catch(function (e) {
        slot.innerHTML = '<p class="notice">This interactive element failed to start: ' + esc(e.message) + '</p>';
      });
    });
  }

  function wireTools(meta) {
    var doneBtn = $('#doneBtn'), bmBtn = $('#bmBtn'), note = $('#noteBox'), status = $('#noteStatus');
    if (doneBtn) doneBtn.addEventListener('click', function () {
      var now = !store.isDone(meta.id);
      store.setDone(meta.id, now);
      doneBtn.setAttribute('aria-pressed', String(now));
      doneBtn.textContent = now ? '✓ Completed (undo)' : 'Mark lesson complete';
      doneBtn.classList.toggle('primary', !now);
      ui.toast(now ? 'Lesson marked complete.' : 'Lesson marked not complete.');
      ui.renderSidebar(meta.id); ui.renderOverall();
    });
    if (bmBtn) bmBtn.addEventListener('click', function () {
      var on = store.toggleBookmark(meta.id);
      bmBtn.setAttribute('aria-pressed', String(on));
      bmBtn.textContent = on ? '★ Bookmarked' : '☆ Bookmark';
      ui.toast(on ? 'Bookmarked.' : 'Bookmark removed.');
    });
    var pb = $('#printBtn'); if (pb) pb.addEventListener('click', function () { window.print(); });
    if (note) {
      note.value = store.getNote(meta.id);
      var t;
      note.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(function () {
          store.setNote(meta.id, note.value);
          if (store.persistent) status.textContent = 'Saved ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '.';
        }, 400);
      });
    }
  }

  var spyObserver = null;
  function initScrollSpy(main) {
    if (spyObserver) spyObserver.disconnect();
    if (!('IntersectionObserver' in window)) return;
    var links = $$('.lesson-toc-side a[data-toc]', main);
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('data-toc')] = a; });
    spyObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          links.forEach(function (a) { a.classList.remove('active'); a.removeAttribute('aria-current'); });
          map[en.target.id].classList.add('active');
          map[en.target.id].setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-15% 0px -75% 0px' });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) spyObserver.observe(el); });
  }

  /* In-page TOC links must not change the route hash: scroll instead. */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-toc]');
    if (!a) return;
    e.preventDefault();
    var target = document.getElementById(a.getAttribute('data-toc'));
    if (target) {
      target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
    var inline = a.closest('details.lesson-toc-inline'); if (inline) inline.open = false;
  });

  LP.lessonPage = {
    render: function (main, id, opts) {
      var meta = C.lesson(id);
      if (!meta) {
        main.innerHTML = '<div class="page"><h1>Lesson not found</h1><p>There is no lesson with id “' + esc(id) + '”. <a href="#/">Go to Home</a>.</p></div>';
        return;
      }
      store.setLast(id, 0);
      if (!meta.built && !DEV) { renderPlanned(main, meta); return; }
      main.innerHTML = '<div class="page"><p role="status">Loading lesson ' + esc(id) + '…</p></div>';
      load(id).then(function (L) {
        if (location.hash !== '#/lesson/' + id) return;      // user navigated away meanwhile
        renderLesson(main, meta, L, opts);
        ui.updateReadBar();
      }, function (err) {
        main.innerHTML = '<div class="page"><h1>Could not load this lesson</h1><p class="notice">' + esc(err.message) + '</p>' +
          '<p><button type="button" class="btn" id="retryBtn">Try again</button> <a href="#/">Back to Home</a></p></div>';
        $('#retryBtn').addEventListener('click', function () { LP.lessonPage.render(main, id, opts); });
      });
    }
  };
})();
