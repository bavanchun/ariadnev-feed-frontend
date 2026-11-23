import { RefreshSerialiser } from "#/server/session/refresh-serialiser";
import { SessionDatabase } from "#/server/session/session-database";
import type {
	AuthTransaction,
	NewSession,
	RedeemRefreshToken,
	SessionRecord,
	SessionStore,
} from "#/server/session/types";
import { sqliteRunner } from "./sqlite-runner";

/** A `SessionStore` over real SQLite, one database per id, as the object namespace does. */
export class SqliteSessionStore implements SessionStore {
	private readonly objects = new Map<
		string,
		{ database: SessionDatabase; refresher: RefreshSerialiser }
	>();

	constructor(private readonly now: () => number) {}

	private object(id: string) {
		let object = this.objects.get(id);
		if (!object) {
			const database = new SessionDatabase(sqliteRunner(), this.now);
			object = { database, refresher: new RefreshSerialiser(database) };
			this.objects.set(id, object);
		}
		return object;
	}

	private open(id: string): SessionDatabase {
		return this.object(id).database;
	}

	async create(id: string, session: NewSession): Promise<SessionRecord> {
		return this.open(id).create(session, `csrf-${id}`);
	}
	async read(id: string): Promise<SessionRecord | null> {
		return this.open(id).read();
	}
	async refreshTokens(
		id: string,
		expectedRefreshToken: string,
		redeem: RedeemRefreshToken,
	): Promise<SessionRecord | null> {
		return this.object(id).refresher.refresh(expectedRefreshToken, redeem);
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
