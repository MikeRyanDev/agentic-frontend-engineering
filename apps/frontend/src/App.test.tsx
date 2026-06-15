import { render } from "@testing-library/react";
import { expect, test } from "vitest";

import { App } from "./App.js";

/**
 * Verifies that the routed frontend shell renders the starter confirmation text.
 */
function rendersBareRoutedShell(): void {
  const { container } = render(<App />);

  const shell = container.querySelector("main.app-shell");

  expect(shell).toBeInTheDocument();
  expect(shell).toHaveTextContent("It works!");
}

test("renders the bare routed shell", rendersBareRoutedShell);
