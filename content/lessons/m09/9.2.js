/* Lesson 9.2 — Git workflows & pull-request hygiene (Git mechanics only; code review itself is lesson 21.1,
   OUTLINE decision 5). Facts: git-scm.com (Pro Git: Rebasing, Contributing to a Project; git-bisect, git-push,
   git-reflog reference), trunkbaseddevelopment.com, dora.dev, nvie.com (GitFlow + 2020 note), GitHub Docs
   (GitHub flow), Google eng-practices (small CLs, CL descriptions). Retrieved 2026-12-08.
   Every graph, SHA and message below came from running Git 2.45.1 on 2026-12-08 (scripts in scratchpad
   verify/g9/9.2: demo.sh, demo2.sh, demo3.sh), with fixed author names and dates. */
(function () {
  /* Commit-graph frames. Each commit: [label, sha, x, y, style] where style is '' | 'new' | 'old'. */
  function g(k, title, commits, edges, refs, note) {
    var pos = {};
    var s = '<svg viewBox="0 0 560 230" width="560" role="img" aria-labelledby="g92t' + k + '"><title id="g92t' + k + '">' + title + '</title>';
    commits.forEach(function (c) { pos[c[0]] = c; });
    edges.forEach(function (e) {
      var a = pos[e[0]], b = pos[e[1]], old = a[4] === 'old' || b[4] === 'old';
      s += '<line x1="' + a[2] + '" y1="' + a[3] + '" x2="' + b[2] + '" y2="' + b[3] + '" stroke="currentColor" stroke-width="2"' + (old ? ' stroke-dasharray="5 4" opacity="0.6"' : '') + '/>';
    });
    commits.forEach(function (c) {
      var st = c[4];
      s += '<circle cx="' + c[2] + '" cy="' + c[3] + '" r="17" fill="var(--surface)" stroke="currentColor" stroke-width="' + (st === 'new' ? 4 : 2) + '"' + (st === 'old' ? ' stroke-dasharray="4 3" opacity="0.6"' : '') + '/>' +
        '<text x="' + c[2] + '" y="' + (c[3] + 4) + '" text-anchor="middle" font-size="11" font-weight="700">' + c[0] + '</text>' +
        '<text x="' + c[2] + '" y="' + (c[3] + 32) + '" text-anchor="middle" font-size="9" font-family="monospace">' + c[1] + '</text>';
    });
    refs.forEach(function (r) {
      var c = pos[r[1]];
      s += '<text x="' + c[2] + '" y="' + (c[3] - 25) + '" text-anchor="middle" font-size="11" font-weight="700">' + r[0] + '</text>';
    });
    if (note) s += '<text x="20" y="220" font-size="12">' + note + '</text>';
    return s + '</svg>';
  }
  var BASE = [['C1', '3a22002', 40, 80, ''], ['C2', 'b121841', 110, 80, ''], ['C3', '046dc9a', 180, 80, ''], ['C4', 'ace7e28', 250, 80, '']];
  var FEAT = [['F1', '0f87270', 180, 160, ''], ['F2', 'c778e06', 250, 160, '']];
  var E0 = [['C1', 'C2'], ['C2', 'C3'], ['C3', 'C4'], ['C2', 'F1'], ['F1', 'F2']];
  var frames = [
    g(0, 'Starting point: main and feature have diverged', BASE.concat(FEAT), E0, [['main', 'C4'], ['feature', 'F2']], 'feature branched at C2; main moved on with C3 and C4'),
    g(1, 'After git merge --no-ff feature', BASE.concat(FEAT, [['M', 'edbbf1e', 330, 80, 'new']]), E0.concat([['C4', 'M'], ['F2', 'M']]), [['main', 'M'], ['feature', 'F2']], 'merge commit M has two parents: ace7e28 and c778e06'),
    g(2, 'After git rebase main, then a fast-forward merge', BASE.concat([['F1', '0f87270', 180, 160, 'old'], ['F2', 'c778e06', 250, 160, 'old'], ['F1′', 'b813338', 330, 80, 'new'], ['F2′', '3e1ca2d', 400, 80, 'new']]), E0.concat([['C4', 'F1′'], ['F1′', 'F2′']]), [['main, feature', 'F2′']], 'same changes, new commits and new SHAs; the old F1, F2 are abandoned'),
    g(3, 'After git merge --squash feature and one commit', BASE.concat(FEAT, [['S', 'eda015a', 330, 80, 'new']]), E0.concat([['C4', 'S']]), [['main', 'S'], ['feature', 'F2']], 'S has one parent; git branch -d feature says "not fully merged"'),
    g(4, 'Bob after Alice force-pushed a rebased feature branch', [['C1', 'ae66dc7', 40, 120, ''], ['C2', 'fc68f8f', 110, 120, ''], ['C3', '717c25d', 190, 60, ''], ['F1′', 'eba81e4', 270, 60, 'new'], ['F1', '0ecabfb', 190, 180, 'old'], ['B1', 'a853983', 270, 180, '']], [['C1', 'C2'], ['C2', 'C3'], ['C3', 'F1′'], ['C2', 'F1'], ['F1', 'B1']], [['origin/feature', 'F1′'], ['Bob: feature', 'B1']], 'git status: "ahead 2, behind 2". Bob’s B1 sits on a commit that no longer exists upstream')
  ];

LP.registerLesson({
  id: '9.2',
  title: 'Git workflows & pull-request hygiene',
  objectives: [
    'Compare trunk-based development, GitHub flow and GitFlow, and pick one for a team\'s release style.',
    'Predict the commit graph after a merge, a rebase and a squash merge, including which commits get new SHAs.',
    'Explain why rewriting a shared branch hurts teammates, and use <code>--force-with-lease</code> when you must.',
    'Write focused commits and small pull requests with messages that explain why.',
    'Find the commit that introduced a bug with <code>git bisect</code>, and estimate how many test runs it needs.'
  ],
  sections: [
    {
      id: 'why',
      title: 'Branches are cheap; integration is the hard part',
      html: `
<p>In Git a branch is just a movable label that points at a commit. Creating one costs almost nothing. The real cost comes later, when work from different branches has to be combined. The longer two branches live apart, the more they drift, and the bigger and riskier the merge.</p>
<p>So every team needs an agreement on two questions: <strong>how long may work stay off the main branch</strong>, and <strong>how does it get back</strong> (merge, rebase or squash). That agreement is the team's <em>workflow</em>. The code review that happens on the way in is covered in lesson 21.1; this lesson is about the Git mechanics and about preparing a change so it is easy to review.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Integrate small changes often. Short-lived branches, small pull requests and frequent merges all serve the same goal: keep the distance between your work and <code>main</code> small.</p></aside>`
    },
    {
      id: 'models',
      title: 'Three workflows: trunk-based, GitHub flow, GitFlow',
      html: `
<p><dfn data-g="trunk-based-development">Trunk-based development</dfn> means everyone works on one shared branch, the trunk (usually <code>main</code>), and resists long-lived development branches. Small teams may commit to trunk directly; larger ones use short-lived branches that last hours, not weeks, and reach trunk through a <dfn data-g="pull-request">pull request</dfn>. Work that takes longer than that is hidden behind feature flags (lesson 9.5) or built with <em>branch by abstraction</em> rather than kept on a branch.
DORA describes the practice as: three or fewer active branches, merging to trunk at least once a day, and no code freezes. Its research associates these practices with better delivery speed and stability (an association in survey data, not proof of cause).</p>
<p><strong>GitHub flow</strong> is the same idea with the pull request in the middle: create a short, descriptively named branch, commit, open a pull request, address review, merge, delete the branch. GitHub's guide asks for "a separate branch for each set of unrelated changes".</p>
<p><dfn data-g="gitflow">GitFlow</dfn> (Vincent Driessen) uses two permanent branches, <code>master</code> (every commit is a release) and <code>develop</code> (the next release), plus feature, release and hotfix branches, merged with <code>--no-ff</code>. In a 2020 note on the original article, Driessen wrote that teams doing continuous delivery should adopt "a much simpler workflow" such as GitHub flow, and that GitFlow still suits explicitly versioned software that supports several versions in the wild.</p>
<div class="table-scroll"><table><thead><tr><th scope="col"></th><th scope="col">Trunk-based</th><th scope="col">GitHub flow</th><th scope="col">GitFlow</th></tr></thead><tbody>
<tr><td>Long-lived branches</td><td>trunk only (release branches optional, cut just in time)</td><td><code>main</code> only</td><td><code>master</code> + <code>develop</code></td></tr>
<tr><td>Typical branch life</td><td>hours to a day</td><td>a day or a few</td><td>a feature's length</td></tr>
<tr><td>Fits</td><td>continuous delivery, a service with one live version</td><td>the same, with PR review as the gate</td><td>shipped products with several supported versions</td></tr>
<tr><td>Needs</td><td>strong CI, feature flags</td><td>strong CI, quick reviews</td><td>release management discipline</td></tr>
</tbody></table></div>`,
      widget: {
        type: 'decision',
        title: 'Which workflow fits this team?',
        start: 'q1',
        nodes: {
          q1: { q: 'Do you support several released versions at once (customers on v3 and v4, each needing fixes)?', options: [{ label: 'Yes, several versions live in the wild', next: 'q2' }, { label: 'No, there is one live version (a web service)', next: 'q3' }] },
          q2: { q: 'Do releases go out on a schedule with a stabilisation period?', options: [{ label: 'Yes, planned releases', result: 'gitflow' }, { label: 'No, we release from main whenever ready', result: 'tbdrel' }] },
          q3: { q: 'Does every change need a reviewed pull request before it reaches main (regulation, team size)?', options: [{ label: 'Yes', result: 'ghflow' }, { label: 'No, a small team that pairs and has fast CI', result: 'tbd' }] }
        },
        results: {
          gitflow: { title: 'GitFlow (or trunk + release branches)', html: '<p>Release and hotfix branches give each version a place for fixes. Watch the cost: <code>develop</code> drifts from <code>master</code>, and every fix must be merged twice. Many teams get the same benefit from trunk-based development with release branches cut just in time.</p>' },
          tbdrel: { title: 'Trunk-based with release branches', html: '<p>Develop on trunk; cut a release branch just in time for a release, harden it, and delete it some time after that version is no longer needed (trunkbaseddevelopment.com).</p>' },
          ghflow: { title: 'GitHub flow (trunk-based with short PR branches)', html: '<p>One branch per small change, merged within a day or two after review and green CI. Keep PRs small so reviews are fast (lesson 21.1), and protect <code>main</code> with required checks.</p>' },
          tbd: { title: 'Trunk-based development', html: '<p>Commit straight to trunk (or via very short branches), at least daily. Requires a fast, reliable CI build and feature flags for unfinished work.</p>' }
        }
      }
    },
    {
      id: 'integrate',
      title: 'Merge, rebase or squash: what each does to history',
      html: `
<p>When <code>feature</code> is ready but <code>main</code> has moved on, there are three ways to bring it in:</p>
<ul>
<li><strong>Merge</strong> creates a <dfn data-g="merge-commit">merge commit</dfn> with two parents. History shows what really happened, branches and all. <code>--no-ff</code> forces a merge commit even when Git could just move the label forward (a <em>fast-forward</em>), which GitFlow uses to keep a feature's commits grouped.</li>
<li><strong><dfn data-g="rebase">Rebase</dfn></strong> replays each of your commits on top of the new <code>main</code>. Pro Git describes it as "abandoning existing commits and creating new ones that are similar but different". History becomes a straight line, but every rebased commit gets a <strong>new SHA</strong>.</li>
<li><strong><dfn data-g="squash-merge">Squash merge</dfn></strong> (<code>git merge --squash</code>, or your Git host's squash option) applies the branch's total change as <strong>one</strong> new commit with one parent. The individual commits do not reach <code>main</code>.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: one starting point, three results</span>
<p>We built the same repository three times: <code>main</code> = C1–C4, <code>feature</code> branched at C2 with F1 and F2. The SHAs are real (fixed names and dates make them repeatable).</p>
<ul>
<li><strong>Merge:</strong> new commit <code>edbbf1e</code> whose parents are <code>ace7e28</code> (C4) and <code>c778e06</code> (F2). F1 and F2 keep their SHAs.</li>
<li><strong>Rebase:</strong> F1 <code>0f87270</code> → <code>b813338</code>, F2 <code>c778e06</code> → <code>3e1ca2d</code>. <code>main</code> then fast-forwards to a straight line of six commits.</li>
<li><strong>Squash:</strong> one commit <code>eda015a</code> with a single parent, C4. Afterwards <code>git branch -d feature</code> refused: "the branch 'feature' is not fully merged", because Git cannot see F1 and F2 in <code>main</code>'s history.</li>
</ul></div>
<p>Step through the graphs. The last frame shows what happens to a teammate when a shared branch is rewritten, which is the next section.</p>`,
      widget: {
        type: 'stepper',
        title: 'Commit graphs from the real runs (Git 2.45.1)',
        steps: [
          { title: '1. Diverged branches', html: frames[0], caption: '<p>feature branched at C2. Since then main got C3 and C4. Bold rings mark commits created by the step; dashed ones are abandoned.</p>' },
          { title: '2. Merge (--no-ff)', html: frames[1], caption: '<p>M joins both lines. Nothing was rewritten, so anyone who already has F1 and F2 is unaffected. <code>git log --graph</code> shows the branch shape.</p>' },
          { title: '3. Rebase, then fast-forward', html: frames[2], caption: '<p>F1′ and F2′ contain the same changes on top of C4, but they are new commits with new SHAs. The old F1 and F2 still exist locally (the reflog can find them) but no branch points at them.</p>' },
          { title: '4. Squash', html: frames[3], caption: '<p>One commit S on main. Clean history, but the branch\'s commits are lost from main\'s history, and Git no longer recognises the branch as merged.</p>' },
          { title: '5. A teammate\'s view of a rewritten branch', html: frames[4], caption: '<p>Bob had pulled the old F1 and built B1 on it. Alice rebased and force-pushed. Bob\'s <code>git status</code> now says "ahead 2, behind 2": his F1 and B1 versus her C3 and F1′. Two different F1 commits now exist.</p>' }
        ]
      }
    },
    {
      id: 'shared',
      title: 'Rewriting history that others have',
      html: `
<p>Pro Git gives one rule for rebasing: <strong>"Do not rebase commits that exist outside your repository and that people may have based work on."</strong> Its practical version: rebase your local work before you push it, never rebase what you have already pushed for others to use.</p>
<div class="callout"><span class="callout-title">Worked example: Alice, Bob and a force-push</span>
<ol>
<li>Alice pushes <code>feature</code> with F1. Bob clones it and commits B1 on top.</li>
<li>Alice rebases <code>feature</code> onto the new <code>main</code>. A plain <code>git push</code> is refused: <code>! [rejected] feature -&gt; feature (non-fast-forward)</code>. Git is protecting the remote.</li>
<li>Alice uses <code>git push --force</code>. It succeeds and replaces the branch.</li>
<li>Bob fetches: <code>## feature...origin/feature [ahead 2, behind 2]</code>. His B1 is built on a commit that is no longer on the server, and he has to move B1 across by hand (for example with <code>git rebase --onto</code>).</li>
</ol>
<p>Later, Bob force-pushed his own version, and Alice (who had not fetched since) tried <code>git push --force-with-lease</code>. Git refused with <code>! [rejected] feature -&gt; feature (stale info)</code>, because the remote no longer matched what Alice last saw. A plain <code>--force</code> would have deleted Bob's work without a word.</p></div>
<p><dfn data-g="force-with-lease"><code>--force-with-lease</code></dfn> only overwrites the remote branch if it still points where your remote-tracking branch says. The git-push docs add a caveat: tools that run <code>git fetch</code> in the background update that remote-tracking branch, which defeats the check. <code>--force-if-includes</code> adds a further check that you have actually integrated the remote tip.</p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: force-pushing a shared branch</span>
<p>Force-pushing <code>main</code>, a release branch, or any branch a teammate has pulled rewrites their base. Protect shared branches in your Git host (no force-push, required checks), rebase only your own unpublished commits, and if you must rewrite a pushed branch, tell the people using it and use <code>--force-with-lease</code>.</p></aside>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: <code>master</code> vs <code>main</code></span>
<p>Git 2.45.1 with no configuration still names the first branch <code>master</code>, and prints a hint that "this default branch name is subject to change". Hosting services and most teams now use <code>main</code>; set it with <code>git config --global init.defaultBranch main</code>. Older articles (including GitFlow's) say <code>master</code>.</p></aside>`
    },
    {
      id: 'hygiene',
      title: 'Commits and pull requests that are easy to review',
      html: `
<p><strong>One logical change per commit.</strong> Pro Git's example is a weekend spent on five issues committed as one lump. Split it: at least one commit per issue, each with a useful message. <code>git add --patch</code> stages part of a file; <code>git diff --check</code> finds whitespace errors before you commit. Separate commits are easier to review and easier to revert.</p>
<p><strong>Commit messages say what and why.</strong> The Pro Git template: a summary of about 50 characters, a blank line, then a body wrapped at about 72 characters explaining the motivation and how the new behaviour differs from the old. Write the summary in the imperative ("Fix bug", not "Fixed bug"), which matches messages Git itself writes, like "Merge branch …" and "Revert …".</p>
<pre><code class="language-bash">Retry payment capture on 503 from the gateway

The gateway returns 503 during its nightly failover (about 40 s).
We failed the order immediately, so customers saw "payment declined".
Retry up to 3 times with backoff; the capture call is idempotent
because we send the order id as the idempotency key.

Refs: PAY-1234</code></pre>
<p><strong>Small pull requests.</strong> Google's engineering practices list why: small changes are reviewed faster and more thoroughly, are less likely to introduce bugs, waste less work if rejected, are easier to merge and easier to roll back. Their rule of thumb: about <strong>100 lines</strong> is usually reasonable and <strong>1000 lines</strong> is usually too large, though the reviewer, not a number, decides. Ways to split: <em>stacking</em> (submit one change, start the next on top of it), by file groups that need different reviewers, by layer, or as thin vertical slices. Keep refactorings in their own pull request, and keep the tests in the same one as the code they test.</p>
<p><strong>Descriptions.</strong> The first line should stand alone in a history listing and say specifically what the change does. The body explains the problem, why this approach, and any shortcomings. "Fix bug" and "Phase 1" tell the reader nothing. Re-read the description before merging, because the change may have moved during review.</p>
<div class="callout"><span class="callout-title">Worked example: splitting a 1,400-line pull request</span>
<p>A branch renames <code>CustomerRepo</code> everywhere (900 lines), adds a <code>loyaltyTier</code> column with a migration (150 lines), and adds the discount rule that uses it (350 lines with tests). Split it into three stacked pull requests: (1) the pure rename, which reviewers can skim; (2) the migration and entity change; (3) the rule and its tests. Each is reviewable alone, and if the rule has a bug, reverting (3) leaves the rename and the column in place.</p></div>`
    },
    {
      id: 'bisect',
      title: 'Finding the commit that broke it: git bisect',
      html: `
<p>"It worked last month." Somewhere between a good commit and today's bad one, something broke. <dfn data-g="git-bisect"><code>git bisect</code></dfn> does a binary search over that range: it checks out the middle commit, you say good or bad, and it halves the range again. Each answer cuts the candidates roughly in half, so N commits need about log₂ N tests.</p>
<pre><code class="language-bash">git bisect start HEAD v2.3.0          # bad, then good
git bisect run ./check.sh             # exit 0 = good, 125 = skip, 1–127 (except 125) = bad
git bisect reset                      # back to where you started</code></pre>
<div class="callout"><span class="callout-title">Worked example: 64 commits</span>
<p>We made 64 commits where a bug appears in commit 37, marked commit 64 bad and commit 1 good, and ran <code>git bisect run</code> with a one-line test. Git printed "Bisecting: 31 revisions left to test after this (roughly 5 steps)", then 15, 7, 3, 1 and 0. The test ran <strong>6 times</strong> and Git reported commit 37 as the first bad commit. log₂ 64 = 6. Git's own documentation shows 675 revisions taking "roughly 10 steps".</p></div>
<p>Bisect works best when every commit builds and passes its tests, which is one more reason for small, self-contained commits. A commit that cannot be tested can be skipped (exit 125 in a script).</p>`
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, collected',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>Long-lived feature branches</strong> that drift for weeks and end in a painful merge. Merge at least daily, behind a flag if needed.</li>
<li><strong>Rebasing or force-pushing a branch others use.</strong> Use <code>--force-with-lease</code>, and only on branches you own.</li>
<li><strong>2,000-line pull requests</strong> that mix a refactor, a feature and a dependency upgrade. Reviewers skim them, and they are hard to revert.</li>
<li><strong>Messages like "fix", "wip", "changes".</strong> In six months, <code>git log</code> and <code>git blame</code> are the only documentation of why the code is the way it is.</li>
<li><strong>Squashing and then deleting the branch with <code>-D</code> by habit</strong> without checking it was merged. After a squash, Git cannot tell, so check the pull request state first.</li>
<li><strong>Committing secrets.</strong> Rewriting history does not un-leak a key that has been pushed; rotate it (lesson 15.6).</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: reflog, stacked changes and release branches</summary><div>
<p><strong>The reflog is your undo history.</strong> It records every time a branch tip or HEAD moved in <em>your</em> repository, so <code>git reflog</code> finds the pre-rebase F1 and F2 from the worked example, and <code>git branch rescue HEAD@{3}</code> brings them back. Entries expire after 90 days by default (30 days for unreachable ones). It is local, so it cannot recover commits that only ever existed on someone else's machine.</p>
<p><strong>Stacked changes.</strong> Google's "stacking" means sending the first small change for review and starting the next one on top. Each later branch must be rebased when an earlier one changes during review, which is safe because those branches are yours alone.</p>
<p><strong>Release branches in trunk-based development.</strong> trunkbaseddevelopment.com describes cutting a release branch just in time, hardening it, and deleting it some time after the release. The alternative is releasing straight from trunk and fixing forward.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Merge vs rebase: what does your team use and why?" A good answer names the trade-off (true history vs linear history), the rule (rebase only unpublished work) and the team setting (for example, squash-merge PRs so main has one commit per reviewed change).</li>
<li>"A teammate force-pushed over your commits. What now?" Your commits are still in your local reflog and branch: create a branch from them, fetch, rebase your work onto the new remote branch with <code>git rebase --onto</code>, and push. Then protect the branch.</li>
<li>"A regression appeared somewhere in the last 300 commits." <code>git bisect run</code> with an automated check: about 9 test runs (log₂ 300 ≈ 8.2, rounded up).</li></ul></aside>`
    }
  ],
  takeaways: [
    'Trunk-based development keeps branches short (hours to a day) and merges to main at least daily; GitFlow suits products that support several released versions.',
    'Merge keeps history and SHAs; rebase replays commits with new SHAs and a linear history; squash puts the whole branch in one new commit.',
    'Never rebase or force-push commits others may have built on. If you must overwrite, use <code>--force-with-lease</code>.',
    'One logical change per commit; summary about 50 characters in the imperative, body explaining why.',
    'Small pull requests (about 100 lines is comfortable, 1000 is too many) are reviewed faster and are easier to roll back; keep refactors separate.',
    '<code>git bisect</code> is binary search over history: about log₂ N test runs (64 commits → 6).'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'You rebase a two-commit feature branch onto an updated <code>main</code>. What happens to the two commits?',
      choices: ['They keep their SHAs and move to the new base', 'Git creates two new commits with the same changes and new SHAs', 'Git creates one merge commit', 'They are squashed into one commit'], answer: 1,
      explain: '<p>A commit\'s SHA depends on its parent, so replaying it on a new base creates a new commit. In our run F1 went from <code>0f87270</code> to <code>b813338</code>.</p>' },
    { id: 'q2', type: 'tf', prompt: 'A merge commit created by <code>git merge --no-ff feature</code> has two parents.', answer: true,
      explain: '<p>True: the previous tip of main and the tip of feature. Our merge commit <code>edbbf1e</code> had parents <code>ace7e28</code> and <code>c778e06</code>.</p>' },
    { id: 'q3', type: 'fill', prompt: 'At most how many test runs does <code>git bisect</code> need to find the first bad commit among 64 commits (first known good, last known bad)?',
      answer: '6', accept: ['six'],
      explain: '<p>Binary search halves the range each time: log₂ 64 = 6. Our real run printed 31, 15, 7, 3, 1, 0 revisions left and ran the test 6 times.</p>' },
    { id: 'q4', type: 'scenario', stem: '<p>You pulled <code>feature</code> yesterday and committed on top of it. Today <code>git status</code> says your branch and <code>origin/feature</code> "have diverged" (ahead 2, behind 2), and you see two commits with the same message "F1".</p>',
      prompt: 'What most likely happened?',
      choices: ['A teammate rebased the branch and force-pushed it', 'Someone merged main into the branch', 'Your Git client corrupted the repository', 'The branch was squash-merged into main'], answer: 0,
      explain: '<p>Two commits with the same message but different SHAs is the signature of a rewrite. A merge would only add commits ("behind"), never replace ones you have.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'What does <code>git push --force-with-lease</code> add over <code>--force</code>?',
      choices: ['It refuses to overwrite the remote branch if it moved since your last fetch', 'It merges the remote changes automatically', 'It asks the other developer for permission', 'It keeps a backup copy of the remote branch on the server'], answer: 0,
      explain: '<p>It only overwrites if the remote ref still matches your remote-tracking branch. In our run Alice\'s stale lease was rejected with "(stale info)". Background fetches can defeat it, which is what <code>--force-if-includes</code> helps with.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'Which workflow did GitFlow\'s own author recommend in 2020 for a team doing continuous delivery of a web service?',
      choices: ['A much simpler workflow such as GitHub flow', 'GitFlow with more release branches', 'One long-lived branch per developer', 'Merging only at the end of each quarter'], answer: 0,
      explain: '<p>His 2020 note says such teams should adopt "a much simpler workflow" like GitHub flow; GitFlow fits explicitly versioned software with several versions in the wild.</p>' },
    { id: 'q7', type: 'tf', prompt: 'Pro Git recommends writing commit summaries in the past tense, for example "Fixed bug".', answer: false,
      explain: '<p>False. It recommends the imperative ("Fix bug"), matching the messages Git generates for merges and reverts, with a summary of about 50 characters.</p>' },
    { id: 'q8', type: 'scenario', stem: '<p>A pull request has 1,400 changed lines: a package rename, a new database column and the business rule that uses it. Reviews keep stalling.</p>',
      prompt: 'What should the author do?',
      choices: ['Split it into stacked PRs: rename, then column, then rule with its tests', 'Ask reviewers to approve faster', 'Squash it into one commit so it looks smaller', 'Move the tests into a separate later PR to cut the size'], answer: 0,
      explain: '<p>Google\'s guide: one self-contained change per CL, refactorings separate, tests with the code they test. Stacking keeps each piece reviewable and revertible. Squashing changes the commit count, not the review size.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'After <code>git merge --squash feature</code> and a commit, you run <code>git branch -d feature</code>. What happens?',
      choices: ['Git refuses: the branch is "not fully merged"', 'The branch is deleted silently', 'Git creates a merge commit first', 'The squash commit is removed'], answer: 0,
      explain: '<p>The squash commit has only one parent, so the branch\'s commits are not in main\'s history and Git cannot tell the work was merged. We saw exactly this message.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Trunk-based development, per DORA?', back: 'Three or fewer active branches, merge to trunk at least daily, no code freezes or stabilisation phases.' },
    { id: 'f2', front: 'GitFlow branches?', back: 'master (releases), develop (next release), plus feature, release and hotfix branches; merges with --no-ff.' },
    { id: 'f3', front: 'Merge vs rebase vs squash: history?', back: 'Merge: merge commit with two parents, SHAs kept. Rebase: commits replayed with new SHAs, linear. Squash: one new commit, one parent.' },
    { id: 'f4', front: 'Pro Git\'s rebase rule?', back: 'Do not rebase commits that exist outside your repository and that people may have based work on.' },
    { id: 'f5', front: '<code>--force-with-lease</code>?', back: 'Force-push only if the remote ref still matches your remote-tracking branch; otherwise rejected as stale. Background fetches can defeat it.' },
    { id: 'f6', front: 'Commit message shape?', back: 'Imperative summary of about 50 characters, blank line, body wrapped at about 72 explaining motivation and the change in behaviour.' },
    { id: 'f7', front: 'How small is a small PR (Google eng-practices)?', back: 'About 100 lines is usually reasonable; 1000 is usually too large. One self-contained change; refactors separate; tests included.' },
    { id: 'f8', front: '<code>git bisect run</code> exit codes?', back: '0 = good, 125 = skip, 1–127 except 125 = bad; anything else aborts.' },
    { id: 'f9', front: 'How many bisect steps for N commits?', back: 'About log₂ N: 64 → 6, 1000 → about 10.' },
    { id: 'f10', front: 'Where are commits "lost" by a rebase?', back: 'Still in your local reflog (default 90 days, 30 for unreachable entries). Recover with <code>git branch name HEAD@{n}</code>.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Predict the graph.</strong> <code>main</code> = C1–C2–C3. <code>feature</code> branched at C1 with F1, F2, F3. For each of merge (<code>--no-ff</code>), rebase-then-fast-forward, and squash: how many new commits are created, how many parents does main\'s tip have, and which old SHAs survive on main?</p>',
      hint: '<p>Rebase recreates every replayed commit. A squash creates exactly one commit.</p>',
      solution: '<p><strong>Merge:</strong> 1 new commit (M), 2 parents (C3 and F3); F1–F3 keep their SHAs and are reachable from main. <strong>Rebase + fast-forward:</strong> 3 new commits (F1′–F3′), tip has 1 parent; the old F SHAs are not on main. <strong>Squash:</strong> 1 new commit with 1 parent (C3); no F commit is on main, and <code>git branch -d feature</code> will say it is not fully merged. This matches the three-way run in the lesson, scaled to three feature commits.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Rewrite these commit messages.</strong> (a) "fixed stuff"; (b) "WIP"; (c) "Updated OrderService.java, OrderServiceTest.java and application.yml". Write a summary line and one or two body sentences for each, inventing a plausible reason.</p>',
      solution: '<p>Example answers. (a) "Reject orders with a negative quantity" / "The API accepted −1 and created a refund. Validate quantity ≥ 1 at the controller and return 400." (b) Do not merge WIP commits: squash or reword them before the PR, e.g. "Add CSV export for monthly statements". (c) "Raise order lookup timeout to 2 s for the EU region" / "p99 latency of the EU inventory service is 1.4 s since the migration; the 1 s timeout caused 3% failed checkouts." File names add nothing: the diff already shows them; the message should say why.</p>' },
    { id: 'e3',
      prompt: '<p><strong>Plan a bisect.</strong> A test started failing somewhere in the last 500 commits. About how many test runs will <code>git bisect run</code> need, and what should your script do with commits that do not compile?</p>',
      solution: '<p>log₂ 500 ≈ 9.0, so about 9 runs (Git\'s docs show 675 revisions taking roughly 10 steps). The script should build first and <code>exit 125</code> if the build fails, so bisect skips that commit instead of marking it bad: for example <code>sh -c "mvn -q compile || exit 125; mvn -q test -Dtest=PriceTest"</code>.</p>' }
  ],
  sources: [
    { kind: 'web', title: 'Pro Git, 3.6 Git Branching: Rebasing', publisher: 'git-scm.com', url: 'https://git-scm.com/book/en/v2/Git-Branching-Rebasing', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Pro Git, 5.2 Distributed Git: Contributing to a Project (commit guidelines)', publisher: 'git-scm.com', url: 'https://git-scm.com/book/en/v2/Distributed-Git-Contributing-to-a-Project', retrieved: '2026-12-08' },
    { kind: 'web', title: 'git-bisect documentation', publisher: 'git-scm.com', url: 'https://git-scm.com/docs/git-bisect', retrieved: '2026-12-08' },
    { kind: 'web', title: 'git-push documentation (--force-with-lease, --force-if-includes)', publisher: 'git-scm.com', url: 'https://git-scm.com/docs/git-push', retrieved: '2026-12-08' },
    { kind: 'web', title: 'git-reflog documentation', publisher: 'git-scm.com', url: 'https://git-scm.com/docs/git-reflog', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Trunk Based Development', publisher: 'Paul Hammant, trunkbaseddevelopment.com', url: 'https://trunkbaseddevelopment.com/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Capabilities: Trunk-based development', publisher: 'DORA', url: 'https://dora.dev/capabilities/trunk-based-development/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'A successful Git branching model (with the 2020 note of reflection)', publisher: 'Vincent Driessen, nvie.com', url: 'https://nvie.com/posts/a-successful-git-branching-model/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'GitHub flow', publisher: 'GitHub Docs', url: 'https://docs.github.com/en/get-started/using-github/github-flow', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Small CLs', publisher: 'Google Engineering Practices', url: 'https://google.github.io/eng-practices/review/developer/small-cls.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Writing good CL descriptions', publisher: 'Google Engineering Practices', url: 'https://google.github.io/eng-practices/review/developer/cl-descriptions.html', retrieved: '2026-12-08' },
    { kind: 'note', title: 'Verified by running', note: 'Git 2.45.1 (Windows), 2026-12-08: merge/rebase/squash graphs and SHAs, the squash "not fully merged" message, the non-fast-forward rejection, the force-push divergence (ahead 2, behind 2), the --force-with-lease "stale info" rejection, the default branch name hint, and git bisect run over 64 commits (6 runs, commit 37). The lesson itself contains no Java; the run date matches the rest of module 9 (Temurin 25.0.5.1 was used for the other lessons).' }
  ]
});
})();
