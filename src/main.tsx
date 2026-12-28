import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { claimTab } from "./game/player/tab";
import { picture } from "./app/look";
import "./index.css";
import "./desktop.css";
import "@fontsource/cinzel/latin-700.css";
import "./theme.css";
import "./hand.css";

const root = document.getElementById("root");
if (!root) {
  throw new Error("Root element #root not found");
}

// Before anything reads the save.
claimTab();
picture();
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
