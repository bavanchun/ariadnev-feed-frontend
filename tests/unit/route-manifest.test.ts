import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decideAccess, safeReturnPath } from "#/app/access";
import {
	accountNav,
	activeNavId,
	adminNav,
	findRoute,
	primaryNav,
	routeManifest,
} from "#/app/route-manifest";

// Every route the approved prototype registers, by id.
const prototypeRouteIds = [
	"welcome",
	"sign-in",
	"sign-up",
	"check-email",
	"forgot-password",
	"reset-password",
	"onboarding",
	"home",
	"rankings",
	"repo",
	"compare",
	"feed",
	"digest",
	"digest-day",
	"search",
	"saved",
	"collections",
	"collection",
	"import-stars",
	"account",
	"account-prefs",
	"account-keys",
	"account-ai",
	"account-privacy",
	"notifications",
	"admin",
	"admin-sources",
	"admin-moderation",
	"admin-users",
	"admin-digests",
	"admin-ingestion",
	"admin-api",
	"admin-audit",
	"kit",
];

describe("the route manifest", () => {
	it("lists every prototype route id", () => {
		const ids = new Set<string>(routeManifest.map((route) => route.id));
		for (const id of prototypeRouteIds) expect(ids.has(id), id).toBe(true);
	});

	it("covers every route id the prototype source registers", () => {
		const source = ["core", "auth", "landing"]
			.map((name) =>
				readFileSync(
					new URL(
						`../../prototypes/depth-v2/screens/${name}.js`,
						import.meta.url,
					),
					"utf8",
				),
			)
			.join("\n");
		const registered = [
			...source.matchAll(/register\(\{\s*id:\s*"([a-z-]+)"/g),
		].map((match) => match[1]);
		expect(registered.length).toBeGreaterThan(10);
		const ids = new Set<string>(routeManifest.map((route) => route.id));
		for (const id of registered) expect(ids.has(id), id).toBe(true);
	});

	it("holds no path or id twice", () => {
		const paths = routeManifest.map((route) => route.path);
		const ids = routeManifest.map((route) => route.id);
		expect(new Set(paths).size).toBe(paths.length);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it("names a message in both languages for every title and nav label", () => {
		for (const locale of ["vi", "en"]) {
			const catalogue = JSON.parse(
				readFileSync(
					new URL(
						`../../src/i18n/messages/common/${locale}.json`,
						import.meta.url,
					),
					"utf8",
				),
			) as Record<string, string>;
			for (const route of routeManifest) {
				expect(catalogue[route.titleKey], `${locale} ${route.id}`).toBeTruthy();
			}
			for (const item of [...primaryNav, ...adminNav, ...accountNav]) {
				expect(catalogue[item.label], `${locale} ${item.id}`).toBeTruthy();
			}
		}
	});

	it("puts admin routes in the admin layout and member routes in the app layout", () => {
		for (const route of routeManifest) {
			if (route.access === "admin") expect(route.layout).toBe("admin");
			if (route.layout === "admin") expect(route.access).toBe("admin");
		}
	});

	it("finds a route by a concrete pathname", () => {
		expect(findRoute("/")?.id).toBe("welcome");
		expect(findRoute("/repos/astral-sh/uv")?.id).toBe("repo");
		expect(findRoute("/feed/abc")?.id).toBe("feed-item");
		expect(findRoute("/feed/")?.id).toBe("feed");
		expect(findRoute("/account/preferences")?.id).toBe("account-prefs");
		expect(findRoute("/nothing-here")).toBeUndefined();
	});

	it("keeps a section lit for its sub-routes", () => {
		expect(activeNavId("/repos/a/b")).toBe("rankings");
		expect(activeNavId("/collections/x")).toBe("collections");
		expect(activeNavId("/")).toBe("home");
	});

	it("points every nav item at a manifest path", () => {
		const paths = new Set<string>(routeManifest.map((route) => route.path));
		for (const item of [...primaryNav, ...adminNav]) {
			expect(paths.has(item.route), item.id).toBe(true);
		}
	});
});

describe("safeReturnPath", () => {
	it("accepts same-site paths with a query and hash", () => {
		expect(safeReturnPath("/home")).toBe("/home");
		expect(safeReturnPath("/feed?topic=ai#top")).toBe("/feed?topic=ai#top");
	});

	it("refuses absolute and protocol-relative URLs", () => {
		for (const value of [
			"https://evil.example/home",
			"//evil.example",
			"///evil.example",
			"http:evil.example",
			"javascript:alert(1)",
			"/\\evil.example",
			"\\\\evil.example",
			"/home\n",
			"home",
			"",
			42,
			null,
			undefined,
		]) {
			expect(safeReturnPath(value), String(value)).toBeNull();
		}
	});

	it("refuses a path that is too long", () => {
		expect(safeReturnPath(`/${"a".repeat(3000)}`)).toBeNull();
	});
});

describe("decideAccess", () => {
	const member = { roles: [] };
	const admin = { roles: ["admin"] };

	it("sends a guest on a member route to sign-in with the way back", () => {
		expect(
			decideAccess({ access: "member", viewer: null, location: "/saved?x=1" }),
		).toEqual({
			kind: "redirect",
			href: "/sign-in?return=%2Fsaved%3Fx%3D1",
		});
	});

	it("shows 403 on an admin route to a guest and to a plain member", () => {
		for (const viewer of [null, member]) {
			expect(
				decideAccess({ access: "admin", viewer, location: "/admin" }),
			).toEqual({ kind: "forbidden" });
		}
		expect(
			decideAccess({ access: "admin", viewer: admin, location: "/admin" }),
		).toEqual({ kind: "allow" });
	});

	it("sends a member away from a guest-only route, to a safe return or home", () => {
		expect(
			decideAccess({
				access: "guest-only",
				viewer: member,
				location: "/sign-in",
				returnTo: "/saved",
			}),
		).toEqual({ kind: "redirect", href: "/saved" });
		expect(
			decideAccess({
				access: "guest-only",
				viewer: member,
				location: "/sign-in",
				returnTo: "https://evil.example",
			}),
		).toEqual({ kind: "redirect", href: "/home" });
	});

	it("lets everyone open an any route", () => {
		expect(
			decideAccess({ access: "any", viewer: null, location: "/feed" }),
		).toEqual({ kind: "allow" });
	});
});
