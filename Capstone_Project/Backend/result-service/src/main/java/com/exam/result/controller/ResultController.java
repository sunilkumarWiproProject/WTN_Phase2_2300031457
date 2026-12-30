package com.exam.result.controller;

import com.exam.common.security.AuthUser;
import com.exam.common.security.CurrentUser;
import com.exam.result.dto.ResultDtos.*;
import com.exam.result.service.ResultService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/results")
public class ResultController {

    private final ResultService service;

    public ResultController(ResultService service) {
        this.service = service;
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('STUDENT')")
    public List<ResultDto> mine() {
        return service.forStudent(CurrentUser.get().userId());
    }

    @GetMapping("/student/{studentId}")
    public List<ResultDto> forStudent(@PathVariable Long studentId) {
        checkAccess(studentId);
        return service.forStudent(studentId);
    }

    @GetMapping("/exam/{examId}")
    @PreAuthorize("hasAnyRole('FACULTY','ADMIN')")
    public List<ResultDto> forExam(@PathVariable Long examId) {
        return service.forExam(examId);
    }

    @GetMapping("/analytics/exam/{examId}")
    @PreAuthorize("hasAnyRole('FACULTY','ADMIN')")
    public ExamAnalytics examAnalytics(@PathVariable Long examId) {
        return service.examAnalytics(examId);
    }

    @GetMapping("/analytics/student/{studentId}")
    public StudentAnalytics studentAnalytics(@PathVariable Long studentId) {
        checkAccess(studentId);
        return service.studentAnalytics(studentId);
    }

    /** Students may only read their own data. */
    private void checkAccess(Long studentId) {
        AuthUser u = CurrentUser.get();
        if ("STUDENT".equals(u.role()) && !u.userId().equals(studentId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only view your own results");
        }
    }
}
