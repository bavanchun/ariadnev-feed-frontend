import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";
import { expectNoRunningMotion, trackViewTransitions } from "../support/motion";

// Run by the reduced-motion project, which sets the system preference.

test("@motion a client navigation starts no view transition and no long animation", async ({
	page,
}) => {
	await trackViewTransitions(page);
	await page.goto("/kit");
	await waitForHydration(page);
	await page.locator("a", { hasText: "Mở màn hình mẫu" }).click();
	await expect(
		page.getByRole("heading", { level: 1, name: "Màn hình mẫu" }),
	).toBeVisible();
	await expectNoRunningMotion(page);
});

test("@motion collapsing the sidebar and scrolling under the top bar animate nothing", async ({
	page,
}) => {
	await trackViewTransitions(page);
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/kit");
	await waitForHydration(page);
	await page.getByRole("button", { name: "Thu gọn thanh bên" }).click();
	await page.evaluate(() => window.scrollTo(0, 600));
	await expect(page.locator(".topbar")).toHaveAttribute("data-scrolled", "");
	await expectNoRunningMotion(page);
});
