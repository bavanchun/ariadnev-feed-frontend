import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { RepositoryScreen } from "../repo-screen";
import { repoShortHistoryFixtureView } from "./fixtures/repo-fixtures";

function RepoShortHistoryKitScreen() {
	const view = repoShortHistoryFixtureView("astral-sh/uv");
	return view ? <RepositoryScreen view={view} /> : null;
}

export const kitScreen: KitScreenEntry = {
	id: "repo-short-history",
	area: "repos",
	order: 17,
	titleKey: m.core_kit_state_short_history,
	// A product state: the design has no screen of its own for it.
	prototypeHash: "repo-astral-sh--uv",
	prototypeRole: "guest",
	layout: "app",
	dataStage: m.core_stage_2,
	Screen: RepoShortHistoryKitScreen,
};
