/* Lesson 9.3 — Containers for Java: images & layers, JVM container awareness, jlink/jdeps, layered jars, non-root.
   Facts: docs.docker.com (build cache, optimize cache, multi-stage builds, best practices), docs.podman.io (podman run),
   Oracle java/jlink/jdeps man pages and GC ergonomics (JDK 25), Spring Boot 4.2.0 reference (efficient images,
   Dockerfiles, Buildpacks, Maven plugin build-image), OpenJDK source tree on GitHub (when container support and
   cgroup v2 support landed). Retrieved 2026-12-08.
   Every number below came from runs on 2026-12-08: Podman 5.7.1 (WSL machine, Fedora 43, cgroup v2) with the
   eclipse-temurin:25-jdk-alpine image (Temurin 25.0.5.1), and Temurin 25.0.5.1 on Windows.
   Programs in scratchpad verify/g9/9.3 (Hog.java, jlinkdemo/, bootlayers/). */
(function () {
  /* Image layer stack. layers: [label, size, state] with state 'new' | 'cached' | 'base'. */
  function stack(k, title, layers, note) {
    var h = 34, top = 20, s = '<svg viewBox="0 0 560 ' + (top + layers.length * (h + 6) + 40) + '" width="560" role="img" aria-labelledby="g93t' + k + '"><title id="g93t' + k + '">' + title + '</title>';
    layers.forEach(function (l, i) {
      var y = top + i * (h + 6), st = l[2];
      s += '<rect x="20" y="' + y + '" width="400" height="' + h + '" rx="4" fill="none" stroke="currentColor" stroke-width="' + (st === 'new' ? 3.5 : 1.5) + '"' + (st === 'base' ? ' stroke-dasharray="6 4"' : '') + '/>' +
        '<text x="32" y="' + (y + 22) + '" font-size="12">' + l[0] + '</text>' +
        '<text x="410" y="' + (y + 22) + '" text-anchor="end" font-size="12" font-family="monospace">' + l[1] + '</text>' +
        '<text x="432" y="' + (y + 22) + '" font-size="12" font-weight="700">' + (st === 'new' ? 'REBUILT' : st === 'cached' ? 'cache hit' : 'base') + '</text>';
    });
    s += '<text x="20" y="' + (top + layers.length * (h + 6) + 22) + '" font-size="12">' + note + '</text>';
    return s + '</svg>';
  }

LP.registerLesson({
  id: '9.3',
  title: 'Containers for Java: images, layers, memory limits and small runtimes',
  objectives: [
    'Explain image layers and the build cache, and order a Dockerfile so a code change rebuilds only a small layer.',
    'Predict the heap size the JVM picks inside a container, and size heap vs non-heap memory under a limit.',
    'Tell an <code>OutOfMemoryError</code> from an OOM kill (exit 137), and explain why <code>-Xmx</code> equal to the limit causes the second.',
    'Build a small runtime image with <code>jdeps</code> and <code>jlink</code>, or use Spring Boot layers and Buildpacks.',
    'Run the application as a non-root user, and keep removed JVM flags out of start scripts.'
  ],
  sections: [
    {
      id: 'why',
      title: 'An image is a stack of read-only layers',
      html: `
<p>A <dfn data-g="container-image">container image</dfn> is a packaged filesystem plus start-up settings: the OS files, a Java runtime, your jar, and the command to run. A container is a running process started from that image, fenced off by the Linux kernel. The fence includes <dfn data-g="cgroup">cgroups</dfn>, which cap how much memory and CPU the process may use.</p>
<p>Think of an image as a stack of transparent sheets. Each instruction in a Dockerfile (<code>COPY</code>, <code>RUN</code>, …) adds one sheet, an <dfn data-g="image-layer">image layer</dfn>, that records only what changed. Registries store and send layers separately, so two images that share a base layer only download it once.</p>
<p>The <strong>build cache</strong> reuses a layer when its instruction and inputs are unchanged. The Docker docs state the rule that matters: "Once a layer changes, then all downstream layers need to be rebuilt as well." So put things that rarely change (the base image, the Java runtime, dependencies) first, and things that change on every commit (your classes) last.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Two different questions decide a Java container's health: <strong>what is in the image</strong> (size, layers, user, attack surface) and <strong>how the JVM behaves inside the limits</strong> (heap, CPU count, garbage collector). This lesson covers both. Kubernetes, which sets those limits in production, is lesson 9.4.</p></aside>`
    },
    {
      id: 'layers',
      title: 'Multi-stage builds and cache-friendly ordering',
      html: `
<p>A <dfn data-g="multi-stage-build">multi-stage build</dfn> uses several <code>FROM</code> lines in one Dockerfile. Early stages hold the JDK and build tools; the final stage copies in only what is needed to run (<code>COPY --from=build …</code>). The compilers and caches never reach production.</p>
<div class="callout"><span class="callout-title">Worked example: a 67 MB image instead of 311 MB</span>
<p>Our demo app uses an <code>HttpClient</code> and <code>java.util.logging</code>. The Dockerfile below compiles it, asks <code>jdeps</code> which JDK modules it needs, links a runtime with only those modules, and copies that runtime onto plain Alpine:</p>
<pre><code class="language-bash"># Stage 1: compile, find the modules, link a small runtime
FROM docker.io/library/eclipse-temurin:25-jdk-alpine AS build
WORKDIR /src
COPY src/ src/
RUN javac -d classes $(find src -name '*.java') &amp;&amp; jar --create --file app.jar --main-class demo.Main -C classes .
RUN jdeps --print-module-deps --ignore-missing-deps app.jar &gt; modules.txt   # → java.base,java.logging,java.net.http
RUN jlink --add-modules $(cat modules.txt) --strip-debug --no-header-files --no-man-pages --output /runtime

# Stage 2: only the runtime and the jar, as a non-root user
FROM docker.io/library/alpine:3.22
COPY --from=build /runtime /opt/java
RUN addgroup -S -g 10001 app &amp;&amp; adduser -S -u 10001 -G app app
USER 10001
COPY --from=build /src/app.jar /app/app.jar
ENTRYPOINT ["/opt/java/bin/java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]</code></pre>
<p>Results from <code>podman build</code> and <code>podman images</code>: the linked runtime is 56.1 MB (the full JDK in the base image is 250 MB), the final image is <strong>67.3 MB</strong> against 311 MB for <code>eclipse-temurin:25-jdk-alpine</code>, and <code>id</code> inside it prints <code>uid=10001(app)</code>.</p>
<p><strong>Then we changed one line of Java and rebuilt.</strong> In stage 1, <code>COPY src/</code> changed, so <code>javac</code>, <code>jdeps</code> and <code>jlink</code> all ran again: wasted work. In the final image the 58.7 MB runtime layer was still a cache hit (the linked output was byte-identical), and only the 3.6 kB jar layer was new. Moving <code>jlink</code> into its own stage, before any <code>COPY</code> of source, made it a cache hit too.</p></div>
<p>The same ordering rule applies to Maven or Gradle builds: copy the build files (<code>pom.xml</code>, wrapper) and download dependencies <em>before</em> copying <code>src/</code>, as Docker's guide does with <code>package.json</code>. A <code>.dockerignore</code> file keeps <code>target/</code>, <code>.git</code> and IDE files out of the build context. Docker's best-practice guide also recommends pinning the base image (a digest is the strictest form) and rebuilding regularly with <code>--pull</code> to pick up security fixes.</p>`,
      widget: {
        type: 'stepper',
        title: 'What a one-line code change rebuilds (real podman builds)',
        steps: [
          { title: '1. First build', html: stack(0, 'First build: every layer is created', [['alpine:3.22 base', '8.6 MB', 'base'], ['COPY --from=build /runtime', '58.7 MB', 'new'], ['RUN addgroup / adduser', '10.8 kB', 'new'], ['COPY app.jar', '3.6 kB', 'new']], 'final image 67.3 MB'), caption: '<p>Everything is new on the first build. Sizes are from <code>podman history</code>.</p>' },
          { title: '2. Code change, jlink after COPY src', html: stack(1, 'Rebuild after a code change, original Dockerfile', [['alpine:3.22 base', '8.6 MB', 'base'], ['COPY --from=build /runtime', '58.7 MB', 'cached'], ['RUN addgroup / adduser', '10.8 kB', 'cached'], ['COPY app.jar', '3.6 kB', 'new']], 'but in stage 1, javac, jdeps and jlink all re-ran'), caption: '<p>The final image only changes its last layer, so a deploy pulls about 4 kB. The build itself was still slow, because stage 1 copies the source before running jlink, and that invalidated every later step in the stage.</p>' },
          { title: '3. Code change, jlink in its own stage', html: stack(2, 'Rebuild after a code change, reordered Dockerfile', [['alpine:3.22 base', '8.6 MB', 'base'], ['COPY --from=runtime /runtime', '58.7 MB', 'cached'], ['RUN addgroup / adduser', '10.8 kB', 'cached'], ['COPY app.jar', '3.6 kB', 'new']], 'stage "runtime" (jlink) was a cache hit; only javac re-ran'), caption: '<p>The runtime does not depend on our source, so building it in a separate stage with a fixed module list let podman reuse it: "Using cache" on the jlink step.</p>' },
          { title: '4. Spring Boot: dependencies vs your code', html: stack(3, 'Spring Boot layers extracted from a real 9.2 MB jar', [['eclipse-temurin:25-jre base', '', 'base'], ['dependencies (20 jars)', '8.7 MB', 'cached'], ['spring-boot-loader', '0', 'cached'], ['snapshot-dependencies', '0', 'cached'], ['application', '4 kB', 'new']], 'only the application layer changes on a normal commit'), caption: '<p>A fat jar in one <code>COPY</code> is one 9.2 MB layer that changes on every commit. Extracted with <code>java -Djarmode=tools -jar app.jar extract --layers</code>, a code change touches only the 4 kB application layer. (Empty layers are empty here because our demo has no snapshot dependencies; the loader is not extracted without <code>--launcher</code>.)</p>' }
        ]
      }
    },
    {
      id: 'memory',
      title: 'The JVM inside a memory limit',
      html: `
<p>On Linux the JVM is <dfn data-g="container-awareness">container-aware</dfn>: it reads the cgroup limits and treats them as the machine size. The option <code>-XX:+UseContainerSupport</code> is on by default. <code>java -XshowSettings:system -version</code> shows what it sees; in a <code>podman run -m 2g</code> container JDK 25 printed <code>Provider: cgroupv2</code> and <code>Memory Limit: 2.00G</code>.</p>
<p>With no heap flags, the maximum heap is <strong>25%</strong> of that memory (<code>MaxRAMPercentage</code> defaults to 25). Small containers are treated differently, and the choice of garbage collector depends on the size too: the JVM picks G1 only on a "server-class" machine, which the GC tuning guide defines as at least 2 CPUs and at least 1792 MB of memory. We measured the result with <code>-XX:+PrintFlagsFinal</code>:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Container</th><th scope="col">JVM options</th><th scope="col">Max heap</th><th scope="col">GC chosen</th></tr></thead><tbody>
<tr><td>2 GiB, 6 CPUs</td><td>none</td><td>512 MiB (25%)</td><td>G1</td></tr>
<tr><td>2 GiB, 6 CPUs</td><td><code>-XX:MaxRAMPercentage=75</code></td><td>1.5 GiB</td><td>G1</td></tr>
<tr><td>1 GiB, 6 CPUs</td><td>none</td><td>256 MiB (25%)</td><td><strong>Serial</strong> (below 1792 MB)</td></tr>
<tr><td>256 MiB</td><td>none</td><td>126 MiB (about 50%)</td><td>Serial</td></tr>
<tr><td>2 GiB, <code>--cpus=1</code></td><td>none</td><td>512 MiB</td><td><strong>Serial</strong> (1 CPU)</td></tr>
<tr><td>2 GiB</td><td><code>-XX:-UseContainerSupport</code></td><td>1.94 GiB (25% of the 7.8 GB host)</td><td>G1</td></tr>
</tbody></table></div>
<p>The 256 MiB row shows the small-heap rule: for very small memory the JVM uses <code>MinRAMPercentage</code> (default 50%) instead. The last row shows what an older or misconfigured JVM does: it sizes itself from the host, not from your limit.</p>
<p><strong>The heap is not the whole process.</strong> A Java process also uses memory for <dfn data-g="metaspace">metaspace</dfn> (class metadata, unlimited by default), the <dfn data-g="code-cache">code cache</dfn> (up to 240 MB by default with tiered compilation), thread stacks (1024 KB per thread by default on Linux x64), <dfn data-g="direct-memory">direct buffers</dfn>, GC data structures and the JVM's own native allocations (lesson 5.1 covers these areas). The container limit applies to all of it together.</p>
<div class="callout"><span class="callout-title">Worked example: OutOfMemoryError vs OOM kill</span>
<p>A test program allocates 96 MiB of direct buffers, then fills the heap 16 MiB at a time. We ran it in a 512 MiB container (swap disabled) twice:</p>
<ul>
<li><code>-XX:MaxRAMPercentage=75</code> (heap 384 MiB): after "heap held 320 MiB" it threw <code>java.lang.OutOfMemoryError: Java heap space</code>, exit code 1. The JVM stayed inside the limit and failed in a way you can log, catch and dump.</li>
<li><code>-Xmx512m</code> (heap = limit): after "heap held 384 MiB" the process simply vanished: <strong>exit code 137</strong>, <code>OOMKilled=true</code>, no Java exception, no stack trace. Heap plus direct buffers plus JVM overhead passed 512 MiB, and the kernel killed it.</li>
</ul>
<p>Exit code 137 is 128 + 9: the process received SIGKILL. That is the signature of the kernel's <dfn data-g="oom-kill">OOM killer</dfn>, and it is why setting <code>-Xmx</code> equal to the container limit is a classic mistake.</p></div>
<p>Use the calculator to budget a container. The non-heap numbers are estimates you should replace with measurements (Native Memory Tracking, lesson 5.7).</p>`,
      widget: {
        type: 'calc',
        title: 'Container memory budget',
        intro: '<p>Heap from a percentage or a fixed <code>-Xmx</code>, plus your estimates for everything else. Thread stacks are counted at their full size, which is a worst case: stack pages are only used as they are touched.</p>',
        inputs: [
          { id: 'limit', label: 'Container memory limit', value: 2048, min: 64, max: 262144, step: 64, unit: 'MiB' },
          { id: 'mode', label: 'Heap setting', type: 'select', value: 'pct', options: [['pct', '-XX:MaxRAMPercentage'], ['xmx', '-Xmx (fixed)']] },
          { id: 'pct', label: 'MaxRAMPercentage', value: 75, min: 1, max: 100, step: 1, unit: '%' },
          { id: 'xmx', label: '-Xmx (used when "fixed" is selected)', value: 2048, min: 16, max: 262144, step: 16, unit: 'MiB' },
          { id: 'threads', label: 'Threads (platform)', value: 200, min: 1, max: 20000, step: 1 },
          { id: 'xss', label: 'Stack size per thread (-Xss)', value: 1024, min: 128, max: 16384, step: 64, unit: 'KiB' },
          { id: 'meta', label: 'Metaspace (estimate)', value: 128, min: 0, max: 8192, step: 8, unit: 'MiB' },
          { id: 'code', label: 'Code cache (estimate)', value: 64, min: 0, max: 2048, step: 8, unit: 'MiB' },
          { id: 'direct', label: 'Direct buffers (estimate)', value: 64, min: 0, max: 65536, step: 8, unit: 'MiB' },
          { id: 'other', label: 'GC structures and other native (estimate)', value: 64, min: 0, max: 8192, step: 8, unit: 'MiB' }
        ],
        compute: function (v) {
          var heap = v.mode === 'xmx' ? v.xmx : Math.floor(v.limit * v.pct / 100);
          var stacks = Math.round(v.threads * v.xss / 1024);
          var nonHeap = stacks + v.meta + v.code + v.direct + v.other;
          var total = heap + nonHeap, spare = v.limit - total;
          var res = { rows: [
            { label: 'Max heap', value: heap, unit: 'MiB' },
            { label: 'Thread stacks (worst case)', value: stacks, unit: 'MiB' },
            { label: 'Other non-heap', value: v.meta + v.code + v.direct + v.other, unit: 'MiB' },
            { label: 'Worst-case total', value: total, unit: 'MiB', emph: true },
            { label: spare >= 0 ? 'Headroom under the limit' : 'Over the limit by', value: Math.abs(spare), unit: 'MiB', emph: true }
          ] };
          res.explain = '<p>The heap is ' + Math.round(100 * heap / v.limit) + '% of the limit; non-heap needs ' + nonHeap + ' MiB. ' +
            (spare >= 0 ? 'If the estimates hold, a full heap still fits. Keep some headroom: the estimates are rarely exact.' : 'If the heap fills up and the other areas reach these sizes, the kernel kills the process (exit 137) before Java can throw OutOfMemoryError.') + '</p>';
          if (spare < 0) res.warn = 'OOM-kill risk: worst case exceeds the container limit. Lower the heap percentage or raise the limit.';
          else if (spare < v.limit * 0.05) res.warn = 'Less than 5% headroom: a small estimate error becomes an OOM kill.';
          return res;
        }
      }
    },
    {
      id: 'cpu',
      title: 'CPU limits change more than speed',
      html: `
<p>The JVM also reads the CPU quota, and the number it gets drives sizing decisions: GC threads, JIT compiler threads, the common <code>ForkJoinPool</code>, and any pool you size from <code>Runtime.availableProcessors()</code> (lesson 6.7). Our runs on a 6-CPU machine with JDK 25:</p>
<ul>
<li><code>--cpus=2</code> → 2 CPUs, G1 with 2 parallel GC threads and 2 compiler threads.</li>
<li><code>--cpus=1.5</code> → effective CPU count 2 (the quota is rounded up).</li>
<li><code>--cpus=1</code> or <code>--cpus=0.5</code> → 1 CPU, and the JVM chose the <strong>Serial</strong> collector.</li>
<li><code>--cpu-shares=512</code> (a relative weight, not a cap) → still 6 CPUs. Weights do not change the count the JVM sees.</li>
</ul>
<p>If the detected number is wrong for your workload, <code>-XX:ActiveProcessorCount=n</code> overrides it. A hard CPU limit is enforced by <em>throttling</em>, so a JVM that starts many threads at once (JIT compilation and GC during start-up) can run slower than the average CPU use suggests. <span class="uncertain">Some teams therefore set CPU requests but no CPU limits for JVM services; this is debated and we did not find a primary source that settles it.</span> Measure start-up time and throttling metrics before deciding (lesson 9.4 covers requests and limits).</p>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: JVMs that ignored containers</span>
<p>Container detection (the <code>osContainer_linux</code> code and <code>UseContainerSupport</code>) is in the JDK 10 source tree and not in JDK 9's. Support for <strong>cgroup v2</strong>, which current Linux distributions and our Podman machine use, is in the JDK 15 source tree and not in JDK 14's; vendor notes say it was backported to 11.0.16 and 8u372. An older JDK on a cgroup v2 host does not see the limit at all and sizes itself from the host, like the <code>-UseContainerSupport</code> row in the table. <span class="uncertain">JDK 8 received container support in 8u191 (seen only in search snippets).</span> The notes' flag list (Java pp. 51–52) predates all of this and never mentions <code>MaxRAMPercentage</code>.</p></aside>`
    },
    {
      id: 'small-images',
      title: 'Building the image: jlink, Spring Boot layers or Buildpacks',
      html: `
<p><strong><dfn data-g="jlink">jlink</dfn> + jdeps.</strong> <code>jdeps --print-module-deps</code> lists the JDK modules your code uses, in a form <code>jlink --add-modules</code> accepts. <code>jlink</code> then assembles a runtime with just those modules. Our example needed 3 modules (<code>java.base</code>, <code>java.logging</code>, <code>java.net.http</code>) out of the 69 in the full JDK. Two catches: reflection and service loading can need modules <code>jdeps</code> cannot see (for example a JDBC driver needing <code>java.sql</code>), so test the image; and the runtime is built for the platform it was linked on, which is why we ran <code>jlink</code> inside a Linux build stage. The Temurin 25 image has no <code>jmods</code> directory, and <code>jlink</code> still worked by linking from the installed runtime.</p>
<p><strong>Spring Boot <dfn data-g="layered-jar">layered jars</dfn>.</strong> A Boot jar carries a <code>layers.idx</code> file with four layers, in the order they should go into the image: <code>dependencies</code>, <code>spring-boot-loader</code>, <code>snapshot-dependencies</code>, <code>application</code>. Boot 4.2's documented Dockerfile extracts them in a builder stage and copies each with its own <code>COPY</code>:</p>
<pre><code class="language-bash">RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted
# runtime stage
COPY --from=builder /builder/extracted/dependencies/ ./
COPY --from=builder /builder/extracted/spring-boot-loader/ ./
COPY --from=builder /builder/extracted/snapshot-dependencies/ ./
COPY --from=builder /builder/extracted/application/ ./
ENTRYPOINT ["java", "-jar", "application.jar"]</code></pre>
<p>We built a minimal Boot 4.2.0 app: <code>list-layers</code> printed the four layer names, extraction gave 8.7 MB of dependencies and a 4 kB application layer, and the extracted app started normally.</p>
<p><strong><dfn data-g="buildpacks">Cloud Native Buildpacks</dfn>.</strong> <code>mvn spring-boot:build-image</code> (Gradle: <code>bootBuildImage</code>) builds an OCI image with no Dockerfile, using a Docker-compatible daemon (Podman works with the documented socket settings). The Boot docs state that these images "build and run as non-root users", and the default run image does not even include a shell. Choose Buildpacks when you want a maintained, opinionated image; choose your own Dockerfile when you need full control. (We did not run <code>build-image</code>; it needs to pull large builder images.)</p>`
    },
    {
      id: 'nonroot',
      title: 'Run as non-root, and let the JVM receive signals',
      html: `
<p>The official <code>eclipse-temurin:25-jdk-alpine</code> image runs as <strong>root</strong>: <code>id</code> printed <code>uid=0(root)</code>. If an attacker gets code execution in your app, root in the container makes escaping or damaging mounted volumes easier. Docker's best-practice guide says to switch to a non-root user with <code>USER</code>, and to give it an explicit UID/GID so the ID does not change between builds. In Kubernetes, <code>securityContext.runAsNonRoot</code> refuses to start a container that would run as root; the "Restricted" Pod Security Standard requires it (lesson 15.6).</p>
<p>The JVM must also be the container's main process (PID 1) so it receives <code>SIGTERM</code> on shutdown and can run graceful shutdown (lesson 9.4). Use the JSON (exec) form <code>ENTRYPOINT ["java", …]</code>. In a wrapper script, start Java with <code>exec java …</code>; the Docker guide gives this reason: the application then "becomes the container's PID 1" and can receive Unix signals.</p>`
    },
    {
      id: 'notes-bug',
      title: 'Spot the bug: a Dockerfile built from the notes’ flag list',
      html: `
<p>The notes list "commonly used" startup switches (Java pp. 51–52). Here they are, placed in the kind of Dockerfile that is still common. The Dockerfile itself is our own illustration; the flags are the notes'. How many ways can this fail?</p>`,
      widget: {
        type: 'codecompare',
        title: 'Dockerfile with the notes’ JVM switches (Java pp. 51–52)',
        intro: '<p>The container runs with a 2 GiB memory limit. Check the flags against JDK 25, the layer order, the user and how the process starts.</p>',
        lang: 'bash',
        buggy:
'FROM eclipse-temurin:25-jdk\n' +
'COPY . /app\n' +
'WORKDIR /app\n' +
'RUN ./mvnw -q package -DskipTests\n' +
'ENV JAVA_OPTS="-Xms2g -Xmx2g -XX:MaxPermSize=256m \\\n' +
'    -XX:+UseConcMarkSweepGC -XX:+PrintGCDetails -XX:+PrintGCDateStamps"\n' +
'ENTRYPOINT java $JAVA_OPTS -jar target/app.jar\n',
        bugs: [
          { lines: [5, 6], text: '<strong>The JVM does not start.</strong> On JDK 25, <code>-XX:MaxPermSize</code>, <code>-XX:+UseConcMarkSweepGC</code> and <code>-XX:+PrintGCDateStamps</code> each print "Unrecognized VM option" and "Could not create the Java Virtual Machine" (exit code 1). PermGen was removed in JDK 8 and CMS in JDK 14. <code>-XX:+PrintGCDetails</code> still starts, with a deprecation warning that it maps to <code>-Xlog:gc*</code>.' },
          { lines: [5], text: '<strong>Heap equal to the container limit.</strong> <code>-Xmx2g</code> in a 2 GiB container leaves nothing for metaspace, threads, code cache and direct buffers. In our 512 MiB test the same mistake ended in exit code 137 with no Java error. Use <code>-XX:MaxRAMPercentage</code> and leave headroom.' },
          { lines: [2, 4], text: '<strong>Cache-busting order and a fat image.</strong> <code>COPY . /app</code> before the build means any change, even to a README, re-runs the whole Maven build, including dependency downloads. The final image also ships the JDK, Maven\'s local repository and the source code.' },
          { lines: [1, 7], text: '<strong>Root user and shell-form entrypoint.</strong> The base image runs as root, and no <code>USER</code> is set. The shell form runs <code>/bin/sh -c "java …"</code>, so the shell is PID 1 and <code>SIGTERM</code> may never reach Java, which then misses graceful shutdown and is killed after the grace period.' }
        ],
        fixed:
'# build stage: dependencies first, source last\n' +
'FROM eclipse-temurin:25-jdk-alpine AS build\n' +
'WORKDIR /src\n' +
'COPY mvnw pom.xml ./\n' +
'COPY .mvn/ .mvn/\n' +
'RUN ./mvnw -q dependency:go-offline\n' +
'COPY src/ src/\n' +
'RUN ./mvnw -q package -DskipTests \\\n' +
' && java -Djarmode=tools -jar target/app.jar extract --layers --destination extracted\n' +
'\n' +
'# runtime stage: JRE only, non-root, layered\n' +
'FROM eclipse-temurin:25-jre-alpine\n' +
'RUN addgroup -S -g 10001 app && adduser -S -u 10001 -G app app\n' +
'WORKDIR /app\n' +
'COPY --from=build /src/extracted/dependencies/ ./\n' +
'COPY --from=build /src/extracted/spring-boot-loader/ ./\n' +
'COPY --from=build /src/extracted/snapshot-dependencies/ ./\n' +
'COPY --from=build /src/extracted/application/ ./\n' +
'USER 10001\n' +
'ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-Xlog:gc*:stdout", "-jar", "app.jar"]\n',
        fixedNote: '<p>The removed-flag failures were checked on Temurin 25.0.5.1; <code>-Xlog:gc*:stdout</code> was checked in the Temurin 25 Alpine image, and the <code>25-jre-alpine</code> tag was confirmed to exist. <code>dependency:go-offline</code> downloads most, not always all, plugin dependencies, so the later <code>package</code> may still fetch a few. Add a <code>.dockerignore</code> containing <code>target/</code> and <code>.git</code>.</p>'
      }
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, collected',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong><code>-Xmx</code> equal to (or near) the memory limit.</strong> Non-heap memory pushes the process over, and the kernel kills it with exit 137 and no Java error.</li>
<li><strong>Relying on the default 25% heap</strong> in a container whose only job is the JVM: a 2 GiB container gets a 512 MiB heap. Set <code>MaxRAMPercentage</code> deliberately (often 50–75%, measured).</li>
<li><strong>Removed flags in start scripts</strong> (<code>PermSize</code>, <code>MaxPermSize</code>, CMS, <code>PrintGCDateStamps</code>): the JVM refuses to start.</li>
<li><strong><code>COPY . .</code> before the dependency step</strong>, so every commit re-downloads dependencies.</li>
<li><strong>Shipping the JDK, build tools and source</strong> in the runtime image instead of using a multi-stage build.</li>
<li><strong>Running as root</strong>, and a shell-form <code>ENTRYPOINT</code> that keeps <code>SIGTERM</code> away from Java.</li>
<li><strong>Tiny containers that silently switch to the Serial GC</strong> (under 2 CPUs or 1792 MB). Fine for small tools, surprising for a latency-sensitive service.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: start-up time, AOT cache and Jib</summary><div>
<p><strong>AOT cache.</strong> JDK 24+ can record class loading and linking in a training run and reuse it at start-up (<code>-XX:AOTCacheOutput</code> to create, <code>-XX:AOTCache</code> to use; lesson 5.3). Spring Boot's Dockerfile page notes that the extracted layout is "AOT cache (and CDS) friendly", and the base image in its example has a tag ending in <code>-cds</code>. The cache must be created with the same JDK and classpath that will use it, so build it in the image.</p>
<p><strong>Native images and CRaC</strong> trade build complexity or platform support for much faster start-up; they are covered with start-up in lesson 5.3.</p>
<p><strong>Jib</strong> (GoogleContainerTools) is a Maven and Gradle plugin that builds images "without a Docker daemon", splits dependencies from classes into separate layers, and needs no Dockerfile. We did not test it here; compare it with Buildpacks if you want daemon-less builds in CI.</p>
<p><strong>Distroless and minimal bases.</strong> The fewer packages in the final image, the fewer vulnerabilities to patch. The trade-off is debugging: with no shell you cannot <code>exec</code> into the container, so rely on logs, metrics and <code>jcmd</code> from a debug sidecar or ephemeral container (lesson 5.7).</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"Your pod is OOMKilled but heap usage looks fine. What is going on?" Exit 137 means the kernel killed the whole process for exceeding the cgroup limit. The heap is only part of it: check <code>-Xmx</code>/<code>MaxRAMPercentage</code> against the limit, thread count × stack size, metaspace, direct buffers (Netty, NIO) and native memory with NMT. Fix by lowering the heap share or raising the limit, and alert on container memory, not only on heap.</li>
<li>"How do you make a Java image small and fast to rebuild?" Multi-stage, JRE or jlinked runtime, layered jar with dependencies before application, cache-friendly ordering, <code>.dockerignore</code>, non-root user.</li>
<li>"What changes when the CPU limit is 1?" One detected CPU: Serial GC, one GC thread, small pools sized from <code>availableProcessors()</code>, and throttling under bursts.</li></ul></aside>`
    }
  ],
  takeaways: [
    'Each Dockerfile instruction makes a layer; a changed layer rebuilds everything after it. Put the runtime and dependencies first and your classes last.',
    'Multi-stage builds keep the JDK, build tools and sources out of the runtime image; jdeps + jlink can shrink the runtime itself (our example: 311 MB → 67.3 MB).',
    'The JVM reads cgroup limits: default max heap is 25% of the container memory (about 50% for very small containers); set <code>-XX:MaxRAMPercentage</code> deliberately.',
    'Heap + metaspace + code cache + thread stacks + direct buffers + native must fit under the limit. <code>-Xmx</code> = limit ends in exit 137 with no Java error.',
    'Under 2 CPUs or 1792 MB the JVM picks the Serial GC; CPU weights do not change the CPU count, quotas do.',
    'Run as a non-root user with an explicit UID, and use an exec-form ENTRYPOINT so Java gets SIGTERM.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'A container has a 2 GiB memory limit and you pass no heap options to JDK 25. What maximum heap does the JVM choose?',
      choices: ['512 MiB', '1 GiB', '1.5 GiB', '2 GiB'], answer: 0,
      explain: '<p><code>MaxRAMPercentage</code> defaults to 25%, and the JVM uses the container limit as its memory size. Our run printed <code>MaxHeapSize=536870912</code> (512 MiB).</p>' },
    { id: 'q2', type: 'scenario', stem: '<p>A service runs with <code>-Xmx512m</code> in a container limited to 512 MiB. Every few hours it restarts. The logs show no <code>OutOfMemoryError</code> and the container\'s exit code is 137.</p>',
      prompt: 'What is the most likely cause?',
      choices: ['Heap plus non-heap memory exceeded the limit and the kernel OOM-killed the process', 'A memory leak in the heap that Java failed to report', 'The JVM crashed in the JIT compiler', 'Kubernetes restarts containers every few hours by default'], answer: 0,
      explain: '<p>137 = 128 + 9 (SIGKILL). We reproduced it: with <code>-Xmx512m</code> and 96 MiB of direct buffers in a 512 MiB container the process was killed with no Java error; with a 75% heap the same program threw a normal <code>OutOfMemoryError</code> instead.</p>' },
    { id: 'q3', type: 'fill', prompt: 'Which JVM option sets the maximum heap as a percentage of the container\'s memory?',
      answer: '-XX:MaxRAMPercentage', accept: ['MaxRAMPercentage', 'XX:MaxRAMPercentage', '-XX:MaxRAMPercentage=75'],
      explain: '<p><code>-XX:MaxRAMPercentage</code> (default 25). <code>InitialRAMPercentage</code> and <code>MinRAMPercentage</code> are its siblings for the initial heap and for very small memory sizes.</p>' },
    { id: 'q4', type: 'mcq', prompt: 'Which Dockerfile ordering gives the best cache reuse for a Maven project?',
      choices: ['COPY pom.xml and the wrapper, download dependencies, then COPY src/ and package', 'COPY . . then RUN mvn package', 'COPY src/ first, then pom.xml', 'RUN mvn package before any COPY'], answer: 0,
      explain: '<p>A changed layer rebuilds every later layer. Source changes on every commit, the POM rarely, so the expensive dependency download should come before <code>COPY src/</code>.</p>' },
    { id: 'q5', type: 'tf', prompt: 'With <code>--cpus=1</code>, JDK 25 chose the Serial garbage collector even though the container had 2 GiB of memory.', answer: true,
      explain: '<p>True. G1 is chosen only on a "server-class" machine: at least 2 CPUs and at least 1792 MB. One CPU is not server-class, so the JVM picked Serial (we saw <code>UseSerialGC=true</code>).</p>' },
    { id: 'q6', type: 'mcq', prompt: 'What does <code>jdeps --print-module-deps app.jar</code> give you?',
      choices: ['A comma-separated list of JDK modules to pass to <code>jlink --add-modules</code>', 'A list of Maven dependencies', 'A smaller jar with unused classes removed', 'A container image'], answer: 0,
      explain: '<p>For our app it printed <code>java.base,java.logging,java.net.http</code>; jlink built a 56.1 MB runtime from that list. Check reflection-only or service-loaded modules by testing the image.</p>' },
    { id: 'q7', type: 'mcq', prompt: 'In which order should Spring Boot\'s layers be copied into an image?',
      choices: ['dependencies, spring-boot-loader, snapshot-dependencies, application', 'application, dependencies, spring-boot-loader, snapshot-dependencies', 'snapshot-dependencies, application, dependencies, spring-boot-loader', 'Order does not matter for caching'], answer: 0,
      explain: '<p>From least to most frequently changed, which is the order of <code>layers.idx</code>. A normal commit then changes only the small application layer (4 kB in our build, against 8.7 MB of dependencies).</p>' },
    { id: 'q8', type: 'tf', prompt: 'Setting <code>--cpu-shares</code> (a CPU weight) on a container changes the number of CPUs JDK 25 reports from <code>availableProcessors()</code>.', answer: false,
      explain: '<p>False. With <code>--cpu-shares=512</code> the JVM still saw all 6 CPUs. A quota (<code>--cpus</code>) changes the count: 1.5 became 2, 0.5 became 1.</p>' },
    { id: 'q9', type: 'scenario', stem: '<p>After moving a service\'s start script from JDK 8 to JDK 25, the container exits immediately with "Unrecognized VM option \'MaxPermSize=256m\'".</p>',
      prompt: 'What is the right fix?',
      choices: ['Delete the PermGen flags (and CMS and PrintGCDateStamps); use metaspace and -Xlog options if needed', 'Add -XX:+IgnoreUnrecognizedVMOptions to keep the old flags', 'Increase the container memory', 'Switch back to the JDK 8 image'], answer: 0,
      explain: '<p>PermGen was removed in JDK 8 and CMS in 14; on JDK 25 these flags stop the JVM from starting. Remove them, and translate GC logging to <code>-Xlog:gc*</code>. Hiding errors with an ignore flag would also hide real typos.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'Why should the JVM be started with the exec form <code>ENTRYPOINT ["java", …]</code>?',
      choices: ['So Java is PID 1 and receives SIGTERM for graceful shutdown', 'Because the shell form is slower to parse', 'Because the exec form runs as non-root automatically', 'Because the shell form ignores JAVA_OPTS'], answer: 0,
      explain: '<p>In shell form the shell is PID 1 and may not forward signals. Docker\'s guide says to use <code>exec</code> in wrapper scripts so the application becomes PID 1 and can receive Unix signals. The user is set separately with <code>USER</code>.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Docker build-cache rule?', back: 'A layer is reused only if its instruction and inputs are unchanged; once a layer changes, every later layer is rebuilt.' },
    { id: 'f2', front: 'Default max heap in a container?', back: '25% of the container memory limit (<code>MaxRAMPercentage</code>); about 50% for very small limits (<code>MinRAMPercentage</code>).' },
    { id: 'f3', front: 'Memory areas outside the heap?', back: 'Metaspace, code cache, thread stacks, direct buffers, GC data structures and other JVM native memory.' },
    { id: 'f4', front: 'OutOfMemoryError vs exit code 137?', back: 'OOME: the JVM hit its own heap limit and threw. 137: the kernel SIGKILLed the process for exceeding the cgroup limit; no Java error.' },
    { id: 'f5', front: 'When does the JVM choose G1 vs Serial?', back: 'G1 on a server-class machine (≥ 2 CPUs and ≥ 1792 MB); Serial otherwise, including small containers.' },
    { id: 'f6', front: 'jdeps + jlink recipe?', back: '<code>jdeps --print-module-deps --ignore-missing-deps app.jar</code> → <code>jlink --add-modules &lt;list&gt; --strip-debug --no-header-files --no-man-pages --output /runtime</code>.' },
    { id: 'f7', front: 'Spring Boot layers, in order?', back: 'dependencies, spring-boot-loader, snapshot-dependencies, application. Extract with <code>java -Djarmode=tools -jar app.jar extract --layers</code>.' },
    { id: 'f8', front: 'Image-building options for Spring Boot?', back: 'Own Dockerfile (full control), Buildpacks via <code>spring-boot:build-image</code> (no Dockerfile, non-root, maintained base), or Jib (daemon-less).' },
    { id: 'f9', front: 'Non-root in a Dockerfile?', back: 'Create a user with an explicit UID/GID, then <code>USER 10001</code>. Kubernetes can enforce it with <code>runAsNonRoot</code>.' },
    { id: 'f10', front: 'Which JDK first read cgroup v2 limits?', back: 'JDK 15 (source tree); vendors backported it to 11.0.16 and 8u372. Older JDKs on cgroup v2 hosts size themselves from the host.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Size memory for a 1 GiB pod.</strong> A Spring Boot service runs 220 platform threads (default 1 MiB stacks), and NMT shows about 150 MiB of metaspace, 60 MiB of code cache, 40 MiB of direct buffers and 80 MiB of other native memory. What <code>MaxRAMPercentage</code> would you start with, and why?</p>',
      hint: '<p>Add up the non-heap needs first, then see what fraction of 1024 MiB is left. Try it in the calculator.</p>',
      solution: '<p>Non-heap worst case: 220 + 150 + 60 + 40 + 80 = 550 MiB, leaving 474 MiB, about 46% of 1024. Start at around 40–45% and keep headroom: at 45% the calculator shows a worst-case total of 1010 MiB, just under the limit, which is too tight; at 40% it is 959 MiB. Stacks are a worst case, so measure real usage under load. If the heap needs more, raise the limit rather than squeezing the headroom. Also note that 1 GiB is below 1792 MB, so the JVM will pick Serial GC unless you choose a collector.</p>' },
    { id: 'e2',
      prompt: '<p><strong>Write a cache-friendly multi-stage Dockerfile</strong> for a Maven-built Spring Boot app that: downloads dependencies before copying sources, extracts Boot\'s layers, runs on a JRE image as UID 10001, uses 75% of the container memory for the heap, and starts Java as PID 1.</p>',
      solution: '<p>See the fixed Dockerfile in the "Spot the bug" section: <code>COPY mvnw pom.xml</code> and <code>.mvn/</code>, <code>RUN ./mvnw dependency:go-offline</code>, then <code>COPY src/</code> and package; extract with <code>-Djarmode=tools … extract --layers</code>; in a <code>eclipse-temurin:25-jre-alpine</code> stage create the user with an explicit UID, copy the four layers in order, <code>USER 10001</code>, and use <code>ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]</code>. Add a <code>.dockerignore</code> with <code>target/</code> and <code>.git</code>.</p>' },
    { id: 'e3',
      prompt: '<p><strong>Explain the table.</strong> Using the measured table in the memory section, explain (a) why the 1 GiB container used Serial GC, (b) why the 256 MiB container got 126 MiB rather than 64 MiB of heap, and (c) what the <code>-XX:-UseContainerSupport</code> row warns you about.</p>',
      solution: '<p>(a) G1 needs a server-class machine: ≥ 2 CPUs <em>and</em> ≥ 1792 MB. 1 GiB fails the memory test. (b) For very small memory the JVM uses <code>MinRAMPercentage</code> (default 50%) instead of 25%: 50% of 256 MiB is 128 MiB, reported as 126 MiB after alignment. (c) Without container support the JVM sized the heap from the host (25% of about 7.8 GB = 1.94 GiB) inside a 2 GiB container: a heap that can grow to almost the whole limit, which ends in an OOM kill. Old JDKs on cgroup v2 hosts behave this way.</p>' }
  ],
  sources: [
    { kind: 'pdf', file: 'Java_29Dec25.pdf', pages: '4, 51–52', note: 'JRE in the run-time picture; JVM startup switches (PermSize, CMS, PrintGCDateStamps); corrected' },
    { kind: 'web', title: 'Docker build cache', publisher: 'Docker Docs', url: 'https://docs.docker.com/build/cache/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Optimize cache usage in builds', publisher: 'Docker Docs', url: 'https://docs.docker.com/build/cache/optimize/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Multi-stage builds', publisher: 'Docker Docs', url: 'https://docs.docker.com/build/building/multi-stage/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Building best practices (USER, base images, ENTRYPOINT)', publisher: 'Docker Docs', url: 'https://docs.docker.com/build/building/best-practices/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'podman-run (--memory, --memory-swap, --cpus, --cpu-shares)', publisher: 'Podman documentation', url: 'https://docs.podman.io/en/latest/markdown/podman-run.1.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'The java Command (JDK 25): MaxRAMPercentage, UseContainerSupport, ActiveProcessorCount, Xss, ReservedCodeCacheSize', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'GC Tuning Guide 25: Ergonomics (server-class machine, default heap)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/gctuning/ergonomics.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'The jlink Command (JDK 25)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/specs/man/jlink.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'The jdeps Command (JDK 25)', publisher: 'Oracle', url: 'https://docs.oracle.com/en/java/javase/25/docs/specs/man/jdeps.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'OpenJDK source: src/hotspot/os/linux at tags jdk-9+181, jdk-10+46, jdk-14-ga, jdk-15-ga', publisher: 'OpenJDK (GitHub mirror)', url: 'https://github.com/openjdk/jdk/tree/jdk-15-ga/src/hotspot/os/linux', retrieved: '2026-12-08' },
    { kind: 'web', title: 'How does cgroups v2 impact Java, .NET, and Node.js in OpenShift 4?', publisher: 'Red Hat Developer', url: 'https://developers.redhat.com/articles/2025/11/27/how-does-cgroups-v2-impact-java-net-and-nodejs-openshift-4', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Efficient Container Images (layers.idx)', publisher: 'Spring Boot 4.2.0 reference', url: 'https://docs.spring.io/spring-boot/reference/packaging/container-images/efficient-images.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Dockerfiles (jarmode tools extract)', publisher: 'Spring Boot 4.2.0 reference', url: 'https://docs.spring.io/spring-boot/reference/packaging/container-images/dockerfiles.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Jib README', publisher: 'GoogleContainerTools (GitHub)', url: 'https://github.com/GoogleContainerTools/jib/blob/master/README.md', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Pod Security Standards (runAsNonRoot in Restricted)', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/security/pod-security-standards/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Packaging OCI Images (spring-boot:build-image)', publisher: 'Spring Boot Maven Plugin 4.2.0', url: 'https://docs.spring.io/spring-boot/maven-plugin/build-image.html', retrieved: '2026-12-08' },
    { kind: 'note', title: 'Verified by running', note: 'On 2026-12-08 with Podman 5.7.1 (cgroup v2) and eclipse-temurin:25-jdk-alpine (Temurin 25.0.5.1): -XshowSettings:system, the heap/GC table, CPU quota and shares, the OOME vs exit-137 test (Hog.java), jdeps/jlink, image sizes, the root default user, non-root uid 10001, and the layer-cache rebuilds. On Temurin 25.0.5.1 (Windows): the removed-flag failures and a Spring Boot 4.2.0 layered jar (list-layers, extract, start). Buildpacks and Jib were not run.' }
  ]
});
})();
