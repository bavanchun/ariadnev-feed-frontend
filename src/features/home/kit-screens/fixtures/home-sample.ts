// Documentation for /kit/screens: the prototype's sample data for the home screen, value for
// value, so the populated tiles can be compared with the prototype pixel by pixel. Nothing here
// is product data, and no file outside a kit screen or the kit may import it.

import type {
	HomeTileViews,
	Period,
	RankedRepo,
	RepoRef,
	StoryRow,
} from "../../model";

/** The moment the sample is written against: 23 Nov 2026, 08:30 in Ho Chi Minh City. */
export const sampleAnchor = new Date("2026-11-23T08:30:00+07:00");

/** The 06:00 daily snapshot before that moment. */
const snapshotAt = "2026-11-22T23:00:00.000Z";

type SampleRepo = {
	id: string;
	language: string;
	stars: number;
	delta: Record<Period, number>;
	/** Cumulative stars on each of the last 30 days. */
	spark: number[];
	/** The rank in each period before today's, from the snapshot series. */
	prevRank: Record<Period, number | null>;
};

const repos: SampleRepo[] = [
	{
		id: "astral-sh/uv",
		language: "Rust",
		stars: 81240,
		delta: { day: 412, week: 2930, month: 9120 },
		spark: [
			72589, 72874, 72958, 73341, 73665, 73973, 74087, 74363, 74696, 75018,
			75187, 75446, 75802, 76117, 76196, 76627, 76692, 76979, 77442, 77638,
			77755, 77973, 78310, 78963, 79343, 79503, 80050, 80573, 80828, 81240,
		],
		prevRank: { day: 4, week: 4, month: 2 },
	},
	{
		id: "tauri-apps/tauri",
		language: "Rust",
		stars: 97410,
		delta: { day: 188, week: 1544, month: 5210 },
		spark: [
			92489, 92530, 92696, 92895, 93131, 93198, 93464, 93554, 93729, 93888,
			94011, 94173, 94377, 94513, 94664, 94803, 94995, 95181, 95235, 95425,
			95663, 95762, 95866, 96123, 96478, 96588, 96737, 97090, 97222, 97410,
		],
		prevRank: { day: 7, week: 7, month: 7 },
	},
	{
		id: "oven-sh/bun",
		language: "Zig",
		stars: 79880,
		delta: { day: 266, week: 1902, month: 6340 },
		spark: [
			73904, 74009, 74141, 74346, 74685, 74840, 74975, 75210, 75395, 75550,
			75724, 75934, 76171, 76273, 76583, 76823, 76824, 77062, 77285, 77392,
			77672, 77969, 77978, 78478, 78785, 78951, 79256, 79460, 79614, 79880,
		],
		prevRank: { day: 6, week: 6, month: 5 },
	},
	{
		id: "ollama/ollama",
		language: "Go",
		stars: 148320,
		delta: { day: 903, week: 6120, month: 18400 },
		spark: [
			130656, 131043, 131271, 132039, 132480, 132655, 133436, 133844, 134281,
			134656, 135180, 135745, 136331, 136965, 137561, 137952, 138491, 139178,
			139709, 140302, 140669, 141381, 142200, 142722, 143433, 144672, 145309,
			146224, 147417, 148320,
		],
		prevRank: { day: 2, week: 1, month: 1 },
	},
	{
		id: "zed-industries/zed",
		language: "Rust",
		stars: 63150,
		delta: { day: 518, week: 3870, month: 11020 },
		spark: [
			52571, 52645, 52916, 53329, 53638, 53811, 54085, 54444, 54672, 54853,
			55184, 55525, 55858, 56166, 56430, 56726, 57222, 57434, 57897, 58124,
			58536, 58915, 59280, 59808, 60137, 60971, 61510, 61869, 62632, 63150,
		],
		prevRank: { day: 3, week: 2, month: 6 },
	},
	{
		id: "dotnet/aspire",
		language: "C#",
		stars: 5840,
		delta: { day: 142, week: 820, month: 2410 },
		spark: [
			3555, 3619, 3700, 3817, 3891, 4022, 4081, 4213, 4285, 4382, 4434, 4519,
			4593, 4644, 4716, 4777, 4812, 4875, 4886, 4913, 4954, 4977, 5020, 5024,
			5113, 5209, 5413, 5694, 5698, 5840,
		],
		prevRank: { day: 15, week: 13, month: 13 },
	},
	{
		id: "TanStack/router",
		language: "TypeScript",
		stars: 11240,
		delta: { day: 96, week: 640, month: 1980 },
		spark: [
			9319, 9415, 9433, 9513, 9549, 9618, 9688, 9715, 9799, 9861, 9880, 9955,
			10012, 10093, 10145, 10173, 10265, 10297, 10358, 10432, 10503, 10547,
			10600, 10712, 10749, 10851, 11024, 11102, 11144, 11240,
		],
		prevRank: { day: 12, week: 9, month: 10 },
	},
	{
		id: "valkey-io/valkey",
		language: "C",
		stars: 21730,
		delta: { day: 210, week: 1380, month: 3960 },
		spark: [
			17866, 18061, 18168, 18337, 18494, 18683, 18809, 18970, 19136, 19275,
			19437, 19530, 19646, 19758, 19882, 19963, 20013, 20119, 20172, 20212,
			20270, 20293, 20350, 20515, 20790, 21074, 21309, 21517, 21520, 21730,
		],
		prevRank: { day: 16, week: 11, month: 12 },
	},
	{
		id: "biomejs/biome",
		language: "Rust",
		stars: 19960,
		delta: { day: 131, week: 910, month: 2780 },
		spark: [
			17184, 17283, 17341, 17427, 17527, 17599, 17725, 17779, 17880, 17938,
			18081, 18108, 18185, 18343, 18345, 18446, 18558, 18621, 18756, 18759,
			18857, 18980, 19050, 19213, 19282, 19432, 19483, 19651, 19829, 19960,
		],
		prevRank: { day: 5, week: 8, month: 8 },
	},
	{
		id: "opentofu/opentofu",
		language: "Go",
		stars: 25410,
		delta: { day: 74, week: 520, month: 1610 },
		spark: [
			23805, 23878, 23893, 23989, 24006, 24067, 24094, 24157, 24208, 24287,
			24323, 24342, 24385, 24461, 24494, 24571, 24576, 24672, 24682, 24761,
			24816, 24825, 24890, 24953, 25040, 25134, 25195, 25235, 25336, 25410,
		],
		prevRank: { day: 10, week: 12, month: 11 },
	},
	{
		id: "grafana/grafana",
		language: "TypeScript",
		stars: 69820,
		delta: { day: 88, week: 610, month: 1880 },
		spark: [
			67950, 68052, 68052, 68150, 68186, 68280, 68318, 68366, 68418, 68498,
			68548, 68572, 68621, 68690, 68767, 68815, 68876, 68931, 68989, 69045,
			69106, 69169, 69210, 69341, 69405, 69526, 69542, 69614, 69732, 69820,
		],
		prevRank: { day: 9, week: 10, month: 9 },
	},
	{
		id: "openiddict/openiddict-core",
		language: "C#",
		stars: 4920,
		delta: { day: 38, week: 296, month: 840 },
		spark: [
			4089, 4109, 4142, 4155, 4175, 4195, 4215, 4245, 4264, 4291, 4315, 4332,
			4370, 4393, 4416, 4445, 4470, 4498, 4520, 4538, 4566, 4609, 4624, 4668,
			4718, 4748, 4808, 4854, 4882, 4920,
		],
		prevRank: { day: 13, week: 14, month: 14 },
	},
	{
		id: "shadcn-ui/ui",
		language: "TypeScript",
		stars: 89300,
		delta: { day: 344, week: 2310, month: 7020 },
		spark: [
			82345, 82612, 82918, 82977, 83230, 83506, 83709, 83925, 84058, 84271,
			84516, 84633, 85029, 85150, 85481, 85581, 85749, 85996, 86326, 86498,
			86707, 86858, 86990, 87572, 87882, 88060, 88412, 88880, 88956, 89300,
		],
		prevRank: { day: 11, week: 5, month: 3 },
	},
	{
		id: "browser-use/browser-use",
		language: "Python",
		stars: 71880,
		delta: { day: 1240, week: 7480, month: 21500 },
		spark: [
			50990, 51928, 52778, 53407, 54389, 55147, 56027, 57030, 57709, 58430,
			59229, 59811, 60641, 61027, 61577, 62008, 62622, 63064, 63183, 63547,
			63790, 64172, 64400, 64403, 66802, 67171, 69249, 69251, 70640, 71880,
		],
		prevRank: { day: 1, week: 3, month: 4 },
	},
	{
		id: "vietnamese-nlp/underthesea",
		language: "Python",
		stars: 1720,
		delta: { day: 64, week: 402, month: 1130 },
		spark: [
			615, 649, 714, 759, 794, 837, 888, 937, 961, 1020, 1039, 1065, 1119, 1149,
			1167, 1197, 1205, 1235, 1251, 1256, 1297, 1298, 1318, 1378, 1490, 1497,
			1517, 1537, 1656, 1720,
		],
		prevRank: { day: 8, week: 15, month: 16 },
	},
	{
		id: "rabbitmq/rabbitmq-server",
		language: "Erlang",
		stars: 12870,
		delta: { day: 22, week: 150, month: 470 },
		spark: [
			12407, 12422, 12442, 12453, 12466, 12484, 12487, 12498, 12516, 12537,
			12543, 12569, 12577, 12586, 12605, 12611, 12632, 12653, 12662, 12677,
			12688, 12706, 12720, 12731, 12770, 12789, 12793, 12820, 12848, 12870,
		],
		prevRank: { day: 14, week: 16, month: 15 },
	},
];

