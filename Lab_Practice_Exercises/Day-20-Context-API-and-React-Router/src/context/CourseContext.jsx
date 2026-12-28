import { createContext, useContext, useState } from "react";

const CourseContext = createContext(null);

const INITIAL_COURSES = [
  { id: 1, title: "React Fundamentals", duration: "4 weeks" },
  { id: 2, title: "JavaScript Advanced", duration: "6 weeks" },
  { id: 3, title: "Node.js Basics", duration: "5 weeks" },
];

export function CourseProvider({ children }) {
  const [courses] = useState(INITIAL_COURSES);
  const [enrolledIds, setEnrolledIds] = useState([]);

  const enroll = (id) =>
    setEnrolledIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  const unenroll = (id) =>
    setEnrolledIds((prev) => prev.filter((x) => x !== id));

  return (
    <CourseContext.Provider value={{ courses, enrolledIds, enroll, unenroll }}>
      {children}
    </CourseContext.Provider>
  );
}

export function useCourses() {
  const ctx = useContext(CourseContext);
  if (!ctx) throw new Error("useCourses must be used within CourseProvider");
  return ctx;
}
