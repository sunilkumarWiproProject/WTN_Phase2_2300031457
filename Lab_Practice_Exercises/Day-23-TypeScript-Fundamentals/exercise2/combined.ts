// Combined: variables, data types, arrays, functions, loops, conditions
interface Student {
  name: string;
  marks: number[];
}

const students: Student[] = [
  { name: "Asha", marks: [90, 85, 92] },
  { name: "Ravi", marks: [60, 55, 70] },
  { name: "Meena", marks: [40, 45, 30] },
];

function average(marks: number[]): number {
  let total = 0;
  for (const m of marks) {
    total += m;
  }
  return total / marks.length;
}

function result(avg: number): string {
  if (avg >= 75) return "Distinction";
  if (avg >= 50) return "Pass";
  return "Fail";
}

for (const s of students) {
  const avg = average(s.marks);
  console.log(`${s.name}: average ${avg.toFixed(1)} -> ${result(avg)}`);
}
