import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Home() {
  const { isAuthenticated } = useAuth();
  return (
    <div>
      <h1>Welcome to the Student Portal</h1>
      <p>Browse courses and manage your learning from the student dashboard.</p>
      {!isAuthenticated && (
        <p>
          <Link to="/login">Login</Link> to access your dashboard.
        </p>
      )}
    </div>
  );
}
