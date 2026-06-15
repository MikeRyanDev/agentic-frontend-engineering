import { cleanup, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { expect, test } from "vitest";

import { App } from "./App.js";

/**
 * Verifies that the current todo app has no automatically detectable accessibility violations.
 */
async function rendersTodoAppWithoutAccessibilityViolations(): Promise<void> {
  cleanup();

  const { container } = render(<App />);

  expect(await axe(container)).toHaveNoViolations();
}

test("renders the todo app without automatically detectable accessibility violations", rendersTodoAppWithoutAccessibilityViolations);
