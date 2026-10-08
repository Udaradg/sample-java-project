# Functional Testing — Reference

## 1. Write tests from the story, not from the diff

Read the AC text first and decide what *should* happen. Only then look at the implementation (for
field names and URLs). A test written by reading the code tends to repeat the code's mistakes.

## 2. Decompose each acceptance criterion

Example — JIRA-001 AC1: *"accepts optional `page` (0-based, default 0) and `size` (default 20, capped
at 100 — a larger size is clamped, not rejected)"*:

| Rule in the AC | Case | kind | expect_old |
|---|---|---|---|
| defaults page=0, size=20 | no params → `page 0`, `size 20`, 20 items | positive | FAIL |
| size capped at 100, clamped not rejected | `size=500` → 200 and `size 100` | boundary | FAIL |
| page/size honoured | `page=1&size=10` → that slice | positive | FAIL |

Example — AC6: *"/search and /high-earners are unchanged"* → one `unchanged` case per endpoint,
`expect_old: PASS`, asserting the same shape and values on old and new code.

Checklist per AC: happy path · each validation rule (valid + invalid) · each limit (at, just above,
huge) · absent vs present optional input · the response shape the AC names · anything it says must
stay the same.

## 3. Test template for this repository

```java
package com.example.migrationdemo.storytest.jira001;

import com.example.migrationdemo.entity.Employee;
import com.example.migrationdemo.repository.EmployeeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest                 // the real application: controller -> service -> JPA
@AutoConfigureMockMvc           // HTTP without a port
@ActiveProfiles("test")         // src/test/resources/application-test.yml -> in-memory H2
@WithMockUser                   // /api/** requires authentication
class Jira001AcceptanceTest {

    private static final String URL = "/api/v1/employees";

    @Autowired private MockMvc mockMvc;
    @Autowired private EmployeeRepository employeeRepository;

    @BeforeEach
    void seed() {
        employeeRepository.deleteAll();          // DataInitializer seeds sample rows at startup
        List<Employee> employees = new ArrayList<>();
        for (int i = 1; i <= 25; i++) {
            Employee e = new Employee(String.format("S1-%03d", i), "First" + i, String.format("Last%02d", i),
                    String.format("e%02d@example.com", i), i % 3 == 1 ? "Technology" : "HR",
                    new BigDecimal(50000 + i * 1000));
            e.setActive(i % 4 != 0);
            employees.add(e);
        }
        employeeRepository.saveAll(employees);
    }

    @Test
    void ac1_sizeAbove100_isClampedTo100() throws Exception {
        mockMvc.perform(get(URL).param("size", "500"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(100));
    }
}
```

Facts this template relies on:

- H2 is on the test classpath (`runtime` scope) and the `test` profile configures `jdbc:h2:mem:testdb`
  with `ddl-auto: create-drop` — **no Docker needed**.
- `DataInitializer` inserts sample employees when the table is empty — always `deleteAll()` first.
- Security: HTTP Basic, user `demo` / `demo123`, `/api/**` authenticated. Use `@WithMockUser` for
  functional tests; test real credentials in the security class (05d).
- Error bodies use `ErrorResponse { timestamp, status, error, message, path }`.
- Classes with identical annotations share one cached Spring context (fast). A class with different
  `properties` gets its own context — give it its own H2 URL (`jdbc:h2:mem:<name>;DB_CLOSE_DELAY=-1`).

## 4. MockMvc / jsonPath cookbook

```java
.andExpect(status().isBadRequest())                                   // 400
.andExpect(jsonPath("$.page").value(0))                               // field value
.andExpect(jsonPath("$.content.length()").value(20))                  // array size
.andExpect(jsonPath("$.content").isArray())
.andExpect(jsonPath("$.content[0].email").exists())
.andExpect(jsonPath("$.content[*].department", everyItem(is("Technology"))))   // org.hamcrest.Matchers
.andExpect(jsonPath("$.message", containsString("password")))
.andExpect(jsonPath("$").isArray())                                   // bare array response
.andExpect(content().string(not(containsString("Exception"))))
mockMvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json))
```

Compare money/decimals through a stable field (a name, an id) or with `closeTo` — `BigDecimal`
serializes as `75000.00`, which jsonPath reads as a `Double`.

## 5. Pitfalls

| Pitfall | Avoid it by |
|---|---|
| Asserting an order that insertion order already produces (an `asc` sort that looks right even when ignored) | sort `desc`, or seed out of order |
| Counting rows while `DataInitializer` data is present | `deleteAll()` in `@BeforeEach` |
| A test that passes on the old code for new behaviour (WEAK) | assert the new thing itself (a new field, a new status), not just `200 OK` |
| Shared helper classes | keep each class self-contained — 05b may compile classes one by one |
| Editing an existing test to make it pass | never; declare it in `expected_breaking_tests` with evidence |
| Asserting H2-specific SQL or behaviour | assert behaviour over HTTP; leave dialect checks to 05f db-compat |
| Over-broad tests (one test, five ACs) | one rule per test, so a failure points at one AC |

## 6. When a functional case fails

That is a finding, not a test to fix — unless the test itself is wrong (wrong URL, wrong field name,
wrong seed arithmetic). If you change a test, say so in `narrative.json` and why. Never loosen an
assertion to turn a FAIL into a PASS.
