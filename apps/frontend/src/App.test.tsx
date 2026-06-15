import { cleanup, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { App } from "./App.js";

/** Restores browser state after App shell tests. */
function teardownAppTest(): void {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.stubGlobal("WebSocket", undefined);
  window.history.replaceState(null, "", "/");
}

/** Creates a JSON response for a mocked API request. */
function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

/** Installs the unauthenticated session response used by shell tests. */
function installUnauthenticatedSession(): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      jsonResponse(401, {
        error: "UNAUTHENTICATED",
        message: "Authentication required."
      })
    )
  );
}

/** Installs an authenticated API state whose list load fails. */
function installAuthenticatedListLoadFailure(): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const path = typeof input === "string" ? input : input instanceof URL ? input.pathname : input.url;

      if (path === "/auth/session") {
        return jsonResponse(200, {
          user: {
            id: "user-1",
            username: "ada"
          }
        });
      }

      return jsonResponse(503, {
        error: "LISTS_UNAVAILABLE",
        message: "List service is unavailable."
      });
    })
  );
}

test("routes unauthenticated users to the login screen", async () => {
  teardownAppTest();
  installUnauthenticatedSession();

  render(<App />);

  expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
});

test("renders a useful root route error when authenticated list loading fails", async () => {
  teardownAppTest();
  installAuthenticatedListLoadFailure();

  render(<App />);

  expect(await screen.findByRole("alert")).toHaveTextContent("List service is unavailable.");
});
