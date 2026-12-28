package com.example.marks.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "student-service", fallbackFactory = RemoteFallbackFactory.StudentFallbackFactory.class)
public interface StudentClient {

    @GetMapping("/api/students/{id}")
    RemoteEntity getStudent(@PathVariable("id") Long id);
}
