import type { ComponentType } from "react";
import type { LayoutName } from "../route-manifest";

/** Which prototype session the screen is compared under. */
export type PrototypeRole = "guest" | "member" | "admin";

/**
 * One screen of the kit's screens area: a screen's populated design, drawn from fixtures. A
 * file `src/features/<area>/kit-screens/<id>.screen.tsx` exports one as `kitScreen`, and its
 * file name is its `id`, so the route can load a single entry without loading the others.
 */
export type KitScreenEntry = {
	id: string;
	area: string;
	/** Sorts the entries of an area. */
	order: number;
	titleKey: () => string;
	/** The prototype route it is compared with, after `#`. */
	prototypeHash: string;
	prototypeRole: PrototypeRole;
	/** Picks the frame the screen is shown in: the same layouts the product routes use. */
	layout: LayoutName;
	/** The stage whose API brings real data to the screen; shown on the index. */
	dataStage?: () => string;
	Screen: ComponentType;
};
