import { type Case, click, registerOverlayCases } from "./kit-overlays-cases";

// Modal layers: the dialog, the confirm dialog and the sheet, compared across the viewport.

const cases: Case[] = [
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
];

registerOverlayCases(cases);
