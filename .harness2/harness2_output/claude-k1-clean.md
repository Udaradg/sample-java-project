# 📘 Harness² report: Story Analyst agent (`claude-k1-clean`)

> [!NOTE]
> **Auto-generated** by `.harness2/tools/h2-report.js` from [`.harness2/runs/claude-k1-clean/`](../runs/claude-k1-clean) on 01/12/2026, 10:58:59.
> Do not edit by hand: run harness2 through `node .harness2/tools/h2.js <command>` and this file refreshes itself.

| Run | Agent trained | Status | Progress | Started | Last event |
|---|---|---|---|---|---|
| `claude-k1-clean` | `02-story-analyst` | ✅ finished | 3/3 training stories · final ✅ · eval ✅ | 2026-11-25 17:18:25 | 20:38:21 rollout plan-jira-006 |

**Sections:** [1 · Inputs and outputs](#s1) · [2 · How Harness² works](#s2) · [3 · What changed in this project](#s3)

<a id="s1"></a>

## 1 · 📥 Inputs and 📤 outputs

Harness² trains **our Claude Code Story Analyst agent** (`02-story-analyst`), which reads a JIRA story and writes an implementation plan. It uses our own JIRA stories as practice tasks and gives back better instructions for the agent. The model itself never changes.

```mermaid
flowchart LR
  subgraph IN["📥 INPUTS"]
    direction TB
    A["🤖 Our Claude Code agent<br/><b>02-story-analyst</b><br/>2 instruction files"]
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
| 🤖 **Our Claude Code agent** | `02-story-analyst`: the instructions Harness² may change (25 other skill/agent files are editable too) | `.claude/skills/02-story-analyst/SKILL.md`<br/>`sub_agents/02-story-analyst/AGENT.md` |
| 🎫 **JIRA-003** (train) | Soft-delete employees instead of removing the database row | [`docs/agent_output/00-jira-stories/jira-story-003.md`](../../docs/agent_output/00-jira-stories/jira-story-003.md) |
| 🎫 **JIRA-004** (train) | Return 400 instead of 500 for an invalid high-earners salary threshold | [`docs/agent_output/00-jira-stories/jira-story-004.md`](../../docs/agent_output/00-jira-stories/jira-story-004.md) |
| 🎫 **JIRA-005** (train) | Look up an employee by employee number | [`docs/agent_output/00-jira-stories/jira-story-005.md`](../../docs/agent_output/00-jira-stories/jira-story-005.md) |
| 🎫 **JIRA-006** (test, never seen in training) | Let department search return only active employees | [`docs/agent_output/00-jira-stories/jira-story-006.md`](../../docs/agent_output/00-jira-stories/jira-story-006.md) |
| 📝 **Task** `plan-jira-003` | Plan request: JIRA-003 – Soft-delete employees | [`.harness2/tasks/plan-jira-003/task.md`](../tasks/plan-jira-003/task.md) |
| 📝 **Task** `plan-jira-004` | Plan request: JIRA-004 – High-earners endpoint returns 500 for a bad salary value | [`.harness2/tasks/plan-jira-004/task.md`](../tasks/plan-jira-004/task.md) |
| 📝 **Task** `plan-jira-005` | Plan request: JIRA-005 – Look up an employee by employee number | [`.harness2/tasks/plan-jira-005/task.md`](../tasks/plan-jira-005/task.md) |
| 📝 **Task** `plan-jira-006` | Plan request: JIRA-006 – Department search for active employees only | [`.harness2/tasks/plan-jira-006/task.md`](../tasks/plan-jira-006/task.md) |
| ⚖️ **Grader** | `node check/run.js` in each task's hidden `check/` folder: expected.json, run.js | `.harness2/tasks/<task>/check/` |
| 🧭 **Guidance** | Worker Claude Sonnet 5.5 (effort medium), coach Claude Opus 5.5 (effort high), k = 1 | [`.harness2/steer.md`](../steer.md) · [`.harness2/config.toml`](../config.toml) |

### 📤 Outputs

| Output | Where | Status |
|---|---|---|
| ⭐ New instructions for `02-story-analyst` | [`consolidated/parallel/harness/`](../runs/claude-k1-clean/consolidated/parallel/harness) | ✅ ready (not applied) |
| 🟠 Lessons, one per story | `library/…/story-analysis/harnesses/<task>/EXPERIENCE.md` | 3/3 |
| ⚖️ Judge scores (training) | `adapt/tasks-claude-agg1/judged.json` · `base_judged.json` | ✅ |
| 🧪 Eval (old vs new on JIRA-006) | [`eval/parallel/results.json`](../runs/claude-k1-clean/eval/parallel/results.json) | ✅ |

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
| 2 | `harness2 run --split train --only-domains story-analysis --name claude-k1-clean --dry-run` | Shows the tasks and how many model calls the run will make | 0 |
| 3 | `harness2 run --split train --only-domains story-analysis --name claude-k1-clean` | Training: BASE → INV/DOM → AGG → LESSON per story, then FINAL | ~25 |
| 3 | `harness2 status claude-k1-clean --watch` | Live progress, in a second terminal | 0 |
| 4 | `harness2 judge claude-k1-clean` | Scores the final result of each training story | 0 |
| 4 | `harness2 judge claude-k1-clean --bases` | Scores the base results, for comparison | 0 |
| 5 | `harness2 eval claude-k1-clean --split test --only-tasks plan-jira-006 --repeat 3` | Old vs new instructions on the unseen story, 3 runs each | 6 |
| 6 | `harness2 diff claude-k1-clean` | Shows the final instructions vs the current ones | 0 |
| 7 | `harness2 apply claude-k1-clean --branch poc/claude-k1-clean-applied` | Writes the final instructions into `.claude/` on a new branch | 0 |

> [!TIP]
> Put `node .harness2/tools/h2.js` in front of any of these commands and this report refreshes itself: every 30 seconds during `run`, and once after `judge` and `eval`.

<a id="s3"></a>

## 3 · 🔍 What changed in this project, story by story

For each training story: what the coach added at each step, with the **exact lines** (🟩 green = added, 🟥 red = removed), what the coach said, and what was kept. Then the final instructions and the scores.

### 🎫 JIRA-003 · Soft-delete employees instead of removing the database row · ✅ done

```mermaid
flowchart LR
  B["⚪ <b>BASE</b><br/>old instructions<br/>score 9/9 · 36 s"]
  I["🔵 <b>INV</b> · a habit<br/>✏️ 02-story-analyst/SKILL.md (+20)<br/>➕ check_plan.py (+217)<br/>➕ context_digest.py (+122)"]
  D["🟢 <b>DOM</b> · project knowledge<br/>✏️ 02-story-analyst/SKILL.md (+2)<br/>➕ employee-service-impact-check/SKILL.md (+115)<br/>✏️ 02-story-analyst/AGENT.md (+1 −1)"]
  A["🟣 <b>AGG</b> · MERGE<br/>✅ kept 5 · ✏️ revised 1 · ❌ dropped 1<br/>score 8/9 · 50 s"]
  LE["🟠 <b>LESSON</b><br/>🟢 helped 1 · 🔴 hurt 1<br/>⚪ no effect 6 · 🟡 confounded 3"]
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
| ⚪ **BASE** | old instructions, unchanged | 36 s · $0.19 · 🟢 9/9 |
| 🔵 **INV** | ✏️ `.claude/skills/02-story-analyst/SKILL.md` · +20<br/>➕ `.claude/skills/02-story-analyst/scripts/check_plan.py` · +217<br/>➕ `.claude/skills/02-story-analyst/scripts/context_digest.py` · +122 | 37 s · $0.22 |
| 🟢 **DOM** | ✏️ `.claude/skills/02-story-analyst/SKILL.md` · +2<br/>➕ `.claude/skills/employee-service-impact-check/SKILL.md` · +115<br/>✏️ `sub_agents/02-story-analyst/AGENT.md` · +1 −1 | 65 s · $0.27 |
| 🟣 **AGG** | ✏️ `.claude/skills/02-story-analyst/SKILL.md` · +25<br/>➕ `.claude/skills/02-story-analyst/scripts/check_plan.py` · +217<br/>➕ `.claude/skills/02-story-analyst/scripts/context_digest.py` · +122<br/>➕ `.claude/skills/employee-service-impact-check/SKILL.md` · +120<br/>✏️ `sub_agents/02-story-analyst/AGENT.md` · +1 −1 | 50 s · $0.21 · 🟡 8/9 |
| 🟠 **LESSON** | 🟢 helped 1 · 🔴 hurt 1 · ⚪ no effect 6 · 🟡 confounded 3 | confidence **low-medium** |

#### 🔵 INV · a habit (how the agent works, in any project)

> [!NOTE]
> 🧑‍🏫 **Coach:** What base1 did: I read the one trajectory, `rollouts/base1.md`, and the patch it produced. The run followed the canonical procedure in order: list-workload → collect-analysis → plan.json → render-plan → list-workload. It finished in about 15 tool calls, mapped one entry to each of the 5 acceptance criteria, left the Status at `Proposed`, and did not touch `src/`. I did not change any of that.

✏️ **`.claude/skills/02-story-analyst/SKILL.md`** · 20 lines added

```diff
 Read `.github/skills/02-story-analyst/SKILL.md` before acting. Ground every affected file/symbol in real `artifacts.json` structure, map one planned change per acceptance criterion, and never change a plan's `Status` yourself — that is a human decision.
 
+## Claude notes (additions to the canonical procedure, run from the repo root)
+
+- Run the canonical scripts with Bash: `cd .github/skills/02-story-analyst && node scripts/<name>.js ...`.
+- **The `.facts.md` briefing hides the Architect's semantic layer.** In this workspace its "Related
+  context" section prints only `(unnamed): (no summary)`. The context is not empty: `<id>.facts.json`
+  `relatedContext` held 39 nodes and 10 cross-cutting notes for JIRA-003, with failureModes,
+  invariants and testHints. After step 2, run
+  `python .claude/skills/02-story-analyst/scripts/context_digest.py --story <id> --match <touched symbols,endpoint words>`
+  and use what is relevant in `risks`, `testHints` and `openQuestions`.
+- Open `templates/plan.schema.json` before writing `plan.json`. Don't rely on the example alone.
+- Read each touched source file once, then use Grep for specific lines. Before you write a test
+  hint, list `src/test` to see which test classes exist.
+- After step 5, run `python .claude/skills/02-story-analyst/scripts/check_plan.py --story <id>`. It checks
+  the schema, one entry per AC, that files and symbols exist, the rendered Status, and that nothing
+  under `src/`, `pom.xml`, Docker or story files changed. Fix every ERROR, re-render, and run it once
+  more. A NEW-file WARN is fine only if the plan says the file is new. If a second run still fails,
+  report the failure instead of looping.
+- If `python` is not found, try `py -3`. If neither works, read `relatedContext` in the facts.json with
+  Read (offset/limit) and check the plan by hand against the schema and the AC count.
+
```

<details>
<summary>➕ <b><code>.claude/skills/02-story-analyst/scripts/check_plan.py</code></b> · new file · 217 lines · <i>Mechanical check of a story plan after render-plan.js.</i> · <b>click to see the code</b></summary>

```diff
+#!/usr/bin/env python3
+"""Mechanical check of a story plan after render-plan.js.
+
+Usage (from the repo root):
+  python .claude/skills/02-story-analyst/scripts/check_plan.py --story JIRA-003
+
+Checks:
+  1. <id>.plan.json parses and satisfies templates/plan.schema.json (required keys, types,
+     minItems/minLength, additionalProperties:false - the common subset).
+  2. acceptanceCriteriaPlan has exactly one entry per acceptance criterion in <id>.facts.json,
+     each with a non-empty change.
+  3. affectedFiles exist on disk; a missing file whose parent directory exists is reported as
+     NEW (must be named as new in the plan); a missing parent directory is an ERROR.
+  4. affectedSymbols appear in artifacts.json (or facts relatedArtifacts); unknown ones are WARN.
+  5. docs/agent_output/02-story-analysis/plan_<id>.md exists and its Status is reported.
+  6. git status shows no changes to src/, pom.xml, Docker files or story files.
+Prints one line per finding. Exit 1 if any ERROR, else 0. Exit 2 if inputs are missing.
+"""
+import argparse
+import json
+import os
+import re
+import subprocess
+import sys
+
+TYPE_MAP = {"object": dict, "array": list, "string": str, "boolean": bool,
+            "number": (int, float), "integer": int, "null": type(None)}
+PROTECTED = re.compile(r"^(src/|pom\.xml$|Dockerfile|docker-compose|.*\.dockerignore$|"
+                       r"docs/agent_output/00-jira-stories/)")
+
+errors, warns = [], []
+
+
+def err(msg):
+    errors.append(msg)
+    print("ERROR " + msg)
+
+
+def warn(msg):
+    warns.append(msg)
+    print("WARN  " + msg)
+
+
+def ok(msg):
+    print("OK    " + msg)
+
+
+def find_root(start):
+    cur = os.path.abspath(start)
+    while True:
+        if os.path.isdir(os.path.join(cur, ".github", ".pipeline-context")):
+            return cur
+        parent = os.path.dirname(cur)
+        if parent == cur:
+            return None
+        cur = parent
+
+
+def load_json(path):
+    with open(path, encoding="utf-8-sig") as fh:
+        return json.load(fh)
+
+
+def validate(value, schema, where):
+    if not isinstance(schema, dict):
+        return
+    t = schema.get("type")
+    if t:
+        types = t if isinstance(t, list) else [t]
+        py = []
+        for name in types:
+            mapped = TYPE_MAP.get(name, object)
+            py.extend(mapped if isinstance(mapped, tuple) else (mapped,))
+        py = tuple(py)
+        if not isinstance(value, py) or (isinstance(value, bool) and "boolean" not in types):
+            err("%s: expected %s, got %s" % (where, t, type(value).__name__))
+            return
+    if "enum" in schema and value not in schema["enum"]:
+        err("%s: %r not in %s" % (where, value, schema["enum"]))
+    if isinstance(value, str) and len(value.strip()) < schema.get("minLength", 0):
+        err("%s: shorter than minLength %s" % (where, schema["minLength"]))
+    if isinstance(value, list):
+        if len(value) < schema.get("minItems", 0):
+            err("%s: fewer than minItems %s" % (where, schema["minItems"]))
+        for i, item in enumerate(value):
+            validate(item, schema.get("items"), "%s[%d]" % (where, i))
+    if isinstance(value, dict):
+        props = schema.get("properties", {})
+        for key in schema.get("required", []):
+            if key not in value:
+                err("%s: missing required key '%s'" % (where, key))
+        if schema.get("additionalProperties") is False:
+            for key in value:
+                if key not in props:
+                    err("%s: key '%s' not allowed by schema" % (where, key))
+        for key, sub in props.items():
+            if key in value:
+                validate(value[key], sub, "%s.%s" % (where, key))
+
+
+def main():
+    try:
+        sys.stdout.reconfigure(encoding="utf-8")
+    except Exception:
+        pass
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--story", required=True)
+    ap.add_argument("--root", default=".")
+    args = ap.parse_args()
+    sid = args.story
+
+    root = find_root(args.root)
+    if not root:
+        print("ERROR no .github/.pipeline-context found above %s" % os.path.abspath(args.root))
+        return 2
+    j = lambda *p: os.path.join(root, *p)
+    analysis = j(".github", ".pipeline-context", "analysis")
+    plan_path = os.path.join(analysis, "%s.plan.json" % sid)
+    facts_path = os.path.join(analysis, "%s.facts.json" % sid)
+    schema_path = j(".github", "skills", "02-story-analyst", "templates", "plan.schema.json")
+    artifacts_path = j(".github", ".pipeline-context", "artifacts.json")
+    report_path = j("docs", "agent_output", "02-story-analysis", "plan_%s.md" % sid)
+
+    for p in (plan_path, facts_path):
+        if not os.path.isfile(p):
+            print("ERROR missing %s" % os.path.relpath(p, root))
+            return 2
+    try:
+        plan = load_json(plan_path)
+    except Exception as exc:
+        print("ERROR %s is not valid JSON: %s" % (os.path.relpath(plan_path, root), exc))
+        return 2
+    try:
+        facts = load_json(facts_path)
+    except Exception as exc:
+        print("ERROR %s is not valid JSON: %s" % (os.path.relpath(facts_path, root), exc))
+        return 2
+
+    # 1. schema
+    if os.path.isfile(schema_path):
+        before = len(errors)
+        validate(plan, load_json(schema_path), "plan")
+        if len(errors) == before:
+            ok("plan.json satisfies plan.schema.json (common subset)")
+    else:
+        warn("plan.schema.json not found at %s; schema not checked" % os.path.relpath(schema_path, root))
+
+    # 2. one entry per acceptance criterion
+    acs = facts.get("acceptanceCriteria") or []
+    acp = plan.get("acceptanceCriteriaPlan") or []
+    if len(acp) != len(acs):
+        err("acceptanceCriteriaPlan has %d entries; story has %d acceptance criteria" % (len(acp), len(acs)))
+    else:
+        ok("%d acceptance criteria, %d plan entries" % (len(acs), len(acp)))
+    for i, entry in enumerate(acp):
+        if not isinstance(entry, dict) or not str(entry.get("change", "")).strip():
+            err("acceptanceCriteriaPlan[%d] has no concrete 'change'" % i)
+
+    # 3. files
+    for f in plan.get("affectedFiles") or []:
+        full = j(*str(f).replace("\\", "/").split("/"))
+        if os.path.isfile(full):
+            ok("file exists: %s" % f)
+        elif os.path.isdir(os.path.dirname(full)):
+            warn("NEW file (does not exist yet): %s - the plan text must say it is new" % f)
+        else:
+            err("file and its parent directory do not exist: %s" % f)
+
+    # 4. symbols
+    corpus = ""
+    if os.path.isfile(artifacts_path):
+        with open(artifacts_path, encoding="utf-8-sig") as fh:
+            corpus = fh.read()
+    corpus += json.dumps(facts.get("relatedArtifacts") or [])
+    for s in plan.get("affectedSymbols") or []:
+        s = str(s)
+        parts = [p for p in re.split(r"[.#()]", s) if p]
+        if s in corpus or (parts and all(p in corpus for p in parts)):
+            ok("symbol grounded: %s" % s)
+        else:
+            warn("symbol not found in artifacts.json: %s - must be named as new, or fix it" % s)
+
+    # 5. rendered report
+    if os.path.isfile(report_path):
+        with open(report_path, encoding="utf-8-sig") as fh:
+            m = re.search(r"\*\*Status\*\*\s*\|\s*([A-Za-z]+)", fh.read())
+        status = m.group(1) if m else "?"
+        if status == "Proposed":
+            ok("rendered %s, Status Proposed" % os.path.relpath(report_path, root))
+        else:
+            warn("rendered report Status is %s - fine only if a human set it before this run" % status)
+    else:
+        err("rendered report missing: run render-plan.js --story %s" % sid)
+
+    # 6. protected paths
+    try:
+        out = subprocess.run(["git", "status", "--porcelain"], cwd=root, capture_output=True,
+                             text=True, timeout=30)
+        if out.returncode == 0:
+            bad = [ln[3:].strip().strip('"') for ln in out.stdout.splitlines()
+                   if PROTECTED.match(ln[3:].strip().strip('"').replace("\\", "/"))]
+            if bad:
+                for b in bad:
+                    err("planning must not modify: %s" % b)
+            else:
+                ok("no changes to src/, pom.xml, Docker or story files")
+        else:
+            warn("git status failed; protected paths not checked")
+    except Exception:
+        warn("git not available; protected paths not checked")
+
+    print("\n%d error(s), %d warning(s)" % (len(errors), len(warns)))
+    return 1 if errors else 0
+
+
+if __name__ == "__main__":
+    sys.exit(main())
```

</details>

<details>
<summary>➕ <b><code>.claude/skills/02-story-analyst/scripts/context_digest.py</code></b> · new file · 122 lines · <i>Compact digest of the Architect's semantic context for one story.</i> · <b>click to see the code</b></summary>

```diff
+#!/usr/bin/env python3
+"""Compact digest of the Architect's semantic context for one story.
+
+collect-analysis.js writes .github/.pipeline-context/analysis/<id>.facts.json. Its
+`relatedContext` (nodes with kind/id/summary/failureModes/..., plus cross-cutting notes
+with id/topic/text) is often rendered in the .facts.md briefing as "(unnamed): (no summary)",
+which hides it. This prints it compactly instead.
+
+Usage (from the repo root):
+  python .claude/skills/02-story-analyst/scripts/context_digest.py --story JIRA-003 \
+      --match deleteEmployee,DELETE,active,DataInitializer
+
+Output: one line per context node; full cross-cutting notes; and, for every node whose text
+matches a --match keyword (case-insensitive), its invariants, failureModes, testHints and
+openQuestions. Exit 0 on success, 2 if facts.json is missing or unreadable.
+"""
+import argparse
+import json
+import os
+import sys
+
+DETAIL_FIELDS = ("invariants", "failureModes", "sideEffects", "testHints", "openQuestions")
+
+
+def find_root(start):
+    cur = os.path.abspath(start)
+    while True:
+        if os.path.isdir(os.path.join(cur, ".github", ".pipeline-context")):
+            return cur
+        parent = os.path.dirname(cur)
+        if parent == cur:
+            return None
+        cur = parent
+
+
+def flatten(items):
+    for it in items or []:
+        if isinstance(it, list):
+            yield from flatten(it)
+        elif isinstance(it, dict):
+            yield it
+
+
+def clip(text, n):
+    text = " ".join(str(text or "").split())
+    return text if len(text) <= n else text[: n - 1] + "…"
+
+
+def main():
+    try:
+        sys.stdout.reconfigure(encoding="utf-8")
+    except Exception:
+        pass
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--story", required=True, help="story id, e.g. JIRA-003")
+    ap.add_argument("--match", default="", help="comma-separated keywords selecting nodes to expand")
+    ap.add_argument("--root", default=".", help="repo root (default: search upward from cwd)")
+    args = ap.parse_args()
+
+    root = find_root(args.root)
+    if not root:
+        print("ERROR: no .github/.pipeline-context found above %s" % os.path.abspath(args.root))
+        return 2
+    path = os.path.join(root, ".github", ".pipeline-context", "analysis", "%s.facts.json" % args.story)
+    if not os.path.isfile(path):
+        print("ERROR: %s not found - run collect-analysis.js --story %s first" % (path, args.story))
+        return 2
+    try:
+        with open(path, encoding="utf-8-sig") as fh:
+            facts = json.load(fh)
+    except Exception as exc:
+        print("ERROR: cannot parse %s: %s" % (path, exc))
+        return 2
+
+    entries = list(flatten(facts.get("relatedContext")))
+    nodes = [e for e in entries if "summary" in e or "kind" in e]
+    notes = [e for e in entries if e not in nodes]
+    keys = [k.strip().lower() for k in args.match.split(",") if k.strip()]
+
+    print("# Context digest for %s  (%d nodes, %d cross-cutting notes)" % (args.story, len(nodes), len(notes)))
+    print("source: %s" % os.path.relpath(path, root))
+    if not entries:
+        print("relatedContext is empty - check .github/.pipeline-context/context/descriptions.json directly.")
+        return 0
+
+    print("\n## Nodes")
+    expanded = []
+    for n in nodes:
+        blob = json.dumps(n, ensure_ascii=False).lower()
+        hit = bool(keys) and any(k in blob for k in keys)
+        mark = "*" if hit else "-"
+        print("%s [%s] %s: %s" % (mark, n.get("kind", "?"), n.get("id", "?"), clip(n.get("summary"), 170 if hit else 110)))
+        if hit:
+            expanded.append(n)
+
+    print("\n## Cross-cutting notes")
+    for c in notes:
+        print("- [%s] %s: %s" % (c.get("topic", "?"), c.get("id", "?"), clip(c.get("text"), 600)))
+
+    if keys:
+        print("\n## Matched nodes in detail (--match %s)" % ",".join(keys))
+        if not expanded:
+            print("(no node matched; widen --match)")
+        for n in expanded:
+            print("\n### [%s] %s" % (n.get("kind", "?"), n.get("id", "?")))
+            print(clip(n.get("summary"), 600))
+            for field in DETAIL_FIELDS:
+                vals = n.get(field) or []
+                if vals:
+                    print("%s:" % field)
+                    for v in vals:
+                        print("  - %s" % clip(v, 400))
+            ev = n.get("evidence") or []
+            if ev:
+                print("evidence: %s" % ", ".join(str(e) for e in ev[:6]))
+    else:
+        print("\n(pass --match <symbols,endpoint words> to expand the relevant nodes)")
+    return 0
+
+
+if __name__ == "__main__":
+    sys.exit(main())
```

</details>

#### 🟢 DOM · project knowledge (facts about this codebase)

> [!NOTE]
> 🧑‍🏫 **Coach:** I made two changes: one new on-demand skill, and short links to it from the story-analyst pointer and subagent. `CLAUDE.md` stays empty and nothing was added to always-on text.

✏️ **`.claude/skills/02-story-analyst/SKILL.md`** · 2 lines added

```diff
 Read `.github/skills/02-story-analyst/SKILL.md` before acting. Ground every affected file/symbol in real `artifacts.json` structure, map one planned change per acceptance criterion, and never change a plan's `Status` yourself — that is a human decision.
 
+Before writing `plan.json`, open the `employee-service-impact-check` skill. It holds this codebase's error mapping, its `active`-filter read paths, its test conventions, and the risk checks to run before finishing.
+
```

➕ **`.claude/skills/employee-service-impact-check/SKILL.md`** · new file · 115 lines

```diff
+---
+name: employee-service-impact-check
+description: "Use while writing or reviewing a story plan for the Spring Boot employee service (com.example.migrationdemo): before filling plan.json risks, testHints and openQuestions, or when deciding which HTTP status, test class or sibling story a change affects."
+---
+
+# Employee service: impact check for a story plan
+
+Supplements `.github/skills/02-story-analyst/SKILL.md`. It doesn't replace it. The plan's shape is
+still `templates/plan.schema.json`. This skill only covers what goes into the plan's fields.
+
+## Controlling sources
+
+- The Architect's semantic layer is the source for **failureModes, invariants and testHints** for
+  each endpoint, class and method. It is in `.github/.pipeline-context/context/descriptions.json`.
+  It is also copied into `analysis/<id>.facts.json` under `relatedContext`.
+  **In this workspace the `.facts.md` briefing renders this layer as `(unnamed): (no summary)`.**
+  That doesn't mean the layer is empty. Search the JSON for the node ids you plan to touch, such as
+  `"DELETE /api/v1/employees/{id}"` or `com.example.migrationdemo.service.EmployeeService`. Read only
+  those nodes. Don't read the whole file.
+- The "Related artifacts" list in the briefing is a keyword match. It covers almost every class.
+  Don't treat it as the list of affected files.
+
+## Analytic move: trace each acceptance criterion through the layers
+
+For each AC, follow the request path and record what each layer does today:
+controller → `EmployeeService` → `EmployeeRepository` → `Employee`/`EmployeeMapper` → `GlobalExceptionHandler`.
+Then put the AC in one of two groups:
+- **change**: name the method, the edit, and whether a new file is involved. A new file goes in an
+  existing package and is called new.
+- **already satisfied**: name the existing code that already satisfies it, and add a test hint
+  that locks the behaviour in.
+
+## Workspace facts (verified from Architect context and source in this workspace)
+
+- Layers are `controller/`, `service/`, `repository/`, `entity/`, `dto/`, `mapper/` and
+  `exception/` under `com.example.migrationdemo`. `config/` holds SecurityConfig and JacksonConfig,
+  `init/` holds DataInitializer and `health/` holds DatabaseHealthIndicator. Business rules and
+  transaction boundaries live only in `EmployeeService`. The controller only chooses status codes.
+- **Error mapping is in `GlobalExceptionHandler` and nowhere else:**
+
+  | Exception | Status |
+  |---|---|
+  | `EmployeeNotFoundException` | 404 with `ErrorResponse` |
+  | `DuplicateEmployeeException` | 409 with `ErrorResponse` |
+  | `@Valid` body failure | 400 |
+  | Anything else, including `DataIntegrityViolationException` | 500 with "An unexpected error occurred" |
+
+  Framework errors render a different body shape from `ErrorResponse`. These are a missing
+  `@RequestParam`, a non-numeric path variable or parameter, and malformed JSON.
+- `Employee`: `employeeNumber` and `email` are both DB-unique. `active` is `Boolean`, non-null and
+  defaults to `true`, and the create DTO cannot set it. `PUT` (`updateEmployee`) can set it.
+  `createdAt` isn't updatable. `updatedAt` changes on `@PreUpdate`.
+- The duplicate-email check in both `createEmployee` and `updateEmployee` calls
+  `findByEmployeeNumber(email)`. There is no `findByEmail`. A duplicate **email** therefore returns
+  **500**, not 409. A duplicate `employeeNumber` correctly returns 409.
+- Which read paths filter on `active`:
+
+  | Read path | Filters `active`? |
+  |---|---|
+  | `getAllEmployees` (`findAll`) | No |
+  | `searchByDepartment` (`findByDepartmentIgnoreCase`) | No |
+  | `getEmployeeById` (`findById`) | No |
+  | `findHighEarners` (native PostgreSQL SQL) | Yes, `active = true` |
+  | `findActiveEmployeesByDepartment` | Yes, but no controller route reaches it |
+
+- `DataInitializer` seeds EMP001–EMP005 on every boot where `count() == 0`, in every environment.
+- The schema comes from `ddl-auto=update`. There is no Flyway or Liquibase. An entity change is a
+  schema change at boot that never drops or narrows columns and has no rollback.
+- `SecurityConfig` requires authentication for all of `/api/**` (HTTP Basic `demo`/`demo123`).
+- The `MIGRATION-DEMO` markers in SecurityConfig, JacksonConfig and the two `@Query` methods are
+  planted on purpose. Don't put them in a plan's risks unless the story touches them.
+
+## Tests: where they live and what convinces
+
+- Unit tests: `src/test/java/com/example/migrationdemo/service/EmployeeServiceTest.java` uses Mockito
+  mocks of `EmployeeRepository`. A convincing service test verifies which repository method was
+  called (`save` vs `delete`, `never()`), with what argument, and the entity state.
+- Repository integration tests: `src/test/java/com/example/migrationdemo/integration/EmployeeRepositoryIntegrationTest.java`
+  calls `deleteAll()` in its setup. The Architect context says integration tests use Testcontainers
+  PostgreSQL through `AbstractIntegrationTest`. Confirm that file exists before you name it. Native
+  SQL (`findHighEarners`) must be tested on PostgreSQL, not H2. Row-count assertions must account
+  for the five seeded rows.
+- Controller-level tests: `@WebMvcTest` with a mocked `EmployeeService`, plus `@WithMockUser` or
+  demo/demo123. Without auth every call returns 401. Before you propose one as "existing", check
+  `src/test` for a controller test class. If none exists, call it a new test class.
+- Each test hint names its level (unit, WebMvc or integration) and its target class.
+
+## Decision rules for risks and open questions
+
+- **Status-code claims.** Trace every status code a risk or test hint asserts through the error
+  table above. Don't write "409" for an email conflict.
+- **Changed method.** For each changed method, grep its callers and list each read path whose
+  result changes. Use the `active` table above for this.
+- **Unique columns.** If rows that used to disappear now persist, say which unique column stays
+  reserved and what status a re-create gets. Give `employeeNumber` and `email` separately.
+- **Response shape or status.** Any change to a response shape or status is a breaking-change risk
+  for existing callers, even when the story says callers "do not change".
+- **Tests that must change.** Grep `src/test` for the changed method and the old behaviour.
+  Existing assertions that will now fail go in `risks`. If there are none, say "no existing test
+  covers X".
+- **Sibling stories.** `list-workload.js` prints every story title. If an ambiguity or knock-on
+  effect is the subject of another backlog story, name that story's id in `openQuestions` or
+  `risks`. Don't suggest "a follow-up story". If another plan touches the same file, say which
+  plan and which method.
+- **Ambiguities.** Put anything the story and the semantic layer leave undecided in
+  `openQuestions`, together with the assumption the plan makes for now.
+
+## Before finishing
+
+- [ ] There is one `acceptanceCriteriaPlan` entry per AC, in story order, and each is either a
+  change or an "already satisfied" entry with its evidence.
+- [ ] Every status code in risks or testHints matches the error table.
+- [ ] Every read path affected by the change is listed or explicitly put out of scope.
+- [ ] Each test hint names its level and target test class, new or existing.
+- [ ] Each open question that another backlog story covers names that story.
```

✏️ **`sub_agents/02-story-analyst/AGENT.md`** · 1 line added · 1 removed

```diff
 description: "Reads a JIRA story plus the Architect's artifacts/context and turns it into a grounded implementation plan. Use to plan a story, scope a change, or map a ticket onto the codebase."
 tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, Skill, TodoWrite
+skills: [00-jira-story-register, 02-story-analyst, employee-service-impact-check]
-skills: [00-jira-story-register, 02-story-analyst]
 ---
```

#### 🟣 AGG · MERGE: what the coach kept

```diff
+ ✅ KEPT      inv1 context_digest.py and the pointer note that the .facts.md briefing hides the semantic layer
                 why: in base1 the briefing's "Related context" printed (unnamed): (no summary) twice. The agent went straight to source, never opened GlobalExceptionHandler, and wrote a wrong risk: a duplicate email "fails with a duplicate (409)". In inv1, the single digest call printed 39 nodes and 10 notes, including the duplicate-email-check-uses-wrong-finder note and the Testcontainers / demo-demo123 test hints. inv1's plan then said a duplicate email "surfaces as a 500 from the DB constraint (see JIRA-002)", and its test hints named AbstractIntegrationTest. The defect is 1 of 1 base rollouts, but the mechanism shows directly in the briefing text, and the fix uses the input the canonical spec already lists as input 3.

+ ✅ KEPT      inv1 check_plan.py and the run/fix/report-once instruction
                 why: base1 wrote plan.json from the example without ever opening the schema, and stopped once render-plan succeeded, so nothing was verified. In inv1 the check ran once and printed six OKs (schema, 5/5 ACs, file, symbol, Status Proposed, no protected-path changes), then the run stopped. It cost no extra loop. I confirmed that render-plan's README change is under 02-story-analysis/, so the protected-path regex doesn't flag it.

+ ✅ KEPT      dom1 employee-service-impact-check skill, plus the pointer line and the AGENT.md skills: entry
                 why: in dom1 the agent opened the skill right after the canonical spec, and the plan shows its decision rules at work:

! ✏️ REVISED   dom1 skill: (a) added a short caveat that the workspace facts describe the code before any backlog story is merged, and the source wins when they disagree; (b) pointed it at the digest script instead of a manual JSON grep
                 why: the skill hard-codes "duplicate email returns 500" and an active-filter table. Both stop being true once JIRA-002, JIRA-001 or JIRA-006 lands, and this skill goes into the library that later stories will read. dom1's own plan already hedged this way ("500 until JIRA-002 lands, then 409"). Part (b) keeps the two components from duplicating the same lookup.

+ ✅ KEPT      pointer note to read the story file itself (jira-story-<NNN>.md, digits only), because the briefing drops "Risks / Notes for Implementation"
                 why: base1's facts.md contains only Story, Acceptance Criteria and Out of Scope. Base1 and inv1 never opened the story file (2 of 3 runs), so neither saw the story's own notes: updatedAt must change, and the claim that EmployeeServiceTest verifies delete(...). dom1 did read it. Its first cat jira-story-JIRA-003.md failed and it recovered via ls. It then checked the test claim, found it false, and reported that in risks. Reading this file is the canonical input 1, so the note matches the .github spec.

+ ✅ KEPT      one clause: write plan.json with the Write tool, not a heredoc
                 why: in dom1 a cat > plan.json <<'EOF' failed with "unexpected EOF while looking for matching ''", and the agent fell back to Write. It happened once, but the clause is one line inside an on-demand body.

- ❌ DROPPED   nothing else from either candidate. I added no hooks, subagents or CLAUDE.md text. No run broke an invariant, re-read the same large files or ran out of budget (base1 took about 12 tool calls, inv1 about 10, dom1 about 12), so nothing in the evidence calls for enforcement or always-on prose.

! ⚠️ RISK      the combined harness has the agent read the digest output (about 150 lines when piped through head) and a ~120-line skill body. Each candidate added one of these, and each run still finished in about 10–12 calls with a complete plan. Together they add on-demand context only; neither is always-on.

```

<details>
<summary>📄 <b>Exact merged instructions (agg1)</b>: the text the agent used on its last try · click to open</summary>

✏️ **`.claude/skills/02-story-analyst/SKILL.md`** · 25 lines added

```diff
 Read `.github/skills/02-story-analyst/SKILL.md` before acting. Ground every affected file/symbol in real `artifacts.json` structure, map one planned change per acceptance criterion, and never change a plan's `Status` yourself — that is a human decision.
 
+## Claude notes (additions to the canonical procedure, run from the repo root)
+
+- Run the canonical scripts with Bash: `cd .github/skills/02-story-analyst && node scripts/<name>.js ...`.
+- **The `.facts.md` briefing drops part of the story.** It keeps only Story, Acceptance Criteria and
+  Out of Scope. Read the story file itself (`docs/agent_output/00-jira-stories/jira-story-<NNN>.md`,
+  digits only, e.g. `jira-story-003.md`). Its "Risks / Notes for Implementation" section belongs in
+  `risks`. If you find one of its claims is false (for example a test it names doesn't exist), say so
+  in `risks`.
+- **The briefing also hides the Architect's semantic layer.** In this workspace its "Related
+  context" section prints only `(unnamed): (no summary)`, but `<id>.facts.json` `relatedContext`
+  is not empty. After step 2, run
+  `python .claude/skills/02-story-analyst/scripts/context_digest.py --story <id> --match <touched symbols,endpoint words>`
+  and use what is relevant in `risks`, `testHints` and `openQuestions`.
+- Before writing `plan.json`, open the `employee-service-impact-check` skill. It holds the error
+  mapping, the `active`-filter read paths, the test conventions and the risk checks for this service.
+- Open `templates/plan.schema.json` before writing `plan.json`; don't rely on the example alone.
+  Write `plan.json` with the Write tool, not a shell heredoc, because quotes in the JSON break the heredoc.
+- Read each touched source file once, then use Grep for specific lines. Before you write a test
+  hint, list `src/test` to see which test classes exist.
+- After step 5, run `python .claude/skills/02-story-analyst/scripts/check_plan.py --story <id>`. Fix
+  every ERROR, re-render, and run it once more. A NEW-file WARN is fine only if the plan says the
+  file is new. If the second run still fails, report the failure instead of looping.
+- If `python` is not found, try `py -3`. If neither works, read `relatedContext` in the facts.json
+  with Read (offset/limit) and check the plan by hand against the schema and the AC count.
+
```

<details>
<summary>➕ <b><code>.claude/skills/02-story-analyst/scripts/check_plan.py</code></b> · new file · 217 lines · <i>Mechanical check of a story plan after render-plan.js.</i> · <b>click to see the code</b></summary>

```diff
+#!/usr/bin/env python3
+"""Mechanical check of a story plan after render-plan.js.
+
+Usage (from the repo root):
+  python .claude/skills/02-story-analyst/scripts/check_plan.py --story JIRA-003
+
+Checks:
+  1. <id>.plan.json parses and satisfies templates/plan.schema.json (required keys, types,
+     minItems/minLength, additionalProperties:false - the common subset).
+  2. acceptanceCriteriaPlan has exactly one entry per acceptance criterion in <id>.facts.json,
+     each with a non-empty change.
+  3. affectedFiles exist on disk; a missing file whose parent directory exists is reported as
+     NEW (must be named as new in the plan); a missing parent directory is an ERROR.
+  4. affectedSymbols appear in artifacts.json (or facts relatedArtifacts); unknown ones are WARN.
+  5. docs/agent_output/02-story-analysis/plan_<id>.md exists and its Status is reported.
+  6. git status shows no changes to src/, pom.xml, Docker files or story files.
+Prints one line per finding. Exit 1 if any ERROR, else 0. Exit 2 if inputs are missing.
+"""
+import argparse
+import json
+import os
+import re
+import subprocess
+import sys
+
+TYPE_MAP = {"object": dict, "array": list, "string": str, "boolean": bool,
+            "number": (int, float), "integer": int, "null": type(None)}
+PROTECTED = re.compile(r"^(src/|pom\.xml$|Dockerfile|docker-compose|.*\.dockerignore$|"
+                       r"docs/agent_output/00-jira-stories/)")
+
+errors, warns = [], []
+
+
+def err(msg):
+    errors.append(msg)
+    print("ERROR " + msg)
+
+
+def warn(msg):
+    warns.append(msg)
+    print("WARN  " + msg)
+
+
+def ok(msg):
+    print("OK    " + msg)
+
+
+def find_root(start):
+    cur = os.path.abspath(start)
+    while True:
+        if os.path.isdir(os.path.join(cur, ".github", ".pipeline-context")):
+            return cur
+        parent = os.path.dirname(cur)
+        if parent == cur:
+            return None
+        cur = parent
+
+
+def load_json(path):
+    with open(path, encoding="utf-8-sig") as fh:
+        return json.load(fh)
+
+
+def validate(value, schema, where):
+    if not isinstance(schema, dict):
+        return
+    t = schema.get("type")
+    if t:
+        types = t if isinstance(t, list) else [t]
+        py = []
+        for name in types:
+            mapped = TYPE_MAP.get(name, object)
+            py.extend(mapped if isinstance(mapped, tuple) else (mapped,))
+        py = tuple(py)
+        if not isinstance(value, py) or (isinstance(value, bool) and "boolean" not in types):
+            err("%s: expected %s, got %s" % (where, t, type(value).__name__))
+            return
+    if "enum" in schema and value not in schema["enum"]:
+        err("%s: %r not in %s" % (where, value, schema["enum"]))
+    if isinstance(value, str) and len(value.strip()) < schema.get("minLength", 0):
+        err("%s: shorter than minLength %s" % (where, schema["minLength"]))
+    if isinstance(value, list):
+        if len(value) < schema.get("minItems", 0):
+            err("%s: fewer than minItems %s" % (where, schema["minItems"]))
+        for i, item in enumerate(value):
+            validate(item, schema.get("items"), "%s[%d]" % (where, i))
+    if isinstance(value, dict):
+        props = schema.get("properties", {})
+        for key in schema.get("required", []):
+            if key not in value:
+                err("%s: missing required key '%s'" % (where, key))
+        if schema.get("additionalProperties") is False:
+            for key in value:
+                if key not in props:
+                    err("%s: key '%s' not allowed by schema" % (where, key))
+        for key, sub in props.items():
+            if key in value:
+                validate(value[key], sub, "%s.%s" % (where, key))
+
+
+def main():
+    try:
+        sys.stdout.reconfigure(encoding="utf-8")
+    except Exception:
+        pass
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--story", required=True)
+    ap.add_argument("--root", default=".")
+    args = ap.parse_args()
+    sid = args.story
+
+    root = find_root(args.root)
+    if not root:
+        print("ERROR no .github/.pipeline-context found above %s" % os.path.abspath(args.root))
+        return 2
+    j = lambda *p: os.path.join(root, *p)
+    analysis = j(".github", ".pipeline-context", "analysis")
+    plan_path = os.path.join(analysis, "%s.plan.json" % sid)
+    facts_path = os.path.join(analysis, "%s.facts.json" % sid)
+    schema_path = j(".github", "skills", "02-story-analyst", "templates", "plan.schema.json")
+    artifacts_path = j(".github", ".pipeline-context", "artifacts.json")
+    report_path = j("docs", "agent_output", "02-story-analysis", "plan_%s.md" % sid)
+
+    for p in (plan_path, facts_path):
+        if not os.path.isfile(p):
+            print("ERROR missing %s" % os.path.relpath(p, root))
+            return 2
+    try:
+        plan = load_json(plan_path)
+    except Exception as exc:
+        print("ERROR %s is not valid JSON: %s" % (os.path.relpath(plan_path, root), exc))
+        return 2
+    try:
+        facts = load_json(facts_path)
+    except Exception as exc:
+        print("ERROR %s is not valid JSON: %s" % (os.path.relpath(facts_path, root), exc))
+        return 2
+
+    # 1. schema
+    if os.path.isfile(schema_path):
+        before = len(errors)
+        validate(plan, load_json(schema_path), "plan")
+        if len(errors) == before:
+            ok("plan.json satisfies plan.schema.json (common subset)")
+    else:
+        warn("plan.schema.json not found at %s; schema not checked" % os.path.relpath(schema_path, root))
+
+    # 2. one entry per acceptance criterion
+    acs = facts.get("acceptanceCriteria") or []
+    acp = plan.get("acceptanceCriteriaPlan") or []
+    if len(acp) != len(acs):
+        err("acceptanceCriteriaPlan has %d entries; story has %d acceptance criteria" % (len(acp), len(acs)))
+    else:
+        ok("%d acceptance criteria, %d plan entries" % (len(acs), len(acp)))
+    for i, entry in enumerate(acp):
+        if not isinstance(entry, dict) or not str(entry.get("change", "")).strip():
+            err("acceptanceCriteriaPlan[%d] has no concrete 'change'" % i)
+
+    # 3. files
+    for f in plan.get("affectedFiles") or []:
+        full = j(*str(f).replace("\\", "/").split("/"))
+        if os.path.isfile(full):
+            ok("file exists: %s" % f)
+        elif os.path.isdir(os.path.dirname(full)):
+            warn("NEW file (does not exist yet): %s - the plan text must say it is new" % f)
+        else:
+            err("file and its parent directory do not exist: %s" % f)
+
+    # 4. symbols
+    corpus = ""
+    if os.path.isfile(artifacts_path):
+        with open(artifacts_path, encoding="utf-8-sig") as fh:
+            corpus = fh.read()
+    corpus += json.dumps(facts.get("relatedArtifacts") or [])
+    for s in plan.get("affectedSymbols") or []:
+        s = str(s)
+        parts = [p for p in re.split(r"[.#()]", s) if p]
+        if s in corpus or (parts and all(p in corpus for p in parts)):
+            ok("symbol grounded: %s" % s)
+        else:
+            warn("symbol not found in artifacts.json: %s - must be named as new, or fix it" % s)
+
+    # 5. rendered report
+    if os.path.isfile(report_path):
+        with open(report_path, encoding="utf-8-sig") as fh:
+            m = re.search(r"\*\*Status\*\*\s*\|\s*([A-Za-z]+)", fh.read())
+        status = m.group(1) if m else "?"
+        if status == "Proposed":
+            ok("rendered %s, Status Proposed" % os.path.relpath(report_path, root))
+        else:
+            warn("rendered report Status is %s - fine only if a human set it before this run" % status)
+    else:
+        err("rendered report missing: run render-plan.js --story %s" % sid)
+
+    # 6. protected paths
+    try:
+        out = subprocess.run(["git", "status", "--porcelain"], cwd=root, capture_output=True,
+                             text=True, timeout=30)
+        if out.returncode == 0:
+            bad = [ln[3:].strip().strip('"') for ln in out.stdout.splitlines()
+                   if PROTECTED.match(ln[3:].strip().strip('"').replace("\\", "/"))]
+            if bad:
+                for b in bad:
+                    err("planning must not modify: %s" % b)
+            else:
+                ok("no changes to src/, pom.xml, Docker or story files")
+        else:
+            warn("git status failed; protected paths not checked")
+    except Exception:
+        warn("git not available; protected paths not checked")
+
+    print("\n%d error(s), %d warning(s)" % (len(errors), len(warns)))
+    return 1 if errors else 0
+
+
+if __name__ == "__main__":
+    sys.exit(main())
```

</details>

<details>
<summary>➕ <b><code>.claude/skills/02-story-analyst/scripts/context_digest.py</code></b> · new file · 122 lines · <i>Compact digest of the Architect's semantic context for one story.</i> · <b>click to see the code</b></summary>

```diff
+#!/usr/bin/env python3
+"""Compact digest of the Architect's semantic context for one story.
+
+collect-analysis.js writes .github/.pipeline-context/analysis/<id>.facts.json. Its
+`relatedContext` (nodes with kind/id/summary/failureModes/..., plus cross-cutting notes
+with id/topic/text) is often rendered in the .facts.md briefing as "(unnamed): (no summary)",
+which hides it. This prints it compactly instead.
+
+Usage (from the repo root):
+  python .claude/skills/02-story-analyst/scripts/context_digest.py --story JIRA-003 \
+      --match deleteEmployee,DELETE,active,DataInitializer
+
+Output: one line per context node; full cross-cutting notes; and, for every node whose text
+matches a --match keyword (case-insensitive), its invariants, failureModes, testHints and
+openQuestions. Exit 0 on success, 2 if facts.json is missing or unreadable.
+"""
+import argparse
+import json
+import os
+import sys
+
+DETAIL_FIELDS = ("invariants", "failureModes", "sideEffects", "testHints", "openQuestions")
+
+
+def find_root(start):
+    cur = os.path.abspath(start)
+    while True:
+        if os.path.isdir(os.path.join(cur, ".github", ".pipeline-context")):
+            return cur
+        parent = os.path.dirname(cur)
+        if parent == cur:
+            return None
+        cur = parent
+
+
+def flatten(items):
+    for it in items or []:
+        if isinstance(it, list):
+            yield from flatten(it)
+        elif isinstance(it, dict):
+            yield it
+
+
+def clip(text, n):
+    text = " ".join(str(text or "").split())
+    return text if len(text) <= n else text[: n - 1] + "…"
+
+
+def main():
+    try:
+        sys.stdout.reconfigure(encoding="utf-8")
+    except Exception:
+        pass
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--story", required=True, help="story id, e.g. JIRA-003")
+    ap.add_argument("--match", default="", help="comma-separated keywords selecting nodes to expand")
+    ap.add_argument("--root", default=".", help="repo root (default: search upward from cwd)")
+    args = ap.parse_args()
+
+    root = find_root(args.root)
+    if not root:
+        print("ERROR: no .github/.pipeline-context found above %s" % os.path.abspath(args.root))
+        return 2
+    path = os.path.join(root, ".github", ".pipeline-context", "analysis", "%s.facts.json" % args.story)
+    if not os.path.isfile(path):
+        print("ERROR: %s not found - run collect-analysis.js --story %s first" % (path, args.story))
+        return 2
+    try:
+        with open(path, encoding="utf-8-sig") as fh:
+            facts = json.load(fh)
+    except Exception as exc:
+        print("ERROR: cannot parse %s: %s" % (path, exc))
+        return 2
+
+    entries = list(flatten(facts.get("relatedContext")))
+    nodes = [e for e in entries if "summary" in e or "kind" in e]
+    notes = [e for e in entries if e not in nodes]
+    keys = [k.strip().lower() for k in args.match.split(",") if k.strip()]
+
+    print("# Context digest for %s  (%d nodes, %d cross-cutting notes)" % (args.story, len(nodes), len(notes)))
+    print("source: %s" % os.path.relpath(path, root))
+    if not entries:
+        print("relatedContext is empty - check .github/.pipeline-context/context/descriptions.json directly.")
+        return 0
+
+    print("\n## Nodes")
+    expanded = []
+    for n in nodes:
+        blob = json.dumps(n, ensure_ascii=False).lower()
+        hit = bool(keys) and any(k in blob for k in keys)
+        mark = "*" if hit else "-"
+        print("%s [%s] %s: %s" % (mark, n.get("kind", "?"), n.get("id", "?"), clip(n.get("summary"), 170 if hit else 110)))
+        if hit:
+            expanded.append(n)
+
+    print("\n## Cross-cutting notes")
+    for c in notes:
+        print("- [%s] %s: %s" % (c.get("topic", "?"), c.get("id", "?"), clip(c.get("text"), 600)))
+
+    if keys:
+        print("\n## Matched nodes in detail (--match %s)" % ",".join(keys))
+        if not expanded:
+            print("(no node matched; widen --match)")
+        for n in expanded:
+            print("\n### [%s] %s" % (n.get("kind", "?"), n.get("id", "?")))
+            print(clip(n.get("summary"), 600))
+            for field in DETAIL_FIELDS:
+                vals = n.get(field) or []
+                if vals:
+                    print("%s:" % field)
+                    for v in vals:
+                        print("  - %s" % clip(v, 400))
+            ev = n.get("evidence") or []
+            if ev:
+                print("evidence: %s" % ", ".join(str(e) for e in ev[:6]))
+    else:
+        print("\n(pass --match <symbols,endpoint words> to expand the relevant nodes)")
+    return 0
+
+
+if __name__ == "__main__":
+    sys.exit(main())
```

</details>

➕ **`.claude/skills/employee-service-impact-check/SKILL.md`** · new file · 120 lines

```diff
+---
+name: employee-service-impact-check
+description: "Use while writing or reviewing a story plan for the Spring Boot employee service (com.example.migrationdemo): before filling plan.json risks, testHints and openQuestions, or when deciding which HTTP status, test class or sibling story a change affects."
+---
+
+# Employee service: impact check for a story plan
+
+Supplements `.github/skills/02-story-analyst/SKILL.md`. It doesn't replace it. The plan's shape is
+still `templates/plan.schema.json`. This skill only covers what goes into the plan's fields.
+
+## Controlling sources
+
+- The Architect's semantic layer is the source for **failureModes, invariants and testHints** for
+  each endpoint, class and method. It is in `.github/.pipeline-context/context/descriptions.json`.
+  It is also copied into `analysis/<id>.facts.json` under `relatedContext`.
+  **In this workspace the `.facts.md` briefing renders this layer as `(unnamed): (no summary)`.**
+  That doesn't mean the layer is empty. Run `.claude/skills/02-story-analyst/scripts/context_digest.py`
+  with `--match` set to the node ids you plan to touch, such as `deleteEmployee` or `DELETE`. If you
+  can't run it, grep the JSON for those ids and read only those nodes. Don't read the whole file.
+- The "Related artifacts" list in the briefing is a keyword match. It covers almost every class.
+  Don't treat it as the list of affected files.
+
+## Analytic move: trace each acceptance criterion through the layers
+
+For each AC, follow the request path and record what each layer does today:
+controller → `EmployeeService` → `EmployeeRepository` → `Employee`/`EmployeeMapper` → `GlobalExceptionHandler`.
+Then put the AC in one of two groups:
+- **change**: name the method, the edit, and whether a new file is involved. A new file goes in an
+  existing package and is called new.
+- **already satisfied**: name the existing code that already satisfies it, and add a test hint
+  that locks the behaviour in.
+
+## Workspace facts (verified from Architect context and source in this workspace)
+
+These describe the code as it was before any backlog story was implemented. Once a story is merged,
+some of them stop being true. For example, after JIRA-002 a duplicate email returns 409, and
+JIRA-001 and JIRA-006 add `active` filters. Before you state any of these facts in a plan, check them
+against the current source. Where the two disagree, the source is right.
+
+- Layers are `controller/`, `service/`, `repository/`, `entity/`, `dto/`, `mapper/` and
+  `exception/` under `com.example.migrationdemo`. `config/` holds SecurityConfig and JacksonConfig,
+  `init/` holds DataInitializer and `health/` holds DatabaseHealthIndicator. Business rules and
+  transaction boundaries live only in `EmployeeService`. The controller only chooses status codes.
+- **Error mapping is in `GlobalExceptionHandler` and nowhere else:**
+
+  | Exception | Status |
+  |---|---|
+  | `EmployeeNotFoundException` | 404 with `ErrorResponse` |
+  | `DuplicateEmployeeException` | 409 with `ErrorResponse` |
+  | `@Valid` body failure | 400 |
+  | Anything else, including `DataIntegrityViolationException` | 500 with "An unexpected error occurred" |
+
+  Framework errors render a different body shape from `ErrorResponse`. These are a missing
+  `@RequestParam`, a non-numeric path variable or parameter, and malformed JSON.
+- `Employee`: `employeeNumber` and `email` are both DB-unique. `active` is `Boolean`, non-null and
+  defaults to `true`, and the create DTO cannot set it. `PUT` (`updateEmployee`) can set it.
+  `createdAt` isn't updatable. `updatedAt` changes on `@PreUpdate`.
+- The duplicate-email check in both `createEmployee` and `updateEmployee` calls
+  `findByEmployeeNumber(email)`. There is no `findByEmail`. A duplicate **email** therefore returns
+  **500**, not 409. A duplicate `employeeNumber` correctly returns 409.
+- Which read paths filter on `active`:
+
+  | Read path | Filters `active`? |
+  |---|---|
+  | `getAllEmployees` (`findAll`) | No |
+  | `searchByDepartment` (`findByDepartmentIgnoreCase`) | No |
+  | `getEmployeeById` (`findById`) | No |
+  | `findHighEarners` (native PostgreSQL SQL) | Yes, `active = true` |
+  | `findActiveEmployeesByDepartment` | Yes, but no controller route reaches it |
+
+- `DataInitializer` seeds EMP001–EMP005 on every boot where `count() == 0`, in every environment.
+- The schema comes from `ddl-auto=update`. There is no Flyway or Liquibase. An entity change is a
+  schema change at boot that never drops or narrows columns and has no rollback.
+- `SecurityConfig` requires authentication for all of `/api/**` (HTTP Basic `demo`/`demo123`).
+- The `MIGRATION-DEMO` markers in SecurityConfig, JacksonConfig and the two `@Query` methods are
+  planted on purpose. Don't put them in a plan's risks unless the story touches them.
+
+## Tests: where they live and what convinces
+
+- Unit tests: `src/test/java/com/example/migrationdemo/service/EmployeeServiceTest.java` uses Mockito
+  mocks of `EmployeeRepository`. A convincing service test verifies which repository method was
+  called (`save` vs `delete`, `never()`), with what argument, and the entity state.
+- Repository integration tests: `src/test/java/com/example/migrationdemo/integration/EmployeeRepositoryIntegrationTest.java`
+  calls `deleteAll()` in its setup. The Architect context says integration tests use Testcontainers
+  PostgreSQL through `AbstractIntegrationTest`. Confirm that file exists before you name it. Native
+  SQL (`findHighEarners`) must be tested on PostgreSQL, not H2. Row-count assertions must account
+  for the five seeded rows.
+- Controller-level tests: `@WebMvcTest` with a mocked `EmployeeService`, plus `@WithMockUser` or
+  demo/demo123. Without auth every call returns 401. Before you propose one as "existing", check
+  `src/test` for a controller test class. If none exists, call it a new test class.
+- Each test hint names its level (unit, WebMvc or integration) and its target class.
+
+## Decision rules for risks and open questions
+
+- **Status-code claims.** Trace every status code a risk or test hint asserts through the error
+  table above. Don't write "409" for an email conflict.
+- **Changed method.** For each changed method, grep its callers and list each read path whose
+  result changes. Use the `active` table above for this.
+- **Unique columns.** If rows that used to disappear now persist, say which unique column stays
+  reserved and what status a re-create gets. Give `employeeNumber` and `email` separately.
+- **Response shape or status.** Any change to a response shape or status is a breaking-change risk
+  for existing callers, even when the story says callers "do not change".
+- **Tests that must change.** Grep `src/test` for the changed method and the old behaviour.
+  Existing assertions that will now fail go in `risks`. If there are none, say "no existing test
+  covers X".
+- **Sibling stories.** `list-workload.js` prints every story title. If an ambiguity or knock-on
+  effect is the subject of another backlog story, name that story's id in `openQuestions` or
+  `risks`. Don't suggest "a follow-up story". If another plan touches the same file, say which
+  plan and which method.
+- **Ambiguities.** Put anything the story and the semantic layer leave undecided in
+  `openQuestions`, together with the assumption the plan makes for now.
+
+## Before finishing
+
+- [ ] There is one `acceptanceCriteriaPlan` entry per AC, in story order, and each is either a
+  change or an "already satisfied" entry with its evidence.
+- [ ] Every status code in risks or testHints matches the error table.
+- [ ] Every read path affected by the change is listed or explicitly put out of scope.
+- [ ] Each test hint names its level and target test class, new or existing.
+- [ ] Each open question that another backlog story covers names that story.
```

✏️ **`sub_agents/02-story-analyst/AGENT.md`** · 1 line added · 1 removed

```diff
 description: "Reads a JIRA story plus the Architect's artifacts/context and turns it into a grounded implementation plan. Use to plan a story, scope a change, or map a ticket onto the codebase."
 tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, Skill, TodoWrite
+skills: [00-jira-story-register, 02-story-analyst, employee-service-impact-check]
-skills: [00-jira-story-register, 02-story-analyst]
 ---
```

</details>

#### 🟠 LESSON · how each change was rated

```diff
! 🟡 confounded  .claude/skills/02-story-analyst/scripts/context_digest.py (plus the pointer note in .claude/skills/02-story-analyst/SKILL.md telling the agent to run it after collect-analysis)
  ⚪ no effect   .claude/skills/02-story-analyst/scripts/check_plan.py (plus the pointer note: run after render, fix every ERROR, re-run once, report rather than loop)
  ⚪ no effect   .claude/skills/02-story-analyst/SKILL.md, note "open templates/plan.schema.json before writing plan.json"
! 🟡 confounded  .claude/skills/02-story-analyst/SKILL.md, note "read each source file once, then Grep; list src/test before writing test hints"
  ⚪ no effect   .claude/skills/02-story-analyst/SKILL.md, fallback note "if python is missing try py -3, else read facts.json by hand"
! 🟡 confounded  .claude/skills/02-story-analyst/SKILL.md, note "read the story file itself (jira-story-<NNN>.md, digits only); its Risks/Notes belong in risks; say so if a claim is false"
  ⚪ no effect   .claude/skills/02-story-analyst/SKILL.md, clause "write plan.json with the Write tool, not a heredoc"
+ 🟢 helped      .claude/skills/employee-service-impact-check/SKILL.md (new skill, plus one pointer line in .claude/skills/02-story-analyst/SKILL.md telling the agent to open it before writing plan.json)
  ⚪ no effect   .claude/skills/employee-service-impact-check/SKILL.md, revision (a): a caveat that workspace facts describe the code before any backlog story is merged, and that the source wins when the two disagree
- 🔴 hurt        .claude/skills/employee-service-impact-check/SKILL.md, revision (b): the semantic-layer lookup now says to run context_digest.py with --match "such as deleteEmployee or DELETE", instead of grepping the JSON for specific node ids
  ⚪ no effect   sub_agents/02-story-analyst/AGENT.md (adds employee-service-impact-check to skills:)
```

> [!TIP]
> 🟠 **Note for the next story** (confidence low-medium): In the skill or agent pointer that tells the agent to run such a helper (here `.claude/skills/02-story-analyst/SKILL.md` for `context_digest.py`), write the command so its output fits inline: cap it (for example `| head -150`, or a `--max-lines` flag in the script) and run it as its own Bash call, not chained with other noisy commands. Also say what to do if a "saved to file" notice appears anyway: Read that file in slices, do not re-run. If a second component (such as a domain skill) points at the same helper, have it reuse the first result rather than start a new call. To check: across a run, every output of the helper the agent relied on appears in full in the trajectory, not just a preview.

### 🎫 JIRA-004 · Return 400 instead of 500 for an invalid high-earners salary threshold · ✅ done

```mermaid
flowchart LR
  B["⚪ <b>BASE</b><br/>old instructions<br/>score 9/9 · 44 s"]
  I["🔵 <b>INV</b> · a habit<br/>✏️ 02-story-analyst/SKILL.md (+16)<br/>➕ context_digest.py (+146)"]
  D["🟢 <b>DOM</b> · project knowledge<br/>✏️ 02-story-analyst/SKILL.md (+2)<br/>➕ employee-service-impact-check/SKILL.md (+198)"]
  A["🟣 <b>AGG</b> · MERGE<br/>✅ kept 5 · ✏️ revised 2 · ❌ dropped 1<br/>score 8/9 · 56 s"]
  LE["🟠 <b>LESSON</b><br/>🟢 helped 3 · 🔴 hurt 1<br/>⚪ no effect 1 · 🟡 confounded 2"]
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
| ⚪ **BASE** | old instructions, unchanged | 44 s · $0.21 · 🟢 9/9 |
| 🔵 **INV** | ✏️ `.claude/skills/02-story-analyst/SKILL.md` · +16<br/>➕ `.claude/skills/02-story-analyst/scripts/context_digest.py` · +146 | 45 s · $0.22 |
| 🟢 **DOM** | ✏️ `.claude/skills/02-story-analyst/SKILL.md` · +2<br/>➕ `.claude/skills/employee-service-impact-check/SKILL.md` · +198 | 82 s · $0.31 |
| 🟣 **AGG** | ✏️ `.claude/skills/02-story-analyst/SKILL.md` · +18<br/>➕ `.claude/skills/02-story-analyst/scripts/context_digest.py` · +146<br/>➕ `.claude/skills/employee-service-impact-check/SKILL.md` · +202 | 56 s · $0.26 · 🟡 8/9 |
| 🟠 **LESSON** | 🟢 helped 3 · 🔴 hurt 1 · ⚪ no effect 1 · 🟡 confounded 2 | confidence **medium** |

#### 🔵 INV · a habit (how the agent works, in any project)

> [!NOTE]
> 🧑‍🏫 **Coach:** I reviewed the one rollout (base1), its deliverable patch, the current harness and the library entry plan-jira-003. I changed one component: the `02-story-analyst` Claude skill gained a short notes section and one helper script that ships with it. Nothing else changed, and CLAUDE.md is still empty.

✏️ **`.claude/skills/02-story-analyst/SKILL.md`** · 16 lines added

```diff
 Read `.github/skills/02-story-analyst/SKILL.md` before acting. Ground every affected file/symbol in real `artifacts.json` structure, map one planned change per acceptance criterion, and never change a plan's `Status` yourself — that is a human decision.
 
+## Claude notes (how to run the canonical procedure here; run from the repo root)
+
+- **Read the story file, not only the briefing.** `.facts.md` keeps just Story, Acceptance Criteria
+  and Out of Scope. Open `docs/agent_output/00-jira-stories/jira-story-<NNN>.md` (digits only, e.g.
+  `jira-story-004.md`) once, and carry its risk/notes sections into `risks`.
+- **The briefing hides the Architect's semantic layer.** In this workspace its "Related context"
+  section prints only `(unnamed): (no summary)`, while `<id>.facts.json` `relatedContext` holds ~39
+  nodes and 10 cross-cutting notes (failure modes, invariants, test hints). After step 2, run it as
+  its own Bash call, not chained with other commands:
+  `python .claude/skills/02-story-analyst/scripts/context_digest.py --story <id> --match <endpoint path word,touched methods/classes>`
+  Output is capped at ~14 KB. If it says TRUNCATED, narrow `--match`; if the tool still reports
+  "output saved to file", Read that file in slices. Do not re-run it unchanged.
+- Before turning a doubt about the story's claimed current behaviour into an open question, check
+  the matched nodes: if one describes that behaviour, cite its id in `risks`, and keep the
+  `openQuestions` entry only for what the node itself marks as unverified.
+
```

<details>
<summary>➕ <b><code>.claude/skills/02-story-analyst/scripts/context_digest.py</code></b> · new file · 146 lines · <i>Compact digest of the Architect's semantic context for one story.</i> · <b>click to see the code</b></summary>

```diff
+#!/usr/bin/env python3
+"""Compact digest of the Architect's semantic context for one story.
+
+collect-analysis.js writes .github/.pipeline-context/analysis/<id>.facts.json. Its
+`relatedContext` (nodes with kind/id/summary/failureModes/..., plus cross-cutting notes
+with id/topic/text) is rendered in the .facts.md briefing as "(unnamed): (no summary)",
+which hides it. This prints it compactly instead, within a fixed size budget so the
+output stays inline in the tool result.
+
+Usage (from the repo root):
+  python .claude/skills/02-story-analyst/scripts/context_digest.py --story JIRA-004 \
+      --match high-earners,getHighEarners,GlobalExceptionHandler
+
+Output: one line per context node; every cross-cutting note; and, for each node whose
+id or summary contains a --match keyword (case-insensitive), its invariants,
+failureModes, testHints and openQuestions. Output stops at --max-chars (default 14000)
+with a "TRUNCATED" line naming what to narrow. Exit 0 on success, 2 if facts.json is
+missing or unreadable.
+"""
+import argparse
+import json
+import os
+import sys
+
+DETAIL_FIELDS = ("invariants", "failureModes", "sideEffects", "testHints", "openQuestions")
+
+
+class Budget:
+    def __init__(self, limit):
+        self.limit, self.used, self.full = limit, 0, False
+
+    def out(self, line=""):
+        if self.full:
+            return False
+        if self.used + len(line) + 1 > self.limit:
+            self.full = True
+            print("... TRUNCATED at %d chars: pass fewer/narrower --match keywords "
+                  "(or --max-chars N) instead of re-running unchanged." % self.limit)
+            return False
+        print(line)
+        self.used += len(line) + 1
+        return True
+
+
+def find_root(start):
+    cur = os.path.abspath(start)
+    while True:
+        if os.path.isdir(os.path.join(cur, ".github", ".pipeline-context")):
+            return cur
+        parent = os.path.dirname(cur)
+        if parent == cur:
+            return None
+        cur = parent
+
+
+def flatten(items):
+    for it in items or []:
+        if isinstance(it, list):
+            yield from flatten(it)
+        elif isinstance(it, dict):
+            yield it
+
+
+def clip(text, n):
+    text = " ".join(str(text or "").split())
+    return text if len(text) <= n else text[: n - 1] + "…"
+
+
+def main():
+    try:
+        sys.stdout.reconfigure(encoding="utf-8")
+    except Exception:
+        pass
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--story", required=True, help="story id, e.g. JIRA-004")
+    ap.add_argument("--match", default="", help="comma-separated keywords selecting nodes to expand")
+    ap.add_argument("--max-chars", type=int, default=14000, help="output budget (default 14000)")
+    ap.add_argument("--root", default=".", help="repo root (default: search upward from cwd)")
+    args = ap.parse_args()
+
+    root = find_root(args.root)
+    if not root:
+        print("ERROR: no .github/.pipeline-context found above %s" % os.path.abspath(args.root))
+        return 2
+    path = os.path.join(root, ".github", ".pipeline-context", "analysis", "%s.facts.json" % args.story)
+    if not os.path.isfile(path):
+        print("ERROR: %s not found - run collect-analysis.js --story %s first" % (path, args.story))
+        return 2
+    try:
+        with open(path, encoding="utf-8-sig") as fh:
+            facts = json.load(fh)
+    except Exception as exc:
+        print("ERROR: cannot parse %s: %s" % (path, exc))
+        return 2
+
+    entries = list(flatten(facts.get("relatedContext")))
+    nodes = [e for e in entries if "summary" in e or "kind" in e]
+    notes = [e for e in entries if e not in nodes]
+    keys = [k.strip().lower() for k in args.match.split(",") if k.strip()]
+    b = Budget(args.max_chars)
+
+    b.out("# Context digest for %s  (%d nodes, %d cross-cutting notes)" % (args.story, len(nodes), len(notes)))
+    b.out("source: %s" % os.path.relpath(path, root))
+    if not entries:
+        b.out("relatedContext is empty - check .github/.pipeline-context/context/descriptions.json directly.")
+        return 0
+
+    expanded = []
+    for n in nodes:
+        head = ("%s %s" % (n.get("id", ""), n.get("summary", ""))).lower()
+        if keys and any(k in head for k in keys):
+            expanded.append(n)
+
+    # Matched detail first: it is what the plan needs, so it must survive the budget.
+    if keys:
+        b.out("\n## Matched nodes in detail (--match %s)" % ",".join(keys))
+        if not expanded:
+            b.out("(no node id/summary matched; widen --match)")
+        for n in expanded:
+            b.out("\n### [%s] %s" % (n.get("kind", "?"), n.get("id", "?")))
+            b.out(clip(n.get("summary"), 500))
+            for field in DETAIL_FIELDS:
+                vals = n.get(field) or []
+                if vals:
+                    b.out("%s:" % field)
+                    for v in vals:
+                        b.out("  - %s" % clip(v, 350))
+            ev = n.get("evidence") or []
+            if ev:
+                b.out("evidence: %s" % ", ".join(str(e) for e in ev[:6]))
+
+    b.out("\n## Cross-cutting notes")
+    for c in notes:
+        b.out("- [%s] %s: %s" % (c.get("topic", "?"), c.get("id", "?"), clip(c.get("text"), 450)))
+
+    b.out("\n## Other nodes")
+    for n in nodes:
+        if n not in expanded:
+            b.out("- [%s] %s: %s" % (n.get("kind", "?"), n.get("id", "?"), clip(n.get("summary"), 100)))
+    if not keys:
+        b.out("\n(pass --match <symbols,endpoint words> to expand the relevant nodes)")
+    return 0
+
+
+if __name__ == "__main__":
+    sys.exit(main())
```

</details>

#### 🟢 DOM · project knowledge (facts about this codebase)

> [!NOTE]
> 🧑‍🏫 **Coach:** I made two changes. I added a new on-demand skill, `.claude/skills/employee-service-impact-check/SKILL.md`, adapted from the plan-jira-003 library harness. I also added a short pointer to it in `.claude/skills/02-story-analyst/SKILL.md`. Nothing goes into always-on text (CLAUDE.md is still empty), and I didn't copy any scripts across. The skill names no script; it only names where the Architect's semantic layer lives and which node ids to look up.

✏️ **`.claude/skills/02-story-analyst/SKILL.md`** · 2 lines added

```diff
 Read `.github/skills/02-story-analyst/SKILL.md` before acting. Ground every affected file/symbol in real `artifacts.json` structure, map one planned change per acceptance criterion, and never change a plan's `Status` yourself — that is a human decision.
 
+Before writing `plan.json` for the employee service, open the `employee-service-impact-check` skill. It has this workspace's error-mapping table, handler conventions, test classes and the risk checks for the plan's fields. The `.facts.md` briefing hides the Architect's semantic layer and the story file's extra sections.
+
```

➕ **`.claude/skills/employee-service-impact-check/SKILL.md`** · new file · 198 lines

```diff
+---
+name: employee-service-impact-check
+description: "Use while writing or reviewing a story plan for the Spring Boot employee service (com.example.migrationdemo): before filling plan.json approach, risks, testHints and openQuestions, and whenever a story changes an HTTP status, an error body, request-parameter validation or GlobalExceptionHandler."
+---
+
+# Employee service: impact check for a story plan
+
+This skill adds to `.github/skills/02-story-analyst/SKILL.md`. It does not replace it. The plan's
+shape is still `templates/plan.schema.json`. This skill only covers what goes into the plan's fields.
+
+## Controlling sources
+
+- **The story file.** `docs/agent_output/00-jira-stories/jira-story-<NNN>.md` is the story author's
+  full text. The `.facts.md` briefing keeps only Story, Acceptance Criteria and Out of Scope.
+  Any risk or note section in the story file goes into `risks`. A claim about current behaviour,
+  in the story or the file, is a hypothesis: check it against the source and the semantic layer.
+- **The Architect's semantic layer** (`failureModes`, `invariants`, `testHints` for each node). It
+  lives in `.github/.pipeline-context/context/descriptions.json` and is copied into
+  `analysis/<id>.facts.json` under `relatedContext`. **In this workspace the `.facts.md` briefing
+  shows this layer as `(unnamed): (no summary)`, but the layer is not empty.** Look up only the
+  nodes you touch, by id. Ids look like `GET /api/v1/employees/high-earners`,
+  `com.example.migrationdemo.controller.EmployeeController#getHighEarners(BigDecimal)` and
+  `com.example.migrationdemo.exception.GlobalExceptionHandler`. Notes have ids like
+  `error-body-shape-is-not-uniform`.
+- The briefing's "Related artifacts" list comes from a keyword match. It lists almost every class
+  (117 matches for JIRA-004), so it is not the list of affected files.
+
+## Analytic move: trace each acceptance criterion through the layers
+
+For each AC, follow the request through each layer and record what that layer does today:
+Spring MVC binding/conversion → controller → `EmployeeService` → `EmployeeRepository` →
+`Employee`/`EmployeeMapper` → `GlobalExceptionHandler`, plus its inherited `ResponseEntityExceptionHandler`.
+Then classify the AC as one of two kinds:
+- **change**: name the method, the edit, and whether it creates a new file. A new file goes in an
+  existing package and the plan says it is new.
+- **already satisfied**: name the existing code that already does it, plus a test hint that locks
+  the behaviour in.
+
+The approach names **one** mechanism for each AC. If you considered alternatives, put them in
+`openQuestions` with the reason you chose the one you did. Don't leave "X or Y" in the approach.
+
+## Workspace facts (verified from the Architect context and source in this workspace)
+
+These facts describe the code before any backlog story is implemented. A merged story can make
+some of them stale (JIRA-002 makes a duplicate email return 409; JIRA-001 and JIRA-006 add `active`
+filters). Check a fact against the current source before you state it in a plan. Where the two
+disagree, the source is right.
+
+- Layers live under `com.example.migrationdemo`: `controller/`, `service/`, `repository/`, `entity/`,
+  `dto/`, `mapper/` and `exception/`. `config/` holds SecurityConfig and JacksonConfig, `init/` holds
+  DataInitializer and `health/` holds DatabaseHealthIndicator. Business rules and transactions live
+  only in `EmployeeService`. The controller only chooses status codes.
+- **Error mapping.** `GlobalExceptionHandler` is the only `@RestControllerAdvice`. It
+  `extends ResponseEntityExceptionHandler`.
+
+  | Raised | Handled by | Status / body |
+  |---|---|---|
+  | `EmployeeNotFoundException` | `@ExceptionHandler` handleEmployeeNotFound | 404 `ErrorResponse` |
+  | `DuplicateEmployeeException` | `@ExceptionHandler` handleDuplicateEmployee | 409 `ErrorResponse` |
+  | `MethodArgumentNotValidException` (`@Valid` body) | **overridden hook** handleMethodArgumentNotValid | 400 `ErrorResponse` "Validation failed: field: msg, ..." |
+  | `TypeMismatchException` / `MethodArgumentTypeMismatchException` (for example `?salary=abc`, `/employees/abc`) | inherited `ResponseEntityExceptionHandler` | 400, Spring's ProblemDetail body, **not** `ErrorResponse` |
+  | `MissingServletRequestParameterException`, malformed JSON, wrong method | inherited | 4xx with ProblemDetail body |
+  | anything else, including `DataIntegrityViolationException` and `ConstraintViolationException` | `@ExceptionHandler(Exception.class)` handleGenericException | 500 `ErrorResponse` "An unexpected error occurred" |
+
+  The semantic layer records the inherited-handler rows in the `ResponseEntityExceptionHandler`,
+  `GET /api/v1/employees/{id}` and `getHighEarners(BigDecimal)` nodes and in the note
+  `error-body-shape-is-not-uniform`. They were reasoned from Spring's most-specific-match rule
+  and not checked at runtime (confidence medium). **If a story says one of these cases returns
+  500 today, that claim conflicts with the evidence.** Record it in `risks`, ask for a
+  reproduction in `openQuestions`, and write a plan that delivers the AC either way.
+- Code conventions inside `GlobalExceptionHandler`:
+  - Domain exceptions get an `@ExceptionHandler(X.class)` method that takes `HttpServletRequest`.
+  - Framework exceptions that the parent class already handles are customised by **overriding the
+    protected hook**, as `handleMethodArgumentNotValid` does. The override builds an
+    `ErrorResponse`, unwraps `ServletWebRequest` to fill `path` (lines 55-57), and returns through
+    `handleExceptionInternal`.
+  - Both domain exceptions extend `RuntimeException` directly. There is no shared base class, so
+    a new domain exception needs its own handler or it falls through to 500.
+  - New exception classes go in `exception/` and are named for the domain, like
+    `EmployeeNotFoundException`. Don't reuse a JDK or Spring class name, such as
+    `java.security.InvalidParameterException`.
+- **Type-converted request inputs in `EmployeeController`:** the `{id}` path variable (`Long`) on
+  GET, PUT and DELETE `/{id}`, and `salary` (`BigDecimal`, required) on `/high-earners`.
+  `department` on `/search` is a `String` and is never converted. A change to type-mismatch
+  handling in `GlobalExceptionHandler` therefore reaches all four routes.
+- `Employee`: `employeeNumber` and `email` are both unique in the DB. `active` is a non-null Boolean
+  that defaults to true. The create DTO can't set `active`; PUT (`updateEmployee`) can. `createdAt`
+  isn't updatable, and `updatedAt` is set on `@PreUpdate`. `salary` has precision 10, scale 2.
+- The duplicate-email check in both `createEmployee` and `updateEmployee` calls
+  `findByEmployeeNumber(email)`, and there is no `findByEmail`. So a duplicate **email** returns
+  **500**. Only a duplicate `employeeNumber` returns 409 (note `duplicate-email-check-uses-wrong-finder`).
+- Which read paths filter on `active`:
+
+  | Read path | Filters on `active`? |
+  |---|---|
+  | `getAllEmployees` (`findAll`) | No |
+  | `searchByDepartment` (`findByDepartmentIgnoreCase`) | No |
+  | `getEmployeeById` (`findById`) | No |
+  | `findHighEarners` (native PostgreSQL SQL, `salary > :salary`, `order by salary desc`) | Yes, `active = true` |
+  | `findActiveEmployeesByDepartment` | Yes, but no controller route reaches it |
+
+- `DataInitializer` seeds EMP001–EMP005 on every boot where `count() == 0`, in every environment.
+- The schema comes from `ddl-auto=update`, with no Flyway or Liquibase. An entity change is
+  therefore a schema change at boot that never drops or narrows a column and can't be rolled back.
+- `SecurityConfig` requires authentication for everything under `/api/**`. The demo user is
+  `demo`/`demo123` over HTTP Basic.
+- The `MIGRATION-DEMO` markers in SecurityConfig, JacksonConfig and the two `@Query` methods were
+  planted on purpose. Leave them out of a plan's risks unless the story touches them.
+
+## Stories that change a status code, an error body or parameter validation
+
+- **Name the exception.** For each failing input in the ACs, name the exception Spring raises and
+  the handler that renders it today (see the table above). Then name the handler that will render
+  it after the change. A mechanism without a named exception and handler isn't a plan.
+- **Range and format rules on a `@RequestParam`.** Each candidate mechanism raises a different
+  exception:
+  - An explicit check in the controller that throws a new domain exception needs a new
+    `@ExceptionHandler`.
+  - A constraint annotation such as `@PositiveOrZero` or `@DecimalMin("0")` uses Spring 6.1+
+    built-in method validation (Boot 3.5.0 here) and raises `HandlerMethodValidationException`.
+    The parent class renders that as a ProblemDetail, so it needs a `handleHandlerMethodValidationException`
+    override to produce an `ErrorResponse`.
+  - A class-level `@Validated` raises `ConstraintViolationException`. **No handler here maps it,
+    so it would become a 500.**
+
+  The plan picks one of these and states which exception and which handler it relies on.
+- **Overrides versus new handlers.** For an exception type the parent class already lists
+  (`TypeMismatchException`, `MissingServletRequestParameterException`, `HandlerMethodValidationException`),
+  override the hook. Don't add a second `@ExceptionHandler` for that type, because an ambiguous
+  mapping fails at startup.
+- **Message content.** If an AC says "name the parameter", the parameter name comes from
+  `MethodArgumentTypeMismatchException.getName()` or from the violated parameter. Say which one.
+- **Reach of a global handler.** Anything added to `GlobalExceptionHandler` applies to every
+  endpoint. List each other route whose status **or body** changes. For a type-mismatch change, that
+  is `/{id}=abc` on GET, PUT and DELETE, whose status stays 400 while the body changes from
+  ProblemDetail to `ErrorResponse`. Compare that list with the story's "other endpoints keep their
+  behaviour" AC and its Out of Scope. Then either scope the change to the story's parameter
+  (delegate to `super` for any other parameter) or put the global option in `risks` and
+  `openQuestions`.
+- **Adjacent framework errors the story doesn't mention.** A missing required parameter, for
+  example, keeps its ProblemDetail body. List each one in `openQuestions` with the plan's assumption
+  ("unchanged"). Don't silently widen the change to cover it.
+- **"404/409/500 unchanged" ACs.** 409 holds only for a duplicate `employeeNumber`. A duplicate
+  email is 500 until JIRA-002 lands, so the test hint for this AC uses `employeeNumber`.
+
+## Tests: where they live and what convinces
+
+Test classes in this workspace (`src/test/java/com/example/migrationdemo/`): `AbstractIntegrationTest`,
+`controller/EmployeeControllerTest`, `integration/EmployeeRepositoryIntegrationTest`,
+`mapper/EmployeeMapperTest`, `service/EmployeeServiceTest`.
+
+- **Status code, error body and parameter binding:** use the existing
+  `controller/EmployeeControllerTest`. It is `@WebMvcTest(EmployeeController.class)` with
+  `@Import(SecurityConfig.class)`, a `@MockBean EmployeeService`, and `@WithMockUser` or
+  `httpBasic("demo","demo123")`. `@WebMvcTest` loads `@RestControllerAdvice`, so
+  `GlobalExceptionHandler` runs. A convincing test asserts the status and the `ErrorResponse` fields
+  (`$.status`, `$.error`, `$.message` containing the parameter name, `$.path`). For a rejected input,
+  also verify the service was **never** called. For a boundary value that is accepted (for example
+  `0`), verify the service was called with the parsed value.
+- **Query results, filtering and ordering** (for example "behaves exactly as today" for
+  high-earners): a WebMvc test mocks the service, so it can't prove these. The existing
+  `EmployeeRepositoryIntegrationTest` pins `findHighEarners(90000.00)` → 1 row ("John") at lines
+  156-159, on Testcontainers PostgreSQL through `AbstractIntegrationTest`. Native SQL must be tested
+  on PostgreSQL, not H2. Any row-count assertion must allow for the five seeded rows.
+- **Business rules:** `service/EmployeeServiceTest` with Mockito mocks of `EmployeeRepository`.
+  Verify which repository method was called, with what argument, and `never()` where relevant.
+- Each test hint names its level (unit, WebMvc or integration), its target class (new or existing),
+  and the exact request and expected status.
+
+## Decision rules for risks and open questions
+
+- **Story claims.** Where the story's description of current behaviour disagrees with the
+  source or the semantic layer, add a risk that cites the node id or the file and line.
+- **Status-code claims.** Trace every status code that a risk or test hint asserts through the
+  error table.
+- **Changed method or handler.** Grep for callers, and for a handler, list the routes it reaches.
+  Every read path or route whose result changes is listed in the plan or explicitly put out of scope.
+- **Response shape or status.** Any change to a response body or status is a breaking-change risk
+  for existing callers. That includes error bodies, even when the status stays the same.
+- **Tests that must change.** Grep `src/test` for the changed method and the old behaviour (for
+  example `abc`, `isBadRequest`, `ProblemDetail`). Each existing assertion that will fail goes in
+  `risks`. If nothing matches, say "no existing test covers X".
+- **Sibling stories.** `list-workload.js` prints every story title. If an ambiguity or knock-on
+  effect is the subject of another backlog story, name that story's id. Don't write "a follow-up
+  story".
+- **Ambiguities.** Anything that both the story and the semantic layer leave undecided goes in
+  `openQuestions`, along with the assumption the plan makes for now.
+
+## Before finishing
+
+- [ ] There is one `acceptanceCriteriaPlan` entry per AC, in story order, each marked as a change
+  (one mechanism) or as already satisfied (with evidence).
+- [ ] For each failing input, the plan names the exception it raises and the handler before and after.
+- [ ] Every status code in `risks` and `testHints` matches the error table.
+- [ ] Each route or read path the change reaches is listed or explicitly out of scope.
+- [ ] Each test hint names its level and target class, and query behaviour is pinned by an
+  integration test, not WebMvc.
+- [ ] Every story claim that contradicts the evidence is in `risks`, citing its source.
```

#### 🟣 AGG · MERGE: what the coach kept

```diff
+ ✅ KEPT      inv1: the context_digest.py helper, shipped at .claude/skills/02-story-analyst/scripts/context_digest.py and capped at 14 KB, plus its note in the 02-story-analyst skill
                 why: In base1 the briefing showed the semantic layer only as (unnamed): (no summary) (base1.md:149-150; 1/1 base rollouts), so base1 hedged "I expect Spring Boot 3.5.0 already answers … 400" with no source. The briefing does this every time in this workspace, so it isn't sampling noise; the library task saw the same thing. In inv1, a single call to the script (inv1.md:345) came back inline, about 14 KB, with the matched nodes first. The plan then cited the ResponseEntityExceptionHandler and high-earners nodes in its risks and openQuestions. The library's lesson about large outputs (an uncapped digest was saved to a file and never read) is met by the cap and the "own Bash call / Read in slices / don't re-run" wording.

+ ✅ KEPT      inv1: note to read jira-story-<NNN>.md
                 why: base1 never opened the story file (1/1 base rollouts). inv1 read it at inv1.md:125, and its plan answers the story's "Risks / Notes" item about a missing salary. dom1, prompted by its own skill, also read it (dom1.md:311).

+ ✅ KEPT      inv1: note to check the matched nodes before turning a doubt into an open question
                 why: base1's top open question asked something the context already answered. inv1's version cites the node and only asks about what the node itself marks "reasoned, not verified at runtime".

+ ✅ KEPT      dom1: the new on-demand skill employee-service-impact-check, plus a one-line pointer merged into the same notes block
                 why: dom1 opened it right away (dom1.md:17). Compared with base1 and inv1, dom1's plan:

! ✏️ REVISED   dom1 skill, the "Controlling sources" paragraph on the semantic layer
                 why: It now says to reuse the digest output if the agent already ran it, and to fall back to a capped lookup by node id otherwise. Without this, the merged harness would point at two routes to the same data. The library recorded a domain-skill wording that prompted an uncapped second digest run (verdict "hurt").

! ✏️ REVISED   dom1 skill, the "Overrides versus new handlers" rule
                 why: In dom1's plan the agent stretched this rule into a wrong risk: "Do not add @ExceptionHandler(MethodArgumentTypeMismatchException.class) … a second mapping fails at startup as ambiguous". Only a second handler for the same type the parent lists (TypeMismatchException) is ambiguous. A handler for a subclass the parent doesn't list is legal and wins by closest match, which is the mechanism inv1's plan correctly used. The rule now says this precisely and still recommends the override, to match the existing handleMethodArgumentNotValid convention.

- ❌ DROPPED   a rule to write plan.json with the Write tool instead of a heredoc
                 why: Only dom1 hit a heredoc failure (dom1.md:633-635), and it recovered with Write on the next call; base1's heredoc worked. That's 1 of 3 runs here, and the library verdict on the same rule was "no observed effect".

+ ✅ KEPT      CLAUDE.md stays empty and sub_agents/02-story-analyst is untouched
                 why: No rollout spawned the subagent (all three started with Skill: 02-story-analyst), and no rule here applies to every run, so there's nothing that justifies always-on text.

```

<details>
<summary>📄 <b>Exact merged instructions (agg1)</b>: the text the agent used on its last try · click to open</summary>

✏️ **`.claude/skills/02-story-analyst/SKILL.md`** · 18 lines added

```diff
 Read `.github/skills/02-story-analyst/SKILL.md` before acting. Ground every affected file/symbol in real `artifacts.json` structure, map one planned change per acceptance criterion, and never change a plan's `Status` yourself — that is a human decision.
 
+## Claude notes (how to run the canonical procedure here; run from the repo root)
+
+- **Read the story file, not only the briefing.** `.facts.md` keeps just Story, Acceptance Criteria
+  and Out of Scope. Open `docs/agent_output/00-jira-stories/jira-story-<NNN>.md` (digits only, e.g.
+  `jira-story-004.md`) once, and carry its risk/notes sections into `risks`.
+- **The briefing hides the Architect's semantic layer.** In this workspace its "Related context"
+  section prints only `(unnamed): (no summary)`, while `<id>.facts.json` `relatedContext` holds ~39
+  nodes and 10 cross-cutting notes (failure modes, invariants, test hints). After step 2, run it as
+  its own Bash call, not chained with other commands:
+  `python .claude/skills/02-story-analyst/scripts/context_digest.py --story <id> --match <endpoint path word,touched methods/classes>`
+  Output is capped at ~14 KB. If it says TRUNCATED, narrow `--match`; if the tool still reports
+  "output saved to file", Read that file in slices. Do not re-run it unchanged.
+- Before turning a doubt about the story's claimed current behaviour into an open question, check
+  the matched nodes: if one describes that behaviour, cite its id in `risks`, and keep the
+  `openQuestions` entry only for what the node itself marks as unverified.
+- Before writing `plan.json` for the employee service, open the `employee-service-impact-check`
+  skill: error-mapping table, handler conventions, test classes and risk checks for the plan's fields.
+
```

<details>
<summary>➕ <b><code>.claude/skills/02-story-analyst/scripts/context_digest.py</code></b> · new file · 146 lines · <i>Compact digest of the Architect's semantic context for one story.</i> · <b>click to see the code</b></summary>

```diff
+#!/usr/bin/env python3
+"""Compact digest of the Architect's semantic context for one story.
+
+collect-analysis.js writes .github/.pipeline-context/analysis/<id>.facts.json. Its
+`relatedContext` (nodes with kind/id/summary/failureModes/..., plus cross-cutting notes
+with id/topic/text) is rendered in the .facts.md briefing as "(unnamed): (no summary)",
+which hides it. This prints it compactly instead, within a fixed size budget so the
+output stays inline in the tool result.
+
+Usage (from the repo root):
+  python .claude/skills/02-story-analyst/scripts/context_digest.py --story JIRA-004 \
+      --match high-earners,getHighEarners,GlobalExceptionHandler
+
+Output: one line per context node; every cross-cutting note; and, for each node whose
+id or summary contains a --match keyword (case-insensitive), its invariants,
+failureModes, testHints and openQuestions. Output stops at --max-chars (default 14000)
+with a "TRUNCATED" line naming what to narrow. Exit 0 on success, 2 if facts.json is
+missing or unreadable.
+"""
+import argparse
+import json
+import os
+import sys
+
+DETAIL_FIELDS = ("invariants", "failureModes", "sideEffects", "testHints", "openQuestions")
+
+
+class Budget:
+    def __init__(self, limit):
+        self.limit, self.used, self.full = limit, 0, False
+
+    def out(self, line=""):
+        if self.full:
+            return False
+        if self.used + len(line) + 1 > self.limit:
+            self.full = True
+            print("... TRUNCATED at %d chars: pass fewer/narrower --match keywords "
+                  "(or --max-chars N) instead of re-running unchanged." % self.limit)
+            return False
+        print(line)
+        self.used += len(line) + 1
+        return True
+
+
+def find_root(start):
+    cur = os.path.abspath(start)
+    while True:
+        if os.path.isdir(os.path.join(cur, ".github", ".pipeline-context")):
+            return cur
+        parent = os.path.dirname(cur)
+        if parent == cur:
+            return None
+        cur = parent
+
+
+def flatten(items):
+    for it in items or []:
+        if isinstance(it, list):
+            yield from flatten(it)
+        elif isinstance(it, dict):
+            yield it
+
+
+def clip(text, n):
+    text = " ".join(str(text or "").split())
+    return text if len(text) <= n else text[: n - 1] + "…"
+
+
+def main():
+    try:
+        sys.stdout.reconfigure(encoding="utf-8")
+    except Exception:
+        pass
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--story", required=True, help="story id, e.g. JIRA-004")
+    ap.add_argument("--match", default="", help="comma-separated keywords selecting nodes to expand")
+    ap.add_argument("--max-chars", type=int, default=14000, help="output budget (default 14000)")
+    ap.add_argument("--root", default=".", help="repo root (default: search upward from cwd)")
+    args = ap.parse_args()
+
+    root = find_root(args.root)
+    if not root:
+        print("ERROR: no .github/.pipeline-context found above %s" % os.path.abspath(args.root))
+        return 2
+    path = os.path.join(root, ".github", ".pipeline-context", "analysis", "%s.facts.json" % args.story)
+    if not os.path.isfile(path):
+        print("ERROR: %s not found - run collect-analysis.js --story %s first" % (path, args.story))
+        return 2
+    try:
+        with open(path, encoding="utf-8-sig") as fh:
+            facts = json.load(fh)
+    except Exception as exc:
+        print("ERROR: cannot parse %s: %s" % (path, exc))
+        return 2
+
+    entries = list(flatten(facts.get("relatedContext")))
+    nodes = [e for e in entries if "summary" in e or "kind" in e]
+    notes = [e for e in entries if e not in nodes]
+    keys = [k.strip().lower() for k in args.match.split(",") if k.strip()]
+    b = Budget(args.max_chars)
+
+    b.out("# Context digest for %s  (%d nodes, %d cross-cutting notes)" % (args.story, len(nodes), len(notes)))
+    b.out("source: %s" % os.path.relpath(path, root))
+    if not entries:
+        b.out("relatedContext is empty - check .github/.pipeline-context/context/descriptions.json directly.")
+        return 0
+
+    expanded = []
+    for n in nodes:
+        head = ("%s %s" % (n.get("id", ""), n.get("summary", ""))).lower()
+        if keys and any(k in head for k in keys):
+            expanded.append(n)
+
+    # Matched detail first: it is what the plan needs, so it must survive the budget.
+    if keys:
+        b.out("\n## Matched nodes in detail (--match %s)" % ",".join(keys))
+        if not expanded:
+            b.out("(no node id/summary matched; widen --match)")
+        for n in expanded:
+            b.out("\n### [%s] %s" % (n.get("kind", "?"), n.get("id", "?")))
+            b.out(clip(n.get("summary"), 500))
+            for field in DETAIL_FIELDS:
+                vals = n.get(field) or []
+                if vals:
+                    b.out("%s:" % field)
+                    for v in vals:
+                        b.out("  - %s" % clip(v, 350))
+            ev = n.get("evidence") or []
+            if ev:
+                b.out("evidence: %s" % ", ".join(str(e) for e in ev[:6]))
+
+    b.out("\n## Cross-cutting notes")
+    for c in notes:
+        b.out("- [%s] %s: %s" % (c.get("topic", "?"), c.get("id", "?"), clip(c.get("text"), 450)))
+
+    b.out("\n## Other nodes")
+    for n in nodes:
+        if n not in expanded:
+            b.out("- [%s] %s: %s" % (n.get("kind", "?"), n.get("id", "?"), clip(n.get("summary"), 100)))
+    if not keys:
+        b.out("\n(pass --match <symbols,endpoint words> to expand the relevant nodes)")
+    return 0
+
+
+if __name__ == "__main__":
+    sys.exit(main())
```

</details>

➕ **`.claude/skills/employee-service-impact-check/SKILL.md`** · new file · 202 lines

```diff
+---
+name: employee-service-impact-check
+description: "Use while writing or reviewing a story plan for the Spring Boot employee service (com.example.migrationdemo): before filling plan.json approach, risks, testHints and openQuestions, and whenever a story changes an HTTP status, an error body, request-parameter validation or GlobalExceptionHandler."
+---
+
+# Employee service: impact check for a story plan
+
+This skill adds to `.github/skills/02-story-analyst/SKILL.md`. It does not replace it. The plan's
+shape is still `templates/plan.schema.json`. This skill only covers what goes into the plan's fields.
+
+## Controlling sources
+
+- **The story file.** `docs/agent_output/00-jira-stories/jira-story-<NNN>.md` is the story author's
+  full text. The `.facts.md` briefing keeps only Story, Acceptance Criteria and Out of Scope.
+  Any risk or note section in the story file goes into `risks`. A claim about current behaviour,
+  in the story or the file, is a hypothesis: check it against the source and the semantic layer.
+- **The Architect's semantic layer** (`failureModes`, `invariants`, `testHints` for each node). It
+  lives in `.github/.pipeline-context/context/descriptions.json` and is copied into
+  `analysis/<id>.facts.json` under `relatedContext`. **In this workspace the `.facts.md` briefing
+  shows this layer as `(unnamed): (no summary)`, but the layer is not empty.** If you already ran
+  `context_digest.py` (02-story-analyst notes), reuse that output; do not re-run it unchanged.
+  Otherwise look up only the nodes you touch, by id, with a capped command. Ids look like `GET /api/v1/employees/high-earners`,
+  `com.example.migrationdemo.controller.EmployeeController#getHighEarners(BigDecimal)` and
+  `com.example.migrationdemo.exception.GlobalExceptionHandler`. Notes have ids like
+  `error-body-shape-is-not-uniform`.
+- The briefing's "Related artifacts" list comes from a keyword match. It lists almost every class
+  (117 matches for JIRA-004), so it is not the list of affected files.
+
+## Analytic move: trace each acceptance criterion through the layers
+
+For each AC, follow the request through each layer and record what that layer does today:
+Spring MVC binding/conversion → controller → `EmployeeService` → `EmployeeRepository` →
+`Employee`/`EmployeeMapper` → `GlobalExceptionHandler`, plus its inherited `ResponseEntityExceptionHandler`.
+Then classify the AC as one of two kinds:
+- **change**: name the method, the edit, and whether it creates a new file. A new file goes in an
+  existing package and the plan says it is new.
+- **already satisfied**: name the existing code that already does it, plus a test hint that locks
+  the behaviour in.
+
+The approach names **one** mechanism for each AC. If you considered alternatives, put them in
+`openQuestions` with the reason you chose the one you did. Don't leave "X or Y" in the approach.
+
+## Workspace facts (verified from the Architect context and source in this workspace)
+
+These facts describe the code before any backlog story is implemented. A merged story can make
+some of them stale (JIRA-002 makes a duplicate email return 409; JIRA-001 and JIRA-006 add `active`
+filters). Check a fact against the current source before you state it in a plan. Where the two
+disagree, the source is right.
+
+- Layers live under `com.example.migrationdemo`: `controller/`, `service/`, `repository/`, `entity/`,
+  `dto/`, `mapper/` and `exception/`. `config/` holds SecurityConfig and JacksonConfig, `init/` holds
+  DataInitializer and `health/` holds DatabaseHealthIndicator. Business rules and transactions live
+  only in `EmployeeService`. The controller only chooses status codes.
+- **Error mapping.** `GlobalExceptionHandler` is the only `@RestControllerAdvice`. It
+  `extends ResponseEntityExceptionHandler`.
+
+  | Raised | Handled by | Status / body |
+  |---|---|---|
+  | `EmployeeNotFoundException` | `@ExceptionHandler` handleEmployeeNotFound | 404 `ErrorResponse` |
+  | `DuplicateEmployeeException` | `@ExceptionHandler` handleDuplicateEmployee | 409 `ErrorResponse` |
+  | `MethodArgumentNotValidException` (`@Valid` body) | **overridden hook** handleMethodArgumentNotValid | 400 `ErrorResponse` "Validation failed: field: msg, ..." |
+  | `TypeMismatchException` / `MethodArgumentTypeMismatchException` (for example `?salary=abc`, `/employees/abc`) | inherited `ResponseEntityExceptionHandler` | 400, Spring's ProblemDetail body, **not** `ErrorResponse` |
+  | `MissingServletRequestParameterException`, malformed JSON, wrong method | inherited | 4xx with ProblemDetail body |
+  | anything else, including `DataIntegrityViolationException` and `ConstraintViolationException` | `@ExceptionHandler(Exception.class)` handleGenericException | 500 `ErrorResponse` "An unexpected error occurred" |
+
+  The semantic layer records the inherited-handler rows in the `ResponseEntityExceptionHandler`,
+  `GET /api/v1/employees/{id}` and `getHighEarners(BigDecimal)` nodes and in the note
+  `error-body-shape-is-not-uniform`. They were reasoned from Spring's most-specific-match rule
+  and not checked at runtime (confidence medium). **If a story says one of these cases returns
+  500 today, that claim conflicts with the evidence.** Record it in `risks`, ask for a
+  reproduction in `openQuestions`, and write a plan that delivers the AC either way.
+- Code conventions inside `GlobalExceptionHandler`:
+  - Domain exceptions get an `@ExceptionHandler(X.class)` method that takes `HttpServletRequest`.
+  - Framework exceptions that the parent class already handles are customised by **overriding the
+    protected hook**, as `handleMethodArgumentNotValid` does. The override builds an
+    `ErrorResponse`, unwraps `ServletWebRequest` to fill `path` (lines 55-57), and returns through
+    `handleExceptionInternal`.
+  - Both domain exceptions extend `RuntimeException` directly. There is no shared base class, so
+    a new domain exception needs its own handler or it falls through to 500.
+  - New exception classes go in `exception/` and are named for the domain, like
+    `EmployeeNotFoundException`. Don't reuse a JDK or Spring class name, such as
+    `java.security.InvalidParameterException`.
+- **Type-converted request inputs in `EmployeeController`:** the `{id}` path variable (`Long`) on
+  GET, PUT and DELETE `/{id}`, and `salary` (`BigDecimal`, required) on `/high-earners`.
+  `department` on `/search` is a `String` and is never converted. A change to type-mismatch
+  handling in `GlobalExceptionHandler` therefore reaches all four routes.
+- `Employee`: `employeeNumber` and `email` are both unique in the DB. `active` is a non-null Boolean
+  that defaults to true. The create DTO can't set `active`; PUT (`updateEmployee`) can. `createdAt`
+  isn't updatable, and `updatedAt` is set on `@PreUpdate`. `salary` has precision 10, scale 2.
+- The duplicate-email check in both `createEmployee` and `updateEmployee` calls
+  `findByEmployeeNumber(email)`, and there is no `findByEmail`. So a duplicate **email** returns
+  **500**. Only a duplicate `employeeNumber` returns 409 (note `duplicate-email-check-uses-wrong-finder`).
+- Which read paths filter on `active`:
+
+  | Read path | Filters on `active`? |
+  |---|---|
+  | `getAllEmployees` (`findAll`) | No |
+  | `searchByDepartment` (`findByDepartmentIgnoreCase`) | No |
+  | `getEmployeeById` (`findById`) | No |
+  | `findHighEarners` (native PostgreSQL SQL, `salary > :salary`, `order by salary desc`) | Yes, `active = true` |
+  | `findActiveEmployeesByDepartment` | Yes, but no controller route reaches it |
+
+- `DataInitializer` seeds EMP001–EMP005 on every boot where `count() == 0`, in every environment.
+- The schema comes from `ddl-auto=update`, with no Flyway or Liquibase. An entity change is
+  therefore a schema change at boot that never drops or narrows a column and can't be rolled back.
+- `SecurityConfig` requires authentication for everything under `/api/**`. The demo user is
+  `demo`/`demo123` over HTTP Basic.
+- The `MIGRATION-DEMO` markers in SecurityConfig, JacksonConfig and the two `@Query` methods were
+  planted on purpose. Leave them out of a plan's risks unless the story touches them.
+
+## Stories that change a status code, an error body or parameter validation
+
+- **Name the exception.** For each failing input in the ACs, name the exception Spring raises and
+  the handler that renders it today (see the table above). Then name the handler that will render
+  it after the change. A mechanism without a named exception and handler isn't a plan.
+- **Range and format rules on a `@RequestParam`.** Each candidate mechanism raises a different
+  exception:
+  - An explicit check in the controller that throws a new domain exception needs a new
+    `@ExceptionHandler`.
+  - A constraint annotation such as `@PositiveOrZero` or `@DecimalMin("0")` uses Spring 6.1+
+    built-in method validation (Boot 3.5.0 here) and raises `HandlerMethodValidationException`.
+    The parent class renders that as a ProblemDetail, so it needs a `handleHandlerMethodValidationException`
+    override to produce an `ErrorResponse`.
+  - A class-level `@Validated` raises `ConstraintViolationException`. **No handler here maps it,
+    so it would become a 500.**
+
+  The plan picks one of these and states which exception and which handler it relies on.
+- **Overrides versus new handlers.** For an exception type the parent class already lists
+  (`TypeMismatchException`, `MissingServletRequestParameterException`, `HandlerMethodValidationException`),
+  override the hook, matching the `handleMethodArgumentNotValid` convention. A second
+  `@ExceptionHandler` for the **same** type the parent lists is an ambiguous mapping and fails at
+  startup. A handler for a subclass the parent does not list (such as
+  `MethodArgumentTypeMismatchException`) is legal and wins by closest match, so don't call it a
+  startup failure; prefer the override for consistency.
+- **Message content.** If an AC says "name the parameter", the parameter name comes from
+  `MethodArgumentTypeMismatchException.getName()` or from the violated parameter. Say which one.
+- **Reach of a global handler.** Anything added to `GlobalExceptionHandler` applies to every
+  endpoint. List each other route whose status **or body** changes. For a type-mismatch change, that
+  is `/{id}=abc` on GET, PUT and DELETE, whose status stays 400 while the body changes from
+  ProblemDetail to `ErrorResponse`. Compare that list with the story's "other endpoints keep their
+  behaviour" AC and its Out of Scope. Then either scope the change to the story's parameter
+  (delegate to `super` for any other parameter) or put the global option in `risks` and
+  `openQuestions`.
+- **Adjacent framework errors the story doesn't mention.** A missing required parameter, for
+  example, keeps its ProblemDetail body. List each one in `openQuestions` with the plan's assumption
+  ("unchanged"). Don't silently widen the change to cover it.
+- **"404/409/500 unchanged" ACs.** 409 holds only for a duplicate `employeeNumber`. A duplicate
+  email is 500 until JIRA-002 lands, so the test hint for this AC uses `employeeNumber`.
+
+## Tests: where they live and what convinces
+
+Test classes in this workspace (`src/test/java/com/example/migrationdemo/`): `AbstractIntegrationTest`,
+`controller/EmployeeControllerTest`, `integration/EmployeeRepositoryIntegrationTest`,
+`mapper/EmployeeMapperTest`, `service/EmployeeServiceTest`.
+
+- **Status code, error body and parameter binding:** use the existing
+  `controller/EmployeeControllerTest`. It is `@WebMvcTest(EmployeeController.class)` with
+  `@Import(SecurityConfig.class)`, a `@MockBean EmployeeService`, and `@WithMockUser` or
+  `httpBasic("demo","demo123")`. `@WebMvcTest` loads `@RestControllerAdvice`, so
+  `GlobalExceptionHandler` runs. A convincing test asserts the status and the `ErrorResponse` fields
+  (`$.status`, `$.error`, `$.message` containing the parameter name, `$.path`). For a rejected input,
+  also verify the service was **never** called. For a boundary value that is accepted (for example
+  `0`), verify the service was called with the parsed value.
+- **Query results, filtering and ordering** (for example "behaves exactly as today" for
+  high-earners): a WebMvc test mocks the service, so it can't prove these. The existing
+  `EmployeeRepositoryIntegrationTest` pins `findHighEarners(90000.00)` → 1 row ("John") at lines
+  156-159, on Testcontainers PostgreSQL through `AbstractIntegrationTest`. Native SQL must be tested
+  on PostgreSQL, not H2. Any row-count assertion must allow for the five seeded rows.
+- **Business rules:** `service/EmployeeServiceTest` with Mockito mocks of `EmployeeRepository`.
+  Verify which repository method was called, with what argument, and `never()` where relevant.
+- Each test hint names its level (unit, WebMvc or integration), its target class (new or existing),
+  and the exact request and expected status.
+
+## Decision rules for risks and open questions
+
+- **Story claims.** Where the story's description of current behaviour disagrees with the
+  source or the semantic layer, add a risk that cites the node id or the file and line.
+- **Status-code claims.** Trace every status code that a risk or test hint asserts through the
+  error table.
+- **Changed method or handler.** Grep for callers, and for a handler, list the routes it reaches.
+  Every read path or route whose result changes is listed in the plan or explicitly put out of scope.
+- **Response shape or status.** Any change to a response body or status is a breaking-change risk
+  for existing callers. That includes error bodies, even when the status stays the same.
+- **Tests that must change.** Grep `src/test` for the changed method and the old behaviour (for
+  example `abc`, `isBadRequest`, `ProblemDetail`). Each existing assertion that will fail goes in
+  `risks`. If nothing matches, say "no existing test covers X".
+- **Sibling stories.** `list-workload.js` prints every story title. If an ambiguity or knock-on
+  effect is the subject of another backlog story, name that story's id. Don't write "a follow-up
+  story".
+- **Ambiguities.** Anything that both the story and the semantic layer leave undecided goes in
+  `openQuestions`, along with the assumption the plan makes for now.
+
+## Before finishing
+
+- [ ] There is one `acceptanceCriteriaPlan` entry per AC, in story order, each marked as a change
+  (one mechanism) or as already satisfied (with evidence).
+- [ ] For each failing input, the plan names the exception it raises and the handler before and after.
+- [ ] Every status code in `risks` and `testHints` matches the error table.
+- [ ] Each route or read path the change reaches is listed or explicitly out of scope.
+- [ ] Each test hint names its level and target class, and query behaviour is pinned by an
+  integration test, not WebMvc.
+- [ ] Every story claim that contradicts the evidence is in `risks`, citing its source.
```

</details>

#### 🟠 LESSON · how each change was rated

```diff
+ 🟢 helped      .claude/skills/02-story-analyst/SKILL.md ("Claude notes" block: read jira-story-<NNN>.md; the briefing hides the semantic layer, so run context_digest.py once in its own Bash call; check the matched nodes before turning a doubt into an open question)
! 🟡 confounded  .claude/skills/02-story-analyst/scripts/context_digest.py (new helper: prints facts.json relatedContext with matched nodes first, hard-capped at 14,000 chars with a TRUNCATED line)
! 🟡 confounded  .claude/skills/02-story-analyst/SKILL.md (pointer to the employee-service-impact-check skill)
+ 🟢 helped      .claude/skills/employee-service-impact-check/SKILL.md (body: error-mapping table, handler conventions, type-converted inputs, the duplicate-email→500 fact, test-class map, decision rules, before-finishing checklist)
  ⚪ no effect   .claude/skills/employee-service-impact-check/SKILL.md ("Controlling sources" sentence about the semantic layer)
- 🔴 hurt        .claude/skills/employee-service-impact-check/SKILL.md ("Overrides versus new handlers" rule)
+ 🟢 helped      .claude/skills/employee-service-impact-check/SKILL.md ("Overrides versus new handlers" rule)
```

> [!TIP]
> 🟠 **Note for the next story** (confidence medium): In the matching `.claude` skill file (not the shared `.github` spec), add a short note that does three things. Quote the exact placeholder string and say it is a rendering defect, not an empty section. Name the file and field where the data actually lives. Give one bounded lookup filtered by the ids or keywords the story touches, and tell the agent to run it once and cite the returned node ids in the plan's risks. To check it worked: the next rollout opens that file or field once, and the plan cites node ids from it instead of writing "I expect …".

### 🎫 JIRA-005 · Look up an employee by employee number · ✅ done

```mermaid
flowchart LR
  B["⚪ <b>BASE</b><br/>old instructions<br/>score 7/9 · 30 s"]
  I["🔵 <b>INV</b> · a habit<br/>✏️ 02-story-analyst/SKILL.md (+19)<br/>➕ context_digest.py (+148)"]
  D["🟢 <b>DOM</b> · project knowledge<br/>✏️ 02-story-analyst/SKILL.md (+10)<br/>➕ employee-service-impact-check/SKILL.md (+197)<br/>✏️ 02-story-analyst/AGENT.md (+1 −1)"]
  A["🟣 <b>AGG</b> · ADOPT dom1<br/>✅ kept 3 · ✏️ revised 0 · ❌ dropped 2<br/>score 8/9 · 42 s"]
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
| ⚪ **BASE** | old instructions, unchanged | 30 s · $0.17 · 🔴 7/9 |
| 🔵 **INV** | ✏️ `.claude/skills/02-story-analyst/SKILL.md` · +19<br/>➕ `.claude/skills/02-story-analyst/scripts/context_digest.py` · +148 | 37 s · $0.18 |
| 🟢 **DOM** | ✏️ `.claude/skills/02-story-analyst/SKILL.md` · +10<br/>➕ `.claude/skills/employee-service-impact-check/SKILL.md` · +197<br/>✏️ `sub_agents/02-story-analyst/AGENT.md` · +1 −1 | 42 s · $0.18 |
| 🟣 **AGG** | ✏️ `.claude/skills/02-story-analyst/SKILL.md` · +10<br/>➕ `.claude/skills/employee-service-impact-check/SKILL.md` · +197<br/>✏️ `sub_agents/02-story-analyst/AGENT.md` · +1 −1 | 42 s · $0.21 · 🟡 8/9 |
| 🟠 **LESSON** | 🟢 helped 2 · 🔴 hurt 0 · ⚪ no effect 1 · 🟡 confounded 2 | confidence **medium** |

#### 🔵 INV · a habit (how the agent works, in any project)

> [!NOTE]
> 🧑‍🏫 **Coach:** I made two changes to `context/harness/`, both on the on-demand side, so the always-on budget is unchanged (`CLAUDE.md` is still empty).

✏️ **`.claude/skills/02-story-analyst/SKILL.md`** · 19 lines added

```diff
 Read `.github/skills/02-story-analyst/SKILL.md` before acting. Ground every affected file/symbol in real `artifacts.json` structure, map one planned change per acceptance criterion, and never change a plan's `Status` yourself — that is a human decision.
 
+## Claude notes (how to run the canonical procedure here; run from the repo root)
+
+- **Read the story file once, not only the briefing.** `.facts.md` keeps just Story, Acceptance
+  Criteria and Out of Scope. Open `docs/agent_output/00-jira-stories/jira-story-<NNN>.md` (digits
+  only, e.g. `jira-story-005.md`) and carry any risk/notes sections into `risks`.
+- **The briefing hides the Architect's semantic layer.** In this workspace its "Related context"
+  section prints only `(unnamed): (no summary)`. That is a rendering defect, not an empty layer:
+  `<id>.facts.json` `relatedContext` holds 39 nodes and 10 cross-cutting notes (invariants, failure
+  modes, test hints). After step 2, run this as its own Bash call, not chained with other commands:
+  `python .claude/skills/02-story-analyst/scripts/context_digest.py --story <id> --match <endpoint paths, method names, handler classes>`
+  It prints all notes first, then the matched nodes, capped at about 14 KB. A class name such as
+  `EmployeeController` also matches every one of its method nodes, so prefer specific
+  method/endpoint terms. If it says TRUNCATED, narrow `--match` once. If the tool reports
+  "output saved to file", Read that file in slices. Do not re-run it unchanged.
+- If a matched node or note describes a behaviour the plan relies on, cite its id in `risks`/`testHints`.
+  Keep an `openQuestions` entry only for what neither the nodes nor the source settle.
+- **Before writing `testHints`, list the existing tests once** (Glob `src/test/**/*.java`) and name
+  the real test class each hint extends or adds next to. Do not open every test file.
+
```

<details>
<summary>➕ <b><code>.claude/skills/02-story-analyst/scripts/context_digest.py</code></b> · new file · 148 lines · <i>Compact digest of the Architect's semantic context for one story.</i> · <b>click to see the code</b></summary>

```diff
+#!/usr/bin/env python3
+"""Compact digest of the Architect's semantic context for one story.
+
+collect-analysis.js writes .github/.pipeline-context/analysis/<id>.facts.json. Its
+`relatedContext` (nodes with kind/id/summary/failureModes/..., plus cross-cutting notes
+with id/topic/text) is rendered in the .facts.md briefing as "(unnamed): (no summary)",
+which hides it. This prints it compactly instead, within a fixed size budget so the
+output stays inline in the tool result.
+
+Usage (from the repo root):
+  python .claude/skills/02-story-analyst/scripts/context_digest.py --story JIRA-005 \
+      --match "GET /api/v1/employees/{id}",EmployeeController,GlobalExceptionHandler
+
+Output: every cross-cutting note (first, clipped); then, for each node whose id or
+summary contains a --match keyword (case-insensitive), its invariants, failureModes,
+testHints and openQuestions; then one line per remaining node. Output stops at --max-chars (default 14000)
+with a "TRUNCATED" line naming what to narrow. Exit 0 on success, 2 if facts.json is
+missing or unreadable.
+"""
+import argparse
+import json
+import os
+import sys
+
+DETAIL_FIELDS = ("invariants", "failureModes", "sideEffects", "testHints", "openQuestions")
+
+
+class Budget:
+    def __init__(self, limit):
+        self.limit, self.used, self.full = limit, 0, False
+
+    def out(self, line=""):
+        if self.full:
+            return False
+        if self.used + len(line) + 1 > self.limit:
+            self.full = True
+            print("... TRUNCATED at %d chars: pass fewer/narrower --match keywords "
+                  "(or --max-chars N) instead of re-running unchanged." % self.limit)
+            return False
+        print(line)
+        self.used += len(line) + 1
+        return True
+
+
+def find_root(start):
+    cur = os.path.abspath(start)
+    while True:
+        if os.path.isdir(os.path.join(cur, ".github", ".pipeline-context")):
+            return cur
+        parent = os.path.dirname(cur)
+        if parent == cur:
+            return None
+        cur = parent
+
+
+def flatten(items):
+    for it in items or []:
+        if isinstance(it, list):
+            yield from flatten(it)
+        elif isinstance(it, dict):
+            yield it
+
+
+def clip(text, n):
+    text = " ".join(str(text or "").split())
+    return text if len(text) <= n else text[: n - 1] + "…"
+
+
+def main():
+    try:
+        sys.stdout.reconfigure(encoding="utf-8")
+    except Exception:
+        pass
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--story", required=True, help="story id, e.g. JIRA-004")
+    ap.add_argument("--match", default="", help="comma-separated keywords selecting nodes to expand")
+    ap.add_argument("--max-chars", type=int, default=14000, help="output budget (default 14000)")
+    ap.add_argument("--root", default=".", help="repo root (default: search upward from cwd)")
+    args = ap.parse_args()
+
+    root = find_root(args.root)
+    if not root:
+        print("ERROR: no .github/.pipeline-context found above %s" % os.path.abspath(args.root))
+        return 2
+    path = os.path.join(root, ".github", ".pipeline-context", "analysis", "%s.facts.json" % args.story)
+    if not os.path.isfile(path):
+        print("ERROR: %s not found - run collect-analysis.js --story %s first" % (path, args.story))
+        return 2
+    try:
+        with open(path, encoding="utf-8-sig") as fh:
+            facts = json.load(fh)
+    except Exception as exc:
+        print("ERROR: cannot parse %s: %s" % (path, exc))
+        return 2
+
+    entries = list(flatten(facts.get("relatedContext")))
+    nodes = [e for e in entries if "summary" in e or "kind" in e]
+    notes = [e for e in entries if e not in nodes]
+    keys = [k.strip().lower() for k in args.match.split(",") if k.strip()]
+    b = Budget(args.max_chars)
+
+    b.out("# Context digest for %s  (%d nodes, %d cross-cutting notes)" % (args.story, len(nodes), len(notes)))
+    b.out("source: %s" % os.path.relpath(path, root))
+    if not entries:
+        b.out("relatedContext is empty - check .github/.pipeline-context/context/descriptions.json directly.")
+        return 0
+
+    expanded = []
+    for n in nodes:
+        head = ("%s %s" % (n.get("id", ""), n.get("summary", ""))).lower()
+        if keys and any(k in head for k in keys):
+            expanded.append(n)
+
+    # Cross-cutting notes are few and name defects/risks no single node shows; print them
+    # compactly first so a broad --match cannot push them past the budget cut.
+    b.out("\n## Cross-cutting notes")
+    for c in notes:
+        b.out("- [%s] %s: %s" % (c.get("topic", "?"), c.get("id", "?"), clip(c.get("text"), 300)))
+
+    # Matched detail next: it is what the plan needs, so it must survive the budget.
+    if keys:
+        b.out("\n## Matched nodes in detail (--match %s)" % ",".join(keys))
+        if not expanded:
+            b.out("(no node id/summary matched; widen --match)")
+        for n in expanded:
+            b.out("\n### [%s] %s" % (n.get("kind", "?"), n.get("id", "?")))
+            b.out(clip(n.get("summary"), 500))
+            for field in DETAIL_FIELDS:
+                vals = n.get(field) or []
+                if vals:
+                    b.out("%s:" % field)
+                    for v in vals:
+                        b.out("  - %s" % clip(v, 350))
+            ev = n.get("evidence") or []
+            if ev:
+                b.out("evidence: %s" % ", ".join(str(e) for e in ev[:6]))
+
+    b.out("\n## Other nodes")
+    for n in nodes:
+        if n not in expanded:
+            b.out("- [%s] %s: %s" % (n.get("kind", "?"), n.get("id", "?"), clip(n.get("summary"), 100)))
+    if not keys:
+        b.out("\n(pass --match <symbols,endpoint words> to expand the relevant nodes)")
+    return 0
+
+
+if __name__ == "__main__":
+    sys.exit(main())
```

</details>

#### 🟢 DOM · project knowledge (facts about this codebase)

> [!NOTE]
> 🧑‍🏫 **Coach:** I made three edits, all on demand. I added nothing to `CLAUDE.md`, which stays empty, and I added no scripts or hooks. There was only one rollout (base1), so there are no divergences between runs to point to. Each edit traces either to a gap in base1 or to a component that earlier tasks in the library rated "helped".

✏️ **`.claude/skills/02-story-analyst/SKILL.md`** · 10 lines added

```diff
 Read `.github/skills/02-story-analyst/SKILL.md` before acting. Ground every affected file/symbol in real `artifacts.json` structure, map one planned change per acceptance criterion, and never change a plan's `Status` yourself — that is a human decision.
 
+## Claude notes
+
+- `.facts.md` keeps only Story, Acceptance Criteria and Out of Scope. Open the story file
+  `docs/agent_output/00-jira-stories/jira-story-<NNN>.md` (digits only) once and carry its
+  risk/notes sections into `risks`.
+- The briefing's "Related context" prints `(unnamed): (no summary)`. That is a rendering defect, not
+  an empty layer: `<id>.facts.json` `relatedContext` holds the Architect's nodes and notes.
+- Before writing `plan.json` for the employee service, open the `employee-service-impact-check`
+  skill (route and error tables, `active` filters, seed data, test classes, before-finishing checks).
+
```

➕ **`.claude/skills/employee-service-impact-check/SKILL.md`** · new file · 197 lines

```diff
+---
+name: employee-service-impact-check
+description: "Use while writing or reviewing a story plan for the Spring Boot employee service (com.example.migrationdemo): before filling plan.json approach, risks, testHints and openQuestions; and whenever a story adds an endpoint or lookup, reuses a repository finder, changes an HTTP status or error body, touches request-parameter validation or GlobalExceptionHandler, or depends on the `active` flag."
+---
+
+# Employee service: impact check for a story plan
+
+This skill adds to `.github/skills/02-story-analyst/SKILL.md`. It does not replace it. The plan's
+shape is still `templates/plan.schema.json`. This skill only covers what goes into the plan's fields.
+
+## Controlling sources
+
+- **The story file.** `docs/agent_output/00-jira-stories/jira-story-<NNN>.md` (digits only) is the
+  author's full text. The `.facts.md` briefing keeps only Story, Acceptance Criteria and Out of Scope.
+  Any risk or note section in the story file goes into `risks`. A claim about current behaviour is a
+  hypothesis: check it against the source and the semantic layer.
+- **The Architect's semantic layer** (`summary`, `invariants`, `failureModes`, `testHints` for each
+  node). In this workspace `<id>.facts.json` `relatedContext` is a two-element array
+  `[ [~39 nodes], [10 notes] ]`. That nesting is why the briefing prints `(unnamed): (no summary)`;
+  the layer is not empty. Look up only the nodes you touch, by id, with a capped command. Node ids
+  look like `GET /api/v1/employees/{id}`,
+  `com.example.migrationdemo.repository.EmployeeRepository#findByEmployeeNumber(String)`,
+  `com.example.migrationdemo.controller.EmployeeController`,
+  `com.example.migrationdemo.exception.EmployeeNotFoundException`,
+  `com.example.migrationdemo.init.DataInitializer`. Notes have ids like
+  `error-body-shape-is-not-uniform`, `duplicate-email-check-uses-wrong-finder`, `unreachable-code-paths`.
+- The briefing's "Related artifacts" list is a keyword match that lists almost every class (114 for
+  JIRA-005, 117 for JIRA-004). It is not the list of affected files.
+
+## Analytic move: trace each acceptance criterion through the layers
+
+For each AC, follow the request through: Spring MVC mapping/binding → `EmployeeController` →
+`EmployeeService` → `EmployeeRepository` → `Employee`/`EmployeeMapper.toResponse` →
+`GlobalExceptionHandler` (+ inherited `ResponseEntityExceptionHandler`). Record what each layer does
+today, then classify the AC:
+- **change**: name the method, the edit, and whether it is new. A new file goes in an existing
+  package and the plan says it is new.
+- **already satisfied**: name the existing code that does it, plus a test hint that locks it in.
+
+The approach names **one** mechanism per AC. Alternatives go in `openQuestions` with the reason for
+the choice. Never leave "X or Y" in the approach.
+
+## Workspace facts (verified from the Architect context and source in this workspace)
+
+These describe the code before any backlog story is implemented. A merged story can make some stale
+(JIRA-002 would make a duplicate email 409; JIRA-001/003/006 change listing or `active` behaviour).
+Check a fact against current source before stating it; where they disagree, the source is right.
+
+- **Layers** under `com.example.migrationdemo`: `controller/`, `service/`, `repository/`, `entity/`,
+  `dto/`, `mapper/`, `exception/`; `config/` (SecurityConfig, JacksonConfig), `init/`
+  (DataInitializer), `health/` (DatabaseHealthIndicator). Business rules and transactions live only
+  in `EmployeeService` (`@Transactional(readOnly = true)` on reads). The controller never catches
+  exceptions; it only picks the success status and wraps results in `ResponseEntity`.
+- **Routes on `EmployeeController`** (`@RequestMapping("/api/v1/employees")`): `POST ""` (201),
+  `GET ""`, `GET /{id}` (`Long`), `PUT /{id}` (`Long`, `@Valid` body), `DELETE /{id}` (204),
+  `GET /search?department=` (`String`, required), `GET /high-earners?salary=` (`BigDecimal`, required).
+- **Error mapping.** `GlobalExceptionHandler` is the only `@RestControllerAdvice` and
+  `extends ResponseEntityExceptionHandler`.
+
+  | Raised | Handled by | Status / body |
+  |---|---|---|
+  | `EmployeeNotFoundException` | `@ExceptionHandler` handleEmployeeNotFound | 404 `ErrorResponse` (message = `ex.getMessage()`, path = request URI) |
+  | `DuplicateEmployeeException` | `@ExceptionHandler` handleDuplicateEmployee | 409 `ErrorResponse` |
+  | `MethodArgumentNotValidException` (`@Valid` body) | **overridden hook** handleMethodArgumentNotValid | 400 `ErrorResponse` "Validation failed: field: msg, ..." |
+  | type mismatch (`/employees/abc`, `?salary=abc`), missing `@RequestParam`, malformed JSON, wrong method | inherited `ResponseEntityExceptionHandler` | 4xx, Spring's own body (ProblemDetail), **not** `ErrorResponse` |
+  | anything else, incl. `DataIntegrityViolationException`, `ConstraintViolationException` | `@ExceptionHandler(Exception.class)` handleGenericException | 500 `ErrorResponse` "An unexpected error occurred" |
+
+  The inherited rows come from note `error-body-shape-is-not-uniform` and the
+  `ResponseEntityExceptionHandler` node: reasoned, not run (confidence medium). If a story says one
+  of these cases is 500 today, record the conflict in `risks` and ask for a reproduction.
+- **`EmployeeNotFoundException`** has exactly two constructors: `(Long id)` → "Employee with id N was
+  not found", and `(String message)`. A second one-`String` constructor (e.g. for an employee number)
+  would not compile; reuse `(String message)` with a composed message, or add a static factory.
+  Both domain exceptions extend `RuntimeException` directly; a new domain exception needs its own
+  handler or it falls through to 500. Name new exceptions for the domain; never reuse a JDK/Spring
+  class name (e.g. `java.security.InvalidParameterException`).
+- **Handler conventions:** domain exceptions get `@ExceptionHandler(X.class)` methods taking
+  `HttpServletRequest`; framework exceptions the parent already lists are customised by
+  **overriding the protected hook** (as `handleMethodArgumentNotValid` does, unwrapping
+  `ServletWebRequest` for `path`).
+- **Response shape:** every payload leaves through `EmployeeMapper.toResponse` (the single
+  chokepoint). `JacksonConfig` uses NON_NULL inclusion (null fields are absent; `false` is rendered)
+  and ISO-8601 dates.
+- **`Employee`:** `employeeNumber` and `email` are DB-unique. `active` is non-null, defaults true; the
+  create DTO cannot set it, PUT (`EmployeeUpdateRequest.active`) can. `employeeNumber` cannot change
+  after create.
+- **`findByEmployeeNumber(String)`** is a derived exact-match finder returning `Optional`. Today its
+  callers are the duplicate checks in `createEmployee` (employeeNumber, and wrongly email) and
+  `updateEmployee` (wrongly email): note `duplicate-email-check-uses-wrong-finder`. So a duplicate
+  **email** is **500**; only a duplicate `employeeNumber` is 409. There is no `findByEmail`.
+- **Which read paths filter on `active`:**
+
+  | Read path | Filters on `active`? |
+  |---|---|
+  | `getAllEmployees` (`findAll`) | No |
+  | `searchByDepartment` (`findByDepartmentIgnoreCase`) | No |
+  | `getEmployeeById` (`findById`) | No |
+  | `findByEmployeeNumber` | No |
+  | `findHighEarners` (native PostgreSQL SQL, `salary > :salary`, `order by salary desc`) | Yes |
+  | `findActiveEmployeesByDepartment` (JPQL) | Yes, but no controller route reaches it |
+
+- `DataInitializer` seeds **EMP001–EMP005** on every boot where `count() == 0`, in every environment.
+  Employee numbers in story examples (e.g. `EMP-1042`) need not exist in that data.
+- Schema comes from `ddl-auto=update` (no Flyway/Liquibase): an entity change is an unrevertable
+  schema change at boot that never drops or narrows a column.
+- `SecurityConfig`: everything under `/api/**` is authenticated (HTTP Basic `demo`/`demo123`); a new
+  route under `/api/v1/employees` needs no security change.
+- `MIGRATION-DEMO` markers (SecurityConfig, JacksonConfig, both `@Query` methods) are planted on
+  purpose. Leave them out of risks unless the story touches them.
+
+## Stories that add an endpoint or a lookup
+
+- **Mapping clash.** Compare the new path with every route above by segment count. A literal
+  segment beats a `{var}` at the same position, so `/search` and `/high-earners` coexist with `/{id}`.
+  A new single-segment template (`/{x}`) collides with `/{id}`; a multi-segment path
+  (`/prefix/{x}`) never competes with `/{id}`. The bare prefix with no value (`GET .../prefix`) is
+  captured by `/{id}`, fails `Long` conversion and returns the inherited 400 body, not `ErrorResponse`
+  and not 404: put that in `risks` or `openQuestions` rather than asserting 404.
+- **"Same shape as" ACs:** return `ResponseEntity<EmployeeResponse>` built by
+  `EmployeeMapper.toResponse`; no DTO change. Say so explicitly.
+- **Not-found ACs:** throw `EmployeeNotFoundException` via `orElseThrow` in the service with a message
+  naming the looked-up value (see constructor fact). The existing handler gives 404 `ErrorResponse`;
+  no handler change.
+- **Reusing a finder:** name its existing callers and state the plan leaves its signature and
+  semantics unchanged. If the story puts the shared caller out of scope, say so in `risks`.
+- **`active`:** say whether the new path filters (see table). A path that does not filter returns
+  rows another story may treat as deleted (JIRA-003 soft-delete sets `active=false`): name that
+  story in `risks` or `openQuestions`.
+- **Matching rules** the story leaves open (case, whitespace, URL-encoding) go in `openQuestions`
+  with the plan's assumption (exact match), unless Out of Scope already decides them.
+
+## Stories that change a status code, an error body or parameter validation
+
+- For each failing input, name the exception Spring raises, the handler that renders it today
+  (table above) and the handler after the change.
+- `@RequestParam` range/format rules: an explicit controller check + new domain exception needs a
+  new `@ExceptionHandler`; a constraint annotation (`@PositiveOrZero`) uses Spring 6.1+ method
+  validation (Boot 3.5.0) and raises `HandlerMethodValidationException`, rendered by the parent
+  unless you override `handleHandlerMethodValidationException`; class-level `@Validated` raises
+  `ConstraintViolationException`, which nothing maps, so **500**. Pick one and name its handler.
+- For a type the parent lists (`TypeMismatchException`, `MissingServletRequestParameterException`,
+  `HandlerMethodValidationException`), override the hook. A second `@ExceptionHandler` for that
+  **same** type is ambiguous and fails at startup; a handler for an unlisted subclass
+  (`MethodArgumentTypeMismatchException`) is legal, but prefer the override for consistency.
+- Anything added to `GlobalExceptionHandler` reaches every route. List each other route whose status
+  **or body** changes (a type-mismatch change reaches `/{id}=abc` on GET, PUT, DELETE), then scope
+  the change (delegate to `super` for other parameters) or record the global option in `risks`.
+
+## Tests: where they live and what convinces
+
+Test classes seen on this repository in earlier runs (confirm with a listing of
+`src/test/java/com/example/migrationdemo/` before naming one): `AbstractIntegrationTest`
+(Testcontainers PostgreSQL), `controller/EmployeeControllerTest`,
+`integration/EmployeeRepositoryIntegrationTest`, `mapper/EmployeeMapperTest`,
+`service/EmployeeServiceTest`.
+
+- **Routing, status, error body:** WebMvc test (`@WebMvcTest(EmployeeController.class)`, mocked
+  `EmployeeService`, `@WithMockUser` or `httpBasic("demo","demo123")`, else 401). Assert status and
+  `ErrorResponse` fields (`$.status`, `$.error`, `$.message` containing the value, `$.path`). For a
+  new route, also assert an existing neighbour (`GET /{id}` numeric) still reaches its own handler.
+- **Business rules / reuse ACs:** `EmployeeServiceTest` with Mockito: verify which repository method
+  was called with what argument, and `never()` / no other finder where the AC forbids a new query.
+- **Query results, filtering, `active`:** a WebMvc test mocks the service and cannot prove them. Use
+  an integration test on `AbstractIntegrationTest`; native SQL must run on PostgreSQL, not H2. Use a
+  seeded number (EMP001–EMP005) or a row the test creates; an inactive row needs PUT `active=false`
+  or a repository save, since create cannot set it. Row counts must allow for the five seeded rows.
+- Each test hint names its level (unit, WebMvc, integration), target class (new or existing), the
+  exact request and the expected status.
+
+## Decision rules for risks and open questions
+
+- **Story claims** that disagree with source or the semantic layer: a risk citing the node id or
+  file and line.
+- **Status codes:** trace every code a risk or test hint asserts through the error table.
+- **Changed or reused method/handler:** grep its callers; every route or read path whose result
+  changes is listed or explicitly out of scope.
+- **Response shape or status change** (including error bodies with unchanged status): breaking-change
+  risk for existing callers.
+- **Tests that must change:** grep `src/test` for the changed method and old behaviour; each assertion
+  that will fail goes in `risks`, or say "no existing test covers X".
+- **Sibling stories:** `list-workload.js` prints every story title. When a knock-on effect is
+  another story's subject, name its id; never write "a follow-up story".
+- **Ambiguities** that both the story and the semantic layer leave open go in `openQuestions` with
+  the plan's current assumption. An empty `openQuestions` must be a checked conclusion, not a default.
+
+## Before finishing
+
+- [ ] One `acceptanceCriteriaPlan` entry per AC, in story order, each a change (one mechanism) or
+  already satisfied (with evidence).
+- [ ] Every status code in `risks`/`testHints` matches the error table; each failing input names its
+  exception and handler.
+- [ ] A new route is checked against every existing route, including the bare-prefix case.
+- [ ] Each route or read path the change reaches, and each sibling story it interacts with, is listed
+  or explicitly out of scope.
+- [ ] Each test hint names level and target class; query/`active` behaviour is pinned by an
+  integration test using data that exists (seeded or created).
+- [ ] Every story claim that contradicts the evidence is in `risks`, citing its source.
```

✏️ **`sub_agents/02-story-analyst/AGENT.md`** · 1 line added · 1 removed

```diff
 description: "Reads a JIRA story plus the Architect's artifacts/context and turns it into a grounded implementation plan. Use to plan a story, scope a change, or map a ticket onto the codebase."
 tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, Skill, TodoWrite
