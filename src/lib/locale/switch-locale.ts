import {
	cookieName,
	getLocale,
	type Locale,
	setLocale,
} from "#/i18n/paraglide/runtime.js";

/**
 * Switches the language and reloads, so the server renders the new language. The page itself
 * keeps the language it was rendered in until the reload (see `pinRenderedLocale`).
 *
 * Paraglide writes its cookie through `document.cookie` and reloads at once. In Chromium the
 * reload request can leave before that write has reached the browser's cookie store, and the
 * server then renders the old language. The reload therefore waits for a read through the
 * Cookie Store API, which narrows that window. It is not a guarantee: a browser without the
 * API reloads at once, and may come back in the old language, consistently.
 */
export async function switchLocale(next: Locale): Promise<void> {
	const changed = next !== getLocale();
	setLocale(next, { reload: false });
	if (!changed) return;
	if (typeof cookieStore !== "undefined") {
		await cookieStore.get(cookieName).catch(() => undefined);
	}
	window.location.reload();
}
