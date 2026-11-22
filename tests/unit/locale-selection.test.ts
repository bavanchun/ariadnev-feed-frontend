import { describe, expect, it } from "vitest";
import {
	baseLocale,
	cookieName,
	type Locale,
	shouldRedirect,
} from "#/i18n/paraglide/runtime.js";

// Picks the locale the same way the server middleware does for a request.
async function localeFor(headers: Record<string, string>): Promise<Locale> {
	const request = new Request("https://feed.example.test/", { headers });
	const decision = await shouldRedirect({ request });
	return decision.locale;
}

describe("locale selection from a request", () => {
	it("uses Vietnamese as the base locale", () => {
		expect(baseLocale).toBe("vi");
	});

	it("falls back to the base locale when the request carries no preference", async () => {
		expect(await localeFor({})).toBe("vi");
	});

	it("takes the locale from the cookie", async () => {
		expect(await localeFor({ cookie: `${cookieName}=en` })).toBe("en");
		expect(await localeFor({ cookie: `${cookieName}=vi` })).toBe("vi");
	});

	it("reads the cookie among other cookies", async () => {
		const cookie = `session_hint=abc; ${cookieName}=en; theme=dark`;
		expect(await localeFor({ cookie })).toBe("en");
	});

	it("prefers the cookie over the language header", async () => {
		const headers = {
			cookie: `${cookieName}=vi`,
			"accept-language": "en-US,en;q=0.9",
		};
		expect(await localeFor(headers)).toBe("vi");
	});

	it("takes the locale from the language header when there is no cookie", async () => {
		expect(await localeFor({ "accept-language": "en-US,en;q=0.9" })).toBe("en");
		expect(await localeFor({ "accept-language": "vi-VN" })).toBe("vi");
	});

	it("follows the quality weights of the language header", async () => {
		const header = "fr;q=0.9,en;q=0.8,vi;q=0.7";
		expect(await localeFor({ "accept-language": header })).toBe("en");
	});

	it("falls back to the base locale for languages that are not offered", async () => {
		expect(await localeFor({ "accept-language": "fr-FR,de;q=0.8" })).toBe("vi");
	});

	it("ignores a cookie holding an unknown locale", async () => {
		const headers = {
			cookie: `${cookieName}=xx`,
			"accept-language": "en",
		};
		expect(await localeFor(headers)).toBe("en");
	});
});
