import React from "react";
import withLogger from "./withLogger.jsx";

function CourseList({ courses }) {
  return (
    <section>
      <h2>Courses</h2>
      <ul>
        {courses.map((c) => (
          <li key={c.id}>{c.title}</li>
        ))}
      </ul>
    </section>
  );
}

// Exercise 2: wrapped with the HOC.
export default withLogger(CourseList);
