import { describe, expect, it } from "vitest";
import {
	emailProblem,
	passwordProblem,
	strengthOf,
} from "#/features/auth/validation";

describe("emailProblem", () => {
	it("asks for an email when it is empty or blank", () => {
		expect(emailProblem("")).toBe("empty");
		expect(emailProblem("   ")).toBe("empty");
	});

	it("rejects an address without a domain or with a one-letter ending", () => {
		expect(emailProblem("ten")).toBe("format");
		expect(emailProblem("ten@example")).toBe("format");
		expect(emailProblem("ten@example.v")).toBe("format");
		expect(emailProblem("a b@example.vn")).toBe("format");
	});

	it("accepts a usual address, trimmed", () => {
		expect(emailProblem("ten@example.vn")).toBeNull();
		expect(emailProblem("  ten@mail.example.vn ")).toBeNull();
	});
});

describe("strengthOf", () => {
	it("is level 0 for nothing entered", () => {
		expect(strengthOf("", "").level).toBe(0);
		expect(passwordProblem(strengthOf("", ""))).toBe("empty");
	});

	it("asks for 10 characters", () => {
		const short = strengthOf("Tr0ub4d&", "");
		expect(short.rules.length).toBe(false);
		expect(passwordProblem(short)).toBe("length");
	});

	it("refuses a password holding the start of the email", () => {
		const result = strengthOf("minhtran-2026-x!", "minhtran@example.vn");
		expect(result.rules.email).toBe(false);
		expect(result.level).toBe(1);
		expect(passwordProblem(result)).toBe("email");
	});

	it("refuses a common password and a repeated character", () => {
		expect(passwordProblem(strengthOf("password-1234", ""))).toBe("common");
		expect(passwordProblem(strengthOf("aaaaaaaaaaaa", ""))).toBe("common");
	});

	it("grades length and variety", () => {
		expect(strengthOf("fairlylong12", "").level).toBe(2);
		expect(strengthOf("Fairly-Long-1", "").level).toBe(3);
		expect(strengthOf("Fairly-Long-12", "").level).toBe(4);
		expect(strengthOf("A-Very-Long-Passphrase-9", "").level).toBe(4);
	});

	it("is ok only when the rules hold and the level is at least fair", () => {
		expect(strengthOf("Fairly-Long-12", "").ok).toBe(true);
		expect(strengthOf("Tr0ub4d&", "").ok).toBe(false);
		expect(passwordProblem(strengthOf("Fairly-Long-12", ""))).toBeNull();
	});
});
