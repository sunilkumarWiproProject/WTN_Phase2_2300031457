import React, { useRef, useState } from "react";
import { TextField, SelectField, RadioGroup } from "./FormField.jsx";
import { DEPARTMENTS, GENDERS, validateAll } from "../validation.js";

// Exercise 3: the DOM holds the values; we read them via refs on submit.
export default function UncontrolledForm({ onSubmit }) {
  const nameRef = useRef(null);
  const rollRef = useRef(null);
  const emailRef = useRef(null);
  const deptRef = useRef(null);
  const formRef = useRef(null);
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const values = {
      name: nameRef.current.value,
      rollNumber: rollRef.current.value,
      email: emailRef.current.value,
      department: deptRef.current.value,
      gender: new FormData(formRef.current).get("gender") ?? "",
    };
    const errs = validateAll(values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onSubmit({ ...values, name: values.name.trim(), email: values.email.trim() });
    formRef.current.reset();
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      <TextField label="Student Name" name="name" inputRef={nameRef}
        defaultValue="" error={errors.name} />
      <TextField label="Roll Number" name="rollNumber" inputRef={rollRef}
        defaultValue="" error={errors.rollNumber} />
      <TextField label="Email" name="email" type="email" inputRef={emailRef}
        defaultValue="" error={errors.email} />
      <SelectField label="Department" name="department" options={DEPARTMENTS}
        inputRef={deptRef} defaultValue="" error={errors.department} />
      <RadioGroup label="Gender" name="gender" options={GENDERS} defaultValue=""
        error={errors.gender} />
      <button type="submit">Register</button>
    </form>
  );
}
