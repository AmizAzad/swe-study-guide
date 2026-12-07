/* Lesson 0.1 — How to use this guide. Describes the guide itself; no external facts. */
LP.registerLesson({
  id: '0.1',
  title: 'How to use this guide',
  objectives: [
    'Find any lesson by browsing the sidebar or searching.',
    'Tell Core lessons from Senior lessons and pick a path that fits you.',
    'Use quizzes, flashcards, notes and bookmarks to remember what you learn.',
    'Know where every fact comes from and how to check it.'
  ],
  sections: [
    {
      id: 'map',
      title: 'The map of the course',
      html:
        '<p>The guide has six parts, from Java foundations through data, Spring and distributed systems to a senior engineer\'s toolkit. ' +
        'Each part is split into modules, and each module into short lessons of about 10–45 minutes. Lessons are ordered so that each one builds only on earlier ones. ' +
        'When a lesson needs something taught later, its header says so under <em>Helpful background (covered later)</em>.</p>' +
        '<p>Open the sidebar with the ☰ button (on phones it slides in as a drawer). A ✓ marks a completed lesson and ⚑ marks a <dfn data-g="weak-topic">weak topic</dfn>. Grey titles are lessons that are planned but not written yet.</p>'
    },
    {
      id: 'tiers',
      title: 'Core and Senior lessons',
      html:
        '<p>Every lesson carries a tier badge:</p>' +
        '<ul><li><dfn data-g="core-lesson">Core</dfn>: what a working mid-level backend engineer is expected to know.</li>' +
        '<li><dfn data-g="senior-lesson">Senior</dfn>: internals, trade-offs and design depth. Skip these on a first pass if you are building foundations.</li>' +
        '<li><strong>Elective</strong>: useful extras.</li></ul>' +
        '<aside class="callout keyidea"><span class="callout-title">💡 Suggested path</span>' +
        '<p>First pass: Core lessons in order. Second pass: Senior lessons in the areas you work in or are interviewing for. Use the Review hub between passes.</p></aside>'
    },
    {
      id: 'reading',
      title: 'How a lesson is laid out',
      html:
        '<p>Each lesson starts with <strong>objectives</strong> and an <strong>On this page</strong> list, then teaches through short sections, worked examples and an interactive element. Look out for these boxes:</p>' +
        '<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span><p>The one thing to remember from a section.</p></aside>' +
        '<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake</span><p>A frequent error. Many come from the original study notes, which this guide corrects.</p></aside>' +
        '<aside class="callout legacy"><span class="callout-title">🕰️ Legacy</span><p>An older API or behaviour and what replaced it. See <dfn data-g="legacy-callout">legacy callout</dfn>.</p></aside>' +
        '<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span><p>How the topic tends to come up in interviews.</p></aside>' +
        '<details class="deeper"><summary>🔬 Go deeper</summary><div><p>Collapsible sections like this one hold advanced detail you can skip on a first read.</p></div></details>' +
        '<p>Terms with a dotted underline, like <dfn data-g="spaced-repetition">spaced repetition</dfn>, show a short definition when you hover, tap or focus them and press Enter.</p>'
    },
    {
      id: 'practice-how',
      title: 'Practice and progress',
      html:
        '<p>The end of each lesson has a practice area:</p>' +
        '<ul><li><strong>Quiz</strong>: multiple choice, true/false, fill-in and scenario questions, each with an explanation.</li>' +
        '<li><strong>Flashcards</strong>: flip, shuffle and mark as known. Cards come back on a <dfn data-g="spaced-repetition">spaced-repetition</dfn> schedule in the Review hub.</li>' +
        '<li><strong>Exercises</strong>: open the hint or solution when you are ready to check yourself.</li></ul>' +
        '<p>Mark a lesson complete with the button near the end. Home shows overall progress, a <em>Continue</em> button that returns to where you stopped, your bookmarks and your weak topics.</p>'
    },
    {
      id: 'trust',
      title: 'Where the facts come from',
      html:
        '<p>The guide began as a set of personal interview notes (nine PDFs) and was rebuilt from official documentation, specifications, papers and well-regarded books. ' +
        'Every lesson ends with its sources. <strong>PDF</strong> entries name the original file and page. <strong>Web</strong> entries link to the source with the date it was checked. ' +
        'Anything that could not be confirmed is marked <span class="uncertain">like this</span>.</p>' +
        '<p>Versions change. Lessons state which versions they describe (for example Java 25 LTS or Spring Boot 4.2) as of December 2026.</p>'
    },
    {
      id: 'keys',
      title: 'Keyboard, offline and privacy',
      html:
        '<div class="table-scroll"><table><thead><tr><th scope="col">Key</th><th scope="col">Action</th></tr></thead><tbody>' +
        '<tr><td><kbd>/</kbd></td><td>Jump to search</td></tr>' +
        '<tr><td><kbd>↑</kbd> <kbd>↓</kbd> <kbd>Enter</kbd></td><td>Move through and open search results</td></tr>' +
        '<tr><td><kbd>Esc</kbd></td><td>Close the menu, search or a definition</td></tr>' +
        '<tr><td><kbd>Tab</kbd></td><td>Move between links and controls; a visible outline shows where you are</td></tr>' +
        '</tbody></table></div>' +
        '<p>The guide works offline once the folder is on your computer. Just open <code>index.html</code>. Progress, notes and bookmarks stay in this browser only. ' +
        'Use <a href="#/settings">Settings</a> to export them to a file or move them to another browser.</p>'
    }
  ],
  takeaways: [
    'Follow Core lessons in order first; add Senior lessons where you need depth.',
    'Every lesson has objectives, worked examples, an interactive element, practice and sources.',
    'Progress, notes and bookmarks live in your browser. Export them from Settings to keep a copy.'
  ],
  exercises: [
    {
      prompt: '<p>Find the lesson about HashMap internals using search. What is its lesson id?</p>',
      hint: '<p>Press <kbd>/</kbd> and type “hashmap”.</p>',
      solution: '<p>Lesson <a href="#/lesson/3.3">3.3</a>, in module M3 Collections internals.</p>'
    },
    {
      prompt: '<p>Bookmark this lesson, then find it again from Home.</p>',
      solution: '<p>Use ☆ Bookmark below. Home lists it under ★ Bookmarks, and so does the Bookmarks &amp; notes page in the sidebar.</p>'
    }
  ],
  sources: [
    { kind: 'note', title: 'About this guide', note: 'Describes the guide\'s own features; no external facts.' }
  ]
});
