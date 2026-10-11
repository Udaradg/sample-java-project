---
name: 07a-merge-arbiter
description: 'Deterministically scores the upstream reports (acceptance-check, edge-case review, behavior, QA, build, deployment, load test) against externalized weights and hard gates in scoring.json, then writes docs/agent_output/07-ship/verdict_<id>.md — Cleared or Blocked. Only place in the whole pipeline where a change is declared safe to ship. Use when asked whether a change is ready to merge, to score a story''s readiness, or to make the final ship/no-ship call.'
argument-hint: 'Nothing (processes every change with all upstream reports ready), or a specific story id such as JIRA-001'
---

# Merge Arbiter

Stage 07, first half — the only place in this pipeline authorized to declare a change safe
to ship. Scores the 04, 05 and 06 reports against externalized weights and hard gates in
[`scoring.json`](./scoring.json), fully deterministically.

**`docs/agent_output/03-development/`, `04-verify/`, `05-test-gate/` and `06-deploy/` are read-only
input.** Nothing here writes to them.

The QA and build inputs both come from stage 05's `test-report_<id>.md` (`Test Gate` and the
baseline-relative `Build`), read through `reviewGateFor()` in
`05a-test-scope-planner/scripts/lib/test-context.js`. The deployment and load inputs both come from
stage 06's `deploy-report_<id>.md` (`Deployment` and `Load Test`), read through `deployGateFor()` in
`06-deploy-monitor/scripts/lib/deploy.js`. Each pair counts as present only when its stage says
`PROCEED_TO_AUDIT` or a human `Accepted` an escalated developer hand-off — an `Assigned` (03 is
fixing it), `Escalated` or `ENVIRONMENT_BLOCKED` state keeps the story out of arbitration.

## How scoring works

`compute-score.js` is fully deterministic: four hard gates (acceptance-check `NOT_SATISFIED`, build
`Failed`, deployment not `Passed`, load test `Failed`) block regardless of score; otherwise a
weighted 0-100 score from edge-case review (25), behavior (25), QA (35) and load test (15 — 5 when
`Passed with warnings`, i.e. latency/throughput over budget with zero errors) is compared against a
priority-scaled threshold from `scoring.json` (keyed by the story's `Priority` field:
`Critical`/`High`/`Medium`/`Low`).

## The agent's role: narrative, and a narrow, never-silent override

Write `.github/.pipeline-context/merge/<id>.arbitration.json`: a plain-language `narrative` a
reviewer can read without opening all the upstream reports, and an `override` object defaulting to
`applied: false`. An override may only make a computed `Cleared` decision more conservative by
changing it to `Blocked`, evidence-cited — never the reverse, and never to clear a failed hard gate.

## Files

| Path | Purpose |
|---|---|
| `scripts/lib/arbiter.js` | Path resolution, upstream report parsing, story priority lookup |
| `scripts/compute-score.js` | Deterministic score/gate computation |
| `scripts/render-verdict.js` | Merges the score with the agent's arbitration into the verdict |
| `scripts/list-merge-workload.js` | CLI: every change and what it's still waiting on |
| `scoring.json` | Editable weights, hard gates, and priority-scaled thresholds |
| `templates/arbitration.schema.json` | Schema for the agent-authored narrative |

Zero dependencies, no `npm install`.

## Procedure

```powershell
cd .github/skills/07a-merge-arbiter
node scripts/list-merge-workload.js
node scripts/compute-score.js --story JIRA-001      # or --all
# ... read <id>.score.json, write <id>.arbitration.json ...
node scripts/render-verdict.js --all
```

## Constraints

- DO NOT recompute the score yourself or state a number that disagrees with
  `.github/.pipeline-context/merge/<id>.score.json` — that file is the fact; your narrative explains it.
- DO NOT set `override.applied: true` unless the computed decision is `Cleared`, the override is
  `Blocked`, and the reason cites specific upstream evidence.
- DO NOT create, edit, rename or delete anything in `docs/agent_output/03-development/`,
  `04-verify/`, `05-test-gate/` or `06-deploy/`.
- No `npm install` is needed.
