/* Lesson 12.6 — Querying: JPQL/HQL, Criteria, native SQL, pagination pitfalls.
   Facts: Hibernate ORM 7.4 migration guide & What's New (limits with fetch joins), 7.4 User Guide (bulk HQL,
   fail_on_pagination_over_collection_fetch), QueryProducer/Query Javadoc 7.4, Jakarta Persistence 3.2 spec (§3.11 native
   parameters, getSingleResultOrNull, set operations), PostgreSQL docs (LIMIT/OFFSET ordering).
   Every SQL statement, row count, exception and page listing comes from SCRATCH/verify/g12a (g12a.l6.Queries,
   g12a.l6.OffsetTies, legacy-src via javac) on Hibernate ORM 7.4.18.Final, plus h66.Pagination66 on Hibernate 6.6.39.Final
   for the old warning, against PostgreSQL 17.11 (container), Temurin 25.0.5.1, 2026-12-10. */
LP.registerLesson({
  id: '12.6',
  title: 'Querying',
  objectives: [
    'Pick the right typed query API: <code>createSelectionQuery</code>, <code>createMutationQuery</code>, <code>createQuery(hql, Class)</code>.',
    'Predict what a bulk <code>update</code>/<code>delete</code> returns and why the persistence context goes stale.',
    'Build a dynamic search with JPA Criteria and the static metamodel.',
    'Write native SQL safely: parameters, result types and portability.',
    'Paginate correctly: a unique ORDER BY, and what Hibernate 7.4 changed for collection fetch joins.'
  ],
  sections: [
    {
      id: 'jpql',
      title: 'JPQL and HQL: queries over entities',
      html: `
<p><dfn data-g="jpql">JPQL</dfn> looks like SQL, but it names entities and their attributes, not tables and columns: <code>select p from Product p where p.price &gt;= :min</code>. HQL is Hibernate's superset of JPQL. Hibernate translates either into SQL for your database's dialect.</p>
<p>Since Hibernate 6 the query API is typed and split by intent:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Call</th><th scope="col">Returns</th><th scope="col">Use for</th></tr></thead><tbody>
<tr><td><code>session.createSelectionQuery(hql, R.class)</code></td><td><code>SelectionQuery&lt;R&gt;</code></td><td>reads (Hibernate API)</td></tr>
<tr><td><code>session.createMutationQuery(hql)</code></td><td><code>MutationQuery</code></td><td><code>update</code>, <code>delete</code>, <code>insert … select</code></td></tr>
<tr><td><code>em.createQuery(jpql, R.class)</code></td><td><code>TypedQuery&lt;R&gt;</code> (Hibernate: <code>Query&lt;R&gt;</code>)</td><td>reads, JPA-portable</td></tr>
<tr><td><code>session.createQuery(hql)</code> (no type)</td><td>raw <code>Query</code></td><td>nothing new: deprecated since 6.0</td></tr>
</tbody></table></div>
<p>Hibernate's <code>Query&lt;R&gt;</code> extends <em>both</em> <code>SelectionQuery&lt;R&gt;</code> and <code>MutationQuery</code> for JPA compatibility. That is why the notes' line <code>Query query = session.createMutationQuery(hql)</code> (p.16) cannot compile: a <code>MutationQuery</code> is not a <code>Query</code>. javac 25 on Hibernate 7.4: <code>incompatible types: MutationQuery cannot be converted to Query</code>.</p>
<div class="callout"><span class="callout-title">Worked example: a projection straight into a record</span>
<pre><code class="language-java">public record ItemView(Long id, String name, BigDecimal price) {}

List&lt;ItemView&gt; top = session.createSelectionQuery(
        "select new g12a.l6.ItemView(i.id, i.name, i.price) from Item i " +
        "where i.price &gt;= :min order by i.price desc, i.id", ItemView.class)
    .setParameter("min", new BigDecimal("4"))
    .setMaxResults(3)
    .getResultList();</code></pre>
<pre><code class="language-sql">select i1_0.id,i1_0.name,i1_0.price from Item i1_0 where i1_0.price&gt;=? order by i1_0.price desc,i1_0.id fetch first ? rows only</code></pre>
<p>Result: <code>[ItemView[id=4, name=Pen 4, price=5.00], ItemView[id=9, …], ItemView[id=14, …]]</code>. Only the three columns are selected and nothing is managed, so there is nothing to dirty-check: the right shape for read-only screens (lesson 12.5).</p></div>
<p>JPA 3.2 also added <code>getSingleResultOrNull()</code> (our "no such name" lookup returned <code>null</code> instead of throwing <code>NoResultException</code>) and set operations: <code>select i.name from Item i where … union select i.name from Item i where …</code> ran as a SQL <code>union</code> and returned <code>[Pad 1, Pen 1]</code>.</p>`
    },
    {
      id: 'bulk',
      title: 'Bulk update and delete: fast, and invisible to the context',
      html: `
<p>A <dfn data-g="bulk-dml">bulk</dfn> HQL <code>update</code> or <code>delete</code> becomes one SQL statement. It does not load entities, does not run dirty checking, does not fire entity callbacks, and does not touch the persistence context.</p>
<div class="callout"><span class="callout-title">Worked example: the price rise nobody in this transaction can see</span>
<pre><code class="language-java">Item pen = session.createSelectionQuery("from Item where name = 'Pen 1'", Item.class).getSingleResult();
// pen: price=2.00 version=0
int rows = session.createMutationQuery("update Item set price = price * 1.10 where category = :c")
                  .setParameter("c", "pens").executeUpdate();</code></pre>
<pre><code class="language-sql">update Item i1_0 set price=(i1_0.price*1.10) where i1_0.category=?</code></pre>
<ul>
<li><code>executeUpdate()</code> returned <strong>25</strong>: the number of <em>rows</em> the database changed (the notes say "number of entities modified").</li>
<li><code>pen.getPrice()</code> was still <strong>2.00</strong>, and <code>session.find(Item.class, pen.getId())</code> returned the same stale object: <code>find</code> trusts the context (lesson 12.3).</li>
<li>The <code>@Version</code> column did not change. <code>update <strong>versioned</strong> Item set …</code> (HQL only) generated <code>…, version=(i1_0.version+1)</code> and also returned 25.</li>
<li>After <code>session.refresh(pen)</code>: price <strong>2.20</strong>, version <strong>1</strong>.</li>
</ul></div>
<p>So: run bulk statements at the start of a unit of work, or <code>clear()</code>/<code>refresh</code> afterwards. Spring Data's <code>@Modifying</code> queries have <code>clearAutomatically = true</code> for exactly this reason (lesson 12.9). Bulk HQL cannot use joins; use a subquery in the <code>where</code> clause.</p>`
    },
    {
      id: 'criteria-native',
      title: 'Criteria for dynamic queries, native SQL for the rest',
      html: `
<h3>JPA Criteria with the static metamodel</h3>
<p>When the <code>where</code> clause depends on which filters a user filled in, gluing JPQL strings together gets ugly and risky. The <dfn data-g="criteria-api">Criteria API</dfn> builds the query as objects. It is only type-safe with the <dfn data-g="static-metamodel">static metamodel</dfn>: classes like <code>Item_</code> generated by the <code>hibernate-processor</code> annotation processor, with one typed field per attribute. The notes call Criteria "type-safe" while using <code>root.get("price")</code> (p.22): a misspelled string there fails only at run time.</p>
<pre><code class="language-java">CriteriaBuilder cb = session.getCriteriaBuilder();
CriteriaQuery&lt;Item&gt; cq = cb.createQuery(Item.class);
Root&lt;Item&gt; root = cq.from(Item.class);
List&lt;Predicate&gt; where = new ArrayList&lt;&gt;();
if (category != null) where.add(cb.equal(root.get(Item_.category), category));
if (min != null)      where.add(cb.greaterThanOrEqualTo(root.get(Item_.price), min));
if (max != null)      where.add(cb.lessThanOrEqualTo(root.get(Item_.price), max));
if (nameLike != null) where.add(cb.like(root.get(Item_.name), nameLike));
cq.select(root).where(where.toArray(Predicate[]::new))
  .orderBy(cb.asc(root.get(Item_.price)), cb.asc(root.get(Item_.id)));
List&lt;Item&gt; result = session.createQuery(cq).getResultList();</code></pre>
<p>With <code>category="pens"</code>, <code>min=3</code>, <code>max=null</code>, <code>nameLike="Pen 1%"</code>, Hibernate generated <code>… where i1_0.category=? and i1_0.price&gt;=? and i1_0.name like ? escape '' order by i1_0.price,i1_0.id</code> and returned 6 rows. The <code>max</code> filter simply did not appear. <code>root.get(Item_.price)</code> is a <code>Path&lt;BigDecimal&gt;</code>, so comparing it with a String does not compile. (Spring Data wraps the same API as Specifications, lesson 12.9.)</p>
<h3>Native SQL</h3>
<p>Drop to SQL for window functions, vendor features or hand-tuned statements (lesson 10.3). Three details matter:</p>
<ul>
<li><strong>Parameters.</strong> Always bind; never concatenate (lesson 10.10). On Hibernate 7.4, <code>:min</code>, <code>?1</code> and plain JDBC <code>?</code> all worked and all became <code>price &gt; ?</code>. The JPA spec, though, says named parameters are not defined for native queries; only positional ones are portable.</li>
<li><strong>Types.</strong> A <code>numeric</code> column comes back as <code>BigDecimal</code>. The notes' <code>(Double) result[1]</code> (p.19) failed with <code>ClassCastException: class java.math.BigDecimal cannot be cast to class java.lang.Double</code>. Ask for a typed result or a record instead of <code>Object[]</code>.</li>
<li><strong>Flushing.</strong> Through the JPA API native SQL flushes pending changes first; on a natively bootstrapped Session it does not unless you register the tables (lesson 12.3).</li>
</ul>`
    },
    {
      id: 'notes-queries',
      title: 'Spot the bug: the notes’ query snippets',
      html: `
<p>Five snippets from the notes' querying pages (Hibernate pp. 16–23), condensed into one listing. Each was compiled or run against Hibernate 7.4.</p>`,
      widget: {
        type: 'codecompare',
        title: 'HQL, native SQL and Criteria (notes, Hibernate pp. 16–23, condensed)',
        intro: '<p>Look at declared types, what the comments promise, and which APIs still exist.</p>',
        lang: 'java',
        buggy:
'// p.16: bulk update\n' +
'String hql = "UPDATE Product p SET p.price = :newPrice WHERE p.name = :productName";\n' +
'Query query = session.createMutationQuery(hql);\n' +
'query.setParameter("newPrice", 60000.0);\n' +
'query.setParameter("productName", "Laptop");\n' +
'int result = query.executeUpdate();\n' +
'System.out.println("Number of entities modified: " + result);\n' +
'\n' +
'// p.18: native query returning entities\n' +
'List<Product> list = session.createNativeQuery(\n' +
'        "SELECT * FROM product WHERE price > :minPrice", Product.class)\n' +
'    .setParameter("minPrice", 1000.0).list();\n' +
'\n' +
'// p.19: scalar native query\n' +
'Object[] row = (Object[]) session.createNativeQuery(\n' +
'        "SELECT name, price FROM product WHERE id = ?")\n' +
'    .setParameter(1, 1).uniqueResult();\n' +
'Double price = (Double) row[1];\n' +
'\n' +
'// p.22-23: "the standardized, type-safe JPA Criteria API"\n' +
'cq.select(root).where(cb.between(root.get("price"), 500.0, 2000.0));\n' +
'// legacy alternative, "deprecated since Hibernate 5.2":\n' +
'// session.createCriteria(Product.class).add(Restrictions.between("price", 500.0, 2000.0));\n',
        bugs: [
          { lines: [3], text: '<strong>Does not compile.</strong> <code>createMutationQuery</code> returns <code>MutationQuery</code>; <code>Query</code> extends it, not the other way round. javac: <code>incompatible types: MutationQuery cannot be converted to Query</code>. Declare <code>MutationQuery query</code>.' },
          { lines: [7], text: '<strong>Rows, not entities.</strong> <code>executeUpdate()</code> returns the database\'s affected-row count, and no managed entity sees the change. Our 25-row update left an already-loaded entity at its old price and version.' },
          { lines: [11], text: '<strong>Named parameter in native SQL.</strong> It works on Hibernate (an extension), but the JPA spec only defines positional parameters for native queries. Use <code>?1</code> if portability matters.' },
          { lines: [15, 16], text: '<strong>Untyped native query.</strong> <code>createNativeQuery(String)</code> without a result type is deprecated since 6.0 (as is <code>createQuery(String)</code>; javac 25 printed <code>warning: [deprecation] createQuery(String) in Session has been deprecated</code>). Pass a result class.' },
          { lines: [18], text: '<strong>ClassCastException on a numeric column.</strong> <code>numeric</code>/<code>decimal</code> maps to <code>BigDecimal</code>. Our run: <code>class java.math.BigDecimal cannot be cast to class java.lang.Double</code>. It only "worked" in the notes because their price column was a <code>double</code>.' },
          { lines: [21], text: '<strong>Not type-safe.</strong> <code>root.get("price")</code> is a string lookup; a typo or type mismatch surfaces at run time. Use the generated metamodel: <code>root.get(Product_.price)</code>.' },
          { lines: [23], text: '<strong>Removed, not deprecated.</strong> Legacy <code>org.hibernate.Criteria</code> was removed in Hibernate 6.0. javac 25: <code>cannot find symbol: method createCriteria(Class&lt;Product&gt;)</code>.' }
        ],
        fixed:
'// bulk update: typed, BigDecimal money, row count, context cleared afterwards\n' +
'MutationQuery query = session.createMutationQuery(\n' +
'        "update Product p set p.price = :newPrice where p.name = :productName");\n' +
'int rows = query.setParameter("newPrice", new BigDecimal("600.00"))\n' +
'                .setParameter("productName", "Laptop")\n' +
'                .executeUpdate();\n' +
'System.out.println("Rows updated: " + rows);\n' +
'session.clear();   // or refresh entities you still hold\n' +
'\n' +
'// native query returning entities, positional parameter\n' +
'List<Product> list = session.createNativeQuery(\n' +
'        "select * from product where price > ?1", Product.class)\n' +
'    .setParameter(1, new BigDecimal("1000")).getResultList();\n' +
'\n' +
'// scalar native query: typed result\n' +
'record NamePrice(String name, BigDecimal price) {}\n' +
'NamePrice np = session.createNativeQuery(\n' +
'        "select name, price from product where id = ?1", NamePrice.class)\n' +
'    .setParameter(1, 1L).getSingleResult();\n' +
'\n' +
'// Criteria with the static metamodel (generated by hibernate-processor)\n' +
'cq.select(root).where(cb.between(root.get(Product_.price),\n' +
'        new BigDecimal("500"), new BigDecimal("2000")));\n',
        fixedNote: '<p>The typed <code>MutationQuery</code>, positional native parameter and metamodel Criteria forms were all run on Hibernate 7.4.18. <span class="uncertain">The record result for a native scalar query (<code>NamePrice.class</code>) was not run in this lesson; if your version rejects it, use <code>createNativeQuery(sql, Object[].class)</code> and read <code>BigDecimal</code> from index 1.</span></p>'
      }
    },
    {
      id: 'pagination',
      title: 'Pagination pitfalls',
      html: `
<p><code>setFirstResult(offset).setMaxResults(size)</code> becomes <code>offset ? rows fetch first ? rows only</code> on PostgreSQL. The notes compute <code>firstResult = (page − 1) × size</code> correctly (p.17–18). Two things go wrong in practice.</p>
<h3>1. The ORDER BY must be unique</h3>
<p>PostgreSQL's documentation is explicit: with LIMIT, use an ORDER BY "that constrains the result rows into a unique order", or you get an unpredictable subset, and different LIMIT/OFFSET values can produce different orders. We stored 40 items with only 4 distinct prices and paged through them ordered by <code>price</code> alone.</p>`,
      widget: {
        type: 'tableviz',
        title: 'OFFSET pages ordered by a non-unique column',
        intro: '<p>40 items, 10 at each of 4 prices. Real output from PostgreSQL 17.11 via Hibernate 7.4.18.</p>',
        frames: [
          { caption: '<strong>Page 1 of 7, <code>order by i.price</code>.</strong> Seven of the ten items priced 1.00, in no particular order.',
            tables: [{ title: 'page 1', columns: ['#', 'name', 'price'], rows: [[1, 'Item 20', '1.00'], [2, 'Item 24', '1.00'], [3, 'Item 4', '1.00'], [4, 'Item 16', '1.00'], [5, 'Item 8', '1.00'], [6, 'Item 12', '1.00'], [7, 'Item 28', '1.00']] }] },
          { caption: '<strong>Page 2 (offset 7).</strong> The database chose a different order for this query: Items 4, 16 and 28 appear <em>again</em>, while Items 32, 36 and 40, which also cost 1.00 and belong in the first ten positions, appeared on neither page.',
            tables: [{ title: 'page 2', columns: ['#', 'name', 'price'], rows: [[8, 'Item 4', '1.00'], [9, 'Item 16', '1.00'], [10, 'Item 28', '1.00'], [11, 'Item 21', '2.00'], [12, 'Item 13', '2.00'], [13, 'Item 17', '2.00'], [14, 'Item 25', '2.00']], mark: { rows: { 0: 'warn', 1: 'warn', 2: 'warn' } } }] },
          { caption: '<strong>All pages, three page sizes.</strong> With <code>order by i.price</code> every size repeated some rows and lost the same number. Adding the primary key as a tie-breaker, <code>order by i.price, i.id</code>, fixed every case.',
            tables: [{ columns: ['page size', 'ORDER BY', 'rows returned', 'distinct', 'duplicates', 'never shown'], rows: [
              [3, 'price', 40, 33, 7, 7], [3, 'price, id', 40, 40, 0, 0],
              [7, 'price', 40, 35, 5, 5], [7, 'price, id', 40, 40, 0, 0],
              [9, 'price', 40, 38, 2, 2], [9, 'price, id', 40, 40, 0, 0]],
              mark: { rows: { 0: 'del', 2: 'del', 4: 'del', 1: 'match', 3: 'match', 5: 'match' } } }] }
        ]
      }
    },
    {
      id: 'fetch-limit',
      title: 'Pagination with a collection fetch join: fixed in 7.4',
      html: `
<h3>2. Limits and <code>join fetch</code> of a collection</h3>
<p>"Give me the first 2 departments, with their employees loaded" is <code>select d from Department d join fetch d.employees order by d.name</code> with <code>setMaxResults(2)</code>. The SQL join returns one row per <em>employee</em>, so a plain <code>LIMIT 2</code> would cut a department's employee list in half.</p>
<div class="callout"><span class="callout-title">Worked example: the same query on Hibernate 6.6 and 7.4</span>
<p><strong>Hibernate 6.6.39</strong> fetched <em>every</em> row and paginated in memory, with a warning:</p>
<pre><code class="language-bash">WARN [org.hibernate.orm.query] HHH90003004: firstResult/maxResults specified with collection fetch; applying in memory
select d1_0.id,e1_0.department_id,e1_0.id,e1_0.name,d1_0.name from Department d1_0 join Employee e1_0 on d1_0.id=e1_0.department_id order by d1_0.name</code></pre>
<p>With <code>hibernate.query.fail_on_pagination_over_collection_fetch=true</code> it threw instead: <code>HibernateException: setFirstResult() or setMaxResults() specified with collection fetch join (in-memory pagination was about to be applied, but 'hibernate.query.fail_on_pagination_over_collection_fetch' is enabled)</code>.</p>
<p><strong>Hibernate 7.4.18</strong> put the limit inside a subquery over departments, then joined the employees. No warning was logged:</p>
<pre><code class="language-sql">select d1_0.id,e1_0.department_id,e1_0.id,e1_0.name,d1_0.name
from (select d1_0.id,d1_0.name from Department d1_0
      where exists(select 1 from Employee e1_0 where d1_0.id=e1_0.department_id)
      order by d1_0.name offset ? rows fetch first ? rows only) d1_0(id,name)
join Employee e1_0 on d1_0.id=e1_0.department_id order by d1_0.name</code></pre>
<p>Both versions returned 2 departments with 3 employees each; only 7.4 did it without loading the whole table.</p></div>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: in-memory pagination before 7.4</span>
<p>In Hibernate 6.x and 7.0–7.3, a limit plus a collection fetch join was applied in the JVM (warning HHH90003004). The 7.4 migration guide: the limit "is now processed as part of the SQL query", on every supported database except Sybase ASE. The old behaviour is available with the query hint <code>org.hibernate.limitInMemory</code>, which the 7.4 notes say "will almost certainly harm performance". In our 7.4.18 run that hint brought back the unlimited SQL but logged no HHH90003004 warning, and <code>fail_on_pagination_over_collection_fetch=true</code> did not stop it either, so on 7.4 do not rely on the warning to find these queries.</p></aside>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><code>Query q = session.createMutationQuery(…)</code>: does not compile; use <code>MutationQuery</code>.</li>
<li>Reading entities after a bulk update without <code>clear()</code>/<code>refresh</code>, or expecting it to bump <code>@Version</code> or fire <code>@PreUpdate</code>.</li>
<li>Calling Criteria "type-safe" with string paths.</li>
<li>Casting native results to <code>Double</code> when the column is <code>numeric</code>.</li>
<li>Paging with an ORDER BY that has ties. Always end it with the primary key.</li>
<li>Deep OFFSET pages: the database still reads and discards every skipped row (PostgreSQL docs); use keyset pagination for deep or infinite scrolling (lesson 10.3).</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: two-query pagination and when to go native</summary><div>
<p><strong>Two-query pattern.</strong> Before 7.4, the safe way to page parents with their children was: query a page of ids (<code>select d.id from Department d order by d.name, d.id</code> with limits), then <code>select d from Department d join fetch d.employees where d.id in :ids</code>. It still helps when you need more control than the 7.4 subquery gives, for example sorting by a child aggregate, or on Sybase ASE.</p>
<p><strong>When to go native.</strong> Window functions, recursive CTEs, <code>INSERT … ON CONFLICT</code>, full-text search, JSON operators: HQL covers more of these each release, but native SQL mapped to a record is fine. Keep native queries in one repository class so a database change has one place to look.</p>
<p><strong>Count queries.</strong> A page UI often needs a total count, a second query over the same filters. Spring Data's <code>Slice</code> avoids it by fetching one extra row (lesson 12.9).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why do Spring Data <code>@Modifying</code> queries often need <code>clearAutomatically = true</code>?" Bulk statements bypass the persistence context, so entities loaded earlier in the transaction keep stale values.</li>
<li>"What does <code>executeUpdate()</code> return?" The affected-row count from the database, not a count of entities.</li>
<li>Senior: "Our product list shows some items twice and never shows others." OFFSET over a non-unique ORDER BY. Add the primary key as the last sort column; consider keyset pagination.</li>
<li>Senior: "Is paginating a <code>join fetch</code> of a collection safe?" On Hibernate 7.4+ yes on most databases (the limit goes into a subquery); before 7.4 it loaded everything and paginated in memory.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Reads: <code>createSelectionQuery(hql, R.class)</code> or JPA <code>createQuery(jpql, R.class)</code>; writes: <code>createMutationQuery</code> → <code>MutationQuery</code>. Untyped <code>createQuery(String)</code> is deprecated.',
    'Bulk <code>update</code>/<code>delete</code> returns a row count and bypasses the persistence context; <code>@Version</code> moves only with <code>update versioned</code>. Clear or refresh afterwards.',
    'Criteria is for dynamic queries and is type-safe only with the static metamodel (<code>Item_.price</code>).',
    'Native SQL: bind parameters (positional is portable), map <code>numeric</code> to <code>BigDecimal</code>, mind the flush rule of your bootstrap.',
    'Paginate with a unique ORDER BY (end with the id): with ties, our pages repeated and lost rows.',
    'Since Hibernate 7.4, a limit with a collection <code>join fetch</code> runs in SQL; earlier versions paginated in memory (HHH90003004).'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'What is the declared return type of <code>session.createMutationQuery("update Item set …")</code> in Hibernate 7?',
      choices: ['<code>MutationQuery</code>', '<code>Query&lt;Item&gt;</code>', '<code>SelectionQuery&lt;Integer&gt;</code>', '<code>TypedQuery&lt;Object&gt;</code>'], answer: 0,
      explain: '<p><code>MutationQuery</code>. <code>Query&lt;R&gt;</code> extends it, so assigning the result to <code>Query</code> (as the notes do) fails with "incompatible types: MutationQuery cannot be converted to Query".</p>' },
    { id: 'q2', type: 'tf', prompt: 'After a bulk HQL <code>update Item set price = price * 1.10</code>, an <code>Item</code> already loaded in the same session shows the new price.', answer: false,
      explain: '<p>False. Bulk statements bypass the persistence context. Our loaded item stayed at 2.00 until <code>refresh</code> showed 2.20.</p>' },
    { id: 'q3', type: 'fill', prompt: 'Which HQL keyword, placed after <code>update</code>, makes a bulk update also increment the <code>@Version</code> column?',
      answer: 'versioned', accept: ['VERSIONED', 'update versioned'],
      explain: '<p><code>update versioned Item set …</code> generated <code>version=(i1_0.version+1)</code>. Plain bulk updates leave the version alone, which can defeat optimistic locking (lesson 12.8).</p>' },
    { id: 'q4', type: 'mcq', prompt: 'A native query selects a <code>numeric(10,2)</code> column into <code>Object[]</code>. What does <code>(Double) row[1]</code> do?',
      choices: ['Throws <code>ClassCastException</code>: the value is a <code>BigDecimal</code>', 'Converts the value to double', 'Returns null', 'Fails to compile'], answer: 0,
      explain: '<p>JDBC maps <code>numeric</code> to <code>BigDecimal</code>. Our run: <code>class java.math.BigDecimal cannot be cast to class java.lang.Double</code>.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'Why is <code>cb.equal(root.get(Item_.category), category)</code> better than <code>cb.equal(root.get("category"), category)</code>?',
      choices: ['The compiler checks the attribute name and type', 'It runs faster SQL', 'It avoids a join', 'It enables the query cache'], answer: 0,
      explain: '<p><code>Item_</code> is generated from the entity, so a renamed or mistyped attribute fails to compile. Both produce the same SQL.</p>' },
    { id: 'q6', type: 'scenario', stem: '<p>An admin screen lists products 20 per page with <code>order by p.price</code>. Many products share a price. Users report that some products appear on two pages and others never appear.</p>',
      prompt: 'What is the minimal fix?',
      choices: ['Order by <code>p.price, p.id</code>', 'Increase the page size to 50', 'Add <code>distinct</code> to the query', 'Wrap each page in its own transaction'], answer: 0,
      explain: '<p>With ties, the database may order equal rows differently for each LIMIT/OFFSET. In our 40-row test, <code>order by price</code> with pages of 7 duplicated 5 rows and lost 5; adding <code>id</code> fixed every page size.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'On Hibernate 7.4, what SQL does <code>select d from Department d join fetch d.employees</code> with <code>setMaxResults(2)</code> produce on PostgreSQL?',
      choices: ['A subquery that limits departments, joined to employees', 'A full join of all rows, paginated in memory with warning HHH90003004', 'A LIMIT 2 on the joined rows', 'An exception, because collections cannot be paginated'], answer: 0,
      explain: '<p>7.4 moved the limit into SQL: <code>from (select … from Department … offset ? rows fetch first ? rows only) d1_0 join Employee …</code>. Hibernate 6.6 did the in-memory version with the HHH90003004 warning.</p>' },
    { id: 'q8', type: 'tf', prompt: 'The Jakarta Persistence specification guarantees that named parameters such as <code>:min</code> work in native SQL queries.', answer: false,
      explain: '<p>False. The spec says named parameters are not defined for native queries; only positional parameters are portable. Hibernate supports named ones as an extension (they worked in our run).</p>' },
    { id: 'q9', type: 'mcq', prompt: 'A bulk update matched 25 rows. What does <code>executeUpdate()</code> return?',
      choices: ['25, the affected-row count', 'The number of managed entities that were changed', '1, the number of statements', 'void'], answer: 0,
      explain: '<p>It returns the database\'s row count (25 in our run). No entities were loaded or changed in memory.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Hibernate 6+/7 query creation methods?', back: '<code>createSelectionQuery(hql, R.class)</code> → SelectionQuery; <code>createMutationQuery(hql)</code> → MutationQuery; <code>createQuery(hql, R.class)</code> → Query (extends both). Untyped <code>createQuery(String)</code> deprecated.' },
    { id: 'f2', front: 'Bulk update/delete caveats?', back: 'Returns rows affected; bypasses the persistence context; no callbacks; no version bump unless <code>update versioned</code>; no joins (use subqueries). Clear or refresh afterwards.' },
    { id: 'f3', front: 'What makes JPA Criteria type-safe?', back: 'The static metamodel (<code>Item_.price</code>), generated by <code>hibernate-processor</code>. String paths are not type-safe.' },
    { id: 'f4', front: 'Portable parameters in native SQL?', back: 'Positional (<code>?1</code>). Named parameters are a Hibernate extension.' },
    { id: 'f5', front: 'Java type of a <code>numeric</code> column in a native result?', back: '<code>BigDecimal</code>. Casting to Double throws ClassCastException.' },
    { id: 'f6', front: 'Rule for ORDER BY with LIMIT/OFFSET?', back: 'Make it unique: end with the primary key. Ties produce repeated and missing rows across pages.' },
    { id: 'f7', front: 'Collection fetch join + setMaxResults, before and since 7.4?', back: 'Before: whole result loaded, paginated in memory (HHH90003004). Since 7.4: limit in a SQL subquery (not Sybase ASE). Hint <code>org.hibernate.limitInMemory</code> restores the old way.' },
    { id: 'f8', front: 'JPA 3.2 query additions?', back: '<code>getSingleResultOrNull()</code>; <code>union</code>/<code>intersect</code>/<code>except</code> in JPQL.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Dynamic search.</strong> Write a method <code>List&lt;Item&gt; search(String category, BigDecimal min, BigDecimal max, String namePrefix, int page, int size)</code> with JPA Criteria and the metamodel. Any argument may be null. Results must page reliably.</p>',
      hint: '<p>Collect predicates in a list, add one per non-null argument, and make the ORDER BY unique.</p>',
      solution: '<pre><code class="language-java">List&lt;Item&gt; search(String category, BigDecimal min, BigDecimal max, String namePrefix, int page, int size) {\n    CriteriaBuilder cb = session.getCriteriaBuilder();\n    CriteriaQuery&lt;Item&gt; cq = cb.createQuery(Item.class);\n    Root&lt;Item&gt; i = cq.from(Item.class);\n    List&lt;Predicate&gt; p = new ArrayList&lt;&gt;();\n    if (category != null)   p.add(cb.equal(i.get(Item_.category), category));\n    if (min != null)        p.add(cb.greaterThanOrEqualTo(i.get(Item_.price), min));\n    if (max != null)        p.add(cb.lessThanOrEqualTo(i.get(Item_.price), max));\n    if (namePrefix != null) p.add(cb.like(i.get(Item_.name), namePrefix + "%"));\n    cq.select(i).where(p.toArray(Predicate[]::new))\n      .orderBy(cb.asc(i.get(Item_.price)), cb.asc(i.get(Item_.id)));   // unique order\n    return session.createQuery(cq)\n                  .setFirstResult(page * size).setMaxResults(size)\n                  .getResultList();\n}</code></pre><p>The predicate-list part is what our run executed (6 rows, <code>like ? escape \'\'</code>). Escape <code>%</code> and <code>_</code> in user-supplied prefixes if they may contain them.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Fix the paginated query.</strong> This runs on Hibernate 6.6 and logs HHH90003004. Rewrite it so that each page is limited in SQL on 6.6 too.</p><pre><code class="language-java">List&lt;Department&gt; page = session.createSelectionQuery(\n    "select d from Department d join fetch d.employees order by d.name", Department.class)\n  .setFirstResult(20).setMaxResults(10).getResultList();</code></pre>',
      solution: '<pre><code class="language-java">List&lt;Long&gt; ids = session.createSelectionQuery(\n    "select d.id from Department d order by d.name, d.id", Long.class)\n  .setFirstResult(20).setMaxResults(10).getResultList();\nList&lt;Department&gt; page = session.createSelectionQuery(\n    "select d from Department d join fetch d.employees where d.id in :ids order by d.name, d.id", Department.class)\n  .setParameter("ids", ids).getResultList();</code></pre><p>Two queries, both limited by the database. Note the unique ORDER BY in both. On 7.4 the original query is already limited in SQL, but the tie-breaker is still needed. Departments with no employees are included here (the inner <code>join fetch</code> in the original drops them); use <code>left join fetch</code> if that matters.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Hibernate_29Dec25.pdf', pages: '15–19, 22–23', note: 'HQL, bulk update/delete, pagination, native SQL, Criteria; corrected' },
    { kind: 'web', title: 'Hibernate ORM 7.4 Migration Guide (Limits and fetch joins)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.4/migration-guide/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Hibernate ORM 7.4 What’s New (Limits and Fetch Joins; org.hibernate.limitInMemory)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.4/whats-new/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Hibernate ORM 7.4 User Guide (bulk HQL, A.16.5 fail_on_pagination_over_collection_fetch)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.4/userguide/html_single/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'QueryProducer (Hibernate ORM 7.4 Javadoc)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.4/javadocs/org/hibernate/query/QueryProducer.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Query (Hibernate ORM 7.4 Javadoc)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.4/javadocs/org/hibernate/query/Query.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Jakarta Persistence 3.2 Specification (§3.11 native query parameters; getSingleResultOrNull; set operations)', publisher: 'Eclipse Foundation', url: 'https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2', retrieved: '2026-12-10' },
    { kind: 'web', title: 'PostgreSQL documentation: LIMIT and OFFSET', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/queries-limit.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Spring Data JPA Reference: JPA Query Methods (@Modifying clearAutomatically)', publisher: 'Spring', url: 'https://docs.spring.io/spring-data/jpa/reference/jpa/query-methods.html', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'g12a.l6.Queries and g12a.l6.OffsetTies ran on Hibernate ORM 7.4.18.Final (with hibernate-processor 7.4.18 generating Item_) and h66.Pagination66 on Hibernate ORM 6.6.39.Final, all against PostgreSQL 17.11 (container) on Eclipse Temurin 25.0.5.1, 2026-12-10. The compiler messages come from javac 25 on legacy-src. Exercise 2\'s two-query rewrite was not run.' }
  ]
});
