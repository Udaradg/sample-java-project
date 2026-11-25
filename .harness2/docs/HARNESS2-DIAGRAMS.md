# Harness²: one-page overview

**Harness² trains our Claude Code harness agents on real stories.** Two agents take part:

- **Our Claude Code harness agent** (Claude Sonnet): the pipeline agent being trained. It does
  the real work, here planning JIRA stories.
- **Harness² coach agent** (Claude Opus): studies what our agent did and writes better
  instructions for it (`CLAUDE.md`, `.claude/agents`, `.claude/skills`).

The model does not change, and nothing is applied until we review it.

## The flow

![Harness² at a glance](harness2-overview.svg)

## How the coach improves the instructions

Think of the instructions as a **rule card**. The agent reads the card before it works.
The coach makes the card better, one story at a time.

| | Step | What happens | Example |
|---|---|---|---|
| 📇 | **base** | The agent tries the story with the old card. The coach looks for mistakes. | The agent forgot to update an old test. |
| 🛠️ | **inv** | The coach adds a **habit**: a better way to work. It would help in any project. | "Before you change something, find its old tests." |
| 📚 | **dom** | The coach adds **knowledge** about this project. | "In this project, search ignores capital letters." |
| 🧩 | **agg** | The agent tries both new cards. The coach keeps the lines that helped and drops the lines that made things worse. | Both lines helped, so the card keeps both. |
| 📒 | **lesson** | The coach writes a short note for itself. It reads the note before the next story. | "Finding old tests helped a lot." |
| ⭐ | **final** | After all the stories, the coach keeps only the lines that helped many stories. This is the new card. | You check it, then apply it. |

**In one line:** try, test, keep what works, remember it, and combine the best.

## Inside step 3: what happened on JIRA-003

Real results from our training run. JIRA-003 asks that deleting an employee sets `active = false`
instead of removing the row.

| Step | What happens | JIRA-003 example |
|---|---|---|
| **a. Our Claude Code harness agent does the task** | Our Claude Code harness agent (Claude Sonnet) plans the story with today's instructions. Everything it does is recorded. | It followed the procedure, mapped all 5 acceptance criteria, kept Status `Proposed`, and noticed the story mentions a test that does not exist. But the facts briefing showed the Architect's context notes as `(unnamed): (no summary)`, so it never read them. |
| **b. Harness² coach agent writes 2 ideas** | The Harness² coach agent (Claude Opus) reads the record and writes two improved versions of the instructions: **A** is about how our agent works, **B** is about what it needs to know. | **A:** a script, `context_digest.py`, that reads the hidden context notes, plus a self-check script, `check_plan.py`. **B:** a new skill, `employee-service-planning`, with facts about this service. |
| **c. Our Claude Code harness agent tries again** | Our Claude Code harness agent plans the same story once with A and once with B, so their effect can be compared. | With A, the plan caught risks the first plan missed: today a second delete returns 404 (not idempotent), and seed data re-inserts rows into an empty table. But A's self-check script rejected correct symbol names, and our agent changed them to worse ones to pass it. |
| **d. Harness² coach agent keeps what helped** | The Harness² coach agent combines the parts that helped into a third version, tests it, and writes a short lesson for the next story. | It kept A's context script and B's skill, and dropped the self-check script because it made the plan worse. The lesson carries this to JIRA-004. |

Then **JIRA-004** and **JIRA-005** go through the same loop, each starting from what the earlier
stories taught. At the end the Harness² coach agent keeps only the changes that helped across the
stories.
**JIRA-006** is never used here: it is kept back for the test in step 5.

## Steps 4 and 5: how we know it is better

**Step 4: `harness2 judge`, then `harness2 report`**

- *What it scores:* the plans the training produced for JIRA-003, 004 and 005.
- *How:* the grader `.harness2/checks/plan-check.js` runs 9 checks on each plan (plan written,
  correct format, one entry per acceptance criterion, real files, real symbols, the story's key
  files and methods covered, Status `Proposed`, facts collected, no code changed). The key facts
  per story are in a hidden file, `check/expected.json`, that neither our Claude Code harness agent
  nor the Harness² coach agent ever sees.
