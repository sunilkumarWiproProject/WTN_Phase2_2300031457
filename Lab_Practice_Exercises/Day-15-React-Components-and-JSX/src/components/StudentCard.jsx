function StudentCard({ student, onSelect, isSelected }) {
  return (
    <div className={`card${isSelected ? " selected" : ""}`}>
      <h3>{student.name}</h3>
      <p>Roll No: {student.rollNo}</p>
      <p>Course: {student.course}</p>
      <button onClick={() => onSelect(student)}>View Details</button>
    </div>
  );
}

export default StudentCard;
