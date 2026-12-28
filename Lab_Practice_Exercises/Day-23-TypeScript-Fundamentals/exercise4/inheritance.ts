// Exercise 4: Inheritance
import { Student } from "../exercise3/student";

export class GraduateStudent extends Student {
  thesisTitle: string;

  constructor(id: number, name: string, marks: number[], thesisTitle: string) {
    super(id, name, marks);
    this.thesisTitle = thesisTitle;
  }

  // Method overriding
  display(): void {
    super.display();
    console.log(`   Thesis: ${this.thesisTitle}`);
  }
}

if (process.argv[1]?.endsWith("inheritance.ts")) {
  new Student(1, "Asha", [90, 85, 92]).display();
  new GraduateStudent(2, "Ravi", [70, 80, 75], "Machine Learning in Healthcare").display();
}
