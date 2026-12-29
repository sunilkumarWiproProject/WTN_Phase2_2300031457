import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Student } from './student.model';
import { StudentService } from './student.service';

// Exercise 1: Template-driven form, with validations (Ex. 3) and messages (Ex. 4)
@Component({
  selector: 'app-template-form',
  standalone: true,
  imports: [FormsModule],
  template: `
  <div class="container">
    <h3>Template-Driven Form</h3>
    <form #f="ngForm" (ngSubmit)="onSubmit(f)" novalidate>

      <div class="field">
        <label for="name">Name</label>
        <input id="name" name="name" [(ngModel)]="student.name" #name="ngModel" required minlength="3">
        @if (name.invalid && (name.touched || f.submitted)) {
          @if (name.errors?.['required']) { <div class="error">Name is required.</div> }
          @if (name.errors?.['minlength']) { <div class="error">Name must be at least 3 characters.</div> }
        }
      </div>

      <div class="field">
        <label for="email">Email</label>
        <input id="email" name="email" [(ngModel)]="student.email" #email="ngModel" required email>
        @if (email.invalid && (email.touched || f.submitted)) {
          @if (email.errors?.['required']) { <div class="error">Email is required.</div> }
          @if (email.errors?.['email']) { <div class="error">Enter a valid email address.</div> }
        }
      </div>

      <div class="field">
        <label for="phone">Phone</label>
        <input id="phone" name="phone" [(ngModel)]="student.phone" #phone="ngModel" required pattern="^[0-9]{10}$">
        @if (phone.invalid && (phone.touched || f.submitted)) {
          @if (phone.errors?.['required']) { <div class="error">Phone is required.</div> }
          @if (phone.errors?.['pattern']) { <div class="error">Phone must be exactly 10 digits.</div> }
        }
      </div>

      <div class="field">
        <label for="age">Age</label>
        <input id="age" name="age" type="number" [(ngModel)]="student.age" #age="ngModel" required min="18" max="60">
        @if (age.invalid && (age.touched || f.submitted)) {
          @if (age.errors?.['required']) { <div class="error">Age is required.</div> }
          @if (age.errors?.['min']) { <div class="error">Age must be at least 18.</div> }
          @if (age.errors?.['max']) { <div class="error">Age must be at most 60.</div> }
        }
      </div>

      <div class="field">
        <label for="course">Course</label>
        <select id="course" name="course" [(ngModel)]="student.course" #course="ngModel" required>
          <option value="">-- Select --</option>
          <option>Computer Science</option>
          <option>Electronics</option>
          <option>Mechanical</option>
        </select>
        @if (course.invalid && (course.touched || f.submitted)) {
          <div class="error">Please select a course.</div>
        }
      </div>

      <button type="submit" [disabled]="f.invalid">Register</button>
    </form>
    @if (message) { <div [class]="isError ? 'error' : 'success'">{{ message }}</div> }
  </div>`
})
export class TemplateFormComponent {
  student: Student = { name: '', email: '', phone: '', age: null, course: '' };
  message = '';
  isError = false;

  constructor(private service: StudentService) {}

  onSubmit(form: NgForm) {
    if (form.invalid) return;
    this.service.register(this.student).subscribe({
      next: res => {
        this.message = `Registered successfully (id: ${res.id}).`;
        this.isError = false;
        form.resetForm({ course: '' });
      },
      error: err => {
        this.message = err.error?.message ?? 'Registration failed. Is the API running?';
        this.isError = true;
      }
    });
  }
}
