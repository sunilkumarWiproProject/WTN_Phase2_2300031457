import React from "react";
import StudentList from "./StudentList.jsx";
import CourseList from "./CourseList.jsx";
import MouseTracker from "./MouseTracker.jsx";

const students = [
  { id: 1, name: "Asha" },
  { id: 2, name: "Ravi" },
  { id: 3, name: "Meena" },
];

const courses = [
  { id: 1, title: "React Basics" },
  { id: 2, title: "Node.js" },
  { id: 3, title: "Databases" },
];

export default function App() {
  return (
    <div style={{ fontFamily: "sans-serif", padding: 16 }}>
      <h1>HOC and Render Props</h1>
      <StudentList students={students} />
      <CourseList courses={courses} />

      <h2>Render props</h2>
      <MouseTracker
        render={({ x, y }) => (
          <p>
            Mouse at ({x}, {y})
          </p>
        )}
      />
    </div>
  );
}
