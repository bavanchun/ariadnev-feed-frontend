/** True when the visitor asked for less motion, in the system or in the app's own setting. */
export function motionIsReduced(): boolean {
	return (
		document.documentElement.dataset.motion === "reduce" ||
		window.matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

/**
 * Router option: a view transition for a client navigation to another path, and none otherwise.
 * There is none on the first load (nothing to leave), when only the query or hash changes,
 * under reduced motion, or in a browser without the API. The router asks the `types` function
 * before it starts a transition, and `false` means "do not start one".
 */
export const routeViewTransition = {
	types: ({
		fromLocation,
		pathChanged,
	}: {
		fromLocation?: unknown;
		pathChanged: boolean;
	}): string[] | false => {
		if (!fromLocation || !pathChanged) return false;
		if (typeof document === "undefined") return false;
		if (typeof document.startViewTransition !== "function") return false;
		if (motionIsReduced()) return false;
		return ["route"];
	},
};
