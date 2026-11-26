import { useState } from "react";
import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { getLocale } from "#/i18n/paraglide/runtime.js";
import { feedFixtureItems } from "../../feed/kit-screens/fixtures/feed-items";
import { fold, tokensOf } from "../highlight";
import type { SearchType, SearchView } from "../model";
import { SearchScreen } from "../search-screen";
import {
	searchFixtureDigests,
	searchFixtureRepos,
} from "./fixtures/search-sources";

/** Sample matches: every word of the query must appear in the folded text. */
function matches(query: string, ...fields: string[]): boolean {
	const text = fold(fields.join(" "));
	return tokensOf(query).every((token) => text.includes(token));
}

function sampleView(query: string): SearchView | null {
	if (!query.trim()) return null;
	const pick = (texts: { vi: string; en: string }) =>
		getLocale() === "vi" ? texts.vi : texts.en;
	return {
		query,
		repos: searchFixtureRepos
			.filter((repo) =>
				matches(query, repo.id, repo.description.vi, repo.description.en),
			)
			.map((repo) => ({
				id: repo.id,
				href: `/repos/${repo.id}`,
				description: pick(repo.description),
				weekGain: repo.weekGain,
			})),
		news: feedFixtureItems()
			.filter((item) =>
				matches(query, item.title, item.excerpt, item.source.name),
			)
			.map((item) => ({
				id: item.id,
				href: `/feed/${item.id}`,
				title: item.title,
				language: item.language,
				sourceName: item.source.name,
				publishedAt: item.publishedAt,
			})),
		digests: searchFixtureDigests
			.filter((digest) =>
				matches(query, digest.headline.vi, digest.headline.en, digest.date),
			)
			.map((digest) => ({
				date: digest.date,
				href: `/digest/${digest.date}`,
				headline: pick(digest.headline),
			})),
	};
}

function SearchKitScreen() {
	const [query, setQuery] = useState("uv");
	const [type, setType] = useState<SearchType>("all");
	return (
		<SearchScreen
			query={query}
			type={type}
			view={sampleView(query)}
			onQueryChange={setQuery}
			onTypeChange={setType}
		/>
	);
}

export const kitScreen: KitScreenEntry = {
	id: "search",
	area: "search",
	order: 10,
	titleKey: m.common_route_search,
	prototypeHash: "search?q=uv",
	prototypeRole: "guest",
	layout: "app",
	dataStage: m.core_stage_6,
	Screen: SearchKitScreen,
};
