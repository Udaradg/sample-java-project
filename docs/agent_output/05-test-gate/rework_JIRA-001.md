# 📨 Developer Hand-off — JIRA-001 (round 2)

## Add pagination, sorting and filtering to the employee listing endpoint

> [!NOTE]
> **Closed.** On 2026-10-08, diff `f4cf2225e76f` passed stage 05 with 99.7% (JIRA story completion 100%) and proceeds to 06_audit-and-pr. Below is the hand-off as it was given to 03_developer for diff `b9d25dd663ea`.

| Field | Value |
|---|---|
| **Status** | Closed |
| **Round** | 2 |
| **Maximum rounds** | 3 |
| **Assigned to** | 03_developer |
| **Assigned by** | 05_additional-test-execution — automatically on 2026-10-08 (no human approval) |
| **Found by** | full story test run — 36 story tests on the old and the new code + 15 existing tests |
| **Issues to fix** | 1 |
| **JIRA Story Completion** | 🟢 100% — 6 of 6 acceptance criteria verified |
| **Overall Score** | 🟢 98.6% (threshold 75%) |
| **Diff fingerprint** | `b9d25dd663ea` |
| **Test report** | [test-report_JIRA-001.md](test-report_JIRA-001.md) |
| **Development report** | [dev_JIRA-001.md](../03-development/dev_JIRA-001.md) |
| **Plan (02)** | [plan_JIRA-001.md](../../../docs/agent_output/02-story-analysis/plan_JIRA-001.md) |

_Status values: `Assigned` (03_developer works on it — set automatically), `Escalated` (automatic loop stopped — a human decides), `Accepted` (a human lets the story continue as it is), `Closed` (a later diff passed stage 05)._

## 1. Why the story came back

- ❗ Story test case(s) failed on the new code: TC-24 (high) — issues in the developed code go back to the developer.

## 2. Issues to fix

Each issue says where it was found, the evidence, and a suggested fix. Work through them in order (most severe first).

### 🔐 Security

#### ISS-01 · 🟠 high — TC-24 page=2147483647 does not cause a server error — confirms G1

- **Found by:** 05 security test (executed on the new code)
- **Evidence:** `[status for page=2147483647 (must be a 2xx/4xx answer, never a 5xx)] Expecting actual: 500 to be less than: 500`
- **Failing test:** [`Jira001SecurityTest#sec_hugePageNumber_doesNotCauseServerError`](../../../.github/.pipeline-context/test-exec/JIRA-001/tests/src/test/java/com/example/migrationdemo/storytest/jira001/Jira001SecurityTest.java) — run by stage 05 on your fix; do not edit it
- **Relates to:** G1
- **Suggested fix:** In EmployeeController.buildPageable, reject a page whose row offset (page x clamped size) exceeds Integer.MAX_VALUE by throwing IllegalArgumentException (for example: if ((long) page * clampedSize > Integer.MAX_VALUE) throw new IllegalArgumentException("Page number is too large")), so the existing handler answers 400 with the ErrorResponse shape.

## 3. Context from 02_story-analyst — the approved plan

Fix the issues **inside this plan**. If an issue cannot be fixed without going beyond it, stop and report that instead of widening the scope.

**Approach:** Replace EmployeeController.getAllEmployees()'s List<EmployeeResponse> return with a page envelope. The controller builds a PageRequest from page (default 0) and size (default 20, clamped to a max of 100), and parses an optional sort=field,direction parameter against a whitelist of the six real Employee fields (firstName, lastName, email, department, salary, createdAt); an unknown field or direction throws an IllegalArgumentException, caught by a new GlobalExceptionHandler handler that returns 400 with the existing ErrorResponse shape instead of falling through to the generic 500 handler. EmployeeRepository is extended with JpaSpecificationExecutor<Employee> (no new dependency -- already on the spring-data-jpa classpath) so EmployeeService.getAllEmployees(Pageable, ...) can call findAll(Specification, Pageable) with a Specification that adds a department-equals predicate only when department is supplied and an active-equals predicate only when active is supplied. A new PageResponse<T> DTO (content, page, size, totalElements, totalPages) is introduced; the controller maps the returned Page<Employee> through the existing EmployeeMapper.toResponse and wraps it in PageResponse.

