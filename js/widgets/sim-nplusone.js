/* ==========================================================================
   sim-nplusone.js — W3 simulator: the N+1 select problem and its fixes (lesson 12.5).
   Data: N departments, E employees each. Every statement count, and the SQL text shown, comes
   from real runs of Hibernate 7.4.15 (Spring Boot 4.2.0) on PostgreSQL 17, counted with a
   Hibernate StatementInspector (2026-12-10), for N = 1, 3, 10, 37, 100, 250 and E = 0, 1, 5, 20:
     lazy collection loop / EAGER collection query      1 + N
     lazy or EAGER @ManyToOne, list employees            1 + (number of departments referenced)
     JOIN FETCH / @EntityGraph / DTO projection          1
     batch fetching, batch size b                         1 + ceil(N / b)   (one "= any (?)" per batch)
     @Fetch(SUBSELECT)                                    2
   "Rows read" is what the statements return, derived from the SQL (inner vs left joins).
   See tests/e2e/sim-nplusone.test.js.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var esc = LP.ui.esc;
  var BATCH = [2, 5, 10, 16, 25, 32, 50, 100];

  var SQL = {
    dept: 'select d1_0.id,d1_0.name from department d1_0',
    empOfDept: 'select e1_0.department_id,e1_0.id,e1_0.name,e1_0.salary from employee e1_0 where e1_0.department_id=?',
    allEmp: 'select e1_0.id,e1_0.department_id,e1_0.name,e1_0.salary from employee e1_0',
    deptById: 'select d1_0.id,d1_0.name from department d1_0 where d1_0.id=?',
    eagerEmp: 'select ee1_0.id,ee1_0.department_id,ee1_0.name from employee ee1_0',
    eagerDept: 'select de1_0.id,de1_0.name from department de1_0',
    joinFetch: 'select d1_0.id,e1_0.department_id,e1_0.id,e1_0.name,e1_0.salary,d1_0.name from department d1_0 join employee e1_0 on d1_0.id=e1_0.department_id',
    graph: "select d1_0.id,e1_0.department_id,e1_0.id,e1_0.name,e1_0.salary,d1_0.name from department d1_0 left join employee e1_0 on d1_0.id=e1_0.department_id where d1_0.name like ? escape '\\'",
    batch: 'select e1_0.department_id,e1_0.id,e1_0.name,e1_0.salary from employee e1_0 where e1_0.department_id = any (?)',
    subDept: 'select ds1_0.id,ds1_0.name from department ds1_0',
    sub: 'select e1_0.department_id,e1_0.id,e1_0.name,e1_0.salary from employee e1_0 where e1_0.department_id in (select ds1_0.id from department ds1_0)',
    dto: 'select d1_0.name,count(e1_0.id) from department d1_0 left join employee e1_0 on d1_0.id=e1_0.department_id group by d1_0.id,d1_0.name order by d1_0.id'
  };

  var MODES = {
    lazy: { label: 'Lazy @OneToMany, loop over departments (N+1)',
      code: 'for (Department d : deptRepo.findAll())\n    total += d.getEmployees().size();   // each call loads one collection',
      why: 'One query loads the departments. Each getEmployees() then initializes one lazy collection with its own SELECT.' },
    lazyToOne: { label: 'Lazy @ManyToOne, list employees, read department name (N+1)',
      code: 'for (Employee e : em.createQuery("select e from Employee e", Employee.class).getResultList())\n    names.add(e.getDepartment().getName());  // proxy initialized on first access',
      why: 'Each department proxy is loaded on first access. A department already in the persistence context is not loaded again, so the count is 1 + the number of distinct departments.' },
    eagerToOne: { label: 'EAGER @ManyToOne (the JPA default), JPQL "select e from Employee e"',
      code: '@ManyToOne                          // fetch defaults to EAGER\nDepartment department;\n\nem.createQuery("select e from EmployeeEager e", EmployeeEager.class).getResultList();\n// nothing else touched: the extra selects happen anyway',
      why: 'The JPQL query does not join the department, but EAGER means it must be loaded now, so Hibernate issues secondary selects, one per distinct department. EAGER moved the N+1 into the query itself.' },
    eagerCollection: { label: 'EAGER @OneToMany, JPQL "select d from Department d"',
      code: '@OneToMany(fetch = FetchType.EAGER)\n@JoinColumn(name = "department_id")\nList<Employee> employees;\n\nem.createQuery("select d from DepartmentEager d", DepartmentEager.class).getResultList();',
      why: 'The query returns departments only; Hibernate then loads every EAGER collection with one SELECT per department.' },
    joinFetch: { label: 'JOIN FETCH in JPQL',
      code: '@Query("select d from Department d join fetch d.employees")\nList<Department> findAllWithEmployees();',
      why: 'One statement with an inner join. Each department row is repeated once per employee (Hibernate de-duplicates the parents in memory). Departments with no employees disappear: use left join fetch to keep them.' },
    graph: { label: '@EntityGraph(attributePaths = "employees")',
      code: '@EntityGraph(attributePaths = "employees")\nList<Department> findByNameStartingWith(String prefix);',
      why: 'Spring Data passes the graph as a fetch graph, so Hibernate adds a left join to the same query: one statement, and empty departments are kept.' },
    batch: { label: 'Batch fetching (@BatchSize / default_batch_fetch_size)',
      code: 'spring.jpa.properties.hibernate.default_batch_fetch_size=16\n// or @BatchSize(size = 16) on the collection\nfor (Department d : deptRepo.findAll())\n    total += d.getEmployees().size();   // same loop as the N+1 version',
      why: 'When one lazy collection is needed, Hibernate also loads the collections of up to b-1 other departments already in the persistence context, with one "= any (?)" array parameter on PostgreSQL.' },
    subselect: { label: '@Fetch(FetchMode.SUBSELECT) on the collection',
      code: '@OneToMany\n@JoinColumn(name = "department_id")\n@Fetch(FetchMode.SUBSELECT)\nList<Employee> employees;',
      why: 'Touching the first collection loads all of them with one statement that repeats the original query as a subquery.' },
    dto: { label: 'DTO projection (record + constructor expression)',
      code: 'record DeptSummary(String name, long headcount) {}\n\n@Query("select new g12b.DeptSummary(d.name, count(e)) from Department d " +\n       "left join d.employees e group by d.id, d.name order by d.id")\nList<DeptSummary> summaries();',
      why: 'The database does the counting and returns one small row per department. Nothing is managed, so there is nothing to lazy-load later.' }
  };

  function model(mode, n, e, b) {
    var sql = [], rows = 0, depts = n;
    function rep(s, k) { for (var i = 0; i < k; i++) sql.push(s); }
    var referenced = e > 0 ? n : 0;
    switch (mode) {
      case 'lazy': sql.push(SQL.dept); rep(SQL.empOfDept, n); rows = n + n * e; break;
      case 'lazyToOne': sql.push(SQL.allEmp); rep(SQL.deptById, referenced); rows = n * e + referenced; depts = referenced; break;
      case 'eagerToOne': sql.push(SQL.eagerEmp); rep(SQL.deptById, referenced); rows = n * e + referenced; depts = referenced; break;
      case 'eagerCollection': sql.push(SQL.eagerDept); rep(SQL.empOfDept, n); rows = n + n * e; break;
      case 'joinFetch': sql.push(SQL.joinFetch); rows = n * e; depts = e > 0 ? n : 0; break;
      case 'graph': sql.push(SQL.graph); rows = n * Math.max(e, 1); break;
      case 'batch': sql.push(SQL.dept); rep(SQL.batch, Math.ceil(n / b)); rows = n + n * e; break;
      case 'subselect': sql.push(SQL.subDept, SQL.sub); rows = n + n * e; break;
      case 'dto': sql.push(SQL.dto); rows = n; break;
      default: throw new Error('unknown mode ' + mode);
    }
    return { statements: sql.length, rows: rows, departments: depts, employees: mode === 'dto' ? 0 : n * e, sql: sql };
  }

  function mount(slot) {
    var uid = 'np' + Math.floor(Math.random() * 1e6);
    var S = { mode: 'lazy', n: 10, e: 5, b: 16 };

    slot.innerHTML =
      '<figure class="widget hm np" aria-labelledby="' + uid + '-cap">' +
      '<figcaption id="' + uid + '-cap" class="widget-title">N+1 statement counter</figcaption>' +
      '<div class="widget-controls">' +
      '<div class="hm-row"><label for="' + uid + '-mode">Fetch strategy</label><select id="' + uid + '-mode">' +
      Object.keys(MODES).map(function (k) { return '<option value="' + k + '">' + esc(MODES[k].label) + '</option>'; }).join('') + '</select></div>' +
      '<div class="hm-row">' +
      '<label for="' + uid + '-n">Departments N</label><input id="' + uid + '-n" type="number" min="1" max="500" inputmode="numeric" style="width:6em;min-height:44px">' +
      '<label for="' + uid + '-e">Employees each</label><input id="' + uid + '-e" type="number" min="0" max="20" inputmode="numeric" style="width:5em;min-height:44px">' +
      '<label for="' + uid + '-b" class="np-blabel">Batch size</label><select id="' + uid + '-b" style="flex:0 1 7em">' + BATCH.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select>' +
      '</div>' +
      '<div class="hm-row"><span>Try:</span>' +
      '<button type="button" class="btn" data-np-n="3">N = 3 (dev)</button><button type="button" class="btn" data-np-n="100">N = 100</button><button type="button" class="btn" data-np-n="500">N = 500 (prod page)</button></div>' +
      '<p class="hm-error" role="alert"></p></div>' +
      '<div class="hm-status" aria-live="polite"></div>' +
      '<div class="hm-panels"><section class="hm-panel"><h4>Your code</h4><pre style="font-size:.8em;overflow:auto;margin:0"><code class="language-java np-code"></code></pre><p class="np-why" style="font-size:.9em"></p></section>' +
      '<section class="hm-panel"><h4>SQL Hibernate sends</h4><ol class="hm-log np-sql" style="font-family:var(--font-mono);font-size:.78em;overflow-wrap:anywhere;list-style:none;padding-left:0"></ol></section></div>' +
      '<section class="hm-panel"><h4>All strategies for this data</h4><div class="table-wrap" style="margin:0"><table class="np-table" style="font-size:.85em"><thead><tr><th scope="col">Strategy</th><th scope="col">Statements</th><th scope="col">Rows read</th></tr></thead><tbody></tbody></table></div></section>' +
      '</figure>';

    function q(sel) { return slot.querySelector(sel); }
    function bar(v, max) { return '<span class="hm-meter" style="display:inline-block;vertical-align:middle;margin-left:6px;width:44px" aria-hidden="true"><span style="width:' + (max ? Math.max(2, Math.round(v * 100 / max)) : 0) + '%"></span></span>'; }
    function shortLabel(k) { return MODES[k].label.replace(/\s*\(.*\)$/, '').replace(/, JPQL.*$/, ''); }

    function render() {
      q('#' + uid + '-mode').value = S.mode; q('#' + uid + '-n').value = S.n; q('#' + uid + '-e').value = S.e; q('#' + uid + '-b').value = String(S.b);
      var showB = S.mode === 'batch';
      q('#' + uid + '-b').hidden = !showB; q('.np-blabel').hidden = !showB;
      var r = model(S.mode, S.n, S.e, S.b), m = MODES[S.mode];
      q('.hm-status').innerHTML = '<span><strong class="np-count">' + r.statements + '</strong> SQL statement' + (r.statements === 1 ? '' : 's') + '</span><span>' + r.rows + ' rows read</span>' +
        '<span>' + r.departments + ' department' + (r.departments === 1 ? '' : 's') + ' and ' + r.employees + ' employees in memory</span>';
      q('.np-code').textContent = m.code.replace('=16', '=' + S.b).replace('size = 16', 'size = ' + S.b);
      q('.np-why').textContent = m.why;
      var items = [], s = r.sql;
      var i = 0;
      while (i < s.length) {
        var j = i; while (j + 1 < s.length && s[j + 1] === s[i]) j++;
        var k = j - i + 1;
        items.push('<li>' + (k > 1 ? '<strong>× ' + k + '</strong> ' : '') + esc(s[i]) + '</li>');
        i = j + 1;
      }
      q('.np-sql').innerHTML = items.join('');
      var all = Object.keys(MODES).map(function (k) { return { k: k, r: model(k, S.n, S.e, S.b) }; });
      var maxS = Math.max.apply(null, all.map(function (x) { return x.r.statements; })), maxR = Math.max.apply(null, all.map(function (x) { return x.r.rows; }));
      q('.np-table tbody').innerHTML = all.map(function (x) {
        return '<tr' + (x.k === S.mode ? ' style="font-weight:700;background:var(--accent-soft)"' : '') + '><th scope="row" style="font-weight:inherit">' + esc(shortLabel(x.k)) + (x.k === 'batch' ? ' (b = ' + S.b + ')' : '') + '</th>' +
          '<td>' + x.r.statements + bar(x.r.statements, maxS) + '</td><td>' + x.r.rows + bar(x.r.rows, maxR) + '</td></tr>';
      }).join('');
    }
    function readNum(id, lo, hi, name) {
      var raw = String(q('#' + uid + '-' + id).value).trim();
      if (!/^\d{1,4}$/.test(raw) || +raw < lo || +raw > hi) { q('.hm-error').textContent = name + ' must be a whole number from ' + lo + ' to ' + hi + '.'; return null; }
      return +raw;
    }
    slot.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t.id === uid + '-mode') S.mode = t.value;
      if (t.id === uid + '-b') S.b = +t.value;
      if (t.id === uid + '-n') { var n = readNum('n', 1, 500, 'Departments'); if (n === null) return; S.n = n; }
      if (t.id === uid + '-e') { var e = readNum('e', 0, 20, 'Employees per department'); if (e === null) return; S.e = e; }
      q('.hm-error').textContent = '';
      render();
    });
    slot.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-np-n]');
      if (!b) return;
      S.n = +b.getAttribute('data-np-n'); q('.hm-error').textContent = ''; render();
    });
    render();

    /* test hook (used by the automated browser checks only) */
    slot.npState = function () { return { S: S, result: model(S.mode, S.n, S.e, S.b) }; };
  }

  LP.widgets = LP.widgets || {};
  LP.widgets['sim-nplusone'] = { mount: mount, model: model, modes: Object.keys(MODES) };
})();
