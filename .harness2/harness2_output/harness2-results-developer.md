# 🛠️ Harness² Results: Developer Agent

**Run:** `claude-dev-k1` · **Date:** 29 Nov 2026 · **Agent trained:** `03-developer`
Every number, quote and code block below is copied from the real run files in
[`.harness2/runs/claude-dev-k1/`](../runs/claude-dev-k1/).
Companion page: [Story Analyst results](harness2-results-story-analyst.md).

> [!IMPORTANT]
> **In one line:** Both the old and the new instructions produced code that passed every hidden
> acceptance test (100% → 100%). The new instructions changed **how** the agent works: it now runs
> the tests **before** it changes any code (0/3 → 3/3 runs). As a result it can prove which failures
> already existed, catch wrong claims in the story, and it writes more tests (5.0 → 7.7 per story).

---

## 📊 At a glance

| | |
|---|---|
| 📚 Training stories | **JIRA-003 · JIRA-004 · JIRA-005** (implement the approved plan) |
| 🔒 Test story (never seen) | **JIRA-006** |
| 🔁 Model calls in training | **25** (12 agent runs + 13 coach sessions) |
| ⏱️ Training time | **37 min** |
| 💵 Estimated cost | **$13.12** training + **$1.76** eval (covered by the Claude subscription) |
| ⚖️ Judge (training results) | **100% → 100%** (9/9 on every story, base and final) |
| 🧪 Eval score (JIRA-006) | **100% → 100%** |
| 🧪 Ran tests before editing (JIRA-006) | **0/3 → 3/3** |
| ✍️ New tests written per story (JIRA-006) | **5.0 → 7.7** |

