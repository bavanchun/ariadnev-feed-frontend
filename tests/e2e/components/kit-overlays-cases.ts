import { type Page, test } from "@playwright/test";
import { duration } from "#/lib/motion/tokens";
import {
	compareWithPrototype,
	type Mask,
	type ViewportName,
	viewports,
} from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import type { Locale, Theme } from "../support/prototype";
import type { ToleranceTarget } from "../visual/tolerances";

// Each open layer of the product is compared with the same layer of the prototype's kit, opened
// by the same click, in one run. A floating layer (menu, popover, tooltip) is compared inside the
// demo it hangs from; a modal layer and the toasts are compared across the whole viewport with
// the page behind them hidden on both sides, so the page's own content (which each side lays out
// in its own frame) never counts as a difference of the layer. The cases are spread over three
// spec files by layer group, which keeps each file small enough for the shards to stay balanced.

export type Labels = Record<
	| "menu"
	| "popover"
	| "tooltip"
	| "dialog"
	| "confirm"
	| "sheet"
	| "neutral"
	| "pos"
	| "warn"
	| "neg"
	| "undo",
	string
>;

export const labels: Record<Locale, Labels> = {
	vi: {
		menu: "Mở menu",
		popover: "Mở popover",
		tooltip: "Tooltip hiện khi di chuột hoặc khi tiêu điểm bằng bàn phím",
		dialog: "Mở hộp thoại",
		confirm: "Thu hồi khoá",
		sheet: "Mở bảng bên",
		neutral: "Toast",
		pos: "Thành công",
		warn: "Cảnh báo",
		neg: "Lỗi",
		undo: "Có hoàn tác",
	},
	en: {
		menu: "Open menu",
		popover: "Open popover",
		tooltip: "Tooltips show on hover or keyboard focus",
		dialog: "Open dialog",
		confirm: "Revoke key",
		sheet: "Open sheet",
		neutral: "Toast",
		pos: "Success",
		warn: "Warning",
		neg: "Error",
		undo: "With undo",
	},
};

/** The demo the floating layers hang from: the one with the static menu, on both sides. */
export const layerDemo = ".kit-demo:has(.kit-static-menu)";

export const same = (name: string, selector: string): GeometryPair => ({
	name,
	prototype: selector,
	product: selector,
});

/**
 * The static menu beside the demos blurs a plain black page, which paints nothing, but the blur
 * makes Chromium rasterise its text a pixel lower in one page than in the other when a layer is
 * open next to it. The blur of every real layer is compared in the dialog, sheet and toast cases.
 */
const noStaticBlur =
	".kit-static-menu { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }";

/**
 * The prototype places a floating layer in viewport coordinates when it opens and keeps it
 * there, while a comparison reads the page from the top. So the demo is brought to the top of
 * the page on both sides (everything above and below it is hidden), where scrolling to the top
 * moves nothing, and given room below the trigger row for the menu to fit in the region.
 */
const demoAtTop = {
	product: `.kit-frame .page-header, .kit-banner, .kit-nav, .kit-section:not(#kit-overlays-layers), .kit-section__head, .kit-sub:has(.kit-static-menu) .kit-sub__head { display: none !important; }
${layerDemo} { min-height: 560px; }
${noStaticBlur}`,
	prototype: `.page-header, .kit-nav, .kit-section:not(#kit-components), #kit-components .kit-section__head, #kit-components .kit-sub:not(:has(.kit-static-menu)) .kit-sub__head, #kit-components .kit-sub:not(:has(.kit-static-menu)), #kit-components .kit-sub:has(.kit-static-menu) .kit-sub__head { display: none !important; }
${layerDemo} { min-height: 560px; }
${noStaticBlur}`,
};

/**
 * Hides the page behind a modal layer on each side: the product's app shell and kit frame, the prototype's root.
 * The page is also held to the viewport's height, since a full-page screenshot lays a fixed layer
 * out against the page's height and a tall page behind it would move the layer.
 */
const viewportOnly =
	"html, body { height: 100% !important; overflow: hidden !important; }";
export const hideBehind = {
	product: `.app, .kit-frame { display: none !important; }\n${viewportOnly}`,
	prototype: `#av-root { display: none !important; }\n${viewportOnly}`,
};

