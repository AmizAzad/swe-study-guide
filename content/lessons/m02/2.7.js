/* Lesson 2.7 — I/O & NIO.2: streams vs readers, Files/Path, buffers & channels, memory-mapped files.
   NEW research (2026-12-07): Buffer, ByteBuffer, FileChannel, Files, Path, FileReader javadoc (SE 25),
   JEP 400, Oracle Java Tutorials (Basic I/O: character streams, buffered streams). Every output below was
   produced by verify/2.7/Run27.java on Temurin 25.0.5.1 (Windows 11), 2026-12-07. */
(function () {
  /* ByteBuffer frames: values copied from the Run27 trace (pos/lim/cap and backing-array contents). */
  function buf(cells, pos, lim, note) {
    var cap = cells.length;
    var head = '<tr>' + cells.map(function (c, i) { return '<th scope="col">' + i + '</th>'; }).join('') + '<th scope="col">' + cap + '</th></tr>';
    var vals = '<tr>' + cells.map(function (c, i) {
      var inData = i >= pos && i < lim;
      return '<td' + (inData ? ' class="tv-match"' : '') + '>' + (c === '.' ? '·' : '<code>' + c + '</code>') + '</td>';
    }).join('') + '<td></td></tr>';
    var marks = '<tr>' + cells.concat(['']).map(function (c, i) {
      var m = [];
      if (i === pos) m.push('P');
      if (i === lim) m.push('L');
      if (i === cap) m.push('C');
      return '<td><strong>' + m.join(' ') + '</strong></td>';
    }).join('') + '</tr>';
    return '<table aria-label="Buffer of capacity ' + cap + ', position ' + pos + ', limit ' + lim + '"><thead>' + head + '</thead><tbody>' + vals + marks + '</tbody></table>' +
      '<p><code>position=' + pos + '  limit=' + lim + '  capacity=' + cap + '  remaining=' + (lim - pos) + '</code>' + (note ? ' · ' + note : '') + '</p>';
  }
  function s(x) { return x.split(''); }
  var STEPS = [
    { title: 'ByteBuffer.allocate(8)', html: buf(s('........'), 0, 8), caption: 'A fresh heap buffer: position 0, limit = capacity = 8. It is ready to be <em>written</em> (filled). P = position, L = limit, C = capacity; highlighted cells are between position and limit.' },
    { title: 'put a, b, c', html: buf(s('abc.....'), 3, 8), caption: 'Each relative <code>put</code> writes at the position and advances it. Position 3: the next byte goes into slot 3.' },
    { title: 'flip()', html: buf(s('abc.....'), 0, 3), caption: '<code>flip()</code> sets limit = position (3), then position = 0. The buffer is now ready to be <em>read</em> (drained): exactly the 3 bytes you wrote.' },
    { title: 'get(), get()', html: buf(s('abc.....'), 2, 3, 'read "ab"'), caption: 'Two relative gets return <code>a</code> and <code>b</code> and advance position to 2. One byte (<code>c</code>) is still unread.' },
    { title: 'compact()', html: buf(s('cbc.....'), 1, 8), caption: '<code>compact()</code> copies the unread bytes (just <code>c</code>) to the start, sets position to the number copied (1) and limit to capacity. The buffer is ready to be written again without losing <code>c</code>. Slots 1–2 still hold old bytes; they will be overwritten.' },
    { title: 'put d, then flip()', html: buf(s('cdc.....'), 0, 2), caption: 'Write <code>d</code> at position 1, then flip: limit 2, position 0. A reader now sees exactly <code>c d</code>.' },
    { title: 'clear()', html: buf(s('cdc.....'), 0, 8), caption: '<code>clear()</code> resets position 0 and limit = capacity. It does <strong>not</strong> erase bytes; it only forgets them.' },
    { title: 'Bug: forgot to flip', html: buf(s('xy......'), 2, 8, 'remaining=6, all unwritten zeros'), caption: 'Put <code>x</code>, <code>y</code>, then hand the buffer to a reader <em>without</em> <code>flip()</code>. The reader starts at position 2 and sees the 6 unwritten bytes, not your data. Reading past the limit throws <code>BufferUnderflowException</code>; writing past it throws <code>BufferOverflowException</code>.' }
  ];

LP.registerLesson({
  id: '2.7',
  title: 'I/O & NIO.2: streams, readers, Files/Path, buffers & channels',
  objectives: [
    'Choose between byte streams and character streams, and always name the charset when bytes become text.',
    'Use <code>Path</code> and <code>Files</code> for common file tasks, closing <code>Files.lines</code>/<code>walk</code>/<code>list</code> streams with try-with-resources.',
    'Trace a <code>ByteBuffer</code>\'s position, limit and capacity through put, flip, get, compact and clear.',
    'Explain what channels, <code>transferTo</code>, memory-mapped files and direct buffers buy you, and what they cost.',
    'Process a file far larger than the heap without loading it into memory.'
  ],
  sections: [
    {
      id: 'streams',
      title: 'Bytes vs characters: the two families in java.io',
      html: `
<p>Everything on disk or on the wire is bytes. <code>java.io</code> has two families of classes on top of that fact:</p>
<ul>
<li><strong>Byte streams</strong> (<code>InputStream</code>/<code>OutputStream</code>, e.g. <code>FileInputStream</code>) move raw bytes: images, ZIP files, protocol frames.</li>
<li><strong>Character streams</strong> (<code>Reader</code>/<code>Writer</code>, e.g. <code>FileReader</code>, <code>BufferedReader</code>) move <code>char</code>s. Oracle's tutorial: "The character stream uses the byte stream to perform the physical I/O, while the character stream handles translation between characters and bytes." <code>InputStreamReader</code> and <code>OutputStreamWriter</code> are the general bridges.</li>
</ul>
<p>The translation needs a <dfn data-g="charset">charset</dfn>, the rule that maps characters to bytes (UTF-8, ISO-8859-1, windows-1252…). Use the wrong one and text is silently corrupted.</p>
<p><strong>Buffering.</strong> Unbuffered streams send every <code>read</code> or <code>write</code> straight to the operating system, which "often triggers disk access, network activity, or some other operation that is relatively expensive" (Oracle tutorial). Wrap them: <code>new BufferedReader(…)</code>, <code>new BufferedInputStream(…)</code>. The <code>Files.newBufferedReader</code>/<code>newBufferedWriter</code> helpers do this for you.</p>
<div class="callout"><span class="callout-title">Worked example: the same bytes, two charsets</span>
<pre><code class="language-java">Path f = dir.resolve("cafe.txt");
Files.writeString(f, "café\\n");                              // UTF-8: 6 bytes (é takes 2)
Files.readString(f);                                       // "café"
Files.readString(f, StandardCharsets.ISO_8859_1);          // "cafÃ©"  ← mojibake, no exception

Files.writeString(latin, "café", StandardCharsets.ISO_8859_1);  // é is 1 byte here
Files.readString(latin);       // MalformedInputException: Input length = 1
new FileReader(latin.toFile()) // reads "caf\\uFFFD": a replacement character, no exception</code></pre>
<p>Notice the difference in failure style: the NIO.2 <code>Files</code> methods <em>report</em> malformed input; the old <code>FileReader</code> silently substitutes U+FFFD.</p></div>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: the platform default charset (before JDK 18)</span>
<p>Until JDK 17, constructors without a charset (<code>FileReader</code>, <code>FileWriter</code>, <code>InputStreamReader</code>, <code>Scanner</code>…) used a default that depended on the OS and locale; on Windows it was a code page such as windows-1252. JEP 400 (JDK 18) made <strong>UTF-8 the default</strong> everywhere, except console output. Our Windows machine on JDK 25 reports <code>defaultCharset=UTF-8</code> but <code>native.encoding=Cp1252</code> and <code>stdout.encoding=Cp1252</code>. <code>-Dfile.encoding=COMPAT</code> restores the old behaviour for legacy apps. <code>FileReader(File, Charset)</code> exists since Java 11; the <code>Files</code> methods have always defaulted to UTF-8. Best practice is unchanged: <strong>pass the charset explicitly</strong>.</p></aside>`
    },
    {
      id: 'nio2',
      title: 'NIO.2: Path and Files',
      html: `
<p>Java 7 added NIO.2 (<code>java.nio.file</code>). A <code>Path</code> is an immutable, thread-safe description of a location; <code>Files</code> is a toolbox of static methods that act on paths. Prefer them to <code>java.io.File</code>: errors arrive as specific exceptions (<code>NoSuchFileException</code>, <code>MalformedInputException</code>) instead of <code>false</code> return values.</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Task</th><th scope="col">Method</th><th scope="col">Notes (javadoc, SE 25)</th></tr></thead><tbody>
<tr><td>Small text file in/out</td><td><code>Files.readString</code> / <code>writeString</code> (11)</td><td>UTF-8 by default; whole file in memory; <code>OutOfMemoryError</code> if "extremely large, for example larger than 2GB"</td></tr>
<tr><td>All lines of a small file</td><td><code>Files.readAllLines</code></td><td>"not intended for reading in large files"</td></tr>
<tr><td>Large file, line by line</td><td><code>Files.lines(path)</code> or <code>newBufferedReader</code></td><td>Lazy; <code>lines</code> holds an open file and "must be used within a try-with-resources statement"</td></tr>
<tr><td>Walk a directory tree</td><td><code>Files.walk(dir)</code></td><td>Depth-first, lazy; holds open directories; must be closed</td></tr>
<tr><td>One directory level</td><td><code>Files.list(dir)</code></td><td>Not recursive; must be closed</td></tr>
<tr><td>Write bytes</td><td><code>Files.write</code>, <code>newOutputStream</code></td><td>No options = CREATE, TRUNCATE_EXISTING, WRITE</td></tr>
</tbody></table></div>
<div class="callout"><span class="callout-title">Worked example: paths and a log summary</span>
<pre><code class="language-java">Path p = Path.of("logs", "2026", "..", "app.log");
p.normalize();                                   // logs/app.log  (pure string logic, no disk access)
Path.of("data").resolve("in.csv");               // data/in.csv
Path.of("a/b").relativize(Path.of("a/b/c/d"));   // c/d

try (Stream&lt;String&gt; lines = Files.lines(log)) {  // log has 5 lines: INFO, WARN, INFO, ERROR, WARN
    Map&lt;String, Long&gt; byLevel = lines
        .map(l -&gt; l.substring(0, l.indexOf(' ')))
        .collect(groupingBy(x -&gt; x, TreeMap::new, counting()));
    // {ERROR=1, INFO=2, WARN=2}
}

try (Stream&lt;Path&gt; walk = Files.walk(src)) {
    walk.filter(q -&gt; q.toString().endsWith(".java")).toList();   // [App.java]
}</code></pre>
<p>In our run <code>Files.walk</code> visited <code>src</code>, <code>main</code>, <code>main/java</code>, <code>main/java/App.java</code>, then <code>README.md</code>: each directory before its entries. The order of siblings comes from the file system, so don't rely on it.</p></div>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Not closing <code>Files.lines</code>, <code>walk</code> or <code>list</code>.</strong> Each returned stream holds an open file or directory handle until <code>close()</code>; a job that calls them in a loop without try-with-resources leaks handles until the process hits its limit. (Ending the stream with a terminal operation does <em>not</em> close it.)</li>
<li><strong><code>new FileReader(name)</code> / <code>new FileWriter(name)</code> without a charset</strong> in code that must also run on older JDKs, or that reads files produced by other systems.</li>
<li><strong><code>readAllLines</code>/<code>readString</code> on huge files.</strong> They load everything into memory.</li>
<li><strong>Hard-coded absolute, user-specific paths.</strong> The notes' skip/limit example (Java p.48) reads from a path under the author's own home directory. Take paths from configuration or arguments, and build them with <code>Path.of</code>/<code>resolve</code>.</li>
</ul></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: <code>java.io.File</code> and <code>Paths.get</code></span>
<p><code>File</code> (Java 1.0) still works and converts with <code>file.toPath()</code> / <code>path.toFile()</code>. <code>Path.of</code> arrived in Java 11; the <code>Paths</code> javadoc recommends <code>Path.of</code> and warns that <code>Paths</code> "may be deprecated in a future release".</p></aside>`,
      widget: {
        type: 'codecompare',
        title: 'Skip a header and footer (notes, Java p.48)',
        intro: '<p>The notes print a data file without its first and last lines. The path is replaced here with a generic one. What is wrong besides the path?</p>',
        lang: 'java',
        buggy:
'List<String> fileData = Files.readAllLines(Paths.get("C:\\\\Users\\\\someone\\\\project\\\\src\\\\data.txt"));\n' +
'fileData.stream().skip(1).limit(fileData.size()-2).forEach(System.out::println);\n',
        bugs: [
          { lines: [1], text: '<strong>Machine-specific absolute path.</strong> The original names a real user\'s home directory: it breaks on every other machine and leaks personal data. Take the path from an argument or config. <code>Paths.get</code> → <code>Path.of</code> (Java 11).' },
          { lines: [1], text: '<strong>Whole file in memory.</strong> <code>readAllLines</code> is "not intended for reading in large files". Fine for a 7-line sample; an outage for a 20 GB log.' },
          { lines: [2], text: '<strong>Edge case:</strong> for a file with fewer than 2 lines, <code>limit(-1)</code> or <code>limit(-2)</code> throws <code>IllegalArgumentException</code>.' }
        ],
        fixed:
'static void printBody(Path file) throws IOException {\n' +
'    long total;\n' +
'    try (Stream<String> lines = Files.lines(file)) { total = lines.count(); }\n' +
'    if (total < 2) return;                                  // nothing between header and footer\n' +
'    try (Stream<String> lines = Files.lines(file, StandardCharsets.UTF_8)) {\n' +
'        lines.skip(1).limit(total - 2).forEach(System.out::println);\n' +
'    }\n' +
'}\n',
        fixedNote: '<p>Two lazy passes, each closed by try-with-resources, so memory use stays flat whatever the file size. On the notes\' 7-line table it prints the 5 product rows.</p>'
      }
    },
    {
      id: 'buffers',
      title: 'Buffers: position, limit and capacity',
      html: `
<p>NIO's core abstraction is the <dfn data-g="byte-buffer">ByteBuffer</dfn>: a fixed-size block of bytes with three cursors. From the <code>Buffer</code> javadoc:</p>
<ul>
<li><strong>capacity</strong>: how many elements it holds; never changes.</li>
<li><strong>limit</strong>: "the index of the first element that should not be read or written".</li>
<li><strong>position</strong>: "the index of the next element to be read or written".</li>
</ul>
<p>Always <code>0 ≤ mark ≤ position ≤ limit ≤ capacity</code>. You alternate between <em>filling</em> the buffer (put, or a channel read into it) and <em>draining</em> it (get, or a channel write from it). <code>flip()</code> switches fill → drain; <code>clear()</code> or <code>compact()</code> switch drain → fill. Buffers are not thread-safe.</p>
<div class="callout"><span class="callout-title">Worked example: trace the cursors</span>
<p><code>ByteBuffer b = ByteBuffer.allocate(8); b.put((byte)'a').put((byte)'b').put((byte)'c');</code> → position 3, limit 8. <code>b.flip()</code> → position 0, limit 3. <code>b.get(); b.get();</code> → position 2. <code>b.compact()</code> copies <code>'c'</code> to index 0 → position 1, limit 8. Step through it below.</p></div>`,
      widget: { type: 'stepper', title: 'ByteBuffer cursors (from a JDK 25 run)', intro: '<p>Eight bytes, three cursors. Every number comes from printing the buffer after each call.</p>', steps: STEPS }
    },
    {
      id: 'channels',
      title: 'Channels, zero-copy and memory-mapped files',
      html: `
<p>A <code>FileChannel</code> reads into and writes from ByteBuffers, and can work at any position in the file. File channels "are safe for use by multiple concurrent threads". The classic read loop is fill → flip → drain → clear:</p>
<pre><code class="language-java">try (FileChannel ch = FileChannel.open(file, StandardOpenOption.READ)) {
    ByteBuffer buf = ByteBuffer.allocate(4096);
    while (ch.read(buf) != -1) {
        buf.flip();
        consume(buf);      // drain
        buf.clear();
    }
}
// our 1 MiB test file: 1,048,576 bytes in 256 reads of 4 KiB</code></pre>
<p><strong><code>transferTo</code></strong> copies between channels. The javadoc says it is "potentially much more efficient" than a read/write loop because many operating systems "can transfer bytes directly from the filesystem cache to the target channel without actually copying them" (zero-copy). In our run it copied the 1 MiB file and the bytes compared equal.</p>
<p>A <dfn data-g="memory-mapped-file">memory-mapped file</dfn> (<code>ch.map(MapMode.READ_ONLY, 0, size)</code>) asks the OS to map part of the file into memory and hands you a <code>MappedByteBuffer</code>. Reading it is just reading memory; the OS pages data in on demand. The javadoc calls this "often much more efficient" for large files. Caveats from the same page: one mapping covers at most <code>Integer.MAX_VALUE</code> bytes (about 2 GB), the mapping stays valid "until the buffer itself is garbage-collected" (closing the channel does not unmap it), and a READ_ONLY map throws <code>ReadOnlyBufferException</code> on writes.</p>
<p>A <dfn data-g="direct-buffer">direct buffer</dfn> (<code>ByteBuffer.allocateDirect</code>, and every mapped buffer: <code>isDirect()</code> was true in our run) may live outside the garbage-collected heap, so native I/O can use it without an extra copy. The javadoc warns they have "somewhat higher allocation and deallocation costs" and recommends them "primarily for large, long-lived buffers"; "allocate direct buffers only when they yield a measurable gain". Their memory is the JVM's <em>direct memory</em> (notes, Java p.25; lesson 5.1), and exhausting it gives <code>OutOfMemoryError: Direct buffer memory</code>.</p>
<details class="deeper"><summary>🔬 Go deeper: WatchService, async channels, the Arena-based map</summary><div>
<p><code>WatchService</code> (from <code>FileSystem.newWatchService()</code>) delivers create/modify/delete events for registered directories, so you don't poll. <code>AsynchronousFileChannel</code> offers Future- and callback-based reads. Since Java 22, <code>FileChannel.map(mode, offset, size, arena)</code> returns a <code>MemorySegment</code> whose mapping is released when a closeable arena is closed, which fixes the "unmapped only by GC" problem. Blocking file I/O on virtual threads is covered in lesson 6.9.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"How would you process a 20 GB log file without running out of memory?" Stream it: <code>Files.lines</code> in try-with-resources (or a <code>BufferedReader</code>), aggregate as you go (counts per key), never <code>readAllLines</code>. For random access or repeated scans, a channel or memory-mapped windows of at most 2 GB each. Name the charset, and decide what malformed input should do.</li>
<li>"What does <code>flip()</code> do?" limit = position, position = 0: switch from writing into the buffer to reading from it.</li>
<li>Senior: "When are direct buffers worth it?" Large, long-lived buffers used for native I/O, after measuring; they cost more to allocate and their memory is outside heap metrics.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Byte streams move bytes; Readers/Writers move chars and need a charset. Wrap unbuffered streams in buffered ones.',
    'UTF-8 is the default charset since JDK 18 (JEP 400), but pass the charset explicitly anyway; <code>Files</code> methods report malformed input, <code>FileReader</code> silently replaces it.',
    'Use <code>Path.of</code> + <code>Files</code>. <code>Files.lines</code>, <code>walk</code> and <code>list</code> hold open handles: always try-with-resources.',
    'ByteBuffer: <code>0 ≤ position ≤ limit ≤ capacity</code>. <code>flip()</code> = limit to position, position to 0. <code>compact()</code> keeps unread bytes. <code>clear()</code> does not erase.',
    'Large files: stream them lazily; <code>transferTo</code> can copy without user-space copies; mapped files are fast but capped at about 2 GB per mapping and unmapped only by GC.',
    'Direct buffers live outside the heap: higher allocation cost, use for large, long-lived native I/O buffers after measuring.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'You are copying a PNG image file. Which classes should you use?',
      choices: ['<code>InputStream</code>/<code>OutputStream</code> (byte streams)', '<code>FileReader</code>/<code>FileWriter</code>', '<code>BufferedReader.readLine</code> in a loop', '<code>Files.readString</code>'], answer: 0,
      explain: '<p>Images are binary data. Character streams decode bytes through a charset and would corrupt them. <code>Files.copy</code> is the simplest option.</p>' },
    { id: 'q2', type: 'fill', prompt: 'Since which JDK release is UTF-8 the default charset of the standard Java APIs (JEP 400)? Give the number.',
      answer: '18', accept: ['JDK 18', 'Java 18', 'jdk18'],
      explain: '<p>JEP 400 delivered UTF-8 by default in JDK 18, except for console output. Before that, the default depended on the OS and locale.</p>' },
    { id: 'q3', type: 'mcq', prompt: 'A buffer has position 3, limit 8, capacity 8 after three puts. What are position and limit after <code>flip()</code>?',
      choices: ['position 0, limit 3', 'position 3, limit 0', 'position 0, limit 8', 'position 8, limit 3'], answer: 0,
      explain: '<p><code>flip()</code> sets limit to the current position (3) and then position to 0, so a reader sees exactly the 3 bytes written.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'A buffer holds <code>a b c</code>, limit 3, and you have read <code>a</code> and <code>b</code> (position 2). What does <code>compact()</code> leave?',
      choices: ['<code>c</code> at index 0, position 1, limit 8 (capacity)', 'An empty buffer: position 0, limit 8', '<code>c</code> at index 2, position 3, limit 3', '<code>a b c</code> unchanged, position 0, limit 3'], answer: 0,
      explain: '<p>compact copies the unread bytes to the start, sets position to the number copied and limit to capacity, ready for more puts. Verified on JDK 25.</p>' },
    { id: 'q5', type: 'tf', prompt: '<code>buffer.clear()</code> overwrites the buffer\'s contents with zeros.', answer: false,
      explain: '<p>False. It resets position to 0 and limit to capacity and discards the mark. The old bytes stay until overwritten (our trace still showed <code>cdc</code> after clear).</p>' },
    { id: 'q6', type: 'scenario', stem: '<p>A batch job runs every minute. Each run calls <code>Files.lines(path).filter(…).count()</code> for each of 200 input files. After a few hours it fails with "Too many open files".</p>',
      prompt: 'What is the cause and fix?',
      choices: ['The streams are never closed; wrap each <code>Files.lines</code> in try-with-resources', 'The default charset is wrong; pass UTF-8', '<code>count()</code> loads the whole file; use <code>readAllLines</code>', 'The JVM needs a larger heap'], answer: 0,
      explain: '<p>The stream returned by <code>Files.lines</code> "contains a reference to an open file" that is closed only when the stream is closed. A terminal operation does not close it.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'Which is true of direct ByteBuffers according to the javadoc?',
      choices: ['They may live outside the GC heap and cost more to allocate; use them for large, long-lived native I/O buffers', 'They are always faster, so allocate every buffer directly', 'They live in the young generation and are freed by every minor GC', 'They are thread-safe, unlike heap buffers'], answer: 0,
      explain: '<p>The javadoc recommends them "primarily for large, long-lived buffers" and only when they give a measurable gain. No buffer is thread-safe.</p>' },
    { id: 'q8', type: 'mcq', prompt: 'You need to scan a 6 GB file repeatedly with random access. What limits a single <code>FileChannel.map</code> call that returns a <code>MappedByteBuffer</code>?',
      choices: ['The size must be at most <code>Integer.MAX_VALUE</code> bytes, so map the file in windows', 'It must fit in the Java heap', 'Mapped files must be opened READ_WRITE', 'Only one mapping per file is allowed'], answer: 0,
      explain: '<p>The size parameter must be "no greater than Integer.MAX_VALUE" (about 2 GB). Mapped memory is not on the Java heap, so <code>-Xmx</code> is not the limit.</p>' },
    { id: 'q9', type: 'tf', prompt: 'On JDK 25, <code>Files.readString</code> on a file containing bytes that are not valid UTF-8 throws an exception instead of silently replacing them.', answer: true,
      explain: '<p>True. Our run got <code>MalformedInputException: Input length = 1</code>. <code>new FileReader(file)</code> on the same bytes returned a U+FFFD replacement character without complaint.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Byte streams vs character streams', back: 'InputStream/OutputStream move bytes; Reader/Writer move chars, decoding/encoding through a charset (bridges: InputStreamReader, OutputStreamWriter).' },
    { id: 'f2', front: 'Default charset on JDK 18+?', back: 'UTF-8 (JEP 400), except console I/O. <code>-Dfile.encoding=COMPAT</code> restores the old OS/locale default.' },
    { id: 'f3', front: 'Which Files methods must be closed?', back: '<code>lines</code>, <code>walk</code>, <code>list</code>, <code>find</code>, <code>newDirectoryStream</code>: they hold open handles. Use try-with-resources.' },
    { id: 'f4', front: 'Buffer invariant', back: '<code>0 ≤ mark ≤ position ≤ limit ≤ capacity</code>.' },
    { id: 'f5', front: '<code>flip()</code>', back: 'limit = position; position = 0; mark discarded. Switch from filling to draining.' },
    { id: 'f6', front: '<code>compact()</code>', back: 'Copy unread bytes (position..limit) to the start; position = count copied; limit = capacity.' },
    { id: 'f7', front: '<code>clear()</code> vs <code>rewind()</code>', back: 'clear: position 0, limit = capacity (data not erased). rewind: position 0, limit unchanged (re-read).' },
    { id: 'f8', front: 'Why <code>transferTo</code>?', back: 'The OS may move bytes straight from the file-system cache to the target (zero-copy), avoiding a user-space loop.' },
    { id: 'f9', front: 'Memory-mapped file limits', back: 'Up to <code>Integer.MAX_VALUE</code> bytes per MappedByteBuffer; unmapped only when the buffer is garbage-collected (or via an Arena on 22+).' },
    { id: 'f10', front: 'Small vs huge text files', back: 'Small: <code>readString</code>/<code>readAllLines</code>. Huge: <code>Files.lines</code> or <code>BufferedReader</code>, lazily, in try-with-resources.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Count words in a large file.</strong> Write a method that returns the number of whitespace-separated words in a UTF-8 text file of any size, without loading it into memory.</p>',
      hint: '<p><code>Files.lines</code>, <code>flatMap</code>, <code>split("\\\\s+")</code>, and remember the empty first token of a line that starts with spaces.</p>',
      solution: '<pre><code class="language-java">static long countWords(Path file) throws IOException {\n    try (Stream&lt;String&gt; lines = Files.lines(file, StandardCharsets.UTF_8)) {\n        return lines.flatMap(l -&gt; Arrays.stream(l.split("\\\\s+")))\n                    .filter(w -&gt; !w.isEmpty())\n                    .count();\n    }\n}</code></pre><p>On our 5-line sample log ("INFO start", "WARN disk 80%", …) it returns 12. Memory use is one line at a time.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Trace the buffer.</strong> Starting from <code>ByteBuffer.allocate(8)</code>: put <code>a</code>, <code>b</code>, <code>c</code>; flip; get twice; compact; put <code>d</code>; flip. Give position and limit after each step and the bytes a reader would then see.</p>',
      solution: '<p>put×3: pos 3, lim 8 → flip: 0, 3 → get×2: 2, 3 → compact: 1, 8 (index 0 = c) → put d: 2, 8 → flip: 0, 2. A reader sees <code>c d</code>. (Matches our JDK 25 trace.)</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '25, 48', note: 'direct memory; Files.readAllLines skip/limit example (personal path removed)' },
    { kind: 'web', title: 'JEP 400: UTF-8 by Default', publisher: 'OpenJDK', url: 'https://openjdk.org/jeps/400', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Buffer (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/Buffer.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'ByteBuffer (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/ByteBuffer.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'FileChannel (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/channels/FileChannel.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Files (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/file/Files.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'Path (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/file/Path.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'FileReader (Java SE 25 API)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/io/FileReader.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'The Java Tutorials: Character Streams', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/tutorial/essential/io/charstreams.html', retrieved: '2026-12-07' },
    { kind: 'web', title: 'The Java Tutorials: Buffered Streams', publisher: 'Oracle', url: 'https://docs.oracle.com/javase/tutorial/essential/io/buffers.html', retrieved: '2026-12-07' },
    { kind: 'note', title: 'JDK 25 src.zip (Paths.java)', note: 'Paths apiNote recommending Path.of and warning of possible future deprecation, read from the Temurin 25.0.5.1 source archive on 2026-12-07.' },
    { kind: 'note', title: 'Verified by running', note: 'Charset behaviour, Files/Path results, Files.walk order, the ByteBuffer trace, over/underflow exceptions, memory-mapped read, transferTo and the channel read loop were run on Temurin 25.0.5.1 (Windows 11), 2026-12-07.' }
  ]
});
})();
