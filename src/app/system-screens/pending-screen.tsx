import { LoadingState } from "#/components/ui/states/loading-state";
import { m } from "#/i18n/paraglide/messages.js";
import { Page } from "../shell/page-header";

/**
 * What a route shows while it loads, after the router's `pendingMs`, so a fast navigation
 * never flashes it. A screen with its own skeleton sets its own `pendingComponent`.
 */
export function PendingScreen() {
	return (
		<Page>
			<span className="sr-only" role="status">
				{m.common_a11y_loading()}
			</span>
			<LoadingState kind="list" />
		</Page>
	);
}
