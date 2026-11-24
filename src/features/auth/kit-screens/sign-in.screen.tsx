import { AppLink } from "#/app/app-link";
import type { KitScreenEntry } from "#/app/kit-screens/types";
import { ButtonLink } from "#/features/landing/button-link";
import {
	sampleBoard,
	sampleDigest,
} from "#/features/landing/kit-screens/fixtures/landing-sample";
import { RankingBoard } from "#/features/landing/ranking-board";
import { m } from "#/i18n/paraglide/messages.js";
import { AuthFrame, AuthHead } from "../auth-frame";
import { DigestLine, SignInAside } from "../sign-in-aside";
import { SignInCard } from "../sign-in-card";
import { pretendToSend } from "./fixtures/onboarding-sample";

function SignInSample() {
	return (
		<AuthFrame
			aside={
				<SignInAside
					board={<RankingBoard view={sampleBoard()} compact />}
					digest={<DigestLine view={sampleDigest()} />}
				/>
			}
			actions={
				<ButtonLink variant="ghost" size="sm" href="/sign-up">
					{m.common_route_sign_up()}
				</ButtonLink>
			}
		>
			<AuthHead title={m.auth_sign_in_h1()} sub={m.auth_sign_in_sub()} />
			<SignInCard
				returnTo={null}
				onProvider={() => {}}
				onSubmit={pretendToSend}
			/>
			<p className="au-alt">
				<span>{m.auth_sign_in_no_account()}</span>
				<AppLink href="/sign-up">{m.auth_sign_in_create()}</AppLink>
			</p>
		</AuthFrame>
	);
}

export const kitScreen: KitScreenEntry = {
	id: "sign-in",
	area: "auth",
	order: 10,
	titleKey: m.common_route_sign_in,
	prototypeHash: "sign-in",
	prototypeRole: "guest",
	layout: "bare",
	Screen: SignInSample,
};
