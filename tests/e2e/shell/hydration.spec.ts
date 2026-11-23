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
