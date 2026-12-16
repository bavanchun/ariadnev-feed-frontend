import type { z } from "zod";
import type {
	GetRankingResponse,
	GetRepositoryResponse,
} from "#/lib/api/generated/schemas";
import type { CompareRepoView, CompareView } from "./compare-model";
import type { RelatedRepoView, RepositoryView } from "./repo-model";
import { growthPercentOf } from "./repo-model";

type RepositoryDto = z.infer<typeof GetRepositoryResponse>;
type RankingDto = z.infer<typeof GetRankingResponse>;
type RepositorySummaryDto = RepositoryDto["_embedded"]["related"][number];

const totalsOf = (trend: readonly (number | null)[] | null) =>
	trend === null ? [] : [...trend];

function alignSeries(
	series: readonly (number | null)[] | null,
	seriesEndsOn: string | null,
	endsOn: string,
	length: number,
): (number | null)[] {
	if (series === null || seriesEndsOn === null) return Array(length).fill(null);
	const days = Math.round(
		(Date.parse(`${endsOn}T00:00:00Z`) -
			Date.parse(`${seriesEndsOn}T00:00:00Z`)) /
			86_400_000,
	);
	if (days >= length || days <= -length) return Array(length).fill(null);
	if (days > 0) return [...series.slice(days), ...Array(days).fill(null)];
	if (days < 0) return [...Array(-days).fill(null), ...series.slice(0, days)];
	return [...series];
}

function mapRelated(dto: RepositorySummaryDto): RelatedRepoView {
	return {
		id: dto.fullName,
		href: `/repos/${dto.fullName}`,
		description: dto.description ?? "",
		weekGain: dto.gains.week,
		totals: totalsOf(dto.trend),
	};
}

export function mapRepository(
	dto: RepositoryDto,
	rankingAsOf: string | null,
): RepositoryView {
	const endsOn = dto.trendEndsOn ?? dto.updatedAt.slice(0, 10);
	return {
		kind: "repository",
		id: dto.fullName,
		description: dto.description ?? "",
		language: dto.language ?? "",
		topics: dto.topics,
		stars: dto.stars,
		gains: dto.gains,
		totals: totalsOf(dto.trend),
		trackedSince: dto.trackedSince,
		rank: dto.weeklyRank
			? {
					current: dto.weeklyRank.current,
					previous: dto.weeklyRank.previous,
					ranked: dto.weeklyRank.eligible,
				}
			: null,
		rankHistory: alignSeries(
			rankingAsOf === null ? null : dto.weeklyRankHistory,
			rankingAsOf,
			endsOn,
			dto.weeklyRankHistory.length,
		),
		flow: dto.dailyNetChange.map((net) => ({ net })),
		endsOn,
		updatedAt: dto.updatedAt,
		snapshotAt: dto.snapshotAt ?? dto.updatedAt,
		news: [],
		related: dto._embedded.related.map(mapRelated),
	};
}

export function mapCompareRepository(dto: RepositoryDto): CompareRepoView {
	return {
		id: dto.fullName,
		href: `/repos/${dto.fullName}`,
		stars: dto.stars,
		gains: dto.gains,
		weekGrowth: growthPercentOf(dto.stars, dto.gains.week),
		weekRank: dto.weeklyRank?.current ?? null,
		language: dto.language ?? "",
		topics: dto.topics,
		totals: totalsOf(dto.trend),
	};
}

export function mapCompare(
	repositories: RepositoryDto[],
	weekRanking: RankingDto | null,
): CompareView {
	const endsOn = repositories
		.map((repository) => repository.trendEndsOn)
		.filter((date): date is string => date !== null)
		.sort()
		.at(-1);
	return {
		kind: "compare",
		repos: repositories.map((repository) => ({
			...mapCompareRepository(repository),
			totals: alignSeries(
				repository.trend,
				repository.trendEndsOn,
				endsOn ?? repository.updatedAt.slice(0, 10),
				repository.trend?.length ??
					repositories.find((item) => item.trend !== null)?.trend?.length ??
					90,
			),
		})),
		endsOn:
			endsOn ?? weekRanking?.asOf ?? new Date().toISOString().slice(0, 10),
		ranked: weekRanking?.eligibleCount ?? 0,
		candidates: (weekRanking?._embedded.entries ?? [])
			.slice(0, 10)
			.map((entry) => ({
				id: entry._embedded.repository.fullName,
				weekGain: entry.gain,
			})),
	};
}
