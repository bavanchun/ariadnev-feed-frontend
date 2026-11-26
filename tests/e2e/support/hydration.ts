import type { Page } from "@playwright/test";

/** Waits until React has attached to the page: the app marks <html data-hydrated>. */
export async function waitForHydration(page: Page): Promise<void> {
	await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
}
