/*
 * Sample content for /kit/screens: documentation that reproduces the approved design's own
 * sample stories value for value. It is never product data and nothing outside the kit's
 * screens imports it.
 */
import { m } from "#/i18n/paraglide/messages.js";
import type { FeedItemView, FeedPageView } from "../../model";

const anchor = Date.parse("2026-11-23T08:30:00+07:00");
const at = (minutesAgo: number) =>
	new Date(anchor - minutesAgo * 60_000).toISOString();

const topics = {
	ai: m.core_topic_ai,
	dotnet: m.core_topic_dotnet,
	frontend: m.core_topic_frontend,
	database: m.core_topic_database,
	tooling: m.core_topic_tooling,
	infra: m.core_topic_infra,
	security: m.core_topic_security,
};

/** The stories of the design's feed, newest first, in the current language's topic names. */
export function feedFixtureItems(): FeedItemView[] {
	return [
		{
			id: "n1",
			title:
				"Running a 70B model on a single consumer GPU with 2-bit quantisation",
			originalUrl: "https://research.example.org/n1",
			source: {
				name: "Hacker News",
				siteUrl: "https://research.example.org/",
				kind: "hn",
			},
			language: "en",
			publishedAt: at(18),
			listedAt: at(18),
			excerpt:
				"We benchmarked accuracy loss across five tasks and found the drop smaller than expected below 3 bits.",
			topics: [topics.ai()],
			points: 642,
			comments: 311,
		},
		{
			id: "n2",
			title:
				"Outbox pattern trong .NET 10: tránh mất sự kiện khi RabbitMQ chập chờn",
			originalUrl: "https://blog.example.vn/n2",
			source: {
				name: "Viblo",
				siteUrl: "https://blog.example.vn/",
				kind: "rss",
			},
			language: "vi",
			publishedAt: at(42),
			listedAt: at(42),
			excerpt:
				"Bài viết đi qua cách lưu sự kiện cùng giao dịch, worker gửi lại và cách đảm bảo idempotent ở phía nhận.",
			topics: [topics.dotnet()],
		},
		{
			id: "n3",
			title: "astral-sh/uv 0.9: workspace lockfile sharing and faster resolver",
			originalUrl: "https://github.com/n3",
			source: {
				name: "GitHub Releases",
				siteUrl: "https://github.com/",
				kind: "release",
			},
			language: "en",
			publishedAt: at(65),
			listedAt: at(65),
			excerpt:
				"Adds cross-platform lock sharing, a 2.3x faster resolver on cold caches and new `uv tool upgrade --all`.",
			topics: [topics.tooling()],
		},
		{
			id: "n4",
			title: "Server functions as a BFF: keeping tokens out of the browser",
			originalUrl: "https://dev.to/n4",
			source: { name: "dev.to", siteUrl: "https://dev.to/", kind: "devto" },
			language: "en",
			publishedAt: at(96),
			listedAt: at(96),
			excerpt:
				"A walk-through of moving OAuth token handling behind server functions in a TanStack Start app.",
			topics: [topics.frontend()],
			points: 184,
			comments: 27,
		},
		{
			id: "n5",
			title:
				"PostgreSQL 19 beta: what UUID v7 as a default means for index locality",
			originalUrl: "https://pg.example.com/n5",
			source: {
				name: "Hacker News",
				siteUrl: "https://pg.example.com/",
				kind: "hn",
			},
			language: "en",
			publishedAt: at(130),
			listedAt: at(130),
			excerpt:
				"Time-ordered identifiers cut page splits on our write-heavy tables by 38 percent.",
			topics: [topics.database()],
			points: 418,
			comments: 156,
		},
		{
			id: "n6",
			title:
				"Thiết kế chữ cho giao diện tiếng Việt: dấu thanh, chiều cao dòng và font fallback",
			originalUrl: "https://tapchi.example.vn/n6",
			source: {
				name: "Tạp chí Lập trình",
				siteUrl: "https://tapchi.example.vn/",
				kind: "rss",
			},
			language: "vi",
			publishedAt: at(175),
			listedAt: at(175),
			excerpt:
				"Dấu chồng như “ệ”, “ổ” cần khoảng trống phía trên; chọn line-height ít nhất 1,5 cho đoạn văn.",
			topics: [topics.frontend()],
		},
		{
			id: "n7",
			title: "dotnet/aspire 13.1: Grafana dashboards and Valkey integration",
			originalUrl: "https://github.com/n7",
			source: {
				name: "GitHub Releases",
				siteUrl: "https://github.com/",
				kind: "release",
			},
			language: "en",
			publishedAt: at(220),
			listedAt: at(220),
			excerpt:
				"New hosting integrations, OTLP over HTTP/protobuf by default and dashboard deep links.",
			topics: [topics.dotnet()],
		},
		{
			id: "n8",
			title: "A supply-chain attack hid in a test fixture for eight months",
			originalUrl: "https://sec.example.net/n8",
			source: {
				name: "Hacker News",
				siteUrl: "https://sec.example.net/",
				kind: "hn",
			},
			language: "en",
			publishedAt: at(260),
			listedAt: at(260),
			excerpt:
				"The payload lived in a binary fixture that only unpacked during release builds.",
			topics: [topics.security()],
			points: 731,
			comments: 402,
		},
		{
			id: "n9",
			title:
				"Bring your own key: designing AI features users actually pay for themselves",
			originalUrl: "https://dev.to/n9",
			source: { name: "dev.to", siteUrl: "https://dev.to/", kind: "devto" },
			language: "en",
			publishedAt: at(310),
			listedAt: at(310),
			excerpt:
				"Encrypt at rest, never log, and block private-network endpoints before you call them.",
			topics: [topics.ai()],
			points: 96,
			comments: 14,
		},
		{
			id: "n10",
			title: "OpenTofu với state trên R2: cấu hình khoá và sao lưu",
			originalUrl: "https://devops.example.vn/n10",
			source: {
				name: "DevOps VN",
				siteUrl: "https://devops.example.vn/",
				kind: "rss",
			},
			language: "vi",
			publishedAt: at(380),
			listedAt: at(380),
			excerpt:
				"Hướng dẫn dùng backend S3-compatible của Cloudflare R2, bật versioning và chặn apply song song.",
			topics: [topics.infra()],
		},
		{
			id: "n11",
			title: "The View Transitions API is now in every major browser",
			originalUrl: "https://web.example.dev/n11",
			source: {
				name: "Hacker News",
				siteUrl: "https://web.example.dev/",
				kind: "hn",
			},
			language: "en",
			publishedAt: at(455),
			listedAt: at(455),
			excerpt:
				"Cross-document transitions shipped in the last holdout, so MPAs can animate between pages.",
			topics: [topics.frontend()],
			points: 289,
			comments: 98,
		},
		{
			id: "n12",
			title: "TanStack/router 1.140: typed search param middleware",
			originalUrl: "https://github.com/n12",
			source: {
				name: "GitHub Releases",
				siteUrl: "https://github.com/",
				kind: "release",
			},
			language: "en",
			publishedAt: at(520),
			listedAt: at(520),
			excerpt:
				"Search middleware is now fully typed end to end and works with server functions.",
			topics: [topics.frontend()],
		},
	];
}

export function feedFixturePage(): FeedPageView {
	return { items: feedFixtureItems(), nextCursor: null, prevCursor: null };
}
