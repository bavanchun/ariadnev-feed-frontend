import { describe, expect, it } from "vitest";
import { isCollectionId } from "#/features/account/collection-id";

describe("isCollectionId", () => {
	it("accepts the ids an address can carry", () => {
		expect(isCollectionId("c1")).toBe(true);
		expect(isCollectionId("coll-7f3a_9B")).toBe(true);
		expect(isCollectionId("a".repeat(64))).toBe(true);
	});

	it("rejects anything else", () => {
		expect(isCollectionId("")).toBe(false);
		expect(isCollectionId("a".repeat(65))).toBe(false);
		expect(isCollectionId("a b")).toBe(false);
		expect(isCollectionId("../admin")).toBe(false);
		expect(isCollectionId("a/b")).toBe(false);
		expect(isCollectionId("<script>")).toBe(false);
		expect(isCollectionId("collection\n")).toBe(false);
	});
});
