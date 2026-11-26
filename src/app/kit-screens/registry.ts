import type { KitScreenEntry } from "./types";

type EntryModule = { kitScreen: KitScreenEntry };
type Loaders = Record<string, () => Promise<EntryModule>>;

/** The screen id a file stands for: its name without `.screen.tsx`. */
export function idOfFile(path: string): string {
	const name = path.split("/").at(-1) ?? path;
	return name.replace(/\.screen\.tsx?$/, "");
}

/**
 * A registry over a set of lazy entry modules. Nothing is loaded until an entry is asked for,
 * so no screen's code reaches a route that does not show it.
 */
export function createKitScreenRegistry(loaders: Loaders) {
	const files = Object.entries(loaders);
	const cache = new Map<string, Promise<KitScreenEntry>>();

	const load = (path: string, load: () => Promise<EntryModule>) => {
		let pending = cache.get(path);
		if (!pending) {
			pending = load().then((module) => module.kitScreen);
			cache.set(path, pending);
		}
		return pending;
	};

	return {
		/** The ids that exist, from the file names alone. */
		ids: (): string[] => files.map(([path]) => idOfFile(path)).sort(),
		/** One entry, or undefined when no file has that id. */
		async get(id: string): Promise<KitScreenEntry | undefined> {
			const found = files.find(([path]) => idOfFile(path) === id);
			if (!found) return undefined;
			const entry = await load(found[0], found[1]);
			return entry.id === id ? entry : undefined;
		},
		/** Every entry, grouped order: by area, then `order`. */
		async list(): Promise<KitScreenEntry[]> {
			const entries = await Promise.all(
				files.map(([path, loader]) => load(path, loader)),
			);
			return entries.sort(
				(a, b) => a.area.localeCompare(b.area) || a.order - b.order,
			);
		},
	};
}

// The kit screens of every feature area, plus the system screens' own.
const loaders = {
	...import.meta.glob<EntryModule>("/src/features/*/kit-screens/*.screen.tsx"),
	...import.meta.glob<EntryModule>(
		"/src/app/system-screens/kit-screens/*.screen.tsx",
	),
};

export const kitScreens = createKitScreenRegistry(loaders);
