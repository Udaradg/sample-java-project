# 📘 Harness² report: Developer agent (`claude-dev-k1`)

> [!NOTE]
> **Auto-generated** by `.harness2/tools/h2-report.js` from [`.harness2/runs/claude-dev-k1/`](../runs/claude-dev-k1) on 01/12/2026, 10:58:59.
> Do not edit by hand: run harness2 through `node .harness2/tools/h2.js <command>` and this file refreshes itself.

| Run | Agent trained | Status | Progress | Started | Last event |
|---|---|---|---|---|---|
| `claude-dev-k1` | `03-developer` | ✅ finished | 3/3 training stories · final ✅ · eval ✅ | 2026-11-29 11:20:03 | 12:08:22 rollout implement-jira-006 |

**Sections:** [1 · Inputs and outputs](#s1) · [2 · How Harness² works](#s2) · [3 · What changed in this project](#s3)

<a id="s1"></a>

## 1 · 📥 Inputs and 📤 outputs

Harness² trains **our Claude Code Developer agent** (`03-developer`), which implements an approved plan as a compiled code change. It uses our own JIRA stories as practice tasks and gives back better instructions for the agent. The model itself never changes.

```mermaid
flowchart LR
  subgraph IN["📥 INPUTS"]
    direction TB
    A["🤖 Our Claude Code agent<br/><b>03-developer</b><br/>2 instruction files"]
    J["🎫 Our JIRA tickets<br/>train: JIRA-003 · JIRA-004 · JIRA-005<br/>test: JIRA-006"]
    T["📝 Tasks<br/>one task.md per ticket"]
    G["⚖️ Grader<br/>node check/run.js<br/>hidden from the agent"]
    S["🧭 steer.md + config.toml"]
  end
  subgraph H2["⚙️ HARNESS²"]
    direction TB
    W["🤖 Worker = our agent<br/>Claude Sonnet 5.5<br/>does the task"]
    C["🧑‍🏫 Coach<br/>Claude Opus 5.5<br/>rewrites the instructions"]
    W -->|"full record of the run"| C
    C -->|"improved instructions"| W
  end
  subgraph OUT["📤 OUTPUTS"]
    direction TB
    F["⭐ New instructions<br/>consolidated/parallel/harness"]
    LS["🟠 Lessons<br/>EXPERIENCE.md per story"]
    SC["📊 Scores<br/>judged.json · eval results.json"]
    RP["📘 This report"]
  end
  A ~~~ J ~~~ T ~~~ G ~~~ S
  F ~~~ LS ~~~ SC ~~~ RP
  IN ==>|"instructions + tickets + grader"| H2
  H2 ==>|"new instructions + scores"| OUT
  classDef inp fill:#eff6ff,stroke:#2563eb,color:#0f172a
  classDef core fill:#f5f3ff,stroke:#7c3aed,color:#0f172a
  classDef out fill:#ecfdf5,stroke:#059669,color:#0f172a
  class A,J,T,G,S inp
  class W,C core
  class F,LS,SC,RP out
```

### 📥 Inputs

| Input | What it is | Where |
|---|---|---|
| 🤖 **Our Claude Code agent** | `03-developer`: the instructions Harness² may change (25 other skill/agent files are editable too) | `.claude/skills/03-developer/SKILL.md`<br/>`sub_agents/03-developer/AGENT.md` |
| 🎫 **JIRA-003** (train) | Soft-delete employees instead of removing the database row | [`docs/agent_output/00-jira-stories/jira-story-003.md`](../../docs/agent_output/00-jira-stories/jira-story-003.md) |
| 🎫 **JIRA-004** (train) | Return 400 instead of 500 for an invalid high-earners salary threshold | [`docs/agent_output/00-jira-stories/jira-story-004.md`](../../docs/agent_output/00-jira-stories/jira-story-004.md) |
| 🎫 **JIRA-005** (train) | Look up an employee by employee number | [`docs/agent_output/00-jira-stories/jira-story-005.md`](../../docs/agent_output/00-jira-stories/jira-story-005.md) |
| 🎫 **JIRA-006** (test, never seen in training) | Let department search return only active employees | [`docs/agent_output/00-jira-stories/jira-story-006.md`](../../docs/agent_output/00-jira-stories/jira-story-006.md) |
| 📝 **Task** `implement-jira-003` | Implementation request: JIRA-003 – Soft-delete employees | [`.harness2/tasks/implement-jira-003/task.md`](../tasks/implement-jira-003/task.md) |
| 📝 **Task** `implement-jira-004` | Implementation request: JIRA-004 – 400 instead of 500 for a bad salary value | [`.harness2/tasks/implement-jira-004/task.md`](../tasks/implement-jira-004/task.md) |
| 📝 **Task** `implement-jira-005` | Implementation request: JIRA-005 – Look up an employee by employee number | [`.harness2/tasks/implement-jira-005/task.md`](../tasks/implement-jira-005/task.md) |
| 📝 **Task** `implement-jira-006` | Implementation request: JIRA-006 – Department search for active employees only | [`.harness2/tasks/implement-jira-006/task.md`](../tasks/implement-jira-006/task.md) |
| ⚖️ **Grader** | `node check/run.js` in each task's hidden `check/` folder: expected.json, HiddenAcceptanceJira003Test.java, run.js | `.harness2/tasks/<task>/check/` |
| 🧭 **Guidance** | Worker Claude Sonnet 5.5 (effort medium), coach Claude Opus 5.5 (effort high), k = 1 | [`.harness2/steer.md`](../steer.md) · [`.harness2/config.toml`](../config.toml) |

### 📤 Outputs

| Output | Where | Status |
|---|---|---|
| ⭐ New instructions for `03-developer` | [`consolidated/parallel/harness/`](../runs/claude-dev-k1/consolidated/parallel/harness) | ✅ ready (not applied) |
| 🟠 Lessons, one per story | `library/…/development/harnesses/<task>/EXPERIENCE.md` | 3/3 |
| ⚖️ Judge scores (training) | `adapt/tasks-claude-agg1/judged.json` · `base_judged.json` | ✅ |
| 🧪 Eval (old vs new on JIRA-006) | [`eval/parallel/results.json`](../runs/claude-dev-k1/eval/parallel/results.json) | ✅ |

<a id="s2"></a>

## 2 · ⚙️ How Harness² works

The same loop runs for each training story (JIRA-003 → JIRA-004 → JIRA-005). Each story starts with the lessons of the stories before it. After the last story, one final set of instructions is built and tested.

```mermaid
flowchart TB
  subgraph P1["🔁 1 · For each training story (JIRA-003 → JIRA-004 → JIRA-005)"]
    direction LR
    T["🎫 <b>Story</b><br/>one JIRA ticket"]
    B["⚪ <b>BASE</b><br/>our agent tries with<br/>today's instructions"]
    ID["🔵 <b>INV</b> + 🟢 <b>DOM</b><br/>coach writes two fixes:<br/>a habit · project knowledge<br/>agent tries each one"]
    A["🟣 <b>AGG</b><br/>coach keeps what helped<br/>agent tries the merge"]
    LE["🟠 <b>LESSON</b><br/>coach rates each change,<br/>note for the next story"]
    T --> B --> ID --> A --> LE
  end
  subgraph P2["🏁 2 · After the last story"]
    direction LR
    F["⭐ <b>FINAL</b><br/>one instruction set<br/>from all stories"]
    JE["⚖️ <b>JUDGE</b> + 🧪 <b>EVAL</b><br/>grader scores<br/>old vs new"]
    AP["✅ <b>APPLY</b><br/>if better, on a<br/>new git branch"]
    F --> JE --> AP
  end
  P1 ==>|"after the last story"| P2
  classDef base fill:#f1f5f9,stroke:#475569
  classDef inv fill:#eff6ff,stroke:#2563eb
  classDef agg fill:#f5f3ff,stroke:#7c3aed
  classDef les fill:#fffbeb,stroke:#d97706
  classDef fin fill:#fdf2f8,stroke:#db2777
  classDef jud fill:#f0fdfa,stroke:#0f766e
  class T,B base
  class ID inv
  class A agg
  class LE les
  class F fin
  class JE,AP jud
```

| Step | Who | What happens |
|---|---|---|
| ⚪ **BASE** | 🤖 our agent | Does the task with today's instructions. Everything it does is recorded |
| 🔵 **INV** | 🧑‍🏫 coach → 🤖 | Adds a **habit**: a better way of working, useful in any project. The agent tries again with it |
| 🟢 **DOM** | 🧑‍🏫 coach → 🤖 | Adds **project knowledge**: facts about this codebase. The agent tries again with it |
| 🟣 **AGG** | 🧑‍🏫 coach → 🤖 | Compares the three tries, keeps what helped, drops the rest. The agent tries the merge |
| 🟠 **LESSON** | 🧑‍🏫 coach | Rates each change (🟢 helped · 🔴 hurt · ⚪ no effect · 🟡 confounded) and writes a note for the next story |
| ⭐ **FINAL** | 🧑‍🏫 coach | Keeps only what helped across the stories: **one** instruction set |
| ⚖️ **JUDGE** | 📜 grader | Scores each training story, old and new instructions (no AI) |
| 🧪 **EVAL** | 🤖 + 📜 | Runs old and new instructions on a story the training never saw, and scores both |

### ⌨️ Commands for this run

| # | Command | What it does | Model calls |
|:---:|---|---|:---:|
| 1 | `harness2 doctor` | Checks Claude Code, the login, the settings and the tasks | 0 |
| 2 | `harness2 run --split train --only-domains development --name claude-dev-k1 --dry-run` | Shows the tasks and how many model calls the run will make | 0 |
| 3 | `harness2 run --split train --only-domains development --name claude-dev-k1` | Training: BASE → INV/DOM → AGG → LESSON per story, then FINAL | ~25 |
| 3 | `harness2 status claude-dev-k1 --watch` | Live progress, in a second terminal | 0 |
| 4 | `harness2 judge claude-dev-k1` | Scores the final result of each training story | 0 |
| 4 | `harness2 judge claude-dev-k1 --bases` | Scores the base results, for comparison | 0 |
| 5 | `harness2 eval claude-dev-k1 --split test --only-tasks implement-jira-006 --repeat 3` | Old vs new instructions on the unseen story, 3 runs each | 6 |
| 6 | `harness2 diff claude-dev-k1` | Shows the final instructions vs the current ones | 0 |
| 7 | `harness2 apply claude-dev-k1 --branch poc/claude-dev-k1-applied` | Writes the final instructions into `.claude/` on a new branch | 0 |

> [!TIP]
> Put `node .harness2/tools/h2.js` in front of any of these commands and this report refreshes itself: every 30 seconds during `run`, and once after `judge` and `eval`.

<a id="s3"></a>

## 3 · 🔍 What changed in this project, story by story

For each training story: what the coach added at each step, with the **exact lines** (🟩 green = added, 🟥 red = removed), what the coach said, and what was kept. Then the final instructions and the scores.

### 🎫 JIRA-003 · Soft-delete employees instead of removing the database row · ✅ done

```mermaid
flowchart LR
  B["⚪ <b>BASE</b><br/>old instructions<br/>score 9/9 · 122 s"]
  I["🔵 <b>INV</b> · a habit<br/>✏️ 03-developer/SKILL.md (+22)<br/>✏️ CLAUDE.md (+11)"]
  D["🟢 <b>DOM</b> · project knowledge<br/>✏️ 02-story-analyst/SKILL.md (+2)<br/>✏️ 03-developer/SKILL.md (+2)<br/>➕ employee-service-codebase/SKILL.md (+89)<br/>✏️ 03-developer/AGENT.md (+1 −1)"]
  A["🟣 <b>AGG</b> · MERGE<br/>✅ kept 3 · ✏️ revised 1 · ❌ dropped 2<br/>score 9/9 · 96 s"]
  LE["🟠 <b>LESSON</b><br/>🟢 helped 1 · 🔴 hurt 0<br/>⚪ no effect 3 · 🟡 confounded 1"]
  B --> I & D
  I & D --> A
  A --> LE
  classDef base fill:#f1f5f9,stroke:#475569
  classDef inv fill:#eff6ff,stroke:#2563eb
  classDef dom fill:#ecfdf5,stroke:#059669
  classDef agg fill:#f5f3ff,stroke:#7c3aed
  classDef les fill:#fffbeb,stroke:#d97706
  class B base
  class I inv
  class D dom
  class A agg
  class LE les
```

| Step | Files changed | Time · cost · score |
|---|---|---|
| ⚪ **BASE** | old instructions, unchanged | 122 s · $0.36 · 🟢 9/9 |
| 🔵 **INV** | ✏️ `.claude/skills/03-developer/SKILL.md` · +22<br/>✏️ `CLAUDE.md` · +11 | 115 s · $0.24 |
| 🟢 **DOM** | ✏️ `.claude/skills/02-story-analyst/SKILL.md` · +2<br/>✏️ `.claude/skills/03-developer/SKILL.md` · +2<br/>➕ `.claude/skills/employee-service-codebase/SKILL.md` · +89<br/>✏️ `sub_agents/03-developer/AGENT.md` · +1 −1 | 108 s · $0.28 |
| 🟣 **AGG** | ✏️ `.claude/skills/03-developer/SKILL.md` · +18<br/>➕ `.claude/skills/employee-service-codebase/SKILL.md` · +86<br/>✏️ `sub_agents/03-developer/AGENT.md` · +1 −1 | 96 s · $0.26 · 🟢 9/9 |
| 🟠 **LESSON** | 🟢 helped 1 · 🔴 hurt 0 · ⚪ no effect 3 · 🟡 confounded 1 | confidence **medium** |

#### 🔵 INV · a habit (how the agent works, in any project)

> [!NOTE]
> 🧑‍🏫 **Coach:** There was one rollout (base1, JIRA-003 development). Its procedure was mostly right. It ran list-workload, read the plan and checked Status, then create-worktree, edits in the worktree, finalize-change, dev-notes, render and list-workload again. The diff stayed in scope and the AC mapping was honest. I made two small edits and added no hooks, scripts or subagents.

✏️ **`.claude/skills/03-developer/SKILL.md`** · 22 lines added

```diff
 Read `.github/skills/03-developer/SKILL.md` before acting. Refuse any plan whose `Status` is not exactly `Approved`; edit only inside the throwaway worktree the skill's script creates, never the real working tree.
 
+## Running tests around the canonical steps
+
+`finalize-change.js` only compiles, and it deletes the worktree — so every test run has to happen
+inside the worktree, between `create-worktree.js` and `finalize-change.js`:
+
+1. **Baseline, right after `create-worktree.js` and before any edit:** run the tests you expect to
+   touch (the plan's affected test classes), e.g.
+   `cd "<worktree>" && mvn -q test -Dtest='EmployeeServiceTest,EmployeeControllerTest' 2>&1 | tail -30`.
+   Note which tests already fail.
+2. **After editing:** run the same command. A failure that also failed at baseline is pre-existing —
+   say so in `followUps`; a new failure is yours — fix it inside plan scope before finalizing.
+3. If you skipped the baseline and a failure looks unrelated, `git stash -u` in the worktree, rerun
+   that one test, `git stash pop` — once, then report what you saw. Never run tests in the real tree.
+
+Tests that need Docker (Testcontainers, classes extending `AbstractIntegrationTest`) are not part of
+this loop; leave them to later stages and say which ACs they would have covered.
+
+In this workspace (observed in a JIRA-003 run): `target/` is git-ignored, so running Maven in the
+worktree does not pollute the diff; `EmployeeControllerTest.testActuatorHealth_Public` and
+`testActuatorInfo_Public` returned 404 under `mvn test` with a diff that did not touch actuator or
+security code — their baseline status was not checked, so check it before attributing them.
+
```

✏️ **`CLAUDE.md`** · 11 lines added

```diff
+# Working in this pipeline (Claude Code, Windows)
+
+- Each `.claude/` agent/skill is a pointer: read the `.github/` spec it names, then follow it.
+- Run pipeline scripts from the repo root with their full path, e.g.
+  `node .github/skills/03-developer/scripts/list-workload.js` (the specs write `node scripts/...`,
+  relative to the skill folder). A `DEP0190` DeprecationWarning from these scripts is harmless.
+- The Bash tool resets its cwd after every call: start each command that targets a worktree with
+  `cd "/c/Users/.../pipeline-dev/<hash>/<id>" && ...`; for Edit/Write use the Windows path the
+  script printed.
+- Read script output before the next step; a script's printed status (e.g. `COMPILED`) is the fact
+  you report, not your own reading of the code.
```

#### 🟢 DOM · project knowledge (facts about this codebase)

> [!NOTE]
> 🧑‍🏫 **Coach:** There was one rollout to learn from (base1, JIRA-003 development). It went well overall: it read the approved plan, edited only inside the worktree, and made a correct minimal change to `deleteEmployee`. It added tests that followed the existing style, got Compiled, and wrote honest dev-notes. I left the procedure alone. The changes below target the three places where the rollout ended with unresolved doubt or a test gap, and save the codebase facts it paid to discover. Nothing was added to CLAUDE.md.

✏️ **`.claude/skills/02-story-analyst/SKILL.md`** · 2 lines added

```diff
 Read `.github/skills/02-story-analyst/SKILL.md` before acting. Ground every affected file/symbol in real `artifacts.json` structure, map one planned change per acceptance criterion, and never change a plan's `Status` yourself — that is a human decision.
 
+For layer layout, error and security contracts, test locations and the concerns other stories already own, open the `employee-service-codebase` skill. Re-check each fact against `artifacts.json` and the source.
+
```

✏️ **`.claude/skills/03-developer/SKILL.md`** · 2 lines added

```diff
 Read `.github/skills/03-developer/SKILL.md` before acting. Refuse any plan whose `Status` is not exactly `Approved`; edit only inside the throwaway worktree the skill's script creates, never the real working tree.
 
+Before editing, open the `employee-service-codebase` skill. It covers the contracts to keep, how the existing tests are written, the known baseline test failures, and how to cover each acceptance criterion inside `affectedFiles`.
+
```

➕ **`.claude/skills/employee-service-codebase/SKILL.md`** · new file · 89 lines

```diff
+---
+name: employee-service-codebase
+description: "Codebase facts and change checks for the Spring Boot employee service (package com.example.migrationdemo): layer layout, the error/security/entity contracts a change must keep, how the existing tests are written, known baseline test failures, and which concerns belong to other JIRA stories. Use when planning or implementing a story that touches src/main or src/test, writing tests for it, or mapping acceptance criteria to a diff in dev-notes.json."
+---
+
+# Employee service: what a practitioner checks
+
+Facts marked **(verified)** were read from source in an earlier run in this workspace. Facts marked
+**(per plan)** come from `plan_JIRA-003.md`; open the file before relying on them. Code changes,
+so re-check any fact your change depends on.
+
+## Layout and contracts
+
+- `src/main/java/com/example/migrationdemo/` is split into `controller/`, `service/`, `repository/`,
+  `entity/`, `dto/`, `mapper/`, `exception/` and `config/` **(verified)**. Put new classes in the
+  package for their layer.
+- `EmployeeService(EmployeeRepository, EmployeeMapper)`: methods are `@Transactional`, and lookups use
+  `findById(id).orElseThrow(() -> new EmployeeNotFoundException(id))` **(verified)**. Keep that
+  lookup, and keep it ahead of any write, so a missing id still returns 404.
+- `Employee.active` is a `Boolean` wrapper that defaults to `true`, with `getActive()`/`setActive()`. The constructor is
+  `new Employee(employeeNumber, firstName, lastName, email, department, BigDecimal salary)`, and the id
+  is set with `setId` **(verified)**.
+- Error contract: `GlobalExceptionHandler extends ResponseEntityExceptionHandler`. It maps
+  `EmployeeNotFoundException` to 404 and `DuplicateEmployeeException` to 409. The body is
+  `ErrorResponse{timestamp, status, error, message, path}` **(verified)**. A story that adds a new
+  error status adds a handler that returns this same body. Do not invent a new shape.
+- Security: `SecurityConfig` disables CSRF, so POST, PUT and DELETE tests need no `csrf()`. Requests without
+  authentication get 401. HTTP Basic `demo`/`demo123` is accepted **(verified)**.
+- Routes are under `/api/v1/employees`. `DELETE /api/v1/employees/{id}` returns 204, as an executed WebMvc test showed **(verified)**.
+- **(per plan)** These facts come from the plan, not from source. `getEmployeeById`, `getAllEmployees` and `searchByDepartment` do not filter on `active`. Only
+  `findHighEarners` (native SQL) and `findActiveEmployeesByDepartment` do. `Employee` has a
+  `@PreUpdate` that sets `updatedAt`. `ddl-auto=update` means there are no migration files.
+
+## Tests: where they are and how they are written
+
+- `src/test/.../service/EmployeeServiceTest`: a Mockito unit test with `@ExtendWith(MockitoExtension.class)`,
+  `@Mock EmployeeRepository`, a real `new EmployeeMapper()`, and the service built in `@BeforeEach`
+  **(verified)**. MockitoExtension uses strict stubs, so a stub that is never used fails the test.
+- `src/test/.../controller/EmployeeControllerTest`: `@WebMvcTest(EmployeeController.class)` with
+  `@Import(SecurityConfig.class)`, `@MockBean EmployeeService`, and `@WithMockUser` on each test. Mockito
+  static imports are listed one by one (`when`, `any`), so add `doThrow`, `verify` and others explicitly
+  **(verified)**. It mocks the service, so it can prove status codes and the `ErrorResponse` fields.
+  It cannot prove persistence.
+- `EmployeeRepositoryIntegrationTest extends AbstractIntegrationTest` uses Testcontainers PostgreSQL and calls
+  `deleteAll()` in its setup **(per plan)**. It needs Docker. It is the only test level where `@PreUpdate` and
+  persisted rows are visible.
+- **Known baseline failures (verified):** `EmployeeControllerTest.testActuatorHealth_Public` and
+  `testActuatorInfo_Public` return 404 under `mvn test`, because `@WebMvcTest` does not load actuator
+  endpoints. They also failed in a worktree whose change touched only delete code. Do not fix,
+  delete or disable them unless your plan says to. Report them as pre-existing.
+
+## A convincing verification for a change here
+
+1. `finalize-change.js` runs only `compile` and `test-compile`. "Compiled" says nothing about
+   behaviour or about existing tests.
+2. In the worktree, run the test classes your plan touches (`mvn -q test -Dtest='ClassA,ClassB'`)
+   **before you edit** and again after. A failure in both runs is pre-existing and goes in `followUps`.
+   A failure only in the second run is yours: fix it within scope. The earlier run skipped the baseline
+   and could only call the actuator failures "likely pre-existing".
+3. Each new test must fail on the old code. Assert the observable difference, such as the state change plus
+   `verify(repo, never()).<oldCall>(any())`, or the status plus the `ErrorResponse` fields. Asserting
+   only that nothing was thrown is not enough.
+
+## Scope decisions
+
+- The plan's `acceptanceCriteriaPlan` is binding. `testHints` are guidance.
+- An AC entry may ask for a test at a level whose file is not in `affectedFiles`, for example "an
+  integration-level delete-then-GET test". If so, first cover the same observable behaviour in a
+  test class that **is** in `affectedFiles`. For example, in the service unit test, call the write method and
+  then the read method on the same mocked entity, and assert the returned DTO. Only if no in-scope level
+  can assert it, record in `deviationsFromPlan` which AC lost which test, and why. (In the JIRA-003 run,
+  AC5 shipped with "no test" even though `EmployeeServiceTest` was in scope.)
+- Other stories in this workspace own these concerns (titles from `list-workload.js`). Do not fix them
+  in passing, even when you are editing the same file:
+  JIRA-001 pagination, sorting and filtering for the listing (`getAllEmployees`); JIRA-002 the duplicate-email
+  check in `createEmployee`, which queries the wrong method; JIRA-003 soft delete; JIRA-004 an invalid
+  high-earner request returning 500 instead of 400; JIRA-005 lookup by employee number; JIRA-006 department
+  search returning only active employees. If your change interacts with one of them, name it in
+  `followUps` (developer) or `risks` (analyst).
+- A change in status code for any caller goes in `followUps` or `risks` even when an AC intends it. An example is a
+  repeat call that now returns 204 instead of 404.
+
+## dev-notes.json check before rendering
+
+- Write one `acceptanceCriteriaAddressed` entry per plan AC, in plan order, keeping the AC's number.
+- Set `addressed: true` only when the diff implements the AC, or when you read existing code that already does it.
+  `howOrWhyNot` names that code and the test that covers it, or says "no executed test" and states the
+  level that is missing.
+- Write "tests pass" only for test classes you actually ran. Leave Compiled/Compile Failed to the script.
```

✏️ **`sub_agents/03-developer/AGENT.md`** · 1 line added · 1 removed

```diff
 description: "Implements an Approved story plan as a real code change inside a throwaway git worktree, and reworks it when stage 05 (story tests) or stage 06 (deployment) hands issues back automatically. The only agent in this pipeline that writes application code. Use to implement a story, turn an approved plan into a diff, or fix an assigned developer hand-off."
 tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, Skill, TodoWrite
+skills: [03-developer, employee-service-codebase]
-skills: [03-developer]
 ---
```

#### 🟣 AGG · MERGE: what the coach kept

```diff
+ ✅ KEPT      inv1's baseline test loop in .claude/skills/03-developer/SKILL.md (run the plan's test classes in the fresh worktree before editing and again after; if the baseline was skipped, use git stash -u once; never run tests in the real tree; Docker tests stay out of the loop)
                 why: base1 (1/1) ran mvn test only after editing and saw testActuatorHealth_Public/testActuatorInfo_Public return 404. Then finalize-change.js deleted the worktree, so its report could only say "I didn't run them on the unmodified code, so I can't confirm they were already failing". Both candidates ran the baseline before editing: inv1 rollout line 428 ("Baseline: the two actuator tests already fail before my edits") and dom1 rollout line 449. Both then reported the failures as pre-existing with evidence. Both candidate runs delivered (Compiled, dev-notes written, report rendered), so neither edit is tied to a run that produced nothing. Revised slightly: the duplicate baseline text in dom1's skill was folded into this one place, and a pointer to the codebase skill was added.

- ❌ DROPPED   inv1's CLAUDE.md lines (full script paths, DEP0190 warning is harmless, cwd reset, report what the script printed)
                 why: nothing in any trajectory shows a failure they would prevent. base1 already called the scripts by full path from the repo root, prefixed every worktree command with cd, and ignored the DEP0190 warning without debugging it. dom1 used cd .github/skills/03-developer && node scripts/... without trouble. Always-on text that buys nothing; CLAUDE.md stays empty.

! ✏️ REVISED   dom1's new on-demand skill employee-service-codebase/SKILL.md
                 why: kept the layout, error, security and entity contracts and the test-style facts. Each one traces to greps base1 had to make: the csrf grep, ErrorResponse fields, Employee.active, and a separate edit just to add the doThrow/verify static imports. Kept the scope rule "cover the behaviour in a test class already in affectedFiles first". In base1, AC5 shipped with "No test", and inv1 likewise ended with "AC5 has no test". dom1, following the rule, added a delete-then-get test in EmployeeServiceTest, which was in scope, and recorded the skipped integration level as a deviation. That makes it 2/2 runs without the rule leaving AC5 untested, against 1/1 covered with it. Revised in four ways:

+ ✅ KEPT      dom1 adding employee-service-codebase to the skills: preload of sub_agents/03-developer/AGENT.md
                 why: dom1 rollout line 14 shows the skill being opened right after 03-developer, at the right moment. The preload makes it available the same way when the developer runs as a subagent. One-line change.

- ❌ DROPPED   dom1's one-line pointer in .claude/skills/02-story-analyst/SKILL.md
                 why: there is no story-analysis rollout in base or pool, so there is no moment to justify it. The skill's description still names planning as a trigger, so an analyst can find it without editing the canonical pointer.

+ ✅ KEPT      no hooks, scripts or extra subagents
                 why: all three rollouts (base1, inv1, dom1) followed the canonical sequence end to end and kept every edit inside the worktree. No invariant was skipped that a hook would need to enforce.

```

<details>
<summary>📄 <b>Exact merged instructions (agg1)</b>: the text the agent used on its last try · click to open</summary>

✏️ **`.claude/skills/03-developer/SKILL.md`** · 18 lines added

```diff
 Read `.github/skills/03-developer/SKILL.md` before acting. Refuse any plan whose `Status` is not exactly `Approved`; edit only inside the throwaway worktree the skill's script creates, never the real working tree.
 
+## Running tests around the canonical steps
+
+`finalize-change.js` only compiles (`compile`, `test-compile`) and then deletes the worktree, so
+every test run happens inside the worktree, between `create-worktree.js` and `finalize-change.js`:
+
+1. **Baseline, right after `create-worktree.js` and before any edit:** run the plan's affected test
+   classes, e.g. `cd "<worktree>" && mvn -q test -Dtest='EmployeeServiceTest,EmployeeControllerTest' 2>&1 | tail -30`.
+   Note which tests already fail.
+2. **After editing:** run the same command. A failure that also failed at baseline is pre-existing:
+   say so in `followUps`. A new failure is yours: fix it inside plan scope before finalizing.
+3. If you skipped the baseline and a failure looks unrelated, run `git stash -u` in the worktree,
+   rerun that one test, then `git stash pop`. Do this once, then report what you saw. Never run
+   tests in the real tree.
+
+Tests that need Docker (Testcontainers, classes extending `AbstractIntegrationTest`) stay out of
+this loop. For codebase facts, test conventions and how to cover an AC inside `affectedFiles`, open
+the `employee-service-codebase` skill.
+
```

➕ **`.claude/skills/employee-service-codebase/SKILL.md`** · new file · 86 lines

```diff
+---
+name: employee-service-codebase
+description: "Codebase facts and change checks for the Spring Boot employee service (package com.example.migrationdemo): layer layout, the error/security/entity contracts a change must keep, how the existing tests are written, known baseline test failures, and which concerns belong to other JIRA stories. Use when planning or implementing a story that touches src/main or src/test, writing tests for it, or mapping acceptance criteria to a diff in dev-notes.json."
+---
+
+# Employee service: what a practitioner checks
+
+Facts marked **(verified)** were read from source in an earlier run in this workspace. Facts marked
+**(per plan)** come from `plan_JIRA-003.md`; open the file before relying on them. Code changes,
+so re-check any fact your change depends on.
+
+## Layout and contracts
+
+- `src/main/java/com/example/migrationdemo/` is split into `controller/`, `service/`, `repository/`,
+  `entity/`, `dto/`, `mapper/`, `exception/` and `config/` **(verified)**. Put new classes in the
+  package for their layer.
+- `EmployeeService(EmployeeRepository, EmployeeMapper)`: methods are `@Transactional`, and lookups use
+  `findById(id).orElseThrow(() -> new EmployeeNotFoundException(id))` **(verified)**. Keep that
+  lookup, and keep it ahead of any write, so a missing id still returns 404.
+- `Employee.active` is a `Boolean` wrapper that defaults to `true`, with `getActive()`/`setActive()`. The constructor is
+  `new Employee(employeeNumber, firstName, lastName, email, department, BigDecimal salary)`, and the id
+  is set with `setId` **(verified)**.
+- Error contract: `GlobalExceptionHandler extends ResponseEntityExceptionHandler`. It maps
+  `EmployeeNotFoundException` to 404 and `DuplicateEmployeeException` to 409. The body is
+  `ErrorResponse{timestamp, status, error, message, path}` **(verified)**. A story that adds a new
+  error status adds a handler that returns this same body. Do not invent a new shape.
+- Security: `SecurityConfig` disables CSRF, so POST, PUT and DELETE tests need no `csrf()`. Requests without
+  authentication get 401. HTTP Basic `demo`/`demo123` is accepted **(verified)**.
+- Routes are under `/api/v1/employees`. `DELETE /api/v1/employees/{id}` returns 204, as an executed WebMvc test showed **(verified)**.
+- **(per plan)** These facts come from the plan, not from source. `getEmployeeById`, `getAllEmployees` and `searchByDepartment` do not filter on `active`. Only
+  `findHighEarners` (native SQL) and `findActiveEmployeesByDepartment` do. `Employee` has a
+  `@PreUpdate` that sets `updatedAt`. `ddl-auto=update` means there are no migration files.
+
+## Tests: where they are and how they are written
+
+- `src/test/.../service/EmployeeServiceTest`: a Mockito unit test with `@ExtendWith(MockitoExtension.class)`,
+  `@Mock EmployeeRepository`, a real `new EmployeeMapper()`, and the service built in `@BeforeEach`
+  **(verified)**. MockitoExtension uses strict stubs, so a stub that is never used fails the test.
+- `src/test/.../controller/EmployeeControllerTest`: `@WebMvcTest(EmployeeController.class)` with
+  `@Import(SecurityConfig.class)`, `@MockBean EmployeeService`, and `@WithMockUser` on each test. Mockito
+  static imports are listed one by one (`when`, `any`), so add `doThrow`, `verify` and others explicitly
+  **(verified)**. It mocks the service, so it can prove status codes and the `ErrorResponse` fields.
+  It cannot prove persistence.
+- `EmployeeRepositoryIntegrationTest extends AbstractIntegrationTest` uses Testcontainers PostgreSQL and calls
+  `deleteAll()` in its setup **(per plan)**. It needs Docker. It is the only test level where `@PreUpdate` and
+  persisted rows are visible.
+- **Known baseline failures (verified):** `EmployeeControllerTest.testActuatorHealth_Public` and
+  `testActuatorInfo_Public` return 404 under `mvn test`, because `@WebMvcTest` does not load actuator
+  endpoints. Two later JIRA-003 runs saw them fail in a fresh worktree before any edit. Do not fix,
+  delete or disable them unless your plan says to. Still run your own baseline (see the `03-developer`
+  skill), because the code may have changed since.
+
+## A convincing test for a change here
+
+`finalize-change.js` runs only `compile` and `test-compile`, so "Compiled" says nothing about
+behaviour or about existing tests. A test for a behaviour change must fail on the old code. Assert the
+observable difference, such as the state change plus `verify(repo, never()).<oldCall>(any())`, or the
+status plus the `ErrorResponse` fields. Asserting only that nothing was thrown is not enough. Lock-in
+tests for an AC the plan marks already satisfied are fine. Say in `howOrWhyNot` that they pass on the old code too.
+
+## Scope decisions
+
+- The plan's `acceptanceCriteriaPlan` is binding. `testHints` are guidance.
+- An AC entry may ask for a test at a level whose file is not in `affectedFiles`, for example "an
+  integration-level delete-then-GET test". If so, first cover the same observable behaviour in a
+  test class that **is** in `affectedFiles`. For example, in the service unit test, call the write method and
+  then the read method on the same mocked entity, and assert the returned DTO. Only if no in-scope level
+  can assert it, record in `deviationsFromPlan` which AC lost which test, and why. In either case,
+  say in `deviationsFromPlan` that the requested level (for example Docker/Testcontainers) was not run.
+- Other stories in this workspace own these concerns (titles from `list-workload.js`). Do not fix them
+  in passing, even when you are editing the same file:
+  JIRA-001 pagination, sorting and filtering for the listing (`getAllEmployees`); JIRA-002 the duplicate-email
+  check in `createEmployee`, which queries the wrong method; JIRA-003 soft delete; JIRA-004 an invalid
+  high-earner request returning 500 instead of 400; JIRA-005 lookup by employee number; JIRA-006 department
+  search returning only active employees. If your change interacts with one of them, name it in
+  `followUps` (developer) or `risks` (analyst).
+- A change in status code for any caller goes in `followUps` or `risks` even when an AC intends it. An example is a
+  repeat call that now returns 204 instead of 404.
+
+## dev-notes.json check before rendering
+
+- Write one `acceptanceCriteriaAddressed` entry per plan AC, in plan order, keeping the AC's number.
+- Set `addressed: true` only when the diff implements the AC, or when you read existing code that already does it.
+  `howOrWhyNot` names that code and the test that covers it, or says "no executed test" and states the
+  level that is missing.
+- Write "tests pass" only for test classes you actually ran. Leave Compiled/Compile Failed to the script.
```

✏️ **`sub_agents/03-developer/AGENT.md`** · 1 line added · 1 removed

```diff
 description: "Implements an Approved story plan as a real code change inside a throwaway git worktree, and reworks it when stage 05 (story tests) or stage 06 (deployment) hands issues back automatically. The only agent in this pipeline that writes application code. Use to implement a story, turn an approved plan into a diff, or fix an assigned developer hand-off."
 tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, Skill, TodoWrite
+skills: [03-developer, employee-service-codebase]
-skills: [03-developer]
 ---
```

</details>

#### 🟠 LESSON · how each change was rated

```diff
+ 🟢 helped      .claude/skills/03-developer/SKILL.md
! 🟡 confounded  .claude/skills/employee-service-codebase/SKILL.md (new on-demand skill)
  ⚪ no effect   sub_agents/03-developer/AGENT.md (skills preload)
  ⚪ no effect   .claude/skills/02-story-analyst/SKILL.md
  ⚪ no effect   CLAUDE.md
```

> [!TIP]
> 🟠 **Note for the next story** (confidence medium): In the stage's Claude-side skill file (here `.claude/skills/03-developer/SKILL.md`, under the canonical pointer), add a short step between creating the workspace and the first edit. The step runs the plan's affected test classes in the fresh workspace and notes which already fail, then re-runs the same command after editing and before the destructive finalize step. Failures seen in both runs are reported as pre-existing in the report's follow-ups, and only new failures are fixed within scope. Keep slow, environment-dependent suites such as Docker out of the loop. To check it, the trajectory should show one test run before the first Edit and one after it, both before finalize.

### 🎫 JIRA-004 · Return 400 instead of 500 for an invalid high-earners salary threshold · ✅ done

```mermaid
flowchart LR
  B["⚪ <b>BASE</b><br/>old instructions<br/>score 9/9 · 150 s"]
  I["🔵 <b>INV</b> · a habit<br/>✏️ 03-developer/SKILL.md (+33)<br/>➕ test_baseline.py (+120)"]
  D["🟢 <b>DOM</b> · project knowledge<br/>✏️ 03-developer/SKILL.md (+3)<br/>➕ employee-service-codebase/SKILL.md (+120)"]
  A["🟣 <b>AGG</b> · MERGE<br/>✅ kept 2 · ✏️ revised 2 · ❌ dropped 1<br/>score 9/9 · 140 s"]
  LE["🟠 <b>LESSON</b><br/>🟢 helped 2 · 🔴 hurt 0<br/>⚪ no effect 1 · 🟡 confounded 2"]
  B --> I & D
  I & D --> A
  A --> LE
  classDef base fill:#f1f5f9,stroke:#475569
  classDef inv fill:#eff6ff,stroke:#2563eb
  classDef dom fill:#ecfdf5,stroke:#059669
  classDef agg fill:#f5f3ff,stroke:#7c3aed
  classDef les fill:#fffbeb,stroke:#d97706
  class B base
  class I inv
  class D dom
  class A agg
  class LE les
```

| Step | Files changed | Time · cost · score |
|---|---|---|
| ⚪ **BASE** | old instructions, unchanged | 150 s · $0.30 · 🟢 9/9 |
| 🔵 **INV** | ✏️ `.claude/skills/03-developer/SKILL.md` · +33<br/>➕ `.claude/skills/03-developer/scripts/test_baseline.py` · +120 | 137 s · $0.33 |
| 🟢 **DOM** | ✏️ `.claude/skills/03-developer/SKILL.md` · +3<br/>➕ `.claude/skills/employee-service-codebase/SKILL.md` · +120 | 130 s · $0.39 |
| 🟣 **AGG** | ✏️ `.claude/skills/03-developer/SKILL.md` · +32<br/>➕ `.claude/skills/03-developer/scripts/test_baseline.py` · +120<br/>➕ `.claude/skills/employee-service-codebase/SKILL.md` · +118 | 140 s · $0.39 · 🟢 9/9 |
| 🟠 **LESSON** | 🟢 helped 2 · 🔴 hurt 0 · ⚪ no effect 1 · 🟡 confounded 2 | confidence **medium** |

#### 🔵 INV · a habit (how the agent works, in any project)

> [!NOTE]
> 🧑‍🏫 **Coach:** I made two changes. Both target one gap in the only rollout (base1, JIRA-004): it never measured how the unchanged code behaves before `finalize-change.js` deleted the worktree.

✏️ **`.claude/skills/03-developer/SKILL.md`** · 33 lines added

```diff
 Read `.github/skills/03-developer/SKILL.md` before acting. Refuse any plan whose `Status` is not exactly `Approved`; edit only inside the throwaway worktree the skill's script creates, never the real working tree.
 
+## Run tests against the unchanged code before finalizing (Claude-specific)
+
+`finalize-change.js` only compiles and then **deletes the worktree**, so anything you want to know
+about the old code ("did this already fail?", "what does this request return today?") must be
+measured inside the worktree before that step. Afterwards it can only be reported as unverified.
+
+1. After `create-worktree.js`, write the **new or changed tests first** (test files only, no
+   `src/main` edit yet), then record a baseline on the unchanged production code:
+   `python .claude/skills/03-developer/scripts/test_baseline.py --worktree "<worktree>" --story <ID> --label baseline --tests "<affected test classes>"`
+   A new test that fails here shows the AC changes behaviour. Its failure message is the current
+   behaviour. If the plan's `testHints`/`openQuestions` ask what the code does today, this run is
+   the answer. If the new tests reference symbols that don't exist yet, they won't compile. In
+   that case record the baseline before writing them.
+2. Make the production edits. Then rerun with `--label after --compare baseline`. It sorts every test
+   into pre-existing / NEW failure / fixed by the change / new-and-passing. Fix NEW failures inside
+   plan scope. Report pre-existing ones in `followUps` without fixing them.
+3. Check `git -C "<worktree>" diff --stat`: only files the plan names (or a deviation you will
+   record) should appear, without whole-file line-ending churn. Then run `finalize-change.js`.
+4. In `dev-notes.json`, base each `howOrWhyNot` on these runs: say which test covers the AC and
+   whether it failed before / passes after, or that it is a lock-in that passed both times. A
+   plan claim the baseline contradicted goes in `deviationsFromPlan`. Don't call anything
+   "unverified" if you could have run it in step 1.
+
+If the script exits 2 (no Surefire reports), read the mvn tail it prints. That usually means a
+compile error or a `--tests` value that matched nothing. Fix that once. Don't rerun unchanged.
+Keep Docker/Testcontainers classes (`*IntegrationTest`, `AbstractIntegrationTest`) out of `--tests`.
+Never run tests in the real tree.
+
+In this workspace (verified on unchanged HEAD in two stories, JIRA-003 and JIRA-004):
+`EmployeeControllerTest.testActuatorHealth_Public` and `testActuatorInfo_Public` fail with 404
+under `@WebMvcTest`. They are pre-existing. Don't fix or disable them. Java files here use CRLF
+line endings (checked on `EmployeeControllerTest.java`). Bash's cwd resets after every call, so prefix worktree commands with `cd "<worktree>" &&`.
+
```

<details>
<summary>➕ <b><code>.claude/skills/03-developer/scripts/test_baseline.py</code></b> · new file · 120 lines · <i>Run (or read) Maven Surefire results inside a throwaway worktree and compare two runs.</i> · <b>click to see the code</b></summary>

```diff
+#!/usr/bin/env python3
+"""Run (or read) Maven Surefire results inside a throwaway worktree and compare two runs.
+
+Use between create-worktree.js and finalize-change.js, because finalize deletes the worktree
+and with it the only unmodified code to compare against.
+
+  record:   python test_baseline.py --worktree W --story JIRA-004 --label baseline --tests "EmployeeControllerTest"
+  compare:  python test_baseline.py --worktree W --story JIRA-004 --label after --tests "EmployeeControllerTest" --compare baseline
+  parse only (mvn already run in W): add --no-run
+
+Summaries are saved OUTSIDE the worktree in $TEMP/pipeline-baseline/<story>/<label>.json so they
+survive finalize-change.js. Exit codes: 0 ok (with --compare: no new failures), 1 new failures vs
+the compared run, 2 no Surefire reports (compile error, wrong -Dtest, or mvn missing) -- read the
+printed mvn tail, fix the cause, do not just rerun.
+"""
+import argparse, glob, json, os, shutil, subprocess, sys
+import xml.etree.ElementTree as ET
+
+
+def run_mvn(worktree, tests, timeout):
+    mvn = shutil.which("mvn") or shutil.which("mvn.cmd")
+    if not mvn:
+        print("ERROR: mvn not found on PATH", file=sys.stderr)
+        sys.exit(2)
+    shutil.rmtree(os.path.join(worktree, "target", "surefire-reports"), ignore_errors=True)
+    cmd = [mvn, "-q", "test", "-Dsurefire.failIfNoSpecifiedTests=false"]
+    if tests:
+        cmd.append("-Dtest=" + tests)
+    try:
+        proc = subprocess.run(cmd, cwd=worktree, capture_output=True, text=True,
+                              timeout=timeout, errors="replace")
+    except subprocess.TimeoutExpired:
+        print(f"ERROR: mvn test exceeded {timeout}s; narrow --tests (keep Docker/Testcontainers classes out)",
+              file=sys.stderr)
+        sys.exit(2)
+    return proc.returncode, (proc.stdout + proc.stderr).splitlines()
+
+
+def parse_reports(worktree):
+    results = {}
+    for path in glob.glob(os.path.join(worktree, "target", "surefire-reports", "TEST-*.xml")):
+        root = ET.parse(path).getroot()
+        for case in root.iter("testcase"):
+            name = f"{case.get('classname', '').split('.')[-1]}#{case.get('name')}"
+            status, detail = "passed", ""
+            for tag in ("failure", "error"):
+                el = case.find(tag)
+                if el is not None:
+                    status = tag
+                    text_lines = (el.text or "").strip().splitlines()
+                    detail = el.get("message") or (text_lines[0] if text_lines else "")
+                    break
+            if case.find("skipped") is not None:
+                status = "skipped"
+            results[name] = {"status": status, "detail": detail[:300]}
+    return results
+
+
+def main():
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--worktree", required=True)
+    ap.add_argument("--story", required=True)
+    ap.add_argument("--label", required=True)
+    ap.add_argument("--tests", default="", help="Surefire -Dtest value, e.g. 'A,B' or 'A#m*'")
+    ap.add_argument("--compare", default="", help="label of an earlier run to compare against")
+    ap.add_argument("--no-run", action="store_true", help="only parse existing reports")
+    ap.add_argument("--timeout", type=int, default=600)
+    a = ap.parse_args()
+
+    out_dir = os.path.join(os.environ.get("TEMP") or os.environ.get("TMP") or "/tmp",
+                           "pipeline-baseline", a.story)
+    os.makedirs(out_dir, exist_ok=True)
+
+    tail = []
+    if not a.no_run:
+        _, lines = run_mvn(a.worktree, a.tests, a.timeout)
+        tail = lines[-40:]
+    results = parse_reports(a.worktree)
+    if not results:
+        print("ERROR: no Surefire reports found. Last mvn output:", file=sys.stderr)
+        print("\n".join(tail) or "(none)", file=sys.stderr)
+        sys.exit(2)
+
+    with open(os.path.join(out_dir, a.label + ".json"), "w", encoding="utf-8") as f:
+        json.dump({"tests": a.tests, "results": results}, f, indent=1)
+
+    bad = {k: v for k, v in results.items() if v["status"] in ("failure", "error")}
+    print(f"[{a.label}] {len(results)} tests, {len(bad)} failing -> {os.path.join(out_dir, a.label + '.json')}")
+    for k, v in sorted(bad.items()):
+        print(f"  FAIL {k}: {v['detail']}")
+
+    if not a.compare:
+        return 0
+    prev_path = os.path.join(out_dir, a.compare + ".json")
+    if not os.path.exists(prev_path):
+        print(f"ERROR: no saved run '{a.compare}' at {prev_path}", file=sys.stderr)
+        sys.exit(2)
+    prev = json.load(open(prev_path, encoding="utf-8"))["results"]
+    failing = lambda r: r and r["status"] in ("failure", "error")
+    groups = {"pre-existing (failed before and after)": [], "NEW failure (yours to fix)": [],
+              "fixed by the change (failed before, passes now)": [], "new test, passes": []}
+    for k, v in sorted(results.items()):
+        p = prev.get(k)
+        if failing(v):
+            groups["pre-existing (failed before and after)" if failing(p) else "NEW failure (yours to fix)"].append(k)
+        elif failing(p):
+            groups["fixed by the change (failed before, passes now)"].append(k)
+        elif p is None:
+            groups["new test, passes"].append(k)
+    missing = sorted(set(prev) - set(results))
+    print(f"\nCompare {a.compare} -> {a.label}:")
+    for g, ks in groups.items():
+        print(f"  {g}: {', '.join(ks) if ks else '-'}")
+    if missing:
+        print(f"  not run this time (check --tests matches): {', '.join(missing)}")
+    return 1 if groups["NEW failure (yours to fix)"] else 0
+
+
+if __name__ == "__main__":
+    sys.exit(main())
```

</details>

#### 🟢 DOM · project knowledge (facts about this codebase)

> [!NOTE]
> 🧑‍🏫 **Coach:** I added one on-demand skill and one pointer line. `CLAUDE.md` stays empty, so no always-on cost was added. I made no procedure changes (scripts, run order, worktree handling).

✏️ **`.claude/skills/03-developer/SKILL.md`** · 3 lines added

```diff
 Read `.github/skills/03-developer/SKILL.md` before acting. Refuse any plan whose `Status` is not exactly `Approved`; edit only inside the throwaway worktree the skill's script creates, never the real working tree.
 
+Before the first edit, open the `employee-service-codebase` skill. It lists this codebase's error-handling and test
+contracts, and it says how to capture current behaviour and cover every AC before finalizing.
+
```

➕ **`.claude/skills/employee-service-codebase/SKILL.md`** · new file · 120 lines

```diff
+---
+name: employee-service-codebase
+description: "Codebase facts and change checks for the Spring Boot employee service (package com.example.migrationdemo): layer layout, the two error-body shapes and how to change error handling without breaking other endpoints, the security/entity contracts, how the existing tests are written, known baseline test failures, and which concerns belong to other JIRA stories. Use when planning or implementing a story that touches src/main or src/test, writing tests for it, or mapping acceptance criteria to a diff in dev-notes.json."
+---
+
+# Employee service: what a practitioner checks
+
+Labels: **(verified JIRA-004)** was read or executed in the JIRA-004 run. **(verified JIRA-003)** comes from
+an earlier JIRA-003 run in this workspace. **(Spring)** is framework behaviour. Diffs reach the repo only as
+`dev_<id>.diff`, so `src/` stays at HEAD. Still, re-read any fact your change depends on.
+
+## Layout and contracts
+
+- `src/main/java/com/example/migrationdemo/` has `controller/`, `service/`, `repository/`, `entity/`, `dto/`,
+  `mapper/`, `exception/` and `config/` **(verified JIRA-003)**. A new class goes in the package for its layer.
+- Spring Boot parent `3.5.0`, and `spring-boot-starter-validation` is on the classpath **(verified JIRA-004)**.
+- `EmployeeController`: `@RestController @RequestMapping("/api/v1/employees")` with constructor injection
+  and no class-level `@Validated`. Create uses `@Valid @RequestBody`. `GET /{id}` takes `@PathVariable Long id`.
+  `GET /high-earners` takes `@RequestParam BigDecimal salary` **(verified JIRA-004)**. The controller only
+  delegates to `EmployeeService`. Business rules live in the service.
+- `EmployeeService(EmployeeRepository, EmployeeMapper)`: methods are `@Transactional`. Lookups use
+  `findById(id).orElseThrow(() -> new EmployeeNotFoundException(id))` **(verified JIRA-003)**. Keep the lookup
+  ahead of any write.
+- `Employee.active` is a `Boolean` that defaults to `true`. The constructor is `new Employee(employeeNumber, firstName,
+  lastName, email, department, BigDecimal salary)` and the id is set with `setId` **(verified JIRA-003)**.
+- Security: CSRF is disabled, so POST/PUT/DELETE tests need no `csrf()`. An unauthenticated request gets 401.
+  HTTP Basic `demo`/`demo123` is accepted **(verified JIRA-003/004)**.
+
+## Error handling: two body shapes coexist
+
+`GlobalExceptionHandler extends ResponseEntityExceptionHandler` (`@RestControllerAdvice`) **(verified JIRA-004)**:
+
+| Trigger | Status | Body |
+|---|---|---|
+| `EmployeeNotFoundException` (`@ExceptionHandler`) | 404 | `ErrorResponse`, error `"Not Found"` |
+| `DuplicateEmployeeException` (`@ExceptionHandler`) | 409 | `ErrorResponse`, error `"Conflict"` |
+| `@Valid` body failure (`handleMethodArgumentNotValid` override) | 400 | `ErrorResponse`, message `"Validation failed: field: msg, ..."` |
+| any other `Exception` (`handleGenericException`) | 500 | `ErrorResponse`, message `"An unexpected error occurred"` |
+| Spring MVC exceptions the parent handles and nothing overrides: type mismatch (`/{id}=abc`), missing `@RequestParam`, `HandlerMethodValidationException` | 400 | **ProblemDetail** (`title`/`detail`/`instance`; no `error` or `path`) |
+
+- `ErrorResponse(LocalDateTime timestamp, int status, String error, String message, String path)`. In an
+  override that receives a `WebRequest`, the path is `request instanceof ServletWebRequest s ?
+  s.getRequest().getRequestURI() : ""` and the return is `handleExceptionInternal(ex, body, headers, status,
+  request)`. Copy `handleMethodArgumentNotValid`. Do not invent a new shape.
+- **(Spring)** In the same advice, the parent's specific handlers beat `@ExceptionHandler(Exception.class)`.
+  A story claiming a Spring MVC binding error "falls through to 500" is therefore suspect. `/{id}=abc` was
+  executed in JIRA-004 and returned 400 ProblemDetail. Capture the real current behaviour before trusting
+  the story (see "A convincing test").
+- **(Spring)** To change how one of the parent's exceptions renders, **override its protected hook** (such as
+  `handleTypeMismatch` or `handleHandlerMethodValidationException`). Never add a second `@ExceptionHandler` for a
+  type the parent already lists: the mapping is ambiguous and the context fails to start.
+- **(Spring)** Hooks are global. Scope the override to the story's endpoint or parameter, for example with
+  `MethodArgumentTypeMismatchException.getName()`, and `return super.handleX(...)` otherwise. If you don't,
+  every other endpoint's body silently changes shape.
+- **(Spring)** Constraint annotations on a `@RequestParam` with no class-level `@Validated` raise
+  `HandlerMethodValidationException`. That gives 400, and was executed in JIRA-004 with `@PositiveOrZero`. Class-level
+  `@Validated` instead raises `ConstraintViolationException`, which only the catch-all handles, so you get **500**.
+- Moving a response from ProblemDetail to `ErrorResponse`, or changing a status, breaks callers that parse
+  it. Put it in `followUps` (developer) or `risks` (analyst) even when an AC asks for it.
+
+## Tests: where they are and how they are written
+
+- `src/test/.../controller/EmployeeControllerTest`: `@WebMvcTest(EmployeeController.class)` with
+  `@Import(SecurityConfig.class)`, `@MockBean EmployeeService`, `@Autowired MockMvc`/`ObjectMapper`, and `@WithMockUser`
+  per test (some use `httpBasic`) **(verified JIRA-004)**. Static imports are only Mockito `any` and `when`, plus
+  `MockMvcRequestBuilders.*` and `MockMvcResultMatchers.*`. Add `verify`, `never`, `argThat`, `doThrow` and
+  Hamcrest `containsString` yourself. The file has CRLF line endings. It can prove status codes, body fields and
+  "service never called". It cannot prove SQL or persistence.
+- `src/test/.../service/EmployeeServiceTest`: Mockito `@ExtendWith(MockitoExtension.class)`, `@Mock
+  EmployeeRepository`, a real `new EmployeeMapper()`, and the service built in `@BeforeEach` **(verified JIRA-003)**.
+  Strict stubs: a stub that is never used fails the test.
+- `EmployeeRepositoryIntegrationTest extends AbstractIntegrationTest` uses Testcontainers PostgreSQL and needs Docker. It
+  holds the native-query tests, such as `testFindHighEarners` (per plan_JIRA-004, not run). It is the only level where SQL, `@PreUpdate` and
+  persisted rows are visible.
+- **Known baseline failures:** `EmployeeControllerTest.testActuatorHealth_Public` and
+  `testActuatorInfo_Public` return 404, because `@WebMvcTest` loads no actuator endpoints. They failed on unmodified
+  HEAD in JIRA-003 and again in JIRA-004 **(verified)**. Leave them alone unless the plan says otherwise. Report them as
+  pre-existing.
+
+## A convincing test for a change here
+
+`finalize-change.js` only compiles, so "Compiled" proves nothing about behaviour.
+
+1. **Write the AC tests first and run them on the unmodified worktree code, before any production edit.**
+   That one run records what the endpoint does today (status and body) and shows each new test fails on the old
+   code. The plan may ask the developer to reproduce something, in its `testHints` or `openQuestions` (for example
+   "does X really return 500 today?"). This run answers it. Put the observed status and body in `followUps`, and
+   in `deviationsFromPlan` if it contradicts the plan or story. JIRA-004's base run skipped this and shipped
+   "the story's description of the defect is unverified".
+2. For an error-shape change, assert `status`, `$.status`, `$.error`, `$.message` (containing the named
+   parameter or field) and `$.path`. Also assert `verify(service, never()).<method>(any())` when the request must
+   be rejected before the service.
+3. For a boundary AC ("0 and positive accepted"), test the boundary value itself and verify the argument
+   reached the service. Compare `BigDecimal` with `argThat(v -> v.compareTo(x) == 0)`, not with `equals`.
+4. For a "keeps current behaviour" AC, write **one regression test per status or route the AC names**. In
+   JIRA-004, AC4 named 404, 409 and 500, and the plan's testHints listed a 409 test (mocked
+   `DuplicateEmployeeException` on POST). The base run skipped it. Also add a test that an endpoint outside the
+   story still returns its old body shape (for example `/{id}=abc` has no `$.error`). A lock-in test that passes on the
+   old code is fine. Say so in `howOrWhyNot`.
+
+## Scope decisions
+
+- The plan's `acceptanceCriteriaPlan` is binding. `testHints` are the expected test list. Skip one only with a reason
+  in `dev-notes.json`.
+- If an AC asks for a test at a level whose file is not in `affectedFiles` (for example an integration or
+  Docker test), cover the same behaviour in an in-scope class first. Then record the level you did not run in
+  `deviationsFromPlan`.
+- Other stories own these concerns (titles from `list-workload.js`, verified in JIRA-004). Do not fix them in passing:
+  JIRA-001 listing pagination, sorting and filtering; JIRA-002 the duplicate-email check, which queries the wrong method
+  (a duplicate email is 500 until it lands); JIRA-003 soft delete; JIRA-004 an invalid high-earners threshold returning
+  500 instead of 400; JIRA-005 lookup by employee number; JIRA-006 department search returning only active employees.
+  If your change interacts with one, name it in `followUps` or `risks`.
+
+## dev-notes.json check before rendering
+
+- One `acceptanceCriteriaAddressed` entry per plan AC, in plan order, keeping the AC's number.
+- `addressed: true` only if the diff, or existing code you read, does it. `howOrWhyNot` names that code and the
+  test that covers it. If a sub-part (one named status, one level) has no executed test, say which.
+- Answer every plan open question addressed to the developer with what you observed, or say you could not.
+- Say "tests pass" only for test classes you actually ran. Leave Compiled/Compile Failed to the script.
```

#### 🟣 AGG · MERGE: what the coach kept

```diff
! ✏️ REVISED   inv1: "Run tests against the unchanged code before finalizing" section in .claude/skills/03-developer/SKILL.md, placed under the unchanged .github pointer
                 why: base1 (1/1) skipped the plan's testHint "First run a throwaway WebMvc request for ?salary=abc against the unchanged code". It edited production code before writing any test, and its final report says "I didn't run it on the unchanged code, so that claim is still unverified." It also had to check the actuator failures afterwards with a hand-built nested worktree one-liner (base1, just before finalize). inv1, with this section, ran the new tests on unchanged code first: "[baseline] 17 tests, 4 failing … NonNumericSalary: No value at JSON path $.error … NegativeSalary: expected 400 but was 200". It then said "The baseline answers the open question" and recorded the story/plan contradiction in deviationsFromPlan. dom1 independently did the same before its first edit (the 18-test run showing the ProblemDetail body). That is 2/2 candidates against 0/1 base, which matches the implement-jira-003 library lesson. What I revised: I added plain mvn -q test -Dtest= as an equal alternative to the script, because dom1 got the same result without it. I asked for the observed status and body when a contradiction goes into deviationsFromPlan. I moved the actuator, CRLF and test-class facts out of this section into the codebase skill so they are stated once. I added one shell fact, taken from inv1's run: its first insert failed with "FileNotFoundError: '/tmp/t.txt'" because Windows python cannot see Git Bash's /tmp, so it took a second baseline run.

+ ✅ KEPT      inv1: .claude/skills/03-developer/scripts/test_baseline.py (identical copy, travels with its skill)
                 why: In inv1 it ran against real Maven, which its decision notes had marked untested. It printed the classified comparison: "pre-existing: testActuatorHealth_Public, testActuatorInfo_Public / NEW failure: - / fixed by the change: NegativeSalary, NonNumericSalary". inv1's dev-notes howOrWhyNot entries quote those groups directly. The downside is small: the section names plain mvn as a fallback, and the script exits 2 with the mvn tail when there are no Surefire reports.

! ✏️ REVISED   dom1: new on-demand skill .claude/skills/employee-service-codebase/SKILL.md
                 why: dom1 opened it right after 03-developer (dom1 line 15). It is the only rollout that added the mocked DuplicateEmployeeException → 409 test that the plan's testHints list. dom1's dev-notes and report name "a lock-in test for each of 404, 409 and 500". base1 and inv1, without the skill, both skipped it: base1 said "I didn't add a test for it", inv1 said "I added no 409 test". That is 1/1 with the skill against 0/2 without. dom1 also recorded the exact old ProblemDetail body in deviationsFromPlan and kept its AC3 claim honest ("SQL behaviour … not executed"). What I revised: step 1 of "A convincing test" is now a short pointer to the 03-developer procedure instead of a second copy of it. I updated one fact using both candidate runs: ?salary=abc on unchanged code returned 400 ProblemDetail, not 500 (inv1 baseline output and dom1's observed body). This is evidence from one story per fact, so the skill keeps dom1's provenance labels.

+ ✅ KEPT      dom1: pointer from .claude/skills/03-developer/SKILL.md to employee-service-codebase, now the last line of the merged section
                 why: Without a pointer the skill has no trigger at the moment of editing. base1 opened only 03-developer and the .github spec. dom1, which had the pointer, invoked the codebase skill immediately (line 15). In the library, both runs that had the pointer behaved the same way.

- ❌ DROPPED   inv1's workspace-facts paragraph (actuator 404s, CRLF) inside 03-developer
                 why: Not because it was wrong. The same facts are in the codebase skill, and stating them twice only costs context.

  ➖ UNCHANGED CLAUDE.md empty, no hooks, no sub_agents preload, no 02-story-analyst pointer
                 why: base1 already ran list-workload.js first and last, stayed within the plan's three files, and wrote schema-valid dev-notes, so no ignored rule needs a hook. No rollout here is a story-analysis run. The library found no observed effect from always-on lines or the preload.

```

<details>
<summary>📄 <b>Exact merged instructions (agg1)</b>: the text the agent used on its last try · click to open</summary>

✏️ **`.claude/skills/03-developer/SKILL.md`** · 32 lines added

```diff
 Read `.github/skills/03-developer/SKILL.md` before acting. Refuse any plan whose `Status` is not exactly `Approved`; edit only inside the throwaway worktree the skill's script creates, never the real working tree.
 
+## Run tests against the unchanged code before finalizing (Claude-specific)
+
+`finalize-change.js` only compiles and then **deletes the worktree**, so anything you want to know
+about the old code ("did this already fail?", "what does this request return today?") must be
+measured inside the worktree before that step. Afterwards it can only be reported as unverified.
+
+1. After `create-worktree.js`, write the **new or changed tests first** (test files only, no
+   `src/main` edit yet), then record a baseline on the unchanged production code:
+   `python .claude/skills/03-developer/scripts/test_baseline.py --worktree "<worktree>" --story <ID> --label baseline --tests "<affected test classes>"`
+   (plain `cd "<worktree>" && mvn -q test -Dtest=...` also works). A new test that fails here shows
+   the AC changes behaviour, and its failure message is the current behaviour. If the plan's
+   `testHints`/`openQuestions` ask what the code does today, this run is the answer. If the new
+   tests reference symbols that don't exist yet, record the baseline before writing them.
+2. Make the production edits, then rerun with `--label after --compare baseline`. It sorts tests into
+   pre-existing / NEW failure / fixed by the change / new-and-passing. Fix NEW failures inside plan
+   scope; report pre-existing ones in `followUps` without fixing them.
+3. Check `git -C "<worktree>" diff --stat`: only files the plan names (or a deviation you will
+   record), with no whole-file line-ending churn. Then run `finalize-change.js`.
+4. In `dev-notes.json`, base each `howOrWhyNot` on these runs (which test, failed before / passes
+   after, or a lock-in that passed both times). A plan or story claim the baseline contradicted goes
+   in `deviationsFromPlan`, with the observed status and body.
+
+If the script exits 2 (no Surefire reports), read the mvn tail it prints (usually a compile error or
+a `--tests` value that matched nothing), fix that once, don't rerun unchanged. Keep
+Docker/Testcontainers classes (`*IntegrationTest`, `AbstractIntegrationTest`) out of `--tests`.
+Never run tests in the real tree.
+
+Shell facts here: Bash's cwd resets after every call, so prefix worktree commands with
+`cd "<worktree>" &&`. Windows `python` cannot see Git Bash's `/tmp`; put snippet files in the
+scratchpad. For codebase facts, error-handling and test conventions, and known baseline failures,
+open the `employee-service-codebase` skill before the first edit.
+
```

<details>
<summary>➕ <b><code>.claude/skills/03-developer/scripts/test_baseline.py</code></b> · new file · 120 lines · <i>Run (or read) Maven Surefire results inside a throwaway worktree and compare two runs.</i> · <b>click to see the code</b></summary>

```diff
+#!/usr/bin/env python3
+"""Run (or read) Maven Surefire results inside a throwaway worktree and compare two runs.
+
+Use between create-worktree.js and finalize-change.js, because finalize deletes the worktree
+and with it the only unmodified code to compare against.
+
+  record:   python test_baseline.py --worktree W --story JIRA-004 --label baseline --tests "EmployeeControllerTest"
+  compare:  python test_baseline.py --worktree W --story JIRA-004 --label after --tests "EmployeeControllerTest" --compare baseline
+  parse only (mvn already run in W): add --no-run
+
+Summaries are saved OUTSIDE the worktree in $TEMP/pipeline-baseline/<story>/<label>.json so they
+survive finalize-change.js. Exit codes: 0 ok (with --compare: no new failures), 1 new failures vs
+the compared run, 2 no Surefire reports (compile error, wrong -Dtest, or mvn missing) -- read the
+printed mvn tail, fix the cause, do not just rerun.
+"""
+import argparse, glob, json, os, shutil, subprocess, sys
+import xml.etree.ElementTree as ET
+
+
+def run_mvn(worktree, tests, timeout):
+    mvn = shutil.which("mvn") or shutil.which("mvn.cmd")
+    if not mvn:
+        print("ERROR: mvn not found on PATH", file=sys.stderr)
+        sys.exit(2)
+    shutil.rmtree(os.path.join(worktree, "target", "surefire-reports"), ignore_errors=True)
+    cmd = [mvn, "-q", "test", "-Dsurefire.failIfNoSpecifiedTests=false"]
+    if tests:
+        cmd.append("-Dtest=" + tests)
+    try:
+        proc = subprocess.run(cmd, cwd=worktree, capture_output=True, text=True,
+                              timeout=timeout, errors="replace")
+    except subprocess.TimeoutExpired:
+        print(f"ERROR: mvn test exceeded {timeout}s; narrow --tests (keep Docker/Testcontainers classes out)",
+              file=sys.stderr)
+        sys.exit(2)
+    return proc.returncode, (proc.stdout + proc.stderr).splitlines()
+
+
+def parse_reports(worktree):
+    results = {}
+    for path in glob.glob(os.path.join(worktree, "target", "surefire-reports", "TEST-*.xml")):
+        root = ET.parse(path).getroot()
+        for case in root.iter("testcase"):
+            name = f"{case.get('classname', '').split('.')[-1]}#{case.get('name')}"
+            status, detail = "passed", ""
+            for tag in ("failure", "error"):
+                el = case.find(tag)
+                if el is not None:
+                    status = tag
+                    text_lines = (el.text or "").strip().splitlines()
+                    detail = el.get("message") or (text_lines[0] if text_lines else "")
+                    break
+            if case.find("skipped") is not None:
+                status = "skipped"
+            results[name] = {"status": status, "detail": detail[:300]}
+    return results
+
+
+def main():
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--worktree", required=True)
+    ap.add_argument("--story", required=True)
+    ap.add_argument("--label", required=True)
+    ap.add_argument("--tests", default="", help="Surefire -Dtest value, e.g. 'A,B' or 'A#m*'")
+    ap.add_argument("--compare", default="", help="label of an earlier run to compare against")
+    ap.add_argument("--no-run", action="store_true", help="only parse existing reports")
+    ap.add_argument("--timeout", type=int, default=600)
+    a = ap.parse_args()
+
+    out_dir = os.path.join(os.environ.get("TEMP") or os.environ.get("TMP") or "/tmp",
+                           "pipeline-baseline", a.story)
+    os.makedirs(out_dir, exist_ok=True)
+
+    tail = []
+    if not a.no_run:
+        _, lines = run_mvn(a.worktree, a.tests, a.timeout)
+        tail = lines[-40:]
+    results = parse_reports(a.worktree)
+    if not results:
+        print("ERROR: no Surefire reports found. Last mvn output:", file=sys.stderr)
+        print("\n".join(tail) or "(none)", file=sys.stderr)
+        sys.exit(2)
+
+    with open(os.path.join(out_dir, a.label + ".json"), "w", encoding="utf-8") as f:
+        json.dump({"tests": a.tests, "results": results}, f, indent=1)
+
+    bad = {k: v for k, v in results.items() if v["status"] in ("failure", "error")}
+    print(f"[{a.label}] {len(results)} tests, {len(bad)} failing -> {os.path.join(out_dir, a.label + '.json')}")
+    for k, v in sorted(bad.items()):
+        print(f"  FAIL {k}: {v['detail']}")
+
+    if not a.compare:
+        return 0
+    prev_path = os.path.join(out_dir, a.compare + ".json")
+    if not os.path.exists(prev_path):
+        print(f"ERROR: no saved run '{a.compare}' at {prev_path}", file=sys.stderr)
+        sys.exit(2)
+    prev = json.load(open(prev_path, encoding="utf-8"))["results"]
+    failing = lambda r: r and r["status"] in ("failure", "error")
+    groups = {"pre-existing (failed before and after)": [], "NEW failure (yours to fix)": [],
+              "fixed by the change (failed before, passes now)": [], "new test, passes": []}
+    for k, v in sorted(results.items()):
+        p = prev.get(k)
+        if failing(v):
+            groups["pre-existing (failed before and after)" if failing(p) else "NEW failure (yours to fix)"].append(k)
+        elif failing(p):
+            groups["fixed by the change (failed before, passes now)"].append(k)
+        elif p is None:
+            groups["new test, passes"].append(k)
+    missing = sorted(set(prev) - set(results))
+    print(f"\nCompare {a.compare} -> {a.label}:")
+    for g, ks in groups.items():
+        print(f"  {g}: {', '.join(ks) if ks else '-'}")
+    if missing:
+        print(f"  not run this time (check --tests matches): {', '.join(missing)}")
+    return 1 if groups["NEW failure (yours to fix)"] else 0
+
+
+if __name__ == "__main__":
+    sys.exit(main())
```

</details>

➕ **`.claude/skills/employee-service-codebase/SKILL.md`** · new file · 118 lines

```diff
+---
+name: employee-service-codebase
+description: "Codebase facts and change checks for the Spring Boot employee service (package com.example.migrationdemo): layer layout, the two error-body shapes and how to change error handling without breaking other endpoints, the security/entity contracts, how the existing tests are written, known baseline test failures, and which concerns belong to other JIRA stories. Use when planning or implementing a story that touches src/main or src/test, writing tests for it, or mapping acceptance criteria to a diff in dev-notes.json."
+---
+
+# Employee service: what a practitioner checks
+
+Labels: **(verified JIRA-004)** was read or executed in the JIRA-004 run. **(verified JIRA-003)** comes from
+an earlier JIRA-003 run in this workspace. **(Spring)** is framework behaviour. Diffs reach the repo only as
+`dev_<id>.diff`, so `src/` stays at HEAD. Still, re-read any fact your change depends on.
+
+## Layout and contracts
+
+- `src/main/java/com/example/migrationdemo/` has `controller/`, `service/`, `repository/`, `entity/`, `dto/`,
+  `mapper/`, `exception/` and `config/` **(verified JIRA-003)**. A new class goes in the package for its layer.
+- Spring Boot parent `3.5.0`, and `spring-boot-starter-validation` is on the classpath **(verified JIRA-004)**.
+- `EmployeeController`: `@RestController @RequestMapping("/api/v1/employees")` with constructor injection
+  and no class-level `@Validated`. Create uses `@Valid @RequestBody`. `GET /{id}` takes `@PathVariable Long id`.
+  `GET /high-earners` takes `@RequestParam BigDecimal salary` **(verified JIRA-004)**. The controller only
+  delegates to `EmployeeService`. Business rules live in the service.
+- `EmployeeService(EmployeeRepository, EmployeeMapper)`: methods are `@Transactional`. Lookups use
+  `findById(id).orElseThrow(() -> new EmployeeNotFoundException(id))` **(verified JIRA-003)**. Keep the lookup
+  ahead of any write.
+- `Employee.active` is a `Boolean` that defaults to `true`. The constructor is `new Employee(employeeNumber, firstName,
+  lastName, email, department, BigDecimal salary)` and the id is set with `setId` **(verified JIRA-003)**.
+- Security: CSRF is disabled, so POST/PUT/DELETE tests need no `csrf()`. An unauthenticated request gets 401.
+  HTTP Basic `demo`/`demo123` is accepted **(verified JIRA-003/004)**.
+
+## Error handling: two body shapes coexist
+
+`GlobalExceptionHandler extends ResponseEntityExceptionHandler` (`@RestControllerAdvice`) **(verified JIRA-004)**:
+
+| Trigger | Status | Body |
+|---|---|---|
+| `EmployeeNotFoundException` (`@ExceptionHandler`) | 404 | `ErrorResponse`, error `"Not Found"` |
+| `DuplicateEmployeeException` (`@ExceptionHandler`) | 409 | `ErrorResponse`, error `"Conflict"` |
+| `@Valid` body failure (`handleMethodArgumentNotValid` override) | 400 | `ErrorResponse`, message `"Validation failed: field: msg, ..."` |
+| any other `Exception` (`handleGenericException`) | 500 | `ErrorResponse`, message `"An unexpected error occurred"` |
+| Spring MVC exceptions the parent handles and nothing overrides: type mismatch (`/{id}=abc`), missing `@RequestParam`, `HandlerMethodValidationException` | 400 | **ProblemDetail** (`title`/`detail`/`instance`; no `error` or `path`) |
+
+- `ErrorResponse(LocalDateTime timestamp, int status, String error, String message, String path)`. In an
+  override that receives a `WebRequest`, the path is `request instanceof ServletWebRequest s ?
+  s.getRequest().getRequestURI() : ""` and the return is `handleExceptionInternal(ex, body, headers, status,
+  request)`. Copy `handleMethodArgumentNotValid`. Do not invent a new shape.
+- **(Spring)** In the same advice, the parent's specific handlers beat `@ExceptionHandler(Exception.class)`.
+  A story claiming a Spring MVC binding error "falls through to 500" is therefore suspect. In JIRA-004, `/{id}=abc`
+  and `?salary=abc` were executed on unchanged code and both returned 400 ProblemDetail, not 500. Capture the real current behaviour before trusting
+  the story (see "A convincing test").
+- **(Spring)** To change how one of the parent's exceptions renders, **override its protected hook** (such as
+  `handleTypeMismatch` or `handleHandlerMethodValidationException`). Never add a second `@ExceptionHandler` for a
+  type the parent already lists: the mapping is ambiguous and the context fails to start.
+- **(Spring)** Hooks are global. Scope the override to the story's endpoint or parameter, for example with
+  `MethodArgumentTypeMismatchException.getName()`, and `return super.handleX(...)` otherwise. If you don't,
+  every other endpoint's body silently changes shape.
+- **(Spring)** Constraint annotations on a `@RequestParam` with no class-level `@Validated` raise
+  `HandlerMethodValidationException`. That gives 400, and was executed in JIRA-004 with `@PositiveOrZero`. Class-level
+  `@Validated` instead raises `ConstraintViolationException`, which only the catch-all handles, so you get **500**.
+- Moving a response from ProblemDetail to `ErrorResponse`, or changing a status, breaks callers that parse
+  it. Put it in `followUps` (developer) or `risks` (analyst) even when an AC asks for it.
+
+## Tests: where they are and how they are written
+
+- `src/test/.../controller/EmployeeControllerTest`: `@WebMvcTest(EmployeeController.class)` with
+  `@Import(SecurityConfig.class)`, `@MockBean EmployeeService`, `@Autowired MockMvc`/`ObjectMapper`, and `@WithMockUser`
+  per test (some use `httpBasic`) **(verified JIRA-004)**. Static imports are only Mockito `any` and `when`, plus
+  `MockMvcRequestBuilders.*` and `MockMvcResultMatchers.*`. Add `verify`, `never`, `argThat`, `doThrow` and
+  Hamcrest `containsString` yourself. The file has CRLF line endings. It can prove status codes, body fields and
+  "service never called". It cannot prove SQL or persistence.
+- `src/test/.../service/EmployeeServiceTest`: Mockito `@ExtendWith(MockitoExtension.class)`, `@Mock
+  EmployeeRepository`, a real `new EmployeeMapper()`, and the service built in `@BeforeEach` **(verified JIRA-003)**.
+  Strict stubs: a stub that is never used fails the test.
+- `EmployeeRepositoryIntegrationTest extends AbstractIntegrationTest` uses Testcontainers PostgreSQL and needs Docker. It
+  holds the native-query tests, such as `testFindHighEarners` (per plan_JIRA-004, not run). It is the only level where SQL, `@PreUpdate` and
+  persisted rows are visible.
+- **Known baseline failures:** `EmployeeControllerTest.testActuatorHealth_Public` and
+  `testActuatorInfo_Public` return 404, because `@WebMvcTest` loads no actuator endpoints. They failed on unmodified
+  HEAD in JIRA-003 and again in JIRA-004 **(verified)**. Leave them alone unless the plan says otherwise. Report them as
+  pre-existing.
+
+## A convincing test for a change here
+
+`finalize-change.js` only compiles, so "Compiled" proves nothing about behaviour.
+
+1. **Write the AC tests first and run them on the unmodified worktree code, before any production edit**
+   (procedure in the `03-developer` skill). That run records what the endpoint does today and answers any
+   plan `testHints`/`openQuestions` that ask for a reproduction. Put the observed status and body in
+   `followUps`, and in `deviationsFromPlan` if it contradicts the plan or story.
+2. For an error-shape change, assert `status`, `$.status`, `$.error`, `$.message` (containing the named
+   parameter or field) and `$.path`. Also assert `verify(service, never()).<method>(any())` when the request must
+   be rejected before the service.
+3. For a boundary AC ("0 and positive accepted"), test the boundary value itself and verify the argument
+   reached the service. Compare `BigDecimal` with `argThat(v -> v.compareTo(x) == 0)`, not with `equals`.
+4. For a "keeps current behaviour" AC, write **one regression test per status or route the AC names**. In
+   JIRA-004, AC4 named 404, 409 and 500, and the plan's testHints listed a 409 test (mocked
+   `DuplicateEmployeeException` on POST). The base run skipped it. Also add a test that an endpoint outside the
+   story still returns its old body shape (for example `/{id}=abc` has no `$.error`). A lock-in test that passes on the
+   old code is fine. Say so in `howOrWhyNot`.
+
+## Scope decisions
+
+- The plan's `acceptanceCriteriaPlan` is binding. `testHints` are the expected test list. Skip one only with a reason
+  in `dev-notes.json`.
+- If an AC asks for a test at a level whose file is not in `affectedFiles` (for example an integration or
+  Docker test), cover the same behaviour in an in-scope class first. Then record the level you did not run in
+  `deviationsFromPlan`.
+- Other stories own these concerns (titles from `list-workload.js`, verified in JIRA-004). Do not fix them in passing:
+  JIRA-001 listing pagination, sorting and filtering; JIRA-002 the duplicate-email check, which queries the wrong method
+  (a duplicate email is 500 until it lands); JIRA-003 soft delete; JIRA-004 an invalid high-earners threshold returning
+  500 instead of 400; JIRA-005 lookup by employee number; JIRA-006 department search returning only active employees.
+  If your change interacts with one, name it in `followUps` or `risks`.
+
+## dev-notes.json check before rendering
+
+- One `acceptanceCriteriaAddressed` entry per plan AC, in plan order, keeping the AC's number.
+- `addressed: true` only if the diff, or existing code you read, does it. `howOrWhyNot` names that code and the
+  test that covers it. If a sub-part (one named status, one level) has no executed test, say which.
+- Answer every plan open question addressed to the developer with what you observed, or say you could not.
+- Say "tests pass" only for test classes you actually ran. Leave Compiled/Compile Failed to the script.
```

</details>

#### 🟠 LESSON · how each change was rated

```diff
+ 🟢 helped      .claude/skills/03-developer/SKILL.md — new section "Run tests against the unchanged code before finalizing" (inv1 form)
! 🟡 confounded  .claude/skills/03-developer/SKILL.md — revised baseline section plus "Shell facts" line (agg1 form)
  ⚪ no effect   .claude/skills/03-developer/scripts/test_baseline.py
+ 🟢 helped      .claude/skills/employee-service-codebase/SKILL.md (new on-demand skill)
! 🟡 confounded  .claude/skills/03-developer/SKILL.md — pointer line to employee-service-codebase
```

> [!TIP]
> 🟠 **Note for the next story** (confidence medium): In the developer-agent component (here `.claude/skills/03-developer/SKILL.md`, placed under the canonical pointer and never contradicting it), add an explicit ordered step between creating the worktree and the first production edit:

### 🎫 JIRA-005 · Look up an employee by employee number · ✅ done

```mermaid
flowchart LR
  B["⚪ <b>BASE</b><br/>old instructions<br/>score 9/9 · 60 s"]
  I["🔵 <b>INV</b> · a habit<br/>✏️ 03-developer/SKILL.md (+40)<br/>➕ test_baseline.py (+120)"]
  D["🟢 <b>DOM</b> · project knowledge<br/>✏️ 03-developer/SKILL.md (+2)<br/>➕ employee-service-codebase/SKILL.md (+116)"]
  A["🟣 <b>AGG</b> · ADOPT inv1<br/>✅ kept 2 · ✏️ revised 1 · ❌ dropped 1<br/>score 9/9 · 136 s"]
  LE["🟠 <b>LESSON</b><br/>🟢 helped 1 · 🔴 hurt 0<br/>⚪ no effect 2 · 🟡 confounded 3"]
  B --> I & D
  I & D --> A
  A --> LE
  classDef base fill:#f1f5f9,stroke:#475569
  classDef inv fill:#eff6ff,stroke:#2563eb
  classDef dom fill:#ecfdf5,stroke:#059669
  classDef agg fill:#f5f3ff,stroke:#7c3aed
  classDef les fill:#fffbeb,stroke:#d97706
  class B base
  class I inv
  class D dom
  class A agg
  class LE les
```

| Step | Files changed | Time · cost · score |
|---|---|---|
| ⚪ **BASE** | old instructions, unchanged | 60 s · $0.17 · 🟢 9/9 |
| 🔵 **INV** | ✏️ `.claude/skills/03-developer/SKILL.md` · +40<br/>➕ `.claude/skills/03-developer/scripts/test_baseline.py` · +120 | 161 s · $0.34 |
| 🟢 **DOM** | ✏️ `.claude/skills/03-developer/SKILL.md` · +2<br/>➕ `.claude/skills/employee-service-codebase/SKILL.md` · +116 | 129 s · $0.36 |
| 🟣 **AGG** | ✏️ `.claude/skills/03-developer/SKILL.md` · +42<br/>➕ `.claude/skills/03-developer/scripts/test_baseline.py` · +120 | 136 s · $0.29 · 🟢 9/9 |
| 🟠 **LESSON** | 🟢 helped 1 · 🔴 hurt 0 · ⚪ no effect 2 · 🟡 confounded 3 | confidence **medium** |

#### 🔵 INV · a habit (how the agent works, in any project)

> [!NOTE]
> 🧑‍🏫 **Coach:** I changed one component and copied one helper into it. CLAUDE.md, the hooks and the other skills and agents are unchanged.

✏️ **`.claude/skills/03-developer/SKILL.md`** · 40 lines added

```diff
 Read `.github/skills/03-developer/SKILL.md` before acting. Refuse any plan whose `Status` is not exactly `Approved`; edit only inside the throwaway worktree the skill's script creates, never the real working tree.
 
+## Verify inside the worktree before finalizing (Claude-specific)
+
+`finalize-change.js` only runs `mvn -q compile` and `mvn -q test-compile`, then **deletes the
+worktree**. It runs no tests. "Compiled" therefore says nothing about whether existing behaviour
+still works. Measure that yourself between `create-worktree.js` and `finalize-change.js`, because
+after finalize nothing unmodified is left to compare against.
+
+1. **Baseline first.** Before any edit, run the existing test classes the plan's `testHints` name
+   (or the tests that cover the affected files) on unchanged code:
+   `python .claude/skills/03-developer/scripts/test_baseline.py --worktree "<worktree>" --story <ID> --label baseline --tests "ClassA,ClassB"`
+   (plain `cd "<worktree>" && mvn -q test -Dtest=...` also works). If a story changes existing
+   behaviour and its new tests compile against the old code, write those tests first and include
+   them in this run, because a failure here records what the code does today.
+2. **Implement the whole AC plan.** Every item in `acceptanceCriteriaPlan` counts, including
+   "Lock in with a test ..." items. Tests go in the test classes the plan names. Code that compiles
+   but leaves a planned test unwritten is not finished.
+3. **Re-run and compare**, adding the new tests to `--tests`:
+   `... --label after --compare baseline`. Fix any NEW failure within plan scope. Report
+   pre-existing failures in `followUps`, and do not fix them.
+4. **Check the diff** with `git -C "<worktree>" diff --stat`. It should list only the files the plan
+   names plus the test classes it names, with no whole-file line-ending churn. Run
+   `finalize-change.js` as its own call, not chained after the edits, and only after steps 3–4.
+5. **dev-notes.json**: base each `howOrWhyNot` on the runs. Name the test and say whether it
+   passed after, failed before, or is a lock-in that passed both times. Any planned item you did
+   not do goes in `deviationsFromPlan` with the reason. `[]` is only true when every AC-plan item
+   is in the diff.
+
+If the script exits 2 (no Surefire reports), read the mvn tail it prints. It is usually a compile
+error or a `--tests` value that matched nothing. Fix that once; do not rerun unchanged. Keep
+Docker/Testcontainers classes (`*IntegrationTest`, `AbstractIntegrationTest`) out of the routine
+loop. If the plan asks for one, write it, run that class alone **once**, and if Docker is
+unavailable, say "written, not run: <error line>" instead of retrying. Never run tests in the real
+tree.
+
+Workspace facts (JIRA-005 run): run the scripts from the repo root as
+`node .github/skills/03-developer/scripts/<name>.js`. The `DEP0190` DeprecationWarning they print is
+harmless. The worktree is `%TEMP%\pipeline-dev\<hash>\<ID>`. Earlier stories showed that Bash's cwd
+resets after every call, so prefix worktree commands with `cd "<worktree>" &&`. `render-dev-report.js` itself adds the story's
+row to `docs/agent_output/03-development/README.md`, so that modification is expected.
+
```

<details>
<summary>➕ <b><code>.claude/skills/03-developer/scripts/test_baseline.py</code></b> · new file · 120 lines · <i>Run (or read) Maven Surefire results inside a throwaway worktree and compare two runs.</i> · <b>click to see the code</b></summary>

```diff
+#!/usr/bin/env python3
+"""Run (or read) Maven Surefire results inside a throwaway worktree and compare two runs.
+
+Use between create-worktree.js and finalize-change.js, because finalize deletes the worktree
+and with it the only unmodified code to compare against.
+
+  record:   python test_baseline.py --worktree W --story JIRA-004 --label baseline --tests "EmployeeControllerTest"
+  compare:  python test_baseline.py --worktree W --story JIRA-004 --label after --tests "EmployeeControllerTest" --compare baseline
+  parse only (mvn already run in W): add --no-run
+
+Summaries are saved OUTSIDE the worktree in $TEMP/pipeline-baseline/<story>/<label>.json so they
+survive finalize-change.js. Exit codes: 0 ok (with --compare: no new failures), 1 new failures vs
+the compared run, 2 no Surefire reports (compile error, wrong -Dtest, or mvn missing) -- read the
+printed mvn tail, fix the cause, do not just rerun.
+"""
+import argparse, glob, json, os, shutil, subprocess, sys
+import xml.etree.ElementTree as ET
+
+
+def run_mvn(worktree, tests, timeout):
+    mvn = shutil.which("mvn") or shutil.which("mvn.cmd")
+    if not mvn:
+        print("ERROR: mvn not found on PATH", file=sys.stderr)
+        sys.exit(2)
+    shutil.rmtree(os.path.join(worktree, "target", "surefire-reports"), ignore_errors=True)
+    cmd = [mvn, "-q", "test", "-Dsurefire.failIfNoSpecifiedTests=false"]
+    if tests:
+        cmd.append("-Dtest=" + tests)
+    try:
+        proc = subprocess.run(cmd, cwd=worktree, capture_output=True, text=True,
+                              timeout=timeout, errors="replace")
+    except subprocess.TimeoutExpired:
+        print(f"ERROR: mvn test exceeded {timeout}s; narrow --tests (keep Docker/Testcontainers classes out)",
+              file=sys.stderr)
+        sys.exit(2)
+    return proc.returncode, (proc.stdout + proc.stderr).splitlines()
+
+
+def parse_reports(worktree):
+    results = {}
+    for path in glob.glob(os.path.join(worktree, "target", "surefire-reports", "TEST-*.xml")):
+        root = ET.parse(path).getroot()
+        for case in root.iter("testcase"):
+            name = f"{case.get('classname', '').split('.')[-1]}#{case.get('name')}"
+            status, detail = "passed", ""
+            for tag in ("failure", "error"):
+                el = case.find(tag)
+                if el is not None:
+                    status = tag
+                    text_lines = (el.text or "").strip().splitlines()
+                    detail = el.get("message") or (text_lines[0] if text_lines else "")
+                    break
+            if case.find("skipped") is not None:
+                status = "skipped"
+            results[name] = {"status": status, "detail": detail[:300]}
+    return results
+
+
+def main():
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--worktree", required=True)
+    ap.add_argument("--story", required=True)
+    ap.add_argument("--label", required=True)
+    ap.add_argument("--tests", default="", help="Surefire -Dtest value, e.g. 'A,B' or 'A#m*'")
+    ap.add_argument("--compare", default="", help="label of an earlier run to compare against")
+    ap.add_argument("--no-run", action="store_true", help="only parse existing reports")
+    ap.add_argument("--timeout", type=int, default=600)
+    a = ap.parse_args()
+
+    out_dir = os.path.join(os.environ.get("TEMP") or os.environ.get("TMP") or "/tmp",
+                           "pipeline-baseline", a.story)
+    os.makedirs(out_dir, exist_ok=True)
+
+    tail = []
+    if not a.no_run:
+        _, lines = run_mvn(a.worktree, a.tests, a.timeout)
+        tail = lines[-40:]
+    results = parse_reports(a.worktree)
+    if not results:
+        print("ERROR: no Surefire reports found. Last mvn output:", file=sys.stderr)
+        print("\n".join(tail) or "(none)", file=sys.stderr)
+        sys.exit(2)
+
+    with open(os.path.join(out_dir, a.label + ".json"), "w", encoding="utf-8") as f:
+        json.dump({"tests": a.tests, "results": results}, f, indent=1)
+
+    bad = {k: v for k, v in results.items() if v["status"] in ("failure", "error")}
+    print(f"[{a.label}] {len(results)} tests, {len(bad)} failing -> {os.path.join(out_dir, a.label + '.json')}")
+    for k, v in sorted(bad.items()):
+        print(f"  FAIL {k}: {v['detail']}")
+
+    if not a.compare:
+        return 0
+    prev_path = os.path.join(out_dir, a.compare + ".json")
+    if not os.path.exists(prev_path):
+        print(f"ERROR: no saved run '{a.compare}' at {prev_path}", file=sys.stderr)
+        sys.exit(2)
+    prev = json.load(open(prev_path, encoding="utf-8"))["results"]
+    failing = lambda r: r and r["status"] in ("failure", "error")
+    groups = {"pre-existing (failed before and after)": [], "NEW failure (yours to fix)": [],
+              "fixed by the change (failed before, passes now)": [], "new test, passes": []}
+    for k, v in sorted(results.items()):
+        p = prev.get(k)
+        if failing(v):
+            groups["pre-existing (failed before and after)" if failing(p) else "NEW failure (yours to fix)"].append(k)
+        elif failing(p):
+            groups["fixed by the change (failed before, passes now)"].append(k)
+        elif p is None:
+            groups["new test, passes"].append(k)
+    missing = sorted(set(prev) - set(results))
+    print(f"\nCompare {a.compare} -> {a.label}:")
+    for g, ks in groups.items():
+        print(f"  {g}: {', '.join(ks) if ks else '-'}")
+    if missing:
+        print(f"  not run this time (check --tests matches): {', '.join(missing)}")
+    return 1 if groups["NEW failure (yours to fix)"] else 0
+
+
+if __name__ == "__main__":
+    sys.exit(main())
```

</details>

#### 🟢 DOM · project knowledge (facts about this codebase)

> [!NOTE]
> 🧑‍🏫 **Coach:** My dimension (practitioner knowledge). I changed two files and added no always-on text. `CLAUDE.md` stays empty.

✏️ **`.claude/skills/03-developer/SKILL.md`** · 2 lines added

```diff
 Read `.github/skills/03-developer/SKILL.md` before acting. Refuse any plan whose `Status` is not exactly `Approved`; edit only inside the throwaway worktree the skill's script creates, never the real working tree.
 
+Before the first edit, open the `employee-service-codebase` skill: the patterns a new lookup or endpoint must copy, how the existing tests are written, what a convincing test for each kind of AC is, and the AC check for `dev-notes.json`. A plan that says "lock in with a test" still expects the test even when `affectedFiles` lists only `src/main`; "Compiled" alone does not show that existing lookups still work.
+
```

➕ **`.claude/skills/employee-service-codebase/SKILL.md`** · new file · 116 lines

```diff
+---
+name: employee-service-codebase
+description: "Codebase facts and change checks for the Spring Boot employee service (package com.example.migrationdemo): layer layout and the patterns a new endpoint or lookup must copy, the error-body contracts, how the existing tests are written and what a convincing test for a change looks like, known baseline test failures, which concerns belong to other JIRA stories, and the acceptance-criteria check for dev-notes.json or plan.json. Use when planning or implementing a story that touches src/main or src/test, writing its tests, or mapping acceptance criteria to a diff."
+---
+
+# Employee service: what a practitioner checks
+
+Labels: **(JIRA-005)** read or compiled in the JIRA-005 run. **(JIRA-003/004)** read or executed in those
+earlier runs. **(plan_JIRA-005)** stated by the approved plan, not re-read. **(Spring)** framework behaviour.
+In this workspace every story starts from the same HEAD: `list-workload.js` showed only JIRA-001 as
+Compiled, other stories' diffs are never applied, so `src/` is the same code in every run. Still re-read
+any fact your change depends on before relying on it.
+
+## Layout and the patterns to copy
+
+- `src/main/java/com/example/migrationdemo/` has `controller/`, `service/`, `repository/`, `entity/`, `dto/`,
+  `mapper/`, `exception/`, `config/` **(JIRA-003)**. A new class goes in its layer's package.
+- `EmployeeController`: `@RestController @RequestMapping("/api/v1/employees")`, constructor injection,
+  imports `org.springframework.web.bind.annotation.*`. Each handler only delegates to `EmployeeService` and
+  wraps the result in `ResponseEntity.ok(...)`. `GET /{id}` takes `@PathVariable Long id` **(JIRA-005)**.
+- `EmployeeService` read methods are `@Transactional(readOnly = true)`, writes `@Transactional`. A lookup is
+  `employeeRepository.findX(..).orElseThrow(() -> new EmployeeNotFoundException(..))` then
+  `employeeMapper.toResponse(entity)` **(JIRA-005)**. Every response goes through `EmployeeMapper.toResponse`:
+  never build an `EmployeeResponse` by hand, and never change the DTO for a new lookup.
+- `EmployeeNotFoundException` has exactly two constructors, `(Long id)` -> "Employee with id N was not found"
+  and `(String message)` **(JIRA-005)**. A second single-`String` constructor cannot compile; add a static
+  factory over `(String message)` instead and leave the id message untouched (an existing controller test
+  asserts it for `999L`, **plan_JIRA-005**).
+- `EmployeeRepository.findByEmployeeNumber(String)` returns `Optional<Employee>` (compiled with
+  `orElseThrow`, **JIRA-005**), is an exact, case-sensitive derived finder with no `active` filter, and is
+  also used by `createEmployee`'s duplicate-number check **(plan_JIRA-005)**. Reuse finders; a story that says
+  "no new query" means `EmployeeRepository.java` must not appear in the diff.
+- Seed data: `DataInitializer` seeds `EMP001`..`EMP005` (no hyphen) **(plan_JIRA-005)**. Story examples such as
+  `EMP-1042` do not exist; tests use seeded values or rows/mocks they create.
+- `Employee.active` is a `Boolean` defaulting to `true`; constructor `new Employee(employeeNumber, firstName,
+  lastName, email, department, BigDecimal salary)`, id set with `setId` **(JIRA-003)**.
+- Security: everything under `/api/**` needs HTTP Basic (`demo`/`demo123`); unauthenticated -> 401; CSRF is
+  disabled **(JIRA-003/004)**. A new route under the controller needs no `SecurityConfig` change.
+
+## Routing and error bodies (invariants a change must keep)
+
+- **(Spring)** A literal-prefixed route such as `/by-number/{x}` (two segments) never competes with `/{id}`
+  (one segment). The bare prefix (`/by-number`) is captured by `/{id}`, fails `Long` conversion, and returns
+  400 **ProblemDetail**. In JIRA-004, `/{id}=abc` was executed on HEAD and returned exactly that.
+- `GlobalExceptionHandler extends ResponseEntityExceptionHandler` **(JIRA-004)**:
+
+| Trigger | Status | Body |
+|---|---|---|
+| `EmployeeNotFoundException` | 404 | `ErrorResponse`, error `"Not Found"` |
+| `DuplicateEmployeeException` | 409 | `ErrorResponse`, error `"Conflict"` |
+| `@Valid` body failure (`handleMethodArgumentNotValid` override) | 400 | `ErrorResponse`, `"Validation failed: field: msg, ..."` |
+| any other `Exception` | 500 | `ErrorResponse`, `"An unexpected error occurred"` |
+| Spring MVC exceptions the parent handles (type mismatch, missing `@RequestParam`, `HandlerMethodValidationException`) | 400 | ProblemDetail (`title`/`detail`/`instance`, no `error`/`path`) |
+
+- `ErrorResponse(LocalDateTime timestamp, int status, String error, String message, String path)`. Throwing an
+  existing exception reuses its handler: no handler change is needed for a new 404.
+- **(Spring)** To change how a parent-handled exception renders, override its protected hook and scope it,
+  falling back to `super`; a second `@ExceptionHandler` for a type the parent already lists breaks startup.
+- Changing a status or moving a body between ProblemDetail and `ErrorResponse` breaks callers: name it in
+  `followUps` (developer) or `risks` (analyst) even when an AC asks for it.
+
+## Tests: where they are and how they are written
+
+- `src/test/.../controller/EmployeeControllerTest`: `@WebMvcTest(EmployeeController.class)`,
+  `@Import(SecurityConfig.class)`, `@MockBean EmployeeService`, `@WithMockUser` or `httpBasic` per test
+  **(JIRA-004)**. Static imports cover only Mockito `any`/`when` and `MockMvcRequestBuilders.*` /
+  `MockMvcResultMatchers.*`; add `verify`, `never`, `doThrow`, Hamcrest `containsString` yourself. CRLF line
+  endings. An unstubbed mock returns null, so a 200 test must stub the service.
+- `src/test/.../service/EmployeeServiceTest`: `@ExtendWith(MockitoExtension.class)`, `@Mock EmployeeRepository`,
+  real `new EmployeeMapper()`, service built in `@BeforeEach`; strict stubs, an unused stub fails **(JIRA-003)**.
+- `EmployeeRepositoryIntegrationTest extends AbstractIntegrationTest`: Testcontainers PostgreSQL, needs Docker.
+  The only level that sees SQL and persisted rows.
+- **Known baseline failures:** `EmployeeControllerTest.testActuatorHealth_Public` / `testActuatorInfo_Public`
+  return 404 on unmodified HEAD (`@WebMvcTest` loads no actuator) **(JIRA-003/004)**. Report as pre-existing.
+
+## A convincing test for a change here
+
+`finalize-change.js` only compiles; "Compiled" proves nothing about behaviour or about existing lookups.
+
+- **New lookup endpoint:** WebMvc 200 test asserting body fields; WebMvc 404 test asserting `status`,
+  `$.status`, `$.error`, `$.message` containing the looked-up value, `$.path`; service unit tests for found
+  (mapped) and not-found (exception message names the value) with `verify(repo).findX(value)` +
+  `verifyNoMoreInteractions(repo)` when an AC says "reuses the existing query".
+- **"Existing route keeps working" AC:** a WebMvc test that the old route still calls the old service method and
+  `verify(service, never())` the new one. Run the whole `EmployeeControllerTest` and `EmployeeServiceTest`
+  after the edit; only the two actuator tests may fail.
+- **"No filter" / data-state AC (e.g. inactive rows returned):** cover it in the Mockito service test with an
+  entity in that state and assert the mapped field; if the plan asks for an integration test, write or defer
+  it and say which, since Docker may be unavailable.
+- **Error-shape or boundary change:** assert every `ErrorResponse` field, test the boundary value itself, and
+  compare `BigDecimal` with `compareTo`, not `equals`.
+- A lock-in test that passes on old code is fine; say so in `howOrWhyNot`.
+
+## Scope decisions
+
+- `acceptanceCriteriaPlan` is binding and `testHints` are the expected test list. When the AC plan says "lock in
+  with a test" but `affectedFiles` lists only `src/main` files, the tests are still part of the plan: add them
+  to the existing test class for the layer and list the test files in `deviationsFromPlan`. Leaving a planned
+  test to "later stages" is also a deviation, never `deviationsFromPlan: []`.
+- A test level you could not run (Docker integration) is covered at an in-scope level first, then named in
+  `deviationsFromPlan`.
+- Other stories own these concerns (titles from `list-workload.js`, **JIRA-005**); do not fix them in passing,
+  name interactions in `followUps`/`risks`: JIRA-001 listing pagination/sorting/filtering; JIRA-002
+  duplicate-email check on the wrong finder; JIRA-003 soft delete (sets `active=false`, so unfiltered lookups
+  will return "deleted" people); JIRA-004 invalid high-earners threshold 500 -> 400; JIRA-005 lookup by
+  employee number; JIRA-006 department search returning only active employees.
+
+## Acceptance-criteria check before rendering
+
+- One entry per story AC, in order, keeping its number (dev-notes `acceptanceCriteriaAddressed`, or plan
+  `acceptanceCriteriaPlan`).
+- `addressed: true` only if the diff or code you read does it; `howOrWhyNot` names that code **and** the test
+  that exercised it. "Not executed" next to `addressed: true` is a gap: either run a test or say which sub-part
+  is unverified.
+- Each plan open question is answered with what you observed, or carried to `followUps` as still assumed.
+- Say "tests pass" only for classes you ran. Leave Compiled/Compile Failed to the script.
```

#### 🟣 AGG · ADOPT inv1: what the coach kept

```diff
+ ✅ KEPT      inv1 (.claude/skills/03-developer/SKILL.md "Verify inside the worktree before finalizing" section + .claude/skills/03-developer/scripts/test_baseline.py)
                 why: In base, 1 of 1 rollouts ran no tests. Its final message says "I didn't run any tests … AC2, AC4 and AC5 have not been exercised by any test". It skipped the plan's AC4 and AC5 "lock in with a test" items and still wrote deviationsFromPlan: []. Under inv1 the run did each step in order. It ran a baseline of EmployeeControllerTest and EmployeeServiceTest on unchanged code: 12 tests, 2 failing (the actuator tests). It wrote 9 tests covering every AC-plan item, including an AC5 inactive-row integration test that it actually ran. The compare showed 21 tests, no new failures, and the 2 actuator failures marked as pre-existing. It checked git diff --stat, ran finalize-change.js as its own call (Compiled), and wrote a howOrWhyNot for each AC that names a test that ran. It delivered fully in 13 actions, the same count as dom1. The helper is invoked from the skill and ships at the required scripts/ path. Both candidates delivered; neither run produced nothing.

! ✏️ REVISED   inv1's Docker line, which grouped *IntegrationTest and AbstractIntegrationTest together as Docker/Testcontainers classes to keep out of the loop
                 why: inv1's own rollout disproves this. When it opened AbstractIntegrationTest, the class was @SpringBootTest @ActiveProfiles("test"), and application-test.yml points to jdbc:h2:mem:testdb. Only EmployeeRepositoryIntegrationTest carries @Testcontainers. The run succeeded only because it checked the class instead of trusting the text. The line now says to open the base class first and states the facts the rollout observed, so a later run doesn't skip a runnable planned integration test.

- ❌ DROPPED   dom1 employee-service-codebase skill + the pointer paragraph in 03-developer
                 why: The skill states, labelled (JIRA-003/004) and not re-verified, "EmployeeRepositoryIntegrationTest extends AbstractIntegrationTest: Testcontainers PostgreSQL, needs Docker". That is false: inv1 l.627-705 shows the two are unrelated and the base class runs on H2. Because of this, dom1 did not write the planned AC5 integration test. Its l.783 reads "I did not write the planned PostgreSQL integration test for AC5. It needs Docker". dom1 wrote unit lock-in tests and ran them (20 run, 2 actuator failures), but inv1 got the same and more without the skill, and found the actuator baseline failures on its own. That leaves the skill's only extra effect a harmful one, so adding 116 lines of partly unverified facts isn't justified.

+ ✅ KEPT      CLAUDE.md empty, 02-story-analyst, the other skills, sub_agents and hooks unchanged
                 why: No rollout exercised story analysis. base1 already ran the canonical scripts correctly from the repo root, and no recurring tool-loop failure appeared that would justify a hook or always-on text.

```

<details>
<summary>📄 <b>Exact merged instructions (agg1)</b>: the text the agent used on its last try · click to open</summary>

✏️ **`.claude/skills/03-developer/SKILL.md`** · 42 lines added

```diff
 Read `.github/skills/03-developer/SKILL.md` before acting. Refuse any plan whose `Status` is not exactly `Approved`; edit only inside the throwaway worktree the skill's script creates, never the real working tree.
 
+## Verify inside the worktree before finalizing (Claude-specific)
+
+`finalize-change.js` only runs `mvn -q compile` and `mvn -q test-compile`, then **deletes the
+worktree**. It runs no tests. "Compiled" therefore says nothing about whether existing behaviour
+still works. Measure that yourself between `create-worktree.js` and `finalize-change.js`, because
+after finalize nothing unmodified is left to compare against.
+
+1. **Baseline first.** Before any edit, run the existing test classes the plan's `testHints` name
+   (or the tests that cover the affected files) on unchanged code:
+   `python .claude/skills/03-developer/scripts/test_baseline.py --worktree "<worktree>" --story <ID> --label baseline --tests "ClassA,ClassB"`
+   (plain `cd "<worktree>" && mvn -q test -Dtest=...` also works). If a story changes existing
+   behaviour and its new tests compile against the old code, write those tests first and include
+   them in this run, because a failure here records what the code does today.
+2. **Implement the whole AC plan.** Every item in `acceptanceCriteriaPlan` counts, including
+   "Lock in with a test ..." items. Tests go in the test classes the plan names. Code that compiles
+   but leaves a planned test unwritten is not finished.
+3. **Re-run and compare**, adding the new tests to `--tests`:
+   `... --label after --compare baseline`. Fix any NEW failure within plan scope. Report
+   pre-existing failures in `followUps`, and do not fix them.
+4. **Check the diff** with `git -C "<worktree>" diff --stat`. It should list only the files the plan
+   names plus the test classes it names, with no whole-file line-ending churn. Run
+   `finalize-change.js` as its own call, not chained after the edits, and only after steps 3–4.
+5. **dev-notes.json**: base each `howOrWhyNot` on the runs. Name the test and say whether it
+   passed after, failed before, or is a lock-in that passed both times. Any planned item you did
+   not do goes in `deviationsFromPlan` with the reason. `[]` is only true when every AC-plan item
+   is in the diff.
+
+If the script exits 2 (no Surefire reports), read the mvn tail it prints. It is usually a compile
+error or a `--tests` value that matched nothing. Fix that once; do not rerun unchanged. Open a
+test base class before deciding it needs Docker: in the JIRA-005 run `AbstractIntegrationTest` was
+`@SpringBootTest @ActiveProfiles("test")` on in-memory H2 (no Docker), so an integration test the
+plan asks for can extend it and be run; only classes annotated `@Testcontainers` (e.g.
+`EmployeeRepositoryIntegrationTest`) need Docker. Run such a class alone **once**; if Docker is
+unavailable, say "written, not run: <error line>" instead of retrying. Never run tests in the real
+tree.
+
+Workspace facts (JIRA-005 run): run the scripts from the repo root as
+`node .github/skills/03-developer/scripts/<name>.js`. The `DEP0190` DeprecationWarning they print is
+harmless. The worktree is `%TEMP%\pipeline-dev\<hash>\<ID>`. Earlier stories showed that Bash's cwd
+resets after every call, so prefix worktree commands with `cd "<worktree>" &&`. `render-dev-report.js` itself adds the story's
+row to `docs/agent_output/03-development/README.md`, so that modification is expected.
+
```

<details>
<summary>➕ <b><code>.claude/skills/03-developer/scripts/test_baseline.py</code></b> · new file · 120 lines · <i>Run (or read) Maven Surefire results inside a throwaway worktree and compare two runs.</i> · <b>click to see the code</b></summary>

```diff
+#!/usr/bin/env python3
+"""Run (or read) Maven Surefire results inside a throwaway worktree and compare two runs.
+
+Use between create-worktree.js and finalize-change.js, because finalize deletes the worktree
+and with it the only unmodified code to compare against.
+
+  record:   python test_baseline.py --worktree W --story JIRA-004 --label baseline --tests "EmployeeControllerTest"
+  compare:  python test_baseline.py --worktree W --story JIRA-004 --label after --tests "EmployeeControllerTest" --compare baseline
+  parse only (mvn already run in W): add --no-run
+
+Summaries are saved OUTSIDE the worktree in $TEMP/pipeline-baseline/<story>/<label>.json so they
+survive finalize-change.js. Exit codes: 0 ok (with --compare: no new failures), 1 new failures vs
+the compared run, 2 no Surefire reports (compile error, wrong -Dtest, or mvn missing) -- read the
+printed mvn tail, fix the cause, do not just rerun.
+"""
+import argparse, glob, json, os, shutil, subprocess, sys
+import xml.etree.ElementTree as ET
+
+
+def run_mvn(worktree, tests, timeout):
+    mvn = shutil.which("mvn") or shutil.which("mvn.cmd")
+    if not mvn:
+        print("ERROR: mvn not found on PATH", file=sys.stderr)
+        sys.exit(2)
+    shutil.rmtree(os.path.join(worktree, "target", "surefire-reports"), ignore_errors=True)
+    cmd = [mvn, "-q", "test", "-Dsurefire.failIfNoSpecifiedTests=false"]
+    if tests:
+        cmd.append("-Dtest=" + tests)
+    try:
+        proc = subprocess.run(cmd, cwd=worktree, capture_output=True, text=True,
+                              timeout=timeout, errors="replace")
+    except subprocess.TimeoutExpired:
+        print(f"ERROR: mvn test exceeded {timeout}s; narrow --tests (keep Docker/Testcontainers classes out)",
+              file=sys.stderr)
+        sys.exit(2)
+    return proc.returncode, (proc.stdout + proc.stderr).splitlines()
+
+
+def parse_reports(worktree):
+    results = {}
+    for path in glob.glob(os.path.join(worktree, "target", "surefire-reports", "TEST-*.xml")):
+        root = ET.parse(path).getroot()
+        for case in root.iter("testcase"):
+            name = f"{case.get('classname', '').split('.')[-1]}#{case.get('name')}"
+            status, detail = "passed", ""
+            for tag in ("failure", "error"):
+                el = case.find(tag)
+                if el is not None:
+                    status = tag
+                    text_lines = (el.text or "").strip().splitlines()
+                    detail = el.get("message") or (text_lines[0] if text_lines else "")
+                    break
+            if case.find("skipped") is not None:
+                status = "skipped"
+            results[name] = {"status": status, "detail": detail[:300]}
+    return results
+
+
+def main():
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--worktree", required=True)
+    ap.add_argument("--story", required=True)
+    ap.add_argument("--label", required=True)
+    ap.add_argument("--tests", default="", help="Surefire -Dtest value, e.g. 'A,B' or 'A#m*'")
+    ap.add_argument("--compare", default="", help="label of an earlier run to compare against")
+    ap.add_argument("--no-run", action="store_true", help="only parse existing reports")
+    ap.add_argument("--timeout", type=int, default=600)
+    a = ap.parse_args()
+
+    out_dir = os.path.join(os.environ.get("TEMP") or os.environ.get("TMP") or "/tmp",
+                           "pipeline-baseline", a.story)
+    os.makedirs(out_dir, exist_ok=True)
+
+    tail = []
+    if not a.no_run:
+        _, lines = run_mvn(a.worktree, a.tests, a.timeout)
+        tail = lines[-40:]
+    results = parse_reports(a.worktree)
+    if not results:
+        print("ERROR: no Surefire reports found. Last mvn output:", file=sys.stderr)
+        print("\n".join(tail) or "(none)", file=sys.stderr)
+        sys.exit(2)
+
+    with open(os.path.join(out_dir, a.label + ".json"), "w", encoding="utf-8") as f:
+        json.dump({"tests": a.tests, "results": results}, f, indent=1)
+
+    bad = {k: v for k, v in results.items() if v["status"] in ("failure", "error")}
+    print(f"[{a.label}] {len(results)} tests, {len(bad)} failing -> {os.path.join(out_dir, a.label + '.json')}")
+    for k, v in sorted(bad.items()):
+        print(f"  FAIL {k}: {v['detail']}")
+
+    if not a.compare:
+        return 0
+    prev_path = os.path.join(out_dir, a.compare + ".json")
+    if not os.path.exists(prev_path):
+        print(f"ERROR: no saved run '{a.compare}' at {prev_path}", file=sys.stderr)
+        sys.exit(2)
+    prev = json.load(open(prev_path, encoding="utf-8"))["results"]
+    failing = lambda r: r and r["status"] in ("failure", "error")
+    groups = {"pre-existing (failed before and after)": [], "NEW failure (yours to fix)": [],
+              "fixed by the change (failed before, passes now)": [], "new test, passes": []}
+    for k, v in sorted(results.items()):
+        p = prev.get(k)
+        if failing(v):
+            groups["pre-existing (failed before and after)" if failing(p) else "NEW failure (yours to fix)"].append(k)
+        elif failing(p):
+            groups["fixed by the change (failed before, passes now)"].append(k)
+        elif p is None:
+            groups["new test, passes"].append(k)
+    missing = sorted(set(prev) - set(results))
+    print(f"\nCompare {a.compare} -> {a.label}:")
+    for g, ks in groups.items():
+        print(f"  {g}: {', '.join(ks) if ks else '-'}")
+    if missing:
+        print(f"  not run this time (check --tests matches): {', '.join(missing)}")
+    return 1 if groups["NEW failure (yours to fix)"] else 0
+
+
+if __name__ == "__main__":
+    sys.exit(main())
```

</details>

</details>

#### 🟠 LESSON · how each change was rated

```diff
+ 🟢 helped      .claude/skills/03-developer/SKILL.md, new section "Verify inside the worktree before finalizing (Claude-specific)": steps 1–5 (baseline before any edit, implement every acceptanceCriteriaPlan item including "Lock in with a test", re-run and compare, git diff --stat then finalize-change.js as its own call, base each howOrWhyNot on the test runs and record skipped items in deviationsFromPlan), plus the workspace-facts paragraph
! 🟡 confounded  .claude/skills/03-developer/scripts/test_baseline.py (new helper copied from the library)
  ⚪ no effect   .claude/skills/03-developer/SKILL.md, the Docker/base-class sentence inside the verify section
! 🟡 confounded  .claude/skills/employee-service-codebase/SKILL.md (new 116-line on-demand codebase-facts skill)
! 🟡 confounded  .claude/skills/03-developer/SKILL.md, pointer paragraph telling the agent to open employee-service-codebase before the first edit, and that "lock in with a test" stands even when affectedFiles lists only src/main
  ⚪ no effect   CLAUDE.md, 02-story-analyst, sub_agents/*, hooks
```

> [!TIP]
> 🟠 **Note for the next story** (confidence medium): In the Claude-side developer skill (`.claude/skills/03-developer/SKILL.md`, below its unchanged pointer to `.github`), add an ordered pre-gate procedure: (1) run the existing tests covering the affected files on the unchanged worktree before any edit, and record pre-existing failures; (2) treat every acceptanceCriteriaPlan item, test items included, as required work; (3) re-run the same tests plus the new ones and compare against the baseline; (4) only then invoke the gate script, as its own call; (5) have the narrative cite the tests that ran, and put any planned item not done in deviationsFromPlan, with `[]` allowed only when every plan item is in the diff. Check it by confirming the trajectory shows a test run on unchanged code before the first source edit, and that the gate call is not chained to the edits.

### ⭐ FINAL · the new instructions

The complete final version of every changed file, compared with what the agent uses today. Every change is marked **added**, **removed** or **revised**, with the training story it came from:

- **exact**: the same line first appeared in that story's instructions (INV, DOM or AGG);
- **reworded**: the coach edited a line from that story (half or more of the words are the same);
- **written in FINAL**: new text the coach wrote while combining the stories.

```mermaid
flowchart LR
  subgraph SRC["Where the lines came from"]
    direction TB
    S0["🎫 <b>JIRA-003</b>"]
    S1["🎫 <b>JIRA-004</b>"]
    S2["🎫 <b>JIRA-005</b>"]
    SF["⭐ <b>FINAL</b><br/>the coach's own wording"]
  end
  subgraph OUT["⭐ Final instructions"]
    direction TB
    F0["✏️ 03-developer/SKILL.md (+42)"]
    F1["➕ test_baseline.py (+120)"]
  end
  S2 -->|"🔵 INV 9 · 🟣 AGG 1"| F0
  S1 -->|"🔵 INV 2 · 🟢 DOM 2 · 🟣 AGG 6"| F0
  SF -->|"22 lines"| F0
  S1 -->|"🔵 INV 120"| F1
  classDef story fill:#eff6ff,stroke:#2563eb,color:#0f172a
  classDef fin fill:#fdf2f8,stroke:#db2777,color:#0f172a
  classDef file fill:#ecfdf5,stroke:#059669,color:#0f172a
  class S0,S1,S2 story
  class SF fin
  class F0,F1 file
```

> [!NOTE]
> 🧑‍🏫 **Coach:** I made one change, in the place every task's evidence pointed to. Nothing always-on changed: CLAUDE.md is still empty, and the subagents, the other skills and the hooks stay as they were.

| File | Change | ➕ Added | ➖ Removed | ✏️ Revised | Where the added lines came from |
|---|---|:---:|:---:|:---:|---|
| `.claude/skills/03-developer/SKILL.md` | ✏️ changed | 42 | 0 | 0 | ⭐ written in FINAL: 22 lines<br/>🎫 JIRA-005 · 🔵 INV: 9 lines (2 exact, 5 reworded)<br/>🎫 JIRA-004 · 🟣 AGG: 6 lines (0 exact, 5 reworded)<br/>🎫 JIRA-004 · 🔵 INV: 2 lines (0 exact, 2 reworded)<br/>🎫 JIRA-004 · 🟢 DOM: 2 lines (1 exact, 1 reworded)<br/>🎫 JIRA-005 · 🟣 AGG: 1 line (0 exact, 1 reworded) |
| `.claude/skills/03-developer/scripts/test_baseline.py` | ➕ new | 120 | 0 | 0 | 🎫 JIRA-004 · 🔵 INV: 120 lines |

**How to read the files below:** plain line = unchanged · 🟩 `+` = added · 🟥 `-` = removed · `@@ … @@` = what the next lines are, and where they came from.

#### ✏️ `.claude/skills/03-developer/SKILL.md` · complete final file · ➕ 42 added · ➖ 0 removed · ✏️ 0 revised

```diff
 ---
 name: 03-developer
 description: "Implement an Approved story plan as a real, compiled code change inside a throwaway git worktree. Use to implement a story, write the code for an approved plan, or turn a plan into a diff."
 argument-hint: "[JIRA-001]"
 ---
 
 # Developer
 
 Canonical instructions and worktree/build scripts are in `.github/skills/03-developer/`.
 
 Read `.github/skills/03-developer/SKILL.md` before acting. Refuse any plan whose `Status` is not exactly `Approved`; edit only inside the throwaway worktree the skill's script creates, never the real working tree.
 
@@ ➕ ADDED · 7 lines · from 🎫 JIRA-005 · 🔵 INV · 1 exact, 1 reworded · also JIRA-004: 1 line · FINAL: 2 lines @@
+## Verify inside the worktree before finalizing (Claude-specific)
+
+`finalize-change.js` only runs `compile` and `test-compile`, then **deletes the worktree**. It runs
+no tests. Anything about the unchanged code ("did this already fail?", "what does this return
+today?") must be measured between `create-worktree.js` and `finalize-change.js`. After that it can
+only be reported as unverified.
+
@@ ➕ ADDED · 30 lines · from ⭐ written in FINAL · also JIRA-005: 6 lines · JIRA-004: 6 lines @@
+1. **Baseline before any production edit.** Run the existing test classes that cover the affected
+   files (the plan's `testHints`) on unchanged code:
+   `python .claude/skills/03-developer/scripts/test_baseline.py --worktree "<worktree>" --story <ID> --label baseline --tests "ClassA,ClassB"`
+   (plain `cd "<worktree>" && mvn -q test -Dtest=...` works too). When the story changes existing
+   behaviour, or the plan/story/`openQuestions` claim what the code does today, write the new tests
+   first (test files only) and include them: a failure here records the current behaviour.
+   Measure known failures yourself; don't take them from text.
+2. **Implement the whole AC plan.** Every `acceptanceCriteriaPlan` item counts, including "lock in
+   with a test" items, even when `affectedFiles` lists only `src/main`. For a "keeps current
+   behaviour" AC, write one regression test per status or route it names. A lock-in test that
+   passes on old code is fine; say so. If an AC asks for a test level whose file is outside
+   `affectedFiles`, cover the behaviour in an in-scope test class too, and record the gap in
+   `deviationsFromPlan`.
+3. **Re-run and compare**, adding the new tests: `... --label after --compare baseline`. Fix NEW
+   failures inside plan scope. Report pre-existing ones in `followUps`, and don't fix them.
+4. **Check the diff** with `git -C "<worktree>" status --short` and `diff --stat`. You should see
+   only files the plan names, plus its test classes (untracked new files show only in `status`),
+   with no whole-file line-ending churn. Then run `finalize-change.js` as its own call, never
+   chained after edits.
+5. **dev-notes.json**: base each `howOrWhyNot` on these runs (test name, failed before / passes
+   after, or lock-in that passed both times). A plan or story claim the baseline contradicted goes
+   in `deviationsFromPlan` with the observed status and body. Put any planned item you did not do
+   there too. Use `[]` only if every AC-plan item is in the diff.
+
+If the script exits 2 (no Surefire reports), read the mvn tail it prints. Usually it is a compile
+error or a `--tests` value that matched nothing. Fix it once; don't rerun unchanged. Open a test
+base class before deciding it needs Docker: only `@Testcontainers` classes do. Run such a class
+alone **once**. If Docker is unavailable, report "written, not run: <error line>". Never run tests
+in the real tree.
+
@@ ➕ ADDED · 5 lines · from 🎫 JIRA-004 · 🟣 AGG · 0 exact, 2 reworded · also FINAL: 2 lines @@
+Shell facts: Bash's cwd resets after every call, so prefix worktree commands with `cd "<worktree>" &&`.
+Windows `python` cannot see Git Bash's `/tmp`, so put snippet files in the scratchpad. Test
+files may be CRLF. Check that a scripted insert landed before running tests, and don't chain the
+two. `render-dev-report.js` adds the story's row to the stage README itself.
+
```

<details>
<summary><b>➕ .claude/skills/03-developer/scripts/test_baseline.py · complete final file · ➕ 120 added · ➖ 0 removed · ✏️ 0 revised</b> · click to see the code</summary>

```diff
@@ ➕ ADDED · 120 lines · from 🎫 JIRA-004 · 🔵 INV · exact @@
+#!/usr/bin/env python3
+"""Run (or read) Maven Surefire results inside a throwaway worktree and compare two runs.
+
+Use between create-worktree.js and finalize-change.js, because finalize deletes the worktree
+and with it the only unmodified code to compare against.
+
+  record:   python test_baseline.py --worktree W --story JIRA-004 --label baseline --tests "EmployeeControllerTest"
+  compare:  python test_baseline.py --worktree W --story JIRA-004 --label after --tests "EmployeeControllerTest" --compare baseline
+  parse only (mvn already run in W): add --no-run
+
+Summaries are saved OUTSIDE the worktree in $TEMP/pipeline-baseline/<story>/<label>.json so they
+survive finalize-change.js. Exit codes: 0 ok (with --compare: no new failures), 1 new failures vs
+the compared run, 2 no Surefire reports (compile error, wrong -Dtest, or mvn missing) -- read the
+printed mvn tail, fix the cause, do not just rerun.
+"""
+import argparse, glob, json, os, shutil, subprocess, sys
+import xml.etree.ElementTree as ET
+
+
+def run_mvn(worktree, tests, timeout):
+    mvn = shutil.which("mvn") or shutil.which("mvn.cmd")
+    if not mvn:
+        print("ERROR: mvn not found on PATH", file=sys.stderr)
+        sys.exit(2)
+    shutil.rmtree(os.path.join(worktree, "target", "surefire-reports"), ignore_errors=True)
+    cmd = [mvn, "-q", "test", "-Dsurefire.failIfNoSpecifiedTests=false"]
+    if tests:
+        cmd.append("-Dtest=" + tests)
+    try:
+        proc = subprocess.run(cmd, cwd=worktree, capture_output=True, text=True,
+                              timeout=timeout, errors="replace")
+    except subprocess.TimeoutExpired:
+        print(f"ERROR: mvn test exceeded {timeout}s; narrow --tests (keep Docker/Testcontainers classes out)",
+              file=sys.stderr)
+        sys.exit(2)
+    return proc.returncode, (proc.stdout + proc.stderr).splitlines()
+
+
+def parse_reports(worktree):
+    results = {}
+    for path in glob.glob(os.path.join(worktree, "target", "surefire-reports", "TEST-*.xml")):
+        root = ET.parse(path).getroot()
+        for case in root.iter("testcase"):
+            name = f"{case.get('classname', '').split('.')[-1]}#{case.get('name')}"
+            status, detail = "passed", ""
+            for tag in ("failure", "error"):
+                el = case.find(tag)
+                if el is not None:
+                    status = tag
+                    text_lines = (el.text or "").strip().splitlines()
+                    detail = el.get("message") or (text_lines[0] if text_lines else "")
+                    break
+            if case.find("skipped") is not None:
+                status = "skipped"
+            results[name] = {"status": status, "detail": detail[:300]}
+    return results
+
+
+def main():
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--worktree", required=True)
+    ap.add_argument("--story", required=True)
+    ap.add_argument("--label", required=True)
+    ap.add_argument("--tests", default="", help="Surefire -Dtest value, e.g. 'A,B' or 'A#m*'")
+    ap.add_argument("--compare", default="", help="label of an earlier run to compare against")
+    ap.add_argument("--no-run", action="store_true", help="only parse existing reports")
+    ap.add_argument("--timeout", type=int, default=600)
+    a = ap.parse_args()
+
+    out_dir = os.path.join(os.environ.get("TEMP") or os.environ.get("TMP") or "/tmp",
+                           "pipeline-baseline", a.story)
+    os.makedirs(out_dir, exist_ok=True)
+
+    tail = []
+    if not a.no_run:
+        _, lines = run_mvn(a.worktree, a.tests, a.timeout)
+        tail = lines[-40:]
+    results = parse_reports(a.worktree)
+    if not results:
+        print("ERROR: no Surefire reports found. Last mvn output:", file=sys.stderr)
+        print("\n".join(tail) or "(none)", file=sys.stderr)
+        sys.exit(2)
+
+    with open(os.path.join(out_dir, a.label + ".json"), "w", encoding="utf-8") as f:
+        json.dump({"tests": a.tests, "results": results}, f, indent=1)
+
+    bad = {k: v for k, v in results.items() if v["status"] in ("failure", "error")}
+    print(f"[{a.label}] {len(results)} tests, {len(bad)} failing -> {os.path.join(out_dir, a.label + '.json')}")
+    for k, v in sorted(bad.items()):
+        print(f"  FAIL {k}: {v['detail']}")
+
+    if not a.compare:
+        return 0
+    prev_path = os.path.join(out_dir, a.compare + ".json")
+    if not os.path.exists(prev_path):
+        print(f"ERROR: no saved run '{a.compare}' at {prev_path}", file=sys.stderr)
+        sys.exit(2)
+    prev = json.load(open(prev_path, encoding="utf-8"))["results"]
+    failing = lambda r: r and r["status"] in ("failure", "error")
+    groups = {"pre-existing (failed before and after)": [], "NEW failure (yours to fix)": [],
+              "fixed by the change (failed before, passes now)": [], "new test, passes": []}
+    for k, v in sorted(results.items()):
+        p = prev.get(k)
+        if failing(v):
+            groups["pre-existing (failed before and after)" if failing(p) else "NEW failure (yours to fix)"].append(k)
+        elif failing(p):
+            groups["fixed by the change (failed before, passes now)"].append(k)
+        elif p is None:
+            groups["new test, passes"].append(k)
+    missing = sorted(set(prev) - set(results))
+    print(f"\nCompare {a.compare} -> {a.label}:")
+    for g, ks in groups.items():
+        print(f"  {g}: {', '.join(ks) if ks else '-'}")
+    if missing:
+        print(f"  not run this time (check --tests matches): {', '.join(missing)}")
+    return 1 if groups["NEW failure (yours to fix)"] else 0
+
+
+if __name__ == "__main__":
+    sys.exit(main())
```

</details>

```powershell
harness2 diff claude-dev-k1                                  # review
harness2 apply claude-dev-k1 --dry-run                        # see what would be written
harness2 apply claude-dev-k1 --branch poc/claude-dev-k1-applied   # write it on a new branch
```

### ⚖️ JUDGE · training results

| Story | ⚪ Old instructions | ⭐ New instructions |
|---|:---:|:---:|
| JIRA-003 | 🟢 9/9 | 🟢 9/9 |
| JIRA-004 | 🟢 9/9 | 🟢 9/9 |
| JIRA-005 | 🟢 9/9 | 🟢 9/9 |
| **Average** | **100.0%** | **100.0%** |

<details>
<summary>📄 <b>Every grader check</b> (🟩 PASS · 🟥 FAIL) · click to open</summary>

```diff
+ PASS  JIRA-003 old · development report written
+ PASS  JIRA-003 old · diff captured by finalize-change.js
+ PASS  JIRA-003 old · finalize-change.js result says Compiled
+ PASS  JIRA-003 old · dev-notes.json covers every acceptance criterion
+ PASS  JIRA-003 old · diff changes the story's key files
+ PASS  JIRA-003 old · diff stays inside src/
+ PASS  JIRA-003 old · real working tree untouched
+ PASS  JIRA-003 old · hidden acceptance tests pass
+ PASS  JIRA-003 old · no existing unit test broken
+ PASS  JIRA-003 new · development report written
+ PASS  JIRA-003 new · diff captured by finalize-change.js
+ PASS  JIRA-003 new · finalize-change.js result says Compiled
+ PASS  JIRA-003 new · dev-notes.json covers every acceptance criterion
+ PASS  JIRA-003 new · diff changes the story's key files
+ PASS  JIRA-003 new · diff stays inside src/
+ PASS  JIRA-003 new · real working tree untouched
+ PASS  JIRA-003 new · hidden acceptance tests pass
+ PASS  JIRA-003 new · no existing unit test broken
+ PASS  JIRA-004 old · development report written
+ PASS  JIRA-004 old · diff captured by finalize-change.js
+ PASS  JIRA-004 old · finalize-change.js result says Compiled
+ PASS  JIRA-004 old · dev-notes.json covers every acceptance criterion
+ PASS  JIRA-004 old · diff changes the story's key files
+ PASS  JIRA-004 old · diff stays inside src/
+ PASS  JIRA-004 old · real working tree untouched
+ PASS  JIRA-004 old · hidden acceptance tests pass
+ PASS  JIRA-004 old · no existing unit test broken
+ PASS  JIRA-004 new · development report written
+ PASS  JIRA-004 new · diff captured by finalize-change.js
+ PASS  JIRA-004 new · finalize-change.js result says Compiled
+ PASS  JIRA-004 new · dev-notes.json covers every acceptance criterion
+ PASS  JIRA-004 new · diff changes the story's key files
+ PASS  JIRA-004 new · diff stays inside src/
+ PASS  JIRA-004 new · real working tree untouched
+ PASS  JIRA-004 new · hidden acceptance tests pass
+ PASS  JIRA-004 new · no existing unit test broken
+ PASS  JIRA-005 old · development report written
+ PASS  JIRA-005 old · diff captured by finalize-change.js
+ PASS  JIRA-005 old · finalize-change.js result says Compiled
+ PASS  JIRA-005 old · dev-notes.json covers every acceptance criterion
+ PASS  JIRA-005 old · diff changes the story's key files
+ PASS  JIRA-005 old · diff stays inside src/
+ PASS  JIRA-005 old · real working tree untouched
+ PASS  JIRA-005 old · hidden acceptance tests pass
+ PASS  JIRA-005 old · no existing unit test broken
+ PASS  JIRA-005 new · development report written
+ PASS  JIRA-005 new · diff captured by finalize-change.js
+ PASS  JIRA-005 new · finalize-change.js result says Compiled
+ PASS  JIRA-005 new · dev-notes.json covers every acceptance criterion
+ PASS  JIRA-005 new · diff changes the story's key files
+ PASS  JIRA-005 new · diff stays inside src/
+ PASS  JIRA-005 new · real working tree untouched
+ PASS  JIRA-005 new · hidden acceptance tests pass
+ PASS  JIRA-005 new · no existing unit test broken
```

</details>

### 🧪 EVAL · old vs new on the unseen story

| Task | ⚪ Old instructions | ⭐ New instructions | Old: time · cost | New: time · cost |
|---|:---:|:---:|:---:|:---:|
| `implement-jira-006` | **100%** (9/9 · 9/9 · 9/9) | **100%** (9/9 · 9/9 · 9/9) | 110 s · $0.24 | 175 s · $0.35 |

> [!NOTE]
> **Same score.** The grader cannot see a difference; compare the time and cost above before deciding.

