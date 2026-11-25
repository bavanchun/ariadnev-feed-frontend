import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	clearHomeLayouts,
	restoreHomeLayouts,
} from "#/features/account/home-layout";
import { layoutStorageKey } from "#/features/home/persistence";

function fakeStorage(initial: Record<string, string>): Storage {
	const data = new Map(Object.entries(initial));
	return {
		get length() {
			return data.size;
		},
		key: (index) => [...data.keys()][index] ?? null,
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => void data.set(key, String(value)),
		removeItem: (key) => void data.delete(key),
		clear: () => data.clear(),
	};
}

let storage: Storage;

beforeEach(() => {
	storage = fakeStorage({
		[layoutStorageKey()]: '{"order":["a","b"]}',
		[layoutStorageKey("member-7")]: '{"order":["b"]}',
		"av-shortcuts-single": "false",
	});
	vi.stubGlobal("window", { localStorage: storage });
});

afterEach(() => vi.unstubAllGlobals());

describe("home layout storage", () => {
	it("removes every layout the dashboard writes, with and without a member scope, and only layouts, and returns what it removed", () => {
		const removed = clearHomeLayouts();
		expect(removed).toEqual([
			[layoutStorageKey(), '{"order":["a","b"]}'],
			[layoutStorageKey("member-7"), '{"order":["b"]}'],
		]);
		expect(storage.getItem(layoutStorageKey())).toBeNull();
		expect(storage.getItem(layoutStorageKey("member-7"))).toBeNull();
		expect(storage.getItem("av-shortcuts-single")).toBe("false");
	});

	it("restores what was removed", () => {
		const removed = clearHomeLayouts();
		restoreHomeLayouts(removed);
		expect(storage.getItem(layoutStorageKey())).toBe('{"order":["a","b"]}');
		expect(storage.getItem(layoutStorageKey("member-7"))).toBe(
			'{"order":["b"]}',
		);
	});

	it("removes nothing when no layout is stored", () => {
		clearHomeLayouts();
		expect(clearHomeLayouts()).toEqual([]);
	});

	it("treats blocked storage as empty", () => {
		vi.stubGlobal("window", {
			get localStorage(): Storage {
				throw new Error("blocked");
			},
		});
		expect(clearHomeLayouts()).toEqual([]);
		expect(() =>
			restoreHomeLayouts([[layoutStorageKey("x"), "1"]]),
		).not.toThrow();
	});
});
