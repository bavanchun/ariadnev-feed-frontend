import { describe, expect, it } from "vitest";
import { cliffLayout } from "#/app/system-screens/cliff-layout";
import {
	closeness,
	nameOfPath,
	searchTextOf,
	suggest,
} from "#/app/system-screens/suggestions";

const routes = [
	"rankings",
	"feed",
	"digest",
	"search",
	"account-privacy",
	"notifications",
].map((id) => ({ id }));

describe("404 suggestions", () => {
	it("offers a page for a mistyped name, closest first", () => {
		expect(suggest("/rankng", routes).map((r) => r.id)).toEqual(["rankings"]);
		expect(suggest("/searh", routes)[0]?.id).toBe("search");
	});

	it("finds a page by one word of its name", () => {
		expect(suggest("/privacy", routes).map((r) => r.id)).toEqual([
			"account-privacy",
		]);
	});

	it("never matches a short word to a long name", () => {
		expect(suggest("/not", routes)).toEqual([]);
	});

	it("offers nothing when nothing is close", () => {
		expect(suggest("/no-such-route", routes)).toEqual([]);
	});

	it("reads a path as one name and as search words", () => {
		expect(nameOfPath("/repos/Ollama/olama")).toBe("repos-ollama-olama");
		expect(searchTextOf("/no-such_route")).toBe("no such route");
	});

	it("scores 0 for the same word and a prefix that covers most of it at 0.1", () => {
		expect(closeness("feed", "feed")).toBe(0);
		expect(closeness("ranking", "rankings")).toBe(0.1);
	});
});

describe("the 404 chart", () => {
	it("is the same on every call, so both sides of a comparison draw one shape", () => {
		expect(cliffLayout()).toEqual(cliffLayout());
	});

	it("climbs, drops off the bottom, and marks today", () => {
		const layout = cliffLayout();
		expect(layout.line.startsWith("M")).toBe(true);
		expect(layout.dots).toHaveLength(10);
		expect(layout.fall.endsWith("340")).toBe(true);
		expect(layout.today.bottom).toBe(layout.axisY);
	});
});
