import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { tolerances } from "../e2e/visual/tolerances";

const areaDir = join(import.meta.dirname, "../e2e/visual/tolerances");
// standard.ts holds the shared entry type and reason; every other file is an area.
const areaFiles = readdirSync(areaDir)
	.filter((name) => name.endsWith(".ts") && name !== "standard.ts")
	.sort();

async function entriesOf(file: string): Promise<[string, unknown][]> {
	const module = (await import(join(areaDir, file))) as Record<
		string,
		Record<string, unknown>
	>;
	const exported = Object.values(module);
	expect(exported, `${file} must export exactly one record`).toHaveLength(1);
	return Object.entries(exported[0] as Record<string, unknown>);
}

describe("visual tolerances", () => {
	it("has at least one area file", () => {
		expect(areaFiles.length).toBeGreaterThan(0);
	});

	it("defines each target name in exactly one area file", async () => {
		const owners = new Map<string, string[]>();
		for (const file of areaFiles) {
			for (const [name] of await entriesOf(file)) {
				owners.set(name, [...(owners.get(name) ?? []), file]);
			}
		}
		const duplicated = [...owners]
			.filter(([, files]) => files.length > 1)
			.map(([name, files]) => `${name}: ${files.join(", ")}`);
		expect(duplicated).toEqual([]);
	});

	it("merges every area file into the barrel without changing an entry", async () => {
		const merged = new Map<string, unknown>();
		for (const file of areaFiles) {
			for (const [name, entry] of await entriesOf(file)) {
				merged.set(name, entry);
			}
		}
		expect(tolerances).toEqual(Object.fromEntries(merged));
	});

	it("gives every target a positive ratio and a reason", () => {
		for (const [name, entry] of Object.entries(tolerances)) {
			expect(entry.maxRatio, name).toBeGreaterThan(0);
			expect(entry.reason.length, name).toBeGreaterThan(0);
		}
	});
});
