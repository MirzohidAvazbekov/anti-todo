import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import "./styles/index.css";

try {
  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>,
  );
} catch (error) {
  document.body.innerHTML = `
    <pre style="white-space:pre-wrap;padding:16px;font-family:system-ui">
Mini App failed before React mounted:
${error instanceof Error ? error.message : String(error)}
    </pre>
  `;
}
