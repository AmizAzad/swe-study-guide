/* Lesson 12.4 — Associations: owning side & mappedBy, cascade vs orphanRemoval, collection pitfalls.
   Facts: Jakarta Persistence 3.2 spec (§2.11 relationships, cascade/orphanRemoval rules), Hibernate 7.0 migration guide
   (SAVE_UPDATE/DELETE cascade removed), Vlad Mihalcea on @ManyToMany and equals/hashCode, Thorben Janssen on Lombok.
   Every SQL statement, FK value, exception and set size below comes from SCRATCH/verify/g12a (g12a.l4.{a,b,c,m2m,eq})
   run with Hibernate ORM 7.4.18.Final + PostgreSQL 17.11 (container) on Temurin 25.0.5.1, 2026-12-10. */
LP.registerLesson({
  id: '12.4',
  title: 'Associations',
  objectives: [
    'Identify the owning side of an association and predict which foreign-key value Hibernate writes.',
    'Keep both sides of a bidirectional association in sync with helper methods.',
    'Tell <code>cascade = REMOVE</code> from <code>orphanRemoval</code>, and know where each is dangerous.',
    'Choose <code>Set</code> over <code>List</code> for <code>@ManyToMany</code> and see the SQL difference.',
    'Write entity <code>equals</code>/<code>hashCode</code> that survive <code>persist</code> and proxies.'
  ],
  sections: [
    {
      id: 'owning',
      title: 'One foreign key, two Java references',
      html: `
<p>In the database, a department and its employees are linked by a single column: <code>employee.department_id</code>. In Java the link exists twice: <code>employee.getDepartment()</code> and <code>department.getEmployees()</code>. Two references, one column, so Hibernate needs a rule for which side to believe. That side is the <dfn data-g="owning-side">owning side</dfn>; the other side is the inverse side and is marked with <dfn data-g="mapped-by">mappedBy</dfn>.</p>
<p>Think of a parcel and its label. The label on the parcel (the employee's <code>department</code> field) decides where it goes. A delivery list kept at the depot (the department's collection) is a convenience copy: editing the list does not re-route the parcel.</p>
<pre><code class="language-java">@Entity
public class Department {
    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) private Long id;
    private String name;

    @OneToMany(mappedBy = "department", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set&lt;Employee&gt; employees = new HashSet&lt;&gt;();         // inverse side

    public void addEmployee(Employee e)    { employees.add(e); e.setDepartment(this); }
    public void removeEmployee(Employee e) { employees.remove(e); e.setDepartment(null); }
}

@Entity
public class Employee {
    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) private Long id;
    private String name;

    @ManyToOne(fetch = FetchType.LAZY)                           // owning side
    @JoinColumn(name = "department_id")
    private Department department;
}</code></pre>
<p>The spec's rule: in a bidirectional one-to-many / many-to-one, <strong>the many side must be the owning side</strong>, because that is the table holding the foreign key. In a one-to-one the side with the foreign key owns; in a many-to-many either side may own the join table.</p>
<div class="callout"><span class="callout-title">Worked example: which side did you set?</span>
<p>We ran three versions of "add an employee to a department" and then read <code>employee.department_id</code> straight from the database. Step through them below.</p></div>`,
      widget: {
        type: 'tableviz',
        title: 'Owning vs inverse side: what reaches the FK column',
        intro: '<p>Rows of the <code>Employee</code> table after each unit of work commits (FK column nullable unless stated).</p>',
        frames: [
          { caption: '<strong>Code A: inverse side only.</strong> <code>d.getEmployees().add(ann); session.persist(d);</code> Cascade PERSIST reached Ann, so she was inserted, but Hibernate read the owning side (<code>ann.department</code>, still null): <code>insert into Employee (department_id,name,id) values (?,?,?)</code> wrote <strong>NULL</strong>. No error, just an orphaned row.',
            tables: [{ title: 'Employee', columns: ['id', 'name', 'department_id'], rows: [[1, 'Ann', null]], mark: { cells: { '0,2': 'null' } } }] },
          { caption: '<strong>Code A with a NOT NULL foreign key</strong> (<code>@ManyToOne(optional = false)</code>, <code>@JoinColumn(nullable = false)</code>). This time it failed fast, during <code>persist</code>, before any SQL: <code>org.hibernate.PropertyValueException: not-null property references a null or transient value for entity g12a.l4.b.Employee.department</code>. Make the FK NOT NULL whenever the relationship is mandatory.',
            tables: [{ title: 'Employee', columns: ['id', 'name', 'department_id'], rows: [] }] },
          { caption: '<strong>Code B: helper sets both sides.</strong> <code>d.addEmployee(bob); d.addEmployee(cy); session.persist(d);</code> Both rows got <code>department_id = 2</code>.',
            tables: [{ title: 'Employee', columns: ['id', 'name', 'department_id'], rows: [[1, 'Ann', null], [2, 'Bob', 2], [3, 'Cy', 2]], mark: { rows: { 1: 'add', 2: 'add' } } }] },
          { caption: '<strong>Code C: owning side only.</strong> <code>dee.setDepartment(d); session.persist(dee);</code> The database is right (<code>department_id = 2</code>), but the loaded <code>d.getEmployees()</code> still had size 2 in that session. Code reading the collection later in the same transaction would miss Dee. That is why the helper sets both sides.',
            tables: [{ title: 'Employee', columns: ['id', 'name', 'department_id'], rows: [[1, 'Ann', null], [2, 'Bob', 2], [3, 'Cy', 2], [4, 'Dee', 2]], mark: { rows: { 3: 'add' } } }] },
          { caption: '<strong>orphanRemoval.</strong> <code>d.removeEmployee(bob)</code> and commit: Hibernate issued <code>delete from Employee where id=?</code> for Bob. Without <code>orphanRemoval</code>, the helper would only have set his FK to NULL.',
            tables: [{ title: 'Employee', columns: ['id', 'name', 'department_id'], rows: [[1, 'Ann', null], [2, 'Bob', 2], [3, 'Cy', 2], [4, 'Dee', 2]], mark: { rows: { 1: 'del' } } }] },
          { caption: '<strong>cascade REMOVE from the parent.</strong> <code>session.remove(d)</code>: Hibernate loaded the collection, deleted each employee, then the department (<code>delete from Employee</code> ×2, <code>delete from Department</code>). Ann, never linked, survived.',
            tables: [{ title: 'Employee', columns: ['id', 'name', 'department_id'], rows: [[1, 'Ann', null], [3, 'Cy', 2], [4, 'Dee', 2]], mark: { rows: { 1: 'del', 2: 'del' } } }] }
        ]
      }
    },
    {
      id: 'cascade',
      title: 'Cascade vs orphanRemoval',
      html: `
<p>A <dfn data-g="cascade">cascade</dfn> passes an operation you call on one entity along an association: <code>PERSIST</code>, <code>MERGE</code>, <code>REMOVE</code>, <code>REFRESH</code>, <code>DETACH</code>, or <code>ALL</code>. <dfn data-g="orphan-removal">orphanRemoval</dfn> is different: it reacts to an entity being <em>taken out</em> of its parent's collection (or reference) and deletes it at flush. It implies the remove cascade as well.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">You do…</th><th scope="col"><code>cascade = REMOVE</code></th><th scope="col"><code>orphanRemoval = true</code></th></tr></thead><tbody>
<tr><td><code>remove(department)</code></td><td>employees deleted</td><td>employees deleted</td></tr>
<tr><td><code>department.removeEmployee(bob)</code></td><td>Bob kept, FK set to NULL</td><td>Bob deleted</td></tr>
</tbody></table></div>
<p>The orphanRemoval column and both first-row results were run; "FK set to NULL" follows from the owning-side rule above (the helper nulls <code>bob.department</code>) and was not run separately.</p>
<p>Cascades belong on the <em>parent → child</em> direction of a real ownership ("an order owns its lines"). The spec says <code>cascade = REMOVE</code> should only be applied to one-to-one and one-to-many associations. Here is what happens if you put it anywhere else.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: <code>CascadeType.ALL</code> on the many-to-one</span>
<pre><code class="language-java">@ManyToOne(fetch = FetchType.LAZY, cascade = CascadeType.ALL)   // on Employee.department
private Department department;</code></pre>
<p>We removed <strong>one</strong> employee from a department of three. The remove cascaded up to the department, whose own <code>cascade = ALL</code> cascaded back down to every employee. The log: three <code>delete from Employee</code>, then <code>delete from Department</code>. Afterwards: <strong>0 departments, 0 employees</strong>. Never cascade from child to parent.</p></aside>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: <code>CascadeType.ALL</code> on a many-to-many</span>
<p>Two articles share the tag <code>java</code>, mapped with <code>@ManyToMany(cascade = CascadeType.ALL)</code>. Removing article 1 deleted its join rows, then tried to delete the shared tag:</p>
<pre><code class="language-sql">delete from all_article_tag where article_id=?
delete from Tag where name=?
-- ERROR: update or delete on table "tag" violates foreign key constraint … on table "all_article_tag"
--   Detail: Key (name)=(java) is still referenced from table "all_article_tag".</code></pre>
<p>Here the foreign key saved the data. Without it (or with the many-to-many as the only link), the shared tag would simply vanish for every other article. Use <code>{PERSIST, MERGE}</code> on many-to-many.</p></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: Hibernate's own cascade types</span>
<p>The notes say "<code>CascadeType.REMOVE</code> (or DELETE in older Hibernate) … removes orphaned records" (p.13). Two fixes: REMOVE cascades a removal you asked for; removing orphans is <code>orphanRemoval</code>. And Hibernate 7.0 removed <code>org.hibernate.annotations.CascadeType.SAVE_UPDATE</code> and <code>DELETE</code> (use <code>PERSIST</code>/<code>MERGE</code> and <code>REMOVE</code>); the <code>@Cascade</code> annotation is fully deprecated. Use the JPA <code>cascade</code> attribute.</p></aside>`
    },
    {
      id: 'notes-code',
      title: 'Spot the bug: the notes’ Department and Employee',
      html: `
<p>The notes' one-to-many example (Hibernate pp. 12–13), condensed. The mapping itself is reasonable; the comments and the client teach the wrong ideas.</p>`,
      widget: {
        type: 'codecompare',
        title: 'TestOneToMany (notes, Hibernate pp. 12–13, condensed)',
        intro: '<p>Read the comments as carefully as the code. Which side owns the relationship?</p>',
        lang: 'java',
        buggy:
'@Entity\n' +
'public class Employee {\n' +
'    @Id @GeneratedValue private Long id;\n' +
'    private String name;\n' +
'    @ManyToOne\n' +
'    @JoinColumn(name = "department_id", nullable = false)\n' +
'    private Department department;\n' +
'}\n' +
'\n' +
'@Entity\n' +
'public class Department {\n' +
'    @Id @GeneratedValue private Long id;\n' +
'    private String name;\n' +
'    @OneToMany(mappedBy = "department", cascade = CascadeType.ALL, orphanRemoval = true)\n' +
'    private Set<Employee> employees = new HashSet<>();\n' +
'    public void addEmployee(Employee e) { employees.add(e); e.setDepartment(this); }\n' +
'}\n' +
'\n' +
'// client\n' +
'Department dept = new Department("Engineering");\n' +
'dept.addEmployee(new Employee("A"));\n' +
'dept.addEmployee(new Employee("B"));\n' +
'// Save only the owning side of the relationship (Department in this case, due to CascadeType.ALL)\n' +
'session.save(dept);\n' +
'tx.commit();\n',
        bugs: [
          { lines: [23], text: '<strong>Department is not the owning side.</strong> It has <code>mappedBy</code>, so it is the inverse side; Employee holds <code>department_id</code> and owns the relationship. Department is the <em>cascade parent</em>: saving it reaches the employees through <code>cascade = ALL</code>. Mixing up the two ideas is how Code A (FK = NULL) gets written.' },
          { lines: [24], text: '<strong><code>session.save</code> no longer compiles</strong> on Hibernate 7 (removed in 7.0). Use <code>persist(dept)</code>; with <code>cascade = ALL</code> it cascades PERSIST to both employees.' },
          { lines: [15], text: '<strong>A <code>HashSet</code> of entities with no <code>equals</code>/<code>hashCode</code>.</strong> Identity equality works only within one persistence context; once you compare instances from two sessions, or a proxy with an entity, set operations misbehave. See the next section for an implementation that survives persist.' },
          { lines: [5], text: '<strong>EAGER by default.</strong> <code>@ManyToOne</code> without <code>fetch = LAZY</code> is EAGER, a classic source of extra queries (lesson 12.5).' }
        ],
        fixed:
'@Entity\n' +
'public class Employee {\n' +
'    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) private Long id;\n' +
'    private String name;\n' +
'    @ManyToOne(fetch = FetchType.LAZY, optional = false)     // OWNING side: holds the FK\n' +
'    @JoinColumn(name = "department_id", nullable = false)\n' +
'    private Department department;\n' +
'\n' +
'    @Override public boolean equals(Object o) {\n' +
'        if (this == o) return true;\n' +
'        if (!(o instanceof Employee other)) return false;      // tolerates proxies\n' +
'        return getId() != null && getId().equals(other.getId());\n' +
'    }\n' +
'    @Override public int hashCode() { return Employee.class.hashCode(); }\n' +
'}\n' +
'\n' +
'@Entity\n' +
'public class Department {\n' +
'    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) private Long id;\n' +
'    private String name;\n' +
'    @OneToMany(mappedBy = "department", cascade = CascadeType.ALL, orphanRemoval = true)\n' +
'    private Set<Employee> employees = new HashSet<>();     // INVERSE side, cascade parent\n' +
'    public void addEmployee(Employee e)    { employees.add(e); e.setDepartment(this); }\n' +
'    public void removeEmployee(Employee e) { employees.remove(e); e.setDepartment(null); }\n' +
'}\n' +
'\n' +
'// client\n' +
'sessionFactory.inTransaction(session -> {\n' +
'    Department dept = new Department("Engineering");\n' +
'    dept.addEmployee(new Employee("A"));\n' +
'    dept.addEmployee(new Employee("B"));\n' +
'    session.persist(dept);   // cascade PERSIST: 1 department + 2 employees, FK set\n' +
'});\n',
        fixedNote: '<p>This is the mapping we ran (packages <code>g12a.l4.a</code> and <code>g12a.l4.b</code>): the helper produced <code>department_id = 2</code> on both employees; with the NOT NULL FK, forgetting the owning side failed at <code>persist</code> with <code>PropertyValueException</code> instead of writing NULL.</p>'
      }
    },
    {
      id: 'collections',
      title: 'Collections: Set vs List, and entity equality',
      html: `
<h3>@ManyToMany: use a Set</h3>
<p>We mapped the same article-to-tags link twice, once as <code>List&lt;Tag&gt;</code> and once as <code>Set&lt;Tag&gt;</code>, gave each article four tags, and removed one.</p>
<div class="callout"><span class="callout-title">Worked example: removing one tag</span>
<pre><code class="language-sql">-- List&lt;Tag&gt; (a "bag": no order column, duplicates allowed)
delete from list_article_tag where article_id=?
insert into list_article_tag (article_id,tag_name) values (?,?)
insert into list_article_tag (article_id,tag_name) values (?,?)
insert into list_article_tag (article_id,tag_name) values (?,?)

-- Set&lt;Tag&gt;
delete from set_article_tag where article_id=? and tag_name=?</code></pre>
<p>A bag has no way to identify one row, so Hibernate deletes them all and re-inserts the survivors: 4 statements here, hundreds for a popular article. The Set's join table even got a composite primary key <code>(article_id, tag_name)</code> in the DDL; the List's had none.</p></div>
<p>If the link needs its own data (when the tag was added, by whom), map the join table as an entity with two <code>@ManyToOne</code>s instead.</p>
<h3>equals and hashCode for entities</h3>
<p>Lesson 1.4 showed that changing a key's hash code after putting it in a <code>HashSet</code> strands it. Entities do exactly that when <code>hashCode</code> uses a generated id, because <code>persist</code> assigns the id:</p>
<pre><code class="language-java">@Override public boolean equals(Object o) { return o instanceof Badge b &amp;&amp; Objects.equals(id, b.id); }
@Override public int hashCode() { return Objects.hash(id); }</code></pre>
<p>Measured: two different <em>new</em> badges added to a <code>HashSet</code> gave <strong>size 1</strong> (both ids null, so "equal"). A badge added before <code>persist</code> had hash 31; after persist (id 1) its hash was 32 and <code>set.contains(b)</code> and <code>set.remove(b)</code> both returned <strong>false</strong>.</p>
<p>The fix, from Vlad Mihalcea and Thorben Janssen: compare ids only when non-null, and keep <code>hashCode</code> constant for the entity's lifetime:</p>
<pre><code class="language-java">@Override public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof GoodBadge other)) return false;     // instanceof, not getClass(): proxies are subclasses
    return getId() != null &amp;&amp; getId().equals(other.getId());   // getters, not fields: proxies
}
@Override public int hashCode() { return GoodBadge.class.hashCode(); }</code></pre>
<p>Measured: two new badges → size 2; after persisting one, <code>contains</code> and <code>remove</code> both returned <strong>true</strong>. The cost of the constant hash code is that all entities of the type share one bucket, which is fine for the small collections an entity association should hold. If the entity has an immutable business key (an ISBN, an email that never changes), base both methods on it instead.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: Lombok <code>@Data</code> on entities</span>
<p><code>@Data</code> generates <code>equals</code>, <code>hashCode</code> and <code>toString</code> over every field, including associations. That makes the hash code change on persist, triggers lazy loading (or <code>LazyInitializationException</code>) from <code>toString</code>, and can recurse forever between two bidirectional entities. Thorben Janssen's advice is not to use <code>@Data</code> on entities; write the two methods above, and exclude associations from <code>toString</code>.</p></aside>
<details class="deeper"><summary>🔬 Go deeper: unidirectional associations and orphan rules</summary><div>
<p><strong>Unidirectional <code>@ManyToOne</code></strong> (only <code>Employee.department</code>) is often all you need: one FK, no collection to keep in sync, and queries can still go from department to employees with JPQL. Add the collection only when the parent genuinely manages its children.</p>
<p><strong>Unidirectional <code>@OneToMany</code></strong> without <code>@JoinColumn</code> maps to a join table, not an FK in the child table. <span class="uncertain">We did not run this mapping for this lesson; check the DDL Hibernate generates before using it.</span></p>
<p><strong>Re-parenting orphans.</strong> The spec says an entity removed as an orphan must not be re-assigned to another parent; with <code>orphanRemoval</code>, moving a child between parents should go through a fresh child or a mapping without orphan removal.</p>
<p><strong>Use <code>getReference</code> to set an FK cheaply.</strong> <code>employee.setDepartment(session.getReference(Department.class, 7L))</code> writes <code>department_id = 7</code> without loading the department (lesson 12.3).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why is the many side the owner?" Because the foreign key lives in the many side's table; the one side's collection is a derived view of it.</li>
<li>"Two new entities are equal in a HashSet before persist. Why?" Their <code>equals</code> compares ids that are both null. Compare only non-null ids, and keep <code>hashCode</code> constant.</li>
<li>Senior: "Deleting a tag deleted 300 articles. What was the mapping?" A REMOVE (or ALL) cascade on a many-to-many or from a child to a shared parent. Cascades go parent → owned child only; many-to-many gets PERSIST and MERGE at most.</li></ul></aside>`
    }
  ],
  takeaways: [
    'The owning side (the one without <code>mappedBy</code>; the many side in 1:N) decides the FK. Setting only the inverse side wrote <code>department_id = NULL</code>.',
    'Write <code>add…/remove…</code> helpers that set both sides; otherwise the in-memory collection and the database disagree.',
    '<code>cascade = REMOVE</code> follows a removal you request; <code>orphanRemoval</code> deletes a child taken out of the collection. Both only on parent → owned child.',
    'Never cascade REMOVE/ALL on <code>@ManyToOne</code> or <code>@ManyToMany</code>: one employee removal deleted the department and all its employees.',
    '<code>@ManyToMany</code> with <code>List</code> rewrites the whole join table on each removal; use <code>Set</code>.',
    'Entity equals: non-null id (or business key) with <code>instanceof</code> and getters; hashCode: constant. No <code>@Data</code> on entities.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'In the bidirectional <code>Department</code> (with <code>@OneToMany(mappedBy = "department")</code>) / <code>Employee</code> (with <code>@ManyToOne</code>) mapping, which side owns the relationship?',
      choices: ['Employee, the many side holding <code>department_id</code>', 'Department, because it cascades to employees', 'Both sides equally', 'Whichever side was persisted first'], answer: 0,
      explain: '<p>The spec requires the many side of a bidirectional 1:N to own it, and <code>mappedBy</code> marks Department as inverse. The notes call Department the owning side because of its cascade; cascade and ownership are separate ideas.</p>' },
    { id: 'q2', type: 'mcq', prompt: 'With a nullable FK, you run <code>d.getEmployees().add(e); session.persist(d);</code> (cascade ALL on the collection, <code>e.department</code> never set). What is stored?',
      choices: ['The employee row with <code>department_id = NULL</code>', 'The employee row with the correct department_id', 'No employee row, only the department', 'An exception at persist'], answer: 0,
      explain: '<p>Cascade PERSIST inserted the employee, but Hibernate reads the FK from the owning side, which was null. Our run stored <code>department_id=null</code> with no error. With a NOT NULL FK it fails with <code>PropertyValueException</code> instead.</p>' },
    { id: 'q3', type: 'tf', prompt: '<code>cascade = CascadeType.REMOVE</code> deletes a child that you remove from the parent\'s collection.', answer: false,
      explain: '<p>False. That is <code>orphanRemoval = true</code>. REMOVE only cascades a <code>remove()</code> call on the parent. Our <code>removeEmployee(bob)</code> produced <code>delete from Employee</code> because of orphanRemoval.</p>' },
    { id: 'q4', type: 'scenario', stem: '<p>A blog maps <code>Article.tags</code> as <code>@ManyToMany(cascade = CascadeType.ALL)</code>. An editor deletes one old article. Next day, every other article tagged <code>java</code> has lost that tag, and some deletes failed with FK errors.</p>',
      prompt: 'What is the right mapping change?',
      choices: ['Use <code>cascade = {PERSIST, MERGE}</code> on the many-to-many', 'Add <code>orphanRemoval = true</code>', 'Switch the collection from Set to List', 'Make the join table columns nullable'], answer: 0,
      explain: '<p>ALL includes REMOVE, so deleting an article cascaded to shared tags. Our run tried <code>delete from Tag where name=?</code> and hit the FK from another article. The spec says REMOVE belongs only on one-to-one/one-to-many.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'An article has 4 tags in a <code>List&lt;Tag&gt;</code> <code>@ManyToMany</code>. You remove one tag. What SQL did Hibernate 7.4 run?',
      choices: ['One DELETE of all the article\'s join rows, then 3 INSERTs', 'One DELETE of the single join row', 'An UPDATE of the join row', '4 DELETEs, one per row'], answer: 0,
      explain: '<p>A List without an order column is a bag; Hibernate cannot address one row, so it rewrites them. With a <code>Set</code> it ran <code>delete from set_article_tag where article_id=? and tag_name=?</code>.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'An entity uses <code>Objects.hash(id)</code> as its hashCode with a generated id. You add a new instance to a <code>HashSet</code>, then persist it. What does <code>set.contains(entity)</code> return?',
      choices: ['false', 'true', 'It throws', 'It depends on the flush mode'], answer: 0,
      explain: '<p>persist assigned id 1, changing the hash from 31 to 32, so the set looks in the wrong bucket: <code>contains</code> and <code>remove</code> both returned false in our run.</p>' },
    { id: 'q7', type: 'fill', prompt: 'Which attribute of <code>@OneToMany</code> names the field on the other entity that owns the relationship?',
      answer: 'mappedBy', accept: ['mappedby', 'mapped by'],
      explain: '<p><code>mappedBy = "department"</code> says "the <code>department</code> field of Employee owns this; I am the inverse side".</p>' },
    { id: 'q8', type: 'mcq', prompt: '<code>Employee.department</code> is mapped with <code>cascade = CascadeType.ALL</code>, and <code>Department.employees</code> also has <code>cascade = ALL</code>. You remove one of a department\'s three employees. What happens?',
      choices: ['The department and all three employees are deleted', 'Only that employee is deleted', 'The employee is deleted and the others get a NULL FK', 'An exception, because the department is still referenced'], answer: 0,
      explain: '<p>Remove cascaded up to the department and back down to every employee: three employee DELETEs and one department DELETE; 0 rows left in each table.</p>' },
    { id: 'q9', type: 'tf', prompt: 'A good entity <code>equals</code> uses <code>instanceof</code> and getters rather than <code>getClass()</code> and fields, so that it works with Hibernate proxies.', answer: true,
      explain: '<p>True. A proxy is a generated subclass whose fields are not initialised until loading, so <code>getClass()</code> comparisons and direct field reads can fail.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Owning side of a 1:N bidirectional association?', back: 'The many side (it holds the FK). The one side has <code>mappedBy</code> and is inverse.' },
    { id: 'f2', front: 'Setting only the inverse side?', back: 'Not written: the FK came out NULL (or <code>PropertyValueException</code> with a NOT NULL FK).' },
    { id: 'f3', front: 'Why sync helpers?', back: 'Hibernate writes from the owning side, but your code reads both. <code>addX</code>/<code>removeX</code> keep them consistent within the transaction.' },
    { id: 'f4', front: 'cascade REMOVE vs orphanRemoval?', back: 'REMOVE: follows <code>remove(parent)</code>. orphanRemoval: deletes a child removed from the parent\'s collection (also implies remove cascade).' },
    { id: 'f5', front: 'Where may cascade REMOVE go?', back: 'Only parent → owned child on one-to-one / one-to-many. Never on many-to-one or many-to-many.' },
    { id: 'f6', front: '@ManyToMany: List or Set?', back: 'Set. A List (bag) deletes all join rows and re-inserts the rest on every change.' },
    { id: 'f7', front: 'Entity equals/hashCode pattern?', back: 'equals: same type via instanceof, ids non-null and equal (via getters). hashCode: a constant such as <code>Employee.class.hashCode()</code>. Or an immutable business key.' },
    { id: 'f8', front: 'Hibernate 7 and <code>CascadeType.SAVE_UPDATE</code>?', back: 'Removed (with DELETE) in 7.0. Use JPA PERSIST/MERGE and REMOVE; <code>@Cascade</code> is deprecated.' },
    { id: 'f9', front: 'Join table with extra columns?', back: 'Map it as its own entity with two <code>@ManyToOne</code>s instead of <code>@ManyToMany</code>.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Write the helpers.</strong> <code>Order</code> has <code>@OneToMany(mappedBy = "order", cascade = ALL, orphanRemoval = true) List&lt;OrderLine&gt; lines</code>; <code>OrderLine</code> has <code>@ManyToOne(fetch = LAZY, optional = false) Order order</code>. Write <code>addLine</code> and <code>removeLine</code>, and say what SQL <code>removeLine</code> causes at flush.</p>',
      solution: '<pre><code class="language-java">public void addLine(OrderLine l)    { lines.add(l); l.setOrder(this); }\npublic void removeLine(OrderLine l) { lines.remove(l); l.setOrder(null); }</code></pre><p>With <code>orphanRemoval</code>, removing the line from the collection makes it an orphan, so flush issues a <code>delete from OrderLine where id=?</code> (as our <code>removeEmployee</code> did). Setting the back-reference to null keeps memory consistent; the row is deleted anyway, so the NOT NULL FK is never violated. A one-to-many <code>List</code> without <code>@OrderColumn</code> is also a bag, so consider a <code>Set</code>.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Fix equals/hashCode.</strong> This entity uses Lombok:</p><pre><code class="language-java">@Data @Entity\npublic class Author {\n    @Id @GeneratedValue private Long id;\n    private String name;\n    @OneToMany(mappedBy = "author") private List&lt;Book&gt; books = new ArrayList&lt;&gt;();\n}</code></pre><p>List three problems and write a proxy-safe replacement.</p>',
      hint: '<p>What fields does <code>@Data</code> put into equals, hashCode and toString? What happens to them on persist and on lazy loading?</p>',
      solution: '<p>Problems: (1) hashCode includes <code>id</code>, which changes on persist, stranding the entity in hash collections (we measured <code>contains</code> = false); (2) equals/hashCode/toString include <code>books</code>, which triggers lazy loading or <code>LazyInitializationException</code>; (3) if <code>Book</code> is also <code>@Data</code>, toString/hashCode recurse between the two until <code>StackOverflowError</code>.</p><pre><code class="language-java">@Entity @Getter @Setter\npublic class Author {\n    @Id @GeneratedValue private Long id;\n    private String name;\n    @OneToMany(mappedBy = "author") private Set&lt;Book&gt; books = new HashSet&lt;&gt;();\n    @Override public boolean equals(Object o) {\n        if (this == o) return true;\n        if (!(o instanceof Author other)) return false;\n        return getId() != null &amp;&amp; getId().equals(other.getId());\n    }\n    @Override public int hashCode() { return Author.class.hashCode(); }\n    @Override public String toString() { return "Author[" + id + ", " + name + "]"; }\n}</code></pre>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Hibernate_29Dec25.pdf', pages: '11–15', note: 'one-to-many, cascading, many-to-many examples; corrected' },
    { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '32–33', note: 'mutable keys in a HashSet' },
    { kind: 'web', title: 'Jakarta Persistence 3.2 Specification, §2.11 Entity relationships (owning side; cascade REMOVE; orphanRemoval)', publisher: 'Eclipse Foundation', url: 'https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Hibernate ORM 7.0 Migration Guide (SAVE_UPDATE and DELETE cascades removed)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.0/migration-guide/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'The best way to use the @ManyToMany annotation with JPA and Hibernate', publisher: 'Vlad Mihalcea', url: 'https://vladmihalcea.com/the-best-way-to-use-the-manytomany-annotation-with-jpa-and-hibernate/', retrieved: '2026-12-02' },
    { kind: 'web', title: 'How to implement equals and hashCode using the JPA entity identifier', publisher: 'Vlad Mihalcea', url: 'https://vladmihalcea.com/how-to-implement-equals-and-hashcode-using-the-jpa-entity-identifier/', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Lombok & Hibernate: How to Avoid Common Pitfalls', publisher: 'Thorben Janssen', url: 'https://thorben-janssen.com/lombok-hibernate-how-to-avoid-common-pitfalls/', retrieved: '2026-12-03' },
    { kind: 'note', title: 'Verified by running', note: 'All SQL, FK values, exceptions and set sizes come from g12a.l4.a (owning/inverse, orphanRemoval, cascade), g12a.l4.b (NOT NULL FK), g12a.l4.c (cascade ALL on @ManyToOne), g12a.l4.m2m (List vs Set, cascade ALL on @ManyToMany) and g12a.l4.eq (equals/hashCode) with Hibernate ORM 7.4.18.Final + PostgreSQL 17.11 (container) on Eclipse Temurin 25.0.5.1, 2026-12-10. Lombok was not run; its pitfalls are cited from Thorben Janssen.' }
  ]
});
