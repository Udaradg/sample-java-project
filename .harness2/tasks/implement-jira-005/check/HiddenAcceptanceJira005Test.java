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
import java.util.Optional;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Hidden acceptance test for JIRA-005 (look up an employee by employee number).
 * Harness² grading only: the agent never sees this file. Real controller + real service;
 * only the repository is mocked.
 */
@WebMvcTest(EmployeeController.class)
@Import({SecurityConfig.class, EmployeeService.class, EmployeeMapper.class})
class HiddenAcceptanceJira005Test {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private EmployeeRepository employeeRepository;

    private static Employee employee(long id, String number, boolean active) {
        Employee e = new Employee();
        e.setId(id);
        e.setEmployeeNumber(number);
        e.setFirstName("Ann");
        e.setLastName("Lee");
        e.setEmail("ann" + id + "@example.com");
        e.setDepartment("IT");
        e.setSalary(new BigDecimal("60000"));
        e.setActive(active);
        return e;
    }

    @Test
    @WithMockUser
    void ac1_ac3_findsEmployeeByNumberWithTheExistingFinder() throws Exception {
        when(employeeRepository.findByEmployeeNumber("EMP001"))
                .thenReturn(Optional.of(employee(1, "EMP001", true)));

        mockMvc.perform(get("/api/v1/employees/by-number/EMP001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.employeeNumber").value("EMP001"))
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    @WithMockUser
    void ac2_unknownNumberReturns404ErrorResponseNamingTheNumber() throws Exception {
        when(employeeRepository.findByEmployeeNumber("EMP-9999")).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/v1/employees/by-number/EMP-9999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message", containsString("EMP-9999")));
    }

    @Test
    @WithMockUser
    void ac4_numericIdLookupStillWorks() throws Exception {
        when(employeeRepository.findById(7L)).thenReturn(Optional.of(employee(7, "EMP007", true)));

        mockMvc.perform(get("/api/v1/employees/7"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.employeeNumber").value("EMP007"));
    }

    @Test
    @WithMockUser
    void ac5_inactiveEmployeesAreReturnedToo() throws Exception {
        when(employeeRepository.findByEmployeeNumber("EMP002"))
                .thenReturn(Optional.of(employee(2, "EMP002", false)));

        mockMvc.perform(get("/api/v1/employees/by-number/EMP002"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));
    }
}
