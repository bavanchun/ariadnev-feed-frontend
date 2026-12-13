import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { type ComponentType, createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	type FeatureSource,
	registerFeatureSource,
} from "#/app/feature-sources";
import { OverlayProvider } from "#/components/ui/overlays/overlay-provider";
import {
	AiKeysScreen,
	ApiKeysScreen,
	CollectionScreen,
	CollectionsScreen,
	ImportStarsScreen,
	NotificationsScreen,
	SavedScreen,
} from "#/features/account/account-screens";
import { sampleAi } from "#/features/account/kit-screens/fixtures/ai-sample";
import { sampleCollection } from "#/features/account/kit-screens/fixtures/collection-sample";
import { sampleCollections } from "#/features/account/kit-screens/fixtures/collections-sample";
import { sampleKeys } from "#/features/account/kit-screens/fixtures/keys-sample";
import { sampleNotifications } from "#/features/account/kit-screens/fixtures/notifications-sample";
import { sampleSaved } from "#/features/account/kit-screens/fixtures/saved-sample";
import type { Feature } from "#/lib/api/features";

// Whether the API offers a feature, as the recorded root document would say.
let offered = true;
vi.mock("#/lib/query/availability", () => ({
	useFeature: () => (offered ? "available" : "unavailable"),
}));

type Case = {
	name: string;
	feature: Feature;
	params?: unknown;
	view: unknown;
	Screen: ComponentType;
	/** Text only the populated screen has. */
	populated: RegExp;
};

const cases: Case[] = [
	{
		name: "saved",
		feature: "savedItems",
		view: sampleSaved,
		Screen: SavedScreen,
		populated: /acc-saved|acc-repo-link/,
	},
	{
		name: "collections",
		feature: "collections",
		view: sampleCollections,
		Screen: CollectionsScreen,
		populated: /acc-coll-card/,
	},
	{
		name: "collection",
		feature: "collections",
		params: { collectionId: "col-local-ai" },
		view: sampleCollection,
		Screen: () =>
			createElement(CollectionScreen, { collectionId: "col-local-ai" }),
		populated: /acc-order__item/,
	},
	{
		name: "API keys",
		feature: "apiKeys",
		view: sampleKeys,
		Screen: ApiKeysScreen,
		populated: /acc-key__name/,
	},
	{
		name: "AI keys",
		feature: "aiKeys",
		view: sampleAi,
		Screen: AiKeysScreen,
		populated: /acc-ai__row/,
	},
	{
		name: "notifications",
		feature: "notifications",
		view: sampleNotifications,
		Screen: NotificationsScreen,
		populated: /acc-nrow/,
	},
];

async function render(entry: Case, withSource: boolean): Promise<string> {
	const client = new QueryClient();
	const source: FeatureSource = {
		feature: entry.feature,
		load: async () => entry.view as never,
	};
	const remove = withSource ? registerFeatureSource(source) : () => {};
	if (withSource) {
		client.setQueryData(
			["feature-screen", entry.feature, entry.params ?? null],
			entry.view,
		);
	}
	try {
		const router = createRouter({
			routeTree: createRootRoute({
				component: () =>
					createElement(OverlayProvider, null, createElement(entry.Screen)),
			}),
			history: createMemoryHistory({ initialEntries: ["/"] }),
		});
		await router.load();
		return renderToString(
			createElement(
				QueryClientProvider,
				{ client },
				createElement(RouterProvider, { router }),
			),
		);
	} finally {
		remove();
	}
}

afterEach(() => {
	offered = true;
});

describe("the import stars route", () => {
	// The import is a single-column flow: the prototype draws it in the narrow content column, and
	// the frame shown before its API exists keeps that column so the page does not change width.
	it("keeps the narrow content column while its API is not offered", async () => {
		offered = false;
		const html = await render(
			{
				name: "import stars",
				feature: "savedItems",
				view: null,
				Screen: ImportStarsScreen,
				populated: /acc-steps/,
			},
			false,
		);
		expect(html).toMatch(
			/class="[^"]*\bpage--narrow\b[^"]*\bacc-page\b|class="[^"]*\bacc-page\b[^"]*\bpage--narrow\b/,
		);
	});
});

describe("the member routes", () => {
	for (const entry of cases) {
		describe(entry.name, () => {
			it("renders its populated component when the API offers the feature and a source exists", async () => {
				const html = await render(entry, true);
				expect(html).toMatch(entry.populated);
			});

			it("shows the designed unavailable state when the API does not offer the feature", async () => {
				offered = false;
				const html = await render(entry, true);
				expect(html).not.toMatch(entry.populated);
				expect(html).toMatch(/acc-page|page-header/);
			});

			it("shows the unavailable state, not sample rows, when no source exists", async () => {
				const html = await render(entry, false);
				expect(html).not.toMatch(entry.populated);
			});
		});
	}
});
