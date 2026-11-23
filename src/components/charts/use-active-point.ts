import { useCallback, useRef, useState } from "react";
import { clamp } from "./chart-geometry";

/**
 * The data point a crosshair or marker is on, or -1. The index is mirrored in a ref so a focus
 * handler that runs right after a pointer handler reads the point the pointer just chose.
 */
export function useActivePoint(count: number) {
	const [active, setActive] = useState(-1);
	const current = useRef(-1);
	const show = useCallback(
		(index: number) => {
			const next = count > 0 ? clamp(index, 0, count - 1) : -1;
			current.current = next;
			setActive(next);
			return next;
		},
		[count],
	);
	const hide = useCallback(() => {
		current.current = -1;
		setActive(-1);
	}, []);
	return { active, current, show, hide };
}
