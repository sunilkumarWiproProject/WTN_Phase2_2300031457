import { Outlet } from "react-router-dom";

export default function Students() {
  return (
    <div>
      <h2>Students</h2>
      <Outlet />
    </div>
  );
}
