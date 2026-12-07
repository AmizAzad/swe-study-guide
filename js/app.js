/* ==========================================================================
   app.js — hash router and app start-up.
   Routes:  #/  #/lesson/<id>[?resume]  #/review  #/bookmarks  #/glossary[#g-term]
            #/settings  #/cheatsheets  #/legacy  #/next  #/sources
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var ui = LP.ui, $ = ui.$, esc = ui.esc;
  var store = LP.store;
  var main = $('#main');
  var firstRoute = true;
  var currentLesson = null;

  function parse() {
    var h = location.hash.replace(/^#/, '') || '/';
    var anchor = null;
    var i = h.indexOf('#');
    if (i >= 0) { anchor = decodeURIComponent(h.slice(i + 1)); h = h.slice(0, i); }
    var q = '';
    var j = h.indexOf('?');
    if (j >= 0) { q = h.slice(j + 1); h = h.slice(0, j); }
    var parts = h.split('/').filter(Boolean);
    return { parts: parts, query: q, anchor: anchor };
  }

  var TITLES = { review: 'Review hub', bookmarks: 'Bookmarks & notes', glossary: 'Glossary', settings: 'Settings',
    cheatsheets: 'Cheat sheets', legacy: 'Legacy → current map', next: 'What to study next', sources: 'Sources' };

  function route() {
    var r = parse();
    var page = r.parts[0] || '';
    ui.hideTip();
    ui.closeDrawer(false);
    currentLesson = null;
    var restore = 0;

    if (page === 'lesson' && r.parts[1]) {
      var id = r.parts[1];
      currentLesson = id;
      var last = store.state.last;
      if (r.query === 'resume' && last && last.id === id) restore = last.scroll || 0;
      var meta = ui.C.lesson(id);
      document.title = (meta ? id + ' ' + meta.t : 'Lesson') + ' · SWE Study Guide';
      ui.renderSidebar(id);
      LP.lessonPage.render(main, id, { restoreScroll: restore });
    } else {
      ui.renderSidebar(null);
      if (page === '') { document.title = 'SWE Study Guide'; LP.pages.home(main); }
      else if (page === 'bookmarks') LP.pages.bookmarks(main);
      else if (page === 'glossary') LP.pages.glossary(main, r.anchor);
      else if (page === 'settings') LP.pages.settings(main);
      else if (page === 'review' && LP.review) LP.review.render(main);
      else if (LP.pages.laterKeys.indexOf(page) >= 0) LP.pages.placeholder(main, page);
      else main.innerHTML = '<div class="page"><h1>Page not found</h1><p>Nothing lives at “' + esc(location.hash) + '”. <a href="#/">Go to Home</a>.</p></div>';
      if (TITLES[page]) document.title = TITLES[page] + ' · SWE Study Guide';
    }

    if (!restore && !(page === 'glossary' && r.anchor)) window.scrollTo(0, 0);
    ui.renderOverall();
    ui.updateReadBar();
    if (!firstRoute) main.focus({ preventScroll: true });      // move screen-reader focus to new content
    firstRoute = false;
  }

  /* Remember the reading position in the current lesson (for "Continue"). */
  var scrollTimer = null;
  window.addEventListener('scroll', function () {
    if (!currentLesson || scrollTimer) return;
    scrollTimer = setTimeout(function () {
      scrollTimer = null;
      if (currentLesson) store.setLast(currentLesson, window.scrollY);
    }, 1000);
  }, { passive: true });

  /* Printing: open every collapsed "Go deeper"/solution so print shows them; restore afterwards.
     (print.css also uses ::details-content for browsers that support it.) */
  var openedForPrint = [];
  window.addEventListener('beforeprint', function () {
    openedForPrint = Array.prototype.filter.call(document.querySelectorAll('#main details:not([open])'), function (d) { d.open = true; return true; });
  });
  window.addEventListener('afterprint', function () { openedForPrint.forEach(function (d) { d.open = false; }); openedForPrint = []; });

  function flush() { store.flush(); }
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });

  /* Report unexpected script errors visibly instead of failing silently. */
  window.addEventListener('error', function (e) {
    if (e && e.message) ui.toast('Something went wrong: ' + e.message, 5000);
  });

  ui.initDisplayMenu();
  ui.initDrawer();
  ui.initReadBar();
  ui.initGlossary();
  LP.search.init();
  window.addEventListener('hashchange', route);
  route();
  store.warnIfUnavailable();
})();
