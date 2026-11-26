import { type LayoutTile, migrateStoredLayout } from "#/components/bento/model";
import { homeCatalogue } from "./catalogue";

/** Every device key of a saved layout starts with this. */
export const layoutKeyPrefix = "av-home-layout:";

/** The device key of a member's layout; `scope` is the member's id once sessions carry one. */
export function layoutStorageKey(scope?: string): string {
	return scope ? `${layoutKeyPrefix}v1:${scope}` : `${layoutKeyPrefix}v1`;
}

/** Storage can be missing or blocked (private windows, site settings), so every use is guarded. */
function storage(): Storage | null {
	try {
		return typeof localStorage === "undefined" ? null : localStorage;
	} catch {
		return null;
	}
}

/** The saved layout, or null when nothing usable is stored. Unknown tiles are dropped. */
export function readSavedLayout(key: string): LayoutTile[] | null {
	try {
		const raw = storage()?.getItem(key);
		if (!raw) return null;
		return migrateStoredLayout(JSON.parse(raw), homeCatalogue);
	} catch {
		return null;
	}
}

export function writeSavedLayout(key: string, layout: readonly LayoutTile[]) {
	try {
		storage()?.setItem(key, JSON.stringify(layout));
	} catch {
		// Storage is full or blocked: the layout still works for this visit.
	}
}

export function clearSavedLayout(key: string) {
	try {
		storage()?.removeItem(key);
	} catch {
		// Nothing to clear.
	}
}