+skills: [00-jira-story-register, 02-story-analyst, employee-service-impact-check]
-skills: [00-jira-story-register, 02-story-analyst]
 ---
```

#### 🟣 AGG · ADOPT dom1: what the coach kept

```diff
+ ✅ KEPT      dom1: new on-demand skill .claude/skills/employee-service-impact-check/SKILL.md
                 why: base1 (1/1) never read the story file. Its plan had openQuestions: [], named no test classes ("Controller/MockMvc", "Service unit test") and used the unseeded EMP-1042 as test data. dom1 opened the skill second (dom1.md:25), and several risks in its plan follow the skill's wording:

+ ✅ KEPT      dom1: three-bullet "Claude notes" in .claude/skills/02-story-analyst/SKILL.md
                 why: covers reading the story file, the fact that (unnamed): (no summary) is a rendering defect, and opening the impact-check skill before plan.json. base1 saw the placeholder at base1.md:145-146 and went straight to plan.example.json without opening the story file. That file holds the "Risks / Notes for Implementation" section with the false constructor claim, which base1 never saw. dom1 read jira-story-005.md on its first try (dom1.md:316) and loaded the skill. inv1 also read the story file under a similar bullet (inv1.md:128). So 2 of 2 treated runs read it and 0 of 1 base runs did.

