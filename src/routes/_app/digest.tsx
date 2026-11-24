import { createFileRoute } from "@tanstack/react-router";
import { FeatureScreen } from "#/app/feature-screen";
import { DigestEdition } from "#/features/digest/digest-edition";
import {
	DigestMissing,
	DigestUnavailable,
} from "#/features/digest/digest-states";
import { m } from "#/i18n/paraglide/messages.js";

export const Route = createFileRoute("/_app/digest")({
	component: DigestRoute,
});

function DigestRoute() {
	return (
		<FeatureScreen
			feature="digests"
			params={{}}
			loading="text"
			unavailable={<DigestUnavailable title={m.common_route_digest()} />}
			render={(view) =>
				view ? <DigestEdition edition={view} /> : <DigestMissing />
			}
		/>
	);
}
