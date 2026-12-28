package com.example.marks.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** Minimal view of a student or course returned by the other services. Only the id is needed. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record RemoteEntity(Long id) {
}
