export default function StudentCard({ id, name, department, marks }) {
  return (
    <div className="card">
      <h3>{name}</h3>
      <p>Student ID: {id}</p>
      <p>Department: {department}</p>
      <p>Marks: {marks}</p>
    </div>
  );
}
