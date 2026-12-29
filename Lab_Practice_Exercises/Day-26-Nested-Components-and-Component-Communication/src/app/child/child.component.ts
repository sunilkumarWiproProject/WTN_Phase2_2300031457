import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Student } from '../student.model';
import { StudentCardComponent } from '../student-card/student-card.component';

// Exercise 1/2/3: receives students from parent (@Input),
// sends the selected student back to parent (@Output).
@Component({
  selector: 'app-child',
  standalone: true,
  imports: [StudentCardComponent],
  template: `
    <h2>Child Component: Student List</h2>
    <div class="cards">
      @for (s of students; track s.id) {
        <app-student-card
          [student]="s"
          [isSelected]="s.id === selectedId"
          (select)="onSelect($event)" />
      }
    </div>
  `,
  styles: [`.cards { display: flex; flex-wrap: wrap; gap: 12px; }`]
})
export class ChildComponent {
  @Input() students: Student[] = [];
  @Output() studentSelected = new EventEmitter<Student>();

  selectedId: number | null = null;

  onSelect(student: Student): void {
    this.selectedId = student.id;
    this.studentSelected.emit(student);
  }
}
