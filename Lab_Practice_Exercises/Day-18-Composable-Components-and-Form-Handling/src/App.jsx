import React, { useState } from "react";
import ControlledForm from "./components/ControlledForm.jsx";
import UncontrolledForm from "./components/UncontrolledForm.jsx";
import StudentDetails from "./components/StudentDetails.jsx";

export default function App() {
  const [mode, setMode] = useState("controlled");
  const [students, setStudents] = useState([]);

  const addStudent = (data) =>
    setStudents((list) => [...list, { ...data, id: Date.now(), source: mode }]);

  return (
    <main>
      <h1>Student Registration</h1>
      <div className="tabs">
        {["controlled", "uncontrolled"].map((m) => (
          <button key={m} className={mode === m ? "active" : ""} onClick={() => setMode(m)}>
            {m[0].toUpperCase() + m.slice(1)} form
          </button>
        ))}
      </div>
      <section className="card">
        {mode === "controlled" ? (
          <ControlledForm onSubmit={addStudent} />
        ) : (
          <UncontrolledForm onSubmit={addStudent} />
        )}
      </section>
      <h2>Registered Students</h2>
      <section className="card">
        <StudentDetails students={students} />
      </section>
    </main>
  );
}
