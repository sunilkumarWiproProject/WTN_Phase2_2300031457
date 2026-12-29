import { Routes } from '@angular/router';
import { StudentComponent } from './student/student.component';
import { StudentProfileComponent } from './student-profile/student-profile.component';

export const routes: Routes = [
  { path: '', redirectTo: 'student', pathMatch: 'full' },
  { path: 'student', component: StudentComponent, title: 'Student - Data Binding' },
  { path: 'profile', component: StudentProfileComponent, title: 'Student Profile' },
  { path: '**', redirectTo: 'student' },
];
