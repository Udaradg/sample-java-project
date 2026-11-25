# Harness² PoC: self-improving agent harness for the brownfield pipeline

This PoC adds [Harness² CLI](https://github.com/3ae3ae/harness2-cli) to the pipeline. Harness²
runs our Claude Code agents on real stories, studies what they did, and proposes better
instructions for them (`CLAUDE.md`, `.claude/agents`, `.claude/skills`, hooks). The model does
not change, and nothing is written into the project until a person reviews the changes and
applies them.

The PoC covers stage **02 (story analyst)**: it is fast, needs no Docker or Neo4j, and its output
can be graded objectively.

## What was added

| Path | What it is |
|---|---|
| `tools/harness2/install-windows.ps1` | Installs the `harness2` command on Windows (pinned upstream commit + patch) |
| `tools/harness2/harness2-cli-windows.patch` | Windows support for harness2-cli, which upstream supports on Linux/macOS only |
| `.harness2/config.toml` | Project settings: models, limits, improver guidance |
| `.harness2/steer.md` | What good story-analysis work looks like, given to the improver |
| `.harness2/tasks/plan-jira-00{3,4,5}` | Training tasks: plan JIRA-003, 004, 005 |
| `.harness2/tasks/plan-jira-006` | Held-out test task: plan JIRA-006 (used only to measure) |
| `.harness2/tasks/*/check/` | Hidden grading data per task (the agent never sees it) |
| `.harness2/checks/plan-check.js` | Shared grader: 9 objective checks on a story plan |
| `docs/agent_output/00-jira-stories/jira-story-00{3..6}.md` | Four new stories for the tasks |

`.harness2/runs/` (run results) is git-ignored.

## How it works

A one-page overview for presenting (flow diagram, every command, Harness² vs Harness² CLI) is
in [HARNESS2-DIAGRAMS.md](HARNESS2-DIAGRAMS.md).

For each training task, Harness²:

1. runs the agent with the current harness and records everything it does;
2. has an improver (Claude Opus) propose two candidate harnesses from that record: one about
   how the agent works, one about what it needs to know for this kind of task;
3. runs the agent again with each candidate and composes a refined harness from the differences;
4. saves a short lesson for the next task in the same area.

After all tasks, it merges what helped across tasks into **one final harness**, and drops
changes that only helped one task.

Each run happens in a temporary `git worktree` of the last commit, without `.harness2/`, so the
agent never sees the grader, and your working tree is never touched.

### What the grader checks (per plan)

1. `plan.json` was written
2. it follows `templates/plan.schema.json`
3. exactly one plan entry per acceptance criterion
4. every affected file is real (or a new file in a real package)
5. every affected symbol exists in `artifacts.json`
6. the story's key files and methods are covered (hidden, per task)
7. the rendered report exists with Status `Proposed`
8. the facts briefing was collected (`collect-analysis.js` ran)
9. no application code or story file was changed

The grader never drives the refinement: the improver and selector only see what the agent did,
never a score. Scores are only for us, to measure before and after.

## One-time setup (Windows)

Needs Git, [uv](https://docs.astral.sh/uv/), Node.js, and Claude Code logged in
(`claude auth login`).

```powershell
powershell -ExecutionPolicy Bypass -File tools\harness2\install-windows.ps1
```

Then open a new terminal (so `harness2` is on `PATH`) and, from the repository root:

```powershell
harness2 doctor                       # every line should say ok
harness2 run --split train --dry-run  # 3 tasks, about 25 model calls
```

### Why a patch is needed

Upstream harness2-cli is POSIX-only. On Windows it fails in these places, all fixed by the patch:

| Problem on Windows | Fix |
|---|---|
| `import fcntl` crashes when a task result is saved | portable file lock (`msvcrt` on Windows) |
| harness paths come back as `skills\x\SKILL.md`, so every edit is rejected | POSIX separators |
| patches are rewritten with CRLF, so `git apply` fails | byte-exact patch handling |
| files are read in cp1252 and break on `—`, `²` etc. | rerun in Python UTF-8 mode |
| `claude` login check cannot start npm's `claude.cmd` | resolve the full path |
| `os.kill(pid, 0)` sends Ctrl-C on Windows | safe process check |
| a timeout leaves `claude.exe` running (and spending) | kill the whole process tree |
| long system prompts exceed the Windows command-line limit | send them on stdin |
| `harness2 stop` uses POSIX process groups | `taskkill /T` |
| `eval --split test` skips held-out tasks the run did not train on (upstream bug, any OS) | include that split's tasks |
| Claude Code's auto-memory for this repo (`~/.claude/projects/<repo>/memory`) is loaded into every rollout, so personal notes leak into the agent under test (upstream bug, any OS) | runs set `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` |

Verified on Windows 11: the built-in demo, a real run on a toy repository (run, improver,
selection, lesson, final harness), `judge`, `report` and `eval` on a held-out task. Upstream's
own test suite needs Linux fixtures (fake CLIs written as shell scripts), so it was not used as
the measure on Windows.

The installer also points harness2 at the real `claude.exe` instead of the npm `claude.cmd`
wrapper, because `cmd.exe` cuts multi-line arguments at the first line break.

## Running it

```powershell
# 1. Refine the harness on the 3 training stories (1-2 hours; keep this terminal open)
harness2 run --split train
harness2 status --watch               # in a second terminal: progress, spend, picks
# On Windows, prefer this foreground run: `--detach` is untested here, and closing the
# terminal can end a detached run (rerunning the same command resumes it).

# 2. Grade what happened
harness2 judge                        # grade the plans the refined harnesses produced
harness2 report                       # average grade of those plans
harness2 --json judge --bases         # per-task grades of the starting harness, for comparison
# (report averages judge only; the clean before/after table is `harness2 eval`, below)

# 3. Review the proposed harness
harness2 diff                         # the final harness vs. today's .claude/ files
harness2 diff --task plan-jira-004    # what one task's refinement adopted
```

Results live in `.harness2/runs/claude-k1/`. The most readable files are:

- `consolidated/parallel/notes.md`: why each change was kept or dropped in the final harness
- `adapt/*/plan-jira-00X/summary.json`: per task, the candidates, the pick and the lesson
- `rollouts/*/stream.jsonl`, `final.md`, `deliverable.patch`: what each agent run did

A run stops cleanly at `max_calls` (40, in `config.toml`) or when the subscription limit is
reached; running the same command again resumes and reuses every finished step.

## Testing it: does the new harness generalize?

JIRA-006 is a **held-out** story: no training run sees it. Compare the starting harness and the
final harness on it:

```powershell
harness2 eval --split test --repeat 3    # 3 runs per harness on JIRA-006 = 6 agent runs
harness2 eval --split train --repeat 1   # optional: the same comparison on the 3 training stories
```

`eval` prints the pass rate of each harness on the grader's 9 checks, start vs. final, side by
side. A better final harness on
a story it never trained on is the evidence that the improvement is general.

Grader self-test, without any model call (from the repo root, on the existing JIRA-002 plan):

```powershell
'{"story":"JIRA-002","requiredMentions":["findByEmail"]}' | Set-Content $env:TEMP\exp.json
node .harness2/checks/plan-check.js $env:TEMP\exp.json
```

## Applying the result

```powershell
harness2 apply --branch poc/harness2-applied   # shows the changes, asks, then writes them
git diff                                       # review like any other change
```

Only harness files are written (`CLAUDE.md`, `.claude/`). The canonical specifications in
`.github/` are not part of the harness; port a lesson there by hand if it should apply to the
other agent platforms too.

## Cost and limits

- Training: about 25 model calls (12 agent runs on Sonnet, 13 improver sessions on Opus).
- Eval: 2 agent runs per repeat on the test story.
- On a Claude subscription this uses quota, not money. The dollar figure in `harness2 status` is
  Claude Code's estimate. Always check `--dry-run` first, and keep `max_calls` set.

## Demo script for the client (about 20 minutes)

Run the training and eval **before** the meeting (they take an hour or more); show the results
live.

1. **The problem (2 min).** Agent pipelines are only as good as their instructions. Today those
   are written and tuned by hand, by trial and error.
2. **The pipeline (3 min).** Show the 8 agents in `.claude/agents` and one story, e.g.
   `jira-story-004.md`. Show `list-workload.js`: stories waiting for plans.
3. **The idea (3 min).** Harness² keeps the model fixed and improves the instructions from
   evidence: propose, probe, compose. Mention the Google Research paper (arXiv 2610.14224).
4. **The run (5 min).** `harness2 status`, then open one task's `summary.json`: the base run,
   the two candidates, what changed in the agent's behavior, and the lesson it wrote.
5. **The result (4 min).** The `eval` tables: starting vs. final harness on the training
   stories and on the held-out story JIRA-006.
6. **Control (3 min).** `harness2 diff`, then `consolidated/parallel/notes.md`: every change is
   explained and nothing is applied without review. Changes it rejected are listed too.

Key messages: it is evidence-driven, human-approved, uses your existing subscription, and works on
your own stories rather than a benchmark.
