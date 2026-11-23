import { useSyncExternalStore } from "react";

/** Where the choice lives: `localStorage`, shared by every open tab of the app. */
export const SINGLE_KEY_STORAGE = "av-shortcuts-single";

const listeners = new Set<() => void>();

/**
 * Whether single-character shortcuts (`/`, `?`, `g` sequences and the keys screens add) are on.
 * They are on unless the visitor turned them off; Cmd/Ctrl+K never depends on this.
 */
export function getSingleKey(): boolean {
	try {
		return window.localStorage.getItem(SINGLE_KEY_STORAGE) !== "false";
	} catch {
		return true;
	}
}

export function setSingleKey(on: boolean): void {
	try {
		window.localStorage.setItem(SINGLE_KEY_STORAGE, String(on));
	} catch {
		// Storage can be blocked; the setting then lasts until the page closes, through the
		// listeners below, and the default (on) applies to the next visit.
	}
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
	listeners.add(listener);
	const onStorage = (event: StorageEvent) => {
		if (event.key === SINGLE_KEY_STORAGE || event.key === null) listener();
	};
	window.addEventListener("storage", onStorage);
	return () => {
		listeners.delete(listener);
		window.removeEventListener("storage", onStorage);
	};
}

/** The setting as state; the server and first paint assume the default. */
export function useSingleKey(): boolean {
	return useSyncExternalStore(subscribe, getSingleKey, () => true);
}

/** Calls `listener` whenever the setting changes, for code outside React. */
export function onSingleKeyChange(listener: () => void): () => void {
	return subscribe(listener);
}
