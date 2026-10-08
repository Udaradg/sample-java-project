---
name: 05a-test-scope-planner
description: "Collect a JIRA story's test scope and validate the test matrix so 100% of acceptance criteria are planned before anything runs. Use to start stage-05 testing or check a test plan covers every acceptance criterion."
argument-hint: "[JIRA-001]"
---

# Test Scope Planner

Canonical instructions, scripts and reference material are in `.github/skills/05a-test-scope-planner/`.

Read `.github/skills/05a-test-scope-planner/SKILL.md` and `reference.md` before acting. Collect scope with its scripts, design the matrix from the facts, and never execute a matrix that validate-matrix.js has not marked VALID with 100% planned AC coverage.