// Documentation for /kit: the sample content of the selection examples. It is not product data.

export const periods = ["day", "week", "month"] as const;

/** Tab counts of the sample source list. */
export const sourceTabs = [
	{ value: "all", count: 128 },
	{ value: "hn", count: 42 },
	{ value: "rss", count: 51 },
	{ value: "release", count: 27 },
	{ value: "devto", count: 8 },
] as const;