- *Cost:* no model calls. The grader is a plain script.
- *Result:* `judge` saves a score per story, such as 9 of 9. `report` shows the average.
- *Limit:* the Harness² coach agent trained on these same stories, so this score can be
  optimistic. Step 5 is the fair test.

**Step 5: `harness2 eval --split test --repeat 3`**

- *What it does:* runs our Claude Code harness agent on **JIRA-006**, a story the training never
  saw, 3 times with the old instructions and 3 times with the new ones (6 runs). It scores all 6 with the same grader.
- *Result:* a table like this (example numbers):

  ```
    TASK            START   FINAL
    plan-jira-006     78%     93%
    mean              78%     93%  (+15 points)
  ```

- *How to read it:* FINAL higher than START means the new instructions help on new work, not
  only on the stories they were trained on. Equal means no harm and no gain. Lower means do not
  apply.

## The commands

Run them from the repository root, in this order. (One-time setup on a new machine is in
[POC-GUIDE.md](POC-GUIDE.md).)

| Step | Command | What it does | Model calls |
|---|---|---|---|
| 1 | `harness2 doctor` | Checks Claude Code, the login, the settings and the tasks | 0 |
| 2 | `harness2 run --split train --dry-run` | Lists the tasks and how many model calls a run will make | 0 |
| 3 | `harness2 run --split train` | Trains on JIRA-003, 004, 005. Takes 1–2 hours; keep the terminal open | ~25 |
| 3 | `harness2 status --watch` | Live progress, in a second terminal | 0 |
| 3 | `harness2 stop` (or Ctrl+C) | Stops the run. Run the same command again to resume | 0 |
| 4 | `harness2 judge` | Scores the training plans (9 checks per plan) | 0 |
| 4 | `harness2 report` | Average score of those plans | 0 |
| 5 | `harness2 eval --split test --repeat 3` | Old vs new instructions on JIRA-006, never seen in training | 6 |
| 6 | `harness2 diff` | Shows what changed in the instructions | 0 |
| 6 | `harness2 diff --task plan-jira-003` | Shows what one story's training changed | 0 |
| 7 | `harness2 apply --dry-run` | Shows what would be written, writes nothing | 0 |
| 7 | `harness2 apply --branch poc/harness2-applied` | Writes the new instructions into `.claude/` on a new git branch | 0 |

Other commands:

| Command | What it does |
|---|---|
| `harness2 init` | Sets up `.harness2/` in a new project |
| `harness2 task ls` | Lists the tasks |
| `harness2 task new <id>` | Creates a new task folder |
| `harness2 task import <file>` | Imports many tasks from a `.jsonl` or `.csv` file |
| `harness2 --json judge --bases` | Scores of the old instructions, for comparison |
| `harness2 runs ls` / `runs show <name>` / `runs rm <name>` | Lists, shows or deletes runs |
| `harness2 config show --origin` | Shows every setting and where it comes from |
| `harness2 login` | Checks the Claude Code login |
| `harness2 chat` | Opens Claude Code with a guide to the tasks and runs |
| `harness2 guide --install claude` | Teaches Claude Code chat how to use `harness2` |
| `harness2 demo` | A free demo with no model calls |

## Harness² vs Harness² CLI

| | Harness² (Google Research) | Harness² CLI (community fork) |
|---|---|---|
| **Purpose** | Reproduce the research paper | Use the method on your own project |
| **Tasks** | 3 fixed benchmarks only | Our own tasks (JIRA stories) |
| **Agent** | OpenCode or Codex | Claude Code, Codex or any command |
| **Models** | Google Vertex AI (Google Cloud) only | Our Claude subscription, or any API key |
| **Result** | One harness per benchmark task, for scoring | One final harness we review and apply |
| **How you use it** | 7 separate scripts | One `harness2` command |
| **Operating system** | Linux | Linux / macOS (Windows with our patch) |
| **Maintained by** | Google Research | An independent developer, not Google |
| **Method** | Propose → probe → compose | The same method and prompts |

We use the CLI because our agents are Claude Code agents, our tasks are our own stories, and it
runs on our existing Claude subscription. The Google version can only run its own benchmarks.
