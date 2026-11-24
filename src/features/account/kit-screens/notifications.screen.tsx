import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { NotificationsPage } from "../notifications-view";
import { sampleNotifications } from "./fixtures/notifications-sample";

const noop = () => {};

export const kitScreen: KitScreenEntry = {
	id: "notifications",
	area: "account",
	order: 100,
	titleKey: m.common_route_notifications,
	prototypeHash: "notifications",
	prototypeRole: "member",
	layout: "app",
	Screen: () => (
		<NotificationsPage
			view={sampleNotifications}
			onMarkRead={noop}
			onMarkAllRead={noop}
		/>
	),
};
