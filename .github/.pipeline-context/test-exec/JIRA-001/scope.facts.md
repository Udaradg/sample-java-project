# Test Scope — JIRA-001

## Add pagination, sorting and filtering to the employee listing endpoint

_Facts collected by scripts/collect-scope.js on 2026-10-08T17:18:35.321Z. Design the test matrix from these facts — nothing here is a judgement._

| | |
|---|---|
| **Priority** | High |
| **Labels** | `api`, `performance`, `pagination` |
| **Development status** | Compiled |
| **Diff** | `docs/agent_output/03-development/dev_JIRA-001.diff` (fingerprint `f4cf2225e76f`) |
| **Plan** | docs/agent_output/02-story-analysis/plan_JIRA-001.md (Status Approved) |

## 1. Acceptance criteria — every one needs at least one executed test

| ID | Criterion (verbatim from the story) | Planned change |
|---|---|---|
| **AC1** | `GET /api/v1/employees` accepts optional query parameters `page` (0-based, default `0`) and `size` (default `20`, capped at `100` — a request for a larger size is clamped, not rejected). | Controller builds a PageRequest from page/size query params, defaulting each and clamping size to 100 before constructing the PageRequest. |
| **AC2** | `GET /api/v1/employees` accepts an optional `sort` query parameter in the form `field,direction` (e.g. `sort=lastName,asc`, `sort=salary,desc`), restricted to real `Employee` fields (`firstName`, `lastName`, `email`, `department`, `salary`, `createdAt`). An unknown field or direction returns `400 Bad Request` with the existing `ErrorResponse` shape (see `GlobalExceptionHandler`), not a 500. | Controller parses sort against a whitelist of {firstName, lastName, email, department, salary, createdAt} plus {asc, desc}; a mismatch throws IllegalArgumentException, mapped by a new GlobalExceptionHandler.handleIllegalArgument(...) to 400 using the existing ErrorResponse shape. |
| **AC3** | `GET /api/v1/employees` accepts optional `department` and `active` query parameters that filter the result set when present, and are ignored (no filter applied) when absent. | EmployeeService.getAllEmployees(...) builds a Specification<Employee> that adds a department-equals predicate only if department is supplied and an active-equals predicate only if active is supplied; EmployeeRepository extends JpaSpecificationExecutor<Employee> to support findAll(Specification, Pageable). |
| **AC4** | The response body changes from a bare JSON array to a page envelope carrying `content` (the list of `EmployeeResponse`), `page`, `size`, `totalElements`, and `totalPages`. | Introduce PageResponse<EmployeeResponse> {content, page, size, totalElements, totalPages}; EmployeeController.getAllEmployees returns PageResponse<EmployeeResponse> built from the Page<Employee> result via EmployeeMapper.toResponse. |
| **AC5** | Calling the endpoint with no query parameters at all still returns HTTP 200 with the first page (default size) rather than erroring — existing manual/API-doc examples keep working, just with a different response shape (see **Risks** below). | Default Pageable (page=0, size=20) and an empty/no-op Specification cover the no-params call through the same code path as filtered/sorted requests. |
| **AC6** | `/api/v1/employees/search` and `/api/v1/employees/high-earners` are unchanged by this story. | No changes to EmployeeController.searchByDepartment, EmployeeController.getHighEarners, or EmployeeService.searchByDepartment/findHighEarners. |

## 2. Out of scope — do not test these as requirements

- Paginating `/search` or `/high-earners` (candidates for a follow-up story).
- Cursor-based (as opposed to offset-based) pagination.
- Changing the default page size based on caller identity or role.

## 3. What changed

| File | Status | Kinds | +/- |
|---|---|---|---|
| `src/main/java/com/example/migrationdemo/controller/EmployeeController.java` | modified | controller | +46 / -2 |
| `src/main/java/com/example/migrationdemo/dto/PageResponse.java` | added | dto | +64 / -0 |
| `src/main/java/com/example/migrationdemo/exception/GlobalExceptionHandler.java` | modified | exception | +29 / -0 |
| `src/main/java/com/example/migrationdemo/repository/EmployeeRepository.java` | modified | repository | +2 / -1 |
| `src/main/java/com/example/migrationdemo/service/EmployeeService.java` | modified | service | +38 / -0 |
| `src/test/java/com/example/migrationdemo/controller/EmployeeControllerTest.java` | modified | test, controller | +10 / -1 |

### Endpoints in changed controllers

| Endpoint | Handler | Changed | New | Parameters | Returns |
|---|---|---|---|---|---|
| `POST /api/v1/employees` | createEmployee | no | no | request:EmployeeCreateRequest | EmployeeResponse |
| `GET /api/v1/employees` | getAllEmployees | **yes** | no | page:int=0?, size:int=20?, sort:String?, department:String?, active:Boolean? | PageResponse<EmployeeResponse> |
| `GET /api/v1/employees/{id}` | getEmployeeById | no | no | id:Long | EmployeeResponse |
| `PUT /api/v1/employees/{id}` | updateEmployee | no | no | id:Long, request:EmployeeUpdateRequest | EmployeeResponse |
| `DELETE /api/v1/employees/{id}` | deleteEmployee | no | no | id:Long | Void |
| `GET /api/v1/employees/search` | searchByDepartment | no | no | department:String | List<EmployeeResponse> |
| `GET /api/v1/employees/high-earners` | getHighEarners | no | no | salary:BigDecimal | List<EmployeeResponse> |

