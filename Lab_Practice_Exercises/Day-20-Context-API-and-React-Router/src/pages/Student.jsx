import { useAuth } from "../context/AuthContext.jsx";
import { useCourses } from "../context/CourseContext.jsx";

export default function Student() {
  const { user } = useAuth();
  const { courses, enrolledIds, unenroll } = useCourses();
  const enrolled = courses.filter((c) => enrolledIds.includes(c.id));

  return (
    <div>
      <h1>Student Dashboard</h1>
      <p>Welcome, {user.name} (@{user.username})</p>
      <h2>My Enrolled Courses</h2>
      {enrolled.length === 0 ? (
        <p>You have not enrolled in any courses yet.</p>
      ) : (
        <ul>
          {enrolled.map((c) => (
            <li key={c.id}>
              {c.title} ({c.duration}){" "}
              <button onClick={() => unenroll(c.id)}>Drop</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
