import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8081/api",
  timeout: 10000,
});

export const getStudents = () => api.get("/students").then((r) => r.data);
export const searchStudents = (keyword) =>
  api.get("/students/search", { params: { keyword } }).then((r) => r.data);
export const createStudent = (s) => api.post("/students", s).then((r) => r.data);
export const updateStudent = (id, s) => api.put(`/students/${id}`, s).then((r) => r.data);
export const deleteStudent = (id) => api.delete(`/students/${id}`);

// Turns an axios error into a readable message.
export function errorMessage(err) {
  if (err.response) return err.response.data?.message || `Server error (${err.response.status})`;
  if (err.request) return "Cannot reach the server. Is the Spring Boot backend running on port 8081?";
  return err.message;
}
