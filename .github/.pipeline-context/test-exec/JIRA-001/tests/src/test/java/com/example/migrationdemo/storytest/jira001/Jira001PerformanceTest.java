package com.example.migrationdemo.storytest.jira001;

import com.example.migrationdemo.entity.Employee;
import com.example.migrationdemo.repository.EmployeeRepository;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.resource.jdbc.spi.StatementInspector;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.CopyOnWriteArrayList;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * JIRA-001 performance checks (the story is labelled "performance": the listing returned the whole
 * table). Own H2 database and Spring context, with Hibernate statistics and SQL capture turned on.
 * Every test records its measurement to target/test-metrics BEFORE asserting, so the old and the new
 * code can be compared even when the assertion fails.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:jira001perf;DB_CLOSE_DELAY=-1",
        "spring.jpa.properties.hibernate.generate_statistics=true",
        "spring.jpa.properties.hibernate.session_factory.statement_inspector="
                + "com.example.migrationdemo.storytest.jira001.Jira001PerformanceTest$SqlCapture"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser
class Jira001PerformanceTest {

    private static final String URL = "/api/v1/employees";
    private static final int ROWS = 2000;

    /** Records every SQL statement Hibernate prepares. */
    public static class SqlCapture implements StatementInspector {
        static final List<String> SQL = new CopyOnWriteArrayList<>();

        @Override
        public String inspect(String sql) {
            SQL.add(sql);
            return sql;
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    @BeforeEach
    void seedOnce() {
        if (employeeRepository.count() != ROWS) {
            employeeRepository.deleteAll();
            List<Employee> employees = new ArrayList<>(ROWS);
            for (int i = 1; i <= ROWS; i++) {
                employees.add(new Employee(String.format("P-%05d", i), "Perf" + i, "Load" + i,
                        String.format("perf%05d@example.com", i), i % 2 == 0 ? "Technology" : "Finance",
                        new BigDecimal(40000 + i)));
            }
            employeeRepository.saveAll(employees);
        }
        SqlCapture.SQL.clear();
        statistics().clear();
    }

    private Statistics statistics() {
        return entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
    }

    @Test
    void perf_listingPagesInTheDatabase() throws Exception {
        mockMvc.perform(get(URL).param("size", "20")).andExpect(status().isOk());
        boolean pagedInSql = SqlCapture.SQL.stream()
                .map(s -> s.toLowerCase(Locale.ROOT))
                .filter(s -> s.contains("employees") && s.startsWith("select") && !s.contains("count("))
                .anyMatch(s -> s.contains(" fetch ") || s.contains(" limit ") || s.contains(" offset "));
        assertThat(pagedInSql)
                .as("the listing query must limit rows in SQL; captured: %s", SqlCapture.SQL)
                .isTrue();
    }

    @Test
    void perf_listingUsesAtMostTwoStatements() throws Exception {
        mockMvc.perform(get(URL).param("size", "20")).andExpect(status().isOk());
        long statements = statistics().getPrepareStatementCount();
        recordMetric("SQL statements per listing request", "statements", statements, true, 2);
        assertThat(statements).as("one page query plus one count query, no N+1").isLessThanOrEqualTo(2);
    }

    @Test
    void perf_defaultListingPayloadIsBounded() throws Exception {
        MvcResult result = mockMvc.perform(get(URL)).andExpect(status().isOk()).andReturn();
        double kb = result.getResponse().getContentAsByteArray().length / 1024.0;
        recordMetric("Payload of GET /api/v1/employees with 2000 rows", "KB", kb, true, 50);
        assertThat(kb).as("default listing payload (KB) must stay small however large the table").isLessThan(50.0);
    }

    @Test
    void perf_listingLatencyWithinBudget() throws Exception {
        for (int i = 0; i < 3; i++) {
            mockMvc.perform(get(URL)).andExpect(status().isOk());
        }
        int runs = 15;
        double[] ms = new double[runs];
        for (int i = 0; i < runs; i++) {
            long start = System.nanoTime();
            mockMvc.perform(get(URL)).andExpect(status().isOk());
            ms[i] = (System.nanoTime() - start) / 1_000_000.0;
        }
        Arrays.sort(ms);
        double p95 = ms[(int) Math.ceil(0.95 * runs) - 1];
        recordMetric("p95 latency of GET /api/v1/employees with 2000 rows", "ms", p95, true, 500);
        assertThat(p95).as("p95 latency (ms)").isLessThan(500.0);
    }

    private static void recordMetric(String name, String unit, double value, boolean lowerIsBetter, double budget) throws IOException {
        Path dir = Paths.get("target", "test-metrics");
        Files.createDirectories(dir);
        String file = name.replaceAll("[^A-Za-z0-9]+", "-").toLowerCase(Locale.ROOT) + ".json";
        String json = String.format(Locale.ROOT,
                "{\"name\":\"%s\",\"unit\":\"%s\",\"value\":%.3f,\"lowerIsBetter\":%s,\"budget\":%.3f,\"test\":\"Jira001PerformanceTest\"}",
                name, unit, value, lowerIsBetter, budget);
        Files.writeString(dir.resolve(file), json);
    }
}
