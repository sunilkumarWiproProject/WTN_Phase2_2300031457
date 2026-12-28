import { useState } from "react";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import StudentList from "./components/StudentList.jsx";
import StudentDetails from "./components/StudentDetails.jsx";

const students = [
  { id: 1, name: "Anita Rao", rollNo: "S101", course: "Computer Science", email: "anita@example.com", grade: "A" },
  { id: 2, name: "Ravi Kumar", rollNo: "S102", course: "Electronics", email: "ravi@example.com", grade: "B+" },
  { id: 3, name: "Priya Sharma", rollNo: "S103", course: "Mechanical", email: "priya@example.com", grade: "A-" },
  { id: 4, name: "Arjun Mehta", rollNo: "S104", course: "Civil", email: "arjun@example.com", grade: "B" },
  { id: 5, name: "Sneha Reddy", rollNo: "S105", course: "Information Technology", email: "sneha@example.com", grade: "A+" },
];

function App() {
  const [selected, setSelected] = useState(null);

  return (
    <div className="app">
      <Header />
      <main className="main">
        <StudentList
          students={students}
          selectedId={selected?.id}
          onSelect={setSelected}
        />
        <StudentDetails student={selected} />
      </main>
      <Footer />
    </div>
  );
}

export default App;
