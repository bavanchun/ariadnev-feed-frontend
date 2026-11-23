import {
	type Case,
	click,
	layerDemo,
	registerOverlayCases,
	same,
} from "./kit-overlays-cases";

// Floating layers: the menu, the popover and the tooltip, each compared inside the demo it hangs from.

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
];

registerOverlayCases(cases);
