import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { SavedPage } from "../saved-view";
import { sampleSaved } from "./fixtures/saved-sample";

const noop = () => {};

export const kitScreen: KitScreenEntry = {
	id: "saved",
	area: "account",
	order: 10,
	titleKey: m.common_route_saved,
	prototypeHash: "saved",
	prototypeRole: "member",
	layout: "app",
	Screen: () => (
		<SavedPage
			view={sampleSaved}
			onRemove={noop}
			onUndoRemove={noop}
			onAddToCollection={noop}
			onCreateCollection={noop}
		/>
	),
};
