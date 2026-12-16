/*
 * Sample content for /kit/screens: documentation that turns the design's sample repositories
 * into one repository's screen. It is never product data and nothing outside the kit's screens
 * imports it.
 */

import { getLocale } from "#/i18n/paraglide/runtime.js";
import {
	type SampleRepo,
	samplePreviousRanks,
	sampleRepos,
	sampleTotals,
	sampleWeekRankHistory,
} from "../../../core-screens/kit-screens/fixtures/sample-repos";
import { repoHref } from "../../../core-screens/repo-name";
import { feedFixtureItems } from "../../../feed/kit-screens/fixtures/feed-items";
import type { RelatedRepoView, RepositoryView } from "../../repo-model";

const byWeek = [...sampleRepos].sort(
	(a, b) => b.delta.week - a.delta.week || b.stars - a.stars,
);

/** The stories of the design's feed that mention each repository, best match first. */
const newsIds: Record<string, string[]> = {
	"astral-sh/uv": ["n3"],
	"ollama/ollama": ["n1", "n9"],
	"dotnet/aspire": ["n7", "n2"],
	"TanStack/router": ["n12"],
	"valkey-io/valkey": ["n7", "n5"],
	"biomejs/biome": ["n3"],
	"opentofu/opentofu": ["n10"],
	"grafana/grafana": ["n7"],
	"openiddict/openiddict-core": ["n2", "n7"],
	"shadcn-ui/ui": ["n5"],
	"browser-use/browser-use": ["n1", "n9"],
};

/** Repositories that share topics (two points each) or the language (one), best week first. */
function related(repo: SampleRepo): SampleRepo[] {
	const score = (other: SampleRepo) =>
		other.topics.filter((topic) => repo.topics.includes(topic)).length * 2 +
		(other.language === repo.language ? 1 : 0);
	return sampleRepos
		.filter((other) => other.id !== repo.id && score(other) > 0)
		.sort((a, b) => score(b) - score(a) || b.delta.week - a.delta.week)
		.slice(0, 4);
}

/** The screen of the sample repository with this id, or null when there is none. */
export function repoFixtureView(id: string): RepositoryView | null {
	const repo = sampleRepos.find((sample) => sample.id === id);
	if (!repo) return null;
	const vi = getLocale() === "vi";
	const rankHistory = sampleWeekRankHistory(repo, 30);
	// Today's place is the live weekly rank, as in the badge.
	rankHistory[rankHistory.length - 1] = byWeek.indexOf(repo) + 1;
	const stories = feedFixtureItems();
	return {
		kind: "repository",
		id: repo.id,
		description: vi ? repo.description.vi : repo.description.en,
		language: repo.language,
		topics: repo.topics,
		stars: repo.stars,
		gains: repo.delta,
		totals: sampleTotals(repo),
		trackedSince: "2026-08-26",
		rank: {
			current: byWeek.indexOf(repo) + 1,
			previous: samplePreviousRanks("week").get(repo.id) ?? null,
			ranked: sampleRepos.length,
		},
		rankHistory,
		flow: repo.split.map(([added, removed]) => ({
			net: added - removed,
			added,
			removed,
		})),
		endsOn: "2026-11-23T08:30:00+07:00",
		updatedAt: "2026-11-23T08:30:00+07:00",
		snapshotAt: "2026-11-23T06:00:00+07:00",
		news: (newsIds[repo.id] ?? []).flatMap((storyId) => {
			const story = stories.find((item) => item.id === storyId);
			return story ? [story] : [];
		}),
		related: related(repo).map(
			(other): RelatedRepoView => ({
				id: other.id,
				href: repoHref(other.id),
				description: vi ? other.description.vi : other.description.en,
				weekGain: other.delta.week,
				totals: sampleTotals(other),
			}),
		),
	};
}

/** The same screen from a source that only measures each day's net change. */
export function repoNetFlowFixtureView(id: string): RepositoryView | null {
	const view = repoFixtureView(id);
	if (!view) return null;
	return {
		...view,
		// Every seventh day loses stars, so the drawing shows bars both ways.
		flow: view.flow.map(({ net }, day) => ({
			net: net !== null && day % 7 === 3 ? -Math.round(net / 4) : net,
		})),
		news: [],
	};
}

/** How many days the recently tracked sample repository has been tracked. */
const shortHistoryDays = 12;

/** A repository tracked for a few days: no month figures yet and a short history. */
export function repoShortHistoryFixtureView(id: string): RepositoryView | null {
	const view = repoNetFlowFixtureView(id);
	if (!view) return null;
	const since = <T>(values: T[]) =>
		values.map((value, day) =>
			day < values.length - shortHistoryDays ? null : value,
		);
	return {
		...view,
		gains: { ...view.gains, month: null },
		totals: since(view.totals),
		trackedSince: "2026-11-12",
		rankHistory: since(view.rankHistory),
		flow: view.flow.slice(-shortHistoryDays),
		related: view.related.map((repo) => ({
			...repo,
			totals: since(repo.totals),
		})),
	};
}
