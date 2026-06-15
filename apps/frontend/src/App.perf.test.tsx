import { cleanup, render } from "@testing-library/react";
import { Profiler } from "react";
import { afterEach, expect, test, vi } from "vitest";

import { App } from "./App.js";
import { createProfilerRecorder, type RenderSample } from "./test/performance.js";

/** Restores mocked browser APIs after performance tests. */
function teardownAppTest(): void {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
}

/** Creates a JSON response for a mocked API request. */
function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

/** Installs the unauthenticated session response used by the perf smoke. */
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

/**
 * Verifies that the routed app shell mounts without excessive React render work.
 */
function rendersRoutedAppShellWithinBudget(): void {
  teardownAppTest();
  installUnauthenticatedSession();
  const samples: RenderSample[] = [];

  render(
    <Profiler id="App" onRender={createProfilerRecorder(samples)}>
      <App />
    </Profiler>
  );

  expect(samples).toStayWithinRenderBudget({
    maxActualDurationMs: 100,
    maxCommitCount: 3,
    maxTotalActualDurationMs: 100
  });
}

test("renders the routed app shell within a React render budget", rendersRoutedAppShellWithinBudget);

afterEach(teardownAppTest);
