import tokens from "#/styles/tokens.css?raw";

/** The page colour of one theme, read from the token file so no colour is written twice. */
function pageColour(css: string, theme: "dark" | "light"): string {
	const start = css.indexOf(`[data-theme="${theme}"] {`);
	const found = /--bg:\s*([^;]+);/.exec(css.slice(start));
	if (start < 0 || !found?.[1]) {
		throw new Error(`The ${theme} theme has no --bg token.`);
	}
	return found[1].trim();
}

export function themeColours(css: string = tokens) {
	return { dark: pageColour(css, "dark"), light: pageColour(css, "light") };
}
