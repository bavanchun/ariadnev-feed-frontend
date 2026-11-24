/*
 * Sample content for /kit/screens: documentation that reproduces the approved design's own
 * sample editions value for value. It is never product data and nothing outside the kit's
 * screens imports it.
 */
import { getLocale } from "#/i18n/paraglide/runtime.js";
import { feedFixtureItems } from "../../../feed/kit-screens/fixtures/feed-items";
import type { DigestEditionView, DigestLinkView } from "../../model";

type Texts = { vi: string; en: string };
const pick = (texts: Texts) => (getLocale() === "vi" ? texts.vi : texts.en);

const editions: {
	date: string;
	headline: Texts;
	lead: string;
	stories: string[];
	repos: { id: string; week: number; description: Texts }[];
	releases: {
		repoId: string;
		version: string;
		title: string;
		language: string;
	}[];
}[] = [
	{
		date: "2026-11-23",
		headline: {
			vi: "Mô hình 70B chạy trên một GPU phổ thông, uv 0.9 ra mắt",
			en: "A 70B model on one consumer GPU, and uv 0.9 ships",
		},
		lead: "n1",
		stories: ["n2", "n4", "n5", "n6", "n8", "n9", "n10", "n11"],
		repos: [
			{
				id: "browser-use/browser-use",
				week: 7480,
				description: {
					vi: "Giúp AI agent dùng được các trang web.",
					en: "Make websites accessible for AI agents.",
				},
			},
			{
				id: "ollama/ollama",
				week: 6120,
				description: {
					vi: "Chạy các mô hình ngôn ngữ lớn ngay trên máy của bạn.",
					en: "Get up and running with large language models locally.",
				},
			},
			{
				id: "zed-industries/zed",
				week: 3870,
				description: {
					vi: "Trình soạn code hiệu năng cao, nhiều người cùng sửa.",
					en: "Code at the speed of thought: a high-performance multiplayer code editor.",
				},
			},
			{
				id: "astral-sh/uv",
				week: 2930,
				description: {
					vi: "Trình quản lý gói và dự án Python cực nhanh.",
					en: "An extremely fast Python package and project manager.",
				},
			},
			{
				id: "shadcn-ui/ui",
				week: 2310,
				description: {
					vi: "Component đẹp sẵn, chép thẳng vào ứng dụng của bạn.",
					en: "Beautifully designed components you can copy into your apps.",
				},
			},
		],
		releases: [
			{
				repoId: "astral-sh/uv",
				version: "0.9.0",
				title: "0.9: workspace lockfile sharing and faster resolver",
				language: "en",
			},
			{
				repoId: "dotnet/aspire",
				version: "13.1.0",
				title: "13.1: Grafana dashboards and Valkey integration",
				language: "en",
			},
			{
				repoId: "TanStack/router",
				version: "1.140.0",
				title: "1.140: typed search param middleware",
				language: "en",
			},
		],
	},
	{
		date: "2026-11-22",
		headline: {
			vi: "Tấn công chuỗi cung ứng ẩn trong test fixture suốt tám tháng",
			en: "A supply-chain attack hid in a test fixture for eight months",
		},
		lead: "n8",
		stories: ["n5", "n6", "n9", "n10", "n11", "n1", "n2", "n4"],
		repos: [
			{
				id: "browser-use/browser-use",
				week: 6468,
				description: {
					vi: "Giúp AI agent dùng được các trang web.",
					en: "Make websites accessible for AI agents.",
				},
			},
			{
				id: "ollama/ollama",
				week: 6036,
				description: {
					vi: "Chạy các mô hình ngôn ngữ lớn ngay trên máy của bạn.",
					en: "Get up and running with large language models locally.",
				},
			},
			{
				id: "zed-industries/zed",
				week: 3717,
				description: {
					vi: "Trình soạn code hiệu năng cao, nhiều người cùng sửa.",
					en: "Code at the speed of thought: a high-performance multiplayer code editor.",
				},
			},
			{
				id: "astral-sh/uv",
				week: 2855,
				description: {
					vi: "Trình quản lý gói và dự án Python cực nhanh.",
					en: "An extremely fast Python package and project manager.",
				},
			},
			{
				id: "shadcn-ui/ui",
				week: 2098,
				description: {
					vi: "Component đẹp sẵn, chép thẳng vào ứng dụng của bạn.",
					en: "Beautifully designed components you can copy into your apps.",
				},
			},
		],
		releases: [
			{
				repoId: "dotnet/aspire",
				version: "13.1.0",
				title: "13.1: Grafana dashboards and Valkey integration",
				language: "en",
			},
			{
				repoId: "TanStack/router",
				version: "1.140.0",
				title: "1.140: typed search param middleware",
				language: "en",
			},
		],
	},
	{
		date: "2026-11-21",
		headline: {
			vi: "View Transitions có mặt ở mọi trình duyệt lớn",
			en: "View Transitions land in every major browser",
		},
		lead: "n11",
		stories: ["n9", "n10", "n1", "n2", "n4", "n5", "n6", "n8"],
		repos: [
			{
				id: "ollama/ollama",
				week: 5555,
				description: {
					vi: "Chạy các mô hình ngôn ngữ lớn ngay trên máy của bạn.",
					en: "Get up and running with large language models locally.",
				},
			},
			{
				id: "browser-use/browser-use",
				week: 5461,
				description: {
					vi: "Giúp AI agent dùng được các trang web.",
					en: "Make websites accessible for AI agents.",
				},
			},
			{
				id: "zed-industries/zed",
				week: 3333,
				description: {
					vi: "Trình soạn code hiệu năng cao, nhiều người cùng sửa.",
					en: "Code at the speed of thought: a high-performance multiplayer code editor.",
				},
			},
			{
				id: "shadcn-ui/ui",
				week: 2173,
				description: {
					vi: "Component đẹp sẵn, chép thẳng vào ứng dụng của bạn.",
					en: "Beautifully designed components you can copy into your apps.",
				},
			},
			{
				id: "oven-sh/bun",
				week: 1788,
				description: {
					vi: "Runtime JavaScript, bundler, test runner và trình quản lý gói rất nhanh.",
					en: "Incredibly fast JavaScript runtime, bundler, test runner and package manager.",
				},
			},
		],
		releases: [
			{
				repoId: "TanStack/router",
				version: "1.140.0",
				title: "1.140: typed search param middleware",
				language: "en",
			},
			{
				repoId: "astral-sh/uv",
				version: "0.9.0",
				title: "0.9: workspace lockfile sharing and faster resolver",
				language: "en",
			},
			{
				repoId: "dotnet/aspire",
				version: "13.1.0",
				title: "13.1: Grafana dashboards and Valkey integration",
				language: "en",
			},
		],
	},
	{
		date: "2026-11-20",
		headline: {
			vi: "PostgreSQL 19 beta và UUID v7 làm khoá mặc định",
			en: "PostgreSQL 19 beta and UUID v7 as a default key",
		},
		lead: "n5",
		stories: ["n2", "n4", "n6", "n8", "n9", "n10", "n11", "n1"],
		repos: [
			{
				id: "browser-use/browser-use",
				week: 5702,
				description: {
					vi: "Giúp AI agent dùng được các trang web.",
					en: "Make websites accessible for AI agents.",
				},
			},
			{
				id: "ollama/ollama",
				week: 5007,
				description: {
					vi: "Chạy các mô hình ngôn ngữ lớn ngay trên máy của bạn.",
					en: "Get up and running with large language models locally.",
				},
			},
			{
				id: "zed-industries/zed",
				week: 3386,
				description: {
					vi: "Trình soạn code hiệu năng cao, nhiều người cùng sửa.",
					en: "Code at the speed of thought: a high-performance multiplayer code editor.",
				},
			},
			{
				id: "valkey-io/valkey",
				week: 1097,
				description: {
					vi: "Kho key-value phân tán linh hoạt, tối ưu cho cache.",
					en: "A flexible distributed key-value datastore optimised for caching.",
				},
			},
			{
				id: "dotnet/aspire",
				week: 500,
				description: {
					vi: "Công cụ, mẫu và gói để dựng ứng dụng phân tán quan sát được, sẵn sàng production.",
					en: "Tools, templates and packages for building observable, production-ready distributed apps.",
				},
			},
		],
		releases: [
			{
				repoId: "astral-sh/uv",
				version: "0.9.0",
				title: "0.9: workspace lockfile sharing and faster resolver",
				language: "en",
			},
		],
	},
	{
		date: "2026-11-19",
		headline: {
			vi: "Agent duyệt web vượt mốc 70 nghìn star",
			en: "Browser agents pass 70 thousand stars",
		},
		lead: "n9",
		stories: ["n6", "n8", "n10", "n11", "n1", "n2", "n4", "n5"],
		repos: [
			{
				id: "ollama/ollama",
				week: 4963,
				description: {
					vi: "Chạy các mô hình ngôn ngữ lớn ngay trên máy của bạn.",
					en: "Get up and running with large language models locally.",
				},
			},
			{
				id: "browser-use/browser-use",
				week: 3988,
				description: {
					vi: "Giúp AI agent dùng được các trang web.",
					en: "Make websites accessible for AI agents.",
				},
			},
			{
				id: "zed-industries/zed",
				week: 3074,
				description: {
					vi: "Trình soạn code hiệu năng cao, nhiều người cùng sửa.",
					en: "Code at the speed of thought: a high-performance multiplayer code editor.",
				},
			},
			{
				id: "tauri-apps/tauri",
				week: 1353,
				description: {
					vi: "Dựng ứng dụng desktop và di động nhỏ, nhanh, an toàn hơn với giao diện web.",
					en: "Build smaller, faster and more secure desktop and mobile apps with a web frontend.",
				},
			},
			{
				id: "biomejs/biome",
				week: 676,
				description: {
					vi: "Bộ công cụ cho dự án web: format, lint và hơn thế trong tích tắc.",
					en: "A toolchain for web projects: format, lint and more in a fraction of a second.",
				},
			},
		],
		releases: [
			{
				repoId: "dotnet/aspire",
				version: "13.1.0",
				title: "13.1: Grafana dashboards and Valkey integration",
				language: "en",
			},
			{
				repoId: "TanStack/router",
				version: "1.140.0",
				title: "1.140: typed search param middleware",
				language: "en",
			},
			{
				repoId: "astral-sh/uv",
				version: "0.9.0",
				title: "0.9: workspace lockfile sharing and faster resolver",
				language: "en",
			},
		],
	},
	{
		date: "2026-11-18",
		headline: {
			vi: "Bộ công cụ NLP tiếng Việt tăng tốc mạnh nhất tuần",
			en: "A Vietnamese NLP toolkit is the week's fastest riser",
		},
		lead: "n2",
		stories: ["n11", "n1", "n4", "n5", "n6", "n8", "n9"],
		repos: [
			{
				id: "ollama/ollama",
				week: 4255,
				description: {
					vi: "Chạy các mô hình ngôn ngữ lớn ngay trên máy của bạn.",
					en: "Get up and running with large language models locally.",
				},
			},
			{
				id: "browser-use/browser-use",
				week: 3738,
				description: {
					vi: "Giúp AI agent dùng được các trang web.",
					en: "Make websites accessible for AI agents.",
				},
			},
			{
				id: "zed-industries/zed",
				week: 2703,
				description: {
					vi: "Trình soạn code hiệu năng cao, nhiều người cùng sửa.",
					en: "Code at the speed of thought: a high-performance multiplayer code editor.",
				},
			},
			{
				id: "astral-sh/uv",
				week: 2364,
				description: {
					vi: "Trình quản lý gói và dự án Python cực nhanh.",
					en: "An extremely fast Python package and project manager.",
				},
			},
			{
				id: "vietnamese-nlp/underthesea",
				week: 255,
				description: {
					vi: "Bộ công cụ xử lý ngôn ngữ tự nhiên tiếng Việt.",
					en: "Vietnamese natural language processing toolkit.",
				},
			},
		],
		releases: [
			{
				repoId: "TanStack/router",
				version: "1.140.0",
				title: "1.140: typed search param middleware",
				language: "en",
			},
			{
				repoId: "astral-sh/uv",
				version: "0.9.0",
				title: "0.9: workspace lockfile sharing and faster resolver",
				language: "en",
			},
		],
	},
	{
		date: "2026-11-17",
		headline: {
			vi: "OpenTofu thêm khoá state gốc cho backend S3",
			en: "OpenTofu adds native state locking for S3 backends",
		},
		lead: "n10",
		stories: ["n4", "n5", "n6", "n8", "n9", "n11", "n1", "n2"],
		repos: [
			{
				id: "ollama/ollama",
				week: 4231,
				description: {
					vi: "Chạy các mô hình ngôn ngữ lớn ngay trên máy của bạn.",
					en: "Get up and running with large language models locally.",
				},
			},
			{
				id: "zed-industries/zed",
				week: 2586,
				description: {
					vi: "Trình soạn code hiệu năng cao, nhiều người cùng sửa.",
					en: "Code at the speed of thought: a high-performance multiplayer code editor.",
				},
			},
			{
				id: "grafana/grafana",
				week: 465,
				description: {
					vi: "Nền tảng quan sát và trực quan hoá dữ liệu mở, ghép nối được.",
					en: "The open and composable observability and data visualisation platform.",
				},
			},
			{
				id: "TanStack/router",
				week: 447,
				description: {
					vi: "Router type-safe hoàn toàn, có sẵn tải dữ liệu, cache và state trên URL.",
					en: "Fully type-safe router with built-in data fetching, caching and URL state.",
				},
			},
			{
				id: "opentofu/opentofu",
				week: 377,
				description: {
					vi: "Quản lý hạ tầng cloud theo kiểu khai báo, mã nguồn mở do cộng đồng dẫn dắt.",
					en: "Declaratively manage your cloud infrastructure, open source and community-driven.",
				},
			},
		],
		releases: [
			{
				repoId: "astral-sh/uv",
				version: "0.9.0",
				title: "0.9: workspace lockfile sharing and faster resolver",
				language: "en",
			},
			{
				repoId: "dotnet/aspire",
				version: "13.1.0",
				title: "13.1: Grafana dashboards and Valkey integration",
				language: "en",
			},
			{
				repoId: "TanStack/router",
				version: "1.140.0",
				title: "1.140: typed search param middleware",
				language: "en",
			},
		],
	},
];

