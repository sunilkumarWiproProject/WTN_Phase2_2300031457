import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Student } from './student.model';
import { StudentService } from './student.service';
import { StudentDetail } from './student-detail';

@Component({
  selector: 'app-student',
  imports: [FormsModule, StudentDetail],
  templateUrl: './student.html',
  styleUrl: './student.css',
})
export class StudentComponent implements OnInit, OnDestroy {
  // Dependency injection: Angular supplies the StudentService instance.
  private studentService = inject(StudentService);

  students = signal<Student[]>([]);
  selected = signal<Student | undefined>(undefined);
  showDetail = signal(true);

  newName = '';
  newCourse = '';
  newGrade = 0;

  // Exercise 2 (lifecycle): load student records on init
  ngOnInit(): void {
    console.log('[StudentComponent] ngOnInit: loading students');
    this.loadStudents();
  }

  ngOnDestroy(): void {
    console.log('[StudentComponent] ngOnDestroy');
  }

  loadStudents(): void {
    this.students.set(this.studentService.getStudents());
  }

  select(id: number): void {
    this.selected.set(this.studentService.getStudentById(id));
  }

  add(): void {
    if (!this.newName.trim()) return;
    this.studentService.addStudent({
      name: this.newName.trim(),
      course: this.newCourse.trim(),
      grade: this.newGrade,
    });
    this.newName = '';
    this.newCourse = '';
    this.newGrade = 0;
    this.loadStudents();
  }

  // Replaces the selected student with a new object so the child's ngOnChanges fires.
  bumpGrade(student: Student): void {
    const updated = { ...student, grade: Math.min(100, student.grade + 1) };
    this.studentService.updateStudent(updated);
    this.loadStudents();
    if (this.selected()?.id === updated.id) this.selected.set(updated);
  }

  remove(id: number): void {
    this.studentService.deleteStudent(id);
    if (this.selected()?.id === id) this.selected.set(undefined);
    this.loadStudents();
  }

  // Toggling removes the child from the DOM, triggering its ngOnDestroy.
  toggleDetail(): void {
    this.showDetail.update((v) => !v);
  }
}
