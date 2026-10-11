# Coverage Reporter — Reference

## 0. Triage — are story tests needed at all?

In the first round (no `test-matrix.json` yet), `05b run-tests.js --triage` builds the new code and runs only the **existing** suite on the old and the new code; `compute-coverage.js --triage` then applies `scoring.json` → `triage.stop_before_writing_tests_when`:

| Condition | Default | Why |
|---|---|---|
| `build_broken` — the change does not build or its tests do not compile | stop | nothing can be measured |
| `existing_tests_newly_fail` — an existing test passes on old, fails on new | stop | the change broke working behaviour |
| `acceptance_not_satisfied` — 04 found an AC not met | stop | the story is not done |
| `behavior_changed` — 04 found changes outside the plan | stop | unexplained behaviour change |
| `edge_case_gaps` — 04 reported gaps | continue | gaps are suspicions; the story tests settle them |

**Stop** → `TRIAGE: ISSUES FOUND`: **no story tests are written**; coverage.json is written in `mode: "triage"` (completion and overall *not measured*) and the story is handed to 03_developer. **Continue** → `TRIAGE CLEAN`: the agent writes the story tests.

## 1. From results to numbers

### Test case result

| Result | When | Credit |
|---|---|---|
| ✅ `VERIFIED` | passes on the new code **and** behaved as `expect_old` predicted on the old code (`ANY` = no prediction) | 1.0 |
| ⚠️ `WEAK` | passes on the new code but the old-code prediction did not hold (or could not be observed) | 0.5 |
| ❌ `FAILED` | fails / errors / does not compile on the new code | 0 |
| ⏭️ `SKIPPED` | could not run here (e.g. no Docker) | 0 |
| ⛔ `NOT_RUN` | no result (the new code could not be built) | 0 |

### Acceptance criterion status

| Status | When | AC credit |
|---|---|---|
| ✅ `VERIFIED` | every case covering it is VERIFIED | 100% |
| ❌ `FAILED` | any covering case FAILED | 0% |
| 🟡 `PARTIAL` | no failures, but some WEAK/SKIPPED/NOT_RUN | mean of case credits |
| ⚪ `NOT_VERIFIED` | nothing covering it passed | 0% |

**JIRA Story Completion % = mean AC credit.** It is 100% only when every AC is VERIFIED — that is the
answer to "is the JIRA story 100% complete?".

### Category scores (0–100)

| Category | Weight | Score |
|---|---|---|
| 🎯 Story acceptance | 50 | JIRA story completion % |
| 🧱 Regression & build | 15 | 100 − 25 × unexpected regressions − 10 × stale tests − 10 × removed tests; **0** if the patched project cannot be built and tested |
| 🔐 Security | 15 | security cases × 0.7 + static score × 0.3 (static = 100 − 50/25/10/3 per critical/high/medium/low finding in the change) |
| ⚡ Performance | 10 | performance cases × 0.7 + metric comparison × 0.3 (100 − 25 per regressed metric) |
| 🛡️ Reliability & compatibility | 5 | reliability cases |
| 🧬 Changed-code coverage | 5 | min(100, covered changed lines % ÷ 80 × 100) |

A category with no evidence (declared not applicable, coverage unavailable) is **n/a**: it is left
out and its weight is shared proportionally by the others. Story acceptance is never n/a.

**Overall % = Σ(weight × score) ÷ Σ(weights of applicable categories).**

### The decision

`REWORK_RECOMMENDED` when triage found issues (§0), **overall < 75%** (`rework_threshold`), or when a hard rule fires:

| Hard rule (`scoring.json` → `hard_rules`) | Why |
|---|---|
| `any_acceptance_criterion_failed` | the story is not done, whatever the average says |
| `build_broken` | the patched project cannot be built/tested, or existing tests newly fail (incl. stale tests) |
| `new_critical_or_high_security_finding` | in the lines the change added |
| `critical_test_case_failed` | a case the agent marked critical failed |

Otherwise `PROCEED_TO_AUDIT`. Set a hard rule to `false` to make the decision threshold-only.

`Test Gate` = Passed when the next step is PROCEED_TO_AUDIT. `Build` = Passed when the patched
project compiles, tests run, and no existing test newly fails or disappears. Agent 07 reads both.

## 2. The report (`test-report_<id>.md`)

1. Banner — answers "is the JIRA story 100% complete, and can it proceed?" in one paragraph
   (GitHub alert colours: TIP green, WARNING amber, CAUTION red)
