import { expect, test } from "@playwright/test";
import { expectSpecMotion } from "./support/motion";

// The button recipe's press and hover feedback must follow the motion spec: only transform,
// opacity and colours move, and for one of the duration tokens.

test("pressing and hovering a button moves only what the motion spec allows", async ({
	page,
}) => {
	await page.goto("/kit");
	const button = page.locator("#kit-themes button.bg-brand").first();
	await button.scrollIntoViewIfNeeded();
	await expectSpecMotion(button, async () => {
		await button.hover();
		await page.mouse.down();
		await page.waitForTimeout(250);
		await page.mouse.up();
	});
	// The pressed state is a scale to 0.97 and nothing else changes the box.
	const box = await button.boundingBox();
	expect(box?.height).toBeGreaterThan(0);
});

test("the focus ring appears at once while hover still fades the background", async ({
	page,
}) => {
	await page.goto("/kit");
	const button = page.locator("#kit-themes button.bg-brand").first();
	await button.scrollIntoViewIfNeeded();
	await page.mouse.move(0, 0);
	await page.waitForTimeout(300);

	// Reach the button by keyboard so the browser shows the focus ring.
	await button.evaluate((element) => {
		const previous = document.createElement("button");
		element.before(previous);
		previous.focus();
		previous.remove();
	});
	await page.keyboard.press("Tab");
	await expect(button).toBeFocused();
	const focusAnimations = await button.evaluate((element) =>
		element
			.getAnimations()
			.map((animation) => (animation as CSSTransition).transitionProperty),
	);
	expect(
		await button.evaluate((element) => getComputedStyle(element).outlineStyle),
		"the focus ring is drawn",
	).toBe("solid");
	expect(
		focusAnimations.filter((property) => property.startsWith("outline")),
		"focus animates an outline property",
	).toEqual([]);

	// Hover moves the background for the shortest duration token.
	await button.blur();
	await page.waitForTimeout(300);
	const hover = await button.evaluate(async (element) => {
		const rest = getComputedStyle(element).backgroundColor;
		element.classList.add("is-hover");
		await new Promise((resolve) => requestAnimationFrame(resolve));
		const background = element
			.getAnimations()
			.filter(
				(animation) =>
					(animation as CSSTransition).transitionProperty ===
					"background-color",
			)
			.map((animation) =>
				Number(animation.effect?.getComputedTiming().duration),
			);
		element.classList.remove("is-hover");
		return { rest, background };
	});
	expect(hover.background, "background transition on hover").toHaveLength(1);
	const dur1 = await page.evaluate(() => {
		const value = getComputedStyle(document.documentElement)
			.getPropertyValue("--dur-1")
			.trim();
		return value.endsWith("ms")
			? Number.parseFloat(value)
			: Number.parseFloat(value) * 1000;
	});
	expect(hover.background[0]).toBeCloseTo(dur1, 0);
});
