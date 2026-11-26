import { ApiUnreachable, parseProblem } from "./problem";

export const HAL_FORMS = "application/prs.hal-forms+json";
export const DEFAULT_TIMEOUT_MS = 8_000;

type FetcherOptions = {
	/** The API base URL without a trailing slash, or null when the API is not configured. */
	getBaseUrl: () => string | null;
	fetchImplementation?: typeof fetch;
	timeoutMs?: number;
};

/** Request options that carry the session's access token; an absent token adds nothing. */
export function withAccessToken(
	accessToken: string | null | undefined,
): RequestInit {
	return accessToken
		? { headers: { Authorization: `Bearer ${accessToken}` } }
		: {};
}

function resolve(base: string, url: string): string {
	if (url.startsWith("/")) return `${base}${url}`;
	// An absolute link from the API is followed only when it stays on the API's own origin.
	if (new URL(url).origin !== new URL(base).origin) {
		throw new ApiUnreachable({
			cause: new Error("The link points outside the API."),
		});
	}
	return url;
}

/**
 * The function Orval calls for every request (its `mutator`). It prefixes the API base URL,
 * asks for HAL-FORMS, keeps any `Authorization` and `If-None-Match` header the caller set,
 * applies a timeout, never follows a redirect, and turns every failure into `ApiProblem` or `ApiUnreachable`.
 * A 304 is returned, not thrown, so a caller can reuse its cached copy.
 */
export function createApiFetch({
	getBaseUrl,
	fetchImplementation = fetch,
	timeoutMs = DEFAULT_TIMEOUT_MS,
}: FetcherOptions) {
	return async function apiFetch<T>(
		url: string,
		options: RequestInit = {},
	): Promise<T> {
		const base = getBaseUrl();
		if (!base) throw new ApiUnreachable();

		const headers = new Headers(options.headers);
		if (!headers.has("Accept")) headers.set("Accept", HAL_FORMS);
		const timeout = AbortSignal.timeout(timeoutMs);
		const signal = options.signal
			? AbortSignal.any([options.signal, timeout])
			: timeout;

		let response: Response;
		let body: string;
		try {
			response = await fetchImplementation(resolve(base, url), {
				...options,
				headers,
				// A redirect is an answer to report, never a hop to follow: the bearer token must not
				// travel to wherever the API's response points.
				redirect: "manual",
				signal,
			});
			body = [204, 205, 304].includes(response.status)
				? ""
				: await response.text();
		} catch (error) {
			throw error instanceof ApiUnreachable
				? error
				: new ApiUnreachable({ cause: error });
		}

		if (!response.ok && response.status !== 304)
			throw parseProblem(response.status, body);

		let data: unknown = {};
		if (body) {
			try {
				data = JSON.parse(body);
			} catch (error) {
				throw new ApiUnreachable({ cause: error });
			}
		}
		return { data, status: response.status, headers: response.headers } as T;
	};
}
