# Phase 4 notes — group g9 (lessons 9.1–9.4, module M9, all NEW)

Date: 2026-12-08 (retrieval date for every source fetched in this group).
Tools: Temurin 25.0.5.1 (`$USERPROFILE/.jdks/jdk-25.0.5.1+2`), Maven 3.9.6 (run with JAVA_HOME = JDK 25), Git 2.45.1 (Windows),
Podman 5.7.1 (machine `podman-machine-default` was **already running**: WSL, Fedora 43, cgroup v2, 6 CPUs, 2 GiB), node.
Gradle and kubectl are not installed: Gradle content comes from docs.gradle.org (9.9.3) only; Kubernetes content from kubernetes.io only.
Programs live in `SCRATCH/verify/g9/<lesson>/` (SCRATCH = the session scratchpad named in AUTHORING.md). Downloaded Kubernetes doc sources are in `SCRATCH/dl_g9/`.

## Files written
- `content/lessons/m09/9.1.js`, `9.2.js`, `9.3.js`, `9.4.js`
- `_research/phase4/glossary-g9.json` (37 terms; `maven-bom` duplicates g8's key with the identical definition, so the merge just unions the lesson lists)
- No bespoke simulator. Widgets used: stepper (9.1 resolution, 9.2 commit graphs, 9.3 layer cache, 9.4 rollout), decision (9.1 scopes, 9.2 workflow, 9.4 probe placement), calc (9.3 memory budget, 9.4 rollout bounds), codecompare (9.1 notes' test POM, 9.3 Dockerfile with the notes' flags).

## Validation
- `node tests/validate-lessons.js --glossary _research/phase4/glossary-g9.json 9.1 9.2 9.3 9.4` → 4/4 valid.
- `NODE_PATH=SCRATCH/e2e/node_modules node tests/e2e/lessons.test.js 9.1 9.2 9.3 9.4` → 36/36 passed (360 px and 1280 px, quizzes 100%).
- Stepper frames screenshot-checked at 360 and 1280 px (`SCRATCH/g9shots/`); the 9.4 pod frame was narrowed to a 400-unit viewBox for legibility.

## 9.1 Maven & Gradle
Sources added (all retrieved 2026-12-08 unless noted):
- https://maven.apache.org/guides/introduction/introduction-to-the-lifecycle.html — 3 lifecycles, default phases, jar bindings, "preferred phase … mvn verify".
- https://maven.apache.org/guides/introduction/introduction-to-dependency-mechanism.html — nearest definition, first declaration tie-break, scopes + transitivity table, dependencyManagement beats mediation, import scope/BOM rules (first imported BOM wins), exclusions/optional.
- https://maven.apache.org/guides/mini/guide-reproducible-builds.html — definition, `project.build.outputTimestamp`, on by default since Maven 3.10.0, `artifact:compare`.
- https://maven.apache.org/tools/wrapper/ — files, types (only-script default), SHA-256 options, wrapper 3.3.4.
- https://maven.apache.org/docs/history.html — 3.10.2 (2026-11-18), 3.9.16; Maven 4 still 4.0.0-rc-7 (2026-09-24), not GA.
- https://docs.gradle.org/current/userguide/build_lifecycle.html, base_plugin.html, java_library_plugin.html, graph_resolution.html ("by default, selects the highest version"), platforms.html (platform vs enforcedPlatform), viewing_debugging_dependencies.html (dependencyInsight, "By conflict resolution: between versions …"), gradle_wrapper.html, dependency_versions.html (strictly syntax). Docs version 9.9.3.
- Reused Phase 2 (2026-12-02): Surefire junit-platform page, Maven Central metadata (mockito-inline last 5.2.0, Surefire 3.6.1, JUnit 6.1.3, Mockito 5.25.0).

Verification (`verify/g9/9.1`, separate local repo `m2repo/`):
- lib-x 1.2/1.5, lib-a, lib-b, lib-c, lib-d, app. `dependency:tree -Dverbose` → `(demo.g9:lib-x:jar:1.5:compile - omitted for conflict with 1.2)`; non-verbose tree omits the 1.5 line entirely.
- Running app: `A uses lib-x 1.2` then `java.lang.NoSuchMethodError: 'java.lang.String demo.X.newFeature()'`.
- `app-pinned` (dependencyManagement 1.5): `lib-x:jar:1.5:compile (version managed from 1.2)`; both lines print with 1.5.
- Same depth: lib-a first → 1.2 wins; lib-d first → 1.5 wins.
- `app-enforcer` (maven-enforcer-plugin 3.5.0, requireUpperBoundDeps): BUILD FAILURE "Require upper bound dependencies error for demo.g9:lib-x:1.2 …" with both paths.
- `bom` + `app-bom` (import scope): resolves lib-x 1.5 with no version in the app POM.
- `mvn verify` default bindings in Maven 3.9.6: resources 3.3.1, compiler 3.11.0, surefire 3.2.2, jar 3.3.0.
- A minimal Spring Boot 4.2.0 app (`verify/g9/9.3/bootlayers`) packaged 20 dependency jars (used for the "20 jars" sentence).

Uncertain: `junit-platform-surefire-provider` deprecated in Platform 1.3 / discontinued 1.4 — still search-snippet only (Phase 2 E); shown in `<span class="uncertain">`.
Not executed: every Gradle command and output (marked in the lesson).

## 9.2 Git workflows & PR hygiene (Git mechanics only; review → 21.1 per OUTLINE decision 5)
Sources added: git-scm.com Pro Git Rebasing; Pro Git Contributing to a Project (commit guidelines); git-bisect, git-push (--force-with-lease, --force-if-includes), git-reflog docs; trunkbaseddevelopment.com; dora.dev trunk-based capability; nvie.com GitFlow + 2020 note; docs.github.com GitHub flow; google.github.io/eng-practices small-cls and cl-descriptions. All 2026-12-08.

Verification (`verify/g9/9.2`, fixed identities/dates so SHAs repeat):
- `demo.sh`: default branch with no config → `refs/heads/master` + hint "subject to change". Start C1 3a22002, C2 b121841, C3 046dc9a, C4 ace7e28, F1 0f87270, F2 c778e06. Merge --no-ff → edbbf1e, parents ace7e28 c778e06. Rebase → F1′ b813338, F2′ 3e1ca2d, linear. Squash → eda015a, one parent; `git branch -d feature` → "not fully merged".
- `demo2.sh` (bare origin, Alice, Bob): plain push after rebase → `! [rejected] … (non-fast-forward)`; after `--force`, Bob `## feature...origin/feature [ahead 2, behind 2]`, graph with two F1s (0ecabfb old, eba81e4 new); stale `--force-with-lease` → `! [rejected] … (stale info)`.
- `demo3.sh`: 64 commits, bug from commit 37, `git bisect run` → 31, 15, 7, 3, 1, 0 left; test ran 6 times; first bad = commit 37.
- Note: one run of demo.sh hung at `git add` inside a directory named `squash` (probably a lock left by an interrupted run); renamed to `squashdemo` and it ran normally. The first bisect attempt produced only 37 commits (identical content for 38–64 → "nothing to commit"); fixed by writing the commit number to a file.

Uncertain: none stated as fact without a source. The decision-tree advice combines the sources' guidance (REC).

## 9.3 Containers for Java
Sources added: docs.docker.com build/cache, build/cache/optimize, build/building/multi-stage, build/building/best-practices; docs.podman.io podman-run; Oracle java man page JDK 25 (MaxRAMPercentage 25 / InitialRAMPercentage 1.5625 / MinRAMPercentage 50, MaxRAM, UseContainerSupport, ActiveProcessorCount, Xss 1024 KB Linux x64, code cache 240 MB, MaxMetaspaceSize unlimited); GC tuning guide 25 Ergonomics (server-class ≥ 2 CPUs and ≥ 1792 MB; heap 1/64 and 1/4); jlink and jdeps man pages JDK 25; Spring Boot 4.2.0 efficient-images, dockerfiles, buildpacks, maven-plugin build-image ("build and run as non-root users"); OpenJDK GitHub mirror (source tree per tag); Red Hat Developer article on cgroups v2 (2025-11-27); Jib README (GitHub); Kubernetes Pod Security Standards (runAsNonRoot). All 2026-12-08.

Verification:
- Pulled `docker.io/library/eclipse-temurin:25-jdk-alpine` (311 MB, Temurin 25.0.5.1+2, same build as the local JDK) and `alpine:3.22` (8.6 MB). Image runs as `uid=0(root)`; no `jmods` directory, jlink still works.
- `-XshowSettings:system` in `-m 2g`: Provider cgroupv2, Memory Limit 2.00G, Effective CPU Count 6.
- PrintFlagsFinal (MaxHeapSize / GC): 2g → 536870912 G1; 2g + MaxRAMPercentage=75 → 1610612736 G1; 1g → 268435456 Serial; 512m → 134217728 Serial; 256m → 132120576 Serial; 200m → 104857600; 128m → 67108864; 2g -UseContainerSupport → 2082471936 G1; --cpus=2 → G1, ParallelGCThreads 2, CICompilerCount 2; --cpus=1 → Serial; --cpus=1.5 → Effective CPU 2; --cpus=0.5 → 1, Serial; --cpu-shares=512 → 6 CPUs, G1.
- `Hog.java` (96 MiB direct buffers + 16 MiB heap chunks) in `-m 512m --memory-swap 512m`: MaxRAMPercentage=75 → OOME "Java heap space" after "heap held 320 MiB", exit 1, OOMKilled=false; -Xmx512m → exit 137, OOMKilled=true after "heap held 384 MiB", no Java error.
- `jlinkdemo/`: jdeps → `java.base,java.logging,java.net.http`; runtime 56.1 MB vs 250 MB JDK; image 67.3 MB; runs as uid 10001; in 1 GiB with 75% → maxMemory 742 MiB. `podman history`: runtime layer 58.7 MB, adduser 10.8 kB, app.jar 3.58 kB. After a code change: stage-1 javac/jdeps/jlink re-ran, final runtime layer cache hit; `Dockerfile.ordered` (jlink in its own stage) → jlink cache hit.
- JDK 25 local: PermSize, MaxPermSize, UseConcMarkSweepGC, PrintGCDateStamps, PrintHeapAtGC, PrintTenuringDistribution → "Unrecognized VM option", JVM not created (exit 1); PrintGCDetails → deprecation warning, maps to -Xlog:gc*. `jlink --list-plugins`: `--compress` accepts zip-0…zip-9 (default zip-6).
- Spring Boot 4.2.0 jar (9.2 MB): `list-layers` → dependencies, spring-boot-loader, snapshot-dependencies, application; `extract --layers` → dependencies 8.7 MB, application 4 kB; `help extract` shows --launcher/--layers/--destination; the extracted app started ("Started App").
- `eclipse-temurin:25-jre-alpine` tag confirmed with `podman manifest inspect` (not pulled); `-Xlog:gc*:stdout` checked in the Alpine image.
- Version facts from the OpenJDK tree (via `gh api`): `osContainer_linux.cpp` present at jdk-10+46, absent at jdk-9+181; `cgroupV2Subsystem_linux.cpp` present at jdk-15-ga, absent at jdk-14-ga (the 8230305 commit is dated 2019-11-07 but is not in the jdk-14-ga tree).

Uncertain (marked in the lesson): JDK 8u191 container-support backport (search snippets only); whether to set CPU limits for JVM services (no primary source found). Backports of cgroup v2 to 11.0.16 / 8u372 come from the Red Hat article (vendor, not OpenJDK release notes).
Not executed: `spring-boot:build-image` (Buildpacks) and Jib.
Discrepancy: the fetched jlink man page summary said `--compress` takes 0/1/2, but the JDK 25 tool lists zip-0…zip-9; the lesson does not teach `--compress` values.

## 9.4 Kubernetes essentials
Sources added (kubernetes.io, site version v1.37; read from the Markdown sources on github.com/kubernetes/website because the rendered Deployment page was truncated by the fetch tool): Pods, Deployments, Service, Ingress, ConfigMaps, Secrets, Probes (concept), Configure probes (task), Resource Management, Pod Lifecycle, Termination of Pods, Container Lifecycle Hooks, Disruptions, Horizontal Pod Autoscaling, Pod Security Standards. Spring Boot 4.2.0: Actuator endpoints (Kubernetes probes, "should not depend on health checks for external systems", judgement call on readiness, all-unready → no connections), how-to Deploying to the Cloud (preStop sleep, K8s 1.32+ native sleep, grace period). Phase 2: Boot 3.4 release notes (graceful shutdown default), D5 (Boot 3.x probes only on K8s).

OUTLINE decision 8: maxSurge/maxUnavailable default 25% confirmed from deployment.md lines "The default value is 25%" (maxUnavailable rounds down, maxSurge rounds up); "at least 75% … at most 125%"; 3 replicas → "at least 3 … at max 4"; 4 replicas → "between 3 and 5". Also confirmed: default strategy RollingUpdate, revisionHistoryLimit 10, progressDeadlineSeconds 600, minReadySeconds 0. No cluster run was possible.

Verification: `verify/g9/9.4/rollout.js` (node) — a model of the documented rounding and bounds; outputs: (4,1,0) → 5 steps, 4 replacements, available always 4, total ≤ 5; (4,25%,25%) → S1 U1; (3,25%,25%) → S1 U0; (10,25%,25%) → S3 U2; (6,25%,25%) → S2 U1; (6,0,1) and (6,2,0) used in exercise e2. The lesson embeds the same function for the stepper and calculator.

Uncertain / simplified: the model's timing (a new pod is ready one step after creation; no minReadySeconds) is labelled "simplified model". CPU-limit advice marked uncertain. `spring.lifecycle.timeout-per-shutdown-phase` default is **not** stated (Phase 2 E5 uncertain); examples set it explicitly (20s/30s).

## Fetch failures (all logged; none skipped silently)
1. https://bugs.openjdk.org/browse/JDK-8146115 — HTTP 403. Replaced by the OpenJDK source tree check via GitHub API.
2. https://www.oracle.com/java/technologies/javase/10-relnote-issues.html — HTTP 403.
3. https://jdk.java.net/10/release-notes — HTTP 403.
4. https://mail.openjdk.org/pipermail/hotspot-dev/2018-May/032383.html — HTTP 403 (8u backport thread). 8u191 therefore stays uncertain.
5. https://openjdk.org/jeps/493 — HTTP 403. The lesson only states what was observed (no jmods in the Temurin image, jlink worked) and does not cite JEP 493.
6. https://kubernetes.io/docs/concepts/workloads/controllers/deployment/ — fetch returned only the first 100 k characters (Strategy section missing); worked around by reading the page's Markdown source on GitHub.
7. https://docs.gradle.org/current/userguide/dependency_resolution.html — fetched, but the overview had no conflict rules; used graph_resolution.html instead.
8. https://docs.docker.com/build/cache/ — fetched, but no ordering guidance; used build/cache/optimize/ instead.

## Open questions
1. Catalog titles: 9.2 is "Git workflows & code review practice" in `content/catalog.js`, but OUTLINE decision 5 moves review to 21.1; the lesson is titled "Git workflows & pull-request hygiene". 9.1 and 9.3 lesson titles are also slightly different from the catalog's `t`/`full`. The catalog owner may want to align them.
2. Local leftovers outside the repo the user may want to clean up: Podman images `eclipse-temurin:25-jdk-alpine` (311 MB), `alpine:3.22`, `localhost/g9-jlink-demo`, `localhost/g9-ordered`; Maven repo `SCRATCH/verify/g9/9.1/m2repo` (includes Spring Boot 4.2.0 dependencies). Nothing was removed by this agent.
3. CPU limits for JVM services: worth a primary source (e.g. a JDK or Kubernetes doc statement) before giving firmer advice in 9.4/9.5.
