import { Component } from '@angular/core';
import { Exercise1 } from './exercise1';
import { Exercise2 } from './exercise2';
import { Exercise3 } from './exercise3';
import { Exercise4 } from './exercise4';
import { Exercise5 } from './exercise5';

@Component({
  selector: 'app-root',
  imports: [Exercise1, Exercise2, Exercise3, Exercise4, Exercise5],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
