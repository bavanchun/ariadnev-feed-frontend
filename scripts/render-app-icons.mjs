// Renders the brand mark to the PNG sizes the web manifest and iOS need, into public/icons/.
// The PNGs are committed; run this again only when the mark or the brand colour changes:
//   node scripts/render-app-icons.mjs
// The colours are read from the dark theme in src/styles/tokens.css, and the mark is the one in
// src/components/ui/display/brand-mark.tsx (a 28 x 28 box).
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = await readFile(join(root, "src/styles/tokens.css"), "utf8");
const dark = css.slice(css.indexOf('[data-theme="dark"] {'));

function token(name) {
	const found = new RegExp(`${name}:\\s*([^;]+);`).exec(dark);
	if (!found) throw new Error(`Token ${name} not found in the dark theme.`);
	return found[1].trim();
}

const brand = token("--brand");
const onBrand = token("--on-brand");

const glyph = `
	<path d="M7 18.5 11.6 13.6l3.6 3.3L21 10" fill="none" stroke="${onBrand}"
		stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
	<circle cx="21" cy="10" r="2" fill="${onBrand}"/>`;

// "any": the rounded mark on a transparent page.
const rounded = `<rect width="28" height="28" rx="8" fill="${brand}"/>${glyph}`;
// "maskable" and the home screen icon: the brand colour to the edge, the glyph inside the safe
// zone, because the system cuts its own shape out of the square.
const full = `<rect width="28" height="28" fill="${brand}"/>
	<g transform="translate(14 14) scale(1.2) translate(-14 -14)">${glyph}</g>`;

const targets = [
	{ file: "icon-192.png", size: 192, body: rounded },
	{ file: "icon-512.png", size: 512, body: rounded },
	{ file: "icon-maskable-512.png", size: 512, body: full },
	{ file: "apple-touch-icon.png", size: 180, body: full },
];

const out = join(root, "public/icons");
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
try {
	for (const { file, size, body } of targets) {
		const page = await browser.newPage({
			viewport: { width: size, height: size },
		});
		await page.setContent(
			`<style>html,body{margin:0;background:transparent}svg{display:block}</style>
			<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="${size}" height="${size}">${body}</svg>`,
		);
		await writeFile(
			join(out, file),
			await page.screenshot({ omitBackground: true }),
		);
		await page.close();
	}
} finally {
	await browser.close();
}
console.log(`Wrote ${targets.length} icons to public/icons/`);
