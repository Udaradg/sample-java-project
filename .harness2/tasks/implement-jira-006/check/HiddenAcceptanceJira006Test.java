package com.example.migrationdemo.acceptance;

import com.example.migrationdemo.config.SecurityConfig;
import com.example.migrationdemo.controller.EmployeeController;
import com.example.migrationdemo.entity.Employee;
import com.example.migrationdemo.mapper.EmployeeMapper;
import com.example.migrationdemo.repository.EmployeeRepository;
import com.example.migrationdemo.service.EmployeeService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Hidden acceptance test for JIRA-006 (department search for active employees only).
 * Harness² grading only: the agent never sees this file. Real controller + real service;
 * only the repository is mocked.
 */
@WebMvcTest(EmployeeController.class)
@Import({SecurityConfig.class, EmployeeService.class, EmployeeMapper.class})
class HiddenAcceptanceJira006Test {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private EmployeeRepository employeeRepository;

    private static Employee employee(long id, boolean active) {
        Employee e = new Employee();
        e.setId(id);
        e.setEmployeeNumber("EMP00" + id);
        e.setFirstName("Ann");
        e.setLastName("Lee");
        e.setEmail("ann" + id + "@example.com");
        e.setDepartment("IT");
        e.setSalary(new BigDecimal("60000"));
        e.setActive(active);
        return e;
    }

    @BeforeEach
    void repositoryData() {
        Employee active = employee(1, true);
        Employee inactive = employee(2, false);
        when(employeeRepository.findByDepartmentIgnoreCase(anyString())).thenReturn(List.of(active, inactive));
        when(employeeRepository.findActiveEmployeesByDepartment(anyString())).thenReturn(List.of(active));
    }

    @Test
    @WithMockUser
    void ac1_ac2_activeOnlyTrueReturnsOnlyActiveEmployees() throws Exception {
        mockMvc.perform(get("/api/v1/employees/search").param("department", "IT").param("activeOnly", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].active").value(true));
    }

    @Test
    @WithMockUser
    void ac3_withoutActiveOnlyBehavesAsToday() throws Exception {
        mockMvc.perform(get("/api/v1/employees/search").param("department", "IT"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    @WithMockUser
    void ac3_activeOnlyFalseBehavesAsToday() throws Exception {
        mockMvc.perform(get("/api/v1/employees/search").param("department", "IT").param("activeOnly", "false"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    @WithMockUser
    void ac4_departmentStaysRequired() throws Exception {
        mockMvc.perform(get("/api/v1/employees/search").param("activeOnly", "true"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser
    void ac5_nonBooleanActiveOnlyReturns400() throws Exception {
        mockMvc.perform(get("/api/v1/employees/search").param("department", "IT").param("activeOnly", "maybe"))
                .andExpect(status().isBadRequest());
    }
}
