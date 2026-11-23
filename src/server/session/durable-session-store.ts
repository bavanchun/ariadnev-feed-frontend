import type { DurableObjectNamespace } from "cloudflare:workers";
import { newSecret } from "./cookie";
import type { SessionObject } from "./session-object";
import type {
	AuthTransaction,
	NewSession,
	SessionRecord,
	SessionStore,
	SessionTokens,
} from "./types";

/** The only `SessionStore`: sessions and sign-in transactions live in SQLite-backed Durable Objects. */
export class DurableSessionStore implements SessionStore {
	constructor(
		private readonly namespace: DurableObjectNamespace<SessionObject>,
	) {}

	create(id: string, session: NewSession): Promise<SessionRecord> {
		return this.session(id).create(session, newSecret());
	}

	read(id: string): Promise<SessionRecord | null> {
		return this.session(id).read();
	}

	updateTokens(
		id: string,
		tokens: SessionTokens,
	): Promise<SessionRecord | null> {
		return this.session(id).updateTokens(tokens);
	}

	touch(id: string): Promise<boolean> {
		return this.session(id).touch();
	}

	destroy(id: string): Promise<void> {
		return this.session(id).destroy();
	}

	putAuthTransaction(id: string, transaction: AuthTransaction): Promise<void> {
		return this.transaction(id).putAuthTransaction(transaction);
	}

	takeAuthTransaction(id: string): Promise<AuthTransaction | null> {
		return this.transaction(id).takeAuthTransaction();
	}

	// Sessions and transactions share one class, so a prefix keeps their names apart.
	private session(id: string) {
		return this.namespace.getByName(`session:${id}`);
	}

	private transaction(id: string) {
		return this.namespace.getByName(`transaction:${id}`);
	}
}
