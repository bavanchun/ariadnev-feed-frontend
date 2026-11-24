/**
 * Documentation for /kit: the four collections the approved design shows its member, reproduced
 * so the screens can be compared with it. Product code never imports this file.
 */
import { kitAnchorTime } from "#/app/clock";
import type {
	CollectionSummary,
	CollectionsView,
	CollectionVisibility,
} from "../../model";
import { sampleRepo } from "./repos-sample";

const minutesAgo = (minutes: number) =>
	new Date(kitAnchorTime.getTime() - minutes * 60_000).toISOString();

type Definition = {
	id: string;
	name: string;
	description: string;
	repoIds: string[];
	visibility: CollectionVisibility;
	updatedAt: string;
};

/** The collections as the design stores them, with the repositories in their order. */
export const sampleCollectionDefinitions: Definition[] = [
	{
		id: "local-ai",
		name: "AI chạy cục bộ",
		description: "Mô hình và agent mình đang thử trên máy cá nhân.",
		repoIds: [
			"ollama/ollama",
			"browser-use/browser-use",
			"vietnamese-nlp/underthesea",
		],
		visibility: "private",
		updatedAt: minutesAgo(180),
	},
	{
		id: "dotnet-stack",
		name: ".NET backend stack",
		description: "Building blocks for the feed backend.",
		repoIds: [
			"dotnet/aspire",
			"openiddict/openiddict-core",
			"rabbitmq/rabbitmq-server",
			"valkey-io/valkey",
		],
		visibility: "private",
		updatedAt: minutesAgo(60 * 26),
	},
	{
		id: "fast-tooling",
		name: "Công cụ nhanh",
		description: "Thay thế nhanh hơn cho bộ công cụ quen thuộc.",
		repoIds: [
			"astral-sh/uv",
			"oven-sh/bun",
			"biomejs/biome",
			"zed-industries/zed",
		],
		visibility: "public",
		updatedAt: minutesAgo(60 * 24 * 4),
	},
	{
		id: "frontend-watch",
		name: "Frontend watchlist",
		description: "",
		repoIds: ["TanStack/router", "shadcn-ui/ui"],
		visibility: "private",
		updatedAt: minutesAgo(60 * 24 * 9),
	},
];

function summary(definition: Definition): CollectionSummary {
	return {
		id: definition.id,
		name: definition.name,
		description: definition.description,
		repoCount: definition.repoIds.length,
		preview: definition.repoIds.slice(0, 3),
		weekGain: definition.repoIds.reduce(
			(sum, id) => sum + sampleRepo(id).weekGain,
			0,
		),
		visibility: definition.visibility,
		updatedAt: definition.updatedAt,
	};
}

export const sampleCollections: CollectionsView = {
	kind: "list",
	collections: sampleCollectionDefinitions.map(summary),
	repoTotal: new Set(sampleCollectionDefinitions.flatMap((c) => c.repoIds))
		.size,
};
