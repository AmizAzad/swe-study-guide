/* Lesson 9.4 — Kubernetes essentials for backend engineers: pods, Deployments, Services, config, probes, resources,
   rollouts and shutdown. Facts: kubernetes.io docs (v1.37 site, Markdown sources from github.com/kubernetes/website):
   Pods, Deployments, Service, Ingress, ConfigMaps, Secrets, Liveness/Readiness/Startup probes (concept + task),
   Resource Management, Pod Lifecycle, Pod termination, Container lifecycle hooks, Pod Security Standards;
   Spring Boot 4.2.0 reference (Actuator Kubernetes probes, Deploying to the Cloud: Kubernetes); Phase 2
   spring-security-cloud-observability (A16, A19, C12, D5). Retrieved 2026-12-08.
   No kubectl or cluster was available: Kubernetes behaviour comes from the docs only. The rollout frames are produced
   by the small JS model below (run with node on 2026-12-08, scratchpad verify/g9/9.4/rollout.js); it implements the
   documented maxSurge/maxUnavailable rounding and bounds, and simplifies timing. OUTLINE decision 8: the 25%/25%
   defaults were confirmed from the Deployment page before being stated. */
(function () {
  /* Same model as verify/g9/9.4/rollout.js. maxSurge rounds UP, maxUnavailable rounds DOWN (kubernetes.io).
     Assumption: a new pod becomes Ready one step after it is created; a scaled-down old pod disappears at once. */
  function toAbs(v, unit, n, up) { if (unit === '%') { var x = n * v / 100; return up ? Math.ceil(x - 1e-9) : Math.floor(x + 1e-9); } return v; }
  function rollout(n, S, U) {
    var oldR = n, newTotal = 0, newReady = 0, step = 0, frames = [{ step: 0, oldR: n, newTotal: 0, newReady: 0, note: 'Rollout starts: ' + n + ' old pods ready' }];
    if (S === 0 && U === 0) return { frames: frames, stuck: true };
    while (!(oldR === 0 && newReady === n) && step < 60) {
      step++;
      newReady = newTotal;
      var acts = [];
      var down = Math.min(oldR, (oldR + newTotal) - (n - U) - (newTotal - newReady));
      if (down > 0) { oldR -= down; acts.push('remove ' + down + ' old'); }
      var up = Math.max(0, Math.min(n - newTotal, n + S - (oldR + newTotal)));
      if (up > 0) { newTotal += up; acts.push('create ' + up + ' new'); }
      frames.push({ step: step, oldR: oldR, newTotal: newTotal, newReady: newReady, note: acts.join(', ') || 'wait for readiness' });
    }
    return { frames: frames, stuck: false };
  }
  function pods(k, f, n, S, U) {
    var w = 64, gap = 10, cols = n + S, x0 = 15, s = '<svg viewBox="0 0 400 150" width="400" role="img" aria-labelledby="g94t' + k + '"><title id="g94t' + k + '">Rollout step ' + f.step + '</title>';
    var list = [];
    for (var i = 0; i < f.oldR; i++) list.push('old');
    for (var j = 0; j < f.newTotal; j++) list.push(j < f.newReady ? 'ready' : 'starting');
    for (var c = 0; c < cols; c++) {
      var x = x0 + c * (w + gap), t = list[c];
      if (!t) { s += '<rect x="' + x + '" y="30" width="' + w + '" height="56" rx="8" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 4" opacity="0.5"/>'; continue; }
      s += '<rect x="' + x + '" y="30" width="' + w + '" height="56" rx="8" fill="none" stroke="currentColor" stroke-width="' + (t === 'ready' ? 3.5 : 1.5) + '"' + (t === 'starting' ? ' stroke-dasharray="6 4"' : '') + '/>' +
        '<text x="' + (x + w / 2) + '" y="56" text-anchor="middle" font-size="13" font-weight="700">' + (t === 'old' ? 'v1' : 'v2') + '</text>' +
        '<text x="' + (x + w / 2) + '" y="74" text-anchor="middle" font-size="10">' + (t === 'old' ? 'ready' : t === 'ready' ? 'ready' : 'starting') + '</text>';
    }
    var avail = f.oldR + f.newReady, total = f.oldR + f.newTotal;
    s += '<text x="15" y="18" font-size="13">step ' + f.step + ': ' + f.note + '</text>' +
      '<text x="15" y="112" font-size="13" font-weight="700">available ' + avail + ' (≥ ' + (n - U) + ')  ·  total ' + total + ' (≤ ' + (n + S) + ')</text>' +
      '<text x="15" y="136" font-size="11">bold: v2 ready · dashed: v2 starting · dotted: free slot</text>';
    return s + '</svg>';
  }
  var demo = rollout(4, 1, 0).frames;
  var demoSteps = demo.map(function (f, i) {
    var cap = i === 0 ? '<p>replicas 4, maxSurge 1, maxUnavailable 0: at least 4 pods must be available at every moment and at most 5 may exist.</p>'
      : '<p>' + f.note.charAt(0).toUpperCase() + f.note.slice(1) + '. ' + (f.oldR === 0 && f.newReady === 4 ? 'Done: every pod runs v2, and capacity never dropped below 4.' : 'An old pod is removed only after a new one is ready, so the surge slot is reused each round.') + '</p>';
    return { title: 'Step ' + f.step, html: pods(i, f, 4, 1, 0), caption: cap };
  });

LP.registerLesson({
  id: '9.4',
  title: 'Kubernetes essentials for backend engineers',
  objectives: [
    'Explain how Pods, Deployments, ReplicaSets and Services fit together, and inject configuration with ConfigMaps and Secrets.',
    'Configure startup, liveness and readiness probes for a Spring Boot service, and say what each one must and must not check.',
    'Set CPU and memory requests and limits, and predict throttling vs OOM kills.',
    'Compute a rolling update\'s bounds from maxSurge and maxUnavailable, including the 25% defaults and their rounding.',
    'Order a graceful shutdown: endpoint removal, preStop, SIGTERM, drain and SIGKILL.'
  ],
  sections: [
    {
      id: 'why',
      title: 'You declare the state; controllers make it so',
      html: `
<p>In lesson 9.3 you ran one container with <code>podman run</code>. Kubernetes runs thousands across many machines, and it works differently: you do not tell it <em>what to do</em>, you tell it <em>what you want</em> ("4 copies of image v2, each with 1 GiB"), stored as objects in the API server. Controllers watch those objects and keep nudging the cluster towards them. A crashed container is restarted and a lost node's pods are recreated elsewhere, because the actual state no longer matches the declared one.</p>
<p>The smallest thing Kubernetes runs is a <dfn data-g="pod">Pod</dfn>: one or more containers that are always scheduled together on the same node and share a network address and storage. Usually it is one application container, sometimes with helpers (init containers that run first, or sidecars). Pods are disposable: they get new names and IP addresses when they are replaced, so nothing should depend on a particular pod.</p>
<aside class="callout keyidea"><span class="callout-title">💡 Key idea</span>
<p>Because pods come and go, your service must be <strong>disposable</strong>: start quickly, say honestly when it is ready, keep no state that matters inside the pod, and shut down cleanly when asked. Most of this lesson is about those four contracts.</p></aside>`
    },
    {
      id: 'objects',
      title: 'Deployments, Services, ConfigMaps and Secrets',
      html: `
<p>A <dfn data-g="k8s-deployment">Deployment</dfn> declares a pod template and a replica count. It manages a <em>ReplicaSet</em> for each version of the template, and each ReplicaSet keeps the right number of pods running (its pods carry a <code>pod-template-hash</code> label). When you change the template, for example the image tag, the Deployment creates a new ReplicaSet and moves pods across (the rollout section below). The docs warn: "Do not manage ReplicaSets owned by a Deployment." By default 10 old ReplicaSets are kept so that <code>kubectl rollout undo</code> can go back.</p>
<p>A <dfn data-g="k8s-service">Service</dfn> gives a changing set of pods one stable name and virtual address. Its <em>selector</em> (for example <code>app: orders</code>) picks the pods, and Kubernetes keeps the list of ready pod addresses in EndpointSlices. Types: <code>ClusterIP</code> (the default, reachable inside the cluster), <code>NodePort</code> (a fixed port on every node), <code>LoadBalancer</code> (an external load balancer from the cloud provider) and <code>ExternalName</code> (a DNS alias). For HTTP routing from outside, the Ingress API still works but is frozen; the Kubernetes project recommends the Gateway API instead.</p>
<pre><code class="language-yaml">apiVersion: apps/v1
kind: Deployment
metadata: { name: orders }
spec:
  replicas: 4
  selector: { matchLabels: { app: orders } }
  template:
    metadata: { labels: { app: orders } }
    spec:
      containers:
      - name: orders
        image: registry.example.com/orders:2.4.1
        ports: [{ containerPort: 8080 }]
        envFrom:
        - configMapRef: { name: orders-config }   # non-secret settings
        - secretRef: { name: orders-db }          # credentials
---
apiVersion: v1
kind: Service
metadata: { name: orders }
spec:
  selector: { app: orders }
  ports: [{ port: 80, targetPort: 8080 }]          # type defaults to ClusterIP</code></pre>
<p>Configuration follows the twelve-factor idea of keeping config in the environment (lesson 13.2 shows how Spring Boot binds environment variables to properties):</p>
<ul>
<li>A <dfn data-g="configmap">ConfigMap</dfn> holds non-secret key/value settings, at most 1 MiB, and "does not provide secrecy or encryption". Values used as <strong>environment variables are not updated</strong> in running pods; you need a restart. Values mounted as files are updated eventually (after the kubelet's next sync).</li>
<li>A <dfn data-g="k8s-secret">Secret</dfn> is for credentials, but by default it is "stored unencrypted" in etcd, and anyone with API access to it can read it. The values are base64-encoded, which is an encoding, not encryption. Turn on encryption at rest and restrict access with RBAC (lesson 15.6).</li>
</ul>`
    },
    {
      id: 'probes',
      title: 'Startup, liveness and readiness probes',
      html: `
<p>The kubelet on each node can check each container in three ways, each with a different consequence:</p>
<div class="table-scroll"><table><thead><tr><th scope="col">Probe</th><th scope="col">Question</th><th scope="col">On failure</th></tr></thead><tbody>
<tr><td><dfn data-g="startup-probe">Startup</dfn></td><td>Has the app finished starting?</td><td>Container killed and restarted. Liveness and readiness are not run until it succeeds once.</td></tr>
<tr><td><dfn data-g="liveness-probe">Liveness</dfn></td><td>Is the process stuck beyond recovery (for example deadlocked)?</td><td>Container restarted.</td></tr>
<tr><td><dfn data-g="readiness-probe">Readiness</dfn></td><td>Should this pod get traffic right now?</td><td>Pod removed from the Service's endpoints; the container keeps running and probing continues.</td></tr>
</tbody></table></div>
<p><strong>Defaults</strong> (from the probe docs): <code>periodSeconds</code> 10, <code>timeoutSeconds</code> 1, <code>failureThreshold</code> 3, <code>successThreshold</code> 1, <code>initialDelaySeconds</code> 0. An HTTP probe passes on a status from 200 to 399. So with defaults, a hung app is restarted after three failed liveness checks, about 30 seconds.</p>
<p><strong>Slow JVM starts need a startup probe.</strong> The docs' example gives the app <code>failureThreshold 30 × periodSeconds 10 = 300 s</code> to start, after which the strict liveness probe takes over. Without it you must choose between a liveness probe that kills slow starters and one that reacts slowly to real hangs.</p>
<p><strong>Spring Boot 4</strong> enables the liveness and readiness health groups by default (Boot 3.x enabled them only when it detected Kubernetes). They are served at <code>/actuator/health/liveness</code> and <code>/actuator/health/readiness</code>, and <code>management.endpoint.health.probes.add-additional-paths=true</code> also exposes them as <code>/livez</code> and <code>/readyz</code> on the main server port, so a probe cannot pass while the main connector is down. Boot's docs are explicit: the liveness probe "should not depend on health checks for external systems".</p>
<pre><code class="language-yaml">startupProbe:
  httpGet: { path: /livez, port: 8080 }
  periodSeconds: 10
  failureThreshold: 30        # up to 300 s to start
livenessProbe:
  httpGet: { path: /livez, port: 8080 }
  periodSeconds: 10
  failureThreshold: 3
readinessProbe:
  httpGet: { path: /readyz, port: 8080 }
  periodSeconds: 5
  failureThreshold: 3</code></pre>
<div class="callout"><span class="callout-title">Worked example: the database is down for 60 seconds</span>
<p>Four pods, default thresholds. Where should the database check go?</p>
<ul>
<li><strong>In liveness:</strong> after about 30 s every pod fails liveness and <em>all four restart</em>, even though restarting fixes nothing. They come back to the same dead database, fail again, and Kubernetes delays further restarts with growing back-off. The Kubernetes docs warn that wrong liveness probes "can lead to cascading failures". When the database returns, pods may still be restarting or backing off.</li>
<li><strong>In readiness:</strong> no restarts, but every pod becomes unready and leaves the endpoints. Boot's docs point out that if all instances are unready, a ClusterIP or NodePort Service accepts no connections at all. Callers get connection errors instead of a clear error response. When the database returns, pods become ready again on the next successful probes.</li>
<li><strong>In neither:</strong> pods keep serving, return a fast error (for example 503) for requests that need the database, and protect it with timeouts and a circuit breaker (lesson 16.5). Endpoints that do not need the database keep working.</li>
</ul>
<p>Spring Boot calls the readiness choice "a judgement call". A database check in readiness helps when only <em>some</em> pods lose their connection (a bad pool on one pod); for a <em>shared</em> dependency it takes every pod out at once. A database check in liveness is almost always wrong.</p></div>`,
      widget: {
        type: 'decision',
        title: 'Which probe should this check go into?',
        start: 'q1',
        nodes: {
          q1: { q: 'What does the check look at?', options: [
            { label: 'Only this process: it is started, its event loop or threads respond', next: 'q2' },
            { label: 'A dependency shared by all pods (the main database, a downstream API)', result: 'shared' },
            { label: 'Something local to this pod that can break on its own (its connection pool, a local cache warm-up)', result: 'local' }] },
          q2: { q: 'Is it about start-up or about steady state?', options: [
            { label: 'Start-up can take a long time (JVM warm-up, migrations, cache loading)', result: 'startup' },
            { label: 'Steady state: detect a hung process', result: 'liveness' }] }
        },
        results: {
          startup: { title: 'Startup probe (same endpoint as liveness)', html: '<p>Give it <code>failureThreshold × periodSeconds</code> longer than the slowest start you expect. Liveness and readiness wait until it has succeeded once.</p>' },
          liveness: { title: 'Liveness probe', html: '<p>A cheap, local check that only fails when a restart would help (deadlock, unrecoverable state). Spring Boot\'s <code>/livez</code> reflects the application\'s liveness state. Never include external systems.</p>' },
          shared: { title: 'Probably neither probe', html: '<p>Putting a shared dependency in liveness causes restart storms; in readiness it can remove every pod at once, so the Service accepts no connections. Usually handle it in the request path (timeouts, circuit breaker, a clear 503) and alert on it. Include it in readiness only as a deliberate choice.</p>' },
          local: { title: 'Readiness probe', html: '<p>If one pod\'s own pool or warm-up is broken, taking that pod out of the endpoints sends traffic to healthy pods while it recovers. Readiness keeps running for the pod\'s whole life.</p>' }
        }
      }
    },
    {
      id: 'resources',
      title: 'Requests, limits, throttling and OOM kills',
      html: `
<p>Each container can declare <dfn data-g="resource-request">requests</dfn> and <dfn data-g="resource-limit">limits</dfn> for CPU and memory:</p>
<ul>
<li>The <strong>request</strong> is what the scheduler uses to place the pod: a pod only goes to a node whose remaining capacity covers the sum of its requests. The kubelet reserves at least that much. A container may use more than its request if the node has spare capacity.</li>
<li>The <strong>limit</strong> is enforced by the kernel through <dfn data-g="cgroup">cgroups</dfn>. A CPU limit is enforced by <strong>throttling</strong>: the container simply gets less CPU time. A memory limit is enforced by <strong>OOM kills</strong>: if the container uses more and the kernel is under memory pressure, it is killed. The docs call memory limits "enforced reactively".</li>
<li>If you set a limit and no request, Kubernetes copies the limit into the request (unless an admission rule sets a default).</li>
</ul>
<pre><code class="language-yaml">resources:
  requests: { cpu: "500m", memory: "1Gi" }   # 500m = half a CPU
  limits:   { memory: "1Gi" }</code></pre>
<p>Watch the units. <code>Mi</code> and <code>Gi</code> are powers of two; <code>M</code> and <code>G</code> are powers of ten; and a lower-case <code>m</code> means milli. The docs give the trap: a memory request of <code>400m</code> asks for 0.4 bytes, when the author meant <code>400Mi</code>.</p>
<p><strong>Connecting this to the JVM (lesson 9.3).</strong> The memory limit becomes the cgroup limit the JVM reads, so <code>-XX:MaxRAMPercentage</code> applies to it, and heap plus non-heap must fit beneath it or the pod is OOM-killed with exit code 137. The CPU limit becomes the CPU count the JVM sees: a limit of 1 CPU gave our JVM one processor and the Serial collector. A CPU <em>request</em> alone did not change the count in our tests (it maps to a weight, like <code>--cpu-shares</code>). <span class="uncertain">Whether to set CPU limits at all for JVM services is debated, because throttling hurts start-up bursts; we found no primary source that settles it.</span></p>
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistake: <code>-Xmx</code> equal to the memory limit</span>
<p><code>limits.memory: 1Gi</code> with <code>-Xmx1g</code> leaves no room for metaspace, threads, code cache and direct buffers. The pod is killed with <code>OOMKilled</code> and exit code 137, often only under load. Use a percentage and measure non-heap memory (lesson 9.3's calculator).</p></aside>`
    },
    {
      id: 'rollout',
      title: 'Rolling updates: maxSurge, maxUnavailable and the 25% defaults',
      html: `
<p>A Deployment's default strategy is <dfn data-g="rolling-update">RollingUpdate</dfn> (the alternative, <code>Recreate</code>, kills all old pods before creating new ones). Two settings bound the rollout:</p>
<ul>
<li><code>maxUnavailable</code>: how many pods below the desired count may be unavailable. Default <strong>25%</strong>, converted to a number by <strong>rounding down</strong>.</li>
<li><code>maxSurge</code>: how many pods above the desired count may exist. Default <strong>25%</strong>, converted by <strong>rounding up</strong>.</li>
<li>They cannot both be 0. The docs' summary of the defaults: at least 75% of the desired pods up, at most 125% in total.</li>
</ul>
<div class="callout"><span class="callout-title">Worked example: what 25% means for small Deployments</span>
<div class="table-scroll"><table><thead><tr><th scope="col">Replicas</th><th scope="col">maxSurge 25% (round up)</th><th scope="col">maxUnavailable 25% (round down)</th><th scope="col">Pods available</th><th scope="col">Total pods</th></tr></thead><tbody>
<tr><td>3</td><td>0.75 → 1</td><td>0.75 → 0</td><td>always 3</td><td>at most 4</td></tr>
<tr><td>4</td><td>1</td><td>1</td><td>at least 3</td><td>at most 5</td></tr>
<tr><td>10</td><td>2.5 → 3</td><td>2.5 → 2</td><td>at least 8</td><td>at most 13</td></tr>
</tbody></table></div>
<p>The first two rows match the examples on the Kubernetes Deployment page ("at least 3 Pods are available and that at max 4 Pods in total" for 3 replicas; "between 3 and 5" for 4). With 3 replicas the defaults never reduce capacity; with 4 they allow one pod fewer during the rollout.</p>
<p>For a service that must never lose capacity, set <code>maxSurge: 1, maxUnavailable: 0</code> with 4 replicas: at most 5 pods, never fewer than 4 available. Our model below creates one new pod at a time, waits until it is ready, removes one old pod, and finishes after 4 replacements.</p></div>
<p>Readiness matters here too: a new pod only counts as available when it is ready (and, if set, has stayed ready for <code>minReadySeconds</code>, default 0). A new version that never becomes ready stalls the rollout; after <code>progressDeadlineSeconds</code> (default 600) the Deployment reports that it failed to progress. Roll back with <code>kubectl rollout undo deployment/orders</code>.</p>`,
      widgets: [
        {
          type: 'stepper',
          title: 'replicas 4, maxSurge 1, maxUnavailable 0 (simplified model)',
          intro: '<p>Frames come from running the model in this lesson (the same arithmetic as the controller\'s bounds; real timing depends on start-up and readiness).</p>',
          steps: demoSteps
        },
        {
          type: 'calc',
          title: 'Rollout bounds calculator',
          intro: '<p>Enter values as Kubernetes would read them. Percentages are converted with the documented rounding.</p>',
          inputs: [
            { id: 'n', label: 'replicas', value: 10, min: 1, max: 1000, step: 1 },
            { id: 's', label: 'maxSurge', value: 25, min: 0, max: 1000, step: 1 },
            { id: 'su', label: 'maxSurge unit', type: 'select', value: '%', options: [['%', 'percent'], ['n', 'pods']] },
            { id: 'u', label: 'maxUnavailable', value: 25, min: 0, max: 1000, step: 1 },
            { id: 'uu', label: 'maxUnavailable unit', type: 'select', value: '%', options: [['%', 'percent'], ['n', 'pods']] }
          ],
          compute: function (v) {
            var S = toAbs(v.s, v.su, v.n, true), U = Math.min(toAbs(v.u, v.uu, v.n, false), v.n);
            if (S === 0 && U === 0) return { rows: [{ label: 'maxSurge (pods)', value: 0 }, { label: 'maxUnavailable (pods)', value: 0 }], warn: 'Invalid: maxSurge and maxUnavailable cannot both be 0 (the rollout could never make progress).' };
            var r = rollout(v.n, S, U), rounds = r.frames.length - 1;
            var res = { rows: [
              { label: 'maxSurge (pods, rounded up)', value: S },
              { label: 'maxUnavailable (pods, rounded down)', value: U },
              { label: 'Minimum available during rollout', value: v.n - U, emph: true },
              { label: 'Maximum pods at once', value: v.n + S, emph: true },
              { label: 'Controller rounds in the simple model', value: rounds }
            ], explain: '<p>Extra capacity needed during the rollout: ' + S + ' pod' + (S === 1 ? '' : 's') + '. Capacity may dip by ' + U + ' pod' + (U === 1 ? '' : 's') + ' (' + Math.round(100 * U / v.n) + '%). "Rounds" assumes every new pod becomes ready in one round; slow start-up stretches each round.</p>' };
            if (U === 0 && S > 0) res.explain += '<p>maxUnavailable 0: capacity never drops, but the cluster must have room for the surge pods.</p>';
            if (v.su === '%' && v.uu === '%' && v.n < 4 && U === 0) res.warn = 'With fewer than 4 replicas, 25% maxUnavailable rounds down to 0.';
            return res;
          }
        }
      ]
    },
    {
      id: 'shutdown',
      title: 'Graceful shutdown: why you still see 502s',
      html: `
<p>When a pod is deleted (a rollout, a scale-down, a node drain), several things start <strong>at the same time</strong>:</p>
<ol>
<li>The pod is marked Terminating with a grace period, by default <code>terminationGracePeriodSeconds: 30</code>.</li>
<li>The kubelet runs the container's <dfn data-g="prestop-hook">preStop hook</dfn>, if there is one, and then sends <code>SIGTERM</code> to process 1 in the container. The preStop time counts against the grace period.</li>
<li>In parallel, the control plane marks the pod's endpoints as terminating and not ready, so load balancers and proxies stop sending new requests, but they learn this with some delay.</li>
<li>When the grace period runs out, any process still running gets <code>SIGKILL</code>. (If the preStop hook is still running then, the kubelet allows a one-off 2-second extension.)</li>
</ol>
<p>Spring Boot has graceful shutdown on by default since 3.4: on <code>SIGTERM</code> the web server stops accepting new requests and lets in-flight ones finish, within <code>spring.lifecycle.timeout-per-shutdown-phase</code>. The gap is step 3: for a moment after <code>SIGTERM</code>, some proxies still route new requests to a pod that has stopped accepting them. Clients see connection errors or 502s. Boot's Kubernetes guide recommends a <code>preStop</code> sleep so routing catches up <em>before</em> <code>SIGTERM</code> arrives.</p>
<pre><code class="language-yaml">spec:
  terminationGracePeriodSeconds: 45      # must exceed preStop + shutdown phase
  containers:
  - name: orders
    lifecycle:
      preStop:
        sleep: { seconds: 10 }           # native sleep action, Kubernetes 1.32+
# application.yaml: spring.lifecycle.timeout-per-shutdown-phase: 20s</code></pre>
<div class="callout"><span class="callout-title">Worked example: budgeting the grace period</span>
<p>preStop sleep 10 s + up to 20 s of draining in-flight requests = 30 s. With the default 30 s grace period there is no margin: a slow request at second 29 is cut off by <code>SIGKILL</code>. Setting 45 s leaves 15 s of slack. Raise the grace period whenever you raise the shutdown timeout, as the Boot docs say.</p></div>
<aside class="callout legacy"><span class="callout-title">🕰️ Legacy: what changed</span>
<p>Before Kubernetes 1.32 there was no native <code>sleep</code> action, so the preStop hook ran <code>exec: ["sh", "-c", "sleep 10"]</code>, which needs a shell in the image (lesson 9.3's jlinked or Buildpacks images may not have one). Spring Boot 3.x turned on the probe health groups only when it detected Kubernetes; Boot 4 turns them on everywhere. Ingress is frozen in favour of the Gateway API.</p></aside>`
    },
    {
      id: 'mistakes',
      title: 'Common mistakes, collected',
      html: `
<aside class="callout mistake"><span class="callout-title">⚠️ Common mistakes</span><ul>
<li><strong>A database (or any shared dependency) in the liveness probe.</strong> One outage restarts the whole fleet.</li>
<li><strong>No startup probe for a slow JVM start,</strong> so liveness kills pods that are still warming up, or liveness is made so lax that real hangs go unnoticed.</li>
<li><strong><code>-Xmx</code> equal to the memory limit</strong>, or no memory limit thinking at all: exit 137 under load.</li>
<li><strong>Units:</strong> <code>memory: 400m</code> (0.4 bytes) instead of <code>400Mi</code>.</li>
<li><strong>Secrets treated as encrypted</strong> because they look scrambled; base64 is an encoding.</li>
<li><strong>ConfigMap changes that "do nothing"</strong>, because the values were injected as environment variables and the pods were never restarted.</li>
<li><strong>No preStop delay and a grace period shorter than the shutdown</strong>, so every rollout drops a few requests.</li>
<li><strong>Using 25% defaults with 3 replicas and expecting capacity to dip</strong>: it never does (maxUnavailable rounds to 0), but it needs room for a surge pod.</li>
</ul></aside>
<details class="deeper"><summary>🔬 Go deeper: disruption budgets, autoscaling and sidecars</summary><div>
<p><strong>PodDisruptionBudgets</strong> limit how many pods of an application voluntary disruptions (node drains, cluster upgrades) may take down at once. They complement maxUnavailable, which only governs your own rollouts.</p>
<p><strong>Horizontal Pod Autoscaler</strong> changes <code>replicas</code> based on metrics such as CPU use relative to the <em>request</em>, which is another reason to set requests that reflect reality.</p>
<p><strong>Sidecars and service meshes</strong> add a proxy next to each application container (or per node) for mutual TLS, retries and telemetry. They change the shutdown story: the proxy must outlive the application's drain. Kubernetes gives sidecar containers special termination ordering for this reason.</p>
<p><strong>Restart back-off.</strong> A container that keeps failing is restarted with a growing delay, capped at 300 seconds by default; <code>CrashLoopBackOff</code> in <code>kubectl get pods</code> means you are inside that back-off.</p>
</div></details>
<aside class="callout interview"><span class="callout-title">🎤 Interview angle</span>
<ul><li>"What happens between <code>kubectl delete pod</code> and the process exiting, and why do you still see 502s?" Terminating + grace period; preStop, then SIGTERM; endpoint removal in parallel and propagating late; Spring's graceful drain; SIGKILL at the end. Fix: preStop sleep, grace period larger than preStop + drain.</li>
<li>"Liveness vs readiness vs startup: what should each check?" Startup: finished booting (long threshold). Liveness: only this process, only failures a restart fixes. Readiness: whether this pod should get traffic now; shared dependencies are a deliberate choice.</li>
<li>"Replicas 10, default strategy: how many pods can be down, and how many can exist?" 2 down (2.5 rounded down), 13 at most (2.5 rounded up).</li></ul></aside>`
    }
  ],
  takeaways: [
    'A Deployment owns ReplicaSets, which own Pods; a Service gives the ready pods one stable address (ClusterIP by default).',
    'ConfigMaps are not secret, and env-var values need a restart to change; Secrets are only base64 and unencrypted in etcd unless you enable encryption at rest.',
    'Startup: finished booting. Liveness: restart only if a restart helps; never external systems. Readiness: should this pod get traffic now. Defaults: every 10 s, timeout 1 s, 3 failures.',
    'Requests drive scheduling; limits are enforced by the kernel: CPU by throttling, memory by OOM kills (exit 137). The JVM sizes itself from the limits.',
    'RollingUpdate defaults are maxSurge 25% (rounded up) and maxUnavailable 25% (rounded down): 3 replicas → 3 available, 4 total; 10 → 8 and 13.',
    'Shutdown: preStop runs, then SIGTERM; endpoint removal happens in parallel; SIGKILL after 30 s by default. Use a preStop sleep and a big enough grace period.'
  ],
  quiz: [
    { id: 'q1', type: 'mcq', prompt: 'With the default RollingUpdate settings and <code>replicas: 4</code>, what are the bounds during a rollout?',
      choices: ['At least 3 available, at most 5 pods', 'At least 4 available, at most 4 pods', 'At least 2 available, at most 6 pods', 'At least 3 available, at most 4 pods'], answer: 0,
      explain: '<p>maxSurge 25% of 4 = 1 and maxUnavailable 25% of 4 = 1, so 4 − 1 = 3 available and 4 + 1 = 5 total. The Deployment docs give "between 3 and 5" for 4 replicas.</p>' },
    { id: 'q2', type: 'fill', prompt: 'A Deployment has 10 replicas and the default maxSurge of 25%. How many extra pods may exist during a rollout?',
      answer: '3', accept: ['three'],
      explain: '<p>25% of 10 is 2.5. maxSurge rounds <em>up</em>, so 3, giving at most 13 pods. maxUnavailable rounds <em>down</em>: 2.</p>' },
    { id: 'q3', type: 'scenario', stem: '<p>Every time the primary database has a short failover, all 12 pods of a service restart at about the same moment, and recovery takes several minutes.</p>',
      prompt: 'What is the most likely misconfiguration?',
      choices: ['The database health check is part of the liveness probe', 'The readiness probe period is too short', 'maxSurge is too high', 'The Service type is ClusterIP'], answer: 0,
      explain: '<p>A failing liveness probe restarts the container. A shared dependency in liveness turns one outage into a fleet-wide restart storm, which Kubernetes\' docs call cascading failure and Spring Boot\'s docs warn against. Keep liveness local.</p>' },
    { id: 'q4', type: 'tf', prompt: 'When a readiness probe fails, the kubelet restarts the container.', answer: false,
      explain: '<p>False. The pod is removed from the Service endpoints, the container keeps running, and probing continues. Restarts come from liveness (and startup) failures.</p>' },
    { id: 'q5', type: 'mcq', prompt: 'A JVM service takes up to 4 minutes to start. Liveness should still catch a deadlock within about 30 seconds afterwards. What do you add?',
      choices: ['A startup probe on the same endpoint with periodSeconds 10 and failureThreshold 30 or more', 'initialDelaySeconds: 240 on the readiness probe only', 'A liveness probe with failureThreshold 30', 'Nothing: Kubernetes waits for the JVM automatically'], answer: 0,
      explain: '<p>A startup probe with 30 × 10 s allows up to 300 s; liveness and readiness only start after it succeeds, so liveness can keep its fast default settings.</p>' },
    { id: 'q6', type: 'mcq', prompt: 'A container exceeds its CPU limit during a burst. What happens?',
      choices: ['It is throttled: it gets less CPU time', 'It is killed with exit code 137', 'It is moved to another node', 'Its memory limit is raised'], answer: 0,
      explain: '<p>CPU limits are enforced by throttling. Memory limits are enforced by OOM kills (reactively, under memory pressure).</p>' },
    { id: 'q7', type: 'scenario', stem: '<p>During every rollout a few requests fail with 502. The app uses Spring Boot 4 (graceful shutdown on) and the default 30 s grace period; there is no preStop hook.</p>',
      prompt: 'What is the best fix?',
      choices: ['Add a preStop sleep (e.g. 10 s) and make terminationGracePeriodSeconds larger than preStop plus the shutdown phase', 'Turn graceful shutdown off', 'Set maxSurge to 0', 'Remove the readiness probe'], answer: 0,
      explain: '<p>Endpoint removal and SIGTERM happen in parallel, so some proxies still route to a pod that has stopped accepting. A preStop sleep delays SIGTERM until routing has caught up; Boot\'s Kubernetes guide recommends exactly this.</p>' },
    { id: 'q8', type: 'tf', prompt: 'Changing a ConfigMap that a pod consumes through environment variables updates those variables in the running pod.', answer: false,
      explain: '<p>False. Environment variables from a ConfigMap are not updated automatically and require a pod restart. Values mounted as files are updated eventually.</p>' },
    { id: 'q9', type: 'mcq', prompt: 'Which statement about Kubernetes Secrets is true by default?',
      choices: ['They are stored unencrypted in etcd; base64 is only an encoding', 'They are encrypted with the cluster\'s TLS key', 'Only the pod that uses a Secret can read it', 'They cannot be larger than 1 KiB'], answer: 0,
      explain: '<p>The docs: Secrets are "stored unencrypted" in etcd by default, and anyone with API access can read them. Enable encryption at rest and least-privilege RBAC.</p>' },
    { id: 'q10', type: 'mcq', prompt: 'A pod is deleted with the default settings and its preStop hook sleeps 10 s. How long does the application have after SIGTERM before SIGKILL?',
      choices: ['About 20 s, because preStop time counts against the 30 s grace period', '30 s, because the grace period starts at SIGTERM', '40 s', 'Unlimited: Kubernetes waits for the process'], answer: 0,
      explain: '<p>The grace period covers the preStop hook too, so 30 − 10 = 20 s remain for the drain. Raise <code>terminationGracePeriodSeconds</code> if the shutdown phase needs more.</p>' }
  ],
  flashcards: [
    { id: 'f1', front: 'Pod?', back: 'The smallest deployable unit: one or more containers scheduled together on one node, sharing network and storage. Disposable.' },
    { id: 'f2', front: 'Deployment → ? → Pods', back: 'Deployment → ReplicaSet (one per template version) → Pods. Old ReplicaSets kept for rollback: 10 by default.' },
    { id: 'f3', front: 'Service types?', back: 'ClusterIP (default, in-cluster), NodePort, LoadBalancer, ExternalName. Ingress is frozen; Gateway API is recommended for HTTP routing.' },
    { id: 'f4', front: 'Probe defaults?', back: 'periodSeconds 10, timeoutSeconds 1, failureThreshold 3, successThreshold 1, initialDelaySeconds 0; HTTP 200–399 = success.' },
    { id: 'f5', front: 'Liveness vs readiness vs startup: consequence of failure?', back: 'Liveness: restart. Readiness: removed from endpoints, keeps running. Startup: restart; liveness/readiness wait for its first success.' },
    { id: 'f6', front: 'CPU limit vs memory limit enforcement?', back: 'CPU: throttling. Memory: OOM kill (exit 137), reactively under memory pressure.' },
    { id: 'f7', front: 'RollingUpdate defaults and rounding?', back: 'maxSurge 25% rounded up; maxUnavailable 25% rounded down; both cannot be 0. Default strategy RollingUpdate; progressDeadlineSeconds 600; minReadySeconds 0.' },
    { id: 'f8', front: 'Shutdown sequence?', back: 'Terminating (grace 30 s) → preStop → SIGTERM; endpoints marked not ready in parallel → app drains → SIGKILL when the grace period ends.' },
    { id: 'f9', front: 'Spring Boot 4 probe endpoints?', back: '<code>/actuator/health/liveness</code> and <code>/readiness</code>, on by default; with <code>add-additional-paths</code> also <code>/livez</code> and <code>/readyz</code> on the main port.' },
    { id: 'f10', front: 'ConfigMap vs Secret?', back: 'ConfigMap: non-secret settings, ≤ 1 MiB, no encryption. Secret: credentials, base64 only, unencrypted in etcd unless encryption at rest is enabled. Env-var injection needs a restart to update.' }
  ],
  exercises: [
    { id: 'e1',
      prompt: '<p><strong>Write probes and a shutdown config</strong> for a Spring Boot 4 service that takes up to 90 s to start, must detect a hang within about 30 s, has a 25 s maximum request time, and sits behind a proxy that needs about 5 s to stop routing to a terminating pod.</p>',
      hint: '<p>Startup threshold × period must cover 90 s. Grace period must cover preStop plus the drain plus slack.</p>',
      solution: `<pre><code class="language-yaml">startupProbe:   { httpGet: { path: /livez,  port: 8080 }, periodSeconds: 10, failureThreshold: 12 }   # 120 s
livenessProbe:  { httpGet: { path: /livez,  port: 8080 }, periodSeconds: 10, failureThreshold: 3 }    # ~30 s
readinessProbe: { httpGet: { path: /readyz, port: 8080 }, periodSeconds: 5,  failureThreshold: 3 }
lifecycle: { preStop: { sleep: { seconds: 10 } } }   # ≥ the 5 s routing delay
terminationGracePeriodSeconds: 50                   # 10 + 25 + slack
# application.yaml
management.endpoint.health.probes.add-additional-paths: true
spring.lifecycle.timeout-per-shutdown-phase: 30s</code></pre><p>No external systems in liveness; decide deliberately whether anything shared belongs in readiness.</p>` },
    { id: 'e2',
      prompt: '<p><strong>Compute a rollout.</strong> For <code>replicas: 6</code>, give the bounds for (a) the defaults, (b) <code>maxSurge: 0, maxUnavailable: 1</code>, (c) <code>maxSurge: 2, maxUnavailable: 0</code>. Which option needs spare cluster capacity, and which reduces serving capacity?</p>',
      solution: '<p>(a) 25% of 6 = 1.5 → surge 2 (up), unavailable 1 (down): at least 5 available, at most 8 pods. (b) at least 5 available, at most 6 pods: no spare capacity needed, but capacity dips by one pod. (c) at least 6 available, at most 8: capacity never dips, but the cluster must fit 2 extra pods. Check with the calculator; in the simple model (c) takes 3 rounds of 2 new pods each (plus a final removal), (b) replaces one pod per round.</p>' },
    { id: 'e3',
      prompt: '<p><strong>Size the pod.</strong> Your JVM service needs a 600 MiB heap and about 350 MiB of non-heap memory (measured with NMT). Write <code>resources</code> and the JVM option, and say what CPU setting you would start with.</p>',
      solution: '<p>Total about 950 MiB, so set <code>requests.memory</code> and <code>limits.memory</code> to <code>1280Mi</code> (headroom for estimates) and <code>-XX:MaxRAMPercentage=47</code> (600 / 1280 ≈ 47%). Equal memory request and limit avoids being scheduled where the memory is not really there. For CPU, set a request that reflects normal use (for example <code>500m</code>); a CPU limit throttles bursts and changes the JVM\'s CPU count (lesson 9.3), so add one only after measuring start-up and throttling.</p>' }
  ],
  sources: [
    { kind: 'web', title: 'Pods', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/workloads/pods/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Deployments (strategy, maxSurge, maxUnavailable, revisionHistoryLimit, progressDeadlineSeconds)', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Service', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/services-networking/service/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Ingress (API frozen; Gateway recommended)', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/services-networking/ingress/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'ConfigMaps', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/configuration/configmap/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Secrets', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/configuration/secret/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Liveness, Readiness, and Startup Probes', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/workloads/pods/probes/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Configure Liveness, Readiness and Startup Probes', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Resource Management for Pods and Containers', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Pod Lifecycle (restart back-off)', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Termination of Pods', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/workloads/pods/pod-termination/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Container Lifecycle Hooks (sleep action)', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/containers/container-lifecycle-hooks/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Disruptions (PodDisruptionBudgets)', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/workloads/pods/disruptions/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Horizontal Pod Autoscaling (utilization relative to requests)', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Pod Security Standards', publisher: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/concepts/security/pod-security-standards/', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Actuator Endpoints: Kubernetes Probes (Spring Boot 4.2.0)', publisher: 'Spring', url: 'https://docs.spring.io/spring-boot/reference/actuator/endpoints.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Deploying to the Cloud: Kubernetes (preStop, grace period)', publisher: 'Spring', url: 'https://docs.spring.io/spring-boot/how-to/deployment/cloud.html', retrieved: '2026-12-08' },
    { kind: 'web', title: 'Spring Boot 3.4 Release Notes (graceful shutdown on by default)', publisher: 'Spring / GitHub wiki', url: 'https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.4-Release-Notes', retrieved: '2026-12-02' },
    { kind: 'note', title: 'Verified by running', note: 'No Kubernetes cluster or kubectl was available, so cluster behaviour is from the kubernetes.io docs (v1.37 site, 2026-12-08). The rollout frames and calculator use a JS model of the documented rounding and bounds, run with node on 2026-12-08 (3 replicas → 3/4, 4 → 3/5, 10 → 8/13; 4 with surge 1 / unavailable 0 → 4 replacements). The JVM limit behaviour quoted from lesson 9.3 was run in Podman with Temurin 25.0.5.1 on 2026-12-08.' }
  ]
});
})();
