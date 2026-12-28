import { Routes, Route, NavLink } from "react-router-dom";
import Home from "./pages/Home.jsx";
import Students from "./pages/Students.jsx";
import StudentList from "./pages/StudentList.jsx";
import StudentDetail from "./pages/StudentDetail.jsx";
import NotFound from "./pages/NotFound.jsx";

const linkStyle = ({ isActive }) => ({
  marginRight: 12,
  fontWeight: isActive ? "bold" : "normal",
});

export default function App() {
  return (
    <div style={{ fontFamily: "sans-serif", padding: 20 }}>
      {/* Exercise 3: navigation between pages */}
      <nav>
        <NavLink to="/" style={linkStyle} end>Home</NavLink>
        <NavLink to="/students" style={linkStyle}>Students</NavLink>
      </nav>
      <hr />

      <Routes>
        <Route path="/" element={<Home />} />

        {/* Exercise 1: nested routing (children render inside <Outlet /> of Students) */}
        <Route path="/students" element={<Students />}>
          <Route index element={<StudentList />} />
          {/* Exercise 2: dynamic route using student ID */}
          <Route path=":id" element={<StudentDetail />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}