/** The editions, newest first, as links. */
export function digestFixtureArchive(): DigestLinkView[] {
	return editions.map((edition) => ({
		date: edition.date,
		headline: pick(edition.headline),
	}));
}

/** One edition of the design's sample digests, or null for a day that has none. */
export function digestFixtureEdition(day?: string): DigestEditionView | null {
	const index = day ? editions.findIndex((edition) => edition.date === day) : 0;
	const edition = editions[index];
	if (!edition) return null;
	const archive = digestFixtureArchive();
	const items = feedFixtureItems();
	const find = (id: string) => items.find((item) => item.id === id) ?? null;
	const stories = edition.stories.flatMap((id) => find(id) ?? []);
	return {
		date: edition.date,
		headline: pick(edition.headline),
		counts: {
			stories: stories.length + 1,
			repos: edition.repos.length,
			releases: edition.releases.length,
		},
		snapshotAt: `${edition.date}T06:00:00+07:00`,
		lead: find(edition.lead),
		repos: edition.repos.map((repo) => ({
			id: repo.id,
			weekGain: repo.week,
			description: pick(repo.description),
		})),
		stories,
		releases: edition.releases,
		older: archive[index + 1] ?? null,
		newer: index > 0 ? (archive[index - 1] ?? null) : null,
		archive,
	};
}
