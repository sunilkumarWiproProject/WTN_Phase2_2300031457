// Exercise 6: server returning student information as JSON
//   GET /students      -> all students
//   GET /students/:id  -> one student
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3001;
const DATA_FILE = path.join(__dirname, "students.json");

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body, null, 2));
}

const server = http.createServer((req, res) => {
  if (req.method !== "GET") return send(res, 405, { error: "Method not allowed" });

  const { pathname } = new URL(req.url, `http://${req.headers.host}`);

  fs.readFile(DATA_FILE, "utf8", (err, text) => {
    if (err) return send(res, 500, { error: "Could not read student data" });
    const students = JSON.parse(text);

    if (pathname === "/students") return send(res, 200, students);

    const match = pathname.match(/^\/students\/(\d+)$/);
    if (match) {
      const student = students.find((s) => s.id === Number(match[1]));
      return student ? send(res, 200, student) : send(res, 404, { error: "Student not found" });
    }

    send(res, 404, { error: "Route not found" });
  });
});

server.listen(PORT, () => console.log(`Student API: http://localhost:${PORT}/students`));
