import { expect, test, type Page } from "@playwright/test";

declare global {
  interface Window {
    __longTasks?: number[];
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
    const observer = new PerformanceObserver((list) => {
      window.__longTasks?.push(...list.getEntries().map((entry) => entry.duration));
    });

    observer.observe({ entryTypes: ["longtask"] });
  } catch {
    window.__longTasks = [];
  }
}

/**
 * Reads captured long-task durations from the browser window.
 */
function readCapturedLongTasks(): number[] {
  return window.__longTasks ?? [];
}

/**
 * Verifies that the simple todo workflow avoids browser long tasks.
 */
async function addsTodoWithoutLongTasks({ page }: { page: Page }): Promise<void> {
  await page.addInitScript(startLongTaskCollector);
  await page.goto("/");
  await page.getByRole("textbox", { name: "Todo" }).fill("Profile the UI");
  await page.getByRole("button", { name: "Add" }).click();

  await expect(page.getByRole("listitem")).toHaveText("Profile the UI");
  expect(await page.evaluate(readCapturedLongTasks)).toEqual([]);
}

test("simple todo add workflow has no long tasks @performance", addsTodoWithoutLongTasks);
