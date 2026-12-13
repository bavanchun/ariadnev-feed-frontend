import { createFileRoute } from "@tanstack/react-router";
import { FeatureScreen } from "#/app/feature-screen";
import { rejectUnknownItem } from "#/app/reject-unknown-item";
import { requireParams } from "#/features/core-screens/require-params";
import { DigestEdition } from "#/features/digest/digest-edition";
import {
	DigestMissing,
	DigestUnavailable,
} from "#/features/digest/digest-states";
import { digestParamsSchema } from "#/features/digest/params";
import { m } from "#/i18n/paraglide/messages.js";

// Not nested under the digest route, so a day replaces the latest edition instead of sitting
// inside it; the address is still /digest/<date>.
export const Route = createFileRoute("/_app/digest_/$date")({
	beforeLoad: ({ params }) => {
		requireParams(digestParamsSchema, params);
	},
	loader: ({ context, params }) =>
		rejectUnknownItem(context.queryClient, "digests", { date: params.date }),
	component: DigestDayRoute,
});

function DigestDayRoute() {
	const { date } = Route.useParams();
	return (
		<FeatureScreen
			feature="digests"
			params={{ date }}
			loading="text"
			unavailable={<DigestUnavailable title={m.common_route_digest_day()} />}
			render={(view) =>
				view ? <DigestEdition edition={view} /> : <DigestMissing day={date} />
			}
		/>
	);
}
