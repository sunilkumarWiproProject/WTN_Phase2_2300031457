import { Link } from "react-router-dom";
import { students } from "../data.js";

export default function StudentList() {
  return (
    <ul>
      {students.map((s) => (
        <li key={s.id}>
          <Link to={`/students/${s.id}`}>{s.name}</Link>
        </li>
      ))}
    </ul>
  );
}
