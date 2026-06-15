import { expect, test, type Page } from "@playwright/test";

declare global {
  interface Window {
    __longTasks?: number[];
    __longTasksUnsupported?: boolean;
  }
}

/**
 * Starts the browser-side long-task collector.
 */
function startLongTaskCollector(): void {
  window.__longTasks = [];

  if (!("PerformanceObserver" in window)) {
    return;
  }

  try {
    const observer = new PerformanceObserver(collectLongTaskDurations);

    observer.observe({ entryTypes: ["longtask"] });
  } catch {
    window.__longTasksUnsupported = true;
  }
}

/**
 * Records long-task durations from one PerformanceObserver batch.
 */
function collectLongTaskDurations(list: PerformanceObserverEntryList): void {
  window.__longTasks?.push(...list.getEntries().map(readPerformanceEntryDuration));
}

/**
 * Reads the duration from one performance entry.
 */
function readPerformanceEntryDuration(entry: PerformanceEntry): number {
  return entry.duration;
}

/**
 * Installs a browser-side long-task collector when the browser supports it.
 */
async function installLongTaskCollector(page: Page): Promise<void> {
  await page.addInitScript(startLongTaskCollector);
}

/**
 * Reads long-task durations from the browser window.
 */
function readCapturedLongTasks(): number[] {
  return window.__longTasks ?? [];
}

/**
 * Reads the long-task durations captured during the page workflow.
 */
async function readLongTasks(page: Page): Promise<number[]> {
  return page.evaluate(readCapturedLongTasks);
}

/**
 * Mocks the unauthenticated session state used by the planned root route.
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
 * Verifies that the planned root auth redirect loads without browser long tasks.
 */
async function loadsRootAuthRedirectWithoutLongTasks({ page }: { page: Page }): Promise<void> {
  await installLongTaskCollector(page);
  await mockUnauthenticatedSession(page);
  await page.goto("/");

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Lists" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
  expect(await readLongTasks(page)).toEqual([]);
}

test("root auth redirect has no long tasks during the initial runtime workflow @performance", loadsRootAuthRedirectWithoutLongTasks);
