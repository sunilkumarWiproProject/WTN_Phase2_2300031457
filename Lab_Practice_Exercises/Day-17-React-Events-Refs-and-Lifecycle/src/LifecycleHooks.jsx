import { useEffect, useState } from "react";

function Timer({ log }) {
  const [seconds, setSeconds] = useState(0);

  // componentDidMount + componentWillUnmount:
  // empty dependency array runs once; the returned function is the cleanup.
  useEffect(() => {
    log("Hook: mounted (timer started)");
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      clearInterval(id);
      log("Hook: unmounted (timer cleared)");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // componentDidUpdate: runs when `seconds` changes (also once on mount)
  useEffect(() => {
    if (seconds > 0 && seconds % 5 === 0) {
      log(`Hook: updated (seconds = ${seconds})`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);

  return <p>Hook timer: {seconds}s</p>;
}

// Exercise 4: same behavior as Exercise 3 using useEffect
export default function LifecycleHooks() {
  const [show, setShow] = useState(true);
  const [logs, setLogs] = useState([]);
  const log = (msg) => setLogs((l) => [...l, msg]);

  return (
    <section>
      <h2>Exercise 4: useEffect equivalent</h2>
      <button onClick={() => setShow(!show)}>{show ? "Unmount" : "Mount"} timer</button>
      {show && <Timer log={log} />}
      <div className="log">
        {logs.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
    </section>
  );
}
