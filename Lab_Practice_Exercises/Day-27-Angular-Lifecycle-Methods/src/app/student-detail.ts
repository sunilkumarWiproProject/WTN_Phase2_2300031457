import {
  AfterContentChecked,
  AfterContentInit,
  AfterViewChecked,
  AfterViewInit,
  Component,
  DoCheck,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
} from '@angular/core';
import { Student } from './student.model';

/**
 * Child component that implements all eight lifecycle hooks and logs each one.
 * Order on first render:
 *   ngOnChanges -> ngOnInit -> ngDoCheck -> ngAfterContentInit -> ngAfterContentChecked
 *   -> ngAfterViewInit -> ngAfterViewChecked
 * After that, ngOnChanges (only when an @Input reference changes), ngDoCheck,
 * ngAfterContentChecked and ngAfterViewChecked run on every change detection pass.
 * ngOnDestroy runs once when the component is removed.
 */
@Component({
  selector: 'app-student-detail',
  template: `
    @if (student) {
      <div class="detail">
        <h3>{{ student.name }}</h3>
        <p>Course: {{ student.course }}</p>
        <p>Grade: {{ student.grade }}</p>
        <ng-content></ng-content>
      </div>
    }
  `,
  styles: `
    .detail { border: 1px solid #888; padding: 8px; margin-top: 8px; }
  `,
})
export class StudentDetail
  implements OnChanges, OnInit, DoCheck, AfterContentInit, AfterContentChecked,
    AfterViewInit, AfterViewChecked, OnDestroy
{
  @Input() student?: Student;

  private timerId?: ReturnType<typeof setInterval>;
  private ticks = 0;

  // Exercise 3: track changes to input properties
  ngOnChanges(changes: SimpleChanges): void {
    for (const [prop, change] of Object.entries(changes)) {
      console.log(
        `[StudentDetail] ngOnChanges: ${prop}`,
        'previous =', change.previousValue,
        'current =', change.currentValue,
        'firstChange =', change.firstChange,
      );
    }
  }

  // Exercise 2 (for this component): initialization after first ngOnChanges
  ngOnInit(): void {
    console.log('[StudentDetail] ngOnInit');
    // A resource that needs cleanup in ngOnDestroy
    this.timerId = setInterval(() => {
      this.ticks++;
      console.log(`[StudentDetail] timer tick ${this.ticks}`);
    }, 5000);
  }

  ngDoCheck(): void {
    console.log('[StudentDetail] ngDoCheck');
  }

  ngAfterContentInit(): void {
    console.log('[StudentDetail] ngAfterContentInit');
  }

  ngAfterContentChecked(): void {
    console.log('[StudentDetail] ngAfterContentChecked');
  }

  ngAfterViewInit(): void {
    console.log('[StudentDetail] ngAfterViewInit');
  }

  ngAfterViewChecked(): void {
    console.log('[StudentDetail] ngAfterViewChecked');
  }

  // Exercise 4: cleanup
  ngOnDestroy(): void {
    console.log('[StudentDetail] ngOnDestroy: clearing timer');
    if (this.timerId !== undefined) {
      clearInterval(this.timerId);
    }
  }
}
