import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Student } from './student.model';

// Exercise 5: posts form data to the Spring Boot REST API
@Injectable({ providedIn: 'root' })
export class StudentService {
  private readonly url = 'http://localhost:8090/api/students';

  constructor(private http: HttpClient) {}

  register(student: Student): Observable<Student> {
    return this.http.post<Student>(this.url, student);
  }
}
