import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { StudentService } from './student.service';

// Exercise 2: Reactive form, with validations (Ex. 3) and messages (Ex. 4)
@Component({
  selector: 'app-reactive-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
  <div class="container">
    <h3>Reactive Form</h3>
    <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>

      <div class="field">
        <label for="rname">Name</label>
        <input id="rname" formControlName="name">
        @if (show('name')) {
          @if (c.name.errors?.['required']) { <div class="error">Name is required.</div> }
          @if (c.name.errors?.['minlength']) { <div class="error">Name must be at least 3 characters.</div> }
        }
      </div>

      <div class="field">
        <label for="remail">Email</label>
        <input id="remail" formControlName="email">
        @if (show('email')) {
          @if (c.email.errors?.['required']) { <div class="error">Email is required.</div> }
          @if (c.email.errors?.['email']) { <div class="error">Enter a valid email address.</div> }
        }
      </div>

      <div class="field">
        <label for="rphone">Phone</label>
        <input id="rphone" formControlName="phone">
        @if (show('phone')) {
          @if (c.phone.errors?.['required']) { <div class="error">Phone is required.</div> }
          @if (c.phone.errors?.['pattern']) { <div class="error">Phone must be exactly 10 digits.</div> }
        }
      </div>

      <div class="field">
        <label for="rage">Age</label>
        <input id="rage" type="number" formControlName="age">
        @if (show('age')) {
          @if (c.age.errors?.['required']) { <div class="error">Age is required.</div> }
          @if (c.age.errors?.['min']) { <div class="error">Age must be at least 18.</div> }
          @if (c.age.errors?.['max']) { <div class="error">Age must be at most 60.</div> }
        }
      </div>

      <div class="field">
        <label for="rcourse">Course</label>
        <select id="rcourse" formControlName="course">
          <option value="">-- Select --</option>
          <option>Computer Science</option>
          <option>Electronics</option>
          <option>Mechanical</option>
        </select>
        @if (show('course')) { <div class="error">Please select a course.</div> }
      </div>

      <button type="submit" [disabled]="form.invalid">Register</button>
    </form>
    @if (message) { <div [class]="isError ? 'error' : 'success'">{{ message }}</div> }
  </div>`
})
export class ReactiveFormComponent {
  message = '';
  isError = false;

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
    age: [null as number | null, [Validators.required, Validators.min(18), Validators.max(60)]],
    course: ['', Validators.required]
  });

  constructor(private fb: FormBuilder, private service: StudentService) {}

  get c() { return this.form.controls; }

  show(name: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[name];
    return ctrl.invalid && (ctrl.touched || ctrl.dirty);
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.service.register(this.form.getRawValue() as any).subscribe({
      next: res => {
        this.message = `Registered successfully (id: ${res.id}).`;
        this.isError = false;
        this.form.reset({ course: '' });
      },
      error: err => {
        this.message = err.error?.message ?? 'Registration failed. Is the API running?';
        this.isError = true;
      }
    });
  }
}
