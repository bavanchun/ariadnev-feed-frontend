import { afterEach, describe, expect, it, vi } from "vitest";
import { sanitizeLayout } from "#/components/bento/model";
import { homeCatalogue, homeTileIds } from "#/features/home/catalogue";
import {
	clearSavedLayout,
	layoutStorageKey,
	readSavedLayout,
	writeSavedLayout,
} from "#/features/home/persistence";
import { defaultLayout, presetIds, presets } from "#/features/home/presets";

describe("the home catalogue and presets", () => {
	it("lists the ten tiles the board knows", () => {
		expect(homeTileIds).toEqual([
			"pulse",
			"top-repos",
			"rising",
			"latest-news",
			"releases",
			"languages",
			"digest",
			"vietnamese",
			"saved",
			"live",
		]);
	});

	it("keeps every preset valid: known tiles, each once, sizes within their limits", () => {
		for (const id of presetIds) {
			const layout = presets[id];
			expect(sanitizeLayout(layout, homeCatalogue), id).toEqual(layout);
		}
	});

	it("starts from the full preset", () => {
		expect(defaultLayout).toBe(presets.full);
		expect(presets.full).toHaveLength(10);
	});

	it("lets no tile sit at half width on the phone grid", () => {
		expect(homeCatalogue.some((entry) => "phoneMinW" in entry)).toBe(false);
	});
});

function fakeStorage(initial: Record<string, string> = {}) {
	const data = new Map(Object.entries(initial));
	return {
		getItem: (key: string) => data.get(key) ?? null,
		setItem: (key: string, value: string) => void data.set(key, value),
		removeItem: (key: string) => void data.delete(key),
		data,
	};
}

describe("saved layouts", () => {
	afterEach(() => vi.unstubAllGlobals());

	it("use one key per device and one per member once an id exists", () => {
		expect(layoutStorageKey()).toBe("av-home-layout:v1");
		expect(layoutStorageKey("u-1")).toBe("av-home-layout:v1:u-1");
	});

	it("round-trip a layout and clear it", () => {
		const storage = fakeStorage();
		vi.stubGlobal("localStorage", storage);
		writeSavedLayout("k", presets.minimal);
		expect(readSavedLayout("k")).toEqual(presets.minimal);
		clearSavedLayout("k");
		expect(readSavedLayout("k")).toBeNull();
	});

	it("drop unknown tiles, clamp bad sizes and hide tiles the layout does not list", () => {
		vi.stubGlobal(
			"localStorage",
			fakeStorage({
				k: JSON.stringify([
					{ id: "pulse", w: 99, h: 1 },
					{ id: "gone", w: 4, h: 2 },
				]),
			}),
		);
		expect(readSavedLayout("k")).toEqual([{ id: "pulse", w: 12, h: 2 }]);
	});

	it("read an empty board as empty, not as missing", () => {
		vi.stubGlobal("localStorage", fakeStorage({ k: "[]" }));
		expect(readSavedLayout("k")).toEqual([]);
	});

	it("survive bad JSON, blocked storage and a missing storage object", () => {
		vi.stubGlobal("localStorage", fakeStorage({ k: "{not json" }));
		expect(readSavedLayout("k")).toBeNull();
		vi.stubGlobal("localStorage", {
			getItem: () => {
				throw new Error("blocked");
			},
			setItem: () => {
				throw new Error("blocked");
			},
			removeItem: () => {
				throw new Error("blocked");
			},
		});
		expect(readSavedLayout("k")).toBeNull();
		expect(() => writeSavedLayout("k", presets.full)).not.toThrow();
		expect(() => clearSavedLayout("k")).not.toThrow();
		vi.stubGlobal("localStorage", undefined);
		expect(readSavedLayout("k")).toBeNull();
	});
});
