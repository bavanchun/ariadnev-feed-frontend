import { describe, expect, it } from "vitest";
import { RefreshSerialiser } from "#/server/session/refresh-serialiser";
import { ABSOLUTE_LIMIT_MS, IDLE_LIMIT_MS } from "#/server/session/rules";
import { SessionDatabase } from "#/server/session/session-database";
import type { AuthTransaction, NewSession } from "#/server/session/types";
import {
	manualClock,
	sqliteRunner,
	wipeableSqliteRunner,
} from "./bff-support/sqlite-runner";
import { SqliteSessionStore } from "./bff-support/sqlite-store";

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

describe("lazy schema", () => {
	function wipeable() {
		const clock = manualClock();
		const storage = wipeableSqliteRunner();
		return {
			clock,
			storage,
			database: new SessionDatabase(storage.runner, clock.now),
		};
	}

	it("creates nothing when it is built or asked about an id nobody used", () => {
		const { storage, database } = wipeable();
		expect(storage.tables()).toEqual([]);
		expect(database.read()).toBeNull();
		expect(database.touch()).toBe(false);
		expect(database.takeAuthTransaction()).toBeNull();
		expect(database.updateTokens({ ...session })).toBeNull();
		expect(database.nextExpiry()).toBeNull();
		expect(database.expire()).toBeNull();
		expect(database.isEmpty()).toBe(true);
		database.destroy();
		expect(storage.tables()).toEqual([]);
	});

	it("creates the tables on the first write only", () => {
		const { storage, database } = wipeable();
		database.create(session, "csrf-1");
		expect(storage.tables().sort()).toEqual(["auth_transaction", "session"]);
		expect(database.isEmpty()).toBe(false);
	});

	it("reads as empty after deleteAll drops the tables, without throwing", () => {
		const { storage, database } = wipeable();
		database.create(session, "csrf-1");
		database.putAuthTransaction(transaction);
		storage.deleteAll();
		expect(storage.tables()).toEqual([]);
		expect(database.read()).toBeNull();
		expect(database.touch()).toBe(false);
		expect(database.takeAuthTransaction()).toBeNull();
		expect(database.updateTokens({ ...session })).toBeNull();
		expect(database.nextExpiry()).toBeNull();
		expect(database.expire()).toBeNull();
		expect(database.isEmpty()).toBe(true);
		expect(() => database.destroy()).not.toThrow();
	});

	it("can be written again after deleteAll", () => {
		const { storage, database } = wipeable();
		database.create(session, "csrf-1");
		storage.deleteAll();
		const record = database.create(session, "csrf-2");
		expect(record.csrfToken).toBe("csrf-2");
		expect(database.read()).toEqual(record);
		storage.deleteAll();
		database.putAuthTransaction(transaction);
		expect(database.takeAuthTransaction()).toEqual(transaction);
	});

	it("holds no stored data once the only sign-in transaction is taken", () => {
		const { storage, database } = wipeable();
		database.putAuthTransaction(transaction);
		expect(database.isEmpty()).toBe(false);
		expect(database.takeAuthTransaction()).toEqual(transaction);
		expect(database.isEmpty()).toBe(true);
		// A second take of a used transaction also finds nothing to keep.
		expect(database.takeAuthTransaction()).toBeNull();
		expect(database.isEmpty()).toBe(true);
		storage.deleteAll();
		expect(storage.tables()).toEqual([]);
	});

	it("is empty once the session expires and once the transaction is taken", () => {
		const { clock, database } = wipeable();
		database.create(session, "csrf-1");
		clock.advance(IDLE_LIMIT_MS);
		expect(database.read()).toBeNull();
		expect(database.isEmpty()).toBe(true);
		database.putAuthTransaction(transaction);
		expect(database.isEmpty()).toBe(false);
		database.takeAuthTransaction();
		expect(database.isEmpty()).toBe(true);
	});
});

