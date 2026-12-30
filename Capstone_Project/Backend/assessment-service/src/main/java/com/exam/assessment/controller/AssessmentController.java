package com.exam.assessment.controller;

import com.exam.assessment.dto.AssessmentDtos.*;
import com.exam.assessment.service.AssessmentService;
import com.exam.common.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/assessments")
public class AssessmentController {

    private final AssessmentService service;

    public AssessmentController(AssessmentService service) {
        this.service = service;
    }

    @PostMapping("/start/{examId}")
    @PreAuthorize("hasRole('STUDENT')")
    public AttemptView start(@PathVariable Long examId) {
        return service.start(examId, CurrentUser.get());
    }

    @GetMapping("/attempts/{id}")
    @PreAuthorize("hasRole('STUDENT')")
    public AttemptView get(@PathVariable Long id) {
        return service.get(id, CurrentUser.get());
    }

    @PutMapping("/attempts/{id}/answers")
    @PreAuthorize("hasRole('STUDENT')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void saveAnswer(@PathVariable Long id, @Valid @RequestBody SaveAnswerRequest request) {
        service.saveAnswer(id, request, CurrentUser.get());
    }

    @PostMapping("/attempts/{id}/submit")
    @PreAuthorize("hasRole('STUDENT')")
    public AttemptSummary submit(@PathVariable Long id) {
        return service.submit(id, CurrentUser.get());
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('STUDENT')")
    public List<AttemptSummary> mine() {
        return service.mine(CurrentUser.get());
    }

    @GetMapping("/exam/{examId}/attempts")
    @PreAuthorize("hasAnyRole('FACULTY','ADMIN')")
    public List<AttemptSummary> forExam(@PathVariable Long examId) {
        return service.forExam(examId);
    }

    @GetMapping("/attempts/{id}/review")
    @PreAuthorize("hasAnyRole('FACULTY','ADMIN')")
    public AttemptReview review(@PathVariable Long id) {
        return service.review(id);
    }

    @PutMapping("/attempts/{id}/grade")
    @PreAuthorize("hasAnyRole('FACULTY','ADMIN')")
    public AttemptReview grade(@PathVariable Long id, @Valid @RequestBody GradeRequest request) {
        return service.grade(id, request);
    }
}
