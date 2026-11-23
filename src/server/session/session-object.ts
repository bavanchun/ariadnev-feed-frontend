import "@tanstack/react-start/server-only";
import { DurableObject } from "cloudflare:workers";
import { SessionDatabase } from "./session-database";
import type {
	AuthTransaction,
	NewSession,
	SessionRecord,
	SessionTokens,
} from "./types";

/**
 * One object per session id (and one per sign-in transaction id), with SQLite storage.
 * An object runs one call at a time, which is what keeps two refreshes of the same session
 * from interleaving. An alarm removes whatever has outlived its limit.
 */
export class SessionObject extends DurableObject<unknown> {
	private readonly database: SessionDatabase;

	constructor(
		ctx: ConstructorParameters<typeof DurableObject>[0],
		env: unknown,
	) {
		super(ctx, env);
		this.database = new SessionDatabase(ctx.storage.sql, Date.now);
	}

	async create(session: NewSession, csrfToken: string): Promise<SessionRecord> {
		const record = this.database.create(session, csrfToken);
		await this.scheduleAlarm();
		return record;
	}

	read(): SessionRecord | null {
		return this.database.read();
	}

	async updateTokens(tokens: SessionTokens): Promise<SessionRecord | null> {
		const record = this.database.updateTokens(tokens);
		await this.scheduleAlarm();
		return record;
	}

	async touch(): Promise<boolean> {
		const live = this.database.touch();
		await this.scheduleAlarm();
		return live;
	}

	async destroy(): Promise<void> {
		this.database.destroy();
		await this.ctx.storage.deleteAll();
	}

	async putAuthTransaction(transaction: AuthTransaction): Promise<void> {
		this.database.putAuthTransaction(transaction);
		await this.scheduleAlarm();
	}

	async takeAuthTransaction(): Promise<AuthTransaction | null> {
		const transaction = this.database.takeAuthTransaction();
		await this.scheduleAlarm();
		return transaction;
	}

	async alarm(): Promise<void> {
		const next = this.database.expire();
		if (next === null) {
			await this.ctx.storage.deleteAll();
			return;
		}
		await this.ctx.storage.setAlarm(next);
	}

	private async scheduleAlarm(): Promise<void> {
		const next = this.database.nextExpiry();
		if (next === null) await this.ctx.storage.deleteAlarm();
		else await this.ctx.storage.setAlarm(next);
	}
}
