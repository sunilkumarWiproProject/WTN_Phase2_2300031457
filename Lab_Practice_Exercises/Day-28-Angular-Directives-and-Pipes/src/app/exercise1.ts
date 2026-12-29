import { Component } from '@angular/core';

@Component({
  selector: 'app-exercise1',
  template: `
    <h2>Exercise 1: Control Flow (&#64;if, &#64;for, &#64;switch)</h2>

    <h3>&#64;if / &#64;else</h3>
    <button (click)="loggedIn = !loggedIn">Toggle login</button>
    @if (loggedIn) {
      <p>Welcome back, {{ user }}!</p>
    } @else {
      <p>Please log in.</p>
    }

    <h3>&#64;for (with track, index and &#64;empty)</h3>
    <button (click)="addFruit()">Add fruit</button>
    <button (click)="fruits = []">Clear</button>
    <ul>
      @for (fruit of fruits; track fruit; let i = $index, first = $first, last = $last) {
        <li>{{ i + 1 }}. {{ fruit }} @if (first) { (first) } @if (last) { (last) }</li>
      } @empty {
        <li>No fruits available.</li>
      }
    </ul>

    <h3>&#64;switch</h3>
    <select (change)="role = $any($event.target).value">
      <option value="admin">Admin</option>
      <option value="editor">Editor</option>
      <option value="viewer">Viewer</option>
      <option value="guest">Guest</option>
    </select>
    @switch (role) {
      @case ('admin') { <p>Admin: full access.</p> }
      @case ('editor') { <p>Editor: can edit content.</p> }
      @case ('viewer') { <p>Viewer: read-only access.</p> }
      @default { <p>Unknown role: limited access.</p> }
    }
  `,
})
export class Exercise1 {
  loggedIn = true;
  user = 'Abhinaya';
  fruits = ['Apple', 'Banana', 'Mango'];
  role = 'admin';

  private extra = ['Orange', 'Grapes', 'Pineapple', 'Kiwi'];

  addFruit() {
    const next = this.extra.shift();
    if (next) this.fruits = [...this.fruits, next];
  }
}
