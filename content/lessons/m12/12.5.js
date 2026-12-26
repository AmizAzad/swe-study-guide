/* Lesson 12.5 — Fetching & N+1.
   Facts: Jakarta Persistence 3.2 spec (fetch defaults), Hibernate ORM 7.4 User Guide (fetching, batch
   and subselect fetching, performance tips), Spring Boot JpaBaseConfiguration + issue #47547 (open-in-view).
   Every statement count, SQL string, exception message and log line below comes from real runs of
   Spring Boot 4.2.0 / Hibernate 7.4.15.Final / PostgreSQL 17.11 on Temurin 25.0.5.1 (2026-12-10),
   counted with a Hibernate StatementInspector. */
LP.registerLesson({
  id: '12.5',
  title: 'Fetching & N+1',
  objectives: [
    'State the JPA fetch defaults for each association type, and why an EAGER default does not prevent extra queries.',
    'Recognise the N+1 select problem in code and predict its statement count.',
    'Fix N+1 with JOIN FETCH, an entity graph, batch fetching or a DTO projection, and compare their statements and rows.',
    'Explain <code>LazyInitializationException</code> and why open-in-view is the wrong cure.',
    'Guard against N+1 regressions with a statement-count test.'
  ],
  sections: [
    {
      id: 'defaults',
      title: 'Lazy, eager and the defaults nobody remembers',
      html: `
<p>When Hibernate loads a <code>Department</code>, it has to decide what to do about the department's employees. It can load them now, or wait until your code asks for them.
That choice is the association's <dfn data-g="fetch-type">fetch type</dfn>: <code>EAGER</code> (load now) or <code>LAZY</code> (load on first access).
A lazy collection is a placeholder that runs a SELECT the first time you touch it. A lazy <code>@ManyToOne</code> is a proxy object that holds only the id.</p>
<p>The Jakarta Persistence 3.2 specification fixes the defaults, and they are not symmetric:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Annotation</th><th scope="col">Default fetch</th><th scope="col">Typical field</th></tr></thead>
<tbody><tr><td><code>@ManyToOne</code></td><td><strong>EAGER</strong></td><td><code>Employee.department</code></td></tr>
<tr><td><code>@OneToOne</code></td><td><strong>EAGER</strong></td><td><code>User.profile</code></td></tr>
<tr><td><code>@OneToMany</code></td><td>LAZY</td><td><code>Department.employees</code></td></tr>
<tr><td><code>@ManyToMany</code></td><td>LAZY</td><td><code>Course.students</code></td></tr></tbody></table></div>
<p>The rule of thumb: associations that point at <em>one</em> row are eager, associations that point at <em>many</em> rows are lazy. The notes' annotation table (Hibernate p8) lists <code>@OneToOne</code> without mentioning that it is eager, and that omission matters, as the next section shows.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>The Hibernate user guide is blunt: EAGER fetching is almost always a bad choice. It applies to every query, it cannot be switched off per query, and it does not mean "with a join".
Map every association as <code>LAZY</code> and decide, per use case, what to fetch.</p></aside>
<pre><code class="language-java">@Entity
class Employee {
    @Id Long id;
    String name;
    @ManyToOne(fetch = FetchType.LAZY)      // override the EAGER default
    @JoinColumn(name = "department_id")
    Department department;
}

@Entity
class Department {
    @Id Long id;
    String name;
    @OneToMany(mappedBy = "department")     // LAZY by default
    List&lt;Employee&gt; employees = new ArrayList&lt;&gt;();
}</code></pre>
<p>Owning sides, <code>mappedBy</code> and cascades are covered in lesson 12.4. This lesson is about <em>when</em> the rows arrive.</p>`
    },
    {
      id: 'n-plus-one',
      title: 'The N+1 select problem, measured',
      html: `
<p>Here is the most common performance bug in JPA code. Load a list, then touch a lazy association of each element in a loop:</p>
<pre><code class="language-java">int total = 0;
for (Department d : deptRepo.findAll())          // 1 query: all departments
    total += d.getEmployees().size();           // 1 query per department</code></pre>
<p>One query loads N departments. Each <code>getEmployees()</code> then initializes one collection with its own SELECT. That is 1 + N statements: the <dfn data-g="n-plus-one">N+1 select problem</dfn>.
Each statement is fast, so none of them shows up in a slow-query log. The cost is the number of round trips.</p>
<div class="callout"><span class="callout-title">Worked example: 10 departments, 5 employees each</span>
<p>We ran the loop above on Hibernate 7.4.15 against PostgreSQL 17, counting the statements Hibernate prepared:</p>
<pre><code class="language-sql">select d1_0.id,d1_0.name from department d1_0
select e1_0.department_id,e1_0.id,e1_0.name,e1_0.salary from employee e1_0 where e1_0.department_id=?
select e1_0.department_id,e1_0.id,e1_0.name,e1_0.salary from employee e1_0 where e1_0.department_id=?
... 8 more, one per department</code></pre>
<div class="table-scroll"><table><thead><tr><th scope="col">Departments (N)</th><th scope="col">Statements</th></tr></thead>
<tbody><tr><td>3 (a developer's laptop)</td><td>4</td></tr><tr><td>10</td><td>11</td></tr><tr><td>100</td><td>101</td></tr></tbody></table></div>
<p>The same code that looks instant with 3 rows makes 101 round trips with 100. At 1 ms per round trip that is a tenth of a second spent waiting on the network, for one page.</p></div>
<h3>EAGER does not fix it; it hides it</h3>
<p>Switching the collection to EAGER does not help. With <code>@OneToMany(fetch = EAGER)</code>, the query <code>select d from Department d</code> issued <strong>11</strong> statements for 10 departments, even though our code never touched the collections.
The JPQL query only selects departments, so Hibernate fetches each eager collection with a secondary SELECT afterwards.</p>
<p>The same happens on the "one" side. With the JPA default (EAGER) on <code>Employee.department</code>, <code>select e from Employee e</code> over 50 employees issued <strong>11</strong> statements: one for the employees and one per distinct department.
A department already in the <a href="#/lesson/12.3">persistence context</a> (lesson 12.3) is not loaded twice, so the count is 1 + the number of <em>different</em> departments, not 1 + 50.
Only a direct <code>em.find(EmployeeEager.class, 1L)</code> used a join (one statement), because <code>find</code> can build its own SQL.</p>
<p>Try it below. Set N to 3, then to 500, and compare the strategies in the table.</p>`,
      widget: { type: 'sim', name: 'nplusone' }
    },
    {
      id: 'fixes',
      title: 'Four fixes, and what each one costs',
      html: `
<p>All the fixes share one idea: tell Hibernate, <em>for this use case</em>, what you need, so it can fetch it in one go. They differ in how many statements they send and how many rows they pull back.</p>
<h3>1. JOIN FETCH</h3>
<p>A <dfn data-g="join-fetch">fetch join</dfn> adds the association to the query's SQL and fills it from the same result set:</p>
<pre><code class="language-java">@Query("select d from Department d join fetch d.employees")
List&lt;Department&gt; findAllWithEmployees();</code></pre>
<pre><code class="language-sql">select d1_0.id,e1_0.department_id,e1_0.id,e1_0.name,e1_0.salary,d1_0.name
from department d1_0 join employee e1_0 on d1_0.id=e1_0.department_id</code></pre>
<p>One statement, but 50 rows: each department's columns are repeated for each of its employees. Hibernate 6 and later remove the duplicate parents in memory, so the method returned 10 departments.
Note the plain <code>join</code>: departments with no employees vanish. Write <code>left join fetch</code> to keep them.</p>
<h3>2. Entity graph</h3>
<p>An <dfn data-g="entity-graph">entity graph</dfn> names the attributes to load, without rewriting the query. Spring Data lets you attach one to any repository method:</p>
<pre><code class="language-java">@EntityGraph(attributePaths = "employees")
List&lt;Department&gt; findByNameStartingWith(String prefix);</code></pre>
<pre><code class="language-sql">select d1_0.id,e1_0.department_id,e1_0.id,e1_0.name,e1_0.salary,d1_0.name
from department d1_0 left join employee e1_0 on d1_0.id=e1_0.department_id
where d1_0.name like ? escape '\\'</code></pre>
<p>One statement, a <em>left</em> join, so empty departments stay. It is the tidy choice for derived queries (lesson 12.9).</p>
<h3>3. Batch fetching</h3>
<p><dfn data-g="batch-fetching">Batch fetching</dfn> keeps the lazy loop but loads several collections per SELECT. Set it globally or per association:</p>
<pre><code class="language-properties">spring.jpa.properties.hibernate.default_batch_fetch_size=16</code></pre>
<pre><code class="language-java">@OneToMany(mappedBy = "department")
@BatchSize(size = 16)                       // org.hibernate.annotations.BatchSize
List&lt;Employee&gt; employees;</code></pre>
<p>When the loop touches the first collection, Hibernate also initializes up to 15 more from departments already in the persistence context. On PostgreSQL it binds them as one array:
<code>... where e1_0.department_id = any (?)</code>. The count becomes 1 + ⌈N / b⌉: for N = 100 we measured 21 statements with b = 5, 8 with b = 16, and 5 with b = 32.
The global property also batched the EAGER <code>@ManyToOne</code> case (101 → 21 with b = 5). It is a cheap safety net, not a substitute for fetching on purpose.</p>
<h3>4. DTO projection</h3>
<p>If the screen only shows a name and a headcount, do not load entities at all. A <dfn data-g="dto-projection">DTO projection</dfn> selects exactly the columns you need into a record:</p>
<pre><code class="language-java">record DeptSummary(String name, long headcount) {}

@Query("select new g12b.DeptSummary(d.name, count(e)) from Department d " +
       "left join d.employees e group by d.id, d.name order by d.id")
List&lt;DeptSummary&gt; summaries();</code></pre>
<pre><code class="language-sql">select d1_0.name,count(e1_0.id) from department d1_0
left join employee e1_0 on d1_0.id=e1_0.department_id group by d1_0.id,d1_0.name order by d1_0.id</code></pre>
<p>One statement, 10 small rows, nothing managed, nothing to lazy-load later.</p>
<div class="callout"><span class="callout-title">Worked example: the same page, five ways (N = 100, 5 employees each)</span>
<div class="table-scroll"><table><thead><tr><th scope="col">Strategy</th><th scope="col">Statements (measured)</th><th scope="col">Rows returned</th><th scope="col">Entities managed</th></tr></thead>
<tbody><tr><td>Lazy loop</td><td>101</td><td>100 + 500</td><td>600</td></tr>
<tr><td>JOIN FETCH</td><td>1</td><td>500</td><td>600</td></tr>
<tr><td>Entity graph</td><td>1</td><td>500</td><td>600</td></tr>
<tr><td>Batch size 16</td><td>8</td><td>100 + 500</td><td>600</td></tr>
<tr><td>Subselect fetching</td><td>2</td><td>100 + 500</td><td>600</td></tr>
<tr><td>DTO projection</td><td>1</td><td>100</td><td>0</td></tr></tbody></table></div>
<p>JOIN FETCH minimizes statements, not bytes. The DTO minimizes both, but gives you read-only data. Pick by use case: DTOs for read-only lists, fetch joins or graphs when you will change the entities.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake (from the notes, Hibernate p17): JOIN is not JOIN FETCH</span>
<p>The notes run <code>FROM Employee e JOIN e.department d WHERE d.name = :deptName</code> and then call <code>emp.getDepartment().getName()</code>.
A plain <code>join</code> only filters; it does not load the department. With the default EAGER <code>@ManyToOne</code> we measured 2 statements for one department's employees (the join query, then a SELECT for the department), and 11 when the same join ran over all 10 departments.
<code>select e from Employee e join fetch e.department</code> did it in <strong>1</strong>.</p></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: <code>select distinct</code> with fetch joins</span>
<p>Before Hibernate 6, a collection fetch join returned one parent per child row, so code wrote <code>select distinct d from Department d join fetch d.employees</code> to get unique parents.
Since Hibernate 6 the duplicates are removed in memory automatically. Our query above, without <code>distinct</code>, returned 10 departments.</p></aside>`
    },
    {
      id: 'lazy-init',
      title: 'LazyInitializationException and open-in-view',
      html: `
<p>A lazy collection can only load itself while its persistence context is open. Touch it later and Hibernate throws a <dfn data-g="lazy-initialization-exception">LazyInitializationException</dfn>.
This is what we got when a repository call returned a department outside any transaction, and the code then asked for its employees:</p>
<pre><code class="language-java">Department d = deptRepo.findById(1L).orElseThrow();   // the repository's transaction ends here
d.getEmployees().size();
// org.hibernate.LazyInitializationException: Cannot lazily initialize collection of role
//   'g12b.Department.employees' with key '1' (no session)</code></pre>
<p>The correct fix is to fetch what the caller needs <em>before</em> the transaction ends: a fetch join, an entity graph or a DTO, inside a <code>@Transactional</code> service method (lesson 12.10).</p>
<h3>Open-in-view: the default that hides the problem</h3>
<p>Spring Boot registers an <code>OpenEntityManagerInViewInterceptor</code> for web applications unless you set <code>spring.jpa.open-in-view</code>.
This <dfn data-g="open-session-in-view">open-in-view</dfn> (OSIV) pattern keeps a persistence context open for the whole HTTP request, so lazy loading works anywhere, even while JSON is being written.
A request to turn it off by default in Boot 4.0 was declined, so it is still on in 4.2. We confirmed this with a controller that touches a lazy collection after the repository call:</p>
<div class="callout"><span class="callout-title">Worked example: the same controller, OSIV on and off (Spring Boot 4.2.0)</span>
<pre><code class="language-java">@GetMapping("/departments/{id}/headcount")
int headcount(@PathVariable long id) {
    Department d = repo.findById(id).orElseThrow();
    return d.getEmployees().size();          // lazy load in the controller
}</code></pre>
<ul><li><strong>Property not set:</strong> the request returned 200 with body <code>5</code>. At startup Boot logged a WARN: <em>"spring.jpa.open-in-view is enabled by default. Therefore, database queries may be performed during view rendering. Explicitly configure spring.jpa.open-in-view to disable this warning"</em>.</li>
<li><strong><code>spring.jpa.open-in-view=false</code>:</strong> the request returned 500, and the log showed the <code>LazyInitializationException</code> above.</li></ul></div>
<p>OSIV makes the error disappear, not the problem. The database connection is held for the whole request, including serialization and slow clients, and lazy loads during rendering produce N+1 queries that no service method can see.
Under load that exhausts the connection pool. Set <code>spring.jpa.open-in-view=false</code> in new applications and fetch on purpose.
Also avoid <code>hibernate.enable_lazy_load_no_trans</code>, which opens a temporary session for every lazy load.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: "fixing" LazyInitializationException with EAGER</span>
<p>Changing the mapping to EAGER makes this one call work and makes every other query that loads the entity slower, including the ones that never needed the association. As shown above, it also creates N+1 inside JPQL queries.</p></aside>`
    },
    {
      id: 'testing',
      title: 'Make N+1 fail a test',
      html: `
<p>N+1 creeps back in when someone adds a field to a JSON response. The reliable guard is a test that counts statements. Hibernate calls a <code>StatementInspector</code> for every SQL statement it prepares; this is the one we used to produce every count in this lesson:</p>
<pre><code class="language-java">public class SqlCounter implements StatementInspector {
    static final List&lt;String&gt; SQL = Collections.synchronizedList(new ArrayList&lt;&gt;());
    @Override public String inspect(String sql) { SQL.add(sql); return sql; }
    static void reset() { SQL.clear(); }
    static int count() { return SQL.size(); }
}</code></pre>
<pre><code class="language-properties">spring.jpa.properties.hibernate.session_factory.statement_inspector=com.example.SqlCounter</code></pre>
<p>A test then resets the counter, calls the service method with, say, 20 departments in the database, and asserts the count is 1 (or 2), not 21.
Use realistic data sizes: with one department the N+1 loop sends only 2 statements, which a loose assertion such as "at most 2" would accept. Hibernate's <code>Statistics.getPrepareStatementCount()</code> (with <code>hibernate.generate_statistics=true</code>) is an alternative. Testing Spring Boot apps is covered in lesson 14.8.</p>
<details class="deeper"><summary>🔬 Go deeper: subselect fetching, two collections, and JPA 4.0</summary><div>
<p><strong>Subselect fetching.</strong> <code>@Fetch(FetchMode.SUBSELECT)</code> loads every collection of the same role with one statement that repeats the original query as a subquery:
<code>... where e1_0.department_id in (select ds1_0.id from department ds1_0)</code>. We measured 2 statements for 3, 10 and 100 departments. It re-runs the parent query, which can be costly if that query is expensive.</p>
<p><strong>Two collections.</strong> Fetch-joining two collections multiplies rows (a Cartesian product: 10 employees × 10 projects = 100 rows per department). With two <code>List</code> "bags", Hibernate refuses to fetch both in one query (<span class="uncertain">it throws <code>MultipleBagFetchException</code>; not run here</span>). Fetch one collection per query, and batch-fetch the others.</p>
<p><strong>Pagination.</strong> Paging a collection fetch join used to happen in memory; Hibernate 7.4 applies the limit in SQL on most databases. Lesson 12.6 covers this.</p>
<p><strong>What's next.</strong> Jakarta Persistence 4.0 (in development, targeted for late 2026) plans a configurable LAZY default for to-one associations. It is not final, and we did not run it.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why does an EAGER <code>@ManyToOne</code> still cause N+1 in JPQL?" The query selects only employees; EAGER forces Hibernate to load the departments right after, one secondary SELECT per distinct department. <code>find()</code> can join, a JPQL query cannot add a join you did not write.</li>
<li>"Compare JOIN FETCH, batch fetching and DTOs for a list page." Give statements and rows: 1 statement with N×E wide rows; 1 + ⌈N/b⌉ narrow statements; 1 statement with N tiny rows and no managed entities. Then choose by whether the page edits data.</li>
<li>Senior: "Should we turn off open-in-view?" Yes for new apps: it holds a connection per request and hides lazy loading in the view. Turning it off in an existing app surfaces <code>LazyInitializationException</code>s, so do it with tests that count statements.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Defaults: <code>@ManyToOne</code>/<code>@OneToOne</code> EAGER, <code>@OneToMany</code>/<code>@ManyToMany</code> LAZY. Map everything LAZY.',
    'A lazy association touched in a loop costs 1 + N statements. EAGER does not help: a JPQL query still issues one secondary SELECT per entity it must load.',
    'Fixes, measured for 100 departments: JOIN FETCH or entity graph 1 statement (wide rows), batch size b 1 + ⌈N/b⌉, subselect 2, DTO 1 with only the columns you need.',
    'A plain <code>join</code> filters; only <code>join fetch</code> loads the association.',
    'Open-in-view is still on by default in Spring Boot 4.2 (with a startup WARN). Turn it off and fetch inside the service transaction.',
    'Guard against regressions by asserting statement counts in tests with realistic row counts.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'Which association is EAGER by default in Jakarta Persistence?',
      choices: ['<code>@ManyToOne</code>', '<code>@OneToMany</code>', '<code>@ManyToMany</code>', '<code>@ElementCollection</code>'], answer: 0,
      explain: '<p>Single-valued associations (<code>@ManyToOne</code>, <code>@OneToOne</code>) default to EAGER. Collection-valued ones (<code>@OneToMany</code>, <code>@ManyToMany</code>, and element collections) default to LAZY.</p>' },
    { id: 'q2', type: 'tf', prompt: 'Marking <code>Department.employees</code> as <code>FetchType.EAGER</code> makes <code>select d from Department d</code> load 10 departments and their employees in one statement.', answer: false,
      explain: '<p>False. We measured 11 statements: the JPQL query selects departments only, then Hibernate loads each eager collection with a secondary SELECT. EAGER means "load now", not "load with a join".</p>' },
    { id: 'q3', type: 'fill', prompt: 'With <code>default_batch_fetch_size=16</code>, a loop touches the employees of each of 100 departments loaded by <code>findAll()</code>. How many statements does Hibernate send?',
      answer: '8', accept: ['eight'],
      explain: '<p>1 for the departments plus ⌈100 / 16⌉ = 7 batched SELECTs, each with <code>department_id = any (?)</code>. We measured 8.</p>' },
    { id: 'q4', type: 'mcq', prompt: '<code>select d from Department d join fetch d.employees</code> runs over 10 departments with 5 employees each. How many rows does the SQL return, and how many departments does the method return?',
      choices: ['50 rows, 10 departments', '10 rows, 10 departments', '50 rows, 50 departments', '60 rows, 10 departments'], answer: 0,
      explain: '<p>The join returns one row per employee (50), repeating each department\'s columns. Hibernate 6+ removes duplicate parents in memory, so the list holds 10 departments.</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>An endpoint lists every department with its name and number of employees. It takes 20 ms in development (3 departments) and 2 s in production (3,000 departments). The code calls <code>findAll()</code> and returns <code>d.getEmployees().size()</code> for each.</p>',
      prompt: 'What is the best fix?',
      choices: ['A DTO projection: <code>select new DeptSummary(d.name, count(e)) ... group by</code>', 'Make <code>employees</code> EAGER', 'Enable open-in-view', 'Add an index on <code>department.name</code>'], answer: 0,
      explain: '<p>The code runs 3,001 statements and loads every employee just to count them. A DTO projection lets the database count in one statement that returns 3,000 small rows. EAGER keeps the 3,001 statements, open-in-view does not reduce queries, and the index does not touch the problem.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'When is <code>LazyInitializationException</code> thrown?',
      choices: ['When a lazy association is first accessed after its persistence context has closed', 'When a query returns more than the batch size', 'When an EAGER association has no rows', 'When two threads load the same entity'], answer: 0,
      explain: '<p>The lazy collection or proxy needs an open session to run its SELECT. Outside it, Hibernate throws, with a message ending in "(no session)".</p>' },
    { id: 'q7', type: 'tf', prompt: 'In a Spring Boot 4.2 web application, open-in-view is enabled when <code>spring.jpa.open-in-view</code> is not set.', answer: true,
      explain: '<p>True. Boot registers the interceptor by default and logs a WARN at startup telling you to configure the property explicitly. We saw both on Boot 4.2.0.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'With the default EAGER <code>Employee.department</code>, how many statements does <code>select e from Employee e join e.department d where d.name = :name</code> send when it returns the 5 employees of one department?',
      choices: ['2', '1', '6', '0'], answer: 0,
      explain: '<p>The plain join filters but does not fetch, so Hibernate loads the eager department afterwards: one SELECT for it (all 5 share it). We measured 2. <code>join fetch e.department</code> makes it 1.</p>' },
    { id: 'q9', type: 'fill', prompt: '50 employees belong to 10 departments, and <code>Employee.department</code> uses the default fetch type. How many statements does <code>select e from Employee e</code> send, if nothing else touches the employees?',
      answer: '11', accept: ['eleven'],
      explain: '<p>One for the employees, plus one secondary SELECT per distinct department (10), because EAGER associations must be loaded immediately. Already-loaded departments are reused from the persistence context.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'Some departments have no employees. Which approach still returns them, in one statement, with their (empty) collections initialized?',
      choices: ['<code>@EntityGraph(attributePaths = "employees")</code> on a repository method', '<code>select d from Department d join fetch d.employees</code>', '<code>default_batch_fetch_size=50</code>', 'A plain <code>join d.employees</code>'], answer: 0,
      explain: '<p>Spring Data applies the entity graph as a left join, so empty departments survive. A plain <code>join fetch</code> is an inner join and drops them (use <code>left join fetch</code>). Batch fetching needs more than one statement.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'JPA fetch defaults?', back: '<code>@ManyToOne</code>, <code>@OneToOne</code>: EAGER. <code>@OneToMany</code>, <code>@ManyToMany</code>: LAZY.' },
    { id: 'f2', front: 'What is the N+1 select problem?', back: 'One query loads N parents, then one more query per parent loads an association: 1 + N round trips, each fast, together slow.' },
    { id: 'f3', front: 'Why does EAGER not prevent N+1?', back: 'A JPQL query does not add joins you did not write. Hibernate loads EAGER associations with secondary SELECTs after the query. Only <code>find()</code> can join them in.' },
    { id: 'f4', front: 'JOIN FETCH: statements and rows?', back: '1 statement; one row per child (N × E), parent columns repeated. Inner join drops parents without children unless you write <code>left join fetch</code>.' },
    { id: 'f5', front: 'Batch fetching statement count?', back: '1 + ⌈N / b⌉. Set <code>hibernate.default_batch_fetch_size</code> or <code>@BatchSize</code>. On PostgreSQL it binds one array: <code>= any (?)</code>.' },
    { id: 'f6', front: 'When is a DTO projection the best fetch?', back: 'Read-only screens and reports: one statement, only the needed columns, no managed entities, nothing left to lazy-load.' },
    { id: 'f7', front: 'JOIN vs JOIN FETCH?', back: '<code>join</code> lets you filter or select on the association; <code>join fetch</code> also loads it into the returned entities.' },
    { id: 'f8', front: 'LazyInitializationException: right fix?', back: 'Fetch what the caller needs inside the transaction (fetch join, entity graph, DTO). Not EAGER, not open-in-view, not <code>enable_lazy_load_no_trans</code>.' },
    { id: 'f9', front: 'Open-in-view in Spring Boot 4.2?', back: 'On by default for web apps, with a startup WARN. It holds a connection for the whole request. Set <code>spring.jpa.open-in-view=false</code>.' },
    { id: 'f10', front: 'How do you test for N+1?', back: 'Count statements (a <code>StatementInspector</code> or Hibernate statistics) around the service call, with enough rows that 1 + N and 1 differ.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Count the queries.</strong> 20 departments, 4 employees each. <code>Employee.department</code> is LAZY, <code>Department.employees</code> is LAZY, no batch size. How many statements does each snippet send inside one transaction?</p><ol><li><code>deptRepo.findAll().forEach(d -&gt; d.getName());</code></li><li><code>deptRepo.findAll().forEach(d -&gt; d.getEmployees().size());</code></li><li><code>em.createQuery("select e from Employee e", Employee.class).getResultList().forEach(e -&gt; e.getDepartment().getName());</code></li><li><code>em.createQuery("select e from Employee e join fetch e.department", Employee.class).getResultList().forEach(e -&gt; e.getDepartment().getName());</code></li></ol>',
      hint: '<p>A lazy proxy is loaded once per distinct entity; the persistence context reuses it afterwards.</p>',
      solution: '<ol><li><strong>1</strong>: names are plain columns of the department.</li><li><strong>21</strong>: 1 + one collection SELECT per department.</li><li><strong>21</strong>: 1 for 80 employees + one SELECT per distinct department (20).</li><li><strong>1</strong>: the fetch join loads the departments in the same statement.</li></ol><p>These follow the counts we measured (for 10 and 100 departments: 11 and 101 for snippets 2 and 3, 1 for snippet 4).</p>' },
    { id: 'e2',
      prompt: '<p><strong>Write a statement-count test.</strong> <code>DepartmentService.headcounts()</code> must not regress to N+1. Using the <code>SqlCounter</code> inspector from this lesson, outline a test: the data it needs, the call, and the assertion. Then say which implementation of <code>headcounts()</code> makes it pass with exactly 1 statement.</p>',
      solution: '<p>Insert at least 10 departments with a few employees each (with 1 department the N+1 loop sends only 2 statements, too close to the fix to catch a regression). Call <code>SqlCounter.reset()</code>, then <code>service.headcounts()</code>, then assert <code>SqlCounter.count() == 1</code>, and also check the values. A DTO query (<code>select new ...DeptSummary(d.name, count(e)) from Department d left join d.employees e group by d.id, d.name</code>) passes with 1 statement; a JOIN FETCH version also issues 1 statement but loads every employee.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Hibernate_29Dec25.pdf', pages: '8, 17', note: 'annotation table omits fetch defaults; JOIN example then reads the department; corrected' },
    { kind: 'web', title: 'Jakarta Persistence 3.2 Specification (fetch defaults in the annotation definitions)', publisher: 'Eclipse Foundation', url: 'https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Hibernate ORM 7.4 User Guide: Fetching, batch and subselect fetching, performance tuning', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.4/userguide/html_single/', retrieved: '2026-12-02' },
    { kind: 'web', title: 'JpaBaseConfiguration.java (open-in-view registration and warning)', publisher: 'spring-projects/spring-boot', url: 'https://github.com/spring-projects/spring-boot/blob/main/module/spring-boot-jpa/src/main/java/org/springframework/boot/jpa/autoconfigure/JpaBaseConfiguration.java', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Issue #47547: Reconsider disabling open-in-view by default (declined)', publisher: 'spring-projects/spring-boot', url: 'https://github.com/spring-projects/spring-boot/issues/47547', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Spring Data JPA Reference: JPA Query Methods (@EntityGraph)', publisher: 'Spring', url: 'https://docs.spring.io/spring-data/jpa/reference/jpa/query-methods.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'N+1 query problem with JPA and Hibernate', publisher: 'Vlad Mihalcea', url: 'https://vladmihalcea.com/n-plus-1-query-problem/', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Jakarta Persistence 4.0 (under development)', publisher: 'Eclipse Foundation', url: 'https://jakarta.ee/specifications/persistence/4.0/', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'All statement counts (N = 1, 3, 10, 37, 100, 250; 0–20 employees each), SQL strings, the LazyInitializationException message and the open-in-view WARN and 200/500 responses were produced with Spring Boot 4.2.0, Hibernate 7.4.15.Final and PostgreSQL 17.11 on Temurin 25.0.5.1, 2026-12-10.' }
  ]
});
