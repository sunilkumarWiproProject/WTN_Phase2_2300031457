import { Component, effect, inject, input, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Student, StudentService, errorMessage } from './student';

@Component({
  selector: 'app-student-detail',
  imports: [RouterLink],
  template: `
    <h2>Student Details</h2>

    @if (loading()) {
      <div class="loading"><span class="spinner"></span>Loading student...</div>
    } @else if (error()) {
      <div class="error">{{ error() }}</div>
    } @else if (student(); as s) {
      <p><strong>ID:</strong> {{ s.id }}</p>
      <p><strong>Name:</strong> {{ s.name }}</p>
      <p><strong>Email:</strong> {{ s.email }}</p>
      <p><strong>Course:</strong> {{ s.course }}</p>
    }
    <a routerLink="/students">&larr; Back to list</a>
  `,
})
export class StudentDetail {
  private service = inject(StudentService);
  /** Bound from the :id route parameter (withComponentInputBinding). */
  id = input.required<string>();
  student = signal<Student | null>(null);
  loading = signal(false);
  error = signal('');

  constructor() {
    // Re-runs whenever the :id param changes, so /students/1 -> /students/2 reloads.
    effect(() => this.load(Number(this.id())));
  }

  private load(id: number) {
    this.student.set(null);
    this.error.set('');
    if (!Number.isInteger(id)) {
      this.error.set('Invalid student id.');
      return;
    }
    this.loading.set(true);
    this.service.getById(id).subscribe({
      next: (s) => {
        this.student.set(s);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }
}
