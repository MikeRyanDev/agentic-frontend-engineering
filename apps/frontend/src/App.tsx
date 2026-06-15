import type { ReactElement } from "react";
import { BrowserRouter, Route, Routes } from "react-router";

import "./styles.css";

/**
 * Renders the intentionally minimal frontend route surface.
 */
function BareRoute(): ReactElement {
  return <main className="app-shell">It works!</main>;
}

/**
 * Renders the lightweight routed frontend shell.
 */
export function App(): ReactElement {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<BareRoute />} />
      </Routes>
    </BrowserRouter>
  );
}
