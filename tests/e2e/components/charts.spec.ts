import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectNoRunningMotion, expectSpecMotion } from "../support/motion";

const unplayed =
	'#kit-charts .chart[data-entrance]:not([data-entrance="static"])';

async function openCharts(page: Page, locale: "vi" | "en" = "en") {
	await page.context().addCookies([
		{
			name: "PARAGLIDE_LOCALE",
			value: locale,
			domain: "localhost",
			path: "/",
		},
	]);
	await page.goto("/kit");
	await page.locator("#kit-charts .chart__plot").first().waitFor();
}

const within = async (inner: Locator, outer: Locator) => {
	const a = await inner.boundingBox();
	const b = await outer.boundingBox();
	expect(a, "inner box").not.toBeNull();
	expect(b, "outer box").not.toBeNull();
	if (!a || !b) return;
	expect(a.x).toBeGreaterThanOrEqual(b.x - 0.5);
	expect(a.y).toBeGreaterThanOrEqual(b.y - 0.5);
	expect(a.x + a.width).toBeLessThanOrEqual(b.x + b.width + 0.5);
};

test("the arrow keys move the crosshair and announce each point", async ({
	page,
	baseURL,
}) => {
	await page
		.context()
		.addCookies([
			{ name: "PARAGLIDE_LOCALE", value: "en", url: baseURL as string },
		]);
	await page.goto("/kit");
	const plot = page.locator("#kit-charts [role=slider]").first();
	await plot.scrollIntoViewIfNeeded();
	const tip = page.locator("#kit-charts .chart__tip.is-on");
	await expect(tip).toHaveCount(0);

	await plot.focus();
	await expect(tip).toHaveCount(1);
	const last = await plot.getAttribute("aria-valuetext");
	expect(await plot.getAttribute("aria-valuenow")).toBe("29");

	await plot.press("ArrowLeft");
	expect(await plot.getAttribute("aria-valuenow")).toBe("28");
	expect(await plot.getAttribute("aria-valuetext")).not.toBe(last);
	await plot.press("Home");
	expect(await plot.getAttribute("aria-valuenow")).toBe("0");
	await expect(tip.locator(".chart__tip-row")).toHaveCount(3);
	await plot.press("ArrowLeft");
	expect(await plot.getAttribute("aria-valuenow")).toBe("0");
	await plot.press("End");
	expect(await plot.getAttribute("aria-valuenow")).toBe("29");
	await plot.press("Escape");
	await expect(tip).toHaveCount(0);
});

test("the tooltip stays inside the plot at both edges", async ({ page }) => {
	await openCharts(page);
	for (const plot of await page.locator("#kit-charts [role=slider]").all()) {
		await plot.scrollIntoViewIfNeeded();
		await plot.focus();
		const tip = plot.locator(".chart__tip.is-on");
		for (const key of ["Home", "End"]) {
			await plot.press(key);
			await expect(tip).toHaveCount(1);
			await within(tip, plot);
		}
	}
	// With the pointer at the right edge of the first plot.
	const first = page.locator("#kit-charts [role=slider]").first();
	await first.blur();
	await first.scrollIntoViewIfNeeded();
	const box = await first.boundingBox();
	if (!box) throw new Error("no plot box");
	await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2);
	await within(first.locator(".chart__tip.is-on"), first);
	await page.mouse.move(box.x + 2, box.y + box.height / 2);
	await within(first.locator(".chart__tip.is-on"), first);
});

test("the heatmap steps by week and by day", async ({ page }) => {
	await openCharts(page);
	const plot = page
		.locator("#kit-charts .heatmap__legend")
		.locator("xpath=preceding-sibling::*[1]");
	await plot.scrollIntoViewIfNeeded();
	await plot.focus();
	expect(await plot.getAttribute("aria-valuenow")).toBe("88");
	await plot.press("Home");
	expect(await plot.getAttribute("aria-valuenow")).toBe("0");
	await plot.press("ArrowRight");
	expect(await plot.getAttribute("aria-valuenow")).toBe("7");
	await plot.press("ArrowDown");
	expect(await plot.getAttribute("aria-valuenow")).toBe("8");
	await plot.press("ArrowLeft");
	expect(await plot.getAttribute("aria-valuenow")).toBe("1");
	await plot.press("ArrowUp");
	expect(await plot.getAttribute("aria-valuenow")).toBe("0");
	expect(await plot.getAttribute("aria-valuetext")).toMatch(/26.*2026: /);
});

