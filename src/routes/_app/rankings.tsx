import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { FeatureScreen } from "#/app/feature-screen";
import {
	rankingsSearchSchema,
	resolveQuery,
	toSearch,
} from "#/features/rankings/query";
import { RankingsScreen } from "#/features/rankings/rankings-screen";
import { RankingsUnavailable } from "#/features/rankings/rankings-unavailable";

export const Route = createFileRoute("/_app/rankings")({
	validateSearch: rankingsSearchSchema,
	component: RankingsRoute,
});

function RankingsRoute() {
	const query = resolveQuery(Route.useSearch());
	const navigate = useNavigate({ from: "/rankings" });
	return (
		<FeatureScreen
			feature="rankings"
			params={{ period: query.period }}
			loading="table"
			unavailable={<RankingsUnavailable />}
			render={(view) => (
				<RankingsScreen
					view={view}
					query={query}
					onQuery={(next) =>
						navigate({ search: toSearch(next), replace: true })
					}
				/>
			)}
		/>
	);
}
