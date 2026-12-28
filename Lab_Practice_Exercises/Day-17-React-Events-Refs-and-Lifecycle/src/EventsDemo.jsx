import { useState } from "react";

// Exercise 1: onClick, onChange, onSubmit
export default function EventsDemo() {
  const [count, setCount] = useState(0);
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault(); // stop the page reload
    setSubmitted(name);
    setName("");
  };

  return (
    <section>
      <h2>Exercise 1: Events</h2>

      <p>onClick: count = {count}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <button onClick={() => setCount(0)}>Reset</button>

      <form onSubmit={handleSubmit}>
        <p>onChange: typing "{name}"</p>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter your name"
        />
        <button type="submit">Submit</button>
      </form>

      {submitted && <p>onSubmit: Hello, {submitted}!</p>}
    </section>
  );
}
