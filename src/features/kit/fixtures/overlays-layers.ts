// Documentation fixtures for /kit. Sample content that exists only to show the design; nothing
// in the product reads it, and only files under src/features/kit/ may import it.

/** The sample access key the copy demo writes to the clipboard. */
export const sampleKey = "avf_3kQ9-sample";

/** The name already in the rename dialog's field. */
export const sampleCollectionName = "AI chạy cục bộ";

/** Topics the filter sheet offers, each with the hue its chip carries. */
export const sampleTopics = [
	{ id: "ai", hue: 0 },
	{ id: "dotnet", hue: 1 },
	{ id: "frontend", hue: 2 },
	{ id: "database", hue: 3 },
	{ id: "tooling", hue: 4 },
	{ id: "infra", hue: 5 },
	{ id: "security", hue: 0 },
] as const;
