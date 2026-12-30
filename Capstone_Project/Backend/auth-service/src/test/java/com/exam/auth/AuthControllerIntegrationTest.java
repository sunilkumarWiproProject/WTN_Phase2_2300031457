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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "eureka.client.enabled=false",
        "spring.kafka.admin.auto-create=false",
        "spring.datasource.url=jdbc:h2:mem:authtest;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "app.admin.password=Admin@123",
        // the forced first-login change is covered by AdminFirstLoginIntegrationTest
        "app.admin.force-password-change=false"
})
@AutoConfigureMockMvc
class AuthControllerIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @MockBean UserEventPublisher events;   // no Kafka needed for this test

    private MvcResult login(String user, String pass) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + user + "\",\"password\":\"" + pass + "\"}")).andReturn();
    }

    @Test
    void registerValidatesInput() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"a\",\"email\":\"not-an-email\",\"password\":\"short\",\"fullName\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.username").exists())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.password").exists())
                .andExpect(jsonPath("$.errors.fullName").exists());
    }

    @Test
    void registerThenLoginSetsHttpOnlyCookieAndMeWorks() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"carol\",\"email\":\"carol@x.com\",\"password\":\"Secret@123\",\"fullName\":\"Carol\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("STUDENT"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        MvcResult res = login("carol", "Secret@123");
        org.junit.jupiter.api.Assertions.assertEquals(200, res.getResponse().getStatus());
        String cookie = res.getResponse().getHeader("Set-Cookie");
        org.junit.jupiter.api.Assertions.assertNotNull(cookie);
        org.junit.jupiter.api.Assertions.assertTrue(cookie.contains("access_token="));
        org.junit.jupiter.api.Assertions.assertTrue(cookie.contains("HttpOnly"));
        org.junit.jupiter.api.Assertions.assertTrue(cookie.contains("SameSite=Strict"));

        String token = mapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("carol"));
    }

    @Test
    void wrongPasswordIs401() throws Exception {
        org.junit.jupiter.api.Assertions.assertEquals(401, login("admin", "wrong-password").getResponse().getStatus());
    }

    @Test
    void meWithoutTokenIs401() throws Exception {
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void onlyAdminCanCreateFaculty() throws Exception {
        String body = "{\"username\":\"prof1\",\"email\":\"prof1@x.com\",\"password\":\"Secret@123\",\"fullName\":\"P\",\"role\":\"FACULTY\"}";

        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"dave\",\"email\":\"dave@x.com\",\"password\":\"Secret@123\",\"fullName\":\"Dave\"}"));
        JsonNode student = mapper.readTree(login("dave", "Secret@123").getResponse().getContentAsString());
        mvc.perform(post("/api/auth/users").header("Authorization", "Bearer " + student.get("token").asText())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());

        JsonNode admin = mapper.readTree(login("admin", "Admin@123").getResponse().getContentAsString());
        mvc.perform(post("/api/auth/users").header("Authorization", "Bearer " + admin.get("token").asText())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("FACULTY"));
    }

    @Test
    void facultySelfRegistrationNeedsAdminApprovalBeforeLogin() throws Exception {
        MvcResult reg = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"newprof\",\"email\":\"newprof@x.com\",\"password\":\"Secret@123\",\"fullName\":\"New Prof\",\"role\":\"FACULTY\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("FACULTY"))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();
        long id = mapper.readTree(reg.getResponse().getContentAsString()).get("id").asLong();

        MvcResult blocked = login("newprof", "Secret@123");
        org.junit.jupiter.api.Assertions.assertEquals(403, blocked.getResponse().getStatus());
        org.junit.jupiter.api.Assertions.assertNull(blocked.getResponse().getHeader("Set-Cookie"), "no cookie for pending accounts");

        String admin = "Bearer " + mapper.readTree(login("admin", "Admin@123").getResponse().getContentAsString()).get("token").asText();
        mvc.perform(get("/api/auth/users/pending").header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.username == 'newprof')]").exists());
        mvc.perform(put("/api/auth/users/" + id + "/approve").header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.reviewedBy").value("admin"));

        org.junit.jupiter.api.Assertions.assertEquals(200, login("newprof", "Secret@123").getResponse().getStatus());
    }

    @Test
    void onlyAdminCanApprove() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"stu9\",\"email\":\"stu9@x.com\",\"password\":\"Secret@123\",\"fullName\":\"S\"}"));
        String student = "Bearer " + mapper.readTree(login("stu9", "Secret@123").getResponse().getContentAsString()).get("token").asText();

        mvc.perform(put("/api/auth/users/1/approve").header("Authorization", student)).andExpect(status().isForbidden());
        mvc.perform(get("/api/auth/users/pending").header("Authorization", student)).andExpect(status().isForbidden());
    }

    @Test
    void selfRegisteringAsAdminIs400() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"evil1\",\"email\":\"evil1@x.com\",\"password\":\"Secret@123\",\"fullName\":\"E\",\"role\":\"ADMIN\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void logoutClearsCookie() throws Exception {
        mvc.perform(post("/api/auth/logout"))
                .andExpect(status().isNoContent())
                .andExpect(header().string("Set-Cookie", containsString("Max-Age=0")));
    }
}
