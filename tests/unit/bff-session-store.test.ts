import { describe, expect, it } from "vitest";
import { ABSOLUTE_LIMIT_MS, IDLE_LIMIT_MS } from "#/server/session/rules";
import { SessionDatabase } from "#/server/session/session-database";
import type { AuthTransaction, NewSession } from "#/server/session/types";
import { manualClock, sqliteRunner } from "./bff-support/sqlite-runner";

const session: NewSession = {
	accessToken: "access-1",
	accessTokenExpiresAt: 1_700_000_900_000,
	refreshToken: "refresh-1",
	idToken: "id-1",
	user: { displayName: "Ada", githubLogin: "ada", avatarUrl: null, roles: [] },
};

const transaction: AuthTransaction = {
	state: "state",
	nonce: "nonce",
	codeVerifier: "verifier",
	returnPath: "/home",
};

function open() {
	const clock = manualClock();
	return { clock, database: new SessionDatabase(sqliteRunner(), clock.now) };
}

describe("sign-in transaction", () => {
	it("is returned once and then gone", () => {
		const { database } = open();
		database.putAuthTransaction(transaction);
		expect(database.takeAuthTransaction()).toEqual(transaction);
		expect(database.takeAuthTransaction()).toBeNull();
	});

	it("is not returned after 10 minutes, and is removed by the read", () => {
		const { clock, database } = open();
		database.putAuthTransaction(transaction);
		clock.advance(10 * 60_000);
		expect(database.takeAuthTransaction()).toBeNull();
		expect(database.nextExpiry()).toBeNull();
	});

	it("is still returned just before 10 minutes", () => {
		const { clock, database } = open();
		database.putAuthTransaction(transaction);
		clock.advance(10 * 60_000 - 1);
		expect(database.takeAuthTransaction()).toEqual(transaction);
	});

	it("is dropped by the expiry pass once it is old", () => {
		const { clock, database } = open();
		database.putAuthTransaction(transaction);
		expect(database.expire()).toBe(clock.now() + 10 * 60_000);
		clock.advance(10 * 60_000);
		expect(database.expire()).toBeNull();
		expect(database.takeAuthTransaction()).toBeNull();
	});
});

describe("session", () => {
	it("holds the tokens, the user summary and a CSRF token", () => {
		const { clock, database } = open();
		const record = database.create(session, "csrf-1");
		expect(record).toMatchObject({ ...session, csrfToken: "csrf-1" });
		expect(record.createdAt).toBe(clock.now());
		expect(database.read()).toEqual(record);
	});

	it("replaces access, refresh and ID tokens together", () => {
		const { database } = open();
		database.create(session, "csrf-1");
		const updated = database.updateTokens({
			accessToken: "access-2",
			accessTokenExpiresAt: 1_700_001_800_000,
			refreshToken: "refresh-2",
			idToken: "id-2",
		});
		expect(updated).toMatchObject({
			accessToken: "access-2",
			refreshToken: "refresh-2",
			idToken: "id-2",
			csrfToken: "csrf-1",
		});
	});

	it("refuses a token update once the session is gone", () => {
		const { database } = open();
		database.create(session, "csrf-1");
		database.destroy();
		expect(database.updateTokens({ ...session })).toBeNull();
	});

	it("ends after the idle limit and is removed by the read", () => {
		const { clock, database } = open();
		database.create(session, "csrf-1");
		clock.advance(IDLE_LIMIT_MS - 1);
		expect(database.read()).not.toBeNull();
		clock.advance(1);
		expect(database.read()).toBeNull();
		expect(database.nextExpiry()).toBeNull();
	});

	it("stays alive while touched, and ends at the absolute limit", () => {
		const { clock, database } = open();
		const created = clock.now();
		database.create(session, "csrf-1");
		const step = IDLE_LIMIT_MS - 1000;
		for (let elapsed = 0; elapsed + step < ABSOLUTE_LIMIT_MS; elapsed += step) {
			clock.advance(step);
			expect(database.touch()).toBe(true);
		}
		expect(database.nextExpiry()).toBe(created + ABSOLUTE_LIMIT_MS);
		clock.advance(ABSOLUTE_LIMIT_MS);
		expect(database.touch()).toBe(false);
		expect(database.read()).toBeNull();
	});

	it("does not write on every touch", () => {
		const { clock, database } = open();
		const record = database.create(session, "csrf-1");
		clock.advance(60_000);
		database.touch();
		expect(database.read()?.lastSeenAt).toBe(record.lastSeenAt);
		clock.advance(5 * 60_000);
		database.touch();
		expect(database.read()?.lastSeenAt).toBe(clock.now());
	});

	it("is removed with its sign-in transaction by destroy", () => {
		const { database } = open();
		database.create(session, "csrf-1");
		database.putAuthTransaction(transaction);
		database.destroy();
		expect(database.read()).toBeNull();
		expect(database.takeAuthTransaction()).toBeNull();
	});
});
