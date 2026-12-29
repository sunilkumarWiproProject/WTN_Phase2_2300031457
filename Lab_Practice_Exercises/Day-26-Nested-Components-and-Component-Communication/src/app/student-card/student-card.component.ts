import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Student } from '../student.model';

// Exercise 4: reusable card. Gets one student via @Input, reports clicks via @Output.
@Component({
  selector: 'app-student-card',
  standalone: true,
  template: `
    <div class="card" [class.selected]="isSelected" (click)="select.emit(student)">
      <h3>{{ student.name }}</h3>
      <p>Course: {{ student.course }}</p>
      <p>Grade: {{ student.grade }}</p>
    </div>
  `,
  styles: [`
    .card { border: 1px solid #ccc; border-radius: 8px; padding: 12px 16px;
            width: 200px; cursor: pointer; }
    .card:hover { box-shadow: 0 2px 8px rgba(0,0,0,.2); }
    .selected { border-color: #1976d2; background: #e3f2fd; }
    h3 { margin: 0 0 8px; }
    p { margin: 4px 0; }
  `]
})
export class StudentCardComponent {
  @Input({ required: true }) student!: Student;
  @Input() isSelected = false;
  @Output() select = new EventEmitter<Student>();
}
