# JIRA-006 — Let department search return only active employees

| Field | Value |
|---|---|
| **Type** | Story (Enhancement) |
| **Priority** | Medium |
| **Status** | Ready for Development |
| **Component** | `employee-service` — `EmployeeController`, `EmployeeService` |
| **Reported by** | Product Owner |
| **Reported on** | 2026-10-23 |
| **Labels** | `api`, `search` |

## Summary

`GET /api/v1/employees/search?department=...` returns every employee in a department, active or
not. The team directory only wants people who still work here. The service already has
`EmployeeService.findActiveEmployeesByDepartment(String)` (backed by the JPQL query
`EmployeeRepository.findActiveEmployeesByDepartment`), but no endpoint calls it.

## Description

As a directory UI developer, I want to ask the department search for active employees only, so
that former employees do not appear in the team directory.

## Acceptance Criteria

1. `GET /api/v1/employees/search` accepts an optional boolean query parameter `activeOnly`,
   default `false`.
2. With `activeOnly=true`, the endpoint returns only active employees in the department, using the
   existing `EmployeeService.findActiveEmployeesByDepartment(...)`.
3. Without `activeOnly`, or with `activeOnly=false`, the endpoint behaves exactly as today
   (all employees in the department, matched case-insensitively).
4. The `department` parameter stays required, and the response shape stays a JSON array of
   `EmployeeResponse`.
5. An `activeOnly` value that is not a boolean (for example `activeOnly=maybe`) returns
   `400 Bad Request`, not `500`.

## Out of Scope

- Paginating the search endpoint.
- Searching by fields other than department.
- Changing the existing JPQL query.

## Risks / Notes for Implementation

- Both service methods already exist; this is a controller change plus tests.
- Check how a boolean type-mismatch is handled today before promising a `400`: the catch-all
  handler in `GlobalExceptionHandler` turns unknown exceptions into `500`.
