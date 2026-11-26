import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { KeysPage } from "../keys-view";
import { sampleUnread } from "./fixtures/account-sample";
import { sampleKeys, sampleSecret } from "./fixtures/keys-sample";

const sampleSecretResult = async () => ({ secret: sampleSecret });

export const kitScreen: KitScreenEntry = {
	id: "account-api-keys",
	area: "account",
	order: 70,
	titleKey: m.common_route_account_keys,
	prototypeHash: "account-keys",
	prototypeRole: "member",
	layout: "app",
	Screen: () => (
		<KeysPage
			view={sampleKeys}
			unread={sampleUnread}
			onCreate={sampleSecretResult}
			onRotate={sampleSecretResult}
			onRevoke={() => {}}
		/>
	),
};
