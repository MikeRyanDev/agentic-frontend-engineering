import { render } from "@testing-library/react";
import { axe } from "jest-axe";
import { expect, test } from "vitest";

import { ComponentUnderTest } from "../ComponentUnderTest.js";

/**
 * Verifies that the rendered component has no automatically detectable accessibility violations.
 */
async function rendersWithoutAccessibilityViolations(): Promise<void> {
  const { container } = render(<ComponentUnderTest />);

  expect(await axe(container)).toHaveNoViolations();
}

test("renders without automatically detectable accessibility violations", rendersWithoutAccessibilityViolations);