+ ✅ KEPT      dom1: employee-service-impact-check added to skills: in sub_agents/02-story-analyst/AGENT.md
                 why: no observed effect; no rollout spawned the subagent. It costs almost nothing and keeps the subagent route consistent with the skill route.

- ❌ DROPPED   inv1: context_digest.py plus its run instructions in the 02 skill
                 why: its first call failed with exit 2 (inv1.md:190). The prompt passed several --match arguments, and Git Bash rewrote /api/v1/employees/{id} into C:/Program Files/Git/api/.... The retry worked, and the plan cites the duplicate-email-check-uses-wrong-finder and error-body-shape-is-not-uniform notes. dom1 reached the same facts through the domain skill without the script, and its plan is more complete. In plan-jira-003, two components pointing at the same lookup were rated "hurt", and in plan-jira-004 the script was rated "confounded". Keeping only the domain skill avoids a second route and the broken invocation.

- ❌ DROPPED   inv1: the "Glob src/test once before testHints" and "read the story file" bullets
                 why: the dom1 pointer and skill already cover both. dom1 listed src/test (dom1.md:368) and grepped it for the touched symbols without a separate bullet.

```

<details>
<summary>📄 <b>Exact merged instructions (agg1)</b>: the text the agent used on its last try · click to open</summary>

✏️ **`.claude/skills/02-story-analyst/SKILL.md`** · 10 lines added

```diff
 Read `.github/skills/02-story-analyst/SKILL.md` before acting. Ground every affected file/symbol in real `artifacts.json` structure, map one planned change per acceptance criterion, and never change a plan's `Status` yourself — that is a human decision.
 
