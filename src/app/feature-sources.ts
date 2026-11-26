import type { Feature } from "#/lib/api/features";

/** The view model of each feature's screen, declared where the screen's model lives. */
// biome-ignore lint/suspicious/noEmptyInterface: features add their view type by module augmentation.
export interface FeatureViews {}

export type ViewOf<F extends Feature> = F extends keyof FeatureViews
	? FeatureViews[F]
	: unknown;

/**
 * What a feature contributes once its API exists: which feature it serves, and `load`, a server
 * function that returns the screen's view model (never a generated DTO). A source file
 * exports these two names.
 */
export type FeatureSource<F extends Feature = Feature> = {
	feature: F;
	load: (params?: unknown) => Promise<ViewOf<F>>;
};

const sources = new Map<Feature, FeatureSource>();

/** Adds a source. Used by the collector below, and by tests that register their own. */
export function registerFeatureSource<F extends Feature>(
	source: FeatureSource<F>,
): () => void {
	sources.set(source.feature, source as unknown as FeatureSource);
	return () => {
		if (sources.get(source.feature) === (source as unknown)) {
			sources.delete(source.feature);
		}
	};
}

export function findFeatureSource<F extends Feature>(
	feature: F,
): FeatureSource<F> | undefined {
	return sources.get(feature) as FeatureSource<F> | undefined;
}

// Every `src/features/<area>/sources/<feature>.ts`, so a feature turns on by adding a file and
// no list is shared between screens. Nothing exists yet; the first sources arrive with the
// contract.
const modules = import.meta.glob<FeatureSource>(
	"/src/features/*/sources/*.ts",
	{
		eager: true,
	},
);
for (const module of Object.values(modules)) {
	if (module.feature) registerFeatureSource(module);
}
