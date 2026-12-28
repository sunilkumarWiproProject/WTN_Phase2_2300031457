// Exercise 5: Interfaces
export interface Person {
  id: number;
  name: string;
  display(): void;
}

export interface Gradable {
  average(): number;
  grade(): string;
}

// A class can implement multiple interfaces
export class CollegeStudent implements Person, Gradable {
  constructor(
    public id: number,
    public name: string,
    public marks: number[]
  ) {}

  average(): number {
    return this.marks.reduce((a, b) => a + b, 0) / this.marks.length;
  }

  grade(): string {
    const avg = this.average();
    return avg >= 75 ? "Distinction" : avg >= 50 ? "Pass" : "Fail";
  }

  display(): void {
    console.log(`${this.id} - ${this.name}: ${this.average().toFixed(1)} (${this.grade()})`);
  }
}

// An interface can also describe a plain object
const teacher: Person = {
  id: 100,
  name: "Mr. Kumar",
  display() {
    console.log(`${this.id} - ${this.name} (Teacher)`);
  },
};

if (process.argv[1]?.endsWith("interfaces.ts")) {
  teacher.display();
  new CollegeStudent(1, "Meena", [88, 79, 94]).display();
}
