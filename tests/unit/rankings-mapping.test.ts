import { describe, expect, it, vi } from "vitest";
import { isTileView } from "#/features/home/tiles/tile-view-guards";
import type { Period, PublishedRankings } from "#/features/rankings/model";
import {
	loadRankings,
	loadRankingTile,
	type RankingsServiceDependencies,
} from "#/features/rankings/rankings-service";
import { load } from "#/features/rankings/sources/rankings";
import { ApiProblem, ApiUnreachable } from "#/lib/api/problem";
import { createPublicCache } from "#/server/public-cache";

const NOT_PUBLISHED =
	"https://feed.ariadnev.com/problems/ranking-not-published";
const link = (href: string) => ({ href });

type EntryOptions = {
	rank: number;
	growth?: number | null;
	gain?: number;
	previousRank?: number | null;
	repository?: Record<string, unknown>;
};

function entry({
	rank,
	growth = 1.5,
	gain = 100 - rank,
	previousRank = rank + 1,
	repository = {},
}: EntryOptions) {
	const name = `repo-${rank}`;
	return {
		rank,
		previousRank,
		gain,
		growthPercent: growth,
		starsStart: 1000,
		starsEnd: 1000 + gain,
		_embedded: {
			repository: {
				fullName: `acme/${name}`,
				owner: "acme",
				name,
				description: `About ${name}`,
				language: "Go",
				topics: [],
				stars: 5000 + rank,
				gains: { day: gain, week: gain, month: gain },
				trend: [null, 990, 1000],
				trendEndsOn: "2026-12-15",
				_links: {
					self: link(`/v1/repositories/acme/${name}`),
					original: link(`https://github.com/acme/${name}`),
				},
				...repository,
			},
		},
	};
}

function ranking(period: Period, entries: unknown[], extra = {}) {
	return {
		period,
		asOf: "2026-12-15",
		windowStart: "2026-12-08",
		snapshotAt: "2026-12-16T00:10:00+00:00",
		publishedAt: "2026-12-16T00:30:00+00:00",
		eligibleCount: 412,
		trackedCount: 900,
		languages: [{ language: "Go", gain: 300 }],
		_links: {
			self: link(`/v1/rankings/${period}?limit=100`),
			repository: link("/v1/repositories/{owner}/{name}"),
		},
		_embedded: { entries },
		...extra,
	};
}

const notPublished = () =>
	new ApiProblem({ status: 404, type: NOT_PUBLISHED, title: "Not Found" });

type Reply = { data?: unknown; status?: number; etag?: string } | Error;

/** Answers by period, in the order given for it; the last reply of a period repeats. */
function setup(replies: Partial<Record<Period, Reply[]>>) {
	const calls: Array<{ url: string; init: RequestInit }> = [];
	const queues = new Map(
		Object.entries(replies).map(([period, list]) => [period, [...list]]),
	);
	const request = vi.fn(async (url: string, init: RequestInit) => {
		calls.push({ url, init });
		const period = url.slice("/v1/rankings/".length).split("?")[0] ?? "";
		const queue = queues.get(period);
		const reply = queue && queue.length > 1 ? queue.shift() : queue?.[0];
		if (!reply) throw new Error(`No reply for ${url}`);
		if (reply instanceof Error) throw reply;
		return {
			data: reply.data ?? {},
			status: reply.status ?? 200,
			headers: new Headers(reply.etag ? { ETag: reply.etag } : {}),
		};
	});
	const deps: RankingsServiceDependencies = {
		request,
		// Same shape as the generated client's builder, which needs the server runtime to load.
		url: (period, { limit }) => `/v1/rankings/${period}?limit=${limit}`,
		cache: createPublicCache(),
	};
	return { deps, calls, request };
}

const published = async (
	period: Period,
	deps: RankingsServiceDependencies,
): Promise<PublishedRankings> => {
	const view = await loadRankings(period, deps);
	if (view.state !== "published") throw new Error("Expected a published view");
	return view;
};

