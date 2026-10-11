---
name: 05a-test-scope-planner
description: 'Collects the test scope of a JIRA story (numbered acceptance criteria, changed endpoints and parameters, 04 edge-case gaps, related tests, toolchain) and validates the agent-authored test matrix so that 100% of the acceptance criteria are planned before anything runs. Use to start stage-05 testing for a story, to plan story tests, or to check that a test plan covers every acceptance criterion.'
argument-hint: 'A story id such as JIRA-001, or --all'
---

# Test Scope Planner

Stage 05, steps 1–2. The entry point of `05_additional-test-execution`: **facts in, a validated test
plan out.** Nothing executes until this skill says the plan covers every acceptance criterion.

Also home of the shared library every stage-05 skill uses
(`scripts/lib/test-context.js`: paths, diff parsing, worktrees, Maven, schema validation and the
developer hand-off gate that 03, 06 and 07 read too).

## Files

| Path | Purpose |
|---|---|
| `scripts/collect-scope.js` | Facts: ACs (AC1..ACn), out of scope, plan, changed files/endpoints/params, 04 gaps (G1..Gn, U1..Un), related tests, toolchain → `scope.json` + `scope.facts.md` |
| `scripts/validate-matrix.js` | The **planned-coverage gate**: schema, 100% AC coverage, gaps, categories, test refs, file safety, and the **re-verification lock** (no new test cases after a hand-off) → `matrix-check.json` |
| `scripts/list-workload.js` | Where every story stands in stage 05 (all steps, stale detection, review state) |
| `scripts/lib/test-context.js` | Shared library for 05a–05g (and the review gate used by 03, 06 and 07) |
| `templates/test-matrix.schema.json` | Schema of the agent-authored matrix |
| `templates/test-matrix.example.json` | A complete worked example (JIRA-001, 36 cases) |
| `reference.md` | **How to design the matrix** — read before writing one |

Zero dependencies, no `npm install`.

## Procedure

```powershell
cd .github/skills/05a-test-scope-planner
node scripts/list-workload.js
node scripts/collect-scope.js --story JIRA-001
# read .github/.pipeline-context/test-exec/JIRA-001/scope.facts.md
# write tests under   .github/.pipeline-context/test-exec/JIRA-001/tests/src/test/java/...
# write the matrix    .github/.pipeline-context/test-exec/JIRA-001/test-matrix.json
node scripts/validate-matrix.js --story JIRA-001      # must print VALID and 100%
```

## Outputs

`.github/.pipeline-context/test-exec/<id>/scope.json`, `scope.facts.md`, `matrix-check.json`.
The agent writes `test-matrix.json` and the `tests/` tree in the same folder.

## Constraints

- DO NOT edit anything under `docs/agent_output/00-jira-stories/`, `02-story-analysis/`,
  `03-development/` or `04-verify/` — all read-only here.
- DO NOT hand-edit `scope.json` or `matrix-check.json` — script output.
- DO NOT run 05b against a matrix that is not `VALID` for the current diff; the executor refuses it anyway.
- Scope is collected only for changes whose Status is `Compiled` or `Compile Failed`.
