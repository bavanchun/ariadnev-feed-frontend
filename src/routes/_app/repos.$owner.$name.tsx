import { createFileRoute } from "@tanstack/react-router";
import { FeatureScreen } from "#/app/feature-screen";
import { rejectUnknownItem } from "#/app/reject-unknown-item";
import { requireParams } from "#/features/core-screens/require-params";
import { repoParamsSchema } from "#/features/repos/params";
import { RepositoryScreen } from "#/features/repos/repo-screen";
import { RepoUnavailable } from "#/features/repos/repo-unavailable";

export const Route = createFileRoute("/_app/repos/$owner/$name")({
	beforeLoad: ({ params }) => {
		requireParams(repoParamsSchema, params);
	},
	loader: ({ context, params }) =>
		rejectUnknownItem(context.queryClient, "repositories", {
			kind: "repository",
			owner: params.owner,
			name: params.name,
		}),
	component: RepositoryRoute,
});

function RepositoryRoute() {
	const { owner, name } = Route.useParams();
	return (
		<FeatureScreen
			feature="repositories"
			params={{ kind: "repository", owner, name }}
			loading="chart"
			unavailable={<RepoUnavailable owner={owner} name={name} />}
			render={(view) =>
				view.kind === "repository" ? <RepositoryScreen view={view} /> : null
			}
		/>
	);
}
