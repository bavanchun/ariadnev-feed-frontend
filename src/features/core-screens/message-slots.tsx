import { Fragment, type ReactNode } from "react";

/** A private-use character, which no translation contains. */
const marker = "\uE000";

/**
 * A message with elements in place of some of its placeholders. The message is built once with
 * a marker for each slot, then split at the markers, so the translation keeps its word order.
 */
export function messageSlots<K extends string>(
	build: (markers: Record<K, string>) => string,
	slots: Record<K, ReactNode>,
): ReactNode {
	const keys = Object.keys(slots) as K[];
	const markers = Object.fromEntries(
		keys.map((key) => [key, `${marker}${key}${marker}`]),
	) as Record<K, string>;
	const parts = build(markers).split(new RegExp(`${marker}(\\w+)${marker}`));
	return parts.map((part, index) => (
		// biome-ignore lint/suspicious/noArrayIndexKey: the parts are a fixed split of one message
		<Fragment key={index}>{index % 2 === 1 ? slots[part as K] : part}</Fragment>
	));
}
