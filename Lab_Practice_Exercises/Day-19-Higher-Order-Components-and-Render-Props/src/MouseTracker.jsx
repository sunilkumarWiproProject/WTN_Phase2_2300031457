import React, { useState } from "react";

// Exercise 3: Render props.
// MouseTracker owns the mouse-position logic; the caller decides what to render.
export default function MouseTracker({ render }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });

  return (
    <div
      style={{ height: 120, border: "1px solid #888", padding: 8 }}
      onMouseMove={(e) => setPos({ x: e.clientX, y: e.clientY })}
    >
      {render(pos)}
    </div>
  );
}
