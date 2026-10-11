# Deploy & Monitor — Reference

## 1. What one run does

```mermaid
flowchart LR
  P["preflight<br/>Docker · port · volume"] --> B["worktree + diff<br/>mvn package"] --> J["jar prerequisites"] --> I["docker build"]
  I --> U["compose up<br/>postgres (reused volume) + app"] --> H["wait for /actuator/health UP"]
  H --> S["k6 smoke<br/>each flow once"] --> M["monitor window<br/>health + docker stats"] --> L["k6 load<br/>weighted VUs, health sampled"]
  L --> G["scan app logs"] --> C["delete this run's rows"] --> T["compose down<br/>(volume kept) · image rm · worktree rm"]
```

Every stage after a failure is skipped, but logs, cleanup and teardown **always** run.

## 2. Writing the load plan

Read `scope.facts.md` first. One plan per diff (`fingerprint` must match).

- **Flows** are realistic user journeys; `weight` (1–10) splits `deploy.json → load.total_vus`.
- **Every changed or new endpoint** in the facts table must be exercised by a step, or listed in
  `not_load_tested` with a reason a reviewer can check (e.g. an admin-only bulk import).
- Give most weight to the changed section; add one flow over the unchanged write path when the
  change touches shared service/mapper/repository code.
- Include an `"auth": false` step on a changed protected endpoint when the story touches security —
  it must return 401 under load too.
- `expect_status` lists what the **story** says is correct — never 5xx (schema forbids it).
- Placeholders: `{{run}}` (run prefix), `{{uniq}}` (unique per VU, iteration and step), and any
  variable captured by an earlier step (`"capture": {"id": "id"}`, a gjson path such as
  `content.0.id`).

### Data safety on the reused database

| Rule (enforced by `validate-load-plan.js`) | Why |
|---|---|
| A POST body has at least one value **starting with** `{{uniq}}` | so this run's rows are identifiable |
| `cleanup` names `table`/`column` (snake_case) for those values | `DELETE … WHERE column LIKE '<prefix>-%'` after the run |
| PUT/PATCH/DELETE paths use a variable captured from a POST **in the same flow** | never touch pre-existing rows |
| Paths are plain paths (no scheme, host or `..`) | only the deployed app is called |

Mind column limits (`employee_number` is 50 characters; `{{uniq}}` is about 20).

### Example

See `templates/load-plan.example.json` — a paged listing flow (weight 6), a create→read→update→delete
flow (weight 3) and an unauthenticated check (weight 1), with cleanup on `employees.employee_number`
and `employees.email`.

## 3. Budgets (`deploy.json`)

| Budget | Default | Breach means |
|---|---|---|
| `max_server_errors` | 0 | **issue** → developer |
| `max_transport_errors` | 0 | **issue** → developer |
| `max_unexpected_status_rate` | 1% | **issue** → developer |
| `p95_ms` / `p99_ms` | 500 / 1500 ms | warning → 07 score |
| `min_rps` | 20 req/s | warning → 07 score |

Budgets are fixed before the run. Never change them because a run failed — a deliberate policy
change is a reviewed edit to `deploy.json`.

## 4. Log rules

`deploy.json → log_rules` (first match wins, per log event = a timestamped line plus its stack
lines). DEBUG/TRACE events are ignored (Hibernate SQL logging is on). Each distinct signature
becomes one `ERROR_LOG` issue with its count, phases and a sample. When the app failed to start,
startup-only log findings are attached to the startup issue instead.

## 5. Writing the narrative

`narrative.json` per `templates/narrative.schema.json`:

- `summary` — what happened, in plain words, with the root cause when the evidence shows it.
- `findings` — each traceable to `DEP-nn`/`W-nn`.
- `suggestions` — **one or more per `DEP-nn` issue** when rework is recommended, concrete and within
  the approved plan (file, method, what to change). The renderer attaches them to the hand-off.
- `residual_risks` — what a local Docker run cannot show.

## 6. Environment blocks

`ENVIRONMENT_BLOCKED` is not a verdict on the code. Report the message to the user (start Docker,
free the port, stop the repository's own `docker compose` stack that holds the volume, install
`mvn`, …) and re-run once fixed. A **pre-existing** missing jar prerequisite (e.g. the PostgreSQL
driver at `test` scope in `pom.xml`, untouched by the diff) is also an environment block: fixing it
is outside the story's plan, so a human decides how.
