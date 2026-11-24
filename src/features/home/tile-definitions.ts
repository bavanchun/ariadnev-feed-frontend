import type { IconName } from "#/components/icon/icon-names";
import type { UnavailableFeature } from "#/components/ui/states/unavailable-state";
import { m } from "#/i18n/paraglide/messages.js";
import type { HomeTileId } from "./catalogue";

/** What a tile is: its name and icon, the API feature it reads, and the state it shows without it. */
export type TileDefinition = {
	title: () => string;
	icon: IconName;
	unavailable: UnavailableFeature;
	/** Where "view all" goes, as a path with a query. */
	href?: string;
};

export const tileDefinitions: Record<HomeTileId, TileDefinition> = {
	pulse: {
		title: m.home_w_pulse,
		icon: "activity",
		unavailable: "tilePulse",
		href: "/rankings",
	},
	"top-repos": {
		title: m.home_w_top_repos,
		icon: "trending-up",
		unavailable: "tileTopRepos",
		href: "/rankings",
	},
	rising: {
		title: m.home_w_rising,
		icon: "arrow-up-right",
		unavailable: "tileRising",
		href: "/rankings?sort=growth&period=week",
	},
	"latest-news": {
		title: m.home_w_latest_news,
		icon: "newspaper",
		unavailable: "tileLatestNews",
		href: "/feed",
	},
	releases: {
		title: m.home_w_releases,
		icon: "package",
		unavailable: "tileReleases",
		href: "/feed?source=release",
	},
	languages: {
		title: m.home_w_languages,
		icon: "code",
		unavailable: "tileLanguages",
		href: "/rankings?period=week",
	},
	digest: {
		title: m.home_w_digest,
		icon: "book-open",
		unavailable: "tileDigest",
		href: "/digest",
	},
	vietnamese: {
		title: m.home_w_vietnamese,
		icon: "language",
		unavailable: "tileVietnamese",
		href: "/feed?lang=vi",
	},
	saved: {
		title: m.home_w_saved,
		icon: "bookmark",
		unavailable: "tileSavedRepos",
		href: "/saved",
	},
	live: {
		title: m.home_w_live,
		icon: "radio",
		unavailable: "tileLive",
	},
};
