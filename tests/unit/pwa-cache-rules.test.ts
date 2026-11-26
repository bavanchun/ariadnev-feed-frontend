import { describe, expect, it } from "vitest";
import {
	isDigestPage,
	isPrivatePath,
	mayStoreDigestPage,
	offlineLocation,
	retryTarget,
} from "../../src/pwa/cache-rules";

const get = (path: string) => ({
	method: "GET",
	url: `https://feed.example${path}`,
});

function page(headers: Record<string, string>, init: ResponseInit = {}) {
	return new Response("<html></html>", { status: 200, ...init, headers });
}

describe("which pages the service worker may store", () => {
	it("stores a digest page the server marked public", () => {
		const response = page({ "X-AV-Cacheable": "public" });
		expect(mayStoreDigestPage(get("/digest/2026-11-23"), response)).toBe(true);
	});

	it("refuses a digest page without the public marker", () => {
		expect(mayStoreDigestPage(get("/digest/2026-11-23"), page({}))).toBe(false);
	});

	it("refuses a private or no-store response even when the marker is present", () => {
		for (const control of [
			"private, no-store",
			"no-store",
			"private",
			"max-age=60, private",
		]) {
			const response = page({
				"X-AV-Cacheable": "public",
				"Cache-Control": control,
			});
			expect(mayStoreDigestPage(get("/digest/2026-11-23"), response)).toBe(
				false,
			);
		}
	});

	it("refuses a response that sets a cookie or came from a redirect", () => {
		// A plain object stands in for the response: a real Response hides Set-Cookie from scripts.
		expect(
			mayStoreDigestPage(get("/digest/2026-11-23"), {
				status: 200,
				type: "basic",
				redirected: false,
				headers: new Headers({
					"X-AV-Cacheable": "public",
					"Set-Cookie": "av-session=1",
				}),
			}),
		).toBe(false);
		expect(
			mayStoreDigestPage(get("/digest/2026-11-23"), {
				status: 200,
				type: "basic",
				redirected: true,
				headers: new Headers({ "X-AV-Cacheable": "public" }),
			}),
		).toBe(false);
	});

	it("refuses anything that is not a successful GET of a digest page", () => {
		const marked = page({ "X-AV-Cacheable": "public" });
		expect(mayStoreDigestPage(get("/digest"), marked)).toBe(false);
		expect(mayStoreDigestPage(get("/feed"), marked)).toBe(false);
		expect(
			mayStoreDigestPage(
				{ ...get("/digest/2026-11-23"), method: "POST" },
				marked,
			),
		).toBe(false);
		expect(
			mayStoreDigestPage(
				get("/digest/2026-11-23"),
				page({ "X-AV-Cacheable": "public" }, { status: 404 }),
			),
		).toBe(false);
	});

	it("never stores a private path, whatever its headers say", () => {
		const marked = page({ "X-AV-Cacheable": "public" });
		for (const path of [
			"/auth/callback",
			"/account/settings",
			"/admin/digests",
			"/api/v1/me",
			"/_serverFn/abc",
		]) {
			expect(isPrivatePath(path)).toBe(true);
			expect(mayStoreDigestPage(get(path), marked)).toBe(false);
		}
		expect(isPrivatePath("/authors")).toBe(false);
	});

	it("knows a digest page from the digest index", () => {
		expect(isDigestPage("/digest/2026-11-23")).toBe(true);
		expect(isDigestPage("/digest")).toBe(false);
		expect(isDigestPage("/digest/")).toBe(false);
	});
});

describe("the offline page address", () => {
	it("carries the page the visitor was heading for", () => {
		expect(offlineLocation(new URL("https://x.example/digest/a?b=1"))).toBe(
			"/offline?to=%2Fdigest%2Fa%3Fb%3D1",
		);
	});

	it("returns only to a local path that is not the offline page", () => {
		expect(retryTarget("/digest/a")).toBe("/digest/a");
		expect(retryTarget("//evil.example")).toBeNull();
		expect(retryTarget("https://evil.example")).toBeNull();
		expect(retryTarget("/\\evil.example")).toBeNull();
		expect(retryTarget("/offline?to=%2F")).toBeNull();
		expect(retryTarget(undefined)).toBeNull();
	});
});
