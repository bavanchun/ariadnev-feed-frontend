import { describe, expect, it, vi } from "vitest";
import {
	type FeedServiceDependencies,
	loadFeedItem,
	loadFeedPage,
	resolveContinuation,
} from "#/features/feed/feed-service";
import type { ListFeedItemsParams } from "#/lib/api/generated/model";
import { ApiProblem, ApiUnreachable, problemStatus } from "#/lib/api/problem";
import { createPublicCache } from "#/server/public-cache";

const ID_1 = "0192f6a0-0000-7000-8000-000000000001";
const ID_2 = "0192f6a0-0000-7000-8000-000000000002";
const API = "http://localhost:18081";
const link = (href: string) => ({ href });

// Same shape as the generated client's builders, which need the server runtime to load.
const urls = {
	list: ({ cursor, limit }: ListFeedItemsParams) => {
		const query = new URLSearchParams();
		if (cursor !== undefined) query.append("cursor", cursor);
		if (limit !== undefined) query.append("limit", String(limit));
		return `/v1/feed/items?${query}`;
	},
	item: (id: string) => `/v1/feed/items/${id}`,
};

function itemDto(id: string, overrides: Record<string, unknown> = {}) {
	return {
		id,
		title: `Story ${id.slice(-1)}`,
		excerpt: "An excerpt",
		language: "en",
		publishedAt: "2026-11-23T08:00:00+00:00",
		listedAt: "2026-11-23T08:30:00+00:00",
		_links: {
			self: link(`/v1/feed/items/${id}`),
			original: link("https://blog.example/post"),
			collection: link("/v1/feed/items"),
		},
		_embedded: {
			source: {
				id: "0192f6a0-0000-7000-8000-0000000000aa",
				name: "A Blog",
				siteUrl: "https://blog.example/",
				_links: { site: link("https://blog.example/") },
			},
		},
		...overrides,
	};
}

const pageDto = (items: unknown[], next?: string) => ({
	pageSize: 20,
	_links: {
		self: link("/v1/feed/items?limit=20"),
		...(next ? { next: link(next) } : {}),
	},
	_embedded: { items },
});

type Reply = { data?: unknown; status?: number; etag?: string } | Error;

function setup(replies: Reply[] = []) {
	const calls: Array<{ url: string; init: RequestInit }> = [];
	const queue = [...replies];
	const request = vi.fn(async (url: string, init: RequestInit) => {
		calls.push({ url, init });
		const reply = queue.shift() ?? { data: pageDto([]) };
		if (reply instanceof Error) throw reply;
		return {
			data: reply.data ?? {},
			status: reply.status ?? 200,
			headers: new Headers(reply.etag ? { ETag: reply.etag } : {}),
		};
	});
	const deps: FeedServiceDependencies = {
		request,
		loadRoot: async () => ({
			_links: {
				feedItems: { href: "/v1/feed/items{?cursor,limit}", templated: true },
			},
		}),
		urls,
		apiBaseUrl: API,
		cache: createPublicCache(),
	};
	return { deps, calls, request };
}

