import { createFileRoute } from "@tanstack/react-router";
import { Page, PageHeader } from "#/app/shell/page-header";
import { EmptyState } from "#/components/ui/states/empty-state";
import { m } from "#/i18n/paraglide/messages.js";

export const Route = createFileRoute("/_admin/admin")({
	component: AdminOverview,
});

// Roles do not exist in the backend contract yet, so no account reaches this screen: the guard
// answers 403 first. It stays honest for the day an admin signs in before the overview is wired.
function AdminOverview() {
	return (
		<Page>
			<PageHeader title={m.common_route_admin()} />
			<EmptyState
				icon="shield"
				title={m.common_admin_closed_title()}
				text={m.common_admin_closed_text()}
			/>
		</Page>
	);
}
