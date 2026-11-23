import { m } from "#/i18n/paraglide/messages.js";

/** The tiles the starting layouts hold; the home screen reads the chosen id. */
export type PresetTile = {
	id:
		| "pulse"
		| "top-repos"
		| "rising"
		| "latest-news"
		| "releases"
		| "digest"
		| "languages"
		| "vietnamese";
	width: number;
	height: number;
};

export type HomePreset = {
	id: "balanced" | "repos-first" | "news-first" | "minimal";
	name: () => string;
	text: () => string;
	tiles: PresetTile[];
};

export const tileName: Record<PresetTile["id"], () => string> = {
	pulse: m.landing_w_pulse,
	"top-repos": m.landing_w_top_repos,
	rising: m.landing_w_rising,
	"latest-news": m.landing_w_latest_news,
	releases: m.landing_w_releases,
	digest: m.landing_w_digest,
	languages: m.landing_w_languages,
	vietnamese: m.landing_w_vietnamese,
};

export const homePresets: HomePreset[] = [
	{
		id: "balanced",
		name: m.landing_preset_balanced,
		text: m.landing_preset_balanced_text,
		tiles: [
			{ id: "pulse", width: 4, height: 2 },
			{ id: "top-repos", width: 8, height: 4 },
			{ id: "rising", width: 4, height: 2 },
			{ id: "latest-news", width: 6, height: 4 },
			{ id: "releases", width: 6, height: 2 },
			{ id: "digest", width: 6, height: 2 },
		],
	},
	{
		id: "repos-first",
		name: m.landing_preset_repos,
		text: m.landing_preset_repos_text,
		tiles: [
			{ id: "top-repos", width: 8, height: 4 },
			{ id: "rising", width: 4, height: 2 },
			{ id: "languages", width: 4, height: 2 },
			{ id: "releases", width: 6, height: 2 },
			{ id: "pulse", width: 6, height: 2 },
		],
	},
	{
		id: "news-first",
		name: m.landing_preset_news,
		text: m.landing_preset_news_text,
		tiles: [
			{ id: "latest-news", width: 8, height: 4 },
			{ id: "digest", width: 4, height: 2 },
			{ id: "vietnamese", width: 4, height: 2 },
			{ id: "releases", width: 6, height: 3 },
			{ id: "top-repos", width: 6, height: 3 },
		],
	},
	{
		id: "minimal",
		name: m.landing_preset_minimal,
		text: m.landing_preset_minimal_text,
		tiles: [
			{ id: "pulse", width: 4, height: 3 },
			{ id: "top-repos", width: 8, height: 3 },
			{ id: "latest-news", width: 12, height: 3 },
		],
	},
];
