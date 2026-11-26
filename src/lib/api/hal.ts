/** Small readers for HAL and HAL-FORMS documents; they never assume which relations exist. */

export type HalLink = {
	href: string;
	templated?: boolean;
	title?: string;
	type?: string;
};
export type HalTemplate = {
	method: string;
	target?: string;
	properties?: Array<{ name: string; required?: boolean }>;
};

/** Any document with HAL members; the generated types fit it without an index signature. */
export type HalResource = {
	_links?: object | null;
	_embedded?: object | null;
	_templates?: object | null;
};

function member<T>(
	group: object | null | undefined,
	rel: string,
): T | undefined {
	return group ? (group as Record<string, T | undefined>)[rel] : undefined;
}

/** The first link under `rel`, or undefined. */
export function link(
	resource: HalResource | null | undefined,
	rel: string,
): HalLink | undefined {
	const found = member<HalLink | HalLink[]>(resource?._links, rel);
	return Array.isArray(found) ? found[0] : found;
}

export function hasLink(
	resource: HalResource | null | undefined,
	rel: string,
): boolean {
	return link(resource, rel) !== undefined;
}

/** The embedded resource or list under `rel`, or undefined. */
export function embedded<T = unknown>(
	resource: HalResource | null | undefined,
	rel: string,
): T | undefined {
	const found = member<T | null>(resource?._embedded, rel);
	return found === null ? undefined : found;
}

/** The HAL-FORMS template named `name`, or undefined. */
export function template(
	resource: HalResource | null | undefined,
	name: string,
): HalTemplate | undefined {
	return member<HalTemplate>(resource?._templates, name);
}

/**
 * The opaque cursor inside a link's href (its `cursor` query value), or null.
 * Pages are followed by the href the server gave; the cursor is only what the browser carries.
 */
export function cursorFromHref(href: string | undefined): string | null {
	if (!href) return null;
	const query = href.split("?")[1];
	return query ? new URLSearchParams(query.split("#")[0]).get("cursor") : null;
}

export function nextCursor(
	resource: HalResource | null | undefined,
): string | null {
	return cursorFromHref(link(resource, "next")?.href);
}

export function prevCursor(
	resource: HalResource | null | undefined,
): string | null {
	return cursorFromHref(link(resource, "prev")?.href);
}