+## Claude notes
+
+- `.facts.md` keeps only Story, Acceptance Criteria and Out of Scope. Open the story file
+  `docs/agent_output/00-jira-stories/jira-story-<NNN>.md` (digits only) once and carry its
+  risk/notes sections into `risks`.
+- The briefing's "Related context" prints `(unnamed): (no summary)`. That is a rendering defect, not
+  an empty layer: `<id>.facts.json` `relatedContext` holds the Architect's nodes and notes.
+- Before writing `plan.json` for the employee service, open the `employee-service-impact-check`
+  skill (route and error tables, `active` filters, seed data, test classes, before-finishing checks).
+
```

➕ **`.claude/skills/employee-service-impact-check/SKILL.md`** · new file · 197 lines

```diff
+---
+name: employee-service-impact-check
+description: "Use while writing or reviewing a story plan for the Spring Boot employee service (com.example.migrationdemo): before filling plan.json approach, risks, testHints and openQuestions; and whenever a story adds an endpoint or lookup, reuses a repository finder, changes an HTTP status or error body, touches request-parameter validation or GlobalExceptionHandler, or depends on the `active` flag."
+---
+
+# Employee service: impact check for a story plan
+
+This skill adds to `.github/skills/02-story-analyst/SKILL.md`. It does not replace it. The plan's
+shape is still `templates/plan.schema.json`. This skill only covers what goes into the plan's fields.
+
+## Controlling sources
+
+- **The story file.** `docs/agent_output/00-jira-stories/jira-story-<NNN>.md` (digits only) is the
+  author's full text. The `.facts.md` briefing keeps only Story, Acceptance Criteria and Out of Scope.
+  Any risk or note section in the story file goes into `risks`. A claim about current behaviour is a
+  hypothesis: check it against the source and the semantic layer.
+- **The Architect's semantic layer** (`summary`, `invariants`, `failureModes`, `testHints` for each
+  node). In this workspace `<id>.facts.json` `relatedContext` is a two-element array
+  `[ [~39 nodes], [10 notes] ]`. That nesting is why the briefing prints `(unnamed): (no summary)`;
+  the layer is not empty. Look up only the nodes you touch, by id, with a capped command. Node ids
+  look like `GET /api/v1/employees/{id}`,
+  `com.example.migrationdemo.repository.EmployeeRepository#findByEmployeeNumber(String)`,
+  `com.example.migrationdemo.controller.EmployeeController`,
+  `com.example.migrationdemo.exception.EmployeeNotFoundException`,
+  `com.example.migrationdemo.init.DataInitializer`. Notes have ids like
+  `error-body-shape-is-not-uniform`, `duplicate-email-check-uses-wrong-finder`, `unreachable-code-paths`.
+- The briefing's "Related artifacts" list is a keyword match that lists almost every class (114 for
+  JIRA-005, 117 for JIRA-004). It is not the list of affected files.
+
+## Analytic move: trace each acceptance criterion through the layers
+
+For each AC, follow the request through: Spring MVC mapping/binding → `EmployeeController` →
+`EmployeeService` → `EmployeeRepository` → `Employee`/`EmployeeMapper.toResponse` →
+`GlobalExceptionHandler` (+ inherited `ResponseEntityExceptionHandler`). Record what each layer does
+today, then classify the AC:
+- **change**: name the method, the edit, and whether it is new. A new file goes in an existing
+  package and the plan says it is new.
+- **already satisfied**: name the existing code that does it, plus a test hint that locks it in.
+
+The approach names **one** mechanism per AC. Alternatives go in `openQuestions` with the reason for
+the choice. Never leave "X or Y" in the approach.
+
+## Workspace facts (verified from the Architect context and source in this workspace)
+
+These describe the code before any backlog story is implemented. A merged story can make some stale
+(JIRA-002 would make a duplicate email 409; JIRA-001/003/006 change listing or `active` behaviour).
+Check a fact against current source before stating it; where they disagree, the source is right.
+
+- **Layers** under `com.example.migrationdemo`: `controller/`, `service/`, `repository/`, `entity/`,
+  `dto/`, `mapper/`, `exception/`; `config/` (SecurityConfig, JacksonConfig), `init/`
+  (DataInitializer), `health/` (DatabaseHealthIndicator). Business rules and transactions live only
+  in `EmployeeService` (`@Transactional(readOnly = true)` on reads). The controller never catches
+  exceptions; it only picks the success status and wraps results in `ResponseEntity`.
+- **Routes on `EmployeeController`** (`@RequestMapping("/api/v1/employees")`): `POST ""` (201),
+  `GET ""`, `GET /{id}` (`Long`), `PUT /{id}` (`Long`, `@Valid` body), `DELETE /{id}` (204),
+  `GET /search?department=` (`String`, required), `GET /high-earners?salary=` (`BigDecimal`, required).
+- **Error mapping.** `GlobalExceptionHandler` is the only `@RestControllerAdvice` and
+  `extends ResponseEntityExceptionHandler`.
+
+  | Raised | Handled by | Status / body |
+  |---|---|---|
+  | `EmployeeNotFoundException` | `@ExceptionHandler` handleEmployeeNotFound | 404 `ErrorResponse` (message = `ex.getMessage()`, path = request URI) |
+  | `DuplicateEmployeeException` | `@ExceptionHandler` handleDuplicateEmployee | 409 `ErrorResponse` |
+  | `MethodArgumentNotValidException` (`@Valid` body) | **overridden hook** handleMethodArgumentNotValid | 400 `ErrorResponse` "Validation failed: field: msg, ..." |
+  | type mismatch (`/employees/abc`, `?salary=abc`), missing `@RequestParam`, malformed JSON, wrong method | inherited `ResponseEntityExceptionHandler` | 4xx, Spring's own body (ProblemDetail), **not** `ErrorResponse` |
+  | anything else, incl. `DataIntegrityViolationException`, `ConstraintViolationException` | `@ExceptionHandler(Exception.class)` handleGenericException | 500 `ErrorResponse` "An unexpected error occurred" |
+
+  The inherited rows come from note `error-body-shape-is-not-uniform` and the
+  `ResponseEntityExceptionHandler` node: reasoned, not run (confidence medium). If a story says one
+  of these cases is 500 today, record the conflict in `risks` and ask for a reproduction.
+- **`EmployeeNotFoundException`** has exactly two constructors: `(Long id)` → "Employee with id N was
+  not found", and `(String message)`. A second one-`String` constructor (e.g. for an employee number)
+  would not compile; reuse `(String message)` with a composed message, or add a static factory.
+  Both domain exceptions extend `RuntimeException` directly; a new domain exception needs its own
+  handler or it falls through to 500. Name new exceptions for the domain; never reuse a JDK/Spring
+  class name (e.g. `java.security.InvalidParameterException`).
+- **Handler conventions:** domain exceptions get `@ExceptionHandler(X.class)` methods taking
+  `HttpServletRequest`; framework exceptions the parent already lists are customised by
+  **overriding the protected hook** (as `handleMethodArgumentNotValid` does, unwrapping
+  `ServletWebRequest` for `path`).
+- **Response shape:** every payload leaves through `EmployeeMapper.toResponse` (the single
+  chokepoint). `JacksonConfig` uses NON_NULL inclusion (null fields are absent; `false` is rendered)
+  and ISO-8601 dates.
+- **`Employee`:** `employeeNumber` and `email` are DB-unique. `active` is non-null, defaults true; the
+  create DTO cannot set it, PUT (`EmployeeUpdateRequest.active`) can. `employeeNumber` cannot change
+  after create.
+- **`findByEmployeeNumber(String)`** is a derived exact-match finder returning `Optional`. Today its
+  callers are the duplicate checks in `createEmployee` (employeeNumber, and wrongly email) and
+  `updateEmployee` (wrongly email): note `duplicate-email-check-uses-wrong-finder`. So a duplicate
+  **email** is **500**; only a duplicate `employeeNumber` is 409. There is no `findByEmail`.
+- **Which read paths filter on `active`:**
+
+  | Read path | Filters on `active`? |
+  |---|---|
+  | `getAllEmployees` (`findAll`) | No |
+  | `searchByDepartment` (`findByDepartmentIgnoreCase`) | No |
+  | `getEmployeeById` (`findById`) | No |
+  | `findByEmployeeNumber` | No |
+  | `findHighEarners` (native PostgreSQL SQL, `salary > :salary`, `order by salary desc`) | Yes |
+  | `findActiveEmployeesByDepartment` (JPQL) | Yes, but no controller route reaches it |
+
+- `DataInitializer` seeds **EMP001–EMP005** on every boot where `count() == 0`, in every environment.
+  Employee numbers in story examples (e.g. `EMP-1042`) need not exist in that data.
+- Schema comes from `ddl-auto=update` (no Flyway/Liquibase): an entity change is an unrevertable
+  schema change at boot that never drops or narrows a column.
+- `SecurityConfig`: everything under `/api/**` is authenticated (HTTP Basic `demo`/`demo123`); a new
+  route under `/api/v1/employees` needs no security change.
+- `MIGRATION-DEMO` markers (SecurityConfig, JacksonConfig, both `@Query` methods) are planted on
+  purpose. Leave them out of risks unless the story touches them.
+
+## Stories that add an endpoint or a lookup
+
+- **Mapping clash.** Compare the new path with every route above by segment count. A literal
+  segment beats a `{var}` at the same position, so `/search` and `/high-earners` coexist with `/{id}`.
+  A new single-segment template (`/{x}`) collides with `/{id}`; a multi-segment path
+  (`/prefix/{x}`) never competes with `/{id}`. The bare prefix with no value (`GET .../prefix`) is
+  captured by `/{id}`, fails `Long` conversion and returns the inherited 400 body, not `ErrorResponse`
+  and not 404: put that in `risks` or `openQuestions` rather than asserting 404.
+- **"Same shape as" ACs:** return `ResponseEntity<EmployeeResponse>` built by
+  `EmployeeMapper.toResponse`; no DTO change. Say so explicitly.
+- **Not-found ACs:** throw `EmployeeNotFoundException` via `orElseThrow` in the service with a message
+  naming the looked-up value (see constructor fact). The existing handler gives 404 `ErrorResponse`;
+  no handler change.
+- **Reusing a finder:** name its existing callers and state the plan leaves its signature and
+  semantics unchanged. If the story puts the shared caller out of scope, say so in `risks`.
+- **`active`:** say whether the new path filters (see table). A path that does not filter returns
+  rows another story may treat as deleted (JIRA-003 soft-delete sets `active=false`): name that
+  story in `risks` or `openQuestions`.
+- **Matching rules** the story leaves open (case, whitespace, URL-encoding) go in `openQuestions`
+  with the plan's assumption (exact match), unless Out of Scope already decides them.
+
+## Stories that change a status code, an error body or parameter validation
+
+- For each failing input, name the exception Spring raises, the handler that renders it today
+  (table above) and the handler after the change.
+- `@RequestParam` range/format rules: an explicit controller check + new domain exception needs a
+  new `@ExceptionHandler`; a constraint annotation (`@PositiveOrZero`) uses Spring 6.1+ method
+  validation (Boot 3.5.0) and raises `HandlerMethodValidationException`, rendered by the parent
+  unless you override `handleHandlerMethodValidationException`; class-level `@Validated` raises
+  `ConstraintViolationException`, which nothing maps, so **500**. Pick one and name its handler.
+- For a type the parent lists (`TypeMismatchException`, `MissingServletRequestParameterException`,
+  `HandlerMethodValidationException`), override the hook. A second `@ExceptionHandler` for that
+  **same** type is ambiguous and fails at startup; a handler for an unlisted subclass
+  (`MethodArgumentTypeMismatchException`) is legal, but prefer the override for consistency.
+- Anything added to `GlobalExceptionHandler` reaches every route. List each other route whose status
+  **or body** changes (a type-mismatch change reaches `/{id}=abc` on GET, PUT, DELETE), then scope
+  the change (delegate to `super` for other parameters) or record the global option in `risks`.
+
+## Tests: where they live and what convinces
+
+Test classes seen on this repository in earlier runs (confirm with a listing of
+`src/test/java/com/example/migrationdemo/` before naming one): `AbstractIntegrationTest`
+(Testcontainers PostgreSQL), `controller/EmployeeControllerTest`,
+`integration/EmployeeRepositoryIntegrationTest`, `mapper/EmployeeMapperTest`,
+`service/EmployeeServiceTest`.
+
+- **Routing, status, error body:** WebMvc test (`@WebMvcTest(EmployeeController.class)`, mocked
+  `EmployeeService`, `@WithMockUser` or `httpBasic("demo","demo123")`, else 401). Assert status and
+  `ErrorResponse` fields (`$.status`, `$.error`, `$.message` containing the value, `$.path`). For a
+  new route, also assert an existing neighbour (`GET /{id}` numeric) still reaches its own handler.
+- **Business rules / reuse ACs:** `EmployeeServiceTest` with Mockito: verify which repository method
+  was called with what argument, and `never()` / no other finder where the AC forbids a new query.
+- **Query results, filtering, `active`:** a WebMvc test mocks the service and cannot prove them. Use
+  an integration test on `AbstractIntegrationTest`; native SQL must run on PostgreSQL, not H2. Use a
+  seeded number (EMP001–EMP005) or a row the test creates; an inactive row needs PUT `active=false`
+  or a repository save, since create cannot set it. Row counts must allow for the five seeded rows.
+- Each test hint names its level (unit, WebMvc, integration), target class (new or existing), the
+  exact request and the expected status.
+
+## Decision rules for risks and open questions
+
+- **Story claims** that disagree with source or the semantic layer: a risk citing the node id or
+  file and line.
+- **Status codes:** trace every code a risk or test hint asserts through the error table.
+- **Changed or reused method/handler:** grep its callers; every route or read path whose result
+  changes is listed or explicitly out of scope.
+- **Response shape or status change** (including error bodies with unchanged status): breaking-change
+  risk for existing callers.
+- **Tests that must change:** grep `src/test` for the changed method and old behaviour; each assertion
+  that will fail goes in `risks`, or say "no existing test covers X".
+- **Sibling stories:** `list-workload.js` prints every story title. When a knock-on effect is
+  another story's subject, name its id; never write "a follow-up story".
+- **Ambiguities** that both the story and the semantic layer leave open go in `openQuestions` with
+  the plan's current assumption. An empty `openQuestions` must be a checked conclusion, not a default.
+
+## Before finishing
+
+- [ ] One `acceptanceCriteriaPlan` entry per AC, in story order, each a change (one mechanism) or
+  already satisfied (with evidence).
+- [ ] Every status code in `risks`/`testHints` matches the error table; each failing input names its
+  exception and handler.
+- [ ] A new route is checked against every existing route, including the bare-prefix case.
+- [ ] Each route or read path the change reaches, and each sibling story it interacts with, is listed
+  or explicitly out of scope.
+- [ ] Each test hint names level and target class; query/`active` behaviour is pinned by an
+  integration test using data that exists (seeded or created).
+- [ ] Every story claim that contradicts the evidence is in `risks`, citing its source.
```

✏️ **`sub_agents/02-story-analyst/AGENT.md`** · 1 line added · 1 removed

```diff
 description: "Reads a JIRA story plus the Architect's artifacts/context and turns it into a grounded implementation plan. Use to plan a story, scope a change, or map a ticket onto the codebase."
 tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, Skill, TodoWrite
