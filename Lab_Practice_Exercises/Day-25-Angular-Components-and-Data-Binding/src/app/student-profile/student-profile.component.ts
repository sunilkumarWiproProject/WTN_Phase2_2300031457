import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface Student {
  name: string;
  rollNo: number;
  email: string;
  course: string;
  year: number;
  cgpa: number;
  skills: string[];
}

// Exercise 6: Student Profile page
@Component({
  selector: 'app-student-profile',
  imports: [FormsModule],
  templateUrl: './student-profile.component.html',
  styleUrl: './student-profile.component.css',
})
export class StudentProfileComponent {
  student: Student = {
    name: 'Venkata Sunil Kumar',
    rollNo: 101,
    email: 'venkata.sunil@example.com',
    course: 'Computer Science',
    year: 3,
    cgpa: 8.7,
    skills: ['Angular', 'TypeScript', 'HTML', 'CSS'],
  };

  courses = ['Computer Science', 'Electronics', 'Mechanical', 'Civil'];
  isEditing = false;
  newSkill = '';

  get avatarUrl(): string {
    return `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(this.student.name)}`;
  }

  toggleEdit(): void {
    this.isEditing = !this.isEditing;
  }

  addSkill(): void {
    const skill = this.newSkill.trim();
    if (skill && !this.student.skills.includes(skill)) {
      this.student.skills.push(skill);
    }
    this.newSkill = '';
  }

  removeSkill(skill: string): void {
    this.student.skills = this.student.skills.filter((s) => s !== skill);
  }
}
