import { Component, computed, signal } from '@angular/core';
import { UpperCasePipe, DecimalPipe } from '@angular/common';

interface Student {
  id: number;
  name: string;
  department: string;
  cgpa: number;
}

@Component({
  selector: 'app-exercise5',
  imports: [UpperCasePipe, DecimalPipe],
  styles: `
    table { border-collapse: collapse; margin-top: 8px; }
    td, th { border: 1px solid #999; padding: 6px 10px; text-align: left; }
    .top { background: #d4edda; }
    .low { color: #b00020; }
  `,
  template: `
    <h2>Exercise 5: Student List with Department Filter</h2>

    <label>
      Department:
      <select (change)="selected.set($any($event.target).value)">
        <option value="All">All</option>
        @for (d of departments; track d) {
          <option [value]="d">{{ d }}</option>
        }
      </select>
    </label>

    <p>Showing {{ filtered().length }} of {{ students.length }} students</p>

    @if (filtered().length) {
      <table>
        <tr><th>ID</th><th>Name</th><th>Department</th><th>CGPA</th></tr>
        @for (s of filtered(); track s.id) {
          <tr [class.top]="s.cgpa >= 9" [class.low]="s.cgpa < 7">
            <td>{{ s.id }}</td>
            <td>{{ s.name }}</td>
            <td>{{ s.department | uppercase }}</td>
            <td>{{ s.cgpa | number: '1.1-2' }}</td>
          </tr>
        }
      </table>
    } @else {
      <p>No students found in this department.</p>
    }
  `,
})
export class Exercise5 {
  students: Student[] = [
    { id: 1, name: 'Asha Rao', department: 'CSE', cgpa: 9.2 },
    { id: 2, name: 'Ravi Kumar', department: 'ECE', cgpa: 8.1 },
    { id: 3, name: 'Meena Iyer', department: 'CSE', cgpa: 6.8 },
    { id: 4, name: 'Karthik S', department: 'MECH', cgpa: 7.5 },
    { id: 5, name: 'Divya Nair', department: 'ECE', cgpa: 9.0 },
    { id: 6, name: 'Arjun Patel', department: 'CIVIL', cgpa: 6.5 },
    { id: 7, name: 'Sneha Reddy', department: 'MECH', cgpa: 8.7 },
  ];

  departments = [...new Set(this.students.map((s) => s.department))];
  selected = signal('All');
  filtered = computed(() =>
    this.selected() === 'All'
      ? this.students
      : this.students.filter((s) => s.department === this.selected()),
  );
}
