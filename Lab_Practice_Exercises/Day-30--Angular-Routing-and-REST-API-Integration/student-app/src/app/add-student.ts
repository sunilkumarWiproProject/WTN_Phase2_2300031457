import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { StudentService, errorMessage } from './student';

@Component({
  selector: 'app-add-student',
  imports: [ReactiveFormsModule],
  template: `
    <h2>Add Student</h2>
    <form [formGroup]="form" (ngSubmit)="submit()" style="max-width: 400px">
      <label for="name">Name</label>
      <input id="name" formControlName="name" />
      @if (form.controls.name.touched && form.controls.name.invalid) {
        <div class="field-error">Name is required.</div>
      }

      <label for="email">Email</label>
      <input id="email" formControlName="email" />
      @if (form.controls.email.touched && form.controls.email.invalid) {
        <div class="field-error">A valid email is required.</div>
      }

      <label for="course">Course</label>
      <input id="course" formControlName="course" />
      @if (form.controls.course.touched && form.controls.course.invalid) {
        <div class="field-error">Course is required.</div>
      }

      @if (error()) {
        <div class="error">{{ error() }}</div>
      }

      <button type="submit" [disabled]="form.invalid || saving()">
        {{ saving() ? 'Saving...' : 'Save' }}
      </button>
    </form>
  `,
})
export class AddStudent {
  private fb = inject(FormBuilder).nonNullable;
  private service = inject(StudentService);
  private router = inject(Router);

  form = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    course: ['', Validators.required],
  });
  saving = signal(false);
  error = signal('');

  submit() {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.error.set('');
    this.service.add(this.form.getRawValue()).subscribe({
      next: () => this.router.navigate(['/students']),
      error: (err: HttpErrorResponse) => {
        this.error.set(errorMessage(err));
        this.saving.set(false);
      },
    });
  }
}
