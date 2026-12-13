import { QueryClient } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { featureScreenKey } from "#/app/feature-screen-core";
import {
	type FeatureSource,
	registerFeatureSource,
} from "#/app/feature-sources";
import type { TileSize } from "#/components/bento/bento-types";
import { sampleHomeViews } from "#/features/home/kit-screens/fixtures/home-sample";
import { preloadHomeTiles } from "#/features/home/preload-tiles";
import { LatestNewsBody } from "#/features/home/tiles/latest-news-body";
import { singleColumnNewsCount } from "#/features/home/tiles/tile-parts";
import {
	nominalContentHeight,
	rowsThatFit,
} from "#/features/home/tiles/use-content-box";
import type { Feature } from "#/lib/api/features";
import { ApiUnreachable } from "#/lib/api/problem";

// What the API's root document offers, as `rootQueryOptions` would load it.
let offered: Partial<Record<Feature, "available" | "unavailable">> | Error = {};
vi.mock("#/lib/query/availability", () => ({
	rootQueryOptions: {
		queryKey: ["root"],
		queryFn: () =>
			offered instanceof Error
				? Promise.reject(offered)
				: Promise.resolve(offered),
	},
}));

const registered: (() => void)[] = [];
afterEach(() => {
	for (const unregister of registered.splice(0)) unregister();
	offered = {};
});

function feedSource(load: (params?: unknown) => Promise<unknown>) {
	const spy = vi.fn(load);
	registered.push(
		registerFeatureSource({
			feature: "feed",
			load: spy,
		} as unknown as FeatureSource<"feed">),
	);
	return spy;
}

const feedTiles = ["latest-news", "releases", "vietnamese"] as const;

describe("the home page's loader", () => {
	it("loads every feed tile into the cache entry its screen reads", async () => {
		offered = { feed: "available" };
		const load = feedSource((params) => Promise.resolve({ params }));
		const queryClient = new QueryClient();

		await preloadHomeTiles(queryClient);

		for (const tile of feedTiles) {
			expect(
				queryClient.getQueryData(featureScreenKey("feed", { tile })),
			).toEqual({ params: { tile } });
		}
		expect(load).toHaveBeenCalledTimes(feedTiles.length);
	});

	it("asks nothing for a feature the API does not offer", async () => {
		offered = { feed: "unavailable" };
		const load = feedSource(() => Promise.resolve({}));

		await preloadHomeTiles(new QueryClient());

		expect(load).not.toHaveBeenCalled();
	});

	it("leaves a failed tile to its own error state, without a retry", async () => {
		offered = { feed: "available" };
		const load = feedSource(() => Promise.reject(new ApiUnreachable()));
		// The app's client retries a server error once; the loader must not wait for that.
		const queryClient = new QueryClient({
			defaultOptions: { queries: { retry: 1, retryDelay: 0 } },
		});

		await expect(preloadHomeTiles(queryClient)).resolves.toBeUndefined();

		expect(load).toHaveBeenCalledTimes(feedTiles.length);
		expect(
			queryClient.getQueryData(
				featureScreenKey("feed", { tile: "latest-news" }),
			),
		).toBeUndefined();
	});

	it("renders the page when the API's root document cannot be read", async () => {
		offered = new ApiUnreachable();
		const load = feedSource(() => Promise.resolve({}));

		await expect(preloadHomeTiles(new QueryClient())).resolves.toBeUndefined();
		expect(load).not.toHaveBeenCalled();
	});
});

describe("the story rows' count on the phone grid", () => {
	it("follows from the tile's rows alone, as the measured tile shows at a 16px root", () => {
		expect([3, 4, 5, 6].map(singleColumnNewsCount)).toEqual([2, 4, 5, 6]);
	});

	it("never exceeds the rows the server draws for the multi-column grid", () => {
		for (let rows = 2; rows <= 8; rows++) {
			expect(singleColumnNewsCount(rows)).toBeLessThanOrEqual(
				rowsThatFit(nominalContentHeight(rows), 58, 1, 12),
			);
		}
	});
});

describe("the latest news tile before it is measured", () => {
	const size: TileSize = {
		w: 6,
		h: 4,
		columns: 12,
		single: false,
		editing: false,
	};

	async function serverMarkup(): Promise<string> {
		const view = sampleHomeViews("en")["latest-news"];
		const router = createRouter({
			routeTree: createRootRoute({
				component: () => createElement(LatestNewsBody, { view, size }),
			}),
			history: createMemoryHistory({ initialEntries: ["/home"] }),
		});
		await router.load();
		return renderToString(createElement(RouterProvider, { router }));
	}

	it("holds its story rows in the server's HTML", async () => {
		const html = await serverMarkup();
		const rows = html.match(/class="tile-news__row"/g) ?? [];
		expect(html).toMatch(/class="tile-news is-unmeasured"/);
		expect(rows).toHaveLength(
			rowsThatFit(nominalContentHeight(size.h), 58, 1, 12),
		);
	});

	it("marks the rows the phone grid leaves out", async () => {
		const html = await serverMarkup();
		const items = [...html.matchAll(/<li( class="is-beyond-single")?>/g)];
		const kept = items.filter(([, beyond]) => !beyond).length;
		expect(kept).toBe(singleColumnNewsCount(size.h));
		expect(items.slice(kept).every(([, beyond]) => beyond)).toBe(true);
	});
});
