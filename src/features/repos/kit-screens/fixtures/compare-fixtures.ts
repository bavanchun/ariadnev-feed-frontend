/*
 * Sample content for /kit/screens: documentation that turns the design's sample repositories
 * into the comparison the screen draws. It is never product data and nothing outside the kit's
 * screens imports it.
 */

import {
	type SampleRepo,
	sampleRepos,
	sampleTotals,
} from "../../../core-screens/kit-screens/fixtures/sample-repos";
import { repoHref } from "../../../core-screens/repo-name";
import type { CompareCandidate, CompareView } from "../../compare-model";

const byWeek = [...sampleRepos].sort(
	(a, b) => b.delta.week - a.delta.week || b.stars - a.stars,
);

export function sampleWeekRank(repo: SampleRepo): number {
	return byWeek.indexOf(repo) + 1;
}

export function sampleWeekGrowth(repo: SampleRepo): number {
	const start = repo.stars - repo.delta.week;
	return start > 0 ? (repo.delta.week / start) * 100 : 0;
}

/** The comparison of the repositories with these ids, in this order. */
export function compareFixtureView(ids: string[]): CompareView {
	const repos = ids.flatMap((id) => {
		const repo = sampleRepos.find((sample) => sample.id === id);
		return repo ? [repo] : [];
	});
	return {
		kind: "compare",
		repos: repos.map((repo) => ({
			id: repo.id,
			href: repoHref(repo.id),
			stars: repo.stars,
			gains: repo.delta,
			weekGrowth: sampleWeekGrowth(repo),
			weekRank: sampleWeekRank(repo),
			language: repo.language,
			topics: repo.topics,
			totals: sampleTotals(repo),
		})),
		endsOn: "2026-11-23T08:30:00+07:00",
		ranked: sampleRepos.length,
		candidates: compareFixtureCandidates(),
	};
}

/** The repositories the Add menu offers, best week first. */
function compareFixtureCandidates(): CompareCandidate[] {
	return byWeek.map((repo) => ({ id: repo.id, weekGain: repo.delta.week }));
}

export const compareFixtureTopThree = (): string[] =>
	byWeek.slice(0, 3).map((repo) => repo.id);
