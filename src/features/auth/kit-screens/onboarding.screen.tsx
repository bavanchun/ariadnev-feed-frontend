import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { OnboardingStepper } from "../onboarding-stepper";
import { sampleOnboardingOptions } from "./fixtures/onboarding-sample";

export const kitScreen: KitScreenEntry = {
	id: "onboarding",
	area: "auth",
	order: 60,
	titleKey: m.common_route_onboarding,
	prototypeHash: "onboarding",
	prototypeRole: "member",
	layout: "bare",
	Screen: () => (
		<OnboardingStepper
			options={sampleOnboardingOptions()}
			onFinish={() => {}}
		/>
	),
};
