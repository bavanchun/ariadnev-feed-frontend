import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { ForgotPasswordScreen } from "../flow-screens";
import { pretendToSend } from "./fixtures/onboarding-sample";

export const kitScreen: KitScreenEntry = {
	id: "forgot-password",
	area: "auth",
	order: 40,
	titleKey: m.common_route_forgot_password,
	prototypeHash: "forgot-password",
	prototypeRole: "guest",
	layout: "bare",
	Screen: () => (
		<ForgotPasswordScreen
			returnTo={null}
			onSubmit={pretendToSend}
			onOpenLink={() => {}}
			onResend={pretendToSend}
		/>
	),
};
