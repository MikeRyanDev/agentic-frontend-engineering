import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Mocks the unauthenticated session state used by the root auth redirect.
 */
async function mockUnauthenticatedSession(page: Page): Promise<void> {
  await page.route("**/auth/session", async (route) => {
    await route.fulfill({
      body: JSON.stringify({
        error: "UNAUTHENTICATED",
        message: "Authentication required."
      }),
      contentType: "application/json",
      status: 401
    });
  });
}

/**
 * Runs an axe scan against the visible unauthenticated login route.
 */
async function scansUnauthenticatedLoginRouteForAccessibilityViolations({
  page
}: {
  page: Page;
}): Promise<void> {
  await mockUnauthenticatedSession(page);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Lists" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  expect(results.violations).toEqual([]);
}

test(
  "unauthenticated login route has no automatically detectable accessibility violations @a11y",
  scansUnauthenticatedLoginRouteForAccessibilityViolations
);