**Contents:** [Agents](#agents) · [Setup](#setup) · [0 Run](#run) · [1 Base](#base) ·
[2a INV](#inv) · [2b DOM](#dom) · [3 AGG](#agg) · [4 Lessons](#lessons) · [5 Final](#final) ·
[6 Judge](#judge) · [7 Eval](#eval) · [Decision](#decision) · [Files](#files)

---

<a id="agents"></a>

## 👥 The two agents

| | Role | Model | What it does |
|---|---|---|---|
| 🤖 | **Our Claude Code harness agent** (`03-developer`) | Claude Sonnet 5.5 · effort medium | Implements an **Approved** plan inside a throwaway git worktree, compiles it, and writes the diff, `dev-notes.json` and a development report |
| 🧑‍🏫 | **Harness² coach agent** | Claude Opus 5.5 · effort high | Reads everything the developer did and rewrites its instructions (`.claude/skills/03-developer/`, other skills, agents, scripts) |

| Colour | Step | Long name | In one line |
|:---:|---|---|---|
| ⚪ | **BASE** | Baseline | The developer implements the story with the old instructions |
| 🔵 | **INV** | Invariant | The coach adds a **habit**: a better way of working, useful in any project |
| 🟢 | **DOM** | Domain | The coach adds **knowledge** about this codebase |
| 🟣 | **AGG** | Aggregate | Keep what helped, drop the rest, run the merged version |
| 🟠 | **LESSON** | Experience | The coach rates each change and leaves a note for the next story |
| ⭐ | **FINAL** | Consolidation | One instruction set built from all three stories |
| ⚖️ | **JUDGE** | Scoring | A script runs 9 checks, including hidden tests, on the training results |
| 🧪 | **EVAL** | Evaluation | Old vs new instructions on the unseen story JIRA-006 |

---

<a id="setup"></a>

## 🧰 How the developer harness was set up

The developer only works on a plan whose Status is exactly `Approved`. The repository had no
approved plans for JIRA-003 to 006, so the setup used the story analyst's own plans.

| Piece | What it is | Where |
|---|---|---|
| 📌 **Fixture commit** | Same code as `poc/harness2`, plus **approved plans** for JIRA-003..006 (the story analyst's plans from run `claude-k1-clean`, Status set to `Approved`) | branch `poc/harness2-dev-fixtures` · `7b10e58` |
| 📝 **Tasks** | `implement-jira-003/004/005` (train) and `implement-jira-006` (test); each `task.toml` points at the fixture commit with `ref` | [`.harness2/tasks/implement-jira-00X/`](../tasks/) |
| ⚖️ **Grader** | `dev-check.js`: 9 checks, no AI | [`.harness2/checks/dev-check.js`](../checks/dev-check.js) |
| 🔒 **Hidden acceptance tests** | One JUnit class per story (real controller + real service, mocked repository). The agent never sees them | `implement-jira-00X/check/HiddenAcceptanceJira00XTest.java` |
| 🧭 **Steer** | New section: "What good work looks like for a development request" | [`.harness2/steer.md`](../steer.md) |

**The grader's 9 checks:** report written · diff captured · `Compiled` · `dev-notes` covers every
acceptance criterion · the story's key files changed · diff stays inside `src/` · real working
tree untouched · **hidden acceptance tests pass** · **no existing unit test broken** (the 2 actuator
tests that already fail on the untouched code are ignored).

**Checked before the run:**

| Code | Hidden tests | Grader |
|---|---|---|
| Unchanged code | 🔴 8 of 18 fail (the tests can tell good code from bad) | |
| A hand-written correct implementation | 🟢 18 of 18 pass | 🟢 9/9 |
| An empty result that edited the real tree | | 🔴 0/9 |

> [!NOTE]
> **One pipeline fix was needed.** `03-developer` put every story's worktree in
> `%TEMP%\pipeline-dev\<story>`, so two runs of the same story at the same time (Harness² runs inv1
> and dom1 together) would share and delete one folder. The fixture commit adds a per-checkout
> folder: `%TEMP%\pipeline-dev\<hash>\<story>`. `poc/harness2` itself is unchanged.

---

<a id="run"></a>

## ▶️ Step 0 · The training run

```powershell
harness2 run --split train --only-domains development --name claude-dev-k1
```

**Real console output:**

```text
  [development] 1/3 ok           implement-jira-003
  [development] 2/3 ok           implement-jira-004
  [development] 3/3 ok           implement-jira-005
Run claude-dev-k1: 3 task(s) done, 0 failed · $13.12 spent · 25 model calls
Final harness (parallel): D:\Office Research\harness 2\.harness2\runs\claude-dev-k1\consolidated\parallel\harness
```

### Timeline (from `events.jsonl`)

| Step | Who | JIRA-003 | JIRA-004 | JIRA-005 |
|---|---|---|---|---|
| 1 · base1 run | 🤖 Agent | 122 s · $0.36 | 150 s · $0.30 | 60 s · $0.17 |
| 2 · inv1 idea | 🧑‍🏫 Coach | 79 s · $0.72 | 146 s · $0.98 | 139 s · $0.71 |
| 2 · dom1 idea | 🧑‍🏫 Coach | 157 s · $0.74 | 133 s · $0.87 | 137 s · $0.74 |
| 3 · inv1 run | 🤖 Agent | 115 s · $0.24 | 137 s · $0.33 | 162 s · $0.34 |
| 3 · dom1 run | 🤖 Agent | 108 s · $0.28 | 130 s · $0.39 | 129 s · $0.36 |
| 4 · agg1 idea | 🧑‍🏫 Coach | 99 s · $0.82 | 104 s · $1.02 | 78 s · $0.57 |
| 5 · agg1 run | 🤖 Agent | 96 s · $0.26 | 140 s · $0.39 | 136 s · $0.29 |
| 6 · lesson | 🧑‍🏫 Coach | 104 s · $0.69 | 122 s · $0.73 | 85 s · $0.39 |
| **Story total** | | **11 min 36 s** | **13 min 24 s** | **11 min 4 s** |

⭐ **Final consolidation:** 🧑‍🏫 Coach · 60 s · $0.44

| Where the cost goes | |
|---|---|
| 🤖 Agent runs (12) | **$3.71** 🟦🟦🟦 (28%) |
| 🧑‍🏫 Coach sessions (13) | **$9.41** 🟪🟪🟪🟪🟪🟪🟪 (72%) |

<details>
<summary>📄 Real output: <code>events.jsonl</code> for JIRA-003</summary>

```json
{"t": "2026-11-29T05:50:03Z", "kind": "task_start", "task": "implement-jira-003", "domain": "development", "status": "running"}
{"t": "2026-11-29T05:52:05Z", "kind": "rollout", "task": "implement-jira-003", "label": "base1", "ok": true, "delivered": true, "cost_usd": 0.3578714, "wall_s": 121.737}
{"t": "2026-11-29T05:53:24Z", "kind": "session", "label": "inv1.a1", "model": "claude-login/claude-opus-5-5", "ok": true, "cost_usd": 0.717, "wall_s": 79}
{"t": "2026-11-29T05:54:42Z", "kind": "session", "label": "dom1.a1", "model": "claude-login/claude-opus-5-5", "ok": true, "cost_usd": 0.736, "wall_s": 157}
{"t": "2026-11-29T05:56:30Z", "kind": "rollout", "task": "implement-jira-003", "label": "dom1", "ok": true, "delivered": true, "cost_usd": 0.282, "wall_s": 108}
{"t": "2026-11-29T05:56:37Z", "kind": "rollout", "task": "implement-jira-003", "label": "inv1", "ok": true, "delivered": true, "cost_usd": 0.237, "wall_s": 115}
{"t": "2026-11-29T05:58:17Z", "kind": "session", "label": "agg1.a1", "model": "claude-login/claude-opus-5-5", "ok": true, "cost_usd": 0.816, "wall_s": 99}
{"t": "2026-11-29T05:59:53Z", "kind": "rollout", "task": "implement-jira-003", "label": "agg1", "ok": true, "delivered": true, "cost_usd": 0.265, "wall_s": 96}
{"t": "2026-11-29T05:59:53Z", "kind": "selection", "task": "implement-jira-003", "mode": "agg", "chosen": "agg1"}
{"t": "2026-11-29T06:01:39Z", "kind": "session", "label": "experience.agg1", "model": "claude-login/claude-opus-5-5", "ok": true, "cost_usd": 0.690, "wall_s": 104}
{"t": "2026-11-29T06:01:39Z", "kind": "task_done", "task": "implement-jira-003", "domain": "development", "status": "ok"}
```

A few fields are left out and decimals are rounded, to keep the lines short.
</details>

---

<a id="base"></a>

## ⚪ Step 1 · BASE: the developer with the old instructions

**✅ What went right in all 3 stories:** the developer followed the canonical procedure
(`list-workload` → read the plan → `create-worktree` → edit inside the worktree → `finalize-change`
→ `dev-notes` → `render-dev-report`), never touched the real tree, got `Compiled`, and its code
passed every hidden acceptance test.

### 🔍 The gap: it never measured the old code

`finalize-change.js` compiles the change and then **deletes the worktree**. If the developer did not
run the tests before it changed the code, nothing unmodified is left to compare against.

| Story | Time | Tests added | Tested before editing? | Real quote from the base1 report |
|---|:---:|:---:|:---:|---|
| **JIRA-003** Soft delete | 122 s | 6 | ❌ | *"I didn't run them on the unmodified code, so I can't confirm they were already failing."* |
| **JIRA-004** 400 not 500 | 150 s | 9 | ❌ | *"I didn't run it on the unchanged code, so that claim is still unverified."* |
| **JIRA-005** Lookup by number | 60 s | **0** | ❌ no tests at all | *"I didn't run any tests."* |

What the coach found in each base run (real, shortened):

```text
[JIRA-003] mvn test showed testActuatorHealth_Public / testActuatorInfo_Public failing (404).
           finalize-change.js then deleted the worktree, so it could not tell old failures from new.
[JIRA-004] The plan's test hint said "First run a throwaway WebMvc request for ?salary=abc against the
           unchanged code". base1 edited production code first and never ran a test on the old code.
[JIRA-005] Edits and finalize-change.js in one Bash call, 0 tests, the plan's AC4/AC5 "lock in with
           a test" items dropped, and still "deviationsFromPlan": [].
```

> [!WARNING]
> The grader still gave base1 **9/9** on all three stories, because its code worked. The gap is in
> the **evidence**: the reports could not say what the old code did, and JIRA-005 shipped with no
> tests at all.

---

<a id="inv"></a>

## 🔵 Step 2a · INV: a better way of working

| Story | 🧑‍🏫 Coach added | 🤖 What happened in the inv1 run |
|---|---|---|
| **JIRA-003** | 📝 section *"Running tests around the canonical steps"*: baseline before editing, again after, `git stash -u` fallback, never test in the real tree<br>📝 4 lines in `CLAUDE.md` (script paths, harmless `DEP0190` warning, cwd resets, report the script's status) | ✅ ran the baseline first: *"Baseline: the two actuator tests already fail before my edits"*<br>✅ reported the failures as pre-existing **with evidence** |
| **JIRA-004** | 📝 section *"Run tests against the unchanged code before finalizing"*: **write the new tests first**, run them on old code, compare after<br>➕ new script `test_baseline.py` (runs Maven, saves results outside the worktree, sorts tests into pre-existing / new failure / fixed) | ✅ the baseline showed the story's "500" claim was **wrong**<br>✅ recorded it in `deviationsFromPlan` |
| **JIRA-005** | 📝 section *"Verify inside the worktree before finalizing"*: 5 ordered steps<br>➕ copied `test_baseline.py` | ✅ 12-test baseline, then **11 new tests** (counted in the diff) covering every plan item, including the AC5 integration test, which it ran<br>✅ `finalize-change.js` as its own call |

<details open>
<summary>📄 Real output: the baseline that caught a wrong story claim (JIRA-004 inv1)</summary>

```text
[baseline] 17 tests, 4 failing -> C:\Users\USER\AppData\Local\Temp\pipeline-baseline\JIRA-004\baseline.json
  FAIL EmployeeControllerTest#testActuatorHealth_Public: Status expected:<200> but was:<404>
  FAIL EmployeeControllerTest#testActuatorInfo_Public: Status expected:<200> but was:<404>
  FAIL EmployeeControllerTest#testHighEarners_NegativeSalary_Returns400ErrorResponse: Status expected:<400> but was:<200>
  FAIL EmployeeControllerTest#testHighEarners_NonNumericSalary_Returns400ErrorResponse: No value at JSON path "$.error"

  ... (production code changed) ...

[after] 17 tests, 2 failing -> C:\Users\USER\AppData\Local\Temp\pipeline-baseline\JIRA-004\after.json
  FAIL EmployeeControllerTest#testActuatorHealth_Public: Status expected:<200> but was:<404>
  FAIL EmployeeControllerTest#testActuatorInfo_Public: Status expected:<200> but was:<404>

Compare baseline -> after:
  pre-existing (failed before and after): ...
```

**What this proves:** the story said `salary=abc` returns **500** today. On the old code it returned
**400 with Spring's ProblemDetail body** (no `$.error` field), and `salary=-1` returned **200**. The
developer could say exactly what was wrong, and the two actuator failures were proven to be old.
</details>

<details>
<summary>📄 Real output: a wasted run the coach later turned into a rule (JIRA-004 inv1)</summary>

```text
Traceback (most recent call last):
  File "<stdin>", line 3, in <module>
FileNotFoundError: [Errno 2] No such file or directory: '/tmp/t.txt'
```

Windows `python` cannot see Git Bash's `/tmp`. The final instructions now say: *"put snippet files
in the scratchpad."*
</details>

---

<a id="dom"></a>

## 🟢 Step 2b · DOM: knowledge about this codebase

The DOM idea was a new skill, **`employee-service-codebase`**: package layout, the error-handling
contract (`ErrorResponse` vs Spring's ProblemDetail), how the existing tests are written, the
actuator failures, and which story owns which concern.

| Story | 🧑‍🏫 Coach added | 🤖 What happened in the dom1 run |
|---|---|---|
| **JIRA-003** | ➕ skill `employee-service-codebase`: contracts, test style, "known baseline failures", **scope rule** (cover a planned test in a class already in scope), sibling-story list<br>📝 pointers in the 03 and 02 skills + `AGENT.md` preload | ✅ ran a baseline before editing<br>✅ added the delete-then-get test for AC5 (the scope rule). base1 shipped AC5 with *"No test was added"* |
| **JIRA-004** | 🔧 skill re-checked: "capture current behaviour before editing", **one regression test per status the AC names**, error-handling contract table | ✅ the **only** run that added the planned **409** lock-in test (base1: *"I didn't add a test for it"*) |
| **JIRA-005** | 🔧 skill: "a convincing test" by AC kind; "lock in with a test" counts even when `affectedFiles` lists only `src/main` | ❌ trusted a **stale fact** in the skill (*"EmployeeRepositoryIntegrationTest extends AbstractIntegrationTest: Testcontainers PostgreSQL, needs Docker"*) and **dropped the planned AC5 integration test** |

> [!CAUTION]
> **The stale fact was false.** The inv1 run opened the class and found that `AbstractIntegrationTest`
> runs on **H2** (`@SpringBootTest @ActiveProfiles("test")`, `jdbc:h2:mem:testdb`). Only
> `EmployeeRepositoryIntegrationTest` needs Docker. This one wrong line in the DOM skill made the
> agent skip work. It is the main reason the final instructions **measure** facts instead of
> **stating** them.

---

<a id="agg"></a>

## 🟣 Step 3 · AGG: keep what helped, drop the rest

The coach's real decisions, shortened. `+` = kept or added · `!` = revised · `-` = dropped.

### JIRA-003 · Decision: **MERGE**

```diff
+ kept    -> inv1's baseline test loop in .claude/skills/03-developer/SKILL.md (before editing and again after;
+            git stash -u once if skipped; never in the real tree; Docker tests out of the loop)
- dropped -> inv1's CLAUDE.md lines -> nothing in any trajectory shows a failure they would prevent
! revised -> dom1's skill employee-service-codebase: kept the contracts, test style and the scope rule;
!            removed the duplicated baseline steps; marked the actuator failures as verified
+ kept    -> dom1 adding employee-service-codebase to the skills: preload of sub_agents/03-developer/AGENT.md
- dropped -> dom1's pointer in .claude/skills/02-story-analyst/SKILL.md -> no story-analysis rollout justifies it
```

### JIRA-004 · Decision: **MERGE**

```diff
+ kept    -> inv1: "Run tests against the unchanged code before finalizing" (revised: plain mvn named as an
+            equal alternative; observed status and body go in deviationsFromPlan; the /tmp fact added)
+ kept    -> inv1: .claude/skills/03-developer/scripts/test_baseline.py
+ kept    -> dom1: employee-service-codebase (fact updated: ?salary=abc returns 400 ProblemDetail, not 500)
+ kept    -> dom1: pointer from 03-developer to employee-service-codebase
- dropped -> inv1's workspace-facts paragraph -> the same facts are in the codebase skill
```

### JIRA-005 · Decision: **ADOPT inv1**

```diff
+ adopted -> inv1: "Verify inside the worktree before finalizing" + test_baseline.py
! revised -> inv1's Docker line -> AbstractIntegrationTest runs on H2; only @Testcontainers classes need Docker
- dropped -> dom1's employee-service-codebase skill + pointer -> its false "needs Docker" fact made dom1
             drop the planned AC5 test; inv1 got the same and more without the skill
```

### The four runs side by side

Number = new tests written · 🧪 = ran the tests on the old code before editing · ⚠️ = plan items
dropped without saying so

| Story | ⚪ base1 | 🔵 inv1 | 🟢 dom1 | 🟣 agg1 |
|---|:---:|:---:|:---:|:---:|
| JIRA-003 | 6 | 5 🧪 | 6 🧪 | 6 🧪 |
| JIRA-004 | 9 | 9 🧪 | 10 🧪 | 10 🧪 |
| JIRA-005 | **0** ⚠️ | 11 🧪 | 8 ⚠️ | 7 🧪 |

> [!TIP]
> The pattern: **every run with the baseline step tested before editing; no base run did.**

---

<a id="lessons"></a>

## 🟠 Step 4 · LESSONS: notes for the next story

| Rating | Meaning |
|---|---|
| 🟢 **helped** | The result was clearly better because of this change |
| 🔴 **hurt** | The change made the result worse |
| ⚪ **no observed effect** | Nothing changed |
| 🟡 **confounded** | It changed together with other things, so we cannot tell which one helped |

<details open>
<summary>📄 Real output: every rating (from the three EXPERIENCE.md files)</summary>

| Story | Change | Rating |
|---|---|---|
| 003 | 03-developer SKILL.md baseline section | 🟢 helped (3/3 candidate runs ran a baseline vs 0/1 base) |
| 003 | `employee-service-codebase` skill | 🟡 confounded (the scope rule is the most likely helpful part) |
| 003 | `sub_agents/03-developer/AGENT.md` preload | ⚪ no observed effect |
| 003 | 02-story-analyst pointer | ⚪ no observed effect |
| 003 | `CLAUDE.md` lines | ⚪ no observed effect |
| 004 | "Run tests against the unchanged code" (inv1 form) | 🟢 helped |
| 004 | revised baseline section + shell facts (agg1 form) | 🟡 confounded |
| 004 | `test_baseline.py` | ⚪ no observed effect (plain mvn matched it) |
| 004 | `employee-service-codebase` skill | 🟢 helped (the per-status 409 test) |
| 004 | pointer to the codebase skill | 🟡 confounded |
| 005 | "Verify inside the worktree before finalizing" (steps 1–5) | 🟢 helped |
| 005 | `test_baseline.py` | 🟡 confounded |
| 005 | the Docker/base-class sentence | ⚪ no observed effect |
| 005 | `employee-service-codebase` skill | 🟡 confounded |
| 005 | pointer paragraph to the codebase skill | 🟡 confounded |
| 005 | `CLAUDE.md`, 02-story-analyst, sub_agents, hooks | ⚪ no observed effect |
</details>

### The lesson chain

| Story | 📝 Real lesson (shortened) | Confidence | ➡️ Used next |
|---|---|:---:|---|
| **JIRA-003** | *"Add a short step between creating the workspace and the first edit. The step runs the plan's affected test classes in the fresh workspace and notes which already fail, then re-runs the same command after editing and before the destructive finalize step."* | 🟡 medium | JIRA-004: "write the new tests first" was added |
| **JIRA-004** | *"Add an explicit ordered step between creating the worktree and the first production edit"*. Evidence: *"Every one ran its new tests on unchanged code before editing, found that the story's '500' claim was false (400 ProblemDetail; -1 → 200), and recorded it in deviationsFromPlan."* | 🟡 medium | JIRA-005: the 5-step procedure |
| **JIRA-005** | *"(1) run the existing tests … on the unchanged worktree before any edit … (2) treat every acceptanceCriteriaPlan item, test items included, as required work; (3) re-run … and compare against the baseline; (4) only then invoke the gate script, as its own call; (5) … put any planned item not done in deviationsFromPlan."* | 🟡 medium | FINAL: exactly these 5 steps |

---

<a id="final"></a>

## ⭐ Step 5 · FINAL: the new instructions

```powershell
harness2 diff claude-dev-k1
```

> *"I made one change, in the place every task's evidence pointed to. Nothing always-on changed:
> CLAUDE.md is still empty, and the subagents, the other skills and the hooks stay as they were."*
> — real first lines of `consolidated/parallel/notes.md`

### Before vs after

```text
BEFORE (base)                                   AFTER (final)
.claude/skills/03-developer/                    .claude/skills/03-developer/
└── SKILL.md   (pointer, 1 rule line)           ├── SKILL.md   + "Verify inside the worktree before finalizing"
                                                └── scripts/test_baseline.py              NEW
```

### Real diff: `.claude/skills/03-developer/SKILL.md` (shortened)

```diff
 Read `.github/skills/03-developer/SKILL.md` before acting. Refuse any plan whose `Status` is not exactly `Approved`; ...
+
+## Verify inside the worktree before finalizing (Claude-specific)
+
+`finalize-change.js` only runs `compile` and `test-compile`, then **deletes the worktree**. It runs
+no tests. Anything about the unchanged code ("did this already fail?", "what does this return
+today?") must be measured between `create-worktree.js` and `finalize-change.js`.
+
+1. **Baseline before any production edit.** Run the existing test classes that cover the affected
+   files (the plan's `testHints`) on unchanged code:
+   `python .claude/skills/03-developer/scripts/test_baseline.py --worktree "<worktree>" --story <ID> --label baseline --tests "ClassA,ClassB"`
+   (plain `cd "<worktree>" && mvn -q test -Dtest=...` works too). When the story changes existing
+   behaviour, or the plan/story/`openQuestions` claim what the code does today, write the new tests
+   first (test files only) and include them. Measure known failures yourself; don't take them from text.
+2. **Implement the whole AC plan.** Every `acceptanceCriteriaPlan` item counts, including "lock in
+   with a test" items, even when `affectedFiles` lists only `src/main`. For a "keeps current
+   behaviour" AC, write one regression test per status or route it names.
+3. **Re-run and compare**, adding the new tests: `... --label after --compare baseline`. Fix NEW
+   failures inside plan scope. Report pre-existing ones in `followUps`, and don't fix them.
+4. **Check the diff** with `git -C "<worktree>" status --short` and `diff --stat`. ... Then run
+   `finalize-change.js` as its own call, never chained after edits.
+5. **dev-notes.json**: base each `howOrWhyNot` on these runs. A plan or story claim the baseline
+   contradicted goes in `deviationsFromPlan` with the observed status and body. Use `[]` only if
+   every AC-plan item is in the diff.
+
+... Open a test base class before deciding it needs Docker: only `@Testcontainers` classes do. ...
+Shell facts: Bash's cwd resets after every call ... Windows `python` cannot see Git Bash's `/tmp` ...
```

### Where each step came from

| Step | Came from |
|---|---|
| 1 · Baseline before editing | JIRA-003 (old vs new failures) + JIRA-004 (write new tests first) |
| 2 · The whole AC plan, one test per status | JIRA-005 (dropped lock-in tests) + JIRA-004 (the 409 test) + JIRA-003 (scope rule) |
| 3 · Re-run and compare | JIRA-003, JIRA-004 |
| 4 · Check the diff, finalize on its own | JIRA-005 (edits and finalize in one call) |
| 5 · Honest `dev-notes` | JIRA-004 (story claim contradicted) + JIRA-005 (`[]` with dropped items) |
| Docker / shell facts | JIRA-005 (H2 base class) + JIRA-004 (`/tmp`, CRLF) |

### Left out on purpose

| | Item | Reason (real, shortened) |
|---|---|---|
| 🔴 | `employee-service-codebase` skill | *"Workspace facts tied to particular stories. JIRA-005 shows how stale facts like these cause harm."* Its general rules are kept in step 2 |
| 🔴 | `sub_agents/03-developer` preload | no run used the subagent |
| 🔴 | `CLAUDE.md` lines, 02-story-analyst pointer | no observed effect |
| ⚪ | `CLAUDE.md`, hooks, other skills | unchanged |

---

<a id="judge"></a>

## ⚖️ Step 6 · JUDGE: scoring the training results

```powershell
harness2 judge claude-dev-k1                 # final (agg1) results
harness2 --json judge claude-dev-k1 --bases  # base results, for comparison
```

| Story | ⚪ Base | ⭐ Final |
|---|:---:|:---:|
| JIRA-003 | 🟢 9/9 | 🟢 9/9 |
| JIRA-004 | 🟢 9/9 | 🟢 9/9 |
| JIRA-005 | 🟢 9/9 | 🟢 9/9 |
| **Average** | **100%** | **100%** |

<details open>
<summary>📄 Real output: grader result for JIRA-005 final (from <code>judged.json</code>)</summary>

```text
PASS  development report written
PASS  diff captured by finalize-change.js
PASS  finalize-change.js result says Compiled
PASS  dev-notes.json covers every acceptance criterion
PASS  diff changes the story's key files
PASS  diff stays inside src/
PASS  real working tree untouched
PASS  hidden acceptance tests pass
PASS  no existing unit test broken
{"n_passed":9,"n_criteria":9}
```
</details>

> [!NOTE]
> **Why the same score?** The developer's code was already correct with the old instructions: every
> hidden acceptance test passed in every run. The grader checks **what** the code does. The coach
> improved **how** the developer proves it, which these 9 checks do not measure (see
> [Decision](#decision)).

---

<a id="eval"></a>

## 🧪 Step 7 · EVAL: old vs new on the unseen story

```powershell
harness2 eval claude-dev-k1 --split test --only-tasks implement-jira-006 --repeat 3
```

**Real console output:**

```text
Comparing the final harness with the starting one on 1 task(s), 3 run(s) each.

  TASK                START  FINAL
  implement-jira-006   100%   100%
  mean                 100%   100%  (+0 points)
```

### What changed in how the developer worked

Measured from the 6 saved results (`deliverable.patch`) and the agent logs (`stream.jsonl`).

| Measure | ⚪ Old | ⭐ New | |
|---|:---:|:---:|---|
| Hidden acceptance tests | 3/3 pass | 3/3 pass | ⚪ same |
| Ran the tests **before** changing code | 0/3 | **3/3** | 🟢 |
| Test runs per job | 0.7 | **3.3** | 🟢 |
| New tests written | 5.0 | **7.7** | 🟢 |
| Wrote the plan's integration test | 0/3 | **3/3** | 🟢 |
| Lines added (code + tests) | 66 | 105 | 🔵 |
| Time per run | 111 s | 175 s | 🟡 +58% |
| Cost per run | $0.24 | $0.35 | 🟡 +45% |

### Every run

| Run | Score | Time | Cost | Tests added | Test runs | Tested before editing |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| ⚪ old 1 | 9/9 | 99 s | $0.26 | 5 | 1 | ❌ |
| ⚪ old 2 | 9/9 | 102 s | $0.26 | 6 | 1 | ❌ |
| ⚪ old 3 | 9/9 | 131 s | $0.21 | 4 | 0 | ❌ |
| ⭐ new 1 | 9/9 | 180 s | $0.40 | 7 | 4 | ✅ |
| ⭐ new 2 | 9/9 | 204 s | $0.34 | 8 | 3 | ✅ |
| ⭐ new 3 | 9/9 | 142 s | $0.31 | 8 | 3 | ✅ |

### Same story, two reports (real `dev-notes.json` text)

**AC5** *(a non-boolean `activeOnly` returns 400)*

```text
⚪ OLD · run 1
No code was needed. The WebMvc test for activeOnly=maybe passes with 400 and no service call, so the
inherited handler does win over the catch-all.

⭐ NEW · run 2
No handler code needed. On old code activeOnly=maybe returned 200 (parameter ignored), so
testSearchByDepartment_ActiveOnlyNotBoolean_ReturnsBadRequest failed before. After the change it
returns 400 and the service is never called, confirming the inherited ResponseEntityExceptionHandler
wins over the catch-all, as the plan expected.
```

**Deviations from the plan**

```text
⚪ OLD · run 1
The plan's integration test in EmployeeRepositoryIntegrationTest (active vs inactive rows, mixed-case
department, Testcontainers) was not written or run.

⭐ NEW · run 2
The plan's integration test hint suggested saving rows and querying by activeOnly path; I wrote it at
repository level ... in EmployeeRepositoryIntegrationTest ... It was written but not run.
```

> [!TIP]
> The new report has **before/after evidence** ("returned 200 on old code … returns 400 after").
> The old one only says the test passes now.

### Verdict

| | |
|---|---|
| 🟢 **Safe** | No score lost on a story it never saw; the hidden tests pass either way |
| 🔵 **Better process** | Tests before editing (0/3 → 3/3), more tests, the planned integration test written, honest before/after evidence |
| 🟡 **Cost** | About +58% time and +45% cost per story (still about 3 min and $0.35) |
| 🟣 **Gap** | The 9 checks cannot see test quality or evidence. A rubric or review would |

---

<a id="decision"></a>

## ✅ Decision and next steps

| # | Step | Command / action |
|:---:|---|---|
| 1 | Review the changes | `harness2 diff claude-dev-k1` |
| 2 | See what would be written | `harness2 apply claude-dev-k1 --dry-run` |
| 3 | Apply on a new branch | `harness2 apply claude-dev-k1 --branch poc/harness2-dev-applied` |
| 4 | Measure what the score misses | Add checks for "tested before editing" and "every planned test written", or a `rubric.md` review of `dev-notes` |
| 5 | Harder test stories | Stories where the old instructions actually fail a hidden test would show a score difference |
| 6 | Keep the worktree fix | Move the per-checkout worktree folder from the fixture commit into the real pipeline |
| 7 | Fix a wrong fact elsewhere | The story-analyst skill (claude-k1-clean) says `AbstractIntegrationTest` uses Testcontainers; this run showed it uses H2 |

---

<a id="files"></a>

## 📁 Where every output lives

All paths are under [`.harness2/runs/claude-dev-k1/`](../runs/claude-dev-k1/).

| Step | Real file |
|---|---|
| ▶️ Run | [`run.json`](../runs/claude-dev-k1/run.json) · [`events.jsonl`](../runs/claude-dev-k1/events.jsonl) · console log `../runs/claude-dev-k1.console.log` |
| ⚪ Base | `rollouts/tasks-claude-agg1__implement-jira-00X__base1/` (`final.md`, `deliverable.patch`) |
| 🔵🟢🟣 INV / DOM / AGG harnesses | `adapt/tasks-claude-agg1/implement-jira-00X/harnesses/{inv1,dom1,agg1}/` |
| 🧑‍🏫 Coach notes per step | `adapt/tasks-claude-agg1/implement-jira-00X/summary.json` (field `stages[].notes`) |
| 🟠 Lessons | `library/tasks/k1-claude/agg/development/harnesses/implement-jira-00X/EXPERIENCE.md` |
| ⭐ Final instructions | [`consolidated/parallel/harness/`](../runs/claude-dev-k1/consolidated/parallel/harness/) · [`notes.md`](../runs/claude-dev-k1/consolidated/parallel/notes.md) |
| ⚖️ Judge | [`adapt/tasks-claude-agg1/judged.json`](../runs/claude-dev-k1/adapt/tasks-claude-agg1/judged.json) · `../runs/claude-dev-k1.bases.json` |
| 🧪 Eval | [`eval/parallel/results.json`](../runs/claude-dev-k1/eval/parallel/results.json) · `rollouts/eval__{start,consolidated}__implement-jira-006__{0,1,2}/` |
| 🧰 Setup | [`../tasks/implement-jira-00X/`](../tasks/) · [`../checks/dev-check.js`](../checks/dev-check.js) · branch `poc/harness2-dev-fixtures` |
