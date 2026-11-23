import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";

export type Theme = "dark" | "light";
export type Locale = "vi" | "en";

const root = new URL("../../../", import.meta.url).pathname;

export const prototypeOrigin = `http://127.0.0.1:${process.env.PROTOTYPE_PORT ?? 4174}`;

const fontOrigin = "https://fonts.gstatic.com/av-fonts/";

/**
 * The approved design asks Google Fonts for its three families. Both sides of a comparison must
 * draw the same glyphs, so the request is answered with the product's own @font-face rules
 * (src/styles/fonts.css) whose files come from the Fontsource packages the product serves.
 */
function fontStylesheet(): string {
	return readFileSync(join(root, "src/styles/fonts.css"), "utf8").replace(
		/url\("(@fontsource-variable\/[^"]+)"\)/g,
		(_match, path: string) => `url("${fontOrigin}${path}")`,
	);
}

export type OpenPrototype = {
	/** How many font requests were answered from the product's own files. */
	fontRequests: () => number;
};

export type PrototypeOptions = {
	/** The route after `#`, such as `kit`. */
	hash: string;
	theme: Theme;
	locale: Locale;
	/** `reduce` sets the in-app reduced-motion setting. */
	motion?: "auto" | "reduce";
	/** Signed-in role for a screen that needs one; the prototype's own session keys. */
	session?: { role: "member" | "admin"; provider?: string };
	/** A selector that must be visible before the page counts as ready. */
	ready: string;
	/** Keep the prototype's top bar, sidebar and tab bar visible: the shell is what is compared. */
	showChrome?: boolean;
	/**
	 * Freeze what the prototype simulates: its clock stands at the design's moment (23 Nov 2026,
	 * 08:30 in Ho Chi Minh City) and its simulated live updates stop, so a screen reads the same
	 * on every run.
	 */
	freeze?: boolean;
};

/** The moment the prototype's sample data is written against. */
export const prototypeAnchor = new Date("2026-11-23T08:30:00+07:00");

/**
 * The prototype's own control strip is not part of the design being compared, and its fixed
 * shell (top bar, sidebar, tab bar) would be drawn over the middle of a full-page capture. They
 * are hidden, not removed, so the page keeps the space they reserve and every section keeps
 * its position.
 */
const hideProtoControl = ".proto { display: none !important; }";
const hideChrome =
	".topbar, .sidebar, .tabbar { visibility: hidden !important; }";

export async function openPrototype(
	page: Page,
	options: PrototypeOptions,
): Promise<OpenPrototype> {
	let fontRequests = 0;
	// Registered first, so the font routes below (registered later) take precedence over it.
	// Any other third-party request is blocked, so a run never depends on the network.
	await page.route(
		(url) => !["127.0.0.1", "localhost"].includes(url.hostname),
		(route) => route.abort(),
	);
	await page.route("https://fonts.googleapis.com/**", (route) => {
		fontRequests++;
		return route.fulfill({
			status: 200,
			contentType: "text/css; charset=utf-8",
			body: fontStylesheet(),
		});
	});
	await page.route(`${fontOrigin}**`, (route) => {
		fontRequests++;
		const path = decodeURIComponent(
			new URL(route.request().url()).pathname.replace("/av-fonts/", ""),
		);
		return route.fulfill({
			status: 200,
			contentType: "font/woff2",
			body: readFileSync(join(root, "node_modules", path)),
		});
	});

	await page.addInitScript((init: PrototypeOptions) => {
		const set = (key: string, value: unknown) =>
			window.localStorage.setItem(`av-v2-${key}`, JSON.stringify(value));
		set("theme", init.theme);
		set("locale", init.locale);
		set("motion", init.motion ?? "auto");
		if (init.session) set("session", init.session);
		set("proto-open", false);
	}, options);

	// Date.now() is fixed before any script runs, so the prototype's clock starts at the anchor
	// and stays there, while timers keep running and its screens still load.
	if (options.freeze) await page.clock.setFixedTime(prototypeAnchor);
	await page.goto(`${prototypeOrigin}/index.html#${options.hash}`);
	await page.addStyleTag({
		content: options.showChrome
			? hideProtoControl
			: `${hideProtoControl} ${hideChrome}`,
	});
	await page.locator(options.ready).first().waitFor({ state: "visible" });
	if (options.freeze) {
		await page.evaluate(() => {
			(
				window as unknown as { AVApp?: { live?: { stop?: () => void } } }
			).AVApp?.live?.stop?.();
		});
	}
	await page.evaluate(() => document.fonts.ready);
	return { fontRequests: () => fontRequests };
}