describe("feed page", () => {
	it("maps a page of items to view models and makes the next link relative", async () => {
		const { deps, calls } = setup([
			{
				data: pageDto(
					[itemDto(ID_1), itemDto(ID_2)],
					`${API}/v1/feed/items?cursor=abc&limit=20`,
				),
			},
		]);
		const page = await loadFeedPage({}, deps);
		expect(calls[0]?.url).toBe("/v1/feed/items?limit=20");
		expect(page.items.map((item) => item.id)).toEqual([ID_1, ID_2]);
		expect(page.items[0]).toMatchObject({
			title: "Story 1",
			originalUrl: "https://blog.example/post",
			source: { name: "A Blog", siteUrl: "https://blog.example/" },
			language: "en",
			excerpt: "An excerpt",
		});
		expect(page.nextCursor).toBe("/v1/feed/items?cursor=abc&limit=20");
		expect(page.prevCursor).toBeNull();
	});

	it("has no next cursor on the last page, and none when the link leaves the API's origin", async () => {
		const last = await loadFeedPage(
			{},
			setup([{ data: pageDto([itemDto(ID_1)]) }]).deps,
		);
		expect(last.nextCursor).toBeNull();
		const foreign = await loadFeedPage(
			{},
			setup([
				{
					data: pageDto(
						[itemDto(ID_1)],
						"https://evil.example/v1/feed/items?cursor=x",
					),
				},
			]).deps,
		);
		expect(foreign.nextCursor).toBeNull();
	});

	it("fills a missing publication time with the listing time and a missing excerpt with nothing", async () => {
		const { deps } = setup([
			{ data: pageDto([itemDto(ID_1, { publishedAt: null, excerpt: null })]) },
		]);
		const [item] = (await loadFeedPage({}, deps)).items;
		expect(item?.publishedAt).toBe("2026-11-23T08:30:00+00:00");
		expect(item?.excerpt).toBe("");
	});

	it("keeps originalUrl and siteUrl only when they are http or https", async () => {
		const unsafe = itemDto(ID_2, {
			_links: {
				self: link("/x"),
				original: link("javascript:alert(1)"),
				collection: link("/v1/feed/items"),
			},
		});
		const oddSite = itemDto(ID_1, {
			_embedded: {
				source: {
					id: "0192f6a0-0000-7000-8000-0000000000aa",
					name: "Odd",
					siteUrl: "data:text/html,x",
					_links: { site: link("data:text/html,x") },
				},
			},
		});
		const { items } = await loadFeedPage(
			{},
			setup([{ data: pageDto([unsafe, oddSite]) }]).deps,
		);
		// The story with no openable address is left out; the other loses only its source link.
		expect(items.map((item) => item.id)).toEqual([ID_1]);
		expect(items[0]?.source.siteUrl).toBeNull();
	});

	it("reports an answer that does not fit the contract as an unreachable API", async () => {
		const { deps } = setup([{ data: { nonsense: true } }]);
		await expect(loadFeedPage({}, deps)).rejects.toBeInstanceOf(ApiUnreachable);
	});

	it("passes the API's Problem Details through", async () => {
		const { deps } = setup([
			new ApiProblem({ status: 429, title: "Too Many Requests" }),
		]);
		await expect(loadFeedPage({}, deps)).rejects.toMatchObject({ status: 429 });
	});

	it("rejects a page size outside 1 to 50 without asking the API", async () => {
		const { deps, request } = setup();
		await expect(loadFeedPage({ limit: 51 }, deps)).rejects.toMatchObject({
			status: 400,
		});
		expect(request).not.toHaveBeenCalled();
	});

	it("follows the API's next link, and asks for five items when the caller wants five", async () => {
		const { deps, calls } = setup([
			{ data: pageDto([]) },
			{ data: pageDto([]) },
		]);
		await loadFeedPage({ limit: 5 }, deps);
		await loadFeedPage({ cursor: "/v1/feed/items?cursor=abc&limit=20" }, deps);
		expect(calls.map((call) => call.url)).toEqual([
			"/v1/feed/items?limit=5",
			"/v1/feed/items?cursor=abc&limit=20",
		]);
	});
});

describe("continuation value", () => {
	it.each([
		["an absolute URL", "https://evil.example/v1/feed/items?cursor=a"],
		["the API's own absolute URL", `${API}/v1/feed/items?cursor=a`],
		["a protocol-relative URL", "//evil.example/v1/feed/items?cursor=a"],
		["another path", "/v1/me?cursor=a"],
		["a path below the collection", "/v1/feed/items/extra?cursor=a"],
		["an extra query key", "/v1/feed/items?cursor=a&token=x"],
		["a repeated key", "/v1/feed/items?cursor=a&cursor=b"],
		["a fragment", "/v1/feed/items?cursor=a#x"],
		["a backslash", "/v1\\feed/items?cursor=a"],
		["a space", "/v1/feed/items?cursor=a b"],
		["a limit above 50", "/v1/feed/items?cursor=a&limit=500"],
		["a limit that is not a number", "/v1/feed/items?cursor=a&limit=abc"],
		["a relative path without a slash", "v1/feed/items?cursor=a"],
	])(
		"answers 400 to %s and makes no upstream request",
		async (_name, cursor) => {
			const { deps, request } = setup();
			const outcome = await loadFeedPage({ cursor }, deps).catch(
				(error) => error,
			);
			expect(problemStatus(outcome)).toBe(400);
			expect(request).not.toHaveBeenCalled();
		},
	);

	it("requests a path it builds itself, never the browser's text", () => {
		expect(
			resolveContinuation(
				"/v1/feed/items?cursor=a%20b&limit=7",
				"/v1/feed/items",
				urls.list,
			),
		).toBe("/v1/feed/items?cursor=a+b&limit=7");
		expect(
			resolveContinuation(
				"/v1/feed/./items?cursor=a",
				"/v1/feed/items",
				urls.list,
			),
		).toBe("/v1/feed/items?cursor=a&limit=20");
	});
});

describe("feed item", () => {
	it("maps one story", async () => {
		const { deps, calls } = setup([{ data: itemDto(ID_1) }]);
		const item = await loadFeedItem(ID_1, deps);
		expect(calls[0]?.url).toBe(`/v1/feed/items/${ID_1}`);
		expect(item).toMatchObject({ id: ID_1, title: "Story 1" });
	});

	it("answers 404 for an id that is not a UUID, without asking the API", async () => {
		const { deps, request } = setup();
		for (const id of ["../me", "abc", `${ID_1}/../../me`, "%2e%2e"]) {
			const outcome = await loadFeedItem(id, deps).catch((error) => error);
			expect(problemStatus(outcome)).toBe(404);
		}
		expect(request).not.toHaveBeenCalled();
	});

	it("passes the API's 404 through, and answers 404 for a story with no openable address", async () => {
		await expect(
			loadFeedItem(ID_1, setup([new ApiProblem({ status: 404 })]).deps),
		).rejects.toMatchObject({ status: 404 });
		const unsafe = itemDto(ID_1, {
			_links: {
				self: link("/x"),
				original: link("data:text/html,x"),
				collection: link("/v1/feed/items"),
			},
		});
		await expect(
			loadFeedItem(ID_1, setup([{ data: unsafe }]).deps),
		).rejects.toMatchObject({ status: 404 });
	});
});

