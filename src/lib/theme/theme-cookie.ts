export const THEME_COOKIE = "av-theme";

export type Theme = "dark" | "light";

export const defaultTheme: Theme = "dark";

const oneYearInSeconds = 60 * 60 * 24 * 365;

/** Reads a stored value; anything other than a known theme falls back to dark. */
export function parseTheme(value: string | null | undefined): Theme {
	return value === "light" || value === "dark" ? value : defaultTheme;
}

/**
 * The cookie string for a theme choice. It is not HttpOnly on purpose: the client changes it
 * when the visitor flips the theme, and the server reads it on the next request.
 */
export function themeCookieString(theme: Theme): string {
	return `${THEME_COOKIE}=${theme}; Path=/; Max-Age=${oneYearInSeconds}; SameSite=Lax`;
}
