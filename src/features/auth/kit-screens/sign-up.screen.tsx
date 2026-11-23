import { AppLink } from "#/app/app-link";
import type { KitScreenEntry } from "#/app/kit-screens/types";
import { ButtonLink } from "#/features/landing/button-link";
import { m } from "#/i18n/paraglide/messages.js";
import { AuthFrame, AuthHead } from "../auth-frame";
import { SignUpCard } from "../sign-up-card";
import { pretendToSend } from "./fixtures/onboarding-sample";

function SignUpSample() {
	return (
		<AuthFrame
			actions={
				<ButtonLink variant="ghost" size="sm" href="/sign-in">
					{m.common_top_sign_in()}
				</ButtonLink>
			}
		>
			<AuthHead title={m.auth_sign_up_h1()} sub={m.auth_sign_up_sub()} />
			<SignUpCard onProvider={() => {}} onSubmit={pretendToSend} />
			<p className="au-alt">
				<span>{m.auth_sign_up_have()}</span>
				<AppLink href="/sign-in">{m.auth_sign_up_sign_in()}</AppLink>
			</p>
		</AuthFrame>
	);
}

export const kitScreen: KitScreenEntry = {
	id: "sign-up",
	area: "auth",
	order: 20,
	titleKey: m.common_route_sign_up,
	prototypeHash: "sign-up",
	prototypeRole: "guest",
	layout: "bare",
	Screen: SignUpSample,
};