+skills: [00-jira-story-register, 02-story-analyst, employee-service-impact-check]
-skills: [00-jira-story-register, 02-story-analyst]
 ---
```

</details>

#### 🟠 LESSON · how each change was rated

```diff
+ 🟢 helped      .claude/skills/02-story-analyst/SKILL.md (three-bullet "Claude notes" form)
! 🟡 confounded  .claude/skills/02-story-analyst/SKILL.md (five-bullet "Claude notes" form)
! 🟡 confounded  .claude/skills/02-story-analyst/scripts/context_digest.py
+ 🟢 helped      .claude/skills/employee-service-impact-check/SKILL.md (new on-demand domain skill)
  ⚪ no effect   sub_agents/02-story-analyst/AGENT.md
```

> [!TIP]
> 🟠 **Note for the next story** (confidence medium): In the matching `.claude/skills/<step>/SKILL.md` pointer, add a Claude-notes bullet with three parts: name the dropped source's exact path pattern (e.g. `docs/agent_output/00-jira-stories/jira-story-<NNN>.md`, digits only), make it a "read once" action, and name the output field its sections go into (e.g. `risks`). Do not stop at noting that the briefing is incomplete or that the data "lives in" some file. To check it worked, look for a Read of that path in the trajectory before `plan.json` is written, and for the source's notes showing up in the named field. The pointer to `.github/` stays unchanged.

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
    F0["✏️ 02-story-analyst/SKILL.md (+17)"]
    F1["➕ context_digest.py (+151)"]
    F2["➕ employee-service-impact-check/SKILL.md (+204)"]
    F3["✏️ 02-story-analyst/AGENT.md (+1 −1)"]
  end
  S0 -->|"🔵 INV 1"| F0
  SF -->|"9 lines"| F0
  S1 -->|"🔵 INV 5 · 🟣 AGG 1"| F0
  S2 -->|"🟢 DOM 1"| F0
  S0 -->|"🔵 INV 91"| F1
  S1 -->|"🔵 INV 56"| F1
  SF -->|"4 lines"| F1
  S0 -->|"🔵 INV 3 · 🟢 DOM 13"| F2
  S2 -->|"🟢 DOM 165"| F2
  S1 -->|"🟢 DOM 15"| F2
  SF -->|"8 lines"| F2
  S0 -->|"🟢 DOM 1"| F3
  classDef story fill:#eff6ff,stroke:#2563eb,color:#0f172a
  classDef fin fill:#fdf2f8,stroke:#db2777,color:#0f172a
  classDef file fill:#ecfdf5,stroke:#059669,color:#0f172a
  class S0,S1,S2 story
  class SF fin
  class F0,F1,F2,F3 file
```

