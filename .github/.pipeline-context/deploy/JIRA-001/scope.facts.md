# Stage-06 scope — JIRA-001: Add pagination, sorting and filtering to the employee listing endpoint

_Facts only, collected 2026-10-11T05:10:42.730Z. Diff fingerprint `f4cf2225e76f` — copy it into load-plan.json._

## Gate

- Stage 05: **PROCEED** ([report](../../../../docs/agent_output/05-test-gate/test-report_JIRA-001.md))
- Rework rounds used so far (05 + 06 share one limit): 2 of 3

## Story

Priority: High

- AC1: `GET /api/v1/employees` accepts optional query parameters `page` (0-based, default `0`) and `size` (default `20`, capped at `100` — a request for a larger size is clamped, not rejected).
- AC2: `GET /api/v1/employees` accepts an optional `sort` query parameter in the form `field,direction` (e.g. `sort=lastName,asc`, `sort=salary,desc`), restricted to real `Employee` fields (`firstName`, `lastName`, `email`, `department`, `salary`, `createdAt`). An unknown field or direction returns `400 Bad Request` with the existing `ErrorResponse` shape (see `GlobalExceptionHandler`), not a 500.
- AC3: `GET /api/v1/employees` accepts optional `department` and `active` query parameters that filter the result set when present, and are ignored (no filter applied) when absent.
- AC4: The response body changes from a bare JSON array to a page envelope carrying `content` (the list of `EmployeeResponse`), `page`, `size`, `totalElements`, and `totalPages`.
- AC5: Calling the endpoint with no query parameters at all still returns HTTP 200 with the first page (default size) rather than erroring — existing manual/API-doc examples keep working, just with a different response shape (see **Risks** below).
- AC6: `/api/v1/employees/search` and `/api/v1/employees/high-earners` are unchanged by this story.

## Plan approach (02)

Replace EmployeeController.getAllEmployees()'s List<EmployeeResponse> return with a page envelope. The controller builds a PageRequest from page (default 0) and size (default 20, clamped to a max of 100), and parses an optional sort=field,direction parameter against a whitelist of the six real Employee fields (firstName, lastName, email, department, salary, createdAt); an unknown field or direction throws an IllegalArgumentException, caught by a new GlobalExceptionHandler handler that returns 400 with the existing ErrorResponse shape instead of falling through to the generic 500 handler. EmployeeRepository is extended with JpaSpecificationExecutor<Employee> (no new dependency -- already on the spring-data-jpa classpath) so EmployeeService.getAllEmployees(Pageable, ...) can call findAll(Specification, Pageable) with a Specification that adds a department-equals predicate only when department is supplied and an active-equals predicate only when active is supplied. A new PageResponse<T> DTO (content, page, size, totalElements, totalPages) is introduced; the controller maps the returned Page<Employee> through the existing EmployeeMapper.toResponse and wraps it in PageResponse.

## Diff

`docs/agent_output/03-development/dev_JIRA-001.diff`

- modified `src/main/java/com/example/migrationdemo/controller/EmployeeController.java` (+46/-2)
- added `src/main/java/com/example/migrationdemo/dto/PageResponse.java` (+64/-0)
- modified `src/main/java/com/example/migrationdemo/exception/GlobalExceptionHandler.java` (+29/-0)
- modified `src/main/java/com/example/migrationdemo/repository/EmployeeRepository.java` (+2/-1)
- modified `src/main/java/com/example/migrationdemo/service/EmployeeService.java` (+38/-0)
- modified `src/test/java/com/example/migrationdemo/controller/EmployeeControllerTest.java` (+10/-1)

## Endpoints in the patched code

| Verb | Path | Changed | Params |
|---|---|---|---|
| POST | `/api/v1/employees` | — | RequestBody:request |
| GET | `/api/v1/employees` | ✏️ changed | RequestParam:page?, RequestParam:size?, RequestParam:sort?, RequestParam:department?, RequestParam:active? |
| GET | `/api/v1/employees/{id}` | — | PathVariable:id |
| PUT | `/api/v1/employees/{id}` | — | PathVariable:id, RequestBody:request |
| DELETE | `/api/v1/employees/{id}` | — | PathVariable:id |
| GET | `/api/v1/employees/search` | — | RequestParam:department |
| GET | `/api/v1/employees/high-earners` | — | RequestParam:salary |

Every **changed or new** endpoint must be exercised by a load-plan step, or listed in `not_load_tested` with a reason.

## Deployment

- App: `http://localhost:18080` (host) / `http://app:8080` (k6 inside the compose network). Health: `/actuator/health`.
- Database: PostgreSQL, **reused volume `sample-java-project_postgres_data`** — existing rows must not be changed. Mutating steps may only touch rows the flow created; POST bodies need `{{uniq}}`-prefixed unique values, and `cleanup` must name the table/columns that hold them.
- Auth: HTTP Basic (demo) is sent unless a step sets "auth": false.

## Load profile and budgets (deploy.json — not editable by the agent)

- 20 virtual users split by flow weight; ramp 15s → steady 60s → ramp-down 10s.
- **Errors → developer:** server errors ≤ 0, transport errors ≤ 0, unexpected status rate ≤ 0.01, no container restart, no new ERROR/exception log lines.
- **Warnings only (07 score):** p95 < 500 ms, p99 < 1500 ms, throughput ≥ 20 req/s.

## Next

Write `load-plan.json` per `templates/load-plan.schema.json`, then `node scripts/validate-load-plan.js --story JIRA-001`.
