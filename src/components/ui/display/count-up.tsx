import { animate } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { number } from "#/lib/format";
import { duration, ease } from "#/lib/motion";
import { useMotionReduced } from "./use-reduced-motion";

/**
 * A figure that counts to a new value when the value changes after the first paint. The first
 * paint, on the server and on the client, shows the value itself. Under reduced motion every
 * change shows the final value at once.
 */
export function CountUp({
	value,
	format = (n) => number(Math.round(n)),
}: {
	value: number;
	format?: (value: number) => string;
}) {
	const [shown, setShown] = useState(value);
	const previous = useRef(value);
	const reduced = useMotionReduced();

	useEffect(() => {
		const from = previous.current;
		previous.current = value;
		if (from === value) return;
		if (reduced) {
			setShown(value);
			return;
		}
		const controls = animate(from, value, {
			duration: duration[4] / 1000,
			ease: [...ease.out],
			onUpdate: setShown,
		});
		return () => controls.stop();
	}, [value, reduced]);

	return <>{format(shown)}</>;
}
