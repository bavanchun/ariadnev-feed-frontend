import { test } from "@playwright/test";
import { compareWithPrototype } from "../support/compare";

// Runs only in the `signed-in-visual` project, which signs in against a local backend. The live
// /home route shows each tile's designed unavailable state until its API exists, so the board
// is compared with the prototype's `#home` by its frame: the greeting, the date and the board's
// own tile borders. Names, times and every tile's content differ on purpose and are hidden, not
// painted; the populated board is compared in the home sample screen of the default suite.

for (const theme of ["dark", "light"] as const) {
	test(`the signed-in home page keeps the prototype's header and board frame in ${theme}`, async ({
		page,
	}) => {
		await compareWithPrototype({
			page,
			productPath: "/home",
			prototypeHash: "home",
			region: { product: ".page-header", prototype: ".page-header" },
			viewport: "desktop",
			theme,
			locale: "vi",
			target: "home-screen-view",
			session: { role: "member" },
			freeze: true,
			masks: [
				{
					reason:
						"the signed-in person, the date and the freshness note differ from the prototype's sample member",
					hide: true,
					product: [".page-header__text"],
					prototype: [".page-header__text"],
				},
			],
		});
	});
}
