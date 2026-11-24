import type { CompareView } from "./compare-model";
import type { RepositoryView } from "./repo-model";

/**
 * What the `repositories` feature's source returns: a comparison of the repositories named in
 * the address, or one repository's own screen. The `kind` of the request's params says which.
 */
export type RepositoriesView = CompareView | RepositoryView;

declare module "#/app/feature-sources" {
	interface FeatureViews {
		repositories: RepositoriesView;
	}
}
