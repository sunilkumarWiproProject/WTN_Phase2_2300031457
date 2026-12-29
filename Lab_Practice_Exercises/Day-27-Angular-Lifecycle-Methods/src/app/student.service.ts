import { Injectable } from '@angular/core';
import { Student } from './student.model';

// Providing the service in 'root' registers it with the root injector,
// so Angular creates one shared instance and injects it wherever it is requested.
@Injectable({ providedIn: 'root' })
export class StudentService {
  private students: Student[] = [
    { id: 1, name: 'Asha', course: 'Angular', grade: 88 },
    { id: 2, name: 'Ravi', course: 'TypeScript', grade: 76 },
    { id: 3, name: 'Meena', course: 'RxJS', grade: 92 },
  ];

  getStudents(): Student[] {
    return [...this.students];
  }

  getStudentById(id: number): Student | undefined {
    return this.students.find((s) => s.id === id);
  }

  addStudent(student: Omit<Student, 'id'>): Student {
    const nextId = this.students.reduce((max, s) => Math.max(max, s.id), 0) + 1;
    const created: Student = { ...student, id: nextId };
    this.students.push(created);
    return created;
  }

  updateStudent(updated: Student): boolean {
    const index = this.students.findIndex((s) => s.id === updated.id);
    if (index === -1) return false;
    this.students[index] = { ...updated };
    return true;
  }

  deleteStudent(id: number): boolean {
    const before = this.students.length;
    this.students = this.students.filter((s) => s.id !== id);
    return this.students.length < before;
  }
}
