import './Welcome.css'

function Welcome({ name, rollNo, course, college }) {
  return (
    <div className="welcome-card">
      <h1>Welcome, {name}!</h1>
      <ul>
        <li><strong>Roll No:</strong> {rollNo}</li>
        <li><strong>Course:</strong> {course}</li>
        <li><strong>College:</strong> {college}</li>
      </ul>
    </div>
  )
}

export default Welcome
