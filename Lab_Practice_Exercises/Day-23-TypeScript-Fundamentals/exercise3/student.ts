// Exercise 3: Student class with properties, constructor and methods
export class Student {
  id: number;
  name: string;
  marks: number[];

  constructor(id: number, name: string, marks: number[]) {
    this.id = id;
    this.name = name;
    this.marks = marks;
  }

  average(): number {
    return this.marks.reduce((a, b) => a + b, 0) / this.marks.length;
  }

  grade(): string {
    const avg = this.average();
    if (avg >= 90) return "A";
    if (avg >= 75) return "B";
    if (avg >= 50) return "C";
    return "Fail";
  }

  display(): void {
    console.log(
      `ID: ${this.id}, Name: ${this.name}, Average: ${this.average().toFixed(1)}, Grade: ${this.grade()}`
    );
  }
}

if (process.argv[1]?.endsWith("student.ts")) {
  const s = new Student(1, "Asha", [90, 85, 92]);
  s.display();
}
