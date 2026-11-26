import * as oauth from "oauth4webapi";
import { DEFAULT_TIMEOUT_MS } from "#/lib/api/fetcher";
import type { ServerEnv } from "#/server/env";
import type { SessionTokens } from "#/server/session/types";

export const SCOPES = "openid profile offline_access api";
/** An access token this close to its end is refreshed before it is used. */
export const REFRESH_SKEW_MS = 30_000;
const FALLBACK_LIFETIME_SECONDS = 900;

export type OidcConfig = {
	issuer: string;
	client: oauth.Client;
	clientAuth: oauth.ClientAuth;
};

/** The configured client, or null while the issuer, client id or secret is missing. */
export function oidcConfig(
	env: Pick<ServerEnv, "oidcIssuer" | "oidcClientId" | "oidcClientSecret">,
): OidcConfig | null {
	if (!env.oidcIssuer || !env.oidcClientId || !env.oidcClientSecret)
		return null;
	return {
		issuer: env.oidcIssuer,
		client: { client_id: env.oidcClientId },
		clientAuth: oauth.ClientSecretBasic(env.oidcClientSecret),
	};
}

/** Options every request to the identity provider carries. */
export function requestOptions(
	issuer: string,
	fetchImplementation: typeof fetch,
) {
	return {
		[oauth.customFetch]: fetchImplementation,
		// Only a local issuer is plain http; the library refuses http for any other.
		[oauth.allowInsecureRequests]: issuer.startsWith("http:"),
		signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
	};
}

/**
 * Reads the discovery document. The `issuer` inside it must equal the configured issuer
 * exactly, trailing slash included, which the library checks.
 */
export async function discover(
	issuer: string,
	fetchImplementation: typeof fetch,
): Promise<oauth.AuthorizationServer> {
	const url = new URL(issuer);
	const response = await oauth.discoveryRequest(url, {
		algorithm: "oidc",
		...requestOptions(issuer, fetchImplementation),
	});
	return oauth.processDiscoveryResponse(url, response);
}

/** The rotated tokens in the form the session keeps; a missing member keeps the previous one. */
export function tokensFrom(
	result: oauth.TokenEndpointResponse,
	now: number,
	previous?: Pick<SessionTokens, "refreshToken" | "idToken">,
): SessionTokens {
	const refreshToken = result.refresh_token ?? previous?.refreshToken;
	const idToken = result.id_token ?? previous?.idToken;
	if (!refreshToken || !idToken)
		throw new Error("The token response lacks a refresh or ID token.");
	return {
		accessToken: result.access_token,
		accessTokenExpiresAt:
			now + (result.expires_in ?? FALLBACK_LIFETIME_SECONDS) * 1000,
		refreshToken,
		idToken,
	};
}

/** True when the token endpoint refused the grant for good (the session cannot continue). */
export function isInvalidGrant(error: unknown): boolean {
	return (
		error instanceof oauth.ResponseBodyError && error.error === "invalid_grant"
	);
}

/** True for a failure to reach the provider at all, as opposed to an answer that refuses. */
export function isNetworkFailure(error: unknown): boolean {
	return (
		error instanceof TypeError ||
		(error instanceof DOMException &&
			(error.name === "AbortError" || error.name === "TimeoutError"))
	);
}
