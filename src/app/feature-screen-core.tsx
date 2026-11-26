import {
	QueryErrorResetBoundary,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { CatchBoundary } from "@tanstack/react-router";
import { type ReactNode, Suspense } from "react";
import type { FeatureState } from "#/lib/api/availability";
import type { Feature } from "#/lib/api/features";
import type { FeatureSource, ViewOf } from "./feature-sources";

const warned = new Set<Feature>();

/** The API advertises a feature but nothing in this build can show it: said once per server. */
function warnMissingSource(feature: Feature): void {
	if (typeof document !== "undefined" || warned.has(feature)) return;
	warned.add(feature);
	console.warn(
		`The API offers "${feature}" but no source is registered for it in src/features/*/sources.`,
	);
}

export type FeatureScreenCoreProps<F extends Feature> = {
	feature: F;
	/** What the API offers, from `useFeature`. */
	state: FeatureState;
	source: FeatureSource<F> | undefined;
	params?: unknown;
	/** The designed state for a feature the API does not offer, or that this build cannot show. */
	unavailable: ReactNode;
	render: (view: ViewOf<F>) => ReactNode;
	/** While the view model loads. */
	fallback: ReactNode;
	/** When loading fails; `retry` loads again. */
	renderError: (error: unknown, retry: () => void) => ReactNode;
};

/** The query key a screen's view model is cached under, so a route loader can fill it first. */
export function featureScreenKey(feature: Feature, params?: unknown) {
	return ["feature-screen", feature, params ?? null] as const;
}

function Loaded<F extends Feature>({
	feature,
	source,
	params,
	render,
}: Pick<FeatureScreenCoreProps<F>, "feature" | "params" | "render"> & {
	source: FeatureSource<F>;
}) {
	const { data } = useSuspenseQuery({
		queryKey: featureScreenKey(feature, params),
		queryFn: () => source.load(params),
	});
	return <>{render(data as ViewOf<F>)}</>;
}

/**
 * The decision behind `FeatureScreen`, with its inputs passed in so it can be driven without a
 * running API: the populated screen when the feature is on **and** a source exists, the
 * unavailable state in every other case.
 */
export function FeatureScreenCore<F extends Feature>({
	feature,
	state,
	source,
	params,
	unavailable,
	render,
	fallback,
	renderError,
}: FeatureScreenCoreProps<F>) {
	if (state !== "available") return <>{unavailable}</>;
	if (!source) {
		warnMissingSource(feature);
		return <>{unavailable}</>;
	}
	return (
		<QueryErrorResetBoundary>
			{({ reset }) => (
				<CatchBoundary
					getResetKey={() => `${feature}:${JSON.stringify(params ?? null)}`}
					errorComponent={({ error, reset: retry }) => (
						<>
							{renderError(error, () => {
								reset();
								retry();
							})}
						</>
					)}
				>
					<Suspense fallback={fallback}>
						<Loaded
							feature={feature}
							source={source}
							params={params}
							render={render}
						/>
					</Suspense>
				</CatchBoundary>
			)}
		</QueryErrorResetBoundary>
	);
}
