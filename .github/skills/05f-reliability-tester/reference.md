# Reliability & Compatibility Testing — Reference

## 1. Which checks apply

| The change… | Check (`subcategory`) |
|---|---|
| was reviewed by 04 with gaps | one test per gap (`edge-case`) — always |
| adds/changes input parameters | boundaries: zero, negative, beyond the last page, max values, blank, wrong type (`boundary`) |
| adds an exception handler or new error paths | every 4xx uses the same `ErrorResponse` shape (`error-handling`) |
| modifies an endpoint other callers use | untouched sibling endpoints keep their exact contract (`api-compat`) |
| writes data (create/update/delete) | a rejected write leaves no row behind; a failed update changes nothing (`data-integrity`) |
| has check-then-act logic (duplicate checks, counters) | two parallel requests cannot both win (`concurrency`) |
| uses native SQL, DB-specific functions or constraints | the repository behaves the same on PostgreSQL (`db-compat`, requires docker) |
| changes configuration, beans or startup | the full context starts with the default profile (`startup`) |

Declare non-applicable items in `not_applicable`, e.g. `{"item": "concurrency", "reason": "read-only GET; no shared mutable state"}`.

## 2. Edge-case gaps → tests

A gap describes suspected wrong behaviour. The test asserts the **right** behaviour:

| 04 gap | Test asserts | Failing test means |
|---|---|---|
| "non-numeric page returns a different error shape" | `page=abc` → 400 with `$.status`, `$.message`, `$.path` | CONFIRMED |
| "blank department filters to zero rows" | `department=` → all rows | CONFIRMED |
| "filter is case-sensitive, /search is not" | `department=technology` → same count as `Technology` | CONFIRMED |
| uncertain: "invalid boolean silently becomes false" | `active=notaboolean` → 400 | passes → NOT REPRODUCED |

Use `expect_old: "ANY"` (the old code usually did not have the feature at all), `source:
"edge-case-gap"`, `gap_refs: ["G1"]`. Name methods `rel_gapG1_<what>_<expected>`.

## 3. Error-response consistency

```java
mockMvc.perform(get(URL).param("size", "0"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.status").value(400))
        .andExpect(jsonPath("$.message").exists())
        .andExpect(jsonPath("$.path").value(URL));      // ErrorResponse, not Spring's ProblemDetail
```

## 4. API compatibility of untouched endpoints

Assert the exact shape a client relies on — bare array vs envelope, field names, ordering, status:

```java
mockMvc.perform(get(URL + "/search").param("department", "technology"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$").isArray())
        .andExpect(jsonPath("$.length()").value(9))
        .andExpect(jsonPath("$[0].employeeNumber").exists());
```

`kind: "unchanged"`, `expect_old: "PASS"` — it must be green on both versions.

## 5. Data integrity

```java
@Test
void rel_duplicateEmail_isRejectedAndNothingIsSaved() throws Exception {
    long before = employeeRepository.count();
    mockMvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(duplicateEmailJson))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.path").value(URL));
    assertThat(employeeRepository.count()).isEqualTo(before);
}
```

## 6. Concurrency (real HTTP server, parallel requests)

```java
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class Jira002ReliabilityTest {
    @Autowired private TestRestTemplate rest;

    @Test
    void rel_parallelDuplicateCreates_onlyOneSucceeds() throws Exception {
        TestRestTemplate auth = rest.withBasicAuth("demo", "demo123");
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> results = new ArrayList<>();
        for (int i = 0; i < 2; i++) {
            String body = "{\"employeeNumber\":\"C" + i + "\",\"firstName\":\"A\",\"lastName\":\"B\","
                    + "\"email\":\"same@example.com\",\"department\":\"HR\",\"salary\":1000}";
            results.add(pool.submit(() -> {
                start.await();
                return auth.postForEntity("/api/v1/employees", new HttpEntity<>(body, headers), String.class)
                        .getStatusCode().value();
            }));
        }
        start.countDown();
        List<Integer> statuses = new ArrayList<>();
        for (Future<Integer> f : results) statuses.add(f.get(30, TimeUnit.SECONDS));
        pool.shutdown();
        assertThat(statuses).containsExactlyInAnyOrder(201, 409);   // never a 500
    }
}
```

A check-then-insert race often surfaces as a `DataIntegrityViolationException` → 500. That is a real
finding, not flakiness — run it a few times *inside* the test (loop) rather than re-running the gate.

## 7. Database compatibility (PostgreSQL via Testcontainers)

```java
@Testcontainers(disabledWithoutDocker = true)     // no usable Docker -> SKIPPED, never an error
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)   // really use Postgres
class Jira00XPostgresCompatibilityTest {
    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16");

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url", postgres::getJdbcUrl);
        r.add("spring.datasource.username", postgres::getUsername);
        r.add("spring.datasource.password", postgres::getPassword);
    }
}
```

Matrix case: `"requires": ["docker"]`. Note: Testcontainers 1.20.x cannot talk to Docker Engine 29+;
on such machines these cases are SKIPPED (and lower the score) — prefer `not_applicable` with that
reason when the change uses only portable JPA.

## 8. Startup

```java
@SpringBootTest   // default profile: proves beans, configuration and auto-configuration still wire up
class Jira00XStartupTest {
    @Test void rel_applicationContextStarts() { }
}
```

Only when configuration, beans or dependencies changed.
