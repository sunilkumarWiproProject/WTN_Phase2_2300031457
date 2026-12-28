export default function StudentList({ students, onEdit, onDelete }) {
  if (students.length === 0) return <p className="empty">No students found.</p>;

  return (
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Name</th>
          <th>Email</th>
          <th>Course</th>
          <th>Age</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {students.map((s) => (
          <tr key={s.id}>
            <td>{s.id}</td>
            <td>{s.name}</td>
            <td>{s.email}</td>
            <td>{s.course}</td>
            <td>{s.age}</td>
            <td>
              <button onClick={() => onEdit(s)}>Edit</button>{" "}
              <button className="danger" onClick={() => onDelete(s)}>
                Delete
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
