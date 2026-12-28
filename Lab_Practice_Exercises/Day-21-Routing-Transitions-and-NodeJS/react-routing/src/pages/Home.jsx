import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div>
      <h2>Home</h2>
      <p>Welcome to the student portal.</p>
      <Link to="/students">View students</Link>
    </div>
  );
}
