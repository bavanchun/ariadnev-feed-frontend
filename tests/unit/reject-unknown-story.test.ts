import { QueryClient } from "@tanstack/react-query";
import { isNotFound } from "@tanstack/react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { featureScreenKey } from "#/app/feature-screen-core";
import {
	type FeatureSource,
	registerFeatureSource,
} from "#/app/feature-sources";
import { rejectUnknownStory } from "#/features/feed/reject-unknown-story";
import { ApiProblem, ApiUnreachable } from "#/lib/api/problem";

// What the API's root document says about the feed, as `rootQueryOptions` would load it.
let offered: "available" | "unavailable" = "available";
vi.mock("#/lib/query/availability", () => ({
	rootQueryOptions: {
		queryKey: ["root"],
		queryFn: () => Promise.resolve({ feed: offered }),
	},
}));

const id = "0192f6a0-0000-7000-8000-000000000000";
let release = () => {};

function setup(
	feed: "available" | "unavailable",
	load: () => Promise<unknown>,
) {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	offered = feed;
	const spy = vi.fn(load);
	release = registerFeatureSource({
		feature: "feed",
		load: spy,
	} as unknown as FeatureSource<"feed">);
	return { queryClient, spy };
}

afterEach(() => release());

describe("an unknown story", () => {
	it("is the not-found screen when the API answers 404", async () => {
		const { queryClient } = setup("available", () =>
			Promise.reject(new ApiProblem({ status: 404 })),
		);
		const outcome = await rejectUnknownStory(queryClient, id).catch(
			(error: unknown) => error,
		);
		expect(isNotFound(outcome)).toBe(true);
	});

	it("keeps the generic error for any other failure", async () => {
		for (const error of [
			new ApiProblem({ status: 500 }),
			new ApiProblem({ status: 403 }),
			new ApiUnreachable(),
		]) {
			const { queryClient } = setup("available", () => Promise.reject(error));
			await expect(rejectUnknownStory(queryClient, id)).resolves.toBe(
				undefined,
			);
			release();
		}
	});

	it("fills the cache entry the screen reads, so a known story is fetched once", async () => {
		const view = { id };
		const { queryClient, spy } = setup("available", () =>
			Promise.resolve(view),
		);
		await rejectUnknownStory(queryClient, id);
		expect(
			queryClient.getQueryData(featureScreenKey("feed", { itemId: id })),
		).toBe(view);
		expect(spy).toHaveBeenCalledTimes(1);
	});

	it("asks nothing when the API does not offer the feed", async () => {
		const { queryClient, spy } = setup("unavailable", () =>
			Promise.resolve({}),
		);
		await rejectUnknownStory(queryClient, id);
		expect(spy).not.toHaveBeenCalled();
	});
});
