import {
	type Availability,
	allUnavailable,
	allUnreachable,
	availabilityFromRoot,
} from "#/lib/api/availability";
import { DEFAULT_TIMEOUT_MS, withAccessToken } from "#/lib/api/fetcher";
import { type HalResource, link } from "#/lib/api/hal";
import { isApiUnreachable, problemStatus } from "#/lib/api/problem";
import type { ServerEnv } from "./env";
import type { Memo } from "./memo";

export type AvailabilityDependencies = {
	env: Pick<ServerEnv, "apiBaseUrl" | "oidcIssuer" | "oidcClientId">;
	/** `GET /v1` with the given request options. */
	fetchRoot: (options: RequestInit) => Promise<HalResource>;
	/** Resolves true when the OIDC discovery document at the URL answers with success; rejects when it does not. */
	fetchDiscovery: (url: string) => Promise<boolean>;
	rootMemo: Memo<HalResource>;
	discoveryMemo: Memo<boolean>;
};

/**
 * The root document. The anonymous document is the same for everyone, so it is memoised;
 * a request that carries a token is the signed-in person's own and never touches the memo.
 */
export function readRoot(
	dependencies: Pick<AvailabilityDependencies, "fetchRoot" | "rootMemo">,
	accessToken?: string | null,
): Promise<HalResource> {
	if (accessToken) return dependencies.fetchRoot(withAccessToken(accessToken));
	return dependencies.rootMemo.get(() => dependencies.fetchRoot({}));
}

/**
 * The discovery document's address from the root document, or null when there is none or it
 * points away from the issuer's origin: the server fetches this URL, so the API's word alone
 * does not send it elsewhere.
 */
function discoveryUrl(
	root: HalResource,
	env: Pick<ServerEnv, "apiBaseUrl" | "oidcIssuer">,
): string | null {
	const href = link(root, "openidConfiguration")?.href;
	if (!href || !env.apiBaseUrl || !env.oidcIssuer) return null;
	try {
		const url = new URL(href, `${env.apiBaseUrl}/`);
		return url.origin === new URL(env.oidcIssuer).origin ? url.href : null;
	} catch {
		return null;
	}
}

/**
 * Whether the discovery document answers. It throws when it does not, so the memo remembers the
 * failure for its short failure window instead of hiding sign-in for the full 60 seconds.
 * A redirect is a failure: the document is read where the API said it is, and nowhere else.
 */
export async function discoveryAnswers(
	url: string,
	fetchImplementation: typeof fetch = fetch,
): Promise<true> {
	const response = await fetchImplementation(url, {
		headers: { Accept: "application/json" },
		redirect: "manual",
		signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
	});
	await response.body?.cancel();
	if (!response.ok) throw new Error(`Discovery answered ${response.status}.`);
	return true;
}

/** Whether discovery answers; a failure counts as "not answering" and is remembered briefly by the memo. */
async function discoveryIsAnswering(
	{ discoveryMemo, fetchDiscovery }: AvailabilityDependencies,
	url: string,
): Promise<boolean> {
	try {
		return await discoveryMemo.get(() => fetchDiscovery(url));
	} catch {
		return false;
	}
}

/** Which features the API offers, from its root document and the sign-in configuration. */
export async function loadAvailability(
	dependencies: AvailabilityDependencies,
): Promise<Availability> {
	const { env } = dependencies;
	if (!env.apiBaseUrl) return allUnavailable();

	let root: HalResource;
	try {
		root = await readRoot(dependencies);
	} catch (error) {
		const status = problemStatus(error);
		return isApiUnreachable(error) || (status !== null && status >= 500)
			? allUnreachable()
			: allUnavailable();
	}

	const discovery = discoveryUrl(root, env);
	const configured = Boolean(env.oidcIssuer && env.oidcClientId);
	const discoveryAnswering =
		configured && discovery
			? await discoveryIsAnswering(dependencies, discovery)
			: false;
	return availabilityFromRoot(root, { configured, discoveryAnswering });
}
