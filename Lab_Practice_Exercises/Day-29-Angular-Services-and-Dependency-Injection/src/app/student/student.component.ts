import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Student } from '../student.model';
import { StudentService } from '../student.service';

@Component({
  selector: 'app-student',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './student.component.html',
})
export class StudentComponent implements OnInit {
  students: Student[] = [];
  newName = '';
  newCourse = '';

  // Exercise 3 / 5: Angular sees the constructor parameter type and injects
  // the StudentService instance from its injector. The component never calls `new`.
  constructor(private studentService: StudentService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.students = this.studentService.getStudents();
  }

  add(): void {
    if (!this.newName.trim()) {
      return;
    }
    this.studentService.addStudent({ name: this.newName, course: this.newCourse });
    this.newName = '';
    this.newCourse = '';
    this.load();
  }

  rename(student: Student, name: string): void {
    this.studentService.updateStudent({ ...student, name });
    this.load();
  }

  remove(id: number): void {
    this.studentService.deleteStudent(id);
    this.load();
  }

  searchId: number | null = null;
  foundStudent: Student | undefined;
  searched = false;

  find(): void {
    this.searched = true;
    this.foundStudent =
      this.searchId == null ? undefined : this.studentService.getStudentById(Number(this.searchId));
  }
}
