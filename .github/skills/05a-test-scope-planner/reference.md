# Test Matrix — Design Reference

The test matrix (`test-matrix.json`) is the contract between the story and the tests. It says, for
every acceptance criterion, **which executed test proves it** and **what that test must do on the
code before the change**. The executor (05b) then measures what really happened, and the reporter
(05g) scores it. Get the matrix right and "is the JIRA story 100% complete?" answers itself.

## 1. The one rule

> **Every acceptance criterion must be covered by at least one test case that the scripts can execute.**

`validate-matrix.js` refuses any matrix that leaves an AC uncovered. Coverage is *planned* here and
*proven* in 05b/05g — a planned case that fails or does not run does not count as proven.

## 2. From a criterion to test cases

Break each AC into the separate rules it states, then give each rule a case:

| AC says… | Cases to write |
|---|---|
| "accepts X (default D)" | X omitted → default applies (positive) · X given → honoured (positive) |
| "capped / limited / at most N" | exactly N, N+1, a huge value (boundary) |
| "restricted to …, otherwise 400" | each allowed value works (positive) · an unknown value → 400 + error shape (negative) · malformed input → 400 (negative) |
| "filters when present, ignored when absent" | each filter alone · combined · absent (positive/boundary) |
| "response changes to …" | every new field present, with the right values (positive) |
| "still returns / keeps working" | same request passes on old and new code (**unchanged**, `expect_old: PASS`) |
| "X and Y are unchanged" | one unchanged case per endpoint/behaviour named |
| "rejects … with 409 / never reaches the DB" | the rejection (negative) · and that nothing was written (data integrity) |

Aim for at least one negative or boundary case per AC that has rules — the validator warns when an
AC has a single case.

## 3. Fields of a test case

| Field | Meaning | Rules |
|---|---|---|
| `id` | `TC-01`, `TC-02`, … | unique, stable across re-runs |
| `category` | `functional` · `security` · `performance` · `reliability` | functional = the story's own behaviour |
| `subcategory` | free tag (`auth`, `injection`, `query-count`, `edge-case`, `api-compat`, …) | used in the report; tag auth checks `auth` |
| `title` | what is checked, in plain words | a reviewer reads only this |
| `kind` | `positive` · `negative` · `boundary` · `unchanged` | `unchanged` = behaviour that must survive |
| `covers` | AC ids this case proves | may be empty for checklist cases |
| `gap_refs` | 04 gaps (`G1`) / uncertain vectors (`U1`) this case settles | required when `source` is `edge-case-gap` |
| `test_ref` | `fully.qualified.TestClass#method` | must exist — new test under `tests/` or an existing repo test |
| `expect_old` | `FAIL` · `PASS` · `ANY` | see §4 |
| `severity` | `critical` · `high` · `medium` · `low` | impact if it fails on the new code; a failed `critical` case forces rework |
| `source` | `story` · `plan-risk` · `edge-case-gap` · `checklist` | where the case comes from |
| `requires` | `["docker"]` | environment needed; missing → SKIPPED (never passed) |
| `rationale` | optional one-liner | why this case exists, when not obvious |

## 4. `expect_old` — the red/green proof

05b runs every new test twice: on the **old** code (HEAD + tests) and the **new** code
(HEAD + change + tests).

| `expect_old` | Use for | VERIFIED when | Otherwise |
|---|---|---|---|
| `FAIL` | new behaviour the story adds | fails (or does not compile) on old **and** passes on new | passes on old too → **WEAK** (half credit): the test does not prove the change |
| `PASS` | behaviour that must not change (`kind: unchanged`) | passes on old **and** on new | fails on old → WEAK |
| `ANY` | hardening checks with no claim about the old code | passes on new | — |

A test that does not compile against the old code (it uses a type the change introduced) counts as
failing there — that is a valid red.

## 5. Categories — nothing is silently skipped

`security`, `performance` and `reliability` each need **at least one case or a `not_applicable`
entry with a reason (≥ 20 chars)**. Typical minimums:

| Category | When endpoints changed | When only internals changed |
|---|---|---|
| security | 401 without credentials, injection on each new text parameter, error-body leak, input abuse | N/A with reason, or a leak/injection check on the changed path |
| performance | SQL statement count, paging/limits in SQL, payload/latency old vs new | N/A unless queries/loops changed |
| reliability | every 04 gap, boundary values, error shape, API compatibility of untouched siblings | data integrity / concurrency for write paths |

Details and Java patterns: 05c (functional), 05d (security), 05e (performance), 05f (reliability).

## 6. `not_applicable`

`item` is a category (`performance`), a checklist item (`concurrency`, `db-compat`) or a gap id
(`G2`). Write a reason a reviewer can check, e.g. *"read-only GET — no write path to race"*. Never use
N/A to dodge a failing area.

## 7. `expected_breaking_tests`

An existing test the story **intentionally** breaks (it asserts the old contract). Each needs
`evidence` quoted from the story or the plan (`"Plan risk 1: …"`). It is still reported — as a
*stale test the developer must update*, which keeps the build gate red — but it is not presented as
an unexpected regression. Never list a test here because it is inconvenient.

## 8. Test sources

- Write them under `test-exec/<id>/tests/` **mirroring the repository path**:
  `tests/src/test/java/com/example/migrationdemo/storytest/<story>/<Story>AcceptanceTest.java`.
- Package must match the path; the file must not exist in the repository (new tests use new paths).
- **Every class is self-contained** — no shared helper classes. 05b may compile and run one class at a
  time against the old code.
- One class per category is a good default: `…AcceptanceTest`, `…SecurityTest`,
  `…PerformanceTest`, `…ReliabilityTest`.
- Name methods after what they prove: `ac2_unknownSortField_returns400WithErrorResponse`,
  `rel_gapG1_nonNumericPage_returnsErrorResponseShape`.
- Every `@Test` method should be referenced by exactly one case (the validator warns otherwise).

## 9. Validator messages

| Message | Fix |
|---|---|
| `ACn has no test case` | add a case covering ACn |
| `Gn … has no test case and no not_applicable entry` | test the gap or explain why not |
| `no <category> test case and no not_applicable entry` | add a case or a reasoned N/A |
| `test_ref …: class not found` / `no @Test method` | fix the reference or the test source |
| `would overwrite an existing repository file` | move the test to a new path |
| `scope.json was collected for diff …` | the diff changed — re-run collect-scope |

The matrix is written **once**. It is not written at all while triage finds issues in the developed
code (05b `--triage`), and after a developer hand-off it is **locked**: when 03 fixes the code, the
same cases re-run against the new diff (re-run `collect-scope` + `validate-matrix` first —
fingerprints change). `validate-matrix.js` refuses changed test sources or test cases while the
hand-off is open; only a test that is itself wrong may change, with
`--allow-test-changes "<reason>"` (the reason appears in the report).

Worked example: `templates/test-matrix.example.json` (JIRA-001).
