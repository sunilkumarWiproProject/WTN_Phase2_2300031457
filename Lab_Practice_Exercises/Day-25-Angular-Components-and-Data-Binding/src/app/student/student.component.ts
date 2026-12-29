import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

// Exercise 1: StudentComponent
@Component({
  selector: 'app-student',
  imports: [FormsModule], // FormsModule provides ngModel (Exercise 5)
  templateUrl: './student.component.html',
  styleUrl: './student.component.css',
})
export class StudentComponent {
  // Exercise 2: values shown with interpolation {{ }}
  studentName = 'Venkata Sunil Kumar';
  rollNo = 101;
  course = 'Computer Science';
  marks = 87;

  // Exercise 3: values used with property binding [ ]
  photoUrl = 'https://api.dicebear.com/9.x/initials/svg?seed=Venkata%20Sunil%20Kumar';
  isSubmitDisabled = true;
  isActive = true;

  // Exercise 4: state changed by event binding ( )
  clickCount = 0;
  message = '';
  lastKey = '';

  // Exercise 5: value kept in sync with [(ngModel)]
  city = 'Hyderabad';

  getGrade(): string {
    if (this.marks >= 90) return 'A+';
    if (this.marks >= 75) return 'A';
    if (this.marks >= 60) return 'B';
    return 'C';
  }

  onGreet(): void {
    this.clickCount++;
    this.message = `Hello, ${this.studentName}! Button clicked ${this.clickCount} time(s).`;
  }

  toggleSubmit(): void {
    this.isSubmitDisabled = !this.isSubmitDisabled;
  }

  toggleActive(): void {
    this.isActive = !this.isActive;
  }

  onKeyUp(event: KeyboardEvent): void {
    this.lastKey = (event.target as HTMLInputElement).value;
  }
}
