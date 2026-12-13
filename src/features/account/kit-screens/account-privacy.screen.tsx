import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { PrivacyPage } from "../privacy-view";
import { sampleUnread } from "./fixtures/account-sample";
import { samplePrivacy } from "./fixtures/privacy-sample";

export const kitScreen: KitScreenEntry = {
	id: "account-privacy",
	area: "account",
	order: 90,
	titleKey: m.common_route_account_privacy,
	prototypeHash: "account-privacy",
	prototypeRole: "member",
	layout: "app",
	Screen: () => {
		const view = samplePrivacy();
		return (
			<PrivacyPage
				view={view}
				unread={sampleUnread}
				onGrant={() => {}}
				onWithdraw={async () => {
					const last = view.history[view.history.length - 2];
					if (!last?.receipt) throw new Error("No sample receipt");
					return last.receipt;
				}}
				onExport={async () => ({
					name: "ariadnevfeed-minhanh.json",
					text: "{}",
					at: new Date().toISOString(),
				})}
				onDeleteAccount={() => {}}
			/>
		);
	},
};
