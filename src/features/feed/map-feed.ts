import type { z } from "zod";
import type {
	GetFeedItemResponse,
	ListFeedItemsResponse,
} from "#/lib/api/generated/schemas";
import { type FeedItemView, type FeedPageView, toHttpUrl } from "./model";

type FeedItemDto = z.infer<typeof GetFeedItemResponse>;
type FeedPageDto = z.infer<typeof ListFeedItemsResponse>;

/**
 * One story as the screen draws it, or null when it cannot be opened: `originalUrl` is kept only
 * when it is an http or https address, and a story without one has nothing to open.
 * `siteUrl` follows the same rule but only loses the source's link.
 */
export function mapFeedItem(dto: FeedItemDto): FeedItemView | null {
	const originalUrl = toHttpUrl(dto._links.original.href);
	if (!originalUrl) return null;
	const { source } = dto._embedded;
	return {
		id: dto.id,
		title: dto.title,
		originalUrl,
		source: { name: source.name, siteUrl: toHttpUrl(source.siteUrl) },
		language: dto.language,
		publishedAt: dto.publishedAt ?? dto.listedAt,
		listedAt: dto.listedAt,
		excerpt: dto.excerpt ?? "",
	};
}

/**
 * A relative reference to the API for the next page: the path and query of the link the API
 * gave, so the browser carries no origin. Null when there is no next page or the link leaves
 * the API's own origin.
 */
function continuationOf(
	href: string | undefined,
	apiBaseUrl: string,
): string | null {
	if (!href) return null;
	try {
		const base = new URL(`${apiBaseUrl}/`);
		const url = new URL(href, base);
		return url.origin === base.origin ? `${url.pathname}${url.search}` : null;
	} catch {
		return null;
	}
}

/**
 * Says on the server that a story was left out, by id and reason only: the address that made
 * it unusable is attacker-controlled text and is never logged.
 */
export function warnDropped(itemId: string): void {
	console.warn("feed item dropped", {
		itemId,
		reason: "original-address-not-http",
	});
}

export function mapFeedPage(
	dto: FeedPageDto,
	apiBaseUrl: string,
): FeedPageView {
	const items = dto._embedded.items.flatMap((item) => {
		const view = mapFeedItem(item);
		if (!view) warnDropped(item.id);
		return view ?? [];
	});
	return {
		items,
		nextCursor: continuationOf(dto._links.next?.href, apiBaseUrl),
		prevCursor: null,
	};
}
