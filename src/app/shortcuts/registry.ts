import { useSyncExternalStore } from "react";

/** One shortcut the help dialog can list. */
export type ShortcutEntry = {
	id: string;
	/** The keys in order, as the help shows them (`["g", "f"]`, `["mod", "K"]`). */
	keys: readonly string[];
	/** True for a single-character shortcut, which the visitor can switch off. */
	single: boolean;
	/** `global` entries come with the app; `screen` entries exist while their screen is open. */
	scope: "global" | "screen";
	description: () => string;
};

const entries = new Map<string, ShortcutEntry>();
const listeners = new Set<() => void>();
let snapshot: readonly ShortcutEntry[] = [];

function publish(): void {
	snapshot = [...entries.values()];
	for (const listener of listeners) listener();
}

/** Adds an entry to the registry; returns the function that removes it. */
export function registerShortcut(entry: ShortcutEntry): () => void {
	entries.set(entry.id, entry);
	publish();
	return () => {
		if (entries.get(entry.id) === entry) {
			entries.delete(entry.id);
			publish();
		}
	};
}

/** Every shortcut that exists right now. The help dialog reads this. */
export function listShortcuts(): readonly ShortcutEntry[] {
	return snapshot;
}

export function useShortcutList(): readonly ShortcutEntry[] {
	return useSyncExternalStore(
		(listener) => {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		listShortcuts,
		() => [],
	);
}
