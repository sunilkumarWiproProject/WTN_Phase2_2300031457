import { useState } from "react";

const SUBJECTS = ["Maths", "Science", "English", "History", "Computer"];
const PASS_MARK = 40;

export default function MarksCalculator() {
  const [marks, setMarks] = useState(SUBJECTS.map(() => ""));
  const [result, setResult] = useState(null);

  const handleChange = (index, value) => {
    const next = [...marks];
    next[index] = value;
    setMarks(next);
  };

  const calculate = () => {
    if (marks.some((m) => m === "" || Number(m) < 0 || Number(m) > 100)) {
      setResult({ error: "Enter marks between 0 and 100 for all subjects." });
      return;
    }
    const values = marks.map(Number);
    const total = values.reduce((sum, m) => sum + m, 0);
    const average = total / values.length;
    const passed = values.every((m) => m >= PASS_MARK);
    setResult({ total, average, passed });
  };

  return (
    <div className="card">
      {SUBJECTS.map((subject, i) => (
        <div key={subject} className="field">
          <label>{subject}: </label>
          <input
            type="number"
            min="0"
            max="100"
            value={marks[i]}
            onChange={(e) => handleChange(i, e.target.value)}
          />
        </div>
      ))}
      <button onClick={calculate}>Calculate</button>

      {result && result.error && <p className="fail">{result.error}</p>}
      {result && !result.error && (
        <div>
          <p>Total: {result.total}</p>
          <p>Average: {result.average.toFixed(2)}</p>
          <p className={result.passed ? "pass" : "fail"}>
            Result: {result.passed ? "Pass" : "Fail"}
          </p>
          <small>Pass requires at least {PASS_MARK} in every subject.</small>
        </div>
      )}
    </div>
  );
}
