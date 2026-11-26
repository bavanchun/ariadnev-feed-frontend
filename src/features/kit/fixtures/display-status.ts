// Documentation fixtures for the states section of /kit. Sample content only; nothing in the
// product reads it.

import type { LiveStream } from "#/components/ui/display/live-indicator";

/** Fills for the sample progress bars: a quarter and a little over two thirds. */
export const sampleProgress = { quarter: 25, most: 68 } as const;

/**
 * A stream that ticks every few seconds, standing in for a real event source so the live
 * indicator can be shown. The product passes the real stream of the screen instead.
 */
export const sampleStream: LiveStream = {
	subscribe(onTick) {
		const timer = setInterval(onTick, 4000);
		return () => clearInterval(timer);
	},
};

/** The same sample stream, shown paused. */
export const pausedSampleStream: LiveStream = { ...sampleStream, paused: true };

/** A Problem Details object as the API returns it, for the error demos. */
export const sampleProblems = {
	server: {
		status: 503,
		title: "Service Unavailable",
		detail: "The upstream is down.",
	},
	forbidden: { status: 403, title: "Forbidden" },
	missing: { status: 404, title: "Not Found" },
	busy: { status: 429, title: "Too Many Requests" },
} as const;
