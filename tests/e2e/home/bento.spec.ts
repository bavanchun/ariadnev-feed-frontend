import { expect, type Locator, type Page, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";
import { openKitBoard } from "./support";

// The kit's bento section is the engine's test bed: the same board the home screen draws, with
// frame-only tiles and its own saved layout.

const section = "#kit-bento";
const tiles = `${section} .bento-tile[data-id]`;
const editButton = `${section} .core-home__edit`;
const storageKey = "av-home-layout:v1:kit";

async function open(page: Page) {
	await page.goto("/kit");
	await waitForHydration(page);
	await openKitBoard(page);
	// Pointer gestures need the whole board on screen, so the section starts at the top.
	await page.locator(section).evaluate((element) => {
		element.scrollIntoView({ block: "start" });
	});
	await page.evaluate(() => document.fonts.ready);
}

async function order(page: Page): Promise<string[]> {
	return page
		.locator(tiles)
		.evaluateAll((nodes) =>
			nodes.map((node) => (node as HTMLElement).dataset.id ?? ""),
		);
}

async function startEditing(page: Page) {
	await page.locator(editButton).click();
	await expect(page.locator(`${section} .bento.is-editing`)).toBeVisible();
}

const tile = (page: Page, id: string): Locator =>
	page.locator(`${tiles}[data-id="${id}"]`);
const control = (
	page: Page,
	kind: "move" | "resize" | "remove",
	id: string,
): Locator => page.locator(`${section} [data-focus-key="bento-${kind}:${id}"]`);

async function span(page: Page, id: string) {
	const element = tile(page, id);
	return {
		w: Number(await element.getAttribute("data-w")),
		h: Number(await element.getAttribute("data-h")),
	};
}

test.beforeEach(async ({ page }) => {
	// A fresh device for every test, set once so a reload inside a test keeps what it saved.
	await page.goto("/kit");
	await page.evaluate((key) => localStorage.removeItem(key), storageKey);
});

test("a pointer drag on the move handle reorders the tiles", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 1800 });
	await open(page);
	await startEditing(page);
	const before = await order(page);
	const handle = await control(page, "move", "pulse").boundingBox();
	const target = await tile(page, "rising").boundingBox();
	if (!handle || !target) throw new Error("tiles are not laid out");
	await page.mouse.move(
		handle.x + handle.width / 2,
		handle.y + handle.height / 2,
	);
	await page.mouse.down();
	await page.mouse.move(handle.x + 20, handle.y + 20, { steps: 4 });
	await page.mouse.move(
		target.x + target.width / 2,
		target.y + target.height / 2,
		{ steps: 12 },
	);
	await page.mouse.up();
	await expect.poll(() => order(page)).not.toEqual(before);
	const after = await order(page);
	expect(after.indexOf("pulse")).toBeGreaterThan(before.indexOf("pulse"));
	expect([...after].sort()).toEqual([...before].sort());
});

test("keyboard pick up, move and drop reorder a tile and announce each step", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 1800 });
	await open(page);
	await startEditing(page);
	const before = await order(page);
	await control(page, "move", "pulse").focus();
	const live = page.locator("[id^='DndLiveRegion']");
	await page.keyboard.press("Space");
	await expect(live).toContainText("1");
	await page.keyboard.press("ArrowRight");
	await page.keyboard.press("Space");
	await expect.poll(() => order(page)).not.toEqual(before);
	expect((await order(page)).indexOf("pulse")).toBeGreaterThan(
		before.indexOf("pulse"),
	);
	await expect(live).not.toBeEmpty();
	await expect(control(page, "move", "pulse")).toBeFocused();
});

test("Escape while a tile is lifted puts it back and keeps edit mode", async ({
	page,
}) => {
	await open(page);
	await startEditing(page);
	const before = await order(page);
	await control(page, "move", "pulse").focus();
	await page.keyboard.press("Space");
	await expect(page.locator(`${section} .bento-tile.is-lifted`)).toBeVisible();
	await page.keyboard.press("ArrowRight");
	await expect.poll(() => order(page)).not.toEqual(before);
	await page.keyboard.press("Escape");
	await expect(page.locator(`${section} .bento-tile.is-lifted`)).toHaveCount(0);
	await expect.poll(() => order(page)).toEqual(before);
	await expect(page.locator(`${section} .bento.is-editing`)).toBeVisible();
});

