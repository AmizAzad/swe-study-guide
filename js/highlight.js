/* ==========================================================================
   highlight.js — tiny local syntax highlighter (no third-party code).
   One combined regex per language tokenizes comments, strings, annotations,
   numbers and keywords; everything else is escaped plain text.
   Usage: LP.highlight(codeElement) where class="language-java|sql|xml|yaml|json|bash|properties|text".
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP = window.LP || {};

  function words(list) { return '\\b(?:' + list.split(' ').join('|') + ')\\b'; }

  var JAVA_KW = 'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while var record sealed permits non-sealed yield true false null';
  var SQL_KW = 'select from where and or not insert into values update set delete create table index primary key foreign references unique join left right inner outer full cross on group by order having limit offset as distinct union all exists in is null begin commit rollback transaction isolation level read committed uncommitted repeatable serializable for share nowait skip locked with case when then else end count sum avg min max over partition alter drop truncate view returning default check constraint asc desc between like';

  var LANGS = {
    java: [
      ['cm', '/\\*[\\s\\S]*?\\*/|//[^\\n]*'],
      ['st', '"""[\\s\\S]*?"""|"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])\''],
      ['an', '@[A-Za-z_][\\w.]*'],
      ['nu', '\\b(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|\\d[\\d_]*(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)[lLfFdD]?\\b'],
      ['kw', words(JAVA_KW)],
      ['ty', '\\b[A-Z][A-Za-z0-9_]*\\b']
    ],
    sql: [
      ['cm', '--[^\\n]*|/\\*[\\s\\S]*?\\*/'],
      ['st', '\'(?:\'\'|[^\'])*\''],
      ['nu', '\\b\\d+(?:\\.\\d+)?\\b'],
      ['kw', '(?:' + words(SQL_KW) + ')']
    ],
    xml: [
      ['cm', '<!--[\\s\\S]*?-->'],
      ['st', '"[^"]*"|\'[^\']*\''],
      ['kw', '</?[A-Za-z_][\\w:.-]*|/?>']
    ],
    yaml: [
      ['cm', '#[^\\n]*'],
      ['st', '"(?:\\\\.|[^"\\\\])*"|\'[^\']*\''],
      ['kw', '^[ \\t-]*[\\w.-]+(?=:)'],
      ['nu', '\\b\\d+(?:\\.\\d+)?\\b|\\b(?:true|false|null)\\b']
    ],
    json: [
      ['kw', '"(?:\\\\.|[^"\\\\])*"(?=\\s*:)'],
      ['st', '"(?:\\\\.|[^"\\\\])*"'],
      ['nu', '-?\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b|\\b(?:true|false|null)\\b']
    ],
    bash: [
      ['cm', '#[^\\n]*'],
      ['st', '"(?:\\\\.|[^"\\\\])*"|\'[^\']*\''],
      ['kw', '(?:^|\\s)(?:java|javac|mvn|gradle|docker|kubectl|curl|git|cd|export|echo|sudo)\\b'],
      ['an', '\\s--?[\\w-]+']
    ],
    properties: [
      ['cm', '^[ \\t]*[#!][^\\n]*'],
      ['kw', '^[ \\t]*[\\w.\\-\\[\\]]+(?=\\s*[=:])']
    ]
  };

  var compiled = {};
  function regexFor(lang) {
    if (compiled[lang]) return compiled[lang];
    var rules = LANGS[lang];
    if (!rules) return null;
    var flags = (lang === 'sql') ? 'gim' : 'gm';
    compiled[lang] = { re: new RegExp(rules.map(function (r) { return '(' + r[1] + ')'; }).join('|'), flags), names: rules.map(function (r) { return r[0]; }) };
    return compiled[lang];
  }

  function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }

  LP.highlight = function (codeEl) {
    var m = (codeEl.className || '').match(/language-([\w-]+)/);
    var lang = m && m[1];
    var rx = lang && regexFor(lang);
    if (!rx || codeEl.getAttribute('data-hl')) return;
    var src = codeEl.textContent;
    var out = '', last = 0, mt;
    rx.re.lastIndex = 0;
    while ((mt = rx.re.exec(src)) !== null) {
      if (mt[0] === '') { rx.re.lastIndex++; continue; }
      var g = 1;
      while (g < mt.length && mt[g] === undefined) g++;
      out += esc(src.slice(last, mt.index)) + '<span class="hl-' + rx.names[g - 1] + '">' + esc(mt[0]) + '</span>';
      last = mt.index + mt[0].length;
    }
    out += esc(src.slice(last));
    codeEl.innerHTML = out;
    codeEl.setAttribute('data-hl', '1');
  };
})();
