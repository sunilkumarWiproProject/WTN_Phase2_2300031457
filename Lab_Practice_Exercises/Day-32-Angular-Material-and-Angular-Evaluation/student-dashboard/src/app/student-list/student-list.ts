import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Student } from '../student.model';
import { StudentService } from '../student.service';
import { StudentDialog } from '../student-dialog/student-dialog';

@Component({
  selector: 'app-student-list',
  imports: [
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './student-list.html',
  styleUrl: './student-list.scss',
})
export class StudentList implements OnInit {
  private readonly service = inject(StudentService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly columns = ['id', 'name', 'email', 'course', 'age', 'actions'];
  readonly dataSource = new MatTableDataSource<Student>([]);
  readonly error = signal('');

  @ViewChild(MatPaginator) set paginator(p: MatPaginator) {
    this.dataSource.paginator = p;
  }
  @ViewChild(MatSort) set sort(s: MatSort) {
    this.dataSource.sort = s;
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.service.getAll().subscribe({
      next: (students) => {
        this.dataSource.data = students;
        this.error.set('');
      },
      error: () =>
        this.error.set('Cannot reach the API. Start it with "npm run api" (http://localhost:3000).'),
    });
  }

  applyFilter(event: Event): void {
    this.dataSource.filter = (event.target as HTMLInputElement).value.trim().toLowerCase();
    this.dataSource.paginator?.firstPage();
  }

  add(): void {
    this.dialog
      .open(StudentDialog, { data: null })
      .afterClosed()
      .subscribe((result?: Student) => {
        if (!result) return;
        this.service.create(result).subscribe({
          next: () => {
            this.notify('Student added');
            this.load();
          },
          error: () => this.notify('Failed to add student'),
        });
      });
  }

  edit(student: Student): void {
    this.dialog
      .open(StudentDialog, { data: student })
      .afterClosed()
      .subscribe((result?: Student) => {
        if (!result || student.id === undefined) return;
        this.service.update(student.id, result).subscribe({
          next: () => {
            this.notify('Student updated');
            this.load();
          },
          error: () => this.notify('Failed to update student'),
        });
      });
  }

  remove(student: Student): void {
    if (student.id === undefined || !confirm(`Delete ${student.name}?`)) return;
    this.service.delete(student.id).subscribe({
      next: () => {
        this.notify('Student deleted');
        this.load();
      },
      error: () => this.notify('Failed to delete student'),
    });
  }

  private notify(message: string): void {
    this.snackBar.open(message, 'OK', { duration: 3000 });
  }
}
