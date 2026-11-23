// Documentation for /kit: the sample content of the chip examples. It is not product data.

/** The topic names of the prototype's sample data, with their message accessors. */
export const topics = [
	"ai",
	"dotnet",
	"frontend",
	"database",
	"tooling",
	"infra",
	"security",
] as const;

/** Language filters shown as removable chips. */
export const languages = ["Rust", "Go", "TypeScript"] as const;

/** Sources with the categorical hue the data colour policy gives them. */
export const sources = [
	{ id: "hn", hue: 1, pressed: true },
	{ id: "release", hue: 5, pressed: false },
] as const;