describe("refresh", () => {
	const rotated = {
		accessToken: "access-2",
		accessTokenExpiresAt: 1_700_001_800_000,
		refreshToken: "refresh-2",
		idToken: "id-2",
	};

	function deferred<T>() {
		let resolve!: (value: T) => void;
		let reject!: (reason: unknown) => void;
		const promise = new Promise<T>((done, fail) => {
			resolve = done;
			reject = fail;
		});
		return { promise, resolve, reject };
	}

	async function signedIn() {
		const clock = manualClock();
		const store = new SqliteSessionStore(clock.now);
		await store.create("a", session);
		return { clock, store };
	}

	it("reaches the token endpoint once for two concurrent refreshes, and both callers end with the same tokens", async () => {
		const { store } = await signedIn();
		const endpoint = deferred<typeof rotated>();
		const redeemed: string[] = [];
		const redeem = (refreshToken: string) => {
			redeemed.push(refreshToken);
			return endpoint.promise;
		};
		const first = store.refreshTokens("a", "refresh-1", redeem);
		const second = store.refreshTokens("a", "refresh-1", redeem);
		endpoint.resolve(rotated);
		const [one, two] = await Promise.all([first, second]);
		expect(redeemed).toEqual(["refresh-1"]);
		expect(one).toMatchObject(rotated);
		expect(two).toEqual(one);
		expect((await store.read("a"))?.refreshToken).toBe("refresh-2");
	});

	it("lets a caller holding a replaced refresh token adopt the stored tokens without redeeming", async () => {
		const { store } = await signedIn();
		await store.refreshTokens("a", "refresh-1", async () => rotated);
		let called = false;
		const late = await store.refreshTokens("a", "refresh-1", async () => {
			called = true;
			return rotated;
		});
		expect(called).toBe(false);
		expect(late).toMatchObject(rotated);
	});

	it("rotates again on the next stale token", async () => {
		const { store } = await signedIn();
		await store.refreshTokens("a", "refresh-1", async () => rotated);
		const next = await store.refreshTokens("a", "refresh-2", async () => ({
			...rotated,
			accessToken: "access-3",
			refreshToken: "refresh-3",
		}));
		expect(next).toMatchObject({
			accessToken: "access-3",
			refreshToken: "refresh-3",
		});
	});

	it("hands the refusal to every waiting caller, keeps the old tokens and allows a new attempt", async () => {
		const { store } = await signedIn();
		const endpoint = deferred<typeof rotated>();
		const redeem = () => endpoint.promise;
		const first = store.refreshTokens("a", "refresh-1", redeem);
		const second = store.refreshTokens("a", "refresh-1", redeem);
		endpoint.reject(new Error("invalid_grant"));
		await expect(first).rejects.toThrow("invalid_grant");
		await expect(second).rejects.toThrow("invalid_grant");
		expect((await store.read("a"))?.refreshToken).toBe("refresh-1");
		const retry = await store.refreshTokens(
			"a",
			"refresh-1",
			async () => rotated,
		);
		expect(retry).toMatchObject(rotated);
	});

	it("leaves the tokens unchanged after any failure other than invalid_grant, and redeems again next time", async () => {
		const { store } = await signedIn();
		await expect(
			store.refreshTokens("a", "refresh-1", async () => {
				throw new TypeError("fetch failed");
			}),
		).rejects.toThrow("fetch failed");
		expect(await store.read("a")).toMatchObject({
			accessToken: "access-1",
			refreshToken: "refresh-1",
		});
		let redeemed = 0;
		const retry = await store.refreshTokens("a", "refresh-1", async () => {
			redeemed += 1;
			return rotated;
		});
		expect(redeemed).toBe(1);
		expect(retry).toMatchObject(rotated);
	});

	it("ends the session when the token endpoint answers invalid_grant", async () => {
		const { store } = await signedIn();
		const endpoint = deferred<null>();
		const first = store.refreshTokens("a", "refresh-1", () => endpoint.promise);
		const second = store.refreshTokens(
			"a",
			"refresh-1",
			() => endpoint.promise,
		);
		endpoint.resolve(null);
		expect(await first).toBeNull();
		expect(await second).toBeNull();
		expect(await store.read("a")).toBeNull();
		expect(await store.touch("a")).toBe(false);
	});

	it("returns null for an unknown session without redeeming", async () => {
		const { store } = await signedIn();
		let called = false;
		const result = await store.refreshTokens(
			"nobody",
			"refresh-1",
			async () => {
				called = true;
				return rotated;
			},
		);
		expect(result).toBeNull();
		expect(called).toBe(false);
	});

	it("does not bring a session back when it is destroyed while the endpoint answers", async () => {
		const clock = manualClock();
		const database = new SessionDatabase(sqliteRunner(), clock.now);
		const refresher = new RefreshSerialiser(database);
		database.create(session, "csrf-1");
		const endpoint = deferred<typeof rotated>();
		const pending = refresher.refresh("refresh-1", () => endpoint.promise);
		database.destroy();
		endpoint.resolve(rotated);
		expect(await pending).toBeNull();
		expect(database.read()).toBeNull();
	});
});
