import { Profiler } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";

import { App } from "./App.js";
import { createProfilerRecorder, type RenderSample } from "./test/performance.js";

/**
 * Renders the todo app under a React Profiler and returns captured samples.
 */
function renderProfiledApp(samples: RenderSample[]): void {
  cleanup();

  render(
    <Profiler id="simple-todo-app" onRender={createProfilerRecorder(samples)}>
      <App />
    </Profiler>
  );
}

test("keeps the simple todo add flow within a small render budget", async () => {
  const samples: RenderSample[] = [];
  const user = userEvent.setup();

  renderProfiledApp(samples);
  await user.type(screen.getByLabelText("Todo"), "Draft tests");
  await user.click(screen.getByRole("button", { name: "Add" }));

  expect(samples).toStayWithinRenderBudget({
    maxCommitCount: 16,
    maxTotalActualDurationMs: 80
  });
});
