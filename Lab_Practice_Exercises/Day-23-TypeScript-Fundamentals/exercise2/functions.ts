// Functions
function add(a: number, b: number): number {
  return a + b;
}

const multiply = (a: number, b: number): number => a * b;

function greet(name: string, greeting: string = "Hello"): string {
  return `${greeting}, ${name}!`;
}

function sumAll(...nums: number[]): number {
  return nums.reduce((total, n) => total + n, 0);
}

function factorial(n: number): number {
  return n <= 1 ? 1 : n * factorial(n - 1);
}

console.log("add(2, 3) =", add(2, 3));
console.log("multiply(4, 5) =", multiply(4, 5));
console.log(greet("Abhinaya"));
console.log(greet("Abhinaya", "Welcome"));
console.log("sumAll(1, 2, 3, 4) =", sumAll(1, 2, 3, 4));
console.log("factorial(5) =", factorial(5));
