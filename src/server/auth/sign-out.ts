import * as oauth from "oauth4webapi";
import type { RequestSession } from "#/server/request-context";
import { serializeClearedSessionCookie } from "#/server/session/cookie";
import { type AuthDependencies, redirect } from "./deps";
import { oidcConfig, requestOptions } from "./oidc";

function errorName(error: unknown): string {
	return error instanceof Error ? error.name : "unknown";
}

/** Revokes the refresh token at the backend. A failure is logged by name and otherwise ignored. */
async function revokeRefreshToken(
	deps: AuthDependencies,
	server: oauth.AuthorizationServer,
	refreshToken: string,
): Promise<void> {
	const config = oidcConfig(deps.env);
	if (!config || !server.revocation_endpoint) return;
	try {
		const response = await oauth.revocationRequest(
			server,
			config.client,
			config.clientAuth,
			refreshToken,
			{
				...requestOptions(config.issuer, deps.fetch),
				additionalParameters: { token_type_hint: "refresh_token" },
			},
		);
		await oauth.processRevocationResponse(response);
	} catch (error) {
		console.error("refresh token revocation failed", errorName(error));
	}
}

/**
 * Ends the session. The session object is destroyed and the cookie cleared whether or not the
 * backend revoked the refresh token: the access token the backend already issued stays valid for
 * at most its 15-minute life, which is accepted. The browser is then sent to the backend's end
 * session endpoint with the newest ID token as the hint, and back to this origin's `/`.
 */
export async function signOut(
	request: Request,
	session: RequestSession,
	deps: AuthDependencies,
): Promise<Response> {
	const clearCookie = serializeClearedSessionCookie();
	if (!session) return redirect("/", [clearCookie], 303);

	let location = "/";
	try {
		const config = oidcConfig(deps.env);
		let server: oauth.AuthorizationServer | null = null;
		try {
			server = await deps.authorizationServer();
		} catch {
			server = null;
		}
		if (server)
			await revokeRefreshToken(deps, server, session.record.refreshToken);
		if (server?.end_session_endpoint && config) {
			const url = new URL(server.end_session_endpoint);
			url.searchParams.set("id_token_hint", session.record.idToken);
			url.searchParams.set("client_id", config.client.client_id);
			url.searchParams.set(
				"post_logout_redirect_uri",
				`${deps.env.publicOrigin ?? new URL(request.url).origin}/`,
			);
			location = url.href;
		}
	} catch (error) {
		// Signing out never fails for the visitor: the session is destroyed below whatever happened.
		console.error("sign-out redirect failed", errorName(error));
	}
	try {
		await deps.store?.destroy(session.id);
	} catch (error) {
		console.error("session destroy failed", errorName(error));
	}
	return redirect(location, [clearCookie], 303);
}
