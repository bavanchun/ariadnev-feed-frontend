import * as oauth from "oauth4webapi";
import type { RequestSession } from "#/server/request-context";
import type { RedeemRefreshToken, SessionRecord } from "#/server/session/types";
import type { AuthDependencies } from "./deps";
import {
	isInvalidGrant,
	oidcConfig,
	REFRESH_SKEW_MS,
	requestOptions,
	tokensFrom,
} from "./oidc";

/** Builds the callback the session object runs, in this request, to redeem a refresh token. */
export function redeemRefreshToken(
	deps: AuthDependencies,
	idToken: string,
): RedeemRefreshToken {
	return async (refreshToken) => {
		const config = oidcConfig(deps.env);
		if (!config) throw new Error("Sign-in is not configured.");
		const server = await deps.authorizationServer();
		try {
			const response = await oauth.refreshTokenGrantRequest(
				server,
				config.client,
				config.clientAuth,
				refreshToken,
				requestOptions(config.issuer, deps.fetch),
			);
			const result = await oauth.processRefreshTokenResponse(
				server,
				config.client,
				response,
			);
			const tokens = tokensFrom(result, (deps.now ?? Date.now)(), {
				refreshToken,
				idToken,
			});
			// The person as the API describes them now; a failure here never costs the refresh.
			const user = await deps
				.fetchCurrentUser(tokens.accessToken)
				.catch(() => null);
			return user ? { ...tokens, user } : tokens;
		} catch (error) {
			// Only a refusal for good ends the session; any other failure may pass by itself.
			if (isInvalidGrant(error)) return null;
			throw error;
		}
	};
}

/**
 * The session with an access token that is good for the next request. A token near its end is
 * refreshed through the session object, which serialises refreshes so the identity provider
 * sees one redemption per rotation. The refresh is registered with `waitUntil`, so a browser
 * that disconnects cannot leave a rotated refresh token unstored. Null when the session ended:
 * the provider refused the refresh token (`invalid_grant`) or the session is gone.
 * A failure that is not a refusal is rethrown and leaves the session as it was.
 */
export async function sessionWithFreshTokens(
	session: NonNullable<RequestSession>,
	deps: AuthDependencies,
): Promise<SessionRecord | null> {
	const { id, record } = session;
	const now = (deps.now ?? Date.now)();
	if (record.accessTokenExpiresAt - REFRESH_SKEW_MS > now) return record;
	if (!deps.store) return null;

	const refreshing = deps.store.refreshTokens(
		id,
		record.refreshToken,
		redeemRefreshToken(deps, record.idToken),
	);
	deps.waitUntil(refreshing.then(noop, noop));
	return refreshing;
}

function noop(): void {}
