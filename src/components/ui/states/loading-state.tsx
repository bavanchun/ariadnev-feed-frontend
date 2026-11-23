import { Skeleton, type SkeletonPreset } from "../display/skeleton";

export type LoadingKind =
	| "text"
	| "list"
	| "table"
	| "detail"
	| "grid"
	| "chart"
	| "tile";

const presets: Record<LoadingKind, SkeletonPreset> = {
	text: "lines:3",
	list: "list:4",
	table: "table:5",
	detail: "card",
	grid: "grid:3",
	chart: "chart",
	tile: "tile",
};

/** The waiting state of a screen: the skeleton preset that matches what is loading. */
export function LoadingState({ kind }: { kind: LoadingKind }) {
	return <Skeleton preset={presets[kind]} />;
}