describe("rankings mapping", () => {
	it("maps a published ranking to the screen's view", async () => {
		const { deps, calls } = setup({
			week: [{ data: ranking("week", [entry({ rank: 1 })]) }],
		});
		const view = await published("week", deps);
		expect(calls[0]?.url).toBe("/v1/rankings/week?limit=100");
		expect(view).toEqual({
			kind: "rankings",
			state: "published",
			period: "week",
			eligibleCount: 412,
			trackedCount: 900,
			asOf: "2026-12-15",
			snapshotAt: "2026-12-16T00:10:00+00:00",
			updatedAt: "2026-12-16T00:30:00+00:00",
			repos: [
				{
					id: "acme/repo-1",
					href: "/repos/acme/repo-1",
					language: "Go",
					description: "About repo-1",
					stars: 5001,
					rank: 1,
					previousRank: 2,
					gains: { day: 99, week: 99, month: 99 },
					growthPercent: 1.5,
					previousRanks: { day: null, week: 2, month: null },
					trend: [null, 990, 1000],
				},
			],
		});
	});

	it("keeps absent figures empty and falls back to the publication time", async () => {
		const { deps } = setup({
			day: [
				{
					data: ranking(
						"day",
						[
							entry({
								rank: 1,
								growth: null,
								gain: 7,
								previousRank: null,
								repository: {
									language: null,
									description: null,
									trend: null,
									gains: { day: null, week: null, month: null },
								},
							}),
						],
						{ snapshotAt: null },
					),
				},
			],
		});
		const view = await published("day", deps);
		expect(view.snapshotAt).toBe(view.updatedAt);
		expect(view.repos[0]).toMatchObject({
			language: "",
			description: "",
			growthPercent: null,
			previousRank: null,
			trend: [],
			// The ranked period keeps the entry's own gain; the others have no baseline.
			gains: { day: 7, week: null, month: null },
		});
	});

	it("shows the publication's gain for the ranked period, not the repository's later count", async () => {
		const { deps } = setup({
			week: [
				{
					data: ranking("week", [
						entry({
							rank: 1,
							gain: 40,
							repository: { gains: { day: 5, week: 52, month: 90 } },
						}),
					]),
				},
			],
		});
		const view = await published("week", deps);
		expect(view.repos[0]?.gains).toEqual({ day: 5, week: 40, month: 90 });
	});

	it("says a period is collecting when the API has not published it", async () => {
		const { deps } = setup({ month: [notPublished()] });
		expect(await loadRankings("month", deps)).toEqual({
			kind: "rankings",
			state: "collecting",
			period: "month",
			startsOn: null,
		});
	});

	it.each([
		["another 404", new ApiProblem({ status: 404, title: "Not Found" })],
		["a 500", new ApiProblem({ status: 500, type: NOT_PUBLISHED })],
		["an unreachable API", new ApiUnreachable()],
	])("passes %s through unchanged", async (_name, error) => {
		const { deps } = setup({ week: [error] });
		await expect(loadRankings("week", deps)).rejects.toBe(error);
	});

	it("reports an answer that does not fit the contract as an unreachable API", async () => {
		const { deps } = setup({ week: [{ data: { nonsense: true } }] });
		await expect(loadRankings("week", deps)).rejects.toBeInstanceOf(
			ApiUnreachable,
		);
	});

	it("revalidates with the ETag and reuses the kept view on a 304", async () => {
		const { deps, calls } = setup({
			week: [
				{ data: ranking("week", [entry({ rank: 1 })]), etag: '"v1"' },
				{ status: 304 },
			],
		});
		const first = await loadRankings("week", deps);
		const second = await loadRankings("week", deps);
		expect(second).toEqual(first);
		expect(new Headers(calls[1]?.init.headers).get("If-None-Match")).toBe(
			'"v1"',
		);
	});
});

describe("ranking tiles", () => {
	const seven = (period: Period) =>
		ranking(
			period,
			[1, 2, 3, 4, 5, 6, 7].map((rank) => entry({ rank })),
		);

	it("takes the first five rows of each period, the same rows the page maps", async () => {
		const { deps, calls } = setup({
			day: [{ data: seven("day") }],
			week: [{ data: seven("week") }],
			month: [notPublished()],
		});
		const tile = await loadRankingTile("top-repos", deps);
		expect(isTileView("top-repos", tile)).toBe(true);
		if (!isTileView("top-repos", tile)) return;
		for (const period of ["day", "week"] as const) {
			const page = await published(period, deps);
			expect(
				tile[period].map((row) => ({
					id: `${row.repo.owner}/${row.repo.name}`,
					rank: row.rank,
					gain: row.gain,
					growth: row.growth,
				})),
			).toEqual(
				page.repos.slice(0, 5).map((row) => ({
					id: row.id,
					rank: row.rank,
					gain: row.gains[period],
					growth: row.growthPercent,
				})),
			);
		}
		expect(tile.month).toEqual([]);
		expect(new Set(calls.map((call) => call.url))).toEqual(
			new Set(
				["day", "week", "month"].map(
					(period) => `/v1/rankings/${period}?limit=100`,
				),
			),
		);
	});

	it("draws the last 30 days of the trend without the untracked ones, and keeps a null growth", async () => {
		const trend = [...Array.from({ length: 40 }, (_, day) => day), null, 40];
		const data = ranking("day", [
			entry({ rank: 1, growth: null, repository: { trend } }),
		]);
		const { deps } = setup({
			day: [{ data }],
			week: [notPublished()],
			month: [notPublished()],
		});
		const tile = await loadRankingTile("top-repos", deps);
		if (!isTileView("top-repos", tile)) throw new Error("Not the tile's view");
		expect(tile.day[0]?.growth).toBeNull();
		expect(tile.day[0]?.spark).toEqual([
			...Array.from({ length: 28 }, (_, day) => day + 12),
			40,
		]);
	});

	it("ranks rising repositories by growth, ties by rank, leaving out those without one", async () => {
		const growth = [2, null, 9, 4, 9, 1, 3];
		const data = ranking(
			"week",
			growth.map((value, index) => entry({ rank: index + 1, growth: value })),
		);
		const { deps } = setup({ week: [{ data }] });
		const tile = await loadRankingTile("rising", deps);
		if (!isTileView("rising", tile)) throw new Error("Not the tile's view");
		expect(tile.sampled).toBe(412);
		expect(tile.repos.map((row) => row.rank)).toEqual([3, 5, 4, 7, 1]);
		expect(tile.repos[0]).toMatchObject({
			repo: { owner: "acme", name: "repo-3" },
			growth: 9,
			gain: 97,
			previousRank: 4,
		});
	});

	it("takes the week's language totals", async () => {
		const { deps } = setup({ week: [{ data: ranking("week", []) }] });
		expect(await loadRankingTile("languages", deps)).toEqual({
			rows: [{ language: "Go", gain: 300 }],
		});
	});

	it("is empty while the week is collecting", async () => {
		const { deps } = setup({ week: [notPublished()] });
		expect(await loadRankingTile("rising", deps)).toEqual({
			repos: [],
			sampled: 0,
		});
		expect(await loadRankingTile("languages", deps)).toEqual({ rows: [] });
	});

	it("gives the pulse tile nothing and asks the API nothing", async () => {
		const { deps, request } = setup({});
		expect(await loadRankingTile("pulse", deps)).toEqual({});
		expect(await load({ tile: "pulse" })).toEqual({});
		expect(request).not.toHaveBeenCalled();
	});
});