**Exception handlers added:** `IllegalArgumentException`

**Change flags:** controller, service, repository, dto, exception, test

## 4. Edge-case gaps from 04 — each needs a test case or a not_applicable reason

_No gaps reported (or 04 has not run)._

## 5. Plan risks and test hints

- **Risk 1:** Breaking response shape: GET /api/v1/employees changes from a bare JSON array to a page envelope, breaking any existing client or test (e.g. EmployeeControllerTest) that expects a bare array; there is no versioned API path to cushion this.
- **Risk 2:** The sort whitelist must be enforced before Spring Data builds a Sort from the raw string -- an unvalidated unknown property would surface as a PropertyReferenceException at query time and be caught only by the generic 500 handler, not the intended 400.
- **Risk 3:** Extending EmployeeRepository with JpaSpecificationExecutor<Employee> changes its declared interface; no new Maven dependency is required since spring-boot-starter-data-jpa already provides it.
- _Hint:_ Unit test: an unknown sort field or direction returns 400 with the existing ErrorResponse shape via GlobalExceptionHandler.
- _Hint:_ Unit test: department + active filters combine correctly against a mocked EmployeeRepository/Specification.
- _Hint:_ Unit test: a size param above 100 is clamped rather than rejected.
- _Hint:_ Controller test: calling the endpoint with no query params returns 200 with a page envelope (content/page/size/totalElements/totalPages).

## 6. Existing tests that reference the changed code

| Class | Methods | References |
|---|---|---|
| `com.example.migrationdemo.controller.EmployeeControllerTest` | 9 | EmployeeController, EmployeeService, /api/v1/employees |
| `com.example.migrationdemo.integration.EmployeeRepositoryIntegrationTest` | 5 | EmployeeRepository |
| `com.example.migrationdemo.service.EmployeeServiceTest` | 3 | EmployeeRepository, EmployeeService |

If the story intentionally changes behaviour one of these tests asserts, declare it in `expected_breaking_tests` with evidence from the story or plan. It is still reported — as a stale test the developer must update.

## 7. Recommended checks (hints, not requirements)

| Category | Suggestion | Why |
|---|---|---|
| functional | At least one executed test per acceptance criterion (positive + negative/boundary where the criterion has rules). | The story is only complete when every criterion is proven by a test that ran. |
| functional | Test the changed endpoints over HTTP with @SpringBootTest + @AutoConfigureMockMvc on the H2 "test" profile. | 1 endpoint(s) changed: GET /api/v1/employees |
| security | Unauthenticated and wrong-password calls to each changed endpoint return 401. | Every changed endpoint sits behind /api/** authentication. |
| security | Injection probes (SQL meta-characters, very long values) on new text parameters: sort, department. | User input reaching queries or ORDER BY must be rejected or bound, never interpreted. |
| reliability | Boundary values for numeric parameters: page, size (negative, zero, very large, non-numeric). | Numeric inputs need boundary and type-mismatch behaviour checked. |
| security | Error responses do not leak stack traces, SQL, or class names. | Changed endpoints can now produce new error paths. |
| reliability | Assert the error-response shape (ErrorResponse: status, error, message, path) for each new exception handler. | New handler(s): IllegalArgumentException |
| performance | Count SQL statements per request (Hibernate statistics) and assert paging/limits happen in the database (captured SQL). | Repository or query code changed, or the story is labelled performance. |
| performance | Seed a larger data set and record response time and payload size on old and new code. | Shows whether the change made the hot path faster or slower. |
| reliability | Repository behaviour against real Postgres via Testcontainers (requires: docker) when SQL is database-specific. | H2 is not Postgres; native queries and constraints can behave differently. |
| reliability | API compatibility: assert the response shape of every endpoint the story says must stay unchanged. | Existing endpoints were modified; untouched siblings must keep their contract. |
| regression | Check whether these existing tests are expected to break because of an intended change (declare them with evidence): EmployeeControllerTest, EmployeeRepositoryIntegrationTest, EmployeeServiceTest. | They reference the changed code. |

## 8. Environment

| Tool | Version |
|---|---|
| node | v24.15.0 |
| java | openjdk version "21.0.12.1" 2026-08-18 LTS |
| maven | Apache Maven 3.9.16 (2bdd9fddda4b155ebf8000e807eb73fd829a51d5) |
| docker | server 29.1.3 |
| platform | win32 x64 |

`docker` here only means the Docker CLI answered. Mark Testcontainers cases with `"requires": ["docker"]` and `@Testcontainers(disabledWithoutDocker = true)` so an unusable Docker shows as SKIPPED, not as a failure.

## What to write next

1. Write the test sources under `.github/.pipeline-context/test-exec/JIRA-001/tests/`, mirroring repository paths (for example `.github/.pipeline-context/test-exec/JIRA-001/tests/src/test/java/com/example/.../storytest/jira001/...Test.java`). Follow the reference.md of 05c (functional), 05d (security), 05e (performance) and 05f (reliability).
2. Write `.github/.pipeline-context/test-exec/JIRA-001/test-matrix.json` per `.github/skills/05a-test-scope-planner/templates/test-matrix.schema.json`.
3. Run `node scripts/validate-matrix.js --story JIRA-001` — it must report 100% planned AC coverage before anything executes.
