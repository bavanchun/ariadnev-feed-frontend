import type { ListFeedItemsParams } from "#/lib/api/generated/model";
import {
	GetFeedItemParams,
	GetFeedItemResponse,
	ListFeedItemsQueryParams,
	ListFeedItemsResponse,
} from "#/lib/api/generated/schemas";
import { type HalResource, link } from "#/lib/api/hal";
import { ApiProblem, ApiUnreachable } from "#/lib/api/problem";
import type { PublicCache } from "#/server/public-cache";
import { type PublicRequest, readPublic } from "#/server/public-read";
import { mapFeedItem, mapFeedPage, warnDropped } from "./map-feed";
import type { FeedItemView, FeedPageView } from "./model";

export type FeedServiceDependencies = {
	/** One GET to the API (path and query), with the given headers; never sends a token. */
	request: PublicRequest;
	/** The API's root document; its `feedItems` link names the collection. */
	loadRoot: () => Promise<HalResource>;
	/** The generated client's address builders; the service never writes an API path itself. */
	urls: {
		list: (params: ListFeedItemsParams) => string;
		item: (id: string) => string;
	};
	/** The API's base URL, which the next-page link is made relative to. */
	apiBaseUrl: string;
	cache: PublicCache<FeedPageView | FeedItemView>;
};

const badRequest = (detail: string) =>
	new ApiProblem({ status: 400, title: "Bad Request", detail });
const notFound = () =>
	new ApiProblem({ status: 404, title: "Not Found", detail: "No such story." });

// A placeholder origin that exists only to read a relative reference; it is never requested.
const PLACEHOLDER = "http://continuation.invalid";
const CONTINUATION_KEYS = new Set(["cursor", "limit"]);

/** The collection's path from the root's templated link, for example `/v1/feed/items`. */
function collectionPath(root: HalResource): string {
	const href = link(root, "feedItems")?.href;
	if (!href) throw new ApiUnreachable();
	try {
		return new URL(href.replace(/\{.*$/, ""), PLACEHOLDER).pathname;
	} catch {
		throw new ApiUnreachable();
	}
}

/**
 * The browser's continuation value is untrusted input. It must be a relative reference whose
 * path is the collection's path and whose only query keys are `cursor` and `limit`. The URL
 * the server then requests is rebuilt from the collection path and those two values, so nothing
 * of the browser's text, and no URL it chose, is ever fetched.
 */
export function resolveContinuation(
	value: string,
	collection: string,
	listUrl: FeedServiceDependencies["urls"]["list"],
): string {
	// biome-ignore lint/suspicious/noControlCharactersInRegex: rejecting control characters is the point.
	if (/[\\\u0000-\u001f\u007f\s]/.test(value) || value.length > 512)
		throw badRequest("The continuation value is not valid.");
	if (!value.startsWith("/") || value.startsWith("//"))
		throw badRequest("The continuation value must be a relative reference.");
	let url: URL;
	try {
		url = new URL(value, PLACEHOLDER);
	} catch {
		throw badRequest("The continuation value is not valid.");
	}
	if (url.origin !== PLACEHOLDER || url.hash || url.pathname !== collection)
		throw badRequest("The continuation value does not name the feed.");

	const keys = [...url.searchParams.keys()];
	if (
		keys.some((key) => !CONTINUATION_KEYS.has(key)) ||
		new Set(keys).size !== keys.length
	)
		throw badRequest("The continuation value carries a parameter it may not.");

	const parsed = ListFeedItemsQueryParams.safeParse({
		cursor: url.searchParams.get("cursor") ?? undefined,
		limit: url.searchParams.has("limit")
			? Number(url.searchParams.get("limit"))
			: undefined,
	});
	if (!parsed.success) throw badRequest("The continuation value is not valid.");
	return listUrl(parsed.data);
}

/** Asks the API, revalidating a cached copy with its ETag, and keeps a fresh answer. */
const read = <T extends FeedPageView | FeedItemView>(
	url: string,
	deps: FeedServiceDependencies,
	toView: (data: unknown) => T,
): Promise<T> => readPublic(url, deps, toView);

/** One page of the feed: the first page, or the page a continuation value names. */
export async function loadFeedPage(
	{ cursor, limit }: { cursor?: string | null; limit?: number },
	deps: FeedServiceDependencies,
): Promise<FeedPageView> {
	let url: string;
	if (cursor) {
		url = resolveContinuation(
			cursor,
			collectionPath(await deps.loadRoot()),
			deps.urls.list,
		);
	} else {
		const params = ListFeedItemsQueryParams.safeParse({ limit });
		if (!params.success) throw badRequest("The page size is not valid.");
		url = deps.urls.list(params.data);
	}
	return read(url, deps, (data) =>
		mapFeedPage(ListFeedItemsResponse.parse(data), deps.apiBaseUrl),
	);
}

/** One story; an unknown id, or a story that cannot be opened, is a 404. */
export async function loadFeedItem(
	id: string,
	deps: FeedServiceDependencies,
): Promise<FeedItemView> {
	// The id goes into the request path, so only a UUID is let through.
	if (!GetFeedItemParams.safeParse({ id }).success) throw notFound();
	return read(deps.urls.item(id), deps, (data) => {
		const dto = GetFeedItemResponse.parse(data);
		const view = mapFeedItem(dto);
		if (!view) {
			warnDropped(dto.id);
			throw notFound();
		}
		return view;
	});
}
