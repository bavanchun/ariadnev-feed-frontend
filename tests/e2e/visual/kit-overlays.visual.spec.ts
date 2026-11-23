import { type Page, test } from "@playwright/test";
import {
	compareWithPrototype,
	type Mask,
	type ViewportName,
	viewports,
} from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import type { Locale, Theme } from "../support/prototype";
import type { ToleranceTarget } from "./tolerances";

// Each open layer of the product is compared with the same layer of the prototype's kit, opened
// by the same click, in one run. A floating layer (menu, popover, tooltip) is compared inside the
// demo it hangs from; a modal layer and the toasts are compared across the whole viewport with
// the page behind them hidden on both sides, so the page's own content (which each side lays out
// in its own frame) never counts as a difference of the layer.

type Labels = Record<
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

const labels: Record<Locale, Labels> = {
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
const layerDemo = ".kit-demo:has(.kit-static-menu)";

const same = (name: string, selector: string): GeometryPair => ({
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
const hideBehind = {
	product: `.app, .kit-frame { display: none !important; }\n${viewportOnly}`,
	prototype: `#av-root { display: none !important; }\n${viewportOnly}`,
};

type Opener = (page: Page, text: Labels) => Promise<void>;
const click =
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

type Case = {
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

const cases: Case[] = [
	{
		id: "menu",
		target: "kit-overlays-menu",
		region: layerDemo,
		open: click("menu"),
		visible: { product: ".layer-positioner .menu", prototype: "body > .menu" },
		atTop: true,
		pairs: [
			{
				name: "menu panel",
				prototype: "body > .menu",
				product: ".layer-positioner .menu",
			},
			{
				name: "menu heading",
				prototype: "body > .menu .menu-heading",
				product: ".layer-positioner .menu-heading",
			},
			{
				name: "menu item",
				prototype: "body > .menu .menu-item",
				product: ".layer-positioner .menu-item",
			},
			{
				name: "menu item label",
				prototype: "body > .menu .menu-item__label",
				product: ".layer-positioner .menu-item__label",
			},
			{
				name: "menu separator",
				prototype: "body > .menu .menu-sep",
				product: ".layer-positioner .menu-sep",
			},
			same("static menu", ".kit-static-menu"),
		],
	},
	{
		id: "popover",
		target: "kit-overlays-popover",
		region: layerDemo,
		open: click("popover"),
		visible: {
			product: ".layer-positioner .popover",
			prototype: "body > .popover",
		},
		atTop: true,
		masks: [
			{
				reason:
					"the popover's switch row belongs to the form controls, which are built apart from the layers; the panel, title and text are compared",
				hide: true,
				product: [],
				prototype: [
					"body > .popover .switch-row, body > .popover label:has(.switch)",
				],
			},
		],
		pairs: [
			{
				name: "popover panel",
				prototype: "body > .popover",
				product: ".layer-positioner .popover",
			},
		],
	},
	{
		id: "tooltip",
		target: "kit-overlays-tooltip",
		region: layerDemo,
		open: async (page, text) => {
			// Keyboard focus, which both sides answer with the tooltip and which needs no scroll.
			await page
				.getByRole("button", { name: text.tooltip, exact: true })
				.first()
				.evaluate((button) => (button as HTMLButtonElement).focus());
		},
		visible: {
			product: ".layer-positioner .tooltip",
			prototype: "body > .tooltip",
		},
		atTop: true,
		viewports: ["desktop"],
		pairs: [
			{
				name: "tooltip",
				prototype: "body > .tooltip",
				product: ".layer-positioner .tooltip",
			},
		],
	},
	{
		id: "dialog",
		target: "kit-overlays-dialog",
		region: "viewport",
		open: click("dialog"),
		visible: {
			product: "[data-dialog-panel]",
			prototype: "dialog.dialog[open]",
		},
		hidePage: true,
		pairs: [
			{
				name: "dialog panel",
				prototype: "dialog.dialog",
				product: "[data-dialog-panel]",
			},
			{
				name: "dialog title",
				prototype: "dialog.dialog .dialog__title",
				product: "[data-dialog-panel] .dialog__title",
			},
			{
				name: "dialog body",
				prototype: "dialog.dialog .dialog__body",
				product: "[data-dialog-panel] .dialog__body",
			},
			{
				name: "dialog footer",
				prototype: "dialog.dialog .dialog__footer",
				product: "[data-dialog-panel] .dialog__footer",
			},
			{
				name: "dialog primary action",
				prototype: "dialog.dialog .dialog__footer .btn--primary",
				product: "[data-dialog-panel] .dialog__footer button.bg-brand",
			},
			{
				name: "dialog secondary action",
				prototype: "dialog.dialog .dialog__footer .btn--secondary",
				product: "[data-dialog-panel] .dialog__footer button.bg-surface-3",
			},
		],
	},
	{
		id: "confirm",
		target: "kit-overlays-confirm",
		region: "viewport",
		open: click("confirm"),
		visible: {
			product: "[data-dialog-panel]",
			prototype: "dialog.dialog[open]",
		},
		hidePage: true,
		pairs: [
			{
				name: "confirm panel",
				prototype: "dialog.dialog",
				product: "[data-dialog-panel]",
			},
			{
				name: "confirm message",
				prototype: "dialog.dialog .dialog__body",
				product: "[data-dialog-panel] .dialog__body",
			},
			{
				name: "danger action",
				prototype: "dialog.dialog .dialog__footer .btn--danger",
				product: "[data-dialog-panel] .dialog__footer button.bg-danger",
			},
		],
	},
	{
		id: "sheet",
		target: "kit-overlays-sheet",
		region: "viewport",
		open: click("sheet"),
		visible: { product: "[data-sheet-panel]", prototype: "dialog.sheet[open]" },
		hidePage: true,
		pairs: [
			{
				name: "sheet panel",
				prototype: "dialog.sheet",
				product: "[data-sheet-panel]",
			},
			{
				name: "sheet title",
				prototype: "dialog.sheet .dialog__title",
				product: "[data-sheet-panel] .dialog__title",
			},
			{
				name: "sheet body",
				prototype: "dialog.sheet .dialog__body",
				product: "[data-sheet-panel] .dialog__body",
			},
			{
				name: "sheet footer",
				prototype: "dialog.sheet .dialog__footer",
				product: "[data-sheet-panel] .dialog__footer",
			},
		],
	},
	{
		id: "toasts",
		target: "kit-overlays-toasts",
		region: "viewport",
		open: async (page, text) => {
			for (const key of ["neutral", "pos", "warn", "undo"] as const) {
				await page
					.locator(layerDemo)
					.getByRole("button", { name: text[key], exact: true })
					.first()
					.click();
			}
		},
		visible: { product: ".toast", prototype: ".toast" },
		hidePage: true,
		pairs: [
			same("toast", ".toast"),
			same("toast message", ".toast__msg"),
			same("toast icon", ".toast__icon"),
		],
	},
	{
		id: "banners",
		target: "kit-overlays-banners",
		region: ".kit-demo:has(.banner)",
		open: async () => {},
		visible: { product: ".banner", prototype: ".banner" },
		pairs: [
			same("banner", ".banner"),
			same("banner icon", ".banner__icon"),
			same("banner title", ".banner__title"),
			same("banner text", ".banner__text"),
			same("banner actions", ".banner__actions"),
		],
	},
	{
		id: "toast-error",
		target: "kit-overlays-toast-error",
		region: "viewport",
		open: click("neg"),
		visible: { product: ".toast", prototype: ".toast" },
		hidePage: true,
		pairs: [same("toast", ".toast"), same("toast message", ".toast__msg")],
	},
];

const themes: Theme[] = ["dark", "light"];
const locales: Locale[] = ["vi", "en"];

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
							await layer.open(target, text);
							await target
								.locator(layer.visible[side])
								.first()
								.waitFor({ state: "visible" });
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
