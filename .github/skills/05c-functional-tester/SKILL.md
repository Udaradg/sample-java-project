---
name: 05c-functional-tester
description: 'How to turn every JIRA acceptance criterion into executed functional tests for this Spring Boot service — real application over HTTP on the H2 test profile, red/green proof against the old code, unchanged-behaviour checks. Use when writing story acceptance tests, deciding how to test an acceptance criterion, or checking that a story is 100% covered.'
argument-hint: 'A story id such as JIRA-001'
---

# Functional Tester

The heart of stage 05: **one or more executed tests per acceptance criterion**, so "is the JIRA story
100% complete?" is answered by evidence, not by reading the code.

This skill is knowledge, not scripts. The agent writes the tests; 05b runs them; 05g scores them.

## Files

| Path | Purpose |
|---|---|
| `reference.md` | Decomposing ACs into cases, the Spring Boot test template for this repo, a MockMvc/jsonPath cookbook, pitfalls |

## Where the tests go

`.github/.pipeline-context/test-exec/<id>/tests/src/test/java/com/example/migrationdemo/storytest/<story>/<Story>AcceptanceTest.java`
— referenced from `test-matrix.json` as `category: "functional"` cases (see 05a reference.md).

## Rules

- Every AC gets at least one case; ACs with rules (limits, validation, filters) also get negative/boundary cases.
- New behaviour: `expect_old: "FAIL"`. Behaviour the story says must not change: `kind: "unchanged"`, `expect_old: "PASS"`.
- Test the **real application** (`@SpringBootTest` + `@AutoConfigureMockMvc` + `@ActiveProfiles("test")`)
  for anything visible over HTTP or in the database. Use Mockito unit tests only for pure logic.
- Assert what the AC says, from the story text — not what the implementation happens to do.
- Each test class is self-contained (no shared helpers) and seeds its own data.
- Never edit an existing test. If the story breaks one on purpose, declare it in `expected_breaking_tests`.
