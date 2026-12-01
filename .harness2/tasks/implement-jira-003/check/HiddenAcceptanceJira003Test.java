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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Hidden acceptance test for JIRA-003 (soft delete). Harness² grading only: the agent never sees
 * this file. Real controller + real service; only the repository is mocked.
 */
@WebMvcTest(EmployeeController.class)
@Import({SecurityConfig.class, EmployeeService.class, EmployeeMapper.class})
class HiddenAcceptanceJira003Test {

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

    @Test
    @WithMockUser
    void ac1_ac2_deleteMarksInactiveKeepsRowAndReturns204() throws Exception {
        Employee e = employee(1, true);
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(e));
        when(employeeRepository.save(any(Employee.class))).thenAnswer(i -> i.getArgument(0));

        mockMvc.perform(delete("/api/v1/employees/1")).andExpect(status().isNoContent());

        assertEquals(Boolean.FALSE, e.getActive(), "active must be false after DELETE");
        verify(employeeRepository, never()).delete(any(Employee.class));
        verify(employeeRepository, never()).deleteById(any());
    }

    @Test
    @WithMockUser
    void ac3_deletingAnInactiveEmployeeIsIdempotent() throws Exception {
        when(employeeRepository.findById(2L)).thenReturn(Optional.of(employee(2, false)));
        when(employeeRepository.save(any(Employee.class))).thenAnswer(i -> i.getArgument(0));

        mockMvc.perform(delete("/api/v1/employees/2")).andExpect(status().isNoContent());
    }

    @Test
    @WithMockUser
    void ac4_unknownIdStillReturns404WithErrorResponse() throws Exception {
        when(employeeRepository.findById(99L)).thenReturn(Optional.empty());

        mockMvc.perform(delete("/api/v1/employees/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    @WithMockUser
    void ac5_getShowsSoftDeletedEmployeeWithActiveFalse() throws Exception {
        when(employeeRepository.findById(3L)).thenReturn(Optional.of(employee(3, false)));

        mockMvc.perform(get("/api/v1/employees/3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));
    }
}
