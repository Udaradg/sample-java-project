---
name: 05g-coverage-reporter
description: 'Decides at triage whether story tests are needed at all, scores executed story tests into JIRA story completion % (is every acceptance criterion proven?), six category scores and one weighted overall %, decides PROCEED_TO_AUDIT or REWORK_RECOMMENDED, renders the human-friendly test report with SVG charts, and writes the developer hand-off that assigns issues to 03_developer automatically (no human approval) with suggestions, the 02 plan and the 04 analysis. Use to score a story''s test results, render the stage-05 report, or hand issues to the developer.'
argument-hint: 'A story id such as JIRA-001, or --all'
---

# Coverage Reporter

Stage 05: **triage decision, numbers, decision, report, automatic developer hand-off.**

## Files

| Path | Purpose |
|---|---|
| `scripts/compute-coverage.js` | `--triage`: are story tests needed at all? · full: deterministic scoring, decision and the numbered issue list → `test-exec/<id>/coverage.json` |
| `scripts/render-report.js` | `test-report_<id>.md` (full or triage), `charts/<id>-*.svg`, the developer hand-off `rework_<id>.md` + `handoff.json`, the stage README index |
| `scripts/lib/svg.js` | Zero-dependency chart drawing (gauges, donuts, bars, old-vs-new) |
| `scoring.json` | **Policy**: weights, threshold (75), credits, penalties, hard rules, rating bands |
| `templates/narrative.schema.json` / `.example.json` | The agent's plain-language assessment |
| `reference.md` | Triage policy, formulas, statuses, report anatomy, the automatic hand-off loop |

Uses the shared library in `05a-test-scope-planner/scripts/lib/test-context.js`. Zero dependencies.

## Procedure

```powershell
cd .github/skills/05g-coverage-reporter
node scripts/compute-coverage.js --story JIRA-001 --triage   # first round only, after 05b --triage
node scripts/compute-coverage.js --story JIRA-001
# read .github/.pipeline-context/test-exec/JIRA-001/coverage.json, then write narrative.json
node scripts/render-report.js --story JIRA-001
```

## Outputs

| File | For |
|---|---|
| `docs/agent_output/05-test-gate/test-report_<id>.md` | everyone — the complete report |
| `docs/agent_output/05-test-gate/rework_<id>.md` | 03_developer — the developer hand-off, assigned automatically whenever rework is needed |
| `.github/.pipeline-context/test-exec/<id>/handoff.json` | the same hand-off, machine-readable (also locks the tests for re-verification and snapshots the round) |
| `.github/.pipeline-context/test-exec/<id>/handoff-history.json` | every round passed to 03_developer and how it was resolved — shown in section 7 of every report |
| `docs/agent_output/05-test-gate/charts/<id>-*.svg` | embedded charts |
| `docs/agent_output/05-test-gate/README.md` | stage index (regenerated) |

## Constraints

- DO NOT hand-edit `coverage.json`, the report, the charts or the index — re-render instead.
- DO NOT change `Status` in `rework_<id>.md`. The renderer sets `Assigned` automatically (no human
  approval), `Escalated` after `max_rework_rounds`, and `Closed` when a later diff proceeds; only a
  human sets `Accepted` (or `Assigned` again) on an escalated hand-off, and the renderer keeps it.
- The narrative explains the numbers; it never restates a different number or softens a FAILED result.
- Change `scoring.json` deliberately, as policy — never to move one story over the line.
