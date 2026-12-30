package com.exam.question;

import com.exam.common.security.JwtUtil;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Exercises the real security chain: no token, wrong role, right role, internal key. */
@SpringBootTest(properties = {
        "eureka.client.enabled=false",
        "spring.datasource.url=jdbc:h2:mem:qtest;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "app.internal.key=test-internal-key"
})
@AutoConfigureMockMvc
class QuestionSecurityIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired JwtUtil jwt;

    static final String MCQ = """
            {"type":"MCQ","subject":"Java","difficulty":"EASY","text":"What is JVM?","marks":1,
             "optionA":"a","optionB":"b","optionC":"c","optionD":"d","correctOption":"B"}""";

    private String bearer(String role) {
        return "Bearer " + jwt.generateToken(1L, "u-" + role, "u@x.com", role);
    }

    @Test
    void noTokenIs401() throws Exception {
        mvc.perform(get("/api/questions")).andExpect(status().isUnauthorized());
    }

    @Test
    void garbageTokenIs401() throws Exception {
        mvc.perform(get("/api/questions").header("Authorization", "Bearer garbage"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void studentIs403OnQuestionBank() throws Exception {
        mvc.perform(post("/api/questions").header("Authorization", bearer("STUDENT"))
                        .contentType(MediaType.APPLICATION_JSON).content(MCQ))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/questions").header("Authorization", bearer("STUDENT")))
                .andExpect(status().isForbidden());
    }

    @Test
    void facultyCanCreateAndSearch() throws Exception {
        mvc.perform(post("/api/questions").header("Authorization", bearer("FACULTY"))
                        .contentType(MediaType.APPLICATION_JSON).content(MCQ))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.correctOption").value("B"));
        mvc.perform(get("/api/questions?subject=Java").header("Authorization", bearer("FACULTY")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].subject").value("Java"));
    }

    @Test
    void invalidBodyIs400WithFieldErrors() throws Exception {
        String bad = """
                {"type":"MCQ","subject":"","difficulty":"EASY","text":"x","marks":0}""";
        mvc.perform(post("/api/questions").header("Authorization", bearer("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON).content(bad))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.subject").exists())
                .andExpect(jsonPath("$.errors.marks").exists());
    }

    @Test
    void openApiSpecIsPublicDocumentsApisAndHidesInternalEndpoints() throws Exception {
        mvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.info.title").value(org.hamcrest.Matchers.containsString("question-service")))
                .andExpect(jsonPath("$.paths['/api/questions']").exists())
                .andExpect(jsonPath("$.paths['/internal/questions/batch']").doesNotExist())
                .andExpect(jsonPath("$.components.securitySchemes.bearerAuth.scheme").value("bearer"))
                .andExpect(jsonPath("$.servers[0].url").value("http://localhost:9000"));
    }

    @Test
    void malformedJsonIs400Not401() throws Exception {
        mvc.perform(post("/api/questions").header("Authorization", bearer("FACULTY"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"type\": broken"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Malformed request body"));
    }

    @Test
    void invalidEnumParameterIs400() throws Exception {
        mvc.perform(get("/api/questions?type=NOPE").header("Authorization", bearer("FACULTY")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid value for parameter 'type'"));
    }

    @Test
    void mcqWithoutOptionsIs400() throws Exception {
        String bad = """
                {"type":"MCQ","subject":"Java","difficulty":"EASY","text":"x","marks":1}""";
        mvc.perform(post("/api/questions").header("Authorization", bearer("FACULTY"))
                        .contentType(MediaType.APPLICATION_JSON).content(bad))
                .andExpect(status().isBadRequest());
    }

    @Test
    void programmingQuestionIsAccepted() throws Exception {
        String prog = """
                {"type":"PROGRAMMING","subject":"Java","difficulty":"HARD","text":"Reverse a string","marks":10,
                 "sampleInput":"abc","sampleOutput":"cba"}""";
        mvc.perform(post("/api/questions").header("Authorization", bearer("FACULTY"))
                        .contentType(MediaType.APPLICATION_JSON).content(prog))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("PROGRAMMING"));
    }

    @Test
    void internalEndpointNeedsServiceKeyNotUserToken() throws Exception {
        mvc.perform(post("/internal/questions/batch").header("Authorization", bearer("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[1]}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/internal/questions/batch").header("X-Internal-Key", "test-internal-key")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[1]}"))
                .andExpect(status().isOk());
        mvc.perform(post("/internal/questions/batch").header("X-Internal-Key", "wrong")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[1]}"))
                .andExpect(status().isUnauthorized());
    }
}
