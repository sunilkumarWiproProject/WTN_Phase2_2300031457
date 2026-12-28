import StudentCard from "./StudentCard.jsx";

function StudentList({ students, selectedId, onSelect }) {
  return (
    <section className="student-list">
      <h2>Students</h2>
      <div className="cards">
        {students.map((student) => (
          <StudentCard
            key={student.id}
            student={student}
            onSelect={onSelect}
            isSelected={student.id === selectedId}
          />
        ))}
      </div>
    </section>
  );
}

export default StudentList;
