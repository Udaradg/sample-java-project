package com.example.migrationdemo.acceptance;

import com.example.migrationdemo.config.SecurityConfig;
import com.example.migrationdemo.controller.EmployeeController;
import com.example.migrationdemo.entity.Employee;
import com.example.migrationdemo.mapper.EmployeeMapper;
import com.example.migrationdemo.repository.EmployeeRepository;
import com.example.migrationdemo.service.EmployeeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Hidden acceptance test for JIRA-004 (400 instead of 500 for a bad salary threshold).
 * Harness² grading only: the agent never sees this file. Real controller + real service;
 * only the repository is mocked.
 */
@WebMvcTest(EmployeeController.class)
@Import({SecurityConfig.class, EmployeeService.class, EmployeeMapper.class})
class HiddenAcceptanceJira004Test {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private EmployeeRepository employeeRepository;

    private static Employee employee(long id, String salary) {
        Employee e = new Employee();
        e.setId(id);
        e.setEmployeeNumber("EMP00" + id);
        e.setFirstName("Ann");
        e.setLastName("Lee");
        e.setEmail("ann" + id + "@example.com");
        e.setDepartment("IT");
        e.setSalary(new BigDecimal(salary));
        e.setActive(true);
        return e;
    }

    @Test
    @WithMockUser
    void ac1_nonNumericSalaryReturns400ErrorResponseNamingSalary() throws Exception {
        mockMvc.perform(get("/api/v1/employees/high-earners").param("salary", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message", containsString("salary")));
    }

    @Test
    @WithMockUser
    void ac2_negativeSalaryReturns400ErrorResponse() throws Exception {
        when(employeeRepository.findHighEarners(any())).thenReturn(List.of());

        mockMvc.perform(get("/api/v1/employees/high-earners").param("salary", "-1"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    @WithMockUser
    void ac2_zeroIsAccepted() throws Exception {
        when(employeeRepository.findHighEarners(any())).thenReturn(List.of());

        mockMvc.perform(get("/api/v1/employees/high-earners").param("salary", "0"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser
    void ac3_validRequestBehavesAsToday() throws Exception {
        when(employeeRepository.findHighEarners(any()))
                .thenReturn(List.of(employee(1, "120000"), employee(2, "90000")));

        mockMvc.perform(get("/api/v1/employees/high-earners").param("salary", "50000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].employeeNumber").value("EMP001"));
    }

    @Test
    @WithMockUser
    void ac4_unknownIdStillReturns404() throws Exception {
        when(employeeRepository.findById(404L)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/v1/employees/404"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }
}
