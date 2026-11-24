import type { Page } from "@playwright/test";
import { test } from "@playwright/test";
import type { Mask, ViewportName } from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import { compareKitScreen } from "../support/kit-screen";
import type { Locale } from "../support/prototype";
import type { ToleranceTarget } from "../visual/tolerances";

// The populated design of each landing and auth screen, shown by its kit entry, against the same
// prototype screen: the whole screen region, nothing clipped for data.

const themes = ["dark", "light"] as const;
const viewports: ViewportName[] = ["desktop", "phone"];

type Pair = [name: string, prototype: string, product: string];
const asPairs = (pairs: Pair[]): GeometryPair[] =>
	pairs.map(([name, prototype, product]) => ({ name, prototype, product }));
const same = (name: string, selector: string): Pair => [
	name,
	selector,
	selector,
];

const prototypeOnly: Mask = {
	reason:
		"The prototype's shortcuts block and its footer note belong to the prototype, not to the design.",
	hide: true,
	product: [],
	prototype: [
		".au-proto",
		".au-foot",
		".wl-foot__base > .wl-caption:first-child",
	],
};

const staticHeader = ".wi-head--sticky { position: static !important; }";
// The banner sits above the screen region, so on a phone it moves the sticky onboarding bar's
// place relative to the region; the design being compared has no banner.
const noBanner = ".kit-screen-banner { display: none !important; }";

const pending = {
	email: "minh.tran@example.vn",
	mode: "verify",
	// Long ago, so the resend wait is over and the button reads the same on both sides.
	sentAt: 0,
	resends: 0,
	return: null,
};

type Screen = {
	id: string;
	hash: string;
	role: "guest" | "member";
	target: ToleranceTarget;
	locales: Locale[];
	pairs: Pair[];
	prototypeSetup?: (page: Page) => Promise<void>;
};

const field = (name: string): Pair[] => [
	[`${name} field`, ".au-form .field", ".au-form .av-field"],
	[
		`${name} input`,
		'.au-form input[type="email"]',
		'.au-form input[type="email"]',
	],
];

const screens: Screen[] = [
	{
		id: "landing",
		hash: "welcome",
		role: "guest",
		target: "landing-screen",
		locales: ["vi", "en"],
		pairs: [
			same("hero heading", ".wl-h1"),
			same("rank row", ".wl-row"),
			same("feed row", ".wl-item"),
			same("tile frame", ".wl-tile"),
			same("code block", ".wl-code"),
			same("digest card", ".wl-digest"),
		],
	},
	{
		id: "sign-in",
		hash: "sign-in",
		role: "guest",
		target: "sign-in-screen",
		locales: ["vi"],
		pairs: [
			same("heading", ".au-h1"),
			same("card", ".au-card"),
			["provider buttons", ".au-provider", ".au-provider"],
			...field("email"),
		],
	},
	{
		id: "sign-up",
		hash: "sign-up",
		role: "guest",
		target: "sign-up-screen",
		locales: ["vi"],
		pairs: [
			same("heading", ".au-h1"),
			same("card", ".au-card"),
			same("terms", ".au-terms"),
			same("strength meter", ".au-meter"),
			same("rules", ".au-rules"),
			...field("email"),
		],
	},
	{
		id: "check-email",
		hash: "check-email",
		role: "guest",
		target: "check-email-screen",
		locales: ["vi"],
		pairs: [
			same("sent to", ".au-sentto"),
			same("mail message", ".au-mail__msg"),
			same("resend", ".au-resend"),
			same("tip", ".au-tip"),
		],
		prototypeSetup: async (page) => {
			await page.evaluate((value) => {
				sessionStorage.setItem("av-v2-wayin-pending", JSON.stringify(value));
				location.reload();
			}, pending);
			await page.locator(".au-sentto").waitFor();
			// The reload dropped the styles the comparison put on the page.
			await page.addStyleTag({
				content:
					".proto { display: none !important; } .topbar, .sidebar, .tabbar { visibility: hidden !important; }",
			});
		},
	},
	{
		id: "forgot-password",
		hash: "forgot-password",
		role: "guest",
		target: "forgot-password-screen",
		locales: ["vi"],
		pairs: [
			same("heading", ".au-h1"),
			same("card", ".au-card"),
			...field("email"),
		],
	},
	{
		id: "reset-password",
		hash: "reset-password?token=sample-reset",
		role: "guest",
		target: "reset-password-screen",
		locales: ["vi"],
		pairs: [
			same("heading", ".au-h1"),
			same("card", ".au-card"),
			same("strength meter", ".au-meter"),
		],
	},
	{
		id: "onboarding",
		hash: "onboarding",
		role: "member",
		target: "onboarding-screen",
		locales: ["vi"],
		pairs: [
			same("progress", ".ob-steps"),
			same("heading", ".ob-h1"),
			["topic chips", ".ob-chips .chip", ".ob-chips .av-chip"],
			same("preview", ".ob-preview"),
			same("actions", ".ob-actions"),
		],
	},
];

for (const screen of screens) {
	for (const viewport of viewports) {
		for (const theme of themes) {
			for (const locale of screen.locales) {
				test(`the ${screen.id} screen matches the prototype in ${theme} at ${viewport} in ${locale}`, async ({
					page,
				}) => {
					await compareKitScreen({
						page,
						screenId: screen.id,
						prototypeHash: screen.hash,
						role: screen.role,
						viewport,
						theme,
						locale,
						target: screen.target,
						pairs: asPairs(screen.pairs),
						mask: [prototypeOnly],
						prepare: {
							product: async (productPage) => {
								await productPage.addStyleTag({
									content: `${staticHeader} ${noBanner}`,
								});
							},
							prototype: async (prototypePage) => {
								await screen.prototypeSetup?.(prototypePage);
								await prototypePage.addStyleTag({ content: staticHeader });
								// The prototype's control strip is not part of the design: on a phone it
								// reserves space that the sticky onboarding bar would otherwise keep clear.
								await prototypePage.evaluate(() =>
									document.documentElement.style.setProperty(
										"--proto-band",
										"0px",
									),
								);
							},
						},
					});
				});
			}
		}
	}
}
