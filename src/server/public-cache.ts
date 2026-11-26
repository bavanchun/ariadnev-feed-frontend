/**
 * Keeps the last answers of public resources (the feed) with their ETags, so a stale entry can
 * be revalidated with `If-None-Match` and reused on a 304. It lives in one isolate's memory, so
 * it is best effort: an isolate is short-lived and a miss only costs one full response.
 *
 * Only a resource that is the same for everyone may be kept, so a request that carries a token
 * never goes through it; the callers that use it send none. The entry holds the mapped view, not
 * the response, so nothing but what the browser may see is stored.
 */
export const PUBLIC_CACHE_MAX_ENTRIES = 200;

export type PublicCacheEntry<T> = { etag: string; view: T };

export type PublicCache<T> = {
	get(url: string): PublicCacheEntry<T> | undefined;
	set(url: string, etag: string, view: T): void;
	readonly size: number;
};

export function createPublicCache<T>(
	maxEntries: number = PUBLIC_CACHE_MAX_ENTRIES,
): PublicCache<T> {
	const entries = new Map<string, PublicCacheEntry<T>>();
	return {
		get(url) {
			const entry = entries.get(url);
			if (!entry) return undefined;
			// Re-insert so the least recently used entry is always the first one.
			entries.delete(url);
			entries.set(url, entry);
			return entry;
		},
		set(url, etag, view) {
			entries.delete(url);
			entries.set(url, { etag, view });
			while (entries.size > maxEntries) {
				const oldest = entries.keys().next();
				if (oldest.done) break;
				entries.delete(oldest.value);
			}
		},
		get size() {
			return entries.size;
		},
	};
}
