import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	cookieName,
	getLocale,
	type Locale,
	overwriteGetLocale,
} from "#/i18n/paraglide/runtime.js";
import { pinRenderedLocale } from "#/lib/locale/rendered-locale";

// The page as a reload leaves it when the request went out with the old cookie: the server
// rendered <html lang="vi"> while the browser's cookie already says English.
function stubDocument(lang: string, cookie: string): void {
	vi.stubGlobal("document", { documentElement: { lang }, cookie });
}

describe("pinRenderedLocale", () => {
	let original: () => Locale;

	beforeEach(() => {
		original = getLocale;
	});

	afterEach(() => {
		overwriteGetLocale(original);
		vi.unstubAllGlobals();
	});

	it("reads the cookie by default, which is what makes the stale page disagree with itself", () => {
		stubDocument("vi", `${cookieName}=en`);
		expect(getLocale()).toBe("en");
	});

	it("keeps the language the server rendered when the cookie says another", () => {
		stubDocument("vi", `${cookieName}=en`);
		pinRenderedLocale();
		expect(getLocale()).toBe("vi");
	});

	it("keeps the rendered language for the life of the page, even after a later cookie write", () => {
		stubDocument("en", `${cookieName}=en`);
		pinRenderedLocale();
		stubDocument("en", `${cookieName}=vi`);
		expect(getLocale()).toBe("en");
	});

	it("leaves the default in place for a document language that is not one of ours", () => {
		stubDocument("fr", `${cookieName}=en`);
		pinRenderedLocale();
		expect(getLocale()).toBe("en");
	});

	it("does nothing on the server, where there is no document", () => {
		pinRenderedLocale();
		expect(getLocale).toBe(original);
	});
});
