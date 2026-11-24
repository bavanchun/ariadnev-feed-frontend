import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { FeatureScreen } from "#/app/feature-screen";
import { searchQuerySchema } from "#/features/search/query";
import { SearchScreen } from "#/features/search/search-screen";
import { SearchUnavailable } from "#/features/search/search-unavailable";

export const Route = createFileRoute("/_app/search")({
	validateSearch: searchQuerySchema,
	component: SearchRoute,
});

function SearchRoute() {
	const search = Route.useSearch();
	const navigate = useNavigate({ from: "/search" });
	const query = search.q ?? "";
	const type = search.type ?? "all";
	// The field writes to the address as the visitor types, replacing the entry so Back leaves
	// the screen instead of stepping through every letter.
	const write = (next: { q?: string; type?: "repos" | "news" | "digests" }) =>
		navigate({
			search: { q: next.q || undefined, type: next.type },
			replace: true,
		});
	return (
		<FeatureScreen
			feature="search"
			params={{ q: query, type }}
			loading="list"
			unavailable={
				<SearchUnavailable
					query={query}
					onQueryChange={(q) => write({ q, type: search.type })}
				/>
			}
			render={(view) => (
				<SearchScreen
					query={query}
					type={type}
					view={view}
					onQueryChange={(q) => write({ q, type: search.type })}
					onTypeChange={(next) =>
						write({ q: query, type: next === "all" ? undefined : next })
					}
				/>
			)}
		/>
	);
}