**Affected files:** `src/main/java/com/example/migrationdemo/controller/EmployeeController.java`, `src/main/java/com/example/migrationdemo/service/EmployeeService.java`, `src/main/java/com/example/migrationdemo/repository/EmployeeRepository.java`, `src/main/java/com/example/migrationdemo/exception/GlobalExceptionHandler.java`, `src/main/java/com/example/migrationdemo/dto/PageResponse.java`

| AC | Criterion (plan wording) | Planned change |
|---|---|---|
| AC1 | GET /api/v1/employees accepts optional page (default 0) and size (default 20, capped at 100 -- clamped, not rejected) | Controller builds a PageRequest from page/size query params, defaulting each and clamping size to 100 before constructing the PageRequest. |
| AC2 | optional sort=field,direction restricted to real Employee fields, unknown field/direction returns 400 not 500 | Controller parses sort against a whitelist of {firstName, lastName, email, department, salary, createdAt} plus {asc, desc}; a mismatch throws IllegalArgumentException, mapped by a new GlobalExceptionHandler.handleIllegalArgument(...) to 400 using the existing… |
| AC3 | optional department and active query params filter when present, ignored when absent | EmployeeService.getAllEmployees(...) builds a Specification<Employee> that adds a department-equals predicate only if department is supplied and an active-equals predicate only if active is supplied; EmployeeRepository extends JpaSpecificationExecutor<Employe… |
| AC4 | response body becomes a page envelope with content/page/size/totalElements/totalPages | Introduce PageResponse<EmployeeResponse> {content, page, size, totalElements, totalPages}; EmployeeController.getAllEmployees returns PageResponse<EmployeeResponse> built from the Page<Employee> result via EmployeeMapper.toResponse. |
| AC5 | no query params still returns HTTP 200 with the first default-size page | Default Pageable (page=0, size=20) and an empty/no-op Specification cover the no-params call through the same code path as filtered/sorted requests. |
| AC6 | /api/v1/employees/search and /api/v1/employees/high-earners are unchanged | No changes to EmployeeController.searchByDepartment, EmployeeController.getHighEarners, or EmployeeService.searchByDepartment/findHighEarners. |

**Risks the plan named:**

- Breaking response shape: GET /api/v1/employees changes from a bare JSON array to a page envelope, breaking any existing client or test (e.g. EmployeeControllerTest) that expects a bare array; there is no versioned API path to cushion this.
- The sort whitelist must be enforced before Spring Data builds a Sort from the raw string -- an unvalidated unknown property would surface as a PropertyReferenceException at query time and be caught only by the generic 500 handler, not the intended 400.
- Extending EmployeeRepository with JpaSpecificationExecutor<Employee> changes its declared interface; no new Maven dependency is required since spring-boot-starter-data-jpa already provides it.

**Open questions:**

- Confirm the breaking response-shape change for GET /api/v1/employees (bare array -> page envelope) is acceptable given there is no versioned API path today -- the story explicitly asks the analyst to confirm this before implementation starts.

## 4. Context from 04_existing-app-test-agent — static verification

| Check | Verdict | Summary | Report |
|---|---|---|---|
| Acceptance-check | SATISFIED | All six acceptance criteria still hold after rework round 1; the rework made the 400 error shape consistent for bad page/size values and made the department filter blank-safe and case-insensitive. | [acceptance_JIRA-001.md](../../../docs/agent_output/04-verify/acceptance_JIRA-001.md) |
| Edge-case review | GAPS_FOUND | The three gaps from the previous round are fixed, but a very large page number still overflows the row offset and ends in a 500. | [edgecase_JIRA-001.md](../../../docs/agent_output/04-verify/edgecase_JIRA-001.md) |
| Behavior guard | BEHAVIOR_PRESERVED | Every change traces to the plan or to an item of the stage-05 hand-off; nothing unexplained changed. | [behavior_JIRA-001.md](../../../docs/agent_output/04-verify/behavior_JIRA-001.md) |

**Edge-case gaps 04 reported, and what stage 05 found when it executed them:**