type SampleNews = {
	id: string;
	source: string;
	lang: "vi" | "en";
	minutesAgo: number;
	title: string;
	feed?: string;
	repo?: string;
	version?: string;
};

const news: SampleNews[] = [
	{
		id: "n1",
		source: "hn",
		lang: "en",
		minutesAgo: 18,
		title:
			"Running a 70B model on a single consumer GPU with 2-bit quantisation",
	},
	{
		id: "n2",
		source: "rss",
		lang: "vi",
		minutesAgo: 42,
		title:
			"Outbox pattern trong .NET 10: tránh mất sự kiện khi RabbitMQ chập chờn",
		feed: "Viblo",
	},
	{
		id: "n3",
		source: "release",
		lang: "en",
		minutesAgo: 65,
		title: "astral-sh/uv 0.9: workspace lockfile sharing and faster resolver",
		repo: "astral-sh/uv",
		version: "0.9.0",
	},
	{
		id: "n4",
		source: "devto",
		lang: "en",
		minutesAgo: 96,
		title: "Server functions as a BFF: keeping tokens out of the browser",
	},
	{
		id: "n5",
		source: "hn",
		lang: "en",
		minutesAgo: 130,
		title:
			"PostgreSQL 19 beta: what UUID v7 as a default means for index locality",
	},
	{
		id: "n6",
		source: "rss",
		lang: "vi",
		minutesAgo: 175,
		title:
			"Thiết kế chữ cho giao diện tiếng Việt: dấu thanh, chiều cao dòng và font fallback",
		feed: "Tạp chí Lập trình",
	},
	{
		id: "n7",
		source: "release",
		lang: "en",
		minutesAgo: 220,
		title: "dotnet/aspire 13.1: Grafana dashboards and Valkey integration",
		repo: "dotnet/aspire",
		version: "13.1.0",
	},
	{
		id: "n8",
		source: "hn",
		lang: "en",
		minutesAgo: 260,
		title: "A supply-chain attack hid in a test fixture for eight months",
	},
	{
		id: "n9",
		source: "devto",
		lang: "en",
		minutesAgo: 310,
		title:
			"Bring your own key: designing AI features users actually pay for themselves",
	},
	{
		id: "n10",
		source: "rss",
		lang: "vi",
		minutesAgo: 380,
		title: "OpenTofu với state trên R2: cấu hình khoá và sao lưu",
		feed: "DevOps VN",
	},
	{
		id: "n11",
		source: "hn",
		lang: "en",
		minutesAgo: 455,
		title: "The View Transitions API is now in every major browser",
	},
	{
		id: "n12",
		source: "release",
		lang: "en",
		minutesAgo: 520,
		title: "TanStack/router 1.140: typed search param middleware",
		repo: "TanStack/router",
		version: "1.140.0",
	},
];

