/**
 * Documentation for /kit: the member's GitHub stars as the approved design reads them, with the
 * four steps of the import, reproduced so the screen can be compared with it. Product code
 * never imports this file.
 */
import type { ImportJob, ImportStarsView } from "../../model";
import { sampleCollectionDefinitions } from "./collections-sample";
import { sampleRepo } from "./repos-sample";

export const sampleImportView: ImportStarsView = {
	kind: "import",
	githubAccount: "@minhanh",
	collections: sampleCollectionDefinitions.map(({ id, name }) => ({
		id,
		name,
	})),
};

const matchedIds = [
	"tauri-apps/tauri",
	"grafana/grafana",
	"opentofu/opentofu",
	"valkey-io/valkey",
];

/** The step the import shows once reading is done; `already` repositories are saved already. */
export const sampleReviewJob: Extract<ImportJob, { phase: "review" }> = {
	phase: "review",
	total: 94,
	matched: matchedIds.map(sampleRepo),
	alreadyIds: ["ollama/ollama", "astral-sh/uv", "shadcn-ui/ui"],
	untracked: 52,
	archived: 11,
	unavailable: 7,
};

export const sampleRunningJob: Extract<ImportJob, { phase: "running" }> = {
	phase: "running",
	read: 60,
	total: 94,
	fresh: matchedIds.length,
	already: 3,
	skipped: 53,
	page: 2,
	pages: 4,
	waiting: 0,
};

export const sampleDoneJob: Extract<ImportJob, { phase: "done" }> = {
	phase: "done",
	added: matchedIds.length,
	perCollection: [],
	already: 3,
	skipped: 70,
};
