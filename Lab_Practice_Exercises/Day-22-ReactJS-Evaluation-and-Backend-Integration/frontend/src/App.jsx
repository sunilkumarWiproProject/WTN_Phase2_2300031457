import { useCallback, useEffect, useState } from "react";
import StudentForm from "./components/StudentForm";
import StudentList from "./components/StudentList";
import SearchBar from "./components/SearchBar";
import {
  createStudent,
  deleteStudent,
  errorMessage,
  getStudents,
  searchStudents,
  updateStudent,
} from "./api";

export default function App() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState(null);
  const [keyword, setKeyword] = useState("");

  const load = useCallback(async (kw = "") => {
    setLoading(true);
    setError("");
    try {
      setStudents(kw.trim() ? await searchStudents(kw.trim()) : await getStudents());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced load: runs on mount and whenever the search keyword changes.
  useEffect(() => {
    const t = setTimeout(() => load(keyword), 300);
    return () => clearTimeout(t);
  }, [keyword, load]);

  const flash = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(""), 3000);
  };

  const handleSave = async (data) => {
    setSaving(true);
    setError("");
    try {
      if (editing) {
        await updateStudent(editing.id, data);
        flash("Student updated");
      } else {
        await createStudent(data);
        flash("Student registered");
      }
      setEditing(null);
      await load(keyword);
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (student) => {
    if (!window.confirm(`Delete ${student.name}?`)) return;
    setError("");
    try {
      await deleteStudent(student.id);
      if (editing?.id === student.id) setEditing(null);
      flash("Student deleted");
      await load(keyword);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <div className="container">
      <h1>Student Management</h1>

      {error && <div className="alert error">{error}</div>}
      {success && <div className="alert success">{success}</div>}

      <StudentForm
        key={editing?.id ?? "new"}
        initial={editing}
        saving={saving}
        onSubmit={handleSave}
        onCancel={() => setEditing(null)}
      />

      <SearchBar value={keyword} onChange={setKeyword} />

      {loading ? (
        <p className="loading">Loading students...</p>
      ) : (
        <StudentList students={students} onEdit={setEditing} onDelete={handleDelete} />
      )}
    </div>
  );
}
