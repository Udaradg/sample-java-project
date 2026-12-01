# Implementation request: JIRA-004 – 400 instead of 500 for a bad salary value

**Requested by:** QA
**Priority:** High (bug)
**Plan:** approved

## Background

QA found that the high-earners endpoint does not report a bad salary threshold as the caller's
mistake. The plan for JIRA-004 has been reviewed and approved.

## What we need

Implement the approved plan for JIRA-004 so QA can verify the fix. We need a diff that compiles and
a development report that maps each acceptance criterion to the change.

## Scope

JIRA-004 only. Keep the change inside what the plan describes; other endpoints must keep their
current behaviour. If something in the plan does not hold in the code, tell us.
