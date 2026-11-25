import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";
import { openWithWorker } from "./support";

test("a new worker that is waiting shows the update notice, and Reload applies it", async ({
	page,
}) => {
	await openWithWorker(page);
	// A script at another address for the same scope is what a new deploy looks like to the browser.
	await page.evaluate(async () => {
		await navigator.serviceWorker.register("/sw.js?next", { scope: "/" });
	});

	await expect(page.getByText("Đã có phiên bản mới")).toBeVisible();
	const reloaded = page.waitForEvent("load");
	await page.getByRole("button", { name: "Tải lại" }).click();
	await reloaded;
	await waitForHydration(page);
	// The waiting worker took over: it is the one now controlling the page.
	expect(
		await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL),
	).toMatch(/\/sw\.js\?next$/);
});

test("the first install shows no update notice", async ({ page }) => {
	await openWithWorker(page);
	await expect(page.getByText("Đã có phiên bản mới")).toHaveCount(0);
});

test("losing the connection shows one polite notice, and coming back shows nothing", async ({
	page,
	context,
}) => {
	await page.goto("/rankings");
	await waitForHydration(page);
	await context.setOffline(true);
	const notice = page.getByText(
		"Bạn đang ngoại tuyến. Những trang chưa mở có thể không tải được.",
	);
	await expect(notice).toHaveCount(1);
	await context.setOffline(false);
	await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(true);
	await expect(page.locator(".toast")).toHaveCount(1);
	await expect(notice).toHaveCount(1);
});

test("nothing offers installation when the browser has no install prompt", async ({
	page,
}) => {
	await page.goto("/rankings");
	await waitForHydration(page);
	await page.keyboard.press("Control+K");
	const palette = page.getByRole("dialog", { name: "Bảng lệnh" });
	await expect(palette).toBeVisible();
	await palette.getByRole("combobox").fill("cài đặt ứng dụng");
	await expect(palette.getByRole("option")).toHaveCount(0);
});

test("the palette offers installation once the browser has offered its prompt", async ({
	page,
}) => {
	await page.goto("/rankings");
	await waitForHydration(page);
	await page.evaluate(() => {
		const event = new Event("beforeinstallprompt", { cancelable: true });
		Object.assign(event, {
			prompt: () => {
				(window as unknown as { __prompted: boolean }).__prompted = true;
				return Promise.resolve();
			},
			userChoice: Promise.resolve({ outcome: "dismissed" }),
		});
		window.dispatchEvent(event);
	});
	await page.keyboard.press("Control+K");
	const palette = page.getByRole("dialog", { name: "Bảng lệnh" });
	await expect(palette).toBeVisible();
	await palette.getByRole("combobox").fill("cài đặt ứng dụng");
	await palette.getByRole("option", { name: /Cài đặt ứng dụng/ }).click();
	await expect
		.poll(() =>
			page.evaluate(
				() => (window as unknown as { __prompted?: boolean }).__prompted,
			),
		)
		.toBe(true);
});
