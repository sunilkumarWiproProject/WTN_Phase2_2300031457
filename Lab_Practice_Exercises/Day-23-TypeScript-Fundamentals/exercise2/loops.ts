// Loops
console.log("for loop:");
for (let i = 1; i <= 5; i++) {
  console.log(i);
}

console.log("while loop:");
let count = 3;
while (count > 0) {
  console.log("Countdown", count);
  count--;
}

console.log("do...while loop:");
let j = 0;
do {
  console.log("j =", j);
  j++;
} while (j < 3);

const colors: string[] = ["red", "green", "blue"];

console.log("for...of:");
for (const color of colors) {
  console.log(color);
}

console.log("forEach with index:");
colors.forEach((color, index) => console.log(index, color));

console.log("Multiplication table of 7:");
for (let i = 1; i <= 10; i++) {
  console.log(`7 x ${i} = ${7 * i}`);
}
