import type { FeatureSource } from "#/app/feature-sources";
import type { RepositoriesView } from "../model";
import { getRepositoryView } from "../repos-functions";

export const feature = "repositories" as const;

type RepositoriesParams =
	| { kind: "repository"; owner: string; name: string }
	| { kind: "compare"; ids: string[] };

export async function load(params?: unknown): Promise<RepositoriesView> {
	const input = params as RepositoriesParams | undefined;
	if (!input) return getRepositoryView({ data: { kind: "compare", ids: [] } });
	return getRepositoryView({ data: input });
}

export const source: FeatureSource<"repositories"> = { feature, load };
