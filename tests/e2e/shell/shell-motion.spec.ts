import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

// Waiting loops that the kit page itself shows; they are not part of the sidebar's motion.
const pageLoops = ["av-spin", "av-shimmer", "av-indeterminate", "av-ripple"];

import {
	expectSpecMotion,
	trackViewTransitions,
	viewTransitionCount,
} from "../support/motion";

test.use({ viewport: { width: 1440, height: 900 } });

test("collapsing the sidebar moves only transforms and opacity, in the motion tokens", async ({
	page,
}) => {
	await page.goto("/kit");
	await waitForHydration(page);
	await expectSpecMotion(
		page.locator("body"),
		async () => {
			await page.getByRole("button", { name: "Thu gọn thanh bên" }).click();
		},
		{ loops: pageLoops },
	);
	await expect(page.locator(".shell.is-rail")).toHaveCount(1);
	await expectSpecMotion(
		page.locator("body"),
		async () => {
			await page.getByRole("button", { name: "Mở rộng thanh bên" }).click();
		},
		{ loops: pageLoops },
	);
});

test("the top bar firms up once content sits under it, with colours and shadow only", async ({
	page,
}) => {
	await page.goto("/kit");
	await waitForHydration(page);
	const bar = page.locator(".topbar");
	await expect(bar).not.toHaveAttribute("data-scrolled", "");
	await expectSpecMotion(bar, async () => {
		await page.evaluate(() => window.scrollTo(0, 600));
		await expect(bar).toHaveAttribute("data-scrolled", "");
	});
	await page.evaluate(() => window.scrollTo(0, 0));
	await expect(bar).not.toHaveAttribute("data-scrolled", "");
});

test("a client navigation to another path runs a view transition, and a first load does not", async ({
	page,
}) => {
	await trackViewTransitions(page);
	await page.goto("/kit");
	await waitForHydration(page);
	expect(await viewTransitionCount(page)).toBe(0);
	await page.locator("a", { hasText: "Mở màn hình mẫu" }).click();
	await expect(
		page.getByRole("heading", { level: 1, name: "Màn hình mẫu" }),
	).toBeVisible();
	expect(await viewTransitionCount(page)).toBeGreaterThan(0);
});
