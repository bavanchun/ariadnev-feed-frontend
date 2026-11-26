import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { CollectionPage } from "../collection-view";
import { sampleCollection } from "./fixtures/collection-sample";

const noop = () => {};

export const kitScreen: KitScreenEntry = {
	id: "collection",
	area: "account",
	order: 30,
	titleKey: m.common_route_collection,
	prototypeHash: "collection-local-ai",
	prototypeRole: "member",
	layout: "app",
	Screen: () => (
		<CollectionPage
			view={sampleCollection}
			onEdit={noop}
			onDelete={noop}
			onShareToggle={noop}
			onShareRotate={noop}
			onAddRepos={noop}
			onReorder={noop}
			onRemoveRepo={noop}
			onUndoRemoveRepo={noop}
		/>
	),
};
