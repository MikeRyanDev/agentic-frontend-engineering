import { expect, test, vi } from "vitest";

import { ApiHttpError, getSession, login } from "./client";

/** Creates a fetch mock that returns one JSON response. */
function createJsonFetch(status: number, body: unknown): typeof fetch {
  return vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
}

test("API client maps error response bodies into typed HTTP errors", async () => {
  const fetcher = createJsonFetch(401, {
    error: "INVALID_CREDENTIALS",
    message: "Invalid username or password."
  });

  const request = login({ username: "mike", password: "incorrect" }, { fetcher });

  await expect(request).rejects.toMatchObject({
    code: "INVALID_CREDENTIALS",
    message: "Invalid username or password.",
    status: 401
  });
});

test("API client sends same-origin credentialed JSON requests", async () => {
  const fetcher = createJsonFetch(200, {
    user: {
      id: "user-1",
      username: "mike"
    }
  });

  await login({ username: "mike", password: "password123" }, { fetcher });

  expect(fetcher).toHaveBeenCalledWith("/auth/login", {
    body: JSON.stringify({ username: "mike", password: "password123" }),
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    method: "POST"
  });
});

test("API client preserves optional validation issues from error bodies", async () => {
  const issues = [{ path: ["title"], message: "Required" }];
  const fetcher = createJsonFetch(400, {
    error: "VALIDATION_ERROR",
    message: "Request validation failed.",
    issues
  });

  const request = getSession({ fetcher });

  await expect(request).rejects.toBeInstanceOf(ApiHttpError);
  await expect(request).rejects.toMatchObject({
    code: "VALIDATION_ERROR",
    issues,
    status: 400
  });
});