export type Opener = (page: Page, text: Labels) => Promise<void>;
export const click =
	(key: keyof Labels): Opener =>
	async (page, text) => {
		// Scoped to the layers demo: a label such as the danger ghost button's also appears in the
		// buttons section of the prototype's kit.
		await page
			.locator(layerDemo)
			.getByRole("button", { name: text[key], exact: true })
			.first()
			.click();
	};

export type Case = {
	id: string;
	target: ToleranceTarget;
	/** Selector of the compared region, or "viewport" for the whole viewport. */
	region: string | "viewport";
	open: Opener;
	/** What must be visible once the layer is open, on each side. */
	visible: { product: string; prototype: string };
	hidePage?: boolean;
	phone?: boolean;
	pairs: GeometryPair[];
	masks?: Mask[];
	/** Bring the demo to the top of the page (floating layers). */
	atTop?: boolean;
	viewports?: ViewportName[];
};

const themes: Theme[] = ["dark", "light"];
const locales: Locale[] = ["vi", "en"];

/** Registers one comparison test for each layer, language, theme and viewport of the cases. */
export function registerOverlayCases(cases: Case[]) {
	for (const layer of cases) {
		for (const locale of locales) {
			for (const theme of themes) {
				for (const viewport of layer.viewports ??
					(["desktop", "phone"] as const)) {
					test(`kit overlays ${layer.id} matches the prototype in ${theme}, ${viewport}, ${locale}`, async ({
						page,
					}) => {
						const size = viewports[viewport];
						const text = labels[locale];
						// The page behind a modal layer is hidden only once the layer is open, since the
						// trigger sits in that page.
						const before = (side: "product" | "prototype") =>
							layer.atTop ? demoAtTop[side] : "";
						const after = (side: "product" | "prototype") =>
							layer.hidePage ? hideBehind[side] : "";
						const prepare =
							(side: "product" | "prototype") => async (target: Page) => {
								if (before(side))
									await target.addStyleTag({ content: before(side) });
								if (side === "prototype") {
									// The prototype's own shell chrome, the tab bar and the strip that marks it
									// as a prototype, lifts its toasts on a phone; the kit page of the product
									// has neither, so its toasts sit at the bottom edge.
									await target.addStyleTag({
										content: ":root { --proto-band: 0px !important; }",
									});
									await target.evaluate(() =>
										document.documentElement.classList.remove("has-tabbar"),
									);
									// The prototype closes a floating layer on any resize or scroll, and a
									// full-page screenshot resizes the viewport for a moment. These listeners
									// run first and keep the layer open for the comparison only.
									await target.evaluate(() => {
										for (const type of ["resize", "scroll"]) {
											window.addEventListener(
												type,
												(event) => event.stopImmediatePropagation(),
												true,
											);
										}
									});
								}
								// A toast leaves on its own timer (4.2 s, 6.5 s with an action), and the two
								// sides are driven by separate clicks, so a late capture would see them in
								// different phases of leaving. Both pages get a paused clock once they have
								// loaded; the toasts' timers then never fire, and the clock runs forward only
								// through the enter transition and the transition that moves the earlier toasts
								// up (two of the same length), far short of the dismiss timers.
								const timed =
									layer.id === "toasts" || layer.id === "toast-error";
								if (timed) {
									await target.clock.install();
									await target.clock.pauseAt(new Date(Date.now() + 1000));
								}
								await layer.open(target, text);
								await target
									.locator(layer.visible[side])
									.first()
									.waitFor({ state: "visible" });
								if (timed) await target.clock.runFor(duration[3] * 2);
								// The layer has finished entering: its longest transition is the dialog's.
								await target.waitForTimeout(700);
								if (after(side)) {
									await target.addStyleTag({ content: after(side) });
									await target.evaluate(() =>
										(document.activeElement as HTMLElement | null)?.blur?.(),
									);
								}
							};
						await compareWithPrototype({
							page,
							productPath: "/kit",
							prototypeHash: "kit",
							region:
								layer.region === "viewport"
									? { x: 0, y: 0, width: size.width, height: size.height }
									: layer.region,
							ready: "h1",
							target: layer.target,
							viewport,
							theme,
							locale,
							masks: layer.masks,
							pairs: layer.pairs,
							prepare: {
								product: prepare("product"),
								prototype: prepare("prototype"),
							},
						});
					});
				}
			}
		}
	}
}