const sourceNames: Record<string, string> = {
	hn: "Hacker News",
	rss: "RSS",
	release: "GitHub Releases",
	devto: "dev.to",
};

const digestHeadline = {
	vi: "Mô hình 70B chạy trên một GPU phổ thông, uv 0.9 ra mắt",
	en: "A 70B model on one consumer GPU, and uv 0.9 ships",
};
const digestRepos = [
	{ id: "browser-use/browser-use", week: 7480 },
	{ id: "ollama/ollama", week: 6120 },
	{ id: "zed-industries/zed", week: 3870 },
	{ id: "astral-sh/uv", week: 2930 },
	{ id: "shadcn-ui/ui", week: 2310 },
];
const digestDate = "2026-11-23";
const digestCounts = { stories: 9, repos: 5, releases: 3 };
const trackedRepositories = 38412;
const savedIds = [
	"ollama/ollama",
	"astral-sh/uv",
	"zed-industries/zed",
	"dotnet/aspire",
	"TanStack/router",
	"vietnamese-nlp/underthesea",
	"valkey-io/valkey",
];
const vietnameseFeeds = [
	{ name: "Viblo", perDay: 18.4 },
	{ name: "Tạp chí Lập trình", perDay: 6.2 },
	{ name: "DevOps VN", perDay: 3.8 },
];

