import { describe, expect, it } from "vitest";
import { ApiProblem, ApiUnreachable } from "#/lib/api/problem";
import { createQueryClient, shouldRetry } from "#/lib/query/query-client";

describe("retry rule", () => {
	it("retries an unreachable API once", () => {
		expect(shouldRetry(0, new ApiUnreachable())).toBe(true);
		expect(shouldRetry(1, new ApiUnreachable())).toBe(false);
	});

	it("retries a server error once", () => {
		expect(shouldRetry(0, new ApiProblem({ status: 503 }))).toBe(true);
		expect(shouldRetry(1, new ApiProblem({ status: 503 }))).toBe(false);
	});

	it("never retries a refused request", () => {
		for (const status of [400, 401, 403, 404, 406]) {
			expect(shouldRetry(0, new ApiProblem({ status }))).toBe(false);
		}
		expect(shouldRetry(0, { name: "ApiProblem", status: 404 })).toBe(false);
	});
});

describe("query client", () => {
	it("keeps data fresh for 30 seconds and does not refetch on window focus", () => {
		const defaults = createQueryClient().getDefaultOptions().queries;
		expect(defaults?.staleTime).toBe(30_000);
		expect(defaults?.refetchOnWindowFocus).toBe(false);
	});

	it("makes a separate client every time", () => {
		expect(createQueryClient()).not.toBe(createQueryClient());
	});
});
