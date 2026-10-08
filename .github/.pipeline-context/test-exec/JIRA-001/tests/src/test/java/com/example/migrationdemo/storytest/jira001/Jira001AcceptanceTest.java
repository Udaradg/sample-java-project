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

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * JIRA-001 story acceptance — at least one test per acceptance criterion.
 *
 * Runs the real application (controller -> service -> JPA) against the in-memory H2 "test" profile.
 * Seed: 25 employees. Technology 9 (7 active), HR 8, Finance 8. Salaries 51,000..75,000
 * (employee i earns 50,000 + i * 1,000). Every 4th employee is inactive (6 in total).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser
class Jira001AcceptanceTest {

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
            Employee e = new Employee(
                    String.format("S1-%03d", i),
                    String.format("First%02d", i),
                    String.format("Last%02d", i),
                    String.format("e%02d@example.com", i),
                    department,
                    new BigDecimal(50000 + i * 1000));
            e.setActive(i % 4 != 0);
            employees.add(e);
        }
        employeeRepository.saveAll(employees);
    }

    // ---- AC1: page (default 0) and size (default 20, capped at 100) -------------------------

    @Test
    void ac1_noParams_returnsFirstPageWithDefaultSize20() throws Exception {
        mockMvc.perform(get(URL))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.content.length()").value(20))
                .andExpect(jsonPath("$.totalElements").value(25));
    }

    @Test
    void ac1_sizeAbove100_isClampedTo100() throws Exception {
        mockMvc.perform(get(URL).param("size", "500"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(100))
                .andExpect(jsonPath("$.content.length()").value(25));
    }

    @Test
    void ac1_explicitPageAndSize_returnsRequestedSlice() throws Exception {
        mockMvc.perform(get(URL).param("page", "1").param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.size").value(10))
                .andExpect(jsonPath("$.content.length()").value(10));
    }

    // ---- AC2: sort=field,direction restricted to real fields; bad input -> 400 ErrorResponse --

    @Test
    void ac2_sortBySalaryDesc_ordersHighestFirst() throws Exception {
        mockMvc.perform(get(URL).param("sort", "salary,desc").param("size", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].firstName").value("First25"))
                .andExpect(jsonPath("$.content[24].firstName").value("First01"));
    }

    @Test
    void ac2_sortByLastNameDesc_ordersReverseAlphabetically() throws Exception {
        mockMvc.perform(get(URL).param("sort", "lastName,desc").param("size", "3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].lastName").value("Last25"))
                .andExpect(jsonPath("$.content[2].lastName").value("Last23"));
    }

    @Test
    void ac2_unknownSortField_returns400WithErrorResponse() throws Exception {
        mockMvc.perform(get(URL).param("sort", "password,asc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message", containsString("password")))
                .andExpect(jsonPath("$.path").value(URL));
    }

    @Test
    void ac2_unknownSortDirection_returns400WithErrorResponse() throws Exception {
        mockMvc.perform(get(URL).param("sort", "lastName,sideways"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.path").value(URL));
    }

    @Test
    void ac2_malformedSortWithoutDirection_returns400() throws Exception {
        mockMvc.perform(get(URL).param("sort", "lastName"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    // ---- AC3: optional department / active filters ----------------------------------------

    @Test
    void ac3_departmentAndActiveFilter_returnsOnlyMatchingRows() throws Exception {
        mockMvc.perform(get(URL).param("department", "Technology").param("active", "true").param("size", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(7))
                .andExpect(jsonPath("$.content[*].department", everyItem(is("Technology"))))
                .andExpect(jsonPath("$.content[*].active", everyItem(is(true))));
    }

    @Test
    void ac3_activeFalseFilter_returnsOnlyInactive() throws Exception {
        mockMvc.perform(get(URL).param("active", "false").param("size", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(6))
                .andExpect(jsonPath("$.content[*].active", everyItem(is(false))));
    }

    @Test
    void ac3_departmentOnlyFilter_returnsThatDepartment() throws Exception {
        mockMvc.perform(get(URL).param("department", "Finance").param("size", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(8))
                .andExpect(jsonPath("$.content[*].department", everyItem(is("Finance"))));
    }

    @Test
    void ac3_noFilters_returnsEveryEmployee() throws Exception {
        mockMvc.perform(get(URL).param("size", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(25))
                .andExpect(jsonPath("$.content.length()").value(25));
    }

    // ---- AC4: page envelope content/page/size/totalElements/totalPages ----------------------

    @Test
    void ac4_responseIsPageEnvelopeWithAllFields() throws Exception {
        mockMvc.perform(get(URL).param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(10))
                .andExpect(jsonPath("$.totalElements").value(25))
                .andExpect(jsonPath("$.totalPages").value(3));
    }

    @Test
    void ac4_contentItemsKeepEmployeeResponseShape() throws Exception {
        mockMvc.perform(get(URL).param("size", "1").param("sort", "lastName,asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").exists())
                .andExpect(jsonPath("$.content[0].employeeNumber").value("S1-001"))
                .andExpect(jsonPath("$.content[0].email").value("e01@example.com"))
                .andExpect(jsonPath("$.content[0].department").value("Technology"))
                .andExpect(jsonPath("$.content[0].salary").exists())
                .andExpect(jsonPath("$.content[0].createdAt").exists());
    }

    // ---- AC5: no parameters still returns 200 -----------------------------------------------

    @Test
    void ac5_noParams_stillReturns200() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isOk());
    }

    // ---- AC6: /search and /high-earners unchanged -------------------------------------------

    @Test
    void ac6_searchEndpoint_unchanged_bareArrayCaseInsensitive() throws Exception {
        mockMvc.perform(get(URL + "/search").param("department", "technology"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(9));
    }

    @Test
    void ac6_highEarnersEndpoint_unchanged_activeAboveThresholdDescending() throws Exception {
        mockMvc.perform(get(URL + "/high-earners").param("salary", "70000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].firstName").value("First25"));
    }
}
