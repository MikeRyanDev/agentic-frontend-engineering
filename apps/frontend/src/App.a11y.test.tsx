import { cleanup, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, expect, test, vi } from "vitest";

import { App } from "./App.js";

/** Restores DOM and mocked browser APIs after a11y tests. */
function teardownAppTest(): void {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
}

/** Creates a JSON response for a mocked API request. */
function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

/** Installs an unauthenticated API state for the login route shell. */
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

test("renders the login route shell without automatically detectable accessibility violations", async () => {
  teardownAppTest();
  installUnauthenticatedSession();

  const { container } = render(<App />);

  expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
  expect(await axe(container)).toHaveNoViolations();
});

afterEach(teardownAppTest);
