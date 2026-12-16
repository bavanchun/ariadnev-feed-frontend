import type { z } from "zod";
import type {
	LanguagesView,
	RankedRepo,
	RisingView,
	TopReposView,
} from "#/features/home/model";
import type { GetRankingResponse } from "#/lib/api/generated/schemas";
import {
	type ByPeriod,
	type Period,
	type PublishedRankings,
	periods,
	type RankedRepoView,
	type RankingsView,
} from "./model";

type RankingDto = z.infer<typeof GetRankingResponse>;
type EntryDto = RankingDto["_embedded"]["entries"][number];

/** A published ranking as the BFF keeps it: the page's view and what only a tile draws. */
export type MappedRanking = {
	view: PublishedRankings;
	languages: LanguagesView["rows"];
};

/** How many repositories a ranking tile takes. */
const TILE_ROWS = 5;
/** The days of the trend a tile's line covers. */
const SPARK_DAYS = 30;

const onlyFor = <T>(period: Period, value: T): ByPeriod<T | null> => ({
	day: null,
	week: null,
	month: null,
	[period]: value,
});

function mapEntry(entry: EntryDto, period: Period): RankedRepoView {
	const repo = entry._embedded.repository;
	return {
		id: repo.fullName,
		href: `/repos/${repo.owner}/${repo.name}`,
		language: repo.language ?? "",
		description: repo.description ?? "",
		stars: repo.stars,
		rank: entry.rank,
		previousRank: entry.previousRank,
		// The ranked period shows the publication's own gain, the figure the rank is based on; the
		// repository's latest counts may have moved since it was published.
		gains: { ...repo.gains, [period]: entry.gain },
		growthPercent: entry.growthPercent,
		previousRanks: onlyFor(period, entry.previousRank),
		trend: repo.trend ?? [],
	};
}

export function mapRanking(dto: RankingDto): MappedRanking {
	return {
		view: {
			kind: "rankings",
			state: "published",
			period: dto.period,
			repos: dto._embedded.entries.map((entry) => mapEntry(entry, dto.period)),
			eligibleCount: dto.eligibleCount,
			trackedCount: dto.trackedCount,
			asOf: dto.asOf,
			snapshotAt: dto.snapshotAt ?? dto.publishedAt,
			updatedAt: dto.publishedAt,
		},
		languages: dto.languages.map(({ language, gain }) => ({ language, gain })),
	};
}

const publishedRows = (view: RankingsView): RankedRepoView[] =>
	view.state === "published" ? view.repos : [];

/** A row of the given period as the tiles name it; none without a gain to show. */
function tileRow(row: RankedRepoView, period: Period): RankedRepo[] {
	const gain = row.gains[period];
	if (gain === null) return [];
	const [owner = "", name = ""] = row.id.split("/");
	return [
		{
			repo: { owner, name },
			language: row.language,
			rank: row.rank,
			gain,
			growth: row.growthPercent,
			spark: row.trend.slice(-SPARK_DAYS).filter((stars) => stars !== null),
		},
	];
}

export function toTopRepos(views: ByPeriod<RankingsView>): TopReposView {
	const top: ByPeriod<RankedRepo[]> = { day: [], week: [], month: [] };
	for (const period of periods)
		top[period] = publishedRows(views[period])
			.slice(0, TILE_ROWS)
			.flatMap((row) => tileRow(row, period));
	return top;
}

/** The week's repositories that grew fastest by rate, whatever their place by stars gained. */
export function toRising(week: RankingsView): RisingView {
	const repos = publishedRows(week)
		.flatMap((row) =>
			tileRow(row, "week").flatMap(({ repo, gain, rank, spark, growth }) =>
				growth === null
					? []
					: [
							{
								repo,
								gain,
								rank,
								spark,
								growth,
								previousRank: row.previousRank,
							},
						],
			),
		)
		.sort((a, b) => b.growth - a.growth || a.rank - b.rank)
		.slice(0, TILE_ROWS);
	return {
		repos,
		sampled: week.state === "published" ? week.eligibleCount : 0,
	};
}
