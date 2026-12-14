/**
 * At most four repositories fit on the chart with lines that can be told apart. It lives here,
 * away from the screen, because the compare route reads it to parse its address, and route
 * options load with every page.
 */
export const maxCompared = 4;

/** One repository in a comparison. */
export type CompareRepoView = {
	/** `owner/name`. */
	id: string;
	href: string;
	stars: number;
	/** Net stars gained today, over seven days and over thirty. */
	gains: { day: number | null; week: number | null; month: number | null };
	/** The seven-day gain as a percentage of the stars at the start of the week. */
	weekGrowth: number | null;
	/** Place by seven-day gain among the `ranked` repositories, or null when not ranked. */
	weekRank: number | null;
	language: string;
	topics: string[];
	/** The star total on each of the last 90 days, oldest first; null before it was tracked. */
	totals: (number | null)[];
};

export type CompareView = {
	kind: "compare";
	repos: CompareRepoView[];
	/** ISO 8601 date of the last point of every series, which is today. */
	endsOn: string;
	/** How many repositories the ranks count. */
	ranked: number;
	/** The repositories the Add menu offers, best week first. */
	candidates: CompareCandidate[];
};

/** A repository the visitor may add to the comparison. */
export type CompareCandidate = { id: string; weekGain: number };
