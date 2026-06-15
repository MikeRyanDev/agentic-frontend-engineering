import { render } from "@testing-library/react";
import { Profiler } from "react";
import { expect, test } from "vitest";

import { ComponentUnderTest } from "../ComponentUnderTest.js";
import { createProfilerRecorder, type RenderSample } from "./test/performance.js";

/**
 * Verifies that the component stays within the render budget for the changed workflow.
 */
function rendersWithinBudget(): void {
  const samples: RenderSample[] = [];

  render(
    <Profiler id="ComponentUnderTest" onRender={createProfilerRecorder(samples)}>
      <ComponentUnderTest />
    </Profiler>
  );

  expect(samples).toStayWithinRenderBudget({
    maxActualDurationMs: 16,
    maxCommitCount: 1,
    maxTotalActualDurationMs: 16
  });
}

test("renders within the workflow render budget", rendersWithinBudget);
