import "@tanstack/react-start/server-only";
import { apiFetch } from "#/lib/api/client";
import {
	getGetFeedItemUrl,
	getListFeedItemsUrl,
} from "#/lib/api/generated/client/ariadnevFeedAPI";
import { ApiUnreachable } from "#/lib/api/problem";
import { loadAnonymousRoot } from "#/server/availability-runtime";
import { getEnv } from "#/server/bindings";
import { createPublicCache } from "#/server/public-cache";
import {
	type FeedServiceDependencies,
	loadFeedItem,
	loadFeedPage,
} from "./feed-service";

// One cache per Worker isolate, shared by every request it serves.
const cache: FeedServiceDependencies["cache"] = createPublicCache();

function dependencies(): FeedServiceDependencies {
	const { apiBaseUrl } = getEnv();
	if (!apiBaseUrl) throw new ApiUnreachable();
	return {
		request: (url, init) =>
			apiFetch<Awaited<ReturnType<FeedServiceDependencies["request"]>>>(
				url,
				init,
			),
		loadRoot: loadAnonymousRoot,
		urls: { list: getListFeedItemsUrl, item: getGetFeedItemUrl },
		apiBaseUrl,
		cache,
	};
}

export const loadFeedPageForRequest = (
	input: Parameters<typeof loadFeedPage>[0],
) => loadFeedPage(input, dependencies());

export const loadFeedItemForRequest = (id: string) =>
	loadFeedItem(id, dependencies());
