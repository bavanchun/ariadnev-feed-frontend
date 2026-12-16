import { ApiProblem, ApiUnreachable } from "#/lib/api/problem";
import type { PublicCache } from "./public-cache";

/** One answer of the API as the generated client's request function returns it. */
export type ApiResponse = { data: unknown; status: number; headers: Headers };

/** One GET to the API (path and query), with the given headers; never sends a token. */
export type PublicRequest = (
	url: string,
	init: RequestInit,
) => Promise<ApiResponse>;

/**
 * Reads a public resource: revalidates a cached copy with its ETag and reuses it on a 304, and
 * keeps a fresh answer with its ETag. `toView` maps the body to the view; a body that does not
 * fit the contract is the API's fault, not the visitor's, so it surfaces as `ApiUnreachable`.
 */
export async function readPublic<T>(
	url: string,
	deps: { request: PublicRequest; cache: PublicCache<unknown> },
	toView: (data: unknown) => T,
): Promise<T> {
	const cached = deps.cache.get(url);
	const response = await deps.request(
		url,
		cached
			? { method: "GET", headers: { "If-None-Match": cached.etag } }
			: { method: "GET" },
	);
	if (response.status === 304) {
		if (cached) return cached.view as T;
		throw new ApiUnreachable();
	}
	let view: T;
	try {
		view = toView(response.data);
	} catch (error) {
		if (error instanceof ApiProblem) throw error;
		throw new ApiUnreachable({ cause: error });
	}
	const etag = response.headers.get("ETag");
	if (etag && response.status === 200) deps.cache.set(url, etag, view);
	return view;
}
