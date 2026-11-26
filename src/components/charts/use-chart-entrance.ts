import { useEffect, useRef, useState } from "react";

/**
 * `static`: drawn in its final state (server paint, charts above the fold on load, reduced
 * motion, no IntersectionObserver). `pending`: below the fold, waiting to be seen. `play`: the
 * entrance runs once.
 */
export type EntranceState = "static" | "pending" | "play";

// A chart that is already on screen while the page first loads is part of the first paint and
// never animates. Hydration finishes some time after the load event, so the first paint is the
// window after navigation start in which the server-rendered charts take over.
const firstPaintWindowMs = 4000;

const motionReduced = () =>
	window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
	document.documentElement.dataset.motion === "reduce";

/** Runs a chart's entrance once, the first time it scrolls into view. */
export function useChartEntrance<T extends HTMLElement>() {
	const ref = useRef<T>(null);
	const [state, setState] = useState<EntranceState>("static");

	useEffect(() => {
		const element = ref.current;
		if (!element || typeof IntersectionObserver === "undefined") return;
		if (motionReduced()) return;
		const box = element.getBoundingClientRect();
		const visible = box.top < window.innerHeight && box.bottom > 0;
		if (visible && performance.now() < firstPaintWindowMs) return;
		setState("pending");
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					setState("play");
					observer.disconnect();
				}
			},
			{ threshold: 0.15 },
		);
		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	return { ref, state };
}
