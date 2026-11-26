import { describe, expect, it } from "vitest";
import {
	ApiProblem,
	ApiUnreachable,
	isApiUnreachable,
	parseProblem,
	problemStatus,
} from "#/lib/api/problem";

describe("parseProblem", () => {
	it("reads the Problem Details fields and the status", () => {
		const problem = parseProblem(
			400,
			JSON.stringify({
				type: "https://example/problems/bad-cursor",
				title: "Bad cursor",
				status: 400,
				detail: "The cursor is not valid.",
				instance: "/v1/feed/items",
			}),
		);
		expect(problem).toBeInstanceOf(ApiProblem);
		expect(problem).toMatchObject({
			status: 400,
			type: "https://example/problems/bad-cursor",
			title: "Bad cursor",
			detail: "The cursor is not valid.",
			instance: "/v1/feed/items",
			message: "Bad cursor",
		});
	});

	it("uses the HTTP status over a different status in the body", () => {
		expect(parseProblem(404, JSON.stringify({ status: 500 })).status).toBe(404);
	});

	it("still reports the status for a body that is not Problem Details", () => {
		expect(parseProblem(502, "<html>Bad gateway</html>")).toMatchObject({
			status: 502,
			title: null,
		});
		expect(parseProblem(500, "")).toMatchObject({ status: 500, detail: null });
		expect(parseProblem(500, "null").status).toBe(500);
	});

	it("ignores fields that are not text", () => {
		expect(
			parseProblem(400, JSON.stringify({ title: 5, detail: {} })),
		).toMatchObject({
			title: null,
			detail: null,
		});
	});
});

describe("error classification", () => {
	it("recognises the classes and their serialised copies", () => {
		expect(isApiUnreachable(new ApiUnreachable())).toBe(true);
		expect(isApiUnreachable({ name: "ApiUnreachable" })).toBe(true);
		expect(isApiUnreachable(new Error("x"))).toBe(false);
		expect(isApiUnreachable(null)).toBe(false);
	});

	it("reads a status only from a problem", () => {
		expect(problemStatus(new ApiProblem({ status: 404 }))).toBe(404);
		expect(problemStatus({ name: "ApiProblem", status: 403 })).toBe(403);
		expect(problemStatus(new ApiUnreachable())).toBeNull();
		expect(problemStatus({ status: 500 })).toBeNull();
		expect(problemStatus(undefined)).toBeNull();
	});
});
