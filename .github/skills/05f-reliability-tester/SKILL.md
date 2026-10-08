---
name: 05f-reliability-tester
description: 'Reliability and compatibility testing for the section a JIRA story changed: turns every 04 edge-case gap into an executed test, checks boundary values and error-response consistency, API compatibility of untouched endpoints, data integrity of write paths, concurrency, database compatibility (Testcontainers) and application startup. Use when testing edge cases, integration behaviour, backward compatibility or robustness of a story.'
argument-hint: 'A story id such as JIRA-001'
---

# Reliability Tester

Everything beyond "the happy path works": the edges the plan did not cover, the contracts other
callers depend on, and the behaviour of writes under failure and concurrency.

Knowledge skill: the agent writes the tests (category `reliability`), 05b runs them, 05g scores them
and settles each 04 gap as **CONFIRMED** (the test fails on the new code — a real defect) or
**NOT REPRODUCED** (it passes — the behaviour is correct).

## Files

| Path | Purpose |
|---|---|
| `reference.md` | Gap-to-test rules and patterns for edge cases, error shape, API compatibility, data integrity, concurrency, DB compatibility and startup |

## Rules

- Every 04 gap (`G#`) gets a test case with `gap_refs`, or a reasoned `not_applicable` entry.
- Write a gap test so it **passes only when the gap is fixed** — assert the correct behaviour.
- Pick the checks that apply to the change (table in reference.md §1); declare the rest not applicable with a reason.
- Tests needing Docker carry `"requires": ["docker"]` and `@Testcontainers(disabledWithoutDocker = true)`.
