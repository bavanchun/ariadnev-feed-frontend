import "@tanstack/react-start/server-only";
import { waitUntil } from "cloudflare:workers";
import { withAccessToken } from "#/lib/api/fetcher";
import { getCurrentUser } from "#/lib/api/generated/client/ariadnevFeedAPI";
import { getDependencies } from "#/server/dependencies";
import { createMemo } from "#/server/memo";
import type { Dependencies } from "#/server/middleware";
import type { RequestSession } from "#/server/request-context";
import type { SessionRecord } from "#/server/session/types";
import { summaryFromCurrentUser } from "./current-user";
import type { AuthDependencies } from "./deps";
import { discover } from "./oidc";
import { sessionWithFreshTokens } from "./refresh";

// One discovery document per issuer for a minute; a failure is remembered for a few seconds.
const discoveryMemo = createMemo<Awaited<ReturnType<typeof discover>>>(60_000);

/** The sign-in dependencies of the running Worker, over the request's own environment and store. */
export function getAuthDependencies({
	env,
	store,
}: Pick<Dependencies, "env" | "store">): AuthDependencies {
	return {
		env,
		store,
		fetch: (input, init) => fetch(input, init),
		authorizationServer: () =>
			discoveryMemo.get(() => {
				if (!env.oidcIssuer) throw new Error("Sign-in is not configured.");
				return discover(env.oidcIssuer, fetch);
			}),
		fetchCurrentUser: async (accessToken) => {
			const response = await getCurrentUser(withAccessToken(accessToken));
			if (response.status !== 200) return null;
			return summaryFromCurrentUser(response.data);
		},
		waitUntil,
	};
}

/**
 * The session's record with tokens that are good for the next call: an access token near its end
 * is refreshed first, and the person's summary is read again from the API when that happens.
 * Null when the provider ended the session. A refresh that fails for another reason leaves the
 * record as it was, so a brief outage never signs anyone out.
 */
export async function currentRecordForRequest(
	session: NonNullable<RequestSession>,
): Promise<SessionRecord | null> {
	try {
		return await sessionWithFreshTokens(
			session,
			getAuthDependencies(getDependencies()),
		);
	} catch (error) {
		console.error(
			"session refresh failed",
			error instanceof Error ? error.name : "unknown",
		);
		return session.record;
	}
}
