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
 * Reads the long-task durations captured during the workflow.
 */
async function readLongTasks(page: Page): Promise<number[]> {
  return page.evaluate(readCapturedLongTasks);
}

/**
 * Reads long-task durations from the browser window.
 */
function readCapturedLongTasks(): number[] {
  return window.__longTasks ?? [];
}

/**
 * Verifies that typing in the primary workflow remains responsive.
 */
async function typesWithinInteractionBudget({ page }: { page: Page }): Promise<void> {
  await installLongTaskCollector(page);
  await page.goto("/");

  await page.getByRole("textbox", { name: /todo|note|title/i }).fill("Draft a performance test");

  await expect(page.getByText("Draft a performance test")).toBeVisible();
  expect(await readLongTasks(page)).toEqual([]);
}

test("primary typing workflow stays within the interaction budget @performance", typesWithinInteractionBudget);
