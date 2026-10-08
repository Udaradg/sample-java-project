# Performance Testing — Reference

## 1. What to measure

| Change | Check | Case `expect_old` |
|---|---|---|
| a listing / search endpoint | rows are limited **in SQL** (`fetch first` / `limit` / `offset`), not in Java | FAIL when the story introduces paging |
| any data access | SQL statements per request ≤ budget (no N+1) | ANY |
| response size | payload KB on a large data set ≤ budget | FAIL when the story bounds output |
| latency | p95 over N warm requests on a large data set ≤ budget | ANY |
| a batch / loop | time per item, statements per item | ANY |

Score in 05g: executed performance cases × 0.7 + old-vs-new metric comparison × 0.3. A metric that is
more than 20% worse on the new code (tolerance in `scoring.json`) **and** over its budget is a
regression.

## 2. Own context, own database, statistics and SQL capture

```java
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:jira001perf;DB_CLOSE_DELAY=-1",          // isolated data
        "spring.jpa.properties.hibernate.generate_statistics=true",                // statement counts
        "spring.jpa.properties.hibernate.session_factory.statement_inspector="
                + "com.example.migrationdemo.storytest.jira001.Jira001PerformanceTest$SqlCapture"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser
class Jira001PerformanceTest {

    /** Hibernate calls this for every SQL statement it prepares. Must be public static with a no-arg constructor. */
    public static class SqlCapture implements org.hibernate.resource.jdbc.spi.StatementInspector {
        static final List<String> SQL = new CopyOnWriteArrayList<>();
        @Override public String inspect(String sql) { SQL.add(sql); return sql; }
    }

    @Autowired private EntityManagerFactory entityManagerFactory;   // jakarta.persistence

    private Statistics statistics() {                                // org.hibernate.stat.Statistics
        return entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
    }

    @BeforeEach
    void seedOnce() {
        if (employeeRepository.count() != ROWS) { /* deleteAll + saveAll ROWS employees */ }
        SqlCapture.SQL.clear();
        statistics().clear();
    }
}
```

Seed once per class (guarded by `count()`): inserting thousands of rows for every test is slow.
2 000 rows is enough to show a difference between "whole table" and "one page".

## 3. Patterns

```java
// paging happens in the database
mockMvc.perform(get(URL).param("size", "20")).andExpect(status().isOk());
boolean paged = SqlCapture.SQL.stream().map(s -> s.toLowerCase(Locale.ROOT))
        .filter(s -> s.startsWith("select") && s.contains("employees") && !s.contains("count("))
        .anyMatch(s -> s.contains(" fetch ") || s.contains(" limit ") || s.contains(" offset "));
assertThat(paged).as("captured SQL: %s", SqlCapture.SQL).isTrue();

// statement count (no N+1)
long statements = statistics().getPrepareStatementCount();
recordMetric("SQL statements per listing request", "statements", statements, true, 2);
assertThat(statements).isLessThanOrEqualTo(2);

// payload
double kb = result.getResponse().getContentAsByteArray().length / 1024.0;
recordMetric("Payload of GET /api/v1/employees with 2000 rows", "KB", kb, true, 50);
assertThat(kb).isLessThan(50.0);

// latency: warm up, then p95 of N runs
for (int i = 0; i < 3; i++) mockMvc.perform(get(URL));
double[] ms = new double[15];
for (int i = 0; i < ms.length; i++) { long t = System.nanoTime(); mockMvc.perform(get(URL)); ms[i] = (System.nanoTime() - t) / 1e6; }
Arrays.sort(ms);
double p95 = ms[(int) Math.ceil(0.95 * ms.length) - 1];
recordMetric("p95 latency of GET /api/v1/employees with 2000 rows", "ms", p95, true, 500);
assertThat(p95).isLessThan(500.0);
```

## 4. Budgets

Pick budgets from the story and the data size, before running anything:

| Metric | Reasonable budget |
|---|---|
| statements per request | 1 query + 1 count for a page; +1 per explicitly fetched association |
| payload | page size × typical row size × 2 |
| p95 latency (MockMvc, H2, in-process) | 200–500 ms for 1 000–5 000 rows |

These are in-process numbers on a developer machine — good for old-vs-new comparison, not production
SLAs. Say so in `residual_risks`.

## 5. Metrics helper (copy into each performance class)

```java
private static void recordMetric(String name, String unit, double value, boolean lowerIsBetter, double budget)
        throws IOException {
    Path dir = Paths.get("target", "test-metrics");          // worktree root = Maven basedir
    Files.createDirectories(dir);
    String file = name.replaceAll("[^A-Za-z0-9]+", "-").toLowerCase(Locale.ROOT) + ".json";
    String json = String.format(Locale.ROOT,
            "{\"name\":\"%s\",\"unit\":\"%s\",\"value\":%.3f,\"lowerIsBetter\":%s,\"budget\":%.3f,\"test\":\"%s\"}",
            name, unit, value, lowerIsBetter, budget, "Jira001PerformanceTest");
    Files.writeString(dir.resolve(file), json);
}
```

The metric `name` is the join key between the old and the new run — keep it identical, and avoid
quotes in it.

## 6. Avoiding flaky results

- Warm up before timing; use p95 of ≥ 15 runs, not one run.
- Assert generous budgets; rely on the old-vs-new comparison for the fine detail.
- Never compare against a number from another machine or an earlier run.
- Counts (statements, rows, bytes) are deterministic — prefer them to time.
