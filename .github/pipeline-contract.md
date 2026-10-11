# Pipeline Contract

This file is the single contract for the eight-agent brownfield development pipeline. Agent and
skill prose must defer to it when describing workload eligibility, status transitions, output
ownership, or release authority.

## Ownership

| Agent | Reads | Writes |
|---|---|---|
| `01_architect` | Source and Maven metadata | `01-architecture/` and the knowledge graph |
| `02_story-analyst` | JIRA story register and architecture outputs | `02-story-analysis/` |
| `03_developer` | Approved implementation plans and stage-05/06 developer hand-offs (assigned automatically) | `03-development/` |
| `04_existing-app-test-agent` | Development reports and their evidence chain | `04-verify/` |
| `05_additional-test-execution` | Development reports, the story, the plan, 04 edge-case gaps, the existing test suite | `05-test-gate/` and `.pipeline-context/test-exec/` |
| `06_deploy-and-monitor` | Development diffs that passed stage 05, the story, the plan, 04/05 context | `06-deploy/` and `.pipeline-context/deploy/` |
| `07_audit-and-pr` | All verification, test, deployment and gate outputs | `07-ship/` |

`00-jira-stories/jira-story-*.md` is read-only input. Consumers access it through
`00-jira-story-register`; no agent or skill edits it (including its `Status` field).

## Status Transitions

```text
JIRA story
  -> Proposed plan
  -> Approved plan (human only)
  -> Compiled | Compile Failed | Refused development report
  -> verification reports (04)
  -> story test report (05): triage first, then PROCEED_TO_AUDIT | REWORK_RECOMMENDED
       REWORK_RECOMMENDED -> developer hand-off Assigned (automatic, no human)
                          -> 03 rework -> 04 -> 05 again (same tests)
                          -> after max rounds: Escalated -> human: revise plan | Assigned | Accepted
  -> deployment report (06): local Docker deploy, monitoring, k6 load test, teardown
       PROCEED_TO_AUDIT     -> healthy, no errors under load (latency/throughput warnings allowed)
       REWORK_RECOMMENDED   -> developer hand-off Assigned (automatic, no human)
                            -> 03 rework -> 04 -> 05 (same tests) -> 06 again
                            -> after max rounds (shared with 05): Escalated -> human
       ENVIRONMENT_BLOCKED  -> a human fixes the local environment, then 06 re-runs
  -> Cleared | Blocked verdict (07)
  -> optional published PR (Cleared plus explicit user request only)
```

`Compiled` and `Compile Failed` are both captured changes and are eligible for static
verification and for stage-05 story testing (which builds and tests the change itself). `Refused` is
not eligible because no diff exists. Stage 06 deploys only changes whose stage-05 gate is `PROCEED`
or `ACCEPTED_AS_IS`.

## Decision Policy

- Stage 05 triages the developed code before writing tests; when issues already exist it writes no
  new test cases. It recommends rework when triage found issues, its overall score is below
  `rework_threshold` (75), or one of its hard rules fires (`05g-coverage-reporter/scoring.json`).
- Stage 06 classifies deterministically (`06-deploy-monitor/deploy.json`): build/startup failures,
  unhealthy health checks, failed smoke steps, crashes, 5xx/transport/unexpected-status errors under
  load and ERROR/exception log lines are development issues (rework); latency and throughput over
  budget with zero errors are warnings only; Docker, network, port, volume and pre-existing
  prerequisite failures are environment blocks for a human.
- A rework recommendation from stage 05 or 06 is handed to `03_developer` automatically (`Assigned`,
  no human approval) with the issues, the stage's suggestions, the 02 plan and the 04 analysis.
  Re-verification reuses the same stage-05 tests. Both stages share one round counter; after
  `max_rework_rounds` the hand-off is `Escalated`; only a human then sets `Assigned` (another round)
  or `Accepted` (continue as it is). `Closed` is set by the pipeline when a later diff proceeds. A
  story enters deployment only when stage 05 says `PROCEED_TO_AUDIT` or a human `Accepted` its
  hand-off, and enters arbitration only when stage 06 says the same.
- A developer hand-off is bound to the diff fingerprint it was raised against (sha256 of the
  LF-normalized diff, first 12 hex characters); 03, 06 and 07 ignore requests for an older diff.
- `NOT_SATISFIED` (acceptance-check), build `Failed`, stage-06 deployment not `Passed` and stage-06
  load test `Failed` are hard gates and compute `Blocked`. The
  build input is stage 05's baseline-relative `Build` (only tests that newly fail count).
- The merge arbiter may only override a computed `Cleared` to `Blocked`; it can never clear a
  computed `Blocked` result.
- A `Cleared` verdict is the only release authorization in the pipeline. A local stage-06
  deployment is a test environment, not a release.
- Creating or pushing a PR requires both a `Cleared` verdict and an explicit user request. The
  publisher must apply the rendered development diff and re-run the relevant validation in an
  isolated worktree before creating the branch and PR.

## Output Ownership

- `03-development/README.md` is regenerated by `03_developer` with one auto-generated marker.
- `04-verify/README.md` is regenerated by the verification renderers with one shared marker.
- `05-test-gate/README.md`, `test-report_<id>.md`, `rework_<id>.md` and `charts/` are rendered only
  by `05g-coverage-reporter`. A human edits exactly one thing there, and only on an escalated
  hand-off: the `Status` of `rework_<id>.md`.
- `06-deploy/README.md`, `deploy-report_<id>.md` and `rework_<id>.md` are rendered only by
  `06-deploy-monitor`. A human edits exactly one thing there, and only on an escalated hand-off: the
  `Status` of `rework_<id>.md`.
- `07-ship/README.md` is generated only by `07b-scribe`.