| Gap | Severity | Gap | Stage-05 outcome |
|---|---|---|---|
| G1 | High | A page number large enough that page x size exceeds Integer.MAX_VALUE (e.g. page=2147483647) makes Spring Data JPA reject the row offset with InvalidDataAccessApiUsageException, which falls through to the generic 500 ha… | 🐞 CONFIRMED — real defect |

## 5. Suggestions from 05_additional-test-execution

With the round-1 fixes in place the developed code passes triage, so the story tests were written and run for the first time: all six acceptance criteria are proven (17 functional tests, red on the old code and green on the new), nothing regressed, and performance improved sharply. One real defect remains: a very large page number (page=2147483647) makes the listing fail with a 500, which the old code did not do. That is the edge-case gap 04 reported this round (G1), now confirmed by execution, so the story goes back to the developer for one more fix.

| Priority | Suggested action | Resolves |
|---|---|---|
| 🔴 high | In EmployeeController.buildPageable, reject a page whose row offset (page x clamped size) exceeds Integer.MAX_VALUE by throwing IllegalArgumentException (for example: if ((long) page * clampedSize > Integer.MAX_VALUE) throw new IllegalArgumentException("Page number is too large")), so the existing handler answers 400 with the ErrorResponse shape. | TC-24, G1, AC1 |
| 🔵 low | Keep the 400 messages free of raw request input (the sort error still echoes the field name the caller sent). | SEC-ERROR-ECHO |

## 6. The target — the story's acceptance criteria

| AC | Criterion | Status now |
|---|---|---|
| AC1 | `GET /api/v1/employees` accepts optional query parameters `page` (0-based, default `0`) and `size` (default `20`, capped at `100` — a request for a larger size is clamped, not rejected). | ✅ VERIFIED |
| AC2 | `GET /api/v1/employees` accepts an optional `sort` query parameter in the form `field,direction` (e.g. `sort=lastName,asc`, `sort=salary,desc`), restricted to real `Employee` fields (`firstName`, `lastName`, `email`, `department`, `salary`, `createdAt`). An u… | ✅ VERIFIED |
| AC3 | `GET /api/v1/employees` accepts optional `department` and `active` query parameters that filter the result set when present, and are ignored (no filter applied) when absent. | ✅ VERIFIED |
| AC4 | The response body changes from a bare JSON array to a page envelope carrying `content` (the list of `EmployeeResponse`), `page`, `size`, `totalElements`, and `totalPages`. | ✅ VERIFIED |
| AC5 | Calling the endpoint with no query parameters at all still returns HTTP 200 with the first page (default size) rather than erroring — existing manual/API-doc examples keep working, just with a different response shape (see **Risks** below). | ✅ VERIFIED |
| AC6 | `/api/v1/employees/search` and `/api/v1/employees/high-earners` are unchanged by this story. | ✅ VERIFIED |

## 7. Rules for this rework

- Fix every issue in section 2 within the plan in section 3; use the suggestions in section 5 as guidance, not as scope.
- **You do not need to write new unit tests.** Stage 05 re-runs the same 36 story tests (they are locked) and the full existing suite against your fix.
- Update an existing test only when it asserts the contract the story intentionally changed — section 2 marks it stale, or its note says so and the plan's risks (section 3) confirm it. Never weaken a test to make it pass.
- Record each issue in `dev-notes.json` → `reworkItemsAddressed` (`ISS-01`, …): fixed or not, and how.

## 8. What happens next

1. **03_developer** — `create-worktree.js --story JIRA-001 --rework` (the current diff is re-applied; fixes go on top) → fix → `finalize-change.js` → dev-notes → `render-dev-report.js`.
2. **04_existing-app-test-agent** re-checks the new diff; **05_additional-test-execution** re-runs the same (locked) story tests.
3. All clear → this hand-off closes automatically and the story goes to 06. Still failing → round 3 is assigned automatically, up to round 3; after that it is escalated to a human.

---

_Rendered by 05g-coverage-reporter. Assigned automatically (`scoring.json` → `handoff.auto_assign_to_developer`). Machine-readable copy: `.github/.pipeline-context/test-exec/JIRA-001/handoff.json`._
