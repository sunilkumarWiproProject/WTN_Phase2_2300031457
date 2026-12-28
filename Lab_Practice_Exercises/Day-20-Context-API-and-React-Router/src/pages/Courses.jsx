import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useCourses } from "../context/CourseContext.jsx";

export default function Courses() {
  const { courses, enrolledIds, enroll } = useCourses();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleEnroll = (id) => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: "/courses" } });
      return;
    }
    enroll(id);
  };

  return (
    <div>
      <h1>Courses</h1>
      <ul>
        {courses.map((c) => (
          <li key={c.id}>
            {c.title} ({c.duration}){" "}
            {enrolledIds.includes(c.id) ? (
              <em>Enrolled</em>
            ) : (
              <button onClick={() => handleEnroll(c.id)}>Enroll</button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
