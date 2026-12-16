import { describe, expect, it, vi } from "vitest";
import {
	loadCompare,
	loadRepository,
	type RepositoriesServiceDependencies,
} from "#/features/repos/repos-service";
import { ApiProblem } from "#/lib/api/problem";
import { createPublicCache } from "#/server/public-cache";
import type { ApiResponse } from "#/server/public-read";

const link = (href: string) => ({ href });
const repositoryUrl = (owner: string, name: string) =>
	`/v1/repositories/${owner}/${name}`;
const rankingUrl = (period: string, { limit }: { limit: number }) =>
	`/v1/rankings/${period}?limit=${limit}`;

function repository(overrides: Record<string, unknown> = {}) {
	return {
		fullName: "acme/widget",
		owner: "acme",
		name: "widget",
		description: "A widget",
		language: "TypeScript",
		topics: ["feed"],
		stars: 250,
		gains: { day: 3, week: 20, month: 60 },
		trend: Array.from({ length: 90 }, (_, index) => 100 + index),
		trendEndsOn: "2026-12-15",
		forks: 10,
		licence: "MIT",
		homepage: null,
		trackedSince: "2026-01-01",
		archived: false,
		snapshotAt: "2026-12-15T03:00:00+00:00",
		updatedAt: "2026-12-15T03:01:00+00:00",
		weeklyRank: { current: 7, previous: 9, eligible: 100 },
		weeklyRankHistory: [null, 8, 7],
		dailyNetChange: [4, null, -1],
		_links: {
			self: link("/v1/repositories/acme/widget-renamed"),
			starHistory: link("/v1/repositories/acme/widget/star-history"),
			rankings: link("/v1/rankings/{period}{?cursor,limit}"),
			original: link("https://github.com/acme/widget-renamed"),
		},
		_embedded: {
			related: [
				{
					fullName: "acme/other",
					owner: "acme",
					name: "other",
					description: null,
					language: null,
					topics: [],
					stars: 80,
					gains: { day: null, week: 6, month: null },
					trend: [null, 80],
					trendEndsOn: "2026-12-15",
					_links: {
						self: link("/v1/repositories/acme/other"),
						original: link("https://github.com/acme/other"),
					},
				},
			],
		},
		...overrides,
	};
}

function ranking() {
	return {
		period: "week",
		asOf: "2026-12-15",
		windowStart: "2026-12-08",
		snapshotAt: "2026-12-15T03:00:00+00:00",
		publishedAt: "2026-12-15T03:05:00+00:00",
		eligibleCount: 37,
		trackedCount: 80,
		languages: [],
		_links: {
			self: link("/v1/rankings/week?limit=10"),
			repository: link("/v1/repositories/{owner}/{name}"),
		},
		_embedded: {
			entries: [
				{
					rank: 1,
					previousRank: null,
					gain: 90,
					growthPercent: 10,
					starsStart: 900,
					starsEnd: 990,
					_embedded: {
						repository: {
							fullName: "acme/top",
							owner: "acme",
							name: "top",
							description: null,
							language: "TypeScript",
							topics: [],
							stars: 100,
							gains: { day: 4, week: 90, month: 120 },
							trend: [100, 110],
							trendEndsOn: "2026-12-15",
							_links: {
								self: link("/v1/repositories/acme/top"),
								original: link("https://github.com/acme/top"),
							},
						},
					},
				},
			],
		},
	};
}

type Reply = { data: unknown; status?: number; headers?: Headers } | Error;

function setup(replies: Reply[] = []): {
	deps: RepositoriesServiceDependencies;
	calls: Array<{ url: string; init: RequestInit }>;
} {
	const queue = [...replies];
	const calls: Array<{ url: string; init: RequestInit }> = [];
	const request = vi.fn(
		async (url: string, init: RequestInit): Promise<ApiResponse> => {
			calls.push({ url, init });
			const reply = queue.shift() ?? { data: {} };
			if (reply instanceof Error) throw reply;
			return {
				data: reply.data,
				status: reply.status ?? 200,
				headers: reply.headers ?? new Headers(),
			};
		},
	);
	return {
		deps: {
			request,
			urls: { repository: repositoryUrl, ranking: rankingUrl },
			cache: createPublicCache(),
		},
		calls,
	};
}

