import "@testing-library/jest-dom/vitest";
import { toHaveNoViolations } from "jest-axe";
import { expect } from "vitest";

import "./performance-matchers.js";

expect.extend(toHaveNoViolations);
