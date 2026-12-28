// Conditions
function checkNumber(n: number): string {
  if (n > 0) {
    return "positive";
  } else if (n < 0) {
    return "negative";
  }
  return "zero";
}

function gradeFor(marks: number): string {
  if (marks >= 90) return "A";
  if (marks >= 75) return "B";
  if (marks >= 50) return "C";
  return "Fail";
}

function dayType(day: string): string {
  switch (day.toLowerCase()) {
    case "saturday":
    case "sunday":
      return "Weekend";
    default:
      return "Weekday";
  }
}

const age = 18;
console.log(age >= 18 ? "Adult" : "Minor");

console.log("5 is", checkNumber(5));
console.log("-3 is", checkNumber(-3));
console.log("0 is", checkNumber(0));
console.log("Marks 82 ->", gradeFor(82));
console.log("Sunday is a", dayType("Sunday"));
console.log("Monday is a", dayType("Monday"));
