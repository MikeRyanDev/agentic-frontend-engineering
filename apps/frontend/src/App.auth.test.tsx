import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";

import { App } from "./App.js";

/** Restores global browser state changed by app integration tests. */
function teardownAppTest(): void {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.stubGlobal("WebSocket", undefined);
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
}

/** Creates a JSON response for the mocked same-origin API. */
function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

/** Installs a fetch mock that maps method/path pairs to responses. */
function installFetchMock(routes: Record<string, Response>): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = typeof input === "string" ? input : input instanceof URL ? input.pathname : input.url;
      const method = init?.method ?? "GET";
      const response = routes[`${method} ${path}`];

      if (response === undefined) {
        return jsonResponse(500, {
          error: "TEST_ROUTE_MISSING",
          message: `No test response for ${method} ${path}.`
        });
      }

      return response.clone();
    })
  );
}

test("login maps server credential failures to the invalid-credentials experience", async () => {
  teardownAppTest();
  window.history.pushState(null, "", "/login");
  installFetchMock({
    "GET /auth/session": jsonResponse(401, {
      error: "UNAUTHENTICATED",
      message: "Authentication required."
    }),
    "POST /auth/login": jsonResponse(400, {
      error: "VALIDATION_ERROR",
      message: "Request validation failed."
    })
  });
  const user = userEvent.setup();

  render(<App />);
  await user.type(await screen.findByLabelText("Username"), "ada");
  await user.type(screen.getByLabelText("Password"), "short");

  await user.click(screen.getByRole("button", { name: "Log in" }));

  expect(await screen.findByText("Invalid username or password.")).toBeInTheDocument();
  expect(screen.getByLabelText("Username")).toHaveValue("ada");
  expect(screen.getByLabelText("Password")).toHaveValue("");
  await waitFor(() => expect(screen.getByLabelText("Password")).toHaveFocus());
});

test("register shows duplicate usernames as a username field error", async () => {
  teardownAppTest();
  window.history.pushState(null, "", "/register");
  installFetchMock({
    "GET /auth/session": jsonResponse(401, {
      error: "UNAUTHENTICATED",
      message: "Authentication required."
    }),
    "POST /auth/register": jsonResponse(409, {
      error: "USERNAME_EXISTS",
      message: "Username is already registered."
    })
  });
  const user = userEvent.setup();

  render(<App />);
  await user.type(await screen.findByLabelText("Username"), "ada");
  await user.type(screen.getByLabelText("Password"), "password123");
  await user.type(screen.getByLabelText("Confirm password"), "password123");

  await user.click(screen.getByRole("button", { name: "Create account" }));

  expect(await screen.findByText("Username is already taken.")).toBeInTheDocument();
  expect(screen.getByLabelText("Username")).toHaveAttribute("aria-invalid", "true");
});

test("authenticated zero-list users route into first-list creation", async () => {
  teardownAppTest();
  window.history.pushState(null, "", "/lists");
  installFetchMock({
    "GET /auth/session": jsonResponse(200, {
      user: {
        id: "user-1",
        username: "ada"
      }
    }),
    "GET /lists": jsonResponse(200, [])
  });

  render(<App />);

  expect(await screen.findByRole("heading", { name: "Create your first list" })).toBeInTheDocument();
  expect(window.location.pathname).toBe("/lists/new");
});

test("logout from a protected route clears app state and redirects to login", async () => {
  teardownAppTest();
  window.history.pushState(null, "", "/lists/new");
  installFetchMock({
    "GET /auth/session": jsonResponse(200, {
      user: {
        id: "user-1",
        username: "ada"
      }
    }),
    "GET /lists": jsonResponse(200, []),
    "POST /auth/logout": new Response(null, { status: 204 })
  });
  const user = userEvent.setup();

  render(<App />);
  expect(await screen.findByRole("heading", { name: "Create your first list" })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Log out" }));

  expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
  expect(window.location.pathname).toBe("/login");
  expect(screen.queryByRole("status", { name: "Loading" })).not.toBeInTheDocument();
});

afterEach(teardownAppTest);
