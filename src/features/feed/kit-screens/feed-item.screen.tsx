import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { FeedItemDetail } from "../feed-item-detail";
import { feedFixtureItems } from "./fixtures/feed-items";

function FeedItemKitScreen() {
	const [first] = feedFixtureItems();
	if (!first) return null;
	return <FeedItemDetail item={first} backHref="/kit/screens/feed" />;
}

export const kitScreen: KitScreenEntry = {
	id: "feed-item",
	area: "feed",
	order: 20,
	titleKey: m.common_route_feed,
	prototypeHash: "feed?item=n1",
	prototypeRole: "guest",
	layout: "app",
	dataStage: m.core_stage_feed,
	Screen: FeedItemKitScreen,
};
