import { useCallback, useRef } from "react";

/** The current screen's heading, made focusable on demand; null when the page has none. */
export function screenHeading(): HTMLElement | null {
	const heading = document.querySelector<HTMLElement>("main h1, h1");
	if (heading && !heading.hasAttribute("tabindex")) {
		heading.setAttribute("tabindex", "-1");
	}
	return heading;
}

/**
 * Where focus goes when a layer closes: back to what opened it, and when that is gone (a row
 * that re-rendered, a menu item that removed itself) to the screen's heading. Never `<body>`.
 * `capture` runs when the layer opens; `finalFocus` is the function Base UI asks at close.
 */
export function useFocusReturn() {
	const opener = useRef<HTMLElement | null>(null);

	/** `trigger` is the element Base UI says opened the layer; without it the focused element is used. */
	const capture = useCallback((trigger?: Element | null) => {
		const source = trigger ?? document.activeElement;
		opener.current =
			source instanceof HTMLElement && source !== document.body ? source : null;
	}, []);

	const finalFocus = useCallback((): HTMLElement | false => {
		const element = opener.current;
		opener.current = null;
		if (element?.isConnected && !element.closest("[inert]")) return element;
		return screenHeading() ?? false;
	}, []);

	return { capture, finalFocus };
}
