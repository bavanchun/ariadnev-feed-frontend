import { describe, expect, it } from "vitest";
import {
	allUnavailable,
	allUnreachable,
	availabilityFromRoot,
} from "#/lib/api/availability";
import { FEATURE_NAMES, FEATURES } from "#/lib/api/features";
import type { HalResource } from "#/lib/api/hal";
import { ApiProblem, ApiUnreachable } from "#/lib/api/problem";
import {
	type AvailabilityDependencies,
	discoveryAnswers,
	loadAvailability,
	readRoot,
} from "#/server/availability";
import { createMemo } from "#/server/memo";

// The root document as the contract describes it: links only, no data.
const withFeed: HalResource = {
	_links: {
		self: { href: "/v1" },
		feedItems: { href: "/v1/feed/items{?cursor,limit}", templated: true },
		me: { href: "/v1/me" },
		openidConfiguration: { href: "/v1/.well-known/openid-configuration" },
	},
};

function without(resource: HalResource, relation: string): HalResource {
	const { [relation]: _removed, ...links } = resource._links as Record<
		string,
		unknown
	>;
	return { _links: links };
}

const signedOut = { configured: true, discoveryAnswering: true };

describe("availability from a root document", () => {
	it("turns a feature on exactly when its link is present", () => {
		const result = availabilityFromRoot(withFeed, signedOut);
		expect(result.feed).toBe("available");
		expect(result.me).toBe("available");
		expect(result.signIn).toBe("available");
		expect(result.rankings).toBe("unavailable");
	});

	it("flips a feature by adding or removing one link", () => {
		const before = availabilityFromRoot(
			without(withFeed, "feedItems"),
			signedOut,
		);
		expect(before.feed).toBe("unavailable");
		const after = availabilityFromRoot(withFeed, signedOut);
		expect(after.feed).toBe("available");
		// Nothing else moved.
		for (const feature of FEATURE_NAMES) {
			if (feature !== "feed") expect(after[feature]).toBe(before[feature]);
		}
	});

	it("offers a later feature once the backend adds its relation", () => {
		const relation = FEATURES.rankings.relation;
		const root: HalResource = {
			_links: {
				...(withFeed._links as object),
				[relation]: { href: "/v1/rankings" },
			},
		};
		expect(availabilityFromRoot(root, signedOut).rankings).toBe("available");
	});

	it("needs the sign-in configuration and a discovery answer for sign-in", () => {
		expect(
			availabilityFromRoot(withFeed, {
				configured: false,
				discoveryAnswering: true,
			}).signIn,
		).toBe("unavailable");
		expect(
			availabilityFromRoot(withFeed, {
				configured: true,
				discoveryAnswering: false,
			}).signIn,
		).toBe("unavailable");
		expect(
			availabilityFromRoot(without(withFeed, "openidConfiguration"), signedOut)
				.signIn,
		).toBe("unavailable");
	});

	it("covers every feature in the two fixed modes", () => {
		expect(new Set(Object.values(allUnavailable()))).toEqual(
			new Set(["unavailable"]),
		);
		expect(new Set(Object.values(allUnreachable()))).toEqual(
			new Set(["unreachable"]),
		);
		expect(Object.keys(allUnavailable())).toEqual(FEATURE_NAMES);
	});

	it("names each relation only once", () => {
		const relations = FEATURE_NAMES.map(
			(feature) => FEATURES[feature].relation,
		);
		expect(new Set(relations).size).toBe(relations.length);
	});
});

function dependencies(
	overrides: Partial<AvailabilityDependencies> = {},
): AvailabilityDependencies & {
	rootCalls: RequestInit[];
	discoveryCalls: string[];
} {
	const rootCalls: RequestInit[] = [];
	const discoveryCalls: string[] = [];
	return {
		env: {
			apiBaseUrl: "https://api.example",
			oidcIssuer: "https://api.example/v1/",
			oidcClientId: "web",
		},
		fetchRoot: async (options) => {
			rootCalls.push(options);
			return withFeed;
		},
		fetchDiscovery: async (url) => {
			discoveryCalls.push(url);
			return true;
		},
		rootMemo: createMemo<HalResource>(60_000),
		discoveryMemo: createMemo<boolean>(60_000),
		rootCalls,
		discoveryCalls,
		...overrides,
	};
}

