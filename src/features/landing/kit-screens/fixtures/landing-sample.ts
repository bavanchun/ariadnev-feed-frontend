/**
 * Documentation for /kit: the landing page's sample content, reproducing the approved design
 * value for value so the screen can be compared with it. Product code never imports this file.
 */
import { getLocale } from "#/i18n/paraglide/runtime.js";
import type {
	DigestPreviewView,
	FeedPreviewView,
	HomePreviewView,
	RankingBoardView,
	RankRow,
} from "../../model";

export type Localised = { vi: string; en: string };
export const localised = (text: Localised): string => text[getLocale()];

type SampleRow = Omit<RankRow, "description"> & { description: Localised };
const rows = (list: SampleRow[]): RankRow[] =>
	list.map((row) => ({ ...row, description: localised(row.description) }));

const day: SampleRow[] = [
	{
		id: "browser-use/browser-use",
		owner: "browser-use",
		name: "browser-use",
		language: "Python",
		description: {
			vi: "Giúp AI agent dùng được các trang web.",
			en: "Make websites accessible for AI agents.",
		},
		gain: 1240,
		growth: 1.7553793884484712,
	},
	{
		id: "ollama/ollama",
		owner: "ollama",
		name: "ollama",
		language: "Go",
		description: {
			vi: "Chạy các mô hình ngôn ngữ lớn ngay trên máy của bạn.",
			en: "Get up and running with large language models locally.",
		},
		gain: 903,
		growth: 0.6125480779014633,
	},
	{
		id: "zed-industries/zed",
		owner: "zed-industries",
		name: "zed",
		language: "Rust",
		description: {
			vi: "Trình soạn code hiệu năng cao, nhiều người cùng sửa.",
			en: "Code at the speed of thought: a high-performance multiplayer code editor.",
		},
		gain: 518,
		growth: 0.8270532635074722,
	},
	{
		id: "astral-sh/uv",
		owner: "astral-sh",
		name: "uv",
		language: "Rust",
		description: {
			vi: "Trình quản lý gói và dự án Python cực nhanh.",
			en: "An extremely fast Python package and project manager.",
		},
		gain: 412,
		growth: 0.5097243529469986,
	},
	{
		id: "shadcn-ui/ui",
		owner: "shadcn-ui",
		name: "ui",
		language: "TypeScript",
		description: {
			vi: "Component đẹp sẵn, chép thẳng vào ứng dụng của bạn.",
			en: "Beautifully designed components you can copy into your apps.",
		},
		gain: 344,
		growth: 0.3867080354332479,
	},
];
const week: SampleRow[] = [
	{
		id: "browser-use/browser-use",
		owner: "browser-use",
		name: "browser-use",
		language: "Python",
		description: {
			vi: "Giúp AI agent dùng được các trang web.",
			en: "Make websites accessible for AI agents.",
		},
		gain: 7480,
		growth: 11.614906832298137,
	},
	{
		id: "ollama/ollama",
		owner: "ollama",
		name: "ollama",
		language: "Go",
		description: {
			vi: "Chạy các mô hình ngôn ngữ lớn ngay trên máy của bạn.",
			en: "Get up and running with large language models locally.",
		},
		gain: 6120,
		growth: 4.30379746835443,
	},
	{
		id: "zed-industries/zed",
		owner: "zed-industries",
		name: "zed",
		language: "Rust",
		description: {
			vi: "Trình soạn code hiệu năng cao, nhiều người cùng sửa.",
			en: "Code at the speed of thought: a high-performance multiplayer code editor.",
		},
		gain: 3870,
		growth: 6.5283400809716605,
	},
	{
		id: "astral-sh/uv",
		owner: "astral-sh",
		name: "uv",
		language: "Rust",
		description: {
			vi: "Trình quản lý gói và dự án Python cực nhanh.",
			en: "An extremely fast Python package and project manager.",
		},
		gain: 2930,
		growth: 3.741540033201379,
	},
	{
		id: "shadcn-ui/ui",
		owner: "shadcn-ui",
		name: "ui",
		language: "TypeScript",
		description: {
			vi: "Component đẹp sẵn, chép thẳng vào ứng dụng của bạn.",
			en: "Beautifully designed components you can copy into your apps.",
		},
		gain: 2310,
		growth: 2.6554776411081735,
	},
];
const month: SampleRow[] = [
	{
		id: "browser-use/browser-use",
		owner: "browser-use",
		name: "browser-use",
		language: "Python",
		description: {
			vi: "Giúp AI agent dùng được các trang web.",
			en: "Make websites accessible for AI agents.",
		},
		gain: 21500,
		growth: 42.6756649464073,
	},
	{
		id: "ollama/ollama",
		owner: "ollama",
		name: "ollama",
		language: "Go",
		description: {
			vi: "Chạy các mô hình ngôn ngữ lớn ngay trên máy của bạn.",
			en: "Get up and running with large language models locally.",
		},
		gain: 18400,
		growth: 14.16256157635468,
	},
	{
		id: "zed-industries/zed",
		owner: "zed-industries",
		name: "zed",
		language: "Rust",
		description: {
			vi: "Trình soạn code hiệu năng cao, nhiều người cùng sửa.",
			en: "Code at the speed of thought: a high-performance multiplayer code editor.",
		},
		gain: 11020,
		growth: 21.13945904469595,
	},
	{
		id: "astral-sh/uv",
		owner: "astral-sh",
		name: "uv",
		language: "Rust",
		description: {
			vi: "Trình quản lý gói và dự án Python cực nhanh.",
			en: "An extremely fast Python package and project manager.",
		},
		gain: 9120,
		growth: 12.645590682196339,
	},
	{
		id: "shadcn-ui/ui",
		owner: "shadcn-ui",
		name: "ui",
		language: "TypeScript",
		description: {
			vi: "Component đẹp sẵn, chép thẳng vào ứng dụng của bạn.",
			en: "Beautifully designed components you can copy into your apps.",
		},
		gain: 7020,
		growth: 8.53184248906174,
	},
];

