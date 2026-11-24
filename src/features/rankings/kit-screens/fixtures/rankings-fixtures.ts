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
import type { ByPeriod, RankedRepoView, RankingsView } from "../../model";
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

export function rankingsFixtureView(): RankingsView {
	const previous = previousRanks();
	const vi = getLocale() === "vi";
	const repos: RankedRepoView[] = sampleRepos.map((repo) => ({
		id: repo.id,
		href: repoHref(repo.id),
		language: repo.language,
		description: vi ? repo.description.vi : repo.description.en,
		stars: repo.stars,
		gains: repo.delta,
		unstars: unstarsOf(repo),
		previousRanks: previous.get(repo.id) ?? {
			day: null,
			week: null,
			month: null,
		},
		trend: sampleTotals(repo),
	}));
	return {
		kind: "rankings",
		repos,
		snapshotAt: "2026-11-23T06:00:00+07:00",
		updatedAt: "2026-11-23T08:30:00+07:00",
	};
}
