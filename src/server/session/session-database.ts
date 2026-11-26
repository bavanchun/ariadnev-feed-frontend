import {
	AUTH_TRANSACTION_TTL_MS,
	isAuthTransactionExpired,
	isSessionExpired,
	sessionExpiresAt,
	shouldTouch,
} from "./rules";
import type {
	AuthTransaction,
	NewSession,
	RefreshedTokens,
	SessionRecord,
} from "./types";

/** The slice of the Durable Object SQL API this file needs; node:sqlite is adapted to it in tests. */
export type SqlRunner = {
	exec<T>(
		query: string,
		...bindings: Array<string | number | null>
	): { toArray(): T[] };
};

type SessionRow = {
	created_at: number;
	last_seen_at: number;
	access_token: string;
	access_token_expires_at: number;
	refresh_token: string;
	id_token: string;
	user: string;
	csrf_token: string;
};

type TransactionRow = { created_at: number; payload: string };

/**
 * The SQL behind one session object. An object holds either one session or one sign-in
 * transaction, never both, and every method runs to completion before the next one starts.
 *
 * The tables are created by the methods that write, never by the constructor or a read: an
 * object that was only asked about an unknown id stores nothing, and an object whose storage
 * was wiped with `deleteAll` (which drops the tables too) can be written to again.
 */
export class SessionDatabase {
	constructor(
		private readonly sql: SqlRunner,
		private readonly now: () => number,
	) {}

	private ensureSchema(): void {
		this.sql.exec(`CREATE TABLE IF NOT EXISTS session (
			id INTEGER PRIMARY KEY CHECK (id = 1),
			created_at INTEGER NOT NULL,
			last_seen_at INTEGER NOT NULL,
			access_token TEXT NOT NULL,
			access_token_expires_at INTEGER NOT NULL,
			refresh_token TEXT NOT NULL,
			id_token TEXT NOT NULL,
			user TEXT NOT NULL,
			csrf_token TEXT NOT NULL
		)`);
		this.sql.exec(`CREATE TABLE IF NOT EXISTS auth_transaction (
			id INTEGER PRIMARY KEY CHECK (id = 1),
			created_at INTEGER NOT NULL,
			payload TEXT NOT NULL
		)`);
	}

	private hasTable(name: "session" | "auth_transaction"): boolean {
		return (
			this.sql
				.exec<{ name: string }>(
					`SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?`,
					name,
				)
				.toArray().length > 0
		);
	}

	/** True when nothing is stored, so the object can be wiped and cost nothing. */
	isEmpty(): boolean {
		return this.load() === null && this.loadTransaction() === null;
	}

	create(session: NewSession, csrfToken: string): SessionRecord {
		this.ensureSchema();
		const at = this.now();
		this.sql.exec(
			`INSERT OR REPLACE INTO session
				(id, created_at, last_seen_at, access_token, access_token_expires_at, refresh_token, id_token, user, csrf_token)
				VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)`,
			at,
			at,
			session.accessToken,
			session.accessTokenExpiresAt,
			session.refreshToken,
			session.idToken,
			JSON.stringify(session.user),
			csrfToken,
		);
		return this.requireRecord();
	}

	/** The live session; an expired one is removed first. */
	read(): SessionRecord | null {
		const record = this.load();
		if (!record) return null;
		if (isSessionExpired(record, this.now())) {
			this.destroy();
			return null;
		}
		return record;
	}

	/** Replaces the three tokens together, and the person's summary when the refresh brought one. */
	updateTokens(tokens: RefreshedTokens): SessionRecord | null {
		if (!this.read()) return null;
		this.sql.exec(
			`UPDATE session SET access_token = ?, access_token_expires_at = ?, refresh_token = ?, id_token = ? WHERE id = 1`,
			tokens.accessToken,
			tokens.accessTokenExpiresAt,
			tokens.refreshToken,
			tokens.idToken,
		);
		if (tokens.user)
			this.sql.exec(
				`UPDATE session SET user = ? WHERE id = 1`,
				JSON.stringify(tokens.user),
			);
		return this.load();
	}

	touch(): boolean {
		const record = this.read();
		if (!record) return false;
		const at = this.now();
		if (shouldTouch(record, at)) {
			this.sql.exec(`UPDATE session SET last_seen_at = ? WHERE id = 1`, at);
		}
		return true;
	}

	destroy(): void {
		if (this.hasTable("session")) this.sql.exec(`DELETE FROM session`);
		if (this.hasTable("auth_transaction"))
			this.sql.exec(`DELETE FROM auth_transaction`);
	}

	/** When the object should next be woken to expire it; null when it holds nothing. */
	nextExpiry(): number | null {
		const record = this.load();
		if (record) return sessionExpiresAt(record);
		const transaction = this.loadTransaction();
		return transaction
			? transaction.created_at + AUTH_TRANSACTION_TTL_MS
			: null;
	}

	/** Removes whatever has outlived its limit; returns when to wake next, if at all. */
	expire(): number | null {
		this.read();
		const transaction = this.loadTransaction();
		if (
			transaction &&
			isAuthTransactionExpired(transaction.created_at, this.now())
		) {
			this.sql.exec(`DELETE FROM auth_transaction`);
		}
		return this.nextExpiry();
	}

	putAuthTransaction(transaction: AuthTransaction): void {
		this.ensureSchema();
		this.sql.exec(
			`INSERT OR REPLACE INTO auth_transaction (id, created_at, payload) VALUES (1, ?, ?)`,
			this.now(),
			JSON.stringify(transaction),
		);
	}

	takeAuthTransaction(): AuthTransaction | null {
		const row = this.loadTransaction();
		if (!row) return null;
		this.sql.exec(`DELETE FROM auth_transaction`);
		if (isAuthTransactionExpired(row.created_at, this.now())) return null;
		return JSON.parse(row.payload) as AuthTransaction;
	}

	private loadTransaction(): TransactionRow | null {
		if (!this.hasTable("auth_transaction")) return null;
		return (
			this.sql
				.exec<TransactionRow>(
					`SELECT created_at, payload FROM auth_transaction WHERE id = 1`,
				)
				.toArray()[0] ?? null
		);
	}

	private load(): SessionRecord | null {
		if (!this.hasTable("session")) return null;
		const row = this.sql
			.exec<SessionRow>(`SELECT * FROM session WHERE id = 1`)
			.toArray()[0];
		if (!row) return null;
		return {
			createdAt: row.created_at,
			lastSeenAt: row.last_seen_at,
			accessToken: row.access_token,
			accessTokenExpiresAt: row.access_token_expires_at,
			refreshToken: row.refresh_token,
			idToken: row.id_token,
			user: JSON.parse(row.user),
			csrfToken: row.csrf_token,
		};
	}

	private requireRecord(): SessionRecord {
		const record = this.load();
		if (!record) throw new Error("The session row was not written.");
		return record;
	}
}
