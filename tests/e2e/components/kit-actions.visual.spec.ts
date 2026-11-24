import { test } from "@playwright/test";
import { compareWithPrototype, type ViewportName } from "../support/compare";
import type { GeometryPair } from "../support/geometry";
import type { Locale, Theme } from "../support/prototype";
import type { ToleranceTarget } from "../visual/tolerances";

// The prototype's components section holds one `.kit-sub` per block; the product spreads the
// blocks over four sections. Each target names the block on both sides in one selector.
type Block = {
	target: ToleranceTarget;
	/** Position of the block among the prototype's `.kit-sub` elements. */
	prototypeIndex: number;
	sectionId: string;
	/** Position of the block inside the product's section. */
	productIndex: number;
	pairs: [name: string, prototype: string, product: string][];
};

const blocks: Block[] = [
	{
		target: "kit-actions-buttons",
		prototypeIndex: 1,
		sectionId: "actions-buttons",
		productIndex: 1,
		pairs: [
			["primary button", ".btn--primary", "button.bg-brand"],
			["secondary button", ".btn--secondary", "button.bg-surface-3"],
			["ghost button", ".btn--ghost:not(.btn--danger)", "button.text-fg-2"],
			["danger button", ".btn--danger:not(.btn--ghost)", "button.bg-danger"],
			[
				"danger ghost button",
				".btn--ghost.btn--danger",
				"button.text-neg-text",
			],
			["link button", ".btn--link", "button.text-brand-text"],
			["icon button", ".btn--icon", "button[aria-label]"],
			["button group", ".btn-group", ".av-button-group"],
			["hover state", ".btn.is-hover", "button.is-hover"],
			["focus state", ".btn.is-focus", "button.is-focus"],
			["disabled state", ".btn:disabled", "button:disabled"],
			["loading state", ".btn[aria-busy='true']", "button[aria-busy='true']"],
			["state label", ".kit-state", ".kit-state"],
		],
	},
	{
		target: "kit-inputs-fields",
		prototypeIndex: 2,
		sectionId: "inputs-fields",
		productIndex: 1,
		pairs: [
			["field", ".field", ".av-field"],
			["field label", ".field__label", ".av-field__label"],
			["optional mark", ".field__optional", ".av-field__optional"],
			["field hint", ".field__help", ".av-field__help"],
			["field error", ".field__error", ".av-field__error"],
			["input", ".input", ".av-input"],
			[
				"invalid input",
				".input[aria-invalid='true']",
				".av-input[aria-invalid='true']",
			],
			["disabled input", ".input:disabled", ".av-input:disabled"],
			["forced focus input", ".input.is-focus", ".av-input.is-focus"],
			["input wrap", ".input-wrap", ".av-input-wrap"],
			[
				"trailing button",
				".input-wrap__end .btn",
				".av-input-wrap__end button",
			],
			["textarea", ".textarea", ".av-textarea"],
			["select", ".select", ".av-select"],
		],
	},
	{
		target: "kit-inputs-selection",
		prototypeIndex: 3,
		sectionId: "inputs-selection",
		productIndex: 1,
		pairs: [
			["check row", ".check", ".av-check"],
			["check label", ".check__label", ".av-check__label"],
			["check hint", ".check__help", ".av-check__help"],
			["checkbox", ".checkbox", ".av-checkbox"],
			["checked checkbox", ".checkbox:checked", ".av-checkbox[data-checked]"],
			["radio", ".radio", ".av-radio"],
			["checked radio", ".radio:checked", ".av-radio[data-checked]"],
			["switch", ".switch", ".av-switch"],
			["radio group", ".cluster[role='radiogroup']", ".av-cluster"],
		],
	},
	{
		target: "kit-inputs-segments",
		prototypeIndex: 4,
		sectionId: "inputs-selection",
		productIndex: 2,
		pairs: [
			["segmented control", ".segmented", ".av-segmented"],
			["segmented item", ".segmented > button", ".av-segmented__item"],
			["segmented thumb", ".segmented__thumb", ".av-segmented__thumb"],
			["tab list", ".tabs", ".av-tabs"],
			["tab", ".tab", ".av-tab"],
			["tab count", ".tab .count", ".av-tab__count"],
		],
	},
	{
		target: "kit-actions-chips",
		prototypeIndex: 5,
		sectionId: "actions-chips",
		productIndex: 1,
		pairs: [
			["chip", ".chip", ".av-chip"],
			["chip dot", ".chip__dot", ".av-chip__dot"],
			[
				"chip check",
				".chip[aria-pressed='true'] > .chip__check",
				".av-chip[aria-pressed='true'] > .av-chip__check",
			],
			["remove button", ".chip__remove", ".av-chip__remove"],
			[
				"selected chip",
				".chip[aria-pressed='true']",
				".av-chip[aria-pressed='true']",
			],
			["hover chip", ".chip.is-hover", ".av-chip.is-hover"],
			["touch frame", ".kit-hit", ".kit-hit"],
			["state label", ".kit-state", ".kit-state"],
		],
	},
];

// The colour section above these blocks fills its token table after hydration and grows the page
// by about two thousand pixels, so the region moves down by a fraction of a pixel. Measured too
// early, the region is aligned for the wrong fraction and the second row of fields rasterises one
// pixel off. The table's rows are the signal that the page above has reached its final height.
const settled = "#kit-colour .kit-token-table tbody tr";

const themes: Theme[] = ["dark", "light"];
const viewportNames: ViewportName[] = ["desktop", "phone"];
const locales: Locale[] = ["vi", "en"];

for (const block of blocks) {
	const region = `:is(#kit-components > .stack > .kit-sub:nth-of-type(${block.prototypeIndex}), #kit-${block.sectionId} > div > .kit-sub:nth-of-type(${block.productIndex}))`;
	const pairs: GeometryPair[] = block.pairs.map(
		([name, prototype, product]) => ({
			name,
			prototype: `${region} ${prototype}`,
			product: `${region} ${product}`,
		}),
	);
	for (const locale of locales) {
		for (const theme of themes) {
			for (const viewport of viewportNames) {
				test(`${block.target} matches the prototype in ${theme}, ${viewport}, ${locale}`, async ({
					page,
				}) => {
					await compareWithPrototype({
						page,
						productPath: "/kit",
						prototypeHash: "kit",
						region,
						settle: settled,
						target: block.target,
						viewport,
						theme,
						locale,
						pairs,
					});
				});
			}
		}
	}
}
