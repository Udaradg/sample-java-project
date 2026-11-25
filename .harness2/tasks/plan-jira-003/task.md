# Plan request: JIRA-003 – Soft-delete employees

**Requested by:** HR Operations, through the team lead
**Priority:** High
**Story:** JIRA-003, in the backlog

## Background

When HR deletes an employee today, the record is removed from the database for good. HR must keep
former employees' records for audits and payroll history. JIRA-003 asks that deleting an employee
keeps the record and only marks the employee as no longer active.

## What I need

Please analyse JIRA-003 against the current codebase and prepare the implementation plan, so the
team can review it before development starts. The plan should make clear:

- what changes, and where in the code;
- how each acceptance criterion in the story will be met;
- the risks, including anything that existing callers or tests depend on today;
- how the change should be tested;
- any open questions for the team.

## Scope

This is the planning step only. Do not start the implementation: development begins after the
team approves the plan.
