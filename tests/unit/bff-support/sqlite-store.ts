import { SessionDatabase } from "#/server/session/session-database";
import type {
	AuthTransaction,
	NewSession,
	SessionRecord,
	SessionStore,
	SessionTokens,
} from "#/server/session/types";
import { sqliteRunner } from "./sqlite-runner";

/** A `SessionStore` over real SQLite, one database per id, as the object namespace does. */
export class SqliteSessionStore implements SessionStore {
	private readonly databases = new Map<string, SessionDatabase>();

	constructor(private readonly now: () => number) {}

	private open(id: string): SessionDatabase {
		let database = this.databases.get(id);
		if (!database) {
			database = new SessionDatabase(sqliteRunner(), this.now);
			this.databases.set(id, database);
		}
		return database;
	}

	async create(id: string, session: NewSession): Promise<SessionRecord> {
		return this.open(id).create(session, `csrf-${id}`);
	}
	async read(id: string): Promise<SessionRecord | null> {
		return this.open(id).read();
	}
	async updateTokens(
		id: string,
		tokens: SessionTokens,
	): Promise<SessionRecord | null> {
		return this.open(id).updateTokens(tokens);
	}
	async touch(id: string): Promise<boolean> {
		return this.open(id).touch();
	}
	async destroy(id: string): Promise<void> {
		this.open(id).destroy();
	}
	async putAuthTransaction(
		id: string,
		transaction: AuthTransaction,
	): Promise<void> {
		this.open(id).putAuthTransaction(transaction);
	}
	async takeAuthTransaction(id: string): Promise<AuthTransaction | null> {
		return this.open(id).takeAuthTransaction();
	}
}
