package com.exam.auth;

import com.exam.auth.event.UserEventPublisher;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** The seeded admin must replace the initial password before using any other API. */
@SpringBootTest(properties = {
        "eureka.client.enabled=false",
        "spring.kafka.admin.auto-create=false",
        "spring.datasource.url=jdbc:h2:mem:adminfirst;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "app.admin.password=Admin@123"
})
@AutoConfigureMockMvc
class AdminFirstLoginIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @MockBean UserEventPublisher events;

    private MvcResult login(String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"admin\",\"password\":\"" + password + "\"}")).andReturn();
    }

    @Test
    void adminMustChangeInitialPasswordBeforeDoingAnythingElse() throws Exception {
        MvcResult first = login("Admin@123");
        assertEquals(200, first.getResponse().getStatus());
        JsonNode body = mapper.readTree(first.getResponse().getContentAsString());
        assertTrue(body.get("mustChangePassword").asBoolean());
        String restricted = "Bearer " + body.get("token").asText();

        // every other API is blocked with a clear code
        mvc.perform(get("/api/auth/users").header("Authorization", restricted))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("PASSWORD_CHANGE_REQUIRED"));
        // the profile is still readable so the UI knows what to show
        mvc.perform(get("/api/auth/me").header("Authorization", restricted))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mustChangePassword").value(true));

        // weak password rejected by validation
        mvc.perform(put("/api/auth/me/password").header("Authorization", restricted).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"Admin@123\",\"newPassword\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.newPassword").exists());

        // change it
        MvcResult changed = mvc.perform(put("/api/auth/me/password").header("Authorization", restricted)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"Admin@123\",\"newPassword\":\"Str0ng-Admin-Pass\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mustChangePassword").value(false))
                .andExpect(header().string("Set-Cookie", containsString("HttpOnly")))
                .andReturn();
        String full = "Bearer " + mapper.readTree(changed.getResponse().getContentAsString()).get("token").asText();

        mvc.perform(get("/api/auth/users").header("Authorization", full)).andExpect(status().isOk());
        assertEquals(401, login("Admin@123").getResponse().getStatus(), "old password no longer works");
        MvcResult again = login("Str0ng-Admin-Pass");
        assertEquals(200, again.getResponse().getStatus());
        assertFalse(mapper.readTree(again.getResponse().getContentAsString()).get("mustChangePassword").asBoolean());
    }

    @Test
    void changePasswordRequiresAuthentication() throws Exception {
        mvc.perform(put("/api/auth/me/password").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"x\",\"newPassword\":\"Abcdefg123\"}"))
                .andExpect(status().isUnauthorized());
    }
}
