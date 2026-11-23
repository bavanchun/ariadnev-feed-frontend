import { expect, type Locator, type Page, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";
import { expectNoRunningMotion, expectSpecMotion } from "../support/motion";

async function open(
	page: Page,
	baseURL: string | undefined,
	locale: "vi" | "en",
) {
	await page
		.context()
		.addCookies([
			{ name: "PARAGLIDE_LOCALE", value: locale, url: baseURL as string },
		]);
	await page.goto("/kit");
	await page.locator("#kit-display-content").waitFor();
	await waitForHydration(page);
	await page.evaluate(() => document.fonts.ready);
}

test("the pager shows Previous and Next as links to the app URLs it is given", async ({
	page,
	baseURL,
}) => {
	await open(page, baseURL, "vi");
	const pager = page.locator("nav.cursor-pager").first();
	await expect(pager.locator('a[rel="next"]')).toHaveAttribute(
		"href",
		"#kit-display-content",
	);
	await expect(pager.locator('a[rel="prev"]')).toHaveAttribute(
		"href",
		"#kit-display-content",
	);
});

test("load more appends rows and announces how many arrived", async ({
	page,
	baseURL,
}) => {
	await open(page, baseURL, "en");
	const section = page.locator(".kit-display-measure", {
		has: page.locator("ul.list"),
	});
	await expect(section.locator("li")).toHaveCount(3);
	await section.getByRole("button", { name: "Load more" }).click();
	await expect(section.locator("li")).toHaveCount(5);
	await expect(section.getByRole("status")).toHaveText("2 more items loaded");
});

test("a sortable column heading carries aria-sort and flips on activation", async ({
	page,
	baseURL,
}) => {
	await open(page, baseURL, "en");
	const week = page.locator(".kit-sub:has(.th-sort) th", { hasText: "Week" });
	await expect(week).toHaveAttribute("aria-sort", "descending");
	await week.getByRole("button").click();
	await expect(week).toHaveAttribute("aria-sort", "ascending");
	await expect(
		page.locator(".kit-sub:has(.th-sort) th", { hasText: /^Day$/ }),
	).toHaveAttribute("aria-sort", "none");
});

test("a count-up never runs on the first paint", async ({ page, baseURL }) => {
	await page
		.context()
		.addCookies([
			{ name: "PARAGLIDE_LOCALE", value: "en", url: baseURL as string },
		]);
	await page.goto("/kit", { waitUntil: "domcontentloaded" });
	const value = page.locator(".kit-stats .stat__value").first();
	const first = await value.innerText();
	await page.waitForTimeout(700);
	expect(first).toBe("38,412");
	expect(await value.innerText()).toBe(first);
});

for (const [locale, up, down, flat] of [
	["vi", "tăng 12,4%", "giảm 0,6%", "không đổi"],
	["en", "up 12.4%", "down 0.6%", "no change"],
] as const) {
	test(`a delta has a text alternative in ${locale}`, async ({
		page,
		baseURL,
	}) => {
		await open(page, baseURL, locale);
		const spoken = page.locator(".kit-stats .delta .sr-only");
		await expect(spoken).toHaveText([up, down, flat]);
	});
}

test("the skeleton swap causes no layout shift", async ({ page, baseURL }) => {
	await open(page, baseURL, "en");
	const swap = page.locator(".kit-display-swap");
	await swap.scrollIntoViewIfNeeded();
	const replay = page
		.locator(".kit-demo:has(.kit-display-swap)")
		.getByRole("button", { name: "Toggle state" });
	const before = {
		swap: await swap.boundingBox(),
		replay: await replay.boundingBox(),
	};
	await replay.click();
	await expect(swap).toContainText("Loaded");
	await page.waitForTimeout(400);
	expect(await swap.boundingBox()).toEqual(before.swap);
	expect(await replay.boundingBox()).toEqual(before.replay);
});

test("an unavailable state names the feature and shows no sample content", async ({
	page,
	baseURL,
}) => {
	await open(page, baseURL, "en");
	const card = page.locator(".kit-display-unavailable-page");
	await expect(card.getByRole("heading")).toHaveText(
		"Collections are not available yet",
	);
	await expect(card).toContainText("It is not available yet");
	await expect(card.locator("img, svg:not([data-icon])")).toHaveCount(0);
});

/** Resolves once the pointer state is applied and no transition is left running on the element. */
async function untilTransitionsEnd(
	element: Locator,
	state: ":hover" | ":active",
) {
	await expect
		.poll(() =>
			element.evaluate(
				(node, pseudo) =>
					node.matches(pseudo) && node.getAnimations().length === 0,
				state,
			),
		)
		.toBe(true);
}

test("pressing a card scales it and every animation follows the motion spec", async ({
	page,
	baseURL,
}) => {
	await open(page, baseURL, "en");
	const card = page.locator(".card--interactive").first();
	await card.scrollIntoViewIfNeeded();
	await expectSpecMotion(card, async () => {
		await card.hover();
		// Each transition finishes before the next starts: a transition reversed part-way
		// plays for a shortened time, which is the browser's rule and not a duration of ours.
		await page.waitForTimeout(250);
		await page.mouse.down();
		await expect(card).toHaveCSS("transform", /matrix\(0\.985/);
		await page.waitForTimeout(250);
		await page.mouse.up();
	});
});

test("appended items follow the motion spec", async ({ page, baseURL }) => {
	await open(page, baseURL, "en");
	const section = page.locator(".kit-display-measure", {
		has: page.locator("ul.list"),
	});
	await section.scrollIntoViewIfNeeded();
	const more = section.getByRole("button", { name: "Load more" });
	await expectSpecMotion(section, async () => {
		// A click presses and releases within a frame or two, and the new rows then move the
		// button from under the pointer. Each of those starts a transition on the button that
		// reverses the one before it, and a reversed transition plays for a shortened time, which
		// is the browser's rule and not a duration of ours. Wait until each state has finished
		// its own transition so the only motion left to measure is the rows'.
		await more.hover();
		await untilTransitionsEnd(more, ":hover");
		await page.mouse.down();
		await untilTransitionsEnd(more, ":active");
		await page.mouse.up();
	});
});

test("the skeleton swap follows the motion spec", async ({ page, baseURL }) => {
	await open(page, baseURL, "en");
	const demo = page.locator(".kit-demo:has(.kit-display-swap)");
	await demo.scrollIntoViewIfNeeded();
	await expectSpecMotion(
		demo,
		async () => {
			await demo.getByRole("button", { name: "Toggle state" }).click();
		},
		{ loops: ["av-shimmer"] },
	);
});

test("@motion appended items and the swap do not animate under reduced motion", async ({
	page,
	baseURL,
}) => {
	await open(page, baseURL, "en");
	const section = page.locator(".kit-display-measure", {
		has: page.locator("ul.list"),
	});
	await section.getByRole("button", { name: "Load more" }).click();
	await page
		.locator(".kit-demo:has(.kit-display-swap)")
		.getByRole("button", { name: "Toggle state" })
		.click();
	await page.waitForTimeout(300);
	await expectNoRunningMotion(page);
});

test("@motion the skeleton shimmer and indeterminate bar stand still under reduced motion", async ({
	page,
	baseURL,
}) => {
	await open(page, baseURL, "en");
	await page.locator("#kit-display-status").waitFor();
	await expect(page.locator(".skeleton").first()).toBeVisible();
	await expectNoRunningMotion(page);
});
