// Documentation fixtures for /kit. Every value here is sample content that exists only to show
// the design; nothing in the product reads it, and only files under src/features/kit/ may import it.

/** The repository the theme panels summarise: a Go project with a steady daily climb. */
export const sampleRepo = {
	id: "ollama/ollama",
	language: "Go",
	starsToday: 903,
	growthToday: 0.61,
	/** Cumulative stars over the last 30 days. */
	history: [
		115433, 116235, 116708, 118302, 119216, 119580, 121200, 122046, 122952,
		123730, 124817, 125989, 127205, 128520, 129756, 130566, 131684, 133109,
		134210, 135442, 136202, 137679, 139378, 140159, 141225, 143079, 144034,
		145404, 147190, 148320,
	],
} as const;

/** Three people, shown as neutral avatars in the colour policy. */
export const sampleUsers = [
	{
		name: "Nguyễn Minh Anh",
		initials: "MA",
	},
	{
		name: "Trần Quốc Bảo",
		initials: "QB",
	},
	{
		name: "Lê Thu Hà",
		initials: "TH",
	},
] as const;
