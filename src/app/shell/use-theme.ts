import { useSyncExternalStore } from "react";
import { parseTheme, type Theme } from "#/lib/theme";

function subscribe(listener: () => void): () => void {
	const observer = new MutationObserver(listener);
	observer.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["data-theme"],
	});
	return () => observer.disconnect();
}

/**
 * The theme on <html>. Server rendering and hydration use the cookie's value so the first
 * markup is stable; afterwards the attribute is the truth, because `setTheme` changes it.
 */
export function useTheme(initial: Theme): Theme {
	return useSyncExternalStore(
		subscribe,
		() => parseTheme(document.documentElement.dataset.theme),
		() => initial,
	);
}
