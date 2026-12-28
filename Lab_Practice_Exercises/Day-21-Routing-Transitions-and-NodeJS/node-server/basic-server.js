// Exercise 4: basic Node.js server using the http module
const http = require("http");

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Hello from a basic Node.js server!\n");
});

server.listen(3000, () => console.log("Basic server: http://localhost:3000"));
