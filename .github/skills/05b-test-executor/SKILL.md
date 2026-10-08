---
name: 05b-test-executor
description: 'Runs a validated story test matrix for real in three throwaway git worktrees — baseline (old code), red (old code + new tests) and green (new code + new tests, full mvn verify with JaCoCo) — and records every result, the baseline-relative regression comparison, the build outcome, changed-line coverage and dependency drift. Execution and outcomes are script-decided, never agent-judged. Use to execute story tests, run the regression or build gate, or measure changed-code coverage.'
argument-hint: 'A story id such as JIRA-001, or --all'
---

# Test Executor

Stage 05, step 3 — the deterministic half. It runs what the agent planned and writes down exactly
what happened. **A FAIL is a FAIL**: no retries, no softening, no skipping to improve numbers.

## Files

| Path | Purpose |
|---|---|
| `scripts/run-tests.js` | `--triage`: existing suite on old vs new code + build → `triage.json` · full: baseline → red → green runs, mapping onto the matrix, regression comparison → `execution.json` |
| `scripts/lib/reports.js` | Parsers: surefire XML, JaCoCo XML, `dependency:tree`, `target/test-metrics/*.json` |
| `reference.md` | What each run does, every status, the metrics contract, troubleshooting |

Uses the shared library in `05a-test-scope-planner/scripts/lib/test-context.js`. Zero dependencies.

## Procedure

```powershell
cd .github/skills/05b-test-executor
node scripts/run-tests.js --story JIRA-001 --triage        # first round: existing suite only, ~1 minute
node scripts/run-tests.js --story JIRA-001                 # typically 2-4 minutes
node scripts/run-tests.js --story JIRA-001 --no-coverage   # skip JaCoCo
node scripts/run-tests.js --story JIRA-001 --keep          # keep worktrees for debugging
```

Refuses unless `matrix-check.json` is `VALID` **for the current diff** and the test sources are
byte-identical to what was validated.

## Output

`.github/.pipeline-context/test-exec/<id>/execution.json` — per-case old/new results, the existing
suite before/after, build stage, changed-line coverage, dependency diff, metrics, run summaries.

## Constraints

- DO NOT hand-edit `execution.json`.
- DO NOT re-run hoping for a different result on the same input. If something failed, the code, the
  test, or your understanding must change — not the number of attempts.
- An `authoringError` (a NEW test does not compile against the patched code) is a test-writing bug:
  fix the test, re-validate, re-run. It is never reported as a product failure or a pass.
- Every run happens in a throwaway `git worktree`; the real working tree is never touched.
- Refuses a change whose development Status is `Refused`; `Compiled` and `Compile Failed` are in scope.
