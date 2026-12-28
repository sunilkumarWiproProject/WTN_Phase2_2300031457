import React from "react";
import withLogger from "./withLogger.jsx";

function StudentList({ students }) {
  return (
    <section>
      <h2>Students</h2>
      <ul>
        {students.map((s) => (
          <li key={s.id}>{s.name}</li>
        ))}
      </ul>
    </section>
  );
}

// Exercise 2: wrapped with the HOC.
export default withLogger(StudentList);