test("the resize corner changes a tile's span from the keyboard and announces it", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 1800 });
	await open(page);
	await startEditing(page);
	const start = await span(page, "pulse");
	await control(page, "resize", "pulse").focus();
	await page.keyboard.press("ArrowRight");
	await expect
		.poll(async () => (await span(page, "pulse")).w)
		.toBe(start.w + 1);
	await page.keyboard.press("Shift+ArrowDown");
	await expect
		.poll(async () => (await span(page, "pulse")).h)
		.toBe(start.h + 2);
	await page.keyboard.press("ArrowLeft");
	await expect.poll(async () => (await span(page, "pulse")).w).toBe(start.w);
	await expect(
		page.locator(`${section} .sr-only[role=status]`),
	).not.toBeEmpty();
	await expect(control(page, "resize", "pulse")).toBeFocused();
});

test("the resize corner follows the pointer in whole columns and rows", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 1800 });
	await open(page);
	await startEditing(page);
	const start = await span(page, "pulse");
	const corner = await control(page, "resize", "pulse").boundingBox();
	if (!corner) throw new Error("no corner");
	await page.mouse.move(
		corner.x + corner.width / 2,
		corner.y + corner.height / 2,
	);
	await page.mouse.down();
	await page.mouse.move(corner.x + 260, corner.y + 120, { steps: 10 });
	await page.mouse.up();
	await expect
		.poll(async () => (await span(page, "pulse")).w)
		.toBeGreaterThan(start.w);
	expect((await span(page, "pulse")).h).toBeGreaterThan(start.h);
});

test("removing a tile fades it out and Undo brings it back", async ({
	page,
}) => {
	await open(page);
	await startEditing(page);
	const before = await order(page);
	await control(page, "remove", "digest").click();
	await expect(tile(page, "digest")).toHaveCount(0);
	await page.getByRole("button", { name: /Undo|Hoàn tác/ }).click();
	await expect(tile(page, "digest")).toHaveCount(1);
	expect(await order(page)).toEqual(before);
});

test("Reset and a preset each offer Undo", async ({ page }) => {
	await open(page);
	await startEditing(page);
	const before = await order(page);
	await page.locator(`${section} .core-editbar__reset`).click();
	await expect(
		page.getByRole("button", { name: /Undo|Hoàn tác/ }),
	).toBeVisible();
	await page.getByRole("button", { name: /Presets|Bố cục mẫu/ }).click();
	await page.getByRole("menuitemcheckbox").nth(4).click();
	await expect
		.poll(async () => (await order(page)).length)
		.toBeLessThan(before.length);
	await page
		.getByRole("button", { name: /Undo|Hoàn tác/ })
		.first()
		.click();
	await expect.poll(() => order(page)).toEqual(before);
});

test("a changed layout is still there after a reload", async ({ page }) => {
	await open(page);
	await startEditing(page);
	await control(page, "remove", "digest").click();
	await expect(tile(page, "digest")).toHaveCount(0);
	await page.reload();
	await waitForHydration(page);
	await openKitBoard(page);
	await expect(tile(page, "pulse")).toHaveCount(1);
	await expect(tile(page, "digest")).toHaveCount(0);
});

test("a phone shows four columns and fits each tile to its content", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await open(page);
	const grid = page.locator(`${section} .bento`);
	await expect(grid).toHaveClass(/is-single/);
	const columns = await grid.evaluate(
		(element) =>
			getComputedStyle(element).gridTemplateColumns.split(" ").length,
	);
	expect(columns).toBe(4);
	const widths = await page
		.locator(tiles)
		.evaluateAll((nodes) =>
			nodes.map((node) => Math.round(node.getBoundingClientRect().width)),
		);
	expect(new Set(widths).size).toBe(1);
});
