// Variables and data types
const studentName: string = "Abhinaya";
let age: number = 20;
let isEnrolled: boolean = true;
let grade: string | null = null;
let anything: any = "can be anything";
const tuple: [string, number] = ["Angular", 17];

console.log("Name:", studentName, typeof studentName);
console.log("Age:", age, typeof age);
console.log("Enrolled:", isEnrolled, typeof isEnrolled);
console.log("Grade:", grade);
console.log("Any:", anything);
console.log("Tuple:", tuple);

age = age + 1;
console.log("Next year age:", age);
