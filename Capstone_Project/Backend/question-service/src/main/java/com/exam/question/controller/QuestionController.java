package com.exam.question.controller;

import com.exam.common.security.CurrentUser;
import com.exam.question.dto.QuestionDtos.*;
import com.exam.question.model.Question;
import com.exam.question.service.QuestionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@PreAuthorize("hasAnyRole('FACULTY','ADMIN')")
public class QuestionController {

    private final QuestionService service;

    public QuestionController(QuestionService service) {
        this.service = service;
    }

    @PostMapping("/api/questions")
    @ResponseStatus(HttpStatus.CREATED)
    public QuestionDto create(@Valid @RequestBody QuestionRequest request) {
        return service.create(request, CurrentUser.get().username());
    }

    @PutMapping("/api/questions/{id}")
    public QuestionDto update(@PathVariable Long id, @Valid @RequestBody QuestionRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/api/questions/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @GetMapping("/api/questions/{id}")
    public QuestionDto get(@PathVariable Long id) {
        return service.get(id);
    }

    @GetMapping("/api/questions")
    public List<QuestionDto> search(@RequestParam(required = false) String subject,
                                    @RequestParam(required = false) Question.Type type,
                                    @RequestParam(required = false) Question.Difficulty difficulty) {
        return service.search(subject, type, difficulty);
    }

    @GetMapping("/api/questions/subjects")
    public List<String> subjects() {
        return service.subjects();
    }

    // ---- internal endpoints, reachable only with the shared X-Internal-Key, never through the gateway ----

    @PostMapping("/internal/questions/batch")
    @PreAuthorize("hasRole('SERVICE')")
    public List<QuestionDto> batch(@RequestBody BatchRequest request) {
        return service.batch(request.ids());
    }

    @GetMapping("/internal/questions/random")
    @PreAuthorize("hasRole('SERVICE')")
    public List<QuestionDto> random(@RequestParam(required = false) String subject,
                                    @RequestParam(required = false) Question.Type type,
                                    @RequestParam(required = false) Question.Difficulty difficulty,
                                    @RequestParam int count) {
        return service.random(subject, type, difficulty, count);
    }
}
