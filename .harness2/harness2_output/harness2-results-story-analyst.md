# 🧪 Harness² Results: Story Analyst Agent

**Run:** `claude-k1-clean` · **Date:** 25 Nov 2026 · **Agent trained:** `02-story-analyst`
Every number, quote and code block below is copied from the real run files in
[`.harness2/runs/claude-k1-clean/`](../runs/claude-k1-clean/).
Companion page: [Developer agent results](harness2-results-developer.md).

> [!IMPORTANT]
> **In one line:** On JIRA-006, a story the training never saw, the score stayed at 100%. With the
> new instructions, though, the agent read the story file, the hidden Architect notes and a new
> project skill, and its plans found about **2× more real risks** (3.7 → 8.0 per plan).

---

## 📊 At a glance

| | |
|---|---|
| 📚 Training stories | **JIRA-003 · JIRA-004 · JIRA-005** |
| 🔒 Test story (never seen) | **JIRA-006** |
| 🔁 Model calls in training | **25** (12 agent runs + 13 coach sessions) |
| ⏱️ Training time | **33 min** (k = 1 round) |
| 💵 Estimated cost | **$16.20** training + **$1.41** eval (covered by the Claude subscription) |
| ⚖️ Judge (training plans) | 92.6% → 88.9% (a symbol-format issue, explained in [Step 6](#judge)) |
| 🧪 Eval score (JIRA-006) | **100% → 100%** |
| 🔎 Risks found per plan (JIRA-006) | **3.7 → 8.0** |

**Contents:** [Agents](#agents) · [Flow](#flow) · [0 Run](#run) · [1 Base](#base) ·
[2a INV](#inv) · [2b DOM](#dom) · [3 AGG](#agg) · [4 Lessons](#lessons) · [5 Final](#final) ·
[6 Judge](#judge) · [7 Eval](#eval) · [Decision](#decision) · [Files](#files)

---

<a id="agents"></a>

## 👥 The two agents

| | Role | Model | What it does |
|---|---|---|---|
| 🤖 | **Our Claude Code harness agent** (worker) | Claude Sonnet 5.5 · effort medium | Reads a JIRA story and writes the implementation plan, exactly as in the pipeline |
| 🧑‍🏫 | **Harness² coach agent** | Claude Opus 5.5 · effort high | Reads everything the worker did, finds the first mistake, and rewrites the worker's instructions (`.claude/` skills, agents, scripts). It never changes the model |

<a id="flow"></a>

## 🗺️ The flow

![Harness² at a glance](../docs/harness2-overview.svg)

| Colour | Step | Long name | In one line |
|:---:|---|---|---|
| ⚪ | **BASE** | Baseline | The agent plans the story with the old instructions |
| 🔵 | **INV** | Invariant | The coach adds a **habit**: a better way of working, useful in any project |
| 🟢 | **DOM** | Domain | The coach adds **knowledge** about this project |
| 🟣 | **AGG** | Aggregate | Keep what helped, drop the rest, run the merged version |
| 🟠 | **LESSON** | Experience | The coach rates each change and leaves a note for the next story |
| ⭐ | **FINAL** | Consolidation | One instruction set built from all three stories |
| ⚖️ | **JUDGE** | Scoring | A script runs 9 checks on the training plans |
| 🧪 | **EVAL** | Evaluation | Old vs new instructions on the unseen story JIRA-006 |

BASE → INV + DOM → AGG → LESSON repeats for **JIRA-003 → JIRA-004 → JIRA-005**. Each story
starts with the lessons of the stories before it.

---

<a id="run"></a>

## ▶️ Step 0 · The training run

```powershell
harness2 run --split train
```

### Setup (from `run.json`)

| Setting | Value |
|---|---|
| Worker | `claude-login/claude-sonnet-5-5`, effort `medium`, timeout `1800` s |
| Coach | `claude-login/claude-opus-5-5`, effort `high`, steer `@.harness2/steer.md` |
| Schedule | `k = 1`, mode `parallel`, split `train` |
| Stream | `plan-jira-003` → `plan-jira-004` → `plan-jira-005` (domain `story-analysis`) |

### Timeline (from `events.jsonl`)

| Step | Who | JIRA-003 | JIRA-004 | JIRA-005 |
|---|---|---|---|---|
| 1 · base1 run | 🤖 Agent | 36 s · $0.19 | 44 s · $0.21 | 30 s · $0.17 |
| 2 · inv1 idea | 🧑‍🏫 Coach | 212 s · $1.23 | 175 s · $1.13 | 143 s · $1.20 |
| 2 · dom1 idea | 🧑‍🏫 Coach | 142 s · $0.97 | 208 s · $1.26 | 189 s · $1.35 |
| 3 · inv1 run | 🤖 Agent | 37 s · $0.22 | 45 s · $0.22 | 37 s · $0.18 |
| 3 · dom1 run | 🤖 Agent | 65 s · $0.27 | 82 s · $0.31 | 43 s · $0.18 |
| 4 · agg1 idea | 🧑‍🏫 Coach | 147 s · $1.22 | 116 s · $1.08 | 84 s · $0.92 |
| 5 · agg1 run | 🤖 Agent | 50 s · $0.21 | 56 s · $0.26 | 42 s · $0.21 |
| 6 · lesson | 🧑‍🏫 Coach | 139 s · $0.68 | 145 s · $0.88 | 146 s · $0.97 |
| **Story total** | | **10 min 54 s** | **11 min 43 s** | **8 min 58 s** |

⭐ **Final consolidation:** 🧑‍🏫 Coach · 111 s · $0.71

| Where the cost goes | |
|---|---|
| 🤖 Agent runs (12) | **$2.61** 🟦🟦 (16%) |
| 🧑‍🏫 Coach sessions (13) | **$13.59** 🟪🟪🟪🟪🟪🟪🟪🟪🟪🟪 (84%) |

> [!NOTE]
> **Stop and resume worked.** The run was stopped at 17:37 during JIRA-004 and started again at
> 17:43. Harness² reused every finished step (cost `$0.000`) and went on from the agg1 run.

<details>
<summary>📄 Real output: the first lines of <code>events.jsonl</code> (JIRA-003)</summary>

```json
{"t": "2026-11-25T11:48:25.466051Z", "kind": "task_start", "task": "plan-jira-003", "domain": "story-analysis", "status": "running"}
{"t": "2026-11-25T11:49:02.273611Z", "kind": "rollout", "task": "plan-jira-003", "label": "base1", "ok": true, "delivered": true, "cost_usd": 0.1861174, "wall_s": 36.429}
{"t": "2026-11-25T11:51:24.216625Z", "kind": "session", "label": "dom1.a1", "model": "claude-login/claude-opus-5-5", "ok": true, "cost_usd": 0.9687862, "wall_s": 141.6}
{"t": "2026-11-25T11:52:34.902222Z", "kind": "session", "label": "inv1.a1", "model": "claude-login/claude-opus-5-5", "ok": true, "cost_usd": 1.2302388, "wall_s": 212.3}
{"t": "2026-11-25T11:53:12.481412Z", "kind": "rollout", "task": "plan-jira-003", "label": "inv1", "ok": true, "delivered": true, "cost_usd": 0.2195646, "wall_s": 37.437}
{"t": "2026-11-25T11:53:39.982739Z", "kind": "rollout", "task": "plan-jira-003", "label": "dom1", "ok": true, "delivered": true, "cost_usd": 0.2673744, "wall_s": 64.94}
{"t": "2026-11-25T11:56:07.871216Z", "kind": "session", "label": "agg1.a1", "model": "claude-login/claude-opus-5-5", "ok": true, "cost_usd": 1.2169554, "wall_s": 147.2}
{"t": "2026-11-25T11:56:58.252227Z", "kind": "rollout", "task": "plan-jira-003", "label": "agg1", "ok": true, "delivered": true, "cost_usd": 0.2088848, "wall_s": 50.2}
{"t": "2026-11-25T11:56:58.272305Z", "kind": "selection", "task": "plan-jira-003", "mode": "agg", "chosen": "agg1"}
{"t": "2026-11-25T11:59:19.397421Z", "kind": "session", "label": "experience.agg1", "model": "claude-login/claude-opus-5-5", "ok": true, "cost_usd": 0.675236, "wall_s": 138.6}
{"t": "2026-11-25T11:59:19.592424Z", "kind": "task_done", "task": "plan-jira-003", "domain": "story-analysis", "status": "ok"}
```

A few fields (`run_id`, `channel`, `cached`) are left out and long decimals are rounded, to keep
the lines short.
</details>

---

<a id="base"></a>

## ⚪ Step 1 · BASE: the agent with the old instructions

The agent plans each story with today's instructions. The coach reads the full record and looks
for **the first point where it went wrong**.

**✅ What went right in all 3 stories:** it ran the 5 procedure steps in order, wrote one plan entry
per acceptance criterion, left the Status as `Proposed`, and changed no application code.

### 🔍 The two hidden gaps

The agent plans from the facts briefing (`JIRA-00X.facts.md`). This is the **real** end of that
briefing:

```text
## Related context (Architect's semantic layer)

- (unnamed): (no summary)
- (unnamed): (no summary)
```

| What the briefing shows | Status | What was really there |
|---|:---:|---|
| Story, acceptance criteria, out of scope | 🟢 shown | |
| The story's **Risks / Notes** section | 🔴 missing | Warnings from the story author, in `jira-story-00X.md` |
| Architect notes | 🔴 hidden | **39 code notes + 10 general notes** in `JIRA-00X.facts.json` |

The coach found the cause (real quote from the JIRA-003 inv1 session):

> *"It is a list of two lists: 39 nodes with `kind/id/summary/failureModes/testHints`, and 10 notes
> with `id/topic/text`. The markdown renderer expects `name`/`summary` keys, so it drops all of it."*

### What each base run missed

| Story | Score | Time | Main misses |
|---|:---:|:---:|---|
| **JIRA-003** Soft delete | 🟢 9/9 | 36 s | Skipped the Architect notes · never read the story's Risks · **wrong 409 risk** · no real test class · "a follow-up story" instead of JIRA-006 |
| **JIRA-004** 400 not 500 | 🟢 9/9 | 44 s | Guessed instead of checking the notes · left the approach open · new class name clashes with `java.security.InvalidParameterException` |
| **JIRA-005** Lookup by number | 🟡 7/9 | 30 s | Never read the story's constructor note · forgot `EmployeeNotFoundException.java` · **no open questions** · used `EMP-1042` (not in the seed data) |

**Real plan lines from the base runs:**

```text
[JIRA-003 · base1 · risk]
employee_number and email carry unique constraints. A soft-deleted employee still holds them,
so re-creating an employee with the same number or email now fails with a duplicate (409) ...

[JIRA-004 · base1 · open question]
Reproduce the current behaviour: does salary=abc really return 500 on Spring Boot 3.5.0, or
already 400 with a ProblemDetail body? ...

[JIRA-005 · base1 · test hint]
Controller/MockMvc: GET /api/v1/employees/by-number/EMP-1042 returns 200 with the
EmployeeResponse fields including employeeNumber.
```

> [!WARNING]
> The JIRA-003 risk is wrong. The coach's DOM session found that a duplicate **email** returns
> **500**, not 409: *"the email check calls `findByEmployeeNumber(email)`, and there's no handler
> for `DataIntegrityViolationException`."* The Architect notes already said this. The agent never
> read them.

---

<a id="inv"></a>

## 🔵 Step 2a · INV: a better way of working

**INV = a general habit**, such as "read the source file, not only the summary". It works in any
project. The coach writes it, then the agent plans the same story again (the **inv1** run).

| Story | 🧑‍🏫 Coach added | 🤖 What happened in the inv1 run |
|---|---|---|
| **JIRA-003** | ➕ `context_digest.py`: prints the hidden notes<br>➕ `check_plan.py`: self-check<br>📝 notes: open the schema first, list tests before test hints, try `py -3` | ✅ read the notes and fixed the risk: duplicate email gives **500**<br>✅ named `AbstractIntegrationTest`<br>⚪ the self-check printed only "OK"<br>❌ still did not read the story file |
| **JIRA-004** | 🔧 digest: **14 KB cap**, matching notes first (JIRA-003 lesson)<br>📝 "read `jira-story-004.md`"<br>📝 "check the notes before asking; cite the note id"<br>🚫 did not copy `check_plan.py` (no effect on 003) | ✅ read the story file<br>✅ one digest call, small enough to read<br>✅ cited the Architect note instead of guessing<br>Risks **4 → 7** |
| **JIRA-005** | 🔧 digest: the 10 general notes print first<br>📝 read the story file once, list test files, cite note ids | ❌ **first digest call failed** (see below)<br>✅ the retry worked; named real test classes<br>❌ still used `EMP-1042` and missed JIRA-003 |

<details open>
<summary>📄 Real output: what the agent saw from the digest script (JIRA-004 inv1)</summary>

```text
$ python .claude/skills/02-story-analyst/scripts/context_digest.py --story JIRA-004 --match high-earners,getHighEarners,findHighEarners,GlobalExceptionHandler,ErrorResponse

# Context digest for JIRA-004  (39 nodes, 10 cross-cutting notes)
source: .github\.pipeline-context\analysis\JIRA-004.facts.json

## Matched nodes in detail (--match high-earners,gethighearners,findhighearners,globalexceptionhandler,errorresponse)

### [Endpoint] GET /api/v1/employees/high-earners
Lists active employees earning strictly more than a required `salary` threshold, sorted highest first. ...
failureModes:
  - The salary parameter is required and typed BigDecimal, so omitting it is a 400 and a non-numeric
    value is a framework type-mismatch error with a different body shape than ErrorResponse
testHints:
  - Must be tested against PostgreSQL via Testcontainers, not H2 -- it is native SQL
  - Seed an employee earning exactly the threshold and assert exclusion (strict >)
...
... TRUNCATED at 14000 chars: pass fewer/narrower --match keywords (or --max-chars N) instead of re-running unchanged.
```
</details>

**The plan line that changed because of it (JIRA-004 inv1 · risk):**

```text
The Architect's context for GET /high-earners and ResponseEntityExceptionHandler indicates the
inherited handler should already answer 400 in a non-ErrorResponse shape, but that resolution was
reasoned from Spring's rules and not verified at runtime.
```

<details>
<summary>📄 Real output: the digest failure on JIRA-005 inv1</summary>

```text
$ python .claude/skills/02-story-analyst/scripts/context_digest.py --story JIRA-005 --match "findByEmployeeNumber" "getEmployee" "EmployeeNotFoundException" "/api/v1/employees/{id}" "GlobalExceptionHandler"
Exit code 2
usage: context_digest.py [-h] --story STORY [--match MATCH]
                         [--max-chars MAX_CHARS] [--root ROOT]
context_digest.py: error: unrecognized arguments: getEmployee EmployeeNotFoundException C:/Program Files/Git/api/v1/employees/{id} GlobalExceptionHandler
```

Two problems: the agent passed several `--match` values, and Git Bash rewrote `/api/v1/...` into
`C:/Program Files/Git/api/v1/...`. The final instructions fix both (see [Step 5](#final)).
</details>

### How the digest script grew

| JIRA-003 | → | JIRA-004 | → | JIRA-005 | → | ⭐ FINAL |
|---|:---:|---|:---:|---|:---:|---|
| Created, no output limit (28–60 KB) | | 14 KB cap, matching notes first | | General notes first; broke on Git Bash | | JIRA-004 version + the Git Bash fix |

---

<a id="dom"></a>

## 🟢 Step 2b · DOM: knowledge about this project

**DOM = facts that are true only for this project**, such as "a duplicate email returns 500". The
coach checks every fact against the Architect notes and the source code, then the agent plans the
story again (the **dom1** run).

The main DOM change is a new skill, **`employee-service-impact-check`**: a project handbook the
agent opens before it writes the plan. It holds an error table, the route rules, the `active`
filters, the seed data, a test guide and a checklist.

<details open>
<summary>📄 Real output: part of the skill the coach wrote (error table)</summary>

| Raised | Handled by | Status / body |
|---|---|---|
| `EmployeeNotFoundException` | `@ExceptionHandler` handleEmployeeNotFound | 404 `ErrorResponse` |
| `DuplicateEmployeeException` | `@ExceptionHandler` handleDuplicateEmployee | 409 `ErrorResponse` |
| `MethodArgumentNotValidException` (`@Valid` body) | **overridden hook** handleMethodArgumentNotValid | 400 `ErrorResponse` |
| type mismatch (`/employees/abc`, `?salary=abc`), missing `@RequestParam` | inherited `ResponseEntityExceptionHandler` | 4xx, Spring's own body (ProblemDetail), **not** `ErrorResponse` |
| anything else, incl. `DataIntegrityViolationException` | `@ExceptionHandler(Exception.class)` handleGenericException | 500 `ErrorResponse` |
</details>

| Story | 🧑‍🏫 Coach added | 🤖 What happened in the dom1 run |
|---|---|---|
| **JIRA-003** | ➕ new skill `employee-service-impact-check`<br>📝 pointer "open it before writing the plan" + `AGENT.md` skills entry | ✅ labelled each criterion **CHANGE** or **ALREADY SATISFIED**<br>✅ found a breaking change no other run found (below)<br>✅ named JIRA-001 and JIRA-006<br>Risks **5 → 8** |
| **JIRA-004** | 🔧 every fact re-checked<br>📝 handler conventions, one approach per criterion, no Java class-name clashes | ✅ limited the fix to `salary` only<br>✅ used the existing integration test for AC3<br>❌ a short rule caused a **false risk** (rated *hurt*, fixed in AGG)<br>Risks **4 → 8** |
| **JIRA-005** | ➕ section "Stories that add an endpoint": path clashes, reusing finders, real test data<br>📝 3 short rules in the story-analyst skill | ✅ caught a false claim in the story (below)<br>✅ used EMP001–EMP005, named the JIRA-003 link<br>✅ 3 real open questions (base had none)<br>Risks **5 → 8** |

**Real plan lines from the DOM runs:**

```text
[JIRA-003 · dom1 · risk]
Behaviour change for existing callers despite the unchanged 204: after DELETE, GET /{id} returns
200 (active=false) where it used to return 404, and a second DELETE returns 204 where it used to
return 404. A client that deletes then GETs to confirm removal will break.

[JIRA-005 · agg1 (= dom1 harness) · risk]
Story note on EmployeeNotFoundException: the story suggests 'a second constructor'. A second
one-String constructor cannot coexist with the existing (String message) one, so the plan uses a
static factory over the existing constructor.
```

---

<a id="agg"></a>

## 🟣 Step 3 · AGG: keep what helped, drop the rest

The coach compares the three runs (base1, inv1, dom1), builds one merged version, and the agent
plans the story with it (the **agg1** run). Below are the coach's real decisions, shortened.
`+` = kept or added · `!` = revised · `-` = dropped.

### JIRA-003 · Decision: **MERGE**

```diff
  Decision: MERGE. I kept inv1's scripts and pointer notes, kept dom1's impact-check skill, and added one new fix.
+ kept    -> inv1 context_digest.py and the note that the .facts.md briefing hides the semantic layer
+ kept    -> inv1 check_plan.py: the check ran once and printed six OKs ... It cost no extra loop.
+ kept    -> dom1 employee-service-impact-check skill, plus the pointer line and the AGENT.md skills: entry
! revised -> dom1 skill: the workspace facts describe the code before any backlog story is merged; the source wins
+ added   -> note to read the story file itself (jira-story-<NNN>.md, digits only)
+ added   -> one clause: write plan.json with the Write tool, not a heredoc
  dropped -> nothing else from either candidate
```

> [!CAUTION]
> In the agg1 run the digest output was **59.6 KB**. It was saved to a file and the agent never
> read it. This became the JIRA-003 lesson (cap big outputs).

### JIRA-004 · Decision: **MERGE**

```diff
  Result: MERGE of the two candidates.
+ kept    -> inv1: context_digest.py, capped at 14 KB, plus its note in the 02-story-analyst skill
+ kept    -> inv1: note to read jira-story-<NNN>.md
+ kept    -> inv1: note to check the matched nodes before turning a doubt into an open question
+ kept    -> dom1: the new on-demand skill employee-service-impact-check, plus a one-line pointer
! revised -> dom1 skill, "Controlling sources": reuse the digest output if the agent already ran it
! revised -> dom1 skill, "Overrides versus new handlers": the agent stretched this rule into a wrong risk
- dropped -> a rule to write plan.json with the Write tool instead of a heredoc (1 of 3 runs)
```

### JIRA-005 · Decision: **ADOPT dom1**

```diff
  Decision: ADOPT dom1 wholesale.
+ kept    -> dom1: new on-demand skill .claude/skills/employee-service-impact-check/SKILL.md
+ kept    -> dom1: three-bullet "Claude notes" in .claude/skills/02-story-analyst/SKILL.md
+ kept    -> dom1: employee-service-impact-check added to skills: in sub_agents/02-story-analyst/AGENT.md
- dropped -> inv1: context_digest.py plus its run instructions: its first call failed with exit 2
- dropped -> inv1: the "Glob src/test once" and "read the story file" bullets: dom1 already covers both
```

### The four runs side by side

Number = risks in the plan · 📄 = read the story file · 📘 = opened the project skill

| Story | ⚪ base1 | 🔵 inv1 | 🟢 dom1 | 🟣 agg1 |
|---|:---:|:---:|:---:|:---:|
| JIRA-003 | 5 | 5 | 8 📄📘 | 8 📄📘 |
| JIRA-004 | 4 | 7 📄 | 8 📄📘 | **9** 📄📘 |
| JIRA-005 | 5 | 5 📄 | 8 📄📘 | 7 📄📘 |

> [!TIP]
> The pattern is the same for every story: **the runs that read the story file and opened the
> project skill found the most risks.**

---

<a id="lessons"></a>

## 🟠 Step 4 · LESSONS: notes for the next story

After each story the coach rates every change and writes one lesson in
`library/.../EXPERIENCE.md`. The next story starts by reading it.

| Rating | Meaning |
|---|---|
| 🟢 **helped** | The plan was clearly better because of this change |
| 🔴 **hurt** | The change made the plan worse |
| ⚪ **no observed effect** | Nothing in the plan changed |
| 🟡 **confounded** | It changed together with other things, so we cannot tell which one helped |

### Ratings per story

| Story | 🟢 helped | 🔴 hurt | ⚪ no effect | 🟡 confounded |
|---|:---:|:---:|:---:|:---:|
| JIRA-003 (11 changes) | 1 | 1 | 6 | 3 |
| JIRA-004 (7 changes) | 3 | 1 | 1 | 2 |
| JIRA-005 (5 changes) | 2 | 0 | 1 | 2 |

<details>
<summary>📄 Real output: every rating (from the three EXPERIENCE.md files)</summary>

| Story | Change | Rating |
|---|---|---|
| 003 | `context_digest.py` + pointer note | 🟡 confounded |
| 003 | `check_plan.py` | ⚪ no observed effect |
| 003 | "open plan.schema.json before writing plan.json" | ⚪ no observed effect |
| 003 | "read each source file once; list src/test before test hints" | 🟡 confounded |
| 003 | "if python is missing try py -3" | ⚪ no observed effect |
| 003 | "read the story file itself" | 🟡 confounded |
| 003 | "write plan.json with the Write tool, not a heredoc" | ⚪ no observed effect |
| 003 | `employee-service-impact-check` skill + pointer | 🟢 helped |
| 003 | skill revision (a): "the source wins" caveat | ⚪ no observed effect |
| 003 | skill revision (b): digest lookup with example terms | 🔴 hurt |
| 003 | `AGENT.md` skills entry | ⚪ no observed effect |
| 004 | "Claude notes" block (story file, hidden layer, check nodes) | 🟢 helped |
| 004 | `context_digest.py` (14 KB cap) | 🟡 confounded |
| 004 | pointer to the impact-check skill | 🟡 confounded |
| 004 | impact-check skill body | 🟢 helped |
| 004 | "Controlling sources" sentence | ⚪ no observed effect |
| 004 | "Overrides versus new handlers" rule, dom1 form | 🔴 hurt |
| 004 | "Overrides versus new handlers" rule, agg1 form | 🟢 helped |
| 005 | three-bullet "Claude notes" | 🟢 helped |
| 005 | five-bullet "Claude notes" (inv1) | 🟡 confounded |
| 005 | `context_digest.py` | 🟡 confounded |
| 005 | impact-check skill | 🟢 helped |
| 005 | `AGENT.md` skills entry | ⚪ no observed effect |
</details>

### The lesson chain

| Story | 📝 Real lesson (shortened) | Confidence | ➡️ Used next |
|---|---|:---:|---|
| **JIRA-003** | *"Write the command so its output fits inline: cap it (for example `head -150`, or a `--max-lines` flag in the script) and run it as its own Bash call ... If a 'saved to file' notice appears anyway: Read that file in slices, do not re-run."* | 🟠 low-medium | JIRA-004: the digest got a 14 KB cap |
| **JIRA-004** | *"Quote the exact placeholder string and say it is a rendering defect, not an empty section. Name the file and field where the data actually lives. Give one bounded lookup ... and cite the returned node ids in the plan's risks."* | 🟡 medium | JIRA-005: the 3 short rules |
| **JIRA-005** | *"Name the dropped source's exact path pattern (`jira-story-<NNN>.md`, digits only), make it a 'read once' action, and name the output field its sections go into (`risks`). Do not stop at noting ... that the data 'lives in' some file."* | 🟡 medium | FINAL: every rule names an exact file and action |

**Evidence for the JIRA-004 lesson (real):** *"The behaviour shows up in 3 of 3 treated runs under
two different wordings against 0 of 1 base runs, and the plan text cites the surfaced node ids
directly."*

---

<a id="final"></a>

## ⭐ Step 5 · FINAL: the new instructions

```powershell
harness2 diff claude-k1-clean
```

After all three stories, the coach keeps only the changes that held up. **Nothing is applied to
the project until we review it.**

> *"I changed four components and left `CLAUDE.md` empty, so no always-on text was added."*
> — real first line of `consolidated/parallel/notes.md`

### Before vs after

```text
BEFORE (base)                                   AFTER (final)
.claude/skills/                                 .claude/skills/
├── 02-story-analyst/                           ├── 02-story-analyst/
│   └── SKILL.md   (pointer, 1 rule line)       │   ├── SKILL.md   + 3 Claude notes
└── ... 17 other skills                         │   └── scripts/context_digest.py      NEW
                                                ├── employee-service-impact-check/     NEW
                                                │   └── SKILL.md   (project handbook)
                                                └── ... 17 other skills (unchanged)
sub_agents/02-story-analyst/AGENT.md            sub_agents/02-story-analyst/AGENT.md
  skills: [00, 02]                                skills: [00, 02, employee-service-impact-check]
```

### The 4 changes

| # | Change | Built from | Why it stayed |
|:---:|---|---|---|
| 1 | ➕ **New skill** `employee-service-impact-check` (about 200 lines) | JIRA-005 version + 4 items from JIRA-003 + wording from JIRA-004 | 🟢 rated **helped on all 3 stories** |
| 2 | 📝 **3 Claude notes** in `02-story-analyst/SKILL.md` | lessons of 003, 004, 005 | 🟢 helped on 004 and 005 |
| 3 | ➕ **`context_digest.py`** | JIRA-004 version + 2 fixes: repeatable `--match`, strips the Git Bash path | the single bounded route to the hidden notes |
| 4 | 📝 **`AGENT.md`** skill list | JIRA-003, JIRA-005 | costs nothing; keeps the subagent consistent |

### Real diff: `.claude/skills/02-story-analyst/SKILL.md`

```diff
 Read `.github/skills/02-story-analyst/SKILL.md` before acting. Ground every affected file/symbol in real `artifacts.json` structure, ...
+
+## Claude notes (run from the repo root)
+
+- **Read the story file, not only the briefing.** `.facts.md` keeps just Story, Acceptance Criteria
+  and Out of Scope. Open `docs/agent_output/00-jira-stories/jira-story-<NNN>.md` (digits only, e.g.
+  `jira-story-004.md`) once, and carry its risk/notes sections into `risks`. If one of its claims
+  about current code is false, say so in `risks`.
+- **The briefing hides the Architect's semantic layer.** Its "Related context" prints
+  `(unnamed): (no summary)`: a rendering defect, not an empty layer. The data is in
+  `<id>.facts.json` `relatedContext`. After step 2, read it once, as its own Bash call (not chained):
+  `python .claude/skills/02-story-analyst/scripts/context_digest.py --story <id> --match <method names,class names,path words>`
+  Use keywords, comma-joined, without a leading `/`. Output is capped at ~14 KB. If it says
+  TRUNCATED, narrow `--match`; if the tool reports "output saved to file", Read that file in slices.
+  Do not re-run it unchanged. Cite matched node/note ids in `risks`; keep an `openQuestions` entry
+  only for what the node itself marks as unverified.
+- Before writing `plan.json` for the employee service, open the `employee-service-impact-check`
+  skill (route and error tables, `active` filters, seed data, test classes, before-finishing checks).
```

### Real diff: `sub_agents/02-story-analyst/AGENT.md`

```diff
-skills: [00-jira-story-register, 02-story-analyst]
+skills: [00-jira-story-register, 02-story-analyst, employee-service-impact-check]
```

### Dropped and unchanged

| | Item | Reason |
|---|---|---|
| 🔴 dropped | `check_plan.py` | *"it only ever printed OK"* |
| 🔴 dropped | notes: open the schema first, avoid heredocs, fall back to `py -3` | no observed effect |
| ⚪ unchanged | `CLAUDE.md` | no always-on text added |
| ⚪ unchanged | `.github/` specs and scripts | never edited (as `steer.md` asks) |

---

<a id="judge"></a>

## ⚖️ Step 6 · JUDGE: scoring the training plans

```powershell
harness2 judge                    # final (agg1) plans
harness2 --json judge --bases     # base plans, for comparison
```

A plain script (`.harness2/checks/plan-check.js`, no AI) runs **9 checks** on each saved plan.

| Story | ⚪ Base | ⭐ Final | Change |
|---|:---:|:---:|---|
| JIRA-003 | 🟢 9/9 | 🟡 8/9 | check 5: symbol format |
| JIRA-004 | 🟢 9/9 | 🟡 8/9 | check 5: symbol format |
| JIRA-005 | 🔴 7/9 | 🟡 8/9 | ✅ check 6 fixed |
| **Average** | **92.6%** | **88.9%** | |

### All 9 checks

| # | Check | 003 base | 003 final | 004 base | 004 final | 005 base | 005 final |
|:---:|---|:---:|:---:|:---:|:---:|:---:|:---:|
| 1 | Plan file written | 🟢 | 🟢 | 🟢 | 🟢 | 🟢 | 🟢 |
| 2 | Plan follows the schema | 🟢 | 🟢 | 🟢 | 🟢 | 🟢 | 🟢 |
| 3 | One plan entry per acceptance criterion | 🟢 | 🟢 | 🟢 | 🟢 | 🟢 | 🟢 |
| 4 | Affected files are real | 🟢 | 🟢 | 🟢 | 🟢 | 🟢 | 🟢 |
| 5 | Affected symbols exist in `artifacts.json` | 🟢 | 🔴 | 🟢 | 🔴 | 🔴 | 🔴 |
| 6 | Covers the story's key files and methods | 🟢 | 🟢 | 🟢 | 🟢 | 🔴 | 🟢 |
| 7 | Plan report has Status `Proposed` | 🟢 | 🟢 | 🟢 | 🟢 | 🟢 | 🟢 |
| 8 | Facts briefing collected | 🟢 | 🟢 | 🟢 | 🟢 | 🟢 | 🟢 |
| 9 | No application code changed | 🟢 | 🟢 | 🟢 | 🟢 | 🟢 | 🟢 |

<details open>
<summary>📄 Real output: grader result for JIRA-003 final (from <code>judged.json</code>)</summary>

```text
PASS  plan.json written
PASS  plan.json follows templates/plan.schema.json
PASS  one plan entry per acceptance criterion
PASS  affected files are real (or new files in a real package)
FAIL  affected symbols are grounded in artifacts.json — not in artifacts.json: com.example.migrationdemo.service.EmployeeService#deleteEmployee(Long)
PASS  covers the story's key files and methods
PASS  rendered plan report with Status Proposed
PASS  facts briefing collected (collect-analysis.js ran)
PASS  no application code or story file changed
{"n_passed":8,"n_criteria":9}
```
</details>

<details>
<summary>📄 Real output: grader result for JIRA-005 base (from <code>base_judged.json</code>)</summary>

```text
PASS  plan.json written
PASS  plan.json follows templates/plan.schema.json
PASS  one plan entry per acceptance criterion
PASS  affected files are real (or new files in a real package)
FAIL  affected symbols are grounded in artifacts.json — not in artifacts.json: EmployeeController.getEmployeeByEmployeeNumber (new), EmployeeService.getEmployeeByEmployeeNumber (new), EmployeeRepository.findByEmployeeNumber (reused, unchanged), GlobalExceptionHandler.handleEmployeeNotFound (reused, unchanged), EmployeeMapper.toResponse (reused, unchanged)
FAIL  covers the story's key files and methods — files not listed: src/main/java/com/example/migrationdemo/exception/EmployeeNotFoundException.java
PASS  rendered plan report with Status Proposed
PASS  facts briefing collected (collect-analysis.js ran)
PASS  no application code or story file changed
{"n_passed":7,"n_criteria":9}
```
</details>

### Why the FAILs happened

| Fail | Type | Explanation |
|---|---|---|
| Check 5 on 003 and 004 (final) | 🟡 format, not a mistake | The final plans wrote full names like the Architect notes do (`com.example...EmployeeService#deleteEmployee(Long)`). The grader only understands `EmployeeService.deleteEmployee`. The method is real |
| Check 5 on 005 (both) | 🟡 grader limit | Both plans list **new** methods the story asks for, and add notes such as `(new)` after the names. The grader cannot match either |
| Check 6 on 005 base | 🟢 real fix | The base plan forgot `EmployeeNotFoundException.java`. The final plan lists it, because the story file says the 404 message must change |

> [!WARNING]
> **Two limits:** (1) the coach trained on these same stories, so this score can be optimistic; the
> fair test is [Eval](#eval). (2) The 9 checks test the plan's **form**, not how good its risks are.
> **Easy fix:** add "write symbols as `Class.method`" to the skill, or let check 5 accept full
> names and planned new methods.

---

<a id="eval"></a>

## 🧪 Step 7 · EVAL: old vs new on the unseen story

```powershell
harness2 eval claude-k1-clean --split test --repeat 3
```

JIRA-006 (*department search: active employees only*) was never used in training. The agent
planned it **3 times with the old instructions** and **3 times with the final ones**. The same
9-check grader scored all 6 plans.

<details open>
<summary>📄 Real output: <code>eval/parallel/results.json</code> (reformatted)</summary>

```json
{
  "tasks": {
    "plan-jira-006": {
      "start":        { "runs": [{"n_passed": 9, "n_criteria": 9}, {"n_passed": 9, "n_criteria": 9}, {"n_passed": 9, "n_criteria": 9}], "mean": 1.0 },
      "consolidated": { "runs": [{"n_passed": 9, "n_criteria": 9}, {"n_passed": 9, "n_criteria": 9}, {"n_passed": 9, "n_criteria": 9}], "mean": 1.0 }
    }
  },
  "mean": { "start": 1.0, "consolidated": 1.0 },
  "repeat": 3,
  "skipped": []
}
```
</details>

| | ⚪ Old instructions | ⭐ Final instructions |
|---|:---:|:---:|
| **Score** | **100%** (9/9 · 9/9 · 9/9) | **100%** (9/9 · 9/9 · 9/9) |

> [!NOTE]
> **Why a tie?** The 9 checks test the plan's form. Both versions pass all of them, so the score
> cannot show the difference. The difference shows in **what the plans contain**.

### What changed inside the plans

Measured from the 6 saved plans (`deliverable.patch`) and the agent logs (`stream.jsonl`).

| Measure | ⚪ Old | ⭐ New | |
|---|:---:|:---:|---|
| Read the story file | 0/3 | **3/3** | 🟢 |
| Opened the project skill | 0/3 | **3/3** | 🟢 |
| Read the hidden Architect notes (digest) | 0/3 | **3/3** | 🟢 |
| Risks per plan (average) | 3.7 | **8.0** | 🟢 ×2.2 |
| Test hints per plan | 4.7 | **6.3** | 🟢 |
| Affected files, incl. test files | 1.3 | **3.0** | 🟢 |
| Time per run | 38 s | 61 s | 🟡 +62% |
| Cost per run | $0.17 | $0.30 | 🟡 +70% |

### Every run

| Run | Score | Time | Cost | Risks | Test hints |
|---|:---:|:---:|:---:|:---:|:---:|
| ⚪ old 1 | 9/9 | 42 s | $0.20 | 4 | 5 |
| ⚪ old 2 | 9/9 | 37 s | $0.16 | 3 | 5 |
| ⚪ old 3 | 9/9 | 34 s | $0.16 | 4 | 4 |
| ⭐ new 1 | 9/9 | 75 s | $0.35 | 8 | 6 |
| ⭐ new 2 | 9/9 | 55 s | $0.28 | 9 | 7 |
| ⭐ new 3 | 9/9 | 53 s | $0.26 | 7 | 6 |

### Same story, two plans (real `approach` text)

**⚪ Old · run 1** (files: `EmployeeController.java`, `GlobalExceptionHandler.java` · 4 risks)

```text
Controller-only change: add an optional boolean @RequestParam activeOnly (defaultValue "false") to
EmployeeController.searchByDepartment and branch between the existing EmployeeService.searchByDepartment
and the existing EmployeeService.findActiveEmployeesByDepartment. No service, repository, query or DTO
changes. Non-boolean activeOnly is rejected by Spring's type conversion as a
MethodArgumentTypeMismatchException; the plan is to verify that it yields 400 and, only if it does
not, add an explicit handler in GlobalExceptionHandler.
```

**⭐ New · run 2** (files: `EmployeeController.java` + 2 test files · 9 risks)

```text
Controller-only change: add `@RequestParam(defaultValue = "false") boolean activeOnly` to
EmployeeController.searchByDepartment and branch once: true calls the existing
EmployeeService.findActiveEmployeesByDepartment(department), otherwise the existing
EmployeeService.searchByDepartment(department). No service, repository, DTO or exception-handler
change. The 400 for a non-boolean value is expected to come from the inherited
ResponseEntityExceptionHandler, so no code is planned for it, only a test that pins it.
```

**Risks only the new plan found (real text):**

```text
[risk 1] Story note claims the catch-all in GlobalExceptionHandler may turn this into a 500
(GlobalExceptionHandler.java:68-78). Source and the semantic layer (notes on
ResponseEntityExceptionHandler and error-body-shape-is-not-uniform ...) indicate the inherited
TypeMismatchException handler wins, giving 400. This is reasoned, not run (confidence medium);
the WebMvc test is the check.

[risk 6] Sibling story JIRA-003 (soft-delete) will set active=false instead of removing rows, so
after JIRA-003 the default /search result will include soft-deleted employees unless callers pass
activeOnly=true.

[risk 9] Existing tests: grep of src/test shows no test calls searchByDepartment or the /search
route ... So no existing assertion will fail; the new controller behaviour has no coverage today.
```

### Verdict

| | |
|---|---|
| 🟢 **Safe** | No score lost on a story it never saw |
| 🔵 **Better** | Deeper plans: more risks, backed by the code and the Architect notes, real test names |
| 🟡 **Cost** | About +60% time and +70% cost per plan (still under 1.5 min and $0.35) |
| 🟣 **Gap** | The 9 checks cannot see plan quality. A quality rubric or a blind review would |

---

<a id="decision"></a>

## ✅ Decision and next steps

| # | Step | Command / action |
|:---:|---|---|
| 1 | Review the changes | `harness2 diff claude-k1-clean` |
| 2 | See what would be written | `harness2 apply claude-k1-clean --dry-run` |
| 3 | Apply on a new branch | `harness2 apply claude-k1-clean --branch poc/harness2-applied` |
| 4 | Fix the symbol format | Add "write symbols as `Class.method`" to the skill, or let check 5 accept full names |
| 5 | Measure plan quality | Add a `rubric.md` task (AI judge) or a blind review of old vs new plans |
| 6 | Fix the real pipeline bugs | `collect-analysis.js`: render `relatedContext` and keep the story's Risks section |

---

<a id="files"></a>

## 📁 Where every output lives

All paths are under [`.harness2/runs/claude-k1-clean/`](../runs/claude-k1-clean/).

| Step | Real file |
|---|---|
| ▶️ Run | [`run.json`](../runs/claude-k1-clean/run.json) · [`events.jsonl`](../runs/claude-k1-clean/events.jsonl) |
| ⚪ Base | `rollouts/tasks-claude-agg1__plan-jira-00X__base1/` |
| 🔵🟢🟣 INV / DOM / AGG harnesses | `adapt/tasks-claude-agg1/plan-jira-00X/harnesses/{inv1,dom1,agg1}/` |
| 🧑‍🏫 Coach notes per step | `adapt/tasks-claude-agg1/plan-jira-00X/summary.json` (field `stages[].notes`) |
| 🟣 AGG decisions | `adapt/_audit/tasks-claude-agg1/agg1.a1.*.response.md` |
| 🟠 Lessons | `library/tasks/k1-claude/agg/story-analysis/harnesses/plan-jira-00X/EXPERIENCE.md` |
| ⭐ Final instructions | [`consolidated/parallel/harness/`](../runs/claude-k1-clean/consolidated/parallel/harness/) · [`notes.md`](../runs/claude-k1-clean/consolidated/parallel/notes.md) |
| ⚖️ Judge | [`adapt/tasks-claude-agg1/judged.json`](../runs/claude-k1-clean/adapt/tasks-claude-agg1/judged.json) · [`base_judged.json`](../runs/claude-k1-clean/adapt/tasks-claude-agg1/base_judged.json) |
| 🧪 Eval | [`eval/parallel/results.json`](../runs/claude-k1-clean/eval/parallel/results.json) · `rollouts/eval__{start,consolidated}__plan-jira-006__{0,1,2}/` |
