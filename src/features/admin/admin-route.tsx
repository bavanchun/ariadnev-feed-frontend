import { FeatureScreen } from "#/app/feature-screen";
import type { AdminScreenId } from "./admin-screens";
import { AdminUnavailable } from "./admin-unavailable";
import { renderAdminView } from "./admin-view";

/**
 * One admin route: the populated screen when the `admin` feature has a source and the API offers
 * it, and the designed unavailable state in every other case. The route files render this and
 * nothing else.
 */
export function AdminRoute({ screen }: { screen: AdminScreenId }) {
	return (
		<FeatureScreen
			feature="admin"
			params={{ screen }}
			unavailable={<AdminUnavailable screen={screen} />}
			render={(view) => renderAdminView(screen, view)}
		/>
	);
}
