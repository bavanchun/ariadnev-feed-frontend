import { changeColour } from "#/components/ui/display/colour-policy";

/** The classes that colour a figure by the direction of its change. */
export const changeClass = (delta: number): string =>
	`core-chg is-${changeColour(delta)}`;
