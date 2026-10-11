<div align="center">

# Agentic Brownfield Development Harness

**A 3-phase, 8-agent pipeline that takes a JIRA story from a backlog file through a local Docker
deployment and load test to a scored, auditable ship decision, with optional cleared-only PR
publication on explicit request.**

![Agents](https://img.shields.io/badge/Agents-8-1F3864?style=for-the-badge)
![Skills](https://img.shields.io/badge/Skills-18-2E5FD9?style=for-the-badge)
![Pipeline stages](https://img.shields.io/badge/Pipeline_stages-10-6E86E8?style=for-the-badge)
![Zero-dependency skills](https://img.shields.io/badge/Zero--dep_skills-14_of_18-3DA35B?style=for-the-badge)
![PR publication](https://img.shields.io/badge/PR_publish-explicit%20cleared--only-A0399B?style=for-the-badge)

</div>

---

## What this is

Most "AI writes your feature" demos stop at generating a diff. The hard part is everything after:
*does the change actually satisfy the story's acceptance criteria? does it survive edge cases the
plan didn't cover? did it quietly change something else? does it build? does it actually run and
hold up under load? is it safe to ship?*

This harness answers those questions with **eight specialised agents** driving **ten distinct
pipeline stages**, each leaving a written artifact the next stage reads. Agent `01` owns
architecture; `02`–`03` split planning from implementation with a human approval checkpoint between
them; `04`–`07` verify, deploy, gate, and ship. No stage decides more than it should, and exactly one stage
is allowed to say a change is safe to ship.

> **Two ideas do most of the work here.**
> 1. **Facts are collected by scripts; judgement is written by agents.** They live in separate files
>    and are merged into the final report, so every factual claim is traceable and no agent can
>    quietly invent evidence.
> 2. **Normal analysis never edits the real repository.** Changes are made inside throwaway `git
>    worktree` copies that are destroyed immediately after their diff is captured. Only an explicit,
>    cleared-only PR-publish request creates and pushes a branch after revalidating the rendered
>    diff in an isolated worktree.

This harness began as a vulnerability-remediation pipeline (issue register → root cause → blast
radius → fix → verify → ship). It has been repurposed here for **brownfield feature development**:
the input is a JIRA story instead of a reported defect, and the "does this still trigger" security
check became "does every acceptance criterion actually hold in the patched code." The file-driven,
facts-vs-judgement architecture carries over unchanged.

---

## The pipeline at a glance

```mermaid
flowchart LR
  subgraph IN[" INPUT "]
    R["📋 00<br/>JIRA Story Backlog<br/>jira-story-*.md"]
  end

  subgraph A[" PHASE A · UNDERSTAND "]
    direction LR
    A1["01<br/>Architect"]
    A2["02<br/>Story / Impact<br/>Analyst"]
    A1 --> A2
  end

  subgraph B[" PHASE B · BUILD "]
    direction LR
    HC{{"⏸ HUMAN<br/>approves plan"}}
    B2["03<br/>Developer"]
    HC --> B2
  end

  subgraph C[" PHASE C · VERIFY & SHIP "]
    direction LR
    C1["04<br/>Existing App<br/>Test Agent"]
    C2["05<br/>Additional Test<br/>Execution"]
    C4["06<br/>Deploy &<br/>Monitor"]
    C3["07<br/>Audit & PR"]
    C1 --> C2 --> C4 --> C3
  end

  R --> A2
  A2 --> HC
  B2 --> C1
  C3 --> OUT["📦 PR content<br/>+ audit trail"]

  classDef input fill:#5B6B7F,stroke:#3d4a5a,color:#fff,font-weight:bold
  classDef phaseA fill:#1F3864,stroke:#14254a,color:#fff,font-weight:bold
  classDef phaseA2 fill:#2E5FD9,stroke:#1e42a0,color:#fff,font-weight:bold
  classDef phaseB fill:#3DA35B,stroke:#26773f,color:#fff,font-weight:bold
  classDef human fill:#F5C542,stroke:#b8901f,color:#3d2f00,font-weight:bold
  classDef phaseC fill:#16213E,stroke:#0a1020,color:#fff,font-weight:bold
  classDef ship fill:#A0399B,stroke:#732770,color:#fff,font-weight:bold
  classDef out fill:#3DA35B,stroke:#26773f,color:#fff,font-weight:bold

  class R input
  class A1 phaseA
  class A2 phaseA2
  class B2 phaseB
  class HC human
  class C1,C2,C4 phaseC
  class C3 ship
  class OUT out
```

| Phase | Agent(s) | Question it answers |
|:--|:--|:--|
| 🔵 **A · Understand** | 01 – 02 | What does this codebase look like, and *how* should this story land in it? |
| 🟢 **B · Build** | 03 | What is the smallest correct diff that implements the approved plan? |
| 🟣 **C · Verify & Ship** | 04 – 07 | Does the change actually satisfy the story, survive edge cases, build cleanly, run on real infrastructure under load — and is it shippable? |

---

## The 8 agents

Each agent is a markdown persona in [`agents/`](./agents/), numbered in execution order.

### 🔵 Phase A — Understand

| # | Agent | What it does | Writes |
|:--|:--|:--|:--|
| **01** | `01_architect` | Parses all Java source into structured artifacts, writes the semantic layer that gives the graph meaning, loads a Neo4j knowledge graph, and produces the architecture document. **Runs once per application**, then is reused by every later stage. | `01-architecture/` |
| **02** | `02_story-analyst` | Grounds one JIRA story in the real codebase: which files/symbols it touches, one planned change per acceptance criterion, risks, and open questions. Writes a plan at `Status: Proposed` — the human approval checkpoint. | `02-story-analysis/` |

### 🟢 Phase B — Build

| # | Agent | What it does | Writes |
|:--|:--|:--|:--|
| **03** | `03_developer` | The **only agent that writes application code** — and only for a plan a human has marked `Approved`. Edits source inside a throwaway `git worktree`, then a script captures the diff, compiles it, and removes the worktree. Refuses any plan not `Approved`. | `03-development/` |

### 🟣 Phase C — Verify & Ship

| # | Agent | What it does | Writes |
|:--|:--|:--|:--|
| **04** | `04_existing-app-test-agent` | Runs three static, reasoning-based checks against the implemented change: **acceptance-check** (does every acceptance criterion hold in the patched code?), **edge-case review** (does the change survive boundary/error conditions the plan didn't cover?), **behavior guard** (did real behavior change beyond what the plan intended?). | `04-verify/acceptance_*`, `edgecase_*`, `behavior_*` |
| **05** | `05_additional-test-execution` | **Proves whether the JIRA story is 100% complete.** Maps every acceptance criterion to tests, writes functional, security, performance and reliability tests for the changed section, and has **scripts** run them on the old and the new code (red → green), with the full existing suite (baseline-relative), the build and changed-line coverage. Triages first — **no new tests when the developed code is already broken**. Scores JIRA story completion % and an overall %; whenever issues are found it **hands the story back to 03 automatically** (no human approval) with the issues, its suggestions, the 02 plan and the 04 analysis. | `05-test-gate/test-report_*`, `rework_*`, `charts/` |
| **06** | `06_deploy-and-monitor` | **Proves the change runs.** Builds it in a throwaway worktree, deploys it to **local Docker** (app + PostgreSQL on the reused volume), monitors health and logs, smoke- and **load-tests it with k6** (in Docker), removes its own test rows and tears the deployment down. Runtime errors (startup failure, unhealthy, 5xx, error logs, errors under load) go **back to 03 automatically**; latency/throughput over budget with zero errors is only a warning for 07; Docker/environment problems stop for a human. | `06-deploy/deploy-report_*`, `rework_*` |
| **07** | `07_audit-and-pr` | Aggregates every upstream report into one deterministic weighted score against hard gates — **the only agent that may declare a change safe to ship** — then writes PR content and a full chain-of-custody audit trail, **always**, Cleared or Blocked. It creates a PR only when explicitly requested for a Cleared verdict. | `07-ship/verdict_*`, `pr_*`, `audit_*` |

---

## The 18 skills

An **agent** is the persona and the judgement. A **skill** is the toolbox it drives: deterministic
Node scripts, JSON schemas, and templates. Skills live in [`skills/`](./skills/) and are numbered to
match **the agent that runs them**.

```mermaid
flowchart LR
  A0["2 agents<br/>02 · 07"] -->|"both read"| K0["00-jira-story-register"]

  AA["1 agent<br/>01_architect"] -->|"runs 4, in order"| K1["01a-code-cartographer"]
  K1 --> K2["01b-context-weaver"]
  K2 --> K3["01c-graph-forge"]
  K3 --> K4["01d-blueprint-scribe"]

  AV["1 agent<br/>04_existing-app-test-agent"] -->|"runs all three checks"| K6["04-verify"]

  AT["1 agent<br/>05_additional-test-execution"] -->|"plan"| K5A["05a-test-scope-planner"]
  K5A -->|"write tests with"| K5T["05c functional · 05d security<br/>05e performance · 05f reliability"]
  K5T -->|"run"| K5B["05b-test-executor"]
  K5B -->|"score + report"| K5G["05g-coverage-reporter"]

  AD["1 agent<br/>06_deploy-and-monitor"] -->|"deploy · monitor · k6"| K6D["06-deploy-monitor"]

  classDef skill fill:#2E5FD9,stroke:#1e42a0,color:#fff,font-weight:bold
  classDef agent fill:#1F3864,stroke:#14254a,color:#fff,font-weight:bold
  classDef shared fill:#A0399B,stroke:#732770,color:#fff,font-weight:bold
  class K1,K2,K3,K4,K5A,K5T,K5B,K5G,K6D skill
  class K0,K6 shared
  class A0,AA,AV,AT,AD agent
```

| Skill | Run by | Purpose |
|:--|:--|:--|
| `00-jira-story-register` | 02, 07 | Reads markdown story files; owns the story-file contract for both consumers |
| `01a-code-cartographer` | 01 | Parses every `pom.xml` + `.java` file into `artifacts.json` via tree-sitter |
| `01b-context-weaver` | 01 | Selects architecturally significant nodes and validates the descriptions the agent writes |
| `01c-graph-forge` | 01 | Loads artifacts **and** the semantic layer into Neo4j |
| `01d-blueprint-scribe` | 01 | Synthesizes `architecture.md` + `function-reference.md` |
| `02-story-analyst` | 02 | Story/architecture fact collection, plan schema, plan rendering |
| `03-developer` | 03 | Worktree creation, diff capture + compile verification, dev-report rendering |
| `04-verify` | 04 | One agent, three independent checks (acceptance, edge-case, behavior guard) against identical inputs |
| `05a-test-scope-planner` | 05 | Story scope facts (ACs, changed endpoints, 04 gaps) + the **100% planned AC-coverage gate**; shared stage-05 library and review gate |
| `05b-test-executor` | 05 | Baseline / red / green runs in isolated worktrees: old vs new results, baseline-relative regression, build, JaCoCo, dependency drift |
| `05c-functional-tester` | 05 | Reference: every acceptance criterion → executed tests (Spring Boot + H2) |
| `05d-security-tester` | 05 | Reference + static scan: auth, injection, input abuse, error leaks; `rules.json` |
| `05e-performance-tester` | 05 | Reference: SQL counts, paging in SQL, payload and latency with budgets |
| `05f-reliability-tester` | 05 | Reference: 04 gaps as tests, boundaries, API compatibility, integrity, concurrency, DB compatibility |
| `05g-coverage-reporter` | 05 | Scoring (`scoring.json`), proceed/rework decision, charted report, rework request |
| `06-deploy-monitor` | 06 | Worktree build → local Docker (app + PostgreSQL) → health/log monitoring → k6 smoke + load → cleanup + teardown; deterministic classification (`deploy.json`), report, developer hand-off |
| `07a-merge-arbiter` | 07 (Part 1) | Deterministic scoring against externalised weights |
| `07b-scribe` | 07 (Part 2) | Chain-of-custody collection + PR/audit rendering |

> **Skill folders are numbered to match the agent that runs them**, exactly like the Architect's
> `01a`–`01d`. `00-jira-story-register` keeps its own `00` prefix — it's shared infrastructure with
> no single owning agent. This repo has no committed `mvnw` wrapper and is a single Maven module
> (no submodules), so `03-developer`, `05b-test-executor` and `06-deploy-monitor` invoke `mvn`
> directly on PATH at the worktree root rather than resolving a per-module wrapper script.

---

## How the agents connect

**The pipeline is wired through files, not through direct calls.** Each stage writes a document into
`docs/agent_output/`, and the next stage's workload is simply "every file the previous stage wrote."

```mermaid
flowchart TD
  REG[/"📋 00-jira-stories/jira-story-*.md<br/><i>human input · read-only</i>"/]
  SRC[/"☕ Java source<br/>1 Maven module"/]

  ARCH["01_architect"]
  DOCS[/"01-architecture/<br/>architecture.md<br/>function-reference.md"/]
  GRAPH[("🔗 Neo4j<br/>knowledge graph")]

  SA["02_story-analyst"]
  PLAN[/"02-story-analysis/<br/>plan_&lt;id&gt;.md<br/>Status: Proposed"/]
  GATE{{"⏸ HUMAN CHECKPOINT<br/>Status → Approved"}}

  DEV["03_developer"]
  DV[/"03-development/<br/>dev_&lt;id&gt;.md + .diff"/]

  V1["04_existing-app-test-agent"]
  VER[/"04-verify/<br/>acceptance · edgecase · behavior"/]

  QA["05_additional-test-execution"]
  QAD[/"05-test-gate/<br/>test-report_&lt;id&gt;.md<br/>JIRA completion % · overall %"/]
  RW[/"05-test-gate/<br/>rework_&lt;id&gt;.md<br/>developer hand-off (automatic)"/]

  DM["06_deploy-and-monitor"]
  DPR[/"06-deploy/<br/>deploy-report_&lt;id&gt;.md<br/>Deployment · Load Test"/]
  DRW[/"06-deploy/<br/>rework_&lt;id&gt;.md<br/>runtime errors (automatic)"/]

  MA["07_audit-and-pr (arbitrate)"]
  VD[/"07-ship/verdict_&lt;id&gt;.md<br/>Cleared | Blocked"/]
  SC["07_audit-and-pr (write up)"]
  OUT[/"07-ship/<br/>pr_&lt;id&gt;.md + audit_&lt;id&gt;.md"/]

  SRC --> ARCH
  ARCH --> DOCS
  ARCH --> GRAPH
  REG --> SA
  DOCS --> SA
  GRAPH --> SA
  SA --> PLAN
  PLAN --> GATE
  GATE --> DEV
  DEV --> DV
  DV --> V1
  V1 --> VER
  DV --> QA
  QA --> QAD
  VER --> MA
  QAD -->|"proceed"| DM
  QAD -.->|"issues found"| RW
  RW -.->|"Assigned (auto)"| DEV
  DM --> DPR
  DPR -->|"proceed"| MA
  DPR -.->|"runtime errors"| DRW
  DRW -.->|"Assigned (auto)"| DEV
  MA --> VD
  VD --> SC
  SC --> OUT

  classDef data fill:#EEF2FA,stroke:#5B6B7F,color:#16213E
  classDef store fill:#5B6B7F,stroke:#3d4a5a,color:#fff
  classDef pa fill:#1F3864,stroke:#14254a,color:#fff,font-weight:bold
  classDef pa2 fill:#2E5FD9,stroke:#1e42a0,color:#fff,font-weight:bold
  classDef pb fill:#3DA35B,stroke:#26773f,color:#fff,font-weight:bold
  classDef human fill:#F5C542,stroke:#b8901f,color:#3d2f00,font-weight:bold
  classDef pc fill:#16213E,stroke:#0a1020,color:#fff,font-weight:bold
  classDef ship fill:#A0399B,stroke:#732770,color:#fff,font-weight:bold

  class REG,SRC,DOCS,PLAN,DV,VER,QAD,DPR,VD,OUT data
  class GRAPH store
  class ARCH pa
  class SA pa2
  class DEV pb
  class GATE human
  class RW,DRW data
  class V1,QA,DM pc
  class MA,SC ship
```

**Why file-based handoff matters:** every stage is independently re-runnable, independently
auditable, and independently reviewable by a human. If one of the checks inside
`04_existing-app-test-agent` is wrong, you fix that one check and re-run it — nothing else has to
move.

---

## The pattern every stage follows

This is the single most important architectural idea in the harness. **Facts and judgement are
never written by the same thing.**

```mermaid
flowchart LR
  IN[/"Upstream<br/>documents"/]
  COL["1 · COLLECT<br/>script"]
  F[/"&lt;id&gt;.facts.json<br/>measured facts"/]
  AG["2 · AUTHOR<br/>agent"]
  J[/"&lt;id&gt;.verdict.json<br/>schema-validated<br/>judgement"/]
  REN["3 · RENDER<br/>script"]
  OUT[/"docs/NN-stage/report.md<br/>the deliverable"/]

  IN --> COL --> F --> AG --> J --> REN --> OUT
  F --> REN

  classDef script fill:#16213E,stroke:#0a1020,color:#fff,font-weight:bold
  classDef agent fill:#3DA35B,stroke:#26773f,color:#fff,font-weight:bold
  classDef data fill:#EEF2FA,stroke:#5B6B7F,color:#16213E
  class COL,REN script
  class AG agent
  class IN,F,J,OUT data
```

| Step | Who | Can it invent anything? |
|:--|:--|:--|
| **1 · Collect** | Deterministic Node script | ❌ No — it only reads and measures |
| **2 · Author** | The agent | ⚠️ Only within a **JSON schema**, validated before rendering |
| **3 · Render** | Deterministic Node script | ❌ No — it merges 1 and 2 into Markdown |

Because of this split, a reviewer reading any report can tell **which claims are measured and which
are reasoned** — and the agent physically cannot overwrite a measured fact.

The intermediate files live in `.github/.pipeline-context/` (working data, regeneratable at any
time):

| Folder | Contents |
|:--|:--|
| `.pipeline-context/artifacts.json` | The parsed code model |
| `.pipeline-context/context/` | Semantic descriptions (the one folder expensive to reproduce) |
| `.pipeline-context/analysis/` | Story/impact-analysis facts + agent-authored plan JSON |
| `.pipeline-context/development/` | Development results (compile facts) + agent dev-notes |
| `.pipeline-context/verify/` · `merge/` · `scribe/` | Phase C facts, scores and narratives |
| `.pipeline-context/test-exec/<id>/` | Stage-05 scope, test matrix, **the story tests themselves** (`tests/`), execution results, scores, narrative |
| `.pipeline-context/deploy/<id>/` | Stage-06 scope, load plan, run facts, classified result, app log, narrative, hand-off |

---

## Human checkpoints

The pipeline stops and waits for a person **twice** (plus an escalation safety stop) — each deliberately placed where automation
should not be trusted alone.

| # | Where | What the human does | Why here |
|:--|:--|:--|:--|
| 1️⃣ | After **02 · Story / Impact Analyst** | Edits the plan's `Status` from `Proposed` → `Approved` (or `Rejected`) | **No code is written before this.** A human signs off on the *approach* while changing it is still cheap |
| ⚠️ | Only if the automatic **05/06 → 03** rework loop exceeds 3 rounds (shared) | Sets the escalated `rework_<id>.md` `Status` to `Assigned` (one more round) or `Accepted` (continue as is), or revises the plan | Normal rework needs no human: stages 05 and 06 hand issues to 03 automatically. A loop that does not converge usually means the plan is wrong |
| 🧱 | Only if **06 · Deploy & Monitor** reports `ENVIRONMENT_BLOCKED` | Fixes the local environment (start Docker, free the port, stop the stack holding the volume, fix a pre-existing prerequisite) and re-runs 06 | Environment problems are not the code's fault and never go to the developer |
| 2️⃣ | After **07 · Audit & PR, Part 2 (write up)** | Explicitly requests publication for a Cleared verdict | Agent 07 revalidates the rendered diff in an isolated worktree, then creates and pushes a PR branch |

`03_developer` refuses — plainly, without negotiating — any plan not marked `Approved` before it
will implement it.

---

## The ship decision

The **Arbitrate** step of `07_audit-and-pr` is the only place a change is declared safe. Scoring is
**fully deterministic** and the weights live in an editable, auditable
[`scoring.json`](./skills/07a-merge-arbiter/scoring.json) — never in code.

```mermaid
flowchart TD
  S["Upstream reports<br/>04 · 05 · 06"] --> HG{"Hard gates"}
  HG -->|"acceptance-check = NOT_SATISFIED"| BL["🚫 BLOCKED"]
  HG -->|"build = Failed"| BL
  HG -->|"deployment ≠ Passed"| BL
  HG -->|"load test = Failed"| BL
  HG -->|"none"| SC["Weighted score<br/>0 – 100"]
  SC --> TH{"score ≥ priority<br/>threshold?"}
  TH -->|yes| CL["✅ CLEARED"]
  TH -->|no| BL

  classDef gate fill:#F5C542,stroke:#b8901f,color:#3d2f00,font-weight:bold
  classDef bad fill:#C0392B,stroke:#8d2618,color:#fff,font-weight:bold
  classDef good fill:#3DA35B,stroke:#26773f,color:#fff,font-weight:bold
  classDef neutral fill:#16213E,stroke:#0a1020,color:#fff
  class HG,TH gate
  class BL bad
  class CL good
  class S,SC neutral
```

**Weights** &nbsp;·&nbsp; Edge-case review `25` &nbsp;|&nbsp; Behavior `25` &nbsp;|&nbsp; QA `35` &nbsp;|&nbsp; Load test `15` (`5` when passed with latency/throughput warnings)

**Priority-scaled thresholds** (from the story's `Priority` field)

| Priority | Threshold |
|:--|:--|
| 🔴 Critical | 90 |
| 🟠 High | 85 |
| 🟡 Medium | 75 |
| 🟢 Low | 65 |

> **Hard gates cannot be out-scored.** A change whose acceptance criteria still don't hold, that
> fails the build, that does not deploy healthily, or that throws errors under load is Blocked no
> matter how well it scores elsewhere.
>
> `07_audit-and-pr` may only make a computed `Cleared` decision more conservative by overriding it to
> `Blocked`. An override requires an explicit reason citing evidence, and the rendered verdict always
> shows the computed decision and the override side by side.

---

## Status vocabulary

| Stage | Field | Values |
|:--|:--|:--|
| 02 · Plan | `Status` | `Proposed` → `Approved` \| `Rejected` &nbsp;*(human-set)* |
| 03 · Development | `Status` | `Compiled` \| `Compile Failed` \| `Refused` |
| 04 · Acceptance-check | `verdict` | `SATISFIED` \| `NOT_SATISFIED` \| `INCONCLUSIVE` |
| 04 · Edge-case review | `verdict` | `NO_GAPS_FOUND` \| `GAPS_FOUND` \| `INCONCLUSIVE` |
| 04 · Behavior guard | `verdict` | `BEHAVIOR_PRESERVED` \| `BEHAVIOR_CHANGED` \| `INCONCLUSIVE` |
| 05 · Story tests | `JIRA Story Completion` / `Overall Score` | percentages *(script-computed from executed tests)* |
| 05 · Story tests | `Next Step` | `PROCEED_TO_AUDIT` \| `REWORK_RECOMMENDED` |
| 05 · Story tests | `Test Gate` / `Build` | `Passed` \| `Failed` &nbsp;*(Build is baseline-relative: only tests that newly fail count)* |
| 05 · Developer hand-off | `Status` | `Assigned` *(automatic)* → `Closed` *(a later diff passes)*; `Escalated` after 3 rounds → `Assigned` \| `Accepted` *(human)* |
| 06 · Deployment | `Deployment` / `Load Test` | `Passed` \| `Failed` \| `Not Run` / `Passed` \| `Passed with warnings` \| `Failed` \| `Not Run` *(script-classified)* |
| 06 · Deployment | `Next Step` | `PROCEED_TO_AUDIT` \| `REWORK_RECOMMENDED` \| `ENVIRONMENT_BLOCKED` |
| 06 · Developer hand-off | `Status` | same as 05; rounds are shared with 05 |
| 07 · Verdict | `Decision` | `Cleared` \| `Blocked` |

> Stages 04–05 accept `Compile Failed` changes too — a change that doesn't build still has a real
> diff worth rechecking and independently gating. Only `Refused` (no diff captured) is out of scope.
> Stage 06 deploys only changes stage 05 let through.

The canonical transition and ownership rules are in [pipeline-contract.md](./pipeline-contract.md).
Run `node .github/scripts/pipeline-lint.js` after changing an agent, skill, renderer, or active
output index to catch contract drift.

---

## The input: a JIRA story backlog

Stories are plain markdown, one file per ticket — because that is closest to how a JIRA export
already reads.

📋 **[`docs/agent_output/00-jira-stories/`](../docs/agent_output/00-jira-stories/)** — one
`jira-story-<NNN>.md` file per story: title, metadata table, and `Summary` / `Description` /
`Acceptance Criteria` / `Out of Scope` / `Risks` sections.

> **The backlog is owned by whoever files the story.** Add a story by creating a new
> `jira-story-<NNN>.md` file and re-run the agents from `02_story-analyst`. Every agent that
> consumes stories treats the folder as read-only input: nothing in the pipeline writes to a story
> file, including its `Status` field — that is a human's call, same as the `Status` on an
> implementation plan further down the pipeline.

Full file contract: [`docs/agent_output/00-jira-stories/README.md`](../docs/agent_output/00-jira-stories/README.md).

---

## Repository layout

```
.github/
├── README.md                    ← you are here
│
├── agents/                      8 personas, numbered in execution order
│   ├── 00_pipeline-conductor.agent.md
│   ├── 01_architect.agent.md
│   ├── 02_story-analyst.agent.md            plan (⏸ human approval)
│   ├── 03_developer.agent.md                implement, the only agent that writes code
│   ├── 04_existing-app-test-agent.agent.md  acceptance + edge-case + behavior guard
│   ├── 05_additional-test-execution.agent.md  triage + story tests: JIRA completion % + overall % → auto hand-off to 03
│   ├── 06_deploy-and-monitor.agent.md       local Docker deploy + monitoring + k6 load test → auto hand-off to 03
│   └── 07_audit-and-pr.agent.md             arbitrate (Cleared|Blocked) then write up
│
├── skills/                      18 toolboxes, numbered to the agent(s) that run them
│   ├── 00-jira-story-register/  shared by every story-consuming agent
│   ├── 01a-code-cartographer/   ┐
│   ├── 01b-context-weaver/      ├─ the Architect runs all four, in order
│   ├── 01c-graph-forge/         │
│   ├── 01d-blueprint-scribe/    ┘
│   ├── 02-story-analyst/
│   ├── 03-developer/
│   ├── 04-verify/               all three checks run by 04_existing-app-test-agent
│   ├── 05a-test-scope-planner/  ┐
│   ├── 05b-test-executor/       │
│   ├── 05c-functional-tester/   │
│   ├── 05d-security-tester/     ├─ all run by 05_additional-test-execution
│   ├── 05e-performance-tester/  │   (each has a reference.md)
│   ├── 05f-reliability-tester/  │
│   ├── 05g-coverage-reporter/   ┘  + scoring.json
│   ├── 06-deploy-monitor/       deploy.json · docker-compose.deploy.yml · k6/runner.js
│   ├── 07a-merge-arbiter/       + scoring.json
│   └── 07b-scribe/
│
├── pipeline-contract.md         canonical ownership/status/decision rules
└── scripts/pipeline-lint.js     catches contract drift

docs/agent_output/                generated deliverables — committed
├── 00-jira-stories/             jira-story-*.md  ← human input
├── 01-architecture/             architecture.md · function-reference.md
├── 02-story-analysis/           ⏸ human approves here; plan_*.md
├── 03-development/               dev_*.md/.diff
├── 04-verify/                    acceptance · edgecase · behavior
├── 05-test-gate/                 test-report_*.md · rework_*.md (developer hand-off) · charts/
├── 06-deploy/                    deploy-report_*.md · rework_*.md (developer hand-off)
└── 07-ship/                      verdict · pr · audit
```

Each skill folder is self-contained (its own `package.json` and scripts) so it can be lifted into
another repository on its own.

---

## Getting started

**Prerequisites** — Node.js 18+, Maven (`mvn` on PATH — this repo has no committed `mvnw`
wrapper), Docker Desktop (running) for stage 06, and optionally a Neo4j instance (Aura or Docker).
Without Neo4j the pipeline still runs; graph-backed sections are simply omitted.

```powershell
# 1. Install dependencies for the Architect's skills
cd .github/skills/01a-code-cartographer; npm install
cd ../01b-context-weaver;                npm install
cd ../01c-graph-forge;                   npm install
cd ../01d-blueprint-scribe;              npm install

# 2. Point Graph Forge at your own Neo4j instance
cd ../01c-graph-forge
Copy-Item .env.example .env      # then fill in NEO4J_URI / USERNAME / PASSWORD
```

> Skills `00`, `02`, `03`, `04`, `05a`–`05g`, `06`, `07a` and `07b` have **zero dependencies** — nothing
> to install.

**Then drive it from Copilot Chat**, one agent at a time, in numeric order:

```
run the 01_architect agent          → architecture + knowledge graph
run the 02_story-analyst agent      → grounds a JIRA story in the codebase, writes a plan
                                       (approve one by hand ⏸, then re-run to confirm)
run the 03_developer agent          → implements the approved plan as a real, compiled diff
run the 04_existing-app-test-agent agent  → acceptance-check + edge-case review + behavior guard
run the 05_additional-test-execution agent → story tests: is the JIRA story 100% complete? (issues → back to 03 automatically)
run the 06_deploy-and-monitor agent  → local Docker deploy, monitoring, k6 load test (runtime errors → back to 03 automatically)
run the 07_audit-and-pr agent        → arbitrate, then write PR + audit content
```

Or drive the whole thing with `00_pipeline-conductor`: `analyze` to plan every queued story,
`resume` once a plan is `Approved`.

Every skill also has a `list-*.js` script that shows its workload and pipeline state without
changing anything — the fastest way to see where a given story currently stands:

```powershell
cd .github/skills/00-jira-story-register; node scripts/list-register.js
cd ../02-story-analyst;                    node scripts/list-workload.js
cd ../06-deploy-monitor;                   node scripts/list-workload.js
cd ../07a-merge-arbiter;                    node scripts/list-merge-workload.js
```

---

## Design principles

| Principle | How it is enforced |
|:--|:--|
| 🔒 **Never touch the working tree** | Every change is made inside a throwaway `git worktree` created from `HEAD` and destroyed immediately after its diff is captured |
| 📏 **Facts ≠ judgement** | Collected by scripts, authored by agents, merged by renderers — in separate files |
| 🎯 **One job per agent** | No agent both writes code and judges it; no agent both plans a change and implements it |
| ⚖️ **Determinism where it counts** | Test results (old and new code), build, coverage and every score are decided by scripts; agents cannot soften a `FAIL` |
| 📚 **Externalised knowledge** | Scoring weights are editable JSON, not logic buried in code |
| 🧾 **Always leave a record** | The Scribe writes an audit trail for Blocked changes too — a rejection is evidence, not a dead end |
| 🚫 **Read-only inputs** | The story backlog and every upstream report are never written to by a downstream stage |

---

<div align="center">

**Story format →** [`docs/agent_output/00-jira-stories/README.md`](../docs/agent_output/00-jira-stories/README.md)

</div>
