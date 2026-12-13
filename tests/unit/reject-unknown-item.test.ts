import { QueryClient } from "@tanstack/react-query";
import { isNotFound } from "@tanstack/react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { featureScreenKey } from "#/app/feature-screen-core";
import {
	type FeatureSource,
	registerFeatureSource,
} from "#/app/feature-sources";
import { rejectUnknownItem } from "#/app/reject-unknown-item";
import type { Feature } from "#/lib/api/features";
import { ApiProblem, ApiUnreachable } from "#/lib/api/problem";

// What the API's root document offers, as `rootQueryOptions` would load it.
let offered: Partial<Record<Feature, "available" | "unavailable">> = {};
vi.mock("#/lib/query/availability", () => ({
	rootQueryOptions: {
		queryKey: ["root"],
		queryFn: () => Promise.resolve(offered),
	},
}));

// The detail screens and the params their routes pass.
const screens = [
	{
		screen: "a story",
		feature: "feed",
		params: { itemId: "0192f6a0-0000-7000-8000-000000000000" },
	},
	{
		screen: "a digest day",
		feature: "digests",
		params: { date: "2026-01-02" },
	},
	{
		screen: "a repository",
		feature: "repositories",
		params: { kind: "repository", owner: "octo", name: "hello" },
	},
	{
		screen: "a comparison",
		feature: "repositories",
		params: { kind: "compare", ids: ["octo/hello", "octo/world"] },
	},
] as const satisfies readonly {
	screen: string;
	feature: Feature;
	params: unknown;
}[];

let release = () => {};

function setup(
	feature: Feature,
	state: "available" | "unavailable",
	load: () => Promise<unknown>,
) {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	offered = { [feature]: state };
	const spy = vi.fn(load);
	release = registerFeatureSource({
		feature,
		load: spy,
	} as unknown as FeatureSource);
	return { queryClient, spy };
}

afterEach(() => release());

describe.each(screens)(
	"$screen the API does not know",
	({ feature, params }) => {
		it("is the not-found screen when the API answers 404", async () => {
			const { queryClient } = setup(feature, "available", () =>
				Promise.reject(new ApiProblem({ status: 404 })),
			);
			const outcome = await rejectUnknownItem(
				queryClient,
				feature,
				params,
			).catch((error: unknown) => error);
			expect(isNotFound(outcome)).toBe(true);
		});

		it("keeps the generic error for any other failure", async () => {
			for (const error of [
				new ApiProblem({ status: 500 }),
				new ApiProblem({ status: 403 }),
				new ApiUnreachable(),
			]) {
				const { queryClient } = setup(feature, "available", () =>
					Promise.reject(error),
				);
				await expect(
					rejectUnknownItem(queryClient, feature, params),
				).resolves.toBe(undefined);
				release();
			}
		});

		it("fills the cache entry the screen reads, so a known item is fetched once", async () => {
			const view = { known: true };
			const { queryClient, spy } = setup(feature, "available", () =>
				Promise.resolve(view),
			);
			await rejectUnknownItem(queryClient, feature, params);
			expect(queryClient.getQueryData(featureScreenKey(feature, params))).toBe(
				view,
			);
			expect(spy).toHaveBeenCalledTimes(1);
			expect(spy).toHaveBeenCalledWith(params);
		});

		it("asks nothing when the API does not offer the feature", async () => {
			const { queryClient, spy } = setup(feature, "unavailable", () =>
				Promise.resolve({}),
			);
			await rejectUnknownItem(queryClient, feature, params);
			expect(spy).not.toHaveBeenCalled();
		});

		it("asks nothing when no source in this build can show the feature", async () => {
			const queryClient = new QueryClient({
				defaultOptions: { queries: { retry: false } },
			});
			offered = { [feature]: "available" };
			const shown = registerFeatureSource({
				feature,
				load: () => Promise.resolve({}),
			} as unknown as FeatureSource);
			shown();
			await expect(
				rejectUnknownItem(queryClient, feature, params),
			).resolves.toBe(undefined);
			expect(
				queryClient.getQueryData(featureScreenKey(feature, params)),
			).toBeUndefined();
		});
	},
);
