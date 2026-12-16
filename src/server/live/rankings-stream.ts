import "@tanstack/react-start/server-only";
import type { HalResource } from "#/lib/api/hal";
import { link } from "#/lib/api/hal";

const STREAM_PATH = "/api/live/rankings";

export type RankingsStreamDependencies = {
	apiBaseUrl: string | null;
	loadAnonymousRoot: () => Promise<HalResource>;
	fetchImplementation?: typeof fetch;
};

function noStoreResponse(status: number, headers?: HeadersInit): Response {
	const responseHeaders = new Headers(headers);
	responseHeaders.set("Cache-Control", "no-store");
	return new Response(null, { status, headers: responseHeaders });
}

function validEventId(value: string | null): string | null {
	if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
	const date = new Date(`${value}T00:00:00.000Z`);
	return Number.isNaN(date.valueOf()) ||
		date.toISOString().slice(0, 10) !== value
		? null
		: value;
}

/** Resolves the link the API published without allowing it to redirect this server elsewhere. */
function resolveApiLink(base: string, href: string): string {
	if (href.startsWith("/")) return `${base}${href}`;
	const url = new URL(href);
	if (url.origin !== new URL(base).origin)
		throw new TypeError("The live updates link leaves the API origin.");
	return url.href;
}

async function cancelBody(response: Response): Promise<void> {
	try {
		await response.body?.cancel();
	} catch {
		// A rejected response has no consumer; cancellation errors do not change its status.
	}
}

function retryAfterSeconds(value: string | null): number | null {
	if (!value || !/^\d+$/.test(value)) return null;
	const seconds = Number(value);
	return Number.isSafeInteger(seconds) ? seconds : null;
}

/** The anonymous BFF endpoint for the ranking publication event stream. */
export async function handleRankingsStream(
	request: Request,
	dependencies: RankingsStreamDependencies,
): Promise<Response | null> {
	if (new URL(request.url).pathname !== STREAM_PATH) return null;
	if (request.method.toUpperCase() !== "GET")
		return noStoreResponse(405, { Allow: "GET" });
	if (!dependencies.apiBaseUrl) return noStoreResponse(404);

	let root: HalResource;
	try {
		root = await dependencies.loadAnonymousRoot();
	} catch {
		return noStoreResponse(502);
	}

	const href = link(root, "liveUpdates")?.href;
	if (!href) return noStoreResponse(404);

	let url: string;
	try {
		url = resolveApiLink(dependencies.apiBaseUrl, href);
	} catch {
		return noStoreResponse(502);
	}

	const incomingUrl = new URL(request.url);
	const lastEventId = incomingUrl.searchParams.has("lastEventId")
		? validEventId(incomingUrl.searchParams.get("lastEventId"))
		: validEventId(request.headers.get("Last-Event-ID"));
	const headers = new Headers({ Accept: "text/event-stream" });
	if (lastEventId) headers.set("Last-Event-ID", lastEventId);

	let upstream: Response;
	try {
		upstream = await (dependencies.fetchImplementation ?? fetch)(url, {
			method: "GET",
			headers,
			redirect: "manual",
			signal: request.signal,
		});
	} catch {
		return noStoreResponse(502);
	}

	if (upstream.status === 200) {
		return new Response(upstream.body, {
			status: 200,
			headers: {
				"Content-Type": "text/event-stream",
				"Cache-Control": "no-store",
				"X-Accel-Buffering": "no",
			},
		});
	}

	if (upstream.status === 429 || upstream.status === 503) {
		const retryAfter = retryAfterSeconds(upstream.headers.get("Retry-After"));
		await cancelBody(upstream);
		const data = retryAfter === null ? {} : { retryAfter };
		return new Response(
			`event: unavailable\ndata: ${JSON.stringify(data)}\n\n`,
			{
				status: 200,
				headers: {
					"Content-Type": "text/event-stream",
					"Cache-Control": "no-store",
					"X-Accel-Buffering": "no",
				},
			},
		);
	}

	await cancelBody(upstream);
	return noStoreResponse(502);
}
