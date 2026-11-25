import {
	isLocale,
	type Locale,
	overwriteGetLocale,
} from "#/i18n/paraglide/runtime.js";

/**
 * The language the server rendered this document in, read from <html lang>. Null on the
 * server, and in a document whose language is not one of ours.
 */
function renderedLocale(): Locale | null {
	if (typeof document === "undefined") return null;
	const lang = document.documentElement.lang;
	return isLocale(lang) ? lang : null;
}

/**
 * Makes the browser read the document's language from the page the server rendered, for as
 * long as the page lives. By default Paraglide reads its cookie on every call, and the cookie
 * can differ from what the server rendered (a reload that left before the new cookie reached
 * the browser's cookie store comes back in the old language). Reading the cookie then paints
 * the text in one language under an <html lang> that React never rewrites during hydration
 * and that names the other. Pinned, the text and <html lang> always agree; a language switch
 * reloads, and the reloaded page is pinned to what the server renders for it.
 */
export function pinRenderedLocale(): void {
	const rendered = renderedLocale();
	if (rendered) overwriteGetLocale(() => rendered);
}
