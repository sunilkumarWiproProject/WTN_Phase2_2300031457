import { Component } from '@angular/core';
import { StudentComponent } from './student';

@Component({
  imports: [StudentComponent],
  selector: 'app-root',
  template: `<app-student />`,
})
export class App {}
