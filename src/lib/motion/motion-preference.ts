import {
	type MotionPreference,
	motionCookieString,
	parseMotionPreference,
} from "./motion-cookie";

const changeEvent = "av-motion-change";

/** Stores the in-app motion setting and tells the page; durations collapse through CSS. */
export function setMotionPreference(next: MotionPreference): void {
	const root = document.documentElement;
	if (next === "reduce") root.dataset.motion = "reduce";
	else delete root.dataset.motion;
	// biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not available in every supported browser, and this cookie is a plain preference.
	document.cookie = motionCookieString(next);
	window.dispatchEvent(new CustomEvent(changeEvent, { detail: next }));
}

/** Calls `listener` whenever the setting changes; returns the function that stops it. */
export function onMotionPreferenceChange(
	listener: (preference: MotionPreference) => void,
): () => void {
	const handler = (event: Event) =>
		listener(parseMotionPreference((event as CustomEvent<string>).detail));
	window.addEventListener(changeEvent, handler);
	return () => window.removeEventListener(changeEvent, handler);
}
