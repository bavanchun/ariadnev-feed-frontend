import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

// A visitor whose browser is English and who has no language cookie. The server picks the
// locale from Accept-Language and the browser from its own language list; both must agree, or
// React reports a hydration mismatch and the page flips language after load.
test.use({ locale: "en-US" });

for (const path of ["/", "/kit"]) {
	test(`${path} renders and hydrates in English with no cookie and no hydration warning`, async ({
		page,
		context,
	}) => {
		expect(await context.cookies()).toEqual([]);
		const problems: string[] = [];
		page.on("console", (message) => {
			if (["error", "warning"].includes(message.type())) {
				problems.push(message.text());
			}
		});
		page.on("pageerror", (error) => problems.push(error.message));

		const response = await page.goto(path);
		const serverLang = /<html[^>]*\slang="(\w+)"/.exec(
			(await response?.text()) ?? "",
		)?.[1];
		expect(serverLang).toBe("en");
		const before = await page.evaluate(() => document.documentElement.lang);
		await waitForHydration(page);
		const after = await page.evaluate(() => document.documentElement.lang);

		expect(before).toBe("en");
		expect(after).toBe("en");
		expect(
			problems.filter((text) => !/Failed to load resource/.test(text)),
		).toEqual([]);
	});
}

// The server draws the page at one moment and the browser hydrates it at another, a minute or
// more later when a page is slow to arrive. Anything on the page that shows the time must not
// make React throw the server markup away: it would rebuild every control on the page after the
// visitor could already press one, and the press would be lost.
test("/kit keeps its server markup when the browser's clock is minutes ahead of the server's", async ({
	page,
}) => {
	const problems: string[] = [];
	page.on("console", (message) => {
		if (message.type() === "error") problems.push(message.text());
	});
	page.on("pageerror", (error) => problems.push(error.message));
	await page.clock.setFixedTime(new Date(Date.now() + 10 * 60_000));

	const response = await page.goto("/kit");
	const served = /Snapshot of \/sample at (\d\d:\d\d)/.exec(
		(await response?.text()) ?? "",
	)?.[1];
	expect(served).toBeTruthy();
	await waitForHydration(page);
	// The error sample shows when it was drawn. Once its own button belongs to React, that
	// part of the page has been hydrated, with or without a mismatch to report.
	await page.waitForFunction(() => {
		const button = document.querySelector("[data-sample=error] button");
		return (
			button !== null &&
			Object.keys(button).some((key) => key.startsWith("__reactProps"))
		);
	});
	// React keeps the text it was served; a rebuilt part of the page would show the browser's time.
	await expect(
		page.locator("[data-sample=error] .sx-figure__head span").first(),
	).toHaveText(`Snapshot of /sample at ${served}`);
	expect(
		problems.filter((text) => !/Failed to load resource/.test(text)),
	).toEqual([]);
});
