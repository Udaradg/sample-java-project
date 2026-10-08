# Security Testing — Reference

## 1. What to test, by what the change touched

`scope.facts.md` lists the changed endpoints and their parameters. For each:

| Change touches | Required executed checks | Typical `expect_old` |
|---|---|---|
| any `/api/**` endpoint | no credentials → **401**; wrong password → **401**; valid credentials → 2xx | PASS (unchanged) |
| a new **text** parameter (`String`) | SQL meta-characters are rejected (400) or bound as plain text (no extra rows, table intact) | ANY |
| a parameter that reaches `ORDER BY`, a column name or a query fragment | unknown/malicious values → 400 via an allow-list | ANY |
| a new **numeric** parameter | negative, zero, `Integer.MAX_VALUE`, non-numeric → 4xx, **never 5xx** | ANY |
| new error paths / exception handlers | error body contains no stack trace, SQL, class or package names | ANY |
| a request body (POST/PUT) | unknown/forbidden fields (`id`, `createdAt`, `active`) are ignored — mass assignment | ANY |
| a response (new DTO / fields) | only the documented fields are returned — no internal or sensitive data | ANY |
| security configuration | each matcher still requires what it should; no new public path | PASS |
| roles (if the story introduces them) | wrong role → **403** | FAIL/PASS |

## 2. Attack-input catalogue

| Purpose | Values |
|---|---|
| SQL injection (text) | `' OR '1'='1` · `x'; DROP TABLE employees;--` · `lastName;DROP TABLE employees` · `") or ("1"="1` |
| ORDER BY / identifier injection | `password,asc` · `(select 1),asc` · `lastName desc;--,asc` · `id,asc,extra` |
| Numeric abuse | `-1` · `0` · `2147483647` · `9999999999` · `abc` · `1e9` · ` ` (blank) |
| Size abuse | very long strings (10 000 chars) for text parameters |
| Encoding | `%00`, `%27`, unicode homoglyphs in identifiers |

Assert the **safe outcome**, not just "not 500": a 400 with the standard error body, or 200 with
exactly the rows a plain-text match would return (usually zero), and the data still intact.

## 3. Java patterns

```java
// authentication (no @WithMockUser on these methods)
mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
mockMvc.perform(get(URL).with(httpBasic("demo", "wrong-password"))).andExpect(status().isUnauthorized());
mockMvc.perform(get(URL).with(httpBasic("demo", "demo123"))).andExpect(status().isOk());
// import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;

// injection rejected and the table survives
@Test @WithMockUser
void sec_sqlInjectionInSort_isRejectedWith400() throws Exception {
    mockMvc.perform(get(URL).param("sort", "lastName;DROP TABLE employees,asc"))
            .andExpect(status().isBadRequest());
    assertThat(employeeRepository.count()).isEqualTo(5);
}

// never a server error, whatever the status
mockMvc.perform(get(URL).param("page", "2147483647"))
        .andExpect(result -> assertThat(result.getResponse().getStatus()).isLessThan(500));

// no internals in error bodies
mockMvc.perform(get(URL).param("sort", "nonexistent,asc"))
        .andExpect(content().string(not(containsString("Exception"))))
        .andExpect(content().string(not(containsString("org.hibernate"))))
        .andExpect(content().string(not(containsString("SQL"))));

// mass assignment
String body = "{\"employeeNumber\":\"E9\",\"firstName\":\"A\",\"lastName\":\"B\",\"email\":\"a@b.com\","
        + "\"department\":\"HR\",\"salary\":1000,\"id\":999,\"createdAt\":\"2000-01-01T00:00:00\"}";
mockMvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.id").value(not(999)));
```

Name methods `sec_<what>_<expected>` and tag cases with `subcategory`: `auth`, `injection`,
`input-abuse`, `error-leak`, `mass-assignment`, `data-exposure`, `access-control`.

## 4. Severity guide (for test cases and rules)

| Severity | Examples |
|---|---|
| critical | authentication bypass, injection that returns or alters data, secrets in code |
| high | a 5xx reachable from user input, an unbounded read, new public path, unsafe deserialization |
| medium | error bodies leaking internals, inconsistent validation, sensitive data in logs |
| low | echoing input in messages, weak randomness in non-security code, heuristics worth a look |

A failed `critical` case forces a rework recommendation (scoring.json `hard_rules`).

## 5. The static scan

- **Diff rules** run on added lines only, per file pattern — they find what this change introduced
  (hard-coded secrets, concatenated SQL, new `permitAll`, CSRF/CORS changes, PII in logs, exposed
  actuator/H2 console, unsafe deserialization…).
- **Posture rules** run on HEAD configuration and security classes — they describe the application
  before the change (for example the H2 console being enabled) and are listed as *pre-existing*,
  never scored against the story.
- **New dependencies** found by 05b are listed as `info` with a reminder to run a vulnerability scan
  (e.g. OWASP dependency-check) before shipping.

Heuristic rules (e.g. `SEC-ORDER-BY-INPUT`) are `low`: they ask for a test, they do not prove a bug.
Prove or disprove them with an executed case.
