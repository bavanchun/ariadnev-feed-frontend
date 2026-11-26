import { DIGEST_CACHE, isDigestPage } from "./cache-rules";

export type CachedDigest = { path: string; title: string };

/** The page's own title, from the stored HTML. */
function titleOf(html: string, fallback: string): string {
	const found = /<title[^>]*>([^<]*)<\/title>/i.exec(html);
	const text = found?.[1]
		?.replace(/&amp;/g, "&")
		.replace(/&#x27;/g, "'")
		.trim();
	return text || fallback;
}

/**
 * The digest pages this browser holds for offline reading, read from the cache itself: nothing is
 * listed that is not stored. Resolves to an empty list where there is no cache.
 */
export async function readCachedDigests(): Promise<CachedDigest[]> {
	if (typeof caches === "undefined") return [];
	try {
		if (!(await caches.has(DIGEST_CACHE))) return [];
		const cache = await caches.open(DIGEST_CACHE);
		const requests = await cache.keys();
		const entries: CachedDigest[] = [];
		for (const request of requests) {
			const { pathname } = new URL(request.url);
			if (!isDigestPage(pathname)) continue;
			const response = await cache.match(request);
			const html = response ? await response.text() : "";
			entries.push({ path: pathname, title: titleOf(html, pathname) });
		}
		return entries.sort((a, b) => b.path.localeCompare(a.path));
	} catch {
		return [];
	}
}
