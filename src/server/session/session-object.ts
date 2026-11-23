import "@tanstack/react-start/server-only";
import { DurableObject } from "cloudflare:workers";
import { RefreshSerialiser } from "./refresh-serialiser";
import { SessionDatabase } from "./session-database";
import type {
	AuthTransaction,
	NewSession,
	RedeemRefreshToken,
	SessionRecord,
} from "./types";

/**
 * One object per session id (and one per sign-in transaction id), with SQLite storage.
 * An object runs one storage call at a time, and its `RefreshSerialiser` makes the refresh, which
 * waits on the network between storage calls, happen once however many requests ask. An alarm
 * removes whatever has outlived its limit, and any call that leaves the object holding nothing
 * wipes its storage, so an id nobody signed in with leaves nothing behind.
 */
export class SessionObject extends DurableObject<unknown> {
	private readonly database: SessionDatabase;
	private readonly refresher: RefreshSerialiser;

	constructor(
		ctx: ConstructorParameters<typeof DurableObject>[0],
		env: unknown,
	) {
		super(ctx, env);
		this.database = new SessionDatabase(ctx.storage.sql, Date.now);
		this.refresher = new RefreshSerialiser(this.database);
	}

	async create(session: NewSession, csrfToken: string): Promise<SessionRecord> {
		const record = this.database.create(session, csrfToken);
		await this.scheduleAlarm();
		return record;
	}

	async read(): Promise<SessionRecord | null> {
		const record = this.database.read();
		if (!record) await this.wipeWhenEmpty();
		return record;
	}

	async refreshTokens(
		expectedRefreshToken: string,
		redeem: RedeemRefreshToken,
	): Promise<SessionRecord | null> {
		const record = await this.refresher.refresh(expectedRefreshToken, redeem);
		await this.settle();
		return record;
	}

	async touch(): Promise<boolean> {
		const live = this.database.touch();
		await this.settle();
		return live;
	}

	async destroy(): Promise<void> {
		this.database.destroy();
		await this.wipe();
	}

	async putAuthTransaction(transaction: AuthTransaction): Promise<void> {
		this.database.putAuthTransaction(transaction);
		await this.scheduleAlarm();
	}

	async takeAuthTransaction(): Promise<AuthTransaction | null> {
		const transaction = this.database.takeAuthTransaction();
		await this.settle();
		return transaction;
	}

	async alarm(): Promise<void> {
		const next = this.database.expire();
		if (next === null) await this.wipe();
		else await this.ctx.storage.setAlarm(next);
	}

	/** Removes every stored byte and the alarm. The tables return with the next write. */
	private async wipe(): Promise<void> {
		await this.ctx.storage.deleteAlarm();
		await this.ctx.storage.deleteAll();
	}

	private async wipeWhenEmpty(): Promise<void> {
		if (this.database.isEmpty()) await this.wipe();
	}

	/** After a call that may have emptied the object: wipe it, or set the alarm for what remains. */
	private async settle(): Promise<void> {
		if (this.database.isEmpty()) await this.wipe();
		else await this.scheduleAlarm();
	}

	private async scheduleAlarm(): Promise<void> {
		const next = this.database.nextExpiry();
		if (next === null) await this.ctx.storage.deleteAlarm();
		else await this.ctx.storage.setAlarm(next);
	}
}
