import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { Student } from '../student.model';
import { StudentService } from '../student.service';

@Component({
  selector: 'app-dashboard',
  imports: [MatCardModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private readonly service = inject(StudentService);
  readonly students = signal<Student[]>([]);
  readonly total = computed(() => this.students().length);
  readonly courses = computed(() => new Set(this.students().map((s) => s.course)).size);
  readonly averageAge = computed(() => {
    const list = this.students();
    return list.length ? (list.reduce((sum, s) => sum + s.age, 0) / list.length).toFixed(1) : '0';
  });

  ngOnInit(): void {
    this.service.getAll().subscribe({ next: (s) => this.students.set(s) });
  }
}
