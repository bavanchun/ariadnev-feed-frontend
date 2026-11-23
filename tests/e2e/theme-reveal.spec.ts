import { expect, type Page, test } from "@playwright/test";
import { trackViewTransitions, viewTransitionCount } from "./support/motion";

const themeCookie = "av-theme";
const motionCookie = "av-motion";
const toggle = /Đổi giao diện|Switch theme/;

type Reveal = { duration: number; properties: string[] };

/**
 * Records every animation that runs on the new-theme snapshot of the page. The circular reveal
 * is the only one that should: the browser's own cross-fade is switched off while it plays.
 */
async function watchReveal(page: Page): Promise<void> {
	await page.evaluate(() => {
		const store = window as unknown as { __reveals: Reveal[] };
		store.__reveals = [];
		const known = new Set<Animation>();
		const sample = () => {
			for (const animation of document.getAnimations()) {
				const effect = animation.effect as KeyframeEffect | null;
				if (!effect || known.has(animation)) continue;
				if (effect.pseudoElement !== "::view-transition-new(root)") continue;
				known.add(animation);
				store.__reveals.push({
					duration: Number(effect.getTiming().duration),
					properties: effect
						.getKeyframes()
						.flatMap((frame) => Object.keys(frame)),
				});
			}
			requestAnimationFrame(sample);
		};
		sample();
	});
}

async function reveals(page: Page): Promise<Reveal[]> {
	return page.evaluate(
		() => (window as unknown as { __reveals: Reveal[] }).__reveals,
	);
}

async function cookieValue(
	page: Page,
	name: string,
): Promise<string | undefined> {
	const cookies = await page.context().cookies();
	return cookies.find((cookie) => cookie.name === name)?.value;
}

async function openKit(page: Page): Promise<void> {
	await trackViewTransitions(page);
	await page.goto("/kit");
	await page.locator("#kit-themes").waitFor();
	await page.evaluate(() => document.fonts.ready);
	await watchReveal(page);
}

test("setTheme sets the attribute and cookie and runs the reveal for the full duration", async ({
	page,
}) => {
	await openKit(page);
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

	await page.getByRole("button", { name: toggle }).click();

	await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
	expect(await cookieValue(page, themeCookie)).toBe("light");
	expect(await viewTransitionCount(page)).toBe(1);

	// The reveal is a clip-path animation of 520 ms; a duration read from a minified token
	// would have been about half a millisecond.
	await expect.poll(async () => (await reveals(page)).length).toBe(1);
	const [reveal] = await reveals(page);
	expect(reveal?.duration).toBe(520);
	expect(reveal?.properties).toContain("clipPath");

	await page.getByRole("button", { name: toggle }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	expect(await cookieValue(page, themeCookie)).toBe("dark");
});

test("setTheme under the reduced-motion cookie changes the theme without an animation", async ({
	browser,
	baseURL,
}) => {
	const context = await browser.newContext({ locale: "vi-VN" });
	await context.addCookies([
		{ name: motionCookie, value: "reduce", url: baseURL as string },
	]);
	const page = await context.newPage();
	await openKit(page);

	await page.getByRole("button", { name: toggle }).click();

	await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
	expect(await cookieValue(page, themeCookie)).toBe("light");
	await page.waitForTimeout(700);
	expect(await reveals(page)).toEqual([]);
	expect(await viewTransitionCount(page)).toBe(0);
	await context.close();
});

test("setTheme under the system reduced-motion setting changes the theme without an animation", async ({
	browser,
}) => {
	const context = await browser.newContext({
		locale: "vi-VN",
		reducedMotion: "reduce",
	});
	const page = await context.newPage();
	await openKit(page);

	await page.getByRole("button", { name: toggle }).click();

	await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
	expect(await cookieValue(page, themeCookie)).toBe("light");
	await page.waitForTimeout(700);
	expect(await reveals(page)).toEqual([]);
	expect(await viewTransitionCount(page)).toBe(0);
	await context.close();
});
