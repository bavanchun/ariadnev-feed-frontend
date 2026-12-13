import { expect } from "@playwright/test";
import {
	type Case,
	click,
	layerDemo,
	registerOverlayCases,
	same,
} from "./kit-overlays-cases";

// Feedback layers: the toasts, the banners and the error toast.

const cases: Case[] = [
	{
		id: "toasts",
		target: "kit-overlays-toasts",
		region: "viewport",
		open: async (page, text) => {
			const keys = ["neutral", "pos", "warn", "undo"] as const;
			for (const [index, key] of keys.entries()) {
				await page
					.locator(layerDemo)
					.getByRole("button", { name: text[key], exact: true })
					.first()
					.click();
				// A press that React has not taken yet shows no toast. Each press must put its own
				// toast on the screen before the next one, so the stack is the same four on both sides.
				await expect(page.locator(".toast")).toHaveCount(index + 1);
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

registerOverlayCases(cases);
