import { createServerFn } from "@tanstack/react-start";
import tokensCss from "#/styles/tokens.css?raw";
import { parseColour, type Rgba } from "./colour-maths";

export type ThemeName = "dark" | "light";

/** Every colour token of one theme, by custom property name. */
export type ThemeColours = Record<string, Rgba>;
export type KitColours = Record<ThemeName, ThemeColours>;

/** What the kit page reads from the stylesheet: both themes' colours and the radius steps. */
export type KitTokens = { colours: KitColours; radii: Record<string, string> };

/** The declarations of the first rule whose selector list starts with `selector`. */
function declarationsOf(css: string, selector: RegExp): Map<string, string> {
	const rule = new RegExp(`${selector.source}[^{]*\\{([^}]*)\\}`).exec(css);
	const found = new Map<string, string>();
	for (const [, name, value] of (rule?.[1] ?? "").matchAll(
		/(--[a-z0-9-]+)\s*:\s*([^;]+);/g,
	)) {
		if (name && value) found.set(name, value.trim());
	}
	return found;
}

/**
 * The colour tokens of both themes, read from the stylesheet text. Dark sits on bare `:root`
 * and light overrides it, so light starts from the dark values. Values that are not plain
 * colours (a mix, a reference to another token) are left out.
 */
export function readThemeColours(css: string): KitColours {
	const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
	const dark = declarationsOf(source, /:root,\s*\[data-theme="dark"\]/);
	const light = new Map([
		...dark,
		...declarationsOf(source, /:root\[data-theme="light"\]/),
	]);
	const colours = (declarations: Map<string, string>): ThemeColours => {
		const result: ThemeColours = {};
		for (const [name, value] of declarations) {
			const colour = parseColour(value);
			if (colour) result[name] = colour;
		}
		return result;
	};
	return { dark: colours(dark), light: colours(light) };
}

/** The radius steps (`--r-xs` and the rest) from the shared `:root` rule, by step name. */
export function readRadii(css: string): Record<string, string> {
	const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
	const radii: Record<string, string> = {};
	for (const [name, value] of declarationsOf(source, /:root\s*/)) {
		if (name.startsWith("--r-")) radii[name.slice(4)] = value;
	}
	return radii;
}

/**
 * The kit page's token values, read on the server from the same stylesheet the page ships, so
 * the first paint already has its final rows and captions and the page does not grow after
 * hydration.
 */
export const getKitTokens = createServerFn({ method: "GET" }).handler(
	(): KitTokens => ({
		colours: readThemeColours(tokensCss),
		radii: readRadii(tokensCss),
	}),
);
