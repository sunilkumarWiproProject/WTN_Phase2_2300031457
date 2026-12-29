import { Component } from '@angular/core';
import { UpperCasePipe, LowerCasePipe, DatePipe, CurrencyPipe, DecimalPipe } from '@angular/common';

@Component({
  selector: 'app-exercise4',
  imports: [UpperCasePipe, LowerCasePipe, DatePipe, CurrencyPipe, DecimalPipe],
  styles: `
    table { border-collapse: collapse; }
    td, th { border: 1px solid #999; padding: 6px 10px; text-align: left; }
  `,
  template: `
    <h2>Exercise 4: Built-in Pipes</h2>
    <table>
      <tr><th>Pipe</th><th>Expression</th><th>Output</th></tr>
      <tr><td>UpperCasePipe</td><td>name | uppercase</td><td>{{ name | uppercase }}</td></tr>
      <tr><td>LowerCasePipe</td><td>name | lowercase</td><td>{{ name | lowercase }}</td></tr>
      <tr><td>DatePipe</td><td>today | date</td><td>{{ today | date }}</td></tr>
      <tr><td>DatePipe</td><td>today | date:'fullDate'</td><td>{{ today | date: 'fullDate' }}</td></tr>
      <tr><td>DatePipe</td><td>today | date:'dd/MM/yyyy HH:mm'</td><td>{{ today | date: 'dd/MM/yyyy HH:mm' }}</td></tr>
      <tr><td>CurrencyPipe</td><td>price | currency</td><td>{{ price | currency }}</td></tr>
      <tr><td>CurrencyPipe</td><td>price | currency:'INR':'symbol':'1.0-0'</td><td>{{ price | currency: 'INR' : 'symbol' : '1.0-0' }}</td></tr>
      <tr><td>DecimalPipe</td><td>pi | number:'1.2-4'</td><td>{{ pi | number: '1.2-4' }}</td></tr>
      <tr><td>DecimalPipe</td><td>big | number</td><td>{{ big | number }}</td></tr>
      <tr><td>Chained</td><td>name | lowercase | uppercase</td><td>{{ name | lowercase | uppercase }}</td></tr>
    </table>
  `,
})
export class Exercise4 {
  name = 'Angular Directives And Pipes';
  today = new Date();
  price = 1234.5;
  pi = 3.14159265;
  big = 9876543.21;
}
