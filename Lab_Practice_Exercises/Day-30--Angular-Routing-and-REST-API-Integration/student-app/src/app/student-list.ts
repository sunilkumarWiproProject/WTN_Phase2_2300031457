import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Student, StudentService, errorMessage } from './student';

@Component({
  selector: 'app-student-list',
  imports: [RouterLink],
  template: `
    <h2>Students</h2>

    @if (loading()) {
      <div class="loading"><span class="spinner"></span>Loading students...</div>
    } @else if (error()) {
      <div class="error">
        {{ error() }}
        <button (click)="load()">Retry</button>
      </div>
    } @else if (students().length === 0) {
      <p>No students yet. <a routerLink="/add-student">Add one</a>.</p>
    } @else {
      <table>
        <thead>
          <tr><th>ID</th><th>Name</th><th>Email</th><th>Course</th><th></th></tr>
        </thead>
        <tbody>
          @for (s of students(); track s.id) {
            <tr>
              <td>{{ s.id }}</td>
              <td>{{ s.name }}</td>
              <td>{{ s.email }}</td>
              <td>{{ s.course }}</td>
              <td><a [routerLink]="['/students', s.id]">Details</a></td>
            </tr>
          }
        </tbody>
      </table>
    }
  `,
})
export class StudentList implements OnInit {
  private service = inject(StudentService);
  students = signal<Student[]>([]);
  loading = signal(false);
  error = signal('');

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.service.getAll().subscribe({
      next: (data) => {
        this.students.set(data);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }
}
