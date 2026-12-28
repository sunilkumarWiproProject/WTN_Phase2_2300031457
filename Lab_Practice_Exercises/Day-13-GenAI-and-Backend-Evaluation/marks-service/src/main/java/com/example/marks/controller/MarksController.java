package com.example.marks.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.marks.model.Marks;
import com.example.marks.model.MarksRequest;
import com.example.marks.service.MarksService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/marks")
@Tag(name = "Marks", description = "Marks management")
public class MarksController {

    private final MarksService service;

    public MarksController(MarksService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Record marks for a student in a course")
    public Marks create(@Valid @RequestBody MarksRequest request) {
        return service.create(request);
    }

    @GetMapping
    @Operation(summary = "List all marks")
    public List<Marks> list() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get marks by id")
    public Marks get(@PathVariable Long id) {
        return service.findById(id);
    }

    @GetMapping("/student/{studentId}")
    @Operation(summary = "List marks of a student")
    public List<Marks> byStudent(@PathVariable Long studentId) {
        return service.findByStudent(studentId);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update the score of an existing marks record")
    public Marks update(@PathVariable Long id, @Valid @RequestBody MarksRequest request) {
        return service.updateScore(id, request.score());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete marks")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