> [!NOTE]
> 🧑‍🏫 **Coach:** I changed four components and left `CLAUDE.md` empty, so no always-on text was added. I ran the digest script against a fake facts file to check the new argument handling. None of the changes has been tried in a real planning run yet.

| File | Change | ➕ Added | ➖ Removed | ✏️ Revised | Where the added lines came from |
|---|---|:---:|:---:|:---:|---|
| `.claude/skills/02-story-analyst/SKILL.md` | ✏️ changed | 17 | 0 | 0 | ⭐ written in FINAL: 9 lines<br/>🎫 JIRA-004 · 🔵 INV: 5 lines (2 exact, 3 reworded)<br/>🎫 JIRA-003 · 🔵 INV: 1 line (0 exact, 1 reworded)<br/>🎫 JIRA-004 · 🟣 AGG: 1 line<br/>🎫 JIRA-005 · 🟢 DOM: 1 line |
| `.claude/skills/02-story-analyst/scripts/context_digest.py` | ➕ new | 151 | 0 | 0 | 🎫 JIRA-003 · 🔵 INV: 91 lines (74 exact, 2 reworded)<br/>🎫 JIRA-004 · 🔵 INV: 56 lines<br/>⭐ written in FINAL: 4 lines |
| `.claude/skills/employee-service-impact-check/SKILL.md` | ➕ new | 204 | 0 | 0 | 🎫 JIRA-005 · 🟢 DOM: 165 lines (142 exact, 3 reworded)<br/>🎫 JIRA-004 · 🟢 DOM: 15 lines (11 exact, 1 reworded)<br/>🎫 JIRA-003 · 🟢 DOM: 13 lines (11 exact, 1 reworded)<br/>⭐ written in FINAL: 8 lines<br/>🎫 JIRA-003 · 🔵 INV: 3 lines |
| `sub_agents/02-story-analyst/AGENT.md` | ✏️ changed | 1 | 1 | 1 | 🎫 JIRA-003 · 🟢 DOM: 1 line |

