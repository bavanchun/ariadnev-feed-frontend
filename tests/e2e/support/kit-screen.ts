import type { Page } from "@playwright/test";
import type { ToleranceTarget } from "../visual/tolerances";
import {
	type CompareResult,
	compareWithPrototype,
	type Mask,
	type ViewportName,
} from "./compare";
import type { GeometryPair } from "./geometry";
import type { Locale, Theme } from "./prototype";

/**
 * The screen region of a kit screen once the screen and its styles are in. A kit screen loads
 * lazily, so until then the region can hold server markup without its stylesheet.
 */
export const readyKitScreen = "[data-screen-region][data-screen-ready]";

/** The prototype's own session for a role; a guest has none. */
function sessionFor(role: "guest" | "member" | "admin") {
	return role === "guest" ? undefined : { role };
}

export type KitScreenComparison = {
	page: Page;
	/** The kit screen to open, `/kit/screens/<id>`. */
	screenId: string;
	/** The prototype route it is compared with, after `#`. */
	prototypeHash: string;
	role: "guest" | "member" | "admin";
	viewport: ViewportName;
	theme: Theme;
	locale: Locale;
	target: ToleranceTarget;
	/** Geometry and style pairs for the page header and every distinct control, row, card and chart. */
	pairs?: GeometryPair[];
	/** Only regions with a recorded reason; icon boxes are masked already. */
	mask?: Mask[];
	/** Steps for an open layer or an interaction state, run on both pages before the screenshot. */
	prepare?: Parameters<typeof compareWithPrototype>[0]["prepare"];
};

/**
 * Compares a kit screen with the same prototype screen: the screen region of the product
 * (`[data-screen-region]`, the banner stays outside it) with the screen host inside the
 * prototype's main region. The prototype opens with its role's session, its clock at the
 * design's moment and its simulated live updates stopped; the product's frame pins its own
 * clock to the same moment. The three checks run: overall ratio, 32 px cells, and geometry and
 * style pairs.
 */
export async function compareKitScreen(
	options: KitScreenComparison,
): Promise<CompareResult> {
	return compareWithPrototype({
		page: options.page,
		productPath: `/kit/screens/${options.screenId}`,
		prototypeHash: options.prototypeHash,
		region: {
			product: readyKitScreen,
			prototype: "#av-main .screen-host",
		},
		viewport: options.viewport,
		theme: options.theme,
		locale: options.locale,
		target: options.target,
		pairs: options.pairs,
		masks: options.mask,
		session: sessionFor(options.role),
		freeze: true,
		prepare: options.prepare,
	});
}
