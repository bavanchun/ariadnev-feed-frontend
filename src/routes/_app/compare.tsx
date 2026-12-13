import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod/mini";
import { FeatureScreen } from "#/app/feature-screen";
import { rejectUnknownItem } from "#/app/reject-unknown-item";
import { maxCompared } from "#/features/repos/compare-model";
import { CompareScreen } from "#/features/repos/compare-screen";
import { CompareUnavailable } from "#/features/repos/compare-unavailable";

/** The repositories to compare, as `owner/name` separated by commas; a bad value is dropped. */
const compareSearchSchema = z.object({
	ids: z.catch(z.optional(z.string().check(z.maxLength(600))), undefined),
});

/**
 * The well-formed `owner/name` values of `ids`, once each and at most `maxCompared`, in the order
 * given. The loader and the screen both read the list through this, so they ask for the same
 * cache entry.
 */
function comparedIds(raw: string | undefined): string[] {
	return [
		...new Set(
			(raw ?? "")
				.split(",")
				.map((id) => id.trim())
				.filter((id) => /^[\w.-]+\/[\w.-]+$/.test(id)),
		),
	].slice(0, maxCompared);
}

export const Route = createFileRoute("/_app/compare")({
	validateSearch: compareSearchSchema,
	loaderDeps: ({ search }) => ({ ids: comparedIds(search.ids) }),
	loader: ({ context, deps }) =>
		rejectUnknownItem(context.queryClient, "repositories", {
			kind: "compare",
			ids: deps.ids,
		}),
	component: CompareRoute,
});

function CompareRoute() {
	const search = Route.useSearch();
	const navigate = useNavigate({ from: "/compare" });
	const ids = comparedIds(search.ids);
	const write = (next: string[]) =>
		navigate({
			search: { ids: next.length ? next.join(",") : undefined },
			replace: true,
		});
	return (
		<FeatureScreen
			feature="repositories"
			params={{ kind: "compare", ids }}
			loading="chart"
			unavailable={<CompareUnavailable />}
			render={(view) =>
				view.kind === "compare" ? (
					<CompareScreen
						view={view}
						onAdd={(id) => write([...ids, id].slice(0, maxCompared))}
						onRemove={(id) => write(ids.filter((x) => x !== id))}
						onUseTopThree={() =>
							write(
								view.candidates.slice(0, 3).map((candidate) => candidate.id),
							)
						}
					/>
				) : null
			}
		/>
	);
}
