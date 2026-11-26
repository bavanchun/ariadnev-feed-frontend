import { useState } from "react";
import type { KitScreenEntry } from "#/app/kit-screens/types";
import { sourceColour } from "#/components/ui/display/colour-policy";
import { m } from "#/i18n/paraglide/messages.js";
import type { FeedFilterState, FeedScope, FilterOption } from "../feed-filters";
import { FeedScreen } from "../feed-screen";
import type { FeedItemView } from "../model";
import { feedFixtureItems } from "./fixtures/feed-items";

const none: FeedFilterState = { topics: [], sources: [], language: "" };

const sourceOptions = (items: FeedItemView[]): FilterOption[] => {
	const seen = new Map<string, FilterOption>();
	for (const item of items) {
		seen.set(item.source.kind ?? item.source.name, {
			value: item.source.kind ?? item.source.name,
			label: item.source.name,
			colour: sourceColour(item.source.kind ?? ""),
		});
	}
	return [...seen.values()];
};

function FeedKitScreen() {
	const [scope, setScope] = useState<FeedScope>("all");
	const [filters, setFilters] = useState(none);
	const items = feedFixtureItems();
	const topics = [...new Set(items.flatMap((item) => item.topics ?? []))];
	const shown = items.filter(
		(item) =>
			(filters.topics.length === 0 ||
				item.topics?.some((topic) => filters.topics.includes(topic))) &&
			(filters.sources.length === 0 ||
				filters.sources.includes(item.source.kind ?? item.source.name)) &&
			(filters.language === "" || item.language === filters.language),
	);
	return (
		<FeedScreen
			items={shown}
			hrefFor={() => "/kit/screens/feed-item"}
			onClearFilters={() => setFilters(none)}
			filters={{
				scope,
				onScopeChange: setScope,
				filters,
				onFiltersChange: setFilters,
				options: {
					topics: topics.map((label) => ({ value: label, label })),
					sources: sourceOptions(items),
					languages: [
						{ value: "vi", label: m.core_lang_vi() },
						{ value: "en", label: m.core_lang_en() },
					],
				},
			}}
		/>
	);
}

export const kitScreen: KitScreenEntry = {
	id: "feed",
	area: "feed",
	order: 10,
	titleKey: m.common_route_feed,
	prototypeHash: "feed",
	prototypeRole: "guest",
	layout: "app",
	dataStage: m.core_stage_feed,
	Screen: FeedKitScreen,
};