describe("loadAvailability", () => {
	it("reports every feature unavailable, calling nothing, when the API is not configured", async () => {
		const deps = dependencies({
			env: { apiBaseUrl: null, oidcIssuer: null, oidcClientId: null },
		});
		expect(await loadAvailability(deps)).toEqual(allUnavailable());
		expect(deps.rootCalls).toHaveLength(0);
		expect(deps.discoveryCalls).toHaveLength(0);
	});

	it("reports every feature unreachable when the API does not answer", async () => {
		const deps = dependencies({
			fetchRoot: async () => {
				throw new ApiUnreachable();
			},
		});
		expect(await loadAvailability(deps)).toEqual(allUnreachable());
	});

	it("reports unreachable for a server error and unavailable for a refused request", async () => {
		const failing = (status: number) =>
			dependencies({
				fetchRoot: async () => {
					throw new ApiProblem({ status });
				},
			});
		expect(await loadAvailability(failing(503))).toEqual(allUnreachable());
		expect(await loadAvailability(failing(406))).toEqual(allUnavailable());
	});

	it("reads the discovery document at the link the API gave", async () => {
		const deps = dependencies();
		const result = await loadAvailability(deps);
		expect(deps.discoveryCalls).toEqual([
			"https://api.example/v1/.well-known/openid-configuration",
		]);
		expect(result.signIn).toBe("available");
	});

	it("refuses a discovery link that leaves the issuer's origin, without fetching it", async () => {
		const deps = dependencies({
			fetchRoot: async () => ({
				_links: {
					...(withFeed._links as object),
					openidConfiguration: {
						href: "https://elsewhere.example/.well-known/openid-configuration",
					},
				},
			}),
		});
		const result = await loadAvailability(deps);
		expect(deps.discoveryCalls).toHaveLength(0);
		expect(result.signIn).toBe("unavailable");
		expect(result.feed).toBe("available");
	});

	it("follows an absolute discovery link on the issuer's origin", async () => {
		const deps = dependencies({
			fetchRoot: async () => ({
				_links: {
					...(withFeed._links as object),
					openidConfiguration: {
						href: "https://api.example/v1/.well-known/openid-configuration",
					},
				},
			}),
		});
		expect((await loadAvailability(deps)).signIn).toBe("available");
		expect(deps.discoveryCalls).toEqual([
			"https://api.example/v1/.well-known/openid-configuration",
		]);
	});

	it("turns sign-in off for a failed probe and asks again after the failure window, not the full minute", async () => {
		let current = 0;
		const now = () => current;
		let failing = true;
		const calls: string[] = [];
		const deps = dependencies({
			discoveryMemo: createMemo<boolean>(60_000, { now }),
			rootMemo: createMemo<HalResource>(60_000, { now }),
			fetchDiscovery: async (url) => {
				calls.push(url);
				if (failing) throw new Error("Discovery answered 503.");
				return true;
			},
		});
		expect((await loadAvailability(deps)).signIn).toBe("unavailable");
		expect((await loadAvailability(deps)).signIn).toBe("unavailable");
		expect(calls).toHaveLength(1);
		failing = false;
		current += 5_000;
		expect((await loadAvailability(deps)).signIn).toBe("available");
		expect(calls).toHaveLength(2);
	});

	it("turns sign-in off when the discovery document does not answer", async () => {
		const result = await loadAvailability(
			dependencies({ fetchDiscovery: async () => false }),
		);
		expect(result.signIn).toBe("unavailable");
		expect(result.feed).toBe("available");
	});

	it("does not look for the discovery document when sign-in is not configured", async () => {
		const deps = dependencies({
			env: {
				apiBaseUrl: "https://api.example",
				oidcIssuer: null,
				oidcClientId: null,
			},
		});
		const result = await loadAvailability(deps);
		expect(deps.discoveryCalls).toHaveLength(0);
		expect(result.signIn).toBe("unavailable");
	});

	it("costs the backend one root call and one discovery call for a burst of page views", async () => {
		const deps = dependencies();
		await Promise.all([
			loadAvailability(deps),
			loadAvailability(deps),
			loadAvailability(deps),
		]);
		await loadAvailability(deps);
		expect(deps.rootCalls).toHaveLength(1);
		expect(deps.discoveryCalls).toHaveLength(1);
	});
});

describe("discoveryAnswers", () => {
	const answering = (status: number) =>
		(async () => new Response("{}", { status })) as unknown as typeof fetch;

	it("resolves for a success answer", async () => {
		await expect(
			discoveryAnswers("https://api.example/d", answering(200)),
		).resolves.toBe(true);
	});

	it("throws for an error answer, a redirect and a network failure", async () => {
		await expect(
			discoveryAnswers("https://api.example/d", answering(503)),
		).rejects.toThrow();
		await expect(
			discoveryAnswers("https://api.example/d", answering(302)),
		).rejects.toThrow();
		await expect(
			discoveryAnswers("https://api.example/d", (async () => {
				throw new TypeError("fetch failed");
			}) as unknown as typeof fetch),
		).rejects.toThrow();
	});

	it("does not follow a redirect", async () => {
		let init: RequestInit | undefined;
		await discoveryAnswers("https://api.example/d", (async (
			_url: string,
			options: RequestInit,
		) => {
			init = options;
			return new Response("{}");
		}) as unknown as typeof fetch);
		expect(init?.redirect).toBe("manual");
	});
});

describe("readRoot", () => {
	it("never uses the memo for a request with a token", async () => {
		const deps = dependencies();
		await readRoot(deps);
		await readRoot(deps, "token-1");
		await readRoot(deps, "token-1");
		await readRoot(deps);
		expect(deps.rootCalls).toHaveLength(3);
		const authorized = deps.rootCalls.filter(
			(call) =>
				new Headers(call.headers).get("Authorization") === "Bearer token-1",
		);
		expect(authorized).toHaveLength(2);
	});

	it("does not store a document fetched with a token for anonymous readers", async () => {
		const personal: HalResource = {
			_links: { self: { href: "/v1" }, me: { href: "/v1/me" } },
		};
		const deps = dependencies({
			fetchRoot: async (options) =>
				new Headers(options.headers).has("Authorization") ? personal : withFeed,
		});
		await readRoot(deps, "token-1");
		expect(await readRoot(deps)).toBe(withFeed);
	});
});
