/**
 * The query the auth pages read. It lives apart from the pages because the routes validate it
 * eagerly, and importing the pages here would load their forms with every page of the app.
 */
export type AuthSearch = { return?: string; error?: string; token?: string };

/** Reads the address's query into what the auth pages use; anything else is dropped. */
export function validateAuthSearch(
	search: Record<string, unknown>,
): AuthSearch {
	const text = (value: unknown) =>
		typeof value === "string" && value ? value : undefined;
	return {
		return: text(search.return),
		error: text(search.error),
		token: text(search.token),
	};
}
