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

/**
 * JIRA-001 reliability: boundary values, error-response consistency and filter consistency with
 * /search — including the behaviours 04 reported as gaps in the previous round.
 * Seed: 25 employees — Technology 9, HR 8, Finance 8.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser
class Jira001ReliabilityTest {

    private static final String URL = "/api/v1/employees";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private EmployeeRepository employeeRepository;

    @BeforeEach
    void seed() {
        employeeRepository.deleteAll();
        List<Employee> employees = new ArrayList<>();
        for (int i = 1; i <= 25; i++) {
            String department = i % 3 == 1 ? "Technology" : (i % 3 == 2 ? "HR" : "Finance");
            employees.add(new Employee(String.format("R-%03d", i), "Rel" + i, "Ability" + i,
                    String.format("rel%02d@example.com", i), department, new BigDecimal(50000 + i * 1000)));
        }
        employeeRepository.saveAll(employees);
    }

    /** A non-numeric page must produce the same ErrorResponse shape as the other 400s. */
    @Test
    void rel_nonNumericPage_returnsErrorResponseShape() throws Exception {
        mockMvc.perform(get(URL).param("page", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").exists())
                .andExpect(jsonPath("$.path").value(URL));
    }

    /** An empty department value means "no filter", not "department equals ''". */
    @Test
    void rel_blankDepartment_isTreatedAsNoFilter() throws Exception {
        mockMvc.perform(get(URL).param("department", "").param("size", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(25));
    }

    /** The department filter matches case-insensitively, like /search does. */
    @Test
    void rel_departmentFilter_ignoresCaseLikeSearch() throws Exception {
        mockMvc.perform(get(URL).param("department", "technology").param("size", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(9));
    }

    /** An invalid boolean must be rejected, not silently turned into a filter. */
    @Test
    void rel_invalidActiveValue_isRejected() throws Exception {
        mockMvc.perform(get(URL).param("active", "notaboolean"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void rel_pageBeyondLastPage_returnsEmptyContentNotError() throws Exception {
        mockMvc.perform(get(URL).param("page", "99").param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(25));
    }

    @Test
    void rel_sizeZero_returns400WithErrorResponse() throws Exception {
        mockMvc.perform(get(URL).param("size", "0"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.path").value(URL));
    }
}
