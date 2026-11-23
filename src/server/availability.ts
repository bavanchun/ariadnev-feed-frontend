import {
	type Availability,
	allUnavailable,
	allUnreachable,
	availabilityFromRoot,
} from "#/lib/api/availability";
import { withAccessToken } from "#/lib/api/fetcher";
import { type HalResource, link } from "#/lib/api/hal";
import { isApiUnreachable, problemStatus } from "#/lib/api/problem";
import type { ServerEnv } from "./env";
import type { Memo } from "./memo";

export type AvailabilityDependencies = {
	env: Pick<ServerEnv, "apiBaseUrl" | "oidcIssuer" | "oidcClientId">;
	/** `GET /v1` with the given request options. */
	fetchRoot: (options: RequestInit) => Promise<HalResource>;
	/** Whether the OIDC discovery document at the URL answers with success. */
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

	const discovery = link(root, "openidConfiguration")?.href;
	const configured = Boolean(env.oidcIssuer && env.oidcClientId);
	const discoveryAnswering =
		configured && discovery
			? await dependencies.discoveryMemo.get(() =>
					dependencies.fetchDiscovery(
						new URL(discovery, `${env.apiBaseUrl}/`).href,
					),
				)
			: false;
	return availabilityFromRoot(root, { configured, discoveryAnswering });
}
