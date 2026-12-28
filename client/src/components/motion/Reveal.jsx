import { useState } from "react";

/** Opens and closes by growing, so nothing below it jumps. */
export function Reveal({ open, children }) {
  const [kept, setKept] = useState(open);
  if (open && !kept) setKept(true);
  return (
    <div className={`rv${open ? " is-open" : ""}`} inert={!open}>
      <div>{kept ? children : null}</div>
    </div>
  );
}
