/**
 * Documentation for /kit: the "AI chạy cục bộ" collection the approved design opens, with the
 * repositories it could still take, reproduced so the screen can be compared with it. Product
 * code never imports this file.
 */
import type { CollectionView } from "../../model";
import { sampleCollectionDefinitions } from "./collections-sample";
import { allSampleRepos, sampleRepo } from "./repos-sample";
import { sampleSavedIds } from "./saved-sample";

const definition = sampleCollectionDefinitions[0];
if (!definition) throw new Error("No sample collection");

export const sampleCollection: CollectionView = {
	kind: "detail",
	collection: {
		id: definition.id,
		name: definition.name,
		description: definition.description,
		visibility: definition.visibility,
		updatedAt: definition.updatedAt,
		repos: definition.repoIds.map(sampleRepo),
		shareUrl: null,
	},
	candidates: allSampleRepos()
		.filter((repo) => !definition.repoIds.includes(repo.id))
		.map((repo) => ({ ...repo, saved: sampleSavedIds.includes(repo.id) })),
	otherNames: sampleCollectionDefinitions
		.filter((other) => other.id !== definition.id)
		.map((other) => other.name),
};

/** The same collection with its share link on, for the share dialog's second state. */
export const sampleSharedCollection: CollectionView = {
	...sampleCollection,
	collection: {
		...sampleCollection.collection,
		visibility: "public",
		shareUrl: "https://feed.ariadnev.com/c/k7m2q9x4ab",
	},
};
