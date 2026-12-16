import "@tanstack/react-start/server-only";
import type { HomeTileId } from "#/features/home/catalogue";
import { apiFetch } from "#/lib/api/client";
import { getGetRankingUrl } from "#/lib/api/generated/client/ariadnevFeedAPI";
import { ApiUnreachable } from "#/lib/api/problem";
import { getEnv } from "#/server/bindings";
import { createPublicCache } from "#/server/public-cache";
import type { Period } from "./model";
import {
	loadRankings,
	loadRankingTile,
	type RankingsServiceDependencies,
} from "./rankings-service";

// One cache per Worker isolate, shared by every request it serves.
const cache: RankingsServiceDependencies["cache"] = createPublicCache();

function dependencies(): RankingsServiceDependencies {
	if (!getEnv().apiBaseUrl) throw new ApiUnreachable();
	return {
		request: (url, init) =>
			apiFetch<Awaited<ReturnType<RankingsServiceDependencies["request"]>>>(
				url,
				init,
			),
		url: getGetRankingUrl,
		cache,
	};
}

export const loadRankingsForRequest = (period: Period) =>
	loadRankings(period, dependencies());

export const loadRankingTileForRequest = (tile: HomeTileId) =>
	loadRankingTile(tile, dependencies());
