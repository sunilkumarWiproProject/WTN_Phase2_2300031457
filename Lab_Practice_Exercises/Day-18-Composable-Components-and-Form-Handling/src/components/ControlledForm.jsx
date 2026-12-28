import React, { useState } from "react";
import { TextField, SelectField, RadioGroup } from "./FormField.jsx";
import { DEPARTMENTS, GENDERS, validateField, validateAll } from "../validation.js";

const initial = { name: "", rollNumber: "", email: "", department: "", gender: "" };

// Exercise 2: React state is the single source of truth for every input.
export default function ControlledForm({ onSubmit }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    // Re-validate live once a field has shown an error.
    if (errors[name]) setErrors((er) => ({ ...er, [name]: validateField(name, value) }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setErrors((er) => ({ ...er, [name]: validateField(name, value) }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validateAll(values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onSubmit({ ...values, name: values.name.trim(), email: values.email.trim() });
    setValues(initial);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <TextField label="Student Name" name="name" value={values.name}
        onChange={handleChange} onBlur={handleBlur} error={errors.name} />
      <TextField label="Roll Number" name="rollNumber" value={values.rollNumber}
        onChange={handleChange} onBlur={handleBlur} error={errors.rollNumber} />
      <TextField label="Email" name="email" type="email" value={values.email}
        onChange={handleChange} onBlur={handleBlur} error={errors.email} />
      <SelectField label="Department" name="department" options={DEPARTMENTS}
        value={values.department} onChange={handleChange} onBlur={handleBlur}
        error={errors.department} />
      <RadioGroup label="Gender" name="gender" options={GENDERS}
        value={values.gender} onChange={handleChange} error={errors.gender} />
      <button type="submit">Register</button>
    </form>
  );
}
