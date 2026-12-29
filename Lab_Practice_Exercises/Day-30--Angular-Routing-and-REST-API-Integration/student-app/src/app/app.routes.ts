import { Routes } from '@angular/router';
import { Home } from './home';
import { StudentList } from './student-list';
import { StudentDetail } from './student-detail';
import { AddStudent } from './add-student';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', component: Home },
  { path: 'students', component: StudentList },
  { path: 'students/:id', component: StudentDetail }, // dynamic route
  { path: 'add-student', component: AddStudent },
  { path: '**', redirectTo: 'home' },
];
