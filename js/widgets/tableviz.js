/* ==========================================================================
   tableviz.js — W8 tables with highlighted rows/cells, optionally stepped.
   spec: { type:'tableviz', title, intro?, frames:[ {
            caption,
            tables:[ { title?, columns:['id','name'], rows:[[1,'Ann'],[2,null]],
                       mark?: { rows:{ 0:'match', 1:'del' }, cells:{ '1,1':'null' } } } ] } ] }
   Marks: match | add | del | null | key | warn. Each mark also shows a text tag,
   so meaning never depends on colour alone. null values render as NULL.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP, esc = LP.ui.esc;
  var TAG = { match: 'match', add: 'added', del: 'removed', null: 'null', key: 'key', warn: 'check' };
  var n = 0;
  function cell(v) { return v === null || v === undefined ? '<span class="tv-null">NULL</span>' : esc(v); }
  function tableHtml(t) {
    var mark = t.mark || {}, rm = mark.rows || {}, cm = mark.cells || {};
    return '<div class="tv-table">' + (t.title ? '<p class="tv-title">' + esc(t.title) + '</p>' : '') +
      '<div class="table-wrap" tabindex="0"><table><thead><tr>' + t.columns.map(function (c) { return '<th scope="col">' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      t.rows.map(function (r, ri) {
        var m = rm[ri];
        return '<tr' + (m ? ' class="tv-' + m + '"' : '') + '>' + r.map(function (v, ci) {
          var c = cm[ri + ',' + ci];
          return '<td' + (c ? ' class="tv-' + c + '"' : '') + '>' + cell(v) + (ci === r.length - 1 && m ? ' <span class="tv-tag">' + TAG[m] + '</span>' : '') + (c && !(c === 'null' && (v === null || v === undefined)) ? ' <span class="tv-tag">' + TAG[c] + '</span>' : '') + '</td>';
        }).join('') + '</tr>';
      }).join('') + (t.rows.length ? '' : '<tr><td colspan="' + t.columns.length + '" class="empty">(no rows)</td></tr>') + '</tbody></table></div></div>';
  }
  function mount(slot, spec) {
    var id = 'tv' + (++n);
    slot.innerHTML = '<figure class="widget tableviz" aria-labelledby="' + id + '-t">' +
      '<figcaption class="widget-title" id="' + id + '-t">' + esc(spec.title || '') + '</figcaption>' +
      (spec.intro ? '<div class="widget-intro">' + spec.intro + '</div>' : '') +
      '<div class="tv-stage"></div><div class="stepper-caption" aria-live="polite"></div></figure>';
    var fig = slot.firstChild;
    function show(i) {
      var f = spec.frames[i];
      fig.querySelector('.tv-stage').innerHTML = f.tables.map(tableHtml).join('');
      fig.querySelector('.stepper-caption').innerHTML = f.caption || '';
    }
    if (spec.frames.length > 1) LP.ui.player(fig, { count: spec.frames.length, show: show, label: spec.title });
    else show(0);
  }
  LP.widgets = LP.widgets || {};
  LP.widgets.tableviz = { mount: mount };
})();