export function sampleBoard(): RankingBoardView {
	return {
		rows: { day: rows(day), week: rows(week), month: rows(month) },
		updatedAt: "08:30",
		sampleSize: 16,
		sample: true,
	};
}

export const sampleFeed: FeedPreviewView = {
	items: [
		{
			id: "n2",
			title:
				"Outbox pattern trong .NET 10: tránh mất sự kiện khi RabbitMQ chập chờn",
			excerpt:
				"Bài viết đi qua cách lưu sự kiện cùng giao dịch, worker gửi lại và cách đảm bảo idempotent ở phía nhận.",
			lang: "vi",
			sourceName: "Viblo",
			publishedAt: "2026-11-23T07:48:00+07:00",
			score: null,
			domain: "blog.example.vn",
		},
		{
			id: "n1",
			title:
				"Running a 70B model on a single consumer GPU with 2-bit quantisation",
			excerpt:
				"We benchmarked accuracy loss across five tasks and found the drop smaller than expected below 3 bits.",
			lang: "en",
			sourceName: "Hacker News",
			publishedAt: "2026-11-23T08:12:00+07:00",
			score: 642,
			domain: "research.example.org",
		},
		{
			id: "n3",
			title: "astral-sh/uv 0.9: workspace lockfile sharing and faster resolver",
			excerpt:
				"Adds cross-platform lock sharing, a 2.3x faster resolver on cold caches and new `uv tool upgrade --all`.",
			lang: "en",
			sourceName: "GitHub Releases",
			publishedAt: "2026-11-23T07:25:00+07:00",
			score: null,
			domain: "github.com",
		},
		{
			id: "n6",
			title:
				"Thiết kế chữ cho giao diện tiếng Việt: dấu thanh, chiều cao dòng và font fallback",
			excerpt:
				"Dấu chồng như “ệ”, “ổ” cần khoảng trống phía trên; chọn line-height ít nhất 1,5 cho đoạn văn.",
			lang: "vi",
			sourceName: "Tạp chí Lập trình",
			publishedAt: "2026-11-23T05:35:00+07:00",
			score: null,
			domain: "tapchi.example.vn",
		},
		{
			id: "n8",
			title: "A supply-chain attack hid in a test fixture for eight months",
			excerpt:
				"The payload lived in a binary fixture that only unpacked during release builds.",
			lang: "en",
			sourceName: "Hacker News",
			publishedAt: "2026-11-23T04:10:00+07:00",
			score: 731,
			domain: "sec.example.net",
		},
	],
};

export const sampleHome: HomePreviewView = {
	tiles: [
		{ id: "pulse", width: 4, height: 2, total: 4736 },
		{
			id: "top-repos",
			width: 8,
			height: 4,
			rows: [
				{ id: "browser-use/browser-use", gain: 1240 },
				{ id: "ollama/ollama", gain: 903 },
				{ id: "zed-industries/zed", gain: 518 },
			],
		},
		{
			id: "rising",
			width: 4,
			height: 2,
			repo: "vietnamese-nlp/underthesea",
			growth: 30.500758725341427,
		},
		{
			id: "latest-news",
			width: 6,
			height: 4,
			headlines: [
				{
					title:
						"Running a 70B model on a single consumer GPU with 2-bit quantisation",
					lang: "en",
				},
				{
					title:
						"Outbox pattern trong .NET 10: tránh mất sự kiện khi RabbitMQ chập chờn",
					lang: "vi",
				},
				{
					title:
						"astral-sh/uv 0.9: workspace lockfile sharing and faster resolver",
					lang: "en",
				},
			],
		},
		{
			id: "releases",
			width: 6,
			height: 2,
			repo: "astral-sh/uv",
			version: "0.9.0",
			publishedAt: "2026-11-23T07:25:00+07:00",
		},
		{
			id: "digest",
			width: 6,
			height: 2,
			date: "2026-11-23T08:00:00+07:00",
			headline: "",
		},
	],
};

const digestHeadline: Localised = {
	vi: "Mô hình 70B chạy trên một GPU phổ thông, uv 0.9 ra mắt",
	en: "A 70B model on one consumer GPU, and uv 0.9 ships",
};

export function sampleHomeView(): HomePreviewView {
	return {
		tiles: sampleHome.tiles.map((tile) =>
			tile.id === "digest"
				? { ...tile, headline: localised(digestHeadline) }
				: tile,
		),
	};
}

export function sampleDigest(): DigestPreviewView {
	return {
		date: "2026-11-23T08:00:00+07:00",
		headline: localised(digestHeadline),
		counts: { stories: 9, repos: 5, releases: 3 },
		repos: [
			{ id: "browser-use/browser-use", gain: 7480 },
			{ id: "ollama/ollama", gain: 6120 },
			{ id: "zed-industries/zed", gain: 3870 },
		],
	};
}

/** The three ranking rows the REST example of the agents section lists. */
export const sampleAgentItems = [
	{ repo: "browser-use/browser-use", netStars: 1240 },
	{ repo: "ollama/ollama", netStars: 903 },
	{ repo: "zed-industries/zed", netStars: 518 },
];
