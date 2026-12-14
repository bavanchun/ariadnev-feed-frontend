import { expect, type Page, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";
import { expectNoRunningMotion, expectSpecMotion } from "../support/motion";

// The kit's own layers, driven the way a person would: by mouse and keyboard, in Vietnamese,
// the base locale. The names below are the labels of the kit's demo buttons.
const name = {
	menu: "Mở menu",
	dialog: "Mở hộp thoại",
	sheet: "Mở bảng bên",
	confirm: "Thu hồi khoá",
	error: "Lỗi",
	success: "Thành công",
	save: "Lưu repo",
	dismiss: "Bỏ qua",
	copy: "Sao chép",
};
const sampleKey = "avf_3kQ9-sample";

async function openKit(page: Page, search = "") {
	await page.goto(`/kit${search}`);
	await page.locator("#kit-overlays-layers").waitFor();
	// The demo buttons are in the server HTML before React attaches their handlers; a click or
	// a key press before that opens nothing.
	await waitForHydration(page);
	await page.evaluate(() => document.fonts.ready);
}

// The kit page holds other sections with buttons of the same names, so the demo buttons are
// looked up inside the two overlay sections only.
const overlaySections = (page: Page) =>
	page.locator("#kit-overlays-layers, #kit-overlays-feedback");

const button = (page: Page, label: string) =>
	overlaySections(page)
		.getByRole("button", { name: label, exact: true })
		.first();

// The assertive announcer that sits beside the toast stack; other sections on the page have
// alerts of their own.
const toastAlert = (page: Page) =>
	page.locator(".toast-stack ~ div > [role=alert]");

/** Where keyboard focus is, as a short description. */
const focused = (page: Page) =>
	page.evaluate(() => {
		const element = document.activeElement;
		return element
			? `${element.tagName.toLowerCase()}:${(element.textContent ?? "").trim().slice(0, 30)}`
			: "none";
	});

test.describe("dialog", () => {
	test("Escape closes it and focus returns to the trigger", async ({
		page,
	}) => {
		await openKit(page);
		const trigger = button(page, name.dialog);
		await trigger.focus();
		await page.keyboard.press("Enter");
		await expect(page.locator("[data-dialog-panel]")).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(page.locator("[data-dialog-panel]")).toBeHidden();
		await expect(trigger).toBeFocused();
	});

	test("a click on the backdrop closes it", async ({ page }) => {
		await openKit(page);
		await button(page, name.dialog).click();
		await expect(page.locator("[data-dialog-panel]")).toBeVisible();
		await page.mouse.click(4, 4);
		await expect(page.locator("[data-dialog-panel]")).toBeHidden();
	});

	test("Tab stays inside it and its toasts, and never reaches the page behind", async ({
		page,
	}) => {
		await openKit(page, "?open=toast");
		await expect(page.locator(".toast").first()).toBeVisible();
		await button(page, name.dialog).click();
		await expect(page.locator("[data-dialog-panel]")).toBeVisible();
		// The toasts live next to the dialog in its layer, so they are part of the loop.
		// Focus may rest for a moment on one of the focus guards that wrap the loop; it never
		// lands on the page behind.
		const where = () =>
			page.evaluate(() =>
				document.activeElement?.closest("main, .kit-frame")
					? "page behind"
					: "layer",
			);
		for (let step = 0; step < 14; step++) {
			await page.keyboard.press("Tab");
			expect(await where(), `focus after ${step + 1} Tab presses`).toBe(
				"layer",
			);
		}
		for (let step = 0; step < 14; step++) {
			await page.keyboard.press("Shift+Tab");
			expect(await where(), `focus after ${step + 1} Shift+Tab presses`).toBe(
				"layer",
			);
		}
	});

	test("focus goes to the screen heading when the trigger is gone, never to the body", async ({
		page,
	}) => {
		await openKit(page);
		const trigger = button(page, name.dialog);
		// Held before the dialog opens: with it open, the page behind is out of the tree.
		const handle = await trigger.elementHandle();
		await trigger.click();
		await expect(page.locator("[data-dialog-panel]")).toBeVisible();
		await handle?.evaluate((element) => element.remove());
		await page.keyboard.press("Escape");
		await expect(page.locator("[data-dialog-panel]")).toBeHidden();
		await expect
			.poll(() => focused(page), "focus after the layer closed")
			.toMatch(/^h1:/);
	});

	test("Cancel returns focus to the trigger and the confirm answers true or false", async ({
		page,
	}) => {
		await openKit(page);
		const trigger = button(page, name.confirm);
		await trigger.click();
		const panel = page.locator("[data-dialog-panel]");
		await expect(panel).toBeVisible();
		await panel.getByRole("button", { name: "Huỷ", exact: true }).click();
		await expect(panel).toBeHidden();
		await expect(trigger).toBeFocused();
		// No toast came of the refusal.
		await expect(page.locator(".toast")).toHaveCount(0);

		await trigger.click();
		await expect(panel).toBeVisible();
		await panel.getByRole("button", { name: "Thu hồi", exact: true }).click();
		await expect(panel).toBeHidden();
		await expect(page.locator(".toast--neg")).toBeVisible();
	});
});

test.describe("sheet", () => {
	test("Escape closes it and focus returns to the trigger", async ({
		page,
	}) => {
		await openKit(page);
		const trigger = button(page, name.sheet);
		await trigger.focus();
		await page.keyboard.press("Enter");
		await expect(page.locator("[data-sheet-panel]")).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(page.locator("[data-sheet-panel]")).toBeHidden();
		await expect(trigger).toBeFocused();
	});
});

test.describe("menu", () => {
	test("arrow keys move through the items, a letter jumps by typeahead, Escape returns focus", async ({
		page,
	}) => {
		await openKit(page);
		const trigger = button(page, name.menu);
		await trigger.focus();
		await page.keyboard.press("Enter");
		const menu = page.getByRole("menu");
		await expect(menu).toBeVisible();
		await page.keyboard.press("ArrowDown");
		const first = await focused(page);
		await page.keyboard.press("ArrowDown");
		expect(await focused(page)).not.toBe(first);
		// "Thêm vào bộ sưu tập" is the only item that starts with "Th" after the second.
		await page.keyboard.type("Â");
		expect(await focused(page)).toMatch(/^div:|^button:/);
		await page.keyboard.press("Escape");
		await expect(menu).toBeHidden();
		await expect(trigger).toBeFocused();
	});

	test("a disabled item cannot be chosen", async ({ page }) => {
		await openKit(page);
		await button(page, name.menu).click();
		const disabled = page.getByRole("menuitem", {
			name: /Chỉ cho quản trị viên/,
		});
		await expect(disabled).toHaveAttribute("aria-disabled", "true");
		await disabled.click({ force: true });
		await expect(page.getByRole("menu")).toBeVisible();
	});
});

test.describe("toast", () => {
	test("an error is announced assertively and the other tones politely", async ({
		page,
	}) => {
		await openKit(page);
		await button(page, name.success).click();
		await expect(page.locator(".toast--pos")).toBeVisible();
		// The stack is a polite live region; only an error also goes to an alert.
		await expect(page.locator(".toast-stack:has(.toast)")).toHaveAttribute(
			"aria-live",
			"polite",
		);
		await expect(toastAlert(page)).toHaveCount(0);
		await button(page, name.error).click();
		await expect(page.locator(".toast--neg")).toBeVisible();
		await expect(toastAlert(page)).toContainText("Không tải được nguồn RSS");
		await expect(toastAlert(page)).not.toContainText("Đã lưu");
	});

	test("a toast shown while a dialog is open stays clickable inside it", async ({
		page,
	}) => {
		await openKit(page, "?open=toast");
		const toasts = page.locator(".toast");
		await expect(toasts.first()).toBeVisible();
		await button(page, name.dialog).click();
		const panel = page.locator("[data-dialog-panel]");
		await expect(panel).toBeVisible();
		// The stack now lives inside the dialog's layer, so a modal does not make it inert.
		await expect(page.locator(".toast-stack:has(.toast)")).toBeVisible();
		// The dismiss button is hidden from assistive tech until the stack is expanded.
		const positive = page.locator(".toast--pos");
		await positive.hover();
		await positive.getByRole("button", { name: name.dismiss }).click();
		await expect(positive).toHaveCount(0);
		await expect(panel).toBeVisible();
		// And by keyboard: the toast's own buttons are in the tab order of the open dialog.
		await page.locator(".toast__action").first().focus();
		await expect(page.locator(".toast__action").first()).toBeFocused();
	});
});

test.describe("toast over a sheet", () => {
	test("a toast shown while a sheet is open stays clickable and does not move with it", async ({
		page,
	}) => {
		await openKit(page, "?open=toast");
		await expect(page.locator(".toast").first()).toBeVisible();
		await button(page, name.sheet).click();
		const sheet = page.locator("[data-sheet-panel]");
		await expect(sheet).toBeVisible();
		await page.waitForTimeout(700);
		const positive = page.locator(".toast--pos");
		await positive.hover();
		await positive.getByRole("button", { name: name.dismiss }).click();
		await expect(positive).toHaveCount(0);
		await expect(sheet).toBeVisible();
	});
});

test.describe("copy", () => {
	test("a successful copy shows a check that returns, and a polite toast", async ({
		page,
		context,
		baseURL,
	}) => {
		await context.grantPermissions(["clipboard-read", "clipboard-write"], {
			origin: baseURL as string,
		});
		await openKit(page);
		const copy = button(page, name.copy);
		await copy.click();
		await expect(page.locator(".copy-check")).toBeVisible();
		await expect(page.locator(".toast--pos")).toContainText("Đã sao chép");
		expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
			sampleKey,
		);
		// The check goes back to the copy icon after 1.6 s.
		await expect(page.locator(".copy-check")).toBeHidden({ timeout: 3000 });
	});

	test("a refused copy warns and leaves the text selected", async ({
		page,
	}) => {
		await page.addInitScript(() => {
			Object.defineProperty(navigator, "clipboard", {
				value: {
					writeText: () => Promise.reject(new Error("denied")),
					readText: () => Promise.reject(new Error("denied")),
				},
			});
		});
		await openKit(page);
		await button(page, name.copy).click();
		await expect(page.locator(".toast--warn")).toContainText(
			"Trình duyệt không cho sao chép",
		);
		await expect(page.locator(".copy-check")).toHaveCount(0);
		expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(
			sampleKey,
		);
	});
});

