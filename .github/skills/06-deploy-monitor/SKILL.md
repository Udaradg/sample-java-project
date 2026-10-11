---
name: 06-deploy-monitor
description: 'Deploys a story''s change to a local Docker instance (application + PostgreSQL on a reused volume) from a throwaway git worktree, monitors health and logs, smoke-tests and load-tests it with k6 (in Docker), classifies the run against deploy.json budgets and hands runtime errors to 03_developer automatically. Latency/throughput over budget with zero errors are warnings for the 07 score only. Use to deploy a story locally, monitor a deployment for errors, or load-test a change.'
argument-hint: 'A story id such as JIRA-001'
---

# Deploy & Monitor

Stage 06 — between story testing (05) and Audit & PR (07). Proves the change **runs**: it builds,
starts on PostgreSQL, stays healthy, and survives concurrent load without errors.

Same pattern as every stage: **scripts collect and classify facts, the agent writes the load plan and
the narrative, scripts render.** The agent never decides a status.

## Files

| Path | Purpose |
|---|---|
| `deploy.json` | Ports, timeouts, load profile, **budgets**, log rules, environment-error patterns, jar prerequisites |
| `templates/docker-compose.deploy.yml` | The local deployment: `postgres` (reused named volume) + `app` (story image) |
| `k6/runner.js` | Static k6 script that interprets the load plan — smoke (each flow once) and load (all flows, weighted VUs) |
| `templates/load-plan.schema.json` / `.example.json` | The agent-authored load plan |
| `templates/narrative.schema.json` / `.example.json` | The agent-authored assessment and fix suggestions |
| `scripts/lib/deploy.js` | Paths, config, hand-off parsing, `deployGateFor()` (read by 03 and 07a) |
| `scripts/list-workload.js` | Every story: stage-05 gate, stage-06 progress and gate |
| `scripts/collect-deploy-scope.js` | `scope.json` + `scope.facts.md`: endpoints (changed ones flagged), diff, budgets, rounds |
| `scripts/validate-load-plan.js` | Schema, fingerprint, changed-endpoint coverage, data-safety rules → `plan-check.json` |
| `scripts/run-deploy.js` | Preflight → worktree build → image → compose up → health → smoke → monitor → load → logs → cleanup → teardown → `run.json` |
| `scripts/compute-result.js` | Deterministic classification → `result.json` |
| `scripts/render-report.js` | Report, developer hand-off (automatic), stage index |

Requirements: Node 18+, Docker (Desktop) running, `mvn` on PATH. The `postgres:16` and `grafana/k6`
images are pulled on first use. No `npm install`.

## Procedure

```powershell
cd .github/skills/06-deploy-monitor
node scripts/list-workload.js
node scripts/collect-deploy-scope.js --story JIRA-001
# read .github/.pipeline-context/deploy/JIRA-001/scope.facts.md, write load-plan.json
node scripts/validate-load-plan.js --story JIRA-001       # must print VALID
node scripts/run-deploy.js --story JIRA-001               # a few minutes: build, deploy, monitor, load, teardown
node scripts/compute-result.js --story JIRA-001
# read result.json, write narrative.json
node scripts/render-report.js --story JIRA-001
```

## Classification (compute-result.js — never re-decided by the agent)

| Outcome | Examples | Goes to |
|---|---|---|
| **Issue** (`DEP-nn`) | build/image failure, startup crash or timeout, smoke step wrong status, health not UP, container died, 5xx / transport errors / unexpected-status rate over budget under load, ERROR or exception log lines | `03_developer` automatically (`rework_<id>.md` `Assigned`) |
| **Warning** (`W-nn`) | p95/p99 latency or throughput over budget with no errors, cleanup incomplete, teardown failed | the 07 score only |
| **Environment** | Docker not running, port in use, volume already used by a running container, image pull/network failure, `mvn` missing, diff no longer applies, a **pre-existing** missing jar prerequisite | a human — `ENVIRONMENT_BLOCKED`, nothing handed off |

`Deployment`: `Passed` · `Failed` · `Not Run`. `Load Test`: `Passed` · `Passed with warnings` · `Failed` · `Not Run`.
`Next Step`: `PROCEED_TO_AUDIT` · `REWORK_RECOMMENDED` · `ENVIRONMENT_BLOCKED`.

## Rework loop

The hand-off round counter is **shared with stage 05** (`max_rework_rounds` in
`05g-coverage-reporter/scoring.json`, 3). Above it the hand-off is `Escalated` and a human decides
(revise the plan, `Assigned` for one more round, or `Accepted` — 07 then still blocks on its
deployment hard gate). A hand-off is bound to the diff fingerprint; a later clean run closes it.

## Constraints

- Never deploy, build or run anything from the real working tree — only `run-deploy.js`'s worktree.
- Never edit `deploy.json` budgets, `scope.json`, `plan-check.json`, `run.json`, `result.json`,
  `handoff.json`, the report or the hand-off to change an outcome — re-run the script.
- The PostgreSQL volume is reused: load plans may only mutate rows they created, every POST must be
  cleanable through `cleanup`. `validate-load-plan.js` enforces both.
- Never put a 5xx status in `expect_status` (the schema forbids it) or drop a changed endpoint to
  avoid a failure. A load plan that is itself wrong (wrong URL or field) may be fixed and re-validated;
  a product failure may not be planned around.
