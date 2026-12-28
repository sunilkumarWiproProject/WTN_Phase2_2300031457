import { useParams, useNavigate, Link } from "react-router-dom";
import { students } from "../data.js";

export default function StudentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const student = students.find((s) => s.id === Number(id));

  if (!student) {
    return (
      <div>
        <p>No student with ID {id}.</p>
        <Link to="/students">Back to list</Link>
      </div>
    );
  }

  return (
    <div>
      <h3>{student.name} (ID: {student.id})</h3>
      <p>Course: {student.course}</p>
      <p>Grade: {student.grade}</p>
      {/* Programmatic navigation */}
      <button onClick={() => navigate("/students")}>Back to list</button>
    </div>
  );
}
