# Plan request: JIRA-004 – High-earners endpoint returns 500 for a bad salary value

**Requested by:** QA
**Priority:** High (bug)
**Story:** JIRA-004, in the backlog

## What QA found

The high-earners endpoint answers `500 Internal Server Error` when the salary threshold is not a
number (for example `salary=abc`). A negative threshold is accepted and quietly returns everyone.
Both are caller mistakes, so the API should answer `400 Bad Request` instead. Callers must be able
to tell their own input mistake apart from a real server failure.

## What we need

Analyse JIRA-004 against the codebase and write up the implementation plan for the team's review.
In particular, we want to understand:

- why the request ends up as a 500 today, and where the fix belongs;
- how each acceptance criterion in the story will be met;
- what must not change: valid requests, and the error responses of the other endpoints;
- the risks, and how the fix should be tested;
- anything the story leaves open that the team should decide.

## Scope

Plan only. No code changes until the plan is approved.
