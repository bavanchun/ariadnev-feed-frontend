/** The data-palette index of a colour scope: `c-0` is neutral, 1 to 5 are hues. */
export type ColourIndex = 0 | 1 | 2 | 3 | 4 | 5;
export type Change = "up" | "down" | "flat";

export type SourceKind = "hn" | "release" | "github" | "devto" | "rss" | string;

/**
 * Where source is the dimension a view colours: Hacker News is cyan (1), releases and GitHub
 * are violet (5), everything else is neutral (0). Lime and rose (2 and 4) mean change and
 * amber (3) means warning, so no source ever takes them. Languages, topics and avatars are
 * always 0.
 */
export function sourceColour(kind: SourceKind): ColourIndex {
	if (kind === "hn") return 1;
	if (kind === "release" || kind === "github") return 5;
	return 0;
}

/** The change scope of a figure: up for an increase, down for a decrease, flat for zero. */
export function changeColour(delta: number): Change {
	if (delta > 0) return "up";
	if (delta < 0) return "down";
	return "flat";
}

/** The class that opens a colour scope. */
export const colourClass = (index: ColourIndex): string => `c-${index}`;
