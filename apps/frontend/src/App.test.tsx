import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";

import { App } from "./App.js";

type AppTestSetup = {
  readonly addButton: HTMLElement;
  readonly titleInput: HTMLElement;
  readonly user: ReturnType<typeof userEvent.setup>;
};

/**
 * Renders the todo app and returns its primary controls.
 */
function setupAppTest(): AppTestSetup {
  const user = userEvent.setup();

  cleanup();
  render(<App />);

  return {
    addButton: screen.getByRole("button", { name: "Add" }),
    titleInput: screen.getByLabelText("Todo"),
    user
  };
}

/**
 * Verifies that the simple todo form renders.
 */
function rendersTodoForm(): void {
  cleanup();
  render(<App />);

  expect(screen.getByLabelText("Todo")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
}

test("renders the simple todo form", rendersTodoForm);

test("adds a submitted todo to the list", async () => {
  const { addButton, titleInput, user } = setupAppTest();

  await user.type(titleInput, "Write workshop plan");
  await user.click(addButton);

  expect(screen.getByRole("listitem")).toHaveTextContent("Write workshop plan");
  expect(titleInput).toHaveValue("");
});

test("ignores blank todo submissions", async () => {
  const { addButton, titleInput, user } = setupAppTest();

  await user.type(titleInput, "   ");
  await user.click(addButton);

  expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
  expect(titleInput).toHaveValue("   ");
});
