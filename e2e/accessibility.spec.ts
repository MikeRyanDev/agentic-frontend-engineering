import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Runs an axe scan against the rendered simple todo page.
 */
async function scansTodoPageForAccessibilityViolations({ page }: { page: Page }): Promise<void> {
  await page.goto("/");

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  expect(results.violations).toEqual([]);
}

test("simple todo page has no automatically detectable accessibility violations @a11y", scansTodoPageForAccessibilityViolations);
