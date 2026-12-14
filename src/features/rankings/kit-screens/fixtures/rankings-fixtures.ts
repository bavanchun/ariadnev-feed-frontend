/*
 * Sample content for /kit/screens: documentation that turns the design's sample repositories
 * into the rankings the screen draws. It is never product data and nothing outside the kit's
 * screens imports it.
 */

import { getLocale } from "#/i18n/paraglide/runtime.js";
import {
	type SampleRepo,
	samplePreviousRanks,
	sampleRepos,
	sampleTotals,
} from "../../../core-screens/kit-screens/fixtures/sample-repos";
import { repoHref } from "../../../core-screens/repo-name";
import type {
	ByPeriod,
	CollectingRankings,
	Period,
	PublishedRankings,
	RankedRepoView,
} from "../../model";
import { periods } from "../../model";

/** Place in the previous period's ranking, for each period. */
function previousRanks() {
	const out = new Map<string, ByPeriod<number | null>>();
	for (const period of periods) {
		for (const [id, place] of samplePreviousRanks(period)) {
			const ranks = out.get(id) ?? { day: null, week: null, month: null };
			ranks[period] = place;
			out.set(id, ranks);
		}
	}
	return out;
}

/** Unstars per period from the daily new-and-removed split, scaled for the longer periods. */
function unstarsOf(repo: SampleRepo): ByPeriod<number> {
	const removed = repo.split.map(([, lost]) => lost);
	const week = removed.slice(-7).reduce((a, b) => a + b, 0);
	return {
		day: removed.at(-1) ?? 0,
		week,
		month: Math.round((week * 30) / 7),
	};
}

/** The design's ranking of one period: most stars gained first, then most stars. */
export function rankingsFixtureView(period: Period): PublishedRankings {
	const previous = previousRanks();
	const vi = getLocale() === "vi";
	const ordered = [...sampleRepos].sort(
		(a, b) => b.delta[period] - a.delta[period] || b.stars - a.stars,
	);
	const repos: RankedRepoView[] = ordered.map((repo, index) => {
		const previousRanks = previous.get(repo.id) ?? {
			day: null,
			week: null,
			month: null,
		};
		const start = repo.stars - repo.delta[period];
		return {
			id: repo.id,
			href: repoHref(repo.id),
			language: repo.language,
			description: vi ? repo.description.vi : repo.description.en,
			stars: repo.stars,
			rank: index + 1,
			previousRank: previousRanks[period],
			gains: repo.delta,
			growthPercent: start > 0 ? (repo.delta[period] / start) * 100 : 0,
			unstars: unstarsOf(repo),
			previousRanks,
			trend: sampleTotals(repo),
		};
	});
	return {
		kind: "rankings",
		state: "published",
		period,
		repos,
		eligibleCount: repos.length,
		trackedCount: repos.length,
		asOf: "2026-11-23",
		snapshotAt: "2026-11-23T06:00:00+07:00",
		updatedAt: "2026-11-23T08:30:00+07:00",
	};
}

/** A period the product cannot rank yet: a state the design has no screen for. */
export function rankingsCollectingFixtureView(
	period: Period,
): CollectingRankings {
	return {
		kind: "rankings",
		state: "collecting",
		period,
		startsOn: "2026-12-16",
	};
}