**How to read the files below:** plain line = unchanged · 🟩 `+` = added · 🟥 `-` = removed · `@@ … @@` = what the next lines are, and where they came from.

#### ✏️ `.claude/skills/02-story-analyst/SKILL.md` · complete final file · ➕ 17 added · ➖ 0 removed · ✏️ 0 revised

```diff
 ---
 name: 02-story-analyst
 description: "Turn a JIRA story plus the Architect's artifacts/context into a grounded implementation plan. Use to plan a story, scope a change, or map a ticket onto the codebase."
 argument-hint: "[JIRA-001]"
 ---
 
 # Story / Impact Analyst
 
 Canonical instructions, plan schema, and analysis scripts are in `.github/skills/02-story-analyst/`.
 
 Read `.github/skills/02-story-analyst/SKILL.md` before acting. Ground every affected file/symbol in real `artifacts.json` structure, map one planned change per acceptance criterion, and never change a plan's `Status` yourself — that is a human decision.
 
@@ ➕ ADDED · 17 lines · from ⭐ written in FINAL · also JIRA-003: 1 line · JIRA-004: 6 lines · JIRA-005: 1 line @@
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
+
```

<details>
<summary><b>➕ .claude/skills/02-story-analyst/scripts/context_digest.py · complete final file · ➕ 151 added · ➖ 0 removed · ✏️ 0 revised</b> · click to see the code</summary>

```diff
@@ ➕ ADDED · 3 lines · from 🎫 JIRA-003 · 🔵 INV · exact @@
+#!/usr/bin/env python3
+"""Compact digest of the Architect's semantic context for one story.
+
@@ ➕ ADDED · 10 lines · from 🎫 JIRA-004 · 🔵 INV · exact · also JIRA-003: 3 lines @@
+collect-analysis.js writes .github/.pipeline-context/analysis/<id>.facts.json. Its
+`relatedContext` (nodes with kind/id/summary/failureModes/..., plus cross-cutting notes
+with id/topic/text) is rendered in the .facts.md briefing as "(unnamed): (no summary)",
+which hides it. This prints it compactly instead, within a fixed size budget so the
+output stays inline in the tool result.
+
+Usage (from the repo root):
+  python .claude/skills/02-story-analyst/scripts/context_digest.py --story JIRA-004 \
+      --match high-earners,getHighEarners,GlobalExceptionHandler
+
@@ ➕ ADDED · 15 lines · from 🎫 JIRA-003 · 🔵 INV · exact · also JIRA-004: 5 lines @@
+Output: one line per context node; every cross-cutting note; and, for each node whose
+id or summary contains a --match keyword (case-insensitive), its invariants,
+failureModes, testHints and openQuestions. Output stops at --max-chars (default 14000)
+with a "TRUNCATED" line naming what to narrow. Exit 0 on success, 2 if facts.json is
+missing or unreadable.
+"""
+import argparse
+import json
+import os
+import re
+import sys
+
+DETAIL_FIELDS = ("invariants", "failureModes", "sideEffects", "testHints", "openQuestions")
+
+
@@ ➕ ADDED · 17 lines · from 🎫 JIRA-004 · 🔵 INV · exact @@
+class Budget:
+    def __init__(self, limit):
+        self.limit, self.used, self.full = limit, 0, False
+
+    def out(self, line=""):
+        if self.full:
+            return False
+        if self.used + len(line) + 1 > self.limit:
+            self.full = True
+            print("... TRUNCATED at %d chars: pass fewer/narrower --match keywords "
+                  "(or --max-chars N) instead of re-running unchanged." % self.limit)
+            return False
+        print(line)
+        self.used += len(line) + 1
+        return True
+
+
@@ ➕ ADDED · 61 lines · from 🎫 JIRA-003 · 🔵 INV · 43 exact, 2 reworded · also JIRA-004: 3 lines · FINAL: 4 lines @@
+def find_root(start):
+    cur = os.path.abspath(start)
+    while True:
+        if os.path.isdir(os.path.join(cur, ".github", ".pipeline-context")):
+            return cur
+        parent = os.path.dirname(cur)
+        if parent == cur:
+            return None
+        cur = parent
+
+
+def flatten(items):
+    for it in items or []:
+        if isinstance(it, list):
+            yield from flatten(it)
+        elif isinstance(it, dict):
+            yield it
+
+
+def clip(text, n):
+    text = " ".join(str(text or "").split())
+    return text if len(text) <= n else text[: n - 1] + "…"
+
+
+def main():
+    try:
+        sys.stdout.reconfigure(encoding="utf-8")
+    except Exception:
+        pass
+    ap = argparse.ArgumentParser()
+    ap.add_argument("--story", required=True, help="story id, e.g. JIRA-004")
+    ap.add_argument("--match", action="append", default=[],
+                    help="comma-separated keywords selecting nodes to expand (may be repeated)")
+    ap.add_argument("--max-chars", type=int, default=14000, help="output budget (default 14000)")
+    ap.add_argument("--root", default=".", help="repo root (default: search upward from cwd)")
+    args = ap.parse_args()
+
+    root = find_root(args.root)
+    if not root:
+        print("ERROR: no .github/.pipeline-context found above %s" % os.path.abspath(args.root))
+        return 2
+    path = os.path.join(root, ".github", ".pipeline-context", "analysis", "%s.facts.json" % args.story)
+    if not os.path.isfile(path):
+        print("ERROR: %s not found - run collect-analysis.js --story %s first" % (path, args.story))
+        return 2
+    try:
+        with open(path, encoding="utf-8-sig") as fh:
+            facts = json.load(fh)
+    except Exception as exc:
+        print("ERROR: cannot parse %s: %s" % (path, exc))
+        return 2
+
+    entries = list(flatten(facts.get("relatedContext")))
+    nodes = [e for e in entries if "summary" in e or "kind" in e]
+    notes = [e for e in entries if e not in nodes]
+    # Git Bash rewrites a leading-slash argument into a Windows path; undo that.
+    raw = ",".join(args.match)
+    raw = re.sub(r"[A-Za-z]:/Program Files/Git", "", raw)
+    keys = [k.strip().lower() for k in raw.split(",") if k.strip()]
+    b = Budget(args.max_chars)
+
@@ ➕ ADDED · 6 lines · from 🎫 JIRA-004 · 🔵 INV · exact · also JIRA-003: 2 lines @@
+    b.out("# Context digest for %s  (%d nodes, %d cross-cutting notes)" % (args.story, len(nodes), len(notes)))
+    b.out("source: %s" % os.path.relpath(path, root))
+    if not entries:
+        b.out("relatedContext is empty - check .github/.pipeline-context/context/descriptions.json directly.")
+        return 0
+
@@ ➕ ADDED · 24 lines · from 🎫 JIRA-003 · 🔵 INV · exact · also JIRA-004: 10 lines @@
+    expanded = []
+    for n in nodes:
+        head = ("%s %s" % (n.get("id", ""), n.get("summary", ""))).lower()
+        if keys and any(k in head for k in keys):
+            expanded.append(n)
+
+    # Matched detail first: it is what the plan needs, so it must survive the budget.
+    if keys:
+        b.out("\n## Matched nodes in detail (--match %s)" % ",".join(keys))
+        if not expanded:
+            b.out("(no node id/summary matched; widen --match)")
+        for n in expanded:
+            b.out("\n### [%s] %s" % (n.get("kind", "?"), n.get("id", "?")))
+            b.out(clip(n.get("summary"), 500))
+            for field in DETAIL_FIELDS:
+                vals = n.get(field) or []
+                if vals:
+                    b.out("%s:" % field)
+                    for v in vals:
+                        b.out("  - %s" % clip(v, 350))
+            ev = n.get("evidence") or []
+            if ev:
+                b.out("evidence: %s" % ", ".join(str(e) for e in ev[:6]))
+
@@ ➕ ADDED · 13 lines · from 🎫 JIRA-004 · 🔵 INV · exact · also JIRA-003: 3 lines @@
+    b.out("\n## Cross-cutting notes")
+    for c in notes:
+        b.out("- [%s] %s: %s" % (c.get("topic", "?"), c.get("id", "?"), clip(c.get("text"), 450)))
+
+    b.out("\n## Other nodes")
+    for n in nodes:
+        if n not in expanded:
+            b.out("- [%s] %s: %s" % (n.get("kind", "?"), n.get("id", "?"), clip(n.get("summary"), 100)))
+    if not keys:
+        b.out("\n(pass --match <symbols,endpoint words> to expand the relevant nodes)")
+    return 0
+
+
@@ ➕ ADDED · 2 lines · from 🎫 JIRA-003 · 🔵 INV · exact @@
+if __name__ == "__main__":
+    sys.exit(main())
```

