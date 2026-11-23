import { expect, test } from "@playwright/test";

type Sample = { left: number; transform: string };

// The motion features load after the first paint. A layout animation only runs once they have,
// so this proves the built app really animates a layout change through that late load.

test("a layout change animates through intermediate positions after the motion features load", async ({
	page,
}) => {
	await page.goto("/kit", { waitUntil: "networkidle" });
	await page.getByTestId("layout-dot").scrollIntoViewIfNeeded();

	await page.evaluate(() => {
		const dot = document.querySelector<HTMLElement>(
			'[data-testid="layout-dot"]',
		);
		const samples: Sample[] = [];
		(window as unknown as { __layoutSamples: Sample[] }).__layoutSamples =
			samples;
		const sample = () => {
			if (!dot) return;
			samples.push({
				left: dot.getBoundingClientRect().left,
				transform: dot.style.transform,
			});
			requestAnimationFrame(sample);
		};
		sample();
	});

	await page.getByTestId("layout-move").click();
	await page.waitForTimeout(700);

	const samples = await page.evaluate(
		() => (window as unknown as { __layoutSamples: Sample[] }).__layoutSamples,
	);
	const start = samples[0]?.left ?? 0;
	const end = samples.at(-1)?.left ?? 0;
	expect(end - start, "the dot ended further along the track").toBeGreaterThan(
		50,
	);

	// Strictly between the two places, not only at either end.
	const between = samples.filter(
		(sample) => sample.left > start + 5 && sample.left < end - 5,
	);
	expect(between.length, "frames between start and end").toBeGreaterThan(2);
	expect(
		samples.some((sample) => /translate|matrix/.test(sample.transform)),
		"the animation is a transform",
	).toBe(true);
	// It settles: the last frames hold still.
	expect(samples.at(-1)?.left).toBe(samples.at(-2)?.left);
});
