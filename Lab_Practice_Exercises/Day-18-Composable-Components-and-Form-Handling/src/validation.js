// Exercise 4: validation rules shared by both forms.
export const DEPARTMENTS = ["Computer Science", "Electronics", "Mechanical", "Civil", "Electrical"];
export const GENDERS = ["Male", "Female", "Other"];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ROLL_RE = /^[A-Za-z0-9]{6,12}$/; // letters/digits, 6-12 chars

export function validateField(name, value) {
  const v = (value ?? "").toString().trim();
  switch (name) {
    case "name":
      if (!v) return "Student name is required.";
      if (!/^[A-Za-z .'-]{2,}$/.test(v)) return "Enter a valid name (letters only, min 2).";
      return "";
    case "rollNumber":
      if (!v) return "Roll number is required.";
      if (!ROLL_RE.test(v)) return "Roll number must be 6-12 letters/digits.";
      return "";
    case "email":
      if (!v) return "Email is required.";
      if (!EMAIL_RE.test(v)) return "Enter a valid email address.";
      return "";
    case "department":
      return v ? "" : "Please select a department.";
    case "gender":
      return v ? "" : "Please select a gender.";
    default:
      return "";
  }
}

export function validateAll(values) {
  const errors = {};
  for (const key of Object.keys(values)) {
    const msg = validateField(key, values[key]);
    if (msg) errors[key] = msg;
  }
  return errors;
}
