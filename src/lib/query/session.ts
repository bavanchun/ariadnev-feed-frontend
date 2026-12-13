import {
	queryOptions,
	useQuery,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { sessionOf } from "#/server/request-context";
import { type SessionSummary, summarize } from "#/server/session/summary";

/**
 * Who is signed in, or null. Holds no token. A session whose access token is about to end is
 * refreshed here, so a person who keeps using the app keeps their session and their summary.
 */
export const getSessionSummary = createServerFn({ method: "GET" }).handler(
	async ({ context }): Promise<SessionSummary | null> => {
		const session = sessionOf(context);
		if (!session) return null;
		// Loaded when a request arrives, so this file stays free of the Worker's bindings.
		const { currentRecordForRequest } = await import("#/server/auth/runtime");
		return summarize(await currentRecordForRequest(session));
	},
);

/**
 * The session's CSRF token for a form post or a state-changing fetch, or null for a visitor.
 * It is not a credential: it is only useful together with the session cookie, and the response
 * is never cached.
 */
export const getCsrfToken = createServerFn({ method: "GET" }).handler(
	({ context }): string | null => sessionOf(context)?.record.csrfToken ?? null,
);

export const sessionQueryOptions = queryOptions({
	queryKey: ["session"],
	queryFn: () => getSessionSummary(),
	staleTime: 30_000,
});

export const csrfQueryOptions = queryOptions({
	queryKey: ["csrf"],
	queryFn: () => getCsrfToken(),
	staleTime: Number.POSITIVE_INFINITY,
});

export function useSession(): SessionSummary | null {
	return useSuspenseQuery(sessionQueryOptions).data;
}

/** The CSRF token once it is known; null for a visitor and while it loads. */
export function useCsrfToken(enabled: boolean): string | null {
	return useQuery({ ...csrfQueryOptions, enabled }).data ?? null;
}
