import type { ReactNode } from "react";
import type { ViewOf } from "#/app/feature-sources";
import type { AdminScreenId } from "./admin-screens";
import { AdminUnavailable } from "./admin-unavailable";
import { ApiScreen } from "./api-screen";
import { AuditScreen } from "./audit-screen";
import { DigestsScreen } from "./digests-screen";
import { IngestionScreen } from "./ingestion-screen";
import { ModerationScreen } from "./moderation-screen";
import { OverviewScreen } from "./overview-screen";
import { SourcesScreen } from "./sources-screen";
import { UsersScreen } from "./users-screen";

/** The populated screen for a view, or the unavailable frame when the view is another screen's. */
export function renderAdminView(
	screen: AdminScreenId,
	view: ViewOf<"admin">,
): ReactNode {
	if (view.kind === "overview" && screen === "overview") {
		return <OverviewScreen view={view} />;
	}
	if (view.kind === "sources" && screen === "sources") {
		return <SourcesScreen view={view} />;
	}
	if (view.kind === "moderation" && screen === "moderation") {
		return <ModerationScreen view={view} />;
	}
	if (view.kind === "users" && screen === "users") {
		return <UsersScreen view={view} />;
	}
	if (view.kind === "digests" && screen === "digests") {
		return <DigestsScreen view={view} />;
	}
	if (view.kind === "ingestion" && screen === "ingestion") {
		return <IngestionScreen view={view} />;
	}
	if (view.kind === "api" && screen === "api") {
		return <ApiScreen view={view} />;
	}
	if (view.kind === "audit" && screen === "audit") {
		return <AuditScreen view={view} />;
	}
	return <AdminUnavailable screen={screen} />;
}
