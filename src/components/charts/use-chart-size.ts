import { useEffect, useRef, useState } from "react";

/**
 * The width of a chart's plot in whole pixels. The first render, on the server and in the
 * browser, uses `defaultWidth`; the real width is read after mount and followed by a
 * ResizeObserver, one frame after each change so a redraw never trips a resize loop warning.
 */
export function useChartSize<T extends HTMLElement>(defaultWidth: number) {
	const ref = useRef<T>(null);
	const [width, setWidth] = useState(defaultWidth);

	useEffect(() => {
		const element = ref.current;
		if (!element) return;
		let last = 0;
		let frame = 0;
		const apply = (next: number) => {
			if (!(next > 0 && Math.abs(next - last) > 1)) return;
			last = next;
			setWidth(next);
		};
		apply(Math.round(element.clientWidth));
		if (typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver((entries) => {
			const next = Math.round(entries[0]?.contentRect.width ?? 0);
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => apply(next));
		});
		observer.observe(element);
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
		};
	}, []);

	return { ref, width };
}
