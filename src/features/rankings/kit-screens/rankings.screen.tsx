import { useState } from "react";
import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { type RankingsQuery, resolveQuery } from "../query";
import { RankingsScreen } from "../rankings-screen";
import { rankingsFixtureView } from "./fixtures/rankings-fixtures";

function RankingsKitScreen() {
	const [query, setQuery] = useState<RankingsQuery>(resolveQuery({}));
	return (
		<RankingsScreen
			view={rankingsFixtureView(query.period)}
			query={query}
			onQuery={setQuery}
		/>
	);
}

export const kitScreen: KitScreenEntry = {
	id: "rankings",
	area: "rankings",
	order: 10,
	titleKey: m.common_route_rankings,
	prototypeHash: "rankings",
	prototypeRole: "guest",
	layout: "app",
	dataStage: m.core_stage_2,
	Screen: RankingsKitScreen,
};
