# Test Executor — Reference

## 0. Triage (`--triage`)

Runs before any story test exists: BASELINE (HEAD, existing suite) and GREEN (HEAD + change,
existing suite, `mvn verify`, no JaCoCo), plus the dependency trees → `triage.json`. No matrix is
needed. 05g `compute-coverage.js --triage` decides whether the story tests are written at all.

## 1. The three runs

```text
BASELINE  worktree @ HEAD                       mvn test   (failures ignored, all recorded)
          + mvn dependency:tree                 -> "before" dependencies
RED       same worktree + new test sources      mvn test -Dtest=<new classes>
          (all classes together; if any cannot compile on the old code, one class at a time)
GREEN     worktree @ HEAD + git apply change    mvn jacoco:prepare-agent verify jacoco:report
          + new test sources                    (failures ignored, all recorded)
          + mvn dependency:tree                 -> "after" dependencies
```

All Maven calls run with `-B -q -Dstyle.color=never -Dmaven.test.failure.ignore=true`, so every test
result is collected from `target/surefire-reports/TEST-*.xml` even when tests fail. The exit code then
only reflects compile/package problems.

## 2. Statuses recorded per test

| Status | Meaning |
|---|---|
| `PASS` | ran and passed (a parameterized test passes only if every invocation passes) |
| `FAIL` | assertion failed |
| `ERROR` | exception, or a class-level error (e.g. a container that would not start) |
| `COMPILE_ERROR` | the test class does not compile against that code (red run only — counts as failing there) |
| `SKIPPED` | JUnit skipped it (e.g. `@Testcontainers(disabledWithoutDocker = true)`), or a `requires: ["docker"]` case without Docker |
| `NOT_RUN` | no result exists — the code could not be built/tested |

## 3. Existing tests — baseline-relative

Every existing test is compared old vs new:

| Outcome | Before → after | Counts against the change? |
|---|---|---|
| `still-passing` | PASS → PASS | no |
| `regression` | PASS → FAIL/ERROR | **yes** (05g splits declared `expected_breaking_tests` into *stale tests*) |
| `pre-existing-failure` | FAIL → FAIL | no — reported for information |
| `fixed` | FAIL → PASS | no — reported as good news |
| `removed` | present → absent | yes |
| `added-by-change` / `removed-by-change` | the diff itself added/removed the test | no |

This is why a broken Docker or an old failing actuator test no longer blocks every story.

## 4. Build stages (green run)

| `build.stage` | Meaning |
|---|---|
| `complete` | compiled, tests ran, packaged (`mvn verify` exit 0) |
| `build-failed` | tests ran but a later phase failed |
| `main-compile-error` | the change does not compile → nothing can be verified |
| `test-compile-error` | existing tests no longer compile against the change |
| `new-tests-do-not-compile` | **authoring error** — fix the new tests (not a product failure) |
| `patch-apply` | the diff no longer applies to HEAD |
| `timeout` | exceeded `--timeout-min` (default 30) |

## 5. Metrics contract (`target/test-metrics/*.json`)

Performance/reliability tests may write one JSON file per measurement **before** asserting, so the
old and the new code can be compared even when the assertion fails:

```json
{ "name": "Payload of GET /api/v1/employees with 2000 rows", "unit": "KB", "value": 4.896,
  "lowerIsBetter": true, "budget": 50, "test": "Jira001PerformanceTest" }
```

`name` must be identical on old and new code (it is the join key). `budget` is optional: a value that
got worse but stays inside its budget is reported as *within budget*, not as a regression. The test
runs from the worktree root, so `Paths.get("target", "test-metrics")` is correct. Java helper: 05e
reference §5.

## 6. Changed-line coverage

JaCoCo's line data (`target/site/jacoco/jacoco.xml`) is intersected with the lines the diff **added**
under `src/main/java`. Lines JaCoCo does not consider executable (blank, comments, braces, field
declarations) are ignored. If the JaCoCo plugin cannot be resolved (offline machine), the green run
is repeated without it and coverage is reported as unavailable — it is excluded from the score, never
faked.

## 7. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `git worktree add failed … Filename too long` | Deep paths on Windows. Worktrees are created under `%TEMP%\pipeline-test-exec` with `core.longpaths=true`; set `TEST_EXEC_WORKTREE_DIR` to an even shorter folder if needed. |
| Testcontainers: `Could not find a valid Docker environment` while `docker` works | Testcontainers 1.20.x cannot talk to Docker Engine 29+. Upgrade Testcontainers, or mark such tests `@Testcontainers(disabledWithoutDocker = true)` + `requires: ["docker"]` so they show as SKIPPED. |
| `the test sources changed after validation` | Re-run `05a validate-matrix.js` — the executor only runs what was validated. |
| Every new test is `NOT_RUN` | See `build.stage` — usually `main-compile-error` (the change does not compile). |
| A red run took several Maven invocations | Some new classes do not compile on the old code; they are run one at a time (expected when tests use new types). |
| Leftover worktrees | `git worktree list`, then `git worktree prune`; `--keep` leaves them on purpose. |
