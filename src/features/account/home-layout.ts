import { layoutKeyPrefix } from "#/features/home/persistence";

export type StoredLayouts = readonly (readonly [key: string, value: string])[];

function layoutKeys(storage: Storage): string[] {
	const keys: string[] = [];
	for (let index = 0; index < storage.length; index += 1) {
		const key = storage.key(index);
		if (key?.startsWith(layoutKeyPrefix)) keys.push(key);
	}
	return keys;
}

/**
 * Forgets every stored dashboard layout on this device and returns what was removed, so a
 * caller can offer Undo. Storage can be blocked; then nothing was stored and nothing is removed.
 */
export function clearHomeLayouts(): StoredLayouts {
	try {
		const storage = window.localStorage;
		const removed: [string, string][] = [];
		for (const key of layoutKeys(storage)) {
			const value = storage.getItem(key);
			if (value !== null) removed.push([key, value]);
			storage.removeItem(key);
		}
		return removed;
	} catch {
		return [];
	}
}

/** Puts back what `clearHomeLayouts` removed. */
export function restoreHomeLayouts(layouts: StoredLayouts): void {
	try {
		for (const [key, value] of layouts) window.localStorage.setItem(key, value);
	} catch {
		// Storage blocked: there was nothing to restore into.
	}
}
