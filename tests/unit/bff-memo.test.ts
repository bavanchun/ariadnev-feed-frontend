import { describe, expect, it } from "vitest";
import { createMemo } from "#/server/memo";

describe("memo", () => {
	it("loads once inside its lifetime and again after it", async () => {
		let now = 0;
		let loads = 0;
		const memo = createMemo<number>(60_000, { now: () => now });
		const load = async () => ++loads;
		expect(await memo.get(load)).toBe(1);
		now = 59_999;
		expect(await memo.get(load)).toBe(1);
		now = 60_000;
		expect(await memo.get(load)).toBe(2);
	});

	it("shares one load between concurrent callers", async () => {
		let loads = 0;
		const memo = createMemo<number>(60_000);
		const load = async () => ++loads;
		const results = await Promise.all([
			memo.get(load),
			memo.get(load),
			memo.get(load),
		]);
		expect(results).toEqual([1, 1, 1]);
	});

	it("remembers a failure only briefly", async () => {
		let now = 0;
		let loads = 0;
		const memo = createMemo<number>(60_000, {
			failureTtlMs: 5_000,
			now: () => now,
		});
		const load = async () => {
			loads += 1;
			throw new Error("down");
		};
		await expect(memo.get(load)).rejects.toThrow("down");
		await new Promise((resolve) => setTimeout(resolve, 0));
		now = 4_999;
		await expect(memo.get(load)).rejects.toThrow("down");
		expect(loads).toBe(1);
		now = 5_000;
		await expect(memo.get(load)).rejects.toThrow("down");
		expect(loads).toBe(2);
	});
});
