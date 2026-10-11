# 🚀 Deployment & Load Test Report — JIRA-001

## JIRA-001 — Add pagination, sorting and filtering to the employee listing endpoint

> [!CAUTION]
> **The local environment blocked this run — the code was not judged.** Pre-existing deployment prerequisite missing (not caused by this diff): postgresql-driver — The deployment runs against PostgreSQL, so the packaged application must contain the PostgreSQL JDBC driver (runtime scope in pom.xml). Nothing was handed to the developer.

| | |
|---|---|
| **Deployment** | ⚪ Not Run |
| **Health** | NOT REACHED |
| **Load Test** | ⚪ Not Run |
| **Next Step** | 🧱 ENVIRONMENT_BLOCKED — a human must fix the local environment, then re-run stage 06 |
| **Developer Hand-off** | ➖ Not needed |
| **Issues / Warnings** | 0 / 0 |
| **Diff fingerprint** | `f4cf2225e76f` |
| **Run** | `745f15` — 2026-10-11T05:17:34.359Z → 2026-10-11T05:18:14.790Z |

## 1. Summary

The JIRA-001 change was not deployed. The patched code packaged successfully in the throwaway worktree (mvn on PATH was supplied from the locally cached Maven 3.8.7 distribution after the first attempt was blocked by 'mvn not on PATH'), but the jar-prerequisite check stopped the run before any image was built: pom.xml declares org.postgresql:postgresql at <scope>test</scope>, so the packaged application cannot connect to the PostgreSQL deployment target. This is a pre-existing condition — the JIRA-001 diff does not touch pom.xml — so it is an environment block for a human to resolve, not a defect in the story's code. No smoke or load traffic was sent, no rows were written to the reused PostgreSQL volume, and nothing was handed to 03_developer.

- Environment block (prerequisite): pom.xml lines 61-65 declare the PostgreSQL JDBC driver with test scope ('PostgreSQL JDBC Driver for Testcontainers integration testing'); only H2 is packaged at runtime scope. The deployment profile targets PostgreSQL, so the application cannot start against it. Not introduced by the diff (pom.xml is not among the six files it changes).
- Environment block (resolved for this session): Maven was not on PATH for the first attempt (run prefix ltb53812). A cached Maven 3.8.7 under the user's .m2 wrapper dists was prepended to PATH for this terminal session only; the second attempt (run prefix lt745f15) packaged successfully and stopped at the prerequisite check.
- Health, smoke, monitor window and k6 load were not reached, so there are no measured latency, throughput, error-rate or log findings for this diff yet.

## 2. Deployment

| Stage | Result |
|---|---|
| preflight | ✅ |
| package | ✅ |

**Environment error (prerequisite):** Pre-existing deployment prerequisite missing (not caused by this diff): postgresql-driver — The deployment runs against PostgreSQL, so the packaged application must contain the PostgreSQL JDBC driver (runtime scope in pom.xml).


## 4. Load test

_Not run — the load test only starts after a healthy deployment and a clean smoke check._

## 5. Issues — passed to 03_developer (0)

_None._


## 6. Warnings — fed into the 07 score only (0)

_None._


## 7. Logs, data and teardown


## 8. What this run cannot show

- The changed GET /api/v1/employees (database paging, Specification filters, whitelisted sort) has only been exercised on H2 in stage 05; PostgreSQL-specific behaviour (case-sensitive department equality, sort collation, count query cost on the reused volume) is unmeasured until the deployment runs.
- Concurrency behaviour of the shared create/update/delete path against PostgreSQL under 20 virtual users is unmeasured.
- Even after a successful local run, production sizing, network latency and realistic data volume are outside what a local Docker deployment can show.

---

_Every status, number and issue above is measured by `run-deploy.js` and classified by `compute-result.js` against `deploy.json`; the summary, findings and suggestions are the judgement of 06_deploy-and-monitor._
