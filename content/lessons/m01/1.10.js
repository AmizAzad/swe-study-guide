/* Lesson 1.10 — Dates, times & numbers.
   Facts: java.time package / ZonedDateTime / OffsetDateTime / DateTimeFormatter / SimpleDateFormat / BigDecimal /
   RoundingMode / Math javadoc (Java SE 25); Oracle Java Tutorial (Period and Duration; legacy date-time code);
   JLS 25 §3.10.1, §4.2.2–4.2.4; Goldberg (Oracle-hosted) on binary floating point; IANA tz database; GOV.UK clock-change
   dates; Oracle TZUpdater; JEP 306. Every result below was produced by scratchpad/verify/1.10 on Temurin 25.0.5.1
   (tzdata 2026f) on 2026-12-07. The DST calculator replays recorded Java output; the numbers calculator reproduces Java
   int/long/double behaviour in JS (BigInt.asIntN for wrap-around; IEEE 754 doubles) and was checked against Java on
   84 fixed and 400 random sums and on n! for n = 1..25. */
(function () {
  'use strict';
  // Recorded from Time.java (Temurin 25.0.5.1, tzdata 2026f): start, plusDays(1), minutes elapsed, plusHours(24), minutes elapsed
  var DST = {
    lonSpring: ['London, noon the day before clocks go forward', '2027-03-27T12:00Z[Europe/London]', '2027-03-28T12:00+01:00[Europe/London]', 1380, '2027-03-28T13:00+01:00[Europe/London]', 1440,
      'Clocks go forward at 01:00 on Sunday 28 March 2027, so that Sunday has 23 hours. <code>plusDays(1)</code> keeps the wall-clock time (12:00) and only 23 h pass; <code>plusHours(24)</code> keeps the elapsed time and lands at 13:00.'],
    lonAutumn: ['London, noon the day before clocks go back', '2027-10-30T12:00+01:00[Europe/London]', '2027-10-31T12:00Z[Europe/London]', 1500, '2027-10-31T11:00Z[Europe/London]', 1440,
      'Clocks go back on Sunday 31 October 2027, so that day has 25 hours. <code>plusDays(1)</code> gives 12:00 after 25 h; <code>plusHours(24)</code> gives 11:00.'],
    berlinGap: ['Berlin, 02:30 the day before clocks go forward', '2027-03-27T02:30+01:00[Europe/Berlin]', '2027-03-28T03:30+02:00[Europe/Berlin]', 1440, '2027-03-28T03:30+02:00[Europe/Berlin]', 1440,
      'Berlin jumps from 02:00 to 03:00 on 28 March 2027, so 02:30 does not exist that day. <code>plusDays(1)</code> asks for 02:30, falls into the gap, and is moved forward by the gap\'s length to 03:30. A job scheduled "daily at 02:30" needs a rule for this day.'],
    nySpring: ['New York, noon the day before clocks go forward', '2027-03-13T12:00-05:00[America/New_York]', '2027-03-14T12:00-04:00[America/New_York]', 1380, '2027-03-14T13:00-04:00[America/New_York]', 1440,
      'US clocks go forward at 02:00 on 14 March 2027. Same pattern as London, two weeks earlier.'],
    tokyo: ['Tokyo (no daylight saving)', '2027-03-27T12:00+09:00[Asia/Tokyo]', '2027-03-28T12:00+09:00[Asia/Tokyo]', 1440, '2027-03-28T12:00+09:00[Asia/Tokyo]', 1440,
      'Japan has no DST, so a day is always 24 hours and both operations agree.']
  };
  function jfmt(x) { var s = String(x); return /[.e]/.test(s) ? s : s + '.0'; }   // Java Double.toString for 1e-3 <= |x| < 1e7
  function exactSum(v, n) {
    var s = String(v), parts = s.split('.'), dec = parts[1] ? parts[1].length : 0;
    var scaled = BigInt(parts[0] + (parts[1] || '')) * BigInt(n);
    var str = scaled.toString();
    if (dec === 0) return str;
    while (str.length <= dec) str = '0' + str;
    return str.slice(0, str.length - dec) + '.' + str.slice(str.length - dec);
  }

  LP.registerLesson({
    id: '1.10',
    title: 'Dates, times & numbers',
    objectives: [
      'Choose between <code>Instant</code>, <code>LocalDate</code>, <code>LocalDateTime</code>, <code>ZonedDateTime</code> and <code>OffsetDateTime</code> for a requirement.',
      'Predict date-time arithmetic across a daylight-saving change, and tell <code>Period</code> from <code>Duration</code>.',
      'Compute money correctly with <code>BigDecimal</code>: construction, scale, equality and rounding.',
      'Explain why <code>0.1 + 0.2 != 0.3</code> for <code>double</code>.',
      'Detect and prevent silent integer overflow with <code>Math.*Exact</code> or <code>BigInteger</code>.'
    ],
    sections: [
      {
        id: 'types',
        title: 'java.time: pick the type that says what you mean',
        html: `
<p>The <code>java.time</code> package (Java 8) models different questions with different types. Its package javadoc says every class in it is immutable and thread-safe.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Type</th><th scope="col">What it is</th><th scope="col">Typical use</th></tr></thead><tbody>
<tr><td><code>Instant</code></td><td>A point on the global timeline (UTC), to the nanosecond</td><td>Event timestamps, logs, "created at" columns</td></tr>
<tr><td><code>LocalDate</code></td><td>A date with no time or zone</td><td>Birthdays, invoice dates</td></tr>
<tr><td><code>LocalDateTime</code></td><td>A date and time with no zone: <em>not</em> a point in time</td><td>"09:00 on 3 May", before you know where</td></tr>
<tr><td><code>ZonedDateTime</code></td><td>Local date-time + zone ID (e.g. <code>Europe/Paris</code>) + the offset in force</td><td>Calendar arithmetic that respects DST</td></tr>
<tr><td><code>OffsetDateTime</code></td><td>Local date-time + fixed offset (e.g. <code>+02:00</code>)</td><td>Database columns and network messages</td></tr>
<tr><td><code>Duration</code> / <code>Period</code></td><td>Exact time (seconds, nanos) / calendar amounts (years, months, days)</td><td>Timeouts / "one month later"</td></tr>
</tbody></table></div>
<p>A <dfn data-g="zone-offset">zone offset</dfn> such as <code>+01:00</code> is a fixed difference from UTC. A zone ID such as <code>Europe/London</code> is a set of <em>rules</em> that says which offset applies when: <code>+00:00</code> in winter, <code>+01:00</code> in summer.
The <code>OffsetDateTime</code> javadoc suggests <code>ZonedDateTime</code> or <code>Instant</code> for most application data, and <code>OffsetDateTime</code> for databases and network protocols.</p>
<p><strong>Rule of thumb:</strong> store and transmit instants (or offset date-times); convert to a zone only at the edges, when you show a time to a person or interpret one they typed.
The same <code>Instant</code> 2027-03-28T00:30Z is 00:30 in London and 06:00 in Kolkata.</p>`,
        widget: {
          type: 'decision',
          title: 'Which date-time type should I use?',
          start: 'q1',
          nodes: {
            q1: { q: 'Does the value identify a single moment on the global timeline (something that happened, or will happen at one exact instant)?', options: [{ label: 'Yes', next: 'q2' }, { label: 'No', next: 'q4' }] },
            q2: { q: 'Do you need to do calendar arithmetic in a region\'s local time (add a day, find next Monday 09:00) or show it with that region\'s DST rules?', options: [{ label: 'Yes', result: 'zdt' }, { label: 'No', next: 'q3' }] },
            q3: { q: 'Are you writing it to a database column or a message format that carries an offset (e.g. ISO 8601 with +02:00)?', options: [{ label: 'Yes', result: 'odt' }, { label: 'No', result: 'instant' }] },
            q4: { q: 'Does it need a time of day?', options: [{ label: 'No, just a date', result: 'ld' }, { label: 'Yes', next: 'q5' }] },
            q5: { q: 'Is it a future local appointment in a known place (09:00 in Berlin next spring)?', options: [{ label: 'Yes', result: 'ldtzone' }, { label: 'No, a time with no place yet', result: 'ldt' }] }
          },
          results: {
            zdt: { title: 'ZonedDateTime', html: '<p>It carries the zone rules, so <code>plusDays</code> keeps wall-clock time across DST changes. Convert to <code>Instant</code> for storage.</p>' },
            odt: { title: 'OffsetDateTime (or Instant)', html: '<p>A fixed offset is what a database <code>timestamp with time zone</code> or an API timestamp can hold. It knows the offset, not the zone\'s future rules.</p>' },
            instant: { title: 'Instant', html: '<p>A plain UTC timestamp: logging, ordering events, "created at". Convert to a zone only when showing it to a person.</p>' },
            ld: { title: 'LocalDate', html: '<p>No time and no zone: birthdays, due dates, holidays.</p>' },
            ldtzone: { title: 'LocalDateTime + ZoneId, stored separately', html: '<p>Store what the person asked for (the local time and the zone) and compute the instant when needed. If a government changes its DST rules before the date (the tz database is updated several times a year), the meeting stays at 09:00 local time. This is a design recommendation, not a JDK rule.</p>' },
            ldt: { title: 'LocalDateTime (or LocalTime)', html: '<p>A wall-clock time not yet tied to a place, such as an opening hour that applies in every branch. It is not a point in time until you add a zone.</p>' }
          }
        }
      },
      {
        id: 'dst',
        title: 'Daylight saving: gaps, overlaps, Period and Duration',
        html: `
<p>When clocks spring forward, some local times never happen: a <dfn data-g="dst-gap">gap</dfn>. When they fall back, some local times happen twice: an <dfn data-g="dst-overlap">overlap</dfn>. The <code>ZonedDateTime</code> javadoc defines what Java does:</p>
<ul>
<li><strong>Gap:</strong> the local time is moved forward by the length of the gap (usually 1 hour), into summer time.</li>
<li><strong>Overlap:</strong> the previous offset is kept if possible, otherwise the earlier one; <code>withLaterOffsetAtOverlap()</code> picks the other.</li>
<li><code>plusDays</code>, <code>plusMonths</code> and adding a <code>Period</code> work on the <em>local</em> timeline (same wall-clock time). <code>plusHours</code>, <code>plusMinutes</code> and adding a <code>Duration</code> work on the <em>instant</em> timeline (exact elapsed time).</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: the 23-hour Sunday</span>
<p>GOV.UK: UK clocks go forward 1 hour at 1am on the last Sunday in March. In 2027 that is 28 March.</p>
<pre><code class="language-java">ZonedDateTime t = ZonedDateTime.of(2027, 3, 27, 12, 0, 0, 0, ZoneId.of("Europe/London"));
t.plusDays(1);    // 2027-03-28T12:00+01:00[Europe/London]   only 23 h later
t.plusHours(24);  // 2027-03-28T13:00+01:00[Europe/London]   exactly 24 h later
t.plus(Period.ofDays(1));    // same as plusDays(1)
t.plus(Duration.ofDays(1));  // same as plusHours(24): Duration.ofDays(1) is PT24H

ZonedDateTime.of(LocalDateTime.of(2027, 3, 28, 1, 30), london);   // 2027-03-28T02:30+01:00 (01:30 is in the gap)
ZonedDateTime ov = ZonedDateTime.of(LocalDateTime.of(2027, 10, 31, 1, 30), london);
ov;                              // 2027-10-31T01:30+01:00 (earlier offset)
ov.withLaterOffsetAtOverlap();   // 2027-10-31T01:30Z      (one hour later in real time)</code></pre></div>
<p>The Oracle tutorial sums it up: a <code>Duration</code> is machine time and ignores DST, so adding one day's worth of it adds exactly 24 hours. A <code>Period</code> is human calendar time.
Month arithmetic clamps to the end of the month: <code>LocalDate.of(2027, 1, 31).plusMonths(1)</code> is <code>2027-02-28</code> (and <code>2028-02-29</code> in a leap year). <code>Period.between(2027-01-31, 2027-03-01)</code> is <code>P1M1D</code>, while the number of days between them is 29.</p>
<p><strong>The rules themselves change.</strong> Offsets come from the IANA tz database, which is updated several times a year when governments change their clocks; the latest release when we checked was 2026f (27 Oct 2026). Each JDK update ships a tz data version (Temurin 25.0.5.1 reports <code>2026f</code>), and Oracle's TZUpdater tool can refresh it in an installed JDK.
The 2027 dates above follow today's rules and could change if a country changes its law.</p>`,
        widget: {
          type: 'calc',
          title: 'DST calculator: plusDays(1) vs plusHours(24)',
          intro: '<p>Pick a scenario. The results are replayed from a Java 25 run (tz data 2026f), not computed by the browser.</p>',
          inputs: [{ id: 'sc', label: 'Scenario', type: 'select', value: 'lonSpring', options: Object.keys(DST).map(function (k) { return [k, DST[k][0]]; }) }],
          compute: function (v) {
            var d = DST[v.sc];
            return {
              rows: [
                { label: 'Start', value: d[1] },
                { label: 'plusDays(1) / plus(Period.ofDays(1))', value: d[2], emph: true },
                { label: 'Real time elapsed', value: (d[3] / 60) + ' h' },
                { label: 'plusHours(24) / plus(Duration.ofDays(1))', value: d[4], emph: true },
                { label: 'Real time elapsed', value: (d[5] / 60) + ' h' }
              ],
              warn: d[3] !== d[5] || d[2] !== d[4] ? 'The two operations disagree here because of a daylight-saving change.' : '',
              explain: '<p>' + d[6] + '</p>'
            };
          }
        }
      },
      {
        id: 'legacy-dates',
        title: 'Formatting, and the old date classes',
        html: `
<p><code>DateTimeFormatter</code> is immutable and thread-safe (its javadoc says so), so one shared constant can be used by every thread:</p>
<pre><code class="language-java">static final DateTimeFormatter DMY = DateTimeFormatter.ofPattern("dd-MM-yyyy");
String s = LocalDate.of(2027, 3, 28).format(DMY);   // "28-03-2027"
LocalDate d = LocalDate.parse("28-03-2027", DMY);</code></pre>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: Date, Calendar, SimpleDateFormat and the ThreadLocal workaround</span>
<p><code>java.util.Date</code> and <code>Calendar</code> are mutable, and <code>SimpleDateFormat</code>'s javadoc says date formats are not synchronized: concurrent use must be synchronized externally. That is why the notes (Java p26) keep one <code>SimpleDateFormat</code> per thread in a <code>ThreadLocal</code>.
Since Java 8, use <code>java.time</code> and a shared <code>DateTimeFormatter</code> instead; no ThreadLocal is needed. To bridge old APIs, Java 8 added <code>Date.toInstant()</code>, <code>Date.from(Instant)</code> and <code>Calendar.toInstant()</code>.
Similarly, the notes' immutable <code>Person</code> (Java p5) stores a <code>Date</code> and must copy it on every get; a <code>LocalDate</code> needs no copies (lesson 1.6).</p></aside>`
      },
      {
        id: 'floating',
        title: 'double is binary: why 0.1 + 0.2 != 0.3',
        html: `
<p>A <code>double</code> is an IEEE 754 binary64 number (JLS §4.2.3; Java SE 15 and later follow the 2019 edition of the standard). It stores a binary fraction. Just as 1/3 has no finite decimal form, 0.1 has no finite binary form, so the nearest double is used instead.
Goldberg's classic paper (hosted by Oracle) uses 0.1 as its standard example of a number that cannot be represented exactly.</p>
<pre><code class="language-java">0.1 + 0.2                      // 0.30000000000000004
0.1 + 0.2 == 0.3               // false
double s = 0; for (int i = 0; i &lt; 10; i++) s += 0.1;   // 0.9999999999999999
new BigDecimal(0.1)            // 0.1000000000000000055511151231257827021181583404541015625</code></pre>
<p>That last line shows the exact value of the double nearest to 0.1. Other edges of floating point, all run on JDK 25:</p>
<ul>
<li><code>1.0 / 0</code> is <code>Infinity</code> and <code>0.0 / 0</code> is <code>NaN</code>, but integer <code>1 / 0</code> throws <code>ArithmeticException: / by zero</code>.</li>
<li><code>Double.NaN == Double.NaN</code> is <code>false</code>, yet <code>Double.valueOf(Double.NaN).equals(Double.NaN)</code> is <code>true</code>. <code>0.0 == -0.0</code> is <code>true</code>, but <code>equals</code> says <code>false</code>.</li>
<li>Casting saturates: <code>(int) 3.99e10</code> is <code>2147483647</code>, <code>(int) Double.NaN</code> is <code>0</code>, and <code>(long) -1.7</code> is <code>-1</code> (truncation toward zero).</li>
<li><code>float</code> has only 24 bits of precision: <code>(float) 16777217</code> is <code>1.6777216E7</code>.</li>
</ul>
<p>Doubles are fine for measurements, science and statistics, where tiny relative errors are acceptable. They are wrong for money, where every cent must add up.</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: strictfp</span>
<p>Before Java 17, the default floating-point mode could use extended exponent ranges on some hardware, and <code>strictfp</code> forced strict IEEE 754 results. JEP 306 made all floating-point arithmetic strict in Java 17 (notes, Java p73). On JDK 25, <code>strictfp</code> still compiles, with the warning <code>as of release 17, all floating-point expressions are evaluated strictly and 'strictfp' is not required</code>.</p></aside>`
      },
      {
        id: 'bigdecimal',
        title: 'BigDecimal for money',
        html: `
<p>A <code>BigDecimal</code> is an arbitrary-precision integer (the <em>unscaled value</em>) plus a <dfn data-g="bigdecimal-scale">scale</dfn>, the number of digits after the decimal point. <code>100.00</code> is unscaled 10000 with scale 2. Decimal fractions are exact.</p>
<div class="callout"><span class="callout-title">Worked example: five BigDecimal rules, each checked on JDK 25</span>
<pre><code class="language-java">new BigDecimal("0.1").add(new BigDecimal("0.2"))   // 0.3        exact
new BigDecimal(0.1)                                   // 0.1000000000000000055511151231257827021181583404541015625
BigDecimal.valueOf(0.1)                               // 0.1        (goes through Double.toString)

var x = new BigDecimal("2.0"); var y = new BigDecimal("2.00");
x.equals(y)                         // false: equals compares value AND scale
x.compareTo(y)                      // 0:     same value
new HashSet&lt;&gt;(List.of(x, y)).size() // 2     (uses equals)
new TreeSet&lt;&gt;(List.of(x, y)).size() // 1     (uses compareTo)

BigDecimal.ONE.divide(new BigDecimal("3"))
// ArithmeticException: Non-terminating decimal expansion; no exact representable decimal result.
BigDecimal.ONE.divide(new BigDecimal("3"), 2, RoundingMode.HALF_EVEN)   // 0.33

new BigDecimal("2.345").setScale(2, RoundingMode.HALF_EVEN)   // 2.34 (tie → even neighbour)
new BigDecimal("2.345").setScale(2, RoundingMode.HALF_UP)     // 2.35
new BigDecimal("2.355").setScale(2, RoundingMode.HALF_EVEN)   // 2.36
new BigDecimal("2.345").setScale(2)   // ArithmeticException: Rounding necessary</code></pre></div>
<ul>
<li><strong>Build from a String</strong> (or <code>valueOf</code>, or integer cents). The <code>BigDecimal(double)</code> javadoc itself calls that constructor "somewhat unpredictable".</li>
<li><strong>Compare with <code>compareTo</code></strong>, not <code>equals</code>, unless you mean "same scale" too. Be careful with <code>BigDecimal</code> keys in hash-based collections; normalise the scale first (<code>setScale(2)</code>) or use <code>stripTrailingZeros()</code>.</li>
<li><strong>Always state a rounding mode</strong> for division and rescaling. <code>HALF_EVEN</code> ("banker's rounding") is, per its javadoc, the mode that statistically minimises cumulative error over many calculations. Your business or tax rules may require another mode; ask.</li>
</ul>`
      },
      {
        id: 'overflow',
        title: 'Integer overflow is silent',
        html: `
<p>The JLS (§4.2.2) is blunt: the integer operators do not indicate overflow in any way. An <code>int</code> that passes 2,147,483,647 wraps around to negative numbers.</p>
<div class="callout"><span class="callout-title">Worked example: the notes' factorial</span>
<pre><code class="language-java">public static long factorial(int n) {   // Code p28
    int fact = 1;                       // accumulates in int, returns long
    for (int i = 1; i &lt;= n; i++) fact = fact * i;
    return fact;
}
factorial(13)   // 1932053504   (the true value is 6227020800)</code></pre>
<p>Declaring the result <code>long</code> does not help: the multiplication happens in <code>int</code>. With a <code>long</code> accumulator, 20! = 2432902008176640000 is correct and 21! wraps to -4249290049419214848. The first overflowing <em>n</em> is 13 for int and 21 for long.</p>
<pre><code class="language-java">long f = 1; for (int i = 1; i &lt;= n; i++) f = Math.multiplyExact(f, i);   // 21 → ArithmeticException: long overflow
BigInteger big = …;   // 25! = 15511210043330985984000000</code></pre></div>
<p>Other overflow traps, all run on JDK 25:</p>
<ul>
<li><code>Integer.MAX_VALUE + 1</code> is <code>-2147483648</code>. <code>Math.addExact</code> throws <code>integer overflow</code> instead.</li>
<li><code>Math.abs(Integer.MIN_VALUE)</code> is still <code>-2147483648</code>, so <code>Math.abs(hash) % n</code> can be negative (here <code>-2</code> for n = 3). <code>Math.absExact</code> (Java 15) throws; <code>Math.floorMod(hash, n)</code> gives <code>1</code>. Lesson 3.3 shows the same bug in a hash map.</li>
<li>Midpoints: with <code>lo = 2_000_000_000</code> and <code>hi = 2_100_000_000</code>, <code>(lo + hi) / 2</code> is <code>-97483648</code>; <code>(lo + hi) &gt;&gt;&gt; 1</code> gives <code>2050000000</code>.</li>
<li>Units: <code>24 * 60 * 60 * 1000 * 30</code> (30 days in ms) is <code>-1702967296</code>; <code>24L * …</code> gives <code>2592000000</code>. Better still, <code>Duration.ofDays(30).toMillis()</code>.</li>
<li>Literals: a leading zero means octal, so <code>010</code> is 8, and <code>08</code> does not compile (<code>illegal digit in an octal literal</code>).</li>
</ul>`,
        widget: {
          type: 'calc',
          title: 'Overflow and rounding lab',
          intro: '<p>Choose a mode. <em>Factorial</em> uses n; <em>Repeated sum</em> uses the amount and count. The results reproduce Java\'s <code>int</code>, <code>long</code> and <code>double</code> arithmetic (checked against Java 25 output).</p>',
          inputs: [
            { id: 'mode', label: 'Mode', type: 'select', value: 'fact', options: [['fact', 'Factorial n! in int, long and BigInteger'], ['sum', 'Repeated sum: double vs exact decimal']] },
            { id: 'n', label: 'n (factorial)', value: 13, min: 1, max: 25, step: 1 },
            { id: 'amt', label: 'Amount (repeated sum)', value: 0.1, min: 0.01, max: 9999, step: 0.01 },
            { id: 'cnt', label: 'Count (repeated sum)', value: 10, min: 1, max: 1000, step: 1 }
          ],
          compute: function (v) {
            if (v.mode === 'fact') {
              var n = Math.floor(v.n), f = 1n;
              for (var i = 1n; i <= BigInt(n); i++) f *= i;
              var asInt = BigInt.asIntN(32, f), asLong = BigInt.asIntN(64, f);
              return {
                rows: [
                  { label: 'int (wraps silently)', value: asInt.toString(), emph: asInt !== f },
                  { label: 'long (wraps silently)', value: asLong.toString(), emph: asLong !== f },
                  { label: 'Math.multiplyExact (long)', value: asLong === f ? asLong.toString() : 'throws ArithmeticException: long overflow' },
                  { label: 'BigInteger (exact)', value: f.toString() }
                ],
                warn: asInt !== f ? n + '! does not fit in an int' + (asLong !== f ? ' or a long' : '') + '.' : '',
                explain: '<p>int holds up to 2,147,483,647 (12! fits, 13! does not); long holds up to about 9.22 × 10<sup>18</sup> (20! fits, 21! does not).</p>'
              };
            }
            var c = Math.floor(v.cnt), d = v.amt, t = 0;
            for (var k = 0; k < c; k++) t += d;
            var exact = exactSum(d, c), dbl = jfmt(t);
            return {
              rows: [
                { label: 'double: add ' + String(d) + ' ' + c + ' times', value: dbl, emph: true },
                { label: 'BigDecimal: exact sum', value: exact },
                { label: 'double result is the double nearest the exact sum?', value: Number(exact) === t ? 'yes' : 'no: rounding errors accumulated' }
              ],
              explain: '<p>Each addition rounds to the nearest double, and the errors accumulate. Try 0.1 × 10, 0.7 × 3 or 19.99 × 3.</p>'
            };
          }
        }
      },
      {
        id: 'wrap-up',
        title: 'Mistakes, depth and interviews',
        html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li>Using <code>java.util.Date</code> in new code (notes, Java p6), or a <code>ThreadLocal&lt;SimpleDateFormat&gt;</code> (notes, Java p26) instead of a shared <code>DateTimeFormatter</code>.</li>
<li>Storing <code>LocalDateTime</code> for events: without a zone it is not a point in time.</li>
<li>Assuming a day is 24 hours: <code>plusDays(1)</code> and <code>plusHours(24)</code> differ on DST days.</li>
<li>Money in <code>double</code>; <code>new BigDecimal(0.1)</code>; comparing BigDecimals with <code>equals</code>; dividing without a rounding mode.</li>
<li>Factorial and Fibonacci in <code>int</code>/<code>long</code> without overflow checks (notes, Code pp. 1, 6, 28).</li>
<li><code>Math.abs(x.hashCode()) % n</code> as an index (notes, DS p15).</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: fused multiply-add, databases and the tz database</summary><div>
<p><strong><code>Math.fma(a, b, c)</code></strong> computes <code>a × b + c</code> with a single rounding. <code>Math.fma(0.1, 10, -1.0)</code> gives <code>5.551115123125783E-17</code>, the true error of the double 0.1 scaled by 10, while <code>0.1 * 10 - 1.0</code> rounds twice and gives <code>0.0</code>. Neither is "wrong"; they round at different points.</p>
<p><strong>Databases.</strong> Map instants to a timestamp type that keeps the offset or normalises to UTC (PostgreSQL <code>timestamptz</code>, covered in M10), and money to a fixed-point <code>NUMERIC/DECIMAL</code> column, never <code>FLOAT</code>.</p>
<p><strong>Time zone data.</strong> If a country changes its DST rules at short notice, JVMs that have not been updated compute wrong local times. Keep the JDK patched, and for future appointments store the local time plus zone, not only the instant.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span><ul>
<li>"Why shouldn't money be a <code>double</code>?" Binary fractions cannot represent most decimal amounts, so errors appear and accumulate (0.1 × 10 = 0.9999999999999999). Use <code>BigDecimal</code> from strings, or integer minor units, with explicit rounding.</li>
<li>"A daily job runs at 02:30 local time. What happens on DST days?" In zones that change at 02:00 (Berlin, New York), 02:30 does not exist in spring and happens twice in autumn. Java moves a gap time forward (03:30) and picks the earlier offset in an overlap. Decide the rule: skip, run late, or run in UTC.</li>
<li>"How do you detect integer overflow?" <code>Math.addExact</code>/<code>multiplyExact</code>/<code>toIntExact</code>, wider types, or <code>BigInteger</code>; reason about bounds before multiplying units.</li>
</ul></aside>`
      }
    ],
    takeaways: [
      'Store instants (or offset date-times); apply zones at the edges. All java.time types and DateTimeFormatter are immutable and thread-safe.',
      'plusDays/Period keep wall-clock time; plusHours/Duration keep elapsed time. Gap times move forward; overlaps keep the earlier/previous offset.',
      'double is binary floating point: 0.1 + 0.2 is 0.30000000000000004. Never use it for money.',
      'BigDecimal: build from String, compare with compareTo (equals checks scale), always give a RoundingMode when dividing or rescaling.',
      'int and long overflow silently; use Math.*Exact, BigInteger, and long literals (24L * …) when multiplying units.',
      'A leading 0 makes an integer literal octal: 010 is 8.'
    ],
    quiz: [
      { id: 'q1', type: 'mcq', prompt: 'Which type should a service use for the moment an order was placed, stored in a log and compared across regions?',
        choices: ['<code>Instant</code>', '<code>LocalDateTime</code>', '<code>LocalDate</code>', '<code>java.util.Date</code>'], answer: 0,
        explain: '<p>An <code>Instant</code> is a point on the global timeline. <code>LocalDateTime</code> has no zone, so it is not a point in time; <code>Date</code> is the mutable legacy class.</p>' },
      { id: 'q2', type: 'mcq', prompt: '<code>t</code> is 2027-03-27T12:00 in Europe/London; clocks go forward on 28 March. What is <code>t.plusHours(24)</code>?',
        choices: ['2027-03-28T13:00+01:00', '2027-03-28T12:00+01:00', '2027-03-28T11:00+01:00', '2027-03-28T12:00Z'], answer: 0,
        explain: '<p>plusHours works on the instant timeline: exactly 24 hours later, which is 13:00 local because the clocks moved forward an hour. <code>plusDays(1)</code> would give 12:00 after only 23 hours. Run on JDK 25.</p>' },
      { id: 'q3', type: 'tf', prompt: 'Adding <code>Duration.ofDays(1)</code> to a <code>ZonedDateTime</code> gives the same result as <code>plusDays(1)</code>, even across a DST change.', answer: false,
        explain: '<p>False. A Duration is exact time (PT24H), so it behaves like <code>plusHours(24)</code>. <code>Period.ofDays(1)</code> behaves like <code>plusDays(1)</code>.</p>' },
      { id: 'q4', type: 'fill', prompt: 'What does Java print for <code>0.1 + 0.2</code>?',
        answer: '0.30000000000000004', accept: [],
        explain: '<p>Neither 0.1 nor 0.2 is exactly representable in binary, and their rounded sum is the double just above 0.3.</p>' },
      { id: 'q5', type: 'mcq', prompt: '<code>new BigDecimal("2.0").equals(new BigDecimal("2.00"))</code> returns…',
        choices: ['false, because the scales differ', 'true, because the values are equal', 'true only after <code>stripTrailingZeros()</code> on one side', 'It throws <code>ArithmeticException</code>'], answer: 0,
        explain: '<p>The javadoc: equals considers two BigDecimals equal only if value and scale match. <code>compareTo</code> returns 0. That is why a HashSet keeps both and a TreeSet keeps one.</p>' },
      { id: 'q6', type: 'mcq', prompt: 'What does <code>new BigDecimal("2.345").setScale(2, RoundingMode.HALF_EVEN)</code> return?',
        choices: ['2.34', '2.35', '2.3', 'It throws <code>ArithmeticException</code>'], answer: 0,
        explain: '<p>2.345 is exactly halfway between 2.34 and 2.35; HALF_EVEN picks the even neighbour, 2.34. HALF_UP gives 2.35. Without a rounding mode, setScale(2) throws "Rounding necessary".</p>' },
      { id: 'q7', type: 'fill', prompt: 'The notes\' factorial multiplies in an <code>int</code>. What is the smallest n whose factorial overflows an <code>int</code>?',
        answer: '13', accept: ['thirteen'],
        explain: '<p>12! = 479001600 fits; 13! = 6227020800 does not, and the notes\' method returns 1932053504. For long the first overflow is 21.</p>' },
      { id: 'q8', type: 'mcq', prompt: 'What is the value of the literal <code>010</code> in Java?',
        choices: ['8', '10', '2', 'It does not compile'], answer: 0,
        explain: '<p>A leading 0 makes it octal (JLS §3.10.1), so 010 is 8. <code>08</code> fails with "illegal digit in an octal literal".</p>' },
      { id: 'q9', type: 'scenario', stem: '<p>An invoicing service sums line items stored as <code>double</code>. A customer with ten items of 0.10 is billed a total that displays as 0.9999999999999999, and a reconciliation job flags thousands of invoices that are off by fractions of a cent.</p>',
        prompt: 'What is the right fix?',
        choices: ['Store and sum amounts as <code>BigDecimal</code> built from strings (or integer cents), rounding explicitly with the business rule', 'Round the double total with <code>Math.round(total * 100) / 100.0</code> before printing', 'Switch to <code>float</code> for less precision noise', 'Compare totals with a tolerance of 0.01'], answer: 0,
        explain: '<p>The data type is the bug: binary doubles cannot hold 0.10 exactly, and errors build up over sums. Rounding at display time or comparing with a tolerance hides the symptom while stored values stay wrong. In our run, ten 0.1 doubles summed to 0.9999999999999999 and the BigDecimal sum was exactly 1.0.</p>' },
      { id: 'q10', type: 'mcq', prompt: 'What does <code>Math.abs(Integer.MIN_VALUE)</code> return?',
        choices: ['-2147483648', '2147483648', '2147483647', 'It throws <code>ArithmeticException</code>'], answer: 0,
        explain: '<p>The positive value does not fit in an int, so the negation overflows back to MIN_VALUE. <code>Math.absExact</code> (Java 15) throws instead.</p>' }
    ],
    flashcards: [
      { id: 'f1', front: 'Instant vs LocalDateTime vs ZonedDateTime?', back: 'Instant: a UTC point in time. LocalDateTime: wall-clock date-time with no zone (not a point in time). ZonedDateTime: local date-time + zone rules + current offset.' },
      { id: 'f2', front: 'Period vs Duration?', back: 'Period: calendar units (years, months, days), applied on the local timeline. Duration: exact seconds/nanos; Duration.ofDays(1) = PT24H.' },
      { id: 'f3', front: 'What happens to a local time in a DST gap?', back: 'It is moved forward by the gap length (e.g. 01:30 London on the spring change becomes 02:30+01:00).' },
      { id: 'f4', front: 'And in a DST overlap?', back: 'The previous offset is kept if possible, otherwise the earlier one; <code>withLaterOffsetAtOverlap()</code> chooses the later.' },
      { id: 'f5', front: 'Thread-safe formatter?', back: '<code>DateTimeFormatter</code> (immutable). <code>SimpleDateFormat</code> is not synchronized.' },
      { id: 'f6', front: 'How to construct a BigDecimal?', back: 'From a String or <code>BigDecimal.valueOf(double)</code>; never <code>new BigDecimal(0.1)</code>.' },
      { id: 'f7', front: 'BigDecimal equals vs compareTo?', back: 'equals: value and scale (2.0 ≠ 2.00). compareTo: value only (returns 0).' },
      { id: 'f8', front: 'HALF_EVEN?', back: 'Round to nearest; on a tie, to the even neighbour (2.345 → 2.34, 2.355 → 2.36). "Banker\'s rounding": minimises cumulative error.' },
      { id: 'f9', front: 'Overflow-safe arithmetic helpers?', back: '<code>Math.addExact</code>, <code>multiplyExact</code>, <code>toIntExact</code>, <code>absExact</code> (15) throw ArithmeticException; <code>BigInteger</code> never overflows.' },
      { id: 'f10', front: 'First n whose n! overflows int / long?', back: '13 / 21.' },
      { id: 'f11', front: 'Why is 0.1 + 0.2 ≠ 0.3?', back: 'double is binary64; 0.1 and 0.2 have no finite binary form, so both are rounded and the sum is 0.30000000000000004.' }
    ],
    exercises: [
      { id: 'e1',
        prompt: '<p><strong>Split a bill.</strong> Split 100.00 between 3 people so that the parts are in cents, differ by at most one cent, and add up to exactly 100.00.</p>',
        hint: '<p>Divide with scale 2 rounding <em>down</em>, then hand the leftover cents out one at a time.</p>',
        solution: '<pre><code class="language-java">BigDecimal total = new BigDecimal("100.00");\nint n = 3;\nBigDecimal share = total.divide(BigDecimal.valueOf(n), 2, RoundingMode.DOWN);   // 33.33\nBigDecimal rem = total.subtract(share.multiply(BigDecimal.valueOf(n)));        // 0.01\nint cents = rem.movePointRight(2).intValueExact();                               // 1\nList&lt;BigDecimal&gt; parts = new ArrayList&lt;&gt;();\nfor (int i = 0; i &lt; n; i++) parts.add(i &lt; cents ? share.add(new BigDecimal("0.01")) : share);\n// [33.34, 33.33, 33.33], sum 100.00 (run on JDK 25)</code></pre><p>Rounding each share with HALF_EVEN would give 33.33 × 3 = 99.99 and lose a cent.</p>' },
      { id: 'e2',
        prompt: '<p><strong>Safe factorial.</strong> Rewrite the notes\' factorial (Code p28) so that it either returns the correct <code>long</code> or fails loudly, then write a version that never overflows.</p>',
        solution: '<pre><code class="language-java">static long factorial(int n) {\n    if (n &lt; 0) throw new IllegalArgumentException("n &lt; 0");\n    long f = 1;\n    for (int i = 2; i &lt;= n; i++) f = Math.multiplyExact(f, i);   // throws at 21\n    return f;\n}\nstatic BigInteger bigFactorial(int n) {\n    BigInteger f = BigInteger.ONE;\n    for (int i = 2; i &lt;= n; i++) f = f.multiply(BigInteger.valueOf(i));\n    return f;\n}</code></pre><p>On JDK 25: <code>factorial(20)</code> = 2432902008176640000, <code>factorial(21)</code> throws <code>ArithmeticException: long overflow</code>, and <code>bigFactorial(25)</code> = 15511210043330985984000000.</p>' }
    ],
    sources: [
      { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '5–6, 26, 73', note: 'Date in the immutable class, ThreadLocal&lt;SimpleDateFormat&gt;, strictfp' },
      { kind: 'pdf', file: 'Code_29Dec25.pdf', pages: '1, 6, 28', note: 'Fibonacci and factorial overflow' },
      { kind: 'pdf', file: 'Data_Structures_29Dec25.pdf', pages: '15, 17', note: 'Math.abs(hashCode) % n; octal-literal trap' },
      { kind: 'web', title: 'java.time package summary (Java SE 25)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/package-summary.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'ZonedDateTime (Java SE 25 API): gaps, overlaps, plusDays vs plusHours', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/ZonedDateTime.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'OffsetDateTime (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/OffsetDateTime.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'DateTimeFormatter (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/format/DateTimeFormatter.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'SimpleDateFormat (Java SE 25 API): synchronization', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/text/SimpleDateFormat.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'The Java Tutorials: Period and Duration', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/tutorial/datetime/iso/period.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'The Java Tutorials: Legacy Date-Time Code', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/tutorial/datetime/iso/legacy.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'When do the clocks change?', publisher: 'GOV.UK', url: 'https://www.gov.uk/when-do-the-clocks-change', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Time Zone Database', publisher: 'IANA', url: 'https://www.iana.org/time-zones', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Timezone Updater Tool (TZUpdater) README', publisher: 'Oracle', url: 'https://www.oracle.com/java/technologies/javase/tzupdater-readme.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'BigDecimal (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/math/BigDecimal.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'RoundingMode (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/math/RoundingMode.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Math (Java SE 25 API): abs, absExact, multiplyExact, fma', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Math.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Java Language Specification SE 25, Chapter 4 (§4.2.2 integer operations, §4.2.3–4.2.4 floating point)', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'Java Language Specification SE 25, §3.10.1 Integer Literals', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-3.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'What Every Computer Scientist Should Know About Floating-Point Arithmetic (D. Goldberg)', publisher: 'Oracle (Sun Numerical Computation Guide)', url: 'https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html', retrieved: '2026-12-07' },
      { kind: 'web', title: 'JEP 306: Restore Always-Strict Floating-Point Semantics', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/306', retrieved: '2026-12-07' },
      { kind: 'note', title: 'Verified by running', note: 'All date-time results (tzdata 2026f), BigDecimal results, floating-point edge cases, overflow cases, the octal and strictfp compiler messages and both exercises were run on Eclipse Temurin 25.0.5.1 on 2026-12-07. The calculator\'s JS arithmetic matched Java output on 484 sums and n! for n = 1..25.' }
    ]
  });
})();
