import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { FeatureScreenCore } from "#/app/feature-screen-core";
import {
	type FeatureSource,
	registerFeatureSource,
} from "#/app/feature-sources";
import { homeTileIds } from "#/features/home/catalogue";
import { sampleHomeViews } from "#/features/home/kit-screens/fixtures/home-sample";
import { tileFeatures } from "#/features/home/tile-features";
import { isTileView } from "#/features/home/tiles/tile-view-guards";
import { availabilityFromRoot } from "#/lib/api/availability";
import { FEATURES } from "#/lib/api/features";
import type { HalResource } from "#/lib/api/hal";

// A tile is a FeatureScreen: its populated body shows only when the root document carries the
// feature's link and a source is registered, and the source returns what the tile draws.

const signIn = { configured: true, discoveryAnswering: true };
const views = sampleHomeViews("en");

const rootWith = (relations: string[]): HalResource => ({
	_links: {
		self: { href: "/v1" },
		...Object.fromEntries(
			relations.map((relation) => [relation, { href: `/v1/${relation}` }]),
		),
	},
});
const allLinks = rootWith(
	Object.values(FEATURES).map((definition) => definition.relation),
);
const noLinks = rootWith([]);

const registered: (() => void)[] = [];
afterEach(() => {
	for (const unregister of registered.splice(0)) unregister();
});

/** What the tile's FeatureScreen shows, with the populated case reduced to a marker. */
function show(
	id: (typeof homeTileIds)[number],
	root: HalResource,
	view: unknown,
) {
	const feature = tileFeatures[id];
	const source = {
		feature,
		load: async () => view,
	} as unknown as FeatureSource;
	registered.push(registerFeatureSource(source));
	const client = new QueryClient();
	client.setQueryData(["feature-screen", feature, null], view);
	const state = availabilityFromRoot(root, signIn)[feature];
	return renderToString(
		createElement(
			QueryClientProvider,
			{ client },
			createElement(FeatureScreenCore, {
				feature,
				state,
				source,
				unavailable: createElement("p", null, "UNAVAILABLE"),
				render: (value: unknown) =>
					createElement(
						"p",
						null,
						isTileView(id, value) ? `POPULATED ${id}` : "UNAVAILABLE",
					),
				fallback: createElement("p", null, "LOADING"),
				renderError: () => createElement("p", null, "ERROR"),
			}),
		),
	);
}

describe("each home tile", () => {
	it.each(homeTileIds)(
		"%s shows its unavailable state without the feature",
		(id) => {
			expect(show(id, noLinks, views[id])).toContain("UNAVAILABLE");
		},
	);

	it.each(homeTileIds)(
		"%s shows its populated body when the root carries the link and a source returns its view",
		(id) => {
			expect(show(id, allLinks, views[id])).toContain(`POPULATED ${id}`);
		},
	);

	it.each(homeTileIds)(
		"%s falls back to the unavailable state when the source returns something else",
		(id) => {
			expect(show(id, allLinks, { title: "a feed screen" })).toContain(
				"UNAVAILABLE",
			);
		},
	);
});

describe("tiles that share the feed feature", () => {
	it("tell their views apart: a release needs a version, so a story list is not releases", () => {
		expect(isTileView("latest-news", views["latest-news"])).toBe(true);
		expect(isTileView("releases", views["latest-news"])).toBe(false);
		expect(isTileView("releases", views.releases)).toBe(true);
		expect(isTileView("vietnamese", views["latest-news"])).toBe(false);
	});
});
