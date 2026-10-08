---
name: 05d-security-tester
description: 'Security testing for the section a JIRA story changed: executed security tests (authentication, injection through new inputs, input abuse, error-body leaks, data exposure) plus a deterministic static scan of the lines the change added and a note of pre-existing security posture. Use when checking a story for security issues, writing security test cases, or scanning a change for risky code.'
argument-hint: 'A story id such as JIRA-001, or --all'
---

# Security Tester

Two halves, both scoped to **what the story changed**:

1. **Executed security tests** — written by the agent (category `security` in the matrix), run by 05b.
2. **Static scan** — `scripts/scan-security.js` applies `rules.json` to every line the diff added
   (scored), and to the application's existing configuration (pre-existing posture, information only).

## Files

| Path | Purpose |
|---|---|
| `scripts/scan-security.js` | Static scan → `.github/.pipeline-context/test-exec/<id>/security-scan.json` |
| `rules.json` | Externalized rules: diff rules (scored), posture rules (info), dependency rule |
| `reference.md` | The security checklist per kind of change, attack-input catalogue, Java patterns, severity guide |

Uses the shared library in `05a-test-scope-planner/scripts/lib/test-context.js`. Zero dependencies.

## Procedure

```powershell
cd .github/skills/05d-security-tester
node scripts/scan-security.js --story JIRA-001     # after 05b, so new dependencies are included
```

## Scoring (applied by 05g)

Security score = executed security cases × 0.7 + static score × 0.3, where the static score starts at
100 and loses 50/25/10/3 per critical/high/medium/low finding **in the change**. A new critical or
high finding forces a rework recommendation. Pre-existing posture is never scored.

## Constraints

- Report findings; never fix application code.
- Never mark a pre-existing issue as caused by the change, or the other way round.
- Change `rules.json` deliberately (it is policy), not to silence a finding on one story.
