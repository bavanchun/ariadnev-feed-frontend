import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { CollectionsPage } from "../collections-view";
import { sampleCollections } from "./fixtures/collections-sample";

const noop = () => {};

export const kitScreen: KitScreenEntry = {
	id: "collections",
	area: "account",
	order: 20,
	titleKey: m.common_route_collections,
	prototypeHash: "collections",
	prototypeRole: "member",
	layout: "app",
	Screen: () => (
		<CollectionsPage
			view={sampleCollections}
			onCreate={noop}
			onEdit={noop}
			onShare={noop}
			onDelete={noop}
		/>
	),
};
