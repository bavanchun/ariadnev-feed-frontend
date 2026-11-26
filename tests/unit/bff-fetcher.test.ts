import { describe, expect, it } from "vitest";
import { createApiFetch, withAccessToken } from "#/lib/api/fetcher";
import { ApiProblem, ApiUnreachable } from "#/lib/api/problem";

type Call = { url: string; init: RequestInit };

function fetcher(
	respond: (call: Call) => Response | Promise<Response>,
	options: { baseUrl?: string | null; timeoutMs?: number } = {},
) {
	const calls: Call[] = [];
	const apiFetch = createApiFetch({
		getBaseUrl: () =>
			options.baseUrl === undefined ? "https://api.example" : options.baseUrl,
		timeoutMs: options.timeoutMs,
		fetchImplementation: (async (url: string, init: RequestInit) => {
			const call = { url, init };
			calls.push(call);
			return respond(call);
		}) as unknown as typeof fetch,
	});
	return { apiFetch, calls };
}

const json = (body: unknown, init?: ResponseInit) =>
	new Response(JSON.stringify(body), {
		...init,
		headers: { "Content-Type": "application/json" },
	});

describe("api fetch", () => {
	it("prefixes the base URL and asks for HAL-FORMS", async () => {
		const { apiFetch, calls } = fetcher(() => json({ _links: {} }));
		const result = await apiFetch<{ data: unknown; status: number }>("/v1", {
			method: "GET",
		});
		expect(calls[0]?.url).toBe("https://api.example/v1");
		expect(new Headers(calls[0]?.init.headers).get("Accept")).toBe(
			"application/prs.hal-forms+json",
		);
		expect(result).toMatchObject({ status: 200, data: { _links: {} } });
	});

	it("attaches the access token when given and not otherwise", async () => {
		const { apiFetch, calls } = fetcher(() => json({}));
		await apiFetch("/v1/me", withAccessToken("token-1"));
		await apiFetch("/v1", withAccessToken(null));
		expect(new Headers(calls[0]?.init.headers).get("Authorization")).toBe(
			"Bearer token-1",
		);
		expect(new Headers(calls[1]?.init.headers).has("Authorization")).toBe(
			false,
		);
	});

	it("forwards If-None-Match and returns a 304 instead of throwing", async () => {
		const { apiFetch, calls } = fetcher(
			() => new Response(null, { status: 304 }),
		);
		const result = await apiFetch<{ status: number; data: unknown }>(
			"/v1/feed/items/1",
			{
				headers: { "If-None-Match": '"abc"' },
			},
		);
		expect(new Headers(calls[0]?.init.headers).get("If-None-Match")).toBe(
			'"abc"',
		);
		expect(result).toMatchObject({ status: 304, data: {} });
	});

	it("turns a non-2xx answer into an ApiProblem", async () => {
		const { apiFetch } = fetcher(() =>
			json({ title: "Not Found", status: 404 }, { status: 404 }),
		);
		const error = await apiFetch("/v1/feed/items/9").catch((caught) => caught);
		expect(error).toBeInstanceOf(ApiProblem);
		expect(error).toMatchObject({ status: 404, title: "Not Found" });
	});

	it.each([301, 302, 303, 307, 308])(
		"turns a %i answer into an error",
		async (status) => {
			const { apiFetch } = fetcher(
				() =>
					new Response(null, {
						status,
						headers: { Location: "https://elsewhere.example/v1" },
					}),
			);
			await expect(apiFetch("/v1/me")).rejects.toBeInstanceOf(ApiProblem);
		},
	);

	it("never follows a redirect, so a token cannot leave the API", async () => {
		const { apiFetch, calls } = fetcher(
			() =>
				new Response(null, {
					status: 302,
					headers: { Location: "https://elsewhere.example/v1" },
				}),
		);
		const error = await apiFetch("/v1/me", {
			...withAccessToken("token-1"),
			redirect: "follow",
		}).catch((caught) => caught);
		expect(calls[0]?.init.redirect).toBe("manual");
		expect(calls).toHaveLength(1);
		expect(error).toBeInstanceOf(ApiProblem);
		expect(error).toMatchObject({ status: 302 });
	});

	it("turns a network failure into ApiUnreachable", async () => {
		const { apiFetch } = fetcher(() => {
			throw new TypeError("fetch failed");
		});
		await expect(apiFetch("/v1")).rejects.toBeInstanceOf(ApiUnreachable);
	});

	it("turns a timeout into ApiUnreachable", async () => {
		const { apiFetch } = fetcher(
			({ init }) =>
				new Promise<Response>((_resolve, reject) => {
					init.signal?.addEventListener("abort", () =>
						reject(init.signal?.reason),
					);
				}),
			{ timeoutMs: 20 },
		);
		await expect(apiFetch("/v1")).rejects.toBeInstanceOf(ApiUnreachable);
	});

	it("treats a success body that is not JSON as unreachable", async () => {
		const { apiFetch } = fetcher(() => new Response("<html>", { status: 200 }));
		await expect(apiFetch("/v1")).rejects.toBeInstanceOf(ApiUnreachable);
	});

	it("is unreachable, and calls nothing, when the API is not configured", async () => {
		const { apiFetch, calls } = fetcher(() => json({}), { baseUrl: null });
		await expect(apiFetch("/v1")).rejects.toBeInstanceOf(ApiUnreachable);
		expect(calls).toHaveLength(0);
	});

	it("follows an absolute link only on the API's own origin", async () => {
		const { apiFetch, calls } = fetcher(() => json({}));
		await apiFetch("https://api.example/v1/feed/items?cursor=1");
		expect(calls[0]?.url).toBe("https://api.example/v1/feed/items?cursor=1");
		await expect(
			apiFetch("https://elsewhere.example/v1"),
		).rejects.toBeInstanceOf(ApiUnreachable);
		expect(calls).toHaveLength(1);
	});
});
