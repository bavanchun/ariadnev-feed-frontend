/**
 * Documentation for /kit: the seven repositories the approved design shows its member as saved,
 * with when each was saved, reproduced so the screen can be compared with it. Product code never
 * imports this file.
 */
import type { SavedView } from "../../model";
import { sampleCollectionDefinitions } from "./collections-sample";
import { sampleRepo } from "./repos-sample";

const saved: [id: string, savedAt: string][] = [
	["valkey-io/valkey", "2026-11-23T03:30:00+07:00"],
	["vietnamese-nlp/underthesea", "2026-11-21T08:30:00+07:00"],
	["TanStack/router", "2026-11-17T08:30:00+07:00"],
	["dotnet/aspire", "2026-11-11T08:30:00+07:00"],
	["zed-industries/zed", "2026-11-03T08:30:00+07:00"],
	["astral-sh/uv", "2026-10-21T08:30:00+07:00"],
	["ollama/ollama", "2026-10-13T08:30:00+07:00"],
];

export const sampleSaved: SavedView = {
	kind: "list",
	items: saved.map(([id, savedAt]) => ({ ...sampleRepo(id), savedAt })),
	collections: sampleCollectionDefinitions.map(({ id, name, repoIds }) => ({
		id,
		name,
		repoIds,
	})),
};

/** The ids the design has saved, for fixtures of screens that depend on them. */
export const sampleSavedIds = saved.map(([id]) => id);
