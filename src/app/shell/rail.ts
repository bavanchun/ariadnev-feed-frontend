import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { duration, ease } from "#/lib/motion";
import { motionIsReduced } from "../transitions/view-transition";

/** Cookie holding whether the sidebar is collapsed to the rail; read during server rendering. */
export const RAIL_COOKIE = "av-rail";

const oneYearInSeconds = 60 * 60 * 24 * 365;

/** `1` means collapsed; anything else is the open sidebar. */
export function parseRail(value: string | null | undefined): boolean {
	return value === "1";
}

export function railCookieString(collapsed: boolean): string {
	return `${RAIL_COOKIE}=${collapsed ? "1" : "0"}; Path=/; Max-Age=${oneYearInSeconds}; SameSite=Lax`;
}

const listeners = new Set<() => void>();

/** The browser's current choice: the attribute on <html> is the source of truth, like the theme. */
export function readRail(): boolean {
	return document.documentElement.dataset.rail === "collapsed";
}

/** Remembers the choice in the cookie and on <html>, and tells every reader. */
export function setRail(collapsed: boolean): void {
	document.documentElement.dataset.rail = collapsed ? "collapsed" : "open";
	// biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not available in every supported browser, and this cookie is a plain preference.
	document.cookie = railCookieString(collapsed);
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

/**
 * Whether the sidebar is collapsed. Server rendering and hydration use the cookie's value, so
 * the first paint already has the right width and nothing shifts when the page wakes up.
 */
export function useRail(initial: boolean): boolean {
	return useSyncExternalStore(subscribe, readRail, () => initial);
}

const [x1, y1, x2, y2] = ease.out;

/**
 * Collapses or opens the sidebar with motion. The columns change width at once (layout is never
 * animated directly); the main region then slides from where it was to where it is, by
 * transform, and the labels fade in as the sidebar opens, both over `--dur-3`.
 */
export function toggleRail(collapsed: boolean): void {
	const main = document.getElementById("av-main");
	const shell = document.querySelector<HTMLElement>(".shell");
	const before = main?.getBoundingClientRect().left ?? 0;
	// Flushed so the new layout exists before it is measured, and the first painted frame is
	// already the start of the animation.
	flushSync(() => setRail(!collapsed));
	if (!main || !shell || motionIsReduced()) return;
	const delta = before - main.getBoundingClientRect().left;
	if (delta !== 0) {
		main.animate(
			[{ transform: `translateX(${delta}px)` }, { transform: "translateX(0)" }],
			{
				duration: duration[3],
				easing: `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`,
			},
		);
	}
	if (collapsed) {
		shell.dataset.railOpening = "";
		setTimeout(() => delete shell.dataset.railOpening, duration[3]);
	}
}
