// Exercise 5: modules, npm, buffers, streams, file system
const fs = require("fs");
const path = require("path");
const os = require("os");
const { add } = require("./mathUtils"); // custom module

// --- Node modules: built-in (fs, path, os), custom (./mathUtils), third-party (npm) ---
console.log("Custom module add(2,3):", add(2, 3));
console.log("Built-in os platform:", os.platform());

// --- npm: `npm init -y`, `npm install <pkg>` adds it to package.json and node_modules ---

// --- Buffers: raw binary data ---
const buf = Buffer.from("Hello");
console.log("Buffer:", buf, "->", buf.toString(), "| bytes:", buf.length);

// --- File system: sync and async ---
const file = path.join(__dirname, "sample.txt");
fs.writeFileSync(file, "Line 1\nLine 2\nLine 3\n");
console.log("readFileSync:", JSON.stringify(fs.readFileSync(file, "utf8")));

// --- Streams: process data in chunks instead of loading it all ---
const copy = path.join(__dirname, "sample-copy.txt");
fs.createReadStream(file, { encoding: "utf8" })
  .on("data", (chunk) => console.log("Stream chunk received, length:", chunk.length))
  .pipe(fs.createWriteStream(copy))
  .on("finish", () => {
    console.log("Stream copy finished. Copy contents:", JSON.stringify(fs.readFileSync(copy, "utf8")));
    fs.unlinkSync(file);
    fs.unlinkSync(copy);
  });
