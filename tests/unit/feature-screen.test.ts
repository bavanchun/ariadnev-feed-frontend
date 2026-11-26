import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FeatureScreenCore } from "#/app/feature-screen-core";
import {
	type FeatureSource,
	findFeatureSource,
	registerFeatureSource,
} from "#/app/feature-sources";
import { availabilityFromRoot } from "#/lib/api/availability";
import type { HalResource } from "#/lib/api/hal";

// The root document as a recording of what the API advertises, with and without the feed link.
const withFeed: HalResource = {
	_links: {
		self: { href: "/v1" },
		feedItems: { href: "/v1/feed/items{?cursor,limit}", templated: true },
	},
};
const withoutFeed: HalResource = { _links: { self: { href: "/v1" } } };
const signIn = { configured: true, discoveryAnswering: true };

const view = { title: "Loaded view" };
const source: FeatureSource<"feed"> = {
	feature: "feed",
	load: async () => view as never,
};

function show(
	state: "available" | "unavailable" | "unreachable",
	withSource: boolean,
): string {
	const client = new QueryClient();
	client.setQueryData(["feature-screen", "feed", null], view);
	const child: ReactNode = createElement(FeatureScreenCore<"feed">, {
		feature: "feed",
		state,
		source: withSource ? source : undefined,
		unavailable: createElement("p", null, "UNAVAILABLE"),
		render: (value) => createElement("p", null, (value as typeof view).title),
		fallback: createElement("p", null, "LOADING"),
		renderError: () => createElement("p", null, "ERROR"),
	});
	return renderToString(createElement(QueryClientProvider, { client }, child));
}

afterEach(() => vi.restoreAllMocks());

describe("FeatureScreen", () => {
	it("shows the unavailable state when the root document has no link for the feature", () => {
		const state = availabilityFromRoot(withoutFeed, signIn).feed;
		expect(state).toBe("unavailable");
		expect(show(state, false)).toContain("UNAVAILABLE");
		// A source alone does not turn the screen on.
		expect(show(state, true)).toContain("UNAVAILABLE");
	});

	it("shows the unavailable state when the link exists but no source is registered, and warns once", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const state = availabilityFromRoot(withFeed, signIn).feed;
		expect(state).toBe("available");
		expect(show(state, false)).toContain("UNAVAILABLE");
		expect(show(state, false)).toContain("UNAVAILABLE");
		expect(warn).toHaveBeenCalledTimes(1);
	});

	it("renders the view when the link exists and a source is registered", () => {
		const state = availabilityFromRoot(withFeed, signIn).feed;
		const html = show(state, true);
		expect(html).toContain("Loaded view");
		expect(html).not.toContain("UNAVAILABLE");
	});

	it("flips when the recorded root document changes", () => {
		expect(
			show(availabilityFromRoot(withoutFeed, signIn).feed, true),
		).toContain("UNAVAILABLE");
		expect(show(availabilityFromRoot(withFeed, signIn).feed, true)).toContain(
			"Loaded view",
		);
	});

	it("shows the unavailable state when the API cannot be reached", () => {
		expect(show("unreachable", true)).toContain("UNAVAILABLE");
	});
});

describe("the feature source registry", () => {
	it("returns a registered source until it is removed", () => {
		// A feature whose API does not exist yet, so no source file registers it.
		const pending: FeatureSource<"rankings"> = {
			feature: "rankings",
			load: async () => view as never,
		};
		expect(findFeatureSource("rankings")).toBeUndefined();
		const remove = registerFeatureSource(pending);
		expect(findFeatureSource("rankings")).toBe(pending);
		remove();
		expect(findFeatureSource("rankings")).toBeUndefined();
	});

	it("finds the feed's source, which the build registers from its sources folder", () => {
		expect(findFeatureSource("feed")?.feature).toBe("feed");
	});
});
