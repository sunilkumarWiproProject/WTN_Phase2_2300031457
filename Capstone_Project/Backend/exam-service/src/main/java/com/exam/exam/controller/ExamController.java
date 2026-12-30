package com.exam.exam.controller;

import com.exam.common.security.AuthUser;
import com.exam.common.security.CurrentUser;
import com.exam.exam.dto.ExamDtos.*;
import com.exam.exam.service.ExamService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class ExamController {

    private final ExamService service;

    public ExamController(ExamService service) {
        this.service = service;
    }

    @PostMapping("/api/exams")
    @PreAuthorize("hasAnyRole('FACULTY','ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public ExamDetail create(@Valid @RequestBody CreateExamRequest request) {
        return service.create(request, CurrentUser.get().username());
    }

    @PutMapping("/api/exams/{id}/schedule")
    @PreAuthorize("hasAnyRole('FACULTY','ADMIN')")
    public ExamSummary schedule(@PathVariable Long id, @Valid @RequestBody ScheduleRequest request) {
        return service.schedule(id, request, CurrentUser.get().username());
    }

    /** Students only see scheduled exams. */
    @GetMapping("/api/exams")
    public List<ExamSummary> list() {
        return service.list(isStudent());
    }

    @GetMapping("/api/exams/{id}")
    public ExamSummary get(@PathVariable Long id) {
        return service.summary(id, isStudent());
    }

    @GetMapping("/api/exams/{id}/detail")
    @PreAuthorize("hasAnyRole('FACULTY','ADMIN')")
    public ExamDetail detail(@PathVariable Long id) {
        return service.detail(id);
    }

    @DeleteMapping("/api/exams/{id}")
    @PreAuthorize("hasAnyRole('FACULTY','ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    /** Used by assessment-service, includes the answer key. Not routed through the gateway. */
    @GetMapping("/internal/exams/{id}/full")
    @PreAuthorize("hasRole('SERVICE')")
    public ExamDetail full(@PathVariable Long id) {
        return service.detail(id);
    }

    private boolean isStudent() {
        AuthUser u = CurrentUser.get();
        return "STUDENT".equals(u.role());
    }
}
