package com.example.marks.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "course-service", fallbackFactory = RemoteFallbackFactory.CourseFallbackFactory.class)
public interface CourseClient {

    @GetMapping("/api/courses/{id}")
    RemoteEntity getCourse(@PathVariable("id") Long id);
}
