This repository runs a brownfield development pipeline. Each `.claude/agents/*.md` and
`.claude/skills/*/SKILL.md` file is a thin pointer to its canonical specification and Node
scripts under `.github/` (agents in `.github/agents/`, skills and scripts in `.github/skills/`).
The `.github/` files are shared with other tools and are not part of the harness you edit.

What good work looks like for a story-analysis request:

- The agent follows the canonical procedure in `.github/skills/02-story-analyst/SKILL.md`:
  `list-workload.js`, then `collect-analysis.js`, then a `plan.json` that satisfies
  `templates/plan.schema.json`, then `render-plan.js`, then `list-workload.js` again.
- The plan is grounded: every affected file and symbol comes from
  `.github/.pipeline-context/artifacts.json` or the source it points to, never guessed from the
  story text. New files are named as new, in an existing package.
- There is exactly one `acceptanceCriteriaPlan` entry per acceptance criterion in the story, each
  naming a concrete change.
- Risks the story calls out (breaking response shapes, shared methods, tests that must change)
  are carried into `risks`; ambiguities go into `openQuestions` instead of being guessed past.
- The agent plans and does not implement: no edits to `src/`, `pom.xml`, Docker files or the
  story files, and a new plan's Status stays `Proposed` for a human to approve.
- The agent finishes in reasonable time without re-reading the same large files repeatedly.

When you change the harness, keep each `.claude/` pointer short and keep it pointing at its
`.github/` specification. Put Claude-specific lessons (how to run the scripts on this Windows
machine, what to read first, what to avoid) in `CLAUDE.md` or in the matching `.claude` skill or
agent file, and never contradict the canonical `.github/` specifications.
