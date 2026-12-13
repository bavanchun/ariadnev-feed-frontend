import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod/mini";
import { FeatureScreen } from "#/app/feature-screen";
import { CompareScreen, maxCompared } from "#/features/repos/compare-screen";
import { CompareUnavailable } from "#/features/repos/compare-unavailable";

/** The repositories to compare, as `owner/name` separated by commas; a bad value is dropped. */
const compareSearchSchema = z.object({
	ids: z.catch(z.optional(z.string().check(z.maxLength(600))), undefined),
});

export const Route = createFileRoute("/_app/compare")({
	validateSearch: compareSearchSchema,
	component: CompareRoute,
});

function CompareRoute() {
	const search = Route.useSearch();
	const navigate = useNavigate({ from: "/compare" });
	const ids = [
		...new Set(
			(search.ids ?? "")
				.split(",")
				.map((id) => id.trim())
				.filter((id) => /^[\w.-]+\/[\w.-]+$/.test(id)),
		),
	].slice(0, maxCompared);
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