test("every chart has a text alternative in both languages", async ({
	page,
	baseURL,
}) => {
	for (const [locale, caption] of [
		["en", "Stars gained per day, this week's top 3 repositories"],
		["vi", "Star tăng mỗi ngày, top 3 repo trong tuần"],
	] as const) {
		await page.context().clearCookies();
		await page
			.context()
			.addCookies([
				{ name: "PARAGLIDE_LOCALE", value: locale, url: baseURL as string },
			]);
		await page.goto("/kit");
		await page.locator("#kit-charts .chart__plot").first().waitFor();
		const area = page.locator("#kit-charts figure.chart").nth(0);
		await expect(area.locator("table caption")).toHaveText(caption);
		// 30 days of three series, and every chart carries a table.
		await expect(area.locator("tbody tr")).toHaveCount(30);
		await expect(area.locator("thead th")).toHaveCount(4);
		const charts = page.locator("#kit-charts figure.chart");
		const tables = page.locator("#kit-charts figure.chart table");
		await expect(tables).toHaveCount(await charts.count());
		const named = page.locator(
			"#kit-charts [role=img][aria-label], #kit-charts [role=slider][aria-label]",
		);
		expect(await named.count()).toBeGreaterThanOrEqual(await charts.count());
	}
});

test("the donut shows a share in its centre for a focused legend row", async ({
	page,
}) => {
	await openCharts(page);
	const donut = page.locator("#kit-charts .donut");
	await donut.scrollIntoViewIfNeeded();
	await expect(donut.locator(".donut__value")).toHaveText("12");
	await expect(donut.locator(".donut__label")).toHaveText("stories");
	await donut.locator(".donut__row").first().focus();
	await expect(donut.locator(".donut__value")).toHaveText("33%");
	await expect(donut.locator(".donut__label")).toHaveText("Hacker News");
	await donut.locator(".donut__row").first().blur();
	await expect(donut.locator(".donut__value")).toHaveText("12");
});

test("the meters read as meters and change tone at the thresholds", async ({
	page,
}) => {
	await openCharts(page);
	const meters = page.locator("#kit-charts-meters .meter");
	await expect(meters).toHaveCount(4);
	await expect(meters.nth(0)).not.toHaveClass(/meter--(warn|neg)/);
	await expect(meters.nth(1)).not.toHaveClass(/meter--(warn|neg)/);
	await expect(meters.nth(2)).toHaveClass(/meter--neg/);
	await expect(meters.nth(3)).toHaveClass(/meter--warn/);
	await expect(meters.nth(2).locator("meter")).toHaveAttribute("value", "4620");
	await expect(meters.nth(2).locator("[data-icon='alert-circle']")).toHaveCount(
		1,
	);
	await expect(
		meters.nth(3).locator("[data-icon='alert-triangle']"),
	).toHaveCount(1);
});

test("a chart below the fold plays its entrance once when first seen", async ({
	page,
}) => {
	await openCharts(page);
	const donut = page.locator("#kit-charts .donut");
	await expect(donut).toHaveAttribute("data-entrance", "pending");
	await expectSpecMotion(donut, async () => {
		await donut.scrollIntoViewIfNeeded();
		await expect(donut).toHaveAttribute("data-entrance", "play");
		await page.waitForTimeout(700);
	});
	// Scrolling away and back does not play it again.
	await page.evaluate(() => window.scrollTo(0, 0));
	await donut.scrollIntoViewIfNeeded();
	await expect(donut).toHaveAttribute("data-entrance", "play");
	expect(
		await donut.evaluate(
			(element) =>
				element
					.getAnimations({ subtree: true })
					.filter((animation) => animation.playState === "running").length,
		),
	).toBe(0);
});

test("charts already on screen at load are drawn at once", async ({ page }) => {
	// The kit page is long, so the viewport is made tall enough to hold every chart at load.
	await page.setViewportSize({ width: 1440, height: 20000 });
	await openCharts(page);
	await expect(page.locator(unplayed)).toHaveCount(0);
});

test("@motion charts show their final state under reduced motion", async ({
	page,
}) => {
	await openCharts(page);
	for (const chart of await page.locator("#kit-charts .chart").all()) {
		await chart.scrollIntoViewIfNeeded();
	}
	await expect(page.locator(unplayed)).toHaveCount(0);
	await expectNoRunningMotion(page);
});
