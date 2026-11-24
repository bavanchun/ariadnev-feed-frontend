import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { ResetPasswordScreen } from "../flow-screens";
import { pretendToSend } from "./fixtures/onboarding-sample";

export const kitScreen: KitScreenEntry = {
	id: "reset-password",
	area: "auth",
	order: 50,
	titleKey: m.common_route_reset_password,
	prototypeHash: "reset-password?token=sample-reset",
	prototypeRole: "guest",
	layout: "bare",
	Screen: () => <ResetPasswordScreen onSubmit={pretendToSend} />,
};
