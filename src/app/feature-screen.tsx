import type { ReactNode } from "react";
import { ErrorState } from "#/components/ui/states/error-state";
import {
	type LoadingKind,
	LoadingState,
} from "#/components/ui/states/loading-state";
import type { Feature } from "#/lib/api/features";
import { isApiUnreachable, problemStatus } from "#/lib/api/problem";
import { useFeature } from "#/lib/query/availability";
import { FeatureScreenCore } from "./feature-screen-core";
import { findFeatureSource, type ViewOf } from "./feature-sources";

/**
 * A product screen that depends on the API. It shows the populated screen when the API's root
 * document offers the feature and a source exists for it, loading the view model through the
 * query cache (server-rendered, with the loading and error states of the design); in every other
 * case it shows `unavailable`, the designed state for a feature that is not there yet.
 */
export function FeatureScreen<F extends Feature>({
	feature,
	params,
	unavailable,
	render,
	loading = "list",
}: {
	feature: F;
	params?: unknown;
	unavailable: ReactNode;
	render: (view: ViewOf<F>) => ReactNode;
	/** The skeleton that matches the screen while it loads. */
	loading?: LoadingKind;
}) {
	const state = useFeature(feature);
	return (
		<FeatureScreenCore
			feature={feature}
			state={state}
			source={findFeatureSource(feature)}
			params={params}
			unavailable={unavailable}
			render={render}
			fallback={<LoadingState kind={loading} />}
			renderError={(error, retry) => {
				const status = problemStatus(error);
				return (
					<ErrorState
						unreachable={isApiUnreachable(error)}
						problem={status === null ? undefined : { status }}
						onRetry={retry}
					/>
				);
			}}
		/>
	);
}
