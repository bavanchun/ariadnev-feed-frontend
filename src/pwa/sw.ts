/// <reference lib="webworker" />
import {
	ExpirationPlugin,
	NetworkFirst,
	NetworkOnly,
	type PrecacheEntry,
	Serwist,
	type SerwistGlobalConfig,
} from "serwist";
import {
	DIGEST_CACHE,
	DIGEST_MAX_AGE_SECONDS,
	DIGEST_MAX_ENTRIES,
	isDigestPage,
	isOfflinePage,
	isServerOnlyPath,
	mayStoreDigestPage,
	NAVIGATION_TIMEOUT_SECONDS,
	OFFLINE_CACHE,
	OFFLINE_PATH,
	offlineLocation,
} from "./cache-rules";

declare global {
	interface WorkerGlobalScope extends SerwistGlobalConfig {
		__SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
	}
}
declare const self: ServiceWorkerGlobalScope;

// Page navigations: the network, with the offline page only when the network fails. There is no
// time limit: a slow server answer is still the server's answer, and giving up on it would show
// "offline" to a reader who is online.
const livePages = new NetworkOnly();

// Public digest pages are kept for offline reading, and only when the server marks the response
// public for this request. The worker never decides that a page is public by itself.
const digestPages = new NetworkFirst({
	cacheName: DIGEST_CACHE,
	networkTimeoutSeconds: NAVIGATION_TIMEOUT_SECONDS,
	plugins: [
		{
			cacheWillUpdate: async ({ request, response }) =>
				mayStoreDigestPage(request, response) ? response : null,
		},
		new ExpirationPlugin({
			maxEntries: DIGEST_MAX_ENTRIES,
			maxAgeSeconds: DIGEST_MAX_AGE_SECONDS,
			// An entry the cache evicts is removed for good; none is kept past its age.
			purgeOnQuotaError: true,
		}),
	],
});

/** The offline page, stored for every visitor from a request that carries no cookie. */
async function storeOfflinePage(): Promise<void> {
	const response = await fetch(OFFLINE_PATH, {
		credentials: "omit",
		cache: "reload",
	});
	if (!response.ok) return;
	const cache = await caches.open(OFFLINE_CACHE);
	await cache.put(OFFLINE_PATH, response);
}

self.addEventListener("install", (event) => {
	event.waitUntil(storeOfflinePage().catch(() => undefined));
});

self.addEventListener("message", (event) => {
	// Sent only after the reader pressed Reload on the update notice.
	if (event.data?.type === "SKIP_WAITING") void self.skipWaiting();
});

const serwist = new Serwist({
	precacheEntries: self.__SW_MANIFEST,
	skipWaiting: false,
	clientsClaim: true,
	navigationPreload: false,
	runtimeCaching: [
		{
			matcher: ({ request, url }) =>
				request.mode === "navigate" && !isServerOnlyPath(url.pathname),
			handler: {
				async handle(options) {
					const url = new URL(options.request.url);
					try {
						if (isOfflinePage(url.pathname)) {
							try {
								return await livePages.handle(options);
							} catch {
								const cached = await caches.match(OFFLINE_PATH, {
									cacheName: OFFLINE_CACHE,
								});
								if (cached) return cached;
								throw new Error("no offline page");
							}
						}
						return await (isDigestPage(url.pathname)
							? digestPages
							: livePages
						).handle(options);
					} catch {
						return Response.redirect(offlineLocation(url), 302);
					}
				},
			},
		},
	],
});

serwist.addEventListeners();
