import { Routes } from '@angular/router';
import { Dashboard } from './dashboard/dashboard';
import { StudentList } from './student-list/student-list';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', component: Dashboard },
  { path: 'students', component: StudentList },
  { path: '**', redirectTo: 'dashboard' },
];
