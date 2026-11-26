/** Where the palette remembers what a visitor opened lately. */
export const RECENT_STORAGE = "av-palette-recent";

/** How many are kept; the empty palette lists the newest five that still exist. */
const keepCount = 12;

export type RecentEntry = { type: "page" | "command"; id: string };

function isEntry(value: unknown): value is RecentEntry {
	if (typeof value !== "object" || value === null) return false;
	const { type, id } = value as Record<string, unknown>;
	return (type === "page" || type === "command") && typeof id === "string";
}

export function readRecent(): RecentEntry[] {
	try {
		const parsed: unknown = JSON.parse(
			window.localStorage.getItem(RECENT_STORAGE) ?? "[]",
		);
		return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
	} catch {
		return [];
	}
}

/** Puts an entry first; the same page or command appears once. */
export function rememberRecent(entry: RecentEntry): void {
	const list = [
		entry,
		...readRecent().filter(
			(other) => other.type !== entry.type || other.id !== entry.id,
		),
	].slice(0, keepCount);
	try {
		window.localStorage.setItem(RECENT_STORAGE, JSON.stringify(list));
	} catch {
		// Storage can be blocked; the palette then simply has no history.
	}
}
