import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { AccountPage } from "../account-page";
import { PreferencesExtras } from "../preferences-extras";
import { PreferencesPanel } from "../preferences-panel";
import { sampleUnread } from "./fixtures/account-sample";
import { samplePreferences } from "./fixtures/preferences-sample";

// The screen as a signed-in member sees it: the device settings, which work without a session,
// and the three panels the account will fill. Their writes change nothing here.
const noWrite = () => undefined;

function PreferencesKitScreen() {
	return (
		<AccountPage
			current="account-prefs"
			title={m.common_route_account_prefs()}
			lead={m.account_prefs_lead_full()}
			unread={sampleUnread}
		>
			<div className="acc-stack acc-panels">
				<PreferencesPanel />
				<PreferencesExtras
					view={samplePreferences()}
					handlers={{
						onFeedChange: noWrite,
						onFeedClear: noWrite,
						onDigestChange: noWrite,
						onCategoryChange: noWrite,
					}}
				/>
			</div>
		</AccountPage>
	);
}

export const kitScreen: KitScreenEntry = {
	id: "account-preferences",
	area: "account",
	order: 60,
	titleKey: m.common_route_account_prefs,
	prototypeHash: "account-prefs",
	prototypeRole: "member",
	layout: "app",
	Screen: PreferencesKitScreen,
};
