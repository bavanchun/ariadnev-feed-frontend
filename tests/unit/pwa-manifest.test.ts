import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { themeColours } from "../../src/pwa/theme-colors";

const root = new URL("../../", import.meta.url).pathname;
const manifest = JSON.parse(
	readFileSync(join(root, "public/manifest.webmanifest"), "utf8"),
);
const tokens = readFileSync(join(root, "src/styles/tokens.css"), "utf8");

function pngSize(file: string): { width: number; height: number } {
	const bytes = readFileSync(file);
	return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe("the web manifest", () => {
	it("has the fields an installable app needs", () => {
		expect(manifest).toMatchObject({
			id: "/",
			name: "AriadnevFeed",
			start_url: "/",
			scope: "/",
			display: "standalone",
		});
		expect(manifest.short_name).toBeTruthy();
		expect(manifest.description).toBeTruthy();
	});

	it("takes its colours from the dark theme tokens", () => {
		const { dark } = themeColours(tokens);
		expect(manifest.background_color).toBe(dark);
		expect(manifest.theme_color).toBe(dark);
	});

	it("lists icons that exist at the sizes they claim, with a maskable one", () => {
		for (const icon of manifest.icons) {
			const file = join(root, "public", icon.src);
			expect(existsSync(file), icon.src).toBe(true);
			const [width] = icon.sizes.split("x").map(Number);
			expect(pngSize(file)).toEqual({ width, height: width });
		}
		const sizes = manifest.icons.map((icon: { sizes: string }) => icon.sizes);
		expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
		expect(
			manifest.icons.some(
				(icon: { purpose: string; sizes: string }) =>
					icon.purpose === "maskable" && icon.sizes === "512x512",
			),
		).toBe(true);
	});

	it("has the home screen icon for iOS", () => {
		expect(pngSize(join(root, "public/icons/apple-touch-icon.png"))).toEqual({
			width: 180,
			height: 180,
		});
	});
});

describe("the theme colours of the page head", () => {
	it("are read from both themes of the token file", () => {
		const { dark, light } = themeColours(tokens);
		expect(dark).toMatch(/^#[0-9a-f]{6}$/i);
		expect(light).toMatch(/^#[0-9a-f]{6}$/i);
		expect(dark).not.toBe(light);
	});
});
