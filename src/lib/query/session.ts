import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { sessionOf } from "#/server/request-context";
import { type SessionSummary, summarize } from "#/server/session/summary";

/** Who is signed in, or null. Holds no token. Always null until sign-in creates sessions. */
export const getSessionSummary = createServerFn({ method: "GET" }).handler(
	({ context }): SessionSummary | null => summarize(sessionOf(context)?.record),
);

export const sessionQueryOptions = queryOptions({
	queryKey: ["session"],
	queryFn: () => getSessionSummary(),
	staleTime: 30_000,
});

export function useSession(): SessionSummary | null {
	return useSuspenseQuery(sessionQueryOptions).data;
}
