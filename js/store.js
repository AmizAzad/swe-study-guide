/* ==========================================================================
   store.js — persistent learner state in localStorage (one versioned blob).
   Every storage access is wrapped in try/catch; if storage is unavailable the
   app keeps working with in-memory state and tells the learner once.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP = window.LP || {};
  var KEY = 'swe-guide:v1';
  var VERSION = 1;

  function fresh() {
    return {
      v: VERSION,
      completed: {},          // lessonId -> ISO date
      last: null,             // { id, at, scroll }
      quiz: {},               // lessonId -> { attempts: [{score,total,at,wrong:[]}], misses: {itemId:n} }
      cards: {},              // cardKey -> { box: 1..5, due: ISO date }
      notes: {},              // lessonId -> text
      bookmarks: {},          // lessonId -> ISO date
      settings: { theme: 'system', font: 'm' }
    };
  }

  var state = fresh();
  var persistent = true;
  var warned = false;
  var saveTimer = null;
  var listeners = [];

  function isObj(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }

  /* Accept only the shape we expect; drop anything else. */
  function sanitize(raw) {
    var s = fresh();
    if (!isObj(raw)) return s;
    ['completed', 'quiz', 'cards', 'notes', 'bookmarks'].forEach(function (k) {
      if (isObj(raw[k])) s[k] = raw[k];
    });
    if (isObj(raw.last) && typeof raw.last.id === 'string') s.last = raw.last;
    if (isObj(raw.settings)) {
      if (['light', 'dark', 'system'].indexOf(raw.settings.theme) >= 0) s.settings.theme = raw.settings.theme;
      if (['s', 'm', 'l', 'xl'].indexOf(raw.settings.font) >= 0) s.settings.font = raw.settings.font;
    }
    Object.keys(s.notes).forEach(function (k) { if (typeof s.notes[k] !== 'string') delete s.notes[k]; });
    return s;
  }

  function load() {
    try {
      var txt = window.localStorage.getItem(KEY);
      state = txt ? sanitize(JSON.parse(txt)) : fresh();
    } catch (e) {
      persistent = false;
      state = fresh();
    }
  }

  function writeNow() {
    saveTimer = null;
    if (!persistent) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      persistent = false;
      warnOnce();
    }
  }

  function save() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(writeNow, 250);
    listeners.forEach(function (fn) { try { fn(state); } catch (e) { /* listener error must not break saving */ } });
  }

  function warnOnce() {
    if (warned) return;
    warned = true;
    if (LP.ui && LP.ui.toast) LP.ui.toast('Browser storage is unavailable, so progress will not be saved after you close this page.', 6000);
  }

  function today() { return new Date().toISOString(); }

  LP.store = {
    get state() { return state; },
    get persistent() { return persistent; },
    load: load,
    save: save,
    flush: function () { if (saveTimer) { clearTimeout(saveTimer); writeNow(); } },
    onChange: function (fn) { listeners.push(fn); },
    warnIfUnavailable: function () { if (!persistent) warnOnce(); },

    /* ---- progress ---- */
    isDone: function (id) { return !!state.completed[id]; },
    setDone: function (id, done) {
      if (done) state.completed[id] = today(); else delete state.completed[id];
      save();
    },
    setLast: function (id, scroll) {
      state.last = { id: id, at: today(), scroll: Math.max(0, Math.round(scroll || 0)) };
      save();
    },

    /* ---- notes & bookmarks ---- */
    getNote: function (id) { return state.notes[id] || ''; },
    setNote: function (id, text) {
      if (text && text.trim()) state.notes[id] = String(text).slice(0, 20000); else delete state.notes[id];
      save();
    },
    isBookmarked: function (id) { return !!state.bookmarks[id]; },
    toggleBookmark: function (id) {
      if (state.bookmarks[id]) delete state.bookmarks[id]; else state.bookmarks[id] = today();
      save();
      return !!state.bookmarks[id];
    },

    /* ---- quiz results ---- */
    /* askedIds: every item asked in this attempt. An item answered correctly has its miss
       count cleared, so a 100% attempt always clears the weak flag (statechart rule
       PerfectQuizClearsFlag). Misses only build up across attempts while you keep missing. */
    recordQuiz: function (id, score, total, wrongIds, askedIds) {
      var q = state.quiz[id] || (state.quiz[id] = { attempts: [], misses: {} });
      var wrong = wrongIds || [];
      q.attempts.push({ score: score, total: total, at: today(), wrong: wrong });
      if (q.attempts.length > 20) q.attempts.shift();
      (askedIds || []).forEach(function (a) { if (wrong.indexOf(a) < 0) delete q.misses[a]; });
      wrong.forEach(function (w) { q.misses[w] = (q.misses[w] || 0) + 1; });
      save();
    },
    lastScore: function (id) {
      var q = state.quiz[id];
      if (!q || !q.attempts.length) return null;
      var a = q.attempts[q.attempts.length - 1];
      return a.total ? a.score / a.total : null;
    },
    /* Weak = latest score < 70 % or any item missed twice or more. */
    isWeak: function (id) {
      var q = state.quiz[id];
      if (!q || !q.attempts.length) return false;
      var s = LP.store.lastScore(id);
      if (s !== null && s < 0.7) return true;
      return Object.keys(q.misses).some(function (k) { return q.misses[k] >= 2; });
    },

    /* ---- flashcards (Leitner) ---- */
    getCard: function (key) { return state.cards[key] || null; },
    setCard: function (key, box, due) { state.cards[key] = { box: box, due: due }; save(); },

    /* ---- settings ---- */
    setSetting: function (k, v) { state.settings[k] = v; save(); },

    /* ---- export / import / reset ---- */
    exportJSON: function () {
      return JSON.stringify({ app: 'swe-study-guide', exported: today(), data: state }, null, 2);
    },
    importJSON: function (text) {
      var parsed = JSON.parse(text);            // throws on invalid JSON; caller reports
      var data = isObj(parsed) && isObj(parsed.data) ? parsed.data : parsed;
      if (!isObj(data) || (data.v !== undefined && data.v !== VERSION)) throw new Error('This file is not a progress export from this guide.');
      state = sanitize(data);
      writeNow();
      save();
    },
    reset: function () {
      var keep = state.settings;
      state = fresh();
      state.settings = keep;
      writeNow();
      save();
    }
  };

  load();
})();
