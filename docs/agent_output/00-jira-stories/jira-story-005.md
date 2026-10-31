# JIRA-005 — Look up an employee by employee number

| Field | Value |
|---|---|
| **Type** | Story (Enhancement) |
| **Priority** | Medium |
| **Status** | Ready for Development |
| **Component** | `employee-service` — `EmployeeController`, `EmployeeService`, `EmployeeRepository` |
| **Reported by** | Payroll Integration Team |
| **Reported on** | 2026-10-22 |
| **Labels** | `api`, `integration` |

## Summary

The payroll system identifies people by their employee number (for example `EMP-1042`), not by
our internal database id. Today it has to page through every employee to find one person. The
repository already has `EmployeeRepository.findByEmployeeNumber(String)`, used for the duplicate
check on create, but no endpoint exposes it.

## Description

As the payroll integration, I want to fetch one employee by their employee number, so that I can
sync a single record without downloading the whole roster.

## Acceptance Criteria

1. A new endpoint `GET /api/v1/employees/by-number/{employeeNumber}` returns `200 OK` with the
   matching employee as an `EmployeeResponse`, the same shape as `GET /api/v1/employees/{id}`.
2. When no employee has that number, the endpoint returns `404 Not Found` with the existing
   `ErrorResponse` body, and the message names the employee number that was not found.
3. The lookup reuses the existing `EmployeeRepository.findByEmployeeNumber(...)`; no new
   repository query is added.
4. The new path does not clash with the existing `GET /api/v1/employees/{id}` mapping: numeric ids
   keep working exactly as before.
5. Inactive employees are returned too (with `active` shown as `false`); this endpoint does not
   filter on `active`.

## Out of Scope

- Looking up several employee numbers in one request.
- Case-insensitive matching of employee numbers.
- Changing the existing duplicate-employee-number check.

## Risks / Notes for Implementation

- `EmployeeNotFoundException` currently takes a `Long id`. The 404 for this endpoint needs to name
  an employee number instead; the plan should say how (for example a second constructor), without
  changing existing 404 messages for id lookups.
- Keep the new service method read-only (`@Transactional(readOnly = true)`) like the other
  lookups.
