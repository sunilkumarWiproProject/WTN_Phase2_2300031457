import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <h2>Welcome</h2>
    <p>Manage student records stored in MySQL through a Spring Boot REST API.</p>
    <a class="btn" routerLink="/students">View Students</a>
    <a class="btn" routerLink="/add-student">Add Student</a>
  `,
  styles: `.btn { margin-right: 0.5rem; }`,
})
export class Home {}
