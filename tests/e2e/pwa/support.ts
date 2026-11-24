// Lets the browser report the requests the service worker makes itself, so a test can answer them.
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = "1";

import type { Page } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

/** Opens a page and waits until the service worker is active and controls it. */
export async function openWithWorker(page: Page, path = "/") {
	await page.goto(path);
	await waitForHydration(page);
	await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
		if (navigator.serviceWorker.controller) return;
		await new Promise<void>((resolve) =>
			navigator.serviceWorker.addEventListener(
				"controllerchange",
				() => resolve(),
				{
					once: true,
				},
			),
		);
	});
}

export type StoredRequest = { cache: string; url: string };

/** Every request held in every cache of the page's origin. */
export async function storedRequests(page: Page): Promise<StoredRequest[]> {
	return page.evaluate(async () => {
		const found: { cache: string; url: string }[] = [];
		for (const name of await caches.keys()) {
			const cache = await caches.open(name);
			for (const request of await cache.keys()) {
				found.push({ cache: name, url: new URL(request.url).pathname });
			}
		}
		return found;
	});
}