describe("repository source", () => {
	it("maps repository data and preserves a null daily flow gap", async () => {
		const { deps, calls } = setup([
			{ data: repository() },
			{ data: ranking() },
		]);
		const view = await loadRepository({ owner: "acme", name: "widget" }, deps);
		expect(calls[0]?.url).toBe(repositoryUrl("acme", "widget"));
		expect(view).toMatchObject({
			kind: "repository",
			id: "acme/widget",
			description: "A widget",
			totals: repository().trend,
			endsOn: "2026-12-15",
			rank: { current: 7, previous: 9, ranked: 100 },
			flow: [{ net: 4 }, { net: null }, { net: -1 }],
			snapshotAt: "2026-12-15T03:00:00+00:00",
			related: [
				{ id: "acme/other", weekGain: 6, description: "", totals: [null, 80] },
			],
		});
		expect(view.news).toEqual([]);
	});

	it("passes an API 404 through as a 404 problem", async () => {
		const { deps } = setup([
			new ApiProblem({ status: 404, title: "Not Found" }),
			{ data: ranking() },
		]);
		await expect(
			loadRepository({ owner: "acme", name: "missing" }, deps),
		).rejects.toMatchObject({
			name: "ApiProblem",
			status: 404,
		});
	});

	it("rejects a malformed owner before making a request", async () => {
		const { deps, calls } = setup([
			{ data: repository() },
			{ data: ranking() },
		]);
		await expect(
			loadRepository({ owner: "../private", name: "repo" }, deps),
		).rejects.toMatchObject({
			name: "ApiProblem",
			status: 404,
		});
		expect(calls).toHaveLength(0);
	});

	it("reuses the cached view after a 304", async () => {
		const { deps, calls } = setup([
			{ data: repository(), headers: new Headers({ ETag: '"repo-v1"' }) },
			{ data: ranking() },
			{ data: undefined, status: 304 },
			{ data: ranking() },
		]);
		const first = await loadRepository({ owner: "acme", name: "widget" }, deps);
		const second = await loadRepository(
			{ owner: "acme", name: "widget" },
			deps,
		);
		expect(second).toEqual(first);
		expect(new Headers(calls[2]?.init.headers).get("If-None-Match")).toBe(
			'"repo-v1"',
		);
	});
});

