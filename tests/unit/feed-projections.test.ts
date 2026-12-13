import { describe, expect, it, vi } from "vitest";
import type { FeedItemView, FeedPageView } from "#/features/feed/model";
import { toLandingPreview, toLatestNews } from "#/features/feed/projections";

const item = (id: string, over: Partial<FeedItemView> = {}): FeedItemView => ({
	id,
	title: `Story ${id}`,
	originalUrl: "https://blog.example/post",
	source: { name: "A Blog", siteUrl: "https://blog.example/" },
	language: "vi",
	publishedAt: "2026-11-23T08:00:00+00:00",
	listedAt: "2026-11-23T08:30:00+00:00",
	excerpt: "An excerpt",
	...over,
});
const page = (items: FeedItemView[]): FeedPageView => ({
	items,
	nextCursor: null,
	prevCursor: null,
});

describe("feed projections", () => {
	it("gives the latest-news tile its story rows", () => {
		expect(toLatestNews(page([item("a")]))).toEqual({
			items: [
				{
					id: "a",
					source: "A Blog",
					lang: "vi",
					title: "Story a",
					publishedAt: "2026-11-23T08:00:00+00:00",
				},
			],
		});
	});

	it("gives the landing preview its items, with the address's host as the domain and no points", () => {
		expect(toLandingPreview(page([item("a", { language: "en" })]))).toEqual({
			items: [
				{
					id: "a",
					title: "Story a",
					excerpt: "An excerpt",
					lang: "en",
					sourceName: "A Blog",
					publishedAt: "2026-11-23T08:00:00+00:00",
					score: null,
					domain: "blog.example",
				},
			],
		});
	});

	it("leaves out a story in a language the screens have no badge for", () => {
		const odd = item("a", { language: "fr" });
		expect(toLatestNews(page([odd])).items).toEqual([]);
		expect(toLandingPreview(page([odd])).items).toEqual([]);
	});
});

describe("the feed source", () => {
	it("reads one story, a page, five stories for a projection, and nothing for tiles it cannot fill", async () => {
		const getFeedPage = vi.fn(async () => page([item("a")]));
		const getFeedItem = vi.fn(async () => item("a"));
		vi.doMock("#/features/feed/feed-functions", () => ({
			getFeedPage,
			getFeedItem,
		}));
		vi.resetModules();
		const { load } = await import("#/features/feed/sources/feed");

		await load({ itemId: "abc" });
		expect(getFeedItem).toHaveBeenCalledWith({ data: { id: "abc" } });

		await load({ cursor: "/v1/feed/items?cursor=x" });
		expect(getFeedPage).toHaveBeenLastCalledWith({
			data: { cursor: "/v1/feed/items?cursor=x" },
		});

		const tile = (await load({ tile: "latest-news" })) as unknown as {
			items: Array<{ source: string }>;
		};
		expect(getFeedPage).toHaveBeenLastCalledWith({ data: { limit: 5 } });
		expect(tile.items[0]?.source).toBe("A Blog");

		const preview = (await load({
			projection: "landing-preview",
		})) as unknown as { items: Array<{ sourceName: string }> };
		expect(preview.items[0]?.sourceName).toBe("A Blog");

		const calls = getFeedPage.mock.calls.length;
		expect(await load({ tile: "releases" })).toEqual({});
		expect(await load({ tile: "vietnamese" })).toEqual({});
		expect(getFeedPage.mock.calls.length).toBe(calls);
		vi.doUnmock("#/features/feed/feed-functions");
	});
});
