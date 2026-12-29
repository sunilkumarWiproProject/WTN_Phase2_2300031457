import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Student {
  id?: number;
  name: string;
  email: string;
  course: string;
}

/** Turns an HttpErrorResponse into a message suitable for display. */
export function errorMessage(err: HttpErrorResponse): string {
  if (err.status === 0) return 'Cannot reach the server. Is the Spring Boot backend running on port 8081?';
  if (err.status === 404) return 'Student not found.';
  return err.error?.message ?? `Request failed (${err.status}).`;
}

@Injectable({ providedIn: 'root' })
export class StudentService {
  private http = inject(HttpClient);
  private url = 'http://localhost:8081/api/students';

  getAll(): Observable<Student[]> {
    return this.http.get<Student[]>(this.url);
  }

  getById(id: number): Observable<Student> {
    return this.http.get<Student>(`${this.url}/${id}`);
  }

  add(student: Student): Observable<Student> {
    return this.http.post<Student>(this.url, student);
  }
}
