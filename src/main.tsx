import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
// Inter (with the optical-size axis, like SF Pro) is the app font; Safari and iOS use the real SF Pro (global.css).
import "@fontsource-variable/inter/opsz.css";
import "./styles/global.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
