import { test } from "@playwright/test";
import {
	compareWithPrototype,
	type Mask,
	type ViewportName,
} from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import type { Theme } from "../support/prototype";
import type { ToleranceTarget } from "../visual/tolerances";
import {
	editProduct,
	editPrototype,
	settleProduct,
	settlePrototype,
} from "./support";

// The bento section of the kit shows the board's frames; the prototype's home grid is the design.
// Tile bodies are different on the two sides on purpose and are compared in the home sample
// screen, so they are masked here.

const product = "#kit-bento .bento";
const prototype = ".core-bento";

const bodies: Mask = {
	reason:
		"the engine section shows frames only; bodies are compared in the home kit entry",
	hide: false,
	product: ["#kit-bento .tile-content"],
	prototype: [".core-bento .tile-content"],
};

const same = (name: string, selector: string): GeometryPair => ({
	name,
	prototype: `.core-bento ${selector}`,
	product: `#kit-bento ${selector}`,
});

const framePairs = [
	same("pulse tile", '.bento-tile[data-id="pulse"]'),
	same("top repositories tile", '.bento-tile[data-id="top-repos"]'),
	same("latest news tile", '.bento-tile[data-id="latest-news"]'),
	same("pulse title", '.bento-tile[data-id="pulse"] .tile-title'),
	same(
		"top repositories title",
		'.bento-tile[data-id="top-repos"] .tile-title',
	),
];

const controlPairs = [
	same("move handle", '.bento-tile[data-id="pulse"] .bento-handle'),
	same("remove button", '.bento-tile[data-id="pulse"] .bento-remove'),
];
// The one-column phone grid hides the resize corner, so there is nothing to compare there.
const resizePair = same(
	"resize corner",
	'.bento-tile[data-id="pulse"] .bento-resize',
);

const viewports: ViewportName[] = ["desktop", "tablet", "phone"];
const themes: Theme[] = ["dark", "light"];

for (const mode of ["view", "edit"] as const) {
	const target: ToleranceTarget =
		mode === "view" ? "home-bento-view" : "home-bento-edit";
	for (const viewport of viewports) {
		for (const theme of themes) {
			test(`the bento board in ${mode} mode matches the prototype home grid on ${viewport} in ${theme}`, async ({
				page,
			}) => {
				await compareWithPrototype({
					page,
					productPath: "/kit?bento=open",
					prototypeHash: "home",
					region: { product, prototype },
					viewport,
					theme,
					locale: "vi",
					target,
					session: { role: "member" },
					freeze: true,
					masks: [bodies],
					pairs:
						mode === "view"
							? framePairs
							: [
									...framePairs,
									...controlPairs,
									...(viewport === "phone" ? [] : [resizePair]),
								],
					prepare: {
						product: async (productPage) => {
							await settleProduct(productPage, "#kit-bento");
							if (mode === "edit") {
								await editProduct(productPage, "#kit-bento");
								await settleProduct(productPage, "#kit-bento");
							}
						},
						prototype: async (prototypePage) => {
							await settlePrototype(prototypePage);
							if (mode === "edit") await editPrototype(prototypePage);
						},
					},
				});
			});
		}
	}
}
