/* Lesson 12.2 — Entity mapping: identifiers & generation, embeddables, inheritance, enums & converters.
   Facts: Hibernate ORM 7.4 User Guide (§3.2.5 enums, §3.2.50 converters, §3.7 identifiers, §3.14 inheritance, §31.5),
   Jakarta Persistence 3.2 spec (§2.14 inheritance, §3.9 converters, Embedded/AttributeOverride sources),
   Hibernate 6.0 and 7.0 migration guides. Every DDL line, SQL statement and count comes from SCRATCH/verify/g12a
   (g12a.l2.ids.Ids, g12a.l2.enums.Enums, g12a.l2.{st,jn,tpc}.Run) on Hibernate ORM 7.4.18.Final + PostgreSQL 17.11
   (container), Temurin 25.0.5.1, 2026-12-10. JDBC batching was observed through the org.hibernate.orm.jdbc.batch log. */
LP.registerLesson({
  id: '12.2',
  title: 'Entity mapping',
  objectives: [
    'Choose an id generation strategy and predict when each INSERT runs and whether it can be batched.',
    'Explain how a sequence with <code>allocationSize = 50</code> and the pooled optimizer saves round trips.',
    'Map a value object used twice with <code>@Embeddable</code> and <code>@AttributeOverride</code> (records allowed in JPA 3.2).',
    'Choose between SINGLE_TABLE, JOINED, TABLE_PER_CLASS and <code>@MappedSuperclass</code> from the SQL each produces.',
    'Map enums so a reordering cannot corrupt data, using <code>EnumType.STRING</code> or an <code>AttributeConverter</code>.'
  ],
  sections: [
    {
      id: 'entity',
      title: 'An entity, and what the annotations really do',
      html: `
<p>An entity is a class whose instances map to rows. The minimum is <code>@Entity</code>, an <code>@Id</code>, and a no-argument constructor (it may be <code>protected</code>). Everything else has a default: the table is named after the entity, each field becomes a column, <code>String</code> becomes <code>varchar(255)</code>, <code>BigDecimal</code> becomes <code>numeric(38,2)</code> on PostgreSQL unless you set <code>precision</code>/<code>scale</code>.</p>
<p>Here is the entity used through this lesson, and the table Hibernate 7.4 generated for it:</p>
<pre><code class="language-java">@Entity @Table(name = "purchase_order")
public class PurchaseOrder {
    public enum Status { NEW, PAID, SHIPPED }

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "order_seq")
    @SequenceGenerator(name = "order_seq", sequenceName = "order_seq", allocationSize = 50)
    private Long id;

    @Embedded
    @AttributeOverride(name = "street", column = @Column(name = "bill_street"))
    @AttributeOverride(name = "city",   column = @Column(name = "bill_city"))
    @AttributeOverride(name = "zip",    column = @Column(name = "bill_zip"))
    private Address billing;

    @Embedded
    @AttributeOverride(name = "street", column = @Column(name = "ship_street"))
    @AttributeOverride(name = "city",   column = @Column(name = "ship_city"))
    @AttributeOverride(name = "zip",    column = @Column(name = "ship_zip"))
    private Address shipping;

    @Column(precision = 12, scale = 2, nullable = false)
    private BigDecimal total;

    private Instant placedAt;

    @Enumerated(EnumType.STRING)
    private Status status;
    protected PurchaseOrder() {}
}

@Embeddable
public record Address(String street, String city, String zip) {}   // records allowed since JPA 3.2</code></pre>
<pre><code class="language-sql">create sequence order_seq start with 1 increment by 50
create table purchase_order (total numeric(12,2) not null, id bigint not null,
  placedAt timestamp(6) with time zone, bill_city varchar(255), bill_street varchar(255), bill_zip varchar(255),
  ship_city varchar(255), ship_street varchar(255), ship_zip varchar(255),
  status varchar(255) check ((status in ('NEW','PAID','SHIPPED'))), primary key (id))</code></pre>
<p>Things to notice: <code>Instant</code> maps straight to <code>timestamp with time zone</code> (no <code>@Temporal</code>); the record <code>Address</code>, an <dfn data-g="embeddable">embeddable</dfn> value object with no id of its own, was stored, read back and printed as <code>Address[street=9 Dock Rd, city=Hull, zip=HU1]</code>; and the STRING enum got a CHECK constraint listing its names.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes from the notes' annotation tables (Hibernate pp. 7–8)</span><ul>
<li><strong><code>@Embedded(attributeOverride = …)</code>.</strong> <code>@Embedded</code> has no members. javac 25 against Hibernate 7.4: <code>cannot find symbol: method attributeOverride(), location: @interface Embedded</code>. Put <code>@AttributeOverride</code> (repeatable) on the field, as above.</li>
<li><strong>"<code>@Entity</code> has no attributes."</strong> It has <code>name</code>, which sets the entity name used in JPQL/HQL.</li>
<li><strong>"<code>insertable/updatable = false</code> make the column read-only in the DB."</strong> They only remove the column from the INSERT/UPDATE statements Hibernate generates. Other SQL can still write it.</li>
<li><strong>"<code>nullable</code>, <code>unique</code>, <code>length</code> enforce constraints."</strong> They feed schema generation (DDL), e.g. <code>not null</code> above. In production the schema comes from migrations (lesson 10.11), so validate with Bean Validation too.</li>
<li><strong><code>double price</code></strong> (p.2). Use <code>BigDecimal</code> with <code>precision</code> and <code>scale</code>.</li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: dates and the old shared sequence</span>
<p><code>@Temporal(TemporalType.TIMESTAMP) java.util.Date</code> is deprecated in Jakarta Persistence 3.2 "in favour of java.time"; use <code>Instant</code>, <code>LocalDate</code> or <code>LocalDateTime</code>, and Hibernate 7 rejects <code>@Temporal</code> combined with a converter. Hibernate 7.4 also has a new <code>@org.hibernate.annotations.Temporal</code> for history-keeping tables: same simple name, unrelated feature.
Before Hibernate 6.0, a bare <code>@GeneratedValue</code> shared one <code>hibernate_sequence</code> across all entities; now each hierarchy gets its own <code>&lt;entity&gt;_SEQ</code> (our <code>Invoice</code> got <code>create sequence Invoice_SEQ start with 1 increment by 50</code>).</p></aside>`
    },
    {
      id: 'ids',
      title: 'Identifiers: SEQUENCE vs IDENTITY, and why batching cares',
      html: `
<p>Hibernate must know an entity's id when it becomes managed, because the persistence context is keyed by id (lesson 12.3). How it gets one decides when SQL runs:</p>
<ul>
<li><strong><dfn data-g="sequence-generator">SEQUENCE</dfn></strong>: ask the database sequence for numbers <em>before</em> inserting. The INSERTs can wait for flush and go out as a <dfn data-g="jdbc-batching">JDBC batch</dfn>.</li>
<li><strong>IDENTITY</strong> (auto-increment column): the database assigns the id <em>during</em> the INSERT, so Hibernate must insert at <code>persist()</code> time to learn it. The user guide says Hibernate then cannot batch inserts.</li>
<li><strong>AUTO</strong> (a bare <code>@GeneratedValue</code> on a numeric id): a sequence where the database supports one; since 6.0, one per hierarchy with allocation size 50.</li>
<li><strong>TABLE</strong>: a row in a counter table, updated under a lock in a separate transaction. Portable but slow; avoid. Since 7.0, <code>GenerationType.SEQUENCE</code> pairs only with <code>@SequenceGenerator</code> and <code>TABLE</code> only with <code>@TableGenerator</code>.</li>
</ul>
<p>The <dfn data-g="pooled-optimizer">pooled optimizer</dfn> is why <code>allocationSize = 50</code> matters: the sequence increments by 50, and Hibernate hands out the 50 ids in between from memory. The sequence's <code>INCREMENT BY</code> must match the allocation size.</p>
<div class="callout"><span class="callout-title">Worked example: persist 3 orders, then 120, with <code>hibernate.jdbc.batch_size=20</code></span>
<p>Step through the two strategies. Numbers are from the SQL log and Hibernate's batch log (<code>Executing JDBC batch (3 / 20)</code>).</p></div>`,
      widget: {
        type: 'tableviz',
        title: 'When does each INSERT run?',
        intro: '<p>Same unit of work, two id strategies, on Hibernate 7.4.18 + PostgreSQL 17.</p>',
        frames: [
          { caption: '<strong>SEQUENCE, allocationSize 50, 3 orders.</strong> The pooled optimizer calls <code>nextval</code> twice on first use (values 1 and 51 bracket the block); ids 1–3 are handed out from memory. Nothing is inserted until commit, then all three INSERTs go in <strong>one JDBC batch</strong>.',
            tables: [{ columns: ['step', 'Java call', 'SQL sent', 'id'], rows: [
              [1, 'persist(order 1)', "select nextval('order_seq')", 1],
              [2, 'persist(order 2)', "select nextval('order_seq')", 2],
              [3, 'persist(order 3)', '(none)', 3],
              [4, 'commit → flush', 'insert into purchase_order … ×3 (1 batch: 3 / 20)', null]],
              mark: { rows: { 3: 'match' } } }] },
          { caption: '<strong>IDENTITY, 3 orders.</strong> Each <code>persist()</code> runs its INSERT immediately to get the id back; commit has nothing left to send. <code>batch_size=20</code> was set, yet no batch was created.',
            tables: [{ columns: ['step', 'Java call', 'SQL sent', 'id'], rows: [
              [1, 'persist(order 1)', 'insert into identity_order (total) values (?)', 1],
              [2, 'persist(order 2)', 'insert into identity_order (total) values (?)', 2],
              [3, 'persist(order 3)', 'insert into identity_order (total) values (?)', 3],
              [4, 'commit → flush', '(nothing left)', null]],
              mark: { rows: { 0: 'warn', 1: 'warn', 2: 'warn' } } }] },
          { caption: '<strong>Scale it to 120 rows.</strong> SEQUENCE: 4 <code>nextval</code> calls, and the 120 INSERTs went out as 6 batches of 20 instead of 120 separate round trips. IDENTITY: 120 separate INSERTs, 0 batches. Without <code>hibernate.jdbc.batch_size</code>, even SEQUENCE produced 0 batches: batching is off by default.',
            tables: [{ columns: ['strategy', 'rows', 'batch_size', 'nextval calls', 'INSERT statements', 'JDBC batches'], rows: [
              ['SEQUENCE (50)', 120, 20, 4, 120, '6 × 20'],
              ['IDENTITY', 120, 20, 0, 120, 0],
              ['SEQUENCE (50)', 3, 'unset', 2, 3, 0]],
              mark: { rows: { 0: 'match', 1: 'del', 2: 'warn' } } }] }
        ]
      }
    },
    {
      id: 'inheritance',
      title: 'Inheritance: three strategies and a mapped superclass',
      html: `
<p>Tables have no inheritance, so a hierarchy like <code>Payment</code> → <code>CardPayment</code>, <code>BankPayment</code> needs a strategy. Jakarta Persistence 3.2 defines three (the default is SINGLE_TABLE), and providers are only <em>required</em> to support SINGLE_TABLE and JOINED; TABLE_PER_CLASS support is optional, so it is not portable.</p>
<ul>
<li><strong>SINGLE_TABLE</strong>: one table, all columns, plus a <dfn data-g="discriminator-column">discriminator column</dfn>. Fastest queries; subclass columns must be nullable.</li>
<li><strong>JOINED</strong>: one table per class, joined on the id. Clean, constrained schema; polymorphic queries need outer joins.</li>
<li><strong>TABLE_PER_CLASS</strong>: one full table per concrete class. Polymorphic queries become a UNION; the Hibernate guide says to avoid it.</li>
<li><strong><code>@MappedSuperclass</code></strong>: not an entity at all. Subclasses inherit its fields and mappings (often <code>id</code>, <code>version</code>, audit columns), but you cannot query or associate to the superclass.</li>
</ul>`,
      widget: {
        type: 'tableviz',
        title: 'One Payment hierarchy, three strategies',
        intro: '<p>Same classes, same two rows (a card payment of 10.00, a bank payment of 25.00). Captions quote the SQL Hibernate 7.4.18 generated for <code>from Payment</code>.</p>',
        frames: [
          { caption: '<strong>SINGLE_TABLE.</strong> DDL: <code>kind varchar(31) not null check ((kind in (\'CardPayment\',\'BankPayment\')))</code>. Polymorphic query: <code>select p1_0.id,p1_0.kind,p1_0.amount,p1_0.iban,p1_0.cardLast4 from Payment p1_0</code>. A subclass query adds <code>where cp1_0.kind=\'CardPayment\'</code>.',
            tables: [{ title: 'Payment', columns: ['id', 'kind', 'amount', 'cardLast4', 'iban'], rows: [[1, 'CardPayment', '10.00', '4242', null], [2, 'BankPayment', '25.00', null, 'GB00TEST']], mark: { cells: { '0,1': 'key', '1,1': 'key' } } }] },
          { caption: '<strong>JOINED.</strong> Each insert writes two rows (<code>insert into Payment</code> then <code>insert into CardPayment</code>). Polymorphic query: <code>select p1_0.id, case when p1_2.id is not null then 1 when p1_1.id is not null then 2 end, … from Payment p1_0 left join BankPayment p1_1 on p1_0.id=p1_1.id left join CardPayment p1_2 on p1_0.id=p1_2.id</code>.',
            tables: [
              { title: 'Payment', columns: ['id', 'amount'], rows: [[1, '10.00'], [2, '25.00']] },
              { title: 'CardPayment', columns: ['id', 'cardLast4'], rows: [[1, '4242']] },
              { title: 'BankPayment', columns: ['id', 'iban'], rows: [[2, 'GB00TEST']] }] },
          { caption: '<strong>TABLE_PER_CLASS.</strong> No Payment table. Polymorphic query: <code>select … from (select amount, id, cardLast4, cast(null as varchar(255)) as iban, 1 as clazz_ from CardPayment union all select amount, id, cast(null as varchar(255)) as cardLast4, iban, 2 as clazz_ from BankPayment) p1_0</code>. Ids still come from one shared <code>Payment_SEQ</code> so they stay unique across tables.',
            tables: [
              { title: 'CardPayment', columns: ['id', 'amount', 'cardLast4'], rows: [[1, '10.00', '4242']] },
              { title: 'BankPayment', columns: ['id', 'amount', 'iban'], rows: [[2, '25.00', 'GB00TEST']] }] }
        ]
      }
    },
    {
      id: 'enums',
      title: 'Enums and AttributeConverters',
      html: `
<p><code>@Enumerated(EnumType.ORDINAL)</code>, the default when you write nothing, stores the constant's position (0, 1, 2…). <code>EnumType.STRING</code> stores its name. Positions change whenever someone inserts a constant in the middle, and the database cannot tell.</p>
<div class="callout"><span class="callout-title">Worked example: one new enum constant silently rewrites history</span>
<p>Release 1 has <code>enum Status { OPEN, IN_PROGRESS, CLOSED }</code> and writes ticket 1 as IN_PROGRESS into two columns, one ORDINAL, one STRING:</p>
<pre><code class="language-sql">create table ticket (status_ord smallint check ((status_ord between 0 and 2)),
  status_str varchar(255) check ((status_str in ('OPEN','IN_PROGRESS','CLOSED'))), …)
row: id=1 status_ord=1 status_str=IN_PROGRESS</code></pre>
<p>Release 2 adds <code>ON_HOLD</code> after <code>OPEN</code>. Reading the same row back printed:</p>
<pre><code class="language-bash">id=1 ordinalColumn-&gt;ON_HOLD stringColumn-&gt;IN_PROGRESS
id=2 ordinalColumn-&gt;IN_PROGRESS stringColumn-&gt;CLOSED</code></pre>
<p>No exception, no warning: every ORDINAL row from release 1 now means something else. STRING survives reordering, but not <em>renaming</em> a constant.</p></div>
<p>When names may change, or the column must hold codes another system understands, write an <dfn data-g="attribute-converter">AttributeConverter</dfn>. It converts one attribute between its Java type and a basic column type:</p>
<pre><code class="language-java">public enum Priority {
    LOW("L"), MEDIUM("M"), HIGH("H");
    private final String code;
    Priority(String code) { this.code = code; }
    public String code() { return code; }
    public static Priority fromCode(String c) {
        for (Priority p : values()) if (p.code.equals(c)) return p;
        throw new IllegalArgumentException("Unknown priority code " + c);
    }
}

@Converter
public class PriorityConverter implements AttributeConverter&lt;Priority, String&gt; {
    public String convertToDatabaseColumn(Priority p)  { return p == null ? null : p.code(); }
    public Priority convertToEntityAttribute(String c) { return c == null ? null : Priority.fromCode(c); }
}

@Convert(converter = PriorityConverter.class) private Priority priority;   // on the entity</code></pre>
<p>The column held <code>H</code> and read back as <code>HIGH</code> in both releases. Hibernate 7.4 even added <code>check ((priority in ('H','L','M')))</code> to the DDL. Codes are stable: reorder or rename constants freely, as long as the codes stay.</p>
<p>Rules from the spec: <code>@Converter(autoApply = true)</code> applies a converter to every attribute of its Java type; converters do not apply to ids, versions, relationships, or attributes marked <code>@Enumerated</code> or <code>@Temporal</code>.</p>
<details class="deeper"><summary>🔬 Go deeper: gaps, shared sequences and UUIDs</summary><div>
<p><strong>Gaps are normal.</strong> A pooled block of 50 that is half used when the application restarts is lost, so ids jump. PostgreSQL also never hands back a <code>nextval</code> value when the transaction that took it aborts; its docs say sequences "cannot be used to obtain gapless sequences". Never give ids a business meaning such as "invoice number without gaps".</p>
<p><strong>Other writers.</strong> In our run the first two <code>nextval</code> calls returned the start of the sequence and the start of the next block, and Hibernate used ids 1, 2, 3… in between. Anything else that calls <code>nextval</code> on the same sequence (a script, another service) must respect the same increment. <span class="uncertain">Hibernate also offers a <code>pooled-lo</code> optimizer that interprets the sequence value differently; mixing optimizers across applications is a known source of duplicate ids, but we did not test it.</span> A mismatch between <code>allocationSize</code> and the sequence's <code>INCREMENT BY</code> is checked at start-up (<code>hibernate.id.sequence.increment_size_mismatch_strategy</code>).</p>
<p><strong>UUID ids</strong> need no round trip at all and can be generated anywhere, at the cost of 16-byte keys. Random UUIDv4 scatters inserts across a B-tree index; time-ordered UUIDv7 keeps them roughly sequential (lesson 10.1).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Why does switching from IDENTITY to SEQUENCE speed up a bulk import?" IDENTITY forces an INSERT per <code>persist</code> to learn the id, so no batching; SEQUENCE with a pooled block reserves ids in memory and lets Hibernate send batches of <code>batch_size</code> rows per round trip (in our run: 6 batches instead of 120 statements, plus 4 sequence calls).</li>
<li>"ORDINAL or STRING?" STRING, or a converter with explicit codes. ORDINAL corrupts silently when constants are reordered.</li>
<li>Senior: "Which inheritance strategy for a Payment hierarchy that reports query often?" SINGLE_TABLE for speed if subclass columns can be nullable; JOINED for integrity; avoid TABLE_PER_CLASS. Or ask whether it needs to be a hierarchy at all (composition, or a JSON column).</li></ul></aside>`
    }
  ],
  takeaways: [
    'IDENTITY inserts at <code>persist()</code> and disables JDBC insert batching; SEQUENCE with <code>allocationSize</code> (pooled optimizer) defers INSERTs to flush and batches them.',
    'Batching needs <code>hibernate.jdbc.batch_size</code>; it is off by default.',
    'Use a value object (<code>@Embeddable</code>, a record in JPA 3.2) twice by overriding its columns with repeatable <code>@AttributeOverride</code> on the field; <code>@Embedded</code> has no members.',
    'SINGLE_TABLE: one table + discriminator, fastest; JOINED: normalized, outer joins; TABLE_PER_CLASS: UNION, optional in the spec, avoid; <code>@MappedSuperclass</code>: shared mappings, no polymorphic queries.',
    'Never use ORDINAL enums for data that outlives one release; use STRING or an <code>AttributeConverter</code> with stable codes.',
    'Use <code>java.time</code> types; <code>@Temporal</code> is deprecated in JPA 3.2.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'With <code>GenerationType.IDENTITY</code> and <code>hibernate.jdbc.batch_size=20</code>, you persist 3 entities in one transaction. When do the INSERTs run?',
      choices: ['One at each <code>persist()</code> call, not batched', 'All three at commit, in one batch', 'All three at commit, one by one', 'The first at persist, the rest batched at commit'], answer: 0,
      explain: '<p>The database assigns IDENTITY values during the INSERT, so Hibernate inserts immediately to learn the id. Our log showed an INSERT right after each persist and no JDBC batch.</p>' },
    { id: 'q2', type: 'fill', prompt: 'Which Hibernate property must be set (to e.g. 20) before Hibernate sends INSERTs as JDBC batches?',
      answer: 'hibernate.jdbc.batch_size', accept: ['jdbc.batch_size', 'batch_size', 'hibernate.jdbc.batch_size=20'],
      explain: '<p><code>hibernate.jdbc.batch_size</code>. Without it our SEQUENCE run produced no batches at all.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'A SEQUENCE id with <code>allocationSize = 50</code> (pooled optimizer). How many <code>nextval</code> calls did persisting 120 new entities take in a fresh application?',
      choices: ['4', '120', '1', '50'], answer: 0,
      explain: '<p>The first use calls <code>nextval</code> twice to establish a block, and each later block of 50 costs one call: 4 calls for 120 rows in our run.</p>' },
    { id: 'q4', type: 'tf', prompt: '<code>@Embedded(attributeOverride = @AttributeOverride(…))</code> is the way to rename an embedded column.', answer: false,
      explain: '<p>False. <code>@Embedded</code> has no members, and javac reports <code>cannot find symbol: method attributeOverride()</code>. Put <code>@AttributeOverride</code> directly on the field (it is repeatable).</p>' },
    { id: 'q5', type: 'scenario', stem: '<p>A ticket table maps <code>Status</code> with the default <code>@Enumerated</code>. A developer adds <code>ON_HOLD</code> between <code>OPEN</code> and <code>IN_PROGRESS</code>. Next morning, the report shows many tickets "on hold" that nobody paused.</p>',
      prompt: 'What happened, and what is the durable fix?',
      choices: ['Default ORDINAL mapping: stored 1 now reads as ON_HOLD. Map with <code>EnumType.STRING</code> or a converter, and migrate the column data', 'The database cached old values; restart it', 'Hibernate reordered the enum alphabetically; add <code>@OrderBy</code>', 'The CHECK constraint changed the values; drop it'], answer: 0,
      explain: '<p>The default is ORDINAL. Our run read stored ordinal 1 (written as IN_PROGRESS) back as ON_HOLD, with no error. Fix the mapping and convert existing rows in a migration.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'Which inheritance strategy produced a UNION ALL subquery for the polymorphic query <code>from Payment</code>?',
      choices: ['TABLE_PER_CLASS', 'SINGLE_TABLE', 'JOINED', '@MappedSuperclass'], answer: 0,
      explain: '<p>TABLE_PER_CLASS has no base table, so Hibernate unions the concrete tables. JOINED used left joins; SINGLE_TABLE read one table. A <code>@MappedSuperclass</code> cannot be queried polymorphically at all.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'What do <code>@Column(insertable = false, updatable = false)</code> do?',
      choices: ['Leave the column out of the INSERT and UPDATE statements Hibernate generates', 'Make the column read-only in the database', 'Add a CHECK constraint', 'Mark the field transient'], answer: 0,
      explain: '<p>They only affect Hibernate\'s own SQL. The database column stays writable by anything else; the notes\' "read-only in the DB" is wrong.</p>' },
    { id: 'q8', type: 'tf', prompt: 'In Hibernate 6+, a bare <code>@GeneratedValue</code> on a <code>Long</code> id uses one sequence per entity hierarchy, named <code>&lt;entity&gt;_SEQ</code>, with increment 50.', answer: true,
      explain: '<p>True. Our <code>Invoice</code> got <code>create sequence Invoice_SEQ start with 1 increment by 50</code>. Before 6.0 all entities shared <code>hibernate_sequence</code>.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'A converter maps <code>Priority.HIGH</code> to <code>"H"</code>. Which change is safe without migrating data?',
      choices: ['Renaming the constant <code>HIGH</code> to <code>URGENT</code> while keeping code "H"', 'Changing HIGH\'s code to "X"', 'Removing the converter and using ORDINAL', 'Removing the converter and using STRING'], answer: 0,
      explain: '<p>The column stores the code, not the name or position. Rename or reorder constants freely; change a code only together with a data migration.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'IDENTITY vs SEQUENCE: when does the INSERT run?', back: 'IDENTITY: at <code>persist()</code>, to get the id; no insert batching. SEQUENCE: at flush; batchable.' },
    { id: 'f2', front: 'What does <code>allocationSize = 50</code> do?', back: 'The sequence increments by 50; the pooled optimizer hands out the ids in between from memory: about one <code>nextval</code> per 50 rows. INCREMENT BY must match.' },
    { id: 'f3', front: 'Is JDBC batching on by default?', back: 'No. Set <code>hibernate.jdbc.batch_size</code> (10–50). IDENTITY entities still cannot batch inserts.' },
    { id: 'f4', front: 'Bare <code>@GeneratedValue</code> on a Long in Hibernate 6+?', back: 'A sequence per hierarchy, <code>&lt;entity&gt;_SEQ</code>, increment 50 (not the old shared <code>hibernate_sequence</code>).' },
    { id: 'f5', front: 'Same embeddable twice in one entity?', back: '<code>@Embedded</code> + repeatable <code>@AttributeOverride(name="city", column=@Column(name="ship_city"))</code> on each field.' },
    { id: 'f6', front: 'Inheritance strategies in one line each?', back: 'SINGLE_TABLE: one table + discriminator. JOINED: table per class, joins. TABLE_PER_CLASS: table per concrete class, UNION (optional in spec). @MappedSuperclass: shared mappings only.' },
    { id: 'f7', front: 'Default enum mapping, and its danger?', back: 'ORDINAL. Inserting or reordering constants silently changes the meaning of stored rows.' },
    { id: 'f8', front: 'Where don\'t AttributeConverters apply?', back: 'Ids, versions, relationships, and attributes marked <code>@Enumerated</code> or <code>@Temporal</code>.' },
    { id: 'f9', front: '<code>nullable</code>, <code>unique</code>, <code>length</code> on <code>@Column</code>?', back: 'Schema-generation (DDL) hints. Runtime validation needs Bean Validation (Hibernate only checks nullability itself when Bean Validation is absent).' },
    { id: 'f10', front: 'Replacement for <code>@Temporal(TIMESTAMP) Date</code>?', back: '<code>Instant</code> (or <code>LocalDateTime</code>/<code>LocalDate</code>). <code>@Temporal</code> is deprecated in JPA 3.2.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Map this domain.</strong> A <code>Customer</code> has a home address and a delivery address (street, city, postcode), a credit limit in euros and cents, a status (ACTIVE, SUSPENDED, CLOSED; product wants to add PROSPECT "at the top" next quarter), a creation timestamp, and is inserted in bulk (50,000 per nightly import). Write the entity.</p>',
      hint: '<p>Think about: which id strategy allows batching, how to reuse Address, which type for money, how to survive the enum change, which time type.</p>',
      solution: '<pre><code class="language-java">@Entity\npublic class Customer {\n    @Id\n    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "customer_seq")\n    @SequenceGenerator(name = "customer_seq", sequenceName = "customer_seq", allocationSize = 50)\n    private Long id;\n\n    @Embedded\n    @AttributeOverride(name = "street", column = @Column(name = "home_street"))\n    @AttributeOverride(name = "city",   column = @Column(name = "home_city"))\n    @AttributeOverride(name = "zip",    column = @Column(name = "home_zip"))\n    private Address home;\n\n    @Embedded\n    @AttributeOverride(name = "street", column = @Column(name = "delivery_street"))\n    @AttributeOverride(name = "city",   column = @Column(name = "delivery_city"))\n    @AttributeOverride(name = "zip",    column = @Column(name = "delivery_zip"))\n    private Address delivery;\n\n    @Column(precision = 12, scale = 2, nullable = false)\n    private BigDecimal creditLimit;\n\n    @Enumerated(EnumType.STRING)      // PROSPECT can go anywhere\n    private Status status;\n\n    private Instant createdAt;\n    protected Customer() {}\n}</code></pre><p>Plus <code>hibernate.jdbc.batch_size=50</code> and, for the import, <code>flush()</code> + <code>clear()</code> every 50 rows (lesson 12.11). This mapping follows the <code>PurchaseOrder</code> entity that was run in this lesson.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Predict the batches.</strong> SEQUENCE id with <code>allocationSize = 50</code>, <code>batch_size = 20</code>. You persist 45 orders in one transaction in a freshly started application. How many <code>nextval</code> calls, INSERT statements and JDBC batches?</p>',
      solution: '<p>2 <code>nextval</code> calls (the pooled optimizer\'s first block covers ids 1–50), 45 INSERT statements, sent as 3 batches: 20 + 20 + 5. Compare our measured 120-row run: 4 calls and 6 batches of 20.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Hibernate_29Dec25.pdf', pages: '2, 7–11', note: 'Product entity, annotation tables, @Embedded, @Temporal, hbm.xml; corrected' },
    { kind: 'web', title: 'Hibernate ORM 7.4 User Guide: §3.2.5 Enums, §3.2.50 AttributeConverters, §3.7 Identifiers, §3.14 Inheritance, §31.5', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.4/userguide/html_single/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Jakarta Persistence 3.2 Specification: §2.14 Inheritance mapping strategies; §3.9 Attribute conversion; Embedded/AttributeOverride', publisher: 'Eclipse Foundation', url: 'https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2', retrieved: '2026-12-10' },
    { kind: 'web', title: 'Hibernate ORM 6.0 Migration Guide (implicit sequence per entity, allocation size 50)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/6.0/migration-guide/migration-guide.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'Hibernate ORM 7.0 Migration Guide (generator pairing, @Temporal with converters)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.0/migration-guide/', retrieved: '2026-12-10' },
    { kind: 'web', title: 'org.hibernate.annotations.Temporal (7.4 Javadoc)', publisher: 'Hibernate', url: 'https://docs.hibernate.org/orm/7.4/javadocs/org/hibernate/annotations/Temporal.html', retrieved: '2026-12-02' },
    { kind: 'web', title: 'PostgreSQL documentation: Sequence Manipulation Functions (gaps)', publisher: 'PostgreSQL Global Development Group', url: 'https://www.postgresql.org/docs/current/functions-sequence.html', retrieved: '2026-12-10' },
    { kind: 'web', title: 'How do Identity, Sequence, and Table generators work in JPA and Hibernate', publisher: 'Vlad Mihalcea', url: 'https://vladmihalcea.com/hibernate-identity-sequence-and-table-sequence-generator/', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'All DDL, SQL, batch counts, enum read-backs and inheritance queries come from g12a.l2.* run with Hibernate ORM 7.4.18.Final + PostgreSQL 17.11 (container) on Eclipse Temurin 25.0.5.1, 2026-12-10. Batches were counted from the org.hibernate.orm.jdbc.batch TRACE log. The @Embedded(attributeOverride) error was produced by javac 25. Exercise 2 is arithmetic from the measured pooled behaviour, not a separate run.' }
  ]
});