2. **At a glance** — completion %, overall %, Test Gate, Build, Next Step, Developer Hand-off, fingerprint
   (07 parses these fields — keep the labels), plus the two gauges
3. §1 Is the story 100% complete? — AC donut + table AC → cases → old→new (🔴→🟢) → status → bar
4. §2 Scorecard — bar chart with the 75% line + table with weights and points + rework reasons
5. §3 Test results — stacked chart; one table per category; failure details; static security scan and
   pre-existing posture; performance old-vs-new chart and table; 04 gaps settled by execution
6. §4 Regression & build — existing tests before/after donut, regressions, stale, pre-existing, fixed, dependencies
7. §5 Changed-code coverage — per file, with the line numbers no test reached
8. §6 Assessment — the agent's narrative (the only agent-written section)
9. §7 **Hand-off to 03_developer** — states explicitly that (and what) this agent passed to the developer: issues, suggestions, 02 plan, 04 analysis, the re-verification rule; flow diagram
10. §8 Run details, legend

Charts are SVG files on white cards, so they read the same on light and dark themes.

## 3. The automatic developer hand-off (no human approval)

```text
05 decides REWORK_RECOMMENDED (triage issues, overall < 75%, or a hard rule)
   │
   ├─► rework_<id>.md + handoff.json   Status: Assigned   (round N)  — automatic
   │      issues ISS-01… (evidence, failing test, related AC/gap, suggested fix)
   │      + 05 suggestions (narrative) + 02 plan + 04 analysis + the acceptance criteria
   │
   ├─► 03_developer: create-worktree.js --rework (current diff re-applied, issues listed)
   │      fixes within the plan → finalize → dev-notes.reworkItemsAddressed (one per ISS)
   │      → new diff fingerprint
   │
   ├─► 04 re-checks the new diff
   └─► 05 re-runs — the SAME tests (validate-matrix.js lock) → PROCEED: hand-off Closed
                                                            → still failing: round N+1 Assigned
                                                            → round > max_rework_rounds: Escalated (human)
```

- **Suggestions are attached to issues** by matching `narrative.recommendations[].refs` with each issue's refs (TC ids, AC ids, gap ids, test names, rule ids). Write refs precisely.
- The hand-off never asks for new unit tests. Changed-code coverage stays information for reviewers.
- **History:** every assignment is appended to `handoff-history.json`; section 7 of every later report lists each round (diff, found by, issues passed, outcome), and the at-a-glance row says how many hand-offs led here. A closed `rework_<id>.md` is re-rendered from the round's snapshot, so it stays the record of what the developer was given.
- The hand-off is bound to the **diff fingerprint** it was raised against; 03 acts only on an `Assigned` hand-off for the current diff; 06 deploys (and 07 arbitrates) only when the gate is `PROCEED` or `ACCEPTED_AS_IS`.
- **Test lock:** `handoff.json` records the fingerprints of the test sources and the matrix. While the hand-off is open, `validate-matrix.js` refuses any change to them unless `--allow-test-changes "<reason>"` is given (only for a test that is itself wrong); the reason is shown in the report.
- **Escalation** after `max_rework_rounds` (3, **shared with stage 06's deployment hand-offs**): the automatic loop stops; a human sets `Assigned` (one more round) or `Accepted` (continue to 06 as it is), or revises the plan. The renderer keeps that human value on re-renders of the same diff. `handoff.auto_assign_to_developer: false` makes every hand-off escalate instead of assigning.

Review-gate states (`reviewGateFor()` in the shared library): `NO_REPORT`, `STALE`, `REWORK_ASSIGNED`, `ESCALATED`, `ACCEPTED_AS_IS`, `PROCEED`.

## 4. Writing `narrative.json`

Read `coverage.json` first. Then, per `templates/narrative.schema.json`:

- `summary` — 3–5 sentences for a product owner: complete or not, what was proven, what is still wrong.
- `key_findings` — each traceable to a TC id, AC, gap, regression or rule id.
- `recommendations` — one concrete code fix each, prioritized, with `refs` naming the issues it
  resolves; they are attached to those issues in the developer hand-off. Never recommend writing new
  unit tests.
- `residual_risks` — what this run could not prove (H2 vs PostgreSQL, skipped levels, in-process timings).

Never restate a number differently from `coverage.json`, never call a FAILED case acceptable, never
decide the next step — the scripts did.
