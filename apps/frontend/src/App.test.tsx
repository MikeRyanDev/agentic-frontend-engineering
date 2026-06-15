import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { App } from "./App.js";

/**
 * Verifies that the simple todo form renders.
 */
function rendersTodoForm(): void {
  render(<App />);

  expect(screen.getByLabelText("Todo")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
}

test("renders the simple todo form", rendersTodoForm);
