// Prints every request in the Postman collection as a Markdown table (folder, method, URL, expected status, tests).
//   node scripts/list-postman-requests.js > documentation/postman-requests.md
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'postman', 'Online-Exam-System.postman_collection.json');
const collection = JSON.parse(fs.readFileSync(file, 'utf8'));

const rows = [];
let n = 0;
let assertions = 0;
for (const folder of collection.item) {
  for (const item of folder.item) {
    n++;
    const req = item.request;
    const url = (typeof req.url === 'string' ? req.url : req.url.raw).replace('{{baseUrl}}', '');
    const script = (item.event || []).filter((e) => e.listen === 'test').flatMap((e) => e.script.exec).join('\n');
    const tests = (script.match(/pm\.test\(/g) || []).length;
    assertions += tests;
    const status = (script.match(/have\.status\((\d+)\)/) || [])[1] || (tests ? '200 (content checked)' : 'info only');
    rows.push(`| ${n} | ${folder.name.replace(/^\d+b?\.\s*/, '')} | ${item.name} | \`${req.method}\` | \`${url}\` | ${status} | ${tests} |`);
  }
}

const out = [
  `Collection: **${collection.info.name}**: ${n} requests, ${assertions} test assertions.`,
  '',
  '| # | Folder | Request | Method | URL (after `{{baseUrl}}`) | Expected status | Tests |',
  '|---|--------|---------|--------|---------------------------|-----------------|-------|',
  ...rows,
].join('\n');

// Optional output file keeps UTF-8 (PowerShell's ">" would write UTF-16).
if (process.argv[2]) fs.writeFileSync(process.argv[2], out + '\n', 'utf8');
else console.log(out);
