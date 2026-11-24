import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { RepositoryScreen } from "../repo-screen";
import { repoFixtureView } from "./fixtures/repo-fixtures";

function RepoKitScreen() {
	const view = repoFixtureView("astral-sh/uv");
	return view ? <RepositoryScreen view={view} /> : null;
}

export const kitScreen: KitScreenEntry = {
	id: "repo",
	area: "repos",
	order: 15,
	titleKey: m.common_route_repo,
	prototypeHash: "repo-astral-sh--uv",
	prototypeRole: "guest",
	layout: "app",
	dataStage: m.core_stage_2,
	Screen: RepoKitScreen,
};
