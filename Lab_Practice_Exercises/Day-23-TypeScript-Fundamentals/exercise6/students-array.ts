// Exercise 6: Array of Student objects
import { Student } from "../exercise3/student";
import { GraduateStudent } from "../exercise4/inheritance";

const students: Student[] = [
  new Student(1, "Asha", [90, 85, 92]),
  new Student(2, "Ravi", [60, 55, 70]),
  new Student(3, "Meena", [40, 45, 30]),
  new GraduateStudent(4, "Kiran", [80, 78, 85], "Cloud Computing"),
];

console.log("All students:");
students.forEach((s) => s.display());

console.log("\nPassed students:");
students.filter((s) => s.grade() !== "Fail").forEach((s) => console.log(s.name));

const top = students.reduce((best, s) => (s.average() > best.average() ? s : best));
console.log(`\nTopper: ${top.name} (${top.average().toFixed(1)})`);
