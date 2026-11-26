import { describe, expect, it } from "vitest";
import {
	cursorFromHref,
	embedded,
	hasLink,
	link,
	nextCursor,
	prevCursor,
	template,
} from "#/lib/api/hal";

const collection = {
	_links: {
		self: { href: "/v1/feed/items?limit=2" },
		next: { href: "/v1/feed/items?cursor=abc%3D%3D&limit=2" },
		prev: { href: "/v1/feed/items?limit=2&cursor=xyz" },
		alternate: [{ href: "/a" }, { href: "/b" }],
	},
	_embedded: { items: [{ id: 1 }, { id: 2 }], source: null },
	_templates: {
		default: { method: "POST", target: "/v1/x", properties: [{ name: "q" }] },
	},
};

describe("link and hasLink", () => {
	it("finds a link by relation", () => {
		expect(link(collection, "self")?.href).toBe("/v1/feed/items?limit=2");
		expect(hasLink(collection, "next")).toBe(true);
	});

	it("takes the first of several links", () => {
		expect(link(collection, "alternate")?.href).toBe("/a");
	});

	it("returns nothing for a missing relation or document", () => {
		expect(link(collection, "missing")).toBeUndefined();
		expect(hasLink(collection, "missing")).toBe(false);
		expect(link(null, "self")).toBeUndefined();
		expect(link({}, "self")).toBeUndefined();
	});
});

describe("embedded and template", () => {
	it("reads an embedded list", () => {
		expect(embedded<Array<{ id: number }>>(collection, "items")).toHaveLength(
			2,
		);
	});

	it("treats null and missing as absent", () => {
		expect(embedded(collection, "source")).toBeUndefined();
		expect(embedded(collection, "nothing")).toBeUndefined();
		expect(embedded({}, "items")).toBeUndefined();
	});

	it("reads a template by name", () => {
		expect(template(collection, "default")?.method).toBe("POST");
		expect(template(collection, "other")).toBeUndefined();
	});
});

describe("cursors", () => {
	it("reads the opaque cursor out of next and prev", () => {
		expect(nextCursor(collection)).toBe("abc==");
		expect(prevCursor(collection)).toBe("xyz");
	});

	it("is null when the page has no such link", () => {
		expect(
			nextCursor({ _links: { self: { href: "/v1/feed/items" } } }),
		).toBeNull();
		expect(
			prevCursor({ _links: { self: { href: "/v1/feed/items" } } }),
		).toBeNull();
	});

	it("reads a cursor from an absolute href and ignores the fragment", () => {
		expect(
			cursorFromHref("https://api.example/v1/feed/items?cursor=c1#top"),
		).toBe("c1");
		expect(cursorFromHref("/v1/feed/items")).toBeNull();
		expect(cursorFromHref(undefined)).toBeNull();
	});
});
