function StudentDetails({ student }) {
  if (!student) {
    return (
      <section className="student-details">
        <h2>Student Details</h2>
        <p>Select a student to see details.</p>
      </section>
    );
  }

  return (
    <section className="student-details">
      <h2>Student Details</h2>
      <p><strong>Name:</strong> {student.name}</p>
      <p><strong>Roll No:</strong> {student.rollNo}</p>
      <p><strong>Course:</strong> {student.course}</p>
      <p><strong>Email:</strong> {student.email}</p>
      <p><strong>Grade:</strong> {student.grade}</p>
    </section>
  );
}

export default StudentDetails;
