import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import ChengduStation from "./index.jsx";
function Preview() {
  const [open, setOpen] = useState(true);
  return open ? <ChengduStation close={() => setOpen(false)} /> :
    <main style={{ padding: 24 }}><h1>成都站预览</h1><button onClick={() => setOpen(true)}>重新进入成都</button></main>;
}
createRoot(document.getElementById("root")).render(<Preview />);
