import { useRef, useState } from "react";

// Exercise 2: useRef to focus an input, read its value, and access a DOM element
export default function RefsDemo() {
  const inputRef = useRef(null);
  const boxRef = useRef(null);
  const [readValue, setReadValue] = useState("");
  const [boxInfo, setBoxInfo] = useState("");

  const focusInput = () => inputRef.current.focus();

  // Uncontrolled input: read the value only when needed
  const readInput = () => setReadValue(inputRef.current.value);

  const inspectBox = () => {
    const el = boxRef.current;
    el.style.background = "#ffe08a";
    const { width, height } = el.getBoundingClientRect();
    setBoxInfo(`<${el.tagName.toLowerCase()}> ${Math.round(width)}x${Math.round(height)}px`);
  };

  return (
    <section>
      <h2>Exercise 2: useRef</h2>
      <input ref={inputRef} placeholder="Type something" />
      <button onClick={focusInput}>Focus input</button>
      <button onClick={readInput}>Read value</button>
      <p>Value read: {readValue}</p>

      <div ref={boxRef} style={{ padding: 12, border: "1px dashed #888" }}>
        A DOM element accessed through a ref
      </div>
      <button onClick={inspectBox}>Inspect and highlight box</button>
      <p>{boxInfo}</p>
    </section>
  );
}
