import { test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";
import { waitForScreenSettled } from "./screen-settled";

// Every kit entry of the core screens, in both themes.
const entries = [
	["rankings", ".core-rank-table"],
	["rankings-collecting", ".core-rank .empty"],
	["repo-net-flow", ".core-related__row"],
	["repo-short-history", ".core-related__row"],
	["repo", ".core-related__row"],
	["feed", ".core-news"],
	["feed-item", ".core-item"],
	["search", ".core-sr__item"],
	["digest", ".core-edition"],
	["digest-day", ".core-edition"],
	["compare", ".core-cmp-table"],
] as const;

for (const theme of ["dark", "light"] as const) {
	for (const [id, ready] of entries) {
		test(`the ${id} sample screen has no accessibility violations in ${theme}`, async ({
			page,
			context,
			baseURL,
		}) => {
			await context.addCookies([
				{ name: "av-theme", value: theme, url: baseURL as string },
			]);
			await page.goto(`/kit/screens/${id}`);
			await page.locator(ready).first().waitFor();
			await waitForScreenSettled(page);
			await expectNoAxeViolations(page);
		});
	}
}