const refOf = (id: string): RepoRef => {
	const [owner = "", name = ""] = id.split("/");
	return { owner, name };
};
const find = (id: string) => {
	const found = repos.find((repo) => repo.id === id);
	if (!found) throw new Error(`Sample repository ${id} is missing`);
	return found;
};
const growth = (repo: SampleRepo, period: Period) => {
	const base = repo.stars - repo.delta[period];
	return base > 0 ? (repo.delta[period] / base) * 100 : 0;
};
const byGain = (period: Period) =>
	[...repos].sort(
		(a, b) => b.delta[period] - a.delta[period] || b.stars - a.stars,
	);
const rankOf = (period: Period, id: string) =>
	byGain(period).findIndex((repo) => repo.id === id) + 1;
const at = (minutesAgo: number) =>
	new Date(sampleAnchor.getTime() - minutesAgo * 60_000).toISOString();
const story = (item: SampleNews): StoryRow => ({
	id: item.id,
	source: item.feed ?? sourceNames[item.source] ?? item.source,
	lang: item.lang,
	title: item.title,
	publishedAt: at(item.minutesAgo),
});

/** The view model of every home tile, as the prototype's sample data shows them. */
export function sampleHomeViews(locale: "vi" | "en"): HomeTileViews {
	const ranked = (period: Period): RankedRepo[] =>
		byGain(period).map((repo) => ({
			repo: refOf(repo.id),
			language: repo.language,
			rank: rankOf(period, repo.id),
			gain: repo.delta[period],
			growth: growth(repo, period),
			spark: repo.spark,
		}));
	const topRepos: HomeTileViews["top-repos"] = {
		day: ranked("day"),
		week: ranked("week"),
		month: ranked("month"),
	};

	const byGrowth = [...repos].sort(
		(a, b) => growth(b, "week") - growth(a, "week"),
	);
	const languageGain = new Map<string, number>();
	for (const repo of repos) {
		languageGain.set(
			repo.language,
			(languageGain.get(repo.language) ?? 0) + repo.delta.week,
		);
	}
	const releases = news.filter((item) => item.source === "release");
	const leader = byGain("day")[0];
	const movers = repos
		.map((repo) => ({
			repo: refOf(repo.id),
			from: repo.prevRank.day,
			to: rankOf("day", repo.id),
		}))
		.filter(
			(row): row is { repo: RepoRef; from: number; to: number } =>
				row.from !== null && row.from !== row.to,
		)
		.sort(
			(a, b) =>
				Math.abs(b.from - b.to) - Math.abs(a.from - a.to) || a.to - b.to,
		);

	return {
		pulse: {
			starsGained: repos.reduce((sum, repo) => sum + repo.delta.day, 0),
			newStories: news.length,
			tracked: trackedRepositories,
			sampled: repos.length,
			leader: leader
				? { repo: refOf(leader.id), gain: leader.delta.day }
				: null,
		},
		"top-repos": topRepos,
		rising: {
			sampled: repos.length,
			repos: byGrowth.map((repo) => ({
				repo: refOf(repo.id),
				growth: growth(repo, "week"),
				gain: repo.delta.week,
				spark: repo.spark,
				rank: rankOf("week", repo.id),
				previousRank: repo.prevRank.week,
			})),
		},
		"latest-news": { items: news.map(story) },
		releases: {
			items: releases.map((item) => ({
				...story(item),
				repo: item.repo ?? "",
				version: item.version ?? "",
			})),
		},
		languages: {
			rows: [...languageGain.entries()]
				.map(([language, gain]) => ({ language, gain }))
				.sort((a, b) => b.gain - a.gain),
		},
		digest: {
			date: `${digestDate}T00:00:00+07:00`,
			headline: digestHeadline[locale],
			counts: digestCounts,
			repos: digestRepos.map((row) => ({
				repo: refOf(row.id),
				gain: row.week,
			})),
			snapshotAt,
		},
		vietnamese: {
			items: news.filter((item) => item.lang === "vi").map(story),
			feeds: vietnameseFeeds,
		},
		saved: {
			repos: savedIds.map((id) => {
				const repo = find(id);
				return {
					repo: refOf(id),
					gainToday: repo.delta.day,
					spark: repo.spark,
				};
			}),
		},
		live: { session: [], movers, since: sampleAnchor.toISOString() },
	};
}
