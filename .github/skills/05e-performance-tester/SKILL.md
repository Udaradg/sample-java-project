---
name: 05e-performance-tester
description: 'Performance testing for the section a JIRA story changed: SQL statement counts (N+1), proof that paging/limits happen in the database, payload size and latency measured on the old code and the new code with explicit budgets. Use when checking a story for performance issues, writing performance test cases, or comparing old vs new performance.'
argument-hint: 'A story id such as JIRA-001'
---

# Performance Tester

Performance evidence that is **comparative and repeatable**: every measurement is taken on the old
code and on the new code in the same run (05b red vs green), so machine noise cancels out and a
regression shows as a regression.

Knowledge skill: the agent writes the tests (category `performance`), 05b runs them and collects the
metrics files, 05g compares old vs new.

## Files

| Path | Purpose |
|---|---|
| `reference.md` | When performance tests are required, Hibernate statistics + SQL capture, payload/latency patterns, the metrics contract, budgets |

## Rules

- Required when the change touches queries, repositories, entities, loops over data, or the story is
  labelled performance — otherwise declare `performance` not applicable with a reason.
- Every measurement is written to `target/test-metrics/` **before** its assertion.
- Every assertion has an explicit **budget**, recorded with the metric.
- Performance tests get their own Spring context and their own H2 database.
- Never raise a budget after seeing a failure to make it pass.
