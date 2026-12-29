import { Component } from '@angular/core';
import { TemplateFormComponent } from './template-form.component';
import { ReactiveFormComponent } from './reactive-form.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [TemplateFormComponent, ReactiveFormComponent],
  template: `
    <h2 style="text-align:center">Student Registration</h2>
    <div class="tabs">
      <button [class.active]="mode === 'template'" (click)="mode = 'template'">Template-Driven</button>
      <button [class.active]="mode === 'reactive'" (click)="mode = 'reactive'">Reactive</button>
    </div>
    @if (mode === 'template') { <app-template-form /> } @else { <app-reactive-form /> }
  `
})
export class AppComponent {
  mode: 'template' | 'reactive' = 'template';
}
