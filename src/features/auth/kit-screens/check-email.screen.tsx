import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { CheckEmailScreen } from "../flow-screens";
import { pretendToSend } from "./fixtures/onboarding-sample";

/** The address the prototype's check-email screen is opened with in the comparison. */
export const sampleEmail = "minh.tran@example.vn";

export const kitScreen: KitScreenEntry = {
	id: "check-email",
	area: "auth",
	order: 30,
	titleKey: m.common_route_check_email,
	prototypeHash: "check-email",
	prototypeRole: "guest",
	layout: "bare",
	Screen: () => (
		<CheckEmailScreen
			email={sampleEmail}
			mode="verify"
			onOpen={() => {}}
			onResend={pretendToSend}
			onUseOther={() => {}}
		/>
	),
};
