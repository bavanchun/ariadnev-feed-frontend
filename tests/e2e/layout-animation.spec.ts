import { expect, test } from "@playwright/test";

type Sample = { left: number; transform: string };

// The motion features load after the first paint. A layout animation only runs once they have,
// so this proves the built app really animates a layout change through that late load.
//
// The animation is sampled on Playwright's clock: after the click, time moves in fixed
// frame-sized steps and the dot is read after each one. The number of positions seen then
// depends on the animation, not on how many frames a busy browser happens to paint.

const frameMs = 16;
// Longer than the 320 ms layout transition, so the dot has settled by the last step.
const steps = 30;

test("a layout change animates through intermediate positions after the motion features load", async ({
	page,
}) => {
	await page.clock.install();
	await page.goto("/kit", { waitUntil: "networkidle" });
	await page.getByTestId("layout-dot").scrollIntoViewIfNeeded();

	const now = await page.evaluate(() => Date.now());
	await page.clock.pauseAt(now + 1000);

	const readDot = () =>
		page.evaluate<Sample>(() => {
			const dot = document.querySelector<HTMLElement>(
				'[data-testid="layout-dot"]',
			);
			return {
				left: dot?.getBoundingClientRect().left ?? 0,
				transform: dot?.style.transform ?? "",
			};
		});

	const samples: Sample[] = [await readDot()];
	await page.getByTestId("layout-move").click();
	for (let step = 0; step < steps; step++) {
		await page.clock.runFor(frameMs);
		samples.push(await readDot());
	}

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
