import * as oauth from "oauth4webapi";
import { safeReturnPath } from "#/app/access";
import { toHttpUrl } from "#/features/feed/model";
import { newSecret, serializeSessionCookie } from "#/server/session/cookie";
import type { UserSummary } from "#/server/session/types";
import {
	readAuthTransactionId,
	serializeAuthCookie,
	serializeClearedAuthCookie,
} from "./auth-cookie";
import {
	type AuthDependencies,
	FALLBACK_RETURN_PATH,
	redirect,
	type SignInErrorCode,
	signInFailure,
} from "./deps";
import {
	isNetworkFailure,
	oidcConfig,
	requestOptions,
	SCOPES,
	tokensFrom,
} from "./oidc";

function appOrigin(request: Request, deps: AuthDependencies): string {
	return deps.env.publicOrigin ?? new URL(request.url).origin;
}

/** The address the identity provider sends the browser back to. */
export function callbackUrl(request: Request, deps: AuthDependencies): string {
	return `${appOrigin(request, deps)}/auth/callback`;
}

/** The page to return to from the form field or query value; anything unsafe becomes the home page. */
async function requestedReturnPath(request: Request): Promise<string> {
	let value: unknown = new URL(request.url).searchParams.get("return");
	if (request.method === "POST") {
		try {
			value = (await request.formData()).get("return");
		} catch {
			value = null;
		}
	}
	return safeReturnPath(value) ?? FALLBACK_RETURN_PATH;
}

/**
 * Starts a sign-in: keeps state, nonce and the PKCE verifier on the server under a random
 * transaction id, gives the browser only that id, and sends it to the backend's authorize
 * endpoint. Safe to reach by GET: the only effect is a pending transaction that nobody else can
 * complete, because the cookie that names it exists only in this browser.
 */
export async function startSignIn(
	request: Request,
	deps: AuthDependencies,
): Promise<Response> {
	const config = oidcConfig(deps.env);
	if (!config || !deps.store) return signInFailure("unavailable");

	const returnPath = await requestedReturnPath(request);
	try {
		const server = await deps.authorizationServer();
		const endpoint = server.authorization_endpoint;
		if (!endpoint) return signInFailure("unavailable");

		const codeVerifier = oauth.generateRandomCodeVerifier();
		const state = oauth.generateRandomState();
		const nonce = oauth.generateRandomNonce();
		const transactionId = newSecret();
		await deps.store.putAuthTransaction(transactionId, {
			state,
			nonce,
			codeVerifier,
			returnPath,
		});

		const url = new URL(endpoint);
		url.searchParams.set("client_id", config.client.client_id);
		url.searchParams.set("redirect_uri", callbackUrl(request, deps));
		url.searchParams.set("response_type", "code");
		url.searchParams.set("response_mode", "query");
		url.searchParams.set("scope", SCOPES);
		url.searchParams.set("state", state);
		url.searchParams.set("nonce", nonce);
		url.searchParams.set(
			"code_challenge",
			await oauth.calculatePKCECodeChallenge(codeVerifier),
		);
		url.searchParams.set("code_challenge_method", "S256");
		return redirect(url.href, [serializeAuthCookie(transactionId)]);
	} catch (error) {
		console.error("sign-in start failed", errorName(error));
		return signInFailure("unavailable");
	}
}

function errorName(error: unknown): string {
	return error instanceof Error ? error.name : "unknown";
}

function userFromClaims(claims: oauth.IDToken): UserSummary | null {
	const login =
		typeof claims.preferred_username === "string"
			? claims.preferred_username
			: null;
	if (!login) return null;
	return {
		displayName: typeof claims.name === "string" ? claims.name : login,
		githubLogin: login,
		avatarUrl:
			typeof claims.picture === "string" ? toHttpUrl(claims.picture) : null,
		roles: [],
	};
}

/**
 * Finishes a sign-in at `/auth/callback`: consumes the transaction (a second visit to the same
 * address finds none), checks `state` and `iss`, redeems the code with the PKCE verifier and the
 * client secret, validates the ID token, and creates the session. Every failure goes back to the
 * sign-in page with a code of ours, never text from the provider.
 */
export async function completeSignIn(
	request: Request,
	deps: AuthDependencies,
): Promise<Response> {
	const clearAuth = [serializeClearedAuthCookie()];
	const config = oidcConfig(deps.env);
	if (!config || !deps.store) return signInFailure("unavailable", clearAuth);

	const transactionId = readAuthTransactionId(request.headers.get("Cookie"));
	if (!transactionId) return signInFailure("expired", clearAuth);

	const fail = (code: SignInErrorCode) => signInFailure(code, clearAuth);
	try {
		const transaction = await deps.store.takeAuthTransaction(transactionId);
		if (!transaction) return fail("expired");

		const server = await deps.authorizationServer();
		const options = requestOptions(config.issuer, deps.fetch);

		let parameters: URLSearchParams;
		try {
			parameters = oauth.validateAuthResponse(
				server,
				config.client,
				new URL(request.url),
				transaction.state,
			);
		} catch (error) {
			return fail(
				error instanceof oauth.AuthorizationResponseError &&
					error.error === "access_denied"
					? "access_denied"
					: "invalid",
			);
		}

		const response = await oauth.authorizationCodeGrantRequest(
			server,
			config.client,
			config.clientAuth,
			parameters,
			callbackUrl(request, deps),
			transaction.codeVerifier,
			options,
		);
		const result = await oauth.processAuthorizationCodeResponse(
			server,
			config.client,
			response,
			{ expectedNonce: transaction.nonce, requireIdToken: true },
		);
		const claims = oauth.getValidatedIdTokenClaims(result);
		const now = (deps.now ?? Date.now)();
		const tokens = tokensFrom(result, now);

		const user =
			(await deps.fetchCurrentUser(tokens.accessToken).catch(() => null)) ??
			(claims ? userFromClaims(claims) : null);
		if (!user) return fail("invalid");

		const sessionId = newSecret();
		await deps.store.create(sessionId, { ...tokens, user });
		return redirect(
			safeReturnPath(transaction.returnPath) ?? FALLBACK_RETURN_PATH,
			[serializeSessionCookie(sessionId), ...clearAuth],
		);
	} catch (error) {
		console.error("sign-in callback failed", errorName(error));
		return fail(isNetworkFailure(error) ? "unavailable" : "invalid");
	}
}
