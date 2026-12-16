import { describe, expect, it } from "vitest";
import type { HalResource } from "#/lib/api/hal";
import { parseEnv } from "#/server/env";
import { handleRankingsStream } from "#/server/live/rankings-stream";
import { handleRequest } from "#/server/middleware";

const root: HalResource = {
	_links: { liveUpdates: { href: "/v1/live/rankings" } },
};

type FetchCall = { url: string; init: RequestInit };

function dependencies(
	respond: (call: FetchCall) => Response | Promise<Response>,
	options: {
		apiBaseUrl?: string | null;
		root?: HalResource;
		loadRoot?: () => Promise<HalResource>;
	} = {},
) {
	const calls: FetchCall[] = [];
	return {
		calls,
		apiBaseUrl:
			options.apiBaseUrl === undefined
				? "https://api.example"
				: options.apiBaseUrl,
		loadAnonymousRoot: options.loadRoot ?? (async () => options.root ?? root),
		fetchImplementation: (async (url: string, init: RequestInit) => {
			const call = { url, init };
			calls.push(call);
			return respond(call);
		}) as unknown as typeof fetch,
	};
}

const request = (path = "/api/live/rankings", init?: RequestInit) =>
	new Request(`https://feed.example${path}`, init);

describe("rankings stream BFF route", () => {
	it("streams a 200 response and forwards only the event id, never browser credentials", async () => {
		const deps = dependencies(
			() => new Response("event: rankings-published\n\n"),
		);
		const response = await handleRankingsStream(
			request("/api/live/rankings", {
				headers: {
					Cookie: "session=browser-only",
					Authorization: "Bearer browser-only",
					"X-Other-Header": "ignored",
					"Last-Event-ID": "2026-12-16",
				},
			}),
			deps,
		);

		expect(response?.status).toBe(200);
		expect(response?.headers.get("Content-Type")).toBe("text/event-stream");
		expect(response?.headers.get("Cache-Control")).toBe("no-store");
		expect(response?.headers.get("X-Accel-Buffering")).toBe("no");
		expect(deps.calls[0]?.url).toBe("https://api.example/v1/live/rankings");
		expect(deps.calls[0]?.init.redirect).toBe("manual");
		const forwardedHeaders = new Headers(deps.calls[0]?.init.headers);
		expect([...forwardedHeaders.entries()].sort()).toEqual(
			[
				["accept", "text/event-stream"],
				["last-event-id", "2026-12-16"],
			].sort(),
		);
		expect(forwardedHeaders.has("Cookie")).toBe(false);
		expect(forwardedHeaders.has("Authorization")).toBe(false);
	});

	it("turns a valid lastEventId query parameter into the upstream header", async () => {
		const deps = dependencies(() => new Response(null));
		await handleRankingsStream(
			request("/api/live/rankings?lastEventId=2024-02-29"),
			deps,
		);
		expect(new Headers(deps.calls[0]?.init.headers).get("Last-Event-ID")).toBe(
			"2024-02-29",
		);
	});

	it.each(["not-a-date", "2026-02-30", "20261216", ""])(
		"drops an invalid lastEventId query value: %s",
		async (lastEventId) => {
			const deps = dependencies(() => new Response(null));
			await handleRankingsStream(
				request(`/api/live/rankings?lastEventId=${lastEventId}`),
				deps,
			);
			expect(
				new Headers(deps.calls[0]?.init.headers).has("Last-Event-ID"),
			).toBe(false);
		},
	);

	it("returns 405 with Allow GET for other methods", async () => {
		const response = await handleRankingsStream(
			request("/api/live/rankings", { method: "POST" }),
			dependencies(() => new Response(null)),
		);
		expect(response?.status).toBe(405);
		expect(response?.headers.get("Allow")).toBe("GET");
		expect(response?.headers.get("Cache-Control")).toBe("no-store");
	});

	it.each([429, 503])(
		"returns a retry notice for upstream %i with Retry-After",
		async (status) => {
			const deps = dependencies(
				() =>
					new Response("private upstream details", {
						status,
						headers: { "Retry-After": "30" },
					}),
			);
			const response = await handleRankingsStream(request(), deps);
			expect(response?.status).toBe(200);
			expect(response?.headers.get("Content-Type")).toBe("text/event-stream");
			expect(response?.headers.get("Cache-Control")).toBe("no-store");
			expect(await response?.text()).toBe(
				'event: unavailable\ndata: {"retryAfter":30}\n\n',
			);
		},
	);

	it.each([
		undefined,
		"",
		"Wed, 21 Oct 2015 07:28:00 GMT",
		"1.5",
		"-1",
		"9007199254740992",
	])(
		"omits an invalid Retry-After value (%s) from the unavailable event",
		async (retryAfter) => {
			const response = await handleRankingsStream(
				request(),
				dependencies(
					() =>
						new Response("private upstream details", {
							status: 503,
							headers:
								retryAfter === undefined ? {} : { "Retry-After": retryAfter },
						}),
				),
			);
			expect(response?.status).toBe(200);
			expect(response?.headers.get("Content-Type")).toBe("text/event-stream");
			expect(await response?.text()).toBe("event: unavailable\ndata: {}\n\n");
		},
	);

	it("returns a bodyless 502 for other upstream failures and network errors", async () => {
		for (const respond of [
			() => new Response("private upstream details", { status: 404 }),
			() => {
				throw new TypeError("network failure");
			},
		]) {
			const response = await handleRankingsStream(
				request(),
				dependencies(respond),
			);
			expect(response?.status).toBe(502);
			expect(response?.headers.get("Cache-Control")).toBe("no-store");
			expect(await response?.text()).toBe("");
		}
	});

	it("does not fetch an absolute live link outside the API origin", async () => {
		const deps = dependencies(() => new Response(null), {
			root: {
				_links: {
					liveUpdates: { href: "https://other.example/live" },
				},
			},
		});
		const response = await handleRankingsStream(request(), deps);
		expect(response?.status).toBe(502);
		expect(deps.calls).toHaveLength(0);
	});

	it("answers 404 without the API or the liveUpdates relation", async () => {
		const noApi = dependencies(() => new Response(null), {
			apiBaseUrl: null,
			loadRoot: async () => {
				throw new Error("must not load the root");
			},
		});
		const noRelation = dependencies(() => new Response(null), { root: {} });

		for (const deps of [noApi, noRelation]) {
			const response = await handleRankingsStream(request(), deps);
			expect(response?.status).toBe(404);
			expect(response?.headers.get("Cache-Control")).toBe("no-store");
			expect(deps.calls).toHaveLength(0);
		}
	});

	it("passes the browser abort signal to the upstream fetch", async () => {
		const abortController = new AbortController();
		let upstreamAborted = false;
		const deps = dependencies(
			({ init }) =>
				new Promise<Response>((_resolve, reject) => {
					if (init.signal?.aborted) {
						upstreamAborted = true;
						reject(init.signal.reason);
						return;
					}
					init.signal?.addEventListener("abort", () => {
						upstreamAborted = true;
						reject(init.signal?.reason);
					});
				}),
		);
		const incoming = request("/api/live/rankings", {
			signal: abortController.signal,
		});
		const pending = handleRankingsStream(incoming, deps);
		abortController.abort();
		const response = await pending;
		expect(deps.calls[0]?.init.signal).toBe(incoming.signal);
		expect(upstreamAborted).toBe(true);
		expect(response?.status).toBe(502);
	});

	it("aborts the active upstream stream when the browser request ends", async () => {
		const abortController = new AbortController();
		const upstream = { signal: null as AbortSignal | null };
		const deps = dependencies(({ init }) => {
			upstream.signal = init.signal as AbortSignal;
			return new Response(
				new ReadableStream<Uint8Array>({
					start(controller) {
						controller.enqueue(
							new TextEncoder().encode("event: rankings-published\n\n"),
						);
					},
				}),
			);
		});
		const incoming = request("/api/live/rankings", {
			signal: abortController.signal,
		});
		const response = await handleRankingsStream(incoming, deps);
		const reader = response?.body?.getReader();
		expect((await reader?.read())?.done).toBe(false);
		abortController.abort();
		expect(upstream.signal).toBe(incoming.signal);
		expect(upstream.signal?.aborted).toBe(true);
		await reader?.cancel();
	});

	it("lets the first upstream event through handleRequest before the stream ends", async () => {
		const encoder = new TextEncoder();
		let finish: (() => void) | undefined;
		const body = new ReadableStream<Uint8Array>({
			start(controller) {
				controller.enqueue(
					encoder.encode("event: rankings-published\ndata: {}\n\n"),
				);
				finish = () => controller.close();
			},
		});
		const deps = dependencies(() => new Response(body));
		const incoming = request();
		const response = await handleRequest(
			incoming,
			{ env: parseEnv({}), store: null },
			() => handleRankingsStream(incoming, deps) as Promise<Response>,
		);
		const reader = response.body?.getReader();
		expect(reader).toBeDefined();
		const first = await reader?.read();
		expect(first?.done).toBe(false);
		expect(new TextDecoder().decode(first?.value)).toContain(
			"event: rankings-published",
		);
		finish?.();
		expect((await reader?.read())?.done).toBe(true);
	});
});
