import { useEffect, useState } from "react";
import { onMotionPreferenceChange } from "#/lib/motion";

/** The live value of a design token, read in the browser; empty on the server. */
export function useToken(name: string): string {
	const [value, setValue] = useState("");
	useEffect(() => {
		setValue(
			getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
		);
	}, [name]);
	return value;
}

/** Whether motion is reduced: the system setting or the in-app one, kept current. */
export function useMotionReduced(): boolean {
	const [reduced, setReduced] = useState(false);
	useEffect(() => {
		const query = window.matchMedia("(prefers-reduced-motion: reduce)");
		const read = () =>
			setReduced(
				query.matches || document.documentElement.dataset.motion === "reduce",
			);
		read();
		query.addEventListener("change", read);
		const stop = onMotionPreferenceChange(read);
		return () => {
			query.removeEventListener("change", read);
			stop();
		};
	}, []);
	return reduced;
}

/**
 * A duration token in milliseconds. The build may write `120ms` as `0.12s`, so the unit is read
 * rather than assumed.
 */
export function durationMs(value: string): number {
	const number = Number.parseFloat(value);
	if (Number.isNaN(number)) return 0;
	return value.trim().endsWith("ms") ? number : number * 1000;
}
