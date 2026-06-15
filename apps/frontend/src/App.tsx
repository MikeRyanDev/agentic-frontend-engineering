import type { ReactElement } from "react";
import { BrowserRouter, Route, Routes } from "react-router";

import { AppProvider } from "./app/AppProvider.js";
import { LoginRoute, RegisterRoute } from "./routes/auth/AuthRoutes.js";
import { ListDetailRoute, ListsIndexRoute, NewListRoute, RootRoute } from "./routes/lists/ListRoutes.js";
import "./styles.css";

/**
 * Renders the routed frontend application shell.
 */
export function App(): ReactElement {
  return (
    <BrowserRouter>
      <AppProvider>
        <Routes>
          <Route path="/" element={<RootRoute />} />
          <Route path="/login" element={<LoginRoute />} />
          <Route path="/register" element={<RegisterRoute />} />
          <Route path="/lists" element={<ListsIndexRoute />} />
          <Route path="/lists/new" element={<NewListRoute />} />
          <Route path="/lists/:listId" element={<ListDetailRoute />} />
          <Route path="*" element={<RootRoute />} />
        </Routes>
      </AppProvider>
    </BrowserRouter>
  );
}
