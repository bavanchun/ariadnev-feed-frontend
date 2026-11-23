/**
 * Documentation for /kit: the sample choices onboarding offers, reproducing the approved
 * design's data so the screen can be compared with it. Product code never imports this file.
 */
import { m } from "#/i18n/paraglide/messages.js";
import type { OnboardingOptions } from "../../onboarding-stepper";

type SampleNews = { title: string; lang: "vi" | "en"; topic: string };
type SampleRepo = { id: string; language: string; topics: string[] };

const news: SampleNews[] = [
	{
		title:
			"Running a 70B model on a single consumer GPU with 2-bit quantisation",
		lang: "en",
		topic: "ai",
	},
	{
		title:
			"Outbox pattern trong .NET 10: tránh mất sự kiện khi RabbitMQ chập chờn",
		lang: "vi",
		topic: "dotnet",
	},
	{
		title: "astral-sh/uv 0.9: workspace lockfile sharing and faster resolver",
		lang: "en",
		topic: "tooling",
	},
	{
		title: "Server functions as a BFF: keeping tokens out of the browser",
		lang: "en",
		topic: "frontend",
	},
	{
		title:
			"PostgreSQL 19 beta: what UUID v7 as a default means for index locality",
		lang: "en",
		topic: "database",
	},
	{
		title:
			"Thiết kế chữ cho giao diện tiếng Việt: dấu thanh, chiều cao dòng và font fallback",
		lang: "vi",
		topic: "frontend",
	},
	{
		title: "dotnet/aspire 13.1: Grafana dashboards and Valkey integration",
		lang: "en",
		topic: "dotnet",
	},
	{
		title: "A supply-chain attack hid in a test fixture for eight months",
		lang: "en",
		topic: "security",
	},
	{
		title:
			"Bring your own key: designing AI features users actually pay for themselves",
		lang: "en",
		topic: "ai",
	},
	{
		title: "OpenTofu với state trên R2: cấu hình khoá và sao lưu",
		lang: "vi",
		topic: "infra",
	},
	{
		title: "The View Transitions API is now in every major browser",
		lang: "en",
		topic: "frontend",
	},
	{
		title: "TanStack/router 1.140: typed search param middleware",
		lang: "en",
		topic: "frontend",
	},
];

const repos: SampleRepo[] = [
	{ id: "astral-sh/uv", language: "Rust", topics: ["python", "tooling"] },
	{ id: "tauri-apps/tauri", language: "Rust", topics: ["desktop", "rust"] },
	{ id: "oven-sh/bun", language: "Zig", topics: ["javascript", "runtime"] },
	{ id: "ollama/ollama", language: "Go", topics: ["ai", "llm"] },
	{ id: "zed-industries/zed", language: "Rust", topics: ["editor", "rust"] },
	{ id: "dotnet/aspire", language: "C#", topics: ["dotnet", "cloud"] },
	{
		id: "TanStack/router",
		language: "TypeScript",
		topics: ["react", "typescript"],
	},
	{ id: "valkey-io/valkey", language: "C", topics: ["database", "cache"] },
	{ id: "biomejs/biome", language: "Rust", topics: ["javascript", "tooling"] },
	{ id: "opentofu/opentofu", language: "Go", topics: ["infra", "iac"] },
	{ id: "grafana/grafana", language: "TypeScript", topics: ["observability"] },
	{
		id: "openiddict/openiddict-core",
		language: "C#",
		topics: ["dotnet", "auth"],
	},
	{ id: "shadcn-ui/ui", language: "TypeScript", topics: ["react", "design"] },
	{
		id: "browser-use/browser-use",
		language: "Python",
		topics: ["ai", "agents"],
	},
	{
		id: "vietnamese-nlp/underthesea",
		language: "Python",
		topics: ["nlp", "vietnamese"],
	},
	{ id: "rabbitmq/rabbitmq-server", language: "Erlang", topics: ["messaging"] },
];

const topicLabels: Record<string, () => string> = {
	ai: m.auth_topic_ai,
	dotnet: m.auth_topic_dotnet,
	frontend: m.auth_topic_frontend,
	database: m.auth_topic_database,
	tooling: m.auth_topic_tooling,
	infra: m.auth_topic_infra,
	security: m.auth_topic_security,
};

export function sampleOnboardingOptions(): OnboardingOptions {
	return {
		topics: Object.entries(topicLabels).map(([id, label]) => ({
			id,
			label: label(),
		})),
		// Most repositories first, then alphabetical, as the design lists them.
		languages: [
			"Rust",
			"TypeScript",
			"C#",
			"Go",
			"Python",
			"C",
			"Erlang",
			"Zig",
		].map((id) => ({ id, label: id })),
		sources: [
			{ id: "hn", lang: "en", name: m.landing_src_hn() },
			{ id: "release", lang: "en", name: m.landing_src_release() },
			{ id: "devto", lang: "en", name: m.landing_src_devto() },
			{ id: "src-viblo", lang: "vi", name: "Viblo" },
			{ id: "src-tapchi", lang: "vi", name: "Tạp chí Lập trình" },
			{ id: "src-devopsvn", lang: "vi", name: "DevOps VN" },
			{ id: "src-systems", lang: "en", name: "Systems Weekly" },
			{ id: "src-fenotes", lang: "en", name: "Frontend Notes" },
			{ id: "src-cnj", lang: "en", name: "Cloud Native Journal" },
			{ id: "src-secbulletin", lang: "en", name: "Security Bulletin" },
		],
		preview: ({ topics, languages }) => {
			const matchedNews = news.filter((item) => topics.includes(item.topic));
			const matchedRepos = repos.filter(
				(repo) =>
					languages.includes(repo.language) ||
					repo.topics.some((topic) => topics.includes(topic)),
			);
			return {
				newsCount: matchedNews.length,
				repoCount: matchedRepos.length,
				news: matchedNews
					.slice(0, 3)
					.map(({ title, lang }) => ({ title, lang })),
				repos: matchedRepos.slice(0, 4).map((repo) => repo.id),
			};
		},
	};
}

/** The sample handlers wait a moment so the busy state of a button can be seen; they change nothing. */
export const pretendToSend = () =>
	new Promise<void>((resolve) => setTimeout(resolve, 800));
