# JIRA-004 — Return 400 instead of 500 for an invalid high-earners salary threshold

| Field | Value |
|---|---|
| **Type** | Bug |
| **Priority** | High |
| **Status** | Ready for Development |
| **Component** | `employee-service` — `EmployeeController`, `GlobalExceptionHandler` |
| **Reported by** | QA |
| **Reported on** | 2026-10-21 |
| **Labels** | `api`, `validation`, `bug`, `error-handling` |

## Summary

`GET /api/v1/employees/high-earners?salary=...` takes a required `BigDecimal salary` parameter.
When a caller sends a value that is not a number (`salary=abc`), Spring raises a
`MethodArgumentTypeMismatchException`, which falls through to the catch-all
`@ExceptionHandler(Exception.class)` in `GlobalExceptionHandler` and comes back as
`500 Internal Server Error`. A negative threshold is accepted and silently returns everyone.
Both are caller mistakes and should be reported as `400 Bad Request`.

## Description

As an API consumer, I want a clear `400 Bad Request` when I pass an invalid salary threshold,
so that I can tell my own input mistake apart from a real server failure.

Today:

- `EmployeeController.getHighEarners(@RequestParam BigDecimal salary)` passes the value straight
  to `EmployeeService.findHighEarners(salary)`.
- `GlobalExceptionHandler` extends `ResponseEntityExceptionHandler` and maps
  `EmployeeNotFoundException` (404), `DuplicateEmployeeException` (409) and validation errors
  (400); any other exception becomes a generic 500.

## Acceptance Criteria

1. `GET /api/v1/employees/high-earners?salary=abc` returns `400 Bad Request` with the existing
   `ErrorResponse` body, naming the `salary` parameter in the message.
2. `GET /api/v1/employees/high-earners?salary=-1` returns `400 Bad Request` with the existing
   `ErrorResponse` body; `0` and any positive value are accepted.
3. A valid request (for example `salary=50000`) behaves exactly as today: `200 OK` with the same
   list of active employees above the threshold, highest salary first.
4. Other endpoints keep their current error behavior: `404` for an unknown id, `409` for a
   duplicate, `500` for a genuine server error.

## Out of Scope

- Making `salary` optional or giving it a default.
- Changing the high-earners query or its ordering.
- Reworking error handling for other endpoints.

## Risks / Notes for Implementation

- The new handler for type-mismatch errors must not swallow exceptions the catch-all 500 handler
  is meant for.
- `ResponseEntityExceptionHandler` already handles some request errors (for example a missing
  required parameter) with its own response shape; say in the plan whether a missing `salary`
  should also use `ErrorResponse`, or leave it as is.