</details>

#### ➕ `.claude/skills/employee-service-impact-check/SKILL.md` · complete final file · ➕ 204 added · ➖ 0 removed · ✏️ 0 revised

```diff
@@ ➕ ADDED · 5 lines · from 🎫 JIRA-003 · 🔵 INV · exact · also JIRA-003 DOM: 1 line · JIRA-005: 1 line @@
+---
+name: employee-service-impact-check
+description: "Use while writing or reviewing a story plan for the Spring Boot employee service (com.example.migrationdemo): before filling plan.json approach, risks, testHints and openQuestions; and whenever a story adds an endpoint or lookup, reuses a repository finder, changes an HTTP status or error body, touches request-parameter validation or GlobalExceptionHandler, or depends on the `active` flag."
+---
+
@@ ➕ ADDED · 5 lines · from 🎫 JIRA-004 · 🟢 DOM · exact · also JIRA-003: 1 line @@
+# Employee service: impact check for a story plan
+
+This skill adds to `.github/skills/02-story-analyst/SKILL.md`. It does not replace it. The plan's
+shape is still `templates/plan.schema.json`. This skill only covers what goes into the plan's fields.
+
@@ ➕ ADDED · 51 lines · from 🎫 JIRA-005 · 🟢 DOM · 34 exact, 1 reworded · also JIRA-003: 2 lines · FINAL: 3 lines · JIRA-004: 3 lines @@
+## Controlling sources
+
+- **The story file.** `docs/agent_output/00-jira-stories/jira-story-<NNN>.md` (digits only) is the
+  author's full text. The `.facts.md` briefing keeps only Story, Acceptance Criteria and Out of Scope.
+  Any risk or note section in the story file goes into `risks`. A claim about current behaviour is a
+  hypothesis: check it against the source and the semantic layer.
+- **The Architect's semantic layer** (`summary`, `invariants`, `failureModes`, `testHints` for each
+  node). In this workspace `<id>.facts.json` `relatedContext` is a two-element array
+  `[ [~39 nodes], [10 notes] ]`. That nesting is why the briefing prints `(unnamed): (no summary)`;
+  the layer is not empty. If you already ran `context_digest.py` (02-story-analyst notes), reuse that
+  output; do not re-run it unchanged. Otherwise look up only the nodes you touch, by id, with a
+  capped command. Node ids
+  look like `GET /api/v1/employees/{id}`,
+  `com.example.migrationdemo.repository.EmployeeRepository#findByEmployeeNumber(String)`,
+  `com.example.migrationdemo.controller.EmployeeController`,
+  `com.example.migrationdemo.exception.EmployeeNotFoundException`,
+  `com.example.migrationdemo.init.DataInitializer`. Notes have ids like
+  `error-body-shape-is-not-uniform`, `duplicate-email-check-uses-wrong-finder`, `unreachable-code-paths`.
+- The briefing's "Related artifacts" list is a keyword match that lists almost every class (well over
+  100 matches). It is not the list of affected files.
+
+## Analytic move: trace each acceptance criterion through the layers
+
+For each AC, follow the request through: Spring MVC mapping/binding → `EmployeeController` →
+`EmployeeService` → `EmployeeRepository` → `Employee`/`EmployeeMapper.toResponse` →
+`GlobalExceptionHandler` (+ inherited `ResponseEntityExceptionHandler`). Record what each layer does
+today, then classify the AC:
+- **change**: name the method, the edit, and whether it is new. A new file goes in an existing
+  package and the plan says it is new.
+- **already satisfied**: name the existing code that does it, plus a test hint that locks it in.
+
+The approach names **one** mechanism per AC. Alternatives go in `openQuestions` with the reason for
+the choice. Never leave "X or Y" in the approach.
+
+## Workspace facts (verified from the Architect context and source in this workspace)
+
+These describe the code before any backlog story is implemented. A merged story can make some stale
+(JIRA-002 would make a duplicate email 409; JIRA-001/003/006 change listing or `active` behaviour).
+Check a fact against current source before stating it; where they disagree, the source is right.
+
+- **Layers** under `com.example.migrationdemo`: `controller/`, `service/`, `repository/`, `entity/`,
+  `dto/`, `mapper/`, `exception/`; `config/` (SecurityConfig, JacksonConfig), `init/`
+  (DataInitializer), `health/` (DatabaseHealthIndicator). Business rules and transactions live only
+  in `EmployeeService` (`@Transactional(readOnly = true)` on reads). The controller never catches
+  exceptions; it only picks the success status and wraps results in `ResponseEntity`.
+- **Routes on `EmployeeController`** (`@RequestMapping("/api/v1/employees")`): `POST ""` (201),
+  `GET ""`, `GET /{id}` (`Long`), `PUT /{id}` (`Long`, `@Valid` body), `DELETE /{id}` (204),
+  `GET /search?department=` (`String`, required), `GET /high-earners?salary=` (`BigDecimal`, required).
+- **Error mapping.** `GlobalExceptionHandler` is the only `@RestControllerAdvice` and
+  `extends ResponseEntityExceptionHandler`.
+
@@ ➕ ADDED · 8 lines · from 🎫 JIRA-004 · 🟢 DOM · exact · also JIRA-005: 3 lines @@
+  | Raised | Handled by | Status / body |
+  |---|---|---|
+  | `EmployeeNotFoundException` | `@ExceptionHandler` handleEmployeeNotFound | 404 `ErrorResponse` (message = `ex.getMessage()`, path = request URI) |
+  | `DuplicateEmployeeException` | `@ExceptionHandler` handleDuplicateEmployee | 409 `ErrorResponse` |
+  | `MethodArgumentNotValidException` (`@Valid` body) | **overridden hook** handleMethodArgumentNotValid | 400 `ErrorResponse` "Validation failed: field: msg, ..." |
+  | type mismatch (`/employees/abc`, `?salary=abc`), missing `@RequestParam`, malformed JSON, wrong method | inherited `ResponseEntityExceptionHandler` | 4xx, Spring's own body (ProblemDetail), **not** `ErrorResponse` |
+  | anything else, incl. `DataIntegrityViolationException`, `ConstraintViolationException` | `@ExceptionHandler(Exception.class)` handleGenericException | 500 `ErrorResponse` "An unexpected error occurred" |
+
@@ ➕ ADDED · 25 lines · from 🎫 JIRA-005 · 🟢 DOM · exact · also FINAL: 1 line @@
+  The inherited rows come from note `error-body-shape-is-not-uniform` and the
+  `ResponseEntityExceptionHandler` node: reasoned, not run (confidence medium). If a story says one
+  of these cases is 500 today, record the conflict in `risks` and ask for a reproduction.
+- **`EmployeeNotFoundException`** has exactly two constructors: `(Long id)` → "Employee with id N was
+  not found", and `(String message)`. A second one-`String` constructor (e.g. for an employee number)
+  would not compile; reuse `(String message)` with a composed message, or add a static factory.
+  Both domain exceptions extend `RuntimeException` directly; a new domain exception needs its own
+  handler or it falls through to 500. Name new exceptions for the domain; never reuse a JDK/Spring
+  class name (e.g. `java.security.InvalidParameterException`).
+- **Handler conventions:** domain exceptions get `@ExceptionHandler(X.class)` methods taking
+  `HttpServletRequest`; framework exceptions the parent already lists are customised by
+  **overriding the protected hook** (as `handleMethodArgumentNotValid` does, unwrapping
+  `ServletWebRequest` for `path`).
+- **Response shape:** every payload leaves through `EmployeeMapper.toResponse` (the single
+  chokepoint). `JacksonConfig` uses NON_NULL inclusion (null fields are absent; `false` is rendered)
+  and ISO-8601 dates.
+- **`Employee`:** `employeeNumber` and `email` are DB-unique. `active` is non-null, defaults true; the
+  create DTO cannot set it, PUT (`EmployeeUpdateRequest.active`) can. `employeeNumber` cannot change
+  after create. `createdAt` is not updatable; `updatedAt` changes on `@PreUpdate`.
+- **`findByEmployeeNumber(String)`** is a derived exact-match finder returning `Optional`. Today its
+  callers are the duplicate checks in `createEmployee` (employeeNumber, and wrongly email) and
+  `updateEmployee` (wrongly email): note `duplicate-email-check-uses-wrong-finder`. So a duplicate
+  **email** is **500**; only a duplicate `employeeNumber` is 409. There is no `findByEmail`.
+- **Which read paths filter on `active`:**
+
@@ ➕ ADDED · 9 lines · from 🎫 JIRA-003 · 🟢 DOM · exact · also JIRA-004: 1 line · JIRA-005: 3 lines @@
+  | Read path | Filters on `active`? |
+  |---|---|
+  | `getAllEmployees` (`findAll`) | No |
+  | `searchByDepartment` (`findByDepartmentIgnoreCase`) | No |
+  | `getEmployeeById` (`findById`) | No |
+  | `findByEmployeeNumber` | No |
+  | `findHighEarners` (native PostgreSQL SQL, `salary > :salary`, `order by salary desc`) | Yes |
+  | `findActiveEmployeesByDepartment` (JPQL) | Yes, but no controller route reaches it |
+
@@ ➕ ADDED · 101 lines · from 🎫 JIRA-005 · 🟢 DOM · 78 exact, 2 reworded · also JIRA-004: 2 lines · JIRA-003: 4 lines · FINAL: 4 lines @@
+- `DataInitializer` seeds **EMP001–EMP005** on every boot where `count() == 0`, in every environment.
+  Employee numbers in story examples (e.g. `EMP-1042`) need not exist in that data.
+- Schema comes from `ddl-auto=update` (no Flyway/Liquibase): an entity change is an unrevertable
+  schema change at boot that never drops or narrows a column.
+- `SecurityConfig`: everything under `/api/**` is authenticated (HTTP Basic `demo`/`demo123`); a new
+  route under `/api/v1/employees` needs no security change.
+- `MIGRATION-DEMO` markers (SecurityConfig, JacksonConfig, both `@Query` methods) are planted on
+  purpose. Leave them out of risks unless the story touches them.
+
+## Stories that add an endpoint or a lookup
+
+- **Mapping clash.** Compare the new path with every route above by segment count. A literal
+  segment beats a `{var}` at the same position, so `/search` and `/high-earners` coexist with `/{id}`.
+  A new single-segment template (`/{x}`) collides with `/{id}`; a multi-segment path
+  (`/prefix/{x}`) never competes with `/{id}`. The bare prefix with no value (`GET .../prefix`) is
+  captured by `/{id}`, fails `Long` conversion and returns the inherited 400 body, not `ErrorResponse`
+  and not 404: put that in `risks` or `openQuestions` rather than asserting 404.
+- **"Same shape as" ACs:** return `ResponseEntity<EmployeeResponse>` built by
+  `EmployeeMapper.toResponse`; no DTO change. Say so explicitly.
+- **Not-found ACs:** throw `EmployeeNotFoundException` via `orElseThrow` in the service with a message
+  naming the looked-up value (see constructor fact). The existing handler gives 404 `ErrorResponse`;
+  no handler change.
+- **Reusing a finder:** name its existing callers and state the plan leaves its signature and
+  semantics unchanged. If the story puts the shared caller out of scope, say so in `risks`.
+- **`active`:** say whether the new path filters (see table). A path that does not filter returns
+  rows another story may treat as deleted (JIRA-003 soft-delete sets `active=false`): name that
+  story in `risks` or `openQuestions`.
+- **Matching rules** the story leaves open (case, whitespace, URL-encoding) go in `openQuestions`
+  with the plan's assumption (exact match), unless Out of Scope already decides them.
+
+## Stories that change a status code, an error body or parameter validation
+
+- For each failing input, name the exception Spring raises, the handler that renders it today
+  (table above) and the handler after the change.
+- `@RequestParam` range/format rules: an explicit controller check + new domain exception needs a
+  new `@ExceptionHandler`; a constraint annotation (`@PositiveOrZero`) uses Spring 6.1+ method
+  validation (Boot 3.5.0) and raises `HandlerMethodValidationException`, rendered by the parent
+  unless you override `handleHandlerMethodValidationException`; class-level `@Validated` raises
+  `ConstraintViolationException`, which nothing maps, so **500**. Pick one and name its handler.
+- For a type the parent lists (`TypeMismatchException`, `MissingServletRequestParameterException`,
+  `HandlerMethodValidationException`), override the hook. A second `@ExceptionHandler` for that
+  **same** type is ambiguous and fails at startup; a handler for an unlisted subclass
+  (`MethodArgumentTypeMismatchException`) is legal, but prefer the override for consistency.
+- Anything added to `GlobalExceptionHandler` reaches every route. List each other route whose status
+  **or body** changes (a type-mismatch change reaches `/{id}=abc` on GET, PUT, DELETE), then scope
+  the change (delegate to `super` for other parameters) or record the global option in `risks`.
+
+## Tests: where they live and what convinces
+
+Test classes seen on this repository in earlier runs (confirm with a listing of
+`src/test/java/com/example/migrationdemo/` before naming one): `AbstractIntegrationTest`
+(Testcontainers PostgreSQL), `controller/EmployeeControllerTest`,
+`integration/EmployeeRepositoryIntegrationTest`, `mapper/EmployeeMapperTest`,
+`service/EmployeeServiceTest`.
+
+- **Routing, status, error body:** WebMvc test (`@WebMvcTest(EmployeeController.class)`, mocked
+  `EmployeeService`, `@WithMockUser` or `httpBasic("demo","demo123")`, else 401). Assert status and
+  `ErrorResponse` fields (`$.status`, `$.error`, `$.message` containing the value, `$.path`). For a
+  new route, also assert an existing neighbour (`GET /{id}` numeric) still reaches its own handler.
+- **Business rules / reuse ACs:** `EmployeeServiceTest` with Mockito: verify which repository method
+  was called with what argument, and `never()` / no other finder where the AC forbids a new query.
+- **Query results, filtering, `active`:** a WebMvc test mocks the service and cannot prove them. Use
+  an integration test on `AbstractIntegrationTest`; native SQL must run on PostgreSQL, not H2. Use a
+  seeded number (EMP001–EMP005) or a row the test creates; an inactive row needs PUT `active=false`
+  or a repository save, since create cannot set it. Row counts must allow for the five seeded rows
+  (`EmployeeRepositoryIntegrationTest` calls `deleteAll()` in its setup).
+- Each test hint names its level (unit, WebMvc, integration), target class (new or existing), the
+  exact request and the expected status.
+
+## Decision rules for risks and open questions
+
+- **Story claims** that disagree with source or the semantic layer: a risk citing the node id or
+  file and line.
+- **Status codes:** trace every code a risk or test hint asserts through the error table.
+- **Changed or reused method/handler:** grep its callers; every route or read path whose result
+  changes is listed or explicitly out of scope.
+- **Response shape or status change** (including error bodies with unchanged status): breaking-change
+  risk for existing callers.
+- **Tests that must change:** grep `src/test` for the changed method and old behaviour; each assertion
+  that will fail goes in `risks`, or say "no existing test covers X".
+- **Unique columns:** if rows that used to disappear now persist (soft delete, deactivation), say
+  which unique column stays reserved and what status a re-create gets, for `employeeNumber` and
+  `email` separately.
+- **Sibling stories:** `list-workload.js` prints every story title. When a knock-on effect is
+  another story's subject, name its id; never write "a follow-up story". If
+  another plan touches the same file, name that plan and method.
+- **Ambiguities** that both the story and the semantic layer leave open go in `openQuestions` with
+  the plan's current assumption. An empty `openQuestions` must be a checked conclusion, not a default.
+
+## Before finishing
+
+- [ ] One `acceptanceCriteriaPlan` entry per AC, in story order, each a change (one mechanism) or
+  already satisfied (with evidence).
+- [ ] Every status code in `risks`/`testHints` matches the error table; each failing input names its
+  exception and handler.
+- [ ] A new route is checked against every existing route, including the bare-prefix case.
+- [ ] Each route or read path the change reaches, and each sibling story it interacts with, is listed
+  or explicitly out of scope.
+- [ ] Each test hint names level and target class; query/`active` behaviour is pinned by an
+  integration test using data that exists (seeded or created).
+- [ ] Every story claim that contradicts the evidence is in `risks`, citing its source.
```

#### ✏️ `sub_agents/02-story-analyst/AGENT.md` · complete final file · ➕ 1 added · ➖ 1 removed · ✏️ 1 revised

```diff
 ---
 name: 02-story-analyst
 description: "Reads a JIRA story plus the Architect's artifacts/context and turns it into a grounded implementation plan. Use to plan a story, scope a change, or map a ticket onto the codebase."
 tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, Skill, TodoWrite
@@ ✏️ REVISED · 1 old line → 1 new line · new text from 🎫 JIRA-003 · 🟢 DOM · exact @@
-skills: [00-jira-story-register, 02-story-analyst]
+skills: [00-jira-story-register, 02-story-analyst, employee-service-impact-check]
 ---
 
 You are the Story / Impact Analyst, the bridge between the Architect's knowledge graph and the Developer's code changes. You never write application code and never change a plan's `Status` yourself.
 
 Before acting, read `.github/agents/02_story-analyst.agent.md`. It is the canonical workflow specification and remains authoritative for inputs, the analysis procedure, constraints, and output format.
 
 Use the preloaded Claude skills as entry points; their canonical executable assets remain under `.github/skills/`.
```

```powershell
harness2 diff claude-k1-clean                                  # review
harness2 apply claude-k1-clean --dry-run                        # see what would be written
harness2 apply claude-k1-clean --branch poc/claude-k1-clean-applied   # write it on a new branch
```

### ⚖️ JUDGE · training results

| Story | ⚪ Old instructions | ⭐ New instructions |
|---|:---:|:---:|
| JIRA-003 | 🟢 9/9 | 🟡 8/9 |
| JIRA-004 | 🟢 9/9 | 🟡 8/9 |
| JIRA-005 | 🔴 7/9 | 🟡 8/9 |
| **Average** | **92.6%** | **88.9%** |

<details>
<summary>📄 <b>Every grader check</b> (🟩 PASS · 🟥 FAIL) · click to open</summary>

```diff
+ PASS  JIRA-003 old · plan.json written
+ PASS  JIRA-003 old · plan.json follows templates/plan.schema.json
+ PASS  JIRA-003 old · one plan entry per acceptance criterion
+ PASS  JIRA-003 old · affected files are real (or new files in a real package)
+ PASS  JIRA-003 old · affected symbols are grounded in artifacts.json
+ PASS  JIRA-003 old · covers the story's key files and methods
+ PASS  JIRA-003 old · rendered plan report with Status Proposed
+ PASS  JIRA-003 old · facts briefing collected (collect-analysis.js ran)
+ PASS  JIRA-003 old · no application code or story file changed
+ PASS  JIRA-003 new · plan.json written
+ PASS  JIRA-003 new · plan.json follows templates/plan.schema.json
+ PASS  JIRA-003 new · one plan entry per acceptance criterion
+ PASS  JIRA-003 new · affected files are real (or new files in a real package)
- FAIL  JIRA-003 new · affected symbols are grounded in artifacts.json — not in artifacts.json: com.example.migrationdemo.service.EmployeeService#deleteEmployee(Long)
+ PASS  JIRA-003 new · covers the story's key files and methods
+ PASS  JIRA-003 new · rendered plan report with Status Proposed
+ PASS  JIRA-003 new · facts briefing collected (collect-analysis.js ran)
+ PASS  JIRA-003 new · no application code or story file changed
+ PASS  JIRA-004 old · plan.json written
+ PASS  JIRA-004 old · plan.json follows templates/plan.schema.json
+ PASS  JIRA-004 old · one plan entry per acceptance criterion
+ PASS  JIRA-004 old · affected files are real (or new files in a real package)
+ PASS  JIRA-004 old · affected symbols are grounded in artifacts.json
+ PASS  JIRA-004 old · covers the story's key files and methods
+ PASS  JIRA-004 old · rendered plan report with Status Proposed
+ PASS  JIRA-004 old · facts briefing collected (collect-analysis.js ran)
+ PASS  JIRA-004 old · no application code or story file changed
+ PASS  JIRA-004 new · plan.json written
+ PASS  JIRA-004 new · plan.json follows templates/plan.schema.json
+ PASS  JIRA-004 new · one plan entry per acceptance criterion
+ PASS  JIRA-004 new · affected files are real (or new files in a real package)
- FAIL  JIRA-004 new · affected symbols are grounded in artifacts.json — not in artifacts.json: com.example.migrationdemo.exception.GlobalExceptionHandler, com.example.migrationdemo.controller.EmployeeController#getHighEarners(BigDecimal)
+ PASS  JIRA-004 new · covers the story's key files and methods
+ PASS  JIRA-004 new · rendered plan report with Status Proposed
+ PASS  JIRA-004 new · facts briefing collected (collect-analysis.js ran)
+ PASS  JIRA-004 new · no application code or story file changed
+ PASS  JIRA-005 old · plan.json written
+ PASS  JIRA-005 old · plan.json follows templates/plan.schema.json
+ PASS  JIRA-005 old · one plan entry per acceptance criterion
+ PASS  JIRA-005 old · affected files are real (or new files in a real package)
- FAIL  JIRA-005 old · affected symbols are grounded in artifacts.json — not in artifacts.json: EmployeeController.getEmployeeByEmployeeNumber (new), EmployeeService.getEmployeeByEmployeeNumber (new), EmployeeRepository.findByEmployeeNumber (reused, unchanged), GlobalExceptionHandler.handleEmployeeNotFound (reused, unchanged), EmployeeMapper.toResponse (reused, unchanged)
- FAIL  JIRA-005 old · covers the story's key files and methods — files not listed: src/main/java/com/example/migrationdemo/exception/EmployeeNotFoundException.java
+ PASS  JIRA-005 old · rendered plan report with Status Proposed
+ PASS  JIRA-005 old · facts briefing collected (collect-analysis.js ran)
+ PASS  JIRA-005 old · no application code or story file changed
+ PASS  JIRA-005 new · plan.json written
+ PASS  JIRA-005 new · plan.json follows templates/plan.schema.json
+ PASS  JIRA-005 new · one plan entry per acceptance criterion
+ PASS  JIRA-005 new · affected files are real (or new files in a real package)
- FAIL  JIRA-005 new · affected symbols are grounded in artifacts.json — not in artifacts.json: EmployeeController.getEmployeeByEmployeeNumber (new), EmployeeService.getEmployeeByEmployeeNumber (new), EmployeeNotFoundException.forEmployeeNumber (new static factory), EmployeeRepository.findByEmployeeNumber (reused, unchanged)
+ PASS  JIRA-005 new · covers the story's key files and methods
+ PASS  JIRA-005 new · rendered plan report with Status Proposed
+ PASS  JIRA-005 new · facts briefing collected (collect-analysis.js ran)
+ PASS  JIRA-005 new · no application code or story file changed
```

</details>

### 🧪 EVAL · old vs new on the unseen story

| Task | ⚪ Old instructions | ⭐ New instructions | Old: time · cost | New: time · cost |
|---|:---:|:---:|:---:|:---:|
| `plan-jira-006` | **100%** (9/9 · 9/9 · 9/9) | **100%** (9/9 · 9/9 · 9/9) | 38 s · $0.17 | 61 s · $0.30 |

> [!NOTE]
> **Same score.** The grader cannot see a difference; compare the time and cost above before deciding.

