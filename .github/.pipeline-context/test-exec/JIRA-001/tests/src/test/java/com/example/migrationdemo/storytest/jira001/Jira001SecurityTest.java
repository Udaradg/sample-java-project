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

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * JIRA-001 security checks on the changed endpoint GET /api/v1/employees:
 * authentication, injection through the new parameters, input abuse and error-body leaks.
 * Seed: 5 employees, all Technology, all active.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Jira001SecurityTest {

    private static final String URL = "/api/v1/employees";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private EmployeeRepository employeeRepository;

    @BeforeEach
    void seed() {
        employeeRepository.deleteAll();
        List<Employee> employees = new ArrayList<>();
        for (int i = 1; i <= 5; i++) {
            employees.add(new Employee(String.format("SEC-%03d", i), "Sec" + i, "User" + i,
                    String.format("sec%02d@example.com", i), "Technology", new BigDecimal(60000 + i)));
        }
        employeeRepository.saveAll(employees);
    }

    // ---- authentication ----------------------------------------------------------------------

    @Test
    void sec_noCredentials_returns401() throws Exception {
        mockMvc.perform(get(URL).param("size", "5"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void sec_wrongPassword_returns401() throws Exception {
        mockMvc.perform(get(URL).param("size", "5").with(httpBasic("demo", "wrong-password")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void sec_validBasicAuth_returns200() throws Exception {
        mockMvc.perform(get(URL).param("page", "0").param("size", "5").with(httpBasic("demo", "demo123")))
                .andExpect(status().isOk());
    }

    // ---- injection through the new query parameters ----------------------------------------

    @Test
    @WithMockUser
    void sec_sqlInjectionInSort_isRejectedWith400() throws Exception {
        mockMvc.perform(get(URL).param("sort", "lastName;DROP TABLE employees,asc"))
                .andExpect(status().isBadRequest());
        assertThat(employeeRepository.count()).isEqualTo(5);
    }

    @Test
    @WithMockUser
    void sec_sqlInjectionInDepartment_isTreatedAsPlainText() throws Exception {
        mockMvc.perform(get(URL).param("department", "' OR '1'='1").param("size", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    @WithMockUser
    void sec_errorResponse_doesNotLeakInternals() throws Exception {
        mockMvc.perform(get(URL).param("sort", "nonexistent,asc"))
                .andExpect(content().string(not(containsString("Exception"))))
                .andExpect(content().string(not(containsString("org.hibernate"))))
                .andExpect(content().string(not(containsString("java."))))
                .andExpect(content().string(not(containsString("at com."))))
                .andExpect(content().string(not(containsString("SQL"))));
    }

    // ---- input abuse ---------------------------------------------------------------------------

    @Test
    @WithMockUser
    void sec_hugePageNumber_doesNotCauseServerError() throws Exception {
        mockMvc.perform(get(URL).param("page", "2147483647"))
                .andExpect(result -> assertThat(result.getResponse().getStatus())
                        .as("status for page=2147483647 (must be a 2xx/4xx answer, never a 5xx)")
                        .isLessThan(500));
    }

    @Test
    @WithMockUser
    void sec_hugePageSize_isCappedNotHonoured() throws Exception {
        mockMvc.perform(get(URL).param("size", "2147483647"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(100));
    }

    @Test
    @WithMockUser
    void sec_negativePage_returns400NotServerError() throws Exception {
        mockMvc.perform(get(URL).param("page", "-1"))
                .andExpect(status().isBadRequest());
    }
}
