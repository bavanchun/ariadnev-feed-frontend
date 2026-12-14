import { useState } from "react";
import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { type RankingsQuery, resolveQuery } from "../query";
import { RankingsScreen } from "../rankings-screen";
import { rankingsCollectingFixtureView } from "./fixtures/rankings-fixtures";

function RankingsCollectingKitScreen() {
	const [query, setQuery] = useState<RankingsQuery>(
		resolveQuery({ period: "month" }),
	);
	return (
		<RankingsScreen
			view={rankingsCollectingFixtureView(query.period)}
			query={query}
			onQuery={setQuery}
		/>
	);
}

export const kitScreen: KitScreenEntry = {
	id: "rankings-collecting",
	area: "rankings",
	order: 11,
	titleKey: m.core_kit_state_rankings_collecting,
	// A product state: the design has no screen of its own for it.
	prototypeHash: "rankings",
	prototypeRole: "guest",
	layout: "app",
	dataStage: m.core_stage_2,
	Screen: RankingsCollectingKitScreen,
};
