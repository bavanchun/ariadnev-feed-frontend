import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { iconComponents, iconNames } from "#/components/icon/icon-names";

// The icon set of the approved design is the contract: every name it draws must exist in the
// product, and the product must not invent names the design does not have.

const root = new URL("../../", import.meta.url).pathname;
const source = readFileSync(`${root}prototypes/depth-v2/core.js`, "utf8");
const block = source.slice(
	source.indexOf("const ICONS = {"),
	source.indexOf("const ICON_NAMES"),
);
const prototypeNames = [...block.matchAll(/^ {4}"([\w-]+)":/gm)].map(
	(match) => match[1] as string,
);

describe("icon names", () => {
	it("read the design's icon list", () => {
		expect(prototypeNames.length).toBeGreaterThan(100);
	});

	it("equal the names the design draws", () => {
		expect([...iconNames].sort()).toEqual([...prototypeNames].sort());
	});

	it("resolve to a component", () => {
		for (const name of iconNames) {
			expect(iconComponents[name], name).toBeDefined();
		}
	});
});
