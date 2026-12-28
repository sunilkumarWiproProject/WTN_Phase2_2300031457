import { useState } from "react";

const empty = { name: "", email: "", course: "", age: "" };

export default function StudentForm({ initial, saving, onSubmit, onCancel }) {
  const [form, setForm] = useState(initial ? { ...initial } : empty);
  const [formError, setFormError] = useState("");

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.course.trim() || !form.age) {
      setFormError("All fields are required");
      return;
    }
    if (Number(form.age) < 1) {
      setFormError("Age must be positive");
      return;
    }
    setFormError("");
    const ok = await onSubmit({
      name: form.name.trim(),
      email: form.email.trim(),
      course: form.course.trim(),
      age: Number(form.age),
    });
    if (ok && !initial) setForm(empty);
  };

  return (
    <form onSubmit={submit} className="form">
      <h2>{initial ? `Update Student #${initial.id}` : "Register Student"}</h2>
      {formError && <div className="alert error">{formError}</div>}
      <input name="name" placeholder="Name" value={form.name} onChange={change} />
      <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} />
      <input name="course" placeholder="Course" value={form.course} onChange={change} />
      <input name="age" type="number" min="1" placeholder="Age" value={form.age} onChange={change} />
      <div>
        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : initial ? "Update" : "Register"}
        </button>{" "}
        {initial && (
          <button type="button" className="secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
