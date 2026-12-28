import { useState } from "react";
import StudentCard from "./StudentCard.jsx";

const STUDENTS = [
  { id: 101, name: "Anita Rao", department: "CSE", marks: 88 },
  { id: 102, name: "Ravi Kumar", department: "ECE", marks: 72 },
  { id: 103, name: "Sneha Reddy", department: "IT", marks: 91 },
  { id: 104, name: "Kiran Patel", department: "CSE", marks: 35 },
  { id: 105, name: "Meera Nair", department: "MECH", marks: 64 },
];

export default function StudentSearch() {
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = STUDENTS.filter(
    (s) =>
      s.name.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q) ||
      String(s.id).includes(q)
  );

  return (
    <div>
      <input
        type="text"
        placeholder="Search by name, department or ID"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="row">
        {filtered.length === 0 ? (
          <p>No students found.</p>
        ) : (
          filtered.map((s) => <StudentCard key={s.id} {...s} />)
        )}
      </div>
    </div>
  );
}
