import { describe, expect, it } from "vitest";
import {
	ABSOLUTE_LIMIT_MS,
	AUTH_TRANSACTION_TTL_MS,
	IDLE_LIMIT_MS,
	isAuthTransactionExpired,
	isSessionExpired,
	sessionExpiresAt,
	shouldTouch,
	TOUCH_INTERVAL_MS,
} from "#/server/session/rules";

const DAY = 24 * 60 * 60_000;
const start = 1_000_000;

describe("session expiry", () => {
	it("uses 14 days idle and 30 days absolute", () => {
		expect(IDLE_LIMIT_MS).toBe(14 * DAY);
		expect(ABSOLUTE_LIMIT_MS).toBe(30 * DAY);
	});

	it("ends after 14 idle days", () => {
		const clock = { createdAt: start, lastSeenAt: start };
		expect(isSessionExpired(clock, start + 14 * DAY - 1)).toBe(false);
		expect(isSessionExpired(clock, start + 14 * DAY)).toBe(true);
	});

	it("keeps a session alive while it is used, up to the absolute limit", () => {
		const used = { createdAt: start, lastSeenAt: start + 20 * DAY };
		expect(isSessionExpired(used, start + 29 * DAY)).toBe(false);
		expect(sessionExpiresAt(used)).toBe(start + 30 * DAY);
		expect(isSessionExpired(used, start + 30 * DAY)).toBe(true);
	});

	it("moves lastSeenAt forward only when it is stale", () => {
		const clock = { createdAt: start, lastSeenAt: start };
		expect(shouldTouch(clock, start + TOUCH_INTERVAL_MS - 1)).toBe(false);
		expect(shouldTouch(clock, start + TOUCH_INTERVAL_MS)).toBe(true);
	});
});

describe("sign-in transaction expiry", () => {
	it("lasts 10 minutes", () => {
		expect(AUTH_TRANSACTION_TTL_MS).toBe(10 * 60_000);
		expect(
			isAuthTransactionExpired(start, start + AUTH_TRANSACTION_TTL_MS - 1),
		).toBe(false);
		expect(
			isAuthTransactionExpired(start, start + AUTH_TRANSACTION_TTL_MS),
		).toBe(true);
	});
});
