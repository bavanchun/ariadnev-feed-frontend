import { expect, type Locator, type Page } from "@playwright/test";

/** Counts view transitions started on the page; install before the page loads. */
export async function trackViewTransitions(page: Page): Promise<void> {
	await page.addInitScript(() => {
		const counter = window as unknown as { __viewTransitions: number };
		counter.__viewTransitions = 0;
		const original = document.startViewTransition?.bind(document);
		if (!original) return;
		document.startViewTransition = (options) => {
			counter.__viewTransitions++;
			return original(options);
		};
	});
}

export async function viewTransitionCount(page: Page): Promise<number> {
	return page.evaluate(
		() =>
			(window as unknown as { __viewTransitions?: number }).__viewTransitions ??
			0,
	);
}

/**
 * Under reduced motion nothing may run longer than a millisecond: after settling, no animation
 * on the page has a duration over 1 ms, and no view transition was started.
 */
export async function expectNoRunningMotion(page: Page): Promise<void> {
	const running = await page.evaluate(() =>
		document
			.getAnimations()
			.map((animation) => ({
				name:
					(animation as CSSAnimation).animationName ??
					(animation as CSSTransition).transitionProperty ??
					"animation",
				duration: Number(animation.effect?.getComputedTiming().duration ?? 0),
			}))
			.filter((animation) => animation.duration > 1),
	);
	expect(running, "animations longer than 1 ms").toEqual([]);
	expect(await viewTransitionCount(page), "view transitions started").toBe(0);
}

/** Properties an animation may change: transform, opacity, clip-path, colours and shadows. */
const allowedProperty =
	/^(transform|translate|scale|rotate|opacity|clip-path|clipPath|color|background-color|backgroundColor|border-color|borderColor|border-(top|right|bottom|left)-color|border(Top|Right|Bottom|Left)Color|outline-color|fill|stroke|text-decoration-color|box-shadow|boxShadow|filter|offset|easing|composite|computedOffset)$/;

type Seen = { property: string; duration: number; loop: boolean };

/**
 * Runs `action` with motion on and reads every animation on the subtree while it plays. Fails
 * when an animation changes a property outside the allowed set, or runs for a time that is not
 * one of the four duration tokens. `loops` lists animation names that are waiting loops
 * (skeleton shimmer, spinner) and are exempt from the duration check.
 */
export async function expectSpecMotion(
	locator: Locator,
	action: () => Promise<void>,
	options?: { loops?: string[]; settleMs?: number },
): Promise<void> {
	const page = locator.page();
	const tokens = await page.evaluate(() =>
		["--dur-1", "--dur-2", "--dur-3", "--dur-4"].map((name) => {
			// The build may write 120ms as 0.12s.
			const value = getComputedStyle(document.documentElement)
				.getPropertyValue(name)
				.trim();
			return value.endsWith("ms")
				? Number.parseFloat(value)
				: Number.parseFloat(value) * 1000;
		}),
	);
	await locator.evaluate((root, loops) => {
		const seen: Seen[] = [];
		(window as unknown as { __seenMotion: Seen[] }).__seenMotion = seen;
		const sample = () => {
			for (const animation of root.getAnimations({ subtree: true })) {
				const effect = animation.effect as KeyframeEffect | null;
				const name =
					(animation as CSSAnimation).animationName ??
					(animation as CSSTransition).transitionProperty ??
					"";
				const duration = Number(effect?.getComputedTiming().duration ?? 0);
				const loop = loops.includes(name);
				const properties = new Set<string>(
					(effect?.getKeyframes?.() ?? []).flatMap((frame) =>
						Object.keys(frame),
					),
				);
				for (const property of properties) {
					seen.push({ property, duration, loop });
				}
			}
			(window as unknown as { __motionFrame: number }).__motionFrame =
				requestAnimationFrame(sample);
		};
		sample();
	}, options?.loops ?? []);
	await action();
	await page.waitForTimeout(options?.settleMs ?? 700);
	const seen = await page.evaluate(() => {
		cancelAnimationFrame(
			(window as unknown as { __motionFrame: number }).__motionFrame,
		);
		return (window as unknown as { __seenMotion: Seen[] }).__seenMotion;
	});

	const badProperties = [
		...new Set(
			seen
				.filter((s) => !allowedProperty.test(s.property))
				.map((s) => s.property),
		),
	];
	const badDurations = [
		...new Set(
			seen
				.filter(
					(s) =>
						!s.loop &&
						s.duration > 1 &&
						!tokens.some((token) => Math.abs(token - s.duration) < 1),
				)
				.map((s) => s.duration),
		),
	];
	expect(badProperties, "animated properties outside the motion spec").toEqual(
		[],
	);
	expect(
		badDurations,
		`durations that are not one of the duration tokens (${tokens.join(", ")} ms)`,
	).toEqual([]);
}
