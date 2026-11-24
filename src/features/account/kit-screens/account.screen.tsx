import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { AccountPageView } from "../account-view";
import { sampleAccount, sampleUnread } from "./fixtures/account-sample";

const noop = () => {};

export const kitScreen: KitScreenEntry = {
	id: "account",
	area: "account",
	order: 50,
	titleKey: m.common_route_account,
	prototypeHash: "account",
	prototypeRole: "member",
	layout: "app",
	Screen: () => (
		<AccountPageView
			view={sampleAccount}
			unread={sampleUnread}
			onSaveProfile={noop}
			onChangeEmail={noop}
			onConnect={noop}
			onDisconnect={noop}
			onSignOutDevice={noop}
			onSignOutOthers={noop}
		/>
	),
};
