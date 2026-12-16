import type { HomeTileId } from "#/features/home/catalogue";
import type {
	LanguagesView,
	RisingView,
	TopReposView,
} from "#/features/home/model";
import type { GetRankingParams } from "#/lib/api/generated/model";
import { GetRankingResponse } from "#/lib/api/generated/schemas";
import { ApiProblem } from "#/lib/api/problem";
import type { PublicCache } from "#/server/public-cache";
import { type PublicRequest, readPublic } from "#/server/public-read";
import {
	type MappedRanking,
	mapRanking,
	toRising,
	toTopRepos,
} from "./map-rankings";
import type { Period, RankingsView } from "./model";

export type RankingsServiceDependencies = {
	/** One GET to the API (path and query), with the given headers; never sends a token. */
	request: PublicRequest;
	/** The generated client's address builder; the service never writes an API path itself. */
	url: (period: Period, params: GetRankingParams) => string;
	cache: PublicCache<MappedRanking>;
};

/** The places of a ranking the API lets a client read. */
const RANKED_PLACES = 100;
const NOT_PUBLISHED =
	"https://feed.ariadnev.com/problems/ranking-not-published";

/** One period's ranking, or null while the API has not published one. */
async function readRanking(
	period: Period,
	deps: RankingsServiceDependencies,
): Promise<MappedRanking | null> {
	try {
		return await readPublic(
			deps.url(period, { limit: RANKED_PLACES }),
			deps,
			(data) => mapRanking(GetRankingResponse.parse(data)),
		);
	} catch (error) {
		if (
			error instanceof ApiProblem &&
			error.status === 404 &&
			error.type === NOT_PUBLISHED
		)
			return null;
		throw error;
	}
}

const toView = (period: Period, ranking: MappedRanking | null): RankingsView =>
	ranking?.view ?? {
		kind: "rankings",
		state: "collecting",
		period,
		startsOn: null,
	};

export async function loadRankings(
	period: Period,
	deps: RankingsServiceDependencies,
): Promise<RankingsView> {
	return toView(period, await readRanking(period, deps));
}

/** What a home tile draws from the rankings; a tile they hold no figures for gets nothing. */
export type RankingTileView =
	| TopReposView
	| RisingView
	| LanguagesView
	| Record<string, never>;

export async function loadRankingTile(
	tile: HomeTileId,
	deps: RankingsServiceDependencies,
): Promise<RankingTileView> {
	switch (tile) {
		case "top-repos": {
			const [day, week, month] = await Promise.all([
				loadRankings("day", deps),
				loadRankings("week", deps),
				loadRankings("month", deps),
			]);
			return toTopRepos({ day, week, month });
		}
		case "rising":
			return toRising(await loadRankings("week", deps));
		case "languages":
			return { rows: (await readRanking("week", deps))?.languages ?? [] };
		default:
			return {};
	}
}
