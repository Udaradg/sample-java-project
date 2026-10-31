# JIRA-003 — Soft-delete employees instead of removing the database row

| Field | Value |
|---|---|
| **Type** | Story (Enhancement) |
| **Priority** | High |
| **Status** | Ready for Development |
| **Component** | `employee-service` — `EmployeeController`, `EmployeeService` |
| **Reported by** | HR Operations |
| **Reported on** | 2026-10-20 |
| **Labels** | `api`, `data-retention`, `audit` |

## Summary

`DELETE /api/v1/employees/{id}` permanently removes the employee row
(`EmployeeService.deleteEmployee()` calls `employeeRepository.delete(employee)`). HR must keep
former employees' records for audit and payroll history, so deleting an employee should mark the
record inactive instead of erasing it. The `Employee` entity already has an `active` flag
(`Boolean active = true`) that the rest of the service uses for exactly this purpose.

## Description

As an HR administrator, I want deleting an employee to deactivate the record rather than destroy
it, so that we keep a complete history for audits while the employee no longer shows up as active.

Today:

- `EmployeeController.deleteEmployee()` maps `DELETE /api/v1/employees/{id}` to
  `EmployeeService.deleteEmployee(id)` and returns `204 No Content`.
- `EmployeeService.deleteEmployee(id)` loads the employee (or throws `EmployeeNotFoundException`,
  which `GlobalExceptionHandler` turns into `404`) and then hard-deletes it.

## Acceptance Criteria

1. `DELETE /api/v1/employees/{id}` sets the employee's `active` flag to `false` and saves it; the
   row stays in the `employees` table.
2. The endpoint still returns `204 No Content` on success, so existing callers do not change.
3. Deleting an employee that is already inactive also returns `204 No Content` (the call is
   idempotent) and does not fail.
4. Deleting an id that does not exist still returns `404 Not Found` with the existing
   `ErrorResponse` body.
5. `GET /api/v1/employees/{id}` for a soft-deleted employee still returns the record, with
   `active` shown as `false`.

## Out of Scope

- A restore/reactivate endpoint.
- Changing which endpoints list inactive employees (`findActiveEmployeesByDepartment` and the
  native high-earners query already filter on `active = true`).
- Physically purging old inactive rows.

## Risks / Notes for Implementation

- `updatedAt` should change when an employee is deactivated, the same way it does on update.
- `EmployeeServiceTest` has a test for the current hard delete that verifies
  `employeeRepository.delete(...)`; it must change to expect a save with `active = false`.
- Keep the change inside `EmployeeService.deleteEmployee`; the controller signature does not need
  to change.
