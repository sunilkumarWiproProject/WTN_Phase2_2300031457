import { Component } from '@angular/core';
import { NgIf, NgFor, NgSwitch, NgSwitchCase, NgSwitchDefault } from '@angular/common';

@Component({
  selector: 'app-exercise2',
  imports: [NgIf, NgFor, NgSwitch, NgSwitchCase, NgSwitchDefault],
  template: `
    <h2>Exercise 2: Traditional Structural Directives</h2>

    <h3>*ngIf with else</h3>
    <button (click)="loggedIn = !loggedIn">Toggle login</button>
    <p *ngIf="loggedIn; else loggedOut">Welcome back, {{ user }}!</p>
    <ng-template #loggedOut><p>Please log in.</p></ng-template>

    <h3>*ngFor (with index and trackBy)</h3>
    <ul>
      <li *ngFor="let fruit of fruits; let i = index; trackBy: trackByFruit">
        {{ i + 1 }}. {{ fruit }}
      </li>
    </ul>

    <h3>*ngSwitch</h3>
    <select (change)="role = $any($event.target).value">
      <option value="admin">Admin</option>
      <option value="editor">Editor</option>
      <option value="viewer">Viewer</option>
      <option value="guest">Guest</option>
    </select>
    <div [ngSwitch]="role">
      <p *ngSwitchCase="'admin'">Admin: full access.</p>
      <p *ngSwitchCase="'editor'">Editor: can edit content.</p>
      <p *ngSwitchCase="'viewer'">Viewer: read-only access.</p>
      <p *ngSwitchDefault>Unknown role: limited access.</p>
    </div>

    <p class="note">
      Note: *ngIf, *ngFor and *ngSwitch still work but are deprecated in favor of the built-in
      &#64;if, &#64;for and &#64;switch blocks.
    </p>
  `,
})
export class Exercise2 {
  loggedIn = true;
  user = 'Abhinaya';
  fruits = ['Apple', 'Banana', 'Mango'];
  role = 'editor';

  trackByFruit(_index: number, fruit: string) {
    return fruit;
  }
}
