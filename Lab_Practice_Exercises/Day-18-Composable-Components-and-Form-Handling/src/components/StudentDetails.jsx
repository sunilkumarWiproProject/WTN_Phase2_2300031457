import React from "react";

// Exercise 5: show submitted students.
export default function StudentDetails({ students }) {
  if (!students.length) return <p className="muted">No students registered yet.</p>;
  return (
    <table>
      <thead>
        <tr>
          <th>#</th><th>Name</th><th>Roll No.</th><th>Email</th><th>Department</th>
          <th>Gender</th><th>Form</th>
        </tr>
      </thead>
      <tbody>
        {students.map((s, i) => (
          <tr key={s.id}>
            <td>{i + 1}</td>
            <td>{s.name}</td>
            <td>{s.rollNumber}</td>
            <td>{s.email}</td>
            <td>{s.department}</td>
            <td>{s.gender}</td>
            <td>{s.source}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
