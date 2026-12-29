import { Component } from '@angular/core';
import { NgClass, NgStyle } from '@angular/common';

@Component({
  selector: 'app-exercise3',
  imports: [NgClass, NgStyle],
  styles: `
    .box { padding: 12px; border: 1px solid #999; margin: 8px 0; }
    .highlight { background: #fff3cd; }
    .bold { font-weight: bold; }
    .rounded { border-radius: 10px; }
    .success { color: green; }
    .error { color: red; }
  `,
  template: `
    <h2>Exercise 3: Attribute Directives (ngClass, ngStyle)</h2>

    <h3>ngClass</h3>
    <label><input type="checkbox" [checked]="isHighlighted" (change)="isHighlighted = !isHighlighted" /> highlight</label>
    <label><input type="checkbox" [checked]="isBold" (change)="isBold = !isBold" /> bold</label>
    <label><input type="checkbox" [checked]="isRounded" (change)="isRounded = !isRounded" /> rounded</label>
    <div class="box" [ngClass]="{ highlight: isHighlighted, bold: isBold, rounded: isRounded }">
      Object syntax: classes toggle with the checkboxes.
    </div>
    <div class="box" [ngClass]="isValid ? 'success' : 'error'">
      String syntax: {{ isValid ? 'Valid input' : 'Invalid input' }}
      <button (click)="isValid = !isValid">Toggle</button>
    </div>
    <div class="box" [ngClass]="['bold', 'highlight']">Array syntax.</div>

    <h3>ngStyle</h3>
    <label>Font size: <input type="range" min="12" max="40" [value]="fontSize" (input)="fontSize = +$any($event.target).value" /> {{ fontSize }}px</label>
    <label>Color: <input type="color" [value]="color" (input)="color = $any($event.target).value" /></label>
    <div class="box" [ngStyle]="{ 'font-size.px': fontSize, color: color, 'background-color': bg }">
      Styled with ngStyle.
    </div>
  `,
})
export class Exercise3 {
  isHighlighted = true;
  isBold = false;
  isRounded = true;
  isValid = true;
  fontSize = 18;
  color = '#0057b8';
  bg = '#eef5ff';
}