describe("ETag reuse", () => {
	it("revalidates a kept answer with If-None-Match and reuses it on 304", async () => {
		const { deps, calls } = setup([
			{ data: itemDto(ID_1), etag: '"v1"' },
			{ status: 304 },
		]);
		const first = await loadFeedItem(ID_1, deps);
		const second = await loadFeedItem(ID_1, deps);
		expect(second).toEqual(first);
		expect(new Headers(calls[0]?.init.headers).has("If-None-Match")).toBe(
			false,
		);
		expect(new Headers(calls[1]?.init.headers).get("If-None-Match")).toBe(
			'"v1"',
		);
	});

	it("replaces a kept answer when the API sends a new one", async () => {
		const { deps } = setup([
			{ data: itemDto(ID_1), etag: '"v1"' },
			{ data: itemDto(ID_1, { title: "Changed" }), etag: '"v2"' },
		]);
		await loadFeedItem(ID_1, deps);
		expect((await loadFeedItem(ID_1, deps)).title).toBe("Changed");
		expect(deps.cache.get(`/v1/feed/items/${ID_1}`)?.etag).toBe('"v2"');
	});

	it("keeps nothing for an answer without an ETag, and never sends a token", async () => {
		const { deps, calls } = setup([
			{ data: itemDto(ID_1) },
			{ data: itemDto(ID_1) },
		]);
		await loadFeedItem(ID_1, deps);
		await loadFeedItem(ID_1, deps);
		expect(deps.cache.size).toBe(0);
		for (const call of calls)
			expect(new Headers(call.init.headers).has("Authorization")).toBe(false);
	});

	it("treats a 304 nobody asked for as an unreachable API", async () => {
		const { deps } = setup([{ status: 304 }]);
		await expect(loadFeedItem(ID_1, deps)).rejects.toBeInstanceOf(
			ApiUnreachable,
		);
	});
});

describe("public cache", () => {
	it("holds at most 200 entries and drops the least recently used first", () => {
		const cache = createPublicCache<number>();
		for (let index = 0; index < 200; index += 1)
			cache.set(`/u${index}`, `"e${index}"`, index);
		expect(cache.size).toBe(200);
		cache.get("/u0");
		cache.set("/new", '"n"', 1);
		expect(cache.size).toBe(200);
		expect(cache.get("/u0")).toBeDefined();
		expect(cache.get("/u1")).toBeUndefined();
	});
});

describe("stories left out", () => {
	const secretAddress = "javascript:alert('secret-address')";
	const unsafe = (id: string) =>
		itemDto(id, {
			_links: {
				self: link("/x"),
				original: link(secretAddress),
				collection: link("/v1/feed/items"),
			},
		});

	it("warns once per dropped story with its id and the reason, never the address", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const { deps } = setup([
			{
				data: pageDto([
					unsafe(ID_1),
					itemDto(ID_2),
					unsafe("0192f6a0-0000-7000-8000-000000000003"),
				]),
			},
		]);
		const { items } = await loadFeedPage({}, deps);
		expect(items.map((item) => item.id)).toEqual([ID_2]);
		expect(warn).toHaveBeenCalledTimes(2);
		expect(warn).toHaveBeenCalledWith("feed item dropped", {
			itemId: ID_1,
			reason: "original-address-not-http",
		});
		expect(JSON.stringify(warn.mock.calls)).not.toContain("secret-address");
		warn.mockRestore();
	});

	it("warns for a story that is opened by its id, and answers 404", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		await expect(
			loadFeedItem(ID_1, setup([{ data: unsafe(ID_1) }]).deps),
		).rejects.toMatchObject({ status: 404 });
		expect(warn).toHaveBeenCalledTimes(1);
		warn.mockRestore();
	});

	it("drops only the site link, not the story, for a source address that is not http", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const odd = itemDto(ID_1, {
			_embedded: {
				source: {
					id: "0192f6a0-0000-7000-8000-0000000000aa",
					name: "Odd",
					siteUrl: "data:text/html,x",
					_links: { site: link("data:text/html,x") },
				},
			},
		});
		const { items } = await loadFeedPage(
			{},
			setup([{ data: pageDto([odd]) }]).deps,
		);
		expect(items).toHaveLength(1);
		expect(items[0]?.source.siteUrl).toBeNull();
		expect(warn).not.toHaveBeenCalled();
		warn.mockRestore();
	});
});
