import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { kitAnchorTime, useNow } from "#/app/clock";
import { PinnedClock } from "#/app/kit-screens/pinned-clock";
import { createKitScreenRegistry, idOfFile } from "#/app/kit-screens/registry";
import type { KitScreenEntry } from "#/app/kit-screens/types";

function TestScreen() {
	return createElement("p", null, "test screen");
}

// A test-only entry: the scaffold is proven with it, and each screen area adds its real ones.
function entry(id: string, area: string, order: number): KitScreenEntry {
	return {
		id,
		area,
		order,
		titleKey: () => `Title ${id}`,
		prototypeHash: id,
		prototypeRole: "guest",
		layout: "app",
		Screen: TestScreen,
	};
}

describe("the kit screens registry", () => {
	it("lists entries without loading them", () => {
		const load = vi.fn(async () => ({ kitScreen: entry("a", "core", 1) }));
		const registry = createKitScreenRegistry({
			"/src/features/core/kit-screens/a.screen.tsx": load,
		});
		expect(registry.ids()).toEqual(["a"]);
		expect(load).not.toHaveBeenCalled();
	});

	it("loads one entry only when it is asked for", async () => {
		const loadA = vi.fn(async () => ({ kitScreen: entry("a", "core", 1) }));
		const loadB = vi.fn(async () => ({ kitScreen: entry("b", "core", 2) }));
		const registry = createKitScreenRegistry({
			"/src/features/core/kit-screens/a.screen.tsx": loadA,
			"/src/features/core/kit-screens/b.screen.tsx": loadB,
		});
		const found = await registry.get("b");
		expect(found?.id).toBe("b");
		expect(loadB).toHaveBeenCalledTimes(1);
		expect(loadA).not.toHaveBeenCalled();
		await registry.get("b");
		expect(loadB).toHaveBeenCalledTimes(1);
	});

	it("answers undefined for an unknown id, and for a file whose entry names another id", async () => {
		const registry = createKitScreenRegistry({
			"/src/features/core/kit-screens/a.screen.tsx": async () => ({
				kitScreen: entry("other", "core", 1),
			}),
		});
		expect(await registry.get("missing")).toBeUndefined();
		expect(await registry.get("a")).toBeUndefined();
	});

	it("lists every entry by area and then order", async () => {
		const registry = createKitScreenRegistry({
			"/src/features/z/kit-screens/z1.screen.tsx": async () => ({
				kitScreen: entry("z1", "z", 1),
			}),
			"/src/features/a/kit-screens/a2.screen.tsx": async () => ({
				kitScreen: entry("a2", "a", 2),
			}),
			"/src/features/a/kit-screens/a1.screen.tsx": async () => ({
				kitScreen: entry("a1", "a", 1),
			}),
		});
		expect((await registry.list()).map((item) => item.id)).toEqual([
			"a1",
			"a2",
			"z1",
		]);
	});

	it("takes the id from the file name", () => {
		expect(idOfFile("/src/features/home/kit-screens/home.screen.tsx")).toBe(
			"home",
		);
	});
});

function Probe() {
	return createElement("time", null, useNow().toISOString());
}

describe("the pinned clock", () => {
	it("makes useNow read the design's moment", () => {
		const html = renderToString(
			createElement(PinnedClock, null, createElement(Probe)),
		);
		expect(html).toContain(kitAnchorTime.toISOString());
		expect(kitAnchorTime.toISOString()).toBe("2026-11-23T01:30:00.000Z");
	});

	it("reads the real time without it", () => {
		const html = renderToString(createElement(Probe));
		expect(html).not.toContain(kitAnchorTime.toISOString());
	});
});
