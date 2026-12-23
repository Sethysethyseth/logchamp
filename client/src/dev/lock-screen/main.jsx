/* Local demo of the lock screen card (docs/specs/lock-screen-card.md). It
   never mounts the app, calls the API or touches the app's storage. */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../index.css";
import "./lock-screen.css";
import { Demo } from "./Demo.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Demo />
  </StrictMode>
);
