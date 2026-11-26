import type { Command } from "#/features/palette/command";
import { m } from "#/i18n/paraglide/messages.js";

/** What the feed adds to the palette: the pages themselves are listed from the route manifest. */
export const commands: readonly Command[] = [
	{
		id: "feed-vietnamese",
		label: m.core_cmd_feed_vi,
		keywords: m.core_cmd_feed_vi_keywords,
		icon: "language",
		access: "any",
		group: "pages",
		run: ({ navigate }) => navigate("/feed?language=vi"),
	},
];
