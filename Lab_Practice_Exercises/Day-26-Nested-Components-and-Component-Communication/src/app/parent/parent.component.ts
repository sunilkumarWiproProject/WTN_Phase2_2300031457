import { Component } from '@angular/core';
import { ChildComponent } from '../child/child.component';
import { Student } from '../student.model';

// Exercise 1/5: owns the data and displays multiple cards through the child.
@Component({
  selector: 'app-parent',
  standalone: true,
  imports: [ChildComponent],
  template: `
    <h1>Parent Component</h1>
    <app-child [students]="students" (studentSelected)="onStudentSelected($event)" />

    <div class="selection">
      <h2>Selected Student (received from child)</h2>
      @if (selected) {
        <p>{{ selected.name }} | {{ selected.course }} | Grade {{ selected.grade }}</p>
      } @else {
        <p>No student selected yet.</p>
      }
    </div>
  `,
  styles: [`.selection { margin-top: 24px; }`]
})
export class ParentComponent {
  students: Student[] = [
    { id: 1, name: 'Asha Rao', course: 'Computer Science', grade: 'A' },
    { id: 2, name: 'Ravi Kumar', course: 'Mathematics', grade: 'B+' },
    { id: 3, name: 'Meena Iyer', course: 'Physics', grade: 'A-' },
    { id: 4, name: 'John Paul', course: 'Chemistry', grade: 'B' }
  ];

  selected: Student | null = null;

  onStudentSelected(student: Student): void {
    this.selected = student;
  }
}