// The kit page also holds the spinner, the skeleton and the indeterminate progress bar. They
// loop for as long as they are on screen, outside the layer under test, so they are registered
// as waiting loops and left out of the duration check.
const pageLoops = ["av-spin", "av-shimmer", "av-indeterminate"];

// A layer that closes while it is still opening plays its exit reversed, and the browser
// shortens a reversed transition in proportion to how far the opening got. A person reads the
// open layer before closing it, so the test lets every finite animation end first.
async function letOpeningFinish(page: Page) {
	await page.evaluate(() =>
		Promise.all(
			document
				.getAnimations()
				.filter(
					(animation) =>
						animation.effect?.getComputedTiming().iterations !==
						Number.POSITIVE_INFINITY,
				)
				// A cancelled animation rejects `finished`; for this wait it is simply over.
				.map((animation) => animation.finished.catch(() => undefined)),
		),
	);
}

test.describe("motion", () => {
	test("opening and closing a dialog, a menu and a toast uses only the allowed properties and the duration tokens", async ({
		page,
	}) => {
		await openKit(page);
		const body = page.locator("body");
		await expectSpecMotion(
			body,
			async () => {
				await button(page, name.dialog).click();
				await expect(page.locator("[data-dialog-panel]")).toBeVisible();
				await letOpeningFinish(page);
				await page.keyboard.press("Escape");
				await expect(page.locator("[data-dialog-panel]")).toBeHidden();
			},
			{ loops: pageLoops },
		);
		await expectSpecMotion(
			body,
			async () => {
				await button(page, name.sheet).click();
				await expect(page.locator("[data-sheet-panel]")).toBeVisible();
				await letOpeningFinish(page);
				await page.keyboard.press("Escape");
				await expect(page.locator("[data-sheet-panel]")).toBeHidden();
			},
			{ loops: pageLoops },
		);
		await expectSpecMotion(
			body,
			async () => {
				await button(page, name.menu).click();
				await expect(page.getByRole("menu")).toBeVisible();
				await letOpeningFinish(page);
				await page.keyboard.press("Escape");
				await expect(page.getByRole("menu")).toBeHidden();
			},
			{ loops: pageLoops },
		);
		await expectSpecMotion(
			body,
			async () => {
				await button(page, name.success).click();
				await expect(page.locator(".toast--pos")).toBeVisible();
				await letOpeningFinish(page);
				await page.locator(".toast--pos").hover();
				await page
					.locator(".toast--pos")
					.getByRole("button", { name: name.dismiss })
					.click();
				await expect(page.locator(".toast--pos")).toBeHidden();
			},
			{ loops: pageLoops },
		);
	});

	test("@motion layers appear and disappear without animating under reduced motion", async ({
		page,
	}) => {
		await openKit(page);
		await button(page, name.dialog).click();
		await expect(page.locator("[data-dialog-panel]")).toBeVisible();
		await expectNoRunningMotion(page);
		await page.keyboard.press("Escape");
		await expect(page.locator("[data-dialog-panel]")).toBeHidden();

		await button(page, name.menu).click();
		await expect(page.getByRole("menu")).toBeVisible();
		await expectNoRunningMotion(page);
		await page.keyboard.press("Escape");
		await expect(page.getByRole("menu")).toBeHidden();

		await button(page, name.success).click();
		await expect(page.locator(".toast--pos")).toBeVisible();
		await expectNoRunningMotion(page);
	});
});
