// Arrays
const numbers: number[] = [5, 12, 8, 21, 3];
const fruits: string[] = ["apple", "banana", "cherry"];

fruits.push("mango");
fruits.pop();
console.log("Fruits:", fruits, "Length:", fruits.length);
console.log("First:", fruits[0], "Last:", fruits[fruits.length - 1]);

console.log("Doubled:", numbers.map((n) => n * 2));
console.log("Greater than 8:", numbers.filter((n) => n > 8));
console.log("Sum:", numbers.reduce((a, b) => a + b, 0));
console.log("Sorted:", [...numbers].sort((a, b) => a - b));
console.log("Includes 21?", numbers.includes(21));
