import { type Page, test } from "@playwright/test";
import { hideBehind } from "../components/kit-overlays-cases";
import { waitForScreenSettled } from "../core/screen-settled";
import {
	compareWithPrototype,
	type ViewportName,
	viewports,
} from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import { waitForHydration } from "../support/hydration";
import type { ToleranceTarget } from "../visual/tolerances";

// The layers the admin screens open: the dialog that adds a source, the sheet of a user and the
// preview sheet of a moderation item on a phone. Each is opened by the same click on both sides
// and its panel is compared with the page behind it hidden, so only the layer is measured.

type Case = {
	id: string;
	screenId: string;
	prototypeHash: string;
	target: ToleranceTarget;
	viewports: ViewportName[];
	/** The control that opens the layer, on each side. */
	opener: {
		product: (page: Page) => ReturnType<Page["locator"]>;
		prototype: string;
	};
	panel: { product: string; prototype: string };
	pairs: GeometryPair[];
};

const layerPairs = (
	panel: Case["panel"],
	extra: GeometryPair[] = [],
): GeometryPair[] => [
	{ name: "panel", prototype: panel.prototype, product: panel.product },
	{
		name: "title",
		prototype: `${panel.prototype} .dialog__title`,
		product: `${panel.product} .dialog__title`,
	},
	{
		name: "body",
		prototype: `${panel.prototype} .dialog__body`,
		product: `${panel.product} .dialog__body`,
	},
	...extra,
];

const dialogPanel = {
	product: "[data-dialog-panel]",
	prototype: "dialog.dialog[open]",
};
const sheetPanel = {
	product: "[data-sheet-panel]",
	prototype: "dialog.dialog.sheet[open]",
};

const cases: Case[] = [
	{
		id: "source dialog",
		screenId: "admin-sources",
		prototypeHash: "admin-sources",
		target: "admin-source-dialog",
		viewports: ["desktop", "phone"],
		opener: {
			product: (page) =>
				page.locator("[data-screen-region] .page-header button.bg-brand"),
			prototype: ".page-header .btn--primary",
		},
		panel: dialogPanel,
		pairs: layerPairs(dialogPanel, [
			{
				name: "dialog footer",
				prototype: "dialog.dialog .dialog__footer",
				product: "[data-dialog-panel] .dialog__footer",
			},
			{
				name: "form",
				prototype: "dialog.dialog .adm-src-form",
				product: "[data-dialog-panel] .adm-src-form",
			},
			{
				name: "test row",
				prototype: "dialog.dialog .adm-test-row",
				product: "[data-dialog-panel] .adm-test-row",
			},
		]),
	},
	{
		id: "user sheet",
		screenId: "admin-users",
		prototypeHash: "admin-users",
		target: "admin-user-sheet",
		viewports: ["desktop", "phone"],
		opener: {
			product: (page) =>
				page.locator("[data-screen-region] .adm-linkbtn:visible").first(),
			prototype: ".adm-linkbtn",
		},
		panel: sheetPanel,
		pairs: layerPairs(sheetPanel, [
			{
				name: "drawer",
				prototype: "dialog.sheet .adm-drawer",
				product: "[data-sheet-panel] .adm-drawer",
			},
		]),
	},
	{
		id: "moderation preview sheet",
		screenId: "admin-moderation",
		prototypeHash: "admin-moderation",
		target: "admin-moderation-sheet",
		viewports: ["phone"],
		opener: {
			product: (page) =>
				page.locator("[data-screen-region] .adm-q__main").first(),
			prototype: ".adm-q__main",
		},
		panel: sheetPanel,
		pairs: layerPairs(sheetPanel, [
			{
				name: "preview",
				prototype: "dialog.sheet .adm-preview",
				product: "[data-sheet-panel] .adm-preview",
			},
		]),
	},
];

/** The layer has finished entering once nothing inside it is still animating. */
async function settled(page: Page, panel: string) {
	await page
		.locator(panel)
		.first()
		.evaluate((node) =>
			Promise.all(node.getAnimations({ subtree: true }).map((a) => a.finished)),
		);
}

/**
 * The panel is centred, so it lands on a fraction of a pixel, and the prototype's panel (a fixed
 * element of its own) and the product's (inside a fixed popup) rasterise that fraction differently.
 * Both panels are moved onto the whole pixel, which changes no size or spacing.
 */
async function snapToPixel(page: Page, panel: string) {
	await page
		.locator(panel)
		.first()
		.evaluate((node) => {
			const box = node.getBoundingClientRect();
			const element = node as HTMLElement;
			element.style.translate = `${Math.round(box.left) - box.left}px ${Math.round(box.top) - box.top}px`;
		});
}

for (const layer of cases) {
	for (const viewport of layer.viewports) {
		for (const theme of ["dark", "light"] as const) {
			test(`the ${layer.id} matches the prototype in ${theme} at ${viewport}`, async ({
				page,
			}) => {
				const open =
					(side: "product" | "prototype") => async (target: Page) => {
						if (side === "product") {
							await waitForScreenSettled(target);
							await waitForHydration(target);
							await layer.opener.product(target).click();
						} else {
							await target.locator(layer.opener.prototype).first().click();
						}
						await target.locator(layer.panel[side]).first().waitFor();
						await settled(target, layer.panel[side]);
						await snapToPixel(target, layer.panel[side]);
						await target.addStyleTag({ content: hideBehind[side] });
						await target.evaluate(() =>
							(document.activeElement as HTMLElement | null)?.blur?.(),
						);
					};
				await compareWithPrototype({
					page,
					productPath: `/kit/screens/${layer.screenId}`,
					prototypeHash: layer.prototypeHash,
					region: { x: 0, y: 0, ...viewports[viewport] },
					ready: "h1",
					viewport,
					theme,
					locale: "vi",
					target: layer.target,
					pairs: layer.pairs,
					session: { role: "admin" },
					freeze: true,
					prepare: { product: open("product"), prototype: open("prototype") },
				});
			});
		}
	}
}