describe("compare source", () => {
	it("maps repository series, ranking metadata, and candidate rows", async () => {
		const { deps } = setup([{ data: repository() }, { data: ranking() }]);
		const view = await loadCompare(["acme/widget"], deps);
		expect(view).toMatchObject({
			kind: "compare",
			endsOn: "2026-12-15",
			ranked: 37,
			candidates: [{ id: "acme/top", weekGain: 90 }],
			repos: [
				{
					id: "acme/widget",
					href: "/repos/acme/widget",
					weekGrowth: (20 / 230) * 100,
					weekRank: 7,
					totals: repository().trend,
				},
			],
		});
	});

	it("aligns totals by UTC date, including disjoint and missing trends", async () => {
		const current = repository({ fullName: "acme/current" });
		const older = repository({
			fullName: "acme/older",
			trend: Array.from({ length: 90 }, (_, index) => index),
			trendEndsOn: "2026-12-14",
		});
		const disjoint = repository({
			fullName: "acme/disjoint",
			trend: Array.from({ length: 90 }, (_, index) => index),
			trendEndsOn: "2026-09-16",
		});
		const missing = repository({
			fullName: "acme/missing-trend",
			trend: null,
			trendEndsOn: null,
		});
		const { deps } = setup([
			{ data: current },
			{ data: older },
			{ data: disjoint },
			{ data: missing },
			{ data: ranking() },
		]);
		const view = await loadCompare(
			["acme/current", "acme/older", "acme/disjoint", "acme/missing-trend"],
			deps,
		);
		expect(view.repos[0]?.totals).toEqual(current.trend);
		expect(view.repos[1]?.totals).toEqual([
			...(older.trend as number[]).slice(1),
			null,
		]);
		expect(view.repos[2]?.totals).toEqual(Array(90).fill(null));
		expect(view.repos[3]?.totals).toEqual(Array(90).fill(null));
	});

	it("aligns weekly rank history when publication is one day before the count", async () => {
		const week = ranking();
		week.asOf = "2026-12-14";
		const { deps } = setup([{ data: repository() }, { data: week }]);
		const view = await loadRepository({ owner: "acme", name: "widget" }, deps);
		expect(view.endsOn).toBe("2026-12-15");
		expect(view.rankHistory).toEqual([8, 7, null]);
	});

	it("fills rank history with null before the first weekly publication", async () => {
		const { deps } = setup([
			{ data: repository() },
			new ApiProblem({
				status: 404,
				type: "https://feed.ariadnev.com/problems/ranking-not-published",
			}),
		]);
		const view = await loadRepository({ owner: "acme", name: "widget" }, deps);
		expect(view.rankHistory).toEqual(Array(3).fill(null));
	});

	it("fails the whole comparison when one repository is unknown", async () => {
		const { deps } = setup([
			{ data: repository() },
			new ApiProblem({ status: 404, title: "Not Found" }),
			{ data: ranking() },
		]);
		await expect(
			loadCompare(["acme/widget", "acme/missing"], deps),
		).rejects.toMatchObject({
			name: "ApiProblem",
			status: 404,
		});
	});

	it.each([
		["ranking fails first", 0, 10],
		["repository fails first", 10, 0],
	])(
		"gives repository 404 precedence when %s",
		async (_label, rankingDelay, repoDelay) => {
			const { deps } = setup();
			deps.request = async (url) => {
				await new Promise((resolve) =>
					setTimeout(
						resolve,
						url.startsWith("/v1/rankings") ? rankingDelay : repoDelay,
					),
				);
				throw new ApiProblem({
					status: url.startsWith("/v1/rankings") ? 503 : 404,
				});
			};
			await expect(loadCompare(["acme/missing"], deps)).rejects.toMatchObject({
				status: 404,
			});
		},
	);

	it.each([
		["ranking fails first", 0, 10],
		["repository fails first", 10, 0],
	])(
		"gives repository 404 precedence on detail when %s",
		async (_label, rankingDelay, repoDelay) => {
			const { deps } = setup();
			deps.request = async (url) => {
				await new Promise((resolve) =>
					setTimeout(
						resolve,
						url.startsWith("/v1/rankings") ? rankingDelay : repoDelay,
					),
				);
				throw new ApiProblem({
					status: url.startsWith("/v1/rankings") ? 503 : 404,
				});
			};
			await expect(
				loadRepository({ owner: "acme", name: "missing" }, deps),
			).rejects.toMatchObject({ status: 404 });
		},
	);

	it("does not request repositories when the comparison has no ids", async () => {
		const { deps, calls } = setup([{ data: ranking() }]);
		const view = await loadCompare([], deps);
		expect(calls.map(({ url }) => url)).toEqual([
			rankingUrl("week", { limit: 10 }),
		]);
		expect(view.repos).toEqual([]);
		expect(view.ranked).toBe(37);
		expect(view.candidates).toEqual([{ id: "acme/top", weekGain: 90 }]);
	});

	it("returns no candidates and zero ranked repositories before the week ranking is published", async () => {
		const unpublished = new ApiProblem({
			status: 404,
			type: "https://feed.ariadnev.com/problems/ranking-not-published",
		});
		const { deps, calls } = setup([unpublished]);
		const view = await loadCompare([], deps);
		expect(calls).toHaveLength(1);
		expect(view).toMatchObject({
			kind: "compare",
			repos: [],
			ranked: 0,
			candidates: [],
		});
	});
});
