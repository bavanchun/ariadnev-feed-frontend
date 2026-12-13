import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { AiPage } from "../ai-view";
import { sampleUnread } from "./fixtures/account-sample";
import { sampleAi } from "./fixtures/ai-sample";

const noop = () => {};

export const kitScreen: KitScreenEntry = {
	id: "account-ai",
	area: "account",
	order: 80,
	titleKey: m.common_route_account_ai,
	prototypeHash: "account-ai",
	prototypeRole: "member",
	layout: "app",
	Screen: () => (
		<AiPage
			view={sampleAi}
			unread={sampleUnread}
			onSaveKey={noop}
			onTest={async () => ({
				ok: true,
				text: m.account_ai_ok({ model: "Claude Sonnet", ms: "640" }),
			})}
			onMakeDefault={noop}
			onRemove={noop}
			onFeature={noop}
		/>
	),
};
