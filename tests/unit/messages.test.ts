import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

// Catalogues are split by area so parallel work never edits the same file. Paraglide merges
// the files on import and a duplicated key silently takes the last file's value, so this
// test forbids duplicates and keeps both languages in step.

const root = new URL("../../", import.meta.url).pathname;
const settings = JSON.parse(
	readFileSync(join(root, "project.inlang/settings.json"), "utf8"),
) as {
	locales: string[];
	"plugin.inlang.messageFormat": { pathPattern: string[] };
};
const locales = settings.locales;
const patterns = settings["plugin.inlang.messageFormat"].pathPattern;

type Catalogue = {
	area: string;
	locale: string;
	messages: [string, unknown][];
};

const catalogues: Catalogue[] = patterns.flatMap((pattern) =>
	locales.map((locale) => {
		const path = join(root, pattern.replace("{locale}", locale));
		const json = JSON.parse(readFileSync(path, "utf8")) as Record<
			string,
			unknown
		>;
		return {
			area: pattern.split("/").at(-2) as string,
			locale,
			messages: Object.entries(json).filter(([key]) => !key.startsWith("$")),
		};
	}),
);

const areas = [...new Set(catalogues.map((catalogue) => catalogue.area))];
const prefixOf = (area: string) => `${area.replaceAll("-", "_")}_`;

describe("message catalogues", () => {
	it("list every area once, in every locale", () => {
		expect(areas).toEqual([
			"common",
			"kit",
			"ui-inputs",
			"ui-overlays",
			"ui-display",
			"charts",
			"palette",
			"landing",
			"auth",
			"core",
			"home",
			"account",
			"admin",
			"pwa",
		]);
		expect(catalogues).toHaveLength(areas.length * locales.length);
	});

	it("define the same keys in both locales, area by area", () => {
		for (const area of areas) {
			const keys = locales.map((locale) =>
				catalogues
					.find((c) => c.area === area && c.locale === locale)
					?.messages.map(([key]) => key)
					.sort(),
			);
			for (const other of keys.slice(1)) expect(other, area).toEqual(keys[0]);
		}
	});

	it("define no key in two files", () => {
		for (const locale of locales) {
			const seen = new Map<string, string>();
			for (const catalogue of catalogues.filter((c) => c.locale === locale)) {
				for (const [key] of catalogue.messages) {
					expect(
						seen.get(key),
						`${key} is in ${seen.get(key)} and ${catalogue.area}`,
					).toBeUndefined();
					seen.set(key, catalogue.area);
				}
			}
		}
	});

	it("start every key with its area prefix, in snake_case", () => {
		for (const { area, messages } of catalogues) {
			for (const [key] of messages) {
				expect(key.startsWith(prefixOf(area)), `${key} in ${area}`).toBe(true);
				expect(key, `${key} in ${area}`).toMatch(
					/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/,
				);
			}
		}
	});

	it("hold no empty value", () => {
		for (const { area, locale, messages } of catalogues) {
			for (const [key, value] of messages) {
				expect(typeof value, `${area}/${locale}/${key}`).toBe("string");
				expect((value as string).trim(), `${area}/${locale}/${key}`).not.toBe(
					"",
				);
			}
		}
	});

	it("keep the common area populated", () => {
		const common = catalogues.filter((c) => c.area === "common");
		for (const catalogue of common) {
			expect(catalogue.messages.length).toBeGreaterThan(0);
		}
	});
});

describe("catalogue files", () => {
	it("sit in a folder named after their area", () => {
		for (const pattern of patterns) {
			expect(dirname(pattern)).toMatch(/^\.\/src\/i18n\/messages\/[a-z-]+$/);
		}
	});
});
