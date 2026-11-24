import type { LiveStream } from "#/components/ui/display/live-indicator";

/** A documentation stand-in: the kit shows the live label as it looks, but nothing ever ticks. */
export const fixtureLive: LiveStream = {
	subscribe: () => () => undefined,
};
