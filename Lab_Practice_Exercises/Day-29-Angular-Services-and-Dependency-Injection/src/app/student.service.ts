import { Injectable } from '@angular/core';
import { Student } from './student.model';

// Exercise 1: the service. providedIn: 'root' registers one shared instance
// with Angular's root injector.
@Injectable({
  providedIn: 'root',
})
export class StudentService {
  // Exercise 2: data moved here from StudentComponent.
  private students: Student[] = [
    { id: 1, name: 'Asha', course: 'Angular' },
    { id: 2, name: 'Ravi', course: 'TypeScript' },
    { id: 3, name: 'Meena', course: 'RxJS' },
  ];

  // Exercise 4: methods.
  getStudents(): Student[] {
    return [...this.students];
  }

  getStudentById(id: number): Student | undefined {
    return this.students.find((s) => s.id === id);
  }

  addStudent(student: Omit<Student, 'id'>): Student {
    const nextId = this.students.reduce((max, s) => Math.max(max, s.id), 0) + 1;
    const created: Student = { id: nextId, ...student };
    this.students.push(created);
    return created;
  }

  updateStudent(updated: Student): boolean {
    const index = this.students.findIndex((s) => s.id === updated.id);
    if (index === -1) {
      return false;
    }
    this.students[index] = { ...updated };
    return true;
  }

  deleteStudent(id: number): boolean {
    const before = this.students.length;
    this.students = this.students.filter((s) => s.id !== id);
    return this.students.length < before;
  }
}
